# F10 Gate

- Result: **ACCEPT**
- Rework loop: **0** of max 3 (no rework needed)
- Evidence checked: dev report (`features/F10-storage-adapter-and-merge-dev-report.md`),
  QA test report (`features/F10-storage-adapter-and-merge-test-report.md`, verdict **PASS WITH
  NOTES**, **0 blocker / 0 major / 0 minor**), the QA command matrix, the two QA-owned test
  diffs (PM read both files), the 14 mutation controls, and the root gauntlet
- Open defects: **none** (`D-01-F10-*`: none filed). Notes **N1–N6** ruled below; **`B-02-17`
  CLOSED**; new non-blocking **`B-02-18`** and **`B-02-19`**
- Next: **F11 — `README.md` Phase 2 refresh** (card
  `features/F11-readme-phase2-refresh.md`, already written). **`B-02-19`** (the F10 commit +
  QA fresh-clone re-check) is now **AUTHORIZED**. After F11 the phase completes.

## Decision — ACCEPT

1. **Every acceptance criterion passes with automated evidence, from tests written before the
   implementation was read.** All 10 ACs PASS (`f10-merge.acceptance.test.ts` 61 tests,
   `f10-merge-property.test.ts` 10,000 seeded property cases + a 126-instant grammar corpus,
   `f10-types-and-adapter.acceptance.test.ts`, `f10-barrel.acceptance.test.ts`,
   `f10-source-scan.test.mjs` 31 guards, `f10-typecheck.test.mjs` 2 guards over a strict-TS
   probe). F10 QA **80** Vitest ×3 + **33** `node --test` ×3, whole Phase 02 QA Vitest
   **2371/2371** (47 files; was 2291/43) and the Phase 02 guard run **245/245** with **0
   `not ok`** lines.
2. **The safety-critical logic is pinned and cannot drift.** `mergeRecords` LWW + tombstones
   is killed by **14 mutants / 14 killed**: local/remote later (M1), the tombstone tie rules
   (M2/M4),
   tombstones filtered (M3), sort removed (M5) / `localeCompare` (M6), loose `isTombstone` (M7),
   string comparison (M8), tolerated unparseable `updatedAt` (M9), in-place mutation (M10),
   collection order (M11), a review collection added (M12), an eighth adapter member (M13),
   `PACKAGE_NAME` restored (M14). The instant grammar is validated component-wise **as written**
   (month 1-12, day within the month with the Gregorian leap rule, hour/minute/second) before any
   arithmetic — the `D-01-F08-1` class of
   rollover defect does not recur — and every input record is validated before any result is
   returned (no silent partial result).
3. **Scope is exactly the card.** Only `packages/storage/src/{types,adapter,merge}.ts` (new),
   `index.ts` (rewritten barrel, `PACKAGE_NAME` retired), four colocated test files (51 tests;
   `packages/storage` **4 files / 51 tests**), and the dev report. `packages/storage/package.json`
   and `pnpm-lock.yaml` unchanged (still dependency-free, DR-16); no `tests/**`, config, root
   script or spec edited by the developer; the pre-existing `.openidea/` and
   `.commandcode/taste/taste.md` entries untouched.
4. **Purity and privacy hold.** Source scan: no `console.`, `fetch(`, `XMLHttpRequest`/
   `WebSocket`/`sendBeacon`, storage APIs, `document.cookie`, `process`/`Buffer`, timers,
   `crypto`, `Date.now`, no-arg `new Date()`, `Math.random`, `process.env`, no `any` or TS
   suppression, no dynamic import, no `dexie`/`zod`/`@coach/shared`/`node:` import; output uses
   `<`/`>` code-unit ordering (no `localeCompare`/`Intl`); runtime returns plain data objects;
   11 XSS payloads copied verbatim and hostile ids (`__proto__`, `constructor`) do not pollute
   `Object.prototype`.
5. **Root gauntlet green** at the gate: `pnpm install --frozen-lockfile` 0, `pnpm lint` 0,
   `pnpm typecheck` **8** `Done`, `pnpm test` **49 files / 1140 tests** in all four `NODE_ENV`
   values (46/1090 → +3 files / +50 tests), `pnpm format:check` 0, `pnpm build` = pinned baseline
   (`dist/index.html` 0.57 kB, CSS 7.22 kB, JS 348.14 kB │ gzip 108.18 kB, precache 7 entries /
   347.71 KiB). `tests/f01` **76/76**, `tests/f02`…`tests/f07` green, `tests/f04` **121/121**
   (`B-02-06` stays closed). Every `node --test` claim checked for `not ok` lines: **0**
   (**DR-33 C** satisfied).

## QA adaptations and fix confirmed in writing (DR-10 / DR-14 item 3 / DR-16 / DR-33)

PM read both files. Scoping-only, no assertion deleted, skipped, focused or loosened; every
retired assertion has a stricter positive replacement.

1. **`tests/f01/workspace-contract.test.mjs` — the DR-14 item 3 adaptation for
   `packages/storage` (card §"Test-Only Requirements"), exactly as authorized.** The placeholder
   block now excludes `shared` and `storage` (`PLACEHOLDER_PACKAGES`), and a new
   `packages/storage — DR-14 positive pinning (F10)` block adds **6** `it`s: manifest contract
   + **dependency-free** (`dependencies`/`devDependencies`/`peerDependencies` all `undefined`,
   DR-16), `tsconfig.json` extends the base config with `noEmit`, `src/index.ts` a relative-re-export barrel
   (`./types`, `./adapter`, `./merge` pinned positively, no `PACKAGE_NAME`, no `import`),
   `index.test.ts` as the barrel test (still pins the retired symbol + `toBe(false)`), the exact
   flat **8-file** `src` set (`adapter{,.test}.ts`, `index{,.test}.ts`, `merge{,.test}.ts`,
   `types{,.test}.ts`), and no `@coach/`/`node:`/`zod`/`dexie` import in any `src` module. The
   four still-placeholder packages keep their exact Phase 01 assertions; the dependency guards
   still require `packages/storage` empty. Red before (`tests/f01` 75 tested / 73 pass / 2 fail
   = the two storage placeholder assertions) → **76/76** after, **0 `not ok`** lines; the file's
   own count is unchanged at 55. **Assertion arithmetic: 75 − 5 placeholder `it`s + 6 positive
   `it`s = 76** (note N1).
2. **`tests/phase-02/f02-units-and-date-helpers/f02-source-scan.test.mjs` — the `B-02-17` /
   `D-01-F09-1` fix (DR-33 B), verified at `:41-52`.** `it.each(MODULES)(…)` → `for (const
   relativePath of MODULES) { it(...) }` inside the same `describe`, `assert.ok(existsSync(...))`
   body and message **verbatim**, nothing else changed (the only other edit is the explanatory
   comment). **Before**: `# tests 8 / # pass 8 / # fail 0` **plus 1 `not ok`** line
   (`TypeError: it.each is not a function`) — the four `AC-F02-10` assertions and the two
   following `it`s never registered. **After**: `# tests 14 / # pass 14 / # fail 0`, **0 `not ok`**
   lines, four visible passing subtests (`units/pace.ts`, `units/duration.ts`,
   `date/local-date.ts`, `date/week.ts`). The measured per-file count **14** is exactly PM's
   prediction (10 plain `it(` + 4 loop cases), so nothing was tuned to a target. QA's sweep of
   every `*.test.mjs` for `it.each`/`test.each`/`describe.each` finds no remaining call site
   (only the explanatory comment); the 32 Vitest `.ts` files legally keep `it.each`, including
   `f01-…/barrel.test.ts`, which was **not** edited. **`B-02-17` CLOSED** before the F10 gate.
   The Phase 02 guard run rises from 206 counted (+1 masked suite-definition error) →
   **245/245 with 0 `not ok`** (+6 from the fix, +33 F10 guards). Not a rework, no developer
   action, no production change.

## PM rulings on the QA notes

- **N1 — `tests/f01` measured 76/76, not 75/75 — RULED: accept 76/76 as-is.** The arithmetic is
  the card's own: the 5 `packages/storage` placeholder `it`s retire and 6 positive `it`s replace
  them (mirroring the `packages/shared` replacement, which also went 5 → 6 in F01):
  75 − 5 + 6 = **76**. Every retired assertion has a stricter replacement (dependency-free
  manifest, relative barrel with positive module pins, exact 8-file set, import scan), the file's
  own count is still 55, and QA correctly reported the measurement instead of merging an `it`
  back to hit a target (DR-33 B precedent). **No re-merge request, no count adjustment.**
- **N2 — instant-grammar leniency (seconds optional) — accepted as-is.** `mergeRecords` accepts
  `YYYY-MM-DDTHH:MMZ` while the shared `isoDateTimeSchema` requires seconds. Leniency only:
  every instant `isoDateTimeSchema` accepts is accepted and ordered correctly (126-instant
  corpus test), nothing the card requires is weakened, and **card §Risks is the contract** —
  Phase 5/13 callers validate records with the shared zod schemas first (`isoDateTimeSchema`),
  so a malformed remote record fails there with a readable error instead of here. Recorded for
  the Phase 5 adapter card and the Phase 13 Drive card in **`B-02-18`**.
- **N3 — millisecond resolution (fractions beyond 3 digits collapse) — accepted as-is.**
  REQ-F10-6 requires instant comparison, not sub-millisecond resolution; two instants differing
  only beyond the third fractional digit tie and fall to the tie rule (measured: `.123456789Z`
  vs `.123456788Z` → local wins). No card line to add; recorded in **`B-02-18`** for the same
  Phase 5/13 callers (none of the Phase 2 record schemas emit sub-millisecond `updatedAt`).
- **N4 — within-input duplicate ties have no tombstone preference — accepted as-is.** Card rule 5
  ("a tie keeps the later array element") is applied inside one input before the cross-side
  tombstone rule, so a later live duplicate in the same array outranks an earlier tombstone in
  the same array. That is the literal reading of REQ-F10-6 rules 4–5 and DR-16; QA wrote its
  property invariant against the collapsed side winners accordingly. No change.
- **N5 — `isTombstone` is the literal `deletedAt !== null` — accepted as-is.** The literal
  REQ-F10-6 definition (a runtime `undefined` therefore reads as a tombstone; typed callers pass
  `null`), pinned by a dedicated documented test as the card's invalid-input coverage requires.
  No change.
- **N6 — three QA-side test-expectation errors found and corrected in the QA suite — accepted.**
  All three were harness/expectation bugs in QA's own files (a negative-offset row with swapped
  instants, a `find`-by-id identity check picking the loser, a tombstone invariant ignoring
  rule 5); none was an implementation defect and no production or delivered assertion moved.
  Bite is proven independently by 14/14 killed mutants.

## Records

- **DR-34** (new, in `docs/reports/decisions.md`) — F10 ACCEPT: the DR-14 `packages/storage`
  guard adaptation and the `B-02-17` fix confirmed in writing, notes N1–N6 ruled, `B-02-17`
  closed, `B-02-19` authorized, `B-02-18` opened as a non-blocking forward note, F11 re-checked.
- **`B-02-17` — CLOSED** (fix landed, `f02-source-scan.test.mjs` 14/14, 0 `not ok`; phase-02
  guard run 245/245). Not a rework; F09 does not reopen.
- **`B-02-19` — new, commit AUTHORIZED**: F10 is uncommitted at gate time (all F10 evidence is
  working tree evidence). Orchestrator commit `phase-02: storage adapter and merge [F10]`,
  **explicit paths only**, never `git add -A` (so `apps/web/.vite/`, `.openidea/` and the
  pre-existing `.commandcode/taste/taste.md` modification stay out). Must close before the
  Phase 02 gate.
- **`B-02-18` — new, non-blocking**: `mergeRecords` instant-grammar leniency (N2) and
  millisecond resolution (N3) recorded for the Phase 5 local-adapter card and the Phase 13
  Drive card; the validation boundary stays the shared zod schemas.
- **`B-02-16` (F09 commit)** — QA's environment line records branch head
  `45161f2 phase-02: review schemas [F09]`, so the commit exists and the `B-02-17` fix shipped
  with the F10 working tree (not in it), exactly as authorized. The **fresh-`git clone` re-check
  is still outstanding** (it may cover `B-02-02`…`B-02-16` in one clone if the earlier feature
  commits are in the branch, which PM cannot verify without git access).
- **`B-02-02` / `B-02-03` / `B-02-04` / `B-02-07` / `B-02-09` / `B-02-11` / `B-02-13` /
  `B-02-15` / `B-02-16`** — unchanged, still open, must close before the Phase 02 gate.
- **`B-02-05` / `B-02-08` / `B-02-10` / `B-02-12`** — unchanged (non-blocking, owned by later
  phase cards). F10 adds no free-text field and no enum duplication, so `B-02-08`/`B-02-12` gain
  no new member from this feature.
- **`B-01-01` / `B-02-01` / `B-02-06` / `B-02-14`** — closed, not reopened. Standing gate
  checks applied: **8** `Done` lines; four-environment `pnpm test`; zero `not ok` lines.
- **Card amendment: none.** The F10 card was complete (its QA-owned line already named
  `tests/f01/**` and `tests/phase-02/f10-*/**`); the DR-33 E re-check held by measurement.
- **PM doc edits at this gate** (this gate, `state.md`, `status.md`, `backlog.md`,
  `decisions.md` DR-34, `memory-bank/**`) are documentation only — no code, config or test
  touched.

## Fresh-Clone Re-check (`B-02-19`, after the F10 commit)

Expected numbers at the F10 commit, from a fresh `git clone`: clone `git status --short` clean
before and after; `pnpm install --frozen-lockfile` 0; `pnpm lint` 0; `pnpm typecheck` **8**
`Done`; `pnpm test` **49 files / 1140 tests** with `NODE_ENV` unset, `development`, `test` and
`production` (`packages/storage` **4 files / 51 tests**: index 3, types 8, adapter 4, merge 36);
`pnpm format:check` 0; `pnpm build` = pinned baseline (`dist/index.html` 0.57 kB, CSS 7.22 kB,
JS 348.14 kB │ gzip 108.18 kB, precache 7 entries / 347.71 KiB); `pnpm test:e2e` 0 with the
one-line Phase 9 notice; `tests/f01` **76/76** (`storage` positive pinning, exact flat 8-file
`src` set; `packages/shared/src` pin **51** unchanged), `tests/f02` 38/38, `tests/f03` 76/76,
`tests/f04` **121/121**, `tests/f05` 89/89, `tests/f06` 56/56, `tests/f07` 56/56; QA Phase 02
Vitest **2371/2371** (f10 **80**); QA Phase 02 `node --test` **245/245 with zero `not ok`
lines** (f10 **33**, `f02-source-scan` **14**); barrel pin **103**; `packages/shared/src`
**51** files. Commit paths (explicit only): `packages/storage/package.json` (**unchanged — do
not commit it**), `packages/storage/src/{types,adapter,merge,index}{,.test}.ts`,
`tests/f01/workspace-contract.test.mjs`,
`tests/phase-02/f02-units-and-date-helpers/f02-source-scan.test.mjs`,
`tests/phase-02/f10-storage-adapter-and-merge/**`, the F10 reports (card, dev report, test
report, this gate) and the PM doc updates. `apps/web/.vite/`, `.openidea/` and
`.commandcode/taste/taste.md` stay out.

## Regression State At This Gate

- **No red F10 / Phase 01 / Phase 02 suite.** F10 QA **80** Vitest ×3 (also under
  `TZ=Pacific/Kiritimati` and `TZ=America/Adak`), F10 guards **33/33** ×3 with 0 `not ok`,
  Phase 02 QA Vitest **2371/2371** ×3, Phase 02 guard run **245/245** with 0 `not ok`,
  `tests/f01` **76/76**, `tests/f02` 38/38, `tests/f03` 76/76, `tests/f04` **121/121**,
  `tests/f05` 89/89, `tests/f06` 56/56, `tests/f07` 56/56 (Phase 01 total **512**);
  root `pnpm test` **49 files / 1140 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`,
  `pnpm lint` / `pnpm format:check` 0, `pnpm build` = pinned baseline.
- Guard pins green: `tests/f01` `packages/storage` adapted to positive pinning (exact 8-file
  `src` set); `packages/shared/src` **51** files and barrel **103** symbols unchanged (F10 adds
  nothing under `packages/shared`).
- **`B-02-17` CLOSED.** No open defect from F10.
- **F10 is ACCEPTED (rework loop 0).** The phase proceeds to **F11**; `B-02-19` (commit +
  clone re-check) is authorized.
