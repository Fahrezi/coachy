# F01 Gate

- Result: **ACCEPT**
- Rework loop: **0** (none used)
- Evidence checked: card `features/F01-plan-ics-builder.md` (REQ-F01-1…14, AC-F01-1…11),
  `F01-plan-ics-builder-dev-report.md`, `F01-plan-ics-builder-test-report.md` (QA **PASS**,
  **0 production defects**, **49/49 acceptance tests**), `plan.md`, `state.md`, `status.md`,
  `backlog.md`, **DR-120 … DR-124**.
- Open defects: **0**; no rework consumed.
- Next: **F02 — `.ics` download on Plan and Settings** (`features/F02-ics-download-ui.md`).
- Commit of F01 **AUTHORIZED** → `B-10-01`. The two out-of-scope QA pins are **AUTHORIZED
  QA-only** → **DR-125**, `B-10-02`.
- PM rulings recorded as **DR-125**.

## Evidence summary (from the QA report, not re-run by PM)

- **AC-F01-1 … AC-F01-11 all PASS.** `buildPlanIcs` (`packages/planner/src/ics.ts`) returns
  `{ content, filename, eventCount, uids }` with `filename` `running-coach-plan.ics` and
  byte-identical output across calls and host `TZ`; `content` parses with `ical.js` 2.2.1 (one
  `VCALENDAR`, exactly one `VTIMEZONE`, `VEVENT` count = plan sessions = `uids.length`); `UID`
  `<session.id>@coach-app.local` stable across a re-export after title/distance edit, session
  add, session remove and week drop; `DTSTART`/`DTEND` from `session.date` +
  `defaultSessionTimes[slot]` and the contract duration (slowest non-null pace, fallback
  420 s/km, clamp 60 s…28 800 s, strength 3 600 s); one `VTIMEZONE` with `STANDARD` (+
  `DAYLIGHT` on a transition) and correct per-date offsets; exactly two alarms (`-PT12H`,
  `-PT1H`) on long runs only; `DESCRIPTION` week/phase/distance + `label: m:ss/km` lines and
  strength template letter + Appendix D names; CRLF, ≤ 75-octet folding (code-point safe),
  TEXT escaping, hostile titles neutralised; every REQ-F01-10 invalid-input case throws
  `RangeError` naming the argument; purity holds (no tz/calendar library, no clock, no
  `Math.random`, no I/O, no `node:`); barrel runtime surface **10** names, planner `src` flat at
  **19** files; root `devDependencies` gains exactly `ical.js` (`^2.2.1`, resolved **2.2.1**),
  root scripts / `apps/web` / `packages/*` manifests and importers unchanged, no production file
  imports it.
- Suites: F01 Vitest **49/49 ×2** (10 files, cap 50); `tests/f01` **79/79 ×2**; F01
  `node --test` guards **23/23 ×2** (3 files, cap 15), zero `not ok`.
- Root: `pnpm install --frozen-lockfile` 0 · `pnpm lint` 0 · `pnpm typecheck` **8** `Done` ·
  `pnpm test` **169 files / 3000 tests** under `NODE_ENV` unset **and** `production` ·
  `pnpm format:check` 0 · `pnpm build` 0 (`386` modules, JS 939.16 kB, CSS 11.98 kB, precache 8).
- Scope held: `packages/planner/src/{ics.ts,ics.test.ts,index.ts,index.test.ts}`, root
  `package.json` (`devDependencies` only) + `pnpm-lock.yaml` root importer, `tests/phase-10/**`,
  the QA-owned re-pins listed in DR-121 D / DR-123 C, the three reports. No `packages/*`
  manifest change, no `apps/**`, no `db/**`, no `README.md`, no new runtime dependency, no AI, no
  Playwright; no assertion lowered, skipped or widened.

## Pre-authorized pins QA applied (verified as the class DR-123 C names)

`tests/f01/lib.mjs` (`DR06_ROOT_DEV` + `'ical.js'`), `tests/f01/workspace-contract.test.mjs`
(planner `src` 17 → 19), `tests/phase-04/f01-…/{f01-package-and-purity,f01-barrel}.test.ts`
(`SRC_FILES` 17 → 19, `PRODUCTION_MODULES` 8 → 9, `COLOCATED_TEST_FILES` 9 → 10, runtime
surface 9 → 10; root `package.json` removed from the clean-vs-HEAD path list as an F01-allowed
file still pinned by `tests/f01` + `f01-deps-pins`), the DR-55 blanket over
`tests/phase-04/f02…f06-*/**` (barrel 9 → 10, `src` 17 → 19, production/colocated splits,
`f02/f03-scope-boundary` allowlists add only the F01 allowed files, `f05-scope-seam` 17 → 19).
`tests/phase-09/f01-app-foundation/f01-workspace-deps-pins.test.mjs` untouched (does not
enumerate root devDependencies), 7/7. QA also fixed six of its own authoring bugs (fixture ULID
length, week-line distance source, null-pace line, duration ms→s, PRODID prefix, inline empty
lockfile importers) with **no tolerance weakened**.

## Rulings

| Note | Ruling |
|---|---|
| **Two out-of-scope QA pins still red** — `tests/phase-02/f01-record-envelope-and-ulid/f01-workspace-manifest.test.mjs:146` (local `rootAllow` lacks `ical.js`, which also makes the pre-authorized `tests/phase-04/f01-…/f01-guard-bite.test.ts` baseline red: `phase02.status` 1, expected 0) and `tests/phase-04/f07-readme-phase4-refresh/f07-readme-phase4.test.ts:307` (exact planner barrel array 9 → 10) | **AUTHORIZED, QA-only, exact/additive — DR-125; committed in `B-10-02`.** Both are the same class as the pins DR-123 C already pre-authorized (a dependency allowlist arm and a planner barrel count) — a **PM enumeration gap** in DR-123 C, not a QA overreach: QA correctly stopped and reported. `tests/phase-02/**` and `tests/f07/**` stay otherwise untouched. Apply in **F02 QA** or in the **one phase-end pass** (DR-123 B), before the Phase 10 gate. A QA suite cannot be red at the phase gate (`B-01-06` / `B-02-20` precedent). |
| `DESCRIPTION` line 1 distance is the session's `plannedDistanceM` (one decimal; strength `0.0 km`) | **ACCEPT AS-IS** — owner-overridable reading of REQ-F01-6, the planned distance is the authoritative field (DR-122 §4). Recorded in the dev report and pinned by QA. |
| A target with a `null` pace renders `<label>: no target pace` | **ACCEPT AS-IS** — `formatPace` cannot take `null`; no pace is invented and the duration selection is unaffected. |
| Strength Appendix D exercise names duplicated as frozen data in `ics.ts` | **ACCEPT AS-IS** — `packages/planner` cannot import `apps/web/src/reviews/strength/templates.ts` without crossing the package boundary; the names are verbatim identical. Observation only, no backlog item (`B-02-12` duplicate-literal class; a later shared-definition card may resolve it). |
| `VTIMEZONE` for windows crossing more than one transition uses one `STANDARD` + one `DAYLIGHT` with yearly `RRULE`s derived from the observed transitions | **ACCEPT AS-IS** — matches REQ-F01-8 / DR-122 §7 (no tz database, offsets observable per event date); verified with `ical.js` for `Europe/Berlin` (spring, fall, two-transition) and `America/New_York`. |
| DESCRIPTION truncated to 1 000 and SUMMARY to 200 characters **before** escaping (code-point safe) | **ACCEPT AS-IS** — the parsed TEXT value stays inside the limit and escaping stays valid. |
| `ical.js` resolved **2.2.1**; DR-121 E fallback not triggered | **ACCEPT** — root devDependency only, test-only; no production import. |
| Earlier concurrent run tripped the pre-existing `TrendsScreen2year` 1000 ms budget (1146 ms); isolated rerun green (2206 ms) with no code change | **ACCEPT AS-IS** — `B-09-13` class, no test tuned; the phase-end regression runs the phase runners isolated (DR-123 B). |
| Build baseline moves (386 modules, JS 939.16 kB, CSS 11.98 kB, precache 8) | **RECORD ONLY** — no test pins a byte count; the DR-123 B phase-end pass owns the baseline record. |

**No REQ, AC, interface, cap or threshold moved.**

## Backlog

- **`B-10-01`** opened and closed on the gate commit (F01 commit authorization, below).
- **`B-10-02`** opened — the two DR-125-authorized QA-only pins; **must close before the Phase 10
  gate** (F02 QA or the phase-end pass).
- Open and unchanged: `B-09-09` (`@coach/planner` `exports` gap — F02 uses the Phase 09 import
  pattern), `B-09-13`, `B-09-05` (no Playwright in Phase 10), `B-08-14` (no README refresh),
  `B-09-01/02/03/04/11`, `B-08-06`, `B-08-09`, `B-03-05`, `B-02-05` (AI half) and every earlier
  item. Nothing reopens.

## Commit authorization (`B-10-01`)

F01 is uncommitted at gate time (all evidence is working-tree evidence). On this ACCEPT the
orchestrator commits `phase-10: plan ICS builder [F01]` with **explicit paths only — never
`git add -A`**, keeping `.commandcode/taste/taste.md` (pre-existing modification),
`.openidea/` (untracked), `apps/web/.vite/` (gitignored) and the F02 card/report paths out of
this commit if they are not yet written:

- `packages/planner/src/{ics.ts,ics.test.ts,index.ts,index.test.ts}`
- `package.json` (root — `devDependencies` `ical.js` only), `pnpm-lock.yaml` (root importer)
- QA-owned pins applied by F01 QA: `tests/f01/lib.mjs`, `tests/f01/workspace-contract.test.mjs`,
  `tests/phase-04/f01-planner-skeleton-and-workspace-links/{f01-package-and-purity,f01-barrel}.test.ts`,
  and the DR-55 blanket re-pins `tests/phase-04/f02-pace-tokens-and-expressions/{f02-barrel,f02-scope-boundary}.test.ts`,
  `tests/phase-04/f03-parse-template/{f03-barrel,f03-purity,f03-scope-boundary}.test.ts`,
  `tests/phase-04/f04-generate-plan/{f04-barrel,f04-determinism-purity}.test.ts`,
  `tests/phase-04/f05-builtin-template/f05-scope-seam.test.ts`,
  `tests/phase-04/f06-diff-and-rebaseline/{f06-barrel,f06-determinism-purity}.test.ts`
- new QA suites: `tests/phase-10/vitest.config.ts`, `tests/phase-10/f01-ics-builder/**`,
  `tests/fixtures/phase-10/**` (if present)
- the F01 reports (card, dev report, test report, this gate) and the PM docs
  (`docs/reports/decisions.md`, `docs/reports/status.md`, `docs/reports/backlog.md`,
  `docs/reports/phase-10/{plan.md,state.md,time-log.md}`, `docs/reports/phase-10/features/F02-ics-download-ui.md`,
  `memory-bank/{activeContext.md,progress.md}`)

`packages/planner/package.json` and `apps/web/**` are unchanged and stay out. The `B-10-02`
pins are **not** part of this commit — they land with the F02 QA commit or the phase-end pass.
