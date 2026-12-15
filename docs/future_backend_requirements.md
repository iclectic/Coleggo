# Future Backend Requirements

Checklist of backend and client capabilities for Coleggo. Updated 28 November 2026.

## Done in Phases 1–3 + pilot slices

- Secure authentication (JWT + refresh), workplace domain verification, invitation codes, verification renewal
- Account deletion, export, legal hold hooks, retention job
- Circles, membership, journeys, attendance, cancellation, backup
- Server matching, reliability, efficiency metrics, capacity hints
- Secure messaging after acceptance, moderation reports, quiet hours
- Audit events, structured request logs, SLO snapshot
- Mock OIDC and mock push delivery providers
- Offline journey outbox (Flutter SharedPreferences)
- Meeting-point labels, optional cost-share agreements
- Incident reports and validation session notes APIs
- Flutter organiser controls and facilitator screens (pilot client parity)
- Client telemetry intake, mock OTEL JSON traces, error-budget SLO fields, mock attestation header
- Facilitator validation pack (checklist, summary against success criteria, markdown export)
- Expanded offline outbox (journeys, join, messages, organiser pause/resume) with conflict discard
- Mock push client inspection (devices, deliveries, quiet hours, test push)
- Optional colleague cost-share suggestion (no payments, not marketplace fares)
- Flutter mock workplace SSO against the pilot OIDC seam
- Workplace invitation redeem/rotate client surfaces
- Flutter SLO / audit snapshot for pilot on-call
- Organiser Circle backup nomination client with offline outbox and audit
- Employer-safe efficiency markdown/JSON export for facilitator clipboard
- Offline outbox for membership pause/leave with optimistic local updates
- Mock attestation diagnostics client (mode switch + policy endpoint)
- Offline outbox inspector (list, flush, discard)
- Organiser Circle seat adjustment with membership floor validation
- Custom quiet hours start/end picker on push deliveries
- Organiser Circle departure window edit with API string mapping
- Organiser Circle commuting days edit with audit
- Facilitator demo script for recent organiser / diagnostics APIs
- Per-user rate-limit remaining snapshot for staging diagnosis

## Done in recent pilot slices

- Incident status Prisma enum with transition guards; Circle pause/resume/archive transitions
- Worksite colleague profile directory API and Flutter backend client (replaces mock getById in backend mode)
- Workplace directory cache warmed on restore / sync so backend search is not empty
- Match list cache filled from GET /matches during sync and Matches screen open
- Worksite / workplace labels resolved through WorkplaceRepository instead of MockData on primary screens
- Circle / message / request colleague names resolved through ProfileRepository
- Commute request accept/decline transition guards (409 on illegal moves)
- Reliability signals loaded into AppState during backend sync
- Validation session severity Prisma enum; checklist includes social auth tasks
- Requester cancel for pending commute join requests (`POST /requests/:id/cancel`)
- Server-authoritative request expiry with truthful `expiresAt` on request payloads
- Moderation report transition guards (`PATCH /moderation/reports/:id` 409 on illegal moves)
- Membership leave and backup nomination guards (sole organiser / lead demotion)
- Message delivery state transitions (flag / restore / remove on moderation)
- Organiser transfer before leave (`POST /circles/:id/transfer-organiser`)
- Request type and incident category Prisma enums
- Attendance status transition guards on journey confirmation
- Worksite approximate area catalog (`GET /workplaces/areas`, `/workplaces/me/areas`)
- Notification type Prisma enum aligned with Flutter client vocabulary
- Notification priority enum; join / accept / decline / backup server notify paths
- Push platform and attestation state Prisma enums
- Backend-mode area pickers no longer invent MockData catalogs
- Telemetry event kind Prisma enum
- Verification screen no longer invents a MockData workplace
- Matching corridors use workplace catalog lookup instead of hard-coded MockData
- Confirmation-window job emits confirmationReminder notifications
- Backend-mode client no longer invents local notification rows
- Request expiry job notifies the requester
- Domain event subject type Prisma enum
- Domain event type Prisma enum (underscore vocabulary)
- Legal hold scope Prisma enum
- Circle pause / resume audit events and member notify
- Circle settings and cost-share member notify
- Membership lifecycle notify and Circle archive audit
- Journey backup notify and request-cancel audit/notify
- Join request decline audit event
- Journey confirmation-window job audit events
- Workplace invitation rotate audit
- Corridor band and HTTP method Prisma enums
- Journey generation job audit events
- Workplace verification and preferences audit
- Retention job audit events
- Workplace invitation rotate organiser guard
- Persist cost-share corridor band on Commute Circles
- Cost-share PATCH audit events
- Manual job actor linkage for confirmation and expiry
- Telemetry platform Prisma enum
- Validation task outcome Prisma enum
- Circle create audit via migrate
- Circle message send audit
- Quiet peer notify for auto-flagged Circle messages
- Full-profile register and OIDC create audit
- Validation session device closed onto TelemetryPlatform
- Push device register / remove audit (no raw token in payload)
- Validation session create / update audit (no free-text notes in payload)
- Legal hold place / release API with audit trail
- Flutter legal hold place / release client on privacy screen
- Legal hold worksite-lead guard (organisers / lead drivers only)
- Workplace invitation resolve audit (no raw code in payload)
- Workplace invitation resolve IP rate limit (shared bucket)
- Push test send audit (no title/body in payload)
- Workplace invitation resolve failure audit (no raw code in payload)
- Login IP rate limit and success/failure audit (email domain only)
- Refresh token IP rate limit and success/failure audit (no raw token in payload)
- Social OAuth callback IP rate limit and sign-in/failure audit (no raw code in payload)
- Workplace OIDC callback IP rate limit and sign-in/failure audit (no raw code in payload)
- Register failure audit (email domain only; rate limit before validation)
- Social link rate limit and failure audit (no raw code or password in payload)
- Set-password rate limit and failure audit (no password in payload)
- Workplace verification rate limit and failure audit (email domain only)
- Social unlink rate limit and failure audit
- Auth rate-limit policies in facilitator diagnostics snapshot
- Persist idempotency keys before sending responses (race-safe replays)
- Shared Retry-After helper and Flutter/outbox 429 handling
- Domain `rate_limit_exceeded` audits on write and read HTTP 429 routes
- Static guard requiring audit `keyPrefix` on every route `respondRateLimited` call
- IP rate-limit policy catalogue aligned with route prefixes
- Facilitator IP rate-limit snapshot (`ipLimits`) on metrics and Flutter reliability screen
- Facilitator demo script for Retry-After and rate-limit snapshots
- Hardening probes assert Retry-After headers on every HTTP 429
- Phase and feature integration suites assert Retry-After headers on HTTP 429
- Master roadmap critical-gaps truth-up for closed pilot seams vs deferred live credentials
- Work-email mailbox proof OTP (mock delivery seam; live mailer deferred)
- Workplace OIDC sets server-side workplaceVerified when IdP email matches allowlist
- Match discovery requires current workplace verification for caller and candidates
- Circle join requires current workplace verification and same-worksite Circles
- Circle create via migrate requires current workplace verification
- Workplace invitation view/rotate requires current workplace verification
- Circle messaging requires current workplace verification
- Circle accept requires current verification for organiser and joinee
- Journey confirm and backup require current workplace verification
- Pause Circle memberships when workplace verification lapses
- Resume Circles paused for verification lapse after renewal
- Journey trip card with vehicle, agreed pickup and planned timetable times
- Journey pickup acknowledgement by verified Circle members
- UK public meeting-place search seam (curated catalogue; live map provider deferred)
- Bind curated meeting-place id and approx public coords to Circle and trip card
- Driver heading-to-pickup signal on journey trip card (manual, not live GPS)
- Driver arrived-at-pickup signal on journey trip card (manual, not live GPS)
- Open agreed public pickup in external Maps (Google Maps URL; no embedded SDK)
- Driver journey-underway-to-worksite signal on trip card (manual, not live GPS)
- Driver arrived-at-worksite signal on trip card (manual, not live GPS)
- Open worksite destination in external Maps (Google Maps URL; no embedded SDK)
- Open pickup-to-worksite driving directions in external Maps (Google Maps URL; no embedded SDK)
- Passenger waiting-at-pickup signal on trip card (manual, not live GPS)
- Trip card progress phase from manual commute signals

## Remaining (deferred)

- Real company IdP SSO (OIDC/SAML against Entra/Okta/Auth0; mock client path shipped)
- Live work-email delivery (SES/Resend); mock mailbox proof shipped
- Real FCM / APNs push delivery (mock provider + Flutter inspection shipped)
- Real OpenTelemetry collectors and vendor crash reporting (Sentry/Crashlytics)
- Drift/SQLite local database beyond SharedPreferences outbox (outbox remains SharedPreferences)
- Real Play Integrity / App Attest (mock header only today)
- Live human prototype validation sessions (5–8 real commuters)
- Payment rails (explicit non-goal for marketplace; optional settlement later only)

## Product rule

Matching and reliability first. Money second. Marketplace never.
