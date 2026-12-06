CREATE OR REPLACE FUNCTION delivery_private.has_demo(e exercises)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
AS $function$
 select coalesce(e.active and case when nullif(trim(e.video_url),'') is null then e.video_id ~ '^[A-Za-z0-9_-]{11}$'
 else trim(e.video_url) ~* '^https://(((www\.|m\.)?youtube\.com|(www\.)?youtube-nocookie\.com)/(watch\?([^#]*&)?v=[A-Za-z0-9_-]{11}(&[^#]*)?|((shorts|embed)/[A-Za-z0-9_-]{11}/?)(\?[^#]*)?)|(www\.)?youtu\.be/[A-Za-z0-9_-]{11}/?(\?[^#]*)?)(#.*)?$' end,false)
$function$
;
-- Read-only capture of existing production function definitions; no athlete records or secrets.
-- Test fixture only; never deploy this file.
CREATE OR REPLACE FUNCTION delivery_private.require_coach()
 RETURNS void
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'public'
AS $function$
begin
 if not exists(select 1 from public.admin_profiles where user_id=auth.uid()) then
   raise exception 'Coach sign-in required' using errcode='42501';
 end if;
end $function$
;

CREATE OR REPLACE FUNCTION delivery_private.week_snapshot(w programme_weeks)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'public'
AS $function$
 select jsonb_build_object('week',to_jsonb(w)-array['status','verification_status','published_at','updated_at'],
  'days',coalesce((select jsonb_agg(jsonb_build_object('day',to_jsonb(d),'blocks',
    coalesce((select jsonb_agg(to_jsonb(b) order by b.sort_order,b.id) from public.session_blocks b where b.training_day_id=d.id),'[]'::jsonb))
    order by d.sort_order,d.id) from public.training_days d where d.programme_week_id=w.id),'[]'::jsonb))
$function$
;

CREATE OR REPLACE FUNCTION delivery_private.block_issues(c jsonb)
 RETURNS SETOF text
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare k text; r record; v_code text; idx integer; e public.exercises; matched integer;
 items jsonb:=coalesce(c->'items','[]'); rx jsonb:=coalesce(c->'prescriptions','[]'); links jsonb:=coalesce(c->'video_links','[]');
begin
 foreach k in array array['items','prescriptions','video_links','exerciseCodes'] loop
  if c ? k and jsonb_typeof(c->k)<>'array' then return next k||' must be a list'; return; end if;
 end loop;
 if jsonb_array_length(items)+jsonb_array_length(rx)=0 and
   (jsonb_typeof(c->'instruction') is distinct from 'string' or coalesce(c->>'instruction','') !~ '[^[:space:]]') then return next 'Add workout content'; end if;
 for r in select value p,ordinality n from jsonb_array_elements(rx) with ordinality loop
  if nullif(r.p->>'exerciseCode','') is null then
   if jsonb_typeof(r.p->'instruction') is distinct from 'string' or coalesce(r.p->>'instruction','') !~ '[^[:space:]]' then return next format('Prescription %s: add an exercise or instruction',r.n); end if;
  elsif jsonb_typeof(r.p->'dosage') is distinct from 'string' or coalesce(r.p->>'dosage','') !~ '[^[:space:]]' then return next format('Prescription %s: enter dosage',r.n); end if;
  foreach k in array array['exerciseCode','alternativeExerciseCode'] loop
   v_code:=r.p->>k;
   if nullif(v_code,'') is not null and not exists(select 1 from public.exercises x where x.code=v_code and delivery_private.has_demo(x)) then
    return next format('Prescription %s: %s %s needs an active library demo',r.n,k,v_code);
   end if;
  end loop;
 end loop;
 for v_code in select jsonb_array_elements_text(c->'exerciseCodes') loop
  if not exists(select 1 from public.exercises x where x.code=v_code and delivery_private.has_demo(x)) then return next format('Exercise %s needs an active library demo',v_code); end if;
 end loop;
 for r in select value p,ordinality n from jsonb_array_elements(links) with ordinality loop
  if jsonb_typeof(r.p->'item_index') is distinct from 'number' or coalesce(r.p->>'item_index','') !~ '^[0-9]{1,8}$' then return next format('Demo %s: invalid row',r.n); continue; end if;
  idx:=(r.p->>'item_index')::integer;
  -- The production sync trigger emits prescription-indexed links on structured-only blocks.
  if (c ? 'items' and jsonb_typeof(items->idx) is distinct from 'string') or
     (not (c ? 'items') and nullif(rx->idx->>'exerciseCode','') is null) then return next format('Demo %s: row %s is missing',r.n,idx+1); continue; end if;
  select count(*) into matched from public.exercises x where x.name=r.p->>'exercise' and x.active;
  if matched<>1 then return next format('Demo %s: select one active library exercise',r.n); continue; end if;
  select * into e from public.exercises x where x.name=r.p->>'exercise' and x.active;
  if not delivery_private.has_demo(e) or (nullif(r.p->>'video_url','') is not null and nullif(e.video_url,'') is not null and r.p->>'video_url'<>e.video_url) then return next format('Demo %s: refresh library video for %s',r.n,e.code); end if;
  if (not (c ? 'items') or (c->'videoLinksAlignWithPrescriptions'='true'::jsonb and jsonb_array_length(items)=jsonb_array_length(rx))) and nullif(rx->idx->>'exerciseCode','') is not null and rx->idx->>'exerciseCode'<>e.code then return next format('Demo %s: wrong exercise for row %s',r.n,idx+1); end if;
 end loop;
 for r in select value p,ordinality n from jsonb_array_elements(items) with ordinality loop
  if jsonb_typeof(r.p)<>'string' or r.p#>>'{}' !~ '[^[:space:]]' then return next format('Instruction %s is empty',r.n); end if;
  if c->'requiresDemo'='true'::jsonb and not exists(select 1 from jsonb_array_elements(links) l where l->>'item_index'=(r.n-1)::text) then return next format('Instruction %s needs a reviewed demo',r.n); end if;
 end loop;
end $function$
;

CREATE OR REPLACE FUNCTION delivery_private.review_week(p_target_type text, p_target_id uuid, p_week_number integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare a public.athletes; c public.cohorts; w public.programme_weeks; pid uuid; tid uuid; cur integer;
 issues text[]:='{}'; snap jsonb; d jsonb; b jsonb; issue text; n integer; rev text; lib text;
 audience uuid[]; recipient jsonb; selected_week uuid; source_weeks integer; rec public.week_delivery_receipts;
begin
 if p_target_type='athlete' then
  select * into a from public.athletes where id=p_target_id;
  pid:=a.programme_id; cur:=a.current_week; audience:=array[a.id];
  if a.parent_user_id is null and a.athlete_user_id is null then issues:=array_append(issues,'Link the intended recipient account before publishing a direct programme'); end if;
  if a.access_status is distinct from 'active' then issues:=array_append(issues,'Athlete access is inactive'); end if;
  if (a.parent_user_id is not null or a.athlete_user_id is not null) and not coalesce(
    (a.access_reason,a.payment_status) in (('stripe','paid'),('manual_payment','manually_confirmed'),('complimentary','not_required')),false)
    then issues:=array_append(issues,'Review the existing account entitlement'); end if;
  if pid is null then issues:=array_append(issues,'Select the assigned cohort to publish an inherited programme'); end if;
  if not exists(select 1 from public.programmes where id=pid and status='live') then issues:=array_append(issues,'The assigned programme must be live'); end if;
  recipient:=jsonb_build_array(a.id,pid,a.exercise_substitutions,a.access_status,a.parent_user_id,a.athlete_user_id,a.access_reason,a.payment_status);
 elsif p_target_type='cohort' then
  select * into c from public.cohorts where id=p_target_id;
  pid:=c.programme_id; cur:=c.current_week;
  if c.status is distinct from 'live' then issues:=array_append(issues,'The cohort is inactive'); end if;
  if nullif(c.tier,'') is not null then
   select count(*),(array_agg(id))[1] into n,tid from public.programme_tiers where programme_id=pid and name=c.tier;
   if n<>1 then issues:=array_append(issues,'Resolve the assigned school tier'); end if;
  end if;
  select array_agg(id order by id) into audience from public.athletes where cohort_id=c.id and programme_id is null and access_status='active';
  recipient:=jsonb_build_array(c.id,pid,tid,audience,c.status);
 else raise exception 'Select an athlete or cohort'; end if;
 if p_week_number is null or p_week_number<1 or cur is null or p_week_number not between cur and cur+1 then issues:=array_append(issues,'Select the current or immediately following week'); end if;
 if exists(select 1 from public.weekly_checkin_holds where athlete_id=any(audience) and released_at is null) then issues:=array_append(issues,'An assigned athlete has an open readiness hold. Review it in Check-ins'); end if;
 select count(*),(array_agg(id))[1] into source_weeks,selected_week from public.programme_weeks where programme_id=pid and tier_id is not distinct from tid and week_number=p_week_number;
 if source_weeks<>1 then return jsonb_build_object('issues',array_append(issues,case when source_weeks=0 then 'No draft for the assigned week and tier' else 'Multiple matching week records' end)); end if;
 select * into w from public.programme_weeks where id=selected_week;
 if w.status not in ('draft','scheduled','live','completed') then issues:=array_append(issues,'Week status does not permit publication'); end if;
 if w.published_at is null and (
    exists(select 1 from public.athletes x where w.tier_id is null and x.programme_id=pid and x.access_status='active' and x.current_week=p_week_number and not(p_target_type='athlete' and x.id=p_target_id))
    or exists(select 1 from public.cohorts x left join public.programme_tiers t on t.programme_id=x.programme_id and t.name=x.tier
      where x.programme_id=pid and x.status='live' and x.current_week=p_week_number and ((x.tier is null and w.tier_id is null) or t.id=w.tier_id)
      and not(p_target_type='cohort' and x.id=p_target_id))) then
   issues:=array_append(issues,'Another active recipient already points at this unpublished week. Reconcile the shared assignment before release');
 end if;
 snap:=delivery_private.week_snapshot(w);
 if jsonb_array_length(snap->'days')=0 then issues:=array_append(issues,'Add a training day'); end if;
 for d in select jsonb_array_elements(snap->'days') loop
  if jsonb_array_length(d->'blocks')=0 then issues:=array_append(issues,format('%s: add a block',d->'day'->>'day_key')); end if;
  for b in select jsonb_array_elements(d->'blocks') loop
   for issue in select * from delivery_private.block_issues(b->'content') loop
    issues:=array_append(issues,format('%s · %s: %s',d->'day'->>'day_key',coalesce(b->>'title','Workout'),issue));
   end loop;
  end loop;
 end loop;
 select md5(coalesce(jsonb_agg(jsonb_build_array(code,name,active,video_url,video_id) order by code,id)::text,'')) into lib from public.exercises;
 rev:=encode(sha256(convert_to(jsonb_build_array(snap,recipient,lib)::text,'UTF8')),'hex');
 select * into rec from public.week_delivery_receipts where target_type=p_target_type and target_id=p_target_id and programme_week_id=w.id and revision=rev;
 return jsonb_build_object('plan',(select coalesce(jsonb_agg(jsonb_build_object('day',dd->'day'->>'day_key','blocks',
  (select coalesce(jsonb_agg(jsonb_build_object('title',bb->>'title','lines',
   coalesce(bb->'content'->'items','[]'::jsonb) || coalesce((select jsonb_agg(concat_ws(' · ',p->>'exerciseCode',p->>'dosage',p->>'rest',p->>'cues',p->>'alternativeExerciseCode',p->>'instruction')) from jsonb_array_elements(case when jsonb_typeof(bb->'content'->'prescriptions')='array' then bb->'content'->'prescriptions' else '[]'::jsonb end) p),'[]'::jsonb) ||
   case when nullif(bb->'content'->>'instruction','') is null then '[]'::jsonb else jsonb_build_array(bb->'content'->>'instruction') end)), '[]') from jsonb_array_elements(dd->'blocks') bb))), '[]') from jsonb_array_elements(snap->'days') dd),
  'issues',issues,'week_id',w.id,'revision',rev,'current_week',cur,'week_number',w.week_number,'days',jsonb_array_length(snap->'days'),'receipt_id',rec.id,'verified_at',rec.verified_at);
end $function$
;

CREATE OR REPLACE FUNCTION public.admin_review_week(p_target_type text, p_target_id uuid, p_week_number integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
begin
 perform delivery_private.require_coach();
 return delivery_private.review_week(p_target_type,p_target_id,p_week_number);
end $function$
;

CREATE OR REPLACE FUNCTION public.admin_commit_week(p_target_type text, p_target_id uuid, p_week_number integer, p_week_id uuid, p_approved_revision text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare review jsonb; w public.programme_weeks; receipt uuid; version uuid;
begin
 perform delivery_private.require_coach();
 -- Short writer transaction. Serialize competing releases and freeze child inserts,
 -- recipient changes, holds and library edits through receipt creation.
 perform pg_advisory_xact_lock(81234,718);
 lock table public.athletes, public.cohorts, public.programme_weeks in share row exclusive mode;
 lock table public.programmes, public.programme_tiers, public.training_days, public.session_blocks, public.exercises, public.weekly_checkin_holds in share mode;
 review:=public.admin_review_week(p_target_type,p_target_id,p_week_number);
 if jsonb_array_length(review->'issues')>0 then raise exception '%',array_to_string(array(select jsonb_array_elements_text(review->'issues')),E'\n'); end if;
 if p_week_id is null or p_week_id is distinct from (review->>'week_id')::uuid or p_approved_revision is distinct from review->>'revision' then raise exception 'Draft, assignment or library changed. Review the current version'; end if;
 receipt:=(review->>'receipt_id')::uuid;
 if receipt is not null then
  if (review->>'current_week')::int<>p_week_number then raise exception 'Receipt exists for an earlier assignment. Review recipient history'; end if;
  return review;
 end if;
 select * into strict w from public.programme_weeks where id=p_week_id;
 insert into public.programme_versions(programme_week_id,snapshot,change_note,changed_by)
 values(w.id,jsonb_build_object('type','approved_week','data',delivery_private.week_snapshot(w)),'Coach-approved publication',auth.uid()) returning id into version;
 insert into public.week_delivery_receipts(programme_week_id,target_type,target_id,revision,approved_by,version_id)
 values(w.id,p_target_type,p_target_id,p_approved_revision,auth.uid(),version) returning id into receipt;
 if p_target_type='athlete' then update public.athletes set current_week=w.week_number,current_phase=coalesce(w.phase,current_phase),updated_at=now() where id=p_target_id;
 else update public.cohorts set current_week=w.week_number,current_phase=coalesce(w.phase,current_phase),updated_at=now() where id=p_target_id; end if;
 update public.programme_weeks set status='live',verification_status='verified',published_at=coalesce(published_at,now()),updated_at=now() where id=w.id;
 return review||jsonb_build_object('receipt_id',receipt,'current_week',w.week_number);
end $function$
;
