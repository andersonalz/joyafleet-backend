# Backend B1 — Contact & Newsletter Design

## Task contract
- ID: `B1`
- Status: `TODO`
- Depends on: Phase 16 PASS

### Outcome
Define and approve production architecture/contracts for real Contact and Newsletter submission before implementation.

### Why
Current frontend shows local success without persistence/integration; backend should start from explicit requirements, not assumed technology.

### Scope
In scope: destination/provider/storage requirements, API contract, validation, consent/privacy, rate limiting, anti-spam, secrets, error model, observability and Next.js Route Handler vs separate backend decision.

### Non-goals
No production implementation unless explicitly approved after design gate.

### Constraints
Choose architecture from actual website/business requirements; do not create a separate backend merely because the site supports SSR.

### Blocked stop condition
If required product decisions (CRM/provider/retention) are unavailable, stop and record the minimum decisions needed to unlock B2.

## Baseline
Fill only verified repository facts before editing.
- Current architecture:
- Relevant files:
- Current rendering/route behavior:
- Existing interaction/client dependencies:
- Risks discovered:

## Milestones
- [ ] **M1 — Inspect current ContactForm/Newsletter behavior and deployment environment.**
- [ ] **M2 — Resolve required destinations/operational requirements from available context.**
- [ ] **M3 — Compare Next.js Route Handlers vs separate backend against constraints.**
- [ ] **M4 — Define API/request/response/validation/security/observability contract.**
- [ ] **M5 — Record approved architecture and B2 boundaries.**

Rule: validate each milestone enough to catch task-caused regressions before continuing.

## Verification
- [ ] Design covers success, validation failure, provider failure, duplicate/rate-limit and privacy handling.
- [ ] Secrets are server-only by design.
- [ ] Chosen architecture has explicit rationale/deployment boundary.

## Acceptance criteria
- [ ] B2 can proceed without guessing product behavior.
- [ ] API/security contracts are measurable.
- [ ] Blocking open questions are resolved or status is BLOCKED.

## Execution state
- Current milestone: `not started`
- Last update: `not started`
- Status note: `not started`

Update this section in place; do not append routine activity logs.

## Decision log
Only durable implementation decisions.

| Decision | Evidence / reason | Impact |
|---|---|---|
| — | — | — |

## Validation evidence
Summaries only; do not paste full logs.

| Check | Result | Evidence / note |
|---|---|---|
| — | — | — |

## Final report
Fill only when `DONE` or `BLOCKED`.

- Outcome:
- Changed:
- Architecture:
- Verification:
- Deviations:
- Remaining risks:
- Next:
