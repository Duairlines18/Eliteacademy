# Institutional onboarding runbook — v1 (draft)

This runbook describes the target admin process and current feature-branch implementation. The manifest validator, offline preview, authenticated institutional-hub Edge endpoint, revision RPC/migration, and shared delivery integration exist in source. The migration and endpoint are not authorized for production deployment. A Control Room user journey and hosted acceptance remain release gates.

## 1. Prepare
An authorized academy admin/account manager confirms the institution, crest usage rights, motto, accessible palette, cohort, programme duration and dates, expected weekly coached attendance, actual training days and explicitly classified coached/optional/routine records. Use existing organization, cohort, programme and training-day references. Never put contact details, credentials or access codes in GitHub fixtures. Confirm role assignments in existing admin workflows.

## 2. Validate / preview
Construct the v1 manifest using the contract in supabase/functions/_shared/institutional-config.mjs. The local preview command is:
```sh
node scripts/preview-institutional-onboarding.mjs /path/to/private-draft.json
```
The command performs no writes and does not call Supabase. It returns only school name, duration, expected coached frequency, actual session counts by week, and toolkit counts by role. Fix invalid input before requesting activation. Keep the private draft outside the repository.

## 3. Server-side preparation (branch implementation, verification pending)
An authorized admin service must resolve and verify all referenced records against the selected organization and cohort. Validate programme dates, actual day kinds, published editions, crest ownership/content, current and historical week state, staff/athlete assignments, role permissions and current activation state. Missing references or a mismatched organization must reject the operation. Separate preview from activation; preview cannot authorize a write.

## 4. Explicit activation (revision RPC and Control Room manifest review implemented on branch)
Admin previews the exact shared coach and athlete layouts for the new school, reviews content and counts, then explicitly activates the enrollment. Revalidate within the activation transaction and audit the actor, version and timestamp. Publish through the existing verified programme publication process. Never automatically publish a draft week or unlock future content. New schools are configuration-only once universal runtime is implemented and verified.

## 5. Acceptance and operations
Verify named coach, athlete and director access, no cross-school access, publication locks, correct role toolkits, exact prescriptions, demos and copy, attendance/roster, navigation and iPhone/Android/desktop. Record expected coached attendance frequency independently of actual training day count. If a school changes configuration, validate and preview before activation. Disable a new enrollment if necessary without deleting programme history. Physical devices and authenticated production smoke require founder release approval.

See SCHOOL_HUB_STANDARD.md for migration sequencing, security and release gates.

## Independent specialist editions — founder-approved scope (18 Dec 2026)
100m, 200m, 800m and PLYO are independent catalogue entries in the existing edition/assignment tables; no separate catalogue or grants. The restricted deployed 2.1.0 founder preview has role projections for 100m and 200m (plus existing 400m/LJ/TJ), but no 800m projection; the public 800m product page is not a complete approved educational edition. Recover or prepare and founder-review the complete 800m role projections before registration. Never infer prescriptions or invent missing footage. PLYO uses the existing horizontal-plyometric lesson renderer and programme context; preserve the Saints derived companion when no explicit PLYO assignment exists, and show only one when both exist.

Offline preparation: `node scripts/prepare-toolkit-editions.mjs /private/reviewed-role-projections.json /private/draft-editions.sql 2.1.0 100 200 PLYO`. Input is JSON with coach/athlete arrays, not raw Product Lab content. Keep the private projection and generated SQL outside GitHub and CI. The script writes unpublished drafts only and aborts on mismatching existing edition content or published edition; no programme/assignment changes. A separate reviewed production operation is required to execute the generated SQL, verify renderer and content, publish editions, then assign them through existing scope rules. 800 is rejected until a reviewed role projection exists. A full independent PLYO demo/role regression, actual export validation, isolated SQL execution and complete catalogue acceptance remain required.

## Release order — zero additional infrastructure
Preserve the last verified production deployment. Review exact-head CI, actual private toolkit draft preparation and isolated execution, the two-school end-to-end browser journeys, and the administrator preview/activation/publication flow before requesting release approval. The new schema must precede deploying code that queries it; existing unenrolled schools retain the legacy path. Do not deploy an Edge function that depends on an absent table. Activation does not publish a workout or unlock a future week. Obtain separate explicit founder approval for production migrations, function/frontend deployments, catalogue publication and actual assignments. Verify readback and existing account access after approved release. The 800m toolkit remains blocked until complete approved role projections exist. No paid staging or new subscriptions.

Control Room entry: existing `/hub/programming/` → Institutional enrollment. Paste the private, approved v1 manifest, select activate/update or disable, review the server-validated references and revision, explicitly confirm, then commit enrollment. This is a minimal manifest-based review, not a school-record creation wizard or rendered coach/athlete preview. Use the separate existing programming workflow for actual publication and readback. UI browser QA uses mocked transport; hosted acceptance and real-school visual preview remain mandatory.

Rollback review: the Control Room uses a separate read-only `preview_disable` operation against the exact last saved manifest, so a missing crest or outdated toolkit reference cannot prevent an administrator from reviewing a disable. The same admin checks and revision guard apply. Disable records a new immutable revision; it does not delete data, publish a week, or grant access. Restore valid references before reactivation. Verify the isolated stale-reference rollback tests and hosted behavior before production release.


## Restricted draft review and 800m framework (follow-up)
The existing QA-only preview supports a separate draft_catalogue action: exact 100/200/PLYO version 2.1.0 rows (unpublished or already published; never future-scheduled), read only after confirmed allowlisted QA identity and enabled-target validation; existing 400/LJ/TJ projections and private TJ photos remain unchanged. The legacy catalogue action remains five events during deployment. The new frontend adds an explicitly framework-only 800m entry after successful authorization; six educational sections and four empty development slots, no lessons, footage, database edition or assignments. It is not publishable; the existing generator still requires complete reviewed role projections for 800m. Deploy the reviewed endpoint before the frontend, preserving private-config, private-projection and private-phase-photos files only inside the restricted deployment bundle. Never publish drafts just to preview them. This action supports review before and after publication, not a substitute for actual signed-in assigned delivery acceptance.
