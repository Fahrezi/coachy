# SDD ledger — plan: docs/superpowers/plans/2026-12-26-mobile-insights-ai-rework.md

## Preflight Scan

### Shared-file / interface pairs

| Tasks | Shared file/interface | Finding | Ruling |
|---|---|---|---|
| 1,2,3,4 | `apps/web/src/ui/*`, `index.css`, shell/components | Sequential; T1 tokens then shell then components then adoption. No conflict. | Proceed in order. |
| 5,6,7,8,12,20 | `apps/web/src/dashboard/HomeDashboard.tsx` | Multiple additive edits; each task integrates into previous. | Sequential; HomeDashboard integrates each new section without removing earlier ones. |
| 6,12,18,20 | `apps/web/src/ui/translation.ts` | Additive key groups only. | Additive; never rename/remove prior keys. |
| 9,10,11 | `packages/fitness/src/insights.ts`, `index.ts` | T9 actuals, T10 expected, T11 anchors/damping extend same module. | Sequential; T10 consumes T9 summary types, T11 extends config used by T10. |
| 13,14,15 | `packages/planner/src/edit-plan.ts`, `index.ts`, `PlanEditorSheet.tsx` | Sequential plan-edit operations and UI. | Sequential; reuse one `EditPlanResult` + diff shape. |
| 15,16 | `PlanView.tsx`/rebaseline service | T15 regenerate UI, T16 rebaseline preservation. | Keep regenerate and rebaseline entry points separate but shared diff/undo UI. |
| 17,18,20,22 | `packages/agent` exports, AI output schema | T18/20 consume T17 schema/validator; T22 reuses snapshot/output. | T17 owns schema names; later tasks import, not duplicate. |
| 18,19,21 | AI client ↔ gateway contract | T18 client assumes endpoint/key contract from plan; T19 implements mock-first gateway; T21 adds model client. | Client targets `POST /v1/coach/notes` + `Authorization: Bearer <key>` exactly as planned. |
| 18,24 | AI settings export exclusion | AI key must be local-only; export/import must not include it. | T18 stores settings outside exported tables; T24 pins exclusion. |
| 23,24,25 | PWA/export/final regression | No conflict; | T25 runs final gate. |

### Per-task self-consistency

| Task | Check | Finding |
|---|---|---|
| 1 | tokens + CSS imported by index | Consistent |
| 2 | shell nav 7 links + PWA manifest | Consistent |
| 3 | glass primitive exports/tests | Consistent |
| 4 | theme adoption across screens | Consistent |
| 5 | Home today/next card no writes | Consistent |
| 6 | activity + quick review one write flow | Consistent (uses existing activity/review schemas) |
| 7 | edit/undo completion ids | Consistent |
| 8 | Home actual summary + upcoming | Consistent; uses matchActivities, presentation only avoiding duplicate T9 engine |
| 9 | pure actuals module | Consistent |
| 10 | display-only expected estimate | Consistent with Global Constraints |
| 11 | anchors/decay/damping | Consistent |
| 12 | UI consumes estimator | Consistent |
| 13 | future edit + manual marker | Consistent; optional shared field is additive |
| 14 | move/add/delete future | Consistent |
| 15 | regenerate after today preserves edits | Consistent |
| 16 | rebaseline preserves manual edits | Consistent |
| 17 | snapshot/validator proposal-only | Consistent with AI constraints |
| 18 | Settings toggle/URL/key + fallback | Consistent; key local-only |
| 19 | gateway key auth/mock-first | Consistent; no accounts |
| 20 | AI notes card accept/reject | Consistent; uses existing proposal pipeline |
| 21 | model serving/privacy | Consistent |
| 22 | eval scenarios | Consistent |
| 23 | PWA/offline/a11y | Consistent |
| 24 | export/import new fields/AI key exclusion | Consistent |
| 25 | final regression/fresh clone | Consistent |

### Rulings

- Ruling: Task 8 stays presentation-only using existing `matchActivities`; T9 owns cross-session/week/plan aggregation — avoids duplicate insight engine — cost if wrong: T8 may show a slightly simpler delta until T12/T9 integration.
- Ruling: AI gateway auth uses Settings URL + local-only key per approved design; no Worker token route — cost if wrong: owner must configure Settings manually.
- Ruling: Every phase is an owner gate; execute Phase 12 tasks 1–4, then stop for owner approval — matches owner workflow.
- Ruling: Specify model `claude-sonnet-5-6` for implementers/reviewers, `claude-opus-5-6` for final whole-branch review — cost if wrong: higher model cost, better reliability.

## Task Progress

- Task 1: complete (commits 7c1f4bf..9046c06, review clean; minor notes: unprefixed blur test could be stricter, parity one-way, focus ring use primaryStrong, visual check later).
- Task 2: complete (commits c332e0b..612bfc3, base 9046c06). Review: spec compliant — 7 nav links + one `<main>` unchanged, docked bottom nav below `sm` with safe-area padding, 44 px targets, active-state indicator, orange/white theme-color, no external origin. Focus ring uses `outline-current` per checkpoint. Focused tests: 5 files / 75 tests pass.
- Task 3: complete (`apps/web/src/ui/glass/*`, `feat: add glass ui primitives`). Tests-first (8 suites / 32 tests). Exports `GlassCard`, `GlassButton` (primary|secondary|ghost), `GlassField`, `GlassSheet` (open/onClose/title, Esc, backdrop, focus trap/restore), `GlassSegmented`, `GlassChip`, `GlassStates` (loading|error|empty). Lint + web typecheck clean.
- Task 4: complete (`apps/web/src/ui/theme-adoption.test.tsx` + glass utility classes in `glass.css`; theme applied across routes, dashboard, fitness, onboarding, reviews, import, calendar, demo data, states and ChartFrame). Tests-first adoption guard: 7 tests (all primary surfaces use glass tokens, no legacy slate/`bg-white`, no fixed width >320 px, every button/anchor has 44 px target + focus ring, text uses tokens, form controls labelled). Full web suite: 97 files / 1016 tests; 1015 pass, 1 pre-existing `SettingsPage` timing flake under parallel load (suite passes 31/31 in isolation). Web build succeeds; lint + web typecheck clean.
- Phase 12 owner gate: APPROVED by owner (2026-12-26). Phase 13 in progress (Tasks 5-8).
- Task 5: complete (`TodaySessionCard` + snapshot `activities`/`runReviews`; today/next session with Complete/Update action; TodaySection delegates; 5 tests + HomeDashboard 15 + theme adoption 7 pass). Commit `feat: home session completion entry`.
- Task 6: complete (`activity/completeSession.ts` service + `dashboard/CompleteSessionSheet.tsx` + Home wiring + `REVIEW_UI_EN.completeSession` chrome). Typed `SessionCompletionError`; deterministic ids; note sanitized/capped; duplicate + not-found + store guards; 15 service tests + 6 sheet tests + Home integration. Commit `feat: inline session completion`.
- Task 7: complete (`updateSessionCompletion` updates ids in place + `undoSessionCompletion` tombstones activity/review; sheet Update mode, undo button, duplicate conflict message; Home reloads on update/undo). 7 service tests + 4 sheet tests + Home update/undo integration. Commit `feat: edit and undo session completion`.
- Task 8: complete (`SessionActualSummary` + `UpcomingSessions`, mounted on Home; Home actual-vs-planned delta rows and next-3 future sessions with Edit). 5 + 5 component tests; `TodaySessionCard` heading prop keeps legacy F03/F04 source pins green (22/22). Full web suite 1064/1065 (same pre-existing `SettingsPage` timing flake), web build passes, lint/typecheck clean. Commit `feat: home actual summary and upcoming sessions`.
- Phase 13 owner gate: AWAITING OWNER APPROVAL after Tasks 5-8. No Phase 14 work started.

## Rework plan v3 (2026-12-26, owner /hallmark request)

- Plan authored and approved: `docs/superpowers/plans/2026-12-26-home-white-orange-shadcn-plan-update-rework.md`. Supersedes the remaining Phase 14-17 cards of the 2026-12-26 rework plan for now (old cards deferred, not deleted).
- Phase 14 status: COMPLETE — AWAITING OWNER APPROVAL. Report: `docs/superpowers/plans/2026-12-26-home-white-orange-shadcn-plan-update-rework-phase-14-report.md`.
- Task 14.1 complete: DR-140 records the shadcn/ui dependency allowlist; installed cva/clsx/tailwind-merge, lucide-react and Radix primitives; added `apps/web/components.json`, `@/*` tsconfig/vite alias, `src/lib/utils.ts` + tests.
- Task 14.2 complete: `ui/tokens.css` white/orange semantic + legacy glass aliases, Hallmark stamp in `index.css` and `tokens.css`, solid surfaces (no backdrop blur), PWA background white, updated theme/theme-css/tokens/glass-fallback tests. Sloplint clean (0 FAIL / 0 REFLEX / 0 WARN across 20 files).
- Task 14.3 complete (subset per plan): shadcn primitives button/card/badge/input/label/textarea/tooltip/popover/dialog/sheet/separator + tests; bridged GlassButton/GlassCard/GlassChip/GlassField onto them. GlassSheet/GlassSegmented/GlassStates and remaining primitives (select, tabs, progress, radio-group, switch, scroll-area) follow in Phases 15-18.
- Verification: focused 22 files / 146 tests pass; full web suite 112 files / 1091 tests pass; eslint + web typecheck clean; web build passes. Legacy phase-09 F03/F04 source pins: 20/22 pass; the two dependency-allowlist pins await the Phase 18 authorized re-pin pass (DR-140).
- Commit: `feat: add white/orange tokens and shadcn ui foundation` (local only, not pushed). No Phase 15 work started.
- Phase 14 owner gate: APPROVED by owner (2026-12-26). Phase 15 in progress.
- Phase 15 status: COMPLETE — AWAITING OWNER APPROVAL. Report: `docs/superpowers/plans/2026-12-26-home-white-orange-shadcn-plan-update-rework-phase-15-report.md`.
- Task 15.1 complete: `BottomNav.tsx` fixed 5-slot dock (Home, Plan, center Update-plan CTA button → `/plan/update`, Progress `/trends`, More sheet button) with lucide icons, 44 px targets, safe-area padding, token styling; `MoreSheet.tsx` shadcn Sheet linking Strength/Advice/Fitness/Settings/Reviews; `AppShell.tsx` rewritten to white/orange tokens + centered main; `/plan/update` placeholder route + `PlanUpdatePage.tsx`; additive translation nav/planUpdate keys.
- Tests/guards: AppShell + mobile tests rewritten (29 + 6), App.test updated for 5 slots + new route, source-scan nav pins updated, theme-adoption semantic token regex + new surfaces, translation group/label pins updated.
- Verification: full web suite 112 files / 1087 tests pass; eslint + typecheck + build clean; sloplint clean (0 FAIL / 0 REFLEX / 0 WARN) on the 4 Phase 15 files.
- Carryover: legacy route/nav pins across earlier phases and DR-140 dependency pins await the single Phase 18 guard re-pin pass; Help/Glossary trigger + More sheet Help entry join in Phase 16; `/plan/update` becomes the wizard in Phase 17.
- Commit: `feat: add five-slot bottom nav with center plan update cta` (local only, not pushed). No Phase 16 work started.
- Phase 15 owner gate: APPROVED by owner (2026-12-26). Phase 16 in progress.
- Phase 16 status: COMPLETE — AWAITING OWNER APPROVAL. Report: `docs/superpowers/plans/2026-12-26-home-white-orange-shadcn-plan-update-rework-phase-16-report.md`.
- Task 16.1 complete: `ui/glossary.ts` + additive `glossary` translation group (17 terms); `components/ui/InfoTip.tsx` (focus immediate, 800 ms hover, click/tap toggle, Escape); `components/HelpSheet.tsx` + header Running-terms button + More sheet Help entry.
- Task 16.2 complete: `dashboard/WeekStrip.tsx`, `dashboard/DaySchedule.tsx`, HomeDashboard day-first layout + Update plan CTA, RPE/HR InfoTips in LastActivitySection, Home health probe moved below dashboard, shared beginner copy keys; source-scan/theme-adoption/translation pins updated.
- Verification: full web suite 117 files / 1111 tests pass; final focused 11 files / 146 tests pass; eslint + typecheck + build clean; sloplint clean (0 FAIL / 0 REFLEX / 0 WARN) across 8 Phase 16 files.
- Carryover: TodaySessionCard/TodaySection kept as compatibility exports (Home now uses WeekStrip + DaySchedule); health probe stays on Home (moved to bottom) until Phase 18; VDOT/readiness/volume tooltips on Fitness/Trends and legacy guard re-pin ride Phase 18.
- Commit: `feat: add day-first home schedule and glossary tooltips` (local only, not pushed). No Phase 17 work started.
- Phase 16 owner gate: APPROVED by owner (2026-12-26). Phase 17 in progress.
- Phase 17 status: COMPLETE — AWAITING OWNER APPROVAL. Report: `docs/superpowers/plans/2026-12-26-home-white-orange-shadcn-plan-update-rework-phase-17-report.md`.
- Task 17.1 complete: `packages/fitness/src/plan-requirements.ts` (`summarizePlanRequirements` + tests), `packages/planner/src/regenerate-future.ts` (`regenerateFutureWeeks`, `nextPlanWeekStart` + tests); barrel pins updated additively.
- Task 17.2 complete: `apps/web/src/planUpdate/{types,formState,requirements,service}.ts` + 20 tests (prefill/validation, owner-example preview + readiness + diff, apply new plan version with frozen weeks and rollback on failure).
- Task 17.3 complete: shadcn `Progress` + `RadioGroup`; full 4-step `PlanUpdatePage`/`PlanUpdateWizard` with goal, condition, requirements (VDOT/paces/feasibility/volume tooltips + B-goal table), review/apply; PlanPage Update plan link + updated banner; additive copy and guard updates.
- Verification: full web suite 121 files / 1142 tests pass; focused web+package new suites 8 files / 59 tests pass; eslint + typecheck + build clean; sloplint clean (0 FAIL / 0 REFLEX / 0 WARN) across 10 production files.
- Carryover: no unsaved-changes browser-back prompt; other training uses existing strength days (no crossTrainingDays schema field); legacy route/nav/dependency pins await Phase 18 re-pin; template CRLF tests pre-existing environment failures.
- Commit: `feat: add phased plan update flow` (local only, not pushed). No Phase 18 work started.
- Phase 17 owner gate: APPROVED by owner (2026-12-26). Phase 18 in progress.
- Phase 18 status: COMPLETE — AWAITING FINAL OWNER APPROVAL. Report: `docs/superpowers/plans/2026-12-26-home-white-orange-shadcn-plan-update-rework-phase-18-report.md`.
- Task 18.1 complete: 62 production screen files migrated from glass-* utilities/vars to semantic shadcn tokens; warning tokens added + amber palette migrated; GlassStates bridged to Card; DR-141 records the Phase 09 guard re-pin (routes, 5-slot dock, deps, template fallback); Settings export test anchor-click stub stabilizes the jsdom flake; template working-tree LF normalized.
- Task 18.2 complete: full workspace 215 files / 3280 tests pass; Phase 09 node suite 65/65; eslint + typecheck + build clean; sloplint sweep clean (0 FAIL / 0 REFLEX / 0 WARN across 96 production files).
- Carryover: token-level migration + shared wrappers (not every raw tag rewritten to shadcn component); GlassSheet/GlassSegmented remain legacy token-backed; older historical acceptance pins archived; Plan Update browser-back prompt/crossTrainingDays remain backlog.
- Commit: `feat: migrate screens to design tokens and re-pin phase 09 guards` (local only, not pushed). Rework v3 timeline complete pending final owner sign-off.

## Deferred Phase 14 resumed (2026-12-27, owner "continue to next phase")

- Phase 14 status: COMPLETE — AWAITING OWNER APPROVAL. Report: `docs/superpowers/plans/2026-12-26-mobile-insights-ai-rework-phase-14-report.md`.
- Task 9 complete: `packages/fitness/src/insights.ts` with pure `summarizeActuals` (`ActualSummary`, `SessionActual`, `WeekActual`, `PlanActual`; structural types only; `insights.actuals.test.ts` 6 tests). Weekly/plan pace delta weights targeted sessions by actual distance.
- Task 10 complete: `estimateRaceTimes` (`RaceTimeEstimate`, `InsightReasonCode`, confidence low/medium/high, 5K/10K/half/marathon via `equivalentTime`; `insights.expected.test.ts` 10 tests). Display-only; no planner or schema changes.
- Task 11 complete: frozen `INSIGHTS_CONFIG` (42-day rolling window, 56-day race-anchor window, ±5 s/km tolerance, kind weights, fatigue damping, adjustment caps, confidence thresholds); recent all-out race/time trial anchors override rolling; stale/future/non-all-out/invalid results ignored; run and strength fatigue dampen upward adjustments; `insights.anchors.test.ts` 5 tests incl. 10,000-case seeded invariants.
- Task 12 complete: `ExpectedTimesCard` (`{ estimate, actualAvg }`, shadcn Card, semantic `<dl>`, confidence + reasons + actual average + honest empty state); `dashboard/expectedTimes.ts` builder; mounted on Home (snapshot now carries profile/goal/strengthReviews) and Trends; additive `dashboard.expectedTimes` copy; `ExpectedTimesCard.test.tsx` 4 + `expectedTimes.test.ts` 5 + `expectedTimes.integration.test.tsx` 3.
- Verification: full workspace 221 files / 3,313 tests pass; `eslint` on changed files clean; fitness + web typecheck clean; `vite build` clean; Hallmark sloplint on `ExpectedTimesCard.tsx` clean (0 FAIL / 0 REFLEX / 0 WARN).
- Commit: `feat: add actual averages and expected race times` (local only, not pushed). No Phase 15 work started.
