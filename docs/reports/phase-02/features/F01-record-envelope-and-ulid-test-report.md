# F01 Test Report

## Scope
F01 — Record envelope, ULID, primitives, untrusted text (+ `zod` in `packages/shared`), the
`tests/f01` DR-14/DR-20/DR-22 adaptations, and the DR-22 `.vite` ignore guards.

## Environment
- clean clone: **no for the F01 working tree (F01 uncommitted)** — replaced by (a) a fresh
  working-tree copy without the generated cache (`rsync` excludes `node_modules`, `.git`,
  `.vite`, `.openidea`, `dist`, `coverage`, `.wrangler`) and (b) a real `git clone` of the
  branch at committed HEAD `2089338` (Phase 01 merge, no F01 changes, no `.vite/` cache).
- branch/commit: `phase-02-shared-schemas`, HEAD `2089338` (F01 is uncommitted at the gate;
  orchestrator commit pending).
- Node v22.19.0, pnpm 10.18.0 (pinned `packageManager`), macOS (Darwin).
- Working tree **still contains `apps/web/.vite/`** (18 files, every file mtime
  `Dec 16 10:47`, zero files newer than 11:00 — untouched by QA and developer).
- QA suites added (DR-21 layout, QA-owned):
  - `tests/phase-02/vitest.config.ts` — QA Vitest runner (root config untouched); `zod` is
    aliased to the single workspace copy `packages/shared/node_modules/zod` so no new
    dependency is added.
  - `tests/phase-02/f01-record-envelope-and-ulid/` — `helpers.ts`, `ulid.test.ts` (53),
    `primitives.test.ts` (100), `text.test.ts` (20), `records.test.ts` (18),
    `barrel.test.ts` (15) = **206 Vitest tests**; plus `f01-workspace-manifest.test.mjs`,
    `f01-source-scan.test.mjs`, `f01-vite-ignore-config.test.mjs` = **33 `node --test`
    tests** (11 suites).
- Tests were written from the card **before** reading `packages/shared/src/**`. First run:
  205/206 green — the single failure was a QA vector typo (a 25-char ULID literal;
  corrected to `01J9V6M0G7Q2R5T8W3X4Y5Z6A7`), not an implementation gap.

## Acceptance Evidence
| Criterion | Test or command | Result | Evidence |
|---|---|---|---|
| AC-F01-1 | `f01-workspace-manifest.test.mjs` (9 tests) + `git diff pnpm-lock.yaml` | PASS | `packages/shared/package.json` keys exactly `dependencies,name,private,scripts,type,version`; `dependencies = { zod: "^4.6.7" }` = `apps/web` range; no `devDependencies`; lockfile importer lists only `zod` `specifier: ^4.6.7` `version: 4.6.7`, no devDeps; five other packages `{}`; realpaths of `packages/shared/node_modules/zod` and `apps/web/node_modules/zod` equal (`zod@4.6.7`); lockfile diff = `-  packages/shared: {}` → `+  packages/shared: dependencies: zod: specifier ^4.6.7 / version 4.6.7` only |
| AC-F01-2 | `ulid.test.ts` | PASS | accepts 8 canonical vectors incl. `01ARZ3NDEKTSV4RRFFQ69G5FAV`, `00000000000000000000000000`, `7ZZZZZZZZZZZZZZZZZZZZZZZZZ` and all 8×32 first-char/alphabet combos; rejects lowercase/mixed case, 25, 27, first char `8`/`9`/`Z`, `I`/`L`/`O`/`U`, UUID, spaces/newline, empty, 12 non-string values; 1,000 seeded strings agree with an independent canonical regex |
| AC-F01-3 | `ulid.test.ts` | PASS | 26 canonical chars; timestamp prefix equals an **independent** Crockford encoder (`decodeCrockford(value[0..10]) === BigInt(nowMs)`); suffix equals independent encoding of `randomBytes(10)` (80 bits); `randomBytes` called exactly once with `10`; deterministic for same inputs, changes with either input; `nowMs = 0` and `2**48-1` accepted; `2**48`, `-1`, `1.5`, `NaN`, `±Infinity`, `2**48+1` throw `RangeError`; 0/1/5/9-byte returns throw `RangeError`; `randomBytes` throw propagates the same instance (and a non-Error throw unchanged); 2,000 seeded round-trips unique and canonical; lexicographic ordering with constant entropy |
| AC-F01-4 | `f01-source-scan.test.mjs` | PASS | 0 hits for `Date.now`, `new Date()`, `Math.random`, `crypto`, `performance.now`, `getRandomValues`, `randomUUID` across all non-test sources in `packages/shared/src/**` |
| AC-F01-5 | `primitives.test.ts` | PASS | accepts `2026-12-06T05:30:00.000Z`, `…Z`, `.1Z`, `.12Z`, `.123456Z`, epoch, leap-day, 500 seeded real instants; rejects `+07:00`, `-05:00`, date-only, no `Z`, space separator, `not-a-date`, `2026-13-01T00:00:00Z`, `2026-02-30`, `2026-02-29`, `24:00`, `05:60`, `05:30:60`, trailing dot, lowercase `z`, trailing text/space/newline, empty, 9 non-strings |
| AC-F01-6 | `primitives.test.ts` | PASS | accepts `2026-12-06`, `2028-02-29`, `2000-02-29`, …; rejects `2026-02-30`, `2026-02-29`, `2100-02-29`, `2026-13-01`, `2026-2-3`, ISO instant, slashes, compact, padding, empty, non-strings; 400 seeded dates agree with `Date.UTC` calendar truth; leap/non-leap year table |
| AC-F01-7 | `primitives.test.ts` | PASS | `weekdaySchema` accepts exactly `['mon','tue','wed','thu','fri','sat','sun']` (`schema.options` deep-equal), rejects `Mon`, `MON`, `monday`, `mo`, `mon.`, spaces, empty, 9 non-strings; `hhmmSchema` accepts all 1,440 `HH:MM` values, rejects `24:00`, `25:00`, `7:30`, `07:60`, `07:99`, `0730`, `07:30:00`, `23:60`, `-1:00`, `ab:cd`, `07:5`, `07.30`, spaces, empty, non-strings |
| AC-F01-8 | `text.test.ts` | PASS | full range 0x00–0x1F (only `\n`/`\t` kept) + 0x7F–0x9F removed; printable ASCII, non-ASCII and emoji preserved; `safeTextSchema(200)` accepts 200 chars unchanged, rejects 201/500/5000 (issues non-empty, no truncation), checks raw length before stripping, honours `max` 0/1/500; strips `\u0000 \u0007 \u001b \u007f` and C1, keeps `\n`/`\t`; 8 script/HTML payloads round-trip verbatim (no escaping, no `&lt;`/`&amp;`, not executed — value only); idempotence + 500/1,000 seeded fuzz cases |
| AC-F01-9 | `records.test.ts` | PASS | strict object from `recordBaseShape` accepts live (`deletedAt: null`) and tombstone (`deletedAt` ISO) and 200 seeded records; rejects missing `deletedAt`, `deletedAt: undefined`/`""`/`0`, non-ULID ids (lowercase, 25, 27, empty, UUID, first char `8`), `schemaVersion` `0`/`2`/`"1"`/`null`, local-offset and date-only `createdAt`/`updatedAt`, missing `id`/`schemaVersion`/`createdAt`/`updatedAt`, extra key, non-object inputs; `recordBaseShape.deletedAt.safeParse(undefined).success` = false, `null` = true |
| AC-F01-10 | `barrel.test.ts` + `f01-source-scan.test.mjs` + `tests/f01` positive pin | PASS | all 11 contracted exports present and `===` the source-module bindings; runtime key set is exactly the 11 + `ULID_LENGTH`; `PACKAGE_NAME` absent; `recordBaseFields` absent; `index.ts` is four `export * from './…';` lines and contains no import/logic; source scan confirms the same |
| AC-F01-11 | `f01-source-scan.test.mjs` | PASS | every import/export specifier is `zod` or `./…`; no `@coach/*`, no `node:` builtin, no `require(`, no dynamic `import(`, no `console.`, `fetch(`, `XMLHttpRequest`, `WebSocket`, `sendBeacon`, `localStorage`, `sessionStorage`, `indexedDB`, `document.cookie`, `navigator`, `process`, `Buffer`, `.passthrough(`, `zod/mini`, explicit `any`; no skipped/focused/todo colocated tests |
| AC-F01-12 | `records.test.ts`, `primitives.test.ts`, `text.test.ts` | PASS | every rejection asserts a non-empty `issue.message`; `issue.path` names the field for `id`, `schemaVersion`, `createdAt`, `updatedAt`, `deletedAt`; nested envelope path is `['record','id']`; extra-key `unrecognized_keys` carries a non-empty message (path is `[]` at top level, `['record']` when nested) |
| AC-F01-13 | root commands (see Command Log) | PASS | `pnpm install --frozen-lockfile` 0; `pnpm lint` 0; `pnpm typecheck` 0 with **8** `Done` lines; `pnpm test` 25 files / 339 tests in all four `NODE_ENV`; `pnpm format:check` 0; `pnpm build` 0 with dist byte-identical to the pre-existing build and to the Phase 01 gate (`index-By-q5NCC.css` 7 220 B, `index-CT6Zp-1k.js` 348 136 B, `precache 7 entries (347.71 KiB)`, `workbox-abeb32eb.js`) — all **with `apps/web/.vite/` present** |
| AC-F01-14 | `node --test tests/f01/*.test.mjs` ×3 | PASS | **75/75, 0 failed, 0 skipped** each run (Phase 01 had 71; +4 newly added, 0 removed), incl. the three `clean-clone.test.mjs` assertions that now pass **unedited** |
| AC-F01-15 | `f01-vite-ignore-config.test.mjs` (`AC-F01-15` suite) | PASS | each of `.gitignore`, `.prettierignore`, `eslint.config.js` equals its Phase 01 baseline **plus exactly one inserted line** (`.vite/`, `.vite/`, `'**/.vite/**',`); `git diff --stat` = `3 files changed, 3 insertions(+)`, 0 deletions; 11 root scripts deep-equal the pinned map |
| AC-F01-16 | `pnpm lint`, `pnpm format:check` in the working tree with the cache | PASS | `lint` exit 0, 0 `.vite` mentions in output; `format:check` exit 0, `All matched files use Prettier code style!`, 0 `.vite` mentions |
| AC-F01-17 | `f01-vite-ignore-config.test.mjs` (`AC-F01-17` suite, temp copy in `os.tmpdir()`) | PASS | ESLint: `apps/web/.vite/deps/probe.js` and `packages/shared/.vite/probe.js` ignored; identical violation in `packages/shared/src/probe.js` → `errorCount > 0` (`no-unused-vars`/`no-debugger`); `packages/shared/src/probe.ts` still reports `@typescript-eslint/no-explicit-any`; `.hidden-probe.js` and `probe.min.js` **not** ignored. Prettier: `.vite` probes ignored (incl. root-level `.vite/`), `probe.js`/`probe-types.ts` not ignored with parsers `babel`/`typescript`, `prettier.check` proves the probe content is unformatted; CLI `prettier --check .` passes with only `.vite` violations and fails naming `packages/shared/src/probe.js` when the source violation exists; dotfile/`.min.js` not ignored; 10 Phase 01 gitignore patterns still match |
| AC-F01-18 | `f01-vite-ignore-config.test.mjs` (`AC-F01-18` suite) + read-only git checks | PASS | `apps/web/.vite/` exists, directory, 18 files incl. `deps/_metadata.json`; zero files newer than 11:00 (all `Dec 16 10:47`); `git ls-files apps/web/.vite` empty; `git status --porcelain` has 0 `.vite` entries; `git check-ignore -v` → `.gitignore:10:.vite/` for `apps/web/.vite`, `apps/web/.vite/deps/zod.js`, `.vite/x`; `.openidea` still not git-ignored |

### Command Log (QA-run, repository root unless stated)
| Command | Result | Excerpt |
|---|---|---|
| `pnpm vitest run --config tests/phase-02/vitest.config.ts` ×3 | PASS (0) each | `Test Files 5 passed (5)` / `Tests 206 passed (206)` (ulid 53, primitives 100, text 20, records 18, barrel 15) |
| same, 4 × `NODE_ENV` (unset/development/test/production) | PASS (0) each | `Tests 206 passed (206)` in all four (DR-12 B rule 5) |
| `node --test tests/phase-02/f01-record-envelope-and-ulid/*.test.mjs` ×3 | PASS (0) each | `# tests 33 / # suites 11 / # pass 33 / # fail 0 / # skipped 0` |
| `node --test tests/f01/*.test.mjs` ×3 clean | PASS (0) each | `# tests 75 / # pass 75 / # fail 0 / # skipped 0` |
| `pnpm install --frozen-lockfile` | PASS (0) | `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 494ms` |
| `pnpm lint` | PASS (0) | `> eslint .` — no findings (cache present) |
| `pnpm typecheck` | PASS (0) | `Scope: 8 of 9 workspace projects`; `grep -c "typecheck: Done"` = **8** |
| `env -u NODE_ENV pnpm test` | PASS (0) | `Test Files 25 passed (25)` / `Tests 339 passed (339)` |
| `NODE_ENV=development pnpm test` | PASS (0) | `Test Files 25 passed (25)` / `Tests 339 passed (339)` |
| `NODE_ENV=test pnpm test` / `NODE_ENV=production pnpm test` | PASS (0) each | `Test Files 25 passed (25)` / `Tests 339 passed (339)` |
| `pnpm format:check` | PASS (0) | `All matched files use Prettier code style!` |
| `pnpm build` | PASS (0) | `dist/index.html 0.57 kB`, `dist/assets/index-By-q5NCC.css 7.22 kB`, `dist/assets/index-CT6Zp-1k.js 348.14 kB │ gzip: 108.18 kB`, `PWA v2.0.0 / precache 7 entries (347.71 KiB)`, `files generated: dist/sw.js, dist/workbox-abeb32eb.js`; sha256 of every dist artifact identical before/after |
| Clean copy without cache: `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm format:check` | PASS (0) each | install `Done in 14.1s`; lint no findings; `All matched files use Prettier code style!` |
| `git clone --branch phase-02-shared-schemas <repo>` at HEAD `2089338`, then install/lint/format:check | PASS (0) each | `2089338 Merge phase-01-scaffold into integration`; install `Done in 11.2s`; lint no findings; format clean |
| Mutation negative control (scratch copy only, repo untouched) | PASS (tests bite) | removing `.nullable()` from `records.ts` → `Tests 5 failed \| 201 passed`; loosening `ulidSchema` to `^[0-9A-Za-z]{25,26}$` → `Tests 13 failed \| 193 passed`; restored → `206 passed` |

## Extra Checks
- **security/XSS:** 8 script/HTML payloads (`<script>`, `<img onerror>`, `<svg/onload>`,
  `SQL`-looking, template injection, `document.cookie` exfiltration strings) are accepted as
  plain text, returned byte-identical, never escaped into entities and never evaluated;
  control characters around them are stripped; oversized input (201/500/5000 chars) fails
  validation instead of truncating.
- **purity / privacy invariants:** no `fetch`, no network API, no storage API, no
  `console.*`, no `Date.now`, no `new Date()`, no `Math.random`, no `crypto`, no
  `performance.now`, no `process`, no `navigator` anywhere in `packages/shared/src/**`;
  `createUlid`'s only clock/entropy sources are parameters. No training/health data, no
  secret, no `.env` in the tree.
- **offline / 375 px:** not applicable — F01 has no UI and no network path (no service worker,
  no fetch client touched).
- **determinism / flakiness:** every QA suite run 3× (Vitest 206, node guards 33, tests/f01
  75) with identical results; no timing, network, randomness (seeded `mulberry32`) or
  host-clock dependency; `tests/f01/clean-clone.test.mjs` unchanged and green.
- **regression:** `tests/f01` 75/75 (both the working tree with the cache and the
  cache-free copy); root commands green in all four `NODE_ENV` in the working tree. Full
  Phase 01 suite (`tests/f02`…`tests/f07`, 506 tests at the Phase 01 gate) is **not** run at
  the F01 gate — it is the phase-end regression per `WORKFLOW.md` §3; no Phase 02 file outside
  `packages/shared`, the three root ignore files and `tests/f01`/`tests/phase-02` was touched.
- **scope / ownership:** `git status` shows QA wrote only `tests/f01/lib.mjs`,
  `tests/f01/workspace-contract.test.mjs`, `tests/phase-02/**` and this report; no
  production, config, PM or memory-bank file was edited by QA. `apps/web/.vite/` file count
  (18) and mtimes (`Dec 16 10:47`) unchanged; `.openidea/` untouched.

## Test Adaptations Made (scoping-only, DR-10 / DR-14 / DR-20 / DR-22)

1. **`tests/f01/lib.mjs`** — new exported `DR14_PACKAGE_DEPS = { shared: ['zod'] }` with the
   DR-14 rationale comment. `DR06_APP_DEPS`, `DR06_ROOT_DEV`, `ROOT_SCRIPTS` and
   `COPY_EXCLUDES` unchanged (QA deliberately did **not** add `.vite` to `COPY_EXCLUDES`:
   leaving the cache in the clean copy makes the clean-clone run itself evidence that
   `pnpm lint` / `pnpm format:check` stay green with the cache present — the cache-free case
   is covered separately by the rsync copy and the `git clone` run).
2. **`tests/f01/workspace-contract.test.mjs` — placeholder retirement (`packages/shared`
   only, DR-14 item 3).** The other five packages keep their exact Phase 01 assertions
   (5 tests each, untouched text). For `packages/shared` the three retired assertions were
   replaced by **positive pinning** (6 tests):
   - `package.json`: exact DR-14 dependency (`['zod']`, same range as `apps/web`), existing
     fields and `devDependencies === undefined` kept;
   - `src/index.ts`: must be a barrel of relative `export … from './…'` statements only, with
     no `PACKAGE_NAME` and no imports (the exact-`PACKAGE_NAME` assertion retired);
   - `index.test.ts`: exists, imports `./index`, asserts `expect(`, and still pins
     `PACKAGE_NAME` is absent (`toBe(false)`);
   - `src` layout: exact F01 file set (the F02 card extends this list per DR-14 "extended per
     feature");
   - new: no file in `src` imports `@coach/*` or a `node:` builtin.
3. **`tests/f01/workspace-contract.test.mjs` — dependency allowlist (DR-14 item 2).** The
   `packages/*` arm now resolves per package through `DR14_PACKAGE_DEPS`: only
   `packages/shared → zod` is permitted, the other five must still declare nothing. Same
   per-package logic in the lockfile guard: `packages/shared` may list only `zod` (in
   `dependencies`, no `devDependencies`/`optionalDependencies`), the other five importers
   must equal `{}` and `packages/shared` must not stay `{}`.
4. **New B-01-01 / DR-20 guard** (3 tests): every `apps/*` and `packages/*`
   manifest declares `scripts.typecheck === 'tsc --noEmit'` (string, trimmed, no wrappers),
   and root `typecheck` stays exactly `pnpm -r run typecheck` with the 11-script inventory
   deep-equal to `ROOT_SCRIPTS`.
5. `tests/f01/clean-clone.test.mjs` and `tests/f01/scope-boundary.test.mjs` needed **no edit**
   — the three clean-copy command assertions now pass unedited (REQ-F01-12 landed).
6. Net effect: `tests/f01` 71 → **75** tests (no assertion deleted, no skips/focus, no
   loosened tolerance; +4 = 3 B-01-01 tests + 1 net in the `packages/shared` block).

## Defects
| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|
| — | — | — | — | **0 blocker, 0 major, 0 minor** |

## Notes (non-blocking observations, no action required for F01)
1. `primitives.ts` uses `Date.parse` inside `isoDateTimeSchema` as a final "real instant"
   check. It is a pure parser (no `Date.now`, no host timezone because the pattern pins the
   `Z` suffix), so AC-F01-4/AC-F01-11 hold; recorded for later readers.
2. `text.ts` `stripControlChars` concatenates character-by-character; the 200-char
   `safeTextSchema` cap keeps it bounded, so this is a style observation only.
3. `safeTextSchema(max)` does not validate `max` itself and `createUlid` accepts
   `randomBytes` returning more than 10 bytes (uses the first 10) — both are silent in the
   card and the developer disclosed them as Assumptions 5 and 7; neither is a defect.
4. `tests/f01`'s `packages/shared` `src` layout list is the F01 file set; the F02 card's QA
   must extend it (DR-14 "extended per feature") — same pattern as prior phases.
5. `apps/web/.vite/` remains on disk by DR-22 design (owner may delete it at any time; gate
   results are identical with or without it, proven by the clone/copy runs).
6. `.commandcode/taste/taste.md` carries a pre-existing working-tree modification (present
   before QA started); QA did not read or touch it, per the card.
7. F01 is **uncommitted** at this gate: the orchestrator's commit
   (`phase-02: record envelope… [F01]`) is pending; a post-commit fresh-clone re-run is
   recommended in the gate or phase-end regression.

## Verdict
**PASS WITH NOTES** — 0 blocker, 0 major, 0 minor; every AC-F01-1…AC-F01-18 evidenced by an
automated test or a reproduced command; `tests/f01` 75/75 after the DR-14/DR-20 adaptation and
the Phase 02 QA suites 206 + 33 = 239 tests green (3× deterministic, 4× `NODE_ENV`);
`B-01-01` guard in place; DR-22 three one-line ignores proven scoped by probes.
