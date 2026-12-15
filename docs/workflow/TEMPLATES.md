# Workflow Templates

## Phase Plan (`docs/reports/phase-NN/plan.md`)

```markdown
# Phase NN Plan — <title>

## Goal
<one paragraph>

## Spec Sources
- <file and section>
- precedence notes

## Scope In
- ...

## Scope Out
- ...

## Feature List
| Id | Feature | Allowed files | Depends on |
|---|---|---|---|
| F01 | ... | ... | none |

## Interface Contracts
<contracts shared across features>

## Acceptance-to-Test Map
| Phase acceptance criterion | Feature | Test or command |
|---|---|---|

## Risks
- ...

## Owner Decisions Needed
- none / list
```

## Feature Requirement (`features/Fnn-<slug>.md`)

```markdown
# Fnn — <title>

## Goal
<one paragraph>

## Spec References
- <phase prompt / section>

## Requirements
- REQ-Fnn-1: ...
- REQ-Fnn-2: ...

## Scope In
- ...

## Scope Out
- ...

## Interface Contract
- names, signatures, types

## Allowed Files
- path or glob

## Acceptance Criteria
| Id | Criterion | Planned test |
|---|---|---|
| AC-Fnn-1 | ... | ... |

## Required Test Coverage
- happy path
- boundaries
- invalid input
- failure modes
- security/XSS
- offline / 375 px (if UI)
- privacy invariants (if server/storage)

## Risks / Notes
- ...
```

## Developer Report (`features/Fnn-<slug>-dev-report.md`)

```markdown
# Fnn Developer Report

## Task
Fnn — <title>

## Files Changed
- ...

## How To Run
```sh
<command>
```

## Tests Added
- ...

## Commands Run
| Command | Result | Last output lines |
|---|---|---|
| pnpm lint | PASS | ... |
| pnpm typecheck | PASS | ... |
| pnpm test | PASS | ... |
| pnpm build | PASS | ... |

## Assumptions
- ...

## Known Gaps
- ...

## Safety-Critical Code To Review
- ...
```

## QA Test Report (`features/Fnn-<slug>-test-report.md`)

```markdown
# Fnn Test Report

## Scope
Fnn — <title>

## Environment
- clean clone: yes/no
- branch/commit: ...

## Acceptance Evidence
| Criterion | Test or command | Result | Evidence |
|---|---|---|---|
| AC-Fnn-1 | ... | PASS/FAIL | ... |

## Extra Checks
- security/XSS:
- offline/375 px:
- privacy invariants:
- regression:

## Defects
| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|

## Verdict
PASS | PASS WITH NOTES | FAIL
```

## Feature Gate (`features/Fnn-<slug>-gate.md`)

```markdown
# Fnn Gate

- Result: ACCEPT | SEND BACK
- Rework loop: 0/1/2/3
- Evidence checked: dev report, test report, commands
- Open defects: none or backlog ids
- Next: <next feature or phase completion>
```

## Phase Report (`phase-report.md`)

```markdown
# Phase NN Report — <title>

## Summary
<what was delivered>

## Features Accepted
| Feature | Gate | Evidence |
|---|---|---|

## Commands / Regression
<table or list with output excerpts>

## Known Issues / Backlog
- ...

## Owner Review Checklist
- [ ] branch reviewed
- [ ] reports reviewed
- [ ] approve or reject with notes
```

## Phase Gate (`phase-gate.md`)

```markdown
# Phase NN Gate

- Feature gates: all ACCEPT / exceptions
- Regression: PASS / FAIL
- Owner gate: REQUIRED
- Milestone tag: not yet / m1-ready / m2-ready / m3-code-ready
- Next: stop for owner review
```

## Owner Approval (`OWNER_APPROVED.md`)

Only create after explicit owner approval.

```markdown
# Phase NN Owner Approval

- Date: YYYY-MM-DD
- Decision: APPROVED
- Owner notes: ...
- Authorized next phase: NN+1
```
