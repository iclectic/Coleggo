# Coleggo master efficiency roadmap

**Audience:** Product and engineering leads building Coleggo into a company-scale workplace commuting network.  
**Lens:** Senior platform engineering for an in-house mobility product (Uber-grade reliability and matching discipline, without becoming a public taxi marketplace).  
**Date:** 15 December 2026  
**Status:** Engineering pilot stack complete through rate-limit hardening. Next gate is moderated human validation (`docs/pilot_readiness.md`). Live IdP/FCM/OTEL/payments remain deferred.

## What Coleggo is for

Coleggo exists so verified colleagues can form dependable, recurring workplace journeys with privacy-preserving discovery, explainable matching, confirmation discipline and cancellation resilience.

The everyday story is simple: a colleague at the same company already drives a similar route past your area, and you want a reliable way to share that commute. That is green by design: fewer single-occupancy cars on the same corridor, without turning colleagues into taxi drivers.

It is not a public ride marketplace. Efficiency here means:

- higher seat fill on recurring corridors;
- fewer stranded passengers when a driver cancels;
- faster confirmation of tomorrow’s journey;
- lower privacy and trust risk than open lift-sharing;
- lower employer friction than unmanaged informal WhatsApp groups;
- measurable reduction in single-occupancy commuting where Circles form.

If a feature increases marketplace theatre (dynamic fares, live tracking spectacle, star ratings) without improving fill rate, confirmation rate or backup coverage, it is the wrong investment.

## Current plan stack (what already exists)

| Document | Role |
| --- | --- |
| `docs/two_hour_build_plan.md` | Original local Flutter prototype scope |
| `docs/plans/2026-07-15-001-feat-workplace-commuting-vertical-slice-plan.md` | Flagship product slice: Circles, shifts, matching, privacy |
| `docs/plans/2026-07-17-002-feat-production-readiness-plan.md` | First server-backed P1: auth, circles, journeys API |
| `docs/standout_*` | Audit, implementation order and completion review for the local slice |
| `docs/product_differentiation.md` | Product identity guardrails |
| `docs/domain_model.md` | Domain vocabulary |
| `docs/future_backend_requirements.md` | Backend capability backlog |
| `docs/prototype_validation_plan.md` | User-research validation before wider pilot |
| `docs/staging_deployment.md` | Staging host runbook |
| `docs/v4_migration.md` | Local-to-server migration contract |

**Verdict on the plan set:** Strong product identity and a coherent vertical slice. Phase 1–3 plus pilot slices closed server parity, operating metrics and rate-limit hardening. Remaining company-scale blockers are live identity/push credentials and human validation, not mock domain truth.

## Honest baseline

### Strengths worth keeping

- Clear non-marketplace identity and safety copy boundaries.
- Repository interfaces with mock vs backend seams.
- Commute Circles, journey occurrences, attendance and backup planning as first-class concepts.
- Deterministic explainable matching with limitations, not opaque scores.
- Privacy-preserving location model and audience rules documented.
- Staging Compose path, CI for Flutter and backend, JWT auth and Prisma schema for the first API surface.

### Critical gaps for a company-grade product

Historical planning gaps and their current state:

1. **Split-brain client.** **Closed** for pilot: backend mode uses server repositories for Circles, journeys, matching, reliability, messaging, workplaces and verification. Local mocks remain an explicit demo toggle only.
2. **Matching lives on the device.** **Closed** for pilot: matching is server-authoritative with explainable scores and worksite bounds.
3. **No journey generation job.** **Closed:** generate-journeys, confirmation-window and request-expiry jobs ship with facilitator manual triggers.
4. **Enterprise identity is incomplete.** **Open / deferred after validation:** mock OIDC and social OAuth seams are ready; live Entra/Okta/Auth0 and FCM/APNs credentials wait on human validation (roadmap item 62).
5. **Stringly-typed domain states.** **Closed** for pilot-critical fields: Prisma enums and transition guards cover circle, journey, request, moderation, attendance and related domain states.
6. **No operating metrics.** **Closed** for pilot: efficiency metrics, SLO/error-budget snapshot, capacity hints and rate-limit diagnostics are facilitator-visible.
7. **Messaging and moderation are local placeholders.** **Closed** for pilot: server-backed threads, reports, review transitions and quiet hours (mock push delivery until live FCM).
8. **README under-describes the plan.** **Closed:** root README indexes phases, pilot slices and docs map; keep it truthful as slices land.

## Efficiency model (optimise for these outcomes)

Track these as product SLIs. They replace vanity metrics such as “matches viewed”.

| Metric | Definition | Why it matters |
| --- | --- | --- |
| Circle fill rate | Occupied seats / available seats for active Circles | Core utilisation |
| Confirmation rate | Confirmed attendances / expected members before departure window | Dependability |
| Late cancellation rate | Cancellations inside the deadline window / journeys | Stranding risk |
| Backup coverage | Cancelled journeys with an accepted backup / cancelled journeys | Resilience |
| Time-to-confirm | Median minutes from prompt to first confirmation | Habit formation |
| Match eligibility precision | Share of surfaced matches with no hard limitation | Trust in scoring |
| Privacy incident count | Exact-address or contact leaks in API or UI | Non-negotiable guardrail |
| Verification integrity | Share of active users with valid worksite membership | Boundary integrity |

Target for a healthy workplace pilot: confirmation rate ≥ 80%, backup coverage ≥ 70% on cancellations, zero privacy incidents, and measurable fill-rate improvement vs informal carpool groups.

## North-star architecture

```text
Flutter client (thin, offline-tolerant cache)
        |
   HTTPS + auth (OIDC/JWT)
        |
API gateway / Express (typed contracts, rate limits, audit)
        |
Domain services: Matching | Circles | Journeys | Reliability | Messaging
        |
PostgreSQL (source of truth) + job runner (occurrence generation, expiry)
        |
Event log -> notifications / push / employer-safe aggregates
```

Principles:

- Server owns matching, membership, journey state machines and reliability events.
- Client owns presentation, local cache and optimistic UI with reconciliation.
- Mock repositories remain for demos and tests only; production builds must not mix mock domain truth with live auth.
- Prefer complete vertical slices over half-connected surfaces.

## Phased plan

### Phase 0: Plan clarity and pilot readiness (docs and gates)

**Goal:** One readable story of what Coleggo is, what is done, and what “efficient” means.

- Keep product differentiation and privacy principles as normative docs.
- Point README at this roadmap and the active engineering plans.
- Run `docs/prototype_validation_plan.md` before expanding user volume.
- Gate any external pilot on privacy copy, account deletion and verification-limit comprehension.

**Done when:** A new engineer can answer “what is Coleggo?”, “what is live vs mock?” and “what do we optimise?” from the README and this file in under ten minutes.

### Phase 1: Close the production seam (highest leverage)

**Goal:** One mode, one truth for the commute core.  
**Status:** Executed on 25 November 2026. See `docs/phase1_execution_report.md`.

1. Move matching, workplaces, verification sessions, commute requests and reliability behind the same backend flag path as circles and journeys.
2. Add server-side matching endpoint with the existing 100-point weights, eligibility and limitations.
3. Add journey occurrence generation (daily/cron) from active Circles, plus confirmation-window transitions.
4. Replace free-string states with Prisma enums and explicit transition helpers.
5. Add idempotent write endpoints for confirm, cancel and join.
6. Add refresh tokens or short-lived access tokens; store secrets only in secure storage.
7. Expand integration tests for register → verify → discover → join → confirm → cancel → backup.

**Done when:** A backend-mode build has no mock source of truth for Circles, journeys, matching or membership. Local-only mode remains an explicit demo toggle.

### Phase 2: Workplace operating system

**Goal:** Make Coleggo efficient for a single employer or multi-site organisation.  
**Status:** Slice executed on 26 November 2026. See `docs/phase2_execution_report.md`. SSO and real push delivery remain deferred.

1. Employer/admin tenancy: organisations, worksites, invitation codes, domain allowlists, verification renewal.
2. Optional SSO (OIDC) for company IdP.
3. Organiser tools: pause Circle, manage seats, nominate backup, view privacy-safe attendance summaries.
4. Reliability computation from server events (confirmations, late cancels, no-shows), still private-by-default.
5. In-app notifications with real push delivery and quiet hours.
6. Secure post-acceptance messaging with retention, report queue and rate limits.
7. Employer-safe analytics: corridor density, fill rate, confirmation rate. Never employee-directory search or surveillance dashboards of individuals’ homes.

**Done when:** One worksite can run Circles for a full fortnight with confirmations, cancellations and backup without engineer intervention.

### Phase 3: Scale and hard reliability

**Goal:** Uber-grade operational discipline for the commuting domain.  
**Status:** Slice executed on 26 November 2026. See `docs/phase3_execution_report.md`. Offline journey outbox and pilot crash/mock-OTEL intake shipped later; real OTEL collectors and vendor crash reporting remain deferred.

1. Event-sourced audit log for membership, attendance, cancellation and moderation actions.
2. Observability: structured logs, traces, SLOs on API latency and error budget, crash reporting in the app.
3. Offline queue with conflict rules for attendance and messages.
4. Approximate routing for corridor scoring without storing exact home coordinates by default.
5. Capacity hints (“this corridor is under-served on Tue/Thu nights”) for organisers, not public heatmaps of homes.
6. Abuse prevention: rate limits, device attestation where justified, report escalation.
7. Data export, retention automation and legal hold hooks aligned with `docs/data_retention_policy_draft.md`.

**Done when:** On-call can diagnose a failed confirmation path from metrics and audit events without reading production database rows by hand.

### Phase 4: Deliberate non-goals (keep saying no)

Do not add these while optimising for workplace commuting efficiency:

- Public marketplace discovery outside verified worksites.
- Dynamic fares, surge pricing, driver earnings dashboards or tips as core mechanics.
- Continuous live GPS tracking as a default product surface (city map framing and journey-only opt-in approximate peer pins are allowed).
- Star ratings that imply character or safety.
- Claims of licence, insurance or criminal-record verification.
- Generative “AI matching” that cannot explain limitations.
- Employer surveillance of individual home locations.

Optional peer cost-sharing is allowed later as a Circle agreement, not as a marketplace. See **Funding and money** below.

## Funding and money

Funding is uncertain, and that is fine for the current stage. Do not let payment design redefine the product before Circles, confirmations and trust boundaries work.

### What money is allowed to mean here

There are two different money questions. Keep them separate.

1. **How Coleggo the product is funded** (company runway, grants, employer contracts).
2. **Whether colleagues share journey costs** (fuel, parking, congestion charge) inside a Circle.

A passenger contributing towards a driver’s fuel is not the same thing as Coleggo becoming Uber.

### Recommended default for peer money: cost-share, not fare

If colleagues want a fee, model it as **optional journey cost-sharing**, agreed inside the Circle:

- driver and passengers set a simple contribution (for example per journey or per week);
- the amount should aim to share running costs, not create driver profit;
- the app can later help calculate a suggested share from rough distance/corridor and days;
- copy must say this is cost-sharing between colleagues, not a taxi fare and not employment as a driver.

Why this matters (especially in the UK and similar markets): once drivers routinely profit from carrying passengers, the product can look like private hire / commercial passenger transport, with licensing, insurance and tax consequences. Cost-sharing keeps the green carpool story intact. Exact legal thresholds need qualified advice before any live payments launch; this roadmap is product direction, not legal advice.

### Do not build first

- Card payments, wallets, payouts, escrow or platform take-rates on every journey.
- Surge, promotional credits or driver “earnings” leaderboards.
- Making payment required before someone can join a Circle.

Early Circles should work with “settle outside the app” or “no money involved”. Money features are an add-on for Circles that want them.

### How to fund Coleggo itself (preferred order)

| Model | Fit | Notes |
| --- | --- | --- |
| Employer / facilities contract | Best long-term fit | Employer pays for fewer cars on site, sustainability reporting, quieter informal WhatsApp chaos. B2B. |
| Climate / mobility grants and partnerships | Strong for green positioning | Local authorities, employers’ net-zero programmes, transport innovation funds. |
| Freemium workplace pilot | Useful early | Free for a worksite pilot; paid admin, SSO and analytics later. |
| Optional platform fee on cost-share | Possible later only | Small facilitation fee if in-app settlement exists; never the main growth engine. |
| Advertising or public marketplace take-rate | Poor fit | Conflicts with private workplace identity and trust. |

Practical sequence while funding is unclear:

1. Prove Circles work and reduce single-occupancy trips at one worksite.
2. Sell that outcome to the employer (parking pressure, emissions, staff reliability), not to passengers as a ride brand.
3. Add optional cost-share **agreements** in-product (amounts + expectations) before any payment rail.
4. Only then consider in-app settlement, and only if legal review clears cost-sharing vs commercial hire for the launch region.

### Product rule

**Matching and reliability first. Money second. Marketplace never.**

Peer contributions may exist. Driver profit marketplaces should not.

## Engineering quality bar

- British English in user-facing copy; no unsupported safety claims.
- Every repository-backed screen has loading, empty, retry and unavailable states.
- Domain transitions tested before UI tests.
- Mock and production implementations stay clearly separated; production builds fail closed if the API is misconfigured.
- No new production dependency without a concrete Phase 1–3 consumer.
- Prefer one complete corridor vertical slice (one worksite, several Circles) over many unfinished enterprise features.

## Recommended immediate sequence

1. Update README so the plan is discoverable (this roadmap). **Done.**
2. Finish Phase 1 server parity for matching, requests and verification. **Done.**
3. Add occurrence generation and confirmation-window jobs. **Done.**
4. Instrument the efficiency metrics table above. **Done** (`GET /metrics/efficiency`).
5. Run the prototype validation plan with 5–8 real commuters. **Next** (see `docs/pilot_readiness.md`; tooling complete).
6. Phase 2 workplace ops slice (invites, organiser tools, messaging). **Done.**
7. Phase 3 hard reliability slice (audit, SLO, export/retention, capacity hints). **Done.**
8. Pilot connectivity: mock OIDC, mock push, Flutter offline outbox for journey writes. **Done** (`docs/pilot_connectivity_execution_report.md`).
9. Pilot hardening: late-cancel/time-to-confirm metrics, request expiry, incidents, validation notes, meeting-point/cost-share. **Done** (`docs/pilot_hardening_execution_report.md`).
10. Pilot client parity: Flutter sync, organiser/facilitator surfaces, requests API. **Done** (`docs/pilot_client_parity_execution_report.md`).
11. Pilot observability: client crash intake, mock OTEL traces, error-budget SLO. **Done** (`docs/pilot_observability_execution_report.md`).
12. Pilot validation pack: checklist, session patch, summary, markdown export. **Done** (`docs/pilot_validation_pack_execution_report.md`).
13. Pilot offline expand: outbox for join/message/organiser writes with conflict discard. **Done** (`docs/pilot_offline_expand_execution_report.md`).
14. Pilot push client: mock deliveries UI, quiet hours, test push. **Done** (`docs/pilot_push_client_execution_report.md`).
15. Pilot cost-share suggestion: optional colleague share, not a fare. **Done** (`docs/pilot_cost_share_execution_report.md`).
16. Pilot OIDC client: Flutter mock workplace SSO on verification. **Done** (`docs/pilot_oidc_client_execution_report.md`).
17. Pilot invite client: redeem/rotate workplace invitation codes in Flutter. **Done** (`docs/pilot_invite_client_execution_report.md`).
18. Pilot SLO client: Flutter API reliability / audit snapshot. **Done** (`docs/pilot_slo_client_execution_report.md`).
19. Pilot readiness gate doc for human validation. **Done** (`docs/pilot_readiness.md`).
20. FCM/APNs provider seam (fail-closed HTTP stub). **Done** (`docs/pilot_fcm_seam_execution_report.md`).
21. Real IdP OIDC token exchange seam. **Done** (`docs/pilot_oidc_seam_execution_report.md`).
22. Verification renewal Flutter client. **Done** (`docs/pilot_renewal_client_execution_report.md`).
23. Retention / export facilitator UX. **Done** (`docs/pilot_retention_client_execution_report.md`).
24. Capacity hints organiser Flutter surface. **Done** (`docs/pilot_capacity_client_execution_report.md`).
25. Matching explainability Flutter surface. **Done** (`docs/pilot_match_explain_execution_report.md`).
26. Facilitator jobs Flutter client. **Done** (`docs/pilot_jobs_client_execution_report.md`).
27. Reliability signals Flutter client. **Done** (`docs/pilot_reliability_client_execution_report.md`).
28. Telemetry diagnostics Flutter client. **Done** (`docs/pilot_telemetry_client_execution_report.md`).
29. Moderation queue Flutter client. **Done** (`docs/pilot_moderation_client_execution_report.md`).
30. Incident queue Flutter client. **Done** (`docs/pilot_incident_client_execution_report.md`).
31. Attendance summary Flutter client. **Done** (`docs/pilot_attendance_client_execution_report.md`).
32. Backup nomination Flutter client. **Done** (`docs/pilot_backup_client_execution_report.md`).
33. Efficiency markdown export for employer-safe reports. **Done** (`docs/pilot_efficiency_export_execution_report.md`).
34. Membership pause/leave offline outbox. **Done** (`docs/pilot_membership_offline_execution_report.md`).
35. Mock attestation diagnostics Flutter client. **Done** (`docs/pilot_attestation_client_execution_report.md`).
36. Offline outbox inspector Flutter client. **Done** (`docs/pilot_outbox_inspector_execution_report.md`).
37. Circle seats organiser Flutter client. **Done** (`docs/pilot_seats_client_execution_report.md`).
38. Custom quiet hours picker. **Done** (`docs/pilot_quiet_hours_execution_report.md`).
39. Circle departure window organiser client. **Done** (`docs/pilot_departure_window_execution_report.md`).
40. Circle commuting days organiser client. **Done** (`docs/pilot_circle_days_execution_report.md`).
41. Organiser ops facilitator demo script. **Done** (`docs/pilot_organiser_demo_execution_report.md`).
42. Rate-limit diagnostics Flutter client. **Done** (`docs/pilot_rate_limit_client_execution_report.md`).
43. Weekend commuting day labels for organisers. **Done** (`docs/pilot_weekend_days_execution_report.md`).
44. Overnight departure window support. **Done** (`docs/pilot_overnight_window_execution_report.md`).
45. Overnight window labels on Circle list/details. **Done** (`docs/pilot_overnight_window_execution_report.md`).
46. Overnight journey generation (window-end past-skip). **Done** (`docs/pilot_overnight_journeys_execution_report.md`).
47. Cost-share corridor band picker and clear. **Done** (`docs/pilot_cost_share_bands_execution_report.md`).
48. Organiser Circle details offline outbox. **Done** (`docs/pilot_organiser_outbox_execution_report.md`).
49. Overnight confirmation missed math. **Done** (`docs/pilot_overnight_confirm_execution_report.md`).
50. Quiet hours overnight label. **Done** (`docs/pilot_quiet_overnight_execution_report.md`).
51. Meeting-point organiser polish + audit. **Done** (`docs/pilot_meeting_point_execution_report.md`).
52. Cost-share apply/clear offline outbox. **Done** (`docs/pilot_cost_share_outbox_execution_report.md`).
53. Optimistic Circle pause/resume/backup offline. **Done** (`docs/pilot_pause_optimistic_execution_report.md`).
54. Overnight facilitator demo script. **Done** (`docs/pilot_overnight_demo_execution_report.md`).
55. README pilot truth-up for overnight/offline/cost-share. **Done** (this file + root README).
56. Consumer social OAuth (Google / Apple / Microsoft) with optional email link. **Done** (`docs/pilot_social_oauth_execution_report.md`).
57. Social unlink + lightweight email account bootstrap. **Done** (`docs/pilot_social_unlink_execution_report.md`).
58. Set password for social-only accounts. **Done** (`docs/pilot_set_password_execution_report.md`).
59. Settings sign out back to account screen. **Done** (`docs/pilot_sign_out_execution_report.md`).
60. Keep workplace invitation through account create. **Done** (`docs/pilot_auth_invite_execution_report.md`).
61. Auth validation pack (demo + validation tasks). **Done** (`docs/pilot_auth_validation_execution_report.md`).
62. Live IdP/FCM credentials after human validation. **Next after validation.**
63. Incident status enum + Circle/incident transition guards. **Done** (`docs/pilot_domain_enums_execution_report.md`).
64. Worksite colleague profile directory client. **Done** (`docs/pilot_profile_client_execution_report.md`).
65. Workplace directory sync for backend search. **Done** (`docs/pilot_workplace_sync_execution_report.md`).
66. Match list sync for backend mode. **Done** (`docs/pilot_match_sync_execution_report.md`).
67. Worksite labels via workplace repository. **Done** (`docs/pilot_worksite_lookup_execution_report.md`).
68. Colleague display names via profile repository. **Done** (`docs/pilot_member_names_execution_report.md`).
69. Commute request transition guards. **Done** (`docs/pilot_request_states_execution_report.md`).
70. Reliability sync for backend home/settings. **Done** (`docs/pilot_reliability_sync_execution_report.md`).
71. Validation severity enum + auth checklist tasks. **Done** (`docs/pilot_validation_severity_execution_report.md`).
72. Requester cancel for pending join requests. **Done** (`docs/pilot_request_cancel_execution_report.md`).
73. Server-authoritative request expiry + truthful `expiresAt`. **Done** (`docs/pilot_request_expiry_execution_report.md`).
74. Moderation report transition guards. **Done** (`docs/pilot_moderation_states_execution_report.md`).
75. Membership leave and backup nomination guards. **Done** (`docs/pilot_membership_guards_execution_report.md`).
76. Message delivery state transitions. **Done** (`docs/pilot_delivery_states_execution_report.md`).
77. Organiser transfer before leave. **Done** (`docs/pilot_organiser_transfer_execution_report.md`).
78. Request type and incident category Prisma enums. **Done** (`docs/pilot_category_enums_execution_report.md`).
79. Attendance status transition guards. **Done** (`docs/pilot_attendance_states_execution_report.md`).
80. Worksite approximate area catalog client. **Done** (`docs/pilot_area_catalog_execution_report.md`).
81. Notification type Prisma enum. **Done** (`docs/pilot_notification_types_execution_report.md`).
82. Notification priority enum + join/backup server notify. **Done** (`docs/pilot_notification_priority_execution_report.md`).
83. Push platform and attestation state Prisma enums. **Done** (`docs/pilot_device_enums_execution_report.md`).
84. Remove MockData area fallback in backend mode. **Done** (`docs/pilot_area_fallback_execution_report.md`).
85. Telemetry kind Prisma enum. **Done** (`docs/pilot_telemetry_kind_execution_report.md`).
86. Verification screen without MockData workplace fallback. **Done** (`docs/pilot_verify_workplace_execution_report.md`).
87. Matching corridors via workplace catalog lookup. **Done** (`docs/pilot_match_corridors_execution_report.md`).
88. Confirmation-window reminder notifications. **Done** (`docs/pilot_confirm_remind_execution_report.md`).
89. Backend-mode notifications sync from the server only. **Done** (`docs/pilot_notif_sync_execution_report.md`).
90. Request expiry notifies the requester. **Done** (`docs/pilot_expiry_notify_execution_report.md`).
91. Domain event subject type Prisma enum. **Done** (`docs/pilot_event_subject_execution_report.md`).
92. Domain event type Prisma enum. **Done** (`docs/pilot_event_types_execution_report.md`).
93. Legal hold scope Prisma enum. **Done** (`docs/pilot_legal_hold_scope_execution_report.md`).
94. Circle pause / resume audit events and member notify. **Done** (`docs/pilot_circle_pause_audit_execution_report.md`).
95. Circle settings and cost-share member notify. **Done** (`docs/pilot_circle_settings_notify_execution_report.md`).
96. Membership lifecycle notify and Circle archive audit. **Done** (`docs/pilot_membership_notify_execution_report.md`).
97. Journey backup notify and request-cancel audit/notify. **Done** (`docs/pilot_backup_cancel_notify_execution_report.md`).
98. Join request decline audit event. **Done** (`docs/pilot_request_decline_audit_execution_report.md`).
99. Journey confirmation-window job audit events. **Done** (`docs/pilot_journey_job_audit_execution_report.md`).
100. Workplace invitation rotate audit. **Done** (`docs/pilot_invite_rotate_audit_execution_report.md`).
101. Corridor band and HTTP method Prisma enums. **Done** (`docs/pilot_corridor_idempotency_enums_execution_report.md`).
102. Journey generation job audit events. **Done** (`docs/pilot_generate_journeys_audit_execution_report.md`).
103. Workplace verification and preferences audit. **Done** (`docs/pilot_auth_profile_audit_execution_report.md`).
104. Retention job audit events. **Done** (`docs/pilot_retention_job_audit_execution_report.md`).
105. Workplace invitation rotate organiser guard. **Done** (`docs/pilot_invite_rotate_guard_execution_report.md`).
106. Persist cost-share corridor band on Commute Circles. **Done** (`docs/pilot_corridor_band_persist_execution_report.md`).
107. Cost-share PATCH audit events. **Done** (`docs/pilot_cost_share_patch_audit_execution_report.md`).
108. Manual job actor linkage for confirmation and expiry. **Done** (`docs/pilot_job_actor_linkage_execution_report.md`).
109. Telemetry platform Prisma enum. **Done** (`docs/pilot_telemetry_platform_execution_report.md`).
110. Validation task outcome Prisma enum. **Done** (`docs/pilot_validation_outcome_execution_report.md`).
111. Circle create audit via migrate. **Done** (`docs/pilot_circle_create_audit_execution_report.md`).
112. Circle message send audit. **Done** (`docs/pilot_message_send_audit_execution_report.md`).
113. Quiet peer notify for auto-flagged Circle messages. **Done** (`docs/pilot_flagged_message_quiet_execution_report.md`).
114. Full-profile register and OIDC create audit. **Done** (`docs/pilot_register_audit_execution_report.md`).
115. Validation session device closed onto TelemetryPlatform. **Done** (`docs/pilot_validation_device_execution_report.md`).
116. Push device register and remove audit. **Done** (`docs/pilot_push_device_audit_execution_report.md`).
117. Validation session create/update audit. **Done** (`docs/pilot_validation_session_audit_execution_report.md`).
118. Legal hold place/release API with audit. **Done** (`docs/pilot_legal_hold_api_execution_report.md`).
119. Flutter legal hold place/release client. **Done** (`docs/pilot_legal_hold_client_execution_report.md`).
120. Legal hold worksite-lead guard. **Done** (`docs/pilot_legal_hold_guard_execution_report.md`).
121. Workplace invitation resolve audit. **Done** (`docs/pilot_invite_resolve_audit_execution_report.md`).
122. Workplace invitation resolve IP rate limit. **Done** (`docs/pilot_invite_resolve_limit_execution_report.md`).
123. Push test send audit. **Done** (`docs/pilot_push_test_audit_execution_report.md`).
124. Workplace invitation resolve failure audit. **Done** (`docs/pilot_invite_fail_audit_execution_report.md`).
125. Login IP rate limit and success/failure audit. **Done** (`docs/pilot_login_guard_execution_report.md`).
126. Refresh token IP rate limit and success/failure audit. **Done** (`docs/pilot_refresh_guard_execution_report.md`).
127. Social OAuth callback IP rate limit and sign-in/failure audit. **Done** (`docs/pilot_social_guard_execution_report.md`).
128. Workplace OIDC callback IP rate limit and sign-in/failure audit. **Done** (`docs/pilot_oidc_guard_execution_report.md`).
129. Register failure audit with rate-limit-first ordering. **Done** (`docs/pilot_register_fail_execution_report.md`).
130. Social link rate limit and failure audit. **Done** (`docs/pilot_social_link_guard_execution_report.md`).
131. Set-password rate limit and failure audit. **Done** (`docs/pilot_set_password_guard_execution_report.md`).
132. Workplace verification rate limit and failure audit. **Done** (`docs/pilot_verify_guard_execution_report.md`).
133. Social unlink rate limit and failure audit. **Done** (`docs/pilot_social_unlink_guard_execution_report.md`).
134. Auth rate-limit policies in facilitator diagnostics. **Done** (`docs/pilot_auth_rate_diag_execution_report.md`).
135. Persist idempotency keys before sending responses. **Done** (`docs/pilot_idempotency_persist_execution_report.md`).
136. Account export and delete per-user rate limits. **Done** (`docs/pilot_account_guard_execution_report.md`).
137. Preferences rate limit and failure audit. **Done** (`docs/pilot_preferences_guard_execution_report.md`).
138. Profile migrate rate limit and success/failure audit. **Done** (`docs/pilot_migrate_guard_execution_report.md`).
139. Social OAuth and workplace OIDC start IP rate limits. **Done** (`docs/pilot_oauth_start_guard_execution_report.md`).
140. Sign-out revokes refresh tokens server-side. **Done** (`docs/pilot_logout_revoke_execution_report.md`).
141. Sign-out-everywhere revokes all refresh sessions. **Done** (`docs/pilot_logout_all_execution_report.md`).
142. Push device and test-send per-user rate limits. **Done** (`docs/pilot_push_device_guard_execution_report.md`).
143. Manual facilitator jobs shared per-user rate limit. **Done** (`docs/pilot_jobs_guard_execution_report.md`).
144. Legal hold place and release per-user rate limit. **Done** (`docs/pilot_legal_hold_limit_execution_report.md`).
145. Workplace invitation rotate per-user rate limit. **Done** (`docs/pilot_invite_rotate_limit_execution_report.md`).
146. Message moderation report per-user rate limit. **Done** (`docs/pilot_message_report_limit_execution_report.md`).
147. Moderation review and escalate per-user rate limit. **Done** (`docs/pilot_moderation_review_limit_execution_report.md`).
148. Incident report per-user rate limit. **Done** (`docs/pilot_incident_report_limit_execution_report.md`).
149. Incident status update per-user rate limit. **Done** (`docs/pilot_incident_update_limit_execution_report.md`).
150. Validation session create per-user rate limit. **Done** (`docs/pilot_validation_session_limit_execution_report.md`).
151. Validation session update per-user rate limit. **Done** (`docs/pilot_validation_update_limit_execution_report.md`).
152. Validation pack export per-user rate limit. **Done** (`docs/pilot_validation_export_limit_execution_report.md`).
153. Journey cancel per-user rate limit. **Done** (`docs/pilot_journey_cancel_limit_execution_report.md`).
154. Journey backup nomination per-user rate limit. **Done** (`docs/pilot_journey_backup_limit_execution_report.md`).
155. Join request cancel per-user rate limit. **Done** (`docs/pilot_request_cancel_limit_execution_report.md`).
156. Circle join accept per-user rate limit. **Done** (`docs/pilot_circle_accept_limit_execution_report.md`).
157. Circle join decline per-user rate limit. **Done** (`docs/pilot_circle_decline_limit_execution_report.md`).
158. Circle leave per-user rate limit. **Done** (`docs/pilot_circle_leave_limit_execution_report.md`).
159. Circle pause and resume shared per-user rate limit. **Done** (`docs/pilot_circle_pause_limit_execution_report.md`).
160. Circle settings update per-user rate limit. **Done** (`docs/pilot_circle_settings_limit_execution_report.md`).
161. Circle cost-share apply per-user rate limit. **Done** (`docs/pilot_cost_share_apply_limit_execution_report.md`).
162. Circle backup driver nomination per-user rate limit. **Done** (`docs/pilot_backup_driver_limit_execution_report.md`).
163. Circle organiser transfer per-user rate limit. **Done** (`docs/pilot_transfer_organiser_limit_execution_report.md`).
164. Membership pause participation per-user rate limit. **Done** (`docs/pilot_pause_participation_limit_execution_report.md`).
165. Notification mark-read shared per-user rate limit. **Done** (`docs/pilot_notif_read_limit_execution_report.md`).
166. Match ranking and explain shared per-user rate limit. **Done** (`docs/pilot_match_limit_execution_report.md`).
167. Colleague profile directory shared per-user rate limit. **Done** (`docs/pilot_profiles_limit_execution_report.md`).
168. Reliability profile shared per-user rate limit. **Done** (`docs/pilot_reliability_limit_execution_report.md`).
169. Facilitator metrics shared per-user rate limit. **Done** (`docs/pilot_metrics_limit_execution_report.md`).
170. Quiet-hours all-day boundary covers UTC minute 1439. **Done** (`docs/pilot_quiet_hours_allday_execution_report.md`).
171. Notification inbox list per-user rate limit. **Done** (`docs/pilot_notif_list_limit_execution_report.md`).
172. Circle list and detail shared per-user rate limit. **Done** (`docs/pilot_circles_read_limit_execution_report.md`).
173. Next journey read per-user rate limit. **Done** (`docs/pilot_journeys_next_limit_execution_report.md`).
174. Request inbox read per-user rate limit. **Done** (`docs/pilot_requests_mine_limit_execution_report.md`).
175. Circle message inbox read per-user rate limit. **Done** (`docs/pilot_messages_read_limit_execution_report.md`).
176. Incident queue read per-user rate limit. **Done** (`docs/pilot_incidents_read_limit_execution_report.md`).
177. Moderation queue read per-user rate limit. **Done** (`docs/pilot_moderation_read_limit_execution_report.md`).
178. Legal hold list read per-user rate limit. **Done** (`docs/pilot_legal_holds_read_limit_execution_report.md`).
179. Push provider, device and delivery shared per-user rate limit. **Done** (`docs/pilot_push_read_limit_execution_report.md`).
180. Account session and preference shared per-user rate limit. **Done** (`docs/pilot_auth_read_limit_execution_report.md`).
181. Telemetry event, trace and attestation shared per-user rate limit. **Done** (`docs/pilot_telemetry_read_limit_execution_report.md`).
182. Validation pack checklist, session and summary shared per-user rate limit. **Done** (`docs/pilot_validation_read_limit_execution_report.md`).
183. Workplace membership and invitation shared per-user rate limit. **Done** (`docs/pilot_workplaces_read_limit_execution_report.md`).
184. Manual job catalogue per-user rate limit. **Done** (`docs/pilot_jobs_catalog_limit_execution_report.md`).
185. Public workplace catalogue shared per-IP rate limit. **Done** (`docs/pilot_workplaces_public_limit_execution_report.md`).
186. Auth provider status shared per-IP rate limit. **Done** (`docs/pilot_auth_status_limit_execution_report.md`).
187. Shared Retry-After helper for all in-process HTTP 429 responses. **Done** (`docs/pilot_rate_limit_retry_after_execution_report.md`).
188. Flutter client surfaces Retry-After wait guidance on HTTP 429. **Done** (`docs/pilot_client_retry_after_execution_report.md`).
189. Offline outbox keeps rate-limited writes queued for retry. **Done** (`docs/pilot_outbox_rate_limit_execution_report.md`).
190. Offline outbox schedules a delayed flush after Retry-After. **Done** (`docs/pilot_outbox_retry_after_execution_report.md`).
191. Join and confirmation rate-limit exceeded domain audits. **Done** (`docs/pilot_rate_limit_audit_execution_report.md`).
192. Circle message send rate-limit exceeded domain audits. **Done** (`docs/pilot_message_rate_audit_execution_report.md`).
193. Circle leave, accept and decline rate-limit exceeded domain audits. **Done** (`docs/pilot_membership_rate_audit_execution_report.md`).
194. Incident report and update rate-limit exceeded domain audits. **Done** (`docs/pilot_incident_rate_audit_execution_report.md`).
195. Message report and moderation review rate-limit exceeded domain audits. **Done** (`docs/pilot_moderation_rate_audit_execution_report.md`).
196. Validation session create, update and export rate-limit exceeded domain audits. **Done** (`docs/pilot_validation_rate_audit_execution_report.md`).
197. Journey cancel and backup nomination rate-limit exceeded domain audits. **Done** (`docs/pilot_journey_rate_audit_execution_report.md`).
198. Circle pause, resume and settings rate-limit exceeded domain audits. **Done** (`docs/pilot_circle_ops_rate_audit_execution_report.md`).
199. Cost-share apply, backup driver and organiser transfer rate-limit exceeded domain audits. **Done** (`docs/pilot_circle_lead_rate_audit_execution_report.md`).
200. Join request cancel and membership pause participation rate-limit exceeded domain audits. **Done** (`docs/pilot_participation_rate_audit_execution_report.md`).
201. Notification mark-read and legal hold change rate-limit exceeded domain audits. **Done** (`docs/pilot_notif_hold_rate_audit_execution_report.md`).
202. Push device registration and test push rate-limit exceeded domain audits. **Done** (`docs/pilot_push_rate_audit_execution_report.md`).
203. Invitation rotate, manual job and telemetry event rate-limit exceeded domain audits. **Done** (`docs/pilot_ops_write_rate_audit_execution_report.md`).
204. Authenticated auth write rate-limit exceeded domain audits. **Done** (`docs/pilot_auth_write_rate_audit_execution_report.md`).
205. IP-keyed auth write rate-limit exceeded domain audits. **Done** (`docs/pilot_auth_ip_rate_audit_execution_report.md`).
206. Read-path rate-limit exceeded domain audits across remaining HTTP 429 routes. **Done** (`docs/pilot_read_rate_audit_execution_report.md`).
207. Rate-limit audit coverage guard for route modules. **Done** (`docs/pilot_rate_audit_guard_execution_report.md`).
208. IP rate-limit policy catalogue aligned with route prefixes. **Done** (`docs/pilot_ip_rate_policies_execution_report.md`).
209. Facilitator IP rate-limit snapshot on metrics and Flutter reliability screen. **Done** (`docs/pilot_ip_rate_snapshot_execution_report.md`).
210. Facilitator demo script for Retry-After and rate-limit snapshots. **Done** (`docs/pilot_rate_limits_demo_execution_report.md`).
211. Hardening probes assert Retry-After headers on every HTTP 429. **Done** (`docs/pilot_hardening_retry_after_execution_report.md`).
212. Phase and feature integration suites assert Retry-After headers on HTTP 429. **Done** (`docs/pilot_integration_retry_after_execution_report.md`).
213. Roadmap critical-gaps truth-up for closed pilot seams vs deferred live credentials. **Done** (`docs/pilot_roadmap_truth_execution_report.md`).
214. Work-email mailbox proof OTP for staff-led workplace trust. **Done** (`docs/pilot_work_email_otp_execution_report.md`).
215. Workplace OIDC callback sets server-side workplaceVerified on allowlist match. **Done** (`docs/pilot_oidc_workplace_trust_execution_report.md`).
216. Match discovery requires current workplace verification for caller and candidates. **Done** (`docs/pilot_match_verify_gate_execution_report.md`).
217. Circle join requires current workplace verification and same-worksite Circles. **Done** (`docs/pilot_join_verify_gate_execution_report.md`).
218. Circle create via migrate requires current workplace verification. **Done** (`docs/pilot_create_verify_gate_execution_report.md`).
219. Workplace invitation view/rotate requires current workplace verification. **Done** (`docs/pilot_invite_verify_gate_execution_report.md`).
220. Circle messaging requires current workplace verification. **Done** (`docs/pilot_message_verify_gate_execution_report.md`).
221. Circle accept requires current verification for organiser and joinee. **Done** (`docs/pilot_accept_verify_gate_execution_report.md`).
222. Journey confirm and backup require current workplace verification. **Done** (`docs/pilot_journey_verify_gate_execution_report.md`).
223. Pause Circle memberships when workplace verification lapses. **Done** (`docs/pilot_unverified_pause_execution_report.md`).
224. Resume Circles paused for verification lapse after renewal. **Done** (`docs/pilot_verify_resume_execution_report.md`).
225. Journey trip card with vehicle, agreed pickup and planned timetable times. **Done** (`docs/pilot_trip_card_execution_report.md`).
226. Journey pickup acknowledgement by verified Circle members. **Done** (`docs/pilot_pickup_ack_execution_report.md`).
227. UK public meeting-place search seam (curated catalogue; no live map SDK). **Done** (`docs/pilot_meeting_places_execution_report.md`).
228. Bind curated meeting-place id and approx public coords to Circle and trip card. **Done** (`docs/pilot_meeting_place_bind_execution_report.md`).
229. Driver heading-to-pickup signal on journey trip card (manual, not live GPS). **Done** (`docs/pilot_driver_enroute_execution_report.md`).
230. Driver arrived-at-pickup signal on journey trip card (manual, not live GPS). **Done** (`docs/pilot_driver_arrived_execution_report.md`).
231. Open agreed public pickup in external Maps from trip card and Circle details. **Done** (`docs/pilot_pickup_maps_link_execution_report.md`).
232. Driver journey-underway-to-worksite signal on trip card (manual, not live GPS). **Done** (`docs/pilot_journey_underway_execution_report.md`).
233. Driver arrived-at-worksite signal on trip card (manual, not live GPS). **Done** (`docs/pilot_arrived_worksite_execution_report.md`).
234. Open worksite destination in external Maps from trip card and Circle details. **Done** (`docs/pilot_worksite_maps_link_execution_report.md`).
235. Open pickup-to-worksite driving directions in external Maps. **Done** (`docs/pilot_commute_directions_execution_report.md`).
236. Passenger waiting-at-pickup signal on trip card (manual, not live GPS). **Done** (`docs/pilot_waiting_pickup_execution_report.md`).
237. Trip card progress phase from manual commute signals. **Done** (`docs/pilot_trip_progress_execution_report.md`).
238. Expand UK public meeting-place catalogue across more cities. **Done** (`docs/pilot_uk_places_expand_execution_report.md`).
239. Structured vehicle colour and registration on the trip card for pickup recognition. **Done** (`docs/pilot_vehicle_details_execution_report.md`).
240. Passenger boarded signal on journey trip card (manual, not live GPS). **Done** (`docs/pilot_passenger_boarded_execution_report.md`).
241. Worksite public approximate coordinates for destination map pins. **Done** (`docs/pilot_worksite_coords_execution_report.md`).
242. Planned pickup and destination ETA labels on the trip card. **Done** (`docs/pilot_planned_eta_labels_execution_report.md`).
243. Trip card progress includes passenger boarded stage. **Done** (`docs/pilot_boarded_progress_execution_report.md`).
244. Flutter workplace catalogue exposes worksite public coordinates. **Done** (`docs/pilot_worksite_coords_client_execution_report.md`).
245. Driver running-late estimate on trip card (manual minutes, not live traffic ETA). **Done** (`docs/pilot_driver_delayed_execution_report.md`).
246. Post-trip peer commute feedback for drivers and passengers (behavioural tags, not star ratings). **Done** (`docs/pilot_commute_feedback_execution_report.md`).
247. Trip card seat fill from Circle capacity, confirmations and boarding. **Done** (`docs/pilot_seat_fill_execution_report.md`).
248. Copyable plain-text trip summary from the next-journey card. **Done** (`docs/pilot_trip_summary_copy_execution_report.md`).
249. Clear driver running-late estimate on the trip card. **Done** (`docs/pilot_clear_delay_execution_report.md`).
250. Passenger on-the-way-to-pickup signal on trip card (manual, not live GPS). **Done** (`docs/pilot_walking_pickup_execution_report.md`).
251. Passenger late-to-pickup estimate on trip card (manual minutes, not live traffic ETA). **Done** (`docs/pilot_passenger_delay_execution_report.md`).
252. Passenger cannot-make-this-pickup skip on trip card. **Done** (`docs/pilot_passenger_skip_execution_report.md`).
253. Driver looking-for-passenger at pickup on trip card (manual, not live GPS). **Done** (`docs/pilot_looking_pickup_execution_report.md`).
254. Short public pickup recognition tip on the Circle and trip card. **Done** (`docs/pilot_pickup_note_execution_report.md`).
255. Named skip roster on the trip card for today’s pickup. **Done** (`docs/pilot_skip_roster_execution_report.md`).
256. Clear cannot-make-this-pickup skip on the trip card. **Done** (`docs/pilot_clear_skip_execution_report.md`).
257. Named waiting-at-pickup roster on the trip card. **Done** (`docs/pilot_waiting_roster_execution_report.md`).
258. Named boarded roster on the trip card. **Done** (`docs/pilot_boarded_roster_execution_report.md`).
259. Named walking-to-pickup roster on the trip card. **Done** (`docs/pilot_walking_roster_execution_report.md`).
260. Driver last-call at pickup on trip card (manual, not live GPS). **Done** (`docs/pilot_last_call_execution_report.md`).
261. Clear driver last-call at pickup on the trip card. **Done** (`docs/pilot_clear_last_call_execution_report.md`).
262. Named still-expected roster on the trip card. **Done** (`docs/pilot_expected_roster_execution_report.md`).
263. Named late-to-pickup roster on the trip card. **Done** (`docs/pilot_delayed_roster_execution_report.md`).
264. Clear driver looking-for-passenger on the trip card. **Done** (`docs/pilot_clear_looking_execution_report.md`).
265. Named pickup-acknowledged roster on the trip card. **Done** (`docs/pilot_ack_roster_execution_report.md`).
266. Passenger can-see-the-vehicle signal on trip card (manual, not live GPS). **Done** (`docs/pilot_spot_vehicle_execution_report.md`).
267. Clear can-see-the-vehicle signal on the trip card. **Done** (`docs/pilot_clear_spot_execution_report.md`).
268. Clear on-the-way-to-pickup signal on the trip card. **Done** (`docs/pilot_clear_walking_execution_report.md`).
269. Clear waiting-at-pickup signal on the trip card. **Done** (`docs/pilot_clear_waiting_execution_report.md`).
270. Clear boarded signal on the trip card. **Done** (`docs/pilot_clear_boarded_execution_report.md`).
271. Clear heading-to-pickup signal on the trip card. **Done** (`docs/pilot_clear_enroute_execution_report.md`).
272. Clear arrived-at-pickup signal on the trip card. **Done** (`docs/pilot_clear_arrived_execution_report.md`).
273. Clear commute-underway signal on the trip card. **Done** (`docs/pilot_clear_underway_execution_report.md`).
274. Clear arrived-at-worksite signal on the trip card. **Done** (`docs/pilot_clear_worksite_execution_report.md`).
275. Clear pickup acknowledgement on the trip card. **Done** (`docs/pilot_clear_ack_execution_report.md`).
276. Named confirmed-travelling roster on the trip card. **Done** (`docs/pilot_confirmed_roster_execution_report.md`).
277. Driver ready-for-boarding signal on the trip card (manual, not live GPS). **Done** (`docs/pilot_ready_board_execution_report.md`).
278. Clear ready-for-boarding signal on the trip card. **Done** (`docs/pilot_clear_ready_board_execution_report.md`).
279. Named awaiting-confirmation roster on the trip card. **Done** (`docs/pilot_unconfirmed_roster_execution_report.md`).
280. Passenger arrived-at-worksite signal on the trip card (manual, not live GPS). **Done** (`docs/pilot_passenger_worksite_execution_report.md`).
281. Clear passenger arrived-at-worksite signal on the trip card. **Done** (`docs/pilot_clear_passenger_worksite_execution_report.md`).
282. Trip card progress includes passenger arrived-at-worksite stage. **Done** (`docs/pilot_worksite_progress_execution_report.md`).
283. Named still-travelling-to-worksite roster on the trip card. **Done** (`docs/pilot_enroute_roster_execution_report.md`).
284. Seat fill includes passenger worksite arrivals on the trip card. **Done** (`docs/pilot_seat_worksite_execution_report.md`).
285. Driver running-late estimate distinguishes the worksite leg on the trip card. **Done** (`docs/pilot_worksite_delay_execution_report.md`).
286. Seat fill includes still-travelling-to-worksite counts on the trip card. **Done** (`docs/pilot_seat_travelling_execution_report.md`).
287. All boarded colleagues at worksite banner on the trip card. **Done** (`docs/pilot_all_worksite_execution_report.md`).
288. Suggest driver confirm arrived at worksite when all boarded colleagues have marked arrival. **Done** (`docs/pilot_suggest_arrived_execution_report.md`).
289. Notify driver when all boarded colleagues have marked worksite arrival. **Done** (`docs/pilot_all_worksite_notify_execution_report.md`).
290. Suggest leave commute feedback after worksite arrival. **Done** (`docs/pilot_feedback_nudge_execution_report.md`).
291. Mark commute complete after worksite arrival. **Done** (`docs/pilot_journey_complete_execution_report.md`).
292. Named pending-feedback roster on the trip card. **Done** (`docs/pilot_feedback_roster_execution_report.md`).
293. Clear commute-complete mark and reopen today's journey. **Done** (`docs/pilot_clear_complete_execution_report.md`).
294. Suggest copy completed trip summary after commute complete. **Done** (`docs/pilot_complete_summary_execution_report.md`).
295. Stronger commute-complete nudge from peer feedback state. **Done** (`docs/pilot_complete_nudge_execution_report.md`).
296. Prefer active next journey over today's completed. **Done** (`docs/pilot_next_prefer_active_execution_report.md`).
297. Limit completed next-journey board visibility to a short clear window. **Done** (`docs/pilot_complete_window_execution_report.md`).
298. Passenger thank-you after worksite arrival. **Done** (`docs/pilot_passenger_thanks_execution_report.md`).
299. Clear passenger thank-you after a mistaken mark. **Done** (`docs/pilot_clear_thanks_execution_report.md`).
300. Suggest thank the driver after worksite arrival. **Done** (`docs/pilot_suggest_thanks_execution_report.md`).
301. Stronger thank-you nudge after commute complete. **Done** (`docs/pilot_complete_thanks_nudge_execution_report.md`).
302. All eligible passengers thanked banner on the trip card. **Done** (`docs/pilot_all_thanks_execution_report.md`).
303. Notify driver when every eligible passenger has thanked. **Done** (`docs/pilot_all_thanks_notify_execution_report.md`).
304. Named pending-thanks roster on the trip card. **Done** (`docs/pilot_thanks_roster_execution_report.md`).
305. Stronger commute-complete nudge from thank-you state. **Done** (`docs/pilot_complete_thanks_complete_execution_report.md`).
306. Relative ages on worksite-arrival and complete trip signals. **Done** (`docs/pilot_signal_age_execution_report.md`).
307. Relative ages on pickup and underway trip signals. **Done** (`docs/pilot_pickup_signal_age_execution_report.md`).
308. Relative ages on looking, last-call and ready-to-board pickup micro-signals. **Done** (`docs/pilot_micro_signal_age_execution_report.md`).
309. Relative ages on passenger walking, waiting, spotted and boarded signals. **Done** (`docs/pilot_passenger_signal_age_execution_report.md`).
310. Relative ages on passenger worksite-arrival and late-to-pickup signals. **Done** (`docs/pilot_worksite_passenger_age_execution_report.md`).
311. Relative age on driver running-late estimate. **Done** (`docs/pilot_driver_delay_age_execution_report.md`).
312. Relative ages on pickup acknowledgement and cannot-make-this-pickup skip. **Done** (`docs/pilot_ack_skip_age_execution_report.md`).
313. Dedicated skippedAt attendance timestamp for cannot-make-this-pickup. **Done** (`docs/pilot_skipped_at_execution_report.md`).
314. Relative age on passenger thank-you to the driver. **Done** (`docs/pilot_thanks_age_execution_report.md`).
315. Relative age on commute feedback submission. **Done** (`docs/pilot_feedback_age_execution_report.md`).
316. Relative ages on per-colleague feedback targets. **Done** (`docs/pilot_feedback_target_age_execution_report.md`).
317. Soft stale warning when active manual trip ages exceed a threshold. **Done** (`docs/pilot_stale_signal_execution_report.md`).
318. Phase-tuned soft stale thresholds for micro and readiness signals. **Done** (`docs/pilot_stale_phases_execution_report.md`).
319. Longer soft stale threshold for boarded and worksite-arrival marks. **Done** (`docs/pilot_stale_arrival_execution_report.md`).
320. Distinct last-refreshed and stale hints on trip progress. **Done** (`docs/pilot_last_refreshed_execution_report.md`).
321. Split stale warnings off individual signal age rows into MayBeStale flags. **Done** (`docs/pilot_signal_stale_hints_execution_report.md`).
322. Separate stale notes on passenger readiness roster rows. **Done** (`docs/pilot_readiness_stale_ui_execution_report.md`).
323. Separate stale notes on passenger worksite and delay rows. **Done** (`docs/pilot_passenger_stale_ui_execution_report.md`).
324. Suggest clearing a stale progress mark when the viewer can undo it. **Done** (`docs/pilot_stale_refresh_nudge_execution_report.md`).
325. One-tap reconfirm that refreshes a stale progress mark. **Done** (`docs/pilot_stale_reconfirm_execution_report.md`).
326. One-tap reconfirm that refreshes a stale passenger readiness mark. **Done** (`docs/pilot_readiness_reconfirm_execution_report.md`).
327. Per-row reconfirm when several passenger readiness marks are stale. **Done** (`docs/pilot_readiness_reconfirm_rows_execution_report.md`).
328. One-tap reconfirm that refreshes a stale delay estimate. **Done** (`docs/pilot_delay_reconfirm_execution_report.md`).
329. One-tap reconfirm that refreshes a stale skip-today mark. **Done** (`docs/pilot_skip_reconfirm_execution_report.md`).
330. One-tap reconfirm that refreshes a stale pickup acknowledgement. **Done** (`docs/pilot_ack_reconfirm_execution_report.md`).
331. One-tap reconfirm that refreshes a stale thank-you mark. **Done** (`docs/pilot_thanks_reconfirm_execution_report.md`).
332. One-tap reconfirm that refreshes stale commute feedback. **Done** (`docs/pilot_feedback_reconfirm_execution_report.md`).
333. Per-target reconfirm when several commute feedback rows are stale. **Done** (`docs/pilot_feedback_target_reconfirm_execution_report.md`).
334. Clear mistaken peer commute feedback for one colleague. **Done** (`docs/pilot_clear_feedback_execution_report.md`).
335. Bulk clear-all peer commute feedback in one tap. **Done** (`docs/pilot_clear_all_feedback_execution_report.md`).
336. Show and change submitted peer commute feedback tags. **Done** (`docs/pilot_feedback_tags_execution_report.md`).
337. Multi-Circle next-journey selection across active memberships. **Done** (`docs/pilot_multi_circle_next_execution_report.md`).
338. Chooser UI when several Circles have simultaneous next journeys. **Done** (`docs/pilot_next_chooser_execution_report.md`).
339. Configurable completed next-journey window hours per workplace. **Done** (`docs/pilot_complete_window_hours_execution_report.md`).
340. Timed auto-expiry of peer commute feedback after the working day. **Done** (`docs/pilot_feedback_expiry_execution_report.md`).
341. Timed auto-expiry of thank-you signals after the working day. **Done** (`docs/pilot_thanks_expiry_execution_report.md`).
342. Timed auto-archive of completed journeys after the working day. **Done** (`docs/pilot_complete_archive_execution_report.md`).
343. Workplace completed-window hours also drive completed-journey archive. **Done** (`docs/pilot_archive_window_hours_execution_report.md`).
344. Timed auto-expiry of delay marks after the working day. **Done** (`docs/pilot_delay_expiry_execution_report.md`).
345. Timed auto-expiry of skip-today marks after the working day. **Done** (`docs/pilot_skip_expiry_execution_report.md`).
346. Separate organiser presets for archive versus next-board completed-journey hours. **Done** (`docs/pilot_archive_presets_execution_report.md`).
347. Timed thank-you reminders after commute complete. **Done** (`docs/pilot_thanks_remind_execution_report.md`).
348. Timed peer-feedback reminders after worksite arrival. **Done** (`docs/pilot_feedback_remind_execution_report.md`).
349. Auto-complete the commute when all peer feedback is settled. **Done** (`docs/pilot_auto_complete_execution_report.md`).
350. Auto-complete only after both thanks and peer feedback are settled. **Done** (`docs/pilot_thanks_feedback_complete_execution_report.md`).
351. Deep-link completed trip summary from complete and thanks notifications. **Done** (`docs/pilot_complete_deeplink_execution_report.md`).
352. Native share sheet for the completed trip summary. **Done** (`docs/pilot_complete_share_execution_report.md`).
353. Static Maps links for pickup and worksite in shared trip summaries. **Done** (`docs/pilot_summary_maps_execution_report.md`).
354. Recent completed and archived journey history on the home board. **Done** (`docs/pilot_journey_history_execution_report.md`).
355. Tappable journey history detail with shareable trip summary. **Done** (`docs/pilot_history_detail_execution_report.md`).
356. Deep-link complete and thanks notifications to `/journeys/:id`. **Done** (`docs/pilot_journey_deeplink_execution_report.md`).
357. Paginated journey history beyond the home recent preview. **Done** (`docs/pilot_history_paging_execution_report.md`).
358. Database-backed journey history paging beyond the former fetch window. **Done** (`docs/pilot_history_db_page_execution_report.md`).
359. Auto-mark driver worksite arrival when all boarded colleagues have arrived. **Done** (`docs/pilot_auto_worksite_arrive_execution_report.md`).
360. Soft cost-share nudge after passenger thanks. **Done** (`docs/pilot_thanks_cost_share_execution_report.md`).
361. Keyset cursor paging for journey history. **Done** (`docs/pilot_history_cursor_execution_report.md`).
362. Filter journey history by completed or archived state. **Done** (`docs/pilot_history_state_filter_execution_report.md`).
363. Filter journey history by Circle. **Done** (`docs/pilot_history_circle_filter_execution_report.md`).
364. Suggest mark commute underway when all travelling passengers have boarded. **Done** (`docs/pilot_suggest_underway_execution_report.md`).
365. Auto-mark commute underway when all travelling passengers have boarded. **Done** (`docs/pilot_auto_underway_execution_report.md`).
366. Combined journey history filter presets with last-used restore. **Done** (`docs/pilot_history_presets_execution_report.md`).
367. Filter journey history by scheduled date range. **Done** (`docs/pilot_history_date_range_execution_report.md`).
368. Suggest mark boarded when the driver is ready or gives last call. **Done** (`docs/pilot_suggest_boarded_execution_report.md`).
369. Suggest waiting at pickup when the driver has arrived. **Done** (`docs/pilot_suggest_waiting_execution_report.md`).
370. Worldwide city catalogue and city-scoped map framing. **Done** (`docs/pilot_world_cities_execution_report.md`).
371. Journey-only opt-in approximate colleague location pins. **Done** (`docs/pilot_journey_peer_pins_execution_report.md`).
372. Device GPS opt-in to refresh journey location shares. **Done** (`docs/pilot_device_gps_share_execution_report.md`).
373. Embedded interactive city map with journey peer pins (OpenStreetMap or maps SDK). **Done** (`docs/pilot_city_map_execution_report.md`).
374. Expand curated public meeting places across more world cities. **Done** (`docs/pilot_world_places_execution_report.md`).
375. Densify neighbourhood public pickups for the top commuting cities. **Done** (`docs/pilot_places_densify_execution_report.md`).
376. Raise meeting-place search limit and surface denser city lists in the client. **Done** (`docs/pilot_places_limit_execution_report.md`).
377. Show densified pickup pins on the embedded city map. **Done** (`docs/pilot_map_pickups_execution_report.md`).
378. Landmark detail sheet from city-map pickup pins. **Done** (`docs/pilot_landmark_sheet_execution_report.md`).
379. Bind Circle meeting point from the city-map landmark sheet. **Done** (`docs/pilot_map_bind_meeting_execution_report.md`).
380. Highlight the bound Circle meeting point after map landmark save. **Done** (`docs/pilot_map_meeting_highlight_execution_report.md`).
381. Animated pulse on the newly bound city-map meeting pin. **Done** (`docs/pilot_meeting_pin_pulse_execution_report.md`).
382. Optional reduced-motion preference for city-map pin animations. **Done** (`docs/pilot_map_reduced_motion_execution_report.md`).
383. Fit camera to the newly bound meeting pin after pulse completes. **Done** (`docs/pilot_map_pulse_settle_execution_report.md`).
384. Detect preferred city from the city map screen. **Done** (`docs/pilot_map_detect_city_execution_report.md`).
385. Prompt when device location is far from the preferred city. **Done** (`docs/pilot_city_mismatch_prompt_execution_report.md`).
386. Persist city-mismatch dismiss across app restarts. **Done** (`docs/pilot_city_mismatch_dismiss_execution_report.md`).
387. Show peer pin freshness age on the city map chips. **Done** (`docs/pilot_map_peer_age_execution_report.md`).
388. Auto-refresh peer pin age labels while the city map stays open. **Done** (`docs/pilot_map_peer_age_refresh_execution_report.md`).
389. Reload journey location shares on the city map age-refresh tick. **Done** (`docs/pilot_map_share_poll_execution_report.md`).
390. Pause city-map share polling while the app is backgrounded. **Done** (`docs/pilot_map_poll_lifecycle_execution_report.md`).
391. Pause city-map share polling when another route covers the map. **Done** (`docs/pilot_map_poll_route_cover_execution_report.md`).
392. Back off city-map share polling after rate-limit responses. **Done** (`docs/pilot_map_poll_backoff_execution_report.md`).
393. Show a quiet chip when city-map share polling is in rate-limit backoff. **Done** (`docs/pilot_map_poll_backoff_chip_execution_report.md`).
394. Filter curated pickup chips by landmark search on the city map. **Done** (`docs/pilot_map_landmark_filter_execution_report.md`).
395. Persist the last city-map landmark filter per preferred city. **Done** (`docs/pilot_map_landmark_filter_persist_execution_report.md`).
396. Fit the city-map camera to filtered landmark results when the query changes. **Done** (`docs/pilot_map_landmark_filter_fit_execution_report.md`).
397. Show a quiet empty state when the landmark filter matches no public pickups. **Done** (`docs/pilot_map_landmark_filter_empty_execution_report.md`).
398. Clear the landmark filter from the empty-state chip in one tap. **Done** (`docs/pilot_map_landmark_filter_clear_execution_report.md`).
399. Confirm landmark filter clear with a brief undo snackbar. **Done** (`docs/pilot_map_landmark_filter_undo_execution_report.md`).
400. Suggest curated landmark spellings when the city-map filter misses. **Done** (`docs/pilot_map_landmark_suggest_execution_report.md`).
401. Cap city-map landmark spelling suggestions to the nearest curated hits. **Done** (`docs/pilot_map_landmark_suggest_near_execution_report.md`).
402. Prefer device location when ranking city-map landmark spelling suggestions. **Done** (`docs/pilot_map_landmark_suggest_device_execution_report.md`).
403. Show how far suggested landmarks are from the ranking origin. **Done** (`docs/pilot_map_landmark_suggest_distance_execution_report.md`).
404. Shorten long landmark suggestion chip labels on the city map. **Done** (`docs/pilot_map_landmark_suggest_short_execution_report.md`).
405. Show the full landmark label in a tooltip on shortened suggestion chips. **Done** (`docs/pilot_map_landmark_suggest_tooltip_execution_report.md`).
406. Fit the city-map camera when a landmark spelling suggestion is applied. **Done** (`docs/pilot_map_landmark_suggest_fit_execution_report.md`).
407. Open the landmark detail sheet after applying a spelling suggestion. **Done** (`docs/pilot_map_landmark_suggest_sheet_execution_report.md`).
408. Pause city-map landmark filter camera fits while a detail sheet is open. **Done** (`docs/pilot_map_landmark_filter_sheet_pause_execution_report.md`).
409. Re-apply the landmark filter camera fit after the detail sheet closes. **Done** (`docs/pilot_map_landmark_filter_sheet_refit_execution_report.md`).
410. Restore the city-map overview when the landmark filter is cleared after a detail sheet. **Done** (`docs/pilot_map_landmark_filter_sheet_overview_execution_report.md`).
411. Remember the city-map camera before opening a landmark detail sheet. **Done** (`docs/pilot_map_landmark_sheet_camera_execution_report.md`).
412. Restore remembered city-map camera rotation after a landmark detail sheet. **Done** (`docs/pilot_map_landmark_sheet_rotation_execution_report.md`).
413. Animate restoring the remembered city-map camera after a landmark detail sheet. **Done** (`docs/pilot_map_landmark_sheet_animate_execution_report.md`).
414. Persist the remembered city-map camera across app restarts for the preferred city. **Done** (`docs/pilot_map_landmark_sheet_persist_execution_report.md`).
415. Clear persisted city-map camera when the preferred city changes. **Done** (`docs/pilot_map_camera_clear_city_execution_report.md`).
416. Clear the city-map landmark filter when the preferred city changes. **Done** (`docs/pilot_map_filter_clear_city_execution_report.md`).
417. Confirm with a quiet snack when city-map local state is cleared by a preferred city change. **Done** (`docs/pilot_map_city_clear_snack_execution_report.md`).
418. Offer undo when preferred city change clears city-map local state. **Done** (`docs/pilot_map_city_clear_undo_execution_report.md`).
419. Undo the preferred city switch itself from the city-change confirmation snack. **Done** (`docs/pilot_map_city_switch_undo_execution_report.md`).
420. Keep the preferred city-change Undo snack visible a little longer. **Done** (`docs/pilot_map_city_undo_duration_execution_report.md`).
421. Mention Undo in the preferred city-change snack copy when the action is available. **Done** (`docs/pilot_map_city_undo_copy_execution_report.md`).
422. Name the previous preferred city in the Undo snack hint. **Done** (`docs/pilot_map_city_undo_name_execution_report.md`).
423. Use the previous city's full display label in the Undo snack hint. **Done** (`docs/pilot_map_city_undo_label_execution_report.md`).
424. Use the new city's full display label in the city-change snack. **Done** (`docs/pilot_map_city_snack_label_execution_report.md`).
425. Verify the preferred city switch and Undo round trip with provider-level tests (replaces a Home chip Undo, which would duplicate the city screen flow). **Done** (`docs/pilot_preferred_city_undo_tests_execution_report.md`).
426. Widget-level test that the city-change snack Undo action restores the previous city.
427. Let members enter a broad home area for any worksite, using colleague suggestions instead of a Birmingham-only catalogue. **Done** (`docs/pilot_worldwide_home_areas_execution_report.md`).
428. Frame the map on the device location anywhere in the world, name the town, city and country, and follow the You pin while the map is open. **Done** (`docs/pilot_global_map_location_execution_report.md`).
429. Show today's colleague rides to the shared worksite, with seats still open. **Done** (`docs/pilot_same_day_seat_board_execution_report.md`).
430. Plan the ride home from the shared worksite, with its own departure window and seat count. **Done** (`docs/pilot_return_ride_home_execution_report.md`).
431. Let a Circle collect colleagues at ordered public pickup stops, with a seat check. **Done** (`docs/pilot_multi_stop_pickups_execution_report.md`).

## Critique of earlier plans (keep / change / drop)

| Item | Judgement |
| --- | --- |
| Commute Circles as flagship | Keep. Correct differentiator. |
| Explainable 100-point matching | Keep weights; move execution server-side. |
| Local SharedPreferences prototype | Keep for demos; stop treating it as production architecture. |
| “No chat / no push” honesty | Keep for prototype; Phase 2 must replace placeholders with real systems. |
| Production-readiness P1 scope | Keep direction; widen to full domain parity before calling it pilot-ready. |
| Pilot metric “5 Circles in two weeks” | Keep as a volume gate; add confirmation rate and backup coverage as harder gates. |
| Postponing payments and live maps | Keep for core build; allow later optional cost-share, not marketplace fares. |
| Fragmented docs without a master index | Change. This file plus README become the index. |
| Green colleague carpool story | Elevate. This is the everyday reason people care. |

## Definition of “highest form” for Coleggo

The highest form is not a clone of Uber. It is an in-house commuting fabric where:

- a colleague on your corridor can invite you into a dependable recurring Circle;
- every active Circle has a known driver, backup path and confirmation habit;
- matching is explainable, worksite-bounded and server-enforced;
- privacy defaults survive scale;
- organisers and employers see corridor efficiency and greener commuting without invading home privacy;
- cancellations almost never leave passengers without a plan;
- money, if present, is optional cost-sharing between colleagues, not a public fare market.

That is the efficiency product Coleggo should become.
