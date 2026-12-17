# F11 Developer Report

## Task
F11 — `README.md` Phase 2 refresh (workspace layout + what-exists lists only)

## Files Changed
- `README.md` — three permitted regions only:
  1. opening summary paragraph (now describes the post-Phase 2 workspace: `packages/shared`
     schemas/helpers/review enums + English translation, `packages/storage`
     `StorageAdapter` + `mergeRecords`, four packages still placeholders, no training logic
     shipped);
  2. `## Workspace layout` — only the `packages/shared/` and `packages/storage/` description
     lines replaced (no longer "placeholder stub"); every `apps/*`, other four `packages/*`,
     `db/`, `scripts/`, `docs/`, `tests/` line and the "Root tooling files" sentence
     unchanged;
  3. `## What exists after Phase 2 — and what does not exist yet` — heading reworded (still
     matches "what exists" and says what does not exist yet); "Exists now" gains one bullet
     for `packages/shared` schemas/units/date helpers/review enums + English translation and
     one for the storage contract (`StorageAdapter` + `mergeRecords`); the workspace bullet
     no longer calls all six packages placeholders; "Does not exist yet" training-logic
     bullet drops "schemas, units, storage contracts" and keeps every later phase
     (Phases 3–11).
- `docs/reports/phase-02/features/F11-readme-phase2-refresh-dev-report.md` — this report.

No other file edited. No code, config, lockfile, or test change (`tests/**` untouched, in
particular `tests/f07/**`).

## How To Run
```sh
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test
NODE_ENV=development pnpm test
NODE_ENV=test pnpm test
NODE_ENV=production pnpm test
pnpm format:check
pnpm build
pnpm test:e2e
node --test tests/f07/*.test.mjs
```

## Tests Added
- None. This is a docs-only card (Allowed Files: `README.md` and this dev report). The
  acceptance guard is the QA-owned `tests/f07` suite plus the QA F11 suite; no developer
  test files exist to add.

## Commands Run
| Command | Result | Last output lines |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS (exit 0) | `Scope: all 9 workspace projects` / `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 504ms using pnpm v10.18.0` |
| `pnpm lint` | PASS (exit 0) | `> coach-app@0.0.0 lint …` / `> eslint .` (no diagnostics) |
| `pnpm typecheck` | PASS (exit 0, **8** `Done`) | `apps/web typecheck: Done` / `packages/storage typecheck: Done` / `packages/shared typecheck: Done` (plus coach-engine, agent, api, fitness, planner = 8 `Done`) |
| `env -u NODE_ENV pnpm test` | PASS (exit 0) | `Test Files  49 passed (49)` / `Tests  1140 passed (1140)` |
| `NODE_ENV=development pnpm test` | PASS (exit 0) | `Test Files  49 passed (49)` / `Tests  1140 passed (1140)` |
| `NODE_ENV=test pnpm test` | PASS (exit 0) | `Test Files  49 passed (49)` / `Tests  1140 passed (1140)` |
| `NODE_ENV=production pnpm test` | PASS (exit 0) | `Test Files  49 passed (49)` / `Tests  1140 passed (1140)` |
| `pnpm format:check` | PASS (exit 0) | `Checking formatting...` / `All matched files use Prettier code style!` |
| `pnpm build` | PASS (exit 0) | `apps/web build: ✓ built in 2.74s` / `dist/sw.js`, `dist/workbox-abeb32eb.js` generated / `apps/web build: Done` |
| `pnpm test:e2e` | PASS (exit 0, placeholder) | `test:e2e placeholder: the end-to-end suite is not implemented in Phase 1. Real browser e2e coverage (Playwright) arrives in Phase 9 (onboarding and dashboard UI). No tests were run and no results are reported.` |
| `node --test tests/f07/*.test.mjs` | PASS (exit 0) | `# tests 56` / `# suites 7` / `# pass 56` / `# fail 0` / `not ok` line count: **0** |
| README inventory probe (`extractDocumentedRootScripts`) | PASS | `count=11` → `build, deploy:api, deploy:web, dev, dev:api, dev:web, format:check, lint, test, test:e2e, typecheck` (exactly the 11 root scripts) |
| README `.env` / URL probe | PASS | single `.env` line: `- No secrets and no `.env` files are needed in Phase 1.`; URLs only `http://localhost:5173`, `http://localhost:8787`, `http://localhost:8787/api/health`, `http://localhost:5173/` |

`git diff -- README.md` touches only the summary paragraph, the two layout lines, and the
"what exists" section (heading + two added bullets + the training-logic bullet). `git diff
--stat` shows `README.md` (plus this dev report once written); the pre-existing
`.commandcode/taste/taste.md` modification and untracked `.openidea/` were already present
and were not touched.

## Assumptions
- The "Exists now" workspace bullet (`six placeholder packages`) was updated to "six
  `packages/*` (two with real code after Phase 2, four still placeholder)" because leaving
  "six placeholder" would contradict REQ-F11-1/REQ-F11-3 and the honesty rule; it is inside
  the permitted "what exists" region and changes no other bullet.
- The "Does not exist yet" training-logic bullet's phase range was narrowed from
  `Phases 2–11` to `Phases 3–11` because Phase 2's schemas/units/storage contracts now exist
  and the remaining listed items start at Phase 3.
- Phase 2 QA runner (`pnpm vitest run --config tests/phase-02/vitest.config.ts`) is
  deliberately not documented in the README (REQ-F11-3 / DR-21) so the 11-script inventory
  stays intact.

## Known Gaps
- None. `tests/f07` stayed **56/56** with no edit to `tests/f07/**` (verified).
- docs-only feature: no runtime code or privacy boundary changed; the privacy bullet ("M1
  stores training data only on the device", Worker serves only `GET /api/health`) is
  unchanged.

## Safety-Critical Code To Review
- None. Docs-only change. Checked: no `.env` instruction/assignment added (the single
  negated Phases 1 prerequisite sentence is byte-identical), no secret/token, no external
  URL (localhost only), no new `pnpm` command, no new dependency or `@coach/*` name, no
  claim of functionality that does not exist. Not flagged for QA beyond the normal `tests/f07`
  and F11 diff/content review.
