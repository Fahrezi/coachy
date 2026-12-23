# Phase 07 Gate

- Feature gates: **all ACCEPT** — **4/4** (F01, F02, F03, F04, **each at rework loop 0**; the phase's single
  budgeted rework is unspent); **0 blocker / 0 major**; one minor `D-07-F03-1` (stale `/reviews` copy)
  fixed at F04 under `DR-92` A (`B-07-10`, CLOSED)
- Regression: **PASS WITH NOTES** — QA full Phase 01–07 regression, **0 product defects**, **1 minor**
  QA-owned guard-debt defect (`D-07-R-01`) **closed in the pass**, one fresh clone outside the repository
  (`docs/reports/phase-07/phase-regression-report.md`)
- Owner gate: **REQUIRED** — state **`awaiting_owner`**
- Milestone tag: **not yet** (`m1-ready` is only eligible after the Phase 11 owner approval)
- Next: **stop for owner review** (WORKFLOW §3-4); **no `OWNER_APPROVED.md`, no merge, no tag**

## Gate summary

| Item | State |
|---|---|
| Phase / title | 07 — reviews (7B run review UI, 7C strength logging and review UI) |
| Branch / HEAD | `phase-07-reviews` / **`aa7a82e`** (`phase-07: cross-phase guard re-pins [gate]` = the QA re-pin diff + the regression report); features at `c8beae6` F01 · `c88d96f` F02 · `2ed6803` F03 · `d3cc381` F04 |
| Phase 07 commits | range `689cb74..d3cc381` = **121 files, +31 057 / −23**, plus the gate commit (5 `tests/**` files, `+30 / −6`, + the regression report) |
| Feature order | F01 → F02 → F03 → F04 (one at a time, QA authoring in parallel) |
| Rework loops | **0** (phase budget: one rework, unspent) |
| Blocked | **no**; escalations open: **none** (DR-83 … DR-94 are recorded, overridable defaults) |
| Records | DR-83 … **DR-94** (`DR-94` = this phase gate) |
| Deliverable | `apps/web/src/reviews/**` (data seam, draft, pending, translation, run flow, strength templates/session/effort/after-session/follow-up/history/chart, shared components) + `routes/HomePage.tsx` + `routes/ReviewsPage.tsx`. **No** `packages/shared/**`, `packages/storage/**`, `apps/api`, `db/`, `templates/`, `scripts/`, `apps/web/package.json`, root manifest or `pnpm-lock.yaml` change (measured 0) |
| Scope | **7B + 7C only**; **7A was already delivered (DR-03)**; **no 7D** (Phase 8) and **no 7E** (Phase 9) surface exists (`grep` → 0 hits) |
| State file | `docs/reports/phase-07/state.md` → **`awaiting_owner`** |
| Report | `docs/reports/phase-07/phase-report.md` |
| Owner action | **`OA-10`** — accept or override the recorded Phase 07 defaults (`docs/reports/owner-actions.md` §"Phase 07 owner review") |
| Time | **4 h active target not certifiable**: measured wall span `2026-12-22 17:42:45` → `2026-12-23 12:06:32` (+07:00) = **18 h 23 min 47 s**, which includes an unattended overnight gap; the logged span is **17 h 37 min 14 s**; the phase-end tail is uninstrumented and **0 of 13 pre-closeout rows carry active minutes** (phase-report §Time) |

## Regression evidence (QA, verdict PASS WITH NOTES, 0 product defects)

- **The committed state and the measured state are now the same.** At the committed F04 HEAD `d3cc381`
  alone the guard layer was **red: 8 failing subtests in 5 files** (1250 / 1258) — all stale QA-owned pins
  caused by legitimate Phase 07 additions, **not a product regression**, and only 1 of the 5 files had
  been recorded by F04 QA (`D-07-R-01`). The one permitted re-pin pass (5 `tests/**` files, `+30 / −6`,
  exact and additive/stricter, nothing deleted/skipped/lowered) is **committed at `aa7a82e`**, so the
  layer is **1258 `node --test` assertions with zero `not ok`** on the branch HEAD itself.
- Fresh clone **outside** the repository (`git clone --no-hardlinks`), `git status --porcelain` **0 lines**
  before the first command, measured pristine and with the QA-only diff applied; no `git` write, no
  deploy, no secret command, no network beyond a store-backed `pnpm install --frozen-lockfile`.
- Root: install 0 · lint 0 · format 0 · **typecheck 8 `Done`** · `pnpm test` **112 files / 2607 tests in
  all four `NODE_ENV` values** (unset, `development`, `test`, `production`) · build 0 (worker 362.21 kB,
  CSS 9.14 kB │ gzip 2.71, main **624.70 kB** │ gzip 194.20, precache 8 / **973.39 KiB**; identical hashes
  in working tree and clone → `B-07-09`) · `pnpm test:e2e` 0 (Phase 9 placeholder).
- Durable guard layer: `tests/f01…f07` = **78 / 38 / 76 / 122 / 89 / 56 / 56 = 515**, `tests/phase-02…07`
  = **269 / 207 / 148 / 57 / 62 = 743** → **1258, zero `not ok`**.
- Isolated runners: phase-02 **47 / 2372**, phase-03 **44 / 742**, phase-04 **48 / 1100**, phase-05
  **29 / 553**, phase-06 **27 / 142**, phase-07 **31 / 184**. QA caps held (49 / 48 / 49 / 38 Vitest;
  5 guard files). No mutation testing; no timezone matrix.
- **All 16 Phase 7 acceptance rows PASS** on independent evidence (`phase-report.md` §"Phase 7 acceptance
  criteria"): 7B run review (quick ≤ 6 taps, details, pain block, skipped), drafts/restore/edit, pending
  derivation + Home card/badge/late label/7-day window, 7C strength (templates A/B/C, sets, prefill, skip,
  effort bounds, interaction count 27 ≤ 40), after-session review, next-morning follow-up matrix, history
  + inline-SVG chart, **375 px / 44 px / keyboard / no colour-only**, single translation source, **no
  network, no AI, no new dependency, no route/nav change, 7D and 7E absent**, and AC-F04-9.
- Out of scope by decision, not omission: 7D derived signals/rules R15-R22 (Phase 8), 7E dashboard/Trends/
  Advice (Phase 9), demo reviews (Phase 11), AI, Strava, real-browser e2e / Playwright (`B-07-02` /
  `B-06-11`, Phase 9), mutation testing, timezone matrix, per-feature clones.

## Backlog at this gate

**Closed (7):** **`B-07-15`** (the QA re-pin diff + the regression report, committed at `aa7a82e` — the one
item that blocked this gate), **`B-07-14`** (stale zod allowlist in `tests/f03/source-guards.test.mjs`,
23/23 zero `not ok`; PM-owned omission closed in the one re-pin pass), **`B-07-09`** (bundle/precache
baseline recorded and reproduced identically in the clone), **`B-07-04`** / **`B-07-08`** / **`B-07-12`** /
**`B-07-13`** (F01–F04 commits present at HEAD; the clone halves discharged by the one fresh clone).
`B-07-10` / `B-07-11` re-verified CLOSED; defect `D-07-R-01` closed in the pass.

**Open, non-blocking (6, each owned by a later phase):** **`B-07-01`** (pending window anchored on the
session's local noon — **Phase 9/10**, real session times), **`B-07-02`** (**Phase 9** real-browser e2e for
both screens; joins `B-06-11`), **`B-07-03`** (strength weights start empty — **Phase 11 / owner**),
**`B-07-05`** (`late` label vs the stored 2-dp `lateByHours`, mismatch window < 18 ms), **`B-07-06`**
(two-pass `Intl` at a local-midnight DST switch — no test zone affected, **Phase 9/10**), **`B-07-07`**
(**Phase 9** — `HomePage.tsx:78` builds the browser review services in the render body; accepted as-is at
F04 because no AC fails and no user-visible defect exists; the Phase 9 card must name
`HomePage.tsx`). Carried Phase 01–06 items stay open; **no earlier item reopens**.

## Owner review — what to do next

1. Read this gate, `phase-report.md` (incl. **§Time**), `phase-regression-report.md`, `plan.md`,
   `state.md`, `backlog.md` and `decisions.md` (**DR-83 … DR-94**); feature detail as needed
   (`features/F01…F04` cards, dev reports, test reports, gates).
2. Answer **`OA-10`**: accept or override **DR-83** (scope: 7B + 7C only, four cards, **no
   `packages/**` change**), **DR-84** (no new route/nav — `/reviews` hosts both flows via `?review=`/
   `?strength=`, Home hosts the cards), **DR-85** (**jsdom instead of Playwright** for §7B/§7C; real e2e
   stays Phase 9), **DR-86** (`ReviewServices`/`ReviewStore` seam, `drafts` record shape, save semantics),
   **DR-87** (**the noon anchor** for the pending window; `STRENGTH_TEMPLATES` in `apps/web`; the
   translation split), **DR-88** (test layout, caps, pre-authorized pins, one re-pin pass, one regression,
   one clone), **DR-89 / DR-90 / DR-91 / DR-92 / DR-93** (the four feature gates and their rulings, incl.
   **`B-07-07` → Phase 9**), and **DR-94** (this gate). **Recommended default: accept as recorded.**
3. Acknowledge the **six open non-blocking items** above and the **time-log result** (§Time of the report:
   measured wall span 18 h 23 min 47 s incl. an unattended overnight gap, logged span 17 h 37 min 14 s,
   phase-end tail uninstrumented, **0 of 13 pre-closeout rows carry active minutes** → the 4 h active target is **not
   certifiable**).
4. Record the decision: **approve** → write `docs/reports/phase-07/OWNER_APPROVED.md` (date,
   `Decision: APPROVED`, owner notes, `Authorized next phase: 08`), after which the orchestrator merges
   `phase-07-reviews` into `integration` (**no milestone tag**) and `/phase 8` becomes allowed;
   **reject / request changes** → write notes in `docs/reports/owner-feedback.md`; the phase stays on the
   branch and PM opens a rework loop from the feedback.

**No `OWNER_APPROVED.md` exists** (PM never creates it), nothing is merged into `integration` or `main`,
no tag exists, no deploy or secret command was run, and no code, test, config or git action was taken by
PM at this gate.
