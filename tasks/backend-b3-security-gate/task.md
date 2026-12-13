# Backend B3 — Production Security & Reliability Gate

## Task contract
- ID: `B3`
- Status: `TODO`
- Depends on: B2 DONE

### Outcome
Verify Contact/Newsletter abuse resistance, secret handling, reliability and operational readiness before production release.

### Why
Public submission endpoints require a readiness check beyond functional success.

### Scope
Audit server validation, rate limiting, anti-spam, origin/CSRF considerations where relevant, secrets, logging, timeouts/retries, duplicates, monitoring and retention/privacy.

### Non-goals
Do not add unrelated features; remediate only verified readiness blockers in Contact/Newsletter scope.

### Constraints
Use malformed/repeated/oversized/bot-like tests without exposing secrets or real user data.

### Blocked stop condition
If a critical control depends on unavailable infrastructure/policy, mark FAIL/BLOCKED and state exactly what is required before production.

## Baseline
Fill only verified repository facts before editing.
- Current architecture:
- Relevant files:
- Current rendering/route behavior:
- Existing interaction/client dependencies:
- Risks discovered:

## Milestones
- [ ] **M1 — Audit endpoint security and validation controls.**
- [ ] **M2 — Test abuse/malformed/repeated request behavior.**
- [ ] **M3 — Verify provider failure, timeout, duplicate and logging behavior.**
- [ ] **M4 — Verify monitoring/runbook/privacy requirements.**
- [ ] **M5 — Issue backend production PASS/FAIL.**

Rule: validate each milestone enough to catch task-caused regressions before continuing.

## Verification
- [ ] `npm run typecheck`
- [ ] `npm run lint`
- [ ] `npm run build`
- [ ] `git diff --check`
- [ ] Rate-limit/abuse behavior verified.
- [ ] Sensitive data/secrets not exposed in client or unsafe logs.
- [ ] Failure modes are observable and responses safe.

## Acceptance criteria
- [ ] Backend production readiness = PASS with no blocking security/reliability defect.
- [ ] Remaining non-blocking operational backlog is explicit.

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
