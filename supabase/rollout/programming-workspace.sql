-- Programming workspace: authenticated coach access only, no new portal grants.
begin;
create function public.admin_programming_catalog() returns jsonb
language plpgsql stable security definer set search_path to pg_catalog,public as $catalog$
begin
 perform delivery_private.require_coach();
 return jsonb_build_object(
 'targets',coalesce((
  with candidates as (
   select 'athlete'::text target_type,a.id target_id,coalesce(nullif(a.display_name,''),a.full_name) recipient,a.current_week,a.programme_id,null::uuid tier_id,
    exists(select 1 from delivery_private.qa_preview_targets q where q.enabled and q.athlete_id=a.id and q.programme_id=a.programme_id) is_qa
   from public.athletes a where a.programme_id is not null and a.access_status='active'
   union all
   select 'cohort',c.id,c.name,c.current_week,c.programme_id,t.id,false
   from public.cohorts c left join public.programme_tiers t on t.programme_id=c.programme_id and t.name=c.tier
   where c.status='live' and c.programme_id is not null and (nullif(c.tier,'') is null or t.id is not null)
  ), slots as (
   select c.*,w.week_number,w.id week_id from candidates c join public.programme_weeks w on w.programme_id=c.programme_id and w.tier_id is not distinct from c.tier_id
   where w.week_number between c.current_week and c.current_week+1 or (c.is_qa and w.status in ('draft','scheduled') and w.published_at is null)
   union all
   select c.*,c.current_week+1,null::uuid from candidates c join public.programmes p on p.id=c.programme_id
   where not c.is_qa and c.current_week between 1 and 51 and c.current_week+1<=p.duration_weeks
   and not exists(select 1 from public.programme_weeks w where w.programme_id=c.programme_id and w.tier_id is not distinct from c.tier_id and w.week_number=c.current_week+1)
  )
  select jsonb_agg(jsonb_build_object('target_type',c.target_type,'target_id',c.target_id,'recipient',c.recipient,'current_week',c.current_week,
    'programme_id',c.programme_id,'tier_id',c.tier_id,'programme',p.name,'week_number',c.week_number,'week_id',w.id,'phase',w.phase,'status',coalesce(w.status,'missing'),'is_qa',c.is_qa,
    'published_at',w.published_at,'days',(select count(*) from public.training_days d where d.programme_week_id=w.id),
    'receipt_id',receipt.id,'verified_at',receipt.verified_at,'database_verified_at',receipt.database_verified_at)
    order by c.recipient,c.week_number)
  from slots c join public.programmes p on p.id=c.programme_id and p.status='live'
  left join public.programme_weeks w on w.id=c.week_id
  left join lateral (select r.id,r.verified_at,r.database_verified_at from public.week_delivery_receipts r where r.programme_week_id=w.id and r.target_type=c.target_type and r.target_id=c.target_id order by r.verified_at desc nulls last,r.database_verified_at desc nulls last,r.id limit 1) receipt on true
 ),'[]'::jsonb),
 'exercises',coalesce((select jsonb_agg(jsonb_build_object('code',code,'name',name,'video_url',video_url,'active',active) order by name,code) from public.exercises where active),'[]'::jsonb));
end $catalog$;
revoke all on function public.admin_programming_catalog() from public,anon,authenticated,service_role;
grant execute on function public.admin_programming_catalog() to authenticated;

-- Draft selection is resolved server-side; QA source drafts may sit outside the current programme week.
create function delivery_private.programming_draft_context(p_target_type text,p_target_id uuid,p_week_id uuid)
returns jsonb language plpgsql stable security invoker set search_path to pg_catalog,public as $context$
declare w public.programme_weeks; selected jsonb; lib text; issues text[]:='{}'; v_block record; issue text;
begin
 perform delivery_private.require_coach();
 select * into strict w from public.programme_weeks where id=p_week_id;
 select value into strict selected from jsonb_array_elements(public.admin_programming_catalog()->'targets') where value->>'target_type'=p_target_type and (value->>'target_id')::uuid=p_target_id and (value->>'week_id')::uuid=p_week_id;
 if w.status not in ('draft','scheduled') or w.published_at is not null then raise exception 'Select an unpublished draft. Published weeks require a reviewed revision'; end if;
 if (select count(*) from public.programme_weeks where programme_id=w.programme_id and tier_id is not distinct from w.tier_id and week_number=w.week_number)<>1 then raise exception 'Ambiguous assigned draft'; end if;
 if exists(select 1 from public.athletes a where a.programme_id=w.programme_id and a.access_status='active' and a.current_week=w.week_number and not (p_target_type='athlete' and a.id=p_target_id))
 or exists(select 1 from public.cohorts c left join public.programme_tiers t on t.programme_id=c.programme_id and t.name=c.tier where c.programme_id=w.programme_id and c.status='live' and c.current_week=w.week_number and ((c.tier is null and w.tier_id is null) or t.id=w.tier_id) and not(p_target_type='cohort' and c.id=p_target_id)) then raise exception 'Another active recipient already points at this draft'; end if;
 if exists(select 1 from public.week_delivery_receipts where programme_week_id=w.id) then raise exception 'A receipt already exists for this week'; end if;
 if exists(select 1 from public.athlete_overrides o where o.programme_week_id=w.id or o.training_day_id in(select id from public.training_days where programme_week_id=w.id) or o.session_block_id in(select b.id from public.session_blocks b join public.training_days d on d.id=b.training_day_id where d.programme_week_id=w.id))
 or exists(select 1 from public.cohort_overrides o where o.programme_week_id=w.id or o.training_day_id in(select id from public.training_days where programme_week_id=w.id) or o.session_block_id in(select b.id from public.session_blocks b join public.training_days d on d.id=b.training_day_id where d.programme_week_id=w.id)) then raise exception 'Existing overrides require separate review'; end if;
 if exists(select 1 from public.workout_item_completions x join public.athletes a on x.athlete_id=a.id or x.user_id=a.athlete_user_id or x.user_id=a.parent_user_id where x.week_number=w.week_number and ((p_target_type='athlete' and a.id=p_target_id) or (p_target_type='cohort' and a.cohort_id=p_target_id))) then raise exception 'Existing completion history requires separate review'; end if;
 select md5(coalesce(jsonb_agg(jsonb_build_array(code,name,active,video_url,video_id) order by code,id)::text,'')) into lib from public.exercises;
 for v_block in select sb.content,sb.title from public.session_blocks sb join public.training_days td on td.id=sb.training_day_id where td.programme_week_id=w.id loop
   for issue in select * from delivery_private.block_issues(v_block.content) union all select * from delivery_private.saved_block_video_issues(v_block.content) loop
    issues:=array_append(issues,coalesce(v_block.title,'Workout')||': '||issue);
   end loop;
 end loop;
 return selected||jsonb_build_object('revision',encode(sha256(convert_to(jsonb_build_array(delivery_private.week_snapshot(w),selected->>'target_id',selected->>'current_week',lib)::text,'UTF8')),'hex'),
 'snapshot',delivery_private.week_snapshot(w),'issues',issues);
end $context$;
revoke all on function delivery_private.programming_draft_context(text,uuid,uuid) from public,anon,authenticated,service_role;
create function public.admin_review_programming_draft(p_target_type text,p_target_id uuid,p_week_id uuid)
returns jsonb language plpgsql stable security definer set search_path to pg_catalog,public as $review$
begin
 perform delivery_private.require_coach();
 return delivery_private.programming_draft_context(p_target_type,p_target_id,p_week_id);
end $review$;
revoke all on function public.admin_review_programming_draft(text,uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function public.admin_review_programming_draft(text,uuid,uuid) to authenticated;

create function public.admin_save_programming_draft(p_target_type text,p_target_id uuid,p_week_id uuid,p_expected_revision text,p_programme jsonb,p_replace boolean)
returns jsonb language plpgsql security definer set search_path to pg_catalog,public as $save$
declare r jsonb; d jsonb; b jsonb; c jsonb; key text; dayid uuid; n integer; seen text[]:='{}'; ord integer:=0; week public.programme_weeks; issue text;
begin
 perform delivery_private.require_coach();
 perform pg_advisory_xact_lock(81234,718);
 lock table public.athletes,public.cohorts,public.programme_weeks,public.training_days,public.session_blocks in share row exclusive mode;
 lock table public.programmes,public.programme_tiers,public.exercises,public.workout_item_completions,public.athlete_overrides,public.cohort_overrides in share mode;
 r:=delivery_private.programming_draft_context(p_target_type,p_target_id,p_week_id);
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
 values(week.id,jsonb_build_object('type','before_programming_import','data',delivery_private.week_snapshot(week)),'Previous unpublished draft before approved programming import',auth.uid());
 ord:=0;
 for d in select jsonb_array_elements(p_programme->'days') loop
  key:=trim(d->>'day');ord:=ord+1;
  select count(*),(array_agg(id))[1] into n,dayid from public.training_days where programme_week_id=week.id and lower(trim(day_key))=lower(key);
  if n>1 then raise exception 'Ambiguous day %',key; end if;
  if dayid is null then
   insert into public.training_days(programme_week_id,day_key,title,sort_order) values(week.id,key,d->>'title',ord) returning id into dayid;
  else update public.training_days set title=d->>'title',sort_order=ord where id=dayid; end if;
  perform public.admin_replace_training_day_blocks(dayid,d->'blocks');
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
 return delivery_private.programming_draft_context(p_target_type,p_target_id,p_week_id);
end $save$;
revoke all on function public.admin_save_programming_draft(text,uuid,uuid,text,jsonb,boolean) from public,anon,authenticated,service_role;
grant execute on function public.admin_save_programming_draft(text,uuid,uuid,text,jsonb,boolean) to authenticated;
create function public.admin_review_programming_live(p_target_type text,p_target_id uuid,p_week_number integer,p_week_id uuid)
returns jsonb language plpgsql stable security definer set search_path to pg_catalog,public as $review$
declare r jsonb; w public.programme_weeks; issues text[];
begin
 perform delivery_private.require_coach();
 r:=delivery_private.review_week(p_target_type,p_target_id,p_week_number);
 if (r->>'week_id')::uuid is distinct from p_week_id then raise exception 'Assigned week changed'; end if;
 select * into strict w from public.programme_weeks where id=p_week_id;
 if w.published_at is not null or w.status not in ('draft','scheduled') then raise exception 'Use a separate saved draft to revise a published week'; end if;
 select coalesce(array_agg(i),'{}') into issues from public.training_days d join public.session_blocks b on b.training_day_id=d.id cross join lateral delivery_private.saved_block_video_issues(b.content) i where d.programme_week_id=w.id;
 return r||jsonb_build_object('source_snapshot',delivery_private.week_snapshot(w),'issues',r->'issues'||to_jsonb(issues));
end $review$;
revoke all on function public.admin_review_programming_live(text,uuid,integer,uuid) from public,anon,authenticated,service_role;
grant execute on function public.admin_review_programming_live(text,uuid,integer,uuid) to authenticated;
create function public.admin_create_programming_draft(p_target_type text,p_target_id uuid,p_week_number integer)
returns jsonb language plpgsql security definer set search_path to pg_catalog,public as $create$
declare selected jsonb; week_id uuid; n integer;
begin
 perform delivery_private.require_coach();
 perform pg_advisory_xact_lock(81234,718);
 lock table public.athletes,public.cohorts,public.programme_weeks in share row exclusive mode;
 lock table public.programmes,public.programme_tiers in share mode;
 select value into strict selected from jsonb_array_elements(public.admin_programming_catalog()->'targets') where value->>'target_type'=p_target_type and (value->>'target_id')::uuid=p_target_id and (value->>'week_number')::int=p_week_number;
 if p_week_number<>(selected->>'current_week')::int+1 or (selected->>'is_qa')::boolean then raise exception 'Choose the next week of an assigned non-QA programme'; end if;
 select count(*),(array_agg(id))[1] into n,week_id from public.programme_weeks where programme_id=(selected->>'programme_id')::uuid and tier_id is not distinct from (selected->>'tier_id')::uuid and week_number=p_week_number;
 if n>1 then raise exception 'Ambiguous assigned week'; end if;
 if n=0 then
  if selected->>'status' is distinct from 'missing' then raise exception 'Review the current assignment'; end if;
  insert into public.programme_weeks(programme_id,tier_id,week_number,phase,weekly_objective,status,verification_status)
  values((selected->>'programme_id')::uuid,(selected->>'tier_id')::uuid,p_week_number,'Future training week','','draft','needs_verification') returning id into week_id;
 end if;
 return delivery_private.programming_draft_context(p_target_type,p_target_id,week_id);
end $create$;
revoke all on function public.admin_create_programming_draft(text,uuid,integer) from public,anon,authenticated,service_role;
grant execute on function public.admin_create_programming_draft(text,uuid,integer) to authenticated;
commit;
