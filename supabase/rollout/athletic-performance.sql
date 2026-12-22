-- Apply only with production migration approval. Starts empty.
begin;
create table public.performance_assessments (
 id uuid primary key default gen_random_uuid(),
 athlete_id uuid not null references public.athletes,
 programme_id uuid not null references public.programmes,
 metric text not null check (metric=btrim(metric) and length(metric) between 1 and 80),
 tested_on date not null,
 unit text not null check (unit=btrim(unit) and length(unit) between 1 and 20),
 value numeric not null check (value>=0 and value<1000000),
 stage text not null check (stage in ('baseline','retest')),
 direction text not null check (direction in ('higher','lower')),
 protocol text not null check (protocol=btrim(protocol) and length(protocol) between 1 and 240),
 source_reference text not null check (length(btrim(source_reference)) between 1 and 500),
 featured smallint check (featured between 1 and 3),
 coach_message text check (length(coach_message)<=400),
 created_by uuid not null, published_by uuid, published_at timestamptz,
 unique(athlete_id,programme_id,metric,tested_on,protocol)
);
alter table public.performance_assessments enable row level security;
revoke all on public.performance_assessments from public,anon,authenticated,service_role;
grant select on public.performance_assessments to service_role;

create function public.admin_athletic_performance(p_action text,p_athlete uuid,p_programme uuid,p_input jsonb)
returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$
declare rec public.performance_assessments; edition public.hub_toolkit_editions; result jsonb; page text; payload jsonb; nav jsonb;
begin
 perform delivery_private.require_publication_actor('coach_account');
 perform 1 from public.athletes where id=p_athlete and programme_id=p_programme and access_status='active' for update;
 if not found then raise exception 'Select the current active assignment'; end if;
 case p_action
 when 'review' then
  select jsonb_build_object('records',coalesce((select jsonb_agg(to_jsonb(r) - 'created_by' - 'published_by' order by r.tested_on desc)
    from public.performance_assessments r where r.athlete_id=p_athlete and r.programme_id=p_programme),'[]'::jsonb),
    'editions',coalesce((select jsonb_agg(jsonb_build_object('id',e.id,'title',e.athlete_content->>'title','version',e.version,'published',e.published_at<=now(),'content',e.athlete_content))
    from public.hub_toolkit_editions e where e.event_key='ATHLETIC_PERFORMANCE'),'[]'::jsonb)) into result;
  return result;
 when 'save_assessment' then
  if (p_input->>'tested_on')::date > current_date then raise exception 'Assessment date is in the future'; end if;
  insert into public.performance_assessments(athlete_id,programme_id,metric,tested_on,unit,value,stage,direction,protocol,source_reference,featured,coach_message,created_by)
  values(p_athlete,p_programme,btrim(p_input->>'metric'),(p_input->>'tested_on')::date,btrim(p_input->>'unit'),(p_input->>'value')::numeric,
   p_input->>'stage',p_input->>'direction',btrim(p_input->>'protocol'),p_input->>'source_reference',(p_input->>'featured')::smallint,p_input->>'coach_message',auth.uid()) returning * into rec;
  return jsonb_build_object('id',rec.id);
 when 'publish_assessment' then
  update public.performance_assessments set published_at=now(),published_by=auth.uid()
  where id=(p_input->>'id')::uuid and athlete_id=p_athlete and programme_id=p_programme and published_at is null returning * into strict rec;
  return jsonb_build_object('id',rec.id);
 when 'save_edition' then
  if length(p_input::text)>24000 or coalesce(length(btrim(p_input->>'title')),0) not between 1 and 120
    or coalesce(length(btrim(p_input->>'cue')),0) not between 1 and 160
    or coalesce(p_input->>'version','') !~ '^[a-z0-9][a-z0-9.-]{0,63}$' then raise exception 'Invalid edition'; end if;
  nav:='[]'::jsonb;
  foreach page in array array['understand','visualise','apply','competition','plan','reflect'] loop
   if coalesce(length(btrim(p_input->'lessons'->page->>'title')),0) not between 1 and 120 or
      coalesce(length(btrim(p_input->'lessons'->page->>'body')),0) not between 1 and 2000 then raise exception 'Each lesson requires a title and reviewed text'; end if;
   nav:=nav||jsonb_build_array(jsonb_build_array(page));
  end loop;
  payload:=jsonb_build_object('id','ATHLETIC_PERFORMANCE','title',btrim(p_input->>'title'),'cue',btrim(p_input->>'cue'),'navigation',nav,'lessons',p_input->'lessons');
  insert into public.hub_toolkit_editions(event_key,version,athlete_content,coach_content)
  values('ATHLETIC_PERFORMANCE',p_input->>'version',payload||'{"role":"athlete"}',payload||'{"role":"coach"}') returning * into edition;
  return jsonb_build_object('id',edition.id);
 when 'publish_edition' then
  update public.hub_toolkit_editions set published_at=now() where id=(p_input->>'id')::uuid
    and event_key='ATHLETIC_PERFORMANCE' and published_at is null returning * into strict edition;
  return jsonb_build_object('id',edition.id);
 when 'assign_edition' then
  select * into strict edition from public.hub_toolkit_editions where id=(p_input->>'id')::uuid and event_key='ATHLETIC_PERFORMANCE' and published_at<=now() for share;
  if exists(select 1 from public.hub_toolkit_assignments a join public.hub_toolkit_editions e on e.id=a.edition_id
    where a.athlete_id=p_athlete and a.programme_id=p_programme and e.event_key=edition.event_key and e.id<>edition.id and not a.coach_only)
  then raise exception 'An Athletic Performance edition is already assigned'; end if;
  insert into public.hub_toolkit_assignments(edition_id,programme_id,athlete_id,coach_only) values(edition.id,p_programme,p_athlete,false) on conflict do nothing;
  return jsonb_build_object('id',edition.id);
 else raise exception 'Unknown action';
 end case;
end $$;
revoke all on function public.admin_athletic_performance(text,uuid,uuid,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.admin_athletic_performance(text,uuid,uuid,jsonb) to authenticated;
create or replace function delivery_private.core_save_programming_draft(p_target_type text,p_target_id uuid,p_week_id uuid,p_expected_revision text,p_programme jsonb,p_replace boolean,p_channel text) returns jsonb
language plpgsql security invoker set search_path to pg_catalog,public as $save$
declare r jsonb; d jsonb; b jsonb; c jsonb; key text; dayid uuid; n integer; seen text[]:='{}'; ord integer:=0; week public.programme_weeks; issue text;
begin
 perform delivery_private.require_publication_actor(p_channel);
 perform pg_advisory_xact_lock(81234,718);
 lock table public.athletes,public.cohorts,public.programme_weeks,public.training_days,public.session_blocks in share row exclusive mode;
 lock table public.programmes,public.programme_tiers,public.exercises,public.workout_item_completions,public.athlete_overrides,public.cohort_overrides in share mode;
 r:=delivery_private.programming_draft_context(p_target_type,p_target_id,p_week_id,p_channel);
 if p_expected_revision is null or r->>'revision' is distinct from p_expected_revision then raise exception 'Draft or exercise library changed; preview again'; end if;
 if jsonb_typeof(p_programme) is distinct from 'object' or jsonb_typeof(p_programme->'days') is distinct from 'array' or jsonb_array_length(p_programme->'days') not between 1 and 7 or length(coalesce(p_programme->>'phase','')) not between 1 and 200 or length(coalesce(p_programme->>'dates',''))>100 or length(coalesce(p_programme->>'objective',''))>4000 then raise exception 'Invalid programme structure'; end if;
 if length(p_programme::text)>150000 then raise exception 'Programme exceeds import limit'; end if;
 select * into strict week from public.programme_weeks where id=p_week_id;
 if (select count(*) from public.training_days where programme_week_id=week.id)>0 and p_replace is not true then raise exception 'Existing draft contains training; explicitly confirm draft replacement'; end if;
 -- Never silently omit an existing day.
 if exists(select 1 from public.training_days t where t.programme_week_id=week.id and not exists(select 1 from jsonb_array_elements(p_programme->'days') x where lower(trim(x->>'day'))=lower(trim(t.day_key)))) then raise exception 'Paste omits an existing training day; include all existing days'; end if;
 for d in select jsonb_array_elements(p_programme->'days') loop
  key:=trim(d->>'day');
  if key is null or key not in ('Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday') or key=any(seen) then raise exception 'Use each weekday once'; end if;
  seen:=array_append(seen,key);ord:=ord+1;
  if length(coalesce(d->>'title','')) not between 1 and 200 or jsonb_typeof(d->'blocks') is distinct from 'array' or jsonb_array_length(d->'blocks') not between 1 and 30 then raise exception '%: invalid day or blocks',key; end if;
  for b in select jsonb_array_elements(d->'blocks') loop
   c:=b->'content';
   if length(coalesce(b->>'title','')) not between 1 and 200 or b->>'block_type' is distinct from 'workout' or jsonb_typeof(c) is distinct from 'object' then raise exception '%: invalid block',key; end if;
   if (c ? 'items')=(c ? 'prescriptions') or exists(select 1 from jsonb_object_keys(c) k where k not in ('items','prescriptions','video_links')) then raise exception '%: use explicit instruction or exercise blocks',key; end if;
   if c ? 'items' and (jsonb_typeof(c->'items') is distinct from 'array' or jsonb_array_length(c->'items') not between 1 and 100 or coalesce(jsonb_array_length(c->'video_links'),0)<>0) then raise exception '%: invalid instruction block',key; end if;
   if c ? 'prescriptions' and (jsonb_typeof(c->'prescriptions') is distinct from 'array' or jsonb_array_length(c->'prescriptions') not between 1 and 100) then raise exception '%: invalid exercise block',key; end if;
   if c ? 'prescriptions' and exists(select 1 from jsonb_array_elements(c->'prescriptions') p where nullif(btrim(p->>'exerciseCode'),'') is null) then raise exception '%: exercise rows require a canonical code',key; end if;
   for issue in select * from delivery_private.block_issues(c) union all select * from delivery_private.saved_block_video_issues(c) loop
    raise exception '% · %: %',key,b->>'title',issue;
   end loop;
  end loop;
 end loop;
 -- All structure, revision and canonical videos passed before any mutation.
 insert into public.programme_versions(programme_week_id,snapshot,change_note,changed_by)
 values(week.id,jsonb_build_object('type','before_programming_import','data',delivery_private.week_snapshot(week)),case when p_channel='management_connection' then 'Management-authorized previous unpublished draft before programming import' else 'Previous unpublished draft before approved programming import' end,auth.uid());
 ord:=0;
 for d in select jsonb_array_elements(p_programme->'days') loop
  key:=trim(d->>'day');ord:=ord+1;
  select count(*),(array_agg(id))[1] into n,dayid from public.training_days where programme_week_id=week.id and lower(trim(day_key))=lower(key);
  if n>1 then raise exception 'Ambiguous day %',key; end if;
  if dayid is null then
   insert into public.training_days(programme_week_id,day_key,title,sort_order) values(week.id,key,d->>'title',ord) returning id into dayid;
  else update public.training_days set title=d->>'title',sort_order=ord where id=dayid; end if;
  if d ? 'objective' then
   if jsonb_typeof(d->'objective') is distinct from 'string' or length(btrim(d->>'objective')) not between 1 and 400 then raise exception 'Invalid day purpose'; end if;
   update public.training_days set objective=btrim(d->>'objective') where id=dayid;
  end if;
  perform delivery_private.core_replace_programming_day_blocks(dayid,d->'blocks',p_channel);
  if exists(select 1 from public.session_blocks sb cross join lateral delivery_private.saved_block_video_issues(sb.content) where sb.training_day_id=dayid) then raise exception 'Stored videos differ from canonical exercise mapping'; end if;
  -- Existing sync triggers must not silently change the coach-reviewed rows or demos.
  if exists(
   select 1 from jsonb_array_elements(d->'blocks') with ordinality x(item,pos)
   full join (select title,block_type,content,sort_order from public.session_blocks where training_day_id=dayid) y on y.sort_order=x.pos
   where x.item->>'title' is distinct from y.title or x.item->>'block_type' is distinct from y.block_type
   or (x.item->'content')-'video_links' is distinct from y.content-'video_links'
   or coalesce(x.item->'content'->'video_links','[]'::jsonb) is distinct from coalesce(y.content->'video_links','[]'::jsonb)
  ) then raise exception 'Stored draft differs from approved paste; review ambiguous exercise instructions'; end if;
 end loop;
 update public.programme_weeks set phase=p_programme->>'phase',weekly_objective=concat_ws(E'\n',nullif(p_programme->>'objective',''),case when nullif(p_programme->>'dates','') is not null then 'Training dates: '||(p_programme->>'dates') end),verification_status='needs_verification',updated_at=now() where id=week.id;
 return delivery_private.programming_draft_context(p_target_type,p_target_id,p_week_id,p_channel);
end $save$;
commit;
