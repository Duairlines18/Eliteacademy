-- Approved management route: same review/commit cores, distinct attribution, no JWT impersonation.
-- Existing public coach RPCs retain their authorization checks and signatures.
begin;
CREATE OR REPLACE FUNCTION delivery_private.saved_block_video_issues(c jsonb)
 RETURNS SETOF text
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'public'
AS $function$
 select format('Prescription %s: missing or ambiguous canonical video mapping',p.ord)
 from jsonb_array_elements(case when jsonb_typeof(c->'prescriptions')='array' then c->'prescriptions' else '[]'::jsonb end) with ordinality p(item,ord)
 where nullif(btrim(p.item->>'exerciseCode'),'') is not null
 and (select count(*) from public.exercises e
   join lateral jsonb_array_elements(case when jsonb_typeof(c->'video_links')='array' then c->'video_links' else '[]'::jsonb end) l(item)
     on l.item->>'item_index'=(p.ord-1)::text and l.item->>'exercise'=e.name
     and l.item->>'video_url'=e.video_url
   where e.code=p.item->>'exerciseCode' and delivery_private.has_demo(e)
     and nullif(btrim(e.video_url),'') is not null)=0
 union all
 select format('Prescription %s: duplicate or conflicting video rows',p.ord)
 from jsonb_array_elements(case when jsonb_typeof(c->'prescriptions')='array' then c->'prescriptions' else '[]'::jsonb end) with ordinality p(item,ord)
 where nullif(btrim(p.item->>'exerciseCode'),'') is not null
 and (select count(*) from jsonb_array_elements(case when jsonb_typeof(c->'video_links')='array' then c->'video_links' else '[]'::jsonb end) l(item)
   where l.item->>'item_index'=(p.ord-1)::text)>1

 union all
 select format('Prescription %s: %s video ID differs from its canonical URL',p.ord,e.code)
 from jsonb_array_elements(case when jsonb_typeof(c->'prescriptions')='array' then c->'prescriptions' else '[]'::jsonb end) with ordinality p(item,ord)
 join public.exercises e on e.code in (p.item->>'exerciseCode',p.item->>'alternativeExerciseCode') and e.active
 where nullif(btrim(e.video_url),'') is not null and nullif(btrim(e.video_id),'') is not null
 and coalesce(substring(e.video_url from '[?&]v=([A-Za-z0-9_-]{11})'),substring(e.video_url from '(?:youtu[.]be/|/shorts/|/embed/)([A-Za-z0-9_-]{11})')) is distinct from btrim(e.video_id)
$function$
;
revoke all on function delivery_private.saved_block_video_issues(jsonb) from public,anon,authenticated,service_role;
-- Preserve existing coach audit records; management writes have their own database principal.
alter table public.week_delivery_receipts alter column approved_by drop not null;
alter table public.week_delivery_receipts add column approved_via text not null default 'coach_account', add column approved_db_role text;
alter table public.week_delivery_receipts add constraint delivery_receipt_actor_check check (
 (approved_via='coach_account' and approved_by is not null and approved_db_role is null)
 or (approved_via='management_connection' and approved_by is null and approved_db_role is not distinct from 'postgres'));
alter table delivery_private.saved_week_revision_operations alter column approved_by drop not null;
alter table delivery_private.saved_week_revision_operations add column approved_via text not null default 'coach_account', add column approved_db_role text;
alter table delivery_private.saved_week_revision_operations add constraint saved_week_revision_operations_actor_check check ((approved_via='coach_account' and approved_by is not null and approved_db_role is null) or (approved_via='management_connection' and approved_by is null and approved_db_role is not distinct from 'postgres'));
alter table delivery_private.qa_mirror_operations alter column approved_by drop not null;
alter table delivery_private.qa_mirror_operations add column approved_via text not null default 'coach_account', add column approved_db_role text;
alter table delivery_private.qa_mirror_operations add constraint qa_mirror_operations_actor_check check ((approved_via='coach_account' and approved_by is not null and approved_db_role is null) or (approved_via='management_connection' and approved_by is null and approved_db_role is not distinct from 'postgres'));
create table delivery_private.management_publication_config(singleton boolean primary key default true check(singleton),enabled boolean not null default false);
insert into delivery_private.management_publication_config(singleton,enabled) values(true,false);
revoke all on delivery_private.management_publication_config from public,anon,authenticated,service_role;
create function delivery_private.require_publication_actor(p_channel text)
returns void language plpgsql stable security invoker set search_path to pg_catalog,public as $actor$
begin
 if p_channel='coach_account' then
  perform delivery_private.require_coach();
 elsif p_channel='management_connection' then
  -- This is an already authenticated database administration connection, NOT a portal user.
  -- SECURITY INVOKER and both role checks prevent a PostgREST caller from claiming this channel.
  if session_user<>'postgres' or current_user<>'postgres' or auth.uid() is not null then
    raise exception 'Authorized database management connection required' using errcode='42501';
  end if;
  if not exists(select 1 from delivery_private.management_publication_config where singleton and enabled) then raise exception 'Management publication is disabled' using errcode='42501'; end if;
 else raise exception 'Unknown publication authorization channel' using errcode='42501';
 end if;
end $actor$;
revoke all on function delivery_private.require_publication_actor(text) from public,anon,authenticated,service_role;
-- The normal current/next-week rule remains unchanged for all real recipients.
-- Only the explicitly allowlisted isolated preview account can advance past a
-- reserved or occupied QA slot, after verifying its previous preview.
create function delivery_private.review_isolated_qa_delivery(p_qa_athlete uuid,p_week_number integer)
returns jsonb language plpgsql stable security invoker set search_path to pg_catalog,public as $review$
declare a public.athletes; r jsonb; issues jsonb;
begin
 select * into strict a from public.athletes where id=p_qa_athlete;
 if not exists(select 1 from delivery_private.qa_preview_targets q where q.enabled and q.athlete_id=a.id and q.programme_id=a.programme_id)
 or a.athlete_type is distinct from 'private' or a.organization_id is not null or a.cohort_id is not null or a.parent_user_id is not null or a.athlete_user_id is null
 or a.access_status is distinct from 'active' or a.access_reason is distinct from 'complimentary' or a.payment_status is distinct from 'not_required'
 or exists(select 1 from public.athletes x where x.programme_id=a.programme_id and x.id<>a.id)
 or exists(select 1 from public.cohorts x where x.programme_id=a.programme_id)
 or exists(select 1 from public.programme_tiers t where t.programme_id=a.programme_id)
 or a.current_week is null or p_week_number<=a.current_week or p_week_number>520 then raise exception 'Select the next available isolated QA preview'; end if;
 r:=delivery_private.review_week('athlete',a.id,p_week_number);
 select coalesce(jsonb_agg(value),'[]'::jsonb) into issues from jsonb_array_elements(r->'issues') where value<>to_jsonb('Select the current or immediately following week'::text);
 return jsonb_set(r,'{issues}',issues);
end $review$;
revoke all on function delivery_private.review_isolated_qa_delivery(uuid,integer) from public,anon,authenticated,service_role;
create function delivery_private.core_commit_week(p_target_type text, p_target_id uuid, p_week_number integer, p_week_id uuid, p_approved_revision text, p_channel text,p_is_qa boolean default false)
returns jsonb language plpgsql security invoker set search_path to pg_catalog,public as $core$
declare review jsonb; w public.programme_weeks; receipt uuid; version uuid;
begin
 perform delivery_private.require_publication_actor(p_channel);
 -- Short writer transaction. Serialize competing releases and freeze child inserts,
 -- recipient changes, holds and library edits through receipt creation.
 perform pg_advisory_xact_lock(81234,718);
 lock table public.athletes, public.cohorts, public.programme_weeks in share row exclusive mode;
 lock table public.programmes, public.programme_tiers, public.training_days, public.session_blocks, public.exercises, public.weekly_checkin_holds in share mode;
 if p_is_qa then
  if p_target_type is distinct from 'athlete' then raise exception 'QA must be an isolated athlete'; end if;
  review:=delivery_private.review_isolated_qa_delivery(p_target_id,p_week_number);
 else review:=delivery_private.review_week(p_target_type,p_target_id,p_week_number); end if;
 if jsonb_array_length(review->'issues')>0 then raise exception '%',array_to_string(array(select jsonb_array_elements_text(review->'issues')),E'\n'); end if;
 if p_week_id is null or p_week_id is distinct from (review->>'week_id')::uuid or p_approved_revision is distinct from review->>'revision' then raise exception 'Draft, assignment or library changed. Review the current version'; end if;
 receipt:=(review->>'receipt_id')::uuid;
 if receipt is not null then
  if (review->>'current_week')::int<>p_week_number then raise exception 'Receipt exists for an earlier assignment. Review recipient history'; end if;
  return review;
 end if;
 select * into strict w from public.programme_weeks where id=p_week_id;
 if p_channel='management_connection' or p_is_qa then
  if exists(select 1 from public.training_days td join public.session_blocks sb on sb.training_day_id=td.id cross join lateral delivery_private.saved_block_video_issues(sb.content) where td.programme_week_id=w.id) then raise exception 'Canonical exercise video preflight failed; review the draft and library mapping'; end if;
 end if;
 insert into public.programme_versions(programme_week_id,snapshot,change_note,changed_by)
 values(w.id,jsonb_build_object('type','approved_week','data',delivery_private.week_snapshot(w)),case when p_channel='management_connection' then 'Management-authorized publication' else 'Coach-approved publication' end,auth.uid()) returning id into version;
 insert into public.week_delivery_receipts(programme_week_id,target_type,target_id,revision,approved_by,version_id,approved_via,approved_db_role)
 values(w.id,p_target_type,p_target_id,p_approved_revision,auth.uid(),version,p_channel,case when p_channel='management_connection' then session_user::text end) returning id into receipt;
 if p_target_type='athlete' then update public.athletes set current_week=w.week_number,current_phase=coalesce(w.phase,current_phase),updated_at=now() where id=p_target_id;
 else update public.cohorts set current_week=w.week_number,current_phase=coalesce(w.phase,current_phase),updated_at=now() where id=p_target_id; end if;
 update public.programme_weeks set status='live',verification_status='verified',published_at=coalesce(published_at,now()),updated_at=now() where id=w.id;
 return review||jsonb_build_object('receipt_id',receipt,'current_week',w.week_number);
end $core$;
revoke all on function delivery_private.core_commit_week(text,uuid,integer,uuid,text,text,boolean) from public,anon,authenticated,service_role;
create function delivery_private.core_review_saved_week_revision(p_source uuid, p_athlete uuid, p_destination uuid, p_channel text)
returns jsonb language plpgsql stable security invoker set search_path to pg_catalog,public as $core$
declare s public.programme_weeks; d public.programme_weeks; a public.athletes;
  r jsonb; issues text[]:='{}'; v_block record; issue text;
  source_days integer; source_blocks integer;
begin
  perform delivery_private.require_publication_actor(p_channel);
  select * into strict s from public.programme_weeks where id=p_source;
  select * into strict d from public.programme_weeks where id=p_destination;
  select * into strict a from public.athletes where id=p_athlete;
  if s.id=d.id or s.status not in ('draft','scheduled') or s.published_at is not null or s.tier_id is not null then
    raise exception 'Select a separate unpublished individual source draft';
  end if;
  if a.programme_id is distinct from d.programme_id or d.tier_id is not null or a.current_week is null
     or d.week_number<>a.current_week+1 or d.status<>'live' or d.published_at is null then
    raise exception 'Select the assigned, already published next week';
  end if;
  if exists(select 1 from public.athletes x where x.programme_id=d.programme_id and x.id<>a.id)
     or exists(select 1 from public.cohorts x where x.programme_id=d.programme_id) then
    issues:=array_append(issues,'Shared programme: individual revision refused');
  end if;
  if exists(select 1 from public.workout_item_completions x where x.week_number=d.week_number and
    (x.athlete_id=a.id or x.user_id=a.athlete_user_id or x.user_id=a.parent_user_id)) then
    issues:=array_append(issues,'Existing completion records: use a history-aware revision workflow');
  end if;
  if exists(select 1 from public.athlete_overrides o where o.programme_week_id=d.id
      or o.training_day_id in (select id from public.training_days where programme_week_id=d.id)
      or o.session_block_id in (select sb.id from public.session_blocks sb join public.training_days td on td.id=sb.training_day_id where td.programme_week_id=d.id))
     or exists(select 1 from public.cohort_overrides o where o.programme_week_id=d.id
      or o.training_day_id in (select id from public.training_days where programme_week_id=d.id)
      or o.session_block_id in (select sb.id from public.session_blocks sb join public.training_days td on td.id=sb.training_day_id where td.programme_week_id=d.id)) then
    issues:=array_append(issues,'Existing overrides require separate review');
  end if;
  -- Preserve IDs: require identical unique day keys and equal block counts, with unambiguous order.
  if exists(
    with day_shape as (
      select t.programme_week_id,t.day_key,count(*) as days,
      sum((select count(*) from public.session_blocks b where b.training_day_id=t.id)) as blocks
      from public.training_days t where t.programme_week_id in(s.id,d.id)
      group by t.programme_week_id,t.day_key
    ), x as (select * from day_shape where programme_week_id=s.id),
    y as (select * from day_shape where programme_week_id=d.id)
    select 1 from x full join y using(day_key)
      where x.days is distinct from 1::bigint or y.days is distinct from 1::bigint
         or x.blocks is distinct from y.blocks or x.blocks=0
  ) or exists(
    select 1 from public.session_blocks b join public.training_days t on t.id=b.training_day_id
      where t.programme_week_id in(s.id,d.id)
      group by b.training_day_id,b.sort_order having count(*)>1 or b.sort_order is null
  ) then issues:=array_append(issues,'Day or block shape differs: automatic ID-preserving revision refused'); end if;
  if exists(select 1 from public.session_blocks sb join public.training_days td on td.id=sb.training_day_id where td.programme_week_id=s.id and sb.content->'preparation' ? 'routineIds') then issues:=array_append(issues,'Embedded routine day references require a reviewed remapping before saved-week revision'); end if;
  select count(*) into source_days from public.training_days where programme_week_id=s.id;
  select count(*) into source_blocks from public.session_blocks b join public.training_days t on t.id=b.training_day_id where t.programme_week_id=s.id;
  if source_days<>7 or source_blocks=0 then issues:=array_append(issues,'Source must contain seven days and workout blocks'); end if;
  for v_block in select sb.content,sb.title from public.session_blocks sb join public.training_days td on td.id=sb.training_day_id where td.programme_week_id=s.id loop
    for issue in select * from delivery_private.block_issues(v_block.content) union all select * from delivery_private.saved_block_video_issues(v_block.content) loop
      issues:=array_append(issues,coalesce(v_block.title,'Workout')||': '||issue);
    end loop;
  end loop;
  r:=delivery_private.review_week('athlete',a.id,d.week_number);
  if (r->>'week_id')::uuid is distinct from d.id then issues:=array_append(issues,'Destination assignment changed'); end if;
  issues:=issues||array(select jsonb_array_elements_text(r->'issues'));
  return jsonb_build_object('issues',issues,'source_week_id',s.id,'destination_week_id',d.id,
    'week_number',d.week_number,'source_days',source_days,'source_blocks',source_blocks,'source_snapshot',delivery_private.week_snapshot(s),
    'approval_revision',encode(sha256(convert_to(jsonb_build_array(delivery_private.week_snapshot(s),r->>'revision',a.id,d.id)::text,'UTF8')),'hex'));
end $core$;
revoke all on function delivery_private.core_review_saved_week_revision(uuid,uuid,uuid,text) from public,anon,authenticated,service_role;
create function delivery_private.core_commit_saved_week_revision(p_source uuid, p_athlete uuid, p_destination uuid, p_approved_revision text, p_channel text)
returns jsonb language plpgsql security invoker set search_path to pg_catalog,public as $core$
declare r jsonb; s public.programme_weeks; d public.programme_weeks; old_version uuid; result jsonb;
begin
  perform delivery_private.require_publication_actor(p_channel);
  perform pg_advisory_xact_lock(81234,718);
  lock table public.athletes,public.cohorts,public.programme_weeks in share row exclusive mode;
  lock table public.programmes,public.programme_tiers,public.exercises,public.weekly_checkin_holds in share mode;
  lock table public.training_days,public.session_blocks in share row exclusive mode;
  lock table public.workout_item_completions,public.athlete_overrides,public.cohort_overrides in share mode;
  select op.result into result from delivery_private.saved_week_revision_operations op
    where op.source_week_id=p_source and op.athlete_id=p_athlete and op.destination_week_id=p_destination
      and op.approval_revision=p_approved_revision;
  if found then
    -- A replay is the original receipt, never a fresh delivery verification.
    return result||jsonb_build_object('replayed',true,'requires_delivery_verification',true);
  end if;
  r:=delivery_private.core_review_saved_week_revision(p_source,p_athlete,p_destination,p_channel);
  if jsonb_array_length(r->'issues')<>0 then raise exception 'Revision blocked: %',r->'issues'; end if;
  if p_approved_revision is null or p_approved_revision is distinct from r->>'approval_revision' then
    raise exception 'Source, recipient or destination changed; review again';
  end if;
  select * into strict s from public.programme_weeks where id=p_source;
  select * into strict d from public.programme_weeks where id=p_destination;
  insert into public.programme_versions(programme_week_id,snapshot,change_note,changed_by)
    values(d.id,jsonb_build_object('type','before_saved_week_revision','data',delivery_private.week_snapshot(d)),
    'Previous version before approved saved draft revision',auth.uid()) returning id into old_version;
  update public.programme_weeks set phase=s.phase,weekly_objective=s.weekly_objective,running_focus=s.running_focus,
    strength_focus=s.strength_focus,event_focus=s.event_focus,athlete_education=s.athlete_education,updated_at=now() where id=d.id;
  update public.training_days t set title=x.title,intensity=x.intensity,objective=x.objective,duration=x.duration,
    sort_order=x.sort_order,playlist_id=x.playlist_id,playlist_url=x.playlist_url
    from public.training_days x where t.programme_week_id=d.id and x.programme_week_id=s.id and t.day_key=x.day_key;
  with src as (
    select b.*,t.day_key,row_number() over(partition by t.day_key order by b.sort_order,b.id) as pos
    from public.session_blocks b join public.training_days t on t.id=b.training_day_id where t.programme_week_id=s.id
  ), dst as (
    select b.id,t.day_key,row_number() over(partition by t.day_key order by b.sort_order,b.id) as pos
    from public.session_blocks b join public.training_days t on t.id=b.training_day_id where t.programme_week_id=d.id
  )
  update public.session_blocks b set block_type=x.block_type,title=x.title,saved_block_id=x.saved_block_id,
    content=x.content,athlete_note=x.athlete_note,staff_note=x.staff_note,admin_note=x.admin_note
    from src x join dst y using(day_key,pos) where b.id=y.id;
  if delivery_private.saved_revision_payload(s.id) is distinct from delivery_private.saved_revision_payload(d.id) then
    raise exception 'Saved payload does not match destination readback';
  end if;
  -- Re-review the new payload and use the existing publisher in this same transaction.
  r:=delivery_private.review_week('athlete',p_athlete,d.week_number);
  if jsonb_array_length(r->'issues')<>0 then raise exception 'Publication blocked: %',r->'issues'; end if;
  result:=delivery_private.core_commit_week('athlete',p_athlete,d.week_number,d.id,r->>'revision',p_channel);
  result:=result||jsonb_build_object('previous_version_id',old_version,'source_week_id',s.id,'replayed',false,'requires_delivery_verification',true);
  insert into delivery_private.saved_week_revision_operations(source_week_id,athlete_id,destination_week_id,approval_revision,result,approved_by,approved_via,approved_db_role)
    values(s.id,p_athlete,d.id,p_approved_revision,result,auth.uid(),p_channel,case when p_channel='management_connection' then session_user::text end);
  return result;
end $core$;
revoke all on function delivery_private.core_commit_saved_week_revision(uuid,uuid,uuid,text,text) from public,anon,authenticated,service_role;
create function delivery_private.core_review_qa_mirror(p_source uuid, p_qa_athlete uuid, p_label text, p_channel text)
returns jsonb language plpgsql stable security invoker set search_path to pg_catalog,public as $core$
declare a public.athletes; s public.programme_weeks; p public.programmes; target_week public.programme_weeks;
 slot int; n int; issues text[]:='{}'; v_block record; issue text; library_hash text; target_snapshot jsonb;
begin
 perform delivery_private.require_publication_actor(p_channel);
 if nullif(btrim(p_label),'') is null or length(p_label)>160 then raise exception 'Supply a clear QA preview label'; end if;
 select * into strict a from public.athletes where id=p_qa_athlete;
 if not exists(select 1 from delivery_private.qa_preview_targets q where q.athlete_id=a.id and q.programme_id=a.programme_id and q.enabled)
   or a.athlete_type is distinct from 'private' or a.organization_id is not null or a.cohort_id is not null
   or a.parent_user_id is not null or a.athlete_user_id is null or a.access_status is distinct from 'active'
   or a.access_reason is distinct from 'complimentary' or a.payment_status is distinct from 'not_required' then
   raise exception 'Select the configured isolated QA athlete';
 end if;
 select * into strict p from public.programmes where id=a.programme_id;
 if p.status is distinct from 'live' or exists(select 1 from public.athletes x where x.programme_id=p.id and x.id<>a.id)
   or exists(select 1 from public.cohorts x where x.programme_id=p.id)
   or exists(select 1 from public.programme_tiers t where t.programme_id=p.id) then
   raise exception 'QA programme is not isolated';
 end if;
 select * into strict s from public.programme_weeks where id=p_source;
 if s.status not in ('draft','scheduled') or s.published_at is not null or not exists(select 1 from public.programmes where id=s.programme_id and status='live') or (select count(*) from public.programme_weeks where programme_id=s.programme_id and tier_id is not distinct from s.tier_id and week_number=s.week_number)<>1 then
   raise exception 'Select a unique saved unpublished draft from a live programme';
 end if;
 if a.current_week is null or a.current_week<1 or p.duration_weeks is null then raise exception 'QA assignment needs review'; end if;
 if exists(select 1 from public.week_delivery_receipts r join public.programme_weeks w on w.id=r.programme_week_id where r.target_type='athlete' and r.target_id=a.id and w.programme_id=p.id and w.week_number=a.current_week and r.verified_at is null) then
  issues:=array_append(issues,'Verify the current QA preview before advancing');
 end if;
 select candidate into slot from generate_series(a.current_week+1,520) candidate
 where not(s.programme_id=p.id and candidate=s.week_number)
 and (select count(*) from public.programme_weeks w where w.programme_id=p.id and w.tier_id is null and w.week_number=candidate)<=1
 and not exists(select 1 from public.programme_weeks w where w.programme_id=p.id and w.tier_id is null and w.week_number=candidate and
  (w.status is distinct from 'draft' or w.published_at is not null or w.verification_status='verified'
   or exists(select 1 from public.training_days t where t.programme_week_id=w.id)
   or exists(select 1 from public.athlete_overrides o where o.programme_week_id=w.id)
   or exists(select 1 from public.cohort_overrides o where o.programme_week_id=w.id)
   or exists(select 1 from public.week_delivery_receipts r where r.programme_week_id=w.id)))
 and not exists(select 1 from public.workout_item_completions x where x.week_number=candidate and (x.athlete_id=a.id or x.user_id=a.athlete_user_id))
 order by candidate limit 1;
 if slot is null then raise exception 'QA preview history limit reached; archive and provision a new isolated preview programme'; end if;
 if exists(select 1 from public.weekly_checkin_holds h where h.athlete_id=a.id and h.released_at is null) then
   issues:=array_append(issues,'QA athlete has an open readiness hold');
 end if;
 select count(*) into n from public.programme_weeks w where w.programme_id=p.id and w.tier_id is null and w.week_number=slot;
 if n>1 then raise exception 'Ambiguous QA preview slot'; end if;
 if n=1 then
   select * into strict target_week from public.programme_weeks w where w.programme_id=p.id and w.tier_id is null and w.week_number=slot;
   if target_week.status is distinct from 'draft' or target_week.published_at is not null
     or target_week.verification_status='verified' or exists(select 1 from public.training_days t where t.programme_week_id=target_week.id)
     or exists(select 1 from public.athlete_overrides o where o.programme_week_id=target_week.id)
     or exists(select 1 from public.cohort_overrides o where o.programme_week_id=target_week.id)
     or exists(select 1 from public.week_delivery_receipts r where r.programme_week_id=target_week.id) then
       issues:=array_append(issues,'Next QA preview slot contains existing work');
   end if;
   target_snapshot:=to_jsonb(target_week);
 end if;
 if exists(select 1 from public.workout_item_completions x where x.week_number=slot and
   (x.athlete_id=a.id or x.user_id=a.athlete_user_id)) then
   issues:=array_append(issues,'QA slot has completion history');
 end if;
 if (select count(*) from public.training_days where programme_week_id=s.id) not between 1 and 7
   or (select count(distinct day_key) from public.training_days where programme_week_id=s.id)<>(select count(*) from public.training_days where programme_week_id=s.id)
   or exists(select 1 from public.training_days t where t.programme_week_id=s.id and not exists(select 1 from public.session_blocks b where b.training_day_id=t.id))
   or exists(select 1 from public.session_blocks b join public.training_days t on t.id=b.training_day_id
     where t.programme_week_id=s.id group by b.training_day_id,b.sort_order having count(*)>1 or b.sort_order is null) then
     issues:=array_append(issues,'Source must have one to seven unique days and unambiguous populated blocks');
 end if;
 if exists(select 1 from public.session_blocks sb join public.training_days td on td.id=sb.training_day_id where td.programme_week_id=s.id and sb.content->'preparation' ? 'routineIds') then issues:=array_append(issues,'Embedded routine day references require a reviewed remapping before QA copying'); end if;
 for v_block in select b.content,b.title from public.session_blocks b join public.training_days t on t.id=b.training_day_id where t.programme_week_id=s.id loop
   for issue in select * from delivery_private.block_issues(v_block.content) union all select * from delivery_private.saved_block_video_issues(v_block.content) loop
     issues:=array_append(issues,coalesce(v_block.title,'Workout')||': '||issue);
   end loop;
 end loop;
 select md5(coalesce(jsonb_agg(jsonb_build_array(code,name,active,video_url,video_id) order by code,id)::text,'')) into library_hash from public.exercises;
 return jsonb_build_object('issues',issues,'source_week_id',s.id,'qa_athlete_id',a.id,'preview_week_number',slot,
   'source_week_number',s.week_number,'preview_label',p_label,'source_snapshot',delivery_private.week_snapshot(s),'days',(select count(*) from public.training_days where programme_week_id=s.id),
   'approval_revision',encode(sha256(convert_to(jsonb_build_array(delivery_private.week_snapshot(s),a.id,a.programme_id,
     a.athlete_user_id,a.current_week,p.duration_weeks,slot,p_label,target_snapshot,library_hash)::text,'UTF8')),'hex'));
end $core$;
revoke all on function delivery_private.core_review_qa_mirror(uuid,uuid,text,text) from public,anon,authenticated,service_role;
create function delivery_private.core_commit_qa_mirror(p_source uuid, p_qa_athlete uuid, p_label text, p_approved_revision text, p_channel text)
returns jsonb language plpgsql security invoker set search_path to pg_catalog,public as $core$
declare r jsonb; copied jsonb; result jsonb; slot int; target_id uuid;
begin
 perform delivery_private.require_publication_actor(p_channel);
 perform pg_advisory_xact_lock(81234,718);
 lock table public.athletes,public.cohorts,public.programme_weeks in share row exclusive mode;
 lock table public.programmes in share row exclusive mode;
 lock table public.programme_tiers,public.exercises,public.weekly_checkin_holds in share mode;
 lock table public.training_days,public.session_blocks in share row exclusive mode;
 lock table public.workout_item_completions,public.athlete_overrides,public.cohort_overrides,delivery_private.qa_preview_targets in share mode;
 select op.result into result from delivery_private.qa_mirror_operations op where op.source_week_id=p_source
   and op.qa_athlete_id=p_qa_athlete and op.approval_revision=p_approved_revision;
 if found then
   if result->>'preview_label' is distinct from p_label then raise exception 'Replay label differs from approved label'; end if;
   return result||jsonb_build_object('replayed',true,'requires_delivery_verification',true);
 end if;
 r:=delivery_private.core_review_qa_mirror(p_source,p_qa_athlete,p_label,p_channel);
 if jsonb_array_length(r->'issues')<>0 then raise exception 'QA mirror blocked: %',r->'issues'; end if;
 if p_approved_revision is null or p_approved_revision is distinct from r->>'approval_revision' then raise exception 'QA review changed; review again'; end if;
 slot:=(r->>'preview_week_number')::int;
 update public.programmes set duration_weeks=greatest(duration_weeks,slot) where id=(select programme_id from public.athletes where id=p_qa_athlete);
 copied:=delivery_private.core_copy_programme_week(p_source,slot,(select programme_id from public.athletes where id=p_qa_athlete),p_channel);
 target_id:=(copied->>'target_week_id')::uuid;
 if target_id is null or target_id=p_source or delivery_private.saved_revision_payload(p_source) is distinct from delivery_private.saved_revision_payload(target_id) then
   raise exception 'QA source and copied payload do not match';
 end if;
 update public.programme_weeks set phase=p_label,updated_at=now() where id=target_id;
 r:=delivery_private.review_isolated_qa_delivery(p_qa_athlete,slot);
 if (r->>'week_id')::uuid is distinct from target_id or jsonb_array_length(r->'issues')<>0 then raise exception 'QA publication blocked: %',r->'issues'; end if;
 result:=delivery_private.core_commit_week('athlete',p_qa_athlete,slot,target_id,r->>'revision',p_channel,true);
 result:=result||jsonb_build_object('source_week_id',p_source,'preview_label',p_label,'replayed',false,'requires_delivery_verification',true);
 insert into delivery_private.qa_mirror_operations(source_week_id,qa_athlete_id,approval_revision,result,approved_by,approved_via,approved_db_role)
 values(p_source,p_qa_athlete,p_approved_revision,result,auth.uid(),p_channel,case when p_channel='management_connection' then session_user::text end);
 return result;
end $core$;
revoke all on function delivery_private.core_commit_qa_mirror(uuid,uuid,text,text,text) from public,anon,authenticated,service_role;
create function delivery_private.core_review_combined_publication(p_source uuid, p_athlete uuid, p_destination uuid, p_qa_athlete uuid, p_label text, p_channel text)
returns jsonb language plpgsql stable security invoker set search_path to pg_catalog,public as $core$
declare live_review jsonb; qa_review jsonb; s public.programme_weeks; target_name text; plan jsonb; video_count integer;
begin
 perform delivery_private.require_publication_actor(p_channel);
 if p_athlete is not distinct from p_qa_athlete then raise exception 'Live athlete and QA recipient must be distinct'; end if;
 live_review:=delivery_private.core_review_saved_week_revision(p_source,p_athlete,p_destination,p_channel);
 qa_review:=delivery_private.core_review_qa_mirror(p_source,p_qa_athlete,p_label,p_channel);
 select * into strict s from public.programme_weeks where id=p_source;
 select coalesce(nullif(display_name,''),full_name) into strict target_name from public.athletes where id=p_athlete;
 select jsonb_agg(jsonb_build_object('day',t.day_key,'title',t.title,'blocks',
   (select jsonb_agg(jsonb_build_object('title',b.title,'content',b.content) order by b.sort_order,b.id)
    from public.session_blocks b where b.training_day_id=t.id)) order by t.sort_order,t.day_key)
 into plan from public.training_days t where t.programme_week_id=s.id;
 select count(*) into video_count from public.training_days t join public.session_blocks b on b.training_day_id=t.id
 cross join lateral jsonb_array_elements(case when jsonb_typeof(b.content->'prescriptions')='array' then b.content->'prescriptions' else '[]'::jsonb end) p(item)
 where t.programme_week_id=s.id and nullif(btrim(p.item->>'exerciseCode'),'') is not null;
 return jsonb_build_object('exercise_video_mappings',video_count,'live',live_review,'qa',qa_review,'athlete_name',target_name,'phase',s.phase,
   'plan',plan,'issues',coalesce(live_review->'issues','[]'::jsonb)||coalesce(qa_review->'issues','[]'::jsonb));
end $core$;
revoke all on function delivery_private.core_review_combined_publication(uuid,uuid,uuid,uuid,text,text) from public,anon,authenticated,service_role;
create function delivery_private.core_commit_combined_publication(p_source uuid, p_athlete uuid, p_destination uuid, p_qa_athlete uuid, p_label text, p_live_revision text, p_qa_revision text, p_channel text)
returns jsonb language plpgsql security invoker set search_path to pg_catalog,public as $core$
declare live_result jsonb; qa_result jsonb;
begin
 perform delivery_private.require_publication_actor(p_channel);
 if p_athlete is not distinct from p_qa_athlete then raise exception 'Live athlete and QA recipient must be distinct'; end if;
 perform pg_advisory_xact_lock(81234,718);
 -- Both functions re-check the exact approved revision under locks.
 -- If either rejects, PostgreSQL rolls back both mutations and both receipts.
 live_result:=delivery_private.core_commit_saved_week_revision(p_source,p_athlete,p_destination,p_live_revision,p_channel);
 qa_result:=delivery_private.core_commit_qa_mirror(p_source,p_qa_athlete,p_label,p_qa_revision,p_channel);
 return jsonb_build_object('live',live_result,'qa',qa_result,'requires_delivery_verification',true);
end $core$;
revoke all on function delivery_private.core_commit_combined_publication(uuid,uuid,uuid,uuid,text,text,text,text) from public,anon,authenticated,service_role;
create function delivery_private.core_copy_programme_week(p_source_week_id uuid, p_target_week_number integer, p_target_programme uuid, p_channel text)
returns jsonb language plpgsql security invoker set search_path to pg_catalog,public as $core$
declare
  v_source public.programme_weeks%rowtype;
  v_target_id uuid;
  v_target_number integer;
  v_existing_days integer := 0;
  v_source_days integer := 0;
  v_source_blocks integer := 0;
  v_day record;
  v_new_day_id uuid;
  v_days_written integer := 0;
  v_blocks_written integer := 0;
begin
  perform delivery_private.require_publication_actor(p_channel);

  select * into v_source
  from public.programme_weeks
  where id = p_source_week_id;

  if not found then
    raise exception 'Source programme week not found';
  end if;

  select count(*) into v_source_days
  from public.training_days td
  where td.programme_week_id=v_source.id;

  select count(*) into v_source_blocks
  from public.session_blocks sb
  join public.training_days td on td.id=sb.training_day_id
  where td.programme_week_id=v_source.id;

  if v_source_days=0 or v_source_blocks=0 then
    raise exception 'Source week is incomplete and cannot be copied';
  end if;

  v_target_number := coalesce(p_target_week_number, v_source.week_number + 1);
  if v_target_number < 1 then
    raise exception 'Target week must be 1 or greater';
  end if;

  select pw.id into v_target_id
  from public.programme_weeks pw
  where pw.programme_id = p_target_programme
    and pw.tier_id is null
    and pw.week_number = v_target_number
  order by pw.created_at
  limit 1;

  if v_target_id is not null then
    select count(*) into v_existing_days
    from public.training_days td
    where td.programme_week_id = v_target_id;

    if v_existing_days > 0 then
      raise exception 'Target Week % already contains training days', v_target_number;
    end if;

    update public.programme_weeks
    set phase = v_source.phase,
        weekly_objective = v_source.weekly_objective,
        running_focus = v_source.running_focus,
        strength_focus = v_source.strength_focus,
        event_focus = v_source.event_focus,
        athlete_education = v_source.athlete_education,
        status = 'draft',
        verification_status = 'needs_verification',
        scheduled_for = null,
        published_at = null,
        updated_at = now()
    where id = v_target_id;
  else
    insert into public.programme_weeks (
      programme_id,tier_id,week_number,phase,weekly_objective,
      running_focus,strength_focus,event_focus,athlete_education,
      status,verification_status,scheduled_for,published_at
    )
    values (
      p_target_programme,null,v_target_number,v_source.phase,v_source.weekly_objective,
      v_source.running_focus,v_source.strength_focus,v_source.event_focus,v_source.athlete_education,
      'draft','needs_verification',null,null
    )
    returning id into v_target_id;
  end if;

  for v_day in
    select *
    from public.training_days
    where programme_week_id = v_source.id
    order by sort_order,id
  loop
    insert into public.training_days (
      programme_week_id,day_key,title,intensity,objective,duration,sort_order,playlist_id,playlist_url
    )
    values (
      v_target_id,v_day.day_key,v_day.title,v_day.intensity,v_day.objective,v_day.duration,
      v_day.sort_order,v_day.playlist_id,v_day.playlist_url
    )
    returning id into v_new_day_id;

    v_days_written := v_days_written + 1;

    insert into public.session_blocks (
      training_day_id,block_type,title,sort_order,saved_block_id,content,athlete_note,staff_note,admin_note
    )
    select
      v_new_day_id,block_type,title,sort_order,saved_block_id,content,athlete_note,staff_note,admin_note
    from public.session_blocks
    where training_day_id = v_day.id
    order by sort_order,id;

    get diagnostics v_existing_days = row_count;
    v_blocks_written := v_blocks_written + v_existing_days;
  end loop;

  return jsonb_build_object(
    'ok',true,'target_week_id',v_target_id,'target_week_number',v_target_number,
    'days_written',v_days_written,'blocks_written',v_blocks_written
  );
end;
$core$;
revoke all on function delivery_private.core_copy_programme_week(uuid,integer,uuid,text) from public,anon,authenticated,service_role;
create or replace function public.admin_commit_week(p_target_type text, p_target_id uuid, p_week_number integer, p_week_id uuid, p_approved_revision text)
returns jsonb language plpgsql security definer set search_path to pg_catalog,public as $wrapper$
begin
 perform delivery_private.require_coach();
 return delivery_private.core_commit_week(p_target_type,p_target_id,p_week_number,p_week_id,p_approved_revision,'coach_account');
end $wrapper$;
revoke all on function public.admin_commit_week(text,uuid,integer,uuid,text) from public,anon,authenticated,service_role;
grant execute on function public.admin_commit_week(text,uuid,integer,uuid,text) to authenticated;
create or replace function public.admin_review_saved_week_revision(p_source uuid, p_athlete uuid, p_destination uuid)
returns jsonb language plpgsql stable security definer set search_path to pg_catalog,public as $wrapper$
begin
 perform delivery_private.require_coach();
 return delivery_private.core_review_saved_week_revision(p_source,p_athlete,p_destination,'coach_account');
end $wrapper$;
revoke all on function public.admin_review_saved_week_revision(uuid,uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function public.admin_review_saved_week_revision(uuid,uuid,uuid) to authenticated;
create or replace function public.admin_commit_saved_week_revision(p_source uuid, p_athlete uuid, p_destination uuid, p_approved_revision text)
returns jsonb language plpgsql security definer set search_path to pg_catalog,public as $wrapper$
begin
 perform delivery_private.require_coach();
 return delivery_private.core_commit_saved_week_revision(p_source,p_athlete,p_destination,p_approved_revision,'coach_account');
end $wrapper$;
revoke all on function public.admin_commit_saved_week_revision(uuid,uuid,uuid,text) from public,anon,authenticated,service_role;
grant execute on function public.admin_commit_saved_week_revision(uuid,uuid,uuid,text) to authenticated;
create or replace function public.admin_review_qa_mirror(p_source uuid, p_qa_athlete uuid, p_label text)
returns jsonb language plpgsql stable security definer set search_path to pg_catalog,public as $wrapper$
begin
 perform delivery_private.require_coach();
 return delivery_private.core_review_qa_mirror(p_source,p_qa_athlete,p_label,'coach_account');
end $wrapper$;
revoke all on function public.admin_review_qa_mirror(uuid,uuid,text) from public,anon,authenticated,service_role;
grant execute on function public.admin_review_qa_mirror(uuid,uuid,text) to authenticated;
create or replace function public.admin_commit_qa_mirror(p_source uuid, p_qa_athlete uuid, p_label text, p_approved_revision text)
returns jsonb language plpgsql security definer set search_path to pg_catalog,public as $wrapper$
begin
 perform delivery_private.require_coach();
 return delivery_private.core_commit_qa_mirror(p_source,p_qa_athlete,p_label,p_approved_revision,'coach_account');
end $wrapper$;
revoke all on function public.admin_commit_qa_mirror(uuid,uuid,text,text) from public,anon,authenticated,service_role;
grant execute on function public.admin_commit_qa_mirror(uuid,uuid,text,text) to authenticated;
create or replace function public.admin_review_combined_publication(p_source uuid, p_athlete uuid, p_destination uuid, p_qa_athlete uuid, p_label text)
returns jsonb language plpgsql stable security definer set search_path to pg_catalog,public as $wrapper$
begin
 perform delivery_private.require_coach();
 return delivery_private.core_review_combined_publication(p_source,p_athlete,p_destination,p_qa_athlete,p_label,'coach_account');
end $wrapper$;
revoke all on function public.admin_review_combined_publication(uuid,uuid,uuid,uuid,text) from public,anon,authenticated,service_role;
grant execute on function public.admin_review_combined_publication(uuid,uuid,uuid,uuid,text) to authenticated;
create or replace function public.admin_commit_combined_publication(p_source uuid, p_athlete uuid, p_destination uuid, p_qa_athlete uuid, p_label text, p_live_revision text, p_qa_revision text)
returns jsonb language plpgsql security definer set search_path to pg_catalog,public as $wrapper$
begin
 perform delivery_private.require_coach();
 return delivery_private.core_commit_combined_publication(p_source,p_athlete,p_destination,p_qa_athlete,p_label,p_live_revision,p_qa_revision,'coach_account');
end $wrapper$;
revoke all on function public.admin_commit_combined_publication(uuid,uuid,uuid,uuid,text,text,text) from public,anon,authenticated,service_role;
grant execute on function public.admin_commit_combined_publication(uuid,uuid,uuid,uuid,text,text,text) to authenticated;
create function delivery_private.management_commit_week(p_target_type text, p_target_id uuid, p_week_number integer, p_week_id uuid, p_approved_revision text) returns jsonb language plpgsql security invoker set search_path to pg_catalog,public as $entry$
begin
 perform delivery_private.require_publication_actor('management_connection');
 return delivery_private.core_commit_week(p_target_type,p_target_id,p_week_number,p_week_id,p_approved_revision,'management_connection');
end $entry$;
revoke all on function delivery_private.management_commit_week(text,uuid,integer,uuid,text) from public,anon,authenticated,service_role;
grant execute on function delivery_private.management_commit_week(text,uuid,integer,uuid,text) to postgres;
create function delivery_private.management_review_saved_week_revision(p_source uuid, p_athlete uuid, p_destination uuid) returns jsonb language plpgsql stable security invoker set search_path to pg_catalog,public as $entry$
begin
 perform delivery_private.require_publication_actor('management_connection');
 return delivery_private.core_review_saved_week_revision(p_source,p_athlete,p_destination,'management_connection');
end $entry$;
revoke all on function delivery_private.management_review_saved_week_revision(uuid,uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function delivery_private.management_review_saved_week_revision(uuid,uuid,uuid) to postgres;
create function delivery_private.management_commit_saved_week_revision(p_source uuid, p_athlete uuid, p_destination uuid, p_approved_revision text) returns jsonb language plpgsql security invoker set search_path to pg_catalog,public as $entry$
begin
 perform delivery_private.require_publication_actor('management_connection');
 return delivery_private.core_commit_saved_week_revision(p_source,p_athlete,p_destination,p_approved_revision,'management_connection');
end $entry$;
revoke all on function delivery_private.management_commit_saved_week_revision(uuid,uuid,uuid,text) from public,anon,authenticated,service_role;
grant execute on function delivery_private.management_commit_saved_week_revision(uuid,uuid,uuid,text) to postgres;
create function delivery_private.management_review_qa_mirror(p_source uuid, p_qa_athlete uuid, p_label text) returns jsonb language plpgsql stable security invoker set search_path to pg_catalog,public as $entry$
begin
 perform delivery_private.require_publication_actor('management_connection');
 return delivery_private.core_review_qa_mirror(p_source,p_qa_athlete,p_label,'management_connection');
end $entry$;
revoke all on function delivery_private.management_review_qa_mirror(uuid,uuid,text) from public,anon,authenticated,service_role;
grant execute on function delivery_private.management_review_qa_mirror(uuid,uuid,text) to postgres;
create function delivery_private.management_commit_qa_mirror(p_source uuid, p_qa_athlete uuid, p_label text, p_approved_revision text) returns jsonb language plpgsql security invoker set search_path to pg_catalog,public as $entry$
begin
 perform delivery_private.require_publication_actor('management_connection');
 return delivery_private.core_commit_qa_mirror(p_source,p_qa_athlete,p_label,p_approved_revision,'management_connection');
end $entry$;
revoke all on function delivery_private.management_commit_qa_mirror(uuid,uuid,text,text) from public,anon,authenticated,service_role;
grant execute on function delivery_private.management_commit_qa_mirror(uuid,uuid,text,text) to postgres;
create function delivery_private.management_review_combined_publication(p_source uuid, p_athlete uuid, p_destination uuid, p_qa_athlete uuid, p_label text) returns jsonb language plpgsql stable security invoker set search_path to pg_catalog,public as $entry$
begin
 perform delivery_private.require_publication_actor('management_connection');
 return delivery_private.core_review_combined_publication(p_source,p_athlete,p_destination,p_qa_athlete,p_label,'management_connection');
end $entry$;
revoke all on function delivery_private.management_review_combined_publication(uuid,uuid,uuid,uuid,text) from public,anon,authenticated,service_role;
grant execute on function delivery_private.management_review_combined_publication(uuid,uuid,uuid,uuid,text) to postgres;
create function delivery_private.management_commit_combined_publication(p_source uuid, p_athlete uuid, p_destination uuid, p_qa_athlete uuid, p_label text, p_live_revision text, p_qa_revision text) returns jsonb language plpgsql security invoker set search_path to pg_catalog,public as $entry$
begin
 perform delivery_private.require_publication_actor('management_connection');
 return delivery_private.core_commit_combined_publication(p_source,p_athlete,p_destination,p_qa_athlete,p_label,p_live_revision,p_qa_revision,'management_connection');
end $entry$;
revoke all on function delivery_private.management_commit_combined_publication(uuid,uuid,uuid,uuid,text,text,text) from public,anon,authenticated,service_role;
grant execute on function delivery_private.management_commit_combined_publication(uuid,uuid,uuid,uuid,text,text,text) to postgres;
create function delivery_private.management_review_week(p_target_type text,p_target_id uuid,p_week_number integer) returns jsonb language plpgsql stable security invoker set search_path to pg_catalog,public as $review$
begin
 perform delivery_private.require_publication_actor('management_connection');
 return delivery_private.review_week(p_target_type,p_target_id,p_week_number);
end $review$;
revoke all on function delivery_private.management_review_week(text,uuid,integer) from public,anon,authenticated,service_role;
grant execute on function delivery_private.management_review_week(text,uuid,integer) to postgres;
-- Database-side verification is deliberately separate from recipient service verification.
-- Never stamp verified_at here: verify-week-delivery still owns that field.
alter table public.week_delivery_receipts add column database_verified_at timestamptz;
create function delivery_private.management_verify_publication(p_receipt uuid)
returns jsonb language plpgsql security invoker set search_path to pg_catalog,public as $verify$
declare r public.week_delivery_receipts; w public.programme_weeks; v jsonb; snapshot jsonb; counts jsonb; stamp timestamptz;
begin
 perform delivery_private.require_publication_actor('management_connection');
 perform pg_advisory_xact_lock(81234,718);
 lock table public.athletes,public.cohorts,public.programme_weeks,public.programmes,public.programme_tiers,public.training_days,public.session_blocks,public.exercises,public.weekly_checkin_holds in share mode;
 select * into strict r from public.week_delivery_receipts where id=p_receipt for update;
 select * into strict w from public.programme_weeks where id=r.programme_week_id;
 select pv.snapshot into strict snapshot from public.programme_versions pv where pv.id=r.version_id;
 v:=delivery_private.review_week(r.target_type,r.target_id,w.week_number);
 if snapshot->>'type' is distinct from 'approved_week' or snapshot->'data' is distinct from delivery_private.week_snapshot(w)
   or v->>'revision' is distinct from r.revision or (v->>'current_week')::int is distinct from w.week_number
   or jsonb_array_length(v->'issues')<>0 or w.status not in ('live','completed') or w.verification_status is distinct from 'verified' or w.published_at is null then
   raise exception 'Published assignment, content, or library has changed; review the recipient';
 end if;
 if exists(select 1 from public.training_days d join public.session_blocks b on b.training_day_id=d.id cross join lateral delivery_private.saved_block_video_issues(b.content) where d.programme_week_id=w.id) then
   raise exception 'A published prescription video is invalid';
 end if;
 select jsonb_build_object('days',(select count(*) from public.training_days where programme_week_id=w.id),
   'blocks',count(*),'exercise_video_mappings',coalesce(sum((select count(*) from jsonb_array_elements(case when jsonb_typeof(b.content->'prescriptions')='array' then b.content->'prescriptions' else '[]'::jsonb end) p where nullif(btrim(p->>'exerciseCode'),'') is not null)),0))
 into counts from public.session_blocks b join public.training_days d on d.id=b.training_day_id where d.programme_week_id=w.id;
 update public.week_delivery_receipts set database_verified_at=now() where id=r.id returning database_verified_at into stamp;
 return counts||jsonb_build_object('receipt_id',r.id,'week_id',w.id,'week_number',w.week_number,'approved_via',r.approved_via,'database_verified_at',stamp,'recipient_service_verified_at',r.verified_at,'requires_delivery_verification',r.verified_at is null);
end $verify$;
revoke all on function delivery_private.management_verify_publication(uuid) from public,anon,authenticated,service_role;
grant execute on function delivery_private.management_verify_publication(uuid) to postgres;
-- Fresh assigned private or cohort draft + isolated QA copy. Copy first, then
-- publish the source, so its approved unpublished status is still true for QA.
create function delivery_private.core_review_assigned_week_and_qa(p_target_type text,p_target_id uuid,p_week_number integer,p_week_id uuid,p_qa_athlete uuid,p_label text,p_channel text)
returns jsonb language plpgsql stable security invoker set search_path to pg_catalog,public as $review$
declare live jsonb; qa jsonb; w public.programme_weeks; issues jsonb;
begin
 perform delivery_private.require_publication_actor(p_channel);
 if p_target_type='athlete' and p_target_id=p_qa_athlete then raise exception 'Live recipient must be distinct from QA'; end if;
 select * into strict w from public.programme_weeks where id=p_week_id;
 if w.published_at is not null or w.status not in ('draft','scheduled') then raise exception 'Use the revision workflow for an already published week'; end if;
 live:=delivery_private.review_week(p_target_type,p_target_id,p_week_number);
 if (live->>'week_id')::uuid is distinct from p_week_id then raise exception 'Selected draft is not assigned to this recipient'; end if;
 qa:=delivery_private.core_review_qa_mirror(p_week_id,p_qa_athlete,p_label,p_channel);
 return jsonb_build_object('live',live,'qa',qa,'issues',(live->'issues')||(qa->'issues'));
end $review$;
revoke all on function delivery_private.core_review_assigned_week_and_qa(text,uuid,integer,uuid,uuid,text,text) from public,anon,authenticated,service_role;
create function delivery_private.core_commit_assigned_week_and_qa(p_target_type text,p_target_id uuid,p_week_number integer,p_week_id uuid,p_qa_athlete uuid,p_label text,p_live_revision text,p_qa_revision text,p_channel text)
returns jsonb language plpgsql security invoker set search_path to pg_catalog,public as $commit$
declare qa jsonb; live jsonb; r jsonb;
begin
 perform delivery_private.require_publication_actor(p_channel);
 if p_target_type='athlete' and p_target_id=p_qa_athlete then raise exception 'Live recipient must be distinct from QA'; end if;
 perform pg_advisory_xact_lock(81234,718);
 qa:=delivery_private.core_commit_qa_mirror(p_week_id,p_qa_athlete,p_label,p_qa_revision,p_channel);
 live:=delivery_private.core_commit_week(p_target_type,p_target_id,p_week_number,p_week_id,p_live_revision,p_channel);
 return jsonb_build_object('live',live,'qa',qa,'requires_delivery_verification',true);
end $commit$;
revoke all on function delivery_private.core_commit_assigned_week_and_qa(text,uuid,integer,uuid,uuid,text,text,text,text) from public,anon,authenticated,service_role;
create function public.admin_review_assigned_week_and_qa(p_target_type text,p_target_id uuid,p_week_number integer,p_week_id uuid,p_qa_athlete uuid,p_label text) returns jsonb language plpgsql stable security definer set search_path to pg_catalog,public as $entry$
begin
 perform delivery_private.require_publication_actor('coach_account');
 return delivery_private.core_review_assigned_week_and_qa(p_target_type,p_target_id,p_week_number,p_week_id,p_qa_athlete,p_label,'coach_account');
end $entry$;
revoke all on function public.admin_review_assigned_week_and_qa(text,uuid,integer,uuid,uuid,text) from public,anon,authenticated,service_role;
grant execute on function public.admin_review_assigned_week_and_qa(text,uuid,integer,uuid,uuid,text) to authenticated;
create function delivery_private.management_review_assigned_week_and_qa(p_target_type text,p_target_id uuid,p_week_number integer,p_week_id uuid,p_qa_athlete uuid,p_label text) returns jsonb language plpgsql stable security invoker set search_path to pg_catalog,public as $entry$
begin
 perform delivery_private.require_publication_actor('management_connection');
 return delivery_private.core_review_assigned_week_and_qa(p_target_type,p_target_id,p_week_number,p_week_id,p_qa_athlete,p_label,'management_connection');
end $entry$;
revoke all on function delivery_private.management_review_assigned_week_and_qa(text,uuid,integer,uuid,uuid,text) from public,anon,authenticated,service_role;
grant execute on function delivery_private.management_review_assigned_week_and_qa(text,uuid,integer,uuid,uuid,text) to postgres;
create function public.admin_commit_assigned_week_and_qa(p_target_type text,p_target_id uuid,p_week_number integer,p_week_id uuid,p_qa_athlete uuid,p_label text,p_live_revision text,p_qa_revision text) returns jsonb language plpgsql security definer set search_path to pg_catalog,public as $entry$
begin
 perform delivery_private.require_publication_actor('coach_account');
 return delivery_private.core_commit_assigned_week_and_qa(p_target_type,p_target_id,p_week_number,p_week_id,p_qa_athlete,p_label,p_live_revision,p_qa_revision,'coach_account');
end $entry$;
revoke all on function public.admin_commit_assigned_week_and_qa(text,uuid,integer,uuid,uuid,text,text,text) from public,anon,authenticated,service_role;
grant execute on function public.admin_commit_assigned_week_and_qa(text,uuid,integer,uuid,uuid,text,text,text) to authenticated;
create function delivery_private.management_commit_assigned_week_and_qa(p_target_type text,p_target_id uuid,p_week_number integer,p_week_id uuid,p_qa_athlete uuid,p_label text,p_live_revision text,p_qa_revision text) returns jsonb language plpgsql security invoker set search_path to pg_catalog,public as $entry$
begin
 perform delivery_private.require_publication_actor('management_connection');
 return delivery_private.core_commit_assigned_week_and_qa(p_target_type,p_target_id,p_week_number,p_week_id,p_qa_athlete,p_label,p_live_revision,p_qa_revision,'management_connection');
end $entry$;
revoke all on function delivery_private.management_commit_assigned_week_and_qa(text,uuid,integer,uuid,uuid,text,text,text) from public,anon,authenticated,service_role;
grant execute on function delivery_private.management_commit_assigned_week_and_qa(text,uuid,integer,uuid,uuid,text,text,text) to postgres;

commit;
