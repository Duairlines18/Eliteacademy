-- Parent check-ins are voluntary and available from the start of the calendar week.
-- Existing authorization, permissions, feedback records, revision receipts and safety holds remain unchanged.
CREATE OR REPLACE FUNCTION public.weekly_checkin_state(p_actor uuid, p_audience text, p_now timestamp with time zone DEFAULT now())
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare cfg public.weekly_checkin_config%rowtype; a public.athletes%rowtype;
 w public.programme_weeks%rowtype; c public.cohorts%rowtype; today date; monday date; starts date;
 candidate date; reqs jsonb; due jsonb; holds jsonb; timezone_name text;
 first_sunday date; report_sunday date; latest_sunday date; last_sunday date;
begin
 select * into strict cfg from public.weekly_checkin_config where id;
 if not cfg.enabled then return jsonb_build_object('enabled',false,'due','[]'::jsonb,'requirements','[]'::jsonb,'held',false,'holds','[]'::jsonb);end if;
 if p_actor is null or (p_audience is null or p_audience not in ('parent','private-athlete')) then raise exception 'Check-in access denied';end if;
 select * into a from public.athletes where
  case when p_audience='parent' then parent_user_id=p_actor else athlete_user_id=p_actor end for update;
 if not found then raise exception 'Check-in access denied';end if;
 timezone_name:=coalesce(a.checkin_timezone,cfg.timezone);
 today:=(p_now at time zone timezone_name)::date;
 monday:=today-(extract(isodow from today)::integer-1);
 if a.access_status='active' and a.onboarding_complete is true
  and ((a.access_reason='complimentary' and a.payment_status='not_required')
   or (a.access_reason='manual_payment' and a.payment_status='manually_confirmed')
   or (a.access_reason='stripe' and a.payment_status='paid')) and today>=cfg.end_rollout then
  if a.programme_id is not null then
   select * into w from public.programme_weeks where programme_id=a.programme_id and week_number=a.current_week and tier_id is null
    and status in ('live','completed') and verification_status='verified' and published_at is not null;
   candidate:=a.programme_start_date+((a.current_week-1)*7);
  elsif a.cohort_id is not null then
   select * into c from public.cohorts where id=a.cohort_id and status='live';
   select pw.* into w from public.programme_weeks pw where pw.programme_id=c.programme_id and pw.week_number=c.current_week
    and (case when c.tier is null then pw.tier_id is null else pw.tier_id in (select pt.id from public.programme_tiers pt where pt.programme_id=c.programme_id and pt.name=c.tier) end)
    and pw.status in ('live','completed') and pw.verification_status='verified' and pw.published_at is not null;
   candidate:=c.start_date+((c.current_week-1)*7);
  end if;
  if w.id is not null and p_audience='parent' then
   -- Optional parent report: one editable record for the current calendar week.
   -- No automatic feedback submission and no backlog of new missed weeks.
   insert into public.weekly_checkin_requirements(athlete_id,programme_week_id,week_number,kind,period_start,due_date,calendar_weekly)
    values(a.id,w.id,w.week_number,'end',monday,monday+6,true) on conflict do nothing;
  elsif w.id is not null then
   -- Never backfill historical weeks. Freeze enrollment dates so repeat logins cannot move due dates.
   starts:=case when candidate between monday and monday+6 then candidate else monday end;
   select period_start into candidate from public.weekly_checkin_requirements where athlete_id=a.id and programme_week_id=w.id limit 1;
   starts:=coalesce(candidate,starts);
   insert into public.weekly_checkin_requirements(athlete_id,programme_week_id,week_number,kind,period_start,due_date)
    values(a.id,w.id,w.week_number,'end',starts,greatest(starts+4,cfg.end_rollout)) on conflict do nothing;
   if starts>=cfg.start_rollout then
    insert into public.weekly_checkin_requirements(athlete_id,programme_week_id,week_number,kind,period_start,due_date)
     values(a.id,w.id,w.week_number,'start',starts,least(starts,today)) on conflict do nothing;
   end if;
  end if;
 end if;
 select coalesce(jsonb_agg(to_jsonb(r)||jsonb_build_object('payload',f.payload) order by r.period_start,r.kind desc),'[]') into reqs
  from public.weekly_checkin_requirements r left join public.feedback f on f.id=r.feedback_id where r.athlete_id=a.id and (p_audience<>'parent' or r.calendar_weekly or r.submitted_at is not null);
 select coalesce(jsonb_agg(item order by item->>'due_date',item->>'kind' desc),'[]') into due
  from jsonb_array_elements(reqs) item where item->>'submitted_at' is null and (item->>'due_date')::date<=today
   and p_audience<>'parent';
 select coalesce(jsonb_agg(jsonb_build_object('id',h.id,'generation',h.generation,'created_at',h.created_at)),'[]') into holds
  from public.weekly_checkin_holds h where h.athlete_id=a.id and h.released_at is null;
 return jsonb_build_object('enabled',true,'today',today,'timezone',timezone_name,'due',due,'requirements',reqs,'held',jsonb_array_length(holds)>0,'holds',holds);
end;$function$
;

CREATE OR REPLACE FUNCTION public.save_weekly_checkin(p_actor uuid, p_audience text, p_requirement uuid, p_submission text, p_payload jsonb, p_expected_revision integer, p_safety boolean, p_now timestamp with time zone DEFAULT now())
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare a public.athletes%rowtype; r public.weekly_checkin_requirements%rowtype; receipt public.weekly_checkin_receipts%rowtype;
 fid uuid; today date; cfg public.weekly_checkin_config%rowtype;
begin
 if p_actor is null or (p_audience is null or p_audience not in ('parent','private-athlete')) then raise exception 'Check-in access denied';end if;
 select * into r from public.weekly_checkin_requirements where id=p_requirement;
 if not found then raise exception 'Check-in access denied';end if;
 -- Lock order matches state enrollment: athlete first, then requirement.
 select * into a from public.athletes where id=r.athlete_id and
  case when p_audience='parent' then parent_user_id=p_actor else athlete_user_id=p_actor end for update;
 if not found then raise exception 'Check-in access denied';end if;
 select * into r from public.weekly_checkin_requirements where id=p_requirement for update;
 if p_submission is null or p_submission !~ '^[A-Za-z0-9-]{16,80}$' or jsonb_typeof(p_payload)<>'object' or p_payload->>'formVersion' is distinct from '2.0' or p_safety is null then raise exception 'Invalid check-in information';end if;
 select * into receipt from public.weekly_checkin_receipts where submission_id=p_submission;
 if found then
  if receipt.requirement_id<>r.id or receipt.actor_user_id<>p_actor or receipt.payload is distinct from p_payload then raise exception 'Invalid check-in retry';end if;
  return jsonb_build_object('saved',true,'id',r.feedback_id,'revision',r.revision,'duplicate',true);
 end if;
 select * into strict cfg from public.weekly_checkin_config where id;
 if not cfg.enabled then raise exception 'Check-ins are not active';end if;
 today:=(p_now at time zone coalesce(a.checkin_timezone,cfg.timezone))::date;
 if r.submitted_at is null and r.due_date>today
  and not (p_audience='parent' and r.calendar_weekly and r.kind='end' and r.period_start<=today and today<=r.period_start+6)
  then raise exception 'Check-in is not due';end if;
 if p_expected_revision is distinct from r.revision then raise exception 'This check-in changed. Reload before amending.';end if;
 fid:=r.feedback_id;
 if fid is null then
  insert into public.feedback(athlete_id,week_number,feedback_type,payload,status)
   values(a.id,r.week_number,'mandatory_week_'||r.kind,p_payload,case when p_safety then 'adjustment_flagged' else 'waiting' end) returning id into fid;
 else
  update public.feedback set payload=p_payload,status=case when p_safety then 'adjustment_flagged' else 'waiting' end,reviewed_at=null,admin_reply=null where id=fid;
 end if;
 update public.weekly_checkin_requirements set feedback_id=fid,submitted_at=coalesce(submitted_at,p_now),revision=revision+1 where id=r.id;
 insert into public.weekly_checkin_receipts(submission_id,requirement_id,actor_user_id,payload,revision) values(p_submission,r.id,p_actor,p_payload,r.revision+1);
 if p_safety then
  insert into public.weekly_checkin_holds(athlete_id,feedback_id,reported_payload) values(a.id,fid,p_payload)
   on conflict(feedback_id) do update set generation=public.weekly_checkin_holds.generation+1,updated_at=p_now,reported_payload=p_payload,released_at=null,released_by=null,release_note=null;
 end if;
 return jsonb_build_object('saved',true,'id',fid,'revision',r.revision+1);
end;$function$
;
