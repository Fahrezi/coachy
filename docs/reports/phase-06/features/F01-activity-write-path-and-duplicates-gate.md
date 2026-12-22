# F01 Gate

- Result: **ACCEPT** (recorded as **DR-77**)
- Rework loop: 0/3
- Evidence checked: `F01-activity-write-path-and-duplicates-dev-report.md` (files, dependency
  record DR-74, commands) and `F01-activity-write-path-and-duplicates-test-report.md` (verdict
  **PASS WITH NOTES**; AC-F01-1 … AC-F01-10 PASS; QA suite 28/28 ×2, plus `TZ=UTC` and
  `TZ=Pacific/Kiritimati` 28/28; guards 11/11 ×2; `tests/f01/workspace-contract` 58/58;
  `tests/f04/dependency-contract` 9/9; lint 0, typecheck **8** `Done`, `pnpm test` 74 files /
  2134 tests ×2 `NODE_ENV`, format 0, build 0). Commands reproduced independently by QA.
- Open defects: **none** — 0 blocker / 0 major / 0 minor against AC-F01-1 … AC-F01-10.
  `D-06-F01-1` (fixture case-less digest) and `D-06-F01-2` (source-scan call-site detector) were
  **QA-owned assets, found and fixed inside the verify pass** — additive/stricter, no AC, tolerance,
  threshold or guardrail lowered; not product defects, no rework loop consumed. Recorded as
  `B-06-01`, `B-06-02`.
- Next: F02 (FIT/GPX/TCX pure parsers) — dev build + parallel QA authoring.

## Ratifications (card clarifications/defaults — no rework, no AC change)

1. **Extra export `parseActivityDraft(input): ActivityDraft`** (dev contract note 1; QA note 1a).
   Accepted as a card clarification: REQ-F01-1 names the schema and `ActivityDraftError` but no
   validation entry point, which would leave the error class unreachable for F03/F04. It delegates
   to `activityDraftSchema.parse` — one validation contract, no package public symbol added,
   Interface Contract unchanged in behaviour. Card §Interface Contract updated with the name.
2. **`deriveLocalDate` rejects a bare UTC offset (`'+07:00'`) with `RangeError`** (dev contract
   note 3; QA note 1b). Accepted as the DR-75 item 6 default read strictly: `localDate` uses an
   **explicit IANA zone**, and an offset is not an IANA name a settings record may carry nor one
   that can describe a DST rule. Fail-closed, `RangeError` before delegating to the shared
   `toLocalDate`; unknown name-shaped zones, empty zones and malformed instants still come from the
   shared helper. QA may pin it as the recorded contract, not a permanent guarantee.
3. **`elapsedTimeS: null` on a draft → absent `elapsedTimeS` on the record** (dev assumption 1; QA
   note 2). Accepted as the only faithful mapping: the shared `activitySchema` makes
   `elapsedTimeS` `.optional()`, not nullable, so "no elapsed time recorded" is represented by
   omission. **Standing for Phase 6:** F03/F04 must not invent an `elapsedTimeS: null` record
   spelling; the QA conditional assertion stays conditional (no new exact pin required).

## PM rulings asked by QA

- **`node --test` cap reading** (QA §Caps): the DR-76 item 4 cap counts **guard files**, not
  `it()` blocks — 2 guard files ≤ 6, so F01 is inside its allocation (11 assertions reported as
  measured). No re-cut, nothing deleted or merged.
- **Stale phase-02 pin** (`tests/phase-02/f01-record-envelope-and-ulid/f01-workspace-manifest.test.mjs`,
  `appAllow.web` pre-F01 names; 10/11, single `not ok`): **correct to leave stale** under DR-76
  item 3 — it is not broken by F01's own contract and is re-pinned in the one phase-end guard pass
  after F04 (recorded `B-06-03`). It pins no `packages/storage` manifest key set, so card re-pin
  item 4 does not apply. Must be green before the Phase 06 gate.
- **Bundle/CSS baseline**: CSS `7.40 kB` accepted as the measured Phase 6 baseline (DR-71-style
  re-pin at phase end, together with the parser libraries' cost). JS `348.71 kB` / gzip 108.40 kB
  is byte-identical to the DR-71 baseline. Nothing waived.

## Commit authorization

**Commit AUTHORIZED** — orchestrator commits F01 as `phase-06: activity write path, duplicates and
dependency foundation [F01]`, **explicit paths only, never `git add -A`** (so `apps/web/.vite/`,
`.openidea/` and the pre-existing `.commandcode/taste/taste.md` modification stay out):
`apps/web/package.json`, `packages/storage/package.json` (the `exports` key only), `pnpm-lock.yaml`,
`apps/web/src/import/{types,activity,duplicates,activityStore}{,.test}.ts`,
`apps/web/src/storage/localDb{,.test}.ts`, `apps/web/src/source-scan.test.ts` (DR-10 scoping),
`tests/f01/lib.mjs`, `tests/f01/workspace-contract.test.mjs`, `tests/f04/dependency-contract.test.mjs`,
`tests/phase-06/vitest.config.ts`, `tests/phase-06/f01-activity-write-path/**`, the F01 reports
(card, dev report, test report, this gate) and the PM doc updates.

No fresh clone per feature (DR-76 item 5): the single clone and full regression run at phase end
(`B-06-04`). F02 stays blocked on the install only; the parser libraries are already linked.

Expected F01-state numbers for the phase-end regression (measured at this gate): `pnpm test`
**74 files / 2134 tests** (four `NODE_ENV` values), `pnpm typecheck` **8** `Done`, `pnpm lint` 0,
`pnpm format:check` 0, `pnpm build` 0 (CSS **7.40 kB**, JS 348.71 kB │ gzip 108.40 kB, precache
7 / 348.45 KiB), F01 QA suite **28/28**, F01 guards **11/11** with zero `not ok`,
`tests/f01/workspace-contract` **58/58**, `tests/f04/dependency-contract` **9/9**.
