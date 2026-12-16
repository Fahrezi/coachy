# F01 Gate

- Result: **ACCEPT**
- Rework loop: **0** (of max 3) — no defect was ever raised; the card was **amended** once
  (`REQ-F01-12` / `AC-F01-15..18`, DR-22) after the round-0 dev report
- Evidence checked: dev report
  (`features/F01-record-envelope-and-ulid-dev-report.md`, round 0 + `## Round 1 addendum`),
  QA test report (`features/F01-record-envelope-and-ulid-test-report.md`, verdict **PASS WITH
  NOTES**, 0 blocker, 0 major, 0 minor), QA command tables (working tree with the cache, a
  cache-free copy, and a real `git clone` at `2089338`), and a PM read of
  `packages/shared/src/**`, `tests/f01/workspace-contract.test.mjs` (B-01-01 guard,
  `DR14_PACKAGE_DEPS`), `tests/phase-02/f01-record-envelope-and-ulid/**` (9 files),
  `tests/phase-02/vitest.config.ts`, `.gitignore`, `eslint.config.js`, `.prettierignore`
- Open defects: **none** — 0 blocker, 0 major, 0 minor. Follow-up backlog item **`B-02-02`**
  (F01 uncommitted at gate time → orchestrator commit + QA fresh-clone re-check)
- Next: **F02 — unit helpers (pace, duration) and date helpers**
  (`docs/reports/phase-02/features/F02-units-and-date-helpers.md`)

## Gate Basis

Per `docs/workflow/WORKFLOW.md` §2d, a QA verdict of `PASS WITH NOTES` with no blocker/major
is accepted. QA reports **PASS WITH NOTES**, **0 blocker / 0 major / 0 minor** (defects table:
"— — None found"), and every one of `AC-F01-1` … `AC-F01-18` evidenced by an automated
test or a reproduced command. Dev and QA numbers agree on every figure
(`pnpm test` **25 files / 339 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`,
`pnpm build` byte-identical to the Phase 01 baseline, `tests/f01` **75/75**, QA suites
**206 + 33**). No acceptance criterion, threshold, tolerance, guardrail or test was weakened
anywhere: the only test changes are QA-owned DR-14/DR-20/DR-22 adaptations that each added a
**stricter** pin, and the three root config edits are one added ignore line each
(`git diff --stat` = `3 files changed, 3 insertions(+)`, 0 deletions).

| Criterion | Result | Evidence (QA report) |
|---|---|---|
| AC-F01-1 manifest + lockfile importer | PASS | `packages/shared/package.json` keys exactly `dependencies,name,private,scripts,type,version`; `dependencies = { zod: "^4.6.7" }` = `apps/web` range; no `devDependencies`; lockfile diff is only the `packages/shared` importer; single resolved copy `zod@4.6.7` (realpaths equal) |
| AC-F01-2 `ulidSchema` / `isUlid` | PASS | 8 canonical vectors accepted incl. `01ARZ3NDEKTSV4RRFFQ69G5FAV`, `0…0`, `7ZZ…Z`; lowercase/mixed case, 25, 27, first char `8`/`9`/`Z`, `I`/`L`/`O`/`U`, UUID, spaces, empty, 12 non-string values rejected; 1,000 seeded strings agree with an independent regex |
| AC-F01-3 `createUlid` | PASS | 26 canonical chars; timestamp prefix decoded by an **independent** Crockford decoder equals `BigInt(nowMs)`; suffix equals independent encoding of `randomBytes(10)`; `randomBytes` called exactly once with `10`; `nowMs` 0 and `2**48-1` ok; `2**48`, `-1`, `1.5`, `NaN`, `±Infinity` and 0/1/5/9-byte returns throw `RangeError`; callback throw propagates the same instance; 2,000 seeded round-trips unique |
| AC-F01-4 purity | PASS | source scan: 0 hits for `Date.now`, `new Date()`, `Math.random`, `crypto`, `performance.now`, `getRandomValues`, `randomUUID` in `packages/shared/src/**` |
| AC-F01-5 `isoDateTimeSchema` | PASS | accepts `.000Z`/`Z`/`.1Z`/`.123456Z`/epoch/leap-day + 500 seeded instants; rejects `+07:00`, `-05:00`, date-only, no `Z`, space separator, `2026-13-01`, `2026-02-30`, `24:00`, `05:60`, `05:30:60`, lowercase `z`, empty, non-strings |
| AC-F01-6 `localDateSchema` | PASS | accepts `2026-12-06`, `2028-02-29`, `2000-02-29`; rejects `2026-02-30`, `2026-02-29`, `2100-02-29`, `2026-13-01`, `2026-2-3`, ISO instant; 400 seeded dates agree with `Date.UTC` |
| AC-F01-7 `weekdaySchema` / `hhmmSchema` | PASS | exactly `mon…sun` (`options` deep-equal), rejects `Mon`/`MON`/`monday`; all 1,440 `HH:MM` values accepted, `24:00`, `7:30`, `07:60`, `0730`, `07:30:00` rejected |
| AC-F01-8 untrusted text | PASS | full 0x00–0x1F range (only `\n`/`\t` kept) + 0x7F–0x9F removed; 200 chars accepted, 201/500/5000 rejected (**no truncation**); `\u0000 \u0007 \u001b \u007f` stripped; 8 script/HTML payloads round-trip verbatim; idempotence + 1,000 fuzz cases |
| AC-F01-9 envelope | PASS | live (`deletedAt: null`) and tombstone accepted; missing/`undefined`/`""`/`0` `deletedAt`, non-ULID `id`, `schemaVersion` `0`/`2`/`"1"`, local-offset `createdAt`, date-only `updatedAt`, extra key, non-object all rejected |
| AC-F01-10 barrel | PASS | 11 contracted exports `===` the source bindings; runtime key set = the 11 + `ULID_LENGTH`; `PACKAGE_NAME` and `recordBaseFields` absent (DR-23); `index.ts` is four `export * from './…';` lines |
| AC-F01-11 imports | PASS | every specifier is `zod` or `./…`; no `@coach/*`, `node:` builtin, `require(`, dynamic `import(`, `console.`, `fetch(`, storage API, `process`, `Buffer`, `.passthrough(`, `zod/mini`, explicit `any` |
| AC-F01-12 error shape | PASS | every rejection asserts a non-empty `issue.message`; `issue.path` names the field (`['record','id']` when nested) |
| AC-F01-13 root gates | PASS | `install --frozen-lockfile` 0; `lint` 0; `typecheck` 0 with **8** `Done`; `test` 25/339 ×4 `NODE_ENV`; `format:check` 0; `build` 0 with `index-By-q5NCC.css` 7 220 B, `index-CT6Zp-1k.js` 348 136 B, `precache 7 entries (347.71 KiB)` — **with `apps/web/.vite/` present** |
| AC-F01-14 `tests/f01` | PASS | **75/75**, 0 failed, 0 skipped ×3 (71 → 75: +4 net, 0 removed) |
| AC-F01-15 config diff | PASS | each of `.gitignore`/`.prettierignore`/`eslint.config.js` = Phase 01 baseline **plus exactly one inserted line**; `git diff --stat` `3 files changed, 3 insertions(+)`; 11 root scripts deep-equal the pinned map |
| AC-F01-16 lint/format with cache | PASS | `pnpm lint` exit 0 (0 `.vite` mentions), `pnpm format:check` exit 0 |
| AC-F01-17 scoped ignores | PASS | probes in `os.tmpdir()`: `.vite` violations ignored by both ESLint and Prettier, identical violation under `packages/shared/src/` **still reported** (incl. `@typescript-eslint/no-explicit-any`), `.hidden-probe.js`/`.min.js` not ignored, 10 earlier gitignore patterns still match |
| AC-F01-18 cache untouched | PASS | `apps/web/.vite/` exists, 18 files, zero newer than 11:00; `git ls-files apps/web/.vite` empty; `git status --porcelain` 0 `.vite` entries; `git check-ignore -v` → `.gitignore:10:.vite/` |

PM spot-check in the repo (read-only): `packages/shared/src` holds exactly the ten expected
files; `tests/phase-02/f01-record-envelope-and-ulid/` holds the 8 test files + `helpers.ts`;
`tests/phase-02/vitest.config.ts` exists; the B-01-01 guard is present at
`tests/f01/workspace-contract.test.mjs:598` (`scripts.typecheck === 'tsc --noEmit'` for every
`apps/*` + `packages/*` manifest); `.gitignore:10`, `.prettierignore:10`, `eslint.config.js:14`
carry the three DR-22 lines.

## QA Adaptations Confirmed in Writing (DR-10 / DR-14 / DR-20 / DR-22 — scoping-only)

1. `tests/f01/lib.mjs` — new `DR14_PACKAGE_DEPS = { shared: ['zod'] }`; `DR06_APP_DEPS`,
   `DR06_ROOT_DEV`, `ROOT_SCRIPTS`, `COPY_EXCLUDES` unchanged (QA deliberately did **not** add
   `.vite` to `COPY_EXCLUDES`, so the clean-copy run stays evidence that the gates pass with
   the cache present).
2. `tests/f01/workspace-contract.test.mjs` — the three `packages/shared` placeholder
   assertions retired and replaced by **positive pinning** (exact `['zod']` dependency, barrel
   is relative re-exports only, `index.test.ts` pins `PACKAGE_NAME` absent, exact `src` file
   set, no `@coach/*`/`node:` import). The other five packages keep their exact Phase 01
   assertions. **No assertion deleted, skipped, focused or loosened.**
3. Same file, dependency allowlist arm — per-package resolution through `DR14_PACKAGE_DEPS`;
   `packages/shared` may list only `zod` (and must not stay `{}`), the other five importers
   must still equal `{}`; the lockfile guard remains a **membership** check.
4. **`B-01-01` guard added** (3 tests) — every `apps/*`/`packages/*` manifest declares
   `scripts.typecheck === 'tsc --noEmit'`, root `typecheck` stays `pnpm -r run typecheck`, and
   the 11-script root inventory is deep-equal to `ROOT_SCRIPTS`.
5. `tests/f01/clean-clone.test.mjs` and `tests/f01/scope-boundary.test.mjs` needed **no edit** —
   the three clean-copy command assertions that were red at round 0 now pass **unedited**
   (REQ-F01-12 landed), exactly as DR-22 predicted.

Net: `tests/f01` 71 → **75**; QA suites `tests/phase-02/f01-record-envelope-and-ulid/` = 206
Vitest + 33 `node --test`. Mutation negative controls (in a scratch copy, repo untouched)
prove the QA tests bite: removing `.nullable()` from `records.ts` → 5 failures; loosening
`ulidSchema` to `^[0-9A-Za-z]{25,26}$` → 13 failures; restored → 206 passed.

## Records

- **`B-01-01` — CLOSED.** `DR-20` terms satisfied: no root script change, the QA-owned guard
  landed (`tests/f01/workspace-contract.test.mjs`, 3 tests), and the standing "8 `Done` lines"
  check passed at this gate.
- **`B-02-01` — CLOSED.** `DR-22` landed as three one-line ignores
  (`.gitignore` `.vite/`, `eslint.config.js` `'**/.vite/**'`, `.prettierignore` `.vite/`);
  `AC-F01-15..18` are green; `pnpm lint` and `pnpm format:check` exit 0 **with the cache
  present**; the cache was neither deleted nor edited (18 files, mtimes unchanged); `.openidea/`
  stays ignored and untouched. Bonus finding accepted: with `.gitignore` in place Tailwind v4 no
  longer scans the generated cache, so the production build returns to the pinned Phase 01
  baseline (CSS `12.15 → 7.22 kB`, precache `352.53 → 347.71 KiB`) — an improvement, no
  `apps/web` source/config/dependency change.
- **`B-02-02` — OPEN (new):** F01 is **uncommitted at gate time**, so all F01 evidence is
  working-tree / clean-copy / pre-F01-clone evidence (QA Notes 7; same class as
  `B-01-02`/`B-01-11`/`B-01-12`/`B-01-16`/`B-01-17`). **Commit is AUTHORIZED**
  (`phase-02: record envelope, ULID, primitives, untrusted text [F01]`), adding explicit paths
  only — never `git add -A`, so `apps/web/.vite/` and `.openidea/` cannot be swept in. Then QA
  re-runs from a fresh `git clone` at that commit: expect `pnpm install --frozen-lockfile` 0,
  `pnpm lint` 0, `pnpm typecheck` 0 (**8** `Done`), `pnpm test` **25 files / 339 tests** with
  `NODE_ENV` unset, `development`, `test`, `production`, `pnpm format:check` 0, `pnpm build` 0
  (`dist/index.html` 0.57 kB, CSS 7.22 kB, JS 348.14 kB │ gzip 108.18 kB, PWA artifacts,
  precache 7 entries / 347.71 KiB), `tests/f01` **75/75**, `tests/f02` 38/38, `tests/f03` 76/76,
  `tests/f04` 120/120, `tests/f05` 89/89, `tests/f06` 56/56, `tests/f07` 56/56, and the QA
  Phase 02 suites 206 + 33. **Must close before the Phase 02 gate.**
- **`B-01-03` / `B-01-05` / `B-01-09` / `B-01-10` / `B-01-13` / `B-01-15`** — unchanged
  (observations; standing gate checks passed here: **8** `Done`, four-environment `pnpm test`).
  `B-01-10` build figures unchanged (F01 changes no `apps/web` source); `B-01-13` still a
  candidate later card.
- **DR-22 / DR-23 / DR-14 / DR-20** unchanged in substance — all satisfied by this feature.

## Notes Accepted (QA notes 1-7, no action)

1. `primitives.ts` uses `Date.parse` as a final "real instant" check inside
   `isoDateTimeSchema` — a pure parser (no `Date.now`, host timezone pinned by the mandatory
   `Z`), so `AC-F01-4`/`AC-F01-11` hold.
2. `stripControlChars` concatenates character-by-character; the 200-char cap bounds it — style
   observation only.
3. `safeTextSchema(max)` does not validate `max` itself and `createUlid` accepts a
   `randomBytes` return longer than 10 bytes (uses the first 10) — both silent in the card and
   disclosed as dev Assumptions 5/7; not defects. Later cards may tighten either.
4. The `tests/f01` `packages/shared` `src` layout list is the F01 file set — **F02 QA must
   extend it** (DR-14 "extended per feature"), same pattern as prior phases.
5. `apps/web/.vite/` remains on disk by DR-22 design; gate results are identical with or
   without it (proven by the clone and cache-free runs). Owner/orchestrator may delete it at
   any time.
6. `.commandcode/taste/taste.md` carries a pre-existing working-tree modification; it is not
   F01 and must stay out of the F01 commit.
7. F01 uncommitted → **`B-02-02`** above.

## Regression State After This Gate

- `tests/f01` **75/75** (working tree with the cache and cache-free copy), `tests/phase-02`
  F01 suites **206 + 33** (×3 deterministic, 206 in all four `NODE_ENV`).
- Root: `pnpm install --frozen-lockfile` 0, `pnpm lint` 0, `pnpm typecheck` 0 (**8** `Done`),
  `pnpm test` **25 files / 339 tests** in all four `NODE_ENV` environments, `pnpm format:check`
  0, `pnpm build` 0 matching the Phase 01 baseline byte-for-byte.
- Phase 01 suites (`tests/f02`…`tests/f07`, 506 tests at the Phase 01 gate) are **not** run at
  this feature gate — the phase-end regression per `WORKFLOW.md` §3 covers them; no Phase 02
  file outside `packages/shared/src/**`, the three root ignore files, `tests/f01/**` and
  `tests/phase-02/**` was touched.
- `/api/health`, `apps/api`, `apps/web` source, root `package.json`, root `vitest.config.ts` and
  the `db/**`/`scripts/**` trees are untouched — no network, no UI, no storage, no secret in this feature.

## PM Ruling on the Two Card/Plan Tensions

- **`recordBaseFields` (dev Known Gap 2 → DR-23, no code change).** The plan's file-layout row
  was a typo; the card is the contract. `records.ts` exports only `RECORD_SCHEMA_VERSION` and
  `recordBaseShape`; `plan.md` corrected. A later feature that needs a second envelope helper
  asks for it in its own card. **No rework.**
- **Vite cache (dev Known Gap 1 → DR-22, card amended).** The developer stopping to ask was
  the right call: the fix is an ignore, not a deletion, and no agent deleted or edited the
  cache. **Rework loop stays 0** — this was a card amendment, not a defect.

No escalation: no behavior-changing spec contradiction arose in F01.
