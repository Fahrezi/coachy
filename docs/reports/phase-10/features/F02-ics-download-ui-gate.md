# F02 Gate

- Result: **ACCEPT**
- Rework loop: **0** (none used)
- Evidence checked: card `features/F02-ics-download-ui.md` (REQ-F02-1…9, AC-F02-1…10),
  `F02-ics-download-ui-dev-report.md`, `F02-ics-download-ui-test-report.md` (QA **PASS**,
  **0 production defects**, **42/42 acceptance tests**), `plan.md`, `state.md`, `status.md`,
  `backlog.md`, **DR-120 … DR-125**.
- Open defects: **0**; no rework consumed.
- Next: **commit F02 (`B-10-03`)**, then the **one DR-123 B phase-end pass (`B-10-04`)** —
  cross-phase re-pin consolidation, one fresh clone, one full Phase 01–10 regression, phase
  report + gate → stop for owner.
- PM rulings recorded as **DR-126**. **All features accepted (F01, F02 — 2 of 2).**

## Evidence summary (from the QA report, not re-run by PM)

- **AC-F02-1 … AC-F02-10 all PASS.** One `IcsDownloadButton` mounted on `/plan` (ready state with
  a non-null plan only) and in the new Calendar `<h2>` section on `/settings` (between Export and
  Import); accessible name from `calendar.button`; click produces a `text/calendar;charset=utf-8`
  Blob whose text equals the `buildPlanIcs` oracle, filename `running-coach-plan.ics`, saved text
  in `role="status"`; stored `UserSettings.timezone` / `defaultSessionTimes` used, fallbacks
  `services.timeZone` + 05:30/05:00/18:00; no plan → disabled + `calendar.noPlan`; read failure,
  `RangeError` and absent `URL.createObjectURL` → translated error + Retry, no raw error, no file,
  no `console`; no network (`/api/health` stays the only fetch site, no Google/OAuth/scope);
  no new route, 7-link nav unchanged, `/plan` one `h1` + no `<a>` in the idle shell + DR-118 `<p>`
  shape, `/settings` one `h1` with every existing section; 375 px / `min-h-11` / keyboard /
  `aria-describedby` / `role="status"` / `dark:`; offline read-only adapter, no storage write;
  `apps/web` deps unchanged, `calendar/**` the only new source dir, 8 additive `calendar.*`
  translation keys, no `dangerouslySetInnerHTML`/`innerHTML`.
- Suites: F02 Vitest **42/42 ×2** (5 files, cap 50); F02 `node --test` guards **23/23 ×2**
  (3 files, cap 15) zero `not ok`; Phase 09 runner **190/190**; Phase 02 **2372/2372**;
  Phase 06 **142/142**; Phase 07 **184/184**; `tests/f01` **79/79**; `tests/f03`+`tests/f04`
  **212/212**; phase-02 manifest guard **13/13**; `f02-persist-banner` **24/24**.
- Root: `install --frozen-lockfile` 0 · `lint` 0 · `typecheck` **8** `Done` · `pnpm test`
  **172 files / 3013 tests** under `NODE_ENV` unset **and** `production` · `format:check` 0 ·
  `build` 0 (389 modules, JS 956.81 kB, CSS 12.01 kB, precache 8 — record only, no byte pin).
- Scope held: `apps/web/src/calendar/**`, `apps/web/src/routes/{PlanPage.tsx,PlanPage.test.tsx,SettingsPage.tsx}`,
  `apps/web/src/ui/{translation.ts,translation.test.ts}`, `apps/web/src/source-scan.test.ts`,
  `tests/phase-10/f02-ics-download-ui/**`, the **3** QA-owned pre-authorized pin re-pins, the
  reports. No `packages/**`, `apps/api/**`, `db/**`, `templates/**`, `README.md`, config, manifest
  or lockfile change; no new dependency; no AI; no Playwright; no assertion lowered.

## Pre-authorized pins QA applied (3, all exact/additive)

1. `tests/phase-09/f01-app-foundation/f01-ui-primitives.acceptance.test.tsx:163` — exact
   `Object.keys(UI_TRANSLATION_EN)` group list gains `'calendar'` (16 → 17); DR-123 C class.
2. `tests/phase-02/f01-record-envelope-and-ulid/f01-workspace-manifest.test.mjs:147` — local
   `rootAllow` gains `'ical.js'` (7 → 8, `deepStrictEqual` preserved); DR-125 B item 1.
3. `tests/phase-04/f07-readme-phase4-refresh/f07-readme-phase4.test.ts:307` — exact planner
   barrel runtime array **9 → 10** (`buildPlanIcs`); DR-125 B item 2.

**`B-10-02` CLOSED** — both DR-125 B pins landed in F02 QA; phase-02 guard and the
`f01-guard-bite` baseline green. No other named DR-123 C pin needed a change.

## Rulings

| Note | Ruling |
|---|---|
| QA fixture bug: three `f02-pages` fixtures passed the single `settings` object to `createMemoryAdapter` (array-only) | **ACCEPT AS-IS** — QA-owned harness bug, fixed to `settings: [settings]`; 42/42 with no production change and no assertion weakened. Not production, no rework. |
| **3 unauthorized dirty-worktree guards red** (`tests/phase-04/f01-…/f01-package-and-purity.test.ts`, `f02-scope-boundary.test.ts:131`, `f03-scope-boundary.test.ts:116`) | **ACCEPT AS-IS — not pin breaks, no edit authorized.** All three are changed-vs-HEAD arms that fail solely because F02's `apps/**` changes are uncommitted; they clear on the F02 commit (`B-10-03`). The DR-123 B phase-end pass confirms them green on the committed tree. |
| Phase 04 strict virtual-typecheck probe timeout under a concurrent run (6544 ms; isolated 3214 ms) | **ACCEPT AS-IS** — `B-09-13` class, no test tuned; the phase-end regression runs the phase runners isolated (DR-123 B). |
| `calendar.filename` not added as a translation key | **ACCEPT AS-IS** — REQ-F02-9 enumerates exactly eight keys; the filename comes from `buildPlanIcs` (`running-coach-plan.ics`, DR-122 §11). |
| `/plan` button mounts only in the ready state with a non-null plan; the no-plan disabled+hint state is visible on `/settings` and on direct mount | **ACCEPT AS-IS** — literal REQ-F02-1 + DR-118 (the empty `/plan` shell stays unchanged). |
| Planner import through the relative barrel bridge | **ACCEPT AS-IS** — `B-09-09` unchanged; no manifest change in Phase 10. |
| Build baseline **389 modules, JS 956.81 kB, CSS 12.01 kB, precache 8** | **RECORD ONLY** — no byte pin; the DR-123 B phase-end pass owns the baseline record. |
| Dev-reported in-progress test failures (6 page/a11y + 2 node pins) | **CLOSED** — all QA-owned fixture issues, fixed by QA; no production defect. |

**No REQ, AC, interface, cap or threshold moved.**

## Backlog

- **`B-10-02`** **CLOSED** — both DR-125 B pins applied in F02 QA (exact/additive).
- **`B-10-03`** opened — F02 commit authorization (below).
- **`B-10-04`** opened — the DR-123 B phase-end pass (one cross-phase re-pin consolidation, one
  fresh clone, one full Phase 01–10 regression, phase report + gate).
- Open and unchanged: `B-09-09`, `B-09-13`, `B-09-05`, `B-08-14`, `B-09-01/02/03/04/11`,
  `B-08-06`, `B-08-09`, `B-03-05`, `B-02-05` (AI half) and every earlier item. Nothing reopens.

## Commit authorization (`B-10-03`)

F02 is uncommitted at gate time. On this ACCEPT the orchestrator commits
`phase-10: ICS download on Plan and Settings [F02]` with **explicit paths only — never
`git add -A`**, keeping `.commandcode/taste/taste.md`, `.openidea/`, `docs/reports/phase-10/time-log.md`
(PM-owned) and `apps/web/dist` (gitignored) out:

- `apps/web/src/calendar/**`
- `apps/web/src/routes/{PlanPage.tsx,PlanPage.test.tsx,SettingsPage.tsx}`
- `apps/web/src/ui/{translation.ts,translation.test.ts}`
- `apps/web/src/source-scan.test.ts`
- `tests/phase-10/f02-ics-download-ui/**`
- the **3 re-pinned `tests/**` pin files**: `tests/phase-09/f01-app-foundation/f01-ui-primitives.acceptance.test.tsx`,
  `tests/phase-02/f01-record-envelope-and-ulid/f01-workspace-manifest.test.mjs`,
  `tests/phase-04/f07-readme-phase4-refresh/f07-readme-phase4.test.ts`
- the F02 reports (`F02-ics-download-ui{-dev-report,-test-report,-gate}.md`), `docs/reports/phase-10/state.md`
  and the PM doc updates (`docs/reports/{decisions.md,status.md,backlog.md}`,
  `memory-bank/{activeContext.md,progress.md}`)

The F01 commit (`B-10-01`) runs first if not yet landed. No fresh-clone re-check per feature
(DR-123 B: one phase-end pass).

## Scope of this gate

Documentation only: PM made no code, test, config or git write. Nothing merged, no tag, no deploy
or secret command, no `OWNER_APPROVED.md`. Phase 10 stays **`in_progress`**, **F02 of two
accepted — all features accepted**, rework loop 0, not blocked, no escalation open. Next:
`B-10-03` commit → `B-10-04` phase-end pass → stop for owner; the Google/Apple manual `.ics`
import stays a pending owner action opened at the Phase 10 gate.
