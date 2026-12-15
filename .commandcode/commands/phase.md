Run roadmap phase $1 for the Running Coach App.

First read `AGENTS.md` and activate the `phase-workflow` skill by reading
`.commandcode/skills/phase-workflow/SKILL.md`. Follow it exactly.

Gate check first: if $1 is greater than 1, verify
`docs/reports/phase-<NN-1>/OWNER_APPROVED.md` exists (zero-pad phase number, e.g. phase 2
requires `docs/reports/phase-01/OWNER_APPROVED.md`). If missing, stop and report that the
previous phase needs owner approval.

Then run phase $1: PM creates plan/feature requirements, loop each feature through
developer build, QA verification, and PM gate with max 3 rework loops, then finish the
phase report and STOP for owner review. Do not start the next phase.
