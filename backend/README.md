# Coleggo Backend

A production-readiness Node.js/Express/TypeScript API backed by PostgreSQL and Prisma.

## Stack

- **Runtime**: Node.js 20+
- **Framework**: Express 5
- **Language**: TypeScript 5
- **ORM**: Prisma 6
- **Database**: PostgreSQL 16
- **Auth**: bcrypt password hashing, 15-minute JWT access tokens, rotating refresh tokens

## Local setup

1. Copy environment variables:

```bash
cp .env.example .env
```

2. Start PostgreSQL (Docker Compose or a local Postgres 16 instance).

```bash
docker compose up -d
# or point DATABASE_URL at a local database
```

3. Install dependencies and generate the Prisma client:

```bash
npm install
npx prisma generate
```

4. Run migrations and seed data:

```bash
npx prisma migrate dev
npx prisma db seed
```

5. Run the server in development mode:

```bash
npm run dev
```

The API will be available at `http://localhost:3000`.

Seeded demo logins (development only):

- `asha@northstar.example` / `Password123!`
- `ben@northstar.example` / `Password123!`

## Useful commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Run with hot reload using `tsx` |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run compiled output |
| `npm test` | Run Jest unit + Phase 1 integration suite |
| `./scripts/demo_phase1.sh` | Live API walkthrough of the Phase 1 commute flow |
| `npm run db:migrate` | Apply Prisma migrations interactively |
| `npm run db:generate` | Regenerate Prisma client after schema changes |
| `npm run db:seed` | Run `prisma/seed.ts` directly |

## Environment variables

See `.env.example` for required values.

- `DATABASE_URL` - PostgreSQL connection string
- `JWT_SECRET` - Secret used to sign and verify JWTs. **Must be long and random in production.**
- `PORT` - Port the Express server binds to (default `3000`)
- `NODE_ENV` - `development` or `production`
- `CORS_ORIGIN` - Allowed web application origin. Required in production.
- `ALLOW_MANUAL_JOBS` - Set `true` to allow authenticated job triggers in production
- `OIDC_ENABLED` / `OIDC_PROVIDER` - Workplace SSO (`mock` or `oidc`)
- `OIDC_CLIENT_ID` / `OIDC_CLIENT_SECRET` / `OIDC_AUTHORIZATION_URL` / `OIDC_TOKEN_URL` / `OIDC_USERINFO_URL` / `OIDC_REDIRECT_URI` - Real IdP settings when `OIDC_PROVIDER=oidc`
- `SOCIAL_OAUTH_ENABLED` / `SOCIAL_OAUTH_MODE` - Consumer Google / Apple / Microsoft OAuth (`mock` or `live`)
- `GOOGLE_*` / `APPLE_*` / `MICROSOFT_*` - Live consumer OAuth credentials when `SOCIAL_OAUTH_MODE=live`
- `PUSH_PROVIDER` - `mock`, `fcm`, or `apns` (credentials required for live sends)

## Security notes

- Access tokens expire after 15 minutes. Refresh tokens are hashed at rest and rotate on use.
- The API refuses to start in production without a unique `JWT_SECRET` of at least 32 characters and an explicit `CORS_ORIGIN`.
- The seed script creates mock users and should only be used in development.
- `bcrypt` is used for password hashing.
- Mutating journey/circle endpoints accept an `Idempotency-Key` header.

## API overview

| Route | Description |
| --- | --- |
| `POST /auth/register` | Create an account with a workplace profile |
| `POST /auth/login` | Authenticate and receive access + refresh tokens |
| `POST /auth/refresh` | Rotate refresh token and issue a new access token |
| `POST /auth/logout` | Revoke a refresh token and end the server session |
| `POST /auth/logout-all` | Revoke every active refresh token for the signed-in user |
| `GET /auth/me` | Fetch the authenticated user and profile |
| `POST /auth/verify-workplace/start` | Issue work-email mailbox proof code (mock delivery by default) |
| `POST /auth/verify-workplace` | Confirm work-email code and mark workplace verified (not driving fitness) |
| `POST /auth/redeem-invite` | Resolve an employer invitation code |
| `PATCH /auth/preferences` | Quiet hours preferences |
| `GET /auth/privacy-status` | Legal hold flag and retention window summary |
| `GET /legal-holds` | List legal holds (worksite Circle leads only; returns `canManage`) |
| `POST /legal-holds` | Place a global, user or workplace legal hold (leads only) |
| `POST /legal-holds/:id/release` | Release an active legal hold (leads only) |
| `GET /auth/export` | Export account data for the signed-in user |
| `GET /auth/oidc/status` | OIDC enabled / provider / exchangeReady |
| `GET /auth/oidc/start` | Begin OIDC login (enabled via `OIDC_ENABLED`) |
| `POST /auth/oidc/callback` | Exchange OIDC code for Coleggo tokens |
| `GET /auth/oauth/status` | Consumer social OAuth providers and readiness |
| `GET /auth/oauth/:provider/start` | Begin Google / Apple / Microsoft authorize |
| `POST /auth/oauth/:provider/callback` | Exchange social code (register or sign-in; 409 needsLink) |
| `POST /auth/oauth/:provider/link` | Link a provider to the signed-in email account |
| `DELETE /auth/oauth/:provider/link` | Unlink a provider (keeps at least one sign-in method) |
| `GET /auth/oauth/identities` | List linked consumer identities |
| `POST /auth/register-account` | Lightweight email account create before workplace verification |
| `POST /auth/set-password` | Set or change email password (social-only accounts included) |
| `POST /push/devices` | Register a device push token |
| `GET /push/provider` | Active push provider status (`mock` / `fcm` / `apns`) |
| `GET /push/deliveries` | Inspect push deliveries (non-production) |
| `POST /push/test` | Send a test push via the active provider |
| `GET /metrics/slo` | Rolling API latency / error-budget snapshot |
| `GET /metrics/audit-events` | Recent domain audit events for the signed-in actor |
| `GET /moderation/reports` | Worksite moderation queue (default: submitted) |
| `PATCH /moderation/reports/:id` | Review, dismiss or escalate a message report (409 on illegal transitions; escalate removes message) |
| `GET /incidents` | Worksite incident queue (default: submitted) |
| `POST /incidents` | Submit a commuting incident report |
| `PATCH /incidents/:id` | Acknowledge, resolve or escalate an incident |
| `POST /jobs/apply-retention` | Apply retention purge (manual/staging) |
| `GET /workplaces` | List workplaces and worksites |
| `GET /workplaces/areas` | Public approximate home-area catalog |
| `GET /workplaces/me/areas` | Worksite-aware area catalog (pilot + colleague areas) |
| `GET /workplaces/me/invitation` | Current workplace invitation code (`canRotate` for organisers) |
| `POST /workplaces/me/invitation/rotate` | Rotate invitation code (Circle organisers only; 403 otherwise) |
| `GET /profiles` | Worksite colleague directory (no exact addresses) |
| `GET /profiles/:id` | Single worksite-scoped colleague profile |
| `GET /requests/mine` | Own and organised pending commute requests |
| `POST /requests/:id/cancel` | Requester cancels a pending join request |
| `GET /matches` | Server-side explainable commute matches (includes weight caps) |
| `GET /matches/:candidateProfileId` | Single match score breakdown |
| `GET /reliability/me` | Behavioural reliability signals for the current user |
| `GET /metrics/efficiency` | Worksite fill / confirmation / backup aggregates |
| `GET /metrics/capacity-hints` | Organiser under-served corridor gaps |
| `GET /jobs/catalog` | List manual facilitator jobs and whether they are allowed |
| `POST /jobs/generate-journeys` | Generate upcoming journeys from active Circles |
| `POST /jobs/advance-confirmation-windows` | Open confirmation windows / mark missed journeys |
| `POST /jobs/expire-requests` | Expire stale pending commute requests (transition + audit) |
| `GET /circles` | List commute circles for the authenticated profile |
| `GET /circles/:id` | Get a single circle with members |
| `POST /circles/:id/join` | Request to join a circle |
| `POST /circles/:id/accept` | Accept a pending join request (organiser only) |
| `POST /circles/:id/decline` | Decline a pending join request (organiser only) |
| `POST /circles/:id/pause` | Pause a circle (organiser) |
| `POST /circles/:id/resume` | Resume a paused circle (organiser) |
| `PATCH /circles/:id` | Update seats or departure window (organiser) |
| `POST /circles/:id/backup-driver` | Nominate a backup driver (organiser; 409 if demoting a lead) |
| `POST /circles/:id/transfer-organiser` | Hand organiser responsibility to another member |
| `GET /circles/:id/attendance-summary` | Privacy-safe attendance counts |
| `POST /circles/:id/pause-participation` | Pause own membership |
| `POST /circles/:id/leave` | Leave a circle (409 if sole organiser with other members) |
| `GET /circles/:id/messages` | List secure circle messages |
| `POST /circles/:id/messages` | Send a secure circle message |
| `POST /messages/:id/report` | Report a message for moderation |
| `GET /journeys/next` | Get the next upcoming journey |
| `POST /journeys/:id/confirm` | Confirm attendance for a journey (409 if journey closed or illegal status move) |
| `POST /journeys/:id/cancel` | Cancel a journey and list backup candidates |
| `POST /journeys/:id/backup` | Create a replacement journey with a backup driver |
| `GET /notifications` | List notifications for the authenticated user |
| `POST /notifications/:id/read` | Mark one notification as read |
| `POST /notifications/read-all` | Mark all notifications as read |
| `GET /health` | Health check |
