# F02 Gate

- Result: **ACCEPT**
- Rework loop: **0** (none used)
- Evidence checked: card `features/F02-load-demo-data-button.md` (REQ-F02-1…10, AC-F02-1…11),
  `F02-load-demo-data-button-dev-report.md`, `F02-load-demo-data-button-test-report.md`
  (QA **PASS**, **0 production defects**, **33/33 Vitest acceptance tests**, **12/12 `node --test`
  static guards ×2**), `plan.md`, `state.md`, `status.md`, `backlog.md`, **DR-129 … DR-135**.
- Open defects: **0**. One open red cross-phase pin (`tests/f06/component.test.mjs` headingCount
  3 → 4) is **PM-ruled, not an F02 defect** (below); no rework consumed.
- Next: **F03 — M1 acceptance A** (`features/F03-m1-rule-chart-pipeline-acceptance.md`, QA-led).
- Commit of F02 **AUTHORIZED** → `B-11-03`. F06 heading-count re-pin **AUTHORIZED (QA-only, exact,
  phase-end pass)** → **DR-136**, `B-11-04`.
- PM rulings recorded as **DR-136**.

## Evidence summary (from the QA report, not re-run by PM)

- **AC-F02-1 … AC-F02-11 all PASS.** Shipped `apps/web/src/demoData/loadDemoData.ts`
  (`loadDemoData`, `hasExistingData`), `apps/web/src/demoData/LoadDemoDataButton.tsx` (default
  export, `services?: AppServices | null`), one import line + one JSX line in
  `apps/web/src/routes/SettingsPage.tsx`, 8 additive `settings.demoData*` keys (46 → 54, 17 groups
  unchanged), colocated tests (`loadDemoData.test.ts` 16, `LoadDemoDataButton.test.tsx` 13,
  `SettingsPage.test.tsx` +5, `translation.test.ts` +1).
- Loader: `startDate` = Monday of the local date of `services.now()` in `services.timeZone` minus
  84 days (shared date helpers, no clock, host-TZ independent); `generateDemoData({ seed: DEMO_SEED,
  startDate, weeks: 12 })`; 228 writes through `services.adapter` only, in `COLLECTION_NAMES` order
  over the ten collections; nothing to `advice`/`adjustments`/`drafts`/`syncQueue`; ids/timestamps
  from the generator, repeat load upserts (no duplicates). Lap rows lifted into a deterministic
  `SyncableRecord` envelope (`<activityId>-lap-<index>`) — accepted as recorded.
- Guard (REQ-F02-5): `hasExistingData` over the **ten written collections only**; empty store loads
  on first click, non-empty store reveals the confirmation ("Load anyway" / "Cancel") and writes on
  the second click; nothing deleted. Status line (`role="status"`) reports the counts; one fixed
  error line (`role="alert"`), no raw text, no console.
- Production build: no `import.meta.env.DEV` gate; `dist/assets/index-*.js` carries "Load demo data"
  and the fixed error string, **no** "Load demo profile" (F06 stub stays DEV-gated and pinned).
  Removal = 4 documented steps; no other production module references `apps/web/src/demoData/**`.
- Suites: F02 Vitest **4 files / 33 tests ×2** (cap 50); F02 `node --test` **12/12 ×2** (cap 15)
  zero `not ok`; phase-05 source scans **114/114**; phase-10 `f02-source-pins` **11/11**;
  phase-10 `f02-pages.acceptance` **8/8**; affected cross-phase node guards **614 tests / 613 pass**
  (the one fail is the F06 pin below); `tests/f06/build` 5/5, `tests/f03/build` 9/9.
- Root: install --frozen-lockfile 0 · lint 0 · `pnpm typecheck` **8** `Done` · `pnpm test`
  **177 files / 3080 tests** under `NODE_ENV` unset **and** `production` · `pnpm format:check` 0 ·
  `pnpm build` 0 (precache 8 / 1325.06 KiB — record only). One known pre-existing `B-09-13`
  `SettingsPage` flake appeared once on the first production run and did not reproduce (standalone
  3/3; rerun 177 / 3080) — non-blocking, no test tuned.
- Scope held: `apps/web/src/demoData/**`, the two additive `SettingsPage.tsx` lines,
  `SettingsPage.test.tsx`, `translation.ts` + `translation.test.ts`, QA-owned
  `tests/phase-11/f02-load-demo-data/**` and the five DR-133 C pins. No manifest, tsconfig,
  lockfile, schema, config, rule or dependency change; no `tests/f06/**`, `tests/f03/**`,
  `tests/f04/**`, `tests/f07/**`, `tests/f02/**` edit; no assertion lowered, skipped or widened.
  QA also fixed its own guard defects (token count 2 → 3 with the import-path and one-JSX-line
  assertions unchanged; group-list sort both sides + `length === 17`), its own lint/format errors
  and formatted its 7 files — nothing lowered, bite controls green.

## Pre-authorized pins QA applied (DR-133 C, exact/additive — confirmed)

`tests/phase-05/f01-dexie-local-adapter/f01-source-scan.test.mjs`,
`tests/phase-05/f02-review-tables-migrations-persist/f02-source-scan.test.mjs`,
`tests/phase-05/f03-file-export-import/f03-source-scan.test.mjs` — exact `storageImporters` array
**20 → 23** (`apps/web/src/demoData/{LoadDemoDataButton.test.tsx,loadDemoData.test.ts,loadDemoData.ts}`),
`LocalAdapter|createLocalAdapter` allowlist unchanged. `tests/phase-10/f02-ics-download-ui/f02-source-pins.test.mjs`
— `TOP_LEVEL_DIRECTORIES` **16 → 17** (`+ 'demoData'`). `tests/phase-10/f02-ics-download-ui/f02-pages.acceptance.test.ts`
— `/settings` `<h2>` list **7 → 8** (`+ SETTINGS_TEXT.demoDataHeading`). Green unedited:
`tests/phase-09/f01-app-foundation/*`, `tests/phase-10/f02-ics-download-ui/f02-wiring-pins.test.mjs`.

## Ruling — `tests/f06/component.test.mjs` headingCount 3 → 4 (DR-136)

`tests/f06/component.test.mjs:442` (`Settings keeps exactly one h1 "Settings" and the seven-link
nav/active state`) fails on `facts.headingCount`: expected **3**, actual **4**, because the new F02
`<h2>` "Demo data" adds a fourth heading on `/settings`. `tests/f06/**` is **never pre-authorized**
(DR-133 C, DR-135 C), so QA correctly stopped and reported rather than editing it. The pin is a
**point-in-time heading count** legitimately invalidated by REQ-F02-1 (the card requires the new
`<h2>` section); the stub/label/nav assertions in the same test are unchanged and pass. **No
production change; no rework.** **AUTHORIZED — QA-only, exact, in the one phase-end pass (DR-133 D):
`headingCount` 3 → 4** in that one assertion, nothing else in the file touched, no assertion
deleted/skipped/widened, before → after reported in the QA report and the PM reviews the diff →
**`B-11-04`**, closes with `B-11-02` before the Phase 11 gate. **Same authorization covers any other
same-class Phase 11 pin** (a point-in-time heading/section/count pin that the F02 "Demo data"
section legitimately invalidates) found red at phase end — QA-only, exact, reported; a red that is
not that class: QA stops and PM rules. Never authorized: any behavioural F06 stub assertion, any
no-network/no-AI/privacy guard, any AC/tolerance/budget/threshold, production code.

## Card note corrected (REQ-F02-5 governs)

The card's Required Test Coverage bullet "a store with only `advice` → confirm path" contradicted
REQ-F02-5 ("the collections it writes") and AC-F02-11 (`advice` untouched). Dev flagged it and QA
followed REQ-F02-5 + its own acceptance: a store holding only `advice` **loads directly** (the guard
reads the ten written collections only). **PM ruling: REQ-F02-5 governs; the card bullet is
corrected** in `features/F02-load-demo-data-button.md` (now "a store holding only `advice` → loads
directly, no confirm path"). No production change, no rework, no AC moved.

## Backlog

- **`B-11-03`** opened — F02 commit authorization (below).
- **`B-11-04`** opened — the DR-136 QA-only exact re-pin of `tests/f06/component.test.mjs`
  headingCount 3 → 4 (plus any same-class Phase 11 pin found red at phase end); applied in the one
  phase-end pass; **must close before the Phase 11 gate**.
- `B-11-01` (F01 commit) and `B-11-02` (DR-135 re-pin) stand unchanged. Open and unchanged:
  `B-09-02` (F04), `B-07-03` demo-data half, `B-09-05`, `B-09-09`, `B-09-13`, `B-08-14`,
  `B-03-05`, `B-03-06`, `B-02-22`, `B-01-10` and every earlier carried item. Nothing reopens.

## Commit authorization (`B-11-03`)

F02 is uncommitted at gate time (all evidence is working-tree evidence). On this ACCEPT the
orchestrator commits `phase-11: load demo data button [F02]` with **explicit paths only — never
`git add -A`**, keeping `.commandcode/taste/taste.md` (pre-existing modification), `.openidea/`
(untracked), `apps/web/.vite/` (gitignored), the F01 commit (`B-11-01`) and the DR-135/DR-136
re-pins out:

- `apps/web/src/demoData/{loadDemoData.ts,LoadDemoDataButton.tsx,loadDemoData.test.ts,LoadDemoDataButton.test.tsx}`
- `apps/web/src/routes/SettingsPage.tsx`, `apps/web/src/routes/SettingsPage.test.tsx`
- `apps/web/src/ui/translation.ts`, `apps/web/src/ui/translation.test.ts`
- QA-owned: `tests/phase-11/f02-load-demo-data/**`,
  `tests/phase-05/f01-dexie-local-adapter/f01-source-scan.test.mjs`,
  `tests/phase-05/f02-review-tables-migrations-persist/f02-source-scan.test.mjs`,
  `tests/phase-05/f03-file-export-import/f03-source-scan.test.mjs`,
  `tests/phase-10/f02-ics-download-ui/f02-source-pins.test.mjs`,
  `tests/phase-10/f02-ics-download-ui/f02-pages.acceptance.test.ts`
- the F02 reports (card, dev report, test report, this gate) and the PM docs
  (`docs/reports/decisions.md`, `status.md`, `backlog.md`,
  `docs/reports/phase-11/{state.md,features/F03-m1-rule-chart-pipeline-acceptance.md}`,
  `memory-bank/{activeContext.md,progress.md}`)

Every manifest/tsconfig/`pnpm-lock.yaml` is unchanged and stays out. The DR-135/DR-136 re-pins are
**not** part of this commit — they land in the phase-end pass (`B-11-02`, `B-11-04`). Per DR-129 E
the fresh clone and full Phase 01–11 regression run once at the phase end (F04).
