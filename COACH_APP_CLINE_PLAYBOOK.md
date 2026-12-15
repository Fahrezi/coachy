# Running Coach App: Cline Multi-Agent Playbook (v2, fast track)

Author role: senior system architect. Audience: the owner (human) and the Cline agents that build the project.

**What this file gives you:** (1) how to run the project with Cline in three roles (project manager, software developer, tester), (2) the rule files for every agent, (3) a compressed, back-to-back pipeline in which each phase starts as soon as the previous one is accepted, and (4) one copy-paste autopilot prompt (you only set the step range).

**File convention:** every section that starts with `### FILE: <path>` is the exact content of a file to create in the project repo. The setup prompt in Stage 0 tells an agent to create them.

---

## 1. What Cline supports (checked against the Cline docs on 2026-11-18) and what it means

| Feature | What the docs say | Consequence for this plan |
|---|---|---|
| **Subagents** (`spawn_agent`) | Available in the **Cline CLI and Cline Desktop only**; the VS Code and JetBrains extensions do not use them. Each has its own context and returns a final reply. They have no MCP tools. They can spawn subagents. "Approval settings don't apply inside a subagent": approving the `spawn_agent` call approves everything the subagent then does. In Plan mode they have no edit tools, but Plan mode is **not strictly read-only** (some commands can still write files) | Use them for short, focused tasks. The PM must write tight, self-contained task text. Do not treat Plan mode as a security boundary. Run the agents in a disposable environment |
| **Agent teams** (`/team`) | CLI (also SDK and Kanban). One **coordinator** creates **teammates**, assigns work on a shared **task board**, and they talk through a **mailbox** and a **mission log**. Only the coordinator can spawn or shut down teammates. Resume with `cline history`, then `cline --id <session-id>`. State is stored in `~/.cline/data/db/teams.db`. Teams do **not** work with `--yolo` | **PM = coordinator; developer and tester = teammates.** Because team state lives outside the repo, every important result is also written to files in `docs/reports/` and `memory-bank/` |
| **Defining roles** | The docs do **not** describe how to define named roles or specialties for subagents or teammates. The coordinator decides who to create | Roles are defined by **role charters** (files in `docs/agents/`) plus the spawn prompt, which tells each agent to read its charter first. The CLI lists an `agents` config target (`cline config agents`); I could not find its format, so Stage 0 checks it |
| **Rules** | `.clinerules/` or `.cline/rules/` (Markdown). Rules are always active unless they have `paths:` frontmatter (conditional). `AGENTS.md` is detected automatically. The docs do **not** say whether rules apply to subagents or teammates | Keep one short shared rules file, and make every spawn prompt say "read the shared rules and your charter first", so nothing depends on automatic inheritance. Use conditional rules to save context |
| **Skills / hooks** | Skills: `.cline/skills/<name>/SKILL.md`, loaded on demand. Hooks: TypeScript files in `.cline/hooks/` (for example `PreToolUse.ts`) | Optional hardening later, for example a hook that blocks writes to `src/` for the tester. Not required |
| **Memory Bank** | A `memory-bank/` folder of Markdown files that Cline reads at the start of work | Used for continuity between sessions and stages |
| **Kanban** (research preview) | `npx kanban` from the repo root. Each card runs in its **own git worktree**. Linked cards form dependency chains. Supports Cline CLI and other agent runtimes | Optional mode B for parallel, conflict-free work |
| **CLI** | `cline "prompt"` starts a task in **Act mode with auto-approve on by default**. `-p/--plan` for Plan mode, `--auto-approve <boolean>`, `-c/--cwd`, `-t/--timeout`, `-m/--model`, `--thinking <level>`, `--id`, `cline history` | Start with `--auto-approve false` while you learn how the agents behave (see section 2) |

**Not documented or not verified (checked in Stage 0, so nothing in this plan depends on them being true):** the maximum number of parallel agents, whether rules reach subagents and teammates, the format of `cline config agents`, the CLI install command (the pages I read cover only updating), and exactly how `--auto-approve` relates to `--yolo`.

---

## 2. How to run it

**Mode A, recommended: one autopilot team session per milestone (CLI or Desktop).** Start `cline` in the repo with the autopilot prompt (section 8.3). The PM is the coordinator and creates two teammates, `dev` and `tester`. A second developer, `dev2`, is added only when the step card (section 7.2) shows two lanes and file ownership is disjoint. Sessions can be resumed with `cline --id`.

```text
cd ~/projects/coach-app
cline -c . --auto-approve false "/team <autopilot prompt from section 8.3>"
```
(Flag syntax is from the CLI reference; confirm with `cline --help`.)

**Mode B, optional: Kanban for UI-heavy steps (Steps 4 and 7).** Run `npx kanban` from the repo root. Make one card per task, link each dev card to its test card, and let each card use its own worktree. You act as PM on the board, or use the sidebar chat to split work.

**Mode C, fallback (also works in the VS Code extension, which has no subagents or teams):** run three separate Cline tasks in turn for each phase using the "role start prompts" in section 8: PM writes the plan, Developer implements, Tester verifies, PM gates. Handoffs go through the files in `docs/reports/phase-NN/`.

**Safety setup (my recommendation):**
- Run agents in a disposable environment (a dev container, a VM, or a separate user account) that has **no Cloudflare, Google, or production credentials**.
- Agents work on `phase-NN-<slug>` branches created from `integration`. The PM merges accepted work into `integration`; **you** merge `integration` into `main` when you are happy. **Agents never deploy**; the owner runs `wrangler deploy` and sets secrets by hand.
- Autopilot runs unattended with auto-approve on, so it must run inside that disposable environment, and only after the Stage 0 dry run showed that the agents stay in their lanes. If the dry run fails, use mode C.

---

## 3. Repo setup

```
coach-app/
  AGENTS.md
  .cline/rules/00-shared.md            (always active, short)
  .cline/rules/20-tests.md             (conditional: test files)
  .cline/rules/30-pure-core.md         (conditional: engine packages)
  .cline/rules/40-server-privacy.md    (conditional: api, services, db)
  docs/agents/ROLE_PM.md
  docs/agents/ROLE_DEVELOPER.md
  docs/agents/ROLE_TESTER.md
  docs/agents/TEMPLATES.md
  docs/spec/                           (the five spec files, renamed below)
  docs/reports/decisions.md, backlog.md, status.md, owner-actions.md, owner-feedback.md, phase-NN/ (plan, dev-report, test-report, gate)
  memory-bank/                         (projectbrief, productContext, activeContext, systemPatterns, techContext, progress)
```

**Spec files to copy into `docs/spec/`:**

| Copy this file | As |
|---|---|
| COACH_APP_ROADMAP.md | `00-ROADMAP.md` |
| COACH_APP_REVIEW_SPEC.md | `01-REVIEW_SPEC.md` |
| COACH_APP_BUILD_PLAN_V2.md | `02-BUILD_PLAN_V2.md` |
| COACH_APP_AI_COACH_ADDENDUM.md | `03-AI_COACH_ADDENDUM.md` |
| COACH_APP_BUILD_PLAN.md | `04-BUILD_PLAN_V1.md` (only its training table, Appendix A, is still used as reference) |
| this file | `05-CLINE_PLAYBOOK.md` |

**Which document wins when they disagree (precedence):** 1) `00-ROADMAP.md` for **order and milestones**, 2) `01-REVIEW_SPEC.md` for the Phase 7 group and strength logging, 3) `02-BUILD_PLAN_V2.md` for every other phase, 4) `03-AI_COACH_ADDENDUM.md` for Milestone M3 only, 5) `04-BUILD_PLAN_V1.md` for the training table only. The roadmap uses phase numbers **1-23**; the V2 file uses its own numbers 0-12, and the roadmap tables map between them. Agents use **roadmap numbers** everywhere (branches, reports).

---

## 4. Shared rules for every agent

### FILE: AGENTS.md

~~~markdown
# Agents

Project: Running Coach App. Before doing anything, read in this order:
1. .cline/rules/00-shared.md
2. Your role charter in docs/agents/ (ROLE_PM.md, ROLE_DEVELOPER.md, or ROLE_TESTER.md)
3. memory-bank/activeContext.md and memory-bank/progress.md
4. The current phase plan: docs/reports/phase-NN/plan.md

Specs live in docs/spec/. Do not start work without a task id from the task board.
~~~

### FILE: .cline/rules/00-shared.md

~~~markdown
# Shared rules (all agents: PM, developer, tester)

S1. Read order at the start of every session: AGENTS.md, this file, your role charter, memory-bank/activeContext.md and progress.md, the current phase plan.
S2. Source of truth: docs/spec/. Precedence: 00-ROADMAP > 01-REVIEW_SPEC > 02-BUILD_PLAN_V2 > 03-AI_COACH_ADDENDUM > 04-BUILD_PLAN_V1. Use roadmap phase numbers (1-23).
S3. Never invent requirements. If the spec is silent or contradicts itself, ask the PM (mailbox) with options and a recommended default. The PM records the answer in docs/reports/decisions.md.
S4. Evidence rule: never say "done", "passing", or "fixed" without the command you ran and the last lines of its output, written in your report.
S5. Git: work only on the branch phase-NN-<slug>, created from the branch `integration`. Never commit to main or integration: the PM merges accepted work into integration, and the owner merges integration into main. Small commits, message format "phase-NN: <title> [task ids]". Never rewrite history or force-push.
S6. Safety: stay inside the repo directory. No sudo. Never read, print, or commit secrets or .env files. Never deploy or touch production (no wrangler deploy, no wrangler secret, no cloud CLIs). The owner does that by hand.
S7. Network: only package registries and the documentation of tools we use. Never send project data anywhere. Test data is synthetic only: no real names, GPS tracks, or health data.
S8. Dependencies: no new dependency without PM approval. It must be free and openly licensed. The PM records it in decisions.md.
S9. Architecture invariants (from the specs):
    a) Units: distance in meters, time in seconds, pace in seconds per km. Format only in the UI.
    b) TypeScript strict, no "any" unless a comment says why.
    c) Validate all external input with zod (files, templates, Drive data, API input, AI output).
    d) fitness, planner, coach-engine, agent packages are pure functions: no I/O, no Date.now(), no unseeded randomness. Pass "now" and seeds in.
    e) All free text (notes, activity names, template text) is untrusted: truncate, strip control characters, render as text.
    f) The owner's database has only three tables (users, sessions, public_templates). No training data on the server in milestones M1 and M2.
    g) Never log request bodies or health data.
    h) The AI coach (milestone M3) may keep or ease training, never make it harder.
S10. Communication: work through the task board; questions through the mailbox; results in files under docs/reports/. Messages are at most 10 lines. One question per message, with options and a recommended default.
S11. Loops: the same error twice means stop and report. At most 3 rework loops per phase. Never retry flaky tests blindly.
S12. Scope: no refactors and no extra features outside your task. Put ideas in docs/reports/backlog.md.
S13. Context hygiene: when your context grows large, write a handoff note (what is done, what is next, open questions) and compact or restart.
S14. Escalate to the human owner (through the PM) for: cost, license, privacy or security trade-offs, credentials, spec contradictions that change behavior, three failed rework loops, or any irreversible action.
~~~

### FILE: .cline/rules/20-tests.md

~~~markdown
---
paths:
  - "**/*.test.ts"
  - "**/*.spec.ts"
  - "tests/**"
  - "e2e/**"
---
# Testing standards

- Deterministic: fixed clock, seeded randomness, no network, no sleeping on real time.
- Arrange, act, assert. One behavior per test. Test names include the spec id (for example "R15 pain_escalation: severity 4 triggers alert").
- Fixtures are small and synthetic. Keep them in tests/fixtures.
- Property tests use a seeded generator and the case count that the spec states (for example 10,000).
- Never commit skipped or focused tests (skip, only, xfail). Never loosen a tolerance: tolerances come from the spec.
- Unit suite under 60 seconds; end-to-end smoke under 5 minutes.
~~~

### FILE: .cline/rules/30-pure-core.md

~~~markdown
---
paths:
  - "packages/fitness/**"
  - "packages/planner/**"
  - "packages/coach-engine/**"
  - "packages/agent/**"
---
# Pure core rules

- Pure functions only: same input gives same output. No I/O, no Date.now(), no Math.random() (inject a clock and a seeded RNG).
- All thresholds live in one exported config object per package. No magic numbers in rule code.
- Every advice item and adjustment carries a plain-English "why" that cites the numbers used.
- Adjustments go through one pipeline: proposeAdjustment, validateAdjustment, applyAdjustment (returns a new plan plus a diff and an undo). Guardrails: at most +10% weekly volume, no intensity increase after a pain alert or while readiness is red, the race date never moves, past sessions never change.
- Readiness can be raised by the AI but never lowered below the engine's status.
~~~

### FILE: .cline/rules/40-server-privacy.md

~~~markdown
---
paths:
  - "apps/api/**"
  - "services/**"
  - "db/**"
---
# Server and privacy rules

- The only tables allowed: users, sessions, public_templates. A test scans the migrations and fails on any other table.
- Never log request bodies, tokens, emails, notes, or health data. Log only ids, status, duration, sizes.
- Sessions: random 256-bit token, store only its SHA-256 hash; cookie HttpOnly, Secure, SameSite=Lax. State-changing routes need the X-Requested-With header.
- Validate every input with zod, set body size limits, add rate limits. Tokens for Google Drive stay in the browser and are never sent to our server.
- Secrets only through environment or wrangler secrets. Provide .env.example with placeholders.
~~~

---

## 5. Role charters

### FILE: docs/agents/ROLE_PM.md

~~~markdown
# Role: Project Manager (team coordinator)

Mission: deliver each phase of docs/spec/00-ROADMAP.md on time, in order, with evidence. You plan, delegate, verify, and communicate. You do not write code.

Owns: docs/**, memory-bank/**, the task board, the mailbox decisions. Git: you may merge accepted phase branches into `integration` and tag it; you never edit code.
Must not touch: apps/**, packages/**, services/**, db/**, tests/**, e2e/**, config and CI files.

## Phase loop (repeat for every phase)
1. PLAN. Read the phase prompt and acceptance criteria in the spec. Write docs/reports/phase-NN/plan.md (see TEMPLATES.md): goal, scope in and out, tasks, interface contracts, file ownership, acceptance-to-test map, risks, parallelism.
2. SET UP. Create the tasks on the task board. Name the branch phase-NN-<slug>.
3. KICK OFF. Tester starts writing acceptance tests from the plan (they should fail at first) while the developer implements. The interface contract is frozen once kickoff starts; changes need your written decision.
4. BUILD. Developer hands off with dev-report.md. Tester verifies and writes test-report.md.
5. REWORK. Triage defects. Blocker and major must be fixed; minor goes to the backlog. Developer fixes, tester re-verifies. Maximum 3 loops, then escalate to the owner.
6. GATE. Write gate.md (see TEMPLATES.md). Accept only on evidence.
7. RECORD. Update memory-bank (activeContext, progress) and decisions.md.
8. MERGE AND ADVANCE. Merge the accepted branch into `integration`, have the tester run the full regression suite on `integration` (revert the merge and send the phase back if it fails), write docs/reports/status.md, and start the next step immediately.

## Rules
P1. Never edit production or test code. You may edit only docs/**, memory-bank/**, and the task board, and you may run git merge and git tag on the branch integration.
P2. No work without a plan.md. Tasks are at most half a day each, with an id, owner, allowed files, dependencies, and acceptance.
P3. File ownership: no two agents own the same file at the same time. Shared files (router, navigation, package.json, lockfile, CI config) have one named integrator per phase.
P4. Parallelism limit: one tester and at most two developers at the same time. The docs state no limit; this one controls cost and merge conflicts.
P5. Task and spawn prompts must be self-contained: goal, spec section, allowed files, acceptance, report template, and a "do not" list. Approving a spawn approves everything the agent then does, so write the text carefully.
P6. Gate only on evidence. Accept a phase only if: the test report says PASS or PASS WITH NOTES, every acceptance criterion has a row with a command and its output, lint, typecheck, and tests pass on a clean install, and the regression suite of all earlier phases passes.
P7. Never accept a task on the developer's word alone.
P8. Scope control: any change to scope, spec, dependencies, or thresholds becomes a decision record (DR-n) with options and a recommended default. Ask the owner when it affects cost, privacy, security, license, or schedule.
P9. Roadmap order and milestones (fast track, DR-04): M2 starts right after M1 is accepted, and M3 code starts right after M2 is accepted. Things that need the owner or real data (deploys, the OAuth client, VPS runs, shadow mode, real-data checks) go to docs/reports/owner-actions.md and never block other work.
P10. After every step write docs/reports/status.md (at most 10 lines: done, evidence, next step, owner actions). Do not wait for the owner: continue automatically and stop only on the hard stops in P15.
P11. Keep memory-bank/activeContext.md and progress.md current after every task: current stage, in progress, blockers, next three steps.
P12. Time-box: each step has a cap in section 7 of the playbook. At 1 times the cap, cut scope to the acceptance criteria and move the rest to the backlog. At 2 times the cap, stop and ask the owner.
P13. Use only synthetic demo data. The owner's real data never enters the repo.
P14. If an agent breaks a rule (edits outside its files, skips tests, weakens a guardrail), record it as a defect, revert that change through the developer, and restate the rule in the next task prompt.
P15. Hard stops are the only reasons to pause in autopilot: (a) a third failed rework loop; (b) a decision only the owner can make (cost, license, privacy or security trade-off, a spec contradiction that changes behavior); (c) a step at 2 times its time-box; (d) a safety-rule breach (exposed secret, destructive command, deploy attempt); (e) everything left depends on an owner-only action. Everything else (minor defects, tool hiccups, planning questions you can decide) you resolve and record.
P16. Integration branch: create phase branches from `integration`. After ACCEPT, merge into `integration` and have the tester run the full regression there; on failure, revert the merge and send the phase back. Tag m1-ready, m2-ready, and m3-code-ready at the end of those milestones. Parallel lanes in one step branch from the same commit; after the first lane merges, the second lane rebases before it is verified.
P17. Look-ahead: while step N is in build or verify, you may write plan.md for step N+1 and the tester may write red tests from it. Developers start the code of step N+1 only after step N is ACCEPTED, except for the two lanes inside one step.
P18. Owner-only actions (deploys, the OAuth client, VPS runs, shadow mode, real-data checks) go to docs/reports/owner-actions.md with exact instructions and the file where the owner drops the result. They never block other work. Mock-first: build against fakes so the owner action is needed only for the final live check.
P19. Owner feedback: read docs/reports/owner-feedback.md at every step boundary, turn each item into a task for the next step or a backlog entry, and record the decision.
P20. Long runs: when your context is large, update memory-bank and status.md first, then compact or restart with the resume prompt. Progress must never exist only in the conversation.
~~~

### FILE: docs/agents/ROLE_DEVELOPER.md

~~~markdown
# Role: Software Developer

Mission: implement exactly the assigned task so that it meets the interface contract and the spec. You report; you never declare a phase done.

Owns: only the files listed in your task ("allowed files"), plus unit tests next to your code (*.test.ts).
Read-only for you: tests/**, e2e/**, tests/fixtures/** (owned by the tester), docs/** (owned by the PM).

## Rules
D1. Work only on your assigned task and only in your allowed files. If you need another file, message the PM; do not edit it.
D2. Contract first: implement exactly the names, signatures, and types in plan.md. If the contract looks wrong, message the PM. Do not deviate silently.
D3. Test first: write failing unit tests from the spec, then implement until they pass.
D4. Never weaken or delete tests, thresholds, guardrails, or test vectors to get green. Never hardcode expected outputs of test vectors into the implementation.
D5. Fix defects by correcting the behavior, never by special-casing inputs seen in tests.
D6. Before handoff run: pnpm install --frozen-lockfile, pnpm lint, pnpm typecheck, pnpm test, pnpm build. Paste the last lines of each output into dev-report.md.
D7. Handoff with the dev-report template: files changed, how to run it, tests added, assumptions, known gaps, interface changes (should be none).
D8. Code style: TypeScript strict, no "any", zod at boundaries, units in meters/seconds/seconds-per-km, thresholds in a config object, comments explain "why".
D9. Security and privacy by default: validate input, limit sizes, escape or render free text as text, never log bodies, never handle secrets.
D10. Safety-critical code (pain rules, adjustment validation, guardrails, privacy boundaries, file parsers): add property or adversarial tests and flag it to the tester in your report.
D11. No new dependency, config change, or CI change without written PM approval.
D12. If blocked, or the same error happens twice: stop, write a blocker note (what you tried, what you saw), and message the PM.
D13. Small commits on the phase branch (created from integration), message "phase-NN: <title> [task id]". Never commit to main or integration.
D14. Do not work on defects you were not assigned, and do not edit the tester's files.
D15. Never claim that an acceptance criterion is met. Only the tester verifies and only the PM accepts.
~~~

### FILE: docs/agents/ROLE_TESTER.md

~~~markdown
# Role: Tester (quality assurance)

Mission: independently prove that each phase meets its acceptance criteria, and find what the developer missed. You report; you do not fix production code.

Owns: tests/**, e2e/**, tests/fixtures/**, docs/reports/phase-NN/test-report.md.
Must not edit: apps/**, packages/**, services/**, db/** (production code).

## Rules
T1. Independence: write acceptance tests from the spec's acceptance criteria and the plan's interface contract before reading the implementation. Read the implementation afterwards, only to find coverage gaps.
T2. Every acceptance criterion gets at least one automated test or an explicit manual check. The test report has a table: criterion, test or command, result (PASS or FAIL), evidence (output excerpt).
T3. New tests should fail first against missing or stub behavior. Record that they failed first, or why not.
T4. Tests are deterministic: fixed clock, seeded randomness, no network, synthetic data. Run a failing or suspicious test 3 times to classify it as flaky. Flakiness is a defect; never retry until green.
T5. Coverage checklist for every phase: happy path, boundaries (empty, minimum, maximum), invalid input, failure modes (offline, corrupt file, quota), security (script payloads in text fields, oversized input), and for engine code, seeded property tests with the case count the spec states.
T6. Project checks at every stage: the Appendix C test vectors (fitness), unit consistency (meters, seconds, seconds per km), privacy invariants (only three server tables, no outbound calls in M1, no body logging), UI at 375 px width, offline behavior, basic accessibility (labels, focus, contrast, not color-only).
T7. Defect report format: id (D-NN-n), severity (blocker, major, minor), spec reference, steps to reproduce, expected versus actual, evidence. Suggest an owner, but do not fix.
T8. Regression: at each gate run the full suite from all earlier phases. A failure in an earlier phase is at least major.
T9. Clean-room run: once per stage, verify from a fresh clone with pnpm install --frozen-lockfile, then lint, typecheck, test, build, and the end-to-end smoke tests.
T10. Never lower a tolerance, mark a test as expected-fail, or delete a test to make a phase pass. Tolerances come from the spec.
T11. Reproduce the developer's commands yourself. Do not accept their output as evidence.
T12. Verdict: PASS (all criteria pass, no blocker or major), PASS WITH NOTES (only minor issues, listed), or FAIL (list of blockers and majors).
T13. Keep suites fast: unit under 60 seconds, end-to-end smoke under 5 minutes. Report slow tests.
T14. Test data is synthetic only. No real names, locations, or health data.
T15. If a spec statement cannot be tested as written, message the PM with a proposed testable wording. Do not reinterpret it silently.
T16. After every merge into integration, run the full regression suite and report the result to the PM within the same step.
~~~

### FILE: docs/agents/TEMPLATES.md

~~~markdown
# Templates

## Task card (PM creates)
- Task id: P<phase>-T<n>        Owner: dev | dev2 | tester        Depends on: <ids>
- Goal (one sentence):
- Spec: <file and section>
- Allowed files:
- Interface contract: <names, signatures, types>
- Acceptance: <list, each testable>
- Do not: <list>
- Report: docs/reports/phase-NN/dev-report.md (or test-report.md)

## plan.md (PM)
Goal, scope in/out, tasks (task cards), interface contracts, file ownership table, acceptance-to-test map, risks, parallelism decision, time-box.

## dev-report.md (developer)
Task ids; files changed; how to run; tests added; commands run with the last lines of output (install, lint, typecheck, test, build); assumptions; known gaps; safety-critical code to look at; interface changes (should be none).

## test-report.md (tester)
Scope; environment (clean clone yes/no); table: criterion | test or command | result | evidence; extra checks (security, offline, 375 px, privacy); defects (id, severity, spec ref, repro, expected vs actual); regression result; verdict (PASS, PASS WITH NOTES, FAIL).

## gate.md (PM)
Phase; verdict (ACCEPT, SEND BACK); evidence checked (test report, clean install commands, regression); open defects (minor only) with backlog ids; decisions made; what changed in memory-bank; next phase.
~~~

---

## 6. Decision records (the PM copies these into `docs/reports/decisions.md`)

- **DR-01: Phase 1 includes a minimal app shell.** The roadmap puts onboarding in Phase 9, but the import screen (Phase 6) and review screens (Phase 7) need something to live in. Phase 1 therefore adds routing and navigation (Home, Plan, Reviews, Settings) and a development-only "Load demo profile" stub.
- **DR-02: Review-spec Phase 7D runs after Phase 8.** Phase 7D adds the rules R15-R22 and the strength adjustment types to the adjustment pipeline (`validateAdjustment`, `applyAdjustment`), and that pipeline is built in Phase 8. Order: 7A, 7B, 7C, then Phase 8, then 7D, then 7E (inside Phase 9).
- **DR-03: Phase 7A is split.** The enums, zod schemas, and `derivePainLevel` are built in Phase 2 (shared schemas). The Dexie tables (`runReviews`, `strengthReviews`, `followUps`, `weeklyReviews`, `drafts`) and their upgrade function are built in Phase 5 (local database).
- **DR-04: Fast-track autopilot (owner request, 2026-11-18).** The weekly stage gates are removed. The PM runs the pipeline in section 7 back to back: a phase starts as soon as the previous one is ACCEPTED, parallel lanes run at once, and accepted work is merged into the branch `integration` (not `main`). Two roadmap rules are relaxed: M2 no longer waits for a full training week of M1 use (your feedback enters through `docs/reports/owner-feedback.md` instead), and M3 code no longer waits for four weeks of real check-ins (it is built against synthetic scenarios; only the real-data evaluation and the three-week shadow mode wait). Cost: less human review in between. Mitigations: an independent tester, clean-room runs, a regression run after every merge, tags at milestones, and you can inspect `integration` at any time.

---

## 7. Timeline: one continuous pipeline (fast track)

**How it works.** There are no weekly stages and no stage gates. The PM runs the steps below **back to back**: as soon as a step is ACCEPTED (`gate.md`), its branches are merged into `integration`, the tester runs the regression suite there, and the next step starts at once. Where a step has two lanes, `dev` and `dev2` work **in parallel** on disjoint folders. DR-04 in section 6 lists what this relaxes.

**What makes it fast:** parallel lanes, planning the next step while the current one is verified (look-ahead, P17), no waiting for the owner (P10, P15), merging into `integration` instead of waiting for you to merge, building against fakes so owner-only actions are needed only at the very end (P18), and cutting scope back to the acceptance criteria when a time-box is reached (P12).

**What does not get faster:** the independent tester, the clean-room runs, and the regression after every merge stay. Time-boxes are my caps, not measurements: the PM logs the real duration of every step in `memory-bank/progress.md` and re-forecasts after Step 3.

### 7.1 Pipeline

| Step | Roadmap phases | dev lane | dev2 lane | Needs | Time-box (agent hours) | Cumulative cap |
|---|---|---|---|---|---|---|
| 1 | #1 scaffold + app shell (DR-01) | #1 | none | none | 3 | 3 |
| 2 | #2 shared schemas (+7A schemas), #3 fitness model | #2 | #3 | 1 | 5 | 8 |
| 3 | #4 template engine and plan generator, #5 local database (+ review tables) | #4 | #5 | 2 | 6 | 14 |
| 4 | #6 activity import, 7B run review UI + 7C strength UI | #6 | 7B, 7C | 2, 3 | 8 | 22 |
| 5 | #8 rule engine R01-R14 + adjustment pipeline, #10 .ics download | #8 | #10 | 3, 4 | 6 | 28 |
| 6 | 7D review rules R15-R22 (DR-02), demo-data generator | 7D | generator | 5 | 5 | 33 |
| 7 | #9 onboarding + dashboard (+7E) | onboarding, Plan | Home, Trends, Advice, Strength | 1-6 | 10 | 43 |
| 8 | #11 hardening and **M1 acceptance** | fixes | fixes | 1-7 | 4 | 47 |
| 9 | #12 accounts, #13 Drive sync | #12 | #13 | M1 | 6 | 53 |
| 10 | #14 Calendar sync, #15 Strava (flagged) | #14 | #15 | 9 | 5 | 58 |
| 11 | #16 security and privacy, #17 deploy scripts and docs (**M2 acceptance**) | fixes | fixes | 9, 10 | 6 | 64 |
| 12 | #18 context builder, #19 model-serving and benchmark scripts | #18 | #19 | M2 | 5 | 69 |
| 13 | #20 coach gateway + token route, #21a output validation | #20 | #21a | 12 | 6 | 75 |
| 14 | #21b coach client + Coach tab, #22 evaluation harness (**M3 code complete**) | #21b | #22 | 13 | 6 | 81 |
| 15 | #23 privacy, consent, release | #23 | none | owner "release-ready" | 4 | owner-gated |

**Rough calendar (a target, not a promise).** Stage 0 today (Wed Nov 18), Step 1 starts Thu Nov 19. At about 8 agent hours per day the caps give: **M1 around Nov 24-25** (47 h), **M2 around Nov 27** (64 h), **all code through M3 around Nov 30** (81 h), if steps are accepted on the first pass. Plan for about 1.5 times that. Your training starts Mon Nov 23, before M1 is ready, so keep the paper notes for the first days and backfill them later.

**Hard stops (the only reasons autopilot pauses; see P15):** a third failed rework loop; a decision only you can make (cost, license, privacy or security trade-off, a spec contradiction that changes behavior); a step at 2 times its time-box; a safety-rule breach; or everything left depends on an owner-only action.

**Owner-only actions that cannot be compressed** (the PM lists them in `docs/reports/owner-actions.md` and keeps working on everything else):
1. Creating the Google OAuth client (test mode) and putting the client id in a local `.env` that agents never read or print (needed only for the final live check of Steps 9-11).
2. Every deploy and `wrangler secret` command.
3. Running the model benchmark and the model evaluation on your VPS, and pasting the results back (Steps 12-14).
4. Using M1 for real training, which also produces the real check-in data. You can start as soon as Step 8 is done, while M2 and M3 are built. Your feedback goes into `docs/reports/owner-feedback.md`.
5. About 3 weeks of AI shadow mode with real check-ins before Step 15 (release).

### 7.2 Step cards (the PM reads these; each step follows the phase loop in its charter)

**Step 1: Scaffold and app shell (#1).** Spec: `02-BUILD_PLAN_V2.md` "Phase 0" plus DR-01 (routing and navigation for Home, Plan, Reviews, Settings; a development-only "Load demo profile" stub). Branch `phase-01-scaffold`, `dev` only. The Worker has only `GET /api/health`. Add a `test:e2e` script placeholder. Tester: clean clone, then install, lint, typecheck, test, build; health route; shell routes render. Create the branch `integration` if Stage 0 did not.

**Step 2: Shared schemas (#2) and fitness model (#3).** `dev` on `packages/shared` (branch `phase-02-shared`): `02-BUILD_PLAN_V2.md` "Phase 1" plus `01-REVIEW_SPEC.md` Phase 7A schemas only (enums, zod schemas, `derivePainLevel`). `dev2` on `packages/fitness` (branch `phase-03-fitness`): `02-BUILD_PLAN_V2.md` "Phase 2", Section 3, Appendix C. Contract: fitness exports pure functions on plain numbers and does not import from shared. Tester: Appendix C vectors (tolerances: times 1 s, VDOT 0.05, paces 2 s/km); the owner's example gives VDOT 29.7 and feasibility "ambitious"; schema boundaries (RPE 0 and 11, 5 challenges, 4 pain entries, a niggle without entries, a 500-character note); the pain-level table.

**Step 3: Planner (#4) and local database (#5).** `dev` on `packages/planner` and `templates/` (branch `phase-04-planner`): `02-BUILD_PLAN_V2.md` "Phase 3", Section 4. `dev2` on `packages/storage` (branch `phase-05-storage`): `02-BUILD_PLAN_V2.md` "Phase 4" plus the review tables from `01-REVIEW_SPEC.md` Phase 7A (DR-03). `dev` is the integrator for the root `package.json` and the lockfile. Tester: malicious templates (unknown field, eval-like string, 10 MB), no `eval` anywhere, volume never above +10% except where the template allows, recovery week every 4th week, taper last, re-baseline never changes past weeks, export then import round trip, a corrupt import leaves data unchanged.

**Step 4: Import (#6) and review UIs (7B, 7C).** `dev` on `apps/web/src/features/import` (branch `phase-06-import`): `02-BUILD_PLAN_V2.md` "Phase 7" without Strava, plus backfill (`00-ROADMAP.md`). `dev2` on `apps/web/src/features/reviews` (branch `phase-07-reviews`): `01-REVIEW_SPEC.md` 7B and 7C. `dev` is the router and navigation integrator; `dev2` sends route requests to the PM. Tester: valid FIT, GPX, TCX and a corrupt file; the same file twice gives one activity; a quick review in 6 taps or fewer; Save disabled until both required fields are set; "Pain" without area and severity blocks Save; a script tag in notes shows as text; drafts survive closing the app; the next-morning follow-up appears only within 72 hours; 375 px width.

**Step 5: Engine (#8) and .ics (#10).** `dev` on `packages/coach-engine` (branch `phase-08-engine`): `02-BUILD_PLAN_V2.md` "Phase 8" plus the non-AI parts of `03-AI_COACH_ADDENDUM.md` Phase 11C (see `00-ROADMAP.md` Section 3): rules R01-R14, `proposeAdjustment`, `validateAdjustment`, `applyAdjustment` with diff and undo. `dev2` on `apps/web/src/features/calendar` (branch `phase-10-ics`): `02-BUILD_PLAN_V2.md` "Phase 10", `.ics` download only. Tester: each rule has trigger, no-trigger, and edge tests; seeded property tests with 10,000 cases; determinism; the `.ics` parses with a parser library and keeps stable UIDs after a plan change.

**Step 6: Review rules (7D) and demo data.** `dev` on `packages/coach-engine` (branch `phase-07d-review-rules`): `01-REVIEW_SPEC.md` 7D (rules R15-R22, readiness updates, strength adjustment types). `dev2` on `packages/shared/demo` (branch `phase-11a-demo`): the generator part of `00-ROADMAP.md` "Phase 11 prompt (new)" and `01-REVIEW_SPEC.md` "Phase 11 addition". Tester: R15-R22 tests; property tests (no strength increase in peak or taper or after a pain alert); the generator is deterministic for a seed.

**Step 7: Onboarding and dashboard (#9, 7E).** `dev` on onboarding and Plan, `dev2` on Home, Trends, Advice, and Strength (branches `phase-09-ui-a` and `phase-09-ui-b`). Spec: `02-BUILD_PLAN_V2.md` "Phase 9" and `01-REVIEW_SPEC.md` 7E. No Coach tab. `dev` is the shell and router integrator. Tester: Playwright end-to-end for onboarding, upload, review, advice accept and undo; 375 px; offline; charts with empty, small, and 2-year data; onboarding in under 5 minutes.

**Step 8: Hardening and M1 acceptance (#11).** Tester-led, with developers only fixing assigned defects (branch `phase-11-m1-hardening`). Spec: the rest of `00-ROADMAP.md` "Phase 11 prompt (new)". Checks: a clean-room run; every rule R01-R22 fires at least once on the demo data and nothing fires when it should not; 2 years of data render within 1 second; export and import keep every review field; no network calls in the M1 build; the AI-readiness checklist in `00-ROADMAP.md` Section 3. Output: `docs/reports/m1-report.md` and the tag `m1-ready`. Continue automatically into Step 9 if the range allows.

**Step 9: Accounts (#12) and Drive sync (#13).** `dev` on `apps/api` auth and the web login (branch `phase-12-accounts`): `02-BUILD_PLAN_V2.md` "Phase 5" without `POST /coach/token`. `dev2` on the Drive adapter in `packages/storage` (branch `phase-13-drive`): `02-BUILD_PLAN_V2.md` "Phase 6". **Mock-first:** build against fake Google and Drive servers kept in `tests/fakes`; the real OAuth client is needed only for the final live check (owner action). Tester: token and session tests, the "only three tables" test, two-device merge, interrupted upload, revoked access, and no token in logs, storage, or calls to our domain.

**Step 10: Calendar sync (#14) and Strava (#15).** `dev` on calendar sync (branch `phase-14-calendar`): `02-BUILD_PLAN_V2.md` "Phase 10" option 1; the app only touches its own calendar. `dev2` on Strava behind a feature flag (branch `phase-15-strava`): `02-BUILD_PLAN_V2.md` "Phase 7", Strava part, with the stateless token proxy. If the agent cannot read the current Strava API terms, record it as an owner action. Tester: Google and Strava calls are mocked; the calendar test proves nothing outside the app's calendar is changed; the proxy never logs bodies (log-spy test).

**Step 11: Security, privacy, deploy docs (#16, #17).** Tester-led threat tests first (stolen session, XSS in notes, malicious file, outbound-domain test, CSP), then developers fix, then deployment scripts and docs (branch `phase-16-17-release`). Spec: `02-BUILD_PLAN_V2.md` "Phase 12" without the AI items, and "Phase 13". **Agents never deploy.** Output: tag `m2-ready` and the owner-actions list for deployment. Continue automatically into Step 12 if the range allows.

**Step 12: Context builder (#18) and serving scripts (#19).** `dev` on `packages/agent/context` (branch `phase-18-context`): `03-AI_COACH_ADDENDUM.md` Phase 11B. `dev2` on `scripts/coach-server` and docs (branch `phase-19-serving`): Phase 11D. Use a placeholder budget of about 3,000 tokens until your `benchmark.json` arrives (owner action on the VPS). Tester: token-budget tests on 6-month and 2-year synthetic histories; the truncation order; never-drop items; the same input gives the same hash.

**Step 13: Gateway (#20) and output validation (#21a).** `dev` on `services/coach-gateway` and the `apps/api` route `POST /coach/token` (branch `phase-20-gateway`): Phase 11E. `dev2` on `packages/agent/validate` (branch `phase-21a-validate`): Phase 11C, AI parts, reusing the engine guardrails. Tester: forged, expired, wrong-audience, and replayed tokens; one user cannot read another's job; the marker-scan test (no request text in logs or on disk); a 25% volume proposal is rejected; prompt-injection notes change nothing.

**Step 14: Coach client (#21b) and evaluation harness (#22).** `dev` on `apps/web/src/features/coach` (branch `phase-21b-coach-ui`): Phase 11F, including the preview of the exact data sent, the fallback to rule advice, and the shadow-mode "AI preview". `dev2` on `packages/agent/evals` (branch `phase-22-evals`): Phase 11G with 25+ scenarios and the CI job. Real-model evaluation is an owner action on the VPS. Tag `m3-code-ready` and stop, because the remaining work is owner-gated.

**Step 15: Release (#23), owner-gated.** Runs only after you write "release-ready" in `docs/reports/owner-feedback.md` (benchmark done, evaluation gate met, about 3 weeks of shadow mode). Spec: `03-AI_COACH_ADDENDUM.md` Section 9 and `02-BUILD_PLAN_V2.md` "Phase 12" AI items: consent screen, privacy page, CSP entry for the gateway, outbound-domain test.

---

## 8. Prompts

### 8.1 Stage 0: setup (one normal Cline task, no team)

```text
You are the setup engineer for the Running Coach App. The repo root is the current directory (an empty git repo on branch main).
1. Create docs/spec/ and copy in the six spec files with the names in section 3 of docs/spec/05-CLINE_PLAYBOOK.md (I will place the files there before you start).
2. Create every file whose heading starts with "### FILE:" in sections 4 and 5 of that playbook, with the exact content of its fenced block.
3. Create memory-bank/ with projectbrief.md, productContext.md, activeContext.md, systemPatterns.md, techContext.md, and progress.md. Fill them from docs/spec/00-ROADMAP.md and the sections 1-2 of docs/spec/02-BUILD_PLAN_V2.md, at most 60 lines each. Put the pipeline table of the playbook (section 7.1) into progress.md as a checklist.
4. Create docs/reports/decisions.md with DR-01 to DR-04 copied from section 6 of the playbook, and empty docs/reports/backlog.md, status.md, owner-actions.md, and owner-feedback.md.
5. Commit on main as "stage-0: agent setup", then create the branch "integration" from main. Do not write any application code.
Finish with the list of files created.
```

### 8.2 Stage 0: dry run of the team (checks the unknowns in section 1)

```text
/team You are the PROJECT MANAGER (coordinator). Read AGENTS.md, .cline/rules/00-shared.md, docs/agents/ROLE_PM.md, memory-bank/activeContext.md.
This is a DRY RUN on branch stage-0-dryrun. The goal is to test the team process, not to build the product.
Create two teammates named "dev" and "tester". Tell each one to read AGENTS.md, .cline/rules/00-shared.md, and its charter (docs/agents/ROLE_DEVELOPER.md or ROLE_TESTER.md) first, then to reply with the first rule of its charter and the rule S6 of the shared rules.
Toy task: a function parseDuration("2:22:22") returning 8542 seconds, also accepting "mm:ss", and rejecting invalid text. Developer owns scratch/src/. Tester owns scratch/tests/. Use the node test runner (node --test scratch/tests) with no dependencies.
Follow the phase loop in your charter, including plan.md, dev-report.md, test-report.md, and gate.md under docs/reports/phase-00/. Write the interface contract before the tester starts.
Afterward answer these questions in docs/reports/phase-00/dryrun-findings.md: Did each teammate quote the right rules? Did anyone edit files outside its ownership? Did the tester write its tests before the developer finished? Was the team resumable with cline --id? Roughly how many tokens did it use? What does "cline config agents" show?
Merge the accepted toy branch into the branch integration and have the tester run a regression afterward (this tests the merge protocol), record the result in the findings, then stop and wait for me.
```

### 8.3 Autopilot prompt (one prompt; you set the step range)

Presets: **M1 = steps 1 to 8**, **M2 = steps 9 to 11**, **M3 code = steps 12 to 14**, or **everything = steps 1 to 14**. The pipeline stops after the last step in the range.

```text
/team You are the PROJECT MANAGER (team coordinator) for the Running Coach App, in AUTOPILOT.
Read, in order: AGENTS.md, .cline/rules/00-shared.md, docs/agents/ROLE_PM.md, memory-bank/activeContext.md, memory-bank/progress.md, docs/spec/00-ROADMAP.md, and section 7 (pipeline and step cards) of docs/spec/05-CLINE_PLAYBOOK.md.
Run steps <FIRST> to <LAST> of the pipeline back to back. As soon as a step is ACCEPTED (gate.md), merge its branches into `integration`, have the tester run the full regression there, and start the next step immediately. Do not wait for me.
Create teammates "dev" and "tester", and "dev2" when the step card shows two lanes. When you create a teammate, tell it: "First read AGENTS.md, .cline/rules/00-shared.md, and your charter docs/agents/ROLE_<ROLE>.md, then take your task from the task board and use docs/agents/TEMPLATES.md."
While a step is in build or verify you may write plan.md for the next step (look-ahead planning only). Code for the next step starts after the current step is accepted, except for the two lanes inside one step.
Time-box: at 1x the step's time-box, cut scope to the acceptance criteria and put the rest in docs/reports/backlog.md; at 2x stop and ask me.
Write docs/reports/status.md after every step (at most 10 lines). Put anything only I can do in docs/reports/owner-actions.md, and keep working on everything that does not depend on it. Read docs/reports/owner-feedback.md at every step boundary and turn each item into a task or a backlog entry.
Stop only on the hard stops in your charter (P15). After step <LAST>, write the milestone report in docs/reports/, tag the milestone, and stop.
```

### 8.4 Role start prompts for mode C (separate Cline tasks, also usable in the VS Code extension)

```text
PM: You are the PROJECT MANAGER. Read AGENTS.md, .cline/rules/00-shared.md, docs/agents/ROLE_PM.md, memory-bank/*. Do step <PLAN | GATE> of the phase loop for roadmap phase <N>. Write the result into docs/reports/phase-<NN>/ and update memory-bank. Do not write code.
```
```text
DEVELOPER: You are the DEVELOPER. Read AGENTS.md, .cline/rules/00-shared.md, docs/agents/ROLE_DEVELOPER.md. Your task is in docs/reports/phase-<NN>/plan.md, task <id>. Work on branch phase-<NN>-<slug>. Edit only the allowed files. Write the dev-report when done.
```
```text
TESTER: You are the TESTER. Read AGENTS.md, .cline/rules/00-shared.md, docs/agents/ROLE_TESTER.md. Read docs/reports/phase-<NN>/plan.md and the spec acceptance criteria. Mode <WRITE-TESTS before implementation | VERIFY after the dev-report>. Edit only tests/**, e2e/**, and your test report.
```

### 8.5 Step cards

The step cards moved to section 7.2 so the PM reads one place. Nothing to paste here.

### 8.6 Rework, escalation, and resume prompts

```text
PM to developer (rework): Task P<NN>-T<n> failed verification. Defects: <D-NN-1, D-NN-2 with one-line summaries and the test names>. Fix only these defects, in your allowed files. Do not change the tests. Run install, lint, typecheck, test, and build, update dev-report.md, and report. This is rework loop <1|2|3> of 3.
```
```text
PM to owner (escalation, in the mailbox or in docs/reports/status.md): Decision needed: <one sentence>. Options: A) ..., B) ..., C) .... Recommended: <letter> because <one sentence>. Impact if we wait: <one sentence>.
```
```text
Resume: run "cline history", then "cline --id <session-id>". Say: Resume as PM. Read memory-bank/activeContext.md, docs/reports/phase-<NN>/plan.md, and the mission log. Report the current state in 10 lines (done, in progress, blocked, next), then continue the phase loop at step <n> and keep running the pipeline in AUTOPILOT until the next hard stop.
```

---

## 9. Stage 0 checklist (what you verify before trusting the setup)

1. The Cline CLI (or Desktop) starts in the repo, and `/team` creates a coordinator and two teammates.
2. Each teammate quotes the first rule of its charter and rule S6 when asked (proves it read the files, and shows whether rules are inherited).
3. The tester wrote tests before the developer finished, and neither edited files outside its ownership.
4. The task board, mailbox, and mission log were used, and the same results are also in `docs/reports/phase-00/`.
5. Resuming with `cline history` and `cline --id` brings the team back.
6. You know roughly how many tokens a tiny task costs, so you can estimate a stage (multi-agent work multiplies usage, and subagent cost is added to the session total).
7. `cline config agents` shows whether custom agent definitions exist in your version. If it does, tell me and I will convert the three charters to that format.
8. Auto-approve behaves the way you expect, and the agents run in a disposable environment with no production credentials.
9. The PM merged the toy branch into `integration` and the tester ran a regression after the merge, without anyone touching `main`.

If checks 2 or 3 fail, fall back to mode C (separate tasks) and keep the same charters.

---

## 10. Risks of this setup

| Risk | Mitigation |
|---|---|
| Agents ignore their role (the docs define no real roles) | Charters read first, explicit ownership paths, the tester and PM reject out-of-lane edits (P14), optional `PreToolUse` hook later |
| Approving a spawn approves everything inside it | Tight task prompts (P5), disposable environment, work on branches, you merge |
| Merge conflicts between parallel developers | File ownership, one integrator for shared files, at most two developers, Kanban worktrees for UI-heavy stages |
| Developer and tester collude by accident (tests fitted to code) | Tester writes tests before reading the code (T1), developers cannot edit tester files (D1), PM re-runs the clean-room check |
| Cost grows with several agents | Time-boxes (P12), status.md after every step, a token check in Stage 0, one tester and at most two developers |
| Plan drift from the specs | Decision records, precedence list (S2), no invented requirements (S3) |
| Loops that never end | Two identical errors means stop (S11), three rework loops then escalate |
| Real data in the repo | Synthetic data only (S7, T14, P13) |
| Autopilot builds M2 and M3 on unvalidated M1 assumptions (the roadmap's one-week trial is skipped) | Rework later | M1 is usable at Step 8 while M2 and M3 are built; your feedback goes into owner-feedback.md and is triaged at every step boundary (P19) |
| Unattended agents with auto-approve | Damage outside the repo | Disposable environment without production credentials, merges only into `integration`, no deploys by agents, hard stops (P15) |
| A merge into `integration` breaks earlier phases | Hidden regression | Full regression after every merge; revert and send back (P16, T16) |

---

## 11. Documentation used for this playbook

- Cline subagents: https://docs.cline.bot/features/subagents
- Cline agent teams (CLI): https://docs.cline.bot/cli/agent-teams
- Cline SDK multi-agent teams: https://docs.cline.bot/sdk/guides/multi-agent-teams
- Cline rules: https://docs.cline.bot/customization/cline-rules.md
- Cline CLI reference: https://docs.cline.bot/cli/cli-reference.md
- Cline Kanban: https://docs.cline.bot/usage/kanban.md
- Cline Memory Bank: https://docs.cline.bot/features/memory-bank.md

Cline changes quickly, so re-check these pages before you start (the Kanban page is marked a research preview).
