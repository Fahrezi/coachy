# Running Coach App — Agent Instructions

## Read Order

1. This file.
2. `docs/workflow/WORKFLOW.md` and `docs/workflow/TIMELINE.md`.
3. Your role file in `.commandcode/agents/` when delegated.
4. `memory-bank/activeContext.md` and `memory-bank/progress.md`.
5. Current phase plan/report files in `docs/reports/phase-NN/`.

## Spec Precedence

When specs disagree, higher wins:

1. `COACH_APP_ROADMAP.md` — phase order, milestones, roadmap phase numbers 1-23.
2. `COACH_APP_REVIEW_SPEC.md` — Phase 7 group and strength logging.
3. `COACH_APP_BUILD_PLAN_V2.md` — every other phase.
4. `COACH_APP_AI_COACH_ADDENDUM.md` — milestone M3 only.
5. `COACH_APP_CLINE_PLAYBOOK.md` — process, agent charters, decision records, pipeline.

Specs live at repo root. Do not copy them into `docs/spec/`.

## Workflow

- Main session is orchestrator. It delegates to `pm`, `developer`, and `qa` custom sub-agents.
- One phase at a time, phases 1-23 in `docs/workflow/TIMELINE.md`.
- Each phase is split into small feature cards by `pm`.
- Per feature: PM requirement -> developer build -> QA verify -> PM gate -> rework loop if needed.
- Stop after every phase and wait for owner review. Next phase requires
  `docs/reports/phase-<NN-1>/OWNER_APPROVED.md`.
- Trigger phase with `/phase <N>`. Check status with `/phase-status`.
- Max 3 rework loops per feature. Third failure stops for owner escalation.

## Architecture Invariants

- TypeScript strict; no `any` unless commented why.
- Units: meters, seconds, seconds per km. Format only in UI.
- Validate all external input with zod: files, templates, Drive data, API input, AI output.
- `packages/fitness`, `packages/planner`, `packages/coach-engine`, `packages/agent` are pure:
  no I/O, no `Date.now()`, no unseeded randomness. Pass `now` and seeds in.
- All free text is untrusted: truncate, strip control characters, render as text.
- Training data never reaches owner's server. Only tables allowed: `users`, `sessions`,
  `public_templates`.
- Never log request bodies, tokens, emails, notes, or health data.
- AI coach may keep or ease training, never make it harder.
- No paid services for owner. AI uses owner-hosted VPS in M3.
- Test data synthetic only. Never commit real health data or secrets.
- Agents never deploy. Owner runs deploy and secret commands manually.

## Safety

- Stay inside repo. No `sudo`. Never read or commit `.env` or secrets.
- No new dependency without PM record in `docs/reports/decisions.md`.
- Never weaken tests, tolerances, guardrails, or acceptance criteria.
- Never edit production code to make tests pass without fixing behavior.
- Evidence rule: never say done/passing/fixed without command and output excerpt in report.
