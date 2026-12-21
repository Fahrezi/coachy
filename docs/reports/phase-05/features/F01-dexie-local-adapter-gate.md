# F01 Gate

- Result: **ACCEPT**
- Rework loop: **0/3** (no rework round consumed; not blocked)
- Feature: F01 — Dexie schema + `LocalAdapter` over the nine base collections
  (`features/F01-dexie-local-adapter.md`, REQ-F01-1 … REQ-F01-11, AC-F01-1 … AC-F01-15)
- Evidence checked: `features/F01-dexie-local-adapter-dev-report.md`,
  `features/F01-dexie-local-adapter-test-report.md`, QA verdict **PASS WITH NOTES**,
  gate rules `DR-65`/`DR-66`/`DR-69`, `docs/reports/phase-05/state.md`
- Open defects: none blocking. `D-05-F01-01` (minor) → **`B-05-01`** (backlog, not a rework)

## 1. Verdict basis (evidence only)

QA independently reproduced every AC with commands and output excerpts; 0 blocker / 0 major /
1 minor.

| Evidence | Result |
|---|---|
| QA F01 acceptance suite (`npx vitest run --config tests/phase-05/vitest.config.ts`) | **9 files / 169 tests passed** (0 failed) |
| QA F01 source scan (`node --test tests/phase-05/f01-dexie-local-adapter/f01-source-scan.test.mjs`) | **35/35**, zero `not ok` |
| AC-F01-1 … AC-F01-15 | **all PASS** (per-AC row evidence in the test report) |
| `packages/storage` project | 7 files / **113/113** |
| `tests/f01` / `tests/f04` | **78/78** / **122/122** |
| `tests/phase-02/f10-…` | node **35/35** zero `not ok` + isolated vitest **47 files / 2372 tests ×3** |
| Root `pnpm test` | **67 files / 2013 tests** under `NODE_ENV` unset **and** `production` |
| `pnpm typecheck` / `pnpm lint` / `pnpm format:check` | **8 × Done** / 0 / 0 |
| `pnpm build` | pinned baseline unchanged (`index-CT6Zp-1k.js` 348.14 kB │ gzip 108.18 kB) |
| `pnpm test:e2e` / `pnpm install --frozen-lockfile` | 0 (placeholder) / lockfile up to date |
| `tests/f01/clean-clone.test.mjs` clean-copy guard | **13/13** |

AC-F01-1's substance is proven **independently of** the defect below: a complete
`class Stub implements StorageAdapter` compiles with 0 diagnostics, the same class minus `write`
fails with `TS2420`/`TS2741` ("Property 'write' is missing", exit 2), `LocalAdapter implements
StorageAdapter` type-checks, and QA's runtime surface pins (11 names) pass. No acceptance
criterion is waived, lowered or reinterpreted at this gate.

## 2. `D-05-F01-01` ruling — **backlog (`B-05-01`), not a rework, not now**

The `@ts-expect-error` in `packages/storage/src/index.test.ts:95` is **vacuous**: the guarded
literal's `read` is `() => Promise<SyncableRecord[]>`, which alone fails the two-overload
`StorageAdapter.read`, so the directive stays satisfied even if `write` left the contract.

Why backlog rather than a pre-commit dev fix (PM decision, time-boxed phase):

1. It is **minor** and **not behaviour** — production code is correct; only a developer-owned
   negative type pin is weaker than intended (`WORKFLOW` §2d: minor defects go to the backlog).
2. The `typecheck` gate stays green either way, and the AC-1 contract is already pinned by a
   second, non-vacuous route (§1).
3. Fixing it now would require a dev edit plus QA re-verification of the `DR-69 B` scan arm that
   positively pins **exactly one** `@ts-expect-error` in `index.test.ts` **at that statement** —
   i.e. a full QA round for a test-only one-liner, inside a 4 h phase budget.
4. **F03 already owns this file**: REQ-F01-8 / the F03 card make F03 remove the two placeholder
   members and **update the F01 pins in `index.test.ts`/`local-adapter.test.ts`**, so the fix
   rides an existing authorized edit with no extra loop.

**`B-05-01` binding terms (owner: F03; F01 does not reopen):** the guarded literal must satisfy
every `StorageAdapter` member **except** the one under test (fix the `read` shape so the only
remaining reason for rejection is the missing `write`); the correction is accepted only if it
**still fails** when `write` is restored (QA bite proof: adding `write` → `tsc` exit 0) and the
`DR-69 B` scan pin (exactly one directive, in `index.test.ts`, pinned to its statement) is
updated in writing with a before → after diff. No assertion may be deleted or made lenient.

## 3. QA adaptations confirmed in writing (`DR-69 B` / `DR-69 E`)

Five QA-owned guard adaptations are **accepted as pre-authorized, QA-only, additive and
stricter**; per-assertion before → after diffs are reported in the test report, the `FORBIDDEN`
lists are byte-identical, and every bite control is kept:

- `tests/f01/workspace-contract.test.mjs` + `lib.mjs` — flat `src` set **8 → 14**, positive
  `dexie` allowlist (3 production modules) / `fake-indexeddb` (colocated tests only), manifest =
  exactly `dexie` + `fake-indexeddb` (no peer/optional), whole-file tsconfig `deepStrictEqual`
  with `lib: ['ES2022','DOM']`, barrel array **+3**, lockfile exact resolved versions.
- `tests/f04/dependency-contract.test.mjs` — `packages/storage` importer becomes exactly
  `{ dexie, fake-indexeddb }`, `FORBIDDEN` (10 names) byte-identical, other importers untouched.
- `tests/phase-02/f10-…/f10-source-scan.test.mjs` — dependency-free arms retired by positive
  pinning; the **dynamic-import** arm narrowed to real dynamic imports (the old regex matched the
  contract-mandated `async import(blob)`, so no conforming adapter could ever pass); new positive
  pins on the single clock read and `indexedDB`.
- `tests/phase-02/f10-…/f10-barrel.acceptance.test.ts` — runtime exports **3 → 11** by identity.
- QA's own `tests/phase-05/…/f01-source-scan.test.mjs` — five over-broad arms fixed under
  `DR-69 E`, each replaced by a stricter exact pin (nothing deleted).

None of these lowers an assertion; `G-` style guard-scope omission is not present.

## 4. Accepted notes (no action, or backlogged)

- **Dev Known Gap 1** (QA harness `Dexie.delete(name, {indexedDB})` misuse + `IDBKeyRange` in two
  QA fixtures) — **QA-owned, fixed QA-only** under `DR-69 E`; re-measured 169/169. Accepted.
- **Dev Known Gap 2** (no source scan inside `schema.test.ts`; AC-F01-14's posture arm lives in
  QA's `f01-source-scan`) — accepted as a documented split; the posture is positively pinned, so
  coverage is not reduced.
- **Dev Known Gap 6 / scope** — no review tables, no persist helper, no `file-export.ts`, no
  `apps/web` change; F02/F03 own those. Confirmed by QA scan.
- **`db.backendDB()` seam** — `read`/`list` read through Dexie's internal `backendDB()` + raw
  `getAll()` because an injected `IDBFactory` cannot supply `IDBKeyRange`. All behavioural ACs
  pass and no caller needs `IDBKeyRange`; residual risk for F02/F03 → **`B-05-04`** (watch item,
  no action).
- **Phase-02 runner default 5 s timeout** under heavy parallel load (2 transient reds while two
  `pnpm install`s ran; isolated 2372/2372 ×3, nothing retried-until-green) → **`B-05-03`**; the
  `DR-35 C` isolated-runner rule stays in force for the phase regression.
- **Root `pnpm test` four-`NODE_ENV` matrix (`DR-69 C`)** — measured at F01 only for `NODE_ENV`
  unset and `production`; `development` and `test` are **unmeasured, not waived** → **`B-05-02`**,
  due at F02 QA and mandatory at the phase regression.

## 5. Commit

- F01 is **committed-authorized**: `phase-05: Dexie schema and local adapter over the nine base
  collections [F01]`, **explicit paths only, never `git add -A`** (`DR-69 D`):
  `packages/storage/{package.json,tsconfig.json}`, `packages/storage/src/{schema,migrations,
  local-adapter,index}{,.test}.ts`, `pnpm-lock.yaml` (**joins this commit only**),
  `tests/f01/{workspace-contract.test.mjs,lib.mjs}`, `tests/f04/dependency-contract.test.mjs`,
  `tests/phase-02/f10-storage-adapter-and-merge/**`, `tests/phase-05/**` (`vitest.config.ts` +
  `f01-dexie-local-adapter/**`), the F01 reports and the PM doc updates. `apps/web/.vite/`,
  `.openidea/` and the pre-existing `.commandcode/taste/taste.md` modification stay **out**.
- QA fresh-clone re-check is folded into the single phase-end clone (`DR-69 D`); no per-feature
  clone is required.
- `B-05-01` is **not** a commit blocker (minor, test-only, F03-owned).

## 6. Next

**F02 — five review tables + v1→v2 migration registry + `requestPersistentStorage` + Settings
banner** (`features/F02-review-tables-migrations-persist.md`). PM sets `state.md` current feature
to F02, rework loop 0, not blocked. F03 remains blocked on F02 by card dependency only.
