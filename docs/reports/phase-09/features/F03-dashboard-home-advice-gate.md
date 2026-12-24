# F03 Gate

- Result: **ACCEPT**
- Rework loop: **0** (none used)
- Evidence checked: card `features/F03-dashboard-home-advice.md` (REQ-F03-1…10, AC-F03-1…11),
  `F03-dashboard-home-advice-dev-report.md`, `F03-dashboard-home-advice-test-report.md` (QA **PASS**,
  **0 production defects**, 0 open defects), `plan.md`, `state.md`, `status.md`, `backlog.md`,
  **DR-107 … DR-115**.
- Open defects: **0**; no rework consumed.
- Next: **F04 — Plan, Activity detail, Strength log, Trends + 7E displays**. Commit of F03
  **AUTHORIZED** → `B-09-10`. PM rulings recorded as **DR-116**. Backlog: `B-09-10`, `B-09-11` opened.

## Evidence summary (from the QA report, not re-run by PM)

- **AC-F03-1 … AC-F03-11 all PASS**: exact `EvaluateContext` from local records only (`now` / timezone
  from `AppServices`, nothing recomputed, no partial context); `runEngine` persists advice +
  proposed adjustments with `source: 'engine'` and rule ids, reruns deduped, throwing / malformed
  `evaluate` writes nothing; Accept through `applyAdjustment` writes a new plan version + `accepted`
  + `appliedAt`, violation leaves the plan untouched and shows every code; Reject writes no plan;
  Undo restores the previous plan byte-equal and returns `proposed` (same session and after reload);
  Home today session with every target pace, "no session today" / "no plan yet", last activity +
  link; Home advice cards (max 5) + proposed adjustments with severity text, message, `why`, reason,
  diff rows, Accept/Reject, empty states; Advice tab newest-first, rule id + registry `why`, unknown
  `ruleId` renders without a crash, Accept/Reject/Undo + diff; `ai_coach` false, no AI surface, no
  `source: 'ai'`, no network beyond `/api/health`, no gateway URL; loading/error/empty states, all
  text from the translation file, 375 px / 44 px / keyboard / non-color-only; Accept disabled with a
  text reason when `validateAdjustment` rejects; existing Home behaviour preserved (one `h1`, health
  probe, Phase 7 pending-review card).
- The two failures the developer handed over were **QA-owned test-code defects** (reload-Undo plan
  selection via `updatedAt` tie; null `aria-label` dereference in the QA DOM helper), fixed by QA
  with no assertion deleted, narrowed or weakened. Not product defects, no rework.
- Suites: F03 Vitest **47/47** (6 files, cap 50) ×2; F03 `node --test` pins **17/17** (2 files, cap 15)
  ×2; F01 re-pin **50/50 ×2** + F01 pins **19/19 ×2**; full Phase 09 QA Vitest **146/146**; affected
  phase/root guards **762/762** (0 fail) + remaining **587/587** (0 fail).
- Root: `install --frozen-lockfile` 0 · `lint` 0 · `typecheck` **8** `Done` · `pnpm test`
  **158 files / 2916 tests** under `NODE_ENV` unset **and** `production` · `format:check` 0 ·
  `build` 0 (375 modules; precache 8 entries / **1225.18 KiB**, was 1113.55 — record only).
- Scope held: `apps/web/src/advice/**`, `apps/web/src/dashboard/**`,
  `apps/web/src/routes/{HomePage,AdvicePage}.tsx` (+ colocated dev tests), additive `translation.ts`,
  the 10 QA F03 test files, 10 QA-owned pin re-pins, the F03 reports. No `packages/**`, no
  `apps/web/package.json` / lockfile change, no new dependency, no new collection or migration, no
  AI, no Playwright, no assertion lowered. `@coach/coach-engine` used through its declared `exports`
  — no relative bridge (the F02 `B-09-09` planner bridge is unchanged).

## Rulings (DR-116)

| Note | Ruling |
|---|---|
| **Malformed stored plan row — error line or ignore?** The card's Required Test Coverage names "a plan row that fails `planSchema` (error line, no crash)" while DR-110 B says every read validates with its own schema and an invalid record "is ignored"; the delivered code **ignores** a non-validating `plans` row (as it ignores any malformed stored row) | **ACCEPT AS-IS — malformed stored rows (including a bad plan row) are IGNORED, per DR-110 B.** The context builder validates every row with its own shared schema and skips invalid ones; a screen with no valid plan renders its honest "no plan yet" / finish-onboarding empty state and writes nothing; the **error line with Retry** is for `evaluate` throwing or returning malformed data, and for adapter failures (both pinned). The card's coverage line is read as "malformed stored record ignored; `evaluate`/malformed result → error line, no crash". No code change; owner-overridable at `OA-12`. |
| **Unknown adjustment `type` seed** (`{ id, type: 'unknown_type' }` in the dev context test) | **ACCEPT AS-IS.** The seed is a malformed stored-row fixture: the row fails `adjustmentSchema` and is ignored — the engine cannot emit an unknown type (`AdjustmentDraft` is typed), so this is not a reachable engine state. In the UI an unknown diff-field / type token falls back to the raw label, and an unknown advice `ruleId` renders the message without a `why` (AC-F03-7's own requirement), never a crash. |
| `existingAdjustments` = **accepted adjustments only** (dev assumption 1) | **ACCEPT AS RECORDED.** The engine counts every record in that list in any status, so passing all stored rows would make every Accept fail `weekly_limit` against its own or a sibling proposal (one run legitimately emits two proposals). Applied-only: first Accept succeeds, a second adjustment within 7 days is blocked with `weekly_limit` (the Phase 08 property-suite pattern). |
| Adjustment dedup `date` = local calendar date of `createdAt` (dev assumption 2); trailing windows inclusive on the local date; `recentAdvice` cap 50 with `key: null`; inverted Undo diff; `templateForPlan` returns `null` on a builtin-template error; `HomePage` dashboard injection keeps bare-Home pins green (dev assumptions 2-5, 7-8) | **ACCEPT AS RECORDED.** `key: null` is a consequence of the frozen `Advice` schema (R16 cooldown stays silent); a future schema card may add a key. |
| Distances are formatted **metric** (`formatDistanceKm`); F03 does not read `UserSettings.units` (dev assumption 6) | **ACCEPT AS-IS for F03 — non-blocking → `B-09-11`.** DR-110 F says units come from `UserSettings`; F04's read screens (Activity detail, Trends) own reading `units`, or a later units card does. No F03 change. |
| QA-owned 2 test-code fixes (reload-Undo plan selection; null `aria-label`) | **ACCEPT** — QA-owned, fixed in QA's own files; no assertion deleted, narrowed or weakened; no product defect, no rework. |
| **10 QA-owned pin re-pins** (exact/stricter, nothing removed or widened): `tests/phase-09/f01-app-foundation/{f01-source-pins.test.mjs,f01-ui-primitives.acceptance.test.tsx,f01-routes-nav.acceptance.test.tsx}`, `tests/f03/{routes.test.mjs,source-guards.test.mjs}`, `tests/f04/source-guards.test.mjs`, `tests/phase-05/{f01-dexie-local-adapter/f01-source-scan.test.mjs,f02-review-tables-migrations-persist/f02-source-scan.test.mjs,f03-file-export-import/f03-source-scan.test.mjs}`, `tests/phase-06/f01-activity-write-path/f01-source-scan.test.mjs`; six sit outside DR-111 C's named list | **ACCEPT, PM enumeration gap recorded (same class as DR-114 / DR-115).** DR-111 C stays read as **the class of pin** (stub-line removal + real-screen checks, exact translation-group / barrel-import / source-inventory sets, `apps/web/src` + `globalThis.crypto` inventories); QA-owned, exact/stricter, no `tests/f07/**`, `tests/f02/**`, `packages/**` guard or privacy/no-network/no-AI assertion touched; the DR-111 B phase-end pass audits them. |
| Build baseline **1113.55 → 1225.18 KiB** (precache 8 entries) | **ACCEPT** — record only, no byte pin; the DR-111 B phase-end pass owns the record. |

**No REQ, AC, interface, cap or threshold moved.**

## Backlog

- **`B-09-10`** opened — F03 commit authorization (below).
- **`B-09-11`** opened — F03 read screens format distances metric only; `UserSettings.units` is not
  read; owner the F04 read screens or a later units card; non-blocking.
- Open and unchanged: `B-09-01` … `B-09-05` (`B-09-03` stays with `B-09-05`), `B-09-09`, `B-02-05`
  (AI-provider half), `B-08-06`, `B-08-09`, `B-08-14`. `B-09-06` (F01) and `B-09-08` (F02) remain
  authorized and run first if not yet landed. Nothing reopens.

## Commit authorization (`B-09-10`)

F03 is uncommitted at gate time. On this ACCEPT the orchestrator commits
`phase-09: home dashboard, advice tab, engine integration [F03]` with **explicit paths only — never
`git add -A`**, keeping `.commandcode/taste/taste.md`, `.openidea/`,
`docs/reports/phase-09/time-log.md` (PM-owned) and `apps/web/dist` (gitignored) out:
`apps/web/src/advice/**`, `apps/web/src/dashboard/**`,
`apps/web/src/routes/{HomePage.tsx,AdvicePage.tsx}`, `apps/web/src/routes/{HomePage,pages}.test.tsx`,
`apps/web/src/ui/{translation.ts,translation.test.ts}`,
`tests/phase-09/f03-dashboard-home-advice/**`, the **10 re-pinned `tests/**` pin files** listed
above, the F03 reports (`F03-dashboard-home-advice{-dev-report,-test-report,-gate}.md`),
`docs/reports/phase-09/state.md` and the PM doc updates (`docs/reports/{decisions.md,status.md,backlog.md}`,
`memory-bank/{activeContext,progress}.md`). The F01 (`B-09-06`) and F02 (`B-09-08`) commits run
first if not yet landed.

## Scope of this gate

Documentation only: PM made no code, test, config or git write. Nothing merged, no tag, no deploy or
secret command, no `OWNER_APPROVED.md`. Phase 09 stays **`in_progress`**, **F03 of four accepted**,
now **F04 of four**, rework loop 0, not blocked, no escalation open (`OA-12` still open for the
owner).
