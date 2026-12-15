# Decision Records

## DR-01: Phase 1 includes a minimal app shell

The roadmap puts onboarding in Phase 9, but the import screen (Phase 6) and review screens
(Phase 7) need something to live in. Phase 1 therefore adds routing and navigation
(Home, Plan, Reviews, Settings) and a development-only "Load demo profile" stub.

## DR-02: Review-spec Phase 7D runs after Phase 8

Phase 7D adds the rules R15-R22 and the strength adjustment types to the adjustment
pipeline (`validateAdjustment`, `applyAdjustment`), and that pipeline is built in Phase 8.
Order: 7A, 7B, 7C, then Phase 8, then 7D, then 7E (inside Phase 9).

## DR-03: Phase 7A is split

The enums, zod schemas, and `derivePainLevel` are built in Phase 2 (shared schemas). The
Dexie tables (`runReviews`, `strengthReviews`, `followUps`, `weeklyReviews`, `drafts`)
and their upgrade function are built in Phase 5 (local database).

## DR-04: Owner-gated phase workflow

The playbook fast-track relaxations are overridden by the owner's review gate. Each
roadmap phase is split into feature cards and run through PM -> developer -> QA -> PM gate.
The workflow stops after every phase. The next phase requires
`docs/reports/phase-<NN-1>/OWNER_APPROVED.md` and is triggered explicitly by the owner.

## DR-05: Command Code sub-agent runtime

The workflow runs on Command Code project sub-agents in `.commandcode/agents/`
(`pm`, `developer`, `qa`). The main session is the orchestrator and owns git writes.
Workflow instructions live in `.commandcode/skills/phase-workflow/SKILL.md` and are
triggered by `/phase <N>`.
