# ADR 0001: Modular Monolith with REST API

- **Status:** Proposed
- **Date:** 2026-11-24

## Context

SkillBridge 2.0 is a new LMS with multiple interacting domains: identity, institutions, courses, enrollments, progress, assessment, certificates, classrooms, and administration. The product requires web support now and Android support later. There is not yet evidence for independent scaling or deployment of individual domains.

## Decision

Use one Node.js and Express REST API in the initial deployment, organized into modular domain boundaries. Deploy the React/Vite frontend independently. Use MongoDB and Mongoose behind module-owned persistence adapters.

Use REST as the shared protocol for web and future Android clients. Use a versioned `/api/v1` route family.

## Reasons

- A modular monolith minimizes operational and deployment complexity.
- Strong module boundaries support future extraction without assuming it now.
- REST is directly usable by browser and Android applications.
- Shared MongoDB deployment supports rapid schema evolution where MongoDB is appropriate.
- One backend enforces consistent authorization and business rules for every client.

## Consequences

- Modules share the process and deployment lifecycle.
- Cross-module transactions may be more difficult to add correctly; orchestration and idempotency must be explicit.
- Independent module scaling is not available initially.
- Module dependencies must be reviewed to prevent accidental coupling.
- Infrastructure and module extraction decisions require evidence, such as distinct scaling, reliability, or ownership requirements.

## Rejected alternatives

### Microservices

Rejected for the initial implementation because it would add network failures, distributed transactions, service discovery, deployment coordination, and ownership overhead before domain and load boundaries are proven.

### GraphQL

Rejected as the initial protocol because REST already matches the CRUD and workflow-oriented requirements and is simpler to document and support for Android and web clients.

### Direct frontend database access

Rejected because authorization, validation, assessment, certificate issuance, and audit behavior must remain server-controlled.
