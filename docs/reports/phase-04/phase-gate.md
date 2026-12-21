# Phase 04 Gate

- Feature gates: **all ACCEPT** — **7/7** (F01, F02, F05, F06, F07 at rework loop 0; **F03 and F04
  at rework loop 1**, both rounds closed); **0 blocker / 0 major / 0 minor open**
  (`D-04-F01-01` resolved PM-doc-side, `D-04-F02-1` fixed QA-only, `D-04-F03-1` / `D-04-F04-1` /
  `D-04-F04-2` closed in rework, `D-04-F04-3` closed as a card clarification → `B-04-11`,
  `D-04-F03-2` / `D-04-F06-1` backlogged as pre-existing QA-owned infrastructure → `B-04-08` /
  `B-04-19`)
- Regression: **PASS** — QA full Phase 04 regression, **0 defects**, clean clone at
  `e0862d4bfb42b5a3acda3735f6d096601bd38c46` on branch `phase-04-planner`
  (`docs/reports/phase-04/phase-regression-report.md`)
- Owner gate: **REQUIRED**
- Milestone tag: **not yet** (`m1-ready` is only eligible after the Phase 11 owner approval)
- Next: **stop for owner review** (WORKFLOW §3-4)

## Gate summary

| Item | State |
|---|---|
| Phase / title | 04 — template engine and plan generator (`packages/planner`) |
| Branch / HEAD | `phase-04-planner` / `e0862d4` (`phase-04: README Phase 4 refresh [F07]`) |
| Phase 04 commits (7) | `c8931d9` F01 · `5ddd74f` F02 · `8fdb9b8` F03 · `88e660d` F04 · `cef4551` F05 · `bbdb127` F06 · `e0862d4` F07 (range `f5de866..e0862d4` = 123 files, `+38 749/−77`) |
| Feature order | F01 → F02 → F03 → F04 → F05 → F06 → F07 (one at a time) |
| Rework loops | **1** each for **F03** and **F04** (of max 3), both spent and closed at round 2; loop 0 for the other five |
| Blocked | **no**; escalations open: **none** |
| Records | DR-49 … **DR-64** (`DR-64` = this phase gate) |
| Deliverable | `packages/planner` pure package — exactly **17** flat `src` files, runtime surface exactly **9** names, links only `@coach/shared` + `@coach/fitness`, **no new external dependency**, no root-config change; `templates/marathon-2day-v1.{json,csv}`; `README.md` refresh |
| State file | `docs/reports/phase-04/state.md` → **`awaiting_owner`** |
| Report | `docs/reports/phase-04/phase-report.md` |
| Owner action | **`OA-07`** — confirm or override the recorded Phase 04 contract defaults (`docs/reports/owner-actions.md` §"Phase 04 owner review"), incl. the `N-R-03` rebaseline pace behaviour |

## Regression evidence (QA, fresh clone at `e0862d4`, verdict PASS, 0 defects)

- clone `git status --porcelain` **0 lines** before the first command and after every command;
  `pnpm install --frozen-lockfile` 0 (lockfile unchanged, only the expected
  `Ignored build scripts: esbuild, workerd.` notice, `B-01-03`); `pnpm lint` 0;
  `pnpm format:check` 0; `pnpm typecheck` 0 with **8** `Done`; `pnpm build` = pinned baseline
  (`dist/index.html` 0.57 kB, CSS 7.22 kB, JS 348.14 kB │ gzip 108.18 kB, `manifest.webmanifest`
  0.43 kB, `registerSW.js` 0.13 kB, `sw.js`, `workbox-abeb32eb.js`, precache 7 entries /
  347.71 KiB); `pnpm test:e2e` 0 (one Phase 9 notice line);
  `pnpm --filter @coach/api exec wrangler deploy --dry-run` 0 (**no deploy, no secret command**).
- `pnpm test` **64 files / 1951 tests** under `NODE_ENV` unset, `development`, `test` **and**
  `production`; `packages/planner` **9 files / 466 tests**.
- Phase 01 durable suites **514/514**: `tests/f01` **78/78** (exact flat **17**-file planner `src`
  set, **9**-name runtime surface), `tests/f02` 38/38, `tests/f03` 76/76, `tests/f04` **121/121**,
  `tests/f05` **89/89**, `tests/f06` 56/56, `tests/f07` **56/56** (`tests/f03…f07` **398/398** run
  **sequentially**, `--test-concurrency=1`, DR-42 C / `B-03-05`) — **0 `not ok` lines**.
- Phase 02: `node --test tests/phase-02/f*/*.test.mjs` **265/265** (`# suites 69`) with **zero
  `not ok`**; isolated Phase 02 Vitest runner **47 files / 2371 tests**. The adapted F11 README suite
  (`B-03-01` / `B-04-21`) is **19/19** with zero `not ok`.
- Phase 03: `node --test tests/phase-03/f*/*.test.mjs` **71 suites / 207 tests** with **zero
  `not ok`**; isolated Phase 03 Vitest runner **44 files / 742 tests**.
- Phase 04: isolated runner `pnpm vitest run --config tests/phase-04/vitest.config.ts`
  **48 files / 1100 tests** in **3 of 3** runs (f01 57 · f02 281 · f03 284 · f04 217 · f05 90 ·
  f06 156 · f07 15) — **`D-04-F06-1` / `B-04-19` and `D-04-F03-2` / `B-04-08` did not reproduce**, so
  under the DR-57 / DR-62 policy **no test, timeout or assertion was changed** (no headroom applied,
  no `skip`, no retry).
- **Independent spec-derived probe: 43 assertions / 0 failures**, three consecutive runs, stable
  across `NODE_ENV` ∈ {unset, `development`, `test`, `production`} × `TZ` ∈ {`UTC`,
  `America/Adak`, `Asia/Jakarta`, `Europe/Berlin`, `Pacific/Kiritimati`, `Australia/Adelaide`}
  (identical fingerprints `plan=3a9410b9d1684b7d`, `warnings=914f3cd33b98eb13`,
  `rebased=649f7d74a90cb89e`, `diff=a05d39af153842ea`) — including the Phase 4 acceptance headline
  **owner plan = 30 weeks** (`2026-11-23` → `2027-06-14`, race Sunday `2027-06-20`), Saturday
  quality + Sunday long in **30/30** weeks, **recovery weeks exactly 4/8/12/16/20/24** at ≈ ×0.7,
  **taper weeks 28–30** with long runs **14 / 10 / 6** km and `plannedKm` **18 / 14 / 10**, no
  unexplained > +10 % week, every target an integer in `[1, 3600]` s/km, half test in week 17
  (21 097 m), the owner `{plan, warnings}` **byte-identical** to the 75 222 B snapshot, and
  **`rebaselinePlan` leaving the 10 past weeks byte-identical and out of `changedWeeks`** while
  re-pricing the 20 future weeks with `version + 1`.
- Hygiene: 123 files `+38 749/−77` across the seven Phase 04 commits, **0** `.vite/`, `.openidea/`,
  `taste.md` or `.env` paths in any of them; secret scan 0 hits; no tracked `dist/`/`.env`/`.dev.vars`
  ; 0 skipped/focused/todo tests; no new external dependency and `pnpm-lock.yaml` unchanged by every
  command; no UI / storage / network / secrets in Phase 4, so no 375 px, offline or manual browser
  check applies.
- **Regression notes N-R-01 … N-R-10 ruled (DR-64)** — **no defect, nothing backlogged in place of a
  fix, nothing lowered.** The three that matter to the owner: **N-R-01** the two load-sensitive
  QA-owned F01 arms did not reproduce, so nothing was changed; **N-R-03** `rebaselinePlan` re-paces
  every future week from `trainingPaces(newVdot)` with **no reconstructed goal blend** (DR-50 A9), so
  rebaselining to a *faster* VDOT can make the late-plan **easy** paces numerically slower where the
  plan had blended toward the goal (measured taper-week `easy_slow` 475 → **498** s/km at
  `newVdot 32`) — the recorded contract, flagged for owner review; **N-R-04** at `newVdot 32`
  `changedWeeks` lists 29 of 30 because one week's blended pace coincides exactly with
  `trainingPaces(32).easySlow` (it is still re-paced; at `newVdot 40` all 30 are listed).

## Backlog at this gate

**Closed (9 + 1)** — on the regression evidence at `e0862d4`, each a commit + fresh-clone re-check
that matched every expected number: **`B-04-01`** (F01 `c8931d9`), **`B-04-02`** (the `D-04-F01-01`
clone half: `tests/f05` **89/89**, zero `not ok`), **`B-04-03`** (F02 `5ddd74f`), **`B-04-04`** (the
DR-54 AST-import fix: F01 phase-04 suite **57/57**), **`B-04-07`** (F03 `8fdb9b8`), **`B-04-10`** (F04
`88e660d`), **`B-04-17`** (F05 `cef4551`), **`B-04-18`** (F06 `bbdb127`), **`B-04-21`** (F07
`e0862d4`, the clone's HEAD). One clone closed all nine together. **`B-03-01`** was closed at the F07
gate.

**Discharged, not defects:** **`B-02-10`** (no `Plan.version` ceiling — reconfirmed at F06) and
**`B-03-11`** (`volumeReadiness` seeding / non-degenerate constraint inputs) at F04;
**`B-02-08`'s Phase 4 half stays CLOSED** (control characters rejected, never stripped, in JSON and
every CSV cell) — its **Phase 8 half** (`Adjustment.params` string values) stays open with the Phase 8
rule-engine card.

**Open, non-blocking, each owned by a later card (12):** **`B-04-05`** (CSV `distance_km`
ergonomics → a future template-format revision, or the owner now if a real CSV workflow hits it),
**`B-04-06`** (CSV dialect breadth, no quoting/escaping, exact header, cell trimming, and
`format:check` invisibility → a later CSV-format card), **`B-04-08`** (`D-04-F03-2`, the
load-sensitive 120 s F01 guard-bite arm — not reproduced here → a later QA-infra card), **`B-04-09`**
(no user-facing spike-week signal → **Phase 8 R01 `volume_jump`**), **`B-04-11`** (`shrinkWeekToCap`
retained class, accepted as clarified → the owner at this review or a later planner card),
**`B-04-12`** (CSV cannot carry `count`/`seconds` → a later CSV-format card), **`B-04-13`** (race-week
Sunday carries a generated 6 km session → Phase 8 race-week handling / Phase 9 calendar),
**`B-04-14`** (strides week emits a quality session with no targets → Phase 9 plan display),
**`B-04-15`** (30 km peak reached in week 18, held to week 27 → the owner / a template-data card),
**`B-04-16`** (post-half week holds the 30 km long run → Phase 8 rule engine), **`B-04-19`**
(`D-04-F06-1`, the load-sensitive F01 virtual-module `typecheck` arm — not reproduced here → a later
QA-infra card), **`B-04-20`** (diff session order is string-lexicographic; a Phase 9 display card may
sort for display only). Carried Phase 01/02/03 observations stay open and non-blocking; no earlier
item reopens.

## Owner review — what to do next

1. Read `docs/reports/phase-04/phase-gate.md` (this file), `phase-report.md`,
   `phase-regression-report.md`, `plan.md`, `state.md`, and — as needed — the seven
   `features/F01…F07-*` cards, dev reports, test reports and gates (the **F03** and **F04** gate
   files contain their round-1 **SEND BACK** and the rework instructions in §History).
2. Answer **`OA-07`** (`docs/reports/owner-actions.md` §"Phase 04 owner review"): confirm or override
   the recorded defaults — **DR-49** (workspace links + the two additive `exports` keys, no new
   external dependency), **DR-50** (the §4.1-§4.3 contract defaults; note **`N-R-03`**: `rebaselinePlan`
   uses `effectiveVdot = newVdot` for every future week with **no reconstructed goal blend**, so a
   faster rebaseline can make late-plan easy paces numerically slower), **DR-51** (test layout +
   standing gate rules), **DR-52 / DR-53 / DR-54 / DR-55** (the QA-only guard-scope authorizations,
   each confirmed as scoping-only and stricter), **DR-56 / DR-57 / DR-58 / DR-59** (the F03 and F04
   SEND BACKs, R-01/R-02 and the narrowing card amendments incl. exception (c) bounds and
   AC-F04-13/14), **DR-60 / DR-61** (the `node:fs` test seam and the taper long-run correction),
   **DR-62 / DR-63** (the two QA-owned backlog items and the F11 README adaptation), and
   **`B-03-01`** (closed). Recommended default: **accept as recorded**. Optional local verification
   (no deploy, no secret): `pnpm install && pnpm lint && pnpm typecheck && pnpm test`, and
   `pnpm vitest run packages/planner`.
3. Record the decision: **approve** → write `docs/reports/phase-04/OWNER_APPROVED.md` (date,
   `Decision: APPROVED`, owner notes, `Authorized next phase: 05`), after which the orchestrator merges
   `phase-04-planner` into `integration` (**no milestone tag**) and `/phase 5` becomes allowed;
   **reject / request changes** → write notes in `docs/reports/owner-feedback.md`; the phase stays on
   the branch and PM opens a rework loop from the feedback.

**No `OWNER_APPROVED.md` exists** (PM never creates it), nothing is merged, no tag exists, no deploy
or secret command was run, and no code, test or git action was taken by PM.
