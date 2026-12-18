# Phase 03 Gate

- Feature gates: **all ACCEPT** — **6/6** (F01, F02, F03, F04, F05 at rework loop 0; **F06 at
  rework loop 1**, round 2, `D-03-F06-1` CLOSED); **0 blocker / 0 major / 0 minor open**
  (`D-03-F03-1` backlogged as `B-03-06`; `D-03-F06-2` closed in QA round 1)
- Regression: **PASS** — QA full Phase 03 regression, **0 defects**, clean clone at
  `bfc0c0daeecc5f2768ac2b4a09b855f024b5a38b` on branch `phase-03-fitness-model`
  (`docs/reports/phase-03/phase-regression-report.md`)
- Owner gate: **REQUIRED**
- Milestone tag: **not yet** (`m1-ready` is only eligible after the Phase 11 owner approval)
- Next: **stop for owner review** (WORKFLOW §3-4)

## Gate summary

| Item | State |
|---|---|
| Phase / title | 03 — fitness model (VDOT, paces, feasibility, volume readiness, Appendix C vectors) |
| Branch / HEAD | `phase-03-fitness-model` / `bfc0c0d` (`phase-03: volume readiness [F06]`) |
| Phase 03 commits (6) | `59dbb3a` F01 · `377ecd8` F02 · `ee437ba` F03 · `7683733` F04 · `20631fb` F05 · `bfc0c0d` F06 |
| Feature order | F01 → F02 → F03 → F04 → F05 → F06 (one at a time) |
| Rework loops | **1** of max 3 used (F06 only; closed at round 2) |
| Blocked | **no**; escalations open: **none** |
| Records | DR-37 … **DR-48** (`DR-48` = this phase gate) |
| Deliverable | `packages/fitness` dependency-free pure package — exactly **16** flat `src` files, runtime surface exactly **8** names, no new dependency, no root-config change |
| State file | `docs/reports/phase-03/state.md` → **`awaiting_owner`** |
| Report | `docs/reports/phase-03/phase-report.md` |
| Owner action | **`OA-06`** — confirm or override the recorded Phase 03 contract defaults (`docs/reports/owner-actions.md` §"Phase 03 owner review") |

## Regression evidence (QA, fresh clone at `bfc0c0d`, verdict PASS, 0 defects)

- clone `git status --porcelain` **0 lines** before every command and after all commands;
  `pnpm install --frozen-lockfile` 0 (lockfile unchanged, only the expected
  `Ignored build scripts: esbuild, workerd.` notice); `pnpm lint` 0; `pnpm format:check` 0;
  `pnpm typecheck` 0 with **8** `Done`; `pnpm build` = pinned baseline (`dist/index.html` 0.57 kB,
  CSS 7.22 kB, JS 348.14 kB │ gzip 108.18 kB, `manifest.webmanifest` 0.43 kB, `registerSW.js`
  0.13 kB, `sw.js`, `workbox-abeb32eb.js`, precache 7 entries / 347.71 KiB); `pnpm test:e2e` 0 (one
  Phase 9 notice line); `pnpm --filter @coach/api exec wrangler deploy --dry-run` 0 (**no deploy, no
  secret command**).
- `pnpm test` **56 files / 1486 tests** under `NODE_ENV` unset, `development`, `test` **and**
  `production`; `packages/fitness` **8 files / 347 tests** (`src/volume.test.ts` 88);
  `pnpm exec vitest run packages/fitness/src` 8 / 347.
- Phase 01 durable suites **513/513**: `tests/f01` **77/77** (exact flat **16**-file `src` set, 8
  runtime names), `tests/f02` 38/38, `tests/f03` 76/76, `tests/f04` **121/121**, `tests/f05` 89/89,
  `tests/f06` 56/56, `tests/f07` 56/56 (`tests/f03…f07` **398/398** run **sequentially**,
  `--test-concurrency=1`, DR-42 C / `B-03-05`).
- Phase 02: `node --test tests/phase-02/f*/*.test.mjs` **264/264** ×3 with **zero `not ok`** lines
  (`f01-vite-ignore-config` 14/14 in the clone, `f02-source-scan` 14/14, `f11-readme-phase2` 19/19);
  isolated Phase 02 Vitest runner **47 files / 2371 tests** ×3 (+ `NODE_ENV=production`).
- Phase 03: `node --test tests/phase-03/f*/*.test.mjs` **71 suites / 207 tests** ×3 with **zero
  `not ok`** lines; isolated Phase 03 Vitest runner **44 files / 742 tests** ×3 (+ production) — F06
  8 files / 148 tests incl. `f06-nonfinite-guard.acceptance.test.ts`.
- **Independent spec-derived probe: 95 assertions / 0 failures** across four host timezones
  (`UTC`, `Asia/Jakarta`, `America/Adak`, `Pacific/Kiritimati`) and four `NODE_ENV` values —
  including the acceptance headline **`feasibility(...)` → `label === 'ambitious'`** (`neededRate`
  0.27265), Appendix C rows **exact or within tolerance** (VDOT Δ 0.0048 / 0.0043 ≤ 0.05; times
  Δ 0 s; paces 0/0/0/0/+1/+1 inside ±2 s/km; B-goal marathon column Δ 0 s), the 0.15 / 0.30 label
  boundaries, `stale` baseline + 0.7/0.3 smoothing, the `volumeReadiness` owner readiness
  (9 / 18 weeks, share 0.682, flag true), and the F06 fail-closed classes.
- Hygiene: secret scan 0 hits; 0 skipped/focused/todo tests; `.openidea/`,
  `.commandcode/taste/taste.md` and `apps/web/.vite/` in **no** Phase 03 commit; no
  `.env`/`.dev.vars`/`dist/` tracked; `packages/fitness/package.json`, `packages/fitness/tsconfig.json`,
  `pnpm-lock.yaml` and every root config unchanged; no UI / storage / network / secrets, so no
  375 px, offline or manual browser check applies.
- **Regression notes N-R-01 … N-R-10 ruled (DR-48 C).** **N-R-01** was the one PM documentation
  issue — `docs/reports/decisions.md` cited but missing `DR-46` / `DR-47` — and is **FIXED at this
  gate** (DR-46 and DR-47 written from the F06 gate file and the `state.md` records; nothing else in
  `decisions.md` changed). All other notes are non-blocking observations accepted as recorded.

## Backlog at this gate

**Closed (6)** — on the regression evidence at `bfc0c0d`, each a commit + fresh-clone re-check that
matched every expected number: **`B-03-02`** (F01 `59dbb3a`), **`B-03-04`** (F02 `377ecd8`),
**`B-03-07`** (F03 `ee437ba`), **`B-03-08`** (F04 `7683733`), **`B-03-09`** (F05 `20631fb`),
**`B-03-10`** (F06 `bfc0c0d`). One clone closed all six together.

**Open, non-blocking, each owned by a later card (5):** **`B-03-01`** (README drift about
`packages/fitness` → **Phase 4 card**, which must name the three
`tests/phase-02/f11-readme-phase2-refresh` assertions it adapts), **`B-03-03`** (48 h bracket
reachability → **Phase 9** predicted-times screen; F05 discharged its expectation, no clamp),
**`B-03-05`** (build-bearing suites run sequentially — standing procedure, honoured),
**`B-03-06`** (the `Symbol`/`TypeError` class, minor, backlogged not reworked, one class-wide
decision across `paces.ts`/`vdot.ts`/`equivalent-time.ts`/`baseline.ts`/`feasibility.ts`),
**`B-03-11`** (forward note to the **Phase 4 `generatePlan` card** — seed the starting volume and
keep the four constraint inputs non-degenerate; no clamp on the model's behalf). Carried Phase 01/02
observations stay open and non-blocking; no earlier item reopens.

## Owner review — what to do next

1. Read `docs/reports/phase-03/phase-gate.md` (this file), `phase-report.md`,
   `phase-regression-report.md`, `plan.md`, `state.md`, and — as needed — the six
   `features/F01…F06-*` cards, dev reports, test reports and gates (F06's gate file contains the
   round-1 **SEND BACK** and rework instruction R-01 in its §History).
2. Answer **`OA-06`** (`docs/reports/owner-actions.md` §"Phase 03 owner review"): confirm or
   override the recorded contract defaults — **DR-38** items 1-5 (Appendix C vector composition from
   the measured VDOT; the **0.15 / 0.30** label boundaries; `now` as a local calendar date with the
   inclusive 56-day window; `volumeReadiness` constraint keys and the reported-never-applied share
   flag; the `stale` fallback scope), **DR-37** (dependency-free package, structural input types,
   one frozen config object), **DR-41 C/D** (AC-F02-3 tolerance-free nearest-second optimality with
   **0.10 at 1 000 m** / 0.05 unchanged from 5 000 m up; AC-F02-5 48 h asserted at 200 000 m),
   **DR-46 / DR-47** (F06 fail-closed ruling) and **`B-03-01`** (README refresh deferred to Phase 4).
   Recommended default: **accept as recorded**. Optional local verification (no deploy, no secret):
   `pnpm install && pnpm lint && pnpm typecheck && pnpm test`.
3. Record the decision: **approve** → write `docs/reports/phase-03/OWNER_APPROVED.md` (date,
   `Decision: APPROVED`, owner notes, `Authorized next phase: 04`), after which the orchestrator
   merges `phase-03-fitness-model` into `integration` (no milestone tag) and `/phase 4` becomes
   allowed; **reject / request changes** → write notes in `docs/reports/owner-feedback.md`, the phase
   stays on the branch and PM opens a rework loop from the feedback.

**No `OWNER_APPROVED.md` exists** (PM never creates it), nothing is merged, no tag exists, no deploy
or secret command was run, and no code, test or git action was taken by PM.
