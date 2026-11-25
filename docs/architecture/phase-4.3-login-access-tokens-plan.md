# Phase 4.3: Login and Access Tokens — Implementation Plan

- **Status:** Approved plan; implementation has not started
- **Scope:** Documentation-only plan for email/password login, access JWTs, middleware, authorization, shared rate limiting, and web in-memory token use.
- **Architecture:** Modular monolith; one versioned REST API; module-owned repositories; shared API contracts.
- **Decision record:** [ADR 0004](../decisions/0004-staged-access-token-authentication.md)
- **Identity design:** [Identity and Authentication](./identity-and-authentication.md)

This plan does not authorize implementation, dependency installation, a database migration, or deployment. The exact source files named below are expected future touch points; no source files are changed by this plan. Where the current repository's configuration or test naming differs, follow its existing conventions without changing the approved security behavior.

## Approved behavior and contracts

### Login

- `POST /api/v1/auth/login` accepts `{ email, password }`. Reject unknown fields and never accept a role or account status from the client.
- Normalize email with the existing shared normalization utility before lookup and identity-based throttling.
- Verify credentials using Argon2id. Use a dummy verification path for unknown identities and a bounded global Argon2id concurrency limit.
- `pending_verification` and `active` accounts may receive a token. `suspended`, `disabled`, and `closed` accounts may not.
- `GET /api/v1/auth/me` is accessible to both pending and active accounts. It is a basic account endpoint, not a verification-restricted feature.
- Unknown email, incorrect password, and blocked account states use the same generic invalid-credentials response and `UNAUTHORIZED` error code.
- On success return HTTP `200` using the shared success envelope. The data shape is `{ accessToken, tokenType: "Bearer", expiresInSeconds: 600, account: { id, email, fullName, role, status } }`. Never include a password hash or credential material. Keep the token response type in `@skillbridge/shared`.
- `GET /api/v1/auth/me` returns HTTP `200` with the same safe account fields for both pending and active accounts, loaded from current MongoDB state.

### Access token and protected routes

- Use `jose`, RS256, a ten-minute maximum lifetime, `kid`, and the required claims `iss`, `aud`, `sub`, `iat`, `exp`, and `av`.
- Include no role, email, password, verification state, permissions, or `sid`.
- Validate the signature, pinned algorithm, `kid`, issuer, audience, subject, issued-at, expiry, and maximum lifetime.
- Authentication middleware loads the account and current role/status from MongoDB and requires token `av` to match `authVersion`. Missing/malformed claims, account absence, missing account version, or mismatch reject the token.
- `GET /api/v1/auth/me` returns a safe view of the current account and current database-backed role. It is accessible to both `pending_verification` and `active` accounts as a basic account endpoint.
- Authentication and authorization remain separate. Role and email-verification policies operate on current server-side account state.

### Shared errors and rate limiting

- Use existing shared response envelopes and these stable HTTP/error-code mappings:
  - `401 UNAUTHORIZED` for authentication failures.
  - `403 EMAIL_VERIFICATION_REQUIRED` for authenticated pending accounts attempting restricted operations.
  - `403 FORBIDDEN` for insufficient role, permission, membership, or resource authorization.
  - `429 RATE_LIMITED` for exceeded login limits.
  - `503 SERVICE_UNAVAILABLE` for required Redis-backed authentication infrastructure outages.
- Redis fail closed applies only to operations that require Redis-backed authentication rate limiting. Other authenticated API requests do not depend on Redis unless they explicitly use that service.
- Return `429` for a limit hit. Return `503` when Redis is unavailable for an operation that requires it; never fall back to process-local counters.
- Use managed shared Redis with TLS, authentication, private networking, monitoring, atomic rate-limit operations, and availability alerts.
- Starting configurable limits: 30 login requests per source IP per five minutes and 10 failed attempts per HMAC-derived normalized identity per 15 minutes. Apply progressive cooldown, not permanent account lockout.
- Do not store raw email addresses or passwords in Redis keys. Tune thresholds and cooldowns through load/security testing. Apply a global Argon2id concurrency limit.

## Milestones

### Phase 4.3.1 — Authentication documentation and security foundation

**Scope**

- Align source documentation and implementation acceptance criteria with ADR 0004.
- Make Pino request serialization safe before any bearer-token middleware is introduced.
- Redact `Authorization`, `Cookie`, and `Set-Cookie`; omit login request bodies; sanitize unexpected-error logging.

**Expected files**

- `apps/api/src/app.ts`
- `apps/api/src/middleware/errors.ts`
- Existing/new API logging tests under `apps/api/tests/`
- Documentation: `docs/architecture/identity-and-authentication.md`, `docs/architecture/system-architecture.md`, `docs/decisions/0004-staged-access-token-authentication.md`

**Dependencies:** None; this is the prerequisite gate for bearer-token work.

**Security considerations:** Test redaction using synthetic secrets only. Ensure request IDs and safe metadata remain useful without copying headers or bodies into logs.

**Tests and verification:** Unit/integration tests prove no login body, authorization header, cookie, password, hash, token, signing key, connection string, or raw unexpected error secret is logged. Type-check and lint affected API files.

**Explicit exclusions:** Login, token issuance, refresh cookies, CSRF implementation, authentication endpoints, and deployment.

### Phase 4.3.2 — Shared contracts and account model preparation

**Scope**

- Add login request/response types and the missing shared error codes.
- Add `disabled` as a distinct account status and add non-negative integer `authVersion` defaulting to `0`.
- Preserve the existing account model, unique normalized-email index, registration behavior, and password redaction.
- Prepare—but do not execute—the controlled `authVersion` migration described below.

**Expected files**

- `packages/shared/src/contracts.ts`
- `packages/shared/src/identity.ts`
- `packages/shared/src/index.ts`
- Related shared tests under `packages/shared/`
- `apps/api/src/modules/identity/models/account.model.ts`
- Account model/index tests under `apps/api/tests/modules/identity/`
- A migration script under the repository's selected migration tooling path (exact path/tool to be confirmed)

**Dependencies:** Phase 4.3.1 logging/security gate.

**Security considerations:** Strict input schemas; server-owned role/status; preserve `passwordHash` selection/serialization protections; reject malformed or missing `authVersion` in authentication code rather than silently accepting it.

**Tests and verification:** Shared contract tests; model enum/default/index tests; tests that a role in registration/login requests is rejected or ignored according to existing strict schema conventions; migration dry-run and idempotence tests against isolated test data.

**Explicit exclusions:** Login controller/service, JWT code, executing a live migration, changing existing account roles, or changing registration responses.

### Phase 4.3.3 — Safe repository credential lookup and login service

**Scope**

- Add a repository method that retrieves the credential hash only for the identity service, without exposing it through normal account queries or API DTOs.
- Add strict login validation, normalized lookup, Argon2id verification, dummy verification for unknown identities, generic errors, and status eligibility.
- Keep account access in the identity repository and business rules in the login service.

**Expected files**

- `apps/api/src/modules/identity/repositories/account.repository.ts`
- `apps/api/src/modules/identity/services/login.service.ts`
- `apps/api/src/modules/identity/validators/` login schema
- Existing password-hasher/normalization utilities, only if an integration adjustment is required
- Focused service/repository tests under `apps/api/tests/modules/identity/`

**Dependencies:** 4.3.1 and 4.3.2.

**Security considerations:** Never return `passwordHash` from the repository-facing service result; compare passwords without account enumeration; reject `suspended`, `disabled`, and `closed` after using a consistent verification path; enforce bounded Argon2 work.

**Tests and verification:** Correct password; wrong password; unknown normalized email; pending, active, suspended, disabled, and closed account; generic failure equivalence; no account/hash fields escape service results; existing registration suite remains unchanged and passes.

**Explicit exclusions:** JWT issuance, login route exposure, Google sign-in, email verification/delivery, password recovery, refresh sessions, and role changes.

### Phase 4.3.4 — JWT key configuration and token issuance

**Scope**

- Add validated issuer, audience, key ID, algorithm, and signing-key configuration using the existing API configuration conventions.
- Issue and verify RS256 tokens using `jose` with ten-minute maximum lifetime and the exact approved claims.
- Keep production signing keys in managed key storage; provide local/CI keys only through secure test/developer configuration.
- Complete the authVersion migration and verification gates before enabling token issuance in an environment. Password changes/resets, global role changes, pending-to-active activation, transitions into or out of suspended or disabled, and applicable closed-status transitions must increment authVersion atomically with the associated account change.

**Expected files**

- Existing API configuration module and its tests
- `apps/api/package.json` and lockfile, if `jose` is not already available
- Identity token/service modules under `apps/api/src/modules/identity/tokens/`
- Token issuance and claim tests under `apps/api/tests/modules/identity/`
- Deployment secret/key configuration path, to be identified without committing key material

**Dependencies:** 4.3.2 and 4.3.3; migration must be verified before an environment issues tokens.

**Security considerations:** Startup fails on missing/invalid configuration; pin RS256; validate `kid`; protect private signing key; define bounded verification-key overlap for rotation; no `sid`, role, email, password, or verification status in token claims.

**Tests and verification:** Decode test tokens and assert exact allowed claims; verify valid token; reject wrong algorithm/signature/key ID/issuer/audience/subject/issued-at/expiry/maximum lifetime; verify no secrets or sensitive claims appear.

**Explicit exclusions:** Refresh tokens, sessions, key-store provider selection, production deployment, and Google authentication.

### Phase 4.3.5 — Authentication middleware and `GET /auth/me`

**Scope**

- Add bearer extraction and JWT verification middleware.
- Load current account by subject through the identity repository.
- Require a valid current account status and exact `av === authVersion` match.
- Implement `GET /api/v1/auth/me` with a safe response contract accessible to both pending and active accounts. Do not apply a verification-restricted policy to this endpoint.

**Expected files**

- `apps/api/src/modules/identity/routes/`
- `apps/api/src/modules/identity/controllers/`
- `apps/api/src/modules/identity/services/`
- `apps/api/src/modules/identity/repositories/account.repository.ts`
- `apps/api/src/middleware/` authentication middleware
- `apps/api/src/routes/index.ts` and related route wiring
- HTTP/middleware tests under `apps/api/tests/`

**Dependencies:** 4.3.1 through 4.3.4.

**Security considerations:** Authentication must use the active current account state, not JWT role/status. Reject missing, malformed, expired, wrong-signature, unknown-key, stale-version, or account-missing tokens consistently. Never place tokens in logs or errors.

**Tests and verification:** Missing/invalid/expired token; valid token; account missing; status now blocked; missing or changed account version; safe `/me` response; response never includes `passwordHash`; consistent shared `401` envelope.

**Explicit exclusions:** Session lookup, `sid`, refresh, logout revocation, frontend work, and authorization policy implementation beyond authentication establishment.

### Phase 4.3.6 — Role and email-verification authorization policies

**Scope**

- Keep authentication middleware separate from role, resource, and email-verification authorization.
- Load role/status from MongoDB and apply the approved four-role policy.
- Implement a reusable pending-verification policy boundary for basic account/verification routes versus gated learning actions.
- Ensure pending accounts cannot enroll, submit assessments, receive certificates, or perform other explicitly verification-restricted activities.

**Expected files**

- `apps/api/src/modules/authorization/policies/`
- `apps/api/src/modules/identity/policies/` where identity-specific policy composition is appropriate
- Protected route wiring for existing learning endpoints, when those endpoints exist
- Policy and route tests under `apps/api/tests/modules/authorization/`
- Shared error-code tests in `packages/shared/`

**Dependencies:** 4.3.2 and 4.3.5.

**Security considerations:** Never trust client-supplied role or JWT role claims. Default-deny routes without an explicit policy. Prevent institution scope or course IDs from bypassing current account/verification checks.

**Tests and verification:** Matrix for all four global roles; pending allowed/denied route matrix; active account normal role policy; suspended/disabled/closed denial; forged role does not affect authorization; restricted operations return the agreed `EMAIL_VERIFICATION_REQUIRED`/`FORBIDDEN` contract.

**Explicit exclusions:** Building enrollment, assessment, certificate, or email-verification features; instructor/institution onboarding; Google sign-in; UI-only enforcement.

### Phase 4.3.7 — Shared Redis rate limiting

**Scope**

- Implement shared rate-limit storage/adapter and atomic IP and HMAC-identity counters.
- Apply configurable starting limits, progressive cooldown, and a global Argon2id concurrency cap.
- Fail closed with `503 SERVICE_UNAVAILABLE` on Redis errors for Redis-backed authentication rate limiting and report operational health without exposing identity values. Do not make Redis a dependency of authenticated routes that do not use this service.

**Expected files**

- API infrastructure/rate-limiting adapter and middleware under `apps/api/src/` (exact module path follows repository conventions)
- API configuration and tests
- `apps/api/package.json` and lockfile if a Redis client dependency is required
- Managed Redis deployment configuration/runbook path, provider and exact path to be decided
- Rate-limit integration tests under `apps/api/tests/`

**Dependencies:** 4.3.1, 4.3.2, and login service integration from 4.3.3.

**Security considerations:** TLS, service authentication/ACLs, private networking, secret-store integration, atomic operations, HMAC-derived identity keys, no raw email/password key material, availability monitoring, no process-local fallback.

**Tests and verification:** Limits are shared between separate API instances; identity key contains no raw PII; counters/cooldown are atomic under concurrency; `429` at thresholds; `503` during outage; Argon2 concurrency is bounded; recovery does not reset or bypass distributed counters unexpectedly.

**Explicit exclusions:** Selecting a specific Redis vendor/tier, production provisioning, caching account/authorization state, permanent account lockout, or storing raw identities.

### Phase 4.3.8 — Frontend in-memory authentication integration

**Scope**

- Add login and current-account calls using shared contracts.
- Keep the access token in memory only and attach it as a bearer token to API requests.
- Clear in-memory state on local logout/expiry; display safe authentication/authorization errors.
- Do not create refresh-cookie behavior in this milestone.

**Expected files**

- `apps/web/src/services/apiClient.ts`
- Existing frontend auth state/context/service locations, or a focused `apps/web/src/features/auth/` module following current conventions
- Relevant route guards/pages and frontend tests

**Dependencies:** 4.3.2, 4.3.4, and 4.3.5; policy contracts from 4.3.6.

**Security considerations:** No local/session storage, URL, analytics, browser logs, or error reporting for tokens. UI route guards are usability only; API remains authoritative. Do not use credentialed cookies without a separately approved cookie/CSRF phase.

**Tests and verification:** Login and `/me` contract tests; bearer header attached only when a token is in memory; reload clears in-memory token; protected APIs handle expiry with `401 UNAUTHORIZED`; token absent from persistent storage and logs; pending and active users can call `/me`; pending users see backend policy responses for restricted operations without client-side privilege assumptions.

**Explicit exclusions:** Refresh, HTTP-only cookies, CSRF, per-device session screens, Android client, and Google sign-in.

### Phase 4.3.9 — Security, integration, and regression verification

**Scope**

- Run the complete API/shared/web checks, targeted security tests, and integrated login-to-policy flows.
- Verify registration and existing account behavior remain unchanged.
- Review logs, rate-limit failure mode, migration evidence, key configuration, and operational runbooks.

**Expected files**

- Focused unit, integration, contract, and web tests across `apps/api`, `apps/web`, and `packages/shared`
- CI workflow only if existing test jobs need to include the new tests
- Security/operations runbooks identified by the team; no new deployment provider assumed

**Dependencies:** Milestones 4.3.1–4.3.8.

**Security considerations:** No real credentials or production secrets in tests; use isolated test databases/Redis; verify error responses and logs do not reveal identity/status; test concurrency, Redis outage, and stale authVersion behavior.

**Tests and verification:** TypeScript checks, lint, builds, targeted/full tests as available, HTTP integration, multi-instance Redis integration, account-state matrix, migration dry-run/backfill verification in isolated environment, dependency/security review, and manual checklist sign-off.

**Explicit exclusions:** Production deployment, live migration execution, Google authentication, refresh sessions, email delivery/verification implementation, password recovery, MFA, and Android release.

## `authVersion` migration plan

No migration is executed as part of this documentation task.

### Purpose and invariant

Existing accounts must have an integer `authVersion` before strict authentication middleware or token issuance is enabled. Backfill only missing/null values to `0`; preserve valid existing non-negative values. The migration is account-wide access-token revocation state, not a session or per-device identifier.

### Dry run and preflight

1. Confirm the selected migration tool, target environment, maintenance/feature-flag procedure, and responsible operator.
2. Take and verify a restorable database backup or point-in-time recovery point before writes. Confirm restoration procedure against a non-production environment.
3. Run a read-only count of accounts where `authVersion` is absent, null, a non-integer, or negative. Report counts only; do not print email addresses or account documents.
4. Estimate the number of records to backfill and expected write load. If any existing value is malformed or negative, stop and investigate rather than overwriting it.
5. Run the migration against an isolated production-like snapshot and verify idempotence before scheduling a production change.

### Rollout order

1. Deploy backward-compatible account schema/configuration support with login/token issuance disabled.
2. Confirm account creation defaults `authVersion` to `0` and no new account can be created without a valid version.
3. Take the approved backup/recovery point, then run the reviewed migration against the primary using acknowledged durable writes (majority write concern where supported).
4. Use an idempotent filter for only missing/null values and set those values to `0`. Do not overwrite existing valid versions.
5. Verify the migration completed, then enable strict middleware/token issuance only after all checks below pass.

### Verification

- Missing/null `authVersion` count is zero.
- Invalid, non-integer, or negative `authVersion` count is zero.
- Every account has a non-negative integer version; newly created accounts default to `0`.
- A second migration run makes no additional changes.
- A controlled test token with matching `av` is accepted; missing or mismatched `av` is rejected.
- Verification output contains aggregate counts only, not account PII or secrets.

### Rollback and recovery

- Keep login/token issuance disabled if dry-run, migration, or verification fails. Do not relax middleware to accept missing versions.
- Before any tokens are issued or security transitions increment versions, prefer rolling application code back while retaining the additive `authVersion: 0` data, which older code can ignore. Restore a backup only through the approved recovery process and after reconciling intervening writes.
- Do not run a broad `$unset` rollback. Removing values is permitted only if the migration has a reliable way to identify exactly the values it wrote and an operator has verified that none have since been changed or consumed.
- After tokens have been issued, do not unset or decrement `authVersion`: doing so can make a previously invalidated token valid again. Prefer rolling application code forward or to a backward-compatible version that preserves the field; use a controlled version increment to revoke tokens if needed.
- If data restoration is required after account writes or token issuance, use the approved recovery plan and explicitly account for tokens issued since the backup. Fail closed until account/version consistency is re-established.
- Record operator, timestamps, aggregate before/after counts, migration version, and outcome in the approved operational audit trail; never record secrets or account email lists.

## Security checklist

- [ ] Safe Pino serializers and sanitized error logging are verified before bearer tokens.
- [ ] Login bodies and `Authorization`, `Cookie`, and `Set-Cookie` values are absent from logs.
- [ ] Passwords use Argon2id; unknown identities receive comparable-cost verification; concurrency is bounded.
- [ ] Email is normalized by the shared utility for lookup and identity throttling.
- [ ] Public input cannot set role/status; registration still always assigns `learner`.
- [ ] Login failures do not reveal account existence or blocked account status.
- [ ] Pending accounts receive tokens but cannot use verification-restricted backend operations.
- [ ] Suspended, disabled, and closed accounts cannot authenticate; their meanings remain distinct.
- [ ] JWT uses pinned RS256, ten-minute maximum lifetime, `kid`, exact required claims, and no role/email/password/verification/`sid`.
- [ ] Issuer, audience, signature, algorithm, key ID, `iat`, `exp`, `sub`, maximum lifetime, and `av` are validated.
- [ ] Current account status and role come from MongoDB; every token requires a matching current `authVersion`.
- [ ] `authVersion` increments atomically with password changes/resets, global role changes, pending-to-active activation, transitions into or out of suspended or disabled, and applicable closed-status transitions.
- [ ] Existing accounts are backfilled to `0` via approved dry-run/backup/idempotent migration gates before tokens are enabled.
- [ ] Shared Redis is TLS-protected, authenticated, privately reachable, monitored, atomic, and fail-closed at `503`.
- [ ] Identity rate-limit keys are HMAC-derived; Redis stores no raw email/password; thresholds remain configurable.
- [ ] Response DTOs never include `passwordHash`, credentials, signing keys, or database secrets.
- [ ] Frontend keeps tokens in memory only; no refresh cookie or persistent token storage is introduced in Phase 4.3.
- [ ] Authorization tests cover roles, pending verification restrictions, resource scope, and stale account state.
- [ ] Refresh sessions, cookies/CSRF, per-device revocation, and Android token storage have a separately approved design and cutover before implementation.

## Operational choices still unresolved

1. Managed Redis provider/tier, availability target, network placement, authentication/ACL model, monitoring owner, and failover operations.
2. Production signing-key storage provider, key custody/rotation process, local developer key handling, and CI key injection.
3. Final rate-limit thresholds, progressive cooldown schedule, and global Argon2id concurrency cap after load/security testing.
4. Exact allowlist of basic account and verification routes available to pending accounts.
5. Migration tool, operator/approval, maintenance or feature-flag procedure, backup retention, and production change window.
6. Later session-phase cookie topology, CSRF design, refresh idle/absolute expiry, per-device policy, Android secure storage, and session-bound token cutover/rollback.
7. Email provider, verification and reset expiry, password policy, MFA choices, and account retention remain decisions for their respective later phases. Google sign-in remains deferred.
