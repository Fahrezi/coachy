# F02 Gate

- Result: **ACCEPT**
- Rework loop: **0/3** (no rework round consumed; not blocked)
- Feature: F02 — five review tables, v1→v2 migration registry, `requestPersistentStorage` and the
  Settings banner (`features/F02-review-tables-migrations-persist.md`, REQ-F02-1 … REQ-F02-9,
  AC-F02-1 … AC-F02-12)
- Evidence checked: `features/F02-…-dev-report.md`, `features/F02-…-test-report.md`, QA verdict
  **PASS WITH NOTES**, gate rules `DR-65`/`DR-66`/`DR-67`/`DR-69`/`DR-70`, `state.md`
- Open defects: none blocking. `D-05-F02-01` (minor) → **`B-05-05`** (backlog, not a rework)

## 1. Verdict basis (evidence only)

QA reproduced every acceptance criterion independently; **0 blocker / 0 major / 1 minor**;
**AC-F02-1 … AC-F02-12 all PASS**.

| Evidence | Result |
|---|---|
| QA phase-05 runner (`npx vitest run --config tests/phase-05/vitest.config.ts`) ×2 | **19 files / 399 tests** passed; f02-only **10 files / 230** |
| QA `f02-source-scan` (`node --test`) ×2 / `f02-persist-banner` | **47/47** / **24/24**, zero `not ok` |
| `packages/storage` project | 7 files / **138/138** |
| `apps/web` project | 12 files / **195/195** |
| Root `pnpm test` ×4 `NODE_ENV` (unset, `development`, `test`, `production`) | **68 files / 2063 tests** each |
| `tests/f01` / `tests/f03` / `tests/f06` | **58/58** / **76/76** / **56/56** |
| `tests/phase-02` node guards / isolated vitest | **268/268** zero `not ok` / **47 files / 2372** |
| `tests/f04` (`dependency-contract.test.mjs` only) | **9/9** |
| `pnpm typecheck` / `lint` / `format:check` / `install --frozen-lockfile` | **8 × Done** / 0 / 0 / up to date |
| `pnpm build` / `pnpm test:e2e` | `index-ByYKfX4s.js` 348.71 kB │ gzip 108.40 kB, precache 7 / 348.36 KiB / 0 (placeholder) |

Delivered and pinned: `COLLECTION_NAMES` 9 → **14** (DR-67 order, Phase-4 head byte-identical) +
frozen `REVIEW_COLLECTION_NAMES`; `STORAGE_SCHEMA_VERSION` **2**, explicit v1 map + v2 14-store map
(all `'id, updatedAt, deletedAt'`), registry `{2}` as a data no-op chained through `applySchema`
(validated before registration: `RangeError` naming the key for `3`, `2.5`, `1`, zero descriptors
registered); **genuine raw-Dexie v1 database** (9 stores, rows in all nine incl. tombstones) reopened
to v2 with every v1 row deep-equal, five new tables empty, upgrade once, second open no-op, fresh DB
directly at v2; review CRUD/round-trip in all five tables (nested payloads, `pain[]`,
`exercises[].sets[]`, 5 000-char note, `<script>`/`\u0000`/`\u001f`/`\u007f` as data); persist helper
matrix (`true`→granted, `false`/`undefined`→denied, absence/throw/rejection→unavailable, non-boolean
never granted, `this`-bound, never throws/logs, no network); one `role="status"` `<p>` with the
byte-exact DR-67 text on `'denied'` only, once per mount across re-renders, everything else renders
nothing. `packages/storage/src` = **14** files (unchanged), runtime surface **12** (measured).
Nothing is waived, lowered or reinterpreted at this gate.

## 2. `D-05-F02-01` ruling — **backlog (`B-05-05`), not fixed now**

StrictMode (exactly what `apps/web/src/main.tsx` uses) in a **development** build runs the mount effect
twice → **2** `persist()` calls for one mount; production runs it once; the banner renders once in both;
the API is advisory, idempotent, reads no data and no test pins the count as a permanent guarantee.
Why backlog rather than a pre-commit fix: it is **minor** with no behaviour, privacy or UX impact
(`WORKFLOW` §2d — minors go to the backlog); the 4 h phase budget has F03 (the largest feature) still
open; and the natural owner is the next card that opens `apps/web/src/routes/SettingsPage.tsx` (**Phase
09 Settings UI**; F03's Allowed Files do not include it). **`B-05-05` binding terms:** a `useRef`
mount guard so a dev StrictMode double effect still yields exactly one `persist()` call; production
stays one; the banner still renders exactly once and the `DR-67` text is unchanged; no new dependency;
the `f03`/`f06`/`apps/web` Settings pins stay byte-identical; bite proof = a dev-StrictMode probe
showing 1 call before → 1 call after. F02 does not reopen.

## 3. QA-owned repairs confirmed in writing

All under `DR-69 E` (pre-existing QA infrastructure, no rework loop, nothing deleted/skipped/lowered):

- 3 over-broad `f02-source-scan` arms (dev Known Gap 3) — `;`-tolerant version pin (still
  `deepStrictEqual ['STORAGE_SCHEMA_VERSION = 2']`), the checksum ban scoped to *computing* (the
  untouched Phase-02 `ExportBlob.checksum: string` survives, hashing still banned), persist-helper
  referrer = definition + exactly one consumer. Bite controls prove all three still discriminate.
- 6 `f02-persist-banner` harness bugs (the suite was 100 % unrunnable → **24/24** now). Dev Known
  Gap 5 accepted.
- `DR-69 B` pre-authorized re-pins: `f01-barrel` (surface 11 → 12), `f01-schema` (12 arms, v1 map now
  must **differ** from the 14-name list), `tests/f01/workspace-contract.test.mjs` (3 arms incl. the
  dynamic-import allowlist), `tests/phase-02/f10-**` (9 arms + the inverted review-name arm replaced
  by positive pinning), `apps/web/src/source-scan.test.ts` (+3 `DR-10` arms), `tests/f06`
  (`navigator` added to the Settings ban list). Per-assertion before → after diffs are in the report.
- **G-class, one item:** `tests/phase-02/f01-record-envelope-and-ulid/f01-workspace-manifest.test.mjs`
  was **not** in the card's QA-owned line and QA edited it (flagged for PM). **PM ruling: card
  guard-scope omission, CLOSED on the spot, no rework, no developer defect** (the `G-04-F03-01`
  precedent). File review confirms scoping-only and stricter: `DEPENDENCY_FREE_PACKAGES` =
  exactly `['agent','coach-engine','fitness']`, `packageAllow.storage` = exactly
  `['dexie','fake-indexeddb']`, the empty-importer arm kept for the other three, and a new **exact**
  `packages/storage` importer pin (`dexie` ^4.4.7 / `fake-indexeddb` ^6.2.9, groups equal). The file
  is added to the commit list (§5); the F03 card's QA-owned line gains it (`DR-71`).

## 4. Notes ruled

- **N-1** (AC-F02-3's missing-store-map branch unreachable through the public surface) — **accepted
  as designed**; the reachable arms are pinned behaviourally and the map lookup is pinned in source.
  A contract amendment (injectable store map) is **not** authorized: it would widen the F02 contract
  for no behavioural gain. Revisit only if a future phase makes the map dynamic.
- **N-2** (build **348.71 kB** │ gzip **108.40 kB** vs the F01 baseline 348.14 / 108.18, +0.57 kB, for
  the persist helper + banner) — **`DR-69 C` "build = pinned baseline" RE-PINNED** to the measured F02
  value; no test pins a number, later features report deltas against the immediately preceding
  measured value, and any re-pin is recorded in writing (`DR-71`).
- **N-3** / **N-4** (dev report inaccuracies about the F01 fixtures and the `tests/f01` arm count) —
  documentation only, corrected by QA in the test report; no feature impact.
- **N-5** (dev never ran `f02-persist-banner`) — accepted: the banner's executable evidence is QA's
  **24/24** run; the developer's own `SettingsPage.test.tsx` suite is green and does not substitute
  for it.
- **N-6** (`B-05-02`) — **CLOSED**: root `pnpm test` is now measured in all four `NODE_ENV` values
  (**68 / 2063** each), as `DR-69 C` requires.
- **Gate directive (QA-owned coverage, not a defect):** F02's AC-F02-11 row cited `tests/f04` with the
  **9**-test `dependency-contract.test.mjs` only, not the directory. **F03 QA and the phase regression
  must run the whole `tests/f04` suite (expected 122/122, the F01-gate number) and report it.**
- **`B-05-03`** unchanged (isolated-runner policy stands). **`B-05-04`** unchanged watch item: F02
  exercised the same `backendDB()`/`getAll()` read path across all fourteen collections with
  deep-equal round-trips, so no new risk; owner F03.

## 5. Commit

- F02 is **commit-authorized**: `phase-05: review tables, v1→v2 migration registry, persist helper
  [F02]`, **explicit paths only, never `git add -A`** (`DR-69 D`):
  `packages/storage/src/{types,schema,migrations,local-adapter,index}{,.test}.ts`,
  `apps/web/src/storage/persist{,.test}.ts`, `apps/web/src/routes/SettingsPage{,.test}.tsx`,
  `tests/f01/workspace-contract.test.mjs`, `tests/phase-02/f10-storage-adapter-and-merge/**`,
  `tests/phase-02/f01-record-envelope-and-ulid/f01-workspace-manifest.test.mjs` (§3),
  `tests/f03/**`, `tests/f06/**`, `apps/web/src/source-scan.test.ts`, `tests/phase-05/**`
  (`vitest.config.ts` + `f02-review-tables-migrations-persist/**`), the F02 reports and the PM doc
  updates.
- **Out:** `apps/web/.vite/`, `.openidea/`, the pre-existing `.commandcode/taste/taste.md`
  modification, `pnpm-lock.yaml` (joins the F01 commit only — F02 declares **no** new dependency),
  `packages/storage/package.json`, `packages/storage/tsconfig.json`, any root config/script.
- QA fresh-clone re-check stays folded into the single phase-end clone (`DR-69 D`).
- `B-05-05` is **not** a commit blocker (minor, advisory, Phase 09-owned).

## 6. Next

**F03 — FileExport: export all fourteen collections with `sha256:` checksum, validated import with
dry-run summary, corrupt/mismatched reject with no data change**
(`features/F03-file-export-import.md`; escalation **E-05-01** / `DR-68` recorded default (B) stands).
PM sets `state.md` current feature to F03, rework loop 0, not blocked. Phase 05 stays `in_progress`;
no owner approval implied.
