# F11 — `README.md` Phase 2 refresh (workspace layout + what-exists lists only)

## Goal
Keep the root `README.md` honest after Phase 2: two of the six packages now hold real code
(`packages/shared` schemas/helpers/review enums, `packages/storage` interface + merge), the
"what exists / what does not exist yet" lists match reality, and **nothing else changes** —
the F07 contract (ordering, prerequisites wording, the exact 11 root scripts, the owner-only
deploy boundary, the `test:e2e` placeholder warning) stays byte-for-byte intact.

## Spec References
- Phase 01 carryover rule (`memory-bank/activeContext.md` §"Rules to Carry Forward"): "README
  drift is a later-card duty: the README documents the Phase 1 state only, so Phase 2 cards
  must update the workspace layout, script table and 'what exists' lists."
- `docs/reports/decisions.md` DR-13 B (the `.env` documentation ruling: only negated
  mentions, no instructions, no assignments, no `.env.example`), DR-13 C (real e2e arrives
  in Phase 9 — the placeholder warning stays), DR-14/DR-16 (what `packages/shared` and
  `packages/storage` now contain), DR-20 (no root script change).
- `README.md` as it stands after Phase 01 (the baseline to diff against).

## Requirements
- REQ-F11-1: Update **only** these three parts of `README.md`:
  1. the opening summary paragraph (lines 1-7) — describe the workspace after Phase 2: the
     web shell and health route unchanged, `packages/shared` now holds the zod schemas,
     units/date helpers, review enums + English translation, and `packages/storage` holds
     the `StorageAdapter` interface and `mergeRecords`; the other four packages are still
     placeholders and no training logic ships yet;
  2. the `## Workspace layout` code block — the `packages/shared/` and `packages/storage/`
     lines become accurate one-line descriptions (no longer "placeholder stub (schemas
     arrive in Phase 2)" / "placeholder stub (Phase 5)"); the `apps/*`, the other four
     `packages/*`, `db/`, `scripts/`, `docs/`, `tests/` lines and the "Root tooling files"
     sentence stay verbatim;
  3. the `## What exists in Phase 1 — and what does not exist yet` section — heading may be
     reworded (it must still match "what exists" and still say what does not exist yet);
     the "Exists now" list gains one bullet for the Phase 2 shared schemas/helpers/review
     enums and one for the storage contract (`StorageAdapter` + `mergeRecords`); the
     "Does not exist yet" list drops "schemas, units, storage contracts" from the training
     logic bullet and keeps every later phase (fitness model, plan generator, local
     database, activity import, check-ins, rule engine, onboarding/dashboard UI, demo-data
     generator, accounts/cloud, AI, Playwright).
- REQ-F11-2: **Do not touch**: `## Prerequisites` (the sentence "No secrets and no `.env`
  files are needed in Phase 1." stays byte-for-byte), `## Install`, `## Run both dev
  servers`, `## Run one app in dev`, `## Checks`, `### Manual browser checks (owner)`,
  `## End-to-end tests` (the Phase 1 placeholder warning and the Phase 9 statement stay),
  `## Worker dry-run`, `## Deploy (owner only)`, `## Root scripts` (the 11-row table).
- REQ-F11-3: The set of `pnpm <script>` names mentioned anywhere in `README.md` stays exactly
  the 11 root scripts. **No new `pnpm …` command may be written** — in particular do not
  document `pnpm vitest run --config tests/phase-02/vitest.config.ts` or any other QA
  command in the README (it would read as a 12th script and break the F07 inventory guard).
- REQ-F11-4: No `@coach/*` name may be added unless the workspace package exists
  (`@coach/shared`, `@coach/storage`, … are all real); no `--filter` argument for a
  non-existent package; the `pnpm --filter @coach/api exec wrangler deploy --dry-run` line
  stays.
- REQ-F11-5: No `.env` instructions, no env-var assignment, no secret, no token, no external
  URL, no new dependency promotion, no claim that anything works that does not exist
  (DR-13 B, and the honesty rules of F07).
- REQ-F11-6: The README stays in the F07 section order: summary → Prerequisites → Install →
  Run both dev servers → Run one app in dev → Checks → Manual browser checks → End-to-end
  tests → Worker dry-run → Deploy (owner only) → Root scripts → Workspace layout → What
  exists / what does not exist yet.

## Scope In
- The three README parts named in REQ-F11-1.

## Scope Out
- Any code, config, lockfile or test change; `tests/f07/**` must not be edited (the QA suite
  is the guard).
- Documenting Phase 3+ features, any new script, the Phase 2 QA command, or an install
  command for `zod` (it installs via the normal `pnpm install`).
- `docs/reports/**` other than this card's dev report.

## Interface Contract
No API. The deliverable is a `README.md` diff limited to the summary paragraph, the
workspace-layout block and the "what exists" section.

## Allowed Files
- `README.md`
- `docs/reports/phase-02/features/F11-readme-phase2-refresh-dev-report.md`

QA-owned only: `tests/phase-02/f11-*/**`, `docs/reports/phase-02/features/F11-*-test-report.md`.
The developer must not edit `tests/**` (including `tests/f07/**`).

**Amended at the F11 gate (PM doc, DR-35 B — no requirement, AC or scope change):** the
authorized `D-01-F11-1` fix (backlog `B-02-20`) is a **QA-only, scoping-only** edit of
`tests/phase-02/f01-record-envelope-and-ulid/f01-vite-ignore-config.test.mjs` (the two
clone-fragile `AC-F01-18` assertions). The file is QA-owned; the developer must not edit it and
no production, config or `.gitignore` change results from it.

## Acceptance Criteria
| Id | Criterion | Planned test |
|---|---|---|
| AC-F11-1 | The layout block describes `packages/shared` (zod schemas, units/date helpers, review enums + English translation) and `packages/storage` (`StorageAdapter` + `mergeRecords`), neither called a placeholder; the other four package lines and all `apps/`/`db/`/`scripts/`/`docs/`/`tests/` lines are unchanged | QA diff + content test |
| AC-F11-2 | The summary paragraph states the Phase 2 state and no longer calls all six packages placeholders; it does not claim any training logic or UI exists | QA content test |
| AC-F11-3 | The "what exists" section lists the Phase 2 shared schemas/helpers/review enums and the storage contract, and the "does not exist yet" list no longer claims schemas/units/storage contracts are missing while still naming the later phases | QA content test |
| AC-F11-4 | `tests/f07` is **56/56** with no edit to `tests/f07/**`: the 11 documented root scripts are unchanged, the section order holds, the prerequisites `.env` sentence is byte-identical, the e2e placeholder warning and the Phase 9 statement are present, the owner-only deploy boundary is present, and every `@coach/*` / `--filter` name resolves | QA runs `node --test tests/f07/*.test.mjs` |
| AC-F11-5 | No new `pnpm …` command and no `.env` instruction/assignment appears; `git diff README.md` touches only the three permitted regions | QA diff review |
| AC-F11-6 | `pnpm lint`, `pnpm typecheck` (8 `Done`), `pnpm test` ×4 `NODE_ENV`, `pnpm format:check`, `pnpm build` still pass (README is `*.md`, Prettier-ignored, so no formatting fallout) | developer + QA command runs |

## Required Test Coverage
- happy path: the three updated README regions read accurately against the Phase 2
  inventory.
- boundaries: section order, the 11-script inventory, `@coach/*` names.
- invalid input: a README that mentions a 12th `pnpm` command, a non-existent package, a
  `.env` instruction, or a feature that does not exist must fail the QA test.
- failure modes: no code path (docs only); the guard is the F07 suite plus the F11 diff
  review.
- security/XSS: no secret, no token, no external URL, no `.env` instruction added.
- offline / 375 px: not applicable.
- privacy invariants: the README must keep stating that M1 stores training data only on the
  device and that the Worker serves only `GET /api/health`.

## Risks / Notes
- The F07 README suite is a strict point-in-time guard; the narrow edit scope (three
  regions) is what keeps it green without a QA adaptation. If any `tests/f07` assertion
  fails, the developer stops and reports — the fix is to narrow the README edit, not to
  touch the test.
- The README deliberately does not document the Phase 2 QA runner (DR-21) to protect the
  11-script inventory; the runner lives in `docs/reports/phase-02/plan.md` and the feature
  cards.
- The prerequisites sentence still says "in Phase 1"; leaving it untouched is intentional
  (REQ-F11-2) because the F07 suite pins it.
