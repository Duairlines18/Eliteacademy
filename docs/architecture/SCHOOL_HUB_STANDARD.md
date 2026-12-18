# DU AIRLINES — UNIVERSAL PERFORMANCE HUB ARCHITECTURE v1.0

Status: founder-directed product standard; implementation in progress on this feature branch.
Priority P1. No production activation authorized by this document.

## Reference and immutable intent

Founder-approved design: St George's College coach and athlete architecture, originally audited at PR #227 / 3971d89c59018e858444aa56fd9d683243447eda. Engineering baseline for this branch is main at be8d3ccb342eeb64dcffeddfe506c2c77edf1d78 (includes PR #228 founder preview).
Preserve the existing rendered experience, illustrations, typography, spacing, colour values, content, and role-specific actions. Capture actual before/after browser screenshots against these reference views. A name or CSS class change is not a redesign. New school configuration must never require a frontend source change or deployment.

## Product contract

School crest, name, motto and institutional colour tokens; personal greeting, programme name, week and phase; illustrated Trust · Composure · Gratitude · Execute; coach feedback or athlete check-in; assigned routines; My Toolkits with assigned event education; Understand / Visualise / Apply / Competition where applicable / Develop / Reflect; Your Coaching Plan or Your Training; dynamic published week selectors and locked weeks; Day 1 onward from prescribed training days; integrated warm-ups and exact prescription/demo/coaching cues; View, Present, Copy Workout; coach-only print; one authorized coach roster and attendance manager.
Private athlete academy branding and independent assignments, ordinary parent permissions and read-only sports director and founder preview boundaries remain unchanged. Zero toolkits is a legitimate assigned-content state, not a missing dashboard. Jumps and plyometrics come from authorized assignments, never institution name.

## Verified dependency map (baseline main)

| Component | Evidence | Target |
| --- | --- | --- |
| hub-delivery/performance-hub.js | premium layout and finishSaintsCoach conditional on Saints shell; jumps grouping and routine labels tied to that branch | shared school role layout, content-driven grouping and labels; retain private layout |
| hub-delivery/premium-v2.js | schoolBrand checks fixed cohort/organization; schoolBanner and schoolWorkoutText accept only reference brand | validated branding projection, safely escaped output, same reference crest and copy text |
| hub-delivery/performance-hub.css, school.css | selectors and fixed red/green/paper values, including lesson and print | shared selectors and scoped palette tokens, exact reference values for Saints |
| index.html | activeSchoolBrand, isSaintsSchool, shell, workout/routine/export routes, presentation and history depend on school-specific conditions | resolved authorized school theme on all relevant routes; no role widening |
| supabase/functions/_shared/performance-hub-pilot.ts | school cohort ID comparison after identity resolution | explicit active school enrollment matched to authorized organization and cohort |
| supabase/functions/_shared/hub-service.ts | history, assigned toolkits, assigned coaches and history action rely on pilot | same authorization plus explicit enrollment; role-scoped publication checks |
| supabase/functions/_shared/hub-core.ts | shapeBootstrap projects current week and sessions but no school brand or structured session classification | additive server-owned projection; retain prescriptions, notes and publication locks |
| supabase/functions/_shared/supabase-repository.ts | existing current/history queries scope by cohort programme and tier; assignedToolkits scopes programme and subject and excludes coach-only athlete editions | reuse queries; add scoped config lookup and explicit classification |
| supabase/functions/_shared/school-identity.ts | verifies named athlete cohort, organization, type, programme and active access; staff cohort membership and active authorized profile | retain actual checks for every request; never treat theme config as authorization |

The latest public schema has organizations, cohorts (expected_sessions_per_week), programmes, programme_weeks, training_days, athletes, staff_profiles, staff_cohorts, hub_sessions, hub_toolkit_assignments, hub_toolkit_editions, school_attendance and admin_profiles. organizations has no branding columns; training_days has no explicit kind column. Reuse existing records instead of parallel programme tables.

## Versioned configuration v1

The pure draft validator and preview are implemented in supabase/functions/_shared/institutional-config.mjs. Its strict shape permits only version, organization/cohort/programme references, branding, duration, dates, expected coached frequency, week/day classification references and toolkit edition references. It does not store or accept coaching prescriptions, identities, access codes or credentials. The manifest is a validation input, not a new database source of truth. Dates, duplicate references, version, text, safe raster asset key, hex palette, critical text contrast and enum values are validated. The palette has accent/onAccent, paper/ink, deep/onDeep, soft and line tokens.
Actual training day count = coached + optional; standalone routines do not count. Expected coached attendance frequency is distinct, and is not used to fabricate published sessions. Existing prescriptions and reviewed exercise/demo content must not be altered. Legacy classifications remain unresolved until explicitly reviewed. Do not backfill from title heuristics.
The dry-run function returns counts by week and role, not permissions. activationAllowed is always false. Database reference ownership, actual publication, asset ownership/content, admin authentication and activation are not yet implemented by this validator. Do not present it as an activation service.

## Proposed persistence and migration sequence (not yet implemented)

1. Add an organization-scoped versioned branding configuration and explicit cohort enrollment state (draft/active/disabled) using existing organization and cohort keys. Prefer additive, constrained fields or narrowly scoped tables; no replacement of live programme tables. Validate organization/cohort ownership before activation. Store only safe raster asset references, tokens and branding text. Restrict reads/writes using existing server-side authorization; no broad anon/authenticated grants or public access to private configuration records.
2. Add nullable training-day classification (coached, optional, routine); never overwrite or reorder historical rows. New institutional publication requires a reviewed kind for each actual day, including routines. Backfill Saints from founder-reviewed existing actual rows in isolated QA, not text heuristics. Preserve existing legacy experience until approved classification and activation.
3. Seed exact Saints brand and explicit enrollment through a reviewed migration/activation step. Do not duplicate or copy live athletes, sessions, access codes, programme records, toolkit editions, attendance or feedback. Capture reference before/after screenshots and compare actual current-week prescriptions and exports.
4. Add a repository lookup for config/enrollment derived from authorized cohort and organization; fail closed for missing, disabled, invalid or mismatched configuration. An authorized but unenrolled school retains its existing delivery path. Never let a request body choose school identity. Verify programme status, current publication, tier, and history. Use the same authorization before each data action. Preserve named athlete, coach, sports director and shared-session boundaries.
5. Generalize presentation, selectors and route handling incrementally. Carry validated tokens into standalone lesson/presentation/print surfaces and remove residual Saints-only label/colour dependencies. No separate school renderer. Keep private paths and the founder preview unchanged.
6. Add admin-only draft validation, preview, transactionally revalidated explicit activation and existing publication workflow integration. Server computes school ownership and role assignment, checks dates and week states, verifies allowed toolkit edition, crest content and references. Do not trust client-provided activation flags. Audit actor, timestamp, version and config changes. No production migration/deploy without separate founder approval.

## Verification / release gates

- Existing Saints and private athlete screenshot and browser journeys preserved; actual reference screenshots still need capture/comparison.
- Two non-Saints synthetic schools with distinct palettes, durations, frequencies and toolkit combinations; zero/one/multiple editions.
- Configuration-only onboarding and authorized direct routes, reload, theme, history and locks, actual sessions, exact copy, integrated warm-up, presentation and coach-only print.
- Negative authorization tests use actual server logic for cross-school, cross-role, inactive identities, mismatched organization/cohort/programme, unassigned staff, unpublished weeks and coach-only toolkits.
- Browser coverage: iPhone Safari/WebKit, Android Chrome and desktop; maintain existing full delivery and protected homepage regressions. No blanket test exceptions.
- Isolated migration verification: counts and IDs unchanged for existing records, reversible activation, rollback and RLS tests. No production migration as a QA mechanism.

## Rollback

Disable only newly activated institutional enrollments using an authorized audited operation; retain historical config and programme data. Keep legacy routing and original reference snapshot until parity is proven. Revert the application change and restore previous deployed functions if required. Additive schema can remain inert; destructive down-migrations, deleting configurations or rewriting programmes require separate approval. Exercise rollback in isolated QA first.

## Current implementation evidence

Feature branch initial slice: strict v1 contract, pure onboarding preview, synthetic contract tests (two brands, 2–5 actual sessions, zero/one/multiple toolkits), direct tests of existing school identity authorization with mock repository data, and dedicated CI. These are foundations only. Runtime generalization, migration, authenticated activation and publication, browser screenshots and end-to-end onboarding are open acceptance gates. This draft is not release-ready.
