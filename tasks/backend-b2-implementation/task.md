# Backend B2 — Contact & Newsletter Implementation

## Task contract
- ID: `B2`
- Status: `TODO`
- Depends on: B1 DONE/approved

### Outcome
Replace fake local success with real production-safe Contact and Newsletter submissions according to the B1 contract.

### Why
Users must only see success after server confirmation.

### Scope
In scope: approved server handlers/integration, frontend submit states, validation, failure handling and real ticket/reference behavior if provided.

### Non-goals
Do not reopen frontend architecture/routing/image phases; never expose provider secrets to client.

### Constraints
Preserve server-rendered Contact H1/main content. Loading/error/retry/duplicate behavior must be accessible and truthful.

### Blocked stop condition
If credentials/environment are unavailable, do not fake external success; mark BLOCKED with the exact unlock requirement.

## Baseline
Fill only verified repository facts before editing.
- Current architecture:
- Relevant files:
- Current rendering/route behavior:
- Existing interaction/client dependencies:
- Risks discovered:

## Milestones
- [ ] **M1 — Implement server-side validation and approved integration/storage.**
- [ ] **M2 — Wire ContactForm and remove fake success/reference generation.**
- [ ] **M3 — Wire NewsletterSignup with duplicate/consent behavior.**
- [ ] **M4 — Implement safe error/loading/retry behavior.**
- [ ] **M5 — Run end-to-end success and failure verification.**

Rule: validate each milestone enough to catch task-caused regressions before continuing.

## Verification
- [ ] `npm run typecheck`
- [ ] `npm run lint`
- [ ] `npm run build`
- [ ] `git diff --check`
- [ ] Valid Contact submission confirmed end-to-end.
- [ ] Newsletter submission confirmed end-to-end.
- [ ] Invalid/provider/network/rate-limit paths produce truthful UI.
- [ ] Contact initial HTML/SEO remains intact.

## Acceptance criteria
- [ ] No success UI before server confirmation.
- [ ] No client-exposed secret.
- [ ] B1 contract implemented or deviations explicitly approved.
- [ ] Validation passes.

## Execution state
- Current milestone: PostgreSQL intake wired for demo requests and bilingual newsletter submissions.
- Last update: Local integration verified through the Next.js proxy and NestJS.
- Status note: Explicit consent, invalid email, request-size rejection, deduplication and PostgreSQL persistence were verified. Mailing delivery and provider behavior await selection and configuration of a mailing provider.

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
