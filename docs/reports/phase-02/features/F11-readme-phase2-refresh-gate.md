# F11 Gate

- Result: **ACCEPT**
- Rework loop: **0** of max 3 (no F11 rework needed, none requested)
- Evidence checked: the F11 card (`features/F11-readme-phase2-refresh.md`), the dev report
  (`features/F11-readme-phase2-refresh-dev-report.md`), the QA test report
  (`features/F11-readme-phase2-refresh-test-report.md`, verdict **PASS WITH NOTES**, **0
  blocker / 0 major / 1 minor `D-01-F11-1`**), QA's command matrix, the `README.md` diff
  description (`21 11`), the F11 QA suite (`tests/phase-02/f11-readme-phase2-refresh/**`,
  19 tests + the `f11-phase1-baseline.md` fixture), and the fresh-clone run at `5db4d7e`
- Open defects: **1 minor `D-01-F11-1`** — a **pre-existing QA-owned guard**, not F11 code →
  **fixed now, QA-only, scoped** (**`B-02-20`**, DR-35 B). Not backlogged and not an F11 rework.
  No F11 code, README paragraph or QA-owned F11 assertion is affected by it: F11 is **ACCEPT at
  rework loop 0**, 6/6 ACs PASS, `tests/f07` **56/56** with no edit.
- Next: **Phase 02 completion** — orchestrator commits F11, QA applies the authorized
  `D-01-F11-1` scope fix, orchestrator commits the fix, **QA fresh-clone re-check at that HEAD
  (closes `B-02-20` + `B-02-21` + the ten outstanding `B-02-02`…`B-02-19` items in one clone)**,
  then the **full phase regression** → `docs/reports/phase-02/phase-report.md` +
  `phase-gate.md` → **`awaiting_owner`**.

## Decision — ACCEPT

1. **Every F11 acceptance criterion passes with automated evidence.** 6/6 ACs PASS
   (AC-F11-1…AC-F11-6). The QA guard `tests/phase-02/f11-readme-phase2-refresh/
   f11-readme-phase2.test.mjs` was written from the card **before** the delivered diff shape was
   read: **19 `node:test` guards** (7 acceptance tests + 12 negative controls), **19/19 ×3 runs,
   0 `not ok`**, and it **fails on the committed Phase 01 README** fixture
   (`f11-phase1-baseline.md`, `git show HEAD:README.md`) — so the guard bites in both
   directions. The 12 negative controls reject: a restored placeholder layout line, a missing
   `StorageAdapter`/`mergeRecords`, an edited "Root tooling files" paragraph, a mutated summary
   claiming the plan generator/fitness model/dashboard UI ship now, `six placeholder`, the old
   `schemas, units, storage contracts … (Phases 2–11)` bullet, a dropped e2e notice bullet, a
   12th `pnpm` command (the Phase 2 QA runner), a `.env` instruction, an `API_KEY=…` assignment,
   `.env.example`, an external URL, an unknown `@coach/ghost` / `--filter @coach/ghost`, and
   every edit to an unchanged section.
2. **Scope is exactly the card.** `git diff --numstat -- README.md` = **`21 11`** and touches
   only the three permitted regions: the opening summary paragraph, the two
   `packages/shared/` + `packages/storage/` layout lines, and the "what exists" section
   (heading + 2 added bullets + the workspace and training-logic bullets). `## Prerequisites`
   (the negated `.env` sentence), `## Install`, `## Run both dev servers`, `## Run one app in
   dev`, `## Checks`, `### Manual browser checks`, `## End-to-end tests`, `## Worker dry-run`,
   `## Deploy (owner only)` and the 11-row `## Root scripts` table are **byte-identical** to the
   Phase 01 baseline (pinned by `checkUnchangedSections` / `checkSectionOrder`, 16 anchors).
   No code, config, lockfile, root script or test edited by the developer; `tests/**` untouched
   (in particular `tests/f07/**`); `.openidea/` and the pre-existing
   `.commandcode/taste/taste.md` modification untouched.
3. **The F07 README contract holds with no test edit.** `node --test tests/f07/*.test.mjs` →
   **`# tests 56 / # pass 56 / # fail 0`, 0 `not ok`** in the working tree **and** in the fresh
   clone, and `git diff --numstat -- tests` was empty before QA's own additions. No `tests/f07`
   adaptation was needed or made (AC-F11-4 satisfied exactly as the card intended).
   The `pnpm` inventory stays **exactly 11** names in both directions (probe
   `count=11 → build, deploy:api, deploy:web, dev, dev:api, dev:web, format:check, lint, test,
   test:e2e, typecheck`), the single `.env` line is the negated Phase 1 sentence byte-identical,
   URLs are localhost-only (`http://localhost:5173` ×3, `http://localhost:8787`,
   `http://localhost:8787/api/health`), every `@coach/*` and `--filter` token resolves to a real
   workspace manifest (8 packages), and the owner-only deploy boundary + Phase 9 e2e notice are
   intact. The privacy statements ("M1 stores training data only on the device", "Worker serves
   only `GET /api/health`") are unchanged.
4. **Honesty of the two lists.** "Exists now" gains exactly the shared schemas/units/date
   helpers/review enums + English translation bullet and the storage-contract
   (`StorageAdapter` + `mergeRecords`) bullet; "Does not exist yet" drops
   `schemas, units, storage contracts` and keeps every later phase (fitness model, plan
   generator, local database, activity import, check-ins, rule engine, onboarding/dashboard UI,
   demo-data generator, accounts/cloud, AI, Playwright) with the phase range corrected to
   `Phases 3–11`. The summary says **four** placeholder packages, not six. Both dev-report
   assumptions (`six placeholder` → "two real / four placeholder"; `Phases 2–11` → `Phases 3–11`)
   are the honest reading of REQ-F11-1/REQ-F11-3 and are **accepted**; the Phase 2 QA runner is
   deliberately **not** documented (REQ-F11-3 / DR-21) so the 11-script inventory stays intact.
5. **Root gauntlet green**, working tree and fresh clone at `5db4d7e`
   (`phase-02: storage adapter and merge [F10]`): `pnpm install --frozen-lockfile` 0 (`Lockfile
   is up to date`), `pnpm lint` 0, `pnpm typecheck` **8** `Done`, `pnpm test` **49 files / 1140
   tests** under `NODE_ENV` unset, `development`, `test` and `production`, `pnpm format:check` 0,
   `pnpm build` = pinned baseline (`dist/index.html` 0.57 kB, CSS 7.22 kB, JS 348.14 kB │ gzip
   108.18 kB, PWA artifacts, precache 7 entries / 347.71 KiB), `pnpm test:e2e` 0 with the
   one-line Phase 9 notice; `tests/f01` **76/76**, `tests/f02` 38/38, `tests/f03` 76/76,
   `tests/f04` **121/121**, `tests/f05` 89/89, `tests/f06` 56/56, `tests/f07` 56/56
   (**512/512**, 0 `not ok`); QA Phase 02 Vitest **2371/2371** (47 files) ×3 isolated; Phase 02
   node guards **264/264** in the working tree (245 committed + 19 F11). Every `node --test`
   claim checked for `not ok` lines — **0** except the fresh-clone defect below (**DR-33 C**
   satisfied). The README is `*.md` (Prettier-ignored), so no formatting fallout.
6. **The one fresh-clone failure is not F11 and not code.** In the clone,
   `node --test tests/phase-02/f*/*.test.mjs` → **245 tests / 243 pass / 2 fail**, 1 `not ok`
   line, `f01-vite-ignore-config.test.mjs` **12/14** (`D-01-F11-1`, opened at
   `e1eae9e [F01]`):
   - `the cache directory is still present and non-empty (not deleted by any agent)` asserts
     `existsSync(apps/web/.vite)` — an **untracked, git-ignored Vite cache cannot exist in a
     fresh clone**;
   - `git check-ignore matches apps/web/.vite through the .vite/ .gitignore line` probes
     `apps/web/.vite` **without a trailing slash** — git exits 1 for a non-existent path against
     a directory-only pattern (`apps/web/.vite/` exits 0 and prints `.gitignore:10:.vite/`), so
     the **configuration is correct** and the **probe form** is wrong.
   Working tree with the cache present is 14/14 and 264/264. No production, config or
   `.gitignore` change is needed — the guard is test-owned. **F11's README, its QA suite and the
   `tests/f07` guard are unaffected: F11 is ACCEPT.**

## Authorized fix — `D-01-F11-1` (QA-only, scoping-only; `B-02-20`)

Not a rework loop, not backlogged (same class as `D-01-F09-1` / `B-02-17`, which was fixed in the
next QA pass and closed at the F10 gate). **QA-owned, one file:**
`tests/phase-02/f01-record-envelope-and-ulid/f01-vite-ignore-config.test.mjs`. No developer
action, no production/config/`.gitignore`/root-script edit, no `tests/f07` or F11-suite edit.

1. **Cache-presence test becomes working-tree-aware** (`describe('AC-F01-18 …')`). When
   `apps/web/.vite` exists, **every current assertion stays verbatim** (`existsSync`,
   `statSync().isDirectory()`, non-empty file walk, `deps/_metadata.json` present, at least one
   generated `.js` bundle). When the directory is **absent** (a fresh clone), the test must still
   **run and pass** (no `skip`, no `todo`, no early `return` that asserts nothing) and must
   assert a real, non-vacuous invariant — the recommended default is that `git ls-files
   apps/web/.vite` is empty (no cache file is tracked) — with the branch taken visible in the
   assertion message or test name so a report shows which branch ran. The "the cache is never
   deleted by an agent" invariant (DR-22) stays asserted whenever the directory exists; the
   directory must not be created, deleted or edited by any agent.
2. **Ignore-rule probe becomes path-existence-independent.** Keep the three probes' semantics —
   the cache directory, a nested child under it, and a root-level `.vite` entry — each exiting 0
   and each printing a line matching `^\.gitignore:\d+:\.vite/`. Use the **trailing-slash
   directory form** for the directory probe (`apps/web/.vite/`) and/or `--no-index` where a
   path-independent probe is needed, so the assertion holds **both** in a fresh clone and in a
   working tree with the cache present. **Nothing may be deleted or loosened**: the
   `.gitignore:\d+:\.vite/` line-format pin and the probe list's coverage stay, the sibling
   `the nine Phase 01 gitignore patterns still match, and source does not` test and the
   `.openidea must stay out of .gitignore (DR-22)` pin stay **byte-identical**, and the
   `AC-F01-15`/`AC-F01-17` describes (`assertSingleAddedLine`, the probe copy under
   `os.tmpdir()`) are untouched.
3. **Bite proof in the clone.** QA must show the fixed clone-path assertion **still fails** when
   the `.vite/` line is removed from `.gitignore` (a throwaway copy or the existing probe
   pattern) — an assertion that cannot fail is not a guard.
4. **Closure condition (evidence in the next QA report, recorded at the Phase 02 gate):** in a
   fresh `git clone` at a HEAD containing F11 **and** this fix —
   `node --test tests/phase-02/f01-record-envelope-and-ulid/f01-vite-ignore-config.test.mjs`
   exits 0 with `# fail 0` and **0 `not ok`**; the whole Phase 02 guard run
   `node --test tests/phase-02/f*/*.test.mjs` → **264/264** (245 pre-F11 + 19 F11) with **zero
   `not ok`** lines; the working tree with the cache present returns the same counts. The
   file's own count is reported **as measured** (default expectation **14** — an assertion-level
   change inside the two existing `it`s; adding a test is allowed, never tuning a count to hit a
   number — DR-33 B precedent). Must close **before the Phase 02 gate**.

## PM rulings on the QA notes

- **N1 — one concurrent-load run of the phase-02 Vitest runner reported 2369/2371** (two
  10,000-case property suites — `f09-property.test.ts` "10,000 seeded pain lists" and
  `f10-merge-property.test.ts` — timed out at the 5 s default while `pnpm build`, the phase-01
  regression and the runner ran concurrently; isolated ×3 → **2371/2371** each, durations
  3.6–4.0 s and 2.4–2.8 s). **Ruled: accepted as-is, no Phase 2 test edit.** This is a
  harness-load observation, not a flake in the documented sequential usage and not an F11
  effect. **Action for the phase regression:** run the phase-02 Vitest runner **isolated** (as
  documented in DR-21 and as QA did) — do not run it concurrently with `pnpm build` and the
  phase-01 suites. Recorded non-blocking in **`B-02-22`** (a QA-owned `testTimeout` bump belongs
  to a later card, if it is ever needed).
- **N2 — F11 is uncommitted** (the clone's README is the Phase 01 README and
  `tests/phase-02/f11-*` is absent). **Ruled: expected; the commit is now AUTHORIZED** →
  **`B-02-21`**. PM assigns `B-02-20` to the `D-01-F11-1` fix (it closes first) and `B-02-21` to
  the F11 commit + fresh-clone re-check, rather than QA's suggested single `B-02-20`.
  Recommended order: (1) orchestrator commits F11 (explicit paths), (2) QA applies the
  authorized fix, (3) orchestrator commits the fix, (4) QA's fresh-clone re-check at that final
  HEAD. One clone at the final HEAD covers the F11 delta **and** closes `B-02-20` + `B-02-21`
  together with the ten outstanding `B-02-02`/`B-02-03`/`B-02-04`/`B-02-07`/`B-02-09`/`B-02-11`/
  `B-02-13`/`B-02-15`/`B-02-16`/`B-02-19`. A single combined commit is acceptable **only** if
  the fresh clone is at a HEAD that contains both README and the fix.
- **N3 — `D-01-F11-1` is a QA-owned test defect, not F11 code.** **Ruled: correct, and QA
  correctly did not edit the file mid-pass (DR-10 rule 1 / DR-14 item 5).** The fix is
  authorized here (§Authorized fix) and is **scoping-only**: the configuration it guards is
  correct in the clone (`git check-ignore -v apps/web/.vite/` → `.gitignore:10:.vite/`, exit 0).
- **N4 — every dev-report claim reproduced.** **Ruled: accepted**; no mismatch, no action.

## Records

- **DR-35** (new, in `docs/reports/decisions.md`) — F11 ACCEPT at rework loop 0: the QA-owned
  `D-01-F11-1` fix authorized (scoping-only terms above), notes N1–N4 ruled,
  `B-02-20`/`B-02-21` authorized, `B-02-22` opened non-blocking, F11 card's QA-owned line
  amended to name the authorized file.
- **`B-02-20` — new, QA-only, AUTHORIZED, must close before the Phase 02 gate**:
  `D-01-F11-1` (the two clone-fragile assertions in
  `tests/phase-02/f01-record-envelope-and-ulid/f01-vite-ignore-config.test.mjs`), terms and
  closure condition above. Not a rework; F11 does not reopen; no developer action.
- **`B-02-21` — new, commit AUTHORIZED, must close before the Phase 02 gate**: F11 is
  uncommitted. Orchestrator commit `phase-02: README Phase 2 refresh [F11]` — **explicit paths
  only, never `git add -A`** (so `apps/web/.vite/`, `.openidea/` and the pre-existing
  `.commandcode/taste/taste.md` modification stay out): `README.md`,
  `tests/phase-02/f11-readme-phase2-refresh/**`, the F11 reports (card, dev report, test report,
  this gate) and the PM doc updates. Then the authorized fix → commit
  `phase-02: clone-safe f01 vite-ignore guard [gate]`: `tests/phase-02/f01-record-envelope-and-
  ulid/f01-vite-ignore-config.test.mjs`, the QA test-report addendum and the PM doc updates.
  Then QA's fresh-clone re-check at that HEAD (numbers below).
- **`B-02-22` — new, non-blocking**: N1 (10,000-case property suites at the 5 s Vitest default
  under concurrent load; a `testTimeout` bump is a QA-owned future card). Phase 02 regression
  runs the phase-02 runner isolated.
- **`B-02-02` / `B-02-03` / `B-02-04` / `B-02-07` / `B-02-09` / `B-02-11` / `B-02-13` /
  `B-02-15` / `B-02-16` / `B-02-19` — still OPEN, none closed by this pass.** Every expected
  cumulative number matched in the fresh clone at `5db4d7e` (install, lint, typecheck 8 `Done`,
  `pnpm test` 49/1140 ×4, format, build baseline, `test:e2e` 0, `tests/f01` 76/76, `f02`…`f07`
  512/512, QA Vitest 2371/2371, barrel pin 103) **except** the Phase 02 node guard run
  (243/245) — i.e. they are blocked **only** by `D-01-F11-1`. One clone at the post-fix HEAD
  closes all ten (QA's table).
- **`B-02-05` / `B-02-08` / `B-02-10` / `B-02-12` / `B-02-18` — unchanged, non-blocking.** F11 is
  docs-only: it adds no free-text field, no enum, no schema and no storage behaviour, so
  `B-02-08`/`B-02-12`/`B-02-18` gain no new member.
- **`B-01-01` / `B-02-01` / `B-02-06` / `B-02-14` / `B-02-17` — closed, not reopened.** Standing
  gate checks applied: `pnpm typecheck` **8** `Done`; four-environment `pnpm test`; **zero
  `not ok`** lines on every `node --test` claim.
- **Card amendment (PM-owned file):** `features/F11-readme-phase2-refresh.md` "QA-owned only"
  line now also names
  `tests/phase-02/f01-record-envelope-and-ulid/f01-vite-ignore-config.test.mjs` for the
  authorized `D-01-F11-1` fix — the `D-01-F06-1` class prevention. No requirement, AC or scope
  changed.
- **PM doc edits at this gate** (this gate, the F11 card's QA-owned line, `state.md`,
  `status.md`, `backlog.md`, `decisions.md` DR-35, `memory-bank/**`) are documentation only — no
  code, config or test touched.

## Fresh-Clone Re-check (`B-02-20` + `B-02-21` + the ten outstanding items, at the post-fix HEAD)

Expected from a fresh `git clone --no-hardlinks` at a HEAD containing F11 **and** the
`D-01-F11-1` fix: clone `git status --porcelain` empty before and after install (no `.vite`, no
`.openidea/`, no `taste.md` change); `pnpm install --frozen-lockfile` 0; `pnpm lint` 0;
`pnpm typecheck` 0 with **8** `Done`; `pnpm test` **49 files / 1140 tests** under `NODE_ENV`
unset, `development`, `test`, `production`; `pnpm format:check` 0; `pnpm build` = pinned
baseline (`dist/index.html` 0.57 kB, CSS 7.22 kB, JS 348.14 kB │ gzip 108.18 kB, PWA artifacts,
precache 7 entries / 347.71 KiB); `pnpm test:e2e` 0 with the one-line Phase 9 notice;
`tests/f01` **76/76**, `tests/f02` 38/38, `tests/f03` 76/76, `tests/f04` **121/121**, `tests/f05`
89/89, `tests/f06` 56/56, `tests/f07` 56/56 (**512/512**, 0 `not ok`); QA Phase 02 Vitest
**2371/2371** (47 files, run **isolated**); QA Phase 02 `node --test`
**264/264 with zero `not ok`** (245 + 19 F11, incl. `f01-vite-ignore-config` **14/14** on its
clone branch and `f02-source-scan` **14/14**); F11 suite **19/19** with 0 `not ok`; barrel pin
**103**; `packages/shared/src` **51** files; `packages/storage` **4 files / 51 tests**; the
clone's `README.md` is the **Phase 2** README (F11 committed).

## Regression State At This Gate

- **No red F11 suite and no red Phase 01 suite in the working tree.** F11 QA **19/19** ×3 with 0
  `not ok`; `tests/f01` **76/76**, `tests/f02` 38/38, `tests/f03` 76/76, `tests/f04` **121/121**,
  `tests/f05` 89/89, `tests/f06` 56/56, `tests/f07` 56/56 (**512/512**); Phase 02 QA Vitest
  **2371/2371** (47 files) ×3 isolated; Phase 02 node guards **264/264** with 0 `not ok`; root
  `pnpm test` **49 files / 1140 tests** ×4 `NODE_ENV`; `pnpm typecheck` **8** `Done`;
  `pnpm lint` / `pnpm format:check` 0; `pnpm build` = pinned baseline.
- **One red guard in a fresh clone only** — `D-01-F11-1` (`f01-vite-ignore-config`, 12/14,
  243/245), pre-existing since `e1eae9e [F01]`, QA-only fix authorized (**`B-02-20`**); it does
  not reopen F01 (accepted at the F01 gate on working-tree evidence) and it does not block this
  ACCEPT. **It must be fixed and re-verified from a clone before the Phase 02 gate** — a QA suite
  cannot be red at the phase gate (`B-01-06` precedent).
- Guard pins green and unchanged by F11: `packages/shared/src` **51**, barrel **103**,
  `packages/storage` exact flat 8-file `src` set; F11 invalidated **no** `tests/f01`…`f07` guard
  and **no** `tests/phase-02` package-wide source scan (DR-32/DR-33 E re-check holds by
  measurement: `git diff --numstat -- tests` empty before QA's own F11 files).
- **All eleven Phase 02 features are ACCEPT** (F01–F07, F09, F10 at rework loop 0; **F08 at
  rework loop 1**). The phase proceeds to **phase completion** — QA full regression, phase
  report, phase gate, `awaiting_owner`. PM never writes `OWNER_APPROVED.md`.
