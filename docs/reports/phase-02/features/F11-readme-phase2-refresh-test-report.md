# F11 Test Report

## Scope

F11 — `README.md` Phase 2 refresh (workspace layout + what-exists lists only), card
`docs/reports/phase-02/features/F11-readme-phase2-refresh.md`, requirements REQ-F11-1..6,
acceptance criteria AC-F11-1..6, plus the `decisions.md` rules the card cites (DR-13 B/C,
DR-14, DR-16, DR-20, DR-21) and the dev report
`docs/reports/phase-02/features/F11-readme-phase2-refresh-dev-report.md`.

QA pass covers:

1. An independent acceptance guard for every F11 AC written from the card, the Phase 01
   baseline README and the *card's* rules (before reviewing the delivered diff shape):
   `tests/phase-02/f11-readme-phase2-refresh/f11-readme-phase2.test.mjs` (19 `node:test`
   tests in 2 suites) with the committed pre-F11 README as fixture
   `f11-phase1-baseline.md` (`git show HEAD:README.md` at `5db4d7e` — the "baseline to diff
   against" named by the card).
2. Verification that no `tests/f07` adaptation is needed: `tests/f07/**` is **untouched**
   and **56/56** (card AC-F11-4; `git diff --numstat -- tests` empty).
3. The root gauntlet from the working tree and from a **fresh `git clone`** at committed
   HEAD `5db4d7e` (`phase-02: storage adapter and merge [F10]`), recording the fresh-clone
   status of backlog items `B-02-02`, `B-02-03`, `B-02-04`, `B-02-07`, `B-02-09`, `B-02-11`,
   `B-02-13`, `B-02-15`, `B-02-16`, `B-02-19`.

QA never edited production code, config, lockfile, PM docs, `.openidea/` or
`.commandcode/taste/taste.md`. F11 is **uncommitted** in the working tree, so all F11
README evidence is working-tree evidence; the fresh clone verifies F01–F10 at `5db4d7e`.

### QA-owned files added

| File | Change |
|---|---|
| `tests/phase-02/f11-readme-phase2-refresh/f11-phase1-baseline.md` | new — fixture: committed pre-F11 README (`git show HEAD:README.md`) |
| `tests/phase-02/f11-readme-phase2-refresh/f11-readme-phase2.test.mjs` | new — 19 `node:test` guards: 7 acceptance tests (AC-F11-1..5 + combined validator + red-first baseline check) + 12 negative controls |

No existing QA file edited (`git diff --numstat -- tests` → empty). No `tests/f07` adaptation
was needed or made.

## Environment

- clean clone: **yes** — fresh `git clone --no-hardlinks .` at
  `5db4d7e137592dc42dd496dc937f6576f131855a` (`phase-02: storage adapter and merge [F10]`);
  clone `git status --porcelain` empty before and after install; no `.openidea/`, no
  `apps/web/.vite/`, no `.commandcode/taste/taste.md` change in the clone.
- working tree (F11 evidence): branch `phase-02-shared-schemas` at `5db4d7e` + uncommitted
  F11 change (`README.md` 21 insertions / 11 deletions) + this QA pass.
- `git status --porcelain` before QA work: ` M .commandcode/taste/taste.md` (pre-existing,
  untouched), ` M README.md` (F11), `?? .openidea/` (untouched), `??`
  `F11-readme-phase2-refresh-dev-report.md` (dev report).
- Node `v22.19.0`, pnpm `10.18.0`, vitest `3.2.7`.
- `README.md` diff (`git diff --numstat -- README.md` → `21 11`; `git diff -- README.md`)
  touches only: the opening summary paragraph, the two `packages/shared/` + `packages/storage/`
  layout lines, and the "what exists" section (heading + 2 added bullets + workspace and
  training-logic bullets). Nothing else.

## Acceptance Evidence

| Criterion | Test or command | Result | Evidence |
|---|---|---|---|
| AC-F11-1 layout describes `packages/shared` (zod schemas, units/date helpers, review enums + English translation) and `packages/storage` (`StorageAdapter` + `mergeRecords`), neither placeholder; other four package lines and all `apps/`/`db/`/`scripts/`/`docs/`/`tests/` lines unchanged | `f11-readme-phase2.test.mjs` → `AC-F11-1` (via `checkLayout`: exact deep-equal of every non-shared/storage layout line against the Phase 01 baseline + keyword pins + "Root tooling files" paragraph unchanged) | **PASS** | `ok 1 - AC-F11-1: layout describes packages/shared and packages/storage, others unchanged`; delivered lines: `shared/ @coach/shared — zod schemas, units/date helpers, review enums + English translation`, `storage/ @coach/storage — StorageAdapter interface and mergeRecords`; negative controls reject a restored placeholder line, a missing `StorageAdapter`/`mergeRecords`, and an edited Root-tooling paragraph |
| AC-F11-2 summary states the Phase 2 state, no longer calls all six packages placeholders, claims no training logic / UI | `f11-readme-phase2.test.mjs` → `AC-F11-2` (`checkSummary`) | **PASS** | `ok 2 - AC-F11-2: summary states the post-Phase 2 workspace without false claims`; pins Phase 2, `apps/web`, `apps/api`, `packages/*`, `db/migrations`, routes, `GET /api/health`, `packages/shared` + zod/schemas/units/date/review enums/English translation, `packages/storage` + `StorageAdapter`/`mergeRecords`, `four … placeholder`, `no training logic`; rejects `six … placeholder` and any fitness-model/plan-generator/dashboard claim. Negative controls: mutated summary claiming `the plan generator, fitness model and dashboard UI ship now` and `six placeholder` both rejected |
| AC-F11-3 "what exists" lists the shared schemas/helpers/review enums and the storage contract; "does not exist yet" drops schemas/units/storage contracts yet names every later phase | `f11-readme-phase2.test.mjs` → `AC-F11-3` (`checkWhatExists`) | **PASS** | `ok 3 - AC-F11-3: what-exists lists shared + storage and fixes the does-not-exist list`; shared bullet and storage bullet found; workspace bullet no longer `six placeholder`; all other Phase 1 "Exists now" bullets verbatim; training-logic bullet = fitness model … demo-data generator `(Phases 3–11)` with **no** `schemas`/`units`/`storage contracts`; Accounts/cloud (12–17), AI (18–23) and Playwright (Phase 9) bullets verbatim. Negative controls reject restoring `schemas, units, storage contracts … (Phases 2–11)` and dropping the e2e notice bullet |
| AC-F11-4 `tests/f07` **56/56** with no edit to `tests/f07/**` | `node --test tests/f07/*.test.mjs` (working tree and fresh clone) | **PASS** | `# tests 56 / # suites 7 / # pass 56 / # fail 0`, 0 `not ok` lines; `git diff --numstat -- tests` empty before QA additions; `tests/f07/**` byte-identical (untouched). Section order, Prerequisites `.env` sentence, e2e placeholder warning + Phase 9, owner-only deploy boundary and `@coach/*`/`--filter` resolution are additionally re-asserted independently by `checkUnchangedSections` / `checkSectionOrder` / `checkPackageReferences` — all PASS on the delivered README and on the Phase 01 baseline |
| AC-F11-5 no new `pnpm …` command, no `.env` instruction/assignment; README diff limited to the three permitted regions | `f11-readme-phase2.test.mjs` → `AC-F11-5` (`checkEnvAndSafety`, `checkScriptInventory`) + `git diff README.md` review | **PASS** | `ok 5 - AC-F11-5: no .env instruction, secret, assignment or external URL; no 12th pnpm command`; inventory probe: `scripts build,deploy:api,deploy:web,dev,dev:api,dev:web,format:check,lint,test,test:e2e,typecheck count=11`; `.env` lines: `['- No secrets and no \`.env\` files are needed in Phase 1.']` (single, negated, byte-identical to baseline); URLs only `http://localhost:5173` (×3), `http://localhost:8787`, `http://localhost:8787/api/health`; `@coach` names = all 8 real workspace packages; no `.env.example`/`.dev.vars`, no env assignment, no secret shape, no root env file, no raw deploy command; negative controls reject the Phase 2 QA runner line (`pnpm vitest run --config tests/phase-02/vitest.config.ts`), a `.env` instruction, `API_KEY=…` assignment, `.env.example`, an external URL, an unknown `@coach/ghost` / `--filter @coach/ghost` and every edit to an unchanged section |
| AC-F11-6 root `lint`, `typecheck` (8 `Done`), `test` ×4 `NODE_ENV`, `format:check`, `build` pass | root commands (working tree, table below) | **PASS** | `lint` exit 0; `typecheck` exit 0 with **8** `Done`; `pnpm test` **49 files / 1140 tests** under `NODE_ENV` unset, `development`, `test`, `production`; `format:check` exit 0 (`All matched files use Prettier code style!`); `build` exit 0 with pinned baseline (`dist/index.html` 0.57 kB, CSS 7.22 kB, JS 348.14 kB │ gzip 108.18 kB, precache 7 entries / 347.71 KiB) |

### Working-tree command log (reproduced independently)

| Command | Result | Output excerpt |
|---|---|---|
| `pnpm install --frozen-lockfile` | exit 0 | `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 592ms using pnpm v10.18.0`; lockfile unmodified |
| `pnpm lint` | exit 0 | no diagnostics (also after adding the F11 QA files) |
| `pnpm typecheck` | exit 0, **8** `Done` | `grep -c 'typecheck: Done'` → `8` |
| `env -u NODE_ENV pnpm test` | exit 0 | `Test Files 49 passed (49)` / `Tests 1140 passed (1140)` |
| `NODE_ENV=development pnpm test` | exit 0 | `Test Files 49 passed (49)` / `Tests 1140 passed (1140)` |
| `NODE_ENV=test pnpm test` | exit 0 | `Test Files 49 passed (49)` / `Tests 1140 passed (1140)` |
| `NODE_ENV=production pnpm test` | exit 0 | `Test Files 49 passed (49)` / `Tests 1140 passed (1140)` |
| `pnpm format:check` | exit 0 | `Checking formatting...` / `All matched files use Prettier code style!` (also after the F11 QA files) |
| `pnpm build` | exit 0 | `dist/registerSW.js 0.13 kB`, `dist/manifest.webmanifest 0.43 kB`, `dist/index.html 0.57 kB`, CSS `7.22 kB`, JS `348.14 kB │ gzip 108.18 kB`, `precache 7 entries (347.71 KiB)`, `dist/sw.js`, `dist/workbox-abeb32eb.js` |
| `pnpm test:e2e` | exit 0 | `test:e2e placeholder: the end-to-end suite is not implemented in Phase 1. Real browser e2e coverage (Playwright) arrives in Phase 9 (onboarding and dashboard UI). No tests were run and no results are reported.` |
| `node --test tests/f07/*.test.mjs` | exit 0 | `# tests 56 / # suites 7 / # pass 56 / # fail 0`, 0 `not ok` |
| `node --test tests/f01..f07/*.test.mjs` | all exit 0 | f01 **76/76**, f02 38/38, f03 76/76, f04 **121/121**, f05 89/89, f06 56/56, f07 56/56 — 0 `not ok` (512/512) |
| `node --test tests/phase-02/f11-readme-phase2-refresh/*.test.mjs` ×3 | exit 0 each | `# tests 19 / # pass 19 / # fail 0`, 0 `not ok` (3/3 identical) |
| `node --test tests/phase-02/f*/*.test.mjs` | exit 0 | `# tests 264 / # pass 264 / # fail 0`, 0 `not ok` (245 committed + 19 F11) |
| `pnpm vitest run --config tests/phase-02/vitest.config.ts` ×3 (isolated) | exit 0 each | `Test Files 47 passed (47)` / `Tests 2371 passed (2371)` ×3 (`not ok` = 0); see Note N1 for one concurrent-load timeout run |
| `git diff --numstat -- README.md` | — | `21 11 README.md` — only the three permitted regions |

## Fresh Clone Verification (`5db4d7e` — F01–F10 committed, F11 uncommitted)

Clone: `git clone --no-hardlinks . <scratchpad>/fresh-5db4d7e`; `git rev-parse HEAD` →
`5db4d7e137592dc42dd496dc937f6576f131855a`; `git log --oneline` shows the full feature
history: `e1eae9e [F01]`, `716c708 [F02]`, `95731a9 [F03]`, `e99a029 [F04]`, `3b36f35 [F05]`,
`6960f97 [F06]`, `966cfb4 [F07]`, `a6adfc0 [F08]`, `45161f2 [F09]`, `5db4d7e [F10]`;
`git status --porcelain` empty before and after install (no `.vite`, no `.openidea`, no
`taste.md` change in the clone; README in the clone is the **Phase 1** README and
`tests/phase-02/f11-*` is absent — F11 uncommitted, Note N2).

| Check | Expected from `B-02-19` (cumulative HEAD) | Measured in the clone | Result |
|---|---|---|---|
| clone clean before/after install | empty `git status --porcelain` | empty before and after | **PASS** |
| `pnpm install --frozen-lockfile` | exit 0 | exit 0 (`Done in 4.3s using pnpm v10.18.0`; lockfile unmodified; `git status` still empty) | **PASS** |
| `pnpm lint` | exit 0 | exit 0 | **PASS** |
| `pnpm typecheck` | exit 0, **8** `Done` | exit 0, `grep -c 'typecheck: Done'` → **8** | **PASS** |
| `pnpm test` `NODE_ENV` unset / `development` / `test` / `production` | **49 files / 1140 tests** each | 49/1140, 49/1140, 49/1140, 49/1140 (all exit 0); `packages/storage` 4 files / 51 tests (merge 36, types 8, adapter 4, index 3) | **PASS** |
| `pnpm format:check` | exit 0 | exit 0 (`All matched files use Prettier code style!`) | **PASS** |
| `pnpm build` | pinned baseline | `dist/index.html` 0.57 kB, CSS 7.22 kB, JS 348.14 kB │ gzip 108.18 kB, `manifest.webmanifest` 0.43 kB, `registerSW.js` 0.13 kB, `sw.js`, `workbox-abeb32eb.js`, precache 7 entries / 347.71 KiB | **PASS** |
| `pnpm test:e2e` | exit 0 + Phase 9 notice | exit 0 + one-line notice | **PASS** |
| `tests/f01` | **76/76** (`storage` positive pinning; `shared/src` pin 51) | 76/76, 0 `not ok` | **PASS** |
| `tests/f02`…`f07` | 38 / 76 / **121** / 89 / 56 / 56 | 38/38, 76/76, 121/121, 89/89, 56/56, 56/56 — 0 `not ok` (512 total) | **PASS** |
| QA Phase 02 Vitest | 47 files / **2371/2371** (f10 80) | `Test Files 47 passed (47)` / `Tests 2371 passed (2371)` | **PASS** |
| QA Phase 02 node guards | **245/245**, **zero `not ok`** (f10 33, `f02-source-scan` 14) | **245 tests / 243 pass / 2 fail**, **1 `not ok`**; `f01-vite-ignore-config.test.mjs` **12/14**; `f02-source-scan` 14/14, f10 33/33 | **FAIL — `D-01-F11-1`** |
| barrel pin 103 | present in `tests/phase-02/f01…/barrel.test.ts` | green inside the 2371 Vitest run | **PASS** |

### Outstanding fresh-clone backlog items — status at `5db4d7e`

| Item | Feature | Status after this clone |
|---|---|---|
| `B-02-02` | F01 | **not closed** — every F01-era number matched at cumulative HEAD (`tests/f01` 76/76, `shared/src` pin 51, root gauntlet green) **except** the committed phase-02 F01 guard `f01-vite-ignore-config.test.mjs`, which fails 2 subtests in a fresh clone (`D-01-F11-1`) |
| `B-02-03` | F02 | **not closed** — cumulative numbers matched (f02 38/38, `f02-source-scan` 14/14 incl. the `B-02-17` fix, QA Vitest 2371); same F01 guard blocker `D-01-F11-1` keeps the phase-02 guard run from 245/245 |
| `B-02-04` | F03 | **not closed** — cumulative numbers matched (f03 76/76, 49/1140 ×4); same `D-01-F11-1` blocker |
| `B-02-07` | F04 | **not closed** — cumulative numbers matched (f04 121/121, `B-02-06` stays closed); same `D-01-F11-1` blocker |
| `B-02-09` | F05 | **not closed** — cumulative numbers matched; same `D-01-F11-1` blocker |
| `B-02-11` | F06 | **not closed** — cumulative numbers matched; same `D-01-F11-1` blocker |
| `B-02-13` | F07 | **not closed** — cumulative numbers matched (`tests/f07` 56/56 unedited); same `D-01-F11-1` blocker |
| `B-02-15` | F08 | **not closed** — cumulative numbers matched; same `D-01-F11-1` blocker |
| `B-02-16` | F09 | **not closed** — F09 commit `45161f2` is in the clone history; `B-02-17` fix present (`f02-source-scan` 14/14), barrel pin 103 green, QA Vitest 2371/2371; same `D-01-F11-1` blocker |
| `B-02-19` | F10 | **not closed** — every `B-02-19` number matched **except** "QA Phase 02 `node --test` 245/245 with zero `not ok`" → measured 243/245 with 1 `not ok` (`D-01-F11-1`) |

Once `D-01-F11-1` is fixed QA-only and re-verified from a clone, one clone at the F10/F11
commit can close these together provided it also covers the F11 README/`tests/f11` delta
(Note N2).

## Extra Checks

- **security/XSS**: `checkEnvAndSafety` — no secret/credential shape, no `.env` instruction or
  assignment, no `.env.example`/`.dev.vars` file or mention, no root env file, no external URL
  (localhost only: `http://localhost:5173`, `http://localhost:8787`,
  `http://localhost:8787/api/health`, `http://localhost:5173/`), no raw deploy command
  (owner-only `pnpm deploy:api`/`deploy:web` or `--dry-run` only), no dependency-promotion
  command (`pnpm add`/`dlx`, `npx`, `npm install`). Negative controls prove each class fails
  the guard. No HTML/script payload added to the README.
- **offline / 375 px**: not applicable — docs-only feature, no UI/network/runtime change.
  The README's manual 375 px and offline checks stay byte-identical to Phase 1
  (`checkUnchangedSections`).
- **privacy invariants**: the README's "M1 stores training data only on the device" and
  "Worker serves only `GET /api/health`" statements are part of the byte-identical Phase 1
  bullets/sections (pinned by `checkWhatExists` preserved-bullet checks and
  `checkUnchangedSections`); no privacy change in the diff.
- **contract preservation**: `checkUnchangedSections` pins the exact bodies of Prerequisites,
  Install, Run both dev servers, Run one app in dev, Checks (incl. Manual browser checks),
  End-to-end tests, Worker dry-run, Deploy (owner only), Root scripts, and the "Root tooling
  files" paragraph against the Phase 01 baseline; `checkSectionOrder` pins the 16-anchor
  order; `checkScriptInventory` pins the exact 11-script set in both directions plus the
  root manifest. `checkPackageReferences` resolves every `@coach/*` token and every
  `--filter` target against real workspace manifests (all 8 packages; dry-run line exact).
- **determinism**: static file guards only — no clock, no randomness, no network, no sleeps;
  19/19 identical across 3 runs.
- **regression**: Phase 01 `tests/f01`…`f07` 512/512 with 0 `not ok` in the working tree and
  in the fresh clone; Phase 02 QA Vitest 2371/2371 ×3; Phase 02 node guards 264/264
  (working tree, includes 19 F11 tests); root `pnpm test` 49/1140 ×4 `NODE_ENV`.

## Notes (no defect)

- **N1 — QA property-test timeout headroom under concurrent load (pre-existing F09/F10
  suites, not F11).** In one run where I launched `pnpm build`, the phase-01 regression and
  the phase-02 Vitest runner **concurrently** on this machine, two 10,000-case property
  tests timed out at the 5000 ms default (`f09-property.test.ts` "10,000 seeded pain lists",
  `f10-merge-property.test.ts` 10,000 seeded cases), giving 2369/2371. Re-run **isolated
  three times** (the documented sequential usage): 2371/2371 each run, 0 failures; isolated
  durations 3.6–4.0 s (F10) and 2.4–2.8 s (F09) against the 5 s default timeout. Deterministic,
  not flaky in normal usage; recorded as a robustness observation for a future QA-owned
  `testTimeout` bump. F11 did not cause it (docs-only; the same suites were unaffected in the
  clone when run alone).
- **N2 — F11 is uncommitted.** The fresh clone's README is the Phase 1 README and
  `tests/phase-02/f11-readme-phase2-refresh/` is absent from `5db4d7e`. Orchestrator commit
  of `README.md` + the F11 QA files + the dev report (explicit paths only, never
  `git add -A`) and a fresh-clone re-check of the F11 state is a follow-up backlog item
  (`B-02-20` candidate).
- **N3 — `D-01-F11-1` is a QA-owned test defect, not F11 code.** The failing file
  `tests/phase-02/f01-record-envelope-and-ulid/f01-vite-ignore-config.test.mjs` was committed
  in `e1eae9e [F01]` and is outside the F11 Allowed Files; QA did not edit it in this pass.
  The configuration it guards is correct — in the clone, `git check-ignore -v
  apps/web/.vite/` (trailing slash) exits 0 and prints `.gitignore:10:.vite/`, and
  `apps/web/.vite` is absent because it is an untracked, git-ignored local cache. Working
  tree (cache present): 14/14. Recommended QA-only fix (needs PM authorization): treat the
  cache-presence assertion as local-cache-only (skip or alternate when the directory is
  absent) and probe the directory with a trailing slash or `--no-index` so the ignore rule
  is still pinned in a clone — no production/config change, no assertion lowered on a clone.
- **N4 — dev report claims reproduced.** Every command/claim in the F11 dev report matches
  my independent measurements (`install --frozen-lockfile` 0, `lint` 0, `typecheck` 8 `Done`,
  `test` 49/1140 ×4, `format:check` 0, `build` baseline, `test:e2e` placeholder, `tests/f07`
  56/56 with 0 `not ok`, 11-script inventory, single `.env` line, localhost-only URLs,
  `git diff --stat` README-only). No mismatch found.

## Defects

| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|
| D-01-F11-1 | minor | F11 card AC-F11-4 / `B-02-02`…`B-02-19` fresh-clone closure criteria ("QA Phase 02 `node --test` 245/245 with zero `not ok`"); QA-owned `tests/phase-02/f01-record-envelope-and-ulid/f01-vite-ignore-config.test.mjs` (`AC-F01-18`) | `git clone --no-hardlinks . <dir> && cd <dir> && node --test tests/phase-02/f*/*.test.mjs` (or `node --test tests/phase-02/f01-record-envelope-and-ulid/f01-vite-ignore-config.test.mjs`) at `5db4d7e` | **Expected:** every committed guard passes in a clean clone (245/245, zero `not ok`). **Actual:** 245 tests / 243 pass / **2 fail**, 1 suite `not ok` (`12/14`): (a) "the cache directory is still present and non-empty (not deleted by any agent)" asserts `existsSync(apps/web/.vite)` — the directory is an untracked git-ignored Vite cache that cannot exist in a clone; (b) "git check-ignore matches apps/web/.vite through the `.vite/` .gitignore line" asserts `git check-ignore -v apps/web/.vite` exits 0 — exits 1 for a non-existent path without a trailing slash (`apps/web/.vite/` exits 0 → `.gitignore:10:.vite/`, config correct). Pre-existing QA test defect since F01 (`e1eae9e`), not F11 production code; working tree with the cache present is 14/14 and 264/264. Blocks closing the outstanding fresh-clone backlog items; QA-only fix authorization requested, re-verify from a fresh clone before the Phase 02 gate |

## Verdict

**PASS WITH NOTES**

- 0 blocker, 0 major, **1 minor** defect (`D-01-F11-1`, a pre-existing QA-owned F01 guard that
  fails only in a fresh clone — not F11 code, no production/config change needed).
- All six F11 acceptance criteria PASS; no `tests/f07` adaptation was needed (`tests/f07`
  stays **56/56** with `tests/**` untouched before the QA additions); the README diff is
  limited to the three permitted regions (21 insertions / 11 deletions); the 11-script
  inventory, section order, Prerequisites `.env` sentence, e2e placeholder warning, owner-only
  deploy boundary and `@coach/*`/`--filter` resolution all hold; the F11 guard is proven to
  bite by 12 negative controls and by failing on the Phase 01 baseline README.
- Root gauntlet green from the working tree and from the fresh clone at `5db4d7e` (install,
  lint, typecheck 8 `Done`, test 49/1140 ×4 `NODE_ENV`, format, build baseline, e2e
  placeholder, `tests/f01`…`f07` 512/512, phase-02 Vitest 2371/2371).
- The **fresh-clone backlog items `B-02-02`/`03`/`04`/`07`/`09`/`11`/`13`/`15`/`16`/`19** are
  **NOT closed** by this pass: every expected number matched except the phase-02 node guard
  run (`243/245`, 1 `not ok`) caused by `D-01-F11-1`. PM ruling needed: authorize a QA-only
  fix of that F01 guard (no developer rework, no F11 rework), then re-verify from a fresh
  clone (together with the F11 commit, Note N2).
- Every `node --test` claim above was checked for `not ok` lines: `tests/f07` 0, `tests/f01…f07`
  0, F11 suite 0 (×3), phase-02 guard run in the working tree 0 (264/264); the fresh clone has
  **1** (`f01-vite-ignore-config`, `D-01-F11-1`).

## B-02-20 Closure Addendum — `D-01-F11-1` fixed (QA-only, authorized by DR-35 B)

- **Status: FIXED / VERIFIED.** One QA-owned file edited; no production, config, `.gitignore`,
  root-script, `tests/f07` or F11-suite change. This addendum supersedes the D-01-F11-1 /
  Note N3 closure status above.
- **File**: `tests/phase-02/f01-record-envelope-and-ulid/f01-vite-ignore-config.test.mjs`
  (`git diff --numstat` → `58 17`). `git diff --quiet -- .gitignore eslint.config.js
  .prettierignore package.json` → exit 0 (all untouched; `.gitignore` line 10 still `.vite/`).
- **Fix 1 — cache-presence test is working-tree-aware.** `cachePresent = existsSync(cacheDir)`:
  - **present (working tree)**: every previous assertion is kept (`existsSync`, `isDirectory()`,
    non-empty walk, `deps/_metadata.json`, at least one generated `.js` bundle);
  - **absent (clean clone)**: the test still runs and passes — no `skip`/`todo`, no vacuous
    early return — asserting the real invariant `git ls-files apps/web/.vite` is empty plus
    `existsSync(cacheDir) === false`;
  - the branch taken is visible in the dynamic test name and a `t.diagnostic` line.
- **Fix 2 — ignore probe is path-existence-independent.** The directory probe is
  `apps/web/.vite/` (trailing-slash directory form); the nested child
  (`apps/web/.vite/deps/zod.js`) and root-level (`.vite/x`) probes are unchanged; all three still
  assert exit 0 and a line matching `^\.gitignore:\d+:\.vite/`. The sibling "nine Phase 01
  gitignore patterns still match, and source does not" test and the `.openidea` pin are
  byte-identical, as are the `AC-F01-15` / `AC-F01-17` describes (`assertSingleAddedLine`, the
  `os.tmpdir()` probe copy).
- **Evidence (reproduced):**
  - Working tree, cache present:
    `node --test tests/phase-02/f01-record-envelope-and-ulid/f01-vite-ignore-config.test.mjs`
    → exit 0, `# tests 14 / # pass 14 / # fail 0`, **0 `not ok`**; branch line
    `# AC-F01-18 cache branch: present (working tree)`.
  - Scratch clone at `874aa7a` (F11 committed) **with the fixed file copied in** and no
    `.vite` (the post-fix-HEAD equivalent; the orchestrator commit is `B-02-21`'s remaining
    step): same command → exit 0, `# tests 14 / # pass 14 / # fail 0`, **0 `not ok`**; branch
    line `# AC-F01-18 cache branch: absent (clean clone)`, test name
    `the cache directory is absent in a clean clone (clean-clone branch: git ls-files
    apps/web/.vite is empty)`.
  - Phase 02 node guards `node --test tests/phase-02/f*/*.test.mjs`: working tree **264/264**
    and scratch clone **264/264**, `# fail 0`, **0 `not ok`**, exit 0 both.
  - **Bite proof** in the scratch clone: removing the `.vite/` line from `.gitignore` makes the
    suite exit 1 with `# tests 14 / # pass 12 / # fail 2` — `not ok 1` (`.gitignore`
    one-added-line, AC-F01-15) and `not ok 3`
    (`git check-ignore matches apps/web/.vite/ through the .vite/ .gitignore line`, AC-F01-18);
    the clone-path probe alone exits 1 for all three probes. `.gitignore` restored
    byte-identically (sha256 before = after).
  - `node --test tests/f01/*.test.mjs` → `# tests 76 / # pass 76 / # fail 0`, **0 `not ok`**;
    `pnpm lint` exit 0; `pnpm format:check` exit 0.
- **Closure**: `D-01-F11-1` is fixed and verified; F11 ACs, the F11 suite and `tests/f07` are
  unaffected. Remaining for `B-02-21`: orchestrator commit of this one file (explicit path) and
  the fresh-clone re-check at that final HEAD.
