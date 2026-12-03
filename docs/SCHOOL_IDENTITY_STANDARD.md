# Du Airlines School Identity Standard

Owner: Founder / Engineering Lead. Established with Saints release PR #162 (2026-12-02). This is an internal school coaching platform, not separate websites.

## Reusable onboarding contract
Collect school display name, approved crest asset, primary accent and contrast-safe secondary colours, optional motto and secondary line. Resolve the existing authorized organization ID and cohort IDs from Supabase, never a name match or URL parameter. Obtain approved roster, staff roles, programme and publication status separately. Branding never grants access.

## Current implementation and next school
- hub-delivery/premium-v2.js: identity(), schoolBrand(), schoolBanner(), schoolWorkoutText(). Saints currently uses a fixed verified organization/cohort and embedded crest.
- hub-delivery/school.css: school-specific colour overrides, accessible paper-like workout cards and print identity.
- index.html: activeSchoolBrand(), shell(), athleteCopyText(), renderCoachCommand(); preserve existing role/access checks.
- coach-command/coach-command.js: named greeting, print header and copy formatter.
- hub-delivery/delivery.js: includeDemos option; default remains true for other existing users.

Current Saints implementation is a reference implementation, not yet a generic configuration registry. Before activating the second branded school, refactor schoolBrand into a trusted organization-keyed registry with fields {key, organizationId, cohortIds, name, crest, accent, softAccent, border, motto, tagline}. Parameterize banner and copy text; validate/escape all text and allow only approved local crest assets and hex colours. Separate Saints-only workout/Form behavior from general branded presentation. Keep the green/gold academy outer frame and standard workout structure. Do not add a new school-specific component or backend per school. No external URL for a crest. No branding inputs from users at runtime. Do not change RLS.

## Delivery standard
- Athlete and coach greetings come from authorized profiles; director stays read-only.
- Trackside: legible contrast, accessible 44px touch targets, responsive layouts, exact approved prescriptions and demos.
- Print: school crest and motto, academy name, week/day and exact doses/rest; white paper, no roster or access credentials; wait for logo decode before printing.
- WhatsApp: school motto/name, academy name, week/day, numbered blocks, exact dosage/rest and a single authenticated session link. Never include athlete names, credentials, private notes or tokens in group export. If signed out, sign in and select the stated session. Don't change demo matching or prescribed movement order.
- Default unbranded school/private/parent experience remains intact.

## Athlete onboarding
Use existing individual codes where verified ownership and distribution are confirmed. Never infer student identity from access-code usage or old sessions. Reconcile placeholder records, historical completions, attendance, feedback and visits before renaming. If ownership is uncertain, use an explicitly approved credential rotation and revoke old sessions; preserve historical records separately. No code values in GitHub, shared documents or logs. Verify each roster entry, authorized cohort and programme assignment. No new passwords required for pilot.

## Release gate and rollback
Feature branch + approved scope; test synthetic cross-school/athlete role isolation and signed-out link behavior; check coach, athlete, director, parent and private views; exact prescribed dose/rest and demo order; print preview and copy at 375/390/430/768/1440px, including WebKit print. Run full delivery regression, Coach Command, parent setup and premium homepage QA. Merge only after founder approval and green checks; verify Pages deployment and authenticated production smoke test using authorized test accounts. Revert release commit if necessary; preserve database assignments and history.

Reference: PR #162. Next rollout: add a generic registry and prove a synthetic second school's independent styling before adding Churchill. Do not invent school colours or activate real school branding without approved assets and IDs.
