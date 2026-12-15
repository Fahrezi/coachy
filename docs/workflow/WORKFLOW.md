# Multi-Agent Workflow

## Actors

- **Orchestrator** (main Command Code session): owns git branches, commits, merges,
  delegation order, and owner gate. Does not implement feature code directly.
- **PM** (`.commandcode/agents/pm.md`): plans requirements, writes feature cards, triages
  defects, writes gates and status. Does not edit code or tests.
- **Developer** (`.commandcode/agents/developer.md`): implements only allowed files from the
  feature card, runs checks, writes dev report. Does not edit QA tests or PM docs.
- **QA** (`.commandcode/agents/qa.md`): writes and runs acceptance tests from the requirement,
  reports defects and verdict. Does not edit production code.

## Phase Lifecycle

### 1. Phase start

Trigger: `/phase <N>`

- For `N > 1`, require `docs/reports/phase-<NN-1>/OWNER_APPROVED.md`. If missing, stop.
- Read `AGENTS.md`, `docs/workflow/TIMELINE.md`, phase source spec, previous phase gate,
  `memory-bank/activeContext.md`, `memory-bank/progress.md`.
- Create or resume branch `phase-NN-<slug>` from `integration`.
- Orchestrator calls `pm` to write:
  - `docs/reports/phase-NN/plan.md`
  - `docs/reports/phase-NN/state.md`
  - feature list with ordered feature ids `F01`, `F02`, ...
- `state.md` format:

```markdown
# Phase NN State

- Phase: NN
- Title: <slug>
- Status: in_progress
- Current feature: F01
- Feature order: F01, F02, F03
- Rework loop: 0
- Blocked: no
- Next: PM plan feature F01
```

### 2. Feature loop

For each feature `Fnn`:

#### 2a. PM plans feature

PM writes `docs/reports/phase-NN/features/Fnn-<slug>.md` using the template in
`docs/workflow/TEMPLATES.md`.

Required content:

- Goal and spec references.
- Numbered requirements `REQ-Fnn-N`.
- Scope in and out.
- Interface contract: names, signatures, types.
- Allowed files. Developer may edit only these.
- Acceptance criteria `AC-Fnn-N`, each testable.
- Planned test cases: happy path, boundaries, invalid input, failure modes, security,
  offline/375 px where relevant, privacy invariants where relevant.
- Dependencies and risks.

PM must not invent requirements. If specs are ambiguous or contradictory in a
behavior-changing way, PM writes an escalation with options and a recommended default and
workflow stops for owner decision.

#### 2b. Developer builds

Developer:

1. Reads `AGENTS.md`, feature card, and current phase plan.
2. Implements exactly the feature card's contract and requirements in allowed files.
3. Adds colocated unit tests next to code where applicable.
4. Runs relevant checks: install, lint, typecheck, test, build.
5. Writes `docs/reports/phase-NN/features/Fnn-<slug>-dev-report.md` with:
   - files changed
   - how to run
   - tests added
   - commands run and last output lines
   - assumptions and known gaps
   - safety-critical code flags

Developer never declares a phase done and never edits QA-owned files.

#### 2c. QA verifies

QA:

1. Reads feature card and acceptance criteria before reading implementation.
2. Writes acceptance tests under `tests/`, `e2e/`, or `tests/fixtures/` from the requirement.
3. Reproduces developer commands independently.
4. Checks required coverage: happy path, boundaries, invalid input, failure modes,
   security/XSS, 375 px/offline when UI, privacy invariants when server/storage.
5. Writes `docs/reports/phase-NN/features/Fnn-<slug>-test-report.md` using the template.
   Verdict is `PASS`, `PASS WITH NOTES`, or `FAIL`.

QA never fixes production code.

#### 2d. PM gates feature

PM reads dev report and QA report.

- `PASS` or `PASS WITH NOTES` with no blocker/major -> write
  `docs/reports/phase-NN/features/Fnn-<slug>-gate.md` with `ACCEPT`.
- `FAIL` or any blocker/major -> write rework instruction listing defects and expected
  behavior, increment rework loop, send same feature back to developer, then QA re-verifies.
  Minor defects go to `docs/reports/backlog.md`.
- Max 3 rework loops for one feature. On third failure, PM marks state blocked, orchestrator
  stops and asks owner.

After ACCEPT:

- PM updates `state.md` current feature to next and updates status/memory bank.
- Orchestrator commits accepted feature with message
  `phase-NN: <title> [Fnn]`.

### 3. Phase completion

After all features accepted:

1. QA runs full regression suite for current and earlier phases.
2. PM writes:
   - `docs/reports/phase-NN/phase-report.md`
   - `docs/reports/phase-NN/phase-gate.md`
   - updates `docs/reports/status.md`, `memory-bank/activeContext.md`,
     `memory-bank/progress.md`
3. Orchestrator sets `state.md` status to `awaiting_owner` and stops.
4. Owner reviews branch and reports.

### 4. Owner approval

Only after owner explicitly approves the phase:

1. Write `docs/reports/phase-NN/OWNER_APPROVED.md` with date, phase, and owner decision.
2. Merge `phase-NN-<slug>` into `integration`.
3. Tag milestone if final phase of milestone: `m1-ready`, `m2-ready`, or `m3-code-ready`.
4. Next `/phase <N+1>` becomes allowed.

If owner rejects, stay on phase branch and run rework loop from owner feedback.

## Git Protocol

- `main`: owner-approved integration points only.
- `integration`: accepted phases.
- `phase-NN-<slug>`: one phase branch created from `integration`.
- Orchestrator owns all git writes. Feature agents do not commit, push, rebase, or force-push.
- Commit format: `phase-NN: <title> [Fnn]` or `phase-NN: <title> [gate]`.
- Never commit to `main` or `integration` automatically during phase work.

## Hard Stops

Stop and ask owner when:

- Previous phase has no `OWNER_APPROVED.md`.
- Spec contradiction changes behavior and no precedence resolves it.
- Third rework loop fails for one feature.
- Safety rule breach: secret exposure, destructive command, deploy attempt.
- Any action affects cost, license, privacy, or security trade-off.
- Phase is complete and awaiting owner review.
