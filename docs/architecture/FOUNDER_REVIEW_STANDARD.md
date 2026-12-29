# Founder Review Centre — approved product specification

Founder approval: 29 December 2026. Implementation authorized; production release and permission changes require separate approval.

## Experience
Reuse the existing verified QA Preview account only after confirming exclusive founder control and explicitly authorizing its immutable server-side user ID. Keep ordinary parent access separate. Premium white-first shared Saints design, academy green navigation, institutional branding inside each reviewed experience. No cloned dashboards.

Home categories:
- Private athletes: Pride, Larry, Ishe, Charles, Chris, Samuel.
- Parent-managed athletes: Andria and other authorized active assignments.
- School athletes: select institution, then authorized athlete.
- School coaches: select institution, then authorized coach (including Coach Dube where assigned).
- Sports directors: select institution, then authorized director.

Each selection opens the same role-specific renderer and published delivery data as the ordinary user, with a persistent Founder Review / Read-only banner and return navigation. Do not impersonate an authentication session. Keep the founder identity in audit records. No feedback, attendance, training completion, onboarding, profile edits, programme changes or user activity writes from preview. Local navigation and workout presentation remain usable.

## Implementation order
1. Inspect existing founder preview endpoint, role services, renderers, QA account authorization and deployment workflows.
2. Build server-side fail-closed review authorization and allowlisted role/subject resolution; use existing published delivery projections, never client-supplied identity as authority.
3. Implement selector and private/parent review first; then school athlete, coach and director review using existing role projections. No new role permissions for ordinary accounts.
4. Verify denial for ordinary users, missing/revoked founder entitlement, mismatched school/role, inactive subject and unpublished content; test no writes and no activity tracking. Compare authenticated ordinary-role views with preview on mobile and desktop.
5. Obtain exact release approval before deploying or granting live founder entitlement.

## Acceptance
Existing Saints experience unchanged; six private programmes preserved; paused athletes unchanged; parent access isolated; school coach/director permissions preserved; no credentials or active codes exposed. Founder preview is not a substitute for ordinary-role authentication and RLS testing. Zero additional infrastructure expenditure.

Existing PR #233 preview remains intact until replacement is verified. PR #232 assessment/editor expansion remains separate. This specification is not evidence of implementation or test completion.

### Feature branch integration

The review entry is `/#/hub/founder-review`. Its sign-in form uses the normal account authentication client. A dedicated review route handles the session before any ordinary profile, onboarding, check-in, visit, or school-session bootstrap. Subject changes stay within this route. Each list, selection, and history request verifies the bearer token on the server.

The founder-approved private deployment amendment uses the existing deployment-only `private-config.mjs` module. Preserve its existing `allowedId`, `payload` and `previewAthleteId` exports byte-for-byte. Add an optional `founderReview` export only at explicit activation: `{userId, subjectKeys}`. `userId` is the immutable confirmed founder account UUID; `subjectKeys` pins each approved role and identity. Private keys have form `private-athlete:athlete-UUID` or `parent-athlete:athlete-UUID`. School keys have form `school-athlete:COHORT_UUID.school-athlete.PERSON_UUID`, `school-coach:COHORT_UUID.school-coach.PERSON_UUID` or `sports-director:COHORT_UUID.sports-director.PERSON_UUID`. UUIDs are canonical lower-case. No real IDs, private config or credentials may be committed or placed in client code. Missing, empty, malformed or ambiguous configuration disables founder review; there is no legacy-parent or environment fallback. Resolve current active authorization on each request and intersect with the exact role/identity pins; new cohort members are not automatically included. Legacy shared school access is excluded. The original parent preview retains its existing private configuration and gate.

Run the Founder shared preview QA workflow on the proposed commit. The browser fixtures exercise the shared renderer with synthetic subjects. Hosted acceptance separately requires the founder account, an authorized environment and real assignments. Verify school grouping, session expiry, back navigation, publication cutoffs, toolkit and demo matching, attendance presentation and absence of changes to engagement or operational records. Compare the same published week in the ordinary role view and the review route on Safari and desktop.

Release order after explicit approval: preserve the current Edge Function bundle including private configuration, deploy the exact new bundle with the `founderReview` export absent, release the static bundle, then redeploy the same version-controlled files with only the verified deployment-private `founderReview` export added. Initially pin exactly the 15 founder-approved active experiences; if live resolution is ambiguous, stop rather than widening scope. Check bundle parity, JWT verification and ordinary-parent regression; the founder must sign in for authenticated acceptance. For rollback, first redeploy without the optional export, then restore the previous static revision and Edge Function bundle and verify the legacy parent preview. No database migration or new account is required.


### Founder Review Centre V2 — founder-approved implementation

- Keep the five role experiences and all 15 existing authorization pins unchanged. The homepage uses actual authorized list counts and scoped visual refinements. Both toolkit surfaces are linked from the Founder Centre and use the existing Supabase Auth session.
- The restricted QA catalogue remains the existing coach/athlete Product Lab preview, including its 800m framework. The Toolkit Draft Studio instead reads exact stored delivery editions and their real publication and assignment metadata. Do not conflate QA reference content with the currently assigned edition.
- The studio reuses the existing specialist-toolkit-qa function, its private allowlisted QA identity and active private-preview-target verification. The additional studio route requires a separate deployment-only optional boolean `toolkitEditorEnabled` (absent/false disables all studio operations). No general admin grant, new account, RLS policy, public table grants or database migration. The existing QA function private identity, projection and photo modules must remain unchanged except for the optional activation flag in its private config.
- Editable fields are allowlisted existing plain text values in the actual athlete/coach content shape. Neither IDs, media, exercises, role, navigation, source, assignment nor publication fields can be changed. The source fingerprint binds the save to the exact stored edition. Each save is a parameterized transaction, reading/locking the source and inserting a new unassigned revision with `published_at=null`. No overwrite or deletion; version includes timestamp, source edition ID and a unique revision identifier. Preview both editions using the existing assigned-lesson renderer with no athlete session impersonation. Review exact text changes before saving.
- Scope is the six existing database editions (100, 200, 400, LJ, TJ, PLYO) and studio-created unpublished unassigned revisions. 800m remains framework-only; Athletic Performance PR #232 remains separate. Live publication, assignment switching, new event creation and demo/media changes are outside this first draft-editing release and require separately reviewed engineering and founder approval. No automatic publication. Existing published content is immutable in this workspace.
- QA: run all required workflows, including legacy founder role browser flows and new editor security, store and browser tests. Negative tests for ordinary parent, athlete, coach/director/admin, absent activation, stale source, arbitrary JSON path, role crossover, changed exercise/media IDs and publish action. Browser test edits both editions, inspects exact diff, previews in shared renderer, saves a separate synthetic draft, and signs out. Hosted acceptance still required; do not confuse synthetic QA with production verification.
- Release only after explicit approval for exact passing head: recover and compare deployed specialist-toolkit-qa bundle (currently v5) and retain its private files without exposing them. Deploy exact versioned backend with studio flag absent; verify existing preview still available and JWT remains enabled. Merge approved frontend, verify Pages deployment, then redeploy with only optional studio flag enabled. Verify founder catalogue, ordinary-account denial, draft-only save (using an explicitly approved founder test draft, never a published row), legacy preview and ordinary athlete/parent regression. Rollback by removing studio flag first, restoring old function/static revision if needed; retain any legitimate saved draft history. Zero additional infrastructure expenditure.
