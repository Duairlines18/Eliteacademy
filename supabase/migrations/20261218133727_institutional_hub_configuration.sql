begin;

-- Empty until an administrator explicitly enrolls a cohort. The manifest is an
-- immutable approval snapshot; live assignments and publications still govern delivery.
create table public.institutional_hub_revisions (
  cohort_id uuid not null references public.cohorts(id),
  revision integer not null check (revision > 0),
  organization_id uuid not null references public.organizations(id),
  programme_id uuid not null references public.programmes(id),
  enabled boolean not null,
  manifest jsonb not null check (jsonb_typeof(manifest) = 'object' and manifest @> '{"version":1}'),
  actor_id uuid not null,
  recorded_at timestamptz not null default now(),
  primary key (cohort_id, revision)
);
alter table public.institutional_hub_revisions enable row level security;
revoke all on public.institutional_hub_revisions from public, anon, authenticated, service_role;
grant select, insert on public.institutional_hub_revisions to service_role;

-- Only public school emblems belong in this bucket. No browser write policies.
insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('institutional-crests','institutional-crests',true,524288,array['image/png','image/jpeg','image/webp']);

create function public.review_institutional_hub(
  p_actor uuid, p_action text, p_manifest jsonb, p_expected_revision integer
) returns integer language plpgsql security invoker set search_path = '' as $$
declare
  c public.cohorts%rowtype;
  previous public.institutional_hub_revisions%rowtype;
  tier_id_for_cohort uuid;
  wk jsonb;
  week_id uuid;
  current_revision integer;
begin
  if not exists (select 1 from public.admin_profiles where user_id=p_actor)
     or p_action is null or p_action not in ('preview','preview_disable','activate','disable') then
    raise exception 'Administrator authorization required';
  end if;
  select * into strict c from public.cohorts where id=(p_manifest->>'cohortId')::uuid for update;
  select * into previous from public.institutional_hub_revisions
    where cohort_id=c.id order by revision desc limit 1;
  current_revision := coalesce(previous.revision,0);
  if p_action in ('preview_disable','disable') then
    if previous.revision is null then raise exception 'Enrollment does not exist'; end if;
    if previous.manifest is distinct from p_manifest then raise exception 'Enrollment has changed'; end if;
    -- Disable remains available when previously valid references become stale.
    -- The exact immutable snapshot and revision still constrain the operation.
    if p_action='preview_disable' then return current_revision; end if;
  else
    if c.organization_id is distinct from (p_manifest->>'organizationId')::uuid
       or c.programme_id is distinct from (p_manifest->>'programmeId')::uuid
       or c.start_date is distinct from (p_manifest->>'startDate')::date
       or c.end_date is distinct from (p_manifest->>'endDate')::date
       or c.expected_sessions_per_week is distinct from (p_manifest->>'expectedCoachedSessionsPerWeek')::int
       or not exists(select 1 from public.programmes p where p.id=c.programme_id
         and p.duration_weeks=(p_manifest->>'durationWeeks')::int) then
      raise exception 'Institution, programme, dates or attendance do not match the cohort';
    end if;
    if split_part(p_manifest#>>'{branding,crestKey}','/',1) is distinct from c.organization_id::text
       or not exists(select 1 from storage.objects o where o.bucket_id='institutional-crests'
          and o.name=p_manifest#>>'{branding,crestKey}'
          and o.metadata->>'mimetype' in ('image/png','image/jpeg','image/webp')) then
      raise exception 'Approved institutional crest required';
    end if;
    if c.tier is not null then
      select id into strict tier_id_for_cohort from public.programme_tiers where programme_id=c.programme_id and name=c.tier;
    end if;
    for wk in select value from jsonb_array_elements(p_manifest->'weeks') loop
      select w.id into strict week_id from public.programme_weeks w where w.programme_id=c.programme_id
        and w.tier_id is not distinct from tier_id_for_cohort and w.week_number=(wk->>'number')::int
        and w.phase=wk->>'phase';
      if exists(select 1 from jsonb_array_elements(wk->'days') d where
        not exists(select 1 from public.training_days td where td.id=(d->>'trainingDayId')::uuid and td.programme_week_id=week_id))
        or (select count(*) from public.training_days where programme_week_id=week_id) <> jsonb_array_length(wk->'days') then
        raise exception 'Day classifications must match the assigned week';
      end if;
    end loop;
    if not exists(select 1 from jsonb_array_elements(p_manifest->'weeks') w where (w->>'number')::int=c.current_week) then
      raise exception 'Current week must be configured';
    end if;
    if exists(select 1 from jsonb_array_elements(p_manifest->'toolkits') t where not exists(
      select 1 from public.hub_toolkit_assignments a join public.hub_toolkit_editions e on e.id=a.edition_id
      where a.cohort_id=c.id and a.programme_id=c.programme_id and a.athlete_id is null and e.published_at<=now()
        and a.edition_id=(t->>'editionId')::uuid and a.coach_only=(t->>'coachOnly')::boolean)) then
      raise exception 'Toolkit edition or role assignment unavailable';
    end if;
  end if;
  if p_action='preview' then return current_revision; end if;
  if previous.manifest=p_manifest and previous.enabled=(p_action='activate')
     and p_expected_revision in (current_revision,current_revision-1) then return current_revision; end if;
  if p_expected_revision is distinct from current_revision then raise exception 'Preview the latest revision'; end if;
  insert into public.institutional_hub_revisions(cohort_id,revision,organization_id,programme_id,enabled,manifest,actor_id)
  values (c.id,current_revision+1,(p_manifest->>'organizationId')::uuid,(p_manifest->>'programmeId')::uuid,p_action='activate',p_manifest,p_actor);
  return current_revision+1;
end $$;
revoke all on function public.review_institutional_hub(uuid,text,jsonb,integer) from public, anon, authenticated;
grant execute on function public.review_institutional_hub(uuid,text,jsonb,integer) to service_role;
commit;
