-- Reviewed additive rollout: apply before new hub-data; do not grant content until new hub-data is verified.
begin;
alter table public.hub_toolkit_assignments add column coach_only boolean not null default false;
alter table public.hub_toolkit_assignments add constraint hub_toolkit_coach_only_cohort check (not coach_only or cohort_id is not null);
commit;
