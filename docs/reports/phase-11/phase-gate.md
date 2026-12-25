# Phase 11 Gate

- Feature gates: **all ACCEPT** — **4/4** (F01, F02, F03, F04, each at rework loop 0 — the rework
  budget is unspent); **0 blocker / 0 major / 0 minor open**
- Regression: **PASS** — QA full Phase 01–11 regression, **0 production-behaviour defects**
  (`docs/reports/phase-11/phase-regression-report.md`); the fresh clone at `bfe3e31` was FAIL on
  exactly two findings, both fixed and re-verified: `D-11-R-01` (developer) and `D-11-R-02`
  (QA-only exact/stricter pins)
- Owner gate: **REQUIRED** — state **`awaiting_owner`** (`OA-15`)
- Milestone tag: **not yet** — **`m1-ready` only AFTER `docs/reports/phase-11/OWNER_APPROVED.md`**
- Next: **stop for owner review**; **no `OWNER_APPROVED.md`, no merge, no tag, no deploy**

## Gate summary

| Item | State |
|---|---|
| Phase / title | 11 — demo-data generator and M1 hardening (final M1 phase) |
| Branch / HEAD | `phase-11-m1-hardening` / **`04bb5b0`** (phase-end commit: `D-11-R-01` + `D-11-R-02` + the Phase 11 reports); features `58e38e6` F01 · `703836c` F02 · `4b06d6a` F03 · `bfe3e31` F04; base `196374b` (Phase 10 merge `e7ad9e7` lineage) |
| Feature order | F01 → F02 → F03 → F04 (F01/F02 dev + QA parallel; F03/F04 QA-led) |
| Rework loops | **0** (unspent) |
| Blocked | **no**; escalations open: **none** (DR-129 … DR-139 are recorded, owner-overridable) |
| Records | DR-129 … **DR-139** (`DR-139` = this phase gate) |
| Deliverable | `packages/shared/src/demo/**` seeded generator (`DEMO_SEED`, `DEMO_PROFILE`, `generateDemoData`, `demoDatasetCounts`; 12-week + 104-week datasets; barrel surface 103 → 107, shared `src` 51 → 57); `apps/web/src/demoData/{loadDemoData.ts,LoadDemoDataButton.tsx}` + one `/settings` "Demo data" section (shipped, no `DEV` gate, 8 additive `settings.demoData*` keys); QA M1 acceptance suites `tests/phase-11/f01…f04-*/**` (19 files / 161 tests). **No** manifest, tsconfig, lockfile, schema, config, rule, threshold or dependency change; no AI, no network |
| Scope | demo-data generator + "Load demo data" button + M1 hardening/acceptance (R01–R22, charts, accept/reject/undo, export/import, 2-year budget, no-network, AI-readiness, clean-room regression). **No Playwright** (DR-109; `B-09-05` is an owner decision), no README refresh (`B-08-14`), no deploy, no secrets |
| State file | `docs/reports/phase-11/state.md` → **`awaiting_owner`** |
| Reports | `docs/reports/m1-report.md`, `docs/reports/phase-11/phase-report.md`, `phase-regression-report.md` |
| Owner action | **`OA-15`** — `docs/reports/owner-actions.md` §"Phase 11 / M1 owner review" |
| Time | **not certifiable** — wall span `2026-12-24T16:33:05` → closeout `2026-12-26T01:16:42` (+07:00) = **32 h 43 min 37 s** including unattended gaps; logged rows span 19 h 9 min 38 s; the QA phase-end regression pass has no row of its own; only the PM plan row has an exact duration (6 min 41 s) — phase-report §Time |

## Regression evidence (verdict PASS, 0 production-behaviour defects)

- Fresh clone **outside** the repository at `bfe3e31`, `git status --porcelain` 0 lines before and
  after every run; no git write, deploy or secret command; the two fixes are in the phase-end
  commit at HEAD `04bb5b0`.
- Root: install `--frozen-lockfile` 0 · lint 0 · **typecheck 8 `Done`** · **`pnpm test` 177 files /
  3080 tests under `NODE_ENV` unset, `development`, `test` and `production`** · format 0 · build 0
  (394 modules; JS 981.38 kB gzip 290.90, CSS 12.01 kB; precache **8 entries / 1325.06 KiB** —
  record only) · `pnpm test:e2e` 0 · `wrangler deploy --dry-run` 0.
- Node guards **1499 / 1499 assertions, 122 files, 16 families, zero `not ok`** (`tests/f01…f07`
  533 + `tests/phase-02` 271 + `phase-03` 207 + `phase-05` 148 + `phase-06` 57 + `phase-07` 62 +
  `phase-08` 60 + `phase-09` 65 + `phase-10` 46 + `phase-11` 50).
- Isolated runners all green: phase-02 **2376** · phase-03 **742** · phase-04 **1102** · phase-05
  **553** · phase-06 **142** · phase-07 **184** · phase-08 **164** · phase-09 **190** · phase-10
  **91** · phase-11 **161**.
- **Findings, both closed:** `D-11-R-01` — the two Phase 04 out-of-tree CommonJS compile probes
  could not compile the F01 generator (`TS2339` at the `result.success` narrowing without
  `strictNullChecks`); **developer fix** narrows on `'error' in result` (identical behaviour and
  `RangeError`), both specs **24/24** → phase-04 runner **48 files / 1102**; `D-11-R-02` — stale
  exact Settings pins in one phase-05 banner test (`headingCount` 3 → 4, two `buttons` arrays gain
  `'Load demo data'`); **QA-only exact/stricter re-pin** → phase-05 node **148 / 148, exit 0**.
  **0 production-behaviour defects; no test weakened, nothing tuned.**
- **Perf proxy (jsdom + fake-indexeddb, 3 runs, median; not a device claim):** 104-week Trends
  **228.6 ms** isolated / 269.0–294.8 parallel, Home **120.2**, Plan **145.6**, Advice **94.6** —
  all **≤ 1000**; headroom ≤ 250 ms met except Trends in the two parallel runs → PASS band,
  recorded, **`OA-14`** opened. No fixture, budget or assertion tuned.
- Phase 11 acceptance **all PASS**: `AC-F01-1…11`, `AC-F02-1…11`, `AC-F03-1…8`, `AC-F04-1…8`; M1
  definition of done and the AI-readiness checklist verified (`docs/reports/m1-report.md`).
- Out of scope by decision, not omission: Playwright / real-browser e2e (`B-09-05`), real-device
  performance (`OA-14`), mutation testing, TZ matrix, deploy, secrets.

## Backlog at this gate

**Closed (9):** `B-11-01`, `B-11-03`, `B-11-05`, `B-11-06` (feature commits landed: `58e38e6`,
`703836c`, `4b06d6a`, `bfe3e31`), `B-11-02`, `B-11-04` (re-pins applied and audited in the clone),
**`B-11-08`** (this phase-end pass — clone, regression, `m1-report.md`, phase report, gate, state
`awaiting_owner`), `B-11-09` (phase-end fix commit at `04bb5b0`), `B-09-02` (perf proxy evidence +
`OA-14`).

**Open, non-blocking:** **`B-11-07`** (future AI-source card routes proposals through
`proposeAdjustment`), **`B-09-05`** (real-browser Playwright milestone — owner decision; sole
owner of `B-09-03`, `B-06-11`, `B-07-02`), `B-09-09` (planner `exports` gap), `B-09-13`
(`SettingsPage` timing flake), `B-08-14` (README stale), `B-07-03` (Settings "current weights" UI
half), `B-03-05`, `B-03-06`, `B-02-22`, `B-01-10` and every earlier carried item.

## Owner review (`OA-15`)

`docs/reports/owner-actions.md` §"Phase 11 / M1 owner review": accept or override **DR-129 …
DR-139**, decide **`B-09-05`** (Playwright), confirm or overrule the recorded defaults, and — if
pending — report `OA-13` (manual `.ics` import, still unreported) and `OA-14` (2-year render on a
real phone). Only the owner writes `docs/reports/phase-11/OWNER_APPROVED.md`; the orchestrator
then merges `phase-11-m1-hardening` into `integration` and writes the **`m1-ready`** tag.
