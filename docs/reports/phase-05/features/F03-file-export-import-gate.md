# F03 Gate

- Result: **ACCEPT**
- Rework loop: **0/3** (no rework round consumed; not blocked)
- Feature: F03 — FileExport: export all fourteen collections with `schemaVersion` + `sha256:` checksum,
  validated import with dry-run summary, all-or-nothing apply, corrupt/mismatched rejection with no data
  change, export → empty → import equality (`features/F03-file-export-import.md`, REQ-F03-1 … REQ-F03-10,
  AC-F03-1 … AC-F03-12), plus `REQ-F03-8` placeholder removal and `B-05-01`
- Evidence checked: `features/F03-…-dev-report.md`, `features/F03-…-test-report.md`, QA verdict
  **PASS WITH NOTES**, gate rules `DR-65`/`DR-68`/`DR-69`/`DR-70`/`DR-71`, `state.md`
- Open defects: none blocking. `D-05-F03-01` (minor) → **`B-05-06`**; `D-05-F03-02` (minor) →
  **fixed QA-only this round, CLOSED**

## 1. Verdict basis (evidence only)

QA reproduced everything independently; **0 blocker / 0 major / 2 minor** (both QA-owned, pre-existing);
**AC-F03-1 … AC-F03-12 all PASS**.

| Evidence | Result |
|---|---|
| QA phase-05 runner (`npx vitest run --config tests/phase-05/vitest.config.ts`) ×2 | **29 files / 553 tests** (f03-only 10 / 152) |
| QA `node --test tests/phase-05/f*/*.test.mjs` (5 scans) ×2 | **148/148**, zero `not ok` (`f01-source-scan` 36, `f02-source-scan` 49, `f02-persist-banner` 24, `f03-source-scan` 29, `f03-readme` 10) |
| `packages/storage` project | 8 files / **169/169** (dev said 168 — measured 169) |
| Root `pnpm test` (`NODE_ENV` unset, `production`) | **69 files / 2094 tests** each |
| `tests/f01` / `tests/f03` / `tests/f04` (whole) / `tests/f06` / `tests/f07` | **78/78** / **76/76** / **122/122** / **56/56** / **56/56** |
| `tests/phase-02` node guards / isolated vitest | **269/269** zero `not ok` / **47 files / 2372** |
| `pnpm typecheck` / `lint` / `format:check` / `install --frozen-lockfile` | **8 × Done** / 0 / 0 / up to date |
| `pnpm build` / `pnpm test:e2e` | `index-ByYKfX4s.js` 348.71 kB │ gzip 108.40 kB, precache 7 / 348.36 KiB (**`DR-71`** baseline unchanged) / 0 |

Delivered and pinned: `file-export.ts` (`ImportValidationError`, `canonicalExportJson`, `checksumOf`,
`exportAll`, `importAll`) + `LocalAdapter.export`/`import` delegation with
`STORAGE_FILE_EXPORT_PENDING` removed; `packages/storage/src` exact flat set **14 → 16**, runtime surface
**12 → 16** by identity (measured); checksum cross-checked against an independent node `createHash`
implementation; validation matrix (52 arms) field-paths-only with no payload leak and byte-identical
data after every rejection; injected write failure rolls back with the original error re-thrown by
identity and no `onChange`; round-trip `export → deleteDatabase → import → export` checksum-identical
over 14 collections incl. tombstones, nested review payloads and hostile text; 7 000-record volume
boundary. `B-05-01` closed with an independent bite proof (restoring `write` → `TS2578`).
Nothing is waived, lowered or reinterpreted at this gate.

## 2. Defect rulings

- **`D-05-F03-01` (minor) → BACKLOG `B-05-06`**, not rework, not a commit blocker.
  `tests/f06/root-commands.test.mjs` (Phase-04 QA harness, file unchanged this phase) failed its
  `pnpm typecheck` arm in **1 of 3** aggregate runs with a truncated pnpm log, while the same command
  standalone is exit 0 with 8 `Done` in 8 s and **2 of 3** aggregate runs were `56/56, # fail 0`.
  It is a load flake in a `spawnSync` harness (fixed 300 s per-command cap), not F03 behaviour; no
  assertion is red standalone; `DR-69 E` — no rework loop consumed. Binding terms in `B-05-06`:
  the phase regression reports the aggregate **as measured** and a red that reproduces **standalone**
  or twice in a row is a real defect (stop and report), while a single load flake in the aggregate is
  recorded, not tuned away; any harness headroom fix (per-command cap or retry) is QA-only, its own
  card-sized step, before → after reported, no skip and no assertion change.
- **`D-05-F03-02` (minor) → CLOSED at this gate** — five stale Phase-05 scan arms (four
  `f01-source-scan`, one `f02-source-scan`) left point-in-time-wrong by F02's schema bump and F03's new
  module, fixed **QA-only** under `DR-69 E` with per-assertion before → after diffs: `STORAGE_SCHEMA_VERSION
  = 1` → `= 2` (exact literal), the `globalThis` count → "exactly one `globalThis.crypto` **outside string
  literals**, no other `globalThis.*`, no `indexedDB`" (**stricter**), review-name scope "nowhere" →
  "exactly `types.ts` and none of the other seven", colocated allowlist `['types.test.ts']` → the exact
  six-file list (a new file still fails), barrel specifier list 6 → 7 (`deepStrictEqual`), and the
  retired negative review-name assertion replaced by the Phase-02 positive pin plus a retained bite
  control. Measured **36/36** and **49/49** ×2. No production impact, no AC impact, **no backlog item**.
- **No defect against the developer's production code.** `file-export.ts`, the delegation, the barrel
  and the README corrections satisfy AC-F03-1 … AC-F03-12 as measured.

## 3. QA-owned repairs and pin updates confirmed in writing

All under `DR-69 B`/`DR-69 E`; nothing deleted, skipped or loosened, bite controls kept:

- Two **F03-suite** bugs in QA's own fixtures (the developer's two reported reds): the atomicity arm's
  `note` assertion → full-row `toEqual` identity (**stronger**); the "no whitespace" arm →
  structural-whitespace-only form plus a `JSON.stringify(JSON.parse(x)) === x` round-trip and the
  verbatim payload re-parse (**stricter and satisfiable**).
- `DR-69 B` re-pins: `tests/f01/workspace-contract.test.mjs` (flat `src` 14 → 16, barrel 6 → 7,
  exact import allowlists, `dexie`/`fake-indexeddb` importer lists); `tests/phase-02/f10-…`
  (surface 12 → 16 + identity rewiring + `PURITY_EXEMPTIONS['file-export.ts'] = [Dexie, crypto]`;
  `MODULES`/`COLOCATED_TESTS`/`DEXIE_MODULES`/`BARREL_MODULES` extended); `tests/phase-05/f01-…` and
  `f02-…` (surface 12 → 16, placeholder arms inverted into positive delegation/behaviour pins);
  `tests/phase-02/f11-…` (`checkWhatExists` required-missing entry inverted to a forbidden claim; the
  negative-control anchor moved to the current bullet, injected false claim unchanged) — `19/19`.
- `tests/f07` **byte-identical** and green (**56/56**).
- **`crypto` `FORBIDDEN` entry change confirmed (satisfies `DR-70` item 3):** the blanket
  `[/\bcrypto\b/]` is replaced by a **stricter** dedicated arm — `crypto.subtle` sanctioned in
  `file-export.ts` only and positively pinned, any other `crypto.*` read and `crypto` in every other
  module forbidden, `node:crypto`/`createHash` forbidden; every other `FORBIDDEN` entry byte-identical.

## 4. Notes ruled

- **N1 / `REQ-F03-10` (README)** — two bullets were wrong, one in each block ("Exists now" and
  "Does not exist yet"), so the card's "at most one bullet in the what-exists section" is read as **one
  bullet per block**. **Accepted as AC-mandated, not scope creep** (AC-F03-12 cannot be satisfied
  otherwise): two bullets edited, no third change; `f03-readme` 10/10, `f11` 19/19, `f07` 56/56.
- **N2** — the `crypto` scan re-pin above is authorized as **scoping-only and stricter** (§3).
- **N3** — `packages/storage` suite is **169** tests as measured (dev report's 168 corrected); no
  assertion affected.
- **N4 / `B-05-04`** — the `backendDB()` + raw `getAll()` seam is now also on the export path and was
  exercised over all fourteen collections by the round-trip and 7 000-record volume suites: **no new
  risk**, watch item stays open (no owner action left in Phase 05).
- **N5** — measured duration bounds (20 s phase-05 runner, 30 s volume tests) are timeouts only; no
  assertion, tolerance or threshold was relaxed.
- **N6 — gate numbers re-pinned** (`DR-69 C` "as measured"): `f01-source-scan` **36** (was 35 at
  `DR-70`), `f02-source-scan` **49** (was 47 at `DR-71`), whole phase-05 `node --test` surface
  **148/148**, phase-05 vitest runner **29 files / 553**, root `pnpm test` **69 files / 2094**.
- **`B-05-01` (owner F03) — CLOSED**: the guarded literal is non-assignable only because `write` is
  missing (bite proof reproduced independently), exactly one `@ts-expect-error` remains, the scan pin is
  unchanged. **`B-03-01`…`B-03-11`, `B-02-*`, `B-04-*` unchanged**; **`B-05-02` stays closed**;
  `B-05-03`, `B-05-04`, `B-05-05` stay open non-blocking. Escalation **E-05-01** (`DR-68`) recorded
  default **(B)** stands, non-blocking, owner may override at the phase review.
- **Gate directive honoured:** the **whole** `tests/f04` suite was run (**122/122**), not only
  `dependency-contract.test.mjs` (9).

## 5. Commit

- F03 is **commit-authorized**: `phase-05: file export and validated import [F03]`, **explicit paths
  only, never `git add -A`** (`DR-69 D`) — `packages/storage/src/{file-export,file-export.test}.ts`,
  `packages/storage/src/{local-adapter,local-adapter.test,index,index.test}.ts`, `README.md`,
  `tests/f01/workspace-contract.test.mjs`, `tests/phase-02/f10-storage-adapter-and-merge/**`,
  `tests/phase-02/f11-readme-phase2-refresh/**`, `tests/phase-05/**` (incl. the two repaired F03 files
  and both re-pinned scans), the F03 reports and the PM doc updates.
- **Out:** `apps/web/.vite/`, `.openidea/`, the pre-existing `.commandcode/taste/taste.md`
  modification, `pnpm-lock.yaml` (F01 commit only — F03 declares no dependency),
  `packages/storage/package.json`, `packages/storage/tsconfig.json`, any root config/script.
- QA fresh-clone re-check stays folded into the single **phase-end** clone (`DR-69 D`) — see
  **`B-05-07`** for the expected numbers.
- Neither minor is a commit blocker.

## 6. Next

**All three Phase 05 features are accepted (F01, F02, F03, all at rework loop 0).**
Next: orchestrator commits F03; **QA runs the full Phase 05 regression** (current + earlier phases,
`DR-69 C` matrix, phase-02/phase-04 runners isolated, build-bearing earlier suites sequential, whole
`tests/f04`, reported as measured) and the single fresh `git clone`; then PM writes
`docs/reports/phase-05/phase-report.md` + `phase-gate.md` and the orchestrator sets `state.md` to
`awaiting_owner`. Phase 05 stays `in_progress`; **no owner approval is implied and no
`OWNER_APPROVED.md` exists**.
