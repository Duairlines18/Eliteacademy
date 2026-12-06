-- Existing production function, disposable database fixture only.
CREATE OR REPLACE FUNCTION public.admin_copy_programme_week(p_source_week_id uuid, p_target_week_number integer DEFAULT NULL::integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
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
  if not exists (
    select 1 from public.admin_profiles ap
    where ap.user_id = (select auth.uid())
  ) then
    raise exception 'Admin access required';
  end if;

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
  where pw.programme_id = v_source.programme_id
    and pw.tier_id is not distinct from v_source.tier_id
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
      v_source.programme_id,v_source.tier_id,v_target_number,v_source.phase,v_source.weekly_objective,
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
$function$
;
