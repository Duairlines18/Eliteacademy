# DU AIRLINES — UNIVERSAL PERFORMANCE HUB ARCHITECTURE v1.0

Status: founder-directed product standard; implementation in progress on this feature branch.
Priority P1. No production activation authorized by this document.

## Reference and immutable intent

Founder-approved design: St George's College coach and athlete architecture, originally audited at PR #227 / 3971d89c59018e858444aa56fd9d683243447eda. Engineering baseline for this branch is main at be8d3ccb342eeb64dcffeddfe506c2c77edf1d78 (includes PR #228 founder preview).
Preserve the existing rendered experience, illustrations, typography, spacing, colour values, content, and role-specific actions. Capture actual before/after browser screenshots against these reference views. A name or CSS class change is not a redesign. New school configuration must never require a frontend source change or deployment.

## Product contract

School crest, name, motto and institutional colour tokens; personal greeting, programme name, week and phase; illustrated Trust · Composure · Gratitude · Execute; coach feedback or athlete check-in; assigned routines; My Toolkits with assigned event education; Understand / Visualise / Apply / Competition where applicable / Develop / Reflect; Your Coaching Plan or Your Training; dynamic published week selectors and locked weeks; Day 1 onward from prescribed training days; integrated warm-ups and exact prescription/demo/coaching cues; View, Present, Copy Workout; coach-only print; one authorized coach roster and attendance manager.
Private athlete academy branding and independent assignments, ordinary parent permissions and read-only sports director and founder preview boundaries remain unchanged. Zero toolkits is a legitimate assigned-content state, not a missing dashboard. Jumps and plyometrics come from authorized assignments, never institution name.

## Universal audience standard — founder clarification, 18 December 2026

Build once, configure, publish. One product architecture covers school coach, school athlete, private athlete, parent-managed athlete and sports director. Shared presentation components, section order, illustrations, lesson navigation, workout renderer and delivery patterns are the product standard; role-specific affordances and existing entitlements remain authoritative. No cloned dashboard, per-athlete frontend release or institution-specific rebuild.

| Audience | Branding and assignment scope | Permission boundary |
| --- | --- | --- |
| School coach | Authorized institutional identity and assigned cohort | Existing verified coaching, print, roster and attendance permissions |
| School athlete | Authorized institutional identity and assigned cohort/programme | Athlete-scoped content and feedback; no staff-only data or actions |
| Private athlete | Academy branding and individual published assignment | Existing verified athlete ownership and account entitlement; current workout copy policy |
| Parent-managed athlete | Academy branding and the actual linked athlete's published assignment | Existing parent ownership, guided delivery and feedback; preserve current parent copy restriction unless separately approved |
| Sports director | Authorized institution and assigned cohort | Existing read-only leadership view; no coaching writes |
| Founder review | Explicitly authorized, pinned review target | Read-only; never impersonate an athlete or expose other families' records |

Content such as speed and movement, plyometrics, sprint events and horizontal jumps is driven by actual prescribed programme content and authorized toolkit/routine assignments. These are examples of coaching pathways, not new invented catalogues. Existing approved educational content is reused; an unassigned toolkit is not shown. Zero, one and multiple toolkits must all work. Actual session days, progress and publication state are resolved from the assignment rather than a role or customer name.

Private and parent bootstrap functions already call shapeBootstrap with athlete role; preserve that common data projection and reuse the shared visual components after authorization. Do not treat a parent-managed account as a private-athlete login. Keep founder-only preview distinct from ordinary parent access. The existing institutional manifest is for school onboarding only; individual/parent assignment continues to use existing athlete/programme and ownership records rather than fake institutions or duplicate configuration tables.

GitHub is the versioned architecture, design, contract, migration, code and test source of truth. Supabase is the live configuration, programme, assignment, entitlement and publication source of truth. No duplicated application per school or athlete.

Acceptance adds normal parent-managed athlete and private-athlete parity checks with different assigned content, including speed/movement and plyometrics where already assigned. Verify parent cannot retrieve another family's assignment, cannot gain athlete/staff-only permissions or change entitlement through presentation configuration, and receives only published authorized content. Preserve existing copy/print rules, check-in, routine/demo behaviour, and authenticated route reload. Keep PR #228 founder preview working independently.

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

## Persistence and migration sequence — target and release order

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

Feature branch implementation now includes the strict v1 contract, offline preview, additive institutional_hub_revisions migration with explicit day classifications in the revision manifest, admin-authorized revision RPC/Edge endpoint, shared school branding and delivery projection, parent/private shared presentation, and independent toolkit draft preparation. The existing Saints path remains the unenrolled reference fallback. The earlier corrected candidate f8758a54546b7bb6480e0906b1e2dc154deece8c passed contract QA including isolated PostgreSQL catalogue registration tests. Current-head delivery tests and complete regression must be verified separately. No production schema, activation or catalogue changes are authorized. End-to-end Control Room preview/activation/publication, actual private edition draft execution, 800m content approval, two-school browser acceptance and reference screenshot comparison, and hosted auth/release verification remain open. This draft is not release-ready.

## January 2027 readiness — founder clarification, 29 December 2026

The approved St George’s white-and-red experience is the visual acceptance reference across all audiences: premium, predominantly white, restrained institutional accents, clear typography, generous spacing and simple navigation. Preserve existing reference tokens and shared components; use academy green for private and parent-managed experiences and authorized school colours for institutions. Do not create separate dashboards or alter role permissions to achieve visual parity.

Release gates: capture reference and candidate browser views; verify six existing active private assignments without changing programmes; preserve paused assignments; verify ordinary parent access independently of founder preview; exercise two synthetic schools including a 40-athlete/six-coach cohort with three coached days and one optional day; verify cross-user access, published content, exact prescriptions and canonical demonstrations. No production fixtures. Keep assessment and programming-editor expansion in PR #232 separate from architecture readiness unless a demonstrated dependency requires it. Preserve PR #233 founder preview. No migration, publication, merge or deployment without separate approval. These are acceptance requirements, not completed test results.
