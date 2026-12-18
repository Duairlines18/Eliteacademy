# Institutional onboarding runbook — v1 (draft)

This runbook describes the target admin process. Only the non-mutating configuration validation and preview exist on this branch so far. Do not activate schools in production using this draft.

## 1. Prepare
An authorized academy admin/account manager confirms the institution, crest usage rights, motto, accessible palette, cohort, programme duration and dates, expected weekly coached attendance, actual training days and explicitly classified coached/optional/routine records. Use existing organization, cohort, programme and training-day references. Never put contact details, credentials or access codes in GitHub fixtures. Confirm role assignments in existing admin workflows.

## 2. Validate / preview
Construct the v1 manifest using the contract in supabase/functions/_shared/institutional-config.mjs. The local preview command is:
```sh
node scripts/preview-institutional-onboarding.mjs /path/to/private-draft.json
```
The command performs no writes and does not call Supabase. It returns only school name, duration, expected coached frequency, actual session counts by week, and toolkit counts by role. Fix invalid input before requesting activation. Keep the private draft outside the repository.

## 3. Server-side preparation (not implemented in this slice)
An authorized admin service must resolve and verify all referenced records against the selected organization and cohort. Validate programme dates, actual day kinds, published editions, crest ownership/content, current and historical week state, staff/athlete assignments, role permissions and current activation state. Missing references or a mismatched organization must reject the operation. Separate preview from activation; preview cannot authorize a write.

## 4. Explicit activation (not implemented)
Admin previews the exact shared coach and athlete layouts for the new school, reviews content and counts, then explicitly activates the enrollment. Revalidate within the activation transaction and audit the actor, version and timestamp. Publish through the existing verified programme publication process. Never automatically publish a draft week or unlock future content. New schools are configuration-only once universal runtime is implemented and verified.

## 5. Acceptance and operations
Verify named coach, athlete and director access, no cross-school access, publication locks, correct role toolkits, exact prescriptions, demos and copy, attendance/roster, navigation and iPhone/Android/desktop. Record expected coached attendance frequency independently of actual training day count. If a school changes configuration, validate and preview before activation. Disable a new enrollment if necessary without deleting programme history. Physical devices and authenticated production smoke require founder release approval.

See SCHOOL_HUB_STANDARD.md for migration sequencing, security and release gates.

## Independent specialist editions — founder-approved scope (18 Dec 2026)
100m, 200m, 800m and PLYO are independent catalogue entries in the existing edition/assignment tables; no separate catalogue or grants. The restricted deployed 2.1.0 founder preview has role projections for 100m and 200m (plus existing 400m/LJ/TJ), but no 800m projection; the public 800m product page is not a complete approved educational edition. Recover or prepare and founder-review the complete 800m role projections before registration. Never infer prescriptions or invent missing footage. PLYO uses the existing horizontal-plyometric lesson renderer and programme context; preserve the Saints derived companion when no explicit PLYO assignment exists, and show only one when both exist.

Offline preparation: `node scripts/prepare-toolkit-editions.mjs /private/reviewed-role-projections.json /private/draft-editions.sql 2.1.0 100 200 PLYO`. Input is JSON with coach/athlete arrays, not raw Product Lab content. Keep the private projection and generated SQL outside GitHub and CI. The script writes unpublished drafts only and aborts on mismatching existing edition content or published edition; no programme/assignment changes. A separate reviewed production operation is required to execute the generated SQL, verify renderer and content, publish editions, then assign them through existing scope rules. 800 is rejected until a reviewed role projection exists. A full independent PLYO demo/role regression, actual export validation, isolated SQL execution and complete catalogue acceptance remain required.
