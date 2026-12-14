-- Apply after programming-workspace.sql. Ordinary draft creation accepts only missing slots.
begin;
create or replace function delivery_private.core_programming_catalog(p_channel text) returns jsonb
language plpgsql stable security invoker set search_path to pg_catalog,public as $catalog$
begin
 perform delivery_private.require_publication_actor(p_channel);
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
   where not c.is_qa and c.current_week between 1 and 51 and (c.current_week+1<=p.duration_weeks or (
     c.target_type='athlete' and c.current_week+1>p.duration_weeks
     and not exists(select 1 from public.athletes other where other.programme_id=p.id and other.id<>c.target_id)
     and not exists(select 1 from public.cohorts cohort where cohort.programme_id=p.id)
   ))
   and not exists(select 1 from public.programme_weeks w where w.programme_id=c.programme_id and w.tier_id is not distinct from c.tier_id and w.week_number=c.current_week+1)
  )
  select jsonb_agg(jsonb_build_object('target_type',c.target_type,'target_id',c.target_id,'recipient',c.recipient,'current_week',c.current_week,
    'programme_id',c.programme_id,'tier_id',c.tier_id,'programme',p.name,'week_number',c.week_number,'week_id',w.id,'phase',w.phase,'status',case when w.id is null and c.week_number>p.duration_weeks then 'extension_required' else coalesce(w.status,'missing') end,'is_qa',c.is_qa,
    'published_at',w.published_at,'days',(select count(*) from public.training_days d where d.programme_week_id=w.id),
    'receipt_id',receipt.id,'verified_at',receipt.verified_at,'database_verified_at',receipt.database_verified_at)
    order by c.recipient,c.week_number)
  from slots c join public.programmes p on p.id=c.programme_id and p.status='live'
  left join public.programme_weeks w on w.id=c.week_id
  left join lateral (select r.id,r.verified_at,r.database_verified_at from public.week_delivery_receipts r where r.programme_week_id=w.id and r.target_type=c.target_type and r.target_id=c.target_id order by r.published_at desc,r.id limit 1) receipt on true
 ),'[]'::jsonb),
 'exercises',coalesce((select jsonb_agg(jsonb_build_object('code',code,'name',name,'video_url',video_url,'active',active) order by name,code) from public.exercises where active),'[]'::jsonb));
end $catalog$;
revoke all on function delivery_private.core_programming_catalog(text) from public,anon,authenticated,service_role;


create function delivery_private.extend_and_create_draft(p_athlete uuid,p_programme uuid,p_week integer,p_channel text)
returns jsonb language plpgsql security invoker set search_path to pg_catalog,public as $$
declare slot jsonb;
begin
 perform delivery_private.require_publication_actor(p_channel);
 perform pg_advisory_xact_lock(81234,718);
 lock table public.athletes,public.cohorts,public.programme_weeks in share row exclusive mode;
 lock table public.programmes in share row exclusive mode;
 lock table delivery_private.qa_preview_targets in share mode;
 select value into strict slot from jsonb_array_elements(delivery_private.core_programming_catalog(p_channel)->'targets')
 where value->>'target_type'='athlete' and (value->>'target_id')::uuid=p_athlete
 and (value->>'programme_id')::uuid=p_programme and (value->>'week_number')::integer=p_week
 and (value->>'current_week')::integer+1=p_week and not (value->>'is_qa')::boolean
 and p_week between 2 and 52;
 if exists(select 1 from public.athletes where programme_id=p_programme and id<>p_athlete)
 or exists(select 1 from public.cohorts where programme_id=p_programme) then
  raise exception 'Extension requires a solely assigned athlete programme';
 end if;
 if slot->>'status'='extension_required' then
  update public.programmes set duration_weeks=p_week where id=p_programme and duration_weeks<p_week;
 elsif slot->>'status' is distinct from 'draft' or slot->>'published_at' is not null then
  raise exception 'Select the next week requiring extension';
 end if;
 return delivery_private.core_create_programming_draft('athlete',p_athlete,p_week,p_channel);
end $$;
revoke all on function delivery_private.extend_and_create_draft(uuid,uuid,integer,text) from public,anon,authenticated,service_role;

create function public.admin_extend_and_create_draft(p_athlete uuid,p_programme uuid,p_week integer)
returns jsonb language sql security definer set search_path to pg_catalog,public as $$
 select delivery_private.extend_and_create_draft(p_athlete,p_programme,p_week,'coach_account');
$$;
revoke all on function public.admin_extend_and_create_draft(uuid,uuid,integer) from public,anon,authenticated,service_role;
grant execute on function public.admin_extend_and_create_draft(uuid,uuid,integer) to authenticated;

create function delivery_private.management_extend_and_create_draft(p_athlete uuid,p_programme uuid,p_week integer)
returns jsonb language sql security invoker set search_path to pg_catalog,public as $$
 select delivery_private.extend_and_create_draft(p_athlete,p_programme,p_week,'management_connection');
$$;
revoke all on function delivery_private.management_extend_and_create_draft(uuid,uuid,integer) from public,anon,authenticated,service_role;
grant execute on function delivery_private.management_extend_and_create_draft(uuid,uuid,integer) to postgres;
commit;
