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
