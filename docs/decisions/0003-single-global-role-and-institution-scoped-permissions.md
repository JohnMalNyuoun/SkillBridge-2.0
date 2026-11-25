# ADR 0003: Single Global Role and Institution-Scoped Permissions

- **Status:** Accepted
- **Date:** 2026-11-24

## Context

SkillBridge needs platform-wide account classifications as well as institution-specific authority and course-level relationships. A person may be affiliated with multiple institutions, assigned to particular courses, or enrolled as a learner. Treating every relationship as a global account role would make access ambiguous, cause role combinations to grow, and couple learning history to mutable authorization state.

Identity and authentication are designed around stable user IDs, backend authorization, revocable sessions, module-owned persistence, and approval workflows. Public registration must not grant privileged access, and approved account role changes must not discard the person's identity or learning history.

## Decision

1. Every human account has exactly one global account role, stored as one required account field:
   - `learner`
   - `instructor`
   - `institution_admin`
   - `platform_admin`
2. No other global account roles are permitted. Institution membership and institution-scoped permissions do not create or imply additional global roles.
3. An institution is an organization record, not a human account. Membership records associate a user with a specific institution and carry membership state and bounded permissions for that institution.
4. Resource ownership and course assignments are explicit relationships. A course owner is represented on the course; a course assignment grants bounded responsibility for that course. Neither changes the user's account role.
5. Course participation is represented by enrollment and related progress, assessment, and certificate records linked to stable user and course identifiers. Enrollment is not a global role. Course policy determines who may participate.
6. Public registration always creates a `learner` account and cannot select a role. `platform_admin` accounts are created through controlled provisioning, never public registration.
7. An approved role transition updates the same user identity, preserves relevant learning history and issued certificates, records the old and new role in the audit history, revokes existing sessions, and requires fresh authentication.
8. Authorization combines the current account role with the relevant institution membership, scoped permission, resource ownership, course assignment, or participation relationship. These checks are enforced by backend policy/service code.
9. Before relying on multi-document transactions for role transitions and session revocation, verify transaction support against the actual MongoDB deployment. If the deployment cannot provide the required guarantees, change the deployment or approve a separately reviewed design before implementation.

## Consequences

- API and database contracts must enforce one allowed global role per user and reject client-selected privileged roles.
- Authorization policies must consider the exact resource and institution scope; a global role alone is insufficient for institution- or course-scoped actions.
- Institution membership and permission changes can be managed without changing account roles.
- Course assignments and enrollments can change independently of global roles, while historical records continue to reference the same user identity.
- Role transitions require coordinated audit and session-revocation behavior. The implementation must verify whether the selected MongoDB deployment can make those changes atomic.
- Platform administrator provisioning requires a controlled operational process and auditable grants.
- Role and membership changes require authorization-matrix and regression tests across global, institution, and course scopes.
- The architecture and API documentation must use these terms consistently.

## Alternatives considered

### Allow multiple global roles per account

Rejected because permission composition becomes ambiguous, role combinations grow without a clear limit, and clients and services may disagree about which role governs an action.

### Add a global role for institution-level staff authority

Rejected because institution staff authority varies by organization and often by resource. A global classification cannot safely represent different permissions across multiple institutions. Memberships and scoped permissions model that boundary directly.

### Use only global roles and omit institution memberships

Rejected because the same user may have different access at different institutions, and institution membership must be independently approved, suspended, or revoked.

### Represent course ownership, assignments, and enrollment as roles

Rejected because these are resource-specific or historical relationships, not platform-wide account classifications. Modeling them as roles would create stale authorization when an assignment ends and would incorrectly couple participation history to current permissions.

