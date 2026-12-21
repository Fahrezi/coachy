# Phase 05 State

- Phase: 05
- Title: local-database
- Status: in_progress
- Current feature: F02
- Feature order: F01, F02, F03
- Rework loop: 0
- Blocked: no
- Next: developer builds F02 (`features/F02-review-tables-migrations-persist.md`); QA authors
  `tests/phase-05/f02-review-tables-migrations-persist/**` in parallel

## F01 gate record (ACCEPT, rework loop 0 — `DR-70`)
- Gate: `features/F01-dexie-local-adapter-gate.md`. QA **PASS WITH NOTES**, **0 blocker / 0 major /
  1 minor**; **AC-F01-1 … AC-F01-15 all PASS**; QA suite **9 files / 169 tests**, source scan
  **35/35**, `tests/f01` **78/78**, `tests/f04` **122/122**, phase-02 node **35/35** + isolated
  vitest **47 / 2372 ×3**, `packages/storage` **113/113**, root `pnpm test` **67 / 2013**,
  typecheck **8 × Done**, lint/format 0, build = pinned baseline, e2e 0, clean-copy guard **13/13**.
- `D-05-F01-01` (minor, dev-owned vacuous `@ts-expect-error` in `index.test.ts:95`) →
  **`B-05-01`, owner F03** (that card already edits those F01 pins); not a rework, not a commit
  blocker; AC-F01-1 substance proven independently (`TS2420`/`TS2741` probe).
- Five `DR-69 B`/`DR-69 E` QA-only guard adaptations confirmed in writing (additive, exact,
  stricter; diffs reported; nothing deleted or lowered).
- Commit authorized: `phase-05: Dexie schema and local adapter over the nine base collections
  [F01]` — explicit paths only, never `git add -A`; `pnpm-lock.yaml` in this commit only; the QA
  fresh-clone re-check is the single phase-end clone (`DR-69 D`).
- Opened non-blocking: **`B-05-02`** (root `pnpm test` measured in 2 of 4 `NODE_ENV` values at F01 —
  `development`/`test` unmeasured, due at F02 QA + mandatory at the phase regression), **`B-05-03`**
  (phase-02 5 s runner timeout under load; isolated rule stays), **`B-05-04`** (`db.backendDB()`
  read path — watch item for F02/F03).


## Notes
- Scope: Dexie `LocalAdapter` over the nine base collections (F01) → five review tables + v1→v2
  migration registry + `navigator.storage.persist()` helper and the minimal Settings banner (F02) →
  FileExport export/import with checksum, validation, dry-run summary and corrupt-reject (F03).
- Dependencies (`DR-65`): `dexie` **runtime** and `fake-indexeddb` **dev** in `packages/storage`;
  **no** `@coach/shared` link, **no** `zod` there, **no** other dependency. `packages/storage` keeps
  the `DR-16` structural-typing approach; review tables store envelope-generic records.
- Escalation: **E-05-01** (`DR-68`) — import-file validation uses hand-written fail-closed guards
  (recommended default, recorded) instead of adding `zod` to `packages/storage`. Non-blocking for
  F01/F02; behavioural ACs are mechanism-neutral.
- Pre-authorized QA-only pin extensions: `DR-69` (detail in `plan.md` §"Pre-authorized QA-only guard
  extensions"). QA must not wait for PM on those.
- Time budget: 4 h active target; QA suite authoring runs in parallel per card; **one** fresh clone at
  the phase end (closes the commit items in one pass).
- Mutation rule: this phase writes only through its own tests/fixtures — the only intentional
  corruption is the temp-copy import fixture in F03; the working tree's real data (none exists) is
  never touched.
- Standing gate rules: `pnpm lint` 0, `pnpm format:check` 0, `pnpm typecheck` **8** `Done`,
  `pnpm test` ×4 `NODE_ENV`, `pnpm build` = pinned baseline, `pnpm test:e2e` 0, Phase-02/04 vitest
  runners isolated, build-bearing earlier suites sequential, every `node --test` claim reports zero
  `not ok`, numbers recorded as measured.
