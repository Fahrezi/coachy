# Phase 06 State

- Phase: 06
- Title: activity-import
- Status: in_progress
- Current feature: F02
- Feature order: F01, F02, F03, F04
- Rework loop: 0
- Blocked: no
- Next: developer builds F02 (FIT/GPX/TCX pure parsers) + parallel QA authoring; F01 commit by the
  orchestrator (explicit paths only)

## Phase start record (2026-12-22)

- Branch `phase-06-activity-import`, created by the orchestrator from `integration` after
  `docs/reports/phase-05/OWNER_APPROVED.md` (2026-12-22, "Authorized next phase: 06", owner notes:
  apply the faster Phase 6 execution rules).
- Plan `docs/reports/phase-06/plan.md`; four cards under `docs/reports/phase-06/features/`;
  records **DR-74** (dependencies, worker/test setup, workspace links), **DR-75** (contract defaults),
  **DR-76** (test layout, caps, pre-authorized guard re-pins).
- Execution rules in force (`docs/reports/phase-06/execution-rules.md`): per-agent time log,
  ≤50 Vitest acceptance tests + ≤15 `node --test` guards per feature, **no mutation testing**, no
  per-feature fresh clone, one guard re-pin pass at the phase end, one full regression, one clone.
- QA authoring runs **in parallel** with each feature build (card first, then dev + QA test authoring).
- Test layout: `tests/phase-06/**` with a QA-owned `tests/phase-06/vitest.config.ts`; synthetic
  fixtures under `tests/fixtures/phase-06/**` (QA-owned, deterministic generator committed).
- Escalations: **none**. Recorded, overridable defaults: DR-74, DR-75.

## Guard watch (phase-level)

- Pre-authorized QA-only re-pins (DR-76, exact values in the cards):
  `tests/f01/lib.mjs`, `tests/f01/workspace-contract.test.mjs` (apps/web allowlist + `packages/storage`
  manifest `exports`), `tests/f04/dependency-contract.test.mjs` (`ALLOWED_RUNTIME`/`REQUIRED_RUNTIME`),
  `tests/phase-02/f01-record-envelope-and-ulid/f01-workspace-manifest.test.mjs` (only if it pins the
  storage manifest key set), dev-owned `apps/web/src/source-scan.test.ts` and
  `apps/web/src/routes/pages.test.tsx`.
- Must stay **byte-identical**: `tests/f03/routes.test.mjs`, `tests/f03/viewport.test.mjs`,
  `tests/f03/source-guards.test.mjs`, `tests/f06/**`, `tests/f07/**`, `tests/f02`, `tests/f05`.
- One re-pin pass after F04, before the phase regression; then the single fresh clone.

## Feature status

| Feature | State | Gate | Notes |
|---|---|---|---|
| F01 | **accepted** (rework loop 0) | ACCEPT — `features/F01-activity-write-path-and-duplicates-gate.md` | QA PASS WITH NOTES, 0/0/0, AC-F01-1…10 PASS; 28/28 (+2 `TZ` runs), guards 11/11, `pnpm test` 74/2134 ×2; ratified `parseActivityDraft`, bare-offset rejection, `elapsedTimeS` null→absent; commit AUTHORIZED (`B-06-04`) |
| F02 | current | — | FIT/GPX/TCX pure parsers |
| F03 | pending | — | worker + upload/preview/save UI |
| F04 | pending | — | manual form + matching + backfill |

## F01 gate record (2026-12-22)

- **ACCEPT, rework loop 0/3** (**DR-77**). Gate `features/F01-activity-write-path-and-duplicates-gate.md`.
  Evidence: QA **PASS WITH NOTES**, 0 blocker / 0 major / 0 minor, AC-F01-1 … AC-F01-10 PASS;
  F01 QA suite **28/28** ×2 (+ `TZ=UTC` / `TZ=Pacific/Kiritimati` 28/28 each), F01 guards **11/11**
  ×2 with zero `not ok`, `tests/f01/workspace-contract` **58/58**, `tests/f04/dependency-contract`
  **9/9**; `pnpm lint` 0, `pnpm typecheck` **8** `Done`, `pnpm test` **74 files / 2134 tests** ×2
  `NODE_ENV`, `pnpm format:check` 0, `pnpm build` 0 (CSS **7.40 kB** = new measured baseline, JS
  348.71 kB │ gzip 108.40 kB = DR-71 baseline), `pnpm install --frozen-lockfile` 0.
- Ratified as card clarifications/defaults (gate §Ratifications): extra export
  `parseActivityDraft`; `deriveLocalDate` rejects a bare UTC offset with `RangeError` (DR-75 item 6
  read strictly); `elapsedTimeS: null` draft → absent `elapsedTimeS` on the record (shared schema is
  `.optional()`, not nullable) — standing for F03/F04.
- Rulings: DR-76 item 4 cap counts **guard files** (2 ≤ 6; 11 assertions reported as measured); the
  stale `tests/phase-02/f01-…/f01-workspace-manifest.test.mjs` pin stays stale to the phase-end pass
  (`B-06-03`); parser-library bundle cost lands at the phase-end baseline re-pin.
- Backlog: `B-06-01`, `B-06-02` (QA-owned fixes, closed), `B-06-03` (stale phase-02 pin),
  `B-06-04` (F01 commit AUTHORIZED, explicit paths only — **not** `git add -A`).
- Re-pins applied by QA in this pass (pre-authorized, DR-74 §D / DR-76 item 2, before → after in the
  test report): `tests/f01/lib.mjs` (+`DR74_APP_DEPS_WEB`, 4 names), `tests/f01/workspace-contract.test.mjs`
  (`packages/storage` + `exports` key set + exact value; `src` 16, surface 16 unchanged),
  `tests/f04/dependency-contract.test.mjs` (`ALLOWED_RUNTIME`/`REQUIRED_RUNTIME` + 4 names; `FORBIDDEN`
  byte-identical).
- No fresh clone and no full regression per feature (DR-76 item 5); they run once at phase end.
