# ADR 0004: Staged Access-Token Authentication

- **Status:** Accepted
- **Date:** 2026-11-24

## Context

ADR 0002 describes the intended session-backed JWT architecture: short-lived access tokens with revocable refresh sessions. SkillBridge 2.0 is implementing authentication incrementally. Phase 4.3 needs secure email/password login and authenticated API access, while refresh-token rotation, web cookies, CSRF, per-device sessions, and Android secure token storage are deliberately scheduled for a later phase.

The initial authentication phase still needs practical account-wide revocation, current-state authorization, distributed brute-force protection, and explicit handling of unverified accounts. This ADR records the approved staging boundary. It complements ADR 0002 and does not rewrite its historical decision or remove refresh sessions from the long-term architecture.

## Decision

### Phase 4.3 access tokens

1. Implement email/password login using Argon2id verification and the `jose` library.
2. Sign RS256 access JWTs with a ten-minute lifetime. Include `kid` in the protected header and require `iss`, `aud`, `sub`, `iat`, `exp`, and `av`. Validate the pinned algorithm, signature, key ID, issuer, audience, subject, issued-at, expiration, and maximum lifetime.
3. Do not include email, password, global role, verification status, permissions, or a placeholder `sid` claim.
4. Load the current account and its role/status from MongoDB for authenticated requests. Reject missing accounts, missing `authVersion`, or an `av` claim that does not equal the account's current `authVersion`.
5. Add `authVersion`, an integer defaulting to `0`, as the temporary account-wide access-token revocation mechanism. Increment it atomically with the associated account change for password changes/resets, global role changes, the `pending_verification` to `active` transition, transitions into or out of `suspended`, transitions into or out of `disabled`, and applicable transitions involving `closed` account status.
6. Permit `pending_verification` accounts to log in and receive a valid access token. `GET /api/v1/auth/me` is explicitly accessible to both `pending_verification` and `active` accounts as a basic account endpoint. Backend authorization policies restrict pending accounts to explicitly permitted basic-account and verification features; they cannot enroll, submit assessments, receive certificates, or perform other verification-restricted actions.
7. Deny login for `suspended`, `disabled`, and `closed` accounts, while keeping their meanings distinct. Authentication failures must not disclose whether an account exists or which restricted status it has.
8. Use managed shared Redis for distributed authentication rate limiting. Starting thresholds are configurable at 30 requests per source IP per five minutes and 10 failed attempts per HMAC-derived normalized identity per 15 minutes. Use progressive cooldown, global Argon2id concurrency limits, atomic Redis operations, and fail closed with `503 SERVICE_UNAVAILABLE` if Redis is unavailable for an operation requiring Redis-backed authentication limiting. These thresholds require testing and tuning. Redis does not become a dependency of every authenticated API request.
9. Treat safe Pino logging as a prerequisite to bearer-token authentication: restrict request serialization to safe metadata, redact `Authorization`, `Cookie`, and `Set-Cookie`, omit login request bodies, and sanitize unexpected errors.

Use `401 UNAUTHORIZED` for authentication failures, `403 EMAIL_VERIFICATION_REQUIRED` for authenticated pending accounts attempting verification-restricted operations, `403 FORBIDDEN` for insufficient role or resource authorization, `429 RATE_LIMITED` for exceeded login limits, and `503 SERVICE_UNAVAILABLE` for required Redis-backed authentication infrastructure outages.

### Later refresh-session phase

Implement refresh-token rotation, hash-only refresh-token persistence, HTTP-only web cookies, CSRF protections for cookie-backed operations, per-device session management/revocation, and Android secure token storage in a separate approved phase. That phase will add session-bound access tokens with a real `sid` and migrate away from access-only tokens. It must define and test a bounded cutover; sessionless tokens must not be accepted indefinitely. Phase 4.3 must not add a fake `sid`.

The required migration for existing accounts is a controlled, idempotent backfill of missing `authVersion` values to `0`. It must have a read-only dry run, a backup/restore consideration, post-migration verification, and a documented rollback strategy. Do not issue access tokens until the backfill and verification gates pass.

## Reasons

- The ten-minute lifetime bounds exposure during the temporary period when per-device revocation does not exist.
- `authVersion` supports immediate account-wide revocation on security-relevant changes without pretending to provide per-device sessions.
- Loading current account state and role avoids stale or client-controlled authorization claims.
- Allowing pending accounts to authenticate supports basic account and verification workflows without granting access to verification-restricted learning features.
- Shared Redis ensures rate limits apply across horizontally scaled API instances instead of resetting per process.
- Deferring refresh sessions keeps Phase 4.3 independently deliverable while retaining the session-backed architecture as the later target.

## Consequences

- Phase 4.3 cannot revoke one access token or one device independently. Client-side logout clears the in-memory token; server-side validity ends at expiry or an account-wide `authVersion` change.
- Authentication middleware performs a current-account lookup and `authVersion` comparison for each request; availability and latency of MongoDB affect protected requests.
- Redis becomes a required operational dependency only for operations that use Redis-backed authentication rate limiting, including login throttling. Its outage returns `503 SERVICE_UNAVAILABLE`; no process-local fallback is permitted. Redis does not become a dependency of ordinary authenticated API requests that do not use Redis-backed limits.
- The account model, shared contracts, API configuration, and migration process must be updated before token issuance is enabled.
- Signing-key provisioning/rotation, managed Redis provider, final limits, and the later session cutover require operational decisions before their respective releases.
- ADR 0002 remains the historical long-term session-backed direction; this ADR governs the staged Phase 4.3 implementation and its transition.

## Alternatives considered

### Implement refresh sessions in Phase 4.3

Deferred to keep initial login and access-token verification independently verifiable. This does not reject the session-backed target; the later phase must deliver revocation, rotation, cookies/CSRF, and device handling before relying on them.

### Long-lived access tokens without revocation state

Rejected because a stolen token could remain usable for too long and security-relevant account changes would not invalidate it.

### Add role, email, or verification status to the JWT

Rejected because these values are mutable or sensitive and would become stale or encourage clients to make authorization decisions. Current account state is loaded from MongoDB.

### Process-local login rate limits

Rejected because limits would be inconsistent across API instances and could be bypassed by routing requests to another process.

### Deny all pending-verification accounts at login

Rejected because pending accounts need permitted basic-account and verification access. Backend policies, not token issuance, enforce verification restrictions.
