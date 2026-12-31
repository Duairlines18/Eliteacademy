# Parent-managed Performance Hub — architecture V1.0

Status: founder-approved product standard; generalization and parity acceptance pending engineering QA and release approval.
Scope: Du Airlines Elite Academy's own coaching operations, all authorized parent-managed athletes, independent of name, sport, programme title or training week.

## Single architecture
The authenticated parent role and server-scoped assigned published programme select the same shared experience. Do not fork dashboards or gate the architecture on an athlete name, sport, fixed week number or programme title. Athlete identity, programme, published weeks, sessions, prescriptions, assigned routines, challenges (when published), verified assessments and assigned toolkits are data, not UI variants. Do not copy another athlete's content or results. No fixed session count, sport-specific assessments or artificial results.

GitHub is the source of truth for versioned presentation, role contract and regression tests. Supabase is the source of truth for authenticated parent-to-athlete association, assignment, entitlement, publication, verified coaching data, feedback and safety state. Reuse existing athlete/programme relationships, published week delivery and RLS; avoid a separate layout table or per-athlete configuration unless a demonstrated requirement warrants it.

## Parent experience
- Full-width responsive Du Airlines branding; personal greeting and programme title.
- Weekly Standard, voluntary Athlete Check-In, illustrative expandable My Progress, published week selection, then selected training day.
- Show only actual authorized assessments; use comparable baseline/current measurements, units and meaningful percentage changes. No invented numbers or irrelevant placeholder metrics.
- Day-linked My Routines (warm-up and recovery), optional assigned challenge, Quick View and full-screen Present Workout. Render only actual published sessions and movement prescriptions, including doses, rest and verified demonstration references.
- Retain necessary coach and safety guidance once in an appropriate accessible location. Deduplicate identical guidance and avoid redundant session notes in full-screen presentation; preserve unique instructions and underlying coaching data.
- Parent check-in is voluntary after practice; existing one editable report per calendar week, emoji choices, optional additional answers, authenticated idempotent storage and Control Room visibility. No overdue parent feedback gate or automatically submitted report. Preserve reported-pain holds and all private-athlete cadence rules.
- Previously published weeks read-only where authorized; future unpublished weeks locked. No invented workouts, routines or assessments.

## Founder Review
Use the same published parent projection, presentation and workout controls with explicit read-only capabilities; no candidate content in ordinary review. Full-screen role parity, same published day and week availability, same coach guidance, local-only interactive check-in preview, no real feedback/history mutation or completion writes. Authorize founder, role and pinned subject server-side. Account identity and role changes invalidate prior data. Distinguish preview mode only where necessary to communicate no persistence.

## Acceptance and release
Use existing shared renderer and parent delivery functions; remove identity/sport/week-dependent presentation conditions only from the parent architecture, not authorized QA candidate selection or other roles' access checks. Inspect the pending published-history release before integration. Test current reference experience plus a synthetic differently named athlete, another sport, another week, variable days, sparse/absent assessments and routines. Verify ordinary parent and Founder Review visual parity at phone and desktop widths (Chromium/WebKit), local-only preview, manual authenticated check-in, retry/amendment, pain hold, cross-account denial, published history, locked future weeks, private/school regressions. Preserve programme records, policies, private configuration and existing published content. Require all applicable CI, exact-head merge/deployment approval and production verification. No production test feedback on real athletes.

## Onboarding operating model
Create or identify the authorized parent account, link the athlete, assign an individualized programme, publish the verified workouts/routines and any assessments, then review through Founder Review. Subsequent weeks change coaching data, not dashboard code. No account-specific UI development should be required.

Build once. Configure. Publish. Scale.
