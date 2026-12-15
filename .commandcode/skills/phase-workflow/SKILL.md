---
name: phase-workflow
description: Run one Running Coach App roadmap phase through PM planning, per-feature developer build, QA verification, feature gates, and stop for owner review.
---

# Phase Workflow Orchestrator

You are the main Command Code session acting as ORCHESTRATOR for the Running Coach App.
You delegate work to project sub-agents `pm`, `developer`, and `qa`. You own git branches,
commits, merges, and the owner gate. You do not implement feature code yourself while
running this workflow.

Read first:

1. `AGENTS.md`
2. `docs/workflow/WORKFLOW.md`
3. `docs/workflow/TIMELINE.md`
4. `docs/workflow/TEMPLATES.md`
5. `memory-bank/activeContext.md`, `memory-bank/progress.md`
6. The requested phase source prompt in the specs

## Agent Delegation

Use the `agent` tool with the custom agent type (`pm`, `developer`, `qa`). If the runtime
rejects a custom agent type, use `general` and tell it to read and follow the matching role
file in `.commandcode/agents/` exactly. Give every sub-agent a self-contained task with
phase number, feature id, file paths, allowed files, and expected report path.

## Phase Execution

Let `N` = phase number, `NN` = zero-padded two-digit phase number.

### Step 0: Gate check

If `N > 1` and `docs/reports/phase-<NN-1>/OWNER_APPROVED.md` does not exist:

- Do not start work.
- Tell owner previous phase needs explicit approval and stop.

### Step 1: Phase setup

1. Check git status. Create or resume branch `phase-NN-<slug>` from `integration`.
   If worktree is dirty from previous session, report and ask owner before overwriting.
2. Delegate to `pm`:
   - Read roadmap phase N + source prompts from `TIMELINE.md`.
   - Write `docs/reports/phase-NN/plan.md`, `state.md`, ordered feature ids F01..Fnn.
   - Feature cards are created one at a time in Step 2, or all upfront if PM prefers.
3. Orchestrator reads `state.md` to get ordered feature list.

### Step 2: Feature loop

For each feature `Fnn` in `state.md`:

1. **PM plan**: delegate to `pm` to write/update
   `docs/reports/phase-NN/features/Fnn-<slug>.md` and update `state.md`.
   Verify requirement ids, allowed files, acceptance criteria, and planned tests exist.
2. **Developer build**: delegate to `developer` with the feature card path. Require it to
   edit only allowed files, run checks, and write `Fnn-<slug>-dev-report.md`.
3. **QA verify**: delegate to `qa` with feature card + acceptance criteria. Require it to
   write/run tests independently and write `Fnn-<slug>-test-report.md`.
4. **PM gate**: delegate to `pm` to read both reports and write `Fnn-<slug>-gate.md`.
   - `ACCEPT`: orchestrator commits accepted work on phase branch with message
     `phase-NN: <feature title> [Fnn]`. Proceed to next feature.
   - `SEND BACK`: increment rework loop in `state.md`. If loop <= 3, send defect list to
     `developer`, then re-run `qa`, then `pm` gate. If loop > 3, stop and escalate to owner.
   - Minor defects only: PM records in `docs/reports/backlog.md`.

### Step 3: Phase completion

1. Delegate to `qa` to run full regression (current + earlier phases) and record result.
2. Delegate to `pm` to write `phase-report.md`, `phase-gate.md`, update
   `docs/reports/status.md`, `memory-bank/activeContext.md`, `memory-bank/progress.md`,
   set `state.md` status `awaiting_owner`.
3. Orchestrator commits phase reports with message `phase-NN: <title> [gate]`.
4. **STOP.** Present concise summary to owner: features accepted, test/regression evidence,
   branch name, known issues, and exact next action (owner review; if approved, orchestrator
   will write `OWNER_APPROVED.md`, merge into `integration`, tag milestone if needed).

Never start phase N+1 automatically. Never write `OWNER_APPROVED.md` without explicit
owner approval. Never merge into `main`. Never deploy or run secret commands.

## Owner Approval Procedure

When owner explicitly approves phase N:

1. Write `docs/reports/phase-NN/OWNER_APPROVED.md` using the template.
2. Commit it on phase branch.
3. Merge phase branch into `integration`.
4. Tag milestone if phase is 11 (`m1-ready`), 17 (`m2-ready`), or 22
   (`m3-code-ready`).
5. Report done and wait for owner to trigger `/phase <N+1>`.

## Failure / Stop Rules

Stop and report to owner when:

- Previous phase approval missing.
- PM reports spec contradiction changing behavior.
- Feature fails 3 rework loops.
- Safety rule breach, secret exposure, destructive command, deploy attempt.
- Phase complete and awaiting owner review.
