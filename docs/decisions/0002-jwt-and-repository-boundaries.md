# ADR 0002: JWT Sessions and Repository Boundaries

- **Status:** Proposed
- **Date:** 2026-11-24

## Context

The platform needs browser and Android access, global roles, institution memberships, course ownership, and revocable sessions. Business logic must not leak into route handlers or be trusted to the frontend.

## Decision

Use short-lived JWT access tokens with revocable refresh sessions. Resolve mutable roles and institution permissions from backend state for authorization decisions. Keep Mongoose persistence behind module-owned repository or adapter interfaces.

Shared package utilities may contain validation schemas and constants, but they must not contain secret values or authorization decisions.

## Reasons

- Short-lived access tokens limit misuse after compromise.
- Server-side refresh session records allow logout and revocation.
- JWT use supports a future Android client without requiring browser cookies.
- Repository boundaries allow route and service code to remain independent of database implementation details.
- Backend policy resolution prevents stale permissions from being embedded in access tokens.

## Consequences

- The web client and Android client need distinct secure token/session handling.
- Authentication middleware must distinguish identity verification from domain authorization.
- Every institution and course-scoped service operation requires a policy check.
- Mongoose adapters can become inconsistent unless modules agree on repository contracts.
- Additional session tables or collections are required for refresh and revocation.

## Rejected alternatives

### Long-lived JWTs only

Rejected because they are difficult to revoke and are too broad a trust mechanism for an LMS with changing memberships and institutional permissions.

### Permissions stored permanently in JWT claims

Rejected because institution memberships and roles change and stale claims can grant or retain permissions longer than intended.

### Direct Mongoose access from route handlers

Rejected because it couples HTTP behavior to persistence and spreads authorization and business rules across API routes.
