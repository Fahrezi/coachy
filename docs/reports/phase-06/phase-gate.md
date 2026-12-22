# Phase 06 Gate

- Feature gates: **all ACCEPT** — **4/4** (F01, F03, F04 at **rework loop 0**; **F02 at rework loop 1**,
  round 2, loop spent and closed); **0 blocker / 0 major**; minors all QA-owned or recorded
  observations (`D-06-F02-4` → `B-06-07`)
- Regression: **PASS WITH NOTES** — QA full Phase 01–06 regression, **0 product defects**, **4 minor**
  all QA test assets (3 closed in the pass; `D-06-R-04` = pre-existing load flake → `B-06-16`), one
  fresh clone outside the repository
  (`docs/reports/phase-06/phase-regression-report.md`)
- Owner gate: **REQUIRED**
- Milestone tag: **not yet** (`m1-ready` is only eligible after the Phase 11 owner approval)
- Next: **stop for owner review** (WORKFLOW §3-4); **no `OWNER_APPROVED.md`, no merge, no tag**

## Gate summary

| Item | State |
|---|---|
| Phase / title | 06 — activity import (manual + FIT/GPX/TCX + backfill, **no Strava**) |
| Branch / HEAD | `phase-06-activity-import` / **`baecac0`** (`B-06-15` = the QA re-pin commit; features at `91ad39b`) |
| Phase 06 commits | `f9db360` F01 · `d34a271` F02 · `2d829d1` F03 · `91ad39b` F04 (range `08e5861..91ad39b` = **125 files, +26 895 / −29**) + the QA re-pin commit (12 `tests/**` files, `+348 / −48`) |
| Feature order | F01 → F02 → F03 → F04 (one at a time, QA authoring in parallel) |
| Rework loops | **1** — F02 only (1/3, spent and closed at round 2; the phase's single budgeted rework). F01/F03/F04 at 0/3 |
| Blocked | **no**; escalations open: **none** (DR-74/DR-75/DR-76 are recorded, overridable defaults) |
| Records | DR-74 … **DR-82** (`DR-82` = this phase gate) |
| Deliverable | `apps/web/src/import/**` + `routes/PlanPage.tsx` + `storage/localDb.ts`, `apps/web/package.json` (`fit-file-parser`, `fast-xml-parser`, `@coach/shared`/`@coach/storage` `workspace:*`), `packages/storage/package.json` (one additive `exports` key), `pnpm-lock.yaml` (F01 only). **No** `packages/shared/**`, `packages/storage/src/**`, `apps/api`, `db`, `templates`, `scripts` or root-config change (measured 0) |
| State file | `docs/reports/phase-06/state.md` → **`awaiting_owner`** |
| Report | `docs/reports/phase-06/phase-report.md` |
| Owner action | **`OA-09`** — accept or override the recorded Phase 06 defaults (`docs/reports/owner-actions.md` §"Phase 06 owner review") |
| Time | **4 h active target not certifiable**: measured span `2026-12-22 10:53:39` → `13:47:43` = **2 h 54 min 04 s**; the phase-end tail (re-pin, regression, clone, closeout) is uninstrumented (phase-report §Time) |

## Regression evidence (QA, verdict PASS WITH NOTES, 0 product defects)

- One permitted guard re-pin pass: **12 `tests/**` files, `+348 / −48`**, exact/additive, nothing
  deleted/skipped/focused/`todo`-ed or lowered, bite controls kept or added. It covered the 9 assertions
  `N-3`/`N-4` had enumerated **plus 10 they had missed** (`D-06-R-01`/`D-06-R-02`, both closed).
- Fresh clone **outside** the repository at `91ad39b`; `git status --porcelain` **0 lines** before the
  first command; no `git` write, no deploy, no secret command, no `.env` read.
- Root: `pnpm install --frozen-lockfile` 0, `pnpm lint` 0, `pnpm format:check` 0, `pnpm typecheck`
  **8** `Done`, `pnpm test` **90 files / 2352 tests** in **all four** `NODE_ENV` values (clone), ×2 in the
  working tree, `pnpm build` 0 (worker **362.21 kB**, CSS **8.41 kB**, main **551.86 kB** │ gzip 174.29,
  precache 8 / **901.53 KiB** — identical content hashes in all three build states), `pnpm test:e2e` 0
  (Phase 9 placeholder).
- Durable guard layer: `tests/f01…f07` = **78 / 38 / 76 / 122 / 89 / 56 / 56 = 515**, `tests/phase-02…
  06` = **269 / 207 / 148 / 57 = 681** → **1196 `node --test` assertions with zero `not ok`**.
- Isolated runners: phase-02 **47 / 2372**, phase-03 **44 / 742**, phase-04 **48 / 1100**, phase-05
  **29 / 553**, phase-06 **27 / 142**.
- **All 14 Phase 6 acceptance criteria PASS** on independent evidence (`phase-report.md` §"Phase 6
  acceptance criteria"): manual entry; FIT/GPX/TCX parsers (1 % band, 10 MiB gate, clear corrupt
  error); worker + editable preview + save; duplicate detection (SHA-256 + ±300 s / 5 %); same-date
  matching with the 70 %/30 % thresholds; `missed` on open, derived not persisted; backfill; **no
  Strava / no network / no new server surface**; 375 px + offline; untrusted-input handling; privacy.
- Note on the regression's own HEAD: at the committed F04 HEAD **alone** the guard layer is red (19
  assertions / 12 files + 1 Phase 04 test). That is the recorded stale-pin debt plus the 10
  missed assertions — **not** a product regression; the report isolates the delta (§2.2 pristine vs §2.3
  clone + re-pin). The re-pin is committed at `baecac0`, which is the state the gate rests on.
- Out of scope by decision, not omission: Strava (Phase 15), real-browser e2e / Playwright (Phase 9 —
  `B-06-11`), the display-precision / FIT-cadence / truncation-classification / seeded-sweep
  observations (`B-06-10`, `B-06-05`, `B-06-07`, `B-06-14`).

## Backlog at this gate

**Closed (7):** **`B-06-15`** (the QA re-pin diff is committed at `baecac0` — it was the only item
blocking this gate; the regression measured the identical clone + re-pin state), **`B-06-03`** (stale
phase-02 F01 manifest pin → `35/35`; its knock-on `D-06-R-03` also closed → phase-04 runner
**1100/1100**), **`B-06-04`** / **`B-06-08`** / **`B-06-09`** / **`B-06-13`** (F01/F02/F03/F04 commits
present at HEAD, clone green), **`B-06-12`** (bundle baseline recorded and reproduced identically in
three builds). Earlier closures `B-06-01`/`B-06-02` re-verified; `B-06-06` was superseded by `B-06-08`.

**Open, non-blocking (6, each owned by a later card):** **`B-06-05`** (FIT cadence unreachable —
`avg_running_cadence` dropped by `fit-file-parser`), **`B-06-07`** (1–4-byte / partial-root truncations
report `unsupported-format`; fail-closed, no numbers imported), **`B-06-10`** (≤ 5 m preview display
round-trip; pin must not widen), **`B-06-11`** (**Phase 9** real-browser e2e — upload→preview→save on the
real worker + Dexie, and the note-render pin), **`B-06-14`** (Vitest cap 40/40, no seeded property
sweep), **`B-06-16`** (Phase 04 runner 5 s default — QA-only `testTimeout` headroom; the reason this
regression ran isolated and serial). Carried Phase 01–05 items stay open; **no earlier item reopens**.

## Owner review — what to do next

1. Read this gate, `phase-report.md` (incl. **§Time**), `phase-regression-report.md`, `plan.md`,
   `state.md`, `backlog.md` and `decisions.md` (**DR-74 … DR-82**); feature detail as needed
   (`features/F01…F04` cards, dev reports, test reports, gates — F02 carries the round-1 SEND BACK).
2. Answer **`OA-09`**: accept or override **DR-74** (`fit-file-parser` + `fast-xml-parser` runtime in
   `apps/web`, the two `workspace:*` links, one additive `packages/storage` `exports` key, pure parse
   modules + thin worker adapter + injected services), **DR-75** (duplicate `±300 s` **and** `5 %`;
   `< 30 %` → missed; same-day summation; status derived on read; backfill with the 5-minute future
   limit; `localDate` from `settings.timezone` else runtime zone; device laps → 1 km splits → `[]`;
   cadence in spm with no bike doubling; UI on `/plan`), **DR-76** (test layout, caps, one re-pin pass,
   one regression, one clone), **DR-77 … DR-81** (the four feature gates, incl. F02's SEND BACK and
   rework) and **DR-82** (this gate). **Recommended default: accept as recorded.**
3. Acknowledge the six open non-blocking items above and the **time-log result** (§Time of the report:
   2 h 54 min logged, uninstrumented tail, active minutes missing on 5 of 7 rows).
4. Record the decision: **approve** → write `docs/reports/phase-06/OWNER_APPROVED.md` (date,
   `Decision: APPROVED`, owner notes, `Authorized next phase: 07`), after which the orchestrator merges
   `phase-06-activity-import` into `integration` (**no milestone tag**) and `/phase 7` becomes allowed;
   **reject / request changes** → write notes in `docs/reports/owner-feedback.md`; the phase stays on the
   branch and PM opens a rework loop from the feedback.

**No `OWNER_APPROVED.md` exists** (PM never creates it), nothing is merged into `integration` or `main`,
no tag exists, no deploy or secret command was run, and no code, test, config or git action was taken by
PM at this gate.
