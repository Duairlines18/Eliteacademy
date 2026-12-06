-- Phase 1: revise a future individual week from a saved draft.
-- Requires the existing delivery_private helpers and admin_commit_week.
-- Deploy only after isolated database and authenticated regression tests.
begin;
-- Private replay ledger: never accessible to an ordinary portal client.
create table delivery_private.saved_week_revision_operations (
  source_week_id uuid not null,
  athlete_id uuid not null,
  destination_week_id uuid not null,
  approval_revision text not null,
  result jsonb not null,
  approved_by uuid not null,
  created_at timestamptz not null default now(),
  primary key(source_week_id,athlete_id,destination_week_id,approval_revision)
);
revoke all on delivery_private.saved_week_revision_operations from public,anon,authenticated;
-- Compare the delivered payload, ignoring identity and local block numbering.
create function delivery_private.saved_revision_payload(p_week uuid)
returns jsonb language sql stable set search_path to pg_catalog,public
as $payload$
 select coalesce(jsonb_agg(jsonb_build_object('day',to_jsonb(t)-array['id','programme_week_id'],
   'blocks',coalesce((select jsonb_agg(to_jsonb(b)-array['id','training_day_id','sort_order'] order by b.sort_order,b.id)
     from public.session_blocks b where b.training_day_id=t.id),'[]'::jsonb))
   order by t.sort_order,t.day_key),'[]'::jsonb)
 from public.training_days t where t.programme_week_id=p_week
$payload$;
revoke all on function delivery_private.saved_revision_payload(uuid) from public,anon,authenticated;
-- Explicitly require a canonical row-scoped demo for every structured exercise
-- in a saved prescription. Free-text running instructions need no demo.
create function delivery_private.saved_block_video_issues(c jsonb)
returns setof text language sql stable set search_path to pg_catalog,public
as $video$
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
$video$;
revoke all on function delivery_private.saved_block_video_issues(jsonb) from public,anon,authenticated;
create function public.admin_review_saved_week_revision(p_source uuid,p_athlete uuid,p_destination uuid)
returns jsonb language plpgsql stable security definer
set search_path to pg_catalog,public
as $$
declare s public.programme_weeks; d public.programme_weeks; a public.athletes;
  r jsonb; issues text[]:='{}'; v_block record; issue text;
  source_days integer; source_blocks integer;
begin
  perform delivery_private.require_coach();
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
  select count(*) into source_days from public.training_days where programme_week_id=s.id;
  select count(*) into source_blocks from public.session_blocks b join public.training_days t on t.id=b.training_day_id where t.programme_week_id=s.id;
  if source_days<>7 or source_blocks=0 then issues:=array_append(issues,'Source must contain seven days and workout blocks'); end if;
  for v_block in select sb.content,sb.title from public.session_blocks sb join public.training_days td on td.id=sb.training_day_id where td.programme_week_id=s.id loop
    for issue in select * from delivery_private.block_issues(v_block.content) union all select * from delivery_private.saved_block_video_issues(v_block.content) loop
      issues:=array_append(issues,coalesce(v_block.title,'Workout')||': '||issue);
    end loop;
  end loop;
  r:=public.admin_review_week('athlete',a.id,d.week_number);
  if (r->>'week_id')::uuid is distinct from d.id then issues:=array_append(issues,'Destination assignment changed'); end if;
  issues:=issues||array(select jsonb_array_elements_text(r->'issues'));
  return jsonb_build_object('issues',issues,'source_week_id',s.id,'destination_week_id',d.id,
    'week_number',d.week_number,'source_days',source_days,'source_blocks',source_blocks,
    'approval_revision',encode(sha256(convert_to(jsonb_build_array(delivery_private.week_snapshot(s),r->>'revision',a.id,d.id)::text,'UTF8')),'hex'));
end $$;
revoke all on function public.admin_review_saved_week_revision(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function public.admin_review_saved_week_revision(uuid,uuid,uuid) to authenticated;

create function public.admin_commit_saved_week_revision(p_source uuid,p_athlete uuid,p_destination uuid,p_approved_revision text)
returns jsonb language plpgsql security definer set search_path to pg_catalog,public
as $$
declare r jsonb; s public.programme_weeks; d public.programme_weeks; old_version uuid; result jsonb;
begin
  perform delivery_private.require_coach();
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
  r:=public.admin_review_saved_week_revision(p_source,p_athlete,p_destination);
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
  r:=public.admin_review_week('athlete',p_athlete,d.week_number);
  if jsonb_array_length(r->'issues')<>0 then raise exception 'Publication blocked: %',r->'issues'; end if;
  result:=public.admin_commit_week('athlete',p_athlete,d.week_number,d.id,r->>'revision');
  result:=result||jsonb_build_object('previous_version_id',old_version,'source_week_id',s.id,'replayed',false,'requires_delivery_verification',true);
  insert into delivery_private.saved_week_revision_operations(source_week_id,athlete_id,destination_week_id,approval_revision,result,approved_by)
    values(s.id,p_athlete,d.id,p_approved_revision,result,auth.uid());
  return result;
end $$;
revoke all on function public.admin_commit_saved_week_revision(uuid,uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.admin_commit_saved_week_revision(uuid,uuid,uuid,text) to authenticated;
commit;
