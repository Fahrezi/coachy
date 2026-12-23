# Phase 07 Regression Report — reviews (7B run review UI, 7C strength logging and review UI)

## Scope

The one permitted QA guard re-pin pass (execution rules §"One Guard Re-Pin Pass", `DR-88`, `DR-89`,
`DR-92`, `DR-93`) plus a full Phase 01–07 regression on branch `phase-07-reviews` at HEAD `d3cc381`,
measured in the working tree (re-pin applied) and in **one fresh clone** outside the repository
(pristine HEAD, then the same QA-only diff applied on a second pass so the re-pin delta is isolated).
Covers the Phase 7 acceptance-to-test map (`docs/reports/phase-07/plan.md`), AC-F01-1…8 / AC-F02-1…12 /
AC-F03-1…11 / AC-F04-1…9, `DR-83`…`DR-93`, both durable regression layers (root Vitest projects and the
`tests/f0*` / `tests/phase-0*` / `tests/phase-07` `node --test` guards), the isolated Phase 02/03/04/05/06/07
Vitest runners, the bundle baseline, and the `B-07-*` closure list.

Out of scope by decision, not omission: 7D derived signals/rules R15-R22 (Phase 8), 7E dashboard/Trends/
Advice (Phase 9), demo reviews (Phase 11), AI, Strava, real-browser e2e / Playwright (`B-07-02` /
`B-06-11`, Phase 9), mutation testing, timezone matrix, per-feature clones, any production, config, script
or PM document edit, any `git` write, deploy or secret command, `.openidea/` and taste files.

## Environment

- clean clone: **yes** — `git clone --no-hardlinks <repo> $COMMANDCODE_SCRATCHPAD/clone-p07`, outside the
  repository; `git status --porcelain` **0 lines** before the first command; clone checked out at
  `d3cc3812b6c40ec1edfc5a694d4e3c8f6620b0a2` (detached-less clone at the branch HEAD)
- branch/commit: `phase-07-reviews` @ `d3cc381` (`phase-07: strength review, follow-up, history and chart
  [F04]`); Phase 07 commits `c8beae6` F01, `c88d96f` F02, `2ed6803` F03, `d3cc381` F04. Range
  `689cb74..d3cc381`: **121 files, +31 057 / −23** — 49 `apps/web/src`, 45 `tests/phase-07`, 20
  `docs/reports/phase-07`, 3 test files (`tests/f03/routes.test.mjs`, `tests/f04/source-guards.test.mjs`,
  `tests/phase-07/vitest.config.ts`), 2 `memory-bank`, 3 `docs/reports`; **no change** to `packages/**`,
  `apps/api`, `apps/web/package.json`, `db/`, `templates/`, `scripts/`, root `package.json`,
  `pnpm-lock.yaml`, nor to `apps/web/src/{App.tsx,components/AppShell.tsx,routes/PlanPage.tsx}`
- Node `v22.19.0`, pnpm `10.18.0`, macOS arm64
- re-pin files are **uncommitted** (QA may not commit): the clone therefore shows HEAD *without* them and
  the working tree shows them *applied*. A `qa-pins.patch` (`git diff -- tests/...`, 133 lines, 5 test
  files, +30 / −6) was applied to the clone after the pristine-HEAD guard measurement; the report is the
  only new file in the working tree. Pre-existing `.commandcode/taste/taste.md` (modified),
  `docs/reports/phase-07/time-log.md` (modified) and `.openidea/` (untracked) were not touched
- no network-dependent command beyond `pnpm install --frozen-lockfile` (store-backed); no deploy, no
  secret command, no `git` write; QA data is synthetic only (fixed clocks, injected zones, committed
  deterministic fixtures)
- one combined `tests/phase-03` node-guard invocation in the working tree hit the shell timeout; it was
  re-run clean (**207/207**, 10.7 s; each f01–f06 folder also green: 39+27+31+34+38+38 = 207). No failing
  test and not reproducible — an environment/shell timeout, not a defect

## 1. Guard Re-Pin Pass (the one pass; exact, additive/stricter, nothing loosened)

Measured red first at pristine HEAD in the clone, then re-pinned. Every change is a QA test asset
(`tests/**` only); no production, config, script or PM file was touched. `git diff --stat -- tests` →
**5 files, +30 / −6**.

| # | File | Before → after (exact) | Result |
|---|---|---|---|
| 1 | `tests/f03/source-guards.test.mjs` (**B-07-14**, `DR-93` B) | `zodAllowlist` three-path Phase 06 set `['apps/web/src/api/health.ts','apps/web/src/import/parse/schema.ts','apps/web/src/import/types.ts']` → exact four-path set **+ `'apps/web/src/reviews/draft.ts'`** (appended, sorted); `assert.deepEqual(zodImporters, [...zodAllowlist].sort())` exact-set comparison kept; the three existing paths and the "health client must keep importing zod" assertion byte-identical; no other pin in the file touched | **22/23 → 23/23**, zero `not ok` |
| 2 | `tests/f06/node-env-invariance.test.mjs` (stale page-contract count, discovered at HEAD) | `EXPECTED_CASES` **10 → 15**; comment and test title "10 DEV-branched cases" → "15 cases (the 10 page-contract cases + 5 Phase 07 `/reviews` route cases in the same file)"; every assertion kept (same four `NODE_ENV` cases, `✓` marker count, no skipped/todo/failure, both `SettingsPage` DEV branches) | **52/56 → 56/56**, zero `not ok` |
| 3 | `tests/phase-05/f01-dexie-local-adapter/f01-source-scan.test.mjs` (stale DR-74 link pin, discovered at HEAD) | adapter-name exact allowlist `['storage/localDb.ts','storage/localDb.test.ts']` → **+ `'apps/web/src/reviews/services.tsx'`, `'apps/web/src/source-scan.test.ts'`**; `storageImporters` exact 3-path `deepStrictEqual` → **6 paths** (`+ reviews/services.tsx`, `reviews/store.test.ts`, `reviews/store.ts`); `dexie` ban unchanged; every earlier path kept | phase-05 guard family **145/148 → 148/148**, zero `not ok` |
| 4 | `tests/phase-05/f02-review-tables-migrations-persist/f02-source-scan.test.mjs` (same class) | `storageImporters` exact 3-path `deepStrictEqual` → **6 paths** (the same three review files); `dexie` ban unchanged | **148/148** (with row 3) |
| 5 | `tests/phase-05/f03-file-export-import/f03-source-scan.test.mjs` (same class) | `storageImporters` exact 3-path `deepStrictEqual` → **6 paths** (the same three review files); the `file-export`/`exportAll`/`importAll`/`canonicalExportJson`/`checksumOf` ban unchanged | **148/148** (with row 3) |

Nothing was deleted, skipped, focused, `todo`-ed or expected-fail; no assertion was removed, no tolerance
or threshold lowered, no allowlist converted to a membership/floor/prefix check. The new entries are the
exact literals required by the delivered Phase 07 source; any other importer or adapter name still fails.

### 1.1 Bundle baseline (`B-07-09`)

Measured in the working tree and reproduced byte-identically in the fresh clone (same content hashes):

| Asset | Phase 07 baseline |
|---|---|
| `dist/assets/parse.worker-*.js` | **362.21 kB** (`parse.worker-BP9TrwTQ.js`) |
| `dist/assets/index-*.css` | **9.14 kB** │ gzip 2.71 kB (`index-DlVSSYXj.css`) |
| `dist/assets/index-*.js` (main) | **624.70 kB** │ gzip 194.20 kB (`index-Dx4D9Lru.js`; Vite >500 kB advisory) |
| precache | **8 entries / 973.39 KiB** |

No test pins a byte count (verified: `grep -rnE "973\.39|956\.11|937\.39|910\.01|624\.70|551\.86|901\.53|KiB" tests apps/web/src packages` → only the F05 icon ≤ 512 KiB bound), so the baseline is recorded, not a test edit (`B-07-09` closed for Phase 07).

### 1.2 Recorded stale-pin debt was incomplete (`D-07-R-01`)

F04 QA recorded only `tests/f03/source-guards.test.mjs:370` (`B-07-14`, 1 failing assertion) and stated
"all other affected guards green" on a partial affected set. The pristine-HEAD sweep found **5 files /
8 failing subtests**: f03 source-guards 1 (recorded), plus **4 unrecorded files / 7 failing subtests** —
`tests/f06/node-env-invariance.test.mjs` (4, a stale `pages.test.tsx` case count), `tests/phase-05/f01`
(1 failing subtest exposing two stale lists: adapter-name allowlist and `@coach/storage` importer set),
`tests/phase-05/f02` (1 importer set), `tests/phase-05/f03` (1 importer set). All are QA-owned pins caused
by legitimate Phase 07 additions; **no production code or AC is implicated**. All are closed in this pass
by the exact/additive re-pins above — **zero `not ok` after**.

## 2. Commands Run

### 2.1 Working tree (re-pin applied), branch `phase-07-reviews`

| Command | Result | Evidence excerpt |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS (0) | `Lockfile is up to date, resolution step is skipped` … `Done in 502ms` |
| `pnpm lint` | PASS (0) | `eslint .` — no findings (re-run after the final test edits) |
| `pnpm typecheck` | PASS (0) | **8** `Done` (`packages/{agent,coach-engine,fitness,planner,shared,storage}`, `apps/api`, `apps/web`) |
| `env -u NODE_ENV pnpm test` | PASS (0) | `Test Files 112 passed (112)` / `Tests 2607 passed (2607)` |
| `NODE_ENV=development pnpm test` | PASS (0) | `112 / 2607` |
| `NODE_ENV=test pnpm test` | PASS (0) | `112 / 2607` |
| `NODE_ENV=production pnpm test` | PASS (0) | `112 / 2607` |
| `pnpm format:check` | PASS (0) | `All matched files use Prettier code style!` (re-run after the final test edits) |
| `pnpm build` | PASS (0) | `precache 8 entries (973.39 KiB)`; assets in §1.1 |
| `pnpm test:e2e` | PASS (0) | Phase 9 placeholder line, no tests run |
| phase-02/03/04/05/06/07 Vitest runners (isolated) | PASS | 47/2372, 44/742, 48/1100, 29/553, 27/142, **31/184** |
| `node --test --test-concurrency=1 tests/f0[1-7]/*.test.mjs` (per dir, sequential) | PASS | 78 / 38 / 76 / 122 / 89 / 56 / 56 = **515**, zero `not ok` |
| `node --test --test-concurrency=1 tests/phase-0{2,3,5,6,7}/f*/*.test.mjs` (per dir, sequential) | PASS | 269 / 207 / 148 / 57 / 62 = **743**, zero `not ok` |

Root `pnpm test` does not include the `tests/**` node-guard files; the working-tree root matrix was taken
before the last test-only guard edits, and the clone+QA-diff matrix below re-ran all four environments
after every edit.

### 2.2 Fresh clone @ HEAD `d3cc381` (pristine — no re-pins)

| Command | Result | Evidence excerpt |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS (0) | `Done in 4.7s using pnpm v10.18.0` (ignored build-script notice only; no test/build impact) |
| `node --test …` full guard sweep (all families) | **8 RED subtests / 5 files** | f01 78/78, f02 38/38, **f03 75/76**, f04 122/122, f05 89/89, **f06 52/56**, f07 56/56; p02 269/269, p03 207/207, **p05 145/148**, p06 57/57, p07 62/62 → **1250 / 1258** |

### 2.3 Fresh clone + QA re-pin diff applied (5 test files; labelled, test-only)

| Command | Result | Evidence excerpt |
|---|---|---|
| `git apply qa-pins.patch` | PASS | 5 `M tests/...` files; `git status --porcelain` shows only the 5 QA test files |
| `pnpm install --frozen-lockfile` | PASS (0) | `Lockfile is up to date` / `Done in 520ms` |
| `pnpm lint` | PASS (0) | no findings |
| `pnpm typecheck` | PASS (0) | **8** `Done` |
| `env -u NODE_ENV pnpm test` | PASS (0) | `112 / 2607` |
| `NODE_ENV=development / test / production pnpm test` | PASS ×3 (0) | `112 / 2607` each |
| `pnpm format:check` | PASS (0) | `All matched files use Prettier code style!` |
| `pnpm build` | PASS (0) | identical sizes and content hashes to §1.1 |
| `pnpm test:e2e` | PASS (0) | placeholder, no tests run |
| `tests/f0[1-7]` node guards | PASS | 78 / 38 / 76 / 122 / 89 / 56 / 56 = **515**, zero `not ok` |
| `tests/phase-0{2,3,5,6,7}` node guards | PASS | 269 / 207 / 148 / 57 / 62 = **743**, zero `not ok` |
| phase-02/03/04/05/06/07 Vitest runners (isolated) | PASS | 47/2372, 44/742, 48/1100, 29/553, 27/142, **31/184** |

## 3. Per-Suite Totals (post-re-pin)

| Layer | Expected | Actual | Status |
|---|---|---|---|
| Root Vitest projects (`pnpm test`) | 112 files / 2607 tests | 112 / 2607 ×4 `NODE_ENV` (clone; working tree ×4) | PASS |
| `tests/f01` guards | 78 | 78 | PASS, zero `not ok` |
| `tests/f02` guards | 38 | 38 | PASS |
| `tests/f03` guards | 76 | 76 (was 75 at pristine HEAD; `B-07-14` closed) | PASS |
| `tests/f04` guards | 122 | 122 | PASS |
| `tests/f05` guards | 89 | 89 | PASS |
| `tests/f06` guards | 56 | 56 (was 52 at pristine HEAD) | PASS |
| `tests/f07` guards | 56 | 56 | PASS |
| Phase 02 `node --test` | 269 | 269 | PASS |
| Phase 03 `node --test` | 207 | 207 | PASS |
| Phase 05 `node --test` | 148 | 148 (was 145 at pristine HEAD) | PASS |
| Phase 06 `node --test` | 57 | 57 | PASS |
| Phase 07 `node --test` (5 files) | 62 | 62 | PASS |
| Phase 02 runner (isolated) | 47 / 2372 | 47 / 2372 | PASS |
| Phase 03 runner (isolated) | 44 / 742 | 44 / 742 | PASS |
| Phase 04 runner (isolated) | 48 / 1100 | 48 / 1100 | PASS |
| Phase 05 runner (isolated) | 29 / 553 | 29 / 553 | PASS |
| Phase 06 runner (isolated) | 27 / 142 | 27 / 142 | PASS |
| Phase 07 runner (isolated) | 31 / 184 | 31 / 184 (F01 49, F02 48, F03 49, F04 38) | PASS |
| Phase 07 acceptance caps | ≤ 50 / ≤ 15 guard files per feature | 49/48/49/38 tests; 5 guard files total (F01 2, F02 1, F03 1, F04 1) | PASS |

**Guard total across all families: 515 + 743 = 1258 `node --test` assertions, zero `not ok`** (pristine
HEAD: 1250 pass / 8 fail in 5 files). **Root: 112 files / 2607 tests ×4 `NODE_ENV`; typecheck 8 `Done`;
lint/format/build/e2e exit 0.** No mutation testing was run.

## 4. Phase 7 Acceptance Criteria

| # | Criterion / area (source) | Test or command | Result | Evidence |
|---|---|---|---|---|
| 1 | **7B quick run review**: ≤ 6 taps, both fields empty at start, Save disabled/enabled, boundaries; record fields (`AC-F02-1/2/10`) | `f02-quick-layer`, `f02-run-form` | PASS | "saves in 5 taps total (rating + RPE + Save, plus 2 to reach) — <= 6"; "five felt faces and ten RPE buttons all unselected, with Save disabled"; "enables Save only when both are set, in either order"; boundaries RPE 1/10, felt 1/5; record carries session, matched `activityId` or `null`, local date, injected clock |
| 2 | **7B details layer**: completion + reason, leg soreness 0–3, tank, sleep 1–5, challenges cap 4, note 200/sanitized script text (`AC-F02-3/5/6`) | `f02-details-layer`, `f02-run-form` | PASS | five completion values; reason only when not `as_planned`; "records the three tank answers"; soreness 0/3; sleep 1/5; "refuses and announces the fifth challenge"; note "accepts 200 characters, refuses or truncates the 201st, and never renders markup" |
| 3 | **7B pain block**: none/niggle/pain, entries area + side + severity 0–10 + effect, max 3, incomplete blocks Save, derived `painLevel` (`AC-F02-3/4`) | `f02-details-layer`, `f02-run-form` | PASS | "keeps Save disabled until area + side + severity + effect are set, then derives painLevel"; "holds at most 3 entries and refuses a fourth"; `niggle`/`pain` derivation from severity/sharp/slowed |
| 4 | **7B skipped session**: reason only, `feltStrength`/`rpe` null, quick fields hidden, optional pain, missing reason blocks (`AC-F02-8`) | `f02-skipped-session`, `f02-run-form` | PASS | "removes the felt-strength faces and the RPE row"; "saves with completionReason only, feltStrength/rpe null, and a schema-valid record"; "keeps Save disabled and writes nothing until a reason is chosen" |
| 5 | **Draft, restore and later edit**: one row per target, 200-char/control-char sanitation, malformed row fail-closed; unmount/remount; edit keeps `id`/`createdAt`, advances `updatedAt`, recomputes `lateByHours` (`AC-F01-3`, `AC-F02-7/9`, `AC-F03-8`) | `f01-draft-schema`, `f01-review-store`, `f02-draft-edit`, `f03-draft-edit`, `f03-save-schema` | PASS | draft round-trip + malformed row dropped; save deletes draft row; edit "keeps id/createdAt, advances updatedAt and recomputes lateByHours"; late `lateByHours` from noon anchor (25 h) |
| 6 | **Pending review derivation, Home card, badge, late label, 7-day window** (`AC-F01-4/5/6`) | `f01-zoned-instant`, `f01-pending-reviews`, `f01-home-review-cards` | PASS | Jakarta/UTC/Kathmandu, DST edges, leap day, invalid → `RangeError`; pending window exactly at midnight / +7 days boundaries, "not late at exactly 12 h", reviewed excluded, tombstoned ignored, ordering deterministic; card "Review: `<title>`", badge count, late text not colour-only, links `?review=` / `?strength=`, empty state |
| 7 | **Strength templates, sets, prefill, skip**: A/B/C Appendix D, picker, confirm/edit/empty-weight block/add-remove renumber, last-review-first prefill, five skip reasons + un-skip (`AC-F03-1/2/3/4/5`) | `f03-templates`, `f03-screen`, `f03-sets`, `f03-prefill`, `f03-skip`, `f03-save-schema` | PASS | A 5 / B 6 / C 5 exercises, exact sets/reps, frozen, unique slug ids; visible A/B/C picker and stored template; prefill last completed set else template with empty weight; "blocks the confirm with an empty or non-numeric weight"; skip all five reasons, un-skip restores |
| 8 | **Effort block**: disabled with visible reason until a set done; `repsInReserve` 0–4, `extraSetsPossible` 0–3, `form`/`difficulty`, optional joint discomfort; three-exercise interaction count (`AC-F03-6/7/9`) | `f03-effort`, `f03-screen`, `f03-save-schema`, `f03-interaction-count` | PASS | "disables repsInReserve and extraSetsPossible with no done set and enables them after one"; exact bounds accepted/out-of-range refused; every `BODY_AREAS` area 0–10 or null; "completes three exercises with 27 interactions" (≤ 40) |
| 9 | **Strength draft/edit/late/save**: draft on change, restore, delete on save, saved review editable with `updatedAt` advanced; `lateByHours` from anchor (`AC-F03-8`, `AC-F04-2`) | `f03-draft-edit`, `f03-save-schema`, `f04-save` | PASS | "reopens the saved review prefilled, keeps id/createdAt, advances updatedAt and stores lateByHours 25"; "edits a saved review: keeps id/createdAt, advances updatedAt, prefills the block and stores the new answers"; draft deleted; rejected save keeps draft, logs nothing, calls no network |
| 10 | **After-session review**: scales 1–5 / 1–10, energy, 12 challenge chips cap 4, shared pain block, note 200/sanitized; save composes schema-valid `StrengthReview` with derivation, `lateByHours`, injected `reviewedAt`, draft deleted (`AC-F04-1/2`) | `f04-after-session`, `f04-save` | PASS | all ranges/boundaries recorded; challenge cap 4; pain block refuses fourth, clears on "No pain"; note strips control chars, 200 accepted/201 flagged, script inert; "saves the full session with strengthFeel, rpe, energyBefore, challenges and note; keeps the envelope and deletes its draft"; derives `painLevel`; rejected save keeps draft |
| 11 | **Next-morning follow-up**: eligibility matrix (0 h / next local day / 71 h 59 m / 72 h / existing / tombstoned), card save/dismiss/nothing, mounted Home + `/reviews` (`AC-F04-3/4`, `DR-84`) | `f04-followup-eligibility`, `f04-followup-card` | PASS | "is not due on the same local day, is due from the next local day, and stops at exactly 72 h"; existing follow-up skips, tombstone returns; card saves `legSoreness` 0–3 + five optional area chips; "dismisses without writing anything"; "renders nothing when nothing is due"; renders on both pages keeping one `h1` |
| 12 | **History + progress chart**: last two attempts per exercise, "no history yet"; chart 0/1/3 sessions ascending, weight and reps both encoded + named in text, accessible summary; malformed history no throw/NaN/log/network; inline SVG (`AC-F04-5/6`) | `f04-history-chart` | PASS | "shows the two newest attempts … and never the oldest or another exercise"; "no history yet"; empty/one/three sessions; "plots three sessions ascending by date regardless of input order, with both series named"; "renders malformed history without throwing, without NaN and without a log or a network call"; source pin confirms hand-written inline `<svg>`, no chart library |
| 13 | **375 px, 44 px, keyboard, no colour-only meaning** (`AC-F01-6`, `AC-F02-11`, `AC-F03-10`, `AC-F04-7`) | `f01-home-review-cards`, `f02-a11y-layout`, `f03-a11y-layout`, `f04-a11y-layout` | PASS | every interactive/tappable control ≥ 44 px (`min-h-11`, 16 occurrences) and no fixed width > 320 px; "makes every control focusable and labels every field"; state announced with ARIA + words, "never with colour alone"; all colour utilities in `apps/web/src/reviews` are neutral slate (`text-slate-*`, `border-slate-*`, `bg-slate-900`) plus `text-amber-700` on `role="alert"` text paragraphs (message carried by text, no colour-only state; no inline colours) |
| 14 | **Translation single source**: one chrome file, every option label from `REVIEW_TRANSLATION_EN`, no duplicated enum label, `formatReviewUi`, no literal enum label in components (`AC-F01-7`, `AC-F02-11`, `AC-F03-10`, `AC-F04-7`; `DR-87`/`DR-89` C) | translation source pins in `f01`–`f04` node guards + `apps/web/src/reviews/translation.test.ts` + a11y suites | PASS | "renders only translation text, the session title and its count"; `REVIEW_UI_EN`/`REVIEW_TRANSLATION_EN` only in `apps/web/src/reviews/translation.ts` (plus consumers); "copies no enum label"; "drops reviewsPage.strengthPending while intro, pendingHeading and unknownReview stay strings"; `console.` count **0** in `apps/web/src` |
| 15 | **No network, no AI, no new dependency, no route/nav change; 7D and 7E out** (`DR-83/84/85`) | `f01-route-nav-pins`, `f01`–`f04` source pins, `git diff 689cb74..d3cc381`, source greps | PASS | source pins: no `fetch`/`XMLHttpRequest`/`WebSocket`/`sendBeacon`, no HTML sink, no dynamic code, no `Date.now`/`Math.random`/browser storage in review modules; no AI/LLM/network token in `apps/web/src/reviews`; `apps/web/package.json` unchanged (no chart/i18n/user-event/Playwright); route tree `['/','/plan','/reviews','/settings','*']` and 4 nav entries byte-identical, no new page module; range diff empty for `packages/**`, `apps/api`, `db/`, `templates/`, `scripts/`, root lockfile/manifest; grep for `readiness`/`trends`/`advice`/pain map/weekly review in `apps/web/src` → 0 hits (7D/7E absent) |
| 16 | **AC-F04-9 / `B-07-10`/`B-07-11`**: `/reviews` drops `strengthPending`, no "later phase" claim; positive `href` pins for both routes | `f04-reviews-copy`, `tests/f03/routes.test.mjs`, `pages.test.tsx`, `f04` source pins | PASS | "renders no 'later phase' claim, keeps one h1, the intro and the pending list"; "links a pending run session to ?review= and a pending strength session to ?strength= (positive href arms)"; tests/f03/routes **22/22**; `pages.test.tsx` 15/15 incl. 10 page-contract cases |

## 5. Fresh-Clone Closure List (`B-07-*`)

| Item | Status before | Status at this regression | Evidence |
|---|---|---|---|
| `B-07-04` (F01 commit) | commit half discharged — F01 landed `c8beae6`; clone half owed | **CLOSED** | `c8beae6` present at clone HEAD; F01 suite 49/49 and full Phase 01–07 regression green in the fresh clone + QA diff |
| `B-07-08` (F02 commit) | commit half discharged — F02 landed `c88d96f`; clone half owed | **CLOSED** | `c88d96f` present; F02 suite 48/48 and phase-07 runner 31/184 green in the clone |
| `B-07-12` (F03 commit) | commit half discharged — F03 landed `2ed6803`; clone half owed | **CLOSED** | `2ed6803` present; F03 suite 49/49 and F03 guards 16/16 green in the clone |
| `B-07-13` (F04 commit) | commit AUTHORIZED — `d3cc381` landed; clone half owed | **CLOSED** | `d3cc381` is clone HEAD; F04 suite 38/38, phase-07 runner 31/184, F04 guards 18/18 and full regression green |
| `B-07-14` (stale `tests/f03/source-guards.test.mjs` zod allowlist) | open — phase-end re-pin pass | **CLOSED** | `zodAllowlist` 3 → 4 exact (+ `apps/web/src/reviews/draft.ts`), `deepStrictEqual` kept, existing three paths/health pin byte-identical; `tests/f03/source-guards.test.mjs` **23/23** zero `not ok` |
| `B-07-09` (bundle/precache baseline after F04) | open — phase-end re-pin pass | **CLOSED for Phase 07** | §1.1: precache 8 entries / **973.39 KiB**, main 624.70 kB, CSS 9.14 kB, worker 362.21 kB, identical in working tree and clone; no test pins a byte count |
| `B-07-10` (`D-07-F03-1` stale `/reviews` copy) | CLOSED at F04 (`DR-93`) | **CLOSED — re-verified** | AC-F04-9 tests green; `f04-reviews-copy`, `tests/f03/routes` 22/22, source pins no `strengthPending` |
| `B-07-11` (weak `pages.test.tsx` route pin) | CLOSED at F04 (`DR-93`) | **CLOSED — re-verified** | positive `href` assertions for `/reviews?review=<id>` and `/reviews?strength=<id>`; `f04-reviews-copy` and `pages.test.tsx` 15/15 |
| `B-07-07` (`HomePage.tsx:78` services in render body) | open — backlog, owner **Phase 9** (`DR-93` A) | **OPEN — unchanged** | not part of the phase-end pass; no `HomePage.tsx` edit in this pass; `HomePage` one `h1` / health probe / card pins verified green |
| `B-07-01`, `B-07-02`, `B-07-03`, `B-07-05`, `B-07-06` | open — recorded defaults / future owners | **OPEN — unchanged** | no code or AC moved; `B-07-02` real-browser e2e remains Phase 9 placeholder (exit 0) |
| **new** `B-07-15` (proposed) | — | **OPEN — commit/gate action** | the QA re-pin diff is **uncommitted** (5 test files, +30 / −6) plus this report. Orchestrator must commit with **explicit paths only, never `git add -A`**, keeping `.commandcode/taste/taste.md`, `.openidea/` and `docs/reports/phase-07/time-log.md` out; no production/config/PM doc belongs to it |
| **new** `D-07-R-01` (minor, QA test assets) | — | **CLOSED in this pass** | 4 unrecorded stale guard files / 7 failing subtests at pristine HEAD (f06 node-env 4; phase-05 f01 1 subtest with 2 stale lists; phase-05 f02 1; phase-05 f03 1), all fixed exact/additive (§1.2) |

## 6. Defects

| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|
| D-07-R-01 | minor (QA test asset) | `DR-88`/`DR-93` B; `B-07-14` class | pristine clone @ `d3cc381`: `node --test --test-concurrency=1` over `tests/f0*` and `tests/phase-0*` | Expected every guard green with zero `not ok`. Actual **8 failing subtests in 5 files**: 1 recorded (`tests/f03/source-guards.test.mjs:370`), 4 unrecorded files / 7 unrecorded subtests — `tests/f06/node-env-invariance.test.mjs` (4: stale `pages.test.tsx` count 10 vs 15), `tests/phase-05/f01-dexie-local-adapter/f01-source-scan.test.mjs` (1 subtest exposing stale adapter-name allowlist + stale `@coach/storage` importer set), `tests/phase-05/f02-review-tables-migrations-persist/f02-source-scan.test.mjs` (1 importer set), `tests/phase-05/f03-file-export-import/f03-source-scan.test.mjs` (1 importer set). **Not a product defect; no AC fails.** **Closed in this pass** — exact additive re-pins (§1); after: **1258/1258 zero `not ok`** |

No blocker and no major defect. **No production defect** was found against Phase 07 code
(`apps/web/src/reviews/**`, `apps/web/src/routes/{HomePage,ReviewsPage}.tsx`, `translation.ts`): every
Phase 7 acceptance criterion in §4 is **PASS** on independent evidence, and the only reds at pristine HEAD
are QA-owned guard pins (`D-07-R-01`, all closed here).

## 7. Verdict

**PASS WITH NOTES** — 0 blocker / 0 major / **1 minor QA-owned guard-debt defect (`D-07-R-01`, closed in
this pass)**, **0 production defects**, **all Phase 7 acceptance criteria (7B and 7C, `AC-F01-1…8`,
`AC-F02-1…12`, `AC-F03-1…11`, `AC-F04-1…9`) PASS**, and every durable layer green at the re-pinned working
tree and at clone + QA diff: root `112 files / 2607 tests` ×4 `NODE_ENV`, typecheck **8** `Done`,
lint/format/build/e2e 0, **1258 `node --test` assertions with zero `not ok`**, phase runners
`2372 / 742 / 1100 / 553 / 142 / 184`, phase-07 acceptance `31 files / 184 tests` and `62/62` guards.
No mutation testing was run. No requirement, AC, threshold, tolerance or guardrail was changed or lowered.

Notes for the gate:

1. **The QA re-pin diff is uncommitted** (5 `tests/**` files, +30/−6, plus this report) — proposed
   **`B-07-15`**: commit with explicit paths only, never `git add -A`; keep `.commandcode/taste/taste.md`,
   `.openidea/` and `docs/reports/phase-07/time-log.md` out. At committed HEAD `d3cc381` alone the guard
   layer is red in 5 files / 8 subtests; clone + the QA diff is fully green.
2. `B-07-14`, `B-07-09`, and the clone halves of `B-07-04`/`B-07-08`/`B-07-12`/`B-07-13` are **CLOSED**;
   `B-07-10`/`B-07-11` are re-verified closed; `B-07-07` stays open with owner **Phase 9** (`DR-93` A).
3. The QA pass touched only QA-owned test files and this report; **no production, config, lockfile, PM
   document, `.openidea/`, taste, git, deploy or secret change**. The fresh clone and all logs live in
   the session scratchpad, outside the repository.
