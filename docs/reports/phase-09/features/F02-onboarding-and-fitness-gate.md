# F02 Gate

- Result: **ACCEPT**
- Rework loop: **0** (none used)
- Evidence checked: card `features/F02-onboarding-and-fitness.md` (REQ-F02-1…13, AC-F02-1…13),
  `F02-onboarding-and-fitness-dev-report.md`, `F02-onboarding-and-fitness-test-report.md`
  (QA **PASS**, **0 production defects**, 0 open defects), `plan.md`, `state.md`, `status.md`,
  `backlog.md`, **DR-107 … DR-114**.
- Open defects: **0**; no rework consumed.
- Next: **F03 — Home + Advice tab + engine integration**. Commit of F02 **AUTHORIZED** → `B-09-08`.
  PM rulings recorded as **DR-115**. Backlog: **`B-09-09`** opened.

## Evidence summary (from the QA report, not re-run by PM)

- **AC-F02-1 … AC-F02-13 all PASS**: 6-step wizard in order (text step indicator, Back/Next, remount
  resume from saved records); steps 1-3 validated with `goalSchema` / `fitnessProfileSchema`, saved to
  `profile`, blank required fields, `runsPerWeek` derived; step 4 read-only feasibility equal to the
  `feasibility()` oracle (VDOT, predicted times, easy range, goal VDOT, needed rate, word+icon label,
  B-goal table, every warning); step 5 built-in `marathon-2day-v1` via the byte-identical in-root copy
  + `parseTemplate`, JSON upload with 1 MB pre-read limit, preview and every `TemplateIssue`
  (`path`, `message`), invalid/hostile/oversized writes nothing; step 6 calendar + week list equal
  `generatePlan()`, warnings, one `plans` record on `Save plan`, deterministic regeneration; steps 7-9
  absent with the single static note, no AI control/URL/network; labelled "Load example profile
  (demo)" Appendix A values saved as normal records; Fitness screen edit/save, re-baseline preview
  equal to `rebaselinePlan` + `diffPlans`, Apply writes one new version, Cancel writes nothing, race
  date never moved, empty states; no package calculation re-implemented, no `Date.now()` /
  `Math.random()` / bare `new Date()`; malformed stored records ignored, XSS payloads render as text.
- Interaction budget: **≤ 60 interactions from a blank start**, pinned in the test name.
- Suites: F02 Vitest **49/49** (9 files, cap 50) ×2; F02 `node --test` pins **11/11** (1 file, cap 15)
  ×2; F01 re-pin **50/50 ×2** + F01 pins **19/19 ×2**; affected phase/root guards **510/510** (30 files).
- Root: `install --frozen-lockfile` 0 · `lint` 0 · `typecheck` **8** `Done` · `pnpm test`
  **150 files / 2839 tests** under `NODE_ENV` unset **and** `production` · `format:check` 0 ·
  `build` 0 (329 modules; precache 8 entries / **1113.55 KiB** — record only, no byte pin).
- Scope held: `apps/web/src/onboarding/**`, `apps/web/src/fitness/**`,
  `apps/web/src/routes/{OnboardingPage,FitnessPage,pages.test}.tsx`, `apps/web/src/ui/translation.ts`
  (+ its colocated test), the 12 QA-owned F02 test files, 9 QA-owned pre-authorized pin re-pins, and
  the two reports. No `packages/**`, `apps/api/**`, `db/**`, `templates/**`, `README.md`, config,
  manifest or lockfile change; no new external dependency; no AI; no Playwright; no assertion lowered.

## Rulings

| Note | Ruling |
|---|---|
| **`@coach/planner` has no `exports` map** — F02 imports the planner barrel through the relative bridge `../../../../packages/planner/src/index` plus one type-only `@coach/planner` under `@ts-expect-error` | **ACCEPT AS-IS, workspace gap → `B-09-09`, PM card gap recorded.** DR-108 A required `@coach/planner` imports in `apps/web` and the F02 card forbade `packages/**`, but no PM document checked that the planner manifest carries an `exports` key (`shared`, `fitness`, `coach-engine` all do; the Phase 04 F01 manifest pin forbids adding fields there). The bridge is one barrel file, no new dependency, no package manifest change, no test fails (root 2839 ×2 green). Owner: a later **packages/planner manifest card** adding `"exports": { ".": "./src/index.ts" }` and deleting the bridge; `B-09-09`. `@coach/coach-engine` **does** declare `exports` (checked at this gate) — F03 needs no bridge. |
| QA fixture `node:fs`/`node:path` under jsdom (dev-reported red) | **ACCEPT AS-IS** — QA-owned harness bug, fixed in `f02-fixtures.ts` via the canonical template `?raw` import; 49/49 with no assertion changed. Not production, no rework. |
| Dev-reported `format:check` red on 12 QA-owned F02 files | **CLOSED** by QA's formatting fix; root `format:check` 0. |
| `tests/phase-09/f01-app-foundation/**` (3 files) and `tests/phase-06/f01-activity-write-path/f01-source-scan.test.mjs` in QA's 9 re-pinned files are outside DR-111 C's named list | **ACCEPT AS-IS, PM enumeration gap recorded.** Same class as DR-114: route/stub-line removal, exact translation-group and barrel-import sets, `apps/web/src` + `globalThis.crypto` inventories with the new `onboarding/store.ts` entry; QA-owned, exact/stricter, nothing removed or widened, no `tests/f07/**`, `tests/f02/**`, `packages/**` guard or privacy/no-network/no-AI assertion touched. DR-111 C stays read as **the class of pin**; the DR-111 B phase-end pass audits them. |
| Build baseline **994.20 → 1113.55 KiB** (precache 8 entries) | **ACCEPT** — record only, no byte pin; DR-111 B phase-end pass owns the record. |
| Resume from saved records: goal/profile/plan in `profile` + `plans` only, an unsaved step 5 resumes at step 4 (templates never stored) | **ACCEPT AS-IS** — recorded consequence of DR-110 B; no new collection, no migration. |

**No REQ, AC, interface, cap or threshold moved.**

## Backlog

- **`B-09-08`** opened and closed on the gate commit (F02 commit authorization, below).
- **`B-09-09`** opened — `@coach/planner` manifest `exports` gap + remove the relative barrel bridge
  in `apps/web` (owner: a later `packages/planner` manifest card; non-blocking).
- Open and unchanged: `B-09-01` … `B-09-05` (`B-09-03` onboarding hard-reload/browser check stays with
  `B-09-05`), `B-09-06` (F01 commit), `B-02-05` (AI-provider half), `B-08-06`, `B-08-09`, `B-08-14`.
  Nothing reopens.

## Commit authorization (`B-09-08`)

F02 is uncommitted at gate time. On this ACCEPT the orchestrator commits
`phase-09: onboarding wizard, fitness screen, demo profile [F02]` with **explicit paths only — never
`git add -A`**, keeping `.commandcode/taste/taste.md`, `.openidea/`, `docs/reports/phase-09/time-log.md`
(PM-owned) and `apps/web/dist` (gitignored) out: `apps/web/src/onboarding/**`,
`apps/web/src/fitness/**`, `apps/web/src/routes/{OnboardingPage.tsx,FitnessPage.tsx,pages.test.tsx}`,
`apps/web/src/ui/{translation.ts,translation.test.ts}`, `tests/phase-09/f02-onboarding-and-fitness/**`,
the **9 re-pinned `tests/**` pin files**, the F02 reports
(`F02-onboarding-and-fitness{-dev-report,-test-report,-gate}.md`), `docs/reports/phase-09/state.md`
and the PM doc updates (`docs/reports/{decisions.md,status.md,backlog.md}`,
`memory-bank/{activeContext.md,progress.md}`). The F01 commit (`B-09-06`) runs first if not yet landed.

## Scope of this gate

Documentation only: PM made no code, test, config or git write. Nothing merged, no tag, no deploy or
secret command, no `OWNER_APPROVED.md`. Phase 09 stays **`in_progress`**, **F02 of four accepted**,
now **F03 of four**, rework loop 0, not blocked, no escalation open (`OA-12` still open for the owner).
