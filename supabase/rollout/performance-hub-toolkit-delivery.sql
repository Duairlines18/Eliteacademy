-- Apply before releasing the two bootstrap functions. Intentionally starts empty.
begin;
create table public.hub_toolkit_editions (
  id uuid primary key default gen_random_uuid(),
  event_key text not null,
  version text not null,
  athlete_content jsonb not null,
  coach_content jsonb not null,
  published_at timestamptz,
  unique(event_key, version),
  check (athlete_content ? 'id' and athlete_content->>'id'=event_key),
  check (coach_content ? 'id' and coach_content->>'id'=event_key)
);
create table public.hub_toolkit_assignments (
  id uuid primary key default gen_random_uuid(),
  edition_id uuid not null references public.hub_toolkit_editions(id),
  programme_id uuid not null references public.programmes(id),
  athlete_id uuid references public.athletes(id),
  cohort_id uuid references public.cohorts(id),
  check (num_nonnulls(athlete_id,cohort_id)=1),
  unique nulls not distinct (edition_id,programme_id,athlete_id,cohort_id)
);
create index hub_toolkit_athlete on public.hub_toolkit_assignments(athlete_id,programme_id);
create index hub_toolkit_cohort on public.hub_toolkit_assignments(cohort_id,programme_id);
alter table public.hub_toolkit_editions enable row level security;
alter table public.hub_toolkit_assignments enable row level security;
revoke all on public.hub_toolkit_editions,public.hub_toolkit_assignments from public,anon,authenticated;
grant select on public.hub_toolkit_editions,public.hub_toolkit_assignments to service_role;
commit;
