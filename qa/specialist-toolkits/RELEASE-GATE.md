# Specialist Toolkits v2.1.0 — restricted release handoff

## Verified deployment boundary
The authenticated QA Preview is an internal athlete identity on the existing public Hub, not an independently deployed frontend. The repository Pages workflow publishes main to the public site. The Supabase project has only its default branch. The older hub-preview Edge Function is a separate temporary test surface and must not be repurposed for this release. Hosted default Supabase domains do not render GET text/html as an interactive site.

## Existing identity
Read-only database verification confirmed exactly one enabled delivery_private.qa_preview_targets row joined to the confirmed QA auth identity through athletes.athlete_user_id. The founder admin identity is separately confirmed. Do not create users, modify assignments, or grant toolkit entitlements. Pin the already verified QA user UUID at deployment in private configuration; use server-side auth.getUser(token) and a live enabled-target check. Role is a preview scenario, not a production role change.

## Release gate
The branch contains a generic renderer, role projection, simulator, handler and synthetic browser tests. Source records and private HTML must stay out of GitHub and CI artifacts. Package only allowlisted role projections in the server-side deployment bundle; re-read exactly v2.1.0 and compare all 40 resource paths. No raw records or contributor media. Fail closed on an invalid token, non-QA identity, disabled target or invalid scenario. Do not change RLS or expose the private schema. Use no-store responses. Do not deploy the existing static Pages workflow from this branch.

Required before live QA access: separately authorised restricted frontend hosting or explicit approval for an inert founder-only entry on the existing website; wire the server-only endpoint to that frontend; verify live anonymous/customer denial and actual QA sign-in on mobile. The exact new URL cannot be certified until this occurs. Do not represent the synthetic screenshots as a live authenticated account.

## Evidence
GitHub Actions run 48719802669 passed three toolkit contract tests, 39 existing regressions and 10 synthetic role views / 80 resource clicks, both jump simulators and back navigation. Screenshot artifact 16490061289 is synthetic only. The implementation remains unmerged and undeployed.
