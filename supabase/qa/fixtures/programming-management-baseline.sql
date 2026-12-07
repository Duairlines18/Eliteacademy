-- Exact production helpers captured read-only for isolated tests.
CREATE OR REPLACE FUNCTION delivery_private.admin_replace_training_day_blocks(p_training_day_id uuid, p_blocks jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
declare
  v_count integer := 0;
  v_week_id uuid;
  v_snapshot jsonb;
begin
  if not exists (
    select 1 from public.admin_profiles ap
    where ap.user_id = (select auth.uid())
  ) then
    raise exception 'Admin access required';
  end if;

  if p_training_day_id is null then
    raise exception 'Training day is required';
  end if;

  select td.programme_week_id into v_week_id
  from public.training_days td
  where td.id = p_training_day_id;

  if v_week_id is null then
    raise exception 'Training day not found';
  end if;

  if p_blocks is null or jsonb_typeof(p_blocks) <> 'array' then
    raise exception 'Blocks must be a JSON array';
  end if;

  select jsonb_build_object(
    'training_day', to_jsonb(td),
    'session_blocks', coalesce(jsonb_agg(to_jsonb(sb) order by sb.sort_order) filter (where sb.id is not null), '[]'::jsonb)
  )
  into v_snapshot
  from public.training_days td
  left join public.session_blocks sb on sb.training_day_id = td.id
  where td.id = p_training_day_id
  group by td.id;

  insert into public.programme_versions(programme_week_id,snapshot,change_note,changed_by)
  values (
    v_week_id,
    jsonb_build_object('type','training_day_snapshot','data',v_snapshot),
    'Automatic snapshot before Quick Write replacement',
    (select auth.uid())
  );

  delete from public.session_blocks
  where training_day_id = p_training_day_id;

  insert into public.session_blocks (
    training_day_id,
    block_type,
    title,
    sort_order,
    content,
    athlete_note,
    staff_note,
    admin_note
  )
  select
    p_training_day_id,
    coalesce(nullif(b.value->>'block_type',''), 'workout'),
    nullif(b.value->>'title',''),
    b.ordinality::integer,
    coalesce(b.value->'content', '{}'::jsonb),
    nullif(b.value->>'athlete_note',''),
    nullif(b.value->>'staff_note',''),
    nullif(b.value->>'admin_note','')
  from jsonb_array_elements(p_blocks) with ordinality as b(value, ordinality);

  get diagnostics v_count = row_count;

  return jsonb_build_object(
    'ok', true,
    'training_day_id', p_training_day_id,
    'blocks_written', v_count,
    'snapshot_created', true
  );
end;
$function$
;

CREATE OR REPLACE FUNCTION public.admin_replace_training_day_blocks(p_training_day_id uuid, p_blocks jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare w public.programme_weeks;
begin
 perform delivery_private.require_coach();
 perform pg_advisory_xact_lock(81234,718);
 select pw.* into strict w from public.programme_weeks pw join public.training_days d on d.programme_week_id=pw.id where d.id=p_training_day_id for update of pw,d;
 if w.published_at is not null or w.status not in ('draft','scheduled') then raise exception 'This day is published. Open a draft to replace it'; end if;
 return delivery_private.admin_replace_training_day_blocks(p_training_day_id,p_blocks);
end $function$
;

CREATE OR REPLACE FUNCTION public.finish_week_readback(p_receipt uuid, p_revision text)
 RETURNS timestamp with time zone
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare r public.week_delivery_receipts; w public.programme_weeks; v jsonb; stamp timestamptz;
begin
 select * into strict r from public.week_delivery_receipts where id=p_receipt for update;
 select * into strict w from public.programme_weeks where id=r.programme_week_id;
 v:=delivery_private.review_week(r.target_type,r.target_id,w.week_number);
 if r.revision is distinct from p_revision or v->>'revision' is distinct from r.revision or (v->>'current_week')::int is distinct from w.week_number
 or jsonb_array_length(v->'issues')>0 or w.published_at is null or w.status not in ('live','completed') or w.verification_status<>'verified' then
  raise exception 'The recipient or reviewed content changed during verification'; end if;
 update public.week_delivery_receipts set verified_at=coalesce(verified_at,now()) where id=r.id returning verified_at into stamp;
 return stamp;
end $function$
;
revoke all on function public.finish_week_readback(uuid,text) from public,anon,authenticated;
grant execute on function public.finish_week_readback(uuid,text) to service_role;
