# Status

- Workflow setup: complete.
- **Current phase: 11 — demo-data generator and M1 hardening (final M1 phase) — COMPLETE, `awaiting_owner` (owner gate REQUIRED, `OA-15`; M1 acceptance pending owner), `DR-139`.** Branch `phase-11-m1-hardening`, HEAD **`04bb5b0`** (phase-end commit), features `58e38e6` F01 · `703836c` F02 · `4b06d6a` F03 · `bfe3e31` F04. **4/4 features ACCEPT at rework loop 0** (rework budget unspent; **0 blocker / 0 major / 0 minor open**); not blocked; no escalation open. **QA full Phase 01–11 regression PASS** (`docs/reports/phase-11/phase-regression-report.md`, one fresh clone outside the repo at `bfe3e31` + the two fixes now committed at HEAD): **0 production-behaviour defects**; `D-11-R-01` (the two Phase 04 out-of-tree CommonJS compile probes could not compile the F01 generator — **developer fix** narrows on `'error' in result`, both specs 24/24, phase-04 runner **48 / 1102**) and `D-11-R-02` (stale exact Settings pins in one phase-05 banner test — **QA-only exact/stricter** re-pin, phase-05 node **148/148 exit 0**), both **CLOSED**. Numbers: root **177 files / 3080 tests ×4 `NODE_ENV`**, `typecheck` **8** `Done`, install / lint / format / `test:e2e` / `wrangler deploy --dry-run` 0, build 394 modules / JS 981.38 kB / CSS 12.01 kB / precache **8 / 1325.06 KiB** (record only), node guards **1499 / 1499 zero `not ok`** (122 files, 16 families), isolated runners phase-02 **2376** · phase-03 **742** · phase-04 **1102** · phase-05 **553** · phase-06 **142** · phase-07 **184** · phase-08 **164** · phase-09 **190** · phase-10 **91** · phase-11 **161**; perf proxy 104-week medians Trends **228.6** isolated / 269.0–294.8 parallel, Home **120.2**, Plan **145.6**, Advice **94.6** (all ≤ 1000; `OA-14` real phone, owner); acceptance `AC-F01-1…11`, `AC-F02-1…11`, `AC-F03-1…8`, `AC-F04-1…8` all PASS. **Reports:** `docs/reports/m1-report.md`, `phase-11/phase-report.md`, `phase-11/phase-gate.md`, state `phase-11/state.md` (`awaiting_owner`), decisions **DR-129 … DR-139**. **Backlog closed:** `B-11-01`, `B-11-03`, `B-11-05`, `B-11-06`, `B-11-02`, `B-11-04`, **`B-11-08`**, `B-11-09`, `B-09-02`. **Open, non-blocking:** `B-11-07` (future AI-source card routes through `proposeAdjustment`), `B-09-05` (Playwright — owner decision), `B-09-09`, `B-09-13`, `B-08-14`, `B-07-03` Settings UI half, `B-03-05`, `B-03-06`, `B-02-22`, `B-01-10` and every earlier carried item; nothing reopens. **Owner actions:** `OA-15` (accept/override DR-129 … DR-139, decide `B-09-05`, approve Phase 11), `OA-14`, `OA-13` (manual `.ics` import still unreported). **`m1-ready` tag NOT written** — only after `docs/reports/phase-11/OWNER_APPROVED.md`; **no `OWNER_APPROVED.md`, no merge, no tag, no deploy**. Time not certifiable (wall span 32 h 43 min 37 s incl. unattended gaps; QA phase-end tail unlogged) — `phase-11/phase-report.md` §Time.
- *(Superseded — Phase 11 F04 gate ACCEPT (2026-12-25), `DR-129 … DR-138`; kept as history.)* **Current phase: 11 — demo-data generator and M1 hardening (final M1 phase) — `in_progress`, **F01 + F02 + F03 + F04 ACCEPT at rework loop 0 (0 open defects) — F04 acceptance B accepted, phase-end pass pending**; `DR-129 … DR-138`.** Branch `phase-11-m1-hardening` from `integration` after Phase 10 owner approval 2026-12-24. **F04 gate ACCEPT** — `docs/reports/phase-11/features/F04-m1-export-import-perf-ai-readiness-gate.md` (**DR-138**): QA **PASS**, **0 production defects**, **AC-F04-1…4 PASS** (AC-F04-5 fresh clone and AC-F04-6 full Phase 01–11 regression are the phase-end pass, not this round); F04 Vitest **29 / 50** (4 files), F04 `node --test` **1 / 15** files (8 tests); export/import **229 records** deep-equal across 14 collections (104-week boundary 2,078 records, 1,815,134 B); perf medians Trends **228.6** isolated / **269.0–294.8** parallel, Home **120.2**, Plan **145.6**, Advice **94.6** — all **≤ 1000**; headroom ≤ 250 ms met except Trends in the two parallel runs (PASS band, recorded); AI-readiness items 1–4 PASS; DR-135 C / DR-136 B re-pin audit exact/stricter, no further pin edits; root lint / format:check / build 0, typecheck **8** `Done`, `pnpm test` **177 files / 3080 tests** under `NODE_ENV` unset and `production` (known `B-09-13` flake, standalone 3/3, rerun green). QA-only delivery: `tests/phase-11/f04-*/**` (6 files) + the QA report; no production/config/dependency/rule/threshold change. **Rulings:** D-F04-1 checklist wording `'rule'` → `'engine'` corrected in the card (schema frozen); D-F04-2 frozen DR-105 pipeline accepted as satisfying checklist item 4 (`proposeAdjustment` 0 production call sites; card wording corrected; future AI-source card routes through it → `B-11-07`); D-F04-3 frozen disabled `ai` settings placeholder accepted as "no AI configuration surface". **`OA-14` opened** (real mid-range-phone measurement); **`B-09-02` CLOSED** on the proxy evidence + `OA-14` opened. **F04 commit AUTHORIZED → `B-11-06`** (`phase-11: M1 acceptance B export/import, 2-year render, AI-readiness [F04]`, explicit paths only, never `git add -A`, incl. the DR-135 C / DR-136 B re-pinned guard files). **`B-11-08`** new — phase-end pass pending. **Next: phase-end pass** — commit F04 tests/report + re-pins, one fresh clone, full Phase 01–11 regression, `phase-regression-report.md`, `docs/reports/m1-report.md`, `phase-report.md`, `phase-gate.md`, state `awaiting_owner`, stop for owner review. No production/config/dependency/rule/threshold change; no assertion lowered.
- *(Superseded — Phase 11 F04 gate ACCEPT (2026-12-25), `DR-129 … DR-138`; kept as history.)* **Current phase: 11 — demo-data generator and M1 hardening (final M1 phase) — `in_progress`, **F01 + F02 + F03 ACCEPT at rework loop 0 (0 open defects) — current feature F04**; `DR-129 … DR-137`.** Branch `phase-11-m1-hardening` from `integration` after Phase 10 owner approval 2026-12-24. **F03 gate ACCEPT** — `docs/reports/phase-11/features/F03-m1-rule-chart-pipeline-acceptance-gate.md` (**DR-137**): QA **PASS**, **0 production defects**, **AC-F03-1…8 all PASS**; F03 Vitest **4 files / 50 tests ×2** (cap 50), F03 `node --test` **3 files / 12 tests ×2** (cap 15) zero `not ok`, the 6 DR-135 files + `tests/f06/component.test.mjs` **144/144**; root lint / format:check / build 0 (precache 8 / **1325.06 KiB** — record only), `pnpm typecheck` **8** `Done`, `pnpm test` **177 files / 3080 tests** under `NODE_ENV` unset and `production`. Delivered QA-only (no production file): `tests/phase-11/f03-rule-chart-pipeline/**` (9 files) — every rule **R01–R22 fires** through `loadEngineRecords → buildEvaluateContext → evaluate` on the 12-week demo data (exact fired set, no unregistered id); clean-window absence set, three trimmed-dataset sets (R16 / R17 / R18–R21), empty history 0/0, in-process + cross-process determinism; every chart + 7E display on the demo data with series equal to their models (left-calf pain map, 15 RIR exercises, readiness history, markers, Advice lines); Accept/Reject/Undo + latest-only + R22 guardrail refusal with disabled Accept; no-network proof over 124 `apps/web/src` modules (`fetch(` = `api/health.ts` only), 5 demo modules and built `dist/**` (`['/api/health']`, 0 AI routes, PWA rules = Phase 01 set); fixtures all `generateDemoData`. **Rule note ruled: R18/R19/R20 drafts-only by engine design** (36 / 36 / 7 drafts; R21 advice + drafts) — not a defect, no card change. **DR-137 C:** the DR-135 C / DR-136 B re-pins (6 guard files / 7 arms + `tests/f06/component.test.mjs` `headingCount` 3 → 4) were **applied in F03 rather than the phase-end pass — timing deviation only, accepted**, PM read-only diff review confirmed every arm exact; `'stopped'` arm in `f08`/`f09` same class, accepted as recorded; **`B-11-02` and `B-11-04` CLOSED**, F04 phase-end pass audits them in the fresh clone + full Phase 01–11 regression; re-pinned files commit with that pass. **F03 commit AUTHORIZED → `B-11-05`** (`phase-11: M1 acceptance A rule, chart, pipeline and no-network proof [F03]`, explicit paths only, never `git add -A`). **Next: F04 — M1 acceptance B + phase-end pass** (`features/F04-m1-export-import-perf-ai-readiness.md`, QA-led). No production/config/dependency/rule/threshold change; no assertion lowered.
- *(Superseded — Phase 11 F03 gate ACCEPT (2026-12-24), `DR-129 … DR-137`; kept as history.)* **Current phase: 11 — demo-data generator and M1 hardening (final M1 phase) — `in_progress`, **F01 + F02 ACCEPT at rework loop 0 (0 open defects) — current feature F03**; `DR-129 … DR-136`.** Branch `phase-11-m1-hardening` from `integration` after Phase 10 owner approval 2026-12-24. **F02 gate ACCEPT** — `docs/reports/phase-11/features/F02-load-demo-data-button-gate.md` (**DR-136**): QA **PASS**, **0 production defects**, **AC-F02-1…11 all PASS**; F02 Vitest **4 files / 33 tests ×2** (cap 50), F02 `node --test` **12/12 ×2** (cap 15) zero `not ok`, phase-05 source scans **114/114**, phase-10 `f02-source-pins` **11/11**, `f02-pages.acceptance` **8/8**, affected cross-phase node guards **614 / 613** (the one fail is the F06 pin below); root install --frozen-lockfile / lint / `format:check` / build 0 (precache 8 / **1325.06 KiB** — record only), `pnpm typecheck` **8** `Done`, `pnpm test` **177 files / 3080 tests** under `NODE_ENV` unset and `production` (one known `B-09-13` flake, standalone 3/3, rerun green). Shipped `apps/web/src/demoData/{loadDemoData.ts,LoadDemoDataButton.tsx}` + colocated tests (16 + 13), one import line + one JSX line in `SettingsPage.tsx`, `SettingsPage.test.tsx` +5, 8 additive `settings.demoData*` keys (46 → 54, 17 groups unchanged) + `translation.test.ts` +1; loader writes the ten collections through `services.adapter` only (228 writes), nothing to `advice`/`adjustments`/`drafts`/`syncQueue`, repeat load upserts; guard over the ten written collections; ships in the production build (no `DEV` gate), F06 stub untouched and absent from `dist/**`; no manifest/tsconfig/lockfile/schema/config/rule/dependency change. Pins applied (DR-133 C, exact/additive): three phase-05 `storageImporters` **20 → 23**, phase-10 `TOP_LEVEL_DIRECTORIES` **16 → 17** (`+ 'demoData'`), phase-10 `/settings` `<h2>` **7 → 8**. **DR-136** (PM enumeration gap, not a QA or developer defect): **`tests/f06/component.test.mjs:442` `headingCount` 3 → 4** — the new F02 `<h2>` "Demo data" adds a fourth heading; `tests/f06/**` is never pre-authorized so QA stopped and reported — **QA-only exact re-pin AUTHORIZED for the ONE phase-end pass** (`B-11-04`, also covering any other same-class Phase 11 pin found red at phase end; closes before the Phase 11 gate); no production change, no rework. **DR-136 C:** the F02 card's Required Test Coverage bullet "a store with only `advice` → confirm path" contradicted REQ-F02-5 — REQ-F02-5 governs (a store holding only `advice` loads directly) and the bullet is corrected; no AC moved. **F02 commit AUTHORIZED → `B-11-03`** (`phase-11: load demo data button [F02]`, explicit paths only, never `git add -A`); F01 commit `B-11-01` and the DR-135 re-pin `B-11-02` stand. **Next: F03 — M1 acceptance A** (`features/F03-m1-rule-chart-pipeline-acceptance.md`, QA-led; developer only on a PM-assigned defect), then F04 (M1 acceptance B + phase-end pass).
- *(Superseded — Phase 11 F01 gate ACCEPT (2026-12-24), `DR-129 … DR-135`; kept as history.)* **Current phase: 11 — demo-data generator and M1 hardening (final M1 phase) — `in_progress`, **F01 ACCEPT at rework loop 0 (0 open defects) — current feature F02**; `DR-129 … DR-135`.** Branch `phase-11-m1-hardening` from `integration` after Phase 10 owner approval 2026-12-24. **F01 gate ACCEPT** — `docs/reports/phase-11/features/F01-demo-data-generator-gate.md` (**DR-135**): QA **PASS**, **0 production defects**, **AC-F01-1…11 all PASS**; F01 Vitest **49/49 ×2** (7 files, cap 50), F01 `node --test` **18/18 ×2** (cap 15) zero `not ok`, `tests/f01` **66/66**, phase-02 Vitest **47 / 2376**, phase-05 source scans **114/114**, `tests/f04/dependency-contract` 9/9; root install --frozen-lockfile / lint / `format:check` / build 0 (precache 8 / **1301.46 KiB** — record only), `pnpm typecheck` **8** `Done`, `pnpm test` **175 files / 3045 tests** under `NODE_ENV` unset and `production`. Shipped `packages/shared/src/demo/{index,prng,generator}.ts` + three colocated tests (exactly six files) + one additive barrel line; runtime surface **103 → 107** (`DEMO_SEED`, `DEMO_PROFILE`, `generateDemoData`, `demoDatasetCounts`), `packages/shared/src` **51 → 57**; 12-week dataset + 104-week 2-year dataset (204 activities / 206 run reviews / 312 strength sessions / 104 plan weeks, 1,815,134 B), R01–R22 reachable, no `advice`/`adjustments`/`drafts`, no manifest/tsconfig/lockfile/schema/config/rule/dependency change. **DR-135** (PM enumeration gap, not a QA or developer defect): **7 red assertions in 6 older cross-phase guard files** — phase-02 `f04`/`f05`/`f07` source scans (`'A'|'B'|'C'` template literal, `activityLapSchema`), `f08`/`f09` source scans (`'sharp'` pain character) and phase-08 `f01-source-pins` (shared `src` 57 vs 51) — **QA-only exact/stricter re-pin AUTHORIZED for the one phase-end pass** (`B-11-02`, incl. any other same-class Phase 11 pin found red at phase end; closes before the Phase 11 gate); no production data changed to satisfy a guard. **F01 commit AUTHORIZED → `B-11-01`** (`phase-11: deterministic demo-data generator [F01]`, explicit paths only, never `git add -A`; the DR-135 re-pin is not in it). Two optional Appendix A fields (`restingHr: 58`, `maxHr: 188`) accepted as recorded (`maxHr` needed for R04 reachability, DR-97 §8). **Next: F02 — "Load demo data" button** (`features/F02-load-demo-data-button.md`, QA authors `tests/phase-11/f02-*` in parallel). Owned backlog unchanged: `B-09-02` (F04), `B-07-03` demo-data half (F01, generator seeds a starting weight); `B-09-05` (Playwright) not owned; all earlier carried items open, non-blocking. No code, test, config or git write by PM; nothing merged, no tag, no deploy or secret command.
- *(Superseded — Phase 11 PM plan (2026-12-24), `DR-129 … DR-134`; kept as history.)* **Phase 11 — demo-data generator and M1 hardening (final M1 phase) — `in_progress`, PM plan written, `DR-129 … DR-134`.** Branch `phase-11-m1-hardening` from `integration` after Phase 10 owner approval 2026-12-24 (`docs/reports/phase-10/OWNER_APPROVED.md`: "Approved. Continue to Phase 11. After Phase 11, owner will rework the plan."). **4 cards**: **F01** deterministic seeded generator (`packages/shared/src/demo/**`, 12-week review dataset + 104-week 2-year dataset, scenarios 1–10 incl. heat/stomach, skip reasons, strength RIR/extra sets for R18/R19/R20/R21, next-day soreness); **F02** "Load demo data" button (`apps/web/src/demoData/**` + one `/settings` section, ships in the production build, one directory + one import line + one JSX line, 8 additive `settings.demoData*` keys); **F03** M1 acceptance A — QA-led, rules **R01–R22** fire when expected and nothing fires when not, every dashboard chart, accept/reject/undo, no-network proof over `apps/web/src` and `dist/**`; **F04** M1 acceptance B — QA-led + phase-end pass: export/import keeps every review field, 2-year render budget on `generateDemoData({ weeks: 104 })` (jsdom median ×3, **≤ 1000 ms**, headroom target ≤ 250 ms; `OA-14` real-phone check opened at the gate), AI-readiness checklist (roadmap §3), one guard re-pin pass, one fresh clone, one full Phase 01–11 regression. Then `phase-report.md`, `phase-gate.md`, **`docs/reports/m1-report.md`**, state `awaiting_owner`, **stop for owner review** (`m1-ready` tag is the orchestrator's step after `OWNER_APPROVED.md`). **No new dependency** (DR-130; no Playwright — DR-109 holds, `B-09-05` not owned by Phase 11), **no new workspace package**, no schema/rule/threshold/config change, **no AI / Coach tab / network**. Owned backlog: `B-09-02` (F04), `B-07-03` demo-data half (F01). No M1 blocker assigned as a defect fix. Pre-authorized QA pins (DR-133 C): `tests/f01/workspace-contract.test.mjs` (shared `src` 51 → 57, `+ 'demo'`), `tests/phase-02/f01-…/barrel.test.ts` (103 → 107), the three `tests/phase-05/f0*-source-scan.test.mjs` `storageImporters` arrays (20 → 20 + k), `tests/phase-09/f01-app-foundation/{f01-source-pins.test.mjs,f01-ui-primitives.acceptance.test.tsx}` exact enumerations, any Phase 09/10 pin enumerating `SettingsPage` sections or `apps/web/src` modules. Not blocked, no escalation open. PM wrote docs only (no code/test/config/git write); nothing merged, no tag, no deploy or secret command. **Next: developer + QA build F01** (`docs/reports/phase-11/plan.md`, `state.md`, `features/F01…F04`).
- *(Superseded — Phase 10 closeout (2026-12-24), `DR-128`; kept as history.)* **Current phase: 10 — calendar `.ics` download only — COMPLETE, **`awaiting_owner`** (owner gate **REQUIRED**; **`OA-13`**), `DR-128`.** Branch `phase-10-ics` at HEAD **`341e580`** (`phase-10: phase 5 importer pin update and phase regression [gate]` = the DR-127 three-file re-pin + the regression report); features `c5f4702` F01 · `9c0762d` F02; range `e7ad9e7..341e580` = **82 files, +11 226 / −58**; gate commit 6 files, `+291 / −1`. **2/2 features ACCEPT at rework loop 0** (phase rework budget unspent; **0 blocker / 0 major / 0 minor open**); not blocked; no escalation open. **QA full Phase 01–10 regression PASS** (`docs/reports/phase-10/phase-regression-report.md`, one fresh clone outside the repo): **0 product defects**; `D-10-R-01` (3 deterministic stale exact `storageImporters` pins in tests/phase-05 f01/f02/f03 source-scan, 17 → 20) ruled a **PM enumeration gap**, **no rework**, **CLOSED** by the DR-127 QA-only exact/additive three-file re-pin (phase-05 node **148/148 exit 0**, +4 lines per file), committed at `341e580`. Numbers: root **172 files / 3013 tests ×4 `NODE_ENV`** (no `SettingsPage` flake), `typecheck` **8** `Done`, install / lint / format / e2e / `wrangler deploy --dry-run` 0, build 389 modules / JS 956.81 kB / CSS 12.01 kB / precache **8 / 1300.66 KiB** (record only), **1449 / 1449 `node --test` assertions zero `not ok`** (`tests/f01…f07` 533 + `tests/phase-02…08` 805 + `tests/phase-09` 65 + `tests/phase-10` 46), isolated runners phase-02 **2372** · phase-03 **742** · phase-04 **1102** · phase-05 **553** · phase-06 **142** · phase-07 **184** · phase-08 **164** · phase-09 **190** · phase-10 **91** (F01 49 + F02 42). **All Phase 10 ACs PASS** (`AC-F01-1…11`, `AC-F02-1…10`): RFC 5545 parse with `ical.js`, event times/`TZID`/`VTIMEZONE`, stable UIDs, `VALARM` on long runs only, `DESCRIPTION` + paces, framing/escaping, fail-closed `RangeError`, download UI on `/plan` and `/settings`, offline, 375 px / 44 px / a11y / dark-light, **no Google permission / OAuth / scope / sync, no network**, `ical.js` root devDependency only. **One line is NOT automatable — the manual Google/Apple `.ics` import — and is `OA-13`.** **CLOSED:** `B-10-04`, `B-10-01`, `B-10-03`, `B-10-02`; **open non-blocking, unchanged:** `B-09-09`, `B-09-13`, `B-09-05`, `B-08-14` and every earlier carried item. Reports `docs/reports/phase-10/phase-report.md` + `phase-gate.md`, state `docs/reports/phase-10/state.md` (**`awaiting_owner`**), decisions **DR-120 … DR-128**, owner review `docs/reports/owner-actions.md` §"Phase 10 owner review" (**`OA-13`**). **Time: Step 5 / 6 h combined with Phase 8 — not certifiable** — measured wall span `2026-12-24T14:16:13` → closeout `2026-12-24T16:19:42` (+07:00) = **2 h 3 min 29 s**, same day, no overnight gap; logged rows `14:16:13` → `16:00:48` = 1 h 44 min 35 s; active time not certifiable (durations on 3 of 6 rows; both dev+QA rows wall spans only with `~` starts; QA phase-end tail unlogged). Combined with Phase 08's measured 4 h 22 min 36 s = **6 h 26 min 5 s** on wall spans — the 6 h combined cap is exceeded by 26 min 5 s on the clock and can be certified neither way. **Next action: STOP — owner review of Phase 10** (`OA-13`: manual Google/Apple `.ics` import check + accept or override DR-120 … DR-127); only the owner writes `docs/reports/phase-10/OWNER_APPROVED.md` (`Authorized next phase: 11`). **No `OWNER_APPROVED.md`, nothing merged, no tag, no deploy or secret command; PM made no code, test, config or git write.**
- *(Superseded — Phase 10 DR-127 block; kept as history.)* **Current phase: 10 — calendar `.ics` download only — `in_progress`, **F01 + F02 ACCEPT, 0 production defects; QA phase-end regression FAIL on `D-10-R-01` only — QA-only exact/additive `storageImporters` re-pin AUTHORIZED (DR-127); next = QA applies → phase-05 node 148/148 → regression report PASS → PM phase report/gate → owner**, `DR-120 … DR-127`.** **DR-127 (2026-12-24):** QA's full Phase 01–10 regression at fresh clone `9c0762d` (`B-10-04`, `docs/reports/phase-10/phase-regression-report.md`) is **FAIL** on **3 deterministic stale exact pins only** — the sorted `deepStrictEqual` `storageImporters` arrays in `tests/phase-05/f01-dexie-local-adapter/f01-source-scan.test.mjs:825`, `tests/phase-05/f02-review-tables-migrations-persist/f02-source-scan.test.mjs:701`, `tests/phase-05/f03-file-export-import/f03-source-scan.test.mjs:594` each pin **17** files while the tree has **20** — missing the new F02 test files `apps/web/src/calendar/IcsDownloadButton.test.tsx`, `apps/web/src/calendar/planIcsExport.test.ts`, `apps/web/src/routes/PlanPage.test.tsx`; phase-05 node family **145/148**, isolated rerun **114 / 111 pass / 3 fail** (deterministic); **0 production defects**, rest green (root **4 × 172 files / 3013 tests**, typecheck **8** `Done`, install/lint/format/build/e2e/wrangler dry-run 0, all 9 isolated Vitest runners incl. Phase 10 **15 files / 91/91**, Phase 10 node **46/46**, all other node families zero `not ok`, 1446/1449 overall; `B-10-01`/`B-10-02`/`B-10-03` landed+closed; 3 dirty-worktree guards green on committed tree). **Ruling: PM enumeration gap** (not in Phase 10 re-pin set; same class as `D-09-R-01`/`B-10-02`), not a QA overreach; no rework (loop 0), F01+F02 ACCEPT stand. **Authorization (QA-only, exact/additive, 3 files only):** insert the three file names into each sorted array **17 → 20** with a one-line Phase 10 F02 comment — nothing removed, skipped, lowered or widened; no other test/production/config file. QA reruns the isolated phase-05 node family to **148/148** and updates `docs/reports/phase-10/phase-regression-report.md` (`D-10-R-01` CLOSED, verdict **PASS**); then PM `phase-report.md` + `phase-gate.md`, `awaiting_owner`, owner review (pending Google/Apple manual `.ics` import check). **`B-10-04` stays open**; no code/test/config/git write by PM; nothing merged, no tag.
- *(Superseded — Phase 10 F02 gate ACCEPT (2026-12-24), `DR-126`; kept as history.)* **Current phase: 10 — calendar `.ics` download only — `in_progress`, **F02 ACCEPT (rework loop 0, 0 open defects) — ALL FEATURES ACCEPTED (F01, F02 — 2 of 2)**, `DR-120 … DR-126`.** Branch `phase-10-ics` from `integration` at `e7ad9e7` (Phase 09 owner-approved 2026-12-24; merged; **no milestone tag**). **F02 — `.ics` download on Plan and Settings — ACCEPT** (`docs/reports/phase-10/features/F02-ics-download-ui-gate.md`): QA **PASS**, **0 production defects**, **42/42** acceptance tests (5 files, cap 50), F02 `node --test` **23/23 ×2** (3 files, cap 15) zero `not ok`, Phase 09 **190/190**, Phase 02 **2372/2372**, Phase 06 **142/142**, Phase 07 **184/184**, `tests/f01` **79/79**, `tests/f03`+`tests/f04` **212/212**, root `pnpm test` **172 files / 3013 tests** under `NODE_ENV` unset **and** `production`, `pnpm typecheck` **8** `Done`, install/lint/format/build 0 (389 modules, JS 956.81 kB, CSS 12.01 kB, precache 8 — record only). Shipped: `apps/web/src/calendar/{planIcsExport.ts,downloadIcs.ts,IcsDownloadButton.tsx}` (+ colocated tests), one button on `/plan` (ready state only) and in the new Calendar `<h2>` section on `/settings` (between Export and Import), 8 additive `calendar.*` translation keys, `PlanPage.test.tsx` / `source-scan.test.ts` updates; offline, no network, no new route/nav, no new dependency. **Pins applied (3, exact/additive):** `tests/phase-09/f01-app-foundation/f01-ui-primitives.acceptance.test.tsx:163` (exact group list + `'calendar'`, 16 → 17), `tests/phase-02/f01-record-envelope-and-ulid/f01-workspace-manifest.test.mjs:147` (`rootAllow` + `'ical.js'`, 7 → 8), `tests/phase-04/f07-readme-phase4-refresh/f07-readme-phase4.test.ts:307` (planner barrel **9 → 10**) — **`B-10-02` CLOSED**. **DR-126 rulings:** QA fixture bug (`settings` vs `[settings]`) ACCEPT AS-IS; the 3 unauthorized dirty-worktree guards red ACCEPT AS-IS (not pin breaks — clear on the F02 commit; phase-end pass confirms); phase-04 strict virtual-typecheck probe timeout under concurrency = `B-09-13` class, no test tuned; `calendar.filename` not a translation key (REQ-F02-9 = 8 keys); `/plan` button ready-state-only literal REQ-F02-1 + DR-118; planner barrel bridge = `B-09-09` unchanged; build baseline record only. **Commit AUTHORIZED (`B-10-03`)**: `phase-10: ICS download on Plan and Settings [F02]`, explicit paths only in the F02 gate file, never `git add -A` (`.commandcode/taste/taste.md`, `.openidea/`, `docs/reports/phase-10/time-log.md`, `apps/web/dist` stay out); F01 commit (`B-10-01`) runs first if not yet landed. **Next: commit F02 (`B-10-03`) → the one DR-123 B phase-end pass (`B-10-04`: cross-phase re-pin consolidation, one fresh clone, one full Phase 01–10 regression, phase report + gate) → stop for owner**; the Google/Apple manual `.ics` import stays a pending owner action opened at the Phase 10 gate. **Backlog:** `B-10-02` closed, `B-10-03` (F02 commit) and `B-10-04` (phase-end pass) opened; `B-09-09`, `B-09-13`, `B-09-05`, `B-08-14` and every earlier item unchanged. No code, test, config or git write by PM; nothing merged, no tag, no deploy or secret command. Reports: `docs/reports/phase-10/{plan.md,state.md,time-log.md,features/F01-plan-ics-builder-gate.md,features/F02-ics-download-ui-gate.md}`.
- *(Superseded — Phase 10 F01 gate (2026-12-24), `DR-120 … DR-125`; kept as history.)* **Current phase: 10 — calendar `.ics` download only — `in_progress`, **F01 ACCEPT (rework loop 0, 0 open defects), current feature F02**, `DR-120 … DR-125`.** Branch `phase-10-ics` from `integration` at `e7ad9e7` (Phase 09 owner-approved 2026-12-24; merged; **no milestone tag**). **F01 — RFC 5545 `.ics` builder in `packages/planner` — ACCEPT** (`docs/reports/phase-10/features/F01-plan-ics-builder-gate.md`): QA **PASS**, **0 production defects**, **49/49** acceptance tests (cap 50), `tests/f01` **79/79 ×2**, F01 `node --test` **23/23 ×2** (3 files, cap 15) zero `not ok`, root `pnpm test` **169 files / 3000 tests** under `NODE_ENV` unset **and** `production`, `pnpm typecheck` **8** `Done`, install/lint/format/build 0 (386 modules, JS 939.16 kB, CSS 11.98 kB, precache 8). Shipped: `packages/planner/src/ics.ts` (`buildPlanIcs`: one `VEVENT` per planned session, stable UID `<session.id>@coach-app.local`, one `VTIMEZONE` from `Intl.DateTimeFormat`/`Date.UTC`, two `VALARM`s `-PT12H`/`-PT1H` on every long run, `DESCRIPTION` week/phase/distance + target paces, CRLF + 75-octet folding + TEXT escaping, fail-closed `RangeError` guards), `ics.test.ts`, barrel runtime surface **9 → 10** (`index.ts`/`index.test.ts`), planner `src` flat **19** files, root `devDependencies` `ical.js` `^2.2.1` (resolved **2.2.1**, test-only, no production import; DR-121 E fallback not triggered) + lockfile root importer. **DR-125 B — two out-of-scope QA pins AUTHORIZED, QA-only, exact/additive (`B-10-02`, must close before the Phase 10 gate; apply in F02 QA or the phase-end pass):** `tests/phase-02/f01-record-envelope-and-ulid/f01-workspace-manifest.test.mjs:146` (`rootAllow` + `'ical.js'`; also turns `tests/phase-04/f01-…/f01-guard-bite.test.ts` baseline green) and `tests/phase-04/f07-readme-phase4-refresh/f07-readme-phase4.test.ts:307` (planner barrel **9 → 10**) — a PM enumeration gap in DR-123 C, not a QA overreach; `tests/phase-02/**` and `tests/f07/**` otherwise untouched. **DR-125 C — readings ACCEPT AS-IS (owner-overridable):** DESCRIPTION line 1 distance = `session.plannedDistanceM` (strength `0.0 km`); `null`-pace target renders `<label>: no target pace`; Appendix D strength names duplicated as frozen data in `ics.ts`; multi-transition `VTIMEZONE` uses yearly `RRULE`s; truncation before escaping. **Commit AUTHORIZED (`B-10-01`)**: `phase-10: plan ICS builder [F01]`, explicit paths only in the F01 gate file, never `git add -A` (`.commandcode/taste/taste.md`, `.openidea/`, `apps/web/.vite/` stay out; the `B-10-02` pins are not in it). **Next: F02** `features/F02-ics-download-ui.md` (download button on Plan + new Calendar section of Settings) → QA verify + the two DR-125 pins → PM gate F02 → the one phase-end pass (DR-123 B: cross-phase re-pin consolidation, one fresh clone, one full Phase 01–10 regression, phase report + gate) → stop for owner; the Google/Apple manual `.ics` import stays a pending owner action opened at the Phase 10 gate. **Backlog:** `B-10-01` closed on the gate commit, `B-10-02` open; `B-09-09`, `B-09-13`, `B-09-05`, `B-08-14` and every earlier item unchanged. No code, test, config or git write by PM; nothing merged, no tag, no deploy or secret command. Reports: `docs/reports/phase-10/{plan.md,state.md,time-log.md,features/F01-plan-ics-builder-gate.md}`.
- *(Superseded — Phase 10 PM plan (2026-12-24), `DR-120 … DR-124`; kept as history.)* **Phase 10 — calendar `.ics` download only — `in_progress`, PM plan written, `DR-120 … DR-124`.** Branch `phase-10-ics` from `integration` at `e7ad9e7` (Phase 09 owner-approved 2026-12-24: `docs/reports/phase-09/OWNER_APPROVED.md` — "Approved. Continue to next phase. Keep fast execution rules and strict time logging.", authorized phase 10; merged into `integration`; **no milestone tag**). **Scope: build plan Phase 10 option 2 only** — a pure RFC 5545 `.ics` builder in `packages/planner` (`buildPlanIcs`: whole plan, one `VEVENT` per planned session incl. strength, **stable UID** `<session.id>@coach-app.local`, one `VTIMEZONE` for the user's IANA zone from `Intl.DateTimeFormat`/`Date.UTC` (no tz library), **two `VALARM`s `-PT12H` and `-PT1H` on every long run**, `DESCRIPTION` with week/phase/distance + target paces, default times from `UserSettings.defaultSessionTimes` (defaults 05:30/05:00/18:00), CRLF + 75-octet folding + TEXT escaping, fail-closed `RangeError` guards) and one download button in `apps/web` on **Plan** (ready view) and in a new **Calendar** section of **Settings** (Blob + object URL, local data only). **No Google permission/OAuth/scope/sync** (M2 Phase 14), no network, no new route/nav, no new runtime dependency, no Playwright (DR-109), no README refresh (`B-08-14` unchanged). **Two cards, sequential F01 → F02**, rework budget 3, QA authoring in parallel: **F01** `features/F01-plan-ics-builder.md` (current), **F02** `features/F02-ics-download-ui.md`. **Dependencies (DR-121):** no runtime dependency; **`ical.js` (MPL-2.0) root devDependency, test-only** for the QA parser assertions; if the registry is unreachable QA stops and PM records the fallback at the gate (not pre-authorized). **Pre-authorized pins (DR-123 C):** `tests/f01/lib.mjs` + `tests/f01/workspace-contract.test.mjs` (root dev allowlist + `ical.js`; planner `src` 17 → 19; runtime surface 9 → 10), the three `tests/phase-04/f01-planner-skeleton-and-workspace-links/*` pins + the DR-55 blanket over `tests/phase-04/f02…f06-*/**`, `tests/phase-09/f01-app-foundation/f01-workspace-deps-pins.test.mjs` (only if it enumerates root devDependencies), the `/plan` + `/settings` page/source pins from Phase 03–09 (named in DR-123 C). Not pre-authorized: `tests/f07/**`, `tests/f02/**`, `tests/phase-02/**`, `tests/phase-03/**`, `packages/**` guards, any no-network/no-AI/privacy assertion. **Acceptance note:** "importing the `.ics` into Google and Apple Calendar shows correct local times" is an **owner manual check** at the phase review (pending owner action to be opened at the gate). **Backlog:** no new item (DR-124); `B-09-09`, `B-09-13`, `B-09-05`, `B-08-14` and the rest unchanged. **Next: F01 build + QA authoring in parallel → QA verify → PM gate → F02.** No code, test, config or git write by PM; nothing merged, no tag, no deploy or secret command. Reports: `docs/reports/phase-10/plan.md`, `state.md`, `features/F01-plan-ics-builder.md`, `features/F02-ics-download-ui.md`.
- **Phase 09 — COMPLETE, owner-approved 2026-12-24 (`docs/reports/phase-09/OWNER_APPROVED.md`: "Approved. Continue to next phase. Keep fast execution rules and strict time logging.", authorized phase 10; `OA-12` discharged by that owner report per DR-52 B; branch `phase-09-ui` merged into `integration` at `e7ad9e7`; no milestone tag), `DR-119`.** Branch `phase-09-ui` at HEAD **`e67f8ce`** (`phase-09: phase 6 plan-page acceptance re-pin and phase regression [gate]` = the DR-118 one-file re-pin + the regression report); features `b45c93f` F01 · `dc6cd4e` F02 · `c4aa16e` F03 · `99fb5af` F04; range `d3e02e3..e67f8ce` = **207 files, +37 688 / −796**; gate commit 4 files, `+503 / −27`. **4/4 features ACCEPT at rework loop 0** (phase rework budget unspent; **0 blocker / 0 major / 0 minor open**); not blocked; no escalation open. **QA full Phase 01–09 regression PASS** (`docs/reports/phase-09/phase-regression-report.md`): **0 product defects**; one deterministic stale Phase 06 `/plan` acceptance pin `D-09-R-01` ruled a **PM enumeration gap** and **CLOSED** by the DR-118 QA-only exact/stricter one-file re-pin (phase-06 runner **27 files / 142 tests**, exit 0; committed at `e67f8ce`). Numbers (one fresh clone outside the repo at `99fb5af`, `git status --porcelain` 0 lines before the first command and after all runs): install / lint / format / `test:e2e` / `wrangler deploy --dry-run` 0, **`pnpm typecheck` 8 `Done`**, `pnpm test` **168 files / 2964 tests** under `NODE_ENV` unset, `development`, `test` and `production` (the first production run hit the known `SettingsPage` flake only — isolated **3 × 26/26**, rerun **168 / 2964**; `B-09-13`, no test tuned), `pnpm build` 0 (385 modules; precache **8 entries / 1283.41 KiB**), **1403 / 1403 `node --test` assertions with zero `not ok`** (`tests/f01…f07` **533** = 79/38/83/129/92/56/56 + `tests/phase-02…08` **805** = 271/207/148/57/62/60 + `tests/phase-09` **65**), isolated runners phase-02 **47 / 2372** · phase-03 **44 / 742** · phase-04 **48 / 1100** · phase-05 **29 / 553** · phase-06 **27 / 142** (after the re-pin) · phase-07 **31 / 184** · phase-08 **35 / 164** · phase-09 **29 / 190**. **All Phase 9 ACs PASS** (`AC-F01-1…12`, `AC-F02-1…13`, `AC-F03-1…11`, `AC-F04-1…12`): onboarding wizard 1-6 + Fitness + demo profile; Home / Advice + engine integration; Plan / Activity / Strength / Trends + 7E displays; 375 px / 44 px / a11y / keyboard / dark-light / offline; **no AI / Coach tab / AI call / gateway URL**; no external dependency beyond the three workspace links. Perf **165.0 ms** median full run / **85.3 ms** isolated, **1316 DOM nodes**, jsdom, budget ≤ 1000 ms — **test environment only** (`B-09-02`). **CLOSED:** `B-09-14`, `B-09-06` / `B-09-08` / `B-09-10` / `B-09-12` (commits landed + clone ancestry), `B-09-07`, `B-07-07`. **Open, non-blocking:** `B-09-01` (TanStack Query absent — owner at `OA-12`), `B-09-02` (perf jsdom only — Phase 11 hardening), `B-09-03` (onboarding reload / real layout engine — bound to `B-09-05`), `B-09-04` (no dark/light toggle — owner at `OA-12`), `B-09-05` (Playwright milestone — owner decision; owns `B-06-11` + `B-07-02`), `B-09-09` (`@coach/planner` `exports` gap — later manifest card), `B-09-11` (metric-only distances — later units card), `B-09-13` (`SettingsPage` flake — later QA test-stability card); carried `B-02-05` (AI half), `B-08-06`, `B-08-09`, `B-08-14`. Reports `docs/reports/phase-09/phase-report.md` + `phase-gate.md`, state `docs/reports/phase-09/state.md` (`awaiting_owner`), decisions **DR-107 … DR-119**. **Time: Step 7 cap 10 h not certifiable** — measured wall span `2026-12-23T18:36:57` → closeout `2026-12-24T14:05:27` (+07:00) = **19 h 28 min 30 s**, containing an unattended overnight gap of **15 h 51 min 59 s**; logged rows `18:36:57` → `13:23:32` = 18 h 46 min 35 s; active time not certifiable (durations on 2 of 7 rows: PM plan 10 min 13 s, F02 gate ~30 min; dev/QA rows wall spans only; 3 rows carry `~`; QA phase-end tail unlogged). **Next action: STOP — owner review of Phase 09** (`OA-12`); only the owner writes `docs/reports/phase-09/OWNER_APPROVED.md` (`Authorized next phase: 10`). **No `OWNER_APPROVED.md`, nothing merged, no tag, no deploy or secret command; PM made no code, test, config or git write.**
- *(Superseded — Phase 09 DR-118 block; kept as history.)* **Current phase: 09 — onboarding + dashboard UI + 7E review displays (no AI) — `in_progress`, **F01–F04 all four features ACCEPT; phase-end regression FAIL on one stale Phase 06 pin (`D-09-R-01`) — QA-only exact/stricter update authorized (DR-118), next = QA rerun phase-06 27/142 + regression report update, then PM phase report/gate**; not blocked, no escalation open.** **DR-118 (2026-12-24):** QA's full Phase 01–09 regression at `99fb5af` (`B-09-14`) is **FAIL** on **1 deterministic test only** — `tests/phase-06/f03-import-ui/f03-plan-page.acceptance.test.tsx:52` expects **3 `<p>`** (old `/plan` "later phase" placeholder + panel hint + `MatchSummary` empty state) while the delivered Phase 09 F04 `PlanPage` renders **2 `<p>`** (`LoadingLine` `p[role="status"]` + ImportPanel hint); phase-06 runner **26/27 files, 141/142 tests**; **0 production defects**, 1403/1403 `node --test` assertions zero `not ok`, Phase 09 Vitest **190/190**, Phase 09 node **65/65**, root **168 files / 2964 tests**, install/lint/typecheck (8 `Done`)/format/build/e2e/wrangler dry-run 0, AC-F01-1…12 / AC-F02-1…13 / AC-F03-1…11 / AC-F04-1…12 all PASS. **Ruling:** un-re-pinned point-in-time Phase 06 pin invalidated by the F04 `PlanPage` replacement, not in F04's 15-pin list — **PM enumeration gap recorded**, DR-111 C read as the class of pin; **no production defect, no rework (loop 0)**, F01–F04 ACCEPT stand. **Authorization:** QA-only, exact/stricter, **one file only** (`tests/phase-06/f03-import-ui/f03-plan-page.acceptance.test.tsx`, stale arms `:43–55`) — keep the still-true shell pins (one `h1` `Plan`, 0 `<a>`, 0 `<main>`, bare mount without ambient provider, file input + `Activity file` label, single `Enter a run manually` button), replace the 3-`<p>` placeholder shape with the delivered 2-`<p>` idle shape (`p[role="status"]` + `/FIT, GPX or TCX/` hint) + `Import an activity` `<h2>` + placeholder strings absent, and **positively pin real Plan content** in the ready state with a stored plan (`PlanView` weeks/dates/titles/targets/status words, no-plan `plan.empty`, `role="alert"` + Retry where deterministic) — no regex broadened, no `skip`/`todo`/`only`, no other test/production/config file; report before → after per assertion. QA reruns the isolated phase-06 runner to **27/142** and updates `docs/reports/phase-09/phase-regression-report.md` (`D-09-R-01` CLOSED, verdict PASS). **`B-09-14`** stays open; the `B-09-06`/`B-09-08`/`B-09-10`/`B-09-12` backlog status drift corrected at this edit. No code, test, config or git write by PM; nothing merged, no tag, `OA-12` still open. **Next: QA applies DR-118 → PM phase report + gate → owner review (`OA-12`).**
- *(Superseded — Phase 09 F04 gate ACCEPT, DR-117; kept as history.)* **Current phase: 09 — onboarding + dashboard UI + 7E review displays (no AI) — `in_progress`, **F01–F04 all four features ACCEPT (DR-114, DR-115, DR-116, DR-117); next = DR-111 B phase-end pass (`B-09-14`)**; not blocked, no escalation open.** **F04 gate ACCEPT (rework loop 0)** — `docs/reports/phase-09/features/F04-plan-activity-trends-7e-gate.md` (**DR-117**): QA **PASS**, **0 production defects**, 0 open; **AC-F04-1…12 all PASS** (Plan weeks + status words + inline session detail, `ImportPanel` still on `/plan`; Activity detail summary/laps/pace+HR charts, note editor bounded through the adapter, not-found, error + Retry; Strength log templates A/B/C linking to the existing `StrengthSessionScreen`, no second form; Trends volume vs plan, long-run, derived easy pace, VDOT history, readiness card; 7E Trends felt/RPE chart, pain map grouped by area+side with per-area timeline, 6-week challenge frequency, per-exercise progress, readiness history; 7E markers on Plan/Activity, no review → no markers; Sunday weekly review card — Sunday + no live review for the ISO week, valid save, Dismiss writes nothing; charts title + text summary + non-colour-only, empty/single-point/2-year; loading/error/empty states, malformed rows skipped honestly, no console/network beyond `/api/health`; 375 px / 44 px / keyboard / one `h1` / one `<main>` / all text translated / free text as text). Every first-run red was **QA-owned** (helper null `aria-label`, adjacent-element text regexes, oracle reading visible text instead of the plotted series, Dismiss selector, pre-F04 pins) — fixed with no assertion weakened, **no production code changed**. Evidence: F04 Vitest **44/44** (9 files, cap 50) ×2, F04 `node --test` pins **18/18 ×2** (2 files, cap 15), full Phase 09 QA **190/190** (29 files), Phase 09 node pins **65/65**, root `tests/f0N` guards **533/533**, Phase 02–08 guards **805/805**; root install --frozen-lockfile / lint / `format:check` / build 0, typecheck **8** `Done`, `pnpm test` **168 files / 2964 tests** under `NODE_ENV` unset **and** `production` (web 80/906); build 385 modules, precache 8 entries / **1283.41 KiB** (was 1225.18 — record only). **Rule notes:** perf claim is **test-environment only** (QA jsdom median **225.5 ms**, runs 680.2/225.5/119.2; second run 197.0; **1316 DOM nodes**; dev 114.7 ms / 1752; budget ≤ 1000 PASS; real-device stays **`B-09-02`**); **Trends presentation** (SVG series + text summary, not a per-value table) recorded as an owner-overridable choice for **`OA-12`**; **pre-existing `SettingsPage` timing flake** → **`B-09-13`** (non-blocking, QA test-stability later card; standalone 3/3 pass, rerun 2964/2964); `weeklyReviewDue` = Sunday + no live review for the ISO week, `weekNo` = ISO week number 1–53, Dismiss in-memory, dev assumptions 1–8 accepted as recorded. **15 QA-owned pin re-pins** (exact/stricter; **7 outside DR-111 C's named list** — PM enumeration gap recorded, **DR-111 C read as the class of pin**, audited at the DR-111 B phase-end pass). **F04 commit AUTHORIZED → `B-09-12`** (`phase-09: plan, activity detail, strength log, trends and 7E review displays [F04]`, explicit paths only, never `git add -A`); F01 (`B-09-06`, `b45c93f`), F02 (`B-09-08`, `dc6cd4e`) and F03 (`B-09-10`, `c4aa16e`) have landed. **`B-09-11`** unchanged (F04 makes no units claim). **Next: Phase 09 phase-end pass (DR-111 B → `B-09-14`)** — one cross-phase guard re-pin pass, one fresh clone outside the repo, one full Phase 01–09 regression → PM phase report + gate, stop for owner review (`OA-12`). Open, non-blocking: `B-09-01`…`B-09-05` (`B-09-03` stays with `B-09-05`), `B-09-09`, `B-09-11`, `B-09-13`, `B-02-05` (AI half), `B-08-06`, `B-08-09`, `B-08-14`. No REQ/AC/interface/cap/threshold moved. No code, test, config or git write by PM; nothing merged, no tag, no `OWNER_APPROVED.md`.
- *(Superseded by the Phase 09 F04 block above; kept as history.)* **Current phase: 09 — onboarding + dashboard UI + 7E review displays (no AI) — `in_progress`, **F03 of four ACCEPT; current feature F04**; not blocked, no escalation open.** **F03 gate ACCEPT (rework loop 0)** — `docs/reports/phase-09/features/F03-dashboard-home-advice-gate.md` (**DR-116**): QA **PASS**, **0 production defects**, 0 open; **2 QA-owned test-code defects fixed** (reload-Undo plan selection; null `aria-label` in the QA DOM helper — no assertion deleted, narrowed or weakened); **AC-F03-1…11 all PASS** (exact `EvaluateContext` from local records only, `now`/timezone from `AppServices`; `runEngine` persists advice + proposed adjustments with `source: 'engine'` and rule ids, reruns deduped, throwing/malformed `evaluate` writes nothing; Accept through `applyAdjustment` writes a new plan version + `accepted` + `appliedAt`, violations leave the plan untouched and show every code; Reject writes no plan; Undo restores the previous plan byte-equal and returns `proposed` (same session and after reload); Home today session with every target pace, empty states, last activity + link; Home advice cards (max 5) + proposed adjustments with severity text, message, `why`, reason, diff rows, Accept/Reject, empty states; Advice tab newest-first, rule id + registry `why`, unknown `ruleId` renders without a crash, Accept/Reject/Undo + diff; `ai_coach` false, no AI surface, no `source: 'ai'`, no network beyond `/api/health`, no gateway URL; loading/error/empty states, all text from `translation.ts`, 375 px / 44 px / keyboard / non-color-only; Accept disabled with a text reason when `validateAdjustment` rejects; one `h1`, health probe, Phase 7 pending-review card intact). Evidence: F03 Vitest **47/47** (6 files, cap 50) ×2 + F03 `node --test` pins **17/17 ×2** (2 files, cap 15); F01 re-pin **50/50 ×2**, F01 pins 19/19 ×2, Phase 09 QA **146/146**, affected guards **762/762** + remaining **587/587**; root install --frozen-lockfile / lint / `format:check` / build 0, typecheck **8** `Done`, `pnpm test` **158 files / 2916 tests** under `NODE_ENV` unset **and** `production`; build 375 modules, precache 8 entries / **1225.18 KiB** (was 1113.55 — record only). **Rule notes: malformed stored rows incl. a bad `plans` row are IGNORED per DR-110 B** (the error line with Retry is for `evaluate` throwing/malformed result and adapter failures; a screen with no valid plan shows its honest empty state); the **unknown adjustment `type` seed is a malformed-row fixture** (ignored; engine cannot emit an unknown type; unknown `ruleId` renders message without `why`, unknown type label falls back raw). `existingAdjustments` = accepted only, dedup `date` = local date of `createdAt`, `recentAdvice` cap 50 / `key: null`, `templateForPlan` → `null`, Home dashboard injection keeps bare-Home pins green, metric-only distances accepted as-is (**`B-09-11`**). **10 QA-owned pin re-pins** (exact/stricter; 6 outside DR-111 C's named list — PM enumeration gap recorded, **DR-111 C read as the class of pin**, audited at the DR-111 B phase-end pass). **F03 commit AUTHORIZED → `B-09-10`** (`phase-09: home dashboard, advice tab, engine integration [F03]`, explicit paths only, never `git add -A`); F01 (`B-09-06`) and F02 (`B-09-08`) commits run first if not landed. **Next: F04 — Plan, Activity detail, Strength log, Trends + 7E displays, Sunday weekly review card** (`features/F04-plan-activity-trends-7e.md`) while QA authors `tests/phase-09/f04-*/**` in parallel; QA verifies, PM gates F04. Open, non-blocking: `B-09-01`…`B-09-05` (`B-09-03` stays with `B-09-05`), `B-09-09`, `B-09-11`, `B-02-05` (AI half), `B-08-06`, `B-08-09`, `B-08-14`. DR-113 measured at F04. No REQ/AC/interface/cap/threshold moved. No code, test, config or git write by PM; nothing merged, no tag, no `OWNER_APPROVED.md`.
- *(Superseded by the Phase 09 F03 block above; kept as history.)* **Current phase: 09 — onboarding + dashboard UI + 7E review displays (no AI) — `in_progress`, **F02 of four ACCEPT; current feature F03**; not blocked, no escalation open; PM plan written (2026-12-23).** **F02 gate ACCEPT (rework loop 0)** — `docs/reports/phase-09/features/F02-onboarding-and-fitness-gate.md` (**DR-115**): QA **PASS**, **0 production defects**, 0 open; **AC-F02-1…13 all PASS** (6-step wizard in order, text step indicator, Back/Next, remount resume; steps 1-3 `goalSchema`/`fitnessProfileSchema` → `profile`, blank required fields, `runsPerWeek` derived; step 4 read-only feasibility equal to the `feasibility()` oracle; step 5 built-in `marathon-2day-v1` via the byte-identical in-root copy + `parseTemplate`, JSON upload with 1 MB pre-read limit and every `TemplateIssue`, hostile/invalid writes nothing; step 6 calendar + week list equal `generatePlan()`, one `plans` record, deterministic; steps 7-9 absent with the single static note, no AI control/URL/network; labelled Appendix A demo profile; Fitness edit/save + re-baseline preview equal to `rebaselinePlan` + `diffPlans`, Apply writes one version, Cancel nothing, race date unmoved; no package calculation re-implemented, no `Date.now()`/`Math.random()`/bare `new Date()`; malformed rows ignored, XSS as text; ≤ 60 interactions pinned). Evidence: F02 Vitest **49/49** (9 files, cap 50) ×2 + F02 `node --test` pins **11/11 ×2** (1 file); F01 re-pin **50/50 ×2**, F01 pins 19/19 ×2, affected phase/root guards **510/510** (30 files); root install --frozen-lockfile / lint / format:check / build 0, typecheck **8** `Done`, `pnpm test` **150 files / 2839 tests** under `NODE_ENV` unset **and** `production`, build 329 modules, precache 8 entries / **1113.55 KiB** (was 994.20 — record only, no byte pin). **Rule note: `@coach/planner` has no `exports` map** — F02 imports the planner barrel through a relative bridge + one type-only `@coach/planner` under `@ts-expect-error`; **no test fails**, no manifest change, ruled **ACCEPT AS-IS → `B-09-09`** (owner: a later `packages/planner` manifest card), **PM card gap recorded**; `@coach/coach-engine` declares `exports` so F03 needs no bridge. **9 QA-owned pin re-pins** (exact/stricter; 4 sit outside DR-111 C's named list — PM enumeration gap recorded, **DR-111 C read as the class of pin**, audited at the DR-111 B phase-end pass). QA's `f02-fixtures.ts` jsdom fix (canonical template `?raw`) and the `format:check` closure are QA-owned, no assertion changed. **F02 commit AUTHORIZED → `B-09-08`** (`phase-09: onboarding wizard, fitness screen, demo profile [F02]`, explicit paths only, never `git add -A`); F01 commit (`B-09-06`) runs first if not landed. **Next: F03 — Home + Advice tab + engine integration** (`features/F03-dashboard-home-advice.md`) while QA authors `tests/phase-09/f03-dashboard-home-advice/**` in parallel; QA verifies, PM gates F03. Open, non-blocking: `B-09-01`…`B-09-05` (`B-09-03` stays with `B-09-05`), `B-09-09`, `B-02-05` (AI half), `B-08-06`, `B-08-09`, `B-08-14`. DR-113 measured at F04. No REQ/AC/interface/cap/threshold moved. No code, test, config or git write by PM; nothing merged, no tag, no `OWNER_APPROVED.md`.
- *(Superseded by the Phase 09 F02 block above; kept as history.)* - **Current phase: 09 — onboarding + dashboard UI + 7E review displays (no AI) — `in_progress`, F01 of four ACCEPT; current feature F02; not blocked, no escalation open; PM plan written (2026-12-23).** **F01 gate ACCEPT (rework loop 0)** — `docs/reports/phase-09/features/F01-app-foundation-gate.md` (**DR-114**): QA **PASS**, **0 defects**, **0 adaptations**; **AC-F01-1…12 all PASS** (three `workspace:*` links, no external package, lockfile `apps/web` importer only; `AppServices` provider/hook/factory/lazy singleton; `useResource` cancellation-safe, no console output; 11 routes + 7-link nav in order, `min-h-11`, one `h1` in one `<main>`, `aria-current` only on match; honest stubs incl. unknown `/activity/:id`; `FLAGS.ai_coach = false` frozen, no AI tab/route/setting/gateway URL, single fetch site `/api/health`; real Settings screen — export, import counts, two-step per-record delete-all, units, timezone, static AI line; primitives + `ChartFrame` + formatters + one `translation.ts`; `dark:` classes with no toggle/stored preference; no `Date.now()`/`Math.random()`; barrel-only `@coach/*` imports). Evidence: F01 Vitest **50/50** (5 files, cap 50) + F01 `node --test` pins **19/19 ×2** (2 files); root `install --frozen-lockfile` 0, `lint` 0, `typecheck` **8** `Done`, `pnpm test` **150 files / 2839 tests** under `NODE_ENV` unset **and** `production`, `format:check` 0, `build` 0 (287 modules; precache 8 entries / **994.20 KiB**, was 973.70 — record only, no byte pin). **`B-07-07` CLOSED** (`HomePage` resolves the review services in an effect; one `h1` + health probe + pending card intact). Notes ruled **as-is** (import dry-run = validated import summary counts; delete-all skips already-soft-deleted rows; the timezone IANA probe discharges the Phase 9 half of `B-02-05`; `LoadDemoProfileStub` stays in DEV until F02; browser timezone fallback). **26 `tests/**` pin files are re-pinned in the working tree (uncommitted, `+706 / −156`)** — QA's "no adaptations" means they were already current and measured green; the dev report's "no `tests/**` file is modified" is wrong (doc-only, `B-09-07` closed) and **twelve of the 26 sit outside DR-111 C's named list (PM omission recorded; read as the class of pin — route/nav/placeholder copy, `apps/web` dependency allowlist/lockfile importer, `apps/web/src` inventory — exact/stricter only, audited at the DR-111 B phase-end pass)**. New `B-09-06` = F01 commit authorization (F01 uncommitted at gate time; explicit paths only incl. the 26 pin files, never `git add -A`, keeping `.commandcode/taste/taste.md`, `.openidea/` and `phase-09/time-log.md` out). DR-113 (2-year render ≤ 1000 ms in jsdom) is measured at **F04**. No code, test, config or git write by PM; no `OWNER_APPROVED.md`, nothing merged, no tag, no deploy or secret command. Reports: `features/F01-app-foundation{-dev-report,-test-report,-gate}.md`. **Next: F02 — onboarding wizard 1-6 + Fitness screen + labelled demo profile.** **Phase 08 owner-approved 2026-12-23** (`docs/reports/phase-08/OWNER_APPROVED.md`: "Approved. Continue to next phase. Keep fast execution rules and time logging.", `Authorized next phase: 09`; merge `phase-08-engine` → `integration` at `d3e02e3`; no milestone tag). `OA-11` discharged by that owner report (DR-52 B standing rule). Branch `phase-09-ui` from `integration` at `d3e02e3`. Plan `docs/reports/phase-09/plan.md`, state `docs/reports/phase-09/state.md`, cards `features/F01-app-foundation.md`, `features/F02-onboarding-and-fitness.md`, `features/F03-dashboard-home-advice.md`, `features/F04-plan-activity-trends-7e.md`; decisions **DR-107 … DR-113**. **Four cards, sequential F01 → F02 → F03 → F04**, `apps/web` only: F01 app foundation (3 internal workspace links `@coach/fitness`/`@coach/planner`/`@coach/coach-engine`, `AppServices` seam + `useResource` hook, route tree + 7-item nav, UI primitives/translation, `FLAGS.ai_coach = false`, real Settings screen, `HomePage` render-body fix `B-07-07`); F02 onboarding wizard 1-6 + Fitness screen + labelled Appendix A demo profile; F03 Home + Advice tab + engine integration (`evaluate` → advice/adjustment records, Accept/Reject/Undo with diff); F04 Plan, Activity detail, Strength log, Trends + 7E displays + Sunday weekly review card. **Decisions of note:** no new external dependency (no TanStack Query, no chart library — DR-108), **no Playwright** (jsdom integration smoke tests; root `test:e2e` placeholder and `tests/f07` untouched — DR-109; `B-06-11`/`B-07-02` re-owned to `B-09-05`), no new storage collection (`profile` holds the `Goal` too — DR-110), QA pins pre-authorized exactly/stricter (route/nav/placeholder pins + apps/web dependency allowlist — DR-111), 2-year render measured in jsdom and reported honestly (DR-113). **Owner action `OA-12`** opened (accept or override DR-107 … DR-113 at the phase review). No code, test, config or git write by PM; no `OWNER_APPROVED.md`, nothing merged, no tag, no deploy or secret command. Reports: F01 dev/test/gate written (see above); decisions now **DR-107 … DR-114**.
- *(Superseded by the Phase 09 block above; kept as history.)* - **Current phase: 08 — rule engine R01-R14 + adjustment pipeline + 7D review rules R15-R22 — COMPLETE,
  **`awaiting_owner`** (owner gate **REQUIRED**; **`OA-11`**), `DR-106`.** Branch `phase-08-engine` at
  HEAD **`e1cc151`** (`phase-08: guard allowlist consolidation and phase regression report [gate]` =
  the QA re-pin diff + the regression report); features `51dc69d` F01 · `d6c8c29` F02 · `89f9de7` F03 ·
  `2166311` F04; range `4fdb887..2166311` = **157 files, +30 414 / −108**, plus the gate commit
  (`3 files, +283 / −17`). **4/4 features ACCEPT** — F01, F03, F04 at rework loop 0, **F02 at rework
  loop 1** (the single budgeted rework, spent and closed: `D-08-F02-1`/`D-08-F02-2` closed inside
  `rule-helpers.ts`, 5 red QA tests flipped PASS unedited); **0 blocker / 0 major / 0 minor open**; not
  blocked; no escalation open. **QA full Phase 01–08 regression PASS WITH NOTES**
  (`docs/reports/phase-08/phase-regression-report.md`): **0 product defects**; one non-blocking note
  **`D-08-R-01`** (pre-existing phase-02 `f10-merge-property` 10,000-case test exceeds Vitest's 5000 ms
  default on a loaded host — 4 of 6 isolated re-runs green 47/2372, the test finishes in **980 ms**
  alone; **no test, config or assertion changed**). **One** guard re-pin consolidation (2 test files,
  `+22 / −17`, exact/stricter: `tests/f01/lib.mjs` `DR14_PACKAGE_DEPS` gains the two-name `coach-engine`
  entry, local `COACH_ENGINE_DEPS`/`PACKAGE_DEPENDENCY_ALLOWLIST` deleted, allowed sets identical,
  `tests/f01` **79/79** before and after — `B-08-02` closed) is **committed at `e1cc151`** (`B-08-13`
  opened and closed), so the branch HEAD is the state the regression measured green. Numbers (working
  tree and **one fresh clone** outside the repo at `2166311`, `git status --porcelain` 0 lines before
  the first command; `tests/f01/clean-clone.test.mjs` green): install / lint / format / `test:e2e` 0,
  `typecheck` **8** `Done`, `pnpm test` **143 files / 2769 tests in all four `NODE_ENV` values**,
  `build` 0 (precache 8 / **973.70 KiB**), guards `tests/f01…f07` **516** (79/38/76/122/89/56/56) +
  `tests/phase-02…08` **805** (271/207/148/57/62/60) = **1321 `node --test` assertions, zero `not ok`**,
  isolated runners phase-02 **2372** (note above) / phase-03 **742** / phase-04 **1100** / phase-05
  **553** / phase-06 **142** / phase-07 **184** / phase-08 **164** (35 files: F01 50, F02 48, F03 49,
  F04 17). **All 8 Phase 8 acceptance rows PASS** (R01–R14; adjustment pipeline + guardrails; R15–R22
  + readiness §6.1; `evaluate` + 22-entry registry + 9-name barrel; 10,000-case seeded property suite;
  no strength increase in `peak`/`taper`/red/pain; no AI, no UI, no network, no new dependency —
  workspace links only; barrel purity + source pins). **CLOSED:** `B-08-13`, `B-08-12`, `B-08-02`,
  `B-08-01` / `B-08-08` / `B-08-10` / `B-08-11` (commits landed + clone halves), `B-08-03` / `B-08-04` /
  `B-08-05` / `B-08-07` re-verified. **Open, non-blocking:** `B-08-06` (`ENGINE_CONFIG` threshold gap),
  `B-08-09` (`LOWER_BODY_EXERCISE_PATTERN`) — owner a later F01/PM config pass — and **`B-08-14`** (new:
  `README.md` stale — still says "no UI flow, local database, activity import, rule engine evaluation …
  ships yet" and "no rules or `evaluate` yet"; owner a later README refresh card). Carried Phase 01–07
  items stay open; no earlier item reopens. Reports `docs/reports/phase-08/phase-report.md` +
  `phase-gate.md`, state `docs/reports/phase-08/state.md` (`awaiting_owner`), decisions **DR-95 …
  DR-106**. Time: measured wall span `2026-12-23 12:29:59` → closeout `2026-12-23 16:52:35` (+07:00) =
  **4 h 22 min 36 s**, same day, no overnight gap (11 h combined Phase 08 + Phase 10 cap not exceeded);
  logged rows `12:29:59` → `16:23:30` = 3 h 53 min 31 s; **active time not certifiable** (PM rows
  27 min 36 s from ISO stamps; dev/QA rows wall spans only; 3 rows still `~`; QA phase-end tail
  unlogged). **Next action: STOP — owner review of Phase 08** (`OA-11`); only the owner writes
  `docs/reports/phase-08/OWNER_APPROVED.md` (`Authorized next phase: 09`). **No `OWNER_APPROVED.md`,
  nothing merged, no tag, no deploy or secret command; PM made no code, test, config or git write.**
- *(Superseded — Phase 08 F04 gate, DR-105; kept as history.)* **Current phase: 08 — rule engine R01-R14 + adjustment pipeline + 7D review rules R15-R22 — `in_progress`,
  **F01, F02, F03 and F04 of four ACCEPT (all features); next = DR-98 phase-end pass**, not blocked, no
  escalation open.** Branch `phase-08-engine`. **F04 gate ACCEPT (rework loop 0)** —
  `docs/reports/phase-08/features/F04-evaluate-property-integration-gate.md` (**DR-105**): QA **PASS**,
  **0 blocker / 0 major / 0 minor**, **AC-F04-1…9 all PASS**; `RULES` (frozen 22 entries, `R01…R22` order),
  `evaluate` (exactly `{advice, adjustments}`, id-ordered, deterministic, pure, non-mutating, fail-closed
  `RangeError`; rule drafts returned unchanged per REQ-F04-3) and the final **9**-name barrel; **10,000-case**
  seeded property suite (guardrails, strength floor in `peak`/`taper`/red/pain, 12-step sequences with undo,
  determinism, non-mutation); F04 acceptance **3 files / 17 tests ×2** (cap 50) + **1** guard file 10/10 ×2;
  phase-08 runner **35 files / 164 tests** (F01 50, F02 48, F03 49, F04 17); F04 pins 10/10, F01 pins
  **11/11 ×2**, F02 pins **22/22 ×2**, F03 pins **17/17 ×2**, `workspace-contract` **59/59 ×2**
  (barrel 7 → 9, flat `src` 13 → 15, `src/rules` 48 → 50, `./rules` arm tightened; exact/stricter, nothing
  weakened); coach-engine colocated **32 files / 163 tests** (was 156); root `install --frozen-lockfile` /
  `lint` / `format:check` 0, `typecheck` **8** `Done`, `pnpm test` **143 files / 2769 tests** ×2 `NODE_ENV`,
  `build` 0 (precache 8 / 973.70 KiB). Scope held: `src` **15** flat + **50** `src/rules`; dev wrote only F04
  Allowed Files; QA wrote only `tests/phase-08/f04-evaluate-integration/**` (7 files), the four
  pre-authorized guard pins and its report. Rulings: **`B-08-04` CLOSED** (`repeat_week` copies keep the DR-100 A
  pace/intensity exemption in the property suite while every other guardrail stays asserted; no copied
  target faster than the allowance shown); `B-08-06`/`B-08-09` unchanged
  (later config pass); `tests/f01/clean-clone.test.mjs` not run, no mutation testing — the fresh clone and
  the full Phase 01–08 regression ride on the DR-98 **one** phase-end pass. **F04 commit AUTHORIZED →
  `B-08-11`** (`phase-08: evaluate, rule registry, final barrel [F04]`, explicit paths only, never
  `git add -A`); F01/F02/F03 commits landed (`51dc69d`, `d6c8c29`, `89f9de7`). **New `B-08-12`** = the
  DR-98 phase-end pass. Open backlog: `B-08-11` (commit), `B-08-12` (phase-end pass), `B-08-06`/`B-08-09`
  (config pass, as-is), `B-08-02` (optional `lib.mjs` consolidation); `B-08-04` closed. **Next action:
  orchestrator commits F04 (`B-08-11`), then QA runs the one phase-end pass (`B-08-12`): one cross-phase
  guard re-pin pass + one fresh `git clone` + one full Phase 01–08 regression, then PM writes the phase
  report/gate and stops for owner review.** Records **DR-95 … DR-105**. F02's rework budget spent and
  closed; F01/F03/F04 unspent. No code, test, config or git write by PM; nothing merged, no tag, no
  `OWNER_APPROVED.md`.
- *(Superseded — Phase 08 F03 gate ACCEPT, DR-104; kept as history.)* **Current phase: 08 — rule engine R01-R14 + adjustment pipeline + 7D review rules R15-R22 — `in_progress`,
  **F01, F02 and F03 of four ACCEPT; F04 of four next (not opened)**, not blocked, no escalation open.**
  Branch `phase-08-engine`. **F03 gate ACCEPT (rework loop 0)** —
  `docs/reports/phase-08/features/F03-readiness-and-r15-r22-gate.md` (**DR-104**): QA **PASS**, **0
  blocker / 0 major / 0 minor**, **AC-F03-1…9 all PASS**; `computeReadiness` (§6.1 green/amber/red with
  the exact reason codes/order) + the eight rules `r15-pain-escalation` … `r22-low-feel-streak` with exact
  ids/codes/plain `why` + shared `rules/strength-helpers.ts` + additive barrel `computeReadiness`; F03
  acceptance **12 files / 49 tests ×2** (cap 50) + **1** `node --test` guard file 17/17 ×2; phase-08
  runner **32 files / 147 tests ×2** (F01 50, F02 48, F03 49); F01 source pins **11/11 ×2**, F02 source
  pins **22/22 ×2**, `workspace-contract` **59/59 ×2** (DR-103 pins applied exact/stricter — barrel 6 → 7,
  flat `src` 11 → 13, `src/rules` 48-file exact inventory, all `deepStrictEqual` sets kept, nothing
  deleted/lowered/skipped, F02-only arms intact, `tests/f01/lib.mjs` untouched); coach-engine colocated
  **30 files / 156 tests** (was 101); root `install --frozen-lockfile` / `lint` / `format:check` 0,
  `typecheck` **8** `Done`, `pnpm test` **141 files / 2762 tests** ×2 `NODE_ENV`, `build` 0 (precache 8 /
  973.70 KiB). Scope held: `src` **13** flat + **48** `src/rules`; dev wrote only F03 Allowed Files; QA
  wrote only `tests/phase-08/f03-readiness-r15-r22/**` (16 files), the two DR-103 pins, the
  pre-authorized `workspace-contract` arm and its report. Rulings: dev Known Gap 1
  (`LOWER_BODY_EXERCISE_PATTERN` in `rules/strength-helpers.ts`, no `ENGINE_CONFIG` key) **ACCEPT AS-IS →
  `B-08-09`** (later F01/PM config pass); the two frozen module-local threshold objects
  (`REVIEW_SERIES_THRESHOLDS`, `STRENGTH_THRESHOLDS`) **ACCEPT AS-IS** under `B-08-06` extended; dev
  Known Gap 3 (`format:check` on 12 QA-owned F03 files) **CLOSED** by QA's formatting fix;
  `tests/f01/clean-clone` not run — the fresh clone and the full Phase 01–08 regression ride on DR-98's
  **one** phase-end pass. **F03 commit AUTHORIZED → `B-08-10`** (`phase-08: readiness and rules R15-R22
  [F03]`, explicit paths only, never `git add -A`; F01/F02 commits run first under `B-08-01`/`B-08-08` if
  not landed). Open backlog: `B-08-01`/`B-08-08`/`B-08-10` (commits), `B-08-06` (extended, as-is),
  `B-08-09` (new, as-is), `B-08-04` (bound note for F04 QA); `B-08-07` closed. **Next action: commits
  (`B-08-01`, `B-08-08`, `B-08-10`), then developer builds F04 — `evaluate.ts` + `rules/registry.ts` +
  final barrel** (`features/F04-evaluate-property-integration.md`) while QA authors
  `tests/phase-08/f04-evaluate-integration/**` in parallel; QA verifies, PM gates F04. Records
  **DR-95 … DR-104**. F03's rework budget unspent; F02's spent and closed; F04 not opened. No code, test,
  config or git write by PM; nothing merged, no tag, no `OWNER_APPROVED.md`.
- *(Superseded — Phase 08 F03 pre-gate amendment, DR-103; kept as history.)* **Current phase: 08 — rule engine R01-R14 + adjustment pipeline + 7D review rules R15-R22 — `in_progress`,
  **F01 and F02 of four ACCEPT; F03 of four in progress (developer delivered, QA round pending)**,
  not blocked, no escalation open.** Branch `phase-08-engine`. **DR-103 — F03 pre-gate amendment (no gate
  yet):** two phase-08 QA source pins that F03 legitimately invalidates are **QA-owned for exact/stricter
  updates only** — `tests/phase-08/f01-engine-foundation/f01-source-pins.test.mjs` and
  `tests/phase-08/f02-r01-r14/f02-source-pins.test.mjs` (neither was named in the F03 card; PM omission
  recorded). Authorized arms: barrel runtime **6 → 7** (`computeReadiness`) + readiness types, flat `src`
  **11 → 13** (`readiness.ts`, `readiness.test.ts`), flat `src/rules` exact inventory **+18** (8 R15–R22
  rule pairs + `strength-helpers.ts`/`strength-helpers.test.ts`; dir 48 files). All `deepStrictEqual` exact
  sets kept; nothing deleted, lowered, skipped or regex-widened; only those two files; the F02-only arms
  (R01–R14 `id`/`code`/`why` contract, purity scan, threshold sourcing, flat rules dir, "no `./rules`
  re-export") stay intact. `tests/f01/workspace-contract.test.mjs` coach-engine `src` file-set + per-file
  import-allowlist arms remain pre-authorized **additively** (DR-96/DR-98, F03 card); `tests/f01/lib.mjs`
  untouched; no other `tests/**`, production, config, manifest or lockfile change; no REQ/AC/threshold/cap
  moves. **QA instruction: apply both pins before the F03 gates, report a before → after diff per arm, then
  run the F03 suite + `f01/f02-source-pins` + `tests/f01/workspace-contract` + the root gauntlet and
  report; the developer edits neither pin. PM then gates F03.** Carried to the F03 gate: dev Known Gap 1
  (`LOWER_BODY_EXERCISE_PATTERN` in `rules/strength-helpers.ts` — no `ENGINE_CONFIG` key, `config.ts`
  outside F03 Allowed Files) and gap 3 (`pnpm format:check` on 12 untracked QA-owned F03 test files).
  Records **DR-95 … DR-103**. F01 ACCEPT stands (DR-100, commit authorized `B-08-01`); F02 ACCEPT at
  rework loop 1 round 2 stands (DR-102, commit authorized `B-08-08`); `B-08-06` open as-is; F02 rework
  budget spent and closed; F04 not opened. No code, test, config or git write by PM; nothing merged, no
  tag, no `OWNER_APPROVED.md`.
- *(Superseded — Phase 08 F02 gate ACCEPT, DR-102; kept as history.)* **Current phase: 08 — rule engine R01-R14 + adjustment pipeline + 7D review rules R15-R22 — `in_progress`,
  **F01 and F02 of four ACCEPT; F03 of four next (not opened)**, not blocked, no escalation open.** Branch
  `phase-08-engine`. **F02 gate ACCEPT (round 2 — rework loop 1 spent and closed)** —
  `docs/reports/phase-08/features/F02-rules-r01-r14-gate.md` (**DR-102**): QA **PASS**, **0 blocker / 0
  major / 0 minor**, **AC-F02-1…7 all PASS**; both rework-1 majors **CLOSED** (`D-08-F02-1` → R-01 kind-first
  `classifySession` strength → long → quality → easy with `slot` fallback only for unrecognised kinds +
  `classifyActivity` strength fall-through; `D-08-F02-2` → R-02 `followUpsForStrengthSession` links by equal
  non-null `plannedSessionId`, else `null` + same date + template, `session.id` clause removed) inside the
  allowed files (`rule-helpers.ts` + the 8 allowed dev colocated tests; all 14 rule modules untouched, no
  threshold / barrel / config move). **The 5 red QA tests flipped PASS unedited**: F02 acceptance **48/48**
  (15 files, cap 50) + **1** `node --test` guard file 22/22; phase-08 runner **20 files / 98 tests ×2**
  (F01 50/50, F02 48/48); `workspace-contract` **59/59 ×2**; coach-engine colocated **20 files / 101 tests**
  (was 90); root `install --frozen-lockfile` / `lint` / `format:check` 0, `typecheck` **8** `Done`,
  `pnpm test` **131 files / 2707 tests** ×2 `NODE_ENV`, `build` 0 (precache 8 / 973.70 KiB). QA's applied
  pre-authorized pins accepted. **F02 commit AUTHORIZED → `B-08-08`** (`phase-08: rules R01-R14 [F02]`,
  explicit paths only, never `git add -A`; fresh-clone re-check rides on DR-98's one phase-end pass). Open
  backlog: `B-08-06` (`ENGINE_CONFIG` threshold gap, accepted as-is — PM ruling unchanged), `B-08-08`
  (commit); `B-08-05` (rework 1) and `B-08-07` closed. **Next action: commit F02 (`B-08-08`), then developer
  builds F03 — readiness §6.1 + R15–R22** (`features/F03-readiness-and-r15-r22.md`) while QA authors
  `tests/phase-08/f03-*/**` in parallel; QA verifies, PM gates F03. F01 ACCEPT stands (DR-100, commit
  authorized `B-08-01`). F02's rework budget is spent and closed; F04 not opened. No code, test, config or
  git write by PM; nothing merged, no tag, no `OWNER_APPROVED.md`.
- *(Superseded — Phase 08 F02 gate, DR-101; kept as history.)* **Current phase: 08 — rule engine R01-R14 + adjustment pipeline + 7D review rules R15-R22 — `in_progress`,
  **F01 of four ACCEPT (rework loop 0); F02 of four SEND BACK (rework loop 1)**, not blocked, no escalation
  open.** Branch `phase-08-engine`. **F02 gate SEND BACK** —
  `docs/reports/phase-08/features/F02-rules-r01-r14-gate.md` (**DR-101**): QA **FAIL**, **0 blocker / 2
  major / 0 minor** — `D-08-F02-1` (session/activity classification slot-first: built-in `q-base-strides`
  `{slot:'quality', kind:'easy'}` classifies quality → R04/R06/R12 silent, R02/R05/R10/R13 same root),
  `D-08-F02-2` (R10 follow-up link compares `review.plannedSessionId` with the logged `StrengthSession.id`
  instead of the planned session id → leg soreness < 2 ignored). **5 deterministic red QA tests** (F02 suite
  48 tests; runner 20 files / 98, 93 passed / 5 failed ×2): R04 triggers + edge, R06 triggers, R12 triggers,
  R10 soreness-1. QA's applied pre-authorized guard pins accepted (`f02-source-pins` 22/22 with
  `stripComments`; `workspace-contract` 59/59 with additive 30-file `src/rules` arm); root install/lint/
  format 0, typecheck 8 `Done`, `pnpm test` 131 files / 2696 ×2 `NODE_ENV`, build 0 (precache 8 /
  973.70 KiB). Rework instructions: **R-01** classify sessions/activities by `kind` first (strength → long
  → quality → easy; `slot` fallback only for unrecognised kinds; `{quality,'easy'}` is easy, race/test/
  time_trial stay quality) and **R-02** link the strength review to the logged session by equal non-null
  `plannedSessionId` (or review `plannedSessionId === null` + same date + template), never
  `review.plannedSessionId === session.id`; dev fixture fixed. Allowed files:
  `packages/coach-engine/src/rules/rule-helpers.ts`, `rule-helpers.test.ts`,
  `r02/r04/r05/r06/r10/r12/r13-*.test.ts`, the F02 dev report — no rule module, no `tests/**`, no
  config/barrel. **F02 uncommitted, no commit authorized while SEND BACK.** Open: `B-08-05` (rework 1),
  `B-08-06` (`ENGINE_CONFIG` threshold gap, accepted as-is); `B-08-07` closed. **Next action: developer
  rework loop 1 (R-01/R-02) → QA re-verification (5 red tests flip PASS unedited → 48/48) → PM re-gate F02.**
  F01 ACCEPT stands (DR-100, commit authorized `B-08-01`). No code, test, config or git write by PM; nothing
  merged, no tag, no `OWNER_APPROVED.md`.
- *(Superseded — Phase 08 F01 gate, DR-100; kept as history.)* **Current phase: 08 — rule engine R01-R14 + adjustment pipeline + 7D review rules R15-R22 — `in_progress`,
  **F01 of four ACCEPT (rework loop 0); now F02 of four**, not blocked, no escalation open.** Branch
  `phase-08-engine`, created after `docs/reports/phase-07/OWNER_APPROVED.md`. **F01 gate ACCEPT** at rework
  loop 0 — `docs/reports/phase-08/features/F01-engine-foundation-adjustment-pipeline-gate.md` (**DR-100**):
  QA **PASS**, **0 blocker / 0 major / 0 minor**, **AC-F01-1 … AC-F01-11 all PASS**; F01 Vitest **50/50 ×2**
  (5 files, cap 50/50) + **1** `node --test` guard file (11/11 ×2); coach-engine colocated 5 files / 43
  tests; root `pnpm install --frozen-lockfile` / `lint` / `format:check` 0, `typecheck` **8** `Done`,
  `pnpm test` **116 files / 2649 tests** under `NODE_ENV` unset **and** `production`, `build` 0 (precache 8
  / **973.70 KiB**; Phase 07 baseline 973.39 KiB — record only, no byte-count pin). Pins updated
  exact/additive: `tests/f01/workspace-contract` 59/59, `tests/f04/dependency-contract` 9/9,
  `tests/phase-02/f01-…` 13/13, `tests/phase-02/f06-…` **6 files / 132/132**, `tests/phase-02/f11-…` 19/19,
  `tests/phase-04/f07-…` 15/15; `tests/f01/lib.mjs` byte-identical (local `PACKAGE_DEPENDENCY_ALLOWLIST`,
  `B-08-02`). **DR-99 A applied by the developer** (`packages/shared/src/domain/agent.test.ts` stale
  four-type arms → `unknown_type`, 52/52) and **DR-99 B applied by QA**
  (`f06-property.test.ts` bad-id pick lists) — **DR-100 B**: DR-99 B read as "the pick lists naming
  now-valid ids" (**4**, not the 2 named; PM omission recorded, `B-08-03` closed; seeds/counts/families/
  bounds/`issueAt` byte-identical). **DR-100 A**: `repeat_week` pace/intensity exemption **accepted as-is**
  and bound to the **F04** property suite (AC-F04-4; `B-08-04`); noted in the F04 card. Scope held: no
  `packages/fitness|planner|storage`, `apps/**`, `db/`, `templates/` change; no new external dependency; no
  AI, no UI, no network; no mutation testing, no timezone matrix, no per-feature clone. **F01 commit
  AUTHORIZED** → `B-08-01` (`phase-08: coach-engine foundation, adjustment pipeline, guardrails [F01]`,
  explicit paths only, never `git add -A`; `.commandcode/taste/taste.md` and `.openidea/` stay out;
  fresh-clone re-check rides on DR-98's one phase-end pass). Records **DR-95 … DR-100**; plan
  `docs/reports/phase-08/plan.md`, state `docs/reports/phase-08/state.md` (current feature **F02**), cards
  `docs/reports/phase-08/features/F01…F04-*.md`. **Next action: F02 — R01–R14** — developer builds R01–R14
  one file each, QA authors `tests/phase-08/f02-rules/**` in parallel, QA verifies, PM gates F02. QA caps
  per feature: ≤ 50 Vitest / ≤ 15 guard files; no mutation/timezone/per-feature clone. Phase-end (DR-98):
  one cross-phase guard re-pin pass, one fresh clone, one full Phase 01–08 regression, then PM
  report/gate and owner stop. Carried process item `B-07-16` time-log discipline enforced by
  `docs/reports/phase-08/execution-rules.md`. No code, test, config or git write by PM; nothing merged, no
  tag, no `OWNER_APPROVED.md`.
- *(Superseded — Phase 08 F01 planning, DR-95…DR-99; kept as history.)* **Current phase: 08 — rule engine R01-R14 + adjustment pipeline + 7D review rules R15-R22 — `in_progress`,
  **F01 of four**, rework loop 0, not blocked, no escalation open.** Branch `phase-08-engine`, created
  after `docs/reports/phase-07/OWNER_APPROVED.md`. Scope: `packages/coach-engine` pure (`evaluate`,
  R01–R14, `proposeAdjustment`/`validateAdjustment`/`applyAdjustment` + diff/undo, guardrails, readiness
  §6.1, R15–R22, strength adjustment types, R10 next-day soreness) + shared `adjustmentTypeSchema`
  extension (12 types) + narrow `README.md` refresh. **No AI, no UI, no network, no new external
  dependency.** Four cards: **F01** package foundation + adjustment pipeline/guardrails + shared enum +
  README → **F02** R01–R14 → **F03** readiness + R15–R22 → **F04** `evaluate` + registry + seeded
  property/determinism (10,000 cases). Dependencies (**DR-96**): `@coach/shared` + `@coach/fitness`
  workspace links in `packages/coach-engine`; `pnpm-lock.yaml` coach-engine importer only. Pre-authorized
  QA pins: `tests/f01/workspace-contract`, `tests/f04/dependency-contract`,
  `tests/phase-02/f01-.../f01-workspace-manifest`, the `tests/phase-02/f06-*` adjustment-enum arms and
  the README placeholder pins (`tests/phase-02/f11-*`, `tests/phase-04/f07-*`). **DR-99** (F01 amendments):
  the developer's Allowed Files add `packages/shared/src/domain/agent.test.ts` (stale four-type
  assertions → genuinely unknown ids only) and QA's pre-authorized list adds an exact extension to
  `tests/phase-02/f06-advice-adjustment-agent-schemas/f06-property.test.ts` (two generated bad-id pick
  lists only). Records **DR-95 … DR-99**;
  plan `docs/reports/phase-08/plan.md`, state `docs/reports/phase-08/state.md` (current feature F01),
  cards `docs/reports/phase-08/features/F01…F04-*.md`. **Next action: F01 developer report received
  (44 + 35 colocated tests green, root `pnpm test` 2646/2649 with only the 3 stale shared
  `agent.test.ts` assertion groups); developer applies DR-99 A and QA applies DR-99 B plus the
  remaining pre-authorized pins, then PM gates F01.** QA caps: ≤ 50 Vitest /
  ≤ 15 guard files per feature; no mutation/timezone/per-feature clone. Phase-end: one guard re-pin pass,
  one fresh clone, one full Phase 01–08 regression, then PM report/gate and owner stop. Carried process
  item `B-07-16` time-log discipline enforced by `docs/reports/phase-08/execution-rules.md`. No code,
  test, config or git write by PM; nothing merged, no tag.
- *(Superseded — Phase 07 gate, DR-94; kept as history.)* **Current phase: 07 — reviews (7B run review UI, 7C strength logging + review UI) — COMPLETE,
  **`awaiting_owner`** (owner gate **REQUIRED**; **`OA-10`**), `DR-94`.** Branch `phase-07-reviews` at
  HEAD **`aa7a82e`** (`phase-07: cross-phase guard re-pins [gate]`); features `c8beae6` F01, `c88d96f`
  F02, `2ed6803` F03, `d3cc381` F04; range `689cb74..d3cc381` = **121 files, +31 057 / −23**; **4/4
  features ACCEPT at rework loop 0** (F01, F02, F03, F04 — `docs/reports/phase-07/features/F0{1,2,3,4}-
  *-gate.md`); phase rework budget **unspent**; not blocked, no escalation open. **QA full Phase 01–07
  regression PASS WITH NOTES** (`docs/reports/phase-07/phase-regression-report.md`): **0 blocker / 0
  major / 0 production defects**, **1 minor QA-owned guard-debt defect `D-07-R-01` closed in the pass**
  (pristine `d3cc381` was red in 5 guard files / 8 subtests — 4 files unrecorded by F04 QA; all stale QA
  pins, no AC implicated). **One** guard re-pin pass (5 `tests/**` files, `+30 / −6`, exact/additive/
  stricter — `B-07-14` zod allowlist 3 → 4 paths, `tests/f06/node-env-invariance` `EXPECTED_CASES` 10 →
  15, `tests/phase-05/f01|f02|f03` source scans) is **committed at `aa7a82e`** (`B-07-15` CLOSED), so the
  branch HEAD is the state the regression measured green. Numbers (working tree and **one fresh clone**
  outside the repo, `git status` 0 lines): `pnpm install --frozen-lockfile` / `lint` / `format:check` /
  `test:e2e` 0, `typecheck` **8** `Done`, `pnpm test` **112 files / 2607 tests in all four `NODE_ENV`
  values**, `build` 0 (worker 362.21 kB, CSS 9.14 kB, main 624.70 kB │ gzip 194.20, precache 8 /
  **973.39 KiB**), guards `tests/f01…f07` **515** (78/38/76/122/89/56/56) + `tests/phase-02…07` **743**
  (269/207/148/57/62) = **1258 `node --test` assertions, zero `not ok`**, isolated runners **2372 / 742 /
  1100 / 553 / 142 / 184**. **All 16 Phase 7 acceptance rows PASS**: 7B and 7C verified; **no 7D (Phase
  8) and no 7E (Phase 9)**; no AI, no network, no new dependency, no route/nav change, no `packages/**`
  change (measured 0); **375 px / 44 px / keyboard / no colour-only** held. **CLOSED:** `B-07-15`,
  `B-07-14`, `B-07-09`, and the clone halves of `B-07-04`/`B-07-08`/`B-07-12`/`B-07-13`; `B-07-10`/
  `B-07-11` re-verified CLOSED. **Open, non-blocking, unchanged:** `B-07-01` (noon anchor, Phase 9/10),
  `B-07-02` (**Phase 9** real-browser e2e), `B-07-03` (Phase 11), `B-07-05`, `B-07-06` (Phase 9/10),
  `B-07-07` (**Phase 9** — `HomePage.tsx:78` render-body services, `DR-93` A). Report
  `docs/reports/phase-07/phase-report.md`, gate `docs/reports/phase-07/phase-gate.md`, state
  `docs/reports/phase-07/state.md` (`awaiting_owner`), decisions **DR-83 … DR-94**. Time: measured wall
  span `2026-12-22 17:42:45` → `2026-12-23 12:06:32` (+07:00) = **18 h 23 min 47 s** incl. an unattended
  overnight gap (logged span 17 h 37 min 14 s); phase-end tail uninstrumented; **0 of 13 pre-closeout rows carry
  active minutes** → the 4 h active target is **not certifiable**, no smaller figure claimed. **Next action:
  STOP — owner review of Phase 07** (owner gate **REQUIRED**); only the owner writes
  `docs/reports/phase-07/OWNER_APPROVED.md` (`Authorized next phase: 08`). **No `OWNER_APPROVED.md`,
  nothing merged, no tag, no deploy or secret command; PM made no code, test, config or git write.**
- *(Superseded — Phase 07 F04 gate, DR-93; kept as history.)* **Current phase: 07 — reviews (7B run review UI, 7C strength logging + review UI) — `in_progress`, **all
  four features ACCEPT at rework loop 0 (F01, F02, F03, F04)**, no feature in progress, not blocked, no
  escalation open, phase rework budget unspent.** F04 gate
  `docs/reports/phase-07/features/F04-strength-review-followup-gate.md` (**DR-93**): QA **PASS WITH
  NOTES**, **0 production defects**, **0 blocker / 0 major / 0 minor**, **AC-F04-1 … AC-F04-9 all PASS**;
  F04 Vitest **38/38 ×2** (7 files, cap 50), F04 `node --test` guards **18/18 ×2**, phase-07 runner **31
  files / 184 tests** (F01+F02 97, F03 49, F04 38), F03 guards **16/16 ×2**, `tests/f03/routes` **22/22
  ×2**, DR-89 A guard **21/21 ×2 unedited** (`followUp.ts` imports `nextDayFollowUpSchema` from
  `@coach/shared`); root: `pnpm lint` **0**, `typecheck` **8** `Done`, `pnpm test` **112 files / 2607
  tests** ×2 `NODE_ENV`, `format:check` **0**, `build` 0 (precache 8 / **973.39 KiB** → `B-07-09`). QA
  fixed one harness defect of its own (`f04-dom.tsx` missing `expect` import) without weakening an
  assertion and executed only the two pre-authorized pins (F03 module list 4 → 9 additive, `deepEqual`
  kept; the `/reviews` arm only of `tests/f03/routes.test.mjs:165-176`). Bound items **CLOSED**:
  `B-07-10` (`D-07-F03-1` — `reviewsPage.strengthPending` + its `<p>` removed as the single DR-89 C
  exception, AC-F04-9 added) and `B-07-11` (`pages.test.tsx:215` → positive `href` assertion for both
  routes). Rulings: **`B-07-07`** (`HomePage.tsx:78` browser services in the render body) **ACCEPT AS-IS →
  backlog, owner Phase 9** (third skip — the fault is the PM card: a bound item must name its file in
  Allowed Files; no AC fails, no user-visible defect; the phase-end pass stays pins + regression +
  clone) — DR-93 A; the pre-existing **`tests/f03/source-guards.test.mjs:370`** zod-allowlist failure on
  F01's `apps/web/src/reviews/draft.ts` → **the single phase-end re-pin pass** (`B-07-14`, exact additive
  path, `deepStrictEqual` kept, green before the phase gate; PM-owned omission) — DR-93 B. Dev recorded
  defaults 1-7 accepted as recorded. **`B-07-13` — F04 commit AUTHORIZED** (`phase-07: strength review,
  follow-up, history and chart [F04]`, explicit paths only, never `git add -A`); F01 `c8beae6`, F02
  `c88d96f` and F03 `2ed6803` have landed. **Next: commit F04, then the single DR-88 phase-end pass** —
  one guard re-pin pass (now carrying `B-07-14` and `B-07-09`), one full Phase 01–07 regression, one
  fresh clone (F01–F04 clone re-checks ride on it) — then the PM phase-end report and the owner gate. No
  code, test, config or git write by PM; nothing merged, no tag.
- *(Superseded — Phase 07 F03 gate, DR-92; kept as history.)* **Current phase: 07 — reviews (7B run review UI, 7C strength logging + review UI) — `in_progress`, **F01,
  F02 and F03 ACCEPT at rework loop 0**, current feature **F04**, not blocked, no escalation open, phase
  rework budget unspent.** F03 gate `docs/reports/phase-07/features/F03-strength-logging-gate.md`
  (**DR-92**): QA **PASS WITH NOTES**, **0 blocker / 0 major / 1 minor `D-07-F03-1`**, **AC-F03-1 …
  AC-F03-11 all PASS**; F03 Vitest **49/49 ×2** (11 files, cap 50), F03 `node --test` guards **16/16 ×2**
  (1 file), F01 suite **49/49**, F01+F02 **97/97**, `apps/web` reviews+routes **21 files / 278 tests**,
  DR-89 A guard **21/21 unedited** (`sessionForm.ts` adds no second zod importer), F02 guards **12/12 ×2**
  after QA's one DR-88 pre-authorized additive pin (`f02-source-pins.test.mjs` + `'strength'`,
  `assert.deepEqual` kept); root: `pnpm lint` **0**, `typecheck` **8** `Done`, `pnpm test` **107 files /
  2580 tests** under `NODE_ENV` unset **and** `production`, `format:check` **0**, `build` 0 (precache 8 /
  956.11 KiB — folded into `B-07-09` for the single phase-end re-pin pass). QA edited only its own tests
  (one pin) and its report; dev's one reported stale pin closed by it. **`D-07-F03-1` (minor) — stale
  `/reviews` intro copy** (`REVIEW_UI_EN.reviewsPage.strengthPending` "Strength reviews arrive in a later
  phase." at `translation.ts:188`, rendered at `ReviewsPage.tsx:52`, pinned at `pages.test.tsx:214` + its
  shared `/later phase/` arm, indirectly keeping `tests/f03/routes.test.mjs:165-176` green): **ruled FIX AT
  F04, BOUND — not backlog-only, not phase-end-only** → **`B-07-10`** (DR-92 A): F04 removes the `<p>` and
  the key (single named exception to DR-89 C; any replacement is a new accurate **additive** key), re-pins
  `pages.test.tsx` (paragraph count + scoped `/later phase/` arm) and tightens its `:215` `textContent`
  arm to a positive `href` assertion → **`B-07-11`**; F04 QA re-pins only the `/reviews` arm of
  `tests/f03/routes.test.mjs` (DR-88 pre-authorization, before → after diff) and adds **AC-F04-9**; no F03
  REQ/AC moves and F03's 49/49 suite stays green unedited (no F01/F02/F03 pin references
  `strengthPending`). QA notes N-2 → `B-07-11`; **N-3** (save split — F03 stages, F04 owns the new-record
  write), **N-4**, **N-5** accepted; dev Known Gap 4 and all dev recorded defaults accepted as recorded.
  **`B-07-12` — F03 commit AUTHORIZED** (`phase-07: strength session logging [F03]`, explicit paths only,
  never `git add -A`); F01/F02 commits landed (`c8beae6`, `c88d96f`), closing the commit half of
  `B-07-04`/`B-07-08`. **Next: commit F03, then developer builds F04 (7C after-session review,
  next-morning follow-up, previous values + progress chart) while QA authors
  `tests/phase-07/f04-strength-review-followup/**`; PM gates F04.** F04 carries three bound items:
  `B-07-10` (DR-92 A / AC-F04-9), `B-07-11`, `B-07-07` (DR-91 B). DR-88 phase-end items still owed: one
  guard re-pin pass, one full Phase 01–07 regression, one fresh clone. No code, test, config or git write
  by PM; nothing merged, no tag.
- *(Superseded — Phase 07 F02 gate, DR-91; kept as history.)* **Current phase: 07 — reviews (7B run
  review UI, 7C strength logging + review UI) — `in_progress`, **F01 and F02 ACCEPT at rework loop 0**,
  current feature **F03**, not blocked, no escalation open, phase rework budget unspent.** F02 gate
  `docs/reports/phase-07/features/F02-run-review-gate.md` (**DR-91**): QA **PASS**,
  **0 blocker / 0 major / 0 minor**, **AC-F02-1 … AC-F02-12 all PASS**; F02 acceptance suite **48/48 ×2** (cap
  50), F02 `node --test` guards **12/12 ×2** (1 file), affected F01 suite **49/49**, combined guards 28/28,
  DR-89 A guard **21/21** unedited (F02 added no zod importer); root: `pnpm lint` **0**, `typecheck` **8**
  `Done`, `pnpm test` **103 files / 2532 tests** under `NODE_ENV` unset **and** `production`, `format:check`
  **0**, `build` 0 (precache 8 / 937.39 KiB). The 2 failures the developer handed over were **QA-owned**
  (AC-F02-5 compared stored `ChallengeId` ids to translated labels; `createFakeReviewStore.saveDraft`
  appended instead of upserting by `id`/`targetKey`) and fixed by QA without deleting, narrowing or skipping
  an assertion — production matched the card contract; QA notes N-1/N-2/N-3 accepted as-is. Recorded
  defaults: felt-strength accessible name is the shared `REVIEW_TRANSLATION_EN` label only; closed-window
  `?review=` guard (an existing live run review stays editable). **`B-07-07` NOT closed — re-bound to F04**
  (`HomePage.tsx:78` still calls `getBrowserReviewServices()` in the render body; F02 skipped the HomePage
  touch under DR-90 C, the `ReviewsPage` composition root resolves services in an effect; no AC fails, F04
  opens `HomePage.tsx` for the follow-up card). **`B-07-08` — F02 commit AUTHORIZED** (`phase-07: run review
  flow on /reviews [F02]`, explicit paths only, never `git add -A`); **`B-07-09`** records the bundle
  baseline move for the single phase-end re-pin pass. **Next: commit F02, then developer builds F03 (7C
  strength session logging) while QA authors `tests/phase-07/f03-strength-logging/**`; PM gates F03.**
  DR-88 phase-end items still owed: one guard re-pin pass, one full Phase 01–07 regression, one fresh clone.
  No code, test, config or git write by PM; nothing merged, no tag.
- *(Superseded — Phase 07 F01 gate, DR-90; kept as history.)* **Current phase: 07 — reviews (7B run review UI, 7C strength logging + review UI) — `in_progress`, **F01
  ACCEPT at rework loop 0**, current feature **F02**, not blocked, no escalation open, phase rework budget
  unspent.** F01 gate `docs/reports/phase-07/features/F01-review-data-seam-gate.md` (**DR-90**): QA **PASS**,
  **0 blocker / 0 major / 0 minor**, **AC-F01-1 … AC-F01-8 all PASS**; phase-07 runner **49/49** (cap 50),
  `node --test` guards **16/16** (2 files), `vitest --project apps/web src/reviews src/routes` **10 / 151**,
  `tests/f03/routes`+`tests/f04/*`+`tests/f06/component` **165/165**; root: `pnpm lint` **0**,
  `typecheck` **8** `Done`, `pnpm test` **96 files / 2453 tests** under `NODE_ENV` unset **and** `production`,
  `format:check` **0**, `build` 0 (precache 8 / 910.01 KiB). DR-89 executed exactly as authorized (zod
  importer set **3 → 4** exact paths, `deepStrictEqual` kept; QA's own lint red fixed with the
  control-character coverage preserved; `tests/f01`/`f05`/`f07` green **unedited**). **Seven notes ruled:**
  **N-1** DR-87 label vs stored 2-dp `lateByHours` (< 18 ms window) **ACCEPT AS-IS** → `B-07-05`;
  **N-2** DST-at-local-midnight two-pass `Intl` **ACCEPT AS-IS** (no test zone affected; owner Phase 9/10 with
  `B-07-01`) → `B-07-06`; **N-3** `HomePage` render-body composition root **ACCEPT with a bound follow-up —
  F02 owns moving it into the provider/effect** → `B-07-07` (F02 card amended, DR-90 C); N-4/N-5/N-6/N-7
  accepted as-is. **`B-07-04` — F01 commit AUTHORIZED** (`phase-07: review data seam, drafts, pending
  derivation, Home card [F01]`), **explicit paths only, never `git add -A`** (`.commandcode/taste/taste.md` and
  `.openidea/` stay out). **Next: commit F01, then developer builds F02 (7B run review flow) while QA authors
  `tests/phase-07/f02-run-review/**`; PM gates F02.** DR-88 phase-end items still owed: one guard re-pin pass,
  one full Phase 01–07 regression, one fresh clone (F01's clone re-check rides on it). No code, test, config or
  git write by PM; nothing merged, no tag.
- *(Superseded — Phase 07 F01 dev report + DR-89; kept as history.)* **Current phase: 07 — reviews (7B run
  review UI, 7C strength logging + review UI) — `in_progress`, F01 dev
  report received, QA round pending with DR-89 authorizations, rework loop 0, not blocked, no escalation
  open.** F01 flag rulings recorded as **DR-89** (2026-12-22, after the dev report, before the QA round; no
  REQ/AC/threshold changed, no rework loop opened): **(A)** a QA-only **exact additive** re-pin of
  `tests/f04/source-guards.test.mjs` adds `apps/web/src/reviews/draft.ts` to the zod-importer set (the
  `deepStrictEqual` exact-set comparison stays; the same additive form is pre-authorized for any further
  `apps/web/src/reviews/**` zod importer in F02-F04); **(B)** the `pnpm lint` / `pnpm format:check` reds are
  entirely QA-owned `tests/phase-07/f01-review-data-seam/**` (one `no-control-regex`, 9 Prettier files) and QA
  fixes its own assets with the control-character coverage preserved — `tests/f01`/`f05`/`f07` are not edited
  and go green by themselves; both commands must be 0 in the F01 QA report and at the phase gate; **(C)**
  `apps/web/src/reviews/translation.ts` stays F01's file and **F02/F03/F04 add keys additively** (no
  rename/removal/re-type, no duplicated enum label, no second chrome file), so the F02-F04 cards' Allowed
  Files are amended. F01 card QA-owned line + Amendment Log updated; F02/F03/F04 Amendment Logs updated;
  `docs/reports/phase-07/state.md` carries the same record plus the **QA instruction** for the F01 round.
  **Next action: QA runs the F01 round** (author/run `tests/phase-07/f01-review-data-seam/**`, apply DR-89 A,
  fix DR-89 B, report `PASS`/`PASS WITH NOTES`/`FAIL` with commands + output excerpts); PM then gates F01.
  No code, test, config or git write by PM; nothing merged, no tag.
- *(Superseded — Phase 07 phase start; kept as history.)* **Current phase: 07 — reviews (7B run review UI, 7C strength logging + review UI) — `in_progress`,
  feature F01 of four, rework loop 0, not blocked, no escalation open.** Branch `phase-07-reviews`, created
  from `integration` after `docs/reports/phase-06/OWNER_APPROVED.md` (2026-12-22, "Approved. Continue to next
  phase. Keep the faster execution rules.", `Authorized next phase: 07`). Review spec §7 replaces Roadmap
  Phase 7 and **7A is already delivered** (DR-03), so this phase is **7B + 7C only** — 7D rules stay in
  Phase 8 (DR-02), 7E dashboard in Phase 9, demo reviews in Phase 11; no AI, no Strava. Artifacts:
  `docs/reports/phase-07/plan.md`, `state.md`, four cards
  (`features/F01-review-data-seam.md`, `F02-run-review.md`, `F03-strength-logging.md`,
  `F04-strength-review-followup.md`), `execution-rules.md`, `time-log.md`; decisions **DR-83 … DR-88**;
  backlog **`B-07-01` … `B-07-03`** opened (`B-06-11` extended with these screens → Phase 9).
  Feature order **F01** seam/drafts/pending + Home card → **F02** 7B run review flow → **F03** 7C strength
  session logging → **F04** 7C after-session review + next-morning follow-up + history/chart. No new
  dependency, **no `packages/**` change**, no new route or nav entry (DR-84: `/reviews` + Home cards),
  jsdom acceptance tests (DR-85), test caps ≤ 50 Vitest / ≤ 15 guards per feature with **pre-authorized
  pins** (DR-88) and one phase-end re-pin pass. **Next action: developer builds F01 while QA authors
  `tests/phase-07/f01-review-data-seam/**` in parallel**; PM gates on the QA report. No code, test, config
  or git write by PM.
- *(Superseded — Phase 06 gate; kept as history.)* **Current phase: 06 — activity import (manual +
  FIT/GPX/TCX + backfill, no Strava) — COMPLETE, then `awaiting_owner`; **owner-approved 2026-12-22**
  (`docs/reports/phase-06/OWNER_APPROVED.md`, "Approved. Continue to next phase. Keep the faster execution
  rules.", `Authorized next phase: 07`; merged into `integration` by the orchestrator, **no milestone tag**).**
  Branch `phase-06-activity-import` at **`baecac0`**
  (features at `91ad39b`; commits `f9db360` F01 · `d34a271` F02 · `2d829d1` F03 · `91ad39b` F04 =
  **125 files, +26 895 / −29**, plus the QA re-pin commit, 12 `tests/**` files, `+348 / −48`).
  **4/4 feature gates ACCEPT** (F01, F03, F04 at rework loop 0; **F02 at rework loop 1 round 2**, the
  phase's single budgeted rework, spent and closed), **0 blocker / 0 major**, **0 product defects**;
  **QA full Phase 01–06 regression PASS WITH NOTES** — one guard re-pin pass (12 files, exact/additive,
  closure of the `N-3`/`N-4` debt plus 10 assertions the enumeration had missed, `D-06-R-01/02`), root
  `pnpm test` **90 files / 2352 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, lint/format/build 0,
  **1196 `node --test` assertions with zero `not ok`** (`tests/f01…f07` **515** + `tests/phase-02…06`
  **681**), isolated runners phase-02 **47 / 2372**, phase-03 **44 / 742**, phase-04 **48 / 1100**,
  phase-05 **29 / 553**, phase-06 **27 / 142**, one fresh clone outside the repo, **all 14 Phase 6
  acceptance criteria PASS** (manual entry, FIT/GPX/TCX parsers, worker/preview/save, matching/backfill/
  missed, **no Strava**, 375 px/offline). Bundle baseline re-pinned once: worker **362.21 kB**, CSS
  **8.41 kB**, main **551.86 kB** │ gzip 174.29, precache 8 / **901.53 KiB**. **4 minor, all QA test
  assets** — three closed in the pass, one pre-existing load flake (`D-06-R-04` → `B-06-16`); nothing
  retried until green, no timeout raised, no assertion changed. **Closed:** `B-06-15` (QA re-pin
  committed at `baecac0` — the only gate-blocking item), `B-06-03`, `B-06-04`, `B-06-08`, `B-06-09`,
  `B-06-13`, `B-06-12`. **Open non-blocking:** `B-06-05`, `B-06-07`, `B-06-10`, `B-06-11` (**Phase 9**),
  `B-06-14`, `B-06-16`. Artifacts: `phase-report.md`, `phase-gate.md`, `phase-regression-report.md`,
  `plan.md`, `state.md` (**`awaiting_owner`**), four cards + dev/test/gate reports, **DR-74 … DR-82**
  (**DR-82** = this gate), **`OA-09`** + the Phase 06 review section in `docs/reports/owner-actions.md`.
  **Time: not certifiable** — measured span `2026-12-22 10:53:39` → `13:47:43` = **2 h 54 min 04 s**,
  phase-end tail uninstrumented, active minutes logged for only 2 of 7 checkpoints (recorded, not
  hidden). **Next action: STOP — owner review of Phase 06** (owner gate **REQUIRED**); only the owner
  writes `docs/reports/phase-06/OWNER_APPROVED.md` (`Authorized next phase: 07`), after which the
  orchestrator merges into `integration` (**no milestone tag**; `m1-ready` only after Phase 11) and
  `/phase 7` becomes allowed. **No `OWNER_APPROVED.md` exists; nothing merged; no tag; no deploy or
  secret command; no code, test, config or git write by PM; no escalation open; not blocked.**
- *(Superseded — Phase 06 F04 gate; kept as history.)* **Current phase: 06 — activity import (manual + FIT/GPX/TCX + backfill, no Strava) — `in_progress`,
  **all four features ACCEPT** (F01, F03, F04 at rework loop 0; F02 at rework loop 1, round 2, spent and
  closed); not blocked; no escalation open. Phase end in progress.** F04 gate
  `docs/reports/phase-06/features/F04-manual-entry-matching-and-backfill-gate.md` (**DR-81**): QA **PASS
  WITH NOTES**, **0 blocker / 0 major / 0 minor**, **AC-F04-1 … AC-F04-12 all PASS**; F04 QA suite
  **40/40** (×3), guards **15/15** with zero `not ok` (×2), whole Phase 06 runner **27 files / 142 tests**
  (×3), `vitest --project apps/web` 33 files / 456 tests, `tests/f01` 78/78, `tests/f02` 38/38, `tests/f07`
  56/56; gauntlet (QA-reproduced) install 0, lint 0, `pnpm typecheck` **8** `Done`, `pnpm test` **90 files
  / 2352 tests** under `NODE_ENV` unset and `production`, `pnpm format:check` **0** (was 7 QA-owned
  untracked files), `pnpm build` 0 (`parse.worker-*.js` 362.21 kB, CSS 8.41 kB, main 551.86 kB, precache 8
  entries / 901.53 KiB — re-pinned once at the phase end). Caps held (40/40 Vitest — exactly at the cap,
  `B-06-14`; 3 guard files / 15 assertions). The three items QA found were QA-owned assets, fixed in-pass
  (`QA-06-F04-1`…`3`, each strictly stronger) with **no rework consumed**. **Ratified (DR-81 A): `selectPlan`**
  — most recent `updatedAt`, lowest `id` on a tie, `null` when empty; one definition shared by the save link
  and the `PlanPage` derived read; `match.ts` unchanged; card updated post-gate; no AC changed. Note rulings:
  **N-2 AS-IS with the path carried** (note-render pin → `B-06-11`, Phase 9), **N-3 DEFERRED AND BINDING**
  (`tests/f03/package-contract` 2, `tests/f03/source-guards` 2, `tests/f04/source-guards` 2, `tests/f05` 1,
  `tests/f06` 1 + `B-06-03` + the `match.ts` type-only import — green with zero `not ok` before the Phase 06
  gate), **N-4** bundle re-pin at the phase end (DR-76 item 5), **N-5 CAP HELD** (no seeded sweep →
  `B-06-14`), **N-6** dev-owned test audit accepted, **N-7 AS-IS** (DR-75 item 6). **`B-06-13` — F04 commit
  AUTHORIZED** (`phase-06: manual entry, session matching and backfill [F04]`, **explicit paths only, never
  `git add -A`**). **Next: phase end** — the one QA guard re-pin pass, the bundle baseline re-pin, the four
  commits (`B-06-04`/`B-06-08`/`B-06-09`/`B-06-13`), **one** full Phase 01–06 regression + **one** fresh
  `git clone`, then PM closeout (`phase-report.md` + `phase-gate.md`) and `state.md` → `awaiting_owner`.
- *(Superseded — Phase 06 F03 gate; kept as history.)* **Current phase: 06 — activity import (manual + FIT/GPX/TCX + backfill, no Strava) — `in_progress`,
  feature F04 of four, **F03 ACCEPT at rework loop 0**; not blocked; no escalation open.** F03 gate
  `docs/reports/phase-06/features/F03-worker-upload-preview-save-gate.md` (**DR-80**): QA **PASS WITH
  NOTES**, **0 blocker / 0 major / 0 minor**, **AC-F03-1 … AC-F03-12 all PASS**; F03 QA suite **34/34**
  (×5 after the fixes), guards **12/12** with zero `not ok` (×4), whole Phase 06 runner 21 files / 102
  tests, `tests/f01` 78/78, `tests/f02` 38/38, `tests/f07` 56/56; gauntlet (QA-reproduced) install 0,
  lint 0, `pnpm typecheck` **8** `Done`, `pnpm test` **86 files / 2295 tests** under `NODE_ENV` unset and
  `production`, `pnpm format:check` 0, `pnpm build` 0 (`parse.worker-*.js` 362.21 kB, CSS 8.01 kB, main
  540.90 kB, precache 8 entries / 890.45 KiB — re-pinned once at the phase end). Caps held (34/34
  Vitest, 2 guard files / 12 assertions); the three QA-found items were QA-owned assets, fixed in-pass
  (`QA-06-F03-1`…`3`) with **no rework consumed** — the phase's single budgeted rework stays spent on
  F02. Note rulings: **N-1 ACCEPT AS-IS** (≤ 5 m preview display round-trip, stored = displayed →
  `B-06-10`), **N-2 ACCEPT WITH CARRIED DEBT** (route composition root has no jsdom behavioural test →
  `B-06-11`, owner Phase 9 real-browser e2e), **N-3** bundle re-pin at the phase end (DR-76 item 5),
  **N-4 DEFERRED AND BINDING** (pre-existing stale pins: `tests/f03/package-contract` 2,
  `tests/f03/source-guards` 2, `tests/f04/source-guards` 2, `tests/f05` 1, `tests/f06` 1 plus `B-06-03`
  — must be **green with zero `not ok` before the Phase 06 gate** in the one post-F04 re-pin pass),
  **N-5 ACCEPT AS-IS** (card-pinned "10 MB" copy). **`B-06-09` — F03 commit AUTHORIZED**
  (`phase-06: web worker import, upload, preview and save [F03]`, **explicit paths only, never
  `git add -A`**). **Next: PM plans F04** (manual entry + same-date matching + backfill); then the guard
  re-pin pass, the bundle re-pin, and the single phase-end clone + full regression (DR-76 item 5).
- *(Superseded — Phase 06 F02 gate round 2; kept as history.)* **Current phase: 06 — activity import (manual + FIT/GPX/TCX + backfill, no Strava) — `in_progress`,
  feature F03 of four, **F02 ACCEPT at rework loop 1 (round 2)**; not blocked; no escalation open.** F02
  gate `docs/reports/phase-06/features/F02-fit-gpx-tcx-parsers-gate.md` **§Round 2** (**DR-79**): QA
  **PASS WITH NOTES**, **0 blocker / 0 major / 1 minor `D-06-F02-4`**, **AC-F02-1 … AC-F02-11 all PASS**;
  the four round-1 red tests flipped PASS **unedited** (QA files hash-pinned, mtimes predate the rework
  edits; caps unchanged — 40 Vitest acceptance tests + 4 guard files / 19 assertions); root gauntlet green
  (`pnpm install --frozen-lockfile` 0, `pnpm lint` 0, `pnpm typecheck` **8** `Done`, `pnpm test` **82 files
  / 2251 tests** under `NODE_ENV` unset and `production`, `pnpm format:check` 0, `pnpm build` 0 = **DR-77
  baseline**, so **no re-pin at F02**). Rework audit (QA): Allowed Files only, no new file, no new
  dependency, no `any`, no extra public surface beyond the authorised `hasForbiddenDeclaration`, reader
  order `decode → declaration → XMLValidator → root → parser → asNode`, DOCTYPE refused before the root
  sniff with one declaration definition. **Closures:** `D-06-F02-1` (major) and `D-06-F02-3` (major) and
  `D-06-F02-2` (minor) **CLOSED** — malformed/truncated XML → `ImportError('corrupt')` with nothing
  returned (810-cut sweep: **zero silent imports**); DOCTYPE/ENTITY → `corrupt` on `detectFormat` and
  `parseActivityFile` with no entity text; `TCX_NS3_HR` → `avgHr 152` / `maxHr 152`. **New minor
  `D-06-F02-4`** (a 1-4-byte cut or a partial root name reports `unsupported-format` instead of `corrupt`)
  → **backlog `B-06-07`**, not a rework: fail-closed, bounded, payload-free, imports no numbers, no AC
  change, nothing pinned as guaranteed. **`B-06-08` — F02 commit AUTHORIZED**
  (`phase-06: pure FIT/GPX/TCX parsers [F02]`, **explicit paths only, never `git add -A`**); `B-06-06` is
  superseded; `B-06-03` (stale phase-02 F01 pin) and `B-06-04` (F01 commit) unchanged, both due before the
  Phase 06 gate; no per-feature clone / no full regression per feature (DR-76 item 5). Ratifications stand
  (`B-06-05` FIT `cadence` `null`; split/lap/sentinel defaults). **Next: PM plans F03** (worker boundary +
  upload/preview/save UI). F01 **ACCEPT at rework loop 0** (2026-12-22,
  `docs/reports/phase-06/features/F01-activity-write-path-and-duplicates-gate.md`): QA **PASS WITH
  NOTES**, 0 blocker / 0 major / 0 minor, AC-F01-1 … AC-F01-10 PASS; F01 suite **28/28** (+`TZ=UTC`,
  `TZ=Pacific/Kiritimati` 28/28), F01 guards **11/11** with zero `not ok`,
  `tests/f01/workspace-contract` **58/58**, `tests/f04/dependency-contract` **9/9**, lint 0,
  `pnpm typecheck` **8** `Done`, `pnpm test` **74 files / 2134 tests** ×2 `NODE_ENV`, format 0, build 0
  (CSS **7.40 kB** new measured baseline; JS 348.71 kB │ gzip 108.40 kB = DR-71 baseline). Ratified as
  card clarifications/defaults: extra export `parseActivityDraft`, `deriveLocalDate` rejecting a bare
  UTC offset (`RangeError`), `elapsedTimeS: null` draft → absent record field. Rulings: DR-76 cap counts
  guard **files**; the stale phase-02 F01 manifest pin stays stale to the phase-end pass (`B-06-03`).
  Both QA-found items were QA-owned and fixed in-pass (`B-06-01`/`B-06-02`). **F01 commit AUTHORIZED**
  (`B-06-04`, explicit paths only). Branch `phase-06-activity-import`, created
  from `integration` after `docs/reports/phase-05/OWNER_APPROVED.md` (2026-12-22, "Authorized next
  phase: 06"; owner notes: apply the faster Phase 6 execution rules). Artifacts: `plan.md`, `state.md`
  (current feature **F03**, rework loop 1 spent and closed), four cards
  `features/F01-activity-write-path-and-duplicates.md`, `F02-fit-gpx-tcx-parsers.md`,
  `F03-worker-upload-preview-save.md`, `F04-manual-entry-matching-and-backfill.md`; records **DR-74**
  (dependencies `fit-file-parser` + `fast-xml-parser` in `apps/web`, `@coach/shared` + `@coach/storage`
  workspace links, `packages/storage` additive `exports` key, worker/test setup with injected services),
  **DR-75** (contract defaults: duplicate `±300 s`/`5 %`, `< 30 %` → missed, same-day summation,
  derived-not-stored status, backfill with a 5-minute future limit, timezone, splits, cadence,
  rounding, `/plan` placement), **DR-76** (test layout `tests/phase-06/**` + `tests/fixtures/phase-06/**`,
  per-feature caps ≤50 Vitest / ≤15 node guards with no mutation testing, one guard re-pin pass, one
  clone, one regression), **DR-78** (F02 round-1 SEND BACK + the three rework instructions; superseded),
  **DR-79** (F02 round-2 ACCEPT, `D-06-F02-4` backlogged, F02 commit authorized). Execution rules in force:
  `docs/reports/phase-06/execution-rules.md`
  (per-agent active-time log, capped suites, parallel QA authoring, max 4 cards). Scope: activity write
  path + duplicate detection + dependency foundation → pure FIT/GPX/TCX parsers (10 MB cap, typed
  errors, laps or 1 km splits) → Worker boundary + upload/preview/save UI on the existing `/plan`
  route → manual entry form + same-local-date matching (done ≥70 %, partial 30–70 %, missed on open) +
  backfill. Out of scope: Strava (Phase 15), any `packages/shared`/`packages/storage/src` change,
  persisted session status, route/nav expansion, network, server data. Next: **PM plans F03**; the
  orchestrator commits F01 and F02 (explicit paths only); the single phase-end clone + full regression
  runs after F04.
- **Phase 05 — local database (Dexie `LocalAdapter` + FileExport + persist) — COMPLETE and
  owner-approved 2026-12-22** (`docs/reports/phase-05/OWNER_APPROVED.md`, "Approved. Apply faster
  execution rules to Phase 6…"; authorized next phase 06). Branch `phase-05-local-database` at
  `a959b4c`; three features ACCEPT at rework loop 0 (`DR-70`/`DR-71`/`DR-72`); QA regression
  **PASS WITH NOTES, 0 product defects**, fresh clone at `a959b4c`; `DR-73` = the phase gate; `OA-08`
  answered by the approval. Historical detail below.
- Phase 05 record (pre-approval snapshot, kept as history — the phase is now approved):
  **05 — local database (Dexie `LocalAdapter` + FileExport + persist)** — was **`awaiting_owner`**
  (phase complete, stopped for owner review; branch `phase-05-local-database` at **`a959b4c`**, created from
  `integration` after the Phase 04 owner approval,
  `docs/reports/phase-04/OWNER_APPROVED.md`, 2026-12-21, "Authorized next phase: 05", 4-hour active-time
  target). Artifacts: `docs/reports/phase-05/plan.md`, `docs/reports/phase-05/state.md`
  (**`awaiting_owner`**; **all three features ACCEPT** — F01, F02, F03, each at rework loop 0; phase
  report + phase gate written, **DR-73**), `phase-report.md`, `phase-gate.md`,
  `phase-regression-report.md`, three feature cards `features/F01-dexie-local-adapter.md`,
  `features/F02-review-tables-migrations-persist.md`, `features/F03-file-export-import.md`; decisions
  **DR-65 … DR-73**; time log `docs/reports/phase-05/time-log.md`. Scope: `LocalAdapter` on Dexie over
  the nine base collections (CRUD/filters/soft-delete/`onChange`, fake-indexeddb) → five review tables +
  v1→v2 migration registry + `navigator.storage.persist()` helper and the minimal Settings banner →
  FileExport (`schemaVersion` + checksum export, validated import with dry-run summary, corrupt/
  mismatched file rejected with no data change, export→empty→import equality). Dependencies (`DR-65`):
  `dexie` runtime + `fake-indexeddb` dev in `packages/storage` only; **no** `@coach/shared` link, **no**
  `zod`, no other dependency. Escalation **E-05-01** (`DR-68`): import-file validation uses hand-written
  fail-closed guards (recorded default) instead of adding `zod` to `packages/storage` — non-blocking,
  owner may override at the phase review; every F03 acceptance criterion is mechanism-neutral. QA
  authors each acceptance suite **in parallel** with the feature build; one fresh clone at the phase end.
- **F01 — Dexie schema + `LocalAdapter` over the nine base collections — ACCEPT at rework loop 0**
  (gate `docs/reports/phase-05/features/F01-dexie-local-adapter-gate.md`; **DR-70**). QA verdict
  **PASS WITH NOTES**, **0 blocker / 0 major / 1 minor** (`D-05-F01-01`, dev-owned vacuous
  `@ts-expect-error` → **`B-05-01`**, owner **F03**, not a rework and not a commit blocker — AC-F01-1
  is proven independently by a `TS2420`/`TS2741` tsc probe); **AC-F01-1 … AC-F01-15 all PASS**.
  Delivered `packages/storage/src/{schema,migrations,local-adapter,index}{,.test}.ts` (`STORAGE_DB_NAME`,
  `STORAGE_SCHEMA_VERSION = 1`, nine-store v1 map + `applySchema`, frozen empty `STORAGE_MIGRATIONS`,
  `LocalAdapter`/`createLocalAdapter` with injected `now`/`IDBFactory`, soft delete, `list`
  filters, `onChange`, `close`/`deleteDatabase`, `export`/`import` as the exact
  `STORAGE_FILE_EXPORT_PENDING` placeholder), three barrel lines, `package.json` = exactly `dexie`
  ^4.4.7 + `fake-indexeddb` ^6.2.9 (resolved 4.4.7 / 6.2.9), `tsconfig` `lib: ['ES2022','DOM']`,
  `pnpm-lock.yaml`; `packages/storage/src` = exactly **14** files, runtime surface **3 → 11**.
  Measured (QA, independently reproduced): F01 QA suite **9 files / 169 tests**; source scan
  **35/35**; `tests/f01` **78/78**, `tests/f04` **122/122**; phase-02 `node --test` **35/35** zero
  `not ok` + isolated vitest **47 files / 2372 tests ×3**; `packages/storage` **113/113**; root
  `pnpm test` **67 files / 2013 tests** under `NODE_ENV` unset and `production`; `pnpm typecheck`
  **8** `Done`; lint/format 0; build = pinned baseline (`348.14 kB` JS │ gzip `108.18 kB`); `test:e2e`
  0; `install --frozen-lockfile` up to date; clean-copy guard **13/13**. Five pre-authorized
  `DR-69 B`/`DR-69 E` QA guard adaptations confirmed in writing (additive, exact, stricter; diffs
  reported; nothing deleted or lowered). Opened non-blocking: **`B-05-02`** (root `pnpm test`
  measured in 2 of the 4 `NODE_ENV` values — `development`/`test` unmeasured, due at F02 QA and
  mandatory at the phase regression), **`B-05-03`** (phase-02 default 5 s runner timeout under
  heavy load; isolated 2372/2372 ×3, isolated-runner rule stays), **`B-05-04`**
  (`LocalAdapter` reads via `db.backendDB()` + raw `getAll()`; watch item for F02/F03). Commit
  authorized (`DR-69 D`): `phase-05: Dexie schema and local adapter over the nine base collections
  [F01]`, **explicit paths only, never `git add -A`**, `pnpm-lock.yaml` in this commit only, QA
  fresh-clone re-check folded into the single phase-end clone. **Next: F02** (five review tables +
  v1→v2 registry + persist helper + Settings banner). No production code, test, config or git write
  by PM; no escalation open; not blocked.
- **F02 — five review tables + v1→v2 migration registry + `requestPersistentStorage` + Settings banner
  — ACCEPT at rework loop 0** (gate `docs/reports/phase-05/features/F02-review-tables-migrations-persist-gate.md`;
  **DR-71**). QA verdict **PASS WITH NOTES**, **0 blocker / 0 major / 1 minor** (`D-05-F02-01` →
  **`B-05-05`**, owner Phase 09 Settings UI card, not a rework, not a commit blocker);
  **AC-F02-1 … AC-F02-12 all PASS**. Delivered `COLLECTION_NAMES` 9 → **14** (DR-67 order,
  Phase-4 head byte-identical) + frozen `REVIEW_COLLECTION_NAMES`; `STORAGE_SCHEMA_VERSION` **2**
  with an explicit v1 map, a v2 14-store map (all `'id, updatedAt, deletedAt'`) and registry `{2}`
  (data no-op, validated **before** registration: `RangeError` naming the key for `3`, `2.5`, `1`,
  zero descriptors); genuine raw-Dexie **v1 database** (9 stores, rows in all nine incl. tombstones)
  reopened to v2 with every row deep-equal, five new tables empty, upgrade once, second open no-op,
  fresh DB directly at v2; review CRUD + round-trip in all five tables (nested payloads, 5 000-char
  note, `<script>`/`\u0000`/`\u001f`/`\u007f` as data); `requestPersistentStorage` matrix
  (`true`→granted, `false`/`undefined`→denied, absence/throw/rejection→unavailable, non-boolean
  never granted, `this`-bound, never throws/logs/no network); one `role="status"` `<p>` with the
  byte-exact DR-67 text on `'denied'` only, once per mount across re-renders. `packages/storage/src`
  **14** files (unchanged), runtime surface **12** (measured). Measured (QA, reproduced): phase-05
  runner **19 files / 399** (f02-only 10 / 230), `f02-source-scan` **47/47** ×2, `f02-persist-banner`
  **24/24** zero `not ok`, `packages/storage` **138/138**, `apps/web` **195/195**, root `pnpm test`
  **68 / 2063** ×4 `NODE_ENV`, `tests/f01` **58/58**, `tests/f03` **76/76**, `tests/f06` **56/56**,
  phase-02 node **268/268** + isolated vitest **47 / 2372**, typecheck **8** `Done`, lint/format 0,
  e2e 0, build **348.71 kB** │ gzip **108.40 kB** (N-2 → **`DR-69 C` baseline re-pinned**, `DR-71`).
  QA-owned repairs under `DR-69 E` confirmed in writing (3 over-broad scan arms, 6 banner-harness
  bugs, `DR-69 B` re-pins); **G-class card omission CLOSED on the spot** —
  `tests/phase-02/f01-…/f01-workspace-manifest.test.mjs` (QA-only, exact/stricter, PM file review);
  **`B-05-02` CLOSED** (all four `NODE_ENV` values now measured). Gate directive: F03 QA + the phase
  regression run the **whole** `tests/f04` suite (expected **122/122**), not only
  `dependency-contract.test.mjs` (9). Commit authorized (`DR-69 D`):
  `phase-05: review tables, v1→v2 migration registry, persist helper [F02]`, explicit paths only,
  never `git add -A`; `pnpm-lock.yaml`/`packages/storage/package.json`/`tsconfig.json` stay out;
  QA fresh-clone re-check folded into the single phase-end clone. **Next: F03** (FileExport).
  No production code, test, config or git write by PM; no escalation open; not blocked.
- **F03 — FileExport: export all fourteen collections with `sha256:` checksum, validated import with
  dry-run summary, corrupt/mismatched reject with no data change — ACCEPT at rework loop 0**
  (gate `docs/reports/phase-05/features/F03-file-export-import-gate.md`; **DR-72**). QA verdict
  **PASS WITH NOTES**, **0 blocker / 0 major / 2 minor** (both QA-owned, pre-existing: `D-05-F03-01`
  → **`B-05-06`**; `D-05-F03-02` → **fixed QA-only this round, CLOSED**); **AC-F03-1 … AC-F03-12 all
  PASS**. Delivered `file-export.ts` (`ImportValidationError`, `canonicalExportJson`, `checksumOf`,
  `exportAll`, `importAll`) + `LocalAdapter.export`/`import` delegation with
  `STORAGE_FILE_EXPORT_PENDING` removed; `packages/storage/src` **14 → 16** files, runtime surface
  **12 → 16** names (measured). Checksum cross-checked against an independent node `createHash`
  implementation; 52-arm validation matrix (field paths only, no payload leak, byte-identical data
  after every rejection); injected write failure rolls back with the original error re-thrown by
  identity; round-trip `export → deleteDatabase → import → export` checksum-identical over 14
  collections incl. tombstones, nested review payloads and hostile text; 7 000-record volume
  boundary. Measured (QA, reproduced): phase-05 runner **29 files / 553** ×2 (f03-only 10 / 152),
  phase-05 `node --test` surface **148/148** ×2 zero `not ok` (`f01-source-scan` **36**,
  `f02-source-scan` **49** — re-pinned numbers), `packages/storage` **8 / 169**, root `pnpm test`
  **69 files / 2094 tests** (`NODE_ENV` unset + `production`; the four-value matrix is mandatory in
  the phase regression), `tests/f01` **78/78**, `tests/f03` **76/76**, `tests/f04` **whole
  122/122**, `tests/f06` **56/56**, `tests/f07` **56/56**, phase-02 node **269/269** + isolated
  vitest **47 / 2372**, typecheck **8** `Done`, lint/format 0, e2e 0, build **348.71 kB** │ gzip
  **108.40 kB** = `DR-71` baseline (unchanged). **`B-05-01` CLOSED** (independent bite proof);
  `REQ-F03-10` ruled as one bullet per README block (AC-mandated, `f03-readme` 10/10 + `f11` 19/19 +
  `f07` 56/56); `crypto` `FORBIDDEN` entry replaced by a **stricter** dedicated arm (`DR-70` item 3
  honoured). QA-owned repairs under `DR-69 E` confirmed (2 F03 fixture bugs, 5 stale Phase-05 scan
  arms — nothing deleted or lowered). Opened **`B-05-06`** (F06 root-commands aggregate flake, QA-owned,
  watch item at the regression) and **`B-05-07`** (F03 uncommitted → commit authorized:
  `phase-05: file export and validated import [F03]`, explicit paths only, never `git add -A`;
  `pnpm-lock.yaml`/`packages/storage/package.json`/`tsconfig.json` stay out). **All three Phase 05
  features are ACCEPT.** **Next: commit F03, then QA's full Phase 05 regression + the single phase-end
  fresh `git clone`, then PM `phase-report.md` + `phase-gate.md` → `awaiting_owner`** (owner gate
  required; no `OWNER_APPROVED.md`, nothing merged, no milestone tag). No production code, test,
  config or git write by PM; no escalation open; not blocked.
- **Phase 05 completion evidence (`DR-73`, 2026-12-22):** QA full Phase 05 regression **PASS WITH
  NOTES**, **0 product defects**, fresh clone **outside** the repo at
  **`a959b4c8a0db3145455f4c31a8277da9336538e2`** (branch `phase-05-local-database`; three commits
  `3f1a117` F01 · `cdef174` F02 · `a959b4c` F03; range **92 files, `+19 300/−148`**) —
  clone `git status --porcelain` 0 lines before and after every command; commit leak check 0;
  `pnpm install --frozen-lockfile` 0 (`Done in 536ms`); `pnpm lint` 0; `pnpm format:check` 0;
  `pnpm typecheck` **8** `Done`; `pnpm test` **69 files / 2094 tests** ×4 `NODE_ENV` (`unset`,
  `development`, `test`, `production`); `pnpm build` = **`DR-71` baseline unchanged**
  (`index-ByYKfX4s.js` 348.71 kB │ gzip 108.40 kB, precache 7 / 348.36 KiB); `pnpm test:e2e` 0;
  `wrangler deploy --dry-run` 0 (**no deploy, no secret command**); `tests/f01` **78/78** (exact flat
  **16**-file `packages/storage/src` set, **16**-name surface), f02 38, f03 76, f04 **whole 122/122**,
  f05 89, f06 56, f07 56 → **515/515** sequential zero `not ok`; phase-02 `node --test` **269/269** +
  isolated Vitest **47 / 2372** (3 of 4 runs); phase-03 `node --test` **207/207** + isolated Vitest
  **44 / 742**; phase-04 isolated runner **48 / 1100** (2 of 3 runs); phase-05 isolated runner
  **29 / 553** ×3 + `node --test` **148/148** ×2; `packages/storage` **8 / 169**; **15 independent
  spec-derived probe assertions ×3 runs**. **2 minor QA-owned runner flakes, no product defect:**
  `D-05-R-01` → **`B-05-08`** (phase-02 runner 5 s default timeout; slowest test 3 444 ms),
  `D-05-R-02` → **`B-05-09`** (phase-04 runner load flake; both arms green standalone 17/17 and 8/8) —
  nothing retried until green, no timeout raised, no assertion changed. **Backlog: `B-05-07` CLOSED**
  (F03 commit + the single phase-end clone discharged every commit/clone item); `B-05-01`/`B-05-02`
  stay closed and were re-verified; **open non-blocking:** `B-05-03` (Phase-02 runner timeout, now with
  a recorded regression occurrence), `B-05-04` (`backendDB()` seam, watch item only), `B-05-05`
  (**owner Phase 09 Settings UI**), `B-05-06` (not reproduced), `B-05-08`, `B-05-09`. **`OA-08` opened**
  (`docs/reports/owner-actions.md` §"Phase 05 owner review") — confirm or override **DR-65 … DR-73**
  incl. escalation **`E-05-01`/`DR-68`** (hand-written fail-closed import validation instead of `zod`
  in `packages/storage`; recommended default **B**), acknowledge `B-05-05` (Phase 09) and the **time
  overrun**. **Time: the 4 h active target was EXCEEDED and is recorded — measured span
  `2026-12-21 19:15:45` → `2026-12-22 10:22:49` = 15 h 07 min wall clock**; per-checkpoint active
  minutes were not instrumented, so no smaller active figure is claimed; standing rule for Phase 06
  onward: log active minutes per checkpoint. **Next action: STOP — owner review of Phase 05**
  (`phase-gate.md`, `phase-report.md`, `phase-regression-report.md`, `OA-08`); only the owner writes
  `OWNER_APPROVED.md` (`Authorized next phase: 06`), after which the orchestrator merges the branch into
  `integration` (**no milestone tag**). No code, test, config or git write by PM; no escalation open;
  not blocked.
- Phase 04 (historical record, **approved by the owner 2026-12-21**): **04 — planner (template engine and plan generator)** — **`awaiting_owner`** (phase
  complete, **stopped for owner review**): **all seven features ACCEPT** (F01, F02, F05, F06, F07 at
  rework loop 0; **F03 and F04 at rework loop 1**, both rounds closed); **QA Phase 04 full regression
  PASS, 0 defects, clean clone at `e0862d4`** (`docs/reports/phase-04/phase-regression-report.md`);
  **`phase-report.md` + `phase-gate.md` written (DR-64)**; **owner gate REQUIRED; no
  `OWNER_APPROVED.md`, nothing merged into `integration`, no milestone tag** (`m1-ready` is only
  eligible after Phase 11 owner approval). Branch `phase-04-planner` (created from `integration` after
  the Phase 03 owner approval, `docs/reports/phase-03/OWNER_APPROVED.md`, 2026-12-17, "Authorized next
  phase: 04") at `e0862d4` (`phase-04: README Phase 4 refresh [F07]`); seven Phase 04 commits
  `c8931d9` F01 · `5ddd74f` F02 · `8fdb9b8` F03 · `88e660d` F04 · `cef4551` F05 · `bbdb127` F06 ·
  `e0862d4` F07. Plan `docs/reports/phase-04/plan.md`; state
  `docs/reports/phase-04/state.md` (`awaiting_owner`); report `docs/reports/phase-04/phase-report.md`;
  gate `docs/reports/phase-04/phase-gate.md`; features
  `docs/reports/phase-04/features/F01…F07-*.md`; decisions **DR-49 … DR-64**; backlog **`B-04-05`**,
  **`B-04-06`**, **`B-04-08`**, **`B-04-09`**, **`B-04-11`**, **`B-04-12`**, **`B-04-13`**, **`B-04-14`**,
  **`B-04-15`**, **`B-04-16`**, **`B-04-19`**, **`B-04-20`** stay open non-blocking with later-card
  owners; **`B-04-01`, `B-04-02`, `B-04-03`, `B-04-04`, `B-04-07`, `B-04-10`, `B-04-17`, `B-04-18`
  and `B-04-21` are CLOSED** on the single clone at `e0862d4`; **`B-03-01`** closed at the F07 gate;
  **`B-02-10`** and **`B-03-11`** discharged (F04), `B-02-08`'s Phase 4 half CLOSED (Phase 8 half
  open).
- **Phase 04 completion evidence (DR-64):** QA full regression **PASS**, **0 defects**, clean clone at
  `e0862d4bfb42b5a3acda3735f6d096601bd38c46` — clone `git status --porcelain` 0 lines before and after
  every command; `pnpm install --frozen-lockfile` 0; `pnpm lint` 0; `pnpm format:check` 0;
  `pnpm typecheck` **8** `Done`; `pnpm test` **64 files / 1951 tests** ×4 `NODE_ENV` (`packages/planner`
  **9 / 466**); `pnpm build` = pinned baseline (0.57 kB HTML / 7.22 kB CSS / 348.14 kB JS gzip
  108.18 kB / precache 7 entries 347.71 KiB); `pnpm test:e2e` 0 (Phase 9 notice);
  `wrangler deploy --dry-run` 0 (**no deploy, no secret command**); `tests/f01` **78/78** (exact flat
  **17**-file planner `src`, **9**-name surface), `tests/f02` 38/38, `tests/f03` 76/76, `tests/f04`
  **121/121**, `tests/f05` 89/89, `tests/f06` 56/56, `tests/f07` 56/56 → Phase 01 **514/514**
  sequential (`--test-concurrency=1`), zero `not ok`; Phase 02 `node --test` **265/265** zero `not ok`
  + isolated Vitest **47 / 2371**; Phase 03 `node --test` **71 suites / 207 tests** zero `not ok` +
  isolated Vitest **44 / 742**; **isolated Phase 04 runner 48 files / 1100 tests ×3**; plus **43
  independent spec-derived probe assertions ×3**, stable across `NODE_ENV` × `TZ` (owner plan **30
  weeks**, recovery **4/8/12/16/20/24**, taper **14 / 10 / 6** km, owner snapshot byte-identical,
  `rebaselinePlan` freezing the past). **`D-04-F06-1`/`B-04-19` and `D-04-F03-2`/`B-04-08` did not
  reproduce** — nothing was changed in either. Regression notes **N-R-01 … N-R-10** ruled; **N-R-03**
  (`rebaselinePlan` re-paces future weeks from `newVdot` with **no reconstructed goal blend**, DR-50
  A9) is flagged for the owner. **Next action: STOP — owner review** (`OA-07` in
  `docs/reports/owner-actions.md` §"Phase 04 owner review"); only the owner writes
  `OWNER_APPROVED.md`. No production code, test, config or git write by PM; no escalation open.
- **F07 — `README.md` Phase 4 refresh (`B-03-01`) — the last Phase 04 feature** — **ACCEPT at rework
  loop 0** (gate `features/F07-readme-phase4-refresh-gate.md`, **DR-63**). QA verdict **PASS WITH
  NOTES**, **0 blocker / 0 major / 0 minor**, **AC-F07-1 … AC-F07-8 PASS**; nothing waived, nothing
  backlogged in place of a fix, **no rework round consumed**. Delivered `README.md` only (`git diff
  --numstat` `30 9`, **7 hunks**) inside the three permitted regions: the opening summary (names
  `packages/fitness`, `packages/planner` and `templates/`, states the **derived** placeholder count
  **2**, drops the stale "four placeholder packages" / "no training logic ships yet" claims, keeps the
  plain no-UI/storage/import/rule-engine/AI sentence), the `## Workspace layout` block (four real
  packages described, one `templates/` entry = directory line + file line naming both
  `marathon-2day-v1` files, `coach-engine/` and `agent/` byte-identical) and `## What exists after
  Phase 4 — and what does not exist yet` (four real / two placeholder, fitness + planner bullets,
  training bullet reduced to `Phases 5–11`). No code, script, config, manifest, lockfile or
  `templates/**` change; the developer edited no `tests/**` file. **The Phase 02 F11 adaptation is
  confirmed in writing as authorized QA-only, scoping-only and stricter**: the three validators
  (`checkSummary`, `checkLayout`, `checkWhatExists`) re-pinned to the **derived** inventory, the exact
  remaining-line `deepEqual` plus exactly two `templates/` lines, the derived later range, the
  required still-missing list and the non-empty does-not-exist block, with every Phase 1 bullet
  verbatim, the five other validators and seven helpers byte-identical, all 12 negative controls kept
  (3 anchor re-points each re-pinning the new positive fact), the fixture and `tests/f07/**`
  untouched, DR-55 (1)-(5) satisfied. Measured: F07 QA suite **15/15**; `tests/f07` **56/56**;
  adapted F11 **19/19 ×3** zero `not ok` (red-first 12/7, exactly the disclosed seven);
  `tests/phase-02` **265/265** zero `not ok`; `pnpm test` **64 files / 1951 tests** ×4 `NODE_ENV`
  (planner **9 / 466**); `pnpm typecheck` **8** `Done`; install/lint/format 0; build = pinned baseline;
  `test:e2e` 0; `tests/f01` **78/78**, `f02` 38/38, `f03` 76/76, `f04` **121/121**, `f05` 89/89,
  `f06` 56/56, `f07` 56/56 (**514/514** sequential); isolated Phase 02 **47 / 2371**; isolated Phase 03
  **44 / 742** + `node --test` **71 suites / 207 tests**; isolated phase-04 runner **48 files / 1100
  tests** (3/6 passes `1100/1100`, 3/6 `1099/1100` = `D-04-F06-1`). Notes N-01 … N-05 ruled (**N-01**
  AC-F07-7's predicted phase-02 denominator 264 → **265** as measured; **N-02** `D-04-F06-1` /
  `B-04-19` **deferred to the phase regression policy**; N-03 dev Known Gaps reproduced; N-04
  word/digit count wording accepted; N-05 `templates/` = two layout lines, inside scope and positively
  pinned). **`B-03-01` CLOSED**; **`B-04-21`** (F07 commit `phase-04: README Phase 4 refresh [F07]`,
  explicit paths only, never `git add -A`, + the fresh-clone re-check that closes the whole one-clone
  group `B-04-01`, `B-04-02` clone half, `B-04-03`, `B-04-04` clone half, `B-04-07`, `B-04-10`,
  `B-04-17`, `B-04-18`) **AUTHORIZED**, with the **F07-era** numbers superseding the F06-era ones.
  **All seven Phase 04 features are ACCEPT** — the phase is **not** complete yet: the F07 commit, the
  QA full phase regression (phase-04 runner isolated) and the PM `phase-report.md` / `phase-gate.md`
  are outstanding. No production code, test, config or commit by PM; no escalation open.
- **F04 — `generatePlan` + the four warnings** — **ACCEPT at rework loop 1 (round 2); the loop is
  spent and closed, not blocked** (gate `features/F04-generate-plan-gate.md` §R2, **DR-59**). QA round 2
  verdict **PASS WITH NOTES**, **0 blocker / 0 major / 1 minor** (`D-04-F04-3`), **AC-F04-1 … AC-F04-14
  PASS**; phase-04 runner **34 files / 837 tests** green ×3; F04 suite **11 files / 217 tests** green ×3;
  `pnpm test` **61 files / 1844 tests** ×4 `NODE_ENV` (planner **6 / 359**); `tests/f01` **78/78**,
  `tests/f04` **121/121**, `tests/f05` **89/89**, `tests/f02` 38/38, `tests/f03…f07` **398/398**
  sequential; phase-02 **265/265** zero `not ok` + isolated **47 / 2371**; isolated Phase 03 **44 / 742**
  + **71 suites / 207 tests** zero `not ok`; install/lint/format 0, `pnpm typecheck` **8** `Done`, build =
  pinned baseline. Delivered `packages/planner/src/generate-plan.ts` + `generate-plan.test.ts` + the
  additive barrel/`index.test.ts` names → `src` **10 → 12**, runtime surface **6 → 7**; the developer
  edited no `tests/**` file. **`D-04-F04-1` (R-01, AC-F04-4 / AC-F04-13) CLOSED** — the three round-1
  reds flipped PASS **unedited**, 277 → **0** grid violations, `every=2 / factor=0.5` week 2 **6.5**,
  week 18 **7.6**, `recoveryViolations ≡ []`, pins unmoved (week 1 = 18.0, week 4 = 14.7, week-17 long
  15.2). **`D-04-F04-2` (R-02, AC-F04-3 / AC-F04-14) CLOSED** — the 26 km fixture now yields week 6 =
  **26.1** km with the long run at the reachable floor, both bounds satisfied, the QA re-baseline exactly
  the two authorized files (215 → 217 tests) with two added bite controls. **`D-04-F04-3` (minor) CLOSED
  as a card clarification (`B-04-11`)** — the `shrinkWeekToCap` "retained class" (a template session
  whose own fixed segments hold it above 0.1 km keeps the template targets) is compliant: AC-F04-14's
  floor clause means the **reachable** minimum and the shrink stops at the first point where **(c1)**
  holds, so template-authored volume already inside (c1)/(c2) is not shrunk further (a literal reading
  would contradict the same sentence's stop rule, require 4.1 km where the template declared 13 km, and
  contradict AC-F04-13's pinned default week-17 long **15.2** km — the same fixture shape). Nothing
  binding moved (cap, c1, c2, **0.11** km, floors, the two original exceptions, four warning codes, the
  26 km arm's `26.1` / floor list / `≤ 26.2` / both controls byte-unchanged); **no code change, no test
  change** at this gate. **`B-04-10` — F04 commit AUTHORIZED** (`phase-04: generate plan [F04]`, explicit
  paths only, never `git add -A`) + QA fresh-clone re-check, which also closes `B-04-01`, `B-04-02`
  (clone half), `B-04-03`, `B-04-04` (clone half) and `B-04-07`. No production code, test, config or
  commit by PM; no escalation open; no rework loop 2.
- **F06 — `diffPlans` + `rebaselinePlan`** — **ACCEPT at rework loop 0** (gate
  `features/F06-diff-and-rebaseline-gate.md`, **DR-62**). QA verdict **PASS WITH NOTES**, **0 blocker /
  0 major / 1 minor** (`D-04-F06-1` — QA-owned **pre-existing** F01 arm, **not** F06 code → **`B-04-19`**),
  **AC-F06-1 … AC-F06-10 PASS**; nothing waived, nothing backlogged in place of a fix, **no rework round
  consumed**. Delivered `packages/planner/src/diff.ts` (**397** lines — `diffPlans` + `SessionDiff`/
  `WeekDiff`/`PlanDiff`; weeks by `weekNo`, sessions by `(day, slot, id)`, `changedFields` in the
  REQ-F06-2 order, `before`/`after` field-by-field deep copies) and `rebaseline.ts` (**288** lines —
  `rebaselinePlan(plan, newVdot, now)`: `week.startDate <= now` passes through untouched, every future
  week re-priced from `trainingPaces(newVdot)` + the label's own `±N s` offset for the six VDOT tokens
  only, `version + 1`, `updatedAt = ${now}T00:00:00.000Z`, every other envelope field verbatim,
  `planSchema.parse`, `diff = diffPlans(plan, newPlan)`), one colocated test per module (**27** + **66**),
  the additive barrel lines and `index.test.ts` names; `packages/planner/src` **13 → 17**, runtime
  surface **7 → 9**; **`generate-plan.ts` untouched** and **`generatePlan` output-neutral** (REQ-F06-7's
  label form was already the delivered behaviour; the QA-owned F05 snapshot was **not** regenerated —
  `f05-owner-snapshot` **22/22**). **Evidence:** the frozen past proven at the mid-plan, week-start,
  ±1-day, all-future and all-past boundaries **and on the real owner plan** (17 of 30 weeks
  byte-identical, `changedWeeks` exactly `18…30`); three delivered-code mutants killed (frozen-week
  `<=` → `<`, dropped version bump, dropped label offset; restored copy 156/156); F06 suite **8 files /
  156 tests ×3 isolated, zero flakes**; isolated phase-04 runner **47 files / 1085 tests** (**20/22**
  runs `1085/1085`, **2/22** `1084/1085` = `D-04-F06-1` only); `pnpm test` **64 files / 1951 tests** ×4
  `NODE_ENV` (planner **9 / 466**); `tests/f01` **78/78**, `tests/f04` **121/121**, `tests/f05`
  **89/89**, `tests/f06` 56/56, `tests/f07` 56/56; phase-02 **265/265** zero `not ok` + isolated **47 /
  2371**; isolated Phase 03 **44 / 742** + `node --test` **71 suites / 207 tests** zero `not ok`;
  install/lint/format 0; `pnpm typecheck` **8** `Done`; build = pinned baseline. **`DR-55` (1)-(5)
  confirmed for all twelve** extended pin files (exact sets, nothing lowered, both new runtime names in
  every exact barrel array — `f05` correctly carrying none — bite controls still biting, per-assertion
  diffs reported). **`D-04-F06-1` BACKLOGGED as `B-04-19`, not stabilized now** (2/22 exhaustive-isolated
  reds, green isolated 17/17 ×3 and in 19 later runs, arm byte-unchanged, no AC depends on it; the F03
  gate §4 / DR-57 D load-headroom policy extended — isolated runner at the phase regression, QA-only
  headroom fix there if it reproduces, claims in both forms). Notes N-01…N-06 and dev assumptions 1-10
  ruled (whole-week add/remove `changedFields: []` recorded as the PM default; the `version`
  safe-integer throw is REQ-F06-9's own clause, so **`B-02-10` stays discharged**; N-03 →
  **`B-04-20`**). **`B-04-18` — F06 commit AUTHORIZED** (`phase-04: diff and rebaseline [F06]`, explicit
  paths only, never `git add -A`) + QA fresh-clone re-check, which also closes `B-04-01`, `B-04-02`
  (clone half), `B-04-03`, `B-04-04` (clone half), `B-04-07`, `B-04-10` and `B-04-17` (the **F06-era**
  numbers supersede the F05-era ones). **Next: F07 — `README.md` Phase 4 refresh (`B-03-01`), the last
  Phase 04 feature.** No production code, test, config or commit by PM; no escalation open; not blocked.
- **F05 — built-in `templates/marathon-2day-v1.{json,csv}` + owner plan snapshot** — **ACCEPT at rework
  loop 0** (gate `features/F05-builtin-marathon-template-gate.md`, **DR-61**; the pre-QA `DR-60` rulings
  are discharged). QA verdict **PASS WITH NOTES**, **0 blocker / 0 major / 0 minor** — the delivery has
  **no defect** at all; its only defect was the card's own, corrected **before** QA by `DR-60 B` (loop
  stayed 0) — **AC-F05-1 … AC-F05-9 PASS**. Accepted:
  `templates/marathon-2day-v1.json` (**4 573 B**, §4.1 header verbatim + **13** sessions),
  `templates/marathon-2day-v1.csv` (**896 B**, header + **13** rows, LF, comma-free cells),
  `packages/planner/src/builtin-template.test.ts` (**12** colocated tests, the **only** `node:` importer,
  `import.meta.url` paths) and the QA-owned owner snapshot
  (`tests/phase-04/f05-builtin-template/owner-plan.snapshot.json`, **75 222 B**); `src` **12 → 13**,
  runtime surface stays **7**, no `tests/**` edit by the developer. Measured (QA, independently
  reproduced): phase-04 runner **34 / 837 with the 12 authorised reds → 39 files / 927 tests green ×3**;
  `pnpm test` **62 files / 1856 tests** ×4 `NODE_ENV` (planner **7 / 371**); `tests/f01` **76/78 →
  78/78**; `tests/f04` **121/121**; `tests/f05` **89/89**; phase-02 **265/265** zero `not ok` + isolated
  **47 / 2371**; Phase 03 **44 / 742** + `node --test` **71 suites / 207 tests** zero `not ok`;
  install/lint/format 0; `pnpm typecheck` **8** `Done`; build = pinned baseline.
  **`DR-60 A` landed exactly as authorised** (PM read the guard: `NODE_FS_SEAM_FILE` /
  `NODE_FS_SEAM_SPECIFIER` / `isNodeFsSeam` at `tests/f01/workspace-contract.test.mjs:551-554`, only that
  file's `node:` arm exempt so `zod`/`dexie`/`hono` still bite, allowance positive-pinned to exactly
  `['node:fs']`, allowlist arm + `files.length >= 8` floor unchanged) and **`DR-55` (1)-(5) confirmed for
  all seven** edited QA files (exact flat sets, nothing lowered, no new runtime symbol — the four barrel
  pins correctly unedited at **7**, all bite controls kept plus **four** bite proofs, per-assertion
  before → after diffs); the `ALLOWED_PRODUCTION_PATHS` **+3** confirmed additive. Notes ruled:
  **N-01** strides week emits a quality session with zero `targets` → **`B-04-14`**; **N-02** the 30 km
  peak is reached in week 18 and held to week 27 (ramp is §4.1 verbatim: 13 + 17; share warning fires) →
  **`B-04-15`**; **N-03** the week after the half test holds the 30 km long run → **`B-04-16`**; **N-04**
  `B-04-12`/`B-04-13` confirmed; **N-05** the snapshot is a regression lock — **standing rule: F06 must
  be output-neutral for `generatePlan`**, a legitimate change regenerates it with the reason in the F06
  gate + before → after; **N-06** the CSV's `format:check` invisibility accepted → folded into
  **`B-04-06`**. **`B-04-17`** (F05 commit `phase-04: built-in marathon template and owner snapshot
  [F05]`, explicit paths only, never `git add -A`, + the fresh-clone re-check) **AUTHORIZED**; that one
  clone **closes `B-04-01`, `B-04-02` (clone half), `B-04-03`, `B-04-04` (clone half), `B-04-07`,
  `B-04-10` and `B-04-17`**, and the F05-era expected numbers **supersede** the earlier per-feature ones.
  **Next: F06 — `diffPlans` + `rebaselinePlan`** (PM plans the feature; `src` 13 → 17, surface 7 → 9) —
  discharged: **F06 ACCEPT at rework loop 0 (DR-62)**, planner `src` **17** files, barrel **9** names,
  `generatePlan` output-neutral; **F07 is now current**.
  No production code, test, config or commit by PM; no escalation open; not blocked.
- **Feature order (Phase 04):** F01 planner skeleton + workspace links + `PLANNER_LIMITS` → F02
  pace-token grammar + expression parser → F03 `parseTemplate(json | csv)` → F04 `generatePlan` +
  warnings → F05 built-in `templates/marathon-2day-v1.{json,csv}` + owner snapshot → F06 `diffPlans`
  + `rebaselinePlan` → F07 `README.md` refresh (`B-03-01`).
- **F01 — `packages/planner` skeleton, workspace links, `exports` keys, `PLANNER_LIMITS`** —
  **ACCEPT at rework loop 0** (DR-52). Delivered `packages/planner/package.json` (exactly
  `@coach/shared` + `@coach/fitness` as `workspace:*`, no dev/peer/optional, no `zod`),
  `packages/planner/src/{config,config.test,index,index.test}.ts` (deep-frozen `PLANNER_LIMITS` with
  the **10** contracted keys, relative re-export barrel, `PACKAGE_NAME` retired), one additive
  `"exports": { ".": "./src/index.ts" }` key in `packages/shared/package.json` and
  `packages/fitness/package.json`, `pnpm-lock.yaml` planner importer only — no new external
  dependency (DR-49). Evidence (QA-run, as measured): `pnpm install --frozen-lockfile` 0; `pnpm lint`
  0; `pnpm typecheck` **8** `Done`; `pnpm test` **57 files / 1503 tests** ×4 `NODE_ENV`
  (`packages/planner` 2 files / 18 tests); `pnpm format:check` 0; `pnpm build` = pinned baseline
  (`dist/index.html` 0.57 kB, CSS 7.22 kB, JS 348.14 kB │ gzip 108.18 kB, precache 7 entries /
  347.71 KiB); `tests/f01` **78/78** (exact flat **4**-file planner `src` set, runtime surface
  `['PLANNER_LIMITS']`), `tests/f04` **121/121**, `tests/phase-02` `node --test` **265/265** with
  zero `not ok`, isolated Phase 02 Vitest **47 files / 2371 tests**, isolated Phase 03 QA **44 / 742**,
  isolated Phase 04 QA **5 files / 53 tests ×3**; seven guard-bite mutations fail closed. The four
  pre-authorized DR-49 §C QA guard adaptations landed and are **confirmed in writing** (DR-52 D;
  the quote-tolerant lockfile key regex is scoping, not weakening). **PM documents corrected at
  this gate:** AC-F01-4 **11 → 10** keys + AC-F01-6 measured counts (DR-52 C); **`D-04-F01-01`
  resolved PM-doc-side — `docs/reports/owner-actions.md` rows `OA-01`/`OA-02`/`OA-03` back to
  `pending — not yet reported by the owner`, a QA guard adaptation of `AC-F05-11` REJECTED as a
  weakening (DR-52 B; standing rule: an owner action is discharged only by an explicit owner report,
  never by a phase approval alone; `OA-06`'s row corrected to discharged on the owner's explicit
  note)**; `OA-04` still pending for Phase 12. **`B-04-01`** (F01 uncommitted → commit
  `phase-04: planner skeleton, workspace links, PLANNER_LIMITS [F01]`, **explicit paths only, never
  `git add -A`**, AUTHORIZED) + QA fresh-clone re-check (clone clean; install 0; lint 0;
  `pnpm typecheck` **8** `Done`; `pnpm test` **57 / 1503** ×4 `NODE_ENV`; format 0; build = pinned
  baseline; `test:e2e` 0; `tests/f01` **78/78**, `tests/f02` 38/38, `tests/f03…f07` **398/398**
  sequential → Phase 01 **514/514**, in particular **`tests/f05` 89/89** after the DR-52 row
  correction; `tests/phase-02` **265/265** zero `not ok` + isolated **2371/2371**; Phase 03 isolated
  **742** + node **207**; Phase 04 isolated **5 / 53**). **`B-04-02`** (the `D-04-F01-01` doc
  correction) closed on the doc edit, QA re-verification outstanding — **both must close before the
  Phase 04 gate**. **DR-52 G forward corrections:** F02 Allowed Files "(additive: two entries)" →
  **three**; DR-51 B runtime surface **8 → 9** names at the phase gate (1 → 4 → 6 → 7 → 7 → 9); the
  stale `tests/f01` **77/77** prediction in the F02…F06 cards → **78/78**.
- **F03 — `parseTemplate(json | csv)`** — **ACCEPT at rework loop 1 (round 2); rework loop 1/3 spent
  and closed, not blocked** (gate `features/F03-parse-template-gate.md` §1-§7; **DR-57** supersedes the
  round-1 **DR-56** SEND BACK; card `features/F03-parse-template.md` carries the REQ-F03-6
  clarification, **AC-F03-12** and the `taperWeeks`/`MAX_TAPER_WEEKS = 16` note). Delivered
  `packages/planner/src/parse-template.ts` + `parse-template.test.ts`, the additive barrel lines and
  `index.test.ts` names: `packages/planner/src` **8 → 10** files, runtime surface **4 → 6** names
  (`TemplateValidationError`, `parseTemplate` + four erased types); rework 1 added the module-private
  `parseRowDistanceCell` only — **no new export, file, import, signature or runtime name**. The
  developer edited **no** `tests/**` file at any point and flagged the reds and the card-silent mapping
  instead. **QA verdict (round 2) PASS WITH NOTES, 0 blocker / 0 major / 0 open F03 minor, AC-F03-1 …
  AC-F03-12 all PASS, `D-04-F03-1` CLOSED.** QA closed the 11 point-in-time reds under DR-55 (6
  card-named `f01` + 5 unnamed `f02` — `G-04-F03-01`, the `G-04-F02-01` class, **no rework loop
  consumed**) and discharged the DR-54 AST-import fix (`B-04-04`, F01 phase-04 suite **57/57** — DR-54
  predicted 56, the +1 is its own required bite control). QA-measured (round 2): install 0; lint 0;
  `pnpm typecheck` **8** `Done`; `pnpm test` **60 files / 1765 tests** ×4 `NODE_ENV` (planner **5 /
  280**); format 0; build = pinned baseline; `tests/f01` **78/78**; `tests/f04` **121/121**;
  `tests/f05` **89/89** zero `not ok`; `tests/phase-02` **265/265** (69 suites) zero `not ok` +
  isolated **47 / 2371**; isolated Phase 03 **44 / 742** + `node --test` **71 suites / 207 tests** zero
  `not ok`; F03 QA suite **12 files / 281 tests** green (round-1 set **11 / 243**); **phase-04 runner
  gate set 22 files / 581 tests — 581/581 ×3**, full set **23 / 619** (11 of 13 invocations).
  **`D-04-F03-1` CLOSED on evidence:** the CSV `distance_km` cell is validated **unconditionally** in
  `buildCsvSession` (`parse-template.ts:313-321`) **before** `buildCsvSegments` (`:323`) through the new
  module-private `parseRowDistanceCell` (`:417-426`), reusing the REQ-F03-5 predicate `isValidDistance`
  (`:573-597`, `PLANNER_LIMITS.distanceTokens` + `progress-<N>` `1..200`) and `DECIMAL_CELL_PATTERN`
  with only `Number.isFinite` added (no second regex, no re-declared vocabulary, no new import); an
  off-grammar token, a control character and an empty cell each yield **exactly one** `row <n>` issue
  with a fixed 72-char message (no user data) and `null` — nothing repaired or stripped; the mapping
  rule is unchanged (explicit `type:<distanceKm>` wins, a valid unused cell is discarded with no issue).
  QA's round-1 red test flipped **PASS unedited** (mtime predates the fix) and **fails** on a scratchpad
  copy with the round-0 fail-open restored (24 AC-F03-12 cases red) — the fix, not the test, is the
  change. Dev: +6 colocated cases (planner 274 → **280**), one assertion **relocated and made stricter**,
  red-first proven. **`D-04-F03-2`** (new, minor, **pre-existing QA-owned phase-04 test infrastructure,
  not F03 code**): the F01 `f01-guard-bite.test.ts` stale-lockfile subtest copies the tree and spawns a
  cold `pnpm install`, so it times out at 120 s in **2 of 13** full-parallel phase-04 runner invocations
  (**8/8 isolated, 3/3**; the other 22 files green, `618/619`) → **`B-04-08`** with the **Phase 04
  timeout policy** (timeout stays, no skip/retry/deletion/assertion change; runner claims reported in
  both forms; the phase regression runs the phase-04 runner isolated; a QA-only timeout-headroom raise
  or serialization is AUTHORIZED at the phase regression if it reproduces; the runner must be green in
  the form it is run at the gate). Round-2 notes N-10 … N-14 ruled (N-12 = QA's self-inflicted
  unformatted-file reds, self-disclosed and fixed on its own file only, re-measured 78/78 + 89/89);
  round-1 rulings N-01 … N-09 and dev assumptions 1-11 stand, rework assumptions 1-6 confirmed;
  **`B-02-08` Phase 4 half CLOSED** (Phase 8 half open with its owner); **`B-04-05`** and **`B-04-06`**
  stay open non-blocking; **`B-04-07`** (F03 commit `phase-04: parse template from JSON and CSV [F03]` +
  fresh-clone re-check) **AUTHORIZED** — explicit paths only, never `git add -A`. `B-04-01`, `B-04-02`
  (clone half) and `B-04-03` still due before the Phase 04 gate; **one clone closes all of them**.
- **F02 — pace-token grammar + named-function expression parser** — **ACCEPT at rework loop 0**
  (gate: `docs/reports/phase-04/features/F02-pace-tokens-and-expressions-gate.md`; **DR-54**). QA
  verdict **PASS WITH NOTES**, **0 blocker / 0 major**, **1 minor `D-04-F02-1`** (pre-existing
  QA-owned guard overreach in an F01 pin, **not F02 code**), **AC-F02-1 … AC-F02-8 all PASS**, F02 QA
  suite **6 files / 281 tests ×3 green, 0 flakes**. Delivered
  `packages/planner/src/{pace-token,expression}{,.test}.ts` + additive barrel and `index.test.ts`
  names: `packages/planner/src` **4 → 8** files, runtime surface `['PLANNER_LIMITS']` → **1 → 4**
  (`parsePaceToken`, `parseExpression`, `evaluateExpression`); a single anchored pace regex (eight
  tokens, signed offset `1…600 s`, `null` for everything else), a hand-written recursive-descent
  expression parser over the **closed six-variant** `ExpressionNode` union (incl. the DR-53 D
  `binary` node; `max`/`min` ≥ 2 args, `round` exactly 1; 500-char and depth-8 limits; no `eval`, no
  `Function`, no dynamic `RegExp`, zero imports) and a pure `typeof`-first evaluator with **no
  precedence logic** (`2 + 3 * 4` = 14 through the tree) that fails closed with `RangeError` and
  never mutates its inputs; the developer edited no `tests/**` file and flagged both gaps pre-gate.
  Measured (QA-run): install 0; lint 0; `pnpm typecheck` **8** `Done`; `pnpm test` **59 files / 1704
  tests** ×4 `NODE_ENV` (planner project **4 / 219**: config 15, index 5, pace-token 73,
  expression 126); format 0; build = pinned baseline; `tests/f01` **78/78**, `tests/f04` **121/121**
  (`dependency-contract` 8/8), **`tests/f05` 89/89 with zero `not ok`** (`D-04-F01-01` closure
  reproduces — the `B-04-02` working-tree half), Phase 02 `node --test` **265/265** zero `not ok` +
  isolated Vitest **47 / 2371**, isolated Phase 03 QA **44 / 742** + `node --test` **71 suites / 207
  tests** zero `not ok`, phase-04 runner **11 files / 337 tests — 336 passed, 1 failed
  (`D-04-F02-1`)**. **DR-53 confirmed in writing** by DR-54 (the five QA-only test edits are
  scoping-only, additive and stricter; **DR-53 C** in F03…F06; **DR-53 D** satisfied by the delivered
  six-variant AST, no precedence logic, malformed `binary` → `RangeError`); notes N-01 … N-07 ruled
  (**N-05** cosmetic describe-title fix authorized, **N-07** DR-53 A's red count six → **seven**
  measured); **`G-04-F02-01` CLOSED**, no rework loop consumed. **`D-04-F02-1` — fixed now, QA-only
  (DR-54), NOT backlog-only:** the `f01-package-and-purity.test.ts` import arm scanned raw text and
  false-positived on the string literals AC-F02-4 requires (`require("fs")` / `import("fs")`); the
  authorized form is **TypeScript-AST import detection** over the same exact 8-file set (string
  literals ignored by construction — **stricter**; naive literal-stripping rejected as vacuous) plus a
  bite control and the cosmetic title correction — closure = F01 phase-04 suite **56/56**, phase-04
  runner green (337 expected, as measured) ×3, `tests/f01` **78/78**, **before the Phase 04 gate**,
  tracked as **`B-04-04`** and carried in the F03 card. **`B-04-03`** — F02 uncommitted at gate time;
  commit `phase-04: pace tokens and expression parser [F02]` **AUTHORIZED** (explicit paths only,
  never `git add -A`; the DR-54 fix preferably its own commit
  `phase-04: AST import detection in F01 QA guard [gate]`) + QA fresh-clone re-check (clone clean;
  install 0; lint 0; format 0; `pnpm typecheck` **8** `Done`; `pnpm test` **59 / 1704** ×4 `NODE_ENV`,
  planner **4 / 219**; build = pinned baseline; `test:e2e` 0; `tests/f01` **78/78**, `tests/f02`
  38/38, `tests/f03…f07` **398/398** sequential → Phase 01 **514/514**, `tests/f04` **121/121**,
  `tests/f05` **89/89**; `tests/phase-02` **265/265** zero `not ok` + isolated **2371/2371**; Phase 03
  isolated **742** + node **207**; Phase 04 isolated **11 / 337**, green with the DR-54 fix) — one
  clone closes `B-04-01`, `B-04-02` (clone half) and `B-04-03`; **all still must close before the
  Phase 04 gate**. All six Phase 03 features below are the
  **Phase 03 historical record — Phase 03 is closed and owner-approved** (branch
  `phase-03-fitness-model` at `bfc0c0d`, merged into `integration` by the orchestrator).
- **Phase 03 (approved by the owner 2026-12-17):** `docs/reports/phase-03/OWNER_APPROVED.md`
  ("Approved. Continue to next phase. Recorded defaults accepted as documented.", authorized phase
  04) — all six features ACCEPT (F06 at rework loop 1), QA regression PASS, 0 defects, clean clone
  at `bfc0c0d`, `phase-report.md` + `phase-gate.md` written (DR-48), no milestone tag (`m1-ready`
  is only eligible after Phase 11 owner approval). Historical detail:
- Current phase (Phase 03 record): **03 — fitness model (VDOT, training paces, feasibility, volume readiness,
  Appendix C vectors)** — **`awaiting_owner`** (phase complete, stopped for owner review): **all six
  features ACCEPT** (F01, F02, F03, F04, F05 at rework loop 0; **F06 at rework loop 1, round 2**,
  `D-03-F06-1` CLOSED, **DR-46 / DR-47**); **QA Phase 03 full regression PASS, 0 defects, clean clone
  at `bfc0c0daeecc5f2768ac2b4a09b855f024b5a38b`** (`docs/reports/phase-03/phase-regression-report.md`);
  **`phase-report.md` + `phase-gate.md` written (DR-48)**; **owner gate REQUIRED; no
  `OWNER_APPROVED.md`, nothing merged into `integration`, no milestone tag** (`m1-ready` is only
  eligible after Phase 11 owner approval); **`OA-06`** opened for the owner's confirmations, not
  blocked. Branch `phase-03-fitness-model` (created from `integration` after the Phase 02 owner
  approval, `docs/reports/phase-02/OWNER_APPROVED.md`, 2026-12-17) at `bfc0c0d`
  (`phase-03: volume readiness [F06]`); six Phase 03 commits `59dbb3a` F01 · `377ecd8` F02 ·
  `ee437ba` F03 · `7683733` F04 · `20631fb` F05 · `bfc0c0d` F06. Plan:
  `docs/reports/phase-03/plan.md`; state: `docs/reports/phase-03/state.md` (`awaiting_owner`);
  report: `docs/reports/phase-03/phase-report.md`; gate: `docs/reports/phase-03/phase-gate.md`;
  features: `docs/reports/phase-03/features/F01…F06-*.md`; decisions **DR-37 … DR-48** (DR-46, DR-47
  and DR-48 written at this gate — N-R-01 fixed); backlog **`B-03-01`**, **`B-03-03`**,
  **`B-03-05`**, **`B-03-06`**, **`B-03-11`** stay open non-blocking with later-card owners;
  **`B-03-02`, `B-03-04`, `B-03-07`, `B-03-08`, `B-03-09` and `B-03-10` are CLOSED** on the clone at
  `bfc0c0d` (one clone closed all six; DR-48 D).
- **F06 — `volumeReadiness` (+10 % weekly rule, long-run ramp, long-run share flag)** — **ACCEPT at
  rework loop 1 (round 2)** — `docs/reports/phase-03/features/F06-volume-readiness-gate.md` (QA
  verdict **PASS WITH NOTES**, **0 blocker / 0 major / 0 minor**, **`D-03-F06-1` CLOSED**, **8/8 ACs
  PASS**; `D-03-F06-2` closed in the round-1 QA pass and accepted at the round-1 gate). Delivered
  `packages/fitness/src/volume.ts` (283 lines, imports nothing — `VolumeReadinessProfile`,
  `VolumeReadinessConstraints`, `VolumeReadiness`, `volumeReadiness`, module-private
  `weeksForVolume`/`weeksForLongRun`/`roundShare`/`assert*` guards + `PERCENT_SCALE`, `SHARE_SCALE`,
  `HALF_UNIT`, `NO_WEEKS` + the rework's four guards), `src/volume.test.ts` (**88** colocated tests,
  was 79), two barrel lines and the additive `'volumeReadiness'` name in `src/index.test.ts`
  (**eight** names); `packages/fitness/src` = exactly **16** files. **Rework 1 (DR-46 R-01) landed
  exactly its allowed scope:** guard (a) `1 + maxWeeklyIncreasePct / PERCENT_SCALE === 1`
  (tolerance-free, **no `1e-14` literal**), guard (b) `!Number.isFinite(peakWeeklyKm / avgWeeklyKm4w)`,
  guard (c) `!Number.isFinite((peakLongRunKm - longestRecentRunKm) / longRunStepKm)` and the final
  finite-result invariant on both week counts — all `RangeError` naming argument and value; no
  export/signature/file-set change, no `Math.log1p`, no formula rewrite, no clamp (grep for
  `1e-14|log1p|1.1|1e-15|1e-13|MAX_VALUE|MAX_SAFE` → no matches), the conditional guards still accept
  `0`/negative/`Number.MIN_VALUE`/`1e-15` while the target is flat. QA evidence (round 2, as
  measured): the **two-sided repro** — the three R-01 calls **returned `Infinity`** against the
  pre-rework mirror and **throw `RangeError`** naming the argument + value against the delivered code
  (QA pin file 8 failed / 9 passed on the mirror → **17/17** delivered); finiteness-not-magnitude
  boundaries (`1e-13` succeeds; `avgWeeklyKm4w` `1e-9` → `peakWeeklyKm` `1e9` @10 % → **435** weeks;
  `longRunStepKm` `1e-9` → **18e9** weeks; `1e308` ratio succeeds, `1e309` throws); a **175**-call
  valid grid + a **10 000**-case seeded extreme-magnitude sweep → **0** non-finite fields, guard
  counters 2 801 / 1 797 / 819, 0 unexpected throws; the round-1 evidence unchanged — owner scenario
  `toEqual` (`weeksNeededVolume` 9, `weeksNeededLongRun` 18, `missingWeeks` 0, `ready` true, share
  **0.682**, flag true), 8-week case (`missingWeeks` 10 with the flag true — the +10 % rule never
  relaxed), AC-F06-4 table (`20→40 @10 %` 8 / `@20 %` 4, `20→25` 3, `50→60` 2; long run `12→30` at
  step 1/2/0.5/5 → 18/9/36/4), share edges (30/50 with 0.6 unflagged, 601/1000 and 30/30 flagged,
  round-before-compare), the **72**-test invalid-input matrix, determinism + 8-combination `NODE_ENV`
  × `TZ` byte-identity, purity/source scans **14/14**, the 10 000 seeded oracle cases, barrel
  identity + exact eight-name surface, `tsc` positive/negative probes; F06 QA **8 files / 148 tests**
  ×3 isolated, Phase 3 QA **44 files / 742 tests** ×3 isolated + `node --test` **71 suites / 207
  tests** ×3 with zero `not ok` (**38** F06); `tests/f01` **77/77**, `tests/f02` 38/38,
  `tests/f03…f07` **398/398** sequential (Phase 01 total **513/513**); `tests/phase-02` 2371 Vitest +
  **264/264** `node --test`; `pnpm test` **56 files / 1486 tests** ×4 `NODE_ENV` (`packages/fitness`
  **8 / 347**), `pnpm typecheck` **8** `Done`, `pnpm lint`/`format:check` 0, build = pinned baseline.
  **Mutation controls: a targeted 7-control set for the rework hunks only — 6 killed (guards
  (a)/(b)/(c) removed, the forbidden `1e-14` tolerance form, a magnitude ceiling instead of
  finiteness), 1 equivalent survivor (M05, the defensive final invariant) — no overall F06 mutation
  score is claimed.** Accepted in this pass, no action: the seven round-1 QA-owned pin adaptations
  (`src` **14 → 16**, five suites incl. `length` assertions, five barrel arrays **7 → 8** names), the
  dev-owned `index.test.ts` additive name, QA's new `f06-nonfinite-guard.acceptance.test.ts`
  (**17** tests), notes N7-N12 ruled. Records **DR-47**. **F06 is uncommitted → `B-03-10`, commit
  AUTHORIZED** (explicit paths only, never `git add -A`) + QA fresh-clone re-check (one clone also
  closing `B-03-02`, `B-03-04`, `B-03-07`, `B-03-08` and `B-03-09`), then **Phase 03 completion** (QA
  full regression, `phase-report.md`, `phase-gate.md`, `awaiting_owner`). **All six Phase 03 features
  ACCEPT; F01–F05 do not reopen; no owner approval implied.** *Round-1 record (superseded): the gate
  was SEND BACK at rework loop 1 on `D-03-F06-1` (DR-46) — three guard-valid input classes returned
  `Infinity` week counts, breaching REQ-F06-8 / AC-F06-6 / `volume.ts:110`; ruling fail closed with
  `RangeError`, no clamp, no `Math.log1p` rewrite, no backlog.*
- **F05 — `feasibility(currentVdot, goalDistance, goalTime, weeksAvailable, config?)` + B-goal
  table** — **ACCEPT at rework loop 0** — `docs/reports/phase-03/features/F05-feasibility-gate.md`
  (QA verdict **PASS WITH NOTES**, **0 blocker / 0 major / 0 minor**, **8/8 ACs PASS**, **20/20
  mutation controls killed**). Delivered `packages/fitness/src/feasibility.ts` (`FeasibilityLabel`,
  `BGoalRow`, `Feasibility`, `feasibility` — `goalVdot = vdotFromResult(goalDistance, goalTime)`,
  unrounded `neededGain`/`neededRate`, label from the config thresholds with a zero/negative rate
  short-circuited to `'realistic'`, five-row B-goal table over `config.bGoalRates` at the four
  configured distances via `equivalentTime`, module-private `RangeError` guards naming argument and
  value, `200_000`/`604_800` as the named DR-18 bounds), `src/feasibility.test.ts` (54 colocated
  tests), two barrel lines and the **DR-41 A** additive name in `src/index.test.ts` (`'feasibility'`;
  runtime surface exactly `['FITNESS_CONFIG','equivalentTime','feasibility','selectBaselineVdot',
  'smoothVdot','trainingPaces','vdotFromResult']`); `packages/fitness/src` = exactly **14** files;
  `package.json`/`tsconfig.json`/`pnpm-lock.yaml` unchanged. Evidence (QA-run): the Phase 3 headline
  — `feasibility(vdotFromResult(21097.5, 8542), 42195, 14400, 30)` → `label === 'ambitious'`,
  `goalVdot` 37.904316 (Δ 0.004 vs 37.90, band 0.05), `neededGain` 8.179544 (Δ 0.00046 vs 8.18, band
  0.1), `neededRate` 0.272651 (Δ 0.00005 vs 0.2727, band 0.002), five rates `[0.1, 0.15, 0.2, 0.25,
  0.3]`; Appendix C row 8 marathon column **16 223 / 15 647 / 15 113 / 14 615 / 14 149** (Δ 0 s) and
  `vdotAfterWeeks` 32.7248 … 38.7248 (Δ ≤ 0.025), half/10K/5K columns Δ 0 s, strict row ordering,
  table independent of the goal; the four label boundaries on both sides (exactly 0.15 → `realistic`,
  0.1500000012 → `ambitious` proving the **unrounded** comparison, exactly 0.30 → `ambitious`,
  0.30001 → `unlikely`, zero gain → `realistic`), negative gain → `realistic`; three config overrides
  change only the label/row count; the full AC-F05-6 `RangeError` matrix with 1 m / 200 000 m /
  604 800 s accepted; **8**-combination `NODE_ENV` × `TZ` identity, purity scan over all 14 src
  files, **10 000** seeded property cases against an independent oracle; Phase 3 QA **36 files / 594
  tests** ×3 isolated (F05 **8 / 100**) + `node --test` **169/169** ×3 (**38** F05) with zero
  `not ok`; `tests/f01` **77/77**; `pnpm test` **55 files / 1398 tests** ×4 `NODE_ENV`
  (`packages/fitness` 7 files / 259 tests), `pnpm typecheck` **8** `Done`, `pnpm lint` /
  `format:check` 0, build = pinned baseline. PM confirmations in writing (**DR-45**): the **nine**
  QA-owned pin adaptations (`src` **12 → 14** in `tests/f01/workspace-contract.test.mjs` — 56/57 →
  57/57 — and in the four earlier `fNN-package-contract.test.mjs` suites incl. the f04 suite's
  `RUNTIME_SURFACE` **6 → 7**, 68/73 → 73/73; the four earlier barrel arrays **6 → 7** names,
  22/26 → 26/26) with **no barrel-line regex edit needed** (DR-43 C held); the F06 card's "seven names
  at F06" → **eight** and its earlier-suite set stated as **five**; dev assumptions 1-7 ruled (incl.
  the forward notes that Phase 4 keeps the four ascending prediction distances and that
  `equivalentTime`'s no-config signature is F02's contract); notes ruled (**N1** verbatim value echo
  in `RangeError` messages confirmed as the contract → **`B-03-06` extended** to the four
  `feasibility.ts` guard sites, not reworked; **N2** unphysical guard-valid inputs fail closed through
  `equivalentTime`'s `RangeError`, no clamp → **`B-03-03` updated**; **N3** `tests/f01` clean-copy
  timing → `B-03-05` sequential rule). **F05 is uncommitted → `B-03-09`** (commit `phase-03:
  feasibility label and B-goal table [F05]`, explicit paths only, **AUTHORIZED**; expected
  fresh-clone numbers in the gate §7 and `state.md`). **F05 does not reopen.**
- **F04 — `selectBaselineVdot(results, now)` + `smoothVdot(old, measured, isRace)`** — **ACCEPT at
  rework loop 0** — `docs/reports/phase-03/features/F04-baseline-vdot-gate.md` (QA verdict **PASS
  WITH NOTES**, **0 blocker / 0 major / 0 minor**, **8/8 ACs PASS**, **20/20 mutation controls
  killed**). Delivered `packages/fitness/src/baseline.ts` (`RunResultLike`, `BaselineConfidence`,
  `BaselineVdot`, `selectBaselineVdot` — inclusive 56-day window from `FITNESS_CONFIG`, highest VDOT
  among in-window all-out results, tie chain VDOT → later date → earlier index, `stale` fallback to
  the most recent result **of any kind**, `null` on empty/all-future, future-dated results ignored,
  unrounded VDOT, chosen result by reference — and `smoothVdot` — race replaces exactly, otherwise
  the configured 0.7/0.3 blend; module-private guards throwing `RangeError` naming the value, dates
  validated **component by component** with pure integer civil-calendar arithmetic and no `Date`
  token), `src/baseline.test.ts` (69 colocated tests), four barrel lines (two values + three types)
  and the **DR-41 A** additive names in `src/index.test.ts` (`'selectBaselineVdot'`,
  `'smoothVdot'`; runtime surface exactly `['FITNESS_CONFIG','equivalentTime','selectBaselineVdot',
  'smoothVdot','trainingPaces','vdotFromResult']`); `packages/fitness/src` = exactly **12** files;
  `package.json`/`tsconfig.json`/`pnpm-lock.yaml` unchanged. Evidence (QA-run): the Appendix A owner
  result → `stale` with `vdot === vdotFromResult(21097.5, 8542)` inside ±0.05 of **29.72** and
  `result` by identity; the inclusive window (`'2026-10-22'` in, `'2026-10-21'` out, both directions)
  plus `now` / `now + 1` / leap-day / year-boundary edges; **10 000/10 000** seeded property cases
  against an independent oracle; future-dated results ignored (older valid candidate → `measured`,
  future-only → `null`, future corrupt numbers never read); 63 date-validation tests (all seven AC
  vectors + 15 further invalid strings, `RangeError` naming the value for `now` **and**
  `result.date`, empty list still validates `now`, 48-check month sweep for leap 2024 and common
  2026, century rule, `'2026-02-30'` rejected while the real `'2026-03-02'` is accepted,
  `9999-12-31` accepted / `0000-12-31` rejected); `smoothVdot(30, 33, false)` = **30.9** and
  `(30, 33, true)` = **33** exactly, full `RangeError` matrix on both sides and both `isRace` values;
  deep-frozen immutability, `Object.is` determinism, **8**-combination `NODE_ENV` × `TZ` identity,
  purity scan over all 12 src files; Phase 3 QA **28 files / 494 tests** ×3 isolated + `node --test`
  **131/131** ×3 (**34** F04) with zero `not ok`; `tests/f01` **77/77**, `tests/f02` 38/38,
  `tests/f03…f07` **436/436** (`--test-concurrency=1`); `pnpm test` **54 files / 1344 tests** ×4
  `NODE_ENV`, `pnpm typecheck` **8** `Done`, `pnpm lint` / `format:check` 0, build = pinned baseline.
  PM confirmations in writing (**DR-44**): the **seven** QA-owned guard adaptations (exact `src`
  `tests/f01` **10 → 12**; `F01_`/`F02_`/`F03_SRC_FILES` **10 → 12** incl. `length === 12`; the three
  earlier barrel arrays **4 → 6** names) and no barrel-line regex edit needed (DR-43 C held); card
  arithmetic corrected ("five names at F04" → six; F05's "six names" → seven); the dev assumption
  rulings (no-`Date` integer civil-calendar arithmetic **confirmed** over the card's `Date.UTC`
  suggestion — forward rule: no later QA scan may require a `Date.UTC` literal); notes N1-N3 ruled
  (**N1** the `Symbol`/`TypeError` class → **`B-03-06` extended** to the two `baseline.ts` guard
  sites, not reworked; **N2** a future-dated result's date is validated before its numbers are
  ignored — confirmed as the contract; **N3** F04 uncommitted → `B-03-08`); **`tests/phase-02`
  guards not re-measured and not invalidated** by F04 (only `packages/fitness/src` changed),
  re-measured at the Phase 03 regression. **F04 is uncommitted → `B-03-08`** (commit `phase-03:
  baseline VDOT selection and smoothing [F04]`, explicit paths only, **AUTHORIZED**; expected
  fresh-clone numbers in the gate §7 and `state.md`). **F04 does not reopen.**
- **F03 — `trainingPaces(vdot)` (six paces, s/km)** — **ACCEPT at rework loop 0** —
  `docs/reports/phase-03/features/F03-training-paces-gate.md` (QA verdict **PASS WITH NOTES**, **0
  blocker / 0 major / 1 minor `D-03-F03-1`**, **8/8 ACs PASS**, **10/10 mutation controls killed**).
  Delivered `packages/fitness/src/paces.ts` (`TrainingPaces` + `trainingPaces` — the four fraction
  paces from §3.2's quadratic with all fractions read only from `FITNESS_CONFIG`, one
  `paceFromVelocity` helper owning `1000 / v * 60`, one `roundHalfUp` (`Math.floor(x + 0.5)`),
  `marathon = roundHalfUp(equivalentTime(vdot, 42_195) / 42.195)` reusing F02 without a second
  bisection, module-private `assertVdot` / `assertWholePace` throwing `RangeError`),
  `src/paces.test.ts` (28 colocated tests), two barrel lines (value + `TrainingPaces` type) and the
  **DR-41 A** additive name in `src/index.test.ts` (`'trainingPaces'`; runtime surface exactly
  `['FITNESS_CONFIG','equivalentTime','trainingPaces','vdotFromResult']`); `packages/fitness/src` =
  exactly **10** files; `package.json`/`tsconfig.json`/`pnpm-lock.yaml` unchanged. Evidence
  (QA-run): `trainingPaces(29.7)` = **526 / 443 / 415 / 387 / 356 / 337** — deviations 0/0/0/0/+1/+1
  vs printed Appendix C row 3, all inside **±2 s/km** (the mandated half-up rounding, never tuned to
  printed strings); `trainingPaces(37.9)` = **437 / 366 / 341 / 319 / 293 / 277** **exact**; the
  §3.3b composition from `vdotFromResult(21097.5, 8542)` = 29.72 ±0.05 (easy 7:23-8:46, marathon
  6:55, threshold 6:27, `easyFast < easySlow`); strict `easySlow > easyFast > marathon > threshold >
  interval > repetition` on the `{15,20,29.7,37.9,50,70}` grid **and** 10 000 seeded VDOTs;
  monotonicity 40 vs 30 plus 10 000 `vdot → vdot+0.25` pairs; the full AC-F03-6 `RangeError` matrix
  plus 10 non-number casts, script payloads and extreme finite VDOTs (`1e21`, `Number.MAX_VALUE`);
  `NODE_ENV` × `TZ` **8**-combination byte-identity with the child echoing its own zone; Phase 3 QA
  **22 files / 365 tests** ×3 isolated + F03 `node --test` **31/31** ×3 (F01+F02 **66/66**), zero
  `not ok`; `tests/f01` **77/77**, `tests/f02` 38/38, `tests/f03…f07` **398/398**
  (`--test-concurrency=1`), `tests/phase-02` **264/264**; `pnpm test` **53 files / 1275 tests** ×4
  `NODE_ENV`, `pnpm typecheck` **8** `Done`, `pnpm lint` / `format:check` 0, build = pinned baseline.
  PM confirmations in writing (**DR-43**): the five QA-owned guard adaptations (exact `src` **8 →
  10** in `tests/f01/workspace-contract.test.mjs`; `F01_SRC_FILES` **8 → 10**;
  `f01-barrel.acceptance.test.ts:21` gains `trainingPaces` (four names); `F02_SRC_FILES` **8 → 10**
  incl. `length === 10`; `f02-barrel.acceptance.test.ts:20` gains `trainingPaces`), and the
  **barrel-line regex extension** (`(?:type\s+)?` in three QA files) as **scoping, not weakening**
  (the card mandates the `export type` line; relative-only, `PACKAGE_NAME` and identity pins
  unchanged — all four QA barrel-line regexes are now type-aware, so F04 needs no regex edit);
  `D-03-F03-2` … `D-03-F03-5` are QA's own test corrections, accepted with nothing lowered; notes
  N1-N6 ruled (tiny-VDOT plateau accepted, no minimum-VDOT guard invented; extreme finite VDOTs
  throw rather than clamp; marathon-pace bracket propagation correct; `MARATHON_DISTANCE_M` as a
  named constant; the concurrent Phase 02 property-suite timeouts covered by the isolated-runner
  rule; 10/10 mutants). **`D-03-F03-1` is BACKLOGGED as `B-03-06`, not reworked** — outside
  REQ-F03-5 / AC-F03-6 as written, unreachable through the typed `(vdot: number)` signature,
  fail-closed, and a `paces.ts`-only fix would patch the wrong scope (the same hazard is latent in
  `vdot.ts` / `equivalent-time.ts`); owner: the Phase 3 phase-regression card / a later hardening
  card. **F03 is uncommitted → `B-03-07`** (commit `phase-03: training paces from VDOT [F03]`,
  explicit paths only, **AUTHORIZED**; expected fresh-clone numbers in the gate §8 and `state.md`).
  **F03 does not reopen.**
- **F02 — `equivalentTime(vdot, distance_m)` (bisection, 200 iterations)** — **ACCEPT at rework loop
  0** — `docs/reports/phase-03/features/F02-equivalent-time-gate.md` (QA verdict **PASS WITH
  NOTES**, **0 blocker / 0 major / 0 minor**, **8/8 ACs PASS**, **21 mutants / 20 killed / 1
  equivalent (M09)**). Delivered `packages/fitness/src/equivalent-time.ts` (pure 200-step bisection
  over `FITNESS_CONFIG`'s bracket `[1, 172 800]`, half-up whole seconds, explicit `RangeError` for
  both bracket failures naming `vdot` and `distance_m`; distance guards delegated to
  `vdotFromResult` — no second validation path), `src/equivalent-time.test.ts` (57 colocated
  tests), one barrel line, and the **DR-41 A** additive name in `src/index.test.ts` (`+5 / −1`;
  runtime surface now exactly `['FITNESS_CONFIG','equivalentTime','vdotFromResult']`);
  `packages/fitness/src` = exactly **8** files; `package.json`/`tsconfig.json`/`pnpm-lock.yaml`
  unchanged. Evidence (QA-run): Appendix C rows 2 and 5 land **exactly** (1855 / 3859 / 8542 /
  17 516 and 1514 / 3142 / 6966 / 14 400, Δ 0 s); 36-cell inverse grid **0** nearest-second
  violations with worst deviations 0.07266 (1 km, band 0.10) and 0.04311 (5 km, band **0.05
  unchanged**), 10 000 seeded rounding/reference cases, the two real bracket failures
  `equivalentTime(30, 1)` / `(5, 200_000)`, `NODE_ENV` × `TZ` 8-combination byte-identity; Phase 3
  QA **15 files / 277 tests** ×3 isolated + **66/66** `node --test` ×3 with zero `not ok`;
  `tests/f01` **77/77**, `tests/f02` 38/38, `tests/f03…f07` **398/398** (`--test-concurrency=1`),
  `tests/phase-02` **264/264**; `pnpm test` **52 files / 1247 tests** ×4 `NODE_ENV`, `pnpm typecheck`
  **8** `Done`, build = pinned baseline. PM confirmations in writing (**DR-42**): the DR-41 A edit
  and the three QA-owned pin extensions (exact `src` set 6 → 8 in `tests/f01/workspace-contract.test.mjs`;
  `F01_SRC_FILES` 6 → 8; the F01 barrel array gains `equivalentTime` — red before → green after
  56/57 → 57/57, 38/39 → 39/39, 98/99 → 277/277); **DR-41 C/D were the criteria used**; notes N1-N5
  ruled (N1 grid-scoped optimality confirmed as the contract; N2 M09 equivalent; N3 QA fixture
  corrections accepted; **N4 build-bearing suites run sequentially** → `B-03-05`; N5 → `B-03-04`);
  **F03–F06 cards amended** so every earlier `tests/phase-03/**` point-in-time pin is named.
  **F02 is uncommitted → `B-03-04`** (commit `phase-03: equivalent race times by bisection [F02]` +
  fresh-clone re-check **AUTHORIZED**; expected numbers in the gate §7 and `state.md`).
  **F02 does not reopen.**

- **F01 — `packages/fitness` skeleton, `FITNESS_CONFIG`, `vdotFromResult`, placeholder retirement** —
  **ACCEPT at rework loop 0** — `docs/reports/phase-03/features/F01-package-skeleton-and-vdot-gate.md`
  (QA verdict **PASS WITH NOTES**, **0 blocker / 0 major / 0 minor**, **9/9 ACs PASS**, **19 mutants /
  19 killed**). Delivered: `src/config.ts` (`FitnessConfig` + the single deep-frozen `FITNESS_CONFIG`
  with the 15 contracted keys, types widened per DR-37), `src/vdot.ts` (`vdotFromResult` §3.2 exactly,
  module-private `vo2OfVelocity`/`percentOfMax`, DR-18 guards: `RangeError` naming argument and value,
  inclusive `200 000 m` / `604 800 s` ceilings, no clamp, never `NaN`/`Infinity`), `src/index.ts`
  (barrel of two relative re-exports, `PACKAGE_NAME` retired) + 3 colocated test files (51 tests;
  `packages/fitness/src` = exactly **6** files, dependency-free, `package.json`/`tsconfig.json`/
  `pnpm-lock.yaml` unchanged). Evidence (QA-run): Appendix C row 1 `29.72477198378049` (delta 0.0048)
  and row 4 `37.904316180851566` (delta 0.0043) within ±0.05; 8-row independent §3.2 recomputation;
  monotonicity both directions; deep freeze + 10-token threshold scan; 15-row `RangeError` matrix with
  `-0`, `±Infinity`, ceiling+1 and non-numeric casts, `not TypeError`; 23-pattern purity scan;
  `NODE_ENV` × `TZ` **8**-combination byte-identity; Phase 3 QA **7 files / 99 tests** ×3 isolated +
  **3 files / 39 tests** `node --test` with **zero `not ok`**; `tests/f01` **77/77**, `tests/f02` 38/38,
  `f03` 76/76, `f04` 121/121, `f05` 89/89, `f06` 56/56, `f07` 56/56; `pnpm test` **51 files / 1190
  tests** ×4 `NODE_ENV`; `pnpm typecheck` **8** `Done`; `pnpm lint` / `format:check` 0; `pnpm build` =
  pinned baseline. PM confirmations in writing (**DR-40**): the `tests/f01` adaptation (5 placeholder
  `it`s retired → 6 positive pins, `+117/−4`, measured **77** = 76 − 5 + 6), the AC-F01-5 **`0.8`
  scoping rule** (a spec formula constant is not a threshold; digit-aware boundaries + 12 positive /
  7 negative bite controls, no pattern removed), notes N1-N6 ruled (N2: the DR-18 bounds stay
  module-private and are **not** config-overridable; N4: the **F02 card was amended** to name
  `tests/phase-03/f01-…/**` for the additive exact-set/barrel extensions), and **`B-03-02`**
  (F01 uncommitted → commit `phase-03: fitness package skeleton, FITNESS_CONFIG and vdotFromResult
  [F01]` + fresh-clone re-check **AUTHORIZED**; the **commit landed at `59dbb3a`** — DR-42 C — the
  fresh-clone re-check is outstanding and is discharged by the clone in `B-03-04`). **F01 does not
  reopen.**
- **Next action:** **STOP — owner review of Phase 03** (`awaiting_owner`; owner gate **REQUIRED**).
  **Nothing further is due from the developer, QA or PM before the owner acts.** The owner (1) reads
  `docs/reports/phase-03/phase-gate.md`, `phase-report.md` and `phase-regression-report.md`;
  (2) answers **`OA-06`** (`docs/reports/owner-actions.md` §"Phase 03 owner review") — confirm or
  override the recorded contract defaults: **DR-38** items 1-5 (Appendix C vector composition from
  the measured VDOT; the **0.15 / 0.30** label boundaries; `now` as a local calendar date with the
  inclusive 56-day window; `volumeReadiness` constraint keys and the reported-never-applied share
  flag; the `stale` fallback scope), **DR-37** (dependency-free package, structural input types, one
  frozen config object), **DR-41 C/D** (AC-F02-3 tolerance-free nearest-second optimality with
  **0.10 at 1 000 m** / 0.05 unchanged from 5 000 m up; AC-F02-5 48 h asserted at 200 000 m),
  **DR-46 / DR-47** (the F06 fail-closed `RangeError` ruling) and `B-03-01` (README refresh deferred
  to the Phase 4 card) — recommended default: **accept as recorded**; optional local re-run
  `pnpm install && pnpm lint && pnpm typecheck && pnpm test` (no deploy, no secret); and (3) either
  writes `docs/reports/phase-03/OWNER_APPROVED.md` (date, `Decision: APPROVED`, owner notes,
  `Authorized next phase: 04`) — after which the orchestrator merges `phase-03-fitness-model` into
  `integration` (**no milestone tag**; `m1-ready` needs the Phase 11 approval) and `/phase 4` becomes
  allowed — or records notes in `docs/reports/owner-feedback.md`, in which case the phase stays on the
  branch and PM opens a rework loop from the feedback. **Phase 03 completion evidence (DR-48):** QA
  full regression **PASS**, 0 defects, clean clone at `bfc0c0d` — clone clean before and after; install
  0; lint 0; `pnpm typecheck` **8** `Done`; `pnpm test` **56 files / 1486 tests** ×4 `NODE_ENV`
  (`packages/fitness` **8 / 347**); format 0; `pnpm build` = pinned baseline (0.57 kB HTML / 7.22 kB
  CSS / 348.14 kB JS gzip 108.18 kB / precache 7 entries 347.71 KiB); `pnpm test:e2e` 0 (Phase 9
  notice); `wrangler deploy --dry-run` 0 (no deploy); `tests/f01` **77/77** (exact flat **16**-file
  `src` set, 8 runtime names), `tests/f02` 38/38, `tests/f03…f07` **398/398** sequential (Phase 01
  total **513/513**); Phase 02 `node --test` **264/264** ×3 with zero `not ok` and isolated Phase 02
  Vitest **47 files / 2371 tests** ×3 (+ production); Phase 03 `node --test` **71 suites / 207
  tests** ×3 with zero `not ok` and isolated Phase 03 Vitest **44 files / 742 tests** ×3 (+
  production); **95 independent spec-derived probe assertions / 0 failures** across four host
  timezones and four `NODE_ENV` values (owner example **`ambitious`** at `neededRate` 0.27265;
  Appendix C rows exact/within tolerance). **Six backlog items CLOSED** (`B-03-02`, `B-03-04`,
  `B-03-07`, `B-03-08`, `B-03-09`, `B-03-10`); **five stay open non-blocking** (`B-03-01`, `B-03-03`,
  `B-03-05`, `B-03-06`, `B-03-11`). Regression notes **N-R-01 … N-R-10** ruled — **N-R-01 (missing
  DR-46 / DR-47 in `decisions.md`) is FIXED at this gate**; DR-46, DR-47 and **DR-48** written. Rework
  loop **1**, not blocked; no escalation open. **No `OWNER_APPROVED.md` exists, nothing merged, no
  tag; no code, test or git action by PM.**

- **Phase 03 scope (contracted at phase start):** `packages/fitness` becomes a real,
  **dependency-free** pure package — one frozen `FITNESS_CONFIG` threshold object plus
  `vdotFromResult`, `equivalentTime`, `trainingPaces`, `selectBaselineVdot`, `smoothVdot`,
  `feasibility` (goal VDOT, needed rate, `realistic|ambitious|unlikely`, B-goal table at
  0.10…0.30) and `volumeReadiness` (+10 % weekly rule, long-run ramp, long-run share flag).
  Feature order **F01 → F02 → F03 → F04 → F05 → F06**, one at a time; **all six accepted — no
  feature in progress**; rework loop **1** (F06 only, closed at round 2), not blocked; phase
  `awaiting_owner`.
  Guard watch: `tests/f01/workspace-contract.test.mjs` (placeholder retirement in F01 +
  exact `src` file set 6 → 8 → **10** → **12** → **14** → **16** — all six steps done in F01…F06;
  the set is exactly **16** files at the phase gate), the
  point-in-time pins in `tests/phase-03/f01-package-skeleton-and-vdot/**` (extended additively at
  F02, DR-42; F03, DR-43; F04, DR-44; F05, DR-45 across nine QA-owned files) **and in every later
  `tests/phase-03/fNN-*/**` contract/barrel suite** (each `F0N_SRC_FILES` array and each exact
  runtime-surface array — all named in the F03–F06 cards via the DR-42 D standing form; measured
  runtime surface 3 → **4** → **6** → **7** → 8; **five** earlier suites at F06 — the F06 card
  amended at the F05 gate to name them and to say **eight** names), and — **added by
  DR-41 A's forward rule** — the **developer-owned** barrel pin
  `packages/fitness/src/index.test.ts:28`, which every later card extends **additively** in its
  Allowed Files (F02 `equivalentTime` delivered `+5 / −1`; F03 delivered `'trainingPaces'`; F04
  delivered `'selectBaselineVdot'` + `'smoothVdot'`; **F05 delivered `'feasibility'`**, seven names;
  **F06 delivered `'volumeReadiness'`**, eight names — the rework moved nothing); **all four QA-owned
  barrel-line regexes are now
  type-aware** (DR-43 C: only an optional `(?:type\s+)?` was added, scoping-only), so F04/F05/F06's
  typed exports need no regex edit (confirmed twice, DR-44 and DR-45); the two Phase 02 package-wide
  scans, the `tests/f04` lockfile guard and the README/root-script guards are **not** invalidated
  (DR-39). Standing procedure from
  the F02 gate (DR-42 C, note N4): build-bearing earlier-phase suites run **sequentially**
  (`--test-concurrency=1`, 398/398, `tests/f05` alone 15/15; `tests/f01`'s clean-copy build suite
  too — F05 note N3) — `B-03-05`.
  Owner awareness (non-blocking, defaults recorded in DR-37/DR-38): Appendix C vector composition,
  the 0.15/0.30 label boundaries, `now` as a local date, the `volumeReadiness` constraint keys and
  `B-03-01`.
- **Phase 02: approved by the owner 2026-12-17** — `docs/reports/phase-02/OWNER_APPROVED.md`
  ("Approved. Continue to next phase. Recorded defaults accepted as documented.", authorized next
  phase 03). Branch `phase-02-shared-schemas` at `1984cef`, created from `integration` after the
  Phase 01 owner approval. Plan: `docs/reports/phase-02/plan.md`; state:
  `docs/reports/phase-02/state.md`; report: `docs/reports/phase-02/phase-report.md`; gate:
  `docs/reports/phase-02/phase-gate.md`; QA regression:
  `docs/reports/phase-02/phase-regression-report.md` (**PASS**, 0 defects). Historical record
  below.
- Phase 02 final feature state: **all eleven Phase 02 features ACCEPT** (F01–F07, F09, F10, F11 at
  rework loop 0; **F08 at rework loop 1**). Feature gates: 11/11 ACCEPT, 0 blocker / 0 major / 0
  minor open. Phase gate written; **12 backlog items closed** on the regression evidence
  (`B-02-02`, `B-02-03`, `B-02-04`, `B-02-07`, `B-02-09`, `B-02-11`, `B-02-13`, `B-02-15`,
  `B-02-16`, `B-02-19`, `B-02-20`, `B-02-21`); decisions **DR-36**; **owner-approved 2026-12-17**
  (`docs/reports/phase-02/OWNER_APPROVED.md`, authorized next phase 03), no merge into
  `integration` was performed by an agent and no tag exists (`m1-ready` only after Phase 11).
  **`OA-05` is discharged with that approval** ("Recorded defaults accepted as documented") —
  Phase 02 is closed; the six non-blocking items stayed open with their later-phase owners.
- **Phase 02 regression (QA, clean clone at `1984cef`, verdict PASS, 0 defects):** install 0,
  lint 0, `pnpm typecheck` **8** `Done`, `pnpm test` **49 files / 1140 tests** ×4 `NODE_ENV`,
  format 0, `pnpm build` = pinned baseline, `test:e2e` 0, `wrangler deploy --dry-run` 0 (no
  deploy), `tests/f01` **76/76**, `tests/f02` 38/38, `tests/f03` 76/76, `tests/f04` **121/121**,
  `tests/f05` 89/89, `tests/f06` 56/56, `tests/f07` 56/56 (**512/512**), Phase 02 `node --test`
  **264/264 with zero `not ok`** (×3), isolated Phase 02 Vitest **47 files / 2371 tests** ×3
  (+ production), `packages/shared/src` **51** files, barrel **103** symbols,
  `packages/storage` 4 files / 51 tests, plus 213 independent spec-derived probe assertions
  across four host timezones.
- **F11 — `README.md` Phase 2 refresh (layout + what-exists lists only)** — **ACCEPT at rework
  loop 0** — `docs/reports/phase-02/features/F11-readme-phase2-refresh-gate.md` (QA verdict
  **PASS WITH NOTES**, 0 blocker / 0 major / **1 minor `D-01-F11-1`**). Delivered: only the
  three permitted README regions (`git diff --numstat -- README.md` → `21 11`): the opening
  summary paragraph ("four placeholder packages", no training-logic/UI claim), the two
  `packages/shared/` + `packages/storage/` layout lines, and the "what exists /
  what does not exist yet" section (2 added bullets, workspace bullet, training-logic bullet
  with `Phases 3–11`); every unchanged section (Prerequisites `.env` sentence, Install, dev
  commands, Checks, manual browser checks, End-to-end tests, Worker dry-run, Deploy (owner
  only), the 11-row Root scripts table) is byte-identical, the `pnpm` inventory stays exactly
  **11**, URLs stay localhost-only, the owner-only deploy boundary and the Phase 9 e2e notice
  are intact, and the Phase 2 QA runner stays undocumented (REQ-F11-3 / DR-21). Evidence: F11
  QA **19/19** `node --test` ×3 with 0 `not ok` (7 acceptance tests + 12 negative controls, the
  guard failing on the committed Phase 01 README fixture), `tests/f07` **56/56 with `tests/**`
  untouched**, `tests/f01` **76/76**, `tests/f02`…`f07` (**512/512**), Phase 02 QA Vitest
  **2371/2371** (47 files), Phase 02 `node --test` **264/264** in the working tree, root
  `pnpm test` **49 files / 1140 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`,
  `pnpm lint` / `format:check` 0, `pnpm build` = pinned baseline, `test:e2e` 0 — and a fresh
  clone at `5db4d7e` matching every number **except** the Phase 02 node guard run (**243/245**,
  `D-01-F11-1`). Notes N1-N4 ruled (**DR-35 C**); **`B-02-20`** (QA-only fix of
  `tests/phase-02/f01-record-envelope-and-ulid/f01-vite-ignore-config.test.mjs`, AUTHORIZED),
  **`B-02-21`** (F11 commit + fresh-clone re-check, AUTHORIZED) and **`B-02-22`**
  (property-suite timeout headroom, non-blocking, phase regression runs the phase-02 runner
  **isolated**) opened. The F11 card's QA-owned line was amended to name the authorized file.
- **F10 — `packages/storage`: `StorageAdapter`, `CollectionName`, `mergeRecords`** —
  **ACCEPT at rework loop 0** — `docs/reports/phase-02/features/F10-storage-adapter-and-merge-gate.md`
  (QA verdict **PASS WITH NOTES**, **0 blocker / 0 major / 0 minor**, **10/10 ACs PASS**).
  Delivered: `packages/storage/src/types.ts` (`CollectionName`, `COLLECTION_NAMES` = the nine
  Phase 4 names, `SyncableRecord`, `MergeableRecord`, `ListQuery`, `StorageChange`,
  `ExportBlob`, `ImportResult`), `adapter.ts` (`StorageAdapter` — exactly the seven contracted
  operations, both `read` overloads), `merge.ts` (`isTombstone`, `mergeRecords` — pure LWW with
  tombstones, deterministic ties, code-unit sort, component-wise instant validation throwing
  `RangeError` naming the id), `index.ts` (barrel, `PACKAGE_NAME` retired) + 4 colocated test
  files (51 tests; `packages/storage` 4 files / 51 tests); `package.json` unchanged and
  dependency-free (DR-16). Evidence: F10 QA **80** Vitest ×3 + **33** `node --test` ×3, Phase 02
  QA Vitest **2371/2371** (47 files), Phase 02 guard run **245/245** with **0 `not ok`**,
  **14 mutants / 14 killed**, `tests/f01` **76/76**, `tests/f04` **121/121**, root `pnpm test`
  **49 files / 1140 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, `pnpm lint` /
  `format:check` 0, `pnpm build` = pinned baseline. QA adaptations confirmed in writing
  (**DR-34 A**: the DR-14 item 3 `packages/storage` positive pinning → `tests/f01` **76/76**
  with the 5 → 6 assertion arithmetic, and the **`B-02-17`** `it.each` → `for` fix, **14/14**
  with 0 `not ok`); notes N1-N6 ruled (**DR-34 C**: N1 accept **76/76**, no re-merge;
  N2/N3 → **`B-02-18`** non-blocking; N4/N5/N6 accepted as-is). **`B-02-17` CLOSED.**
  **`B-02-19` (F10 commit + fresh-clone re-check) AUTHORIZED** — commit
  `phase-02: storage adapter and merge [F10]`, explicit paths only, never `git add -A`
  (`packages/storage/package.json` and `pnpm-lock.yaml` unchanged and must stay out); expected
  numbers in the gate §"Fresh-Clone Re-check". `B-02-16`'s fresh-clone re-check is still
  outstanding (the F09 commit exists at `45161f2`).
- **F09 — review schemas** (`PainEntry`, `RunReview`, `StrengthExerciseReview`, `StrengthReview`,
  `NextDayFollowUp`, `WeeklyReview` in `packages/shared/src/review/schemas.ts` + the barrel):
  **ACCEPT at rework loop 0** —
  `docs/reports/phase-02/features/F09-review-schemas-gate.md` (QA verdict **PASS WITH NOTES**,
  **0 blocker / 0 major / 1 minor `D-01-F09-1`** — a pre-existing F02 guard, not F09 code; 14/14 ACs
  PASS). Dev report `features/F09-review-schemas-dev-report.md`: `review/schemas.ts` (351 lines,
  six §5 records, `superRefine` cross-field rules incl. `painLevel === derivePainLevel(pain)` from
  F08, no re-implementation) + `review/schemas.test.ts` (97 colocated tests) + one barrel line
  (runtime surface 97 → **103**); colocated review **209/209**, root `pnpm test` **46 files / 1090
  tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, `pnpm lint`/`format:check` 0, `pnpm build` =
  pinned baseline; 7 dev mutants killed. Rework loop: **0** (no rework needed). QA evidence: F09
  **296/296** Vitest ×3 + **20/20** `node --test` ×3, QA Phase 02 **2291/2291** (43 files; was 1995),
  **9/9 mutants killed** (M1-M6 schema rules + guard mutants G1/G2/G3), `tests/f01` **75/75**
  (`src` pin **51**), `tests/f04` **121/121**, `tests/f02`…`tests/f07` green, barrel pin **103**.
  **F09 is uncommitted → `B-02-16`, now AUTHORIZED** (commit `phase-02: review schemas [F09]`,
  explicit paths only, never `git add -A`; the F02 guard fix joins that commit only if it lands
  first) + QA fresh-clone re-check — numbers in the gate's §Fresh-Clone Re-check.
  **Card omission ruled at the F09 gate — DR-32:** the dev report's Known Gap 3
  (`tests/phase-02/f04-activity-and-strength-schemas/f04-source-scan.test.mjs` red because its
  `AC-F04-9` leaf scans **all** of `packages/shared/src` for `/\bstrengthReview/i` /
  `/\bRunReview\b/` while F09 legitimately creates both in `review/schemas.ts`) is a PM card defect
  (`D-01-F06-1` class), and a **QA-only, scoping-only adaptation is authorized** — scope only those
  two patterns to the two F04 modules, keep `/\blapSchema\b/`/`/\bLapSchema\b/` package-wide and
  byte-identical, add the positive ownership pin (`… ['review/schemas.ts']`) inside the same `it`,
  so `tests/f04` stays **121/121** and the Phase-02 guard run returns to **186/186**. The card's
  QA-owned line now names **three** files. **`D-01-F09-1`** (minor, pre-existing F02 guard, **not**
  F09 code) is **fix-authorized now** (**DR-33 B**): QA-only one-line class in
  `tests/phase-02/f02-units-and-date-helpers/f02-source-scan.test.mjs` (`it.each(MODULES)` → a `for`
  loop of `it`), applied in the next QA pass and **closed before the F10 gate** → **`B-02-17`**
  (**CLOSED at the F10 gate — DR-34 B**: `f02-source-scan.test.mjs` **14/14** with zero `not ok`
  lines, Phase 02 guard run **245/245**). The
  gate also adopted the standing rule **DR-33 C**: every `node --test` claim reports **zero
  `not ok`** lines (the `it.each` crash was invisible in `# fail 0`), and re-checked F10/F11 (neither
  invalidates a `tests/phase-02` package-wide scan). **F09 does not reopen.**
- **F08 — `REVIEW_CONFIG`, `derivePainLevel`, `computeLateByHours`, `isLateReview`**
  (`packages/shared/src/review/{config,pain,late}.ts` + the barrel): **ACCEPT at rework loop 1
  (round 2)** — `docs/reports/phase-02/features/F08-review-config-pain-late-helpers-gate.md`
  (QA verdict **PASS WITH NOTES**, **0 blocker / 0 major / 0 minor**, **`D-01-F08-1` CLOSED**,
  8/8 ACs PASS). Round 1 was **SEND BACK** on `D-01-F08-1` (`computeLateByHours` accepted
  calendar-impossible instants through V8 `Date.parse` rollover while `isoDateTimeSchema` rejects
  them); rework instruction **R-01** landed a **module-local** calendar/time-of-day component check
  in `review/late.ts` (no F01 import, no new export, no new file, no signature change) and the
  delivered `D-01-F08-1` test flipped PASS **unedited** (3/3). Evidence: F08 **114/114** Vitest ×3
  + **26/26** `node --test` ×3, QA Phase 02 **1995/1995** Vitest ×3 + **186/186** `node --test`,
  colocated review **112/112**, `tests/f01` **75/75**, `tests/f04` **121/121**, root `pnpm test`
  **45 files / 993 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, `pnpm lint` /
  `pnpm format:check` 0, `pnpm build` = pinned baseline; accepted grammar **not narrowed** (0 of
  7,704 schema-valid instants lost; 31,752-string corpus, 5,136 real instants exact); new mutation
  controls ML1/ML2/ML5 killed by the delivered test (+ML3 by colocated rows; ML4/ML6/ML7
  equivalent); guard pins unchanged **49 / 97**. Records: **DR-30** (round-1 guard adaptations +
  dev-flag rulings), **DR-31** (round-2 ACCEPT, notes N1-N4 ruled). **`B-02-14` CLOSED**;
  **`B-02-15` (F08 commit + fresh-clone re-check) AUTHORIZED** — commit
  `phase-02: review config, pain and late helpers [F08]`, explicit paths only, never
  `git add -A`; expected numbers in the gate's §"Fresh-Clone Re-check".
- **F07 — review enums (versioned constants) + English translation file**
  (`packages/shared/src/review/{enums,translation.en}.ts` + barrel): **ACCEPT at rework loop 0**
  — `docs/reports/phase-02/features/F07-review-enums-and-translation-gate.md` (QA verdict **PASS
  WITH NOTES**, 0 blocker, 0 major, 0 minor; **9/9 ACs PASS**; card never amended). Evidence:
  `tests/f01` **75/75**, `tests/f04` **121/121**, QA suites **165 + 23** (`tests/phase-02` total
  **1881** Vitest + **160** `node --test`), `pnpm test` **42 files / 928 tests** ×4 `NODE_ENV`,
  `packages/shared` review tests 47/47, `pnpm lint` 0, `pnpm typecheck` 0 (**8** `Done`),
  `pnpm format:check` 0, `pnpm build` 0 matching the pinned baseline, **18 mutants / 18 kills**,
  red-first evidence recorded. Two QA guard adaptations confirmed in writing (**DR-29 A**:
  43-file `src` pin — the card's conditional "43/44" measured 43 — and 93-symbol barrel pin; the
  developer stopped and reported the two red point-in-time pins instead of touching `tests/**`).
  Six notes ruled: `REVIEW_ENUMS.feltStrength` = `FELT_STRENGTH_IDS` confirmed as the contract
  (QA's either-list leniency → **`B-02-14`**, F08 QA may pin it exactly); the **17-map
  translation contract confirmed** (no maps for `repsInReserve`/`extraSetsPossible`/
  `sleepQuality`); the single `TankValue` alias, no numeric `z.infer` aliases and an unfrozen
  `REVIEW_TRANSLATION_EN` accepted as-is. New **`B-02-13`** (F07 uncommitted → commit
  authorized + fresh-clone re-check). F08 card QA-owned line amended (43 → 49 files, 93 → 97
  barrel symbols).
- **F06 — `Advice`, `Adjustment`, `AgentSnapshot`, `AgentOutput`**
  (`packages/shared/src/domain/{advice,adjustment,agent}.ts` + barrel): **ACCEPT at rework loop
  0** — `docs/reports/phase-02/features/F06-advice-adjustment-agent-schemas-gate.md` (QA verdict
  **PASS WITH NOTES**, 0 blocker, 0 major, 0 minor; **10/10 ACs PASS**; card never amended).
  Evidence: `tests/f01` **75/75**, `tests/f04` **121/121**, QA suites **132 + 30**
  (`tests/phase-02` total **1716** Vitest + **137** `node --test`), `pnpm test` **40 files /
  881 tests** ×4 `NODE_ENV`, `packages/shared` 20 files / 680 tests, `pnpm lint` 0,
  `pnpm typecheck` 0 (**8** `Done`), `pnpm format:check` 0, `pnpm build` 0 matching the pinned
  baseline, **21 mutants / 21 kills**, red-first evidence recorded. Two QA guard adaptations
  confirmed in writing (**DR-28 A**: 39-file `src` pin, 48-symbol barrel pin; the developer
  stopped and reported the two red point-in-time pins instead of touching `tests/**`). Eight
  notes ruled: the dev bounds the card does not state **confirmed as PM defaults in force**;
  `__proto__` skipped by zod's `z.record` **accepted** (no-pollution / primitives-only / ≤ 20
  keys invariant pinned); `Adjustment.params` string values not stripped → **`B-02-08`**
  extended; duplicate `allowedAdjustmentTypes`, the extra erased `AgentSnapshotSession` type,
  `safeTextSchema` vs plain structural labels and guardrails-not-schema-rules accepted as-is;
  **duplicated module-private enums accepted for Phase 2** (DR-17 deviation forced by the exact
  barrel pin) → **`B-02-12`** (Phase 8 rule-engine card owns the fix). New **`B-02-11`** (F06
  uncommitted → commit authorized + fresh-clone re-check). F07 card QA-owned line amended
  (39 → 43/44 files, 48 → 93 barrel symbols).
- **F05 — `Template`, `Plan` (+ `PlanWeek`), `PlannedSession`**
  (`packages/shared/src/domain/{template,plan}.ts` + barrel): **ACCEPT at rework loop 0**
  — `docs/reports/phase-02/features/F05-template-plan-session-schemas-gate.md` (QA verdict
  **PASS WITH NOTES**, 0 blocker, 0 major, 0 minor; 9/9 ACs PASS; card never amended).
  Evidence: `tests/f01` **75/75**, `tests/f04` **121/121**, QA suites **326 + 23**
  (`tests/phase-02` total **1584** Vitest + **107** `node --test`), `pnpm test` **37 files /
  772 tests** ×4 `NODE_ENV`, `packages/shared` 17 files / 571 tests, `pnpm lint` 0,
  `pnpm typecheck` 0 (**8** `Done`), `pnpm format:check` 0, `pnpm build` 0 matching the pinned
  baseline, **16 mutants / 17 kills**. Three QA guard adaptations confirmed in writing
  (**DR-27 A**: 33-file `src` pin, 40-symbol barrel, the DR-26 B `tests/f04` adaptation) and
  **`B-02-06` CLOSED** (`tests/f04` **121/121**, 8/8 — the 120/120 closure condition satisfied
  and exceeded by the allowed stricter same-version test). Six notes ruled: `Plan.version`
  unbounded and the `peakKm`/`stepKm` PM defaults → **`B-02-10`** (non-blocking);
  `PlannedTarget` type export accepted as-is; F05 free-text plain strings → **`B-02-08`**
  extended; structure-only validation confirmed with the Phase 4 boundary. New **`B-02-09`**
  (F05 uncommitted → commit authorized + fresh-clone re-check). F06 card QA-owned line amended
  (33 → 39 files, 40 → 48 barrel symbols).
- **F04 — `Activity` (+ `ActivityLap`), `StrengthSession` (+ sets/exercises, the single
  `strengthTemplateSchema` / `strengthSkipReasonSchema`)**
  (`packages/shared/src/domain/{activity,strength}.ts` + barrel): **ACCEPT at rework loop 0**
  — `docs/reports/phase-02/features/F04-activity-and-strength-schemas-gate.md` (QA verdict
  **PASS WITH NOTES**, 0 blocker, 0 major, 1 minor `D-01-F04-1`; 10/10 ACs PASS; card never
  amended). Evidence: `tests/f01` **75/75**, QA suites **339 + 20** (`tests/phase-02` total
  **1258** Vitest + **84** `node --test`), `pnpm test` **35 files / 690 tests** ×4 `NODE_ENV`,
  `packages/shared` 15 files / 489 tests, `pnpm lint` 0, `pnpm typecheck` 0 (**8** `Done`),
  `pnpm format:check` 0, `pnpm build` 0 matching the pinned baseline, **17/17 mutation
  controls killed**. Two QA guard extensions confirmed in writing (**DR-26 A**: 29-file `src`
  pin, 34-symbol barrel); `weightKg`/`plannedWeightKg` fractional kilograms **ruled correct**
  (Review §5 + REQ-F04-2); `exerciseId`/`name` plain bounded strings → `B-02-08`; the card was
  never amended. `D-01-F04-1` is a **pre-existing** Phase-01 guard, red since F01
  (`tests/f04/dependency-contract.test.mjs` expects `packages/shared` importer empty vs DR-14
  `zod`), outside F04's QA-owned scope → **`B-02-06`** (QA-only, scoping-only adaptation
  **authorized** for the next QA pass, DR-26 B; must close before the Phase 02 gate). New
  **`B-02-07`** (F04 uncommitted → commit authorized + fresh-clone re-check) and **`B-02-08`**.
  F05 card QA-owned line amended at this gate (29 → 33 files, 34 → 40 barrel symbols, plus the
  `B-02-06` file).
- **F03 — `Goal`, `FitnessProfile` (+ `RunResult`), `UserSettings` schemas**
  (`packages/shared/src/domain/{goal,profile,settings}.ts` + barrel): **ACCEPT at rework loop
  0** — `docs/reports/phase-02/features/F03-goal-profile-settings-schemas-gate.md` (QA verdict
  **PASS WITH NOTES**, 0 blocker, 0 major, 0 minor; 9/9 ACs PASS; card never amended).
  Evidence: `tests/f01` **75/75**, QA suites **401 + 20** (`tests/phase-02` total **919**
  Vitest + 64 `node --test`), `pnpm test` **33 files / 607 tests** ×4 `NODE_ENV`,
  `packages/shared` 13 files / 406 tests, `pnpm lint` 0, `pnpm typecheck` 0 (**8** `Done`),
  `pnpm format:check` 0, `pnpm build` 0 matching the pinned baseline, 9/9 mutation controls
  killed. Two QA guard extensions confirmed in writing (**DR-25**); six QA notes ruled (1-2 →
  `B-02-05`; 3-6 accepted as-is). New **`B-02-04`** (F03 uncommitted → commit authorized +
  fresh-clone re-check) and **`B-02-05`** (`UserSettings` leniencies deferred to the Phase 9 /
  Phase 21 cards); F04 card QA-owned guard line amended (PM doc, no scope change).
- **F02 — unit helpers (pace, duration) and date helpers** (`units/pace.ts`,
  `units/duration.ts`, `date/local-date.ts`, `date/week.ts` + barrel): **ACCEPT at rework loop
  0** — `docs/reports/phase-02/features/F02-units-and-date-helpers-gate.md` (QA verdict
  **PASS WITH NOTES**, 0 blocker, 0 major, 0 minor; 11/11 ACs PASS; card never amended).
  Evidence: `tests/f01` **75/75**, QA suites **312 + 11** (`tests/phase-02` total 518 ×3, and
  under `TZ=UTC` / `America/Adak` / `Pacific/Kiritimati` / `Asia/Jakarta`), `pnpm test`
  **30 files / 530 tests** ×4 `NODE_ENV`, `pnpm lint` 0, `pnpm typecheck` 0 (**8** `Done`),
  `pnpm format:check` 0, `pnpm build` 0 matching the pinned baseline, 5/5 mutation controls
  killed. Two QA guard extensions confirmed in writing (**DR-24**); new **`B-02-03`**
  (F02 uncommitted → commit authorized + fresh-clone re-check).
- **F01 — record envelope, ULID, primitives, untrusted text** (`zod` in `packages/shared`,
  the `tests/f01` guard adaptation, the `B-01-01` workspace guard, the DR-22 `.vite`
  ignores): **ACCEPT at rework loop 0** — `docs/reports/phase-02/features/F01-record-envelope-and-ulid-gate.md`
  (QA verdict **PASS WITH NOTES**, 0 blocker, 0 major, 0 minor; card amended once after the
  round-0 dev report for REQ-F01-12 / AC-F01-15..18, DR-22; plan typo `recordBaseFields`
  resolved by DR-23). Evidence: all 18 ACs PASS; `tests/f01` **75/75**; QA suites **206 + 33**
  (×3 deterministic, 206 in all four `NODE_ENV`); `pnpm install --frozen-lockfile` 0, `pnpm lint`
  0, `pnpm typecheck` 0 (**8** `Done`), `pnpm test` **25 files / 339 tests** ×4 `NODE_ENV`,
  `pnpm format:check` 0, `pnpm build` 0 matching the Phase 01 baseline (CSS 7.22 kB,
  JS 348.14 kB │ gzip 108.18 kB, precache 7 entries / 347.71 KiB) — all **with `apps/web/.vite/`
  present**. **`B-01-01` and `B-02-01` closed.**
- Phase 02 feature order: **F01, F02, F03, F04, F05, F06, F07, F08, F09, F10, F11** — all
  eleven cards written and **all eleven accepted** (F08 at rework loop 1; F01–F07, F09, F10 and
  **F11** at rework loop 0). **No feature in progress — the phase is at completion** (commits,
  the authorized `D-01-F11-1` QA fix, the fresh-clone re-check, the full phase regression, then
  `phase-report.md` + `phase-gate.md` and `awaiting_owner`).
  - F01 record envelope/ULID/primitives/text (+ `zod` in `packages/shared`, F01 guard
    adaptation, `B-01-01` guard); F02 unit + date helpers; F03 `Goal`/`FitnessProfile`/
    `UserSettings`; F04 `Activity` (+ laps)/`StrengthSession`; F05 `Template`/`Plan`/
    `PlannedSession`; F06 `Advice`/`Adjustment`/`AgentSnapshot`/`AgentOutput`; F07 review
    enums + English translation; F08 `REVIEW_CONFIG`/`derivePainLevel`/`computeLateByHours`;
    F09 review schemas; F10 `StorageAdapter` + `mergeRecords`; F11 `README.md` refresh.
- Phase 02 decisions added: **DR-14** (Phase 2 dependency allowlist amendment: `zod ^4.6.7`
  in `packages/shared` only; `tests/f01` guard terms, scoping-only), **DR-15** (in-house pure
  ULID, no library), **DR-16** (`packages/storage` dependency-free; nine collection names),
  **DR-17** (record envelope + strict-schema conventions), **DR-18** (PM field-level contract
  defaults where the build plan is silent, incl. `AgentOutput.schemaVersion` required),
  **DR-19** (review constant/translation split, `REVIEW_CONFIG`, pain/late rules, the
  skipped-review tension resolved with nullable `feltStrength`/`rpe`), **DR-20** (`B-01-01`
  closed by a QA-owned workspace guard; root `typecheck` script unchanged), **DR-21**
  (Phase 2 QA suites under `tests/phase-02/**` with a QA-owned vitest config), **DR-22**
  (generated Vite cache ignored by `.gitignore` `.vite/`, `eslint.config.js`
  `'**/.vite/**'` and `.prettierignore` `.vite/` — three one-line root-config edits in F01;
  the cache is never deleted by an agent), **DR-23** (`recordBaseFields` is not part of F01 —
  the card is the contract, `plan.md` corrected), **DR-24** (F02 QA guard extensions confirmed
  in writing — recursive exact 19-file `packages/shared/src` pin + exact barrel-symbol pin;
  helper grammar bounds recorded: `parsePace` `M:SS` 1-3 digit minutes / `H:MM:SS`,
  `parseDuration` `MM:SS` 1-2 digit minutes / `H:MM:SS`, `toLocalDate` UTC-`Z` instants only,
  lowercase IANA ids accepted, `units/barrel.test.ts` location), **DR-25** (F03 QA guard
  extensions confirmed in writing — recursive exact **25**-file `packages/shared/src` pin and
  exact barrel surface **27** symbols; strict-object unknown-key assertions on the parent path
  plus `issue.keys` + `issue.message`; `provider`/`model`/`timezone` tightening deferred to the
  Phase 9 / Phase 21 cards), **DR-26** (F04 QA guard extensions confirmed in writing — recursive
  exact **29**-file `packages/shared/src` pin and exact barrel surface **34** symbols; a
  **QA-only, scoping-only adaptation of `tests/f04/dependency-contract.test.mjs` to DR-14 is
  authorized** for the next QA pass — `packages/shared` importer must declare exactly `zod`,
  the other five `packages/*` importers stay `{}`, per-importer membership check kept, no
  assertion lowered; `weightKg`/`plannedWeightKg` fractional kilograms ruled correct per Review
  §5 + REQ-F04-2; `exerciseId`/`name` plain bounded strings → `B-02-08`), **DR-27** (F05 QA
  guard adaptations confirmed in writing — recursive exact **33**-file `packages/shared/src`
  pin, exact barrel surface **40** symbols, and the DR-26 B `tests/f04/dependency-contract.test.mjs`
  adaptation with **`B-02-06` CLOSED** at `tests/f04` **121/121** (8/8); the six F05 note
  rulings — `Plan.version` unbounded and the `peakKm`/`stepKm` PM defaults confirmed in force →
  `B-02-10`, the `PlannedTarget` type export accepted as-is, F05 plain-bounded free-text fields
  → `B-02-08` extended, structure-only template validation confirmed with the Phase 4
  `parseTemplate` boundary), **DR-28** (F06 QA guard adaptations confirmed in writing —
  recursive exact **39**-file `packages/shared/src` pin, exact barrel surface **48** symbols;
  the eight F06 note rulings — the dev bounds the card does not state confirmed as PM defaults
  in force, the `z.record` `__proto__` skip accepted with the no-pollution invariant pinned,
  `Adjustment.params` string values → `B-02-08` extended, duplicate `allowedAdjustmentTypes` /
  the extra erased `AgentSnapshotSession` type / `safeTextSchema` vs plain structural labels /
  guardrails-not-schema-rules accepted as-is, **duplicated module-private enums accepted for
  Phase 2** — a DR-17 deviation forced by the exact barrel pin → `B-02-12`, owned by the
  Phase 8 rule-engine card), **DR-29** (F07 QA guard adaptations confirmed in writing —
  recursive exact **43**-file `packages/shared/src` pin, exact barrel surface **93** symbols; the
  six F07 note rulings — `REVIEW_ENUMS.feltStrength` = `FELT_STRENGTH_IDS` confirmed as the
  contract and the QA either-list leniency → `B-02-14`, the 17-map translation contract
  confirmed, the single `TankValue` alias, no numeric `z.infer` aliases required, unfrozen
  `REVIEW_TRANSLATION_EN` accepted, F07's uncommitted state → `B-02-13`), **DR-30** (F08 QA
  guard adaptations confirmed in writing — recursive exact **49**-file `packages/shared/src`
  pin, exact barrel surface **97** symbols; the F08 gate rulings — `D-01-F08-1` **fixed now in
  rework 1** via module-local calendar/time-of-day component bounds in `review/late.ts` (no F01
  import, no new export/file/signature), the accepted instant grammar confirmed (`Date`, or an
  ISO instant with `Z`/numeric offset; naive and date-only rejected), `ReviewConfig = typeof
  REVIEW_CONFIG` confirmed with a parameter widening deferred to the consuming phase's card,
  `B-02-14` closing at the F08 ACCEPT gate, and no F08 commit while the gate is SEND BACK),
  **DR-31** (F08 gate round 2 — **ACCEPT at rework loop 1**: `D-01-F08-1` **CLOSED** with the
  delivered test flipping PASS **unedited** and the accepted grammar un-narrowed, 4 non-equivalent
  mutants killed with ML4/ML6/ML7 recorded as equivalent, QA notes N1-N4 ruled, **`B-02-14`
  CLOSED**, **`B-02-15` authorized** with the commit message, path list and expected fresh-clone
  numbers, and the **F09 card's QA-owned guard line amended** (exact `src` pin 49 → **51**, barrel
  surface 97 → **103**)), **DR-32** (F09 gate-prep — the dev report's **card omission** closed: a
  **QA-only, scoping-only adaptation of `tests/phase-02/f04-activity-and-strength-schemas/
  f04-source-scan.test.mjs` is authorized** — scope only `/\bstrengthReview/i` + `/\bRunReview\b/`
  to the two F04 modules, keep `/\blapSchema\b/`/`/\bLapSchema\b/` package-wide and byte-identical,
  add the positive ownership pin `… deepStrictEqual(..., ['review/schemas.ts'])` inside the same
  `it`, so `tests/f04` stays **121/121** and the Phase-02 guard run returns to **186/186**; the two
  card-named pins are confirmed in writing — exact `src` 49 → **51**, barrel 97 → **103** with the
  measured six-name diff; **F09 gets no commit** until an ACCEPT gate → `B-02-16`), **DR-33**
  (F09 **ACCEPT at rework loop 0** — A: the three guard adaptations confirmed in writing (exact
  `src` 49 → **51**, exact barrel 97 → **103**, and the DR-32 F04-scan form with its
  definition-form ownership pin and unchanged counts); B: **`D-01-F09-1` fixed now** — QA-only
  one-line class in `tests/phase-02/f02-units-and-date-helpers/f02-source-scan.test.mjs`
  (`it.each(MODULES)` → a `for` loop of `it`), applied in the next QA pass and closed before the
  F10 gate → `B-02-17`, **not** a rework and **not** backlogged; C: **new standing rule — every
  `node --test` claim reports zero `not ok` lines**, because `node:test` masks suite-definition
  errors; D: **`B-02-16` authorized** with the commit message, explicit path list and expected
  fresh-clone numbers; E: F10/F11 re-checked — neither invalidates a `tests/phase-02` package-wide
  scan and neither card needs amendment), **DR-34** (F10 **ACCEPT at rework loop 0** — A: the
  two QA test edits confirmed in writing (the DR-14 item 3 `packages/storage` positive pinning
  in `tests/f01/workspace-contract.test.mjs` — 5 placeholder `it`s retired → 6 positive `it`s,
  exact flat 8-file `src` set, `tests/f01` **76/76**; and the `B-02-17` / `D-01-F09-1` fix —
  `it.each(MODULES)` → a `for` loop of `it`, **14/14** with **zero `not ok`** lines, Phase 02
  guard run **245/245**); B: **`B-02-17` CLOSED**; C: notes N1-N6 ruled (N1 accept **76/76** —
  75 − 5 + 6, no re-merge; N2 instant-grammar leniency and N3 millisecond resolution accepted
  as-is → **`B-02-18`** non-blocking; N4 within-input duplicate ties without tombstone
  preference, N5 literal `isTombstone` and N6 three QA-side test-expectation errors accepted);
  D: **`B-02-19` (F10 commit + fresh-clone re-check) AUTHORIZED**; E: F11 re-checked — no card
  amendment, `B-02-08`/`B-02-12` gain no new member), **DR-35** (F11 **ACCEPT at rework loop
  0** — A: F11 accepted on 6/6 ACs, the QA 19-test guard (7 acceptance + 12 negative controls)
  biting on the Phase 01 README fixture, `tests/f07` **56/56 with `tests/**` untouched**, README
  diff `21 11` in the three permitted regions, root gauntlet green in the working tree and in a
  fresh clone at `5db4d7e`; B: **`D-01-F11-1` fixed now, QA-only, not a rework and not
  backlogged** — one file `tests/phase-02/f01-record-envelope-and-ulid/
  f01-vite-ignore-config.test.mjs`: cache-presence test working-tree-aware (present → every
  assertion verbatim; absent in a clone → the test still runs and passes on a real invariant,
  recommended `git ls-files apps/web/.vite` empty), `git check-ignore` probe
  path-existence-independent (trailing-slash directory form and/or `--no-index`, keeping the
  three probes and the `.gitignore:\d+:\.vite/` pin), a bite proof in the clone, closure =
  fresh clone **264/264 with zero `not ok`** and the working tree the same, per-file count as
  measured (default **14**) → **`B-02-20`**; C: notes N1-N4 ruled (N1 concurrent-load
  property-suite timeouts accepted, **the phase regression runs the phase-02 Vitest runner
  isolated** → **`B-02-22`**; N2 F11 uncommitted → **`B-02-21`**; N3 QA-owned test defect,
  correctly not edited mid-pass; N4 dev-report claims reproduced); D: **`B-02-21` (F11 commit
  `phase-02: README Phase 2 refresh [F11]`, explicit paths only, then the fix commit
  `phase-02: clone-safe f01 vite-ignore guard [gate]`, then QA fresh-clone re-check at that
  HEAD) AUTHORIZED** — one clone closes `B-02-20`, `B-02-21` and the ten outstanding
  `B-02-02`…`B-02-19` items; **F11 card QA-owned line amended** to name the authorized file;
  `B-02-05`/`B-02-08`/`B-02-10`/`B-02-12`/`B-02-18` unchanged)
- Phase 02 open backlog: **`B-02-02`** (F01 uncommitted — commit authorized, explicit paths
  only), **`B-02-03`** (F02 uncommitted at gate time — commit
  `phase-02: unit helpers and date helpers [F02]` authorized; QA fresh-clone re-check at that
  commit: `pnpm test` 30 files / 530 tests ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`,
  `pnpm build` = pinned baseline, `tests/f01` **75/75**, `tests/f02`…`tests/f07` 435 (510 with
  `tests/f01`), QA Phase 02 suites **518** + 44 `node --test`, F02 suite 312 under four host
  `TZ` values) and **`B-02-04`** (new: F03 uncommitted at gate time — commit
  `phase-02: goal, fitness profile and user settings schemas [F03]` authorized, explicit paths
  only; QA fresh-clone re-check: `pnpm test` **33 files / 607 tests** ×4 `NODE_ENV`,
  `pnpm typecheck` **8** `Done`, `pnpm build` = pinned baseline, `tests/f01` **75/75**,
  `tests/f02`…`tests/f07` 435, QA Phase 02 suites **919** Vitest + **64** `node --test`). All
  three **must close before the Phase 02 gate**; one commit/clone may cover several.
  **`B-02-05`** (new, non-blocking): `ai.provider`/`ai.model` accept the empty string and
  control characters, and `UserSettings.timezone` is a bounded string without IANA validation
  — the literal F03/DR-18 contract; the Settings UI card (Phase 9) and the AI-provider card
  (Phase 21) decide the tightening.
  **`B-02-06`** (**CLOSED at the F05 gate**): `D-01-F04-1` — the Phase-01
  `tests/f04/dependency-contract.test.mjs` lockfile-importer guard required every `packages/*`
  importer to be `{}`, red since F01 added `zod` to `packages/shared` (DR-14). The authorized
  QA-only, scoping-only adaptation (DR-26 B) landed in F05 QA: per-package membership check
  kept, `packages/shared` exactly `zod`, the other five importers `{}`, plus the allowed
  stricter same-resolved-version assertion → `node --test tests/f04/*.test.mjs` **121/121**
  (8/8; the 120/120 closure condition satisfied and exceeded, no test lost). **`B-02-07`**
  (new, must close before the Phase 02 gate): F04 is uncommitted —
  commit `phase-02: activity and strength session schemas [F04]` authorized, explicit paths
  only; QA fresh-clone re-check: `pnpm test` **35 files / 690 tests** ×4 `NODE_ENV`,
  `pnpm typecheck` **8** `Done`, `pnpm build` = pinned baseline, `tests/f01` **75/75**,
  `tests/f02`…`tests/f07`, QA Phase 02 suites **1258** Vitest + **84** `node --test`.
  **`B-02-08`** (non-blocking, **extended at the F05 gate**): `StrengthExercise.exerciseId`/
  `name` **and** the F05 plain-bounded free-text fields (`Template.name`/`author`, session
  `kind`/`phase`, segment `type`/`pace`/`startKm`, test `label`, `PlannedSession.title`/`kind`/
  `templateSessionId`, `Plan.templateId`/`inputHash`, `PlannedTarget.label`) carry no
  control-character stripping — the F09 review card and the Phase 4 `parseTemplate` card decide
  whether a template-sourced string must go through `safeTextSchema`; the UI renders them as
  text regardless.
  **`B-02-09`** (new, must close before the Phase 02 gate): F05 is uncommitted — commit
  `phase-02: template, plan and planned session schemas [F05]` authorized, explicit paths only;
  QA fresh-clone re-check: `pnpm test` **37 files / 772 tests** ×4 `NODE_ENV`, `pnpm typecheck`
  **8** `Done`, `pnpm build` = pinned baseline, `tests/f01` **75/75**, `tests/f04` **121/121**,
  `tests/f02`…`tests/f07`, QA Phase 02 suites **1584** Vitest + **107** `node --test`.
  **`B-02-10`** (new, non-blocking): `Plan.version` has no upper bound (literal REQ-F05-6
  `integer ≥ 1`) and the `progression.*.peakKm`/`stepKm` bounds are PM defaults (DR-27 C) — the
  Phase 4 planner card decides whether to add a ceiling or narrow them.
  **`B-02-11`** (new, must close before the Phase 02 gate): F06 is uncommitted — commit
  `phase-02: advice, adjustment and agent output schemas [F06]` authorized, explicit paths
  only; QA fresh-clone re-check: `pnpm test` **40 files / 881 tests** ×4 `NODE_ENV`,
  `pnpm typecheck` **8** `Done`, `pnpm build` = pinned baseline, `tests/f01` **75/75**,
  `tests/f04` **121/121**, `tests/f02`…`tests/f07`, QA Phase 02 suites **1716** Vitest +
  **137** `node --test`.
  **`B-02-12`** (new, non-blocking): duplicated module-private enum literals in the F06 modules
  (`engine|ai`, `info|warn|alert`, `quality|long|strength`, `base|build|peak|taper`, the
  `ruleId` 1-20 bound) — a DR-17 deviation forced by the exact 48-symbol barrel pin; the
  **Phase 8 rule-engine card** decides whether to export single shared definitions with its own
  barrel widening.
  **`B-02-08`** (extended again at the F06 gate): now also names `Adjustment.params` string
  values (`string ≤ 200`, no control-character stripping — literal REQ-F06-2); the Phase 8
  diff/undo UI must render `params` values as text.
  **`B-02-13`** (new, must close before the Phase 02 gate): F07 is uncommitted — commit
  `phase-02: review enums and English translation [F07]` authorized, explicit paths only, never
  `git add -A`; QA fresh-clone re-check: `pnpm test` **42 files / 928 tests** ×4 `NODE_ENV`,
  `pnpm typecheck` **8** `Done`, `pnpm build` = pinned baseline, `packages/shared` **22 files /
  727 tests** (derived), `tests/f01` **75/75**, `tests/f04` **121/121**, `tests/f02`…`tests/f07`,
  QA Phase 02 suites **1881** Vitest + **160** `node --test`.
  **`B-02-14`** (**CLOSED at the F08 gate round 2**, DR-31): QA's F07 bundle test accepted either
  felt-strength list for `REVIEW_ENUMS.feltStrength`; PM ruled the contract = `FELT_STRENGTH_IDS`
  (DR-29 B ruling 1). QA's exact pin landed inside the F08 suite
  (`f08-barrel.acceptance.test.ts` pins the ids list by identity, asserts it is not
  `FELT_STRENGTH_VALUES`, mutant M28 kills the alternative); the F07 file was correctly left
  alone. No developer action, no production change, no assertion lowered.
  **`B-02-15`** (new, must close before the Phase 02 gate — **commit AUTHORIZED at the F08 gate
  round 2**): F08 is uncommitted — commit `phase-02: review config, pain and late helpers [F08]`,
  explicit paths only, never `git add -A` (so `apps/web/.vite/`, `.openidea/` and the pre-existing
  `.commandcode/taste/taste.md` modification stay out); paths `packages/shared/src/review/
  {config,pain,late}{,.test}.ts`, `packages/shared/src/index.ts`,
  `tests/f01/workspace-contract.test.mjs`, `tests/phase-02/f01-record-envelope-and-ulid/
  barrel.test.ts`, `tests/phase-02/f08-review-config-pain-late-helpers/**`, the F08 reports and the
  PM doc updates; QA fresh-clone re-check: `pnpm test` **45 files / 993 tests** ×4 `NODE_ENV`,
  `pnpm typecheck` **8** `Done`, `pnpm build` = pinned baseline, `tests/f01` **75/75** (`src` pin
  49), `tests/f04` **121/121**, QA Phase 02 suites **1995** Vitest (f08 **114**) + **186**
  `node --test`, barrel pin 97.
  **`B-02-16`** (new, must close before the Phase 02 gate — **commit AUTHORIZED at the F09 gate,
  DR-33 D**): F09 is
  uncommitted (all F09 evidence — dev report and QA round — is working-tree evidence; same class
  as `B-02-02`…`B-02-15`). The commit is authorized because the F09 gate is **ACCEPT** (DR-30 B
  precedent) — `phase-02: review schemas [F09]`, with **explicit paths only**, never
  `git add -A` (so `apps/web/.vite/`, `.openidea/`
  and the pre-existing `.commandcode/taste/taste.md` modification stay out):
  `packages/shared/src/review/schemas{,.test}.ts`, `packages/shared/src/index.ts`,
  `tests/f01/workspace-contract.test.mjs`,
  `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts`,
  `tests/phase-02/f04-activity-and-strength-schemas/f04-source-scan.test.mjs` (DR-32),
  `tests/phase-02/f09-review-schemas/**`,
  `tests/phase-02/f02-units-and-date-helpers/f02-source-scan.test.mjs` (**only if** the `B-02-17`
  fix lands before the commit; otherwise it ships with F10), the F09 reports and the PM doc
  updates; then QA's
  fresh-`git clone` re-check (`pnpm test` **46 files / 1090 tests** ×4 `NODE_ENV`,
  `pnpm typecheck` **8** `Done`, `pnpm build` = pinned baseline, `tests/f01` **75/75** with the
  **51**-file `src` pin, `tests/f04` **121/121**, QA Phase 02 Vitest **2291/2291** (f09 **296**),
  QA Phase 02 `node --test` **206 counted / 206 pass** plus the `AC-F02-10` line only if the
  `B-02-17` fix has not landed, barrel pin **103**). Numbers are finalised in the F09 gate file
  §"Fresh-Clone Re-check".
  **`B-02-17`** (was "must close before the **F10 gate** — QA-only, AUTHORIZED"; **CLOSED at the
  F10 gate, DR-34 B**): `D-01-F09-1` — a
  `node:test` guard that silently never ran (`tests/phase-02/f02-units-and-date-helpers/
  f02-source-scan.test.mjs:41` uses `it.each`, which `node:test` lacks, so the `describe` throws at
  definition time and the four `AC-F02-10` module-existence assertions never executed since
  `716c708`; `node:test` does not count it in `# fail`, so runs still printed `206 / 206` and
  exited 0). **Fixed now** (DR-33 B): replace with a `for` loop of `it`, nothing else, `it.each`
  stays legal in Vitest files; closure = the file and the phase-02 guard run exit 0 with **zero**
  `not ok` lines and four visible passing subtests, per-file count reported as measured (PM count
  8 → **14**; QA's "8 → 11" looks low). No developer action, nothing lowered. **Standing rule
  (DR-33 C): every `node --test` claim reports zero `not ok` lines.** **CLOSED (F10 gate):** the
  fix landed — `f02-source-scan.test.mjs` `# tests 14 / # pass 14 / # fail 0` with **zero
  `not ok`** lines and four visible passing module subtests; Phase 02 guard run **245/245** with
  zero `not ok`.
  **`B-02-18`** (new at the F10 gate, non-blocking): `mergeRecords` instant-grammar leniency
  (`YYYY-MM-DDTHH:MMZ` without seconds accepted while `isoDateTimeSchema` requires seconds —
  leniency only; card §Risks keeps the shared zod schemas as the validation boundary) and
  millisecond resolution (fractions beyond 3 digits collapse to ms and fall to the tie rule) —
  the **Phase 5 local-adapter** and **Phase 13 Drive-sync** cards decide; no Phase 2 action.
  **`B-02-19`** (new at the F10 gate, must close before the Phase 02 gate — **commit
  AUTHORIZED**): F10 is uncommitted — commit `phase-02: storage adapter and merge [F10]`,
  explicit paths only, never `git add -A` (`packages/storage/package.json` and
  `pnpm-lock.yaml` are unchanged and stay out; `apps/web/.vite/`, `.openidea/` and the
  pre-existing `.commandcode/taste/taste.md` modification stay out); paths
  `packages/storage/src/{types,adapter,merge,index}{,.test}.ts`,
  `tests/f01/workspace-contract.test.mjs`,
  `tests/phase-02/f02-units-and-date-helpers/f02-source-scan.test.mjs`,
  `tests/phase-02/f10-storage-adapter-and-merge/**`, the F10 reports and the PM doc updates;
  QA fresh-clone re-check: `pnpm test` **49 files / 1140 tests** ×4 `NODE_ENV`, `pnpm typecheck`
  **8** `Done`, `pnpm build` = pinned baseline, `tests/f01` **76/76**, `tests/f04`
  **121/121**, QA Phase 02 Vitest **2371/2371** (f10 **80**), QA Phase 02 `node --test`
  **245/245 with zero `not ok`**, barrel pin **103**.
  **`B-02-20`** (new at the F11 gate, QA-only, **AUTHORIZED**, must close before the Phase 02
  gate): `D-01-F11-1` — a `node:test` guard that fails **only in a fresh clone**,
  `tests/phase-02/f01-record-envelope-and-ulid/f01-vite-ignore-config.test.mjs` **12/14**
  (Phase 02 guard run **243/245**, 1 `not ok`; 14/14 in the working tree with the cache present;
  pre-existing since `e1eae9e [F01]`, **not F11 code**). (a) the cache-presence test asserts
  `existsSync(apps/web/.vite)` — an untracked git-ignored Vite cache cannot exist in a clone;
  (b) `git check-ignore -v apps/web/.vite` (no trailing slash) exits 1 for a non-existent path
  against a directory-only pattern while `apps/web/.vite/` exits 0 → `.gitignore:10:.vite/`, so
  **the config is correct and the probe form is wrong**. Fix terms (DR-35 B): cache-presence
  test **working-tree-aware** (present → every current assertion verbatim; absent in a clone →
  the test still runs and passes on a real invariant, recommended `git ls-files apps/web/.vite`
  empty, branch visible in the name/message); ignore-rule probe **path-existence-independent**
  (trailing-slash directory form and/or `--no-index`), keeping the three probes and the
  `.gitignore:\d+:\.vite/` pin; the sibling "nine Phase 01 patterns" test, the `.openidea` pin
  and the `AC-F01-15`/`AC-F01-17` describes stay **byte-identical**; a **bite proof in the
  clone** (still fails if `.vite/` is removed from `.gitignore`); closure = fresh clone
  `f01-vite-ignore-config` exits 0 / **0 `not ok`**, Phase 02 guard run **264/264 with zero
  `not ok`**, working tree the same, per-file count reported as measured (default **14**). No
  developer action, no production/config/`.gitignore` change, no F11 rework; F11 does not
  reopen. **A QA suite cannot be red at the phase gate.**
  **`B-02-21`** (new at the F11 gate, must close before the Phase 02 gate — **commit
  AUTHORIZED**): F11 is uncommitted (all F11 evidence is working-tree evidence; the clone at
  `5db4d7e` carries the **Phase 1** README and no `tests/phase-02/f11-*`). Order: (1) commit
  `phase-02: README Phase 2 refresh [F11]` — explicit paths only, never `git add -A`:
  `README.md`, `tests/phase-02/f11-readme-phase2-refresh/**`, the F11 reports and the PM doc
  updates (`apps/web/.vite/`, `.openidea/`, `.commandcode/taste/taste.md` stay out); (2) QA
  applies the `B-02-20` fix; (3) commit `phase-02: clone-safe f01 vite-ignore guard [gate]`:
  `tests/phase-02/f01-record-envelope-and-ulid/f01-vite-ignore-config.test.mjs`, the QA
  test-report addendum and the PM doc updates; (4) QA fresh-clone re-check at that HEAD —
  expect clone clean, install 0, lint 0, `pnpm typecheck` **8** `Done`, `pnpm test` **49 files /
  1140 tests** ×4 `NODE_ENV`, `pnpm format:check` 0, `pnpm build` = pinned baseline,
  `pnpm test:e2e` 0, `tests/f01` **76/76**, `tests/f02` 38/38, `tests/f03` 76/76, `tests/f04`
  **121/121**, `tests/f05` 89/89, `tests/f06` 56/56, `tests/f07` 56/56, QA Phase 02 Vitest
  **2371/2371** (47 files, **isolated**), QA Phase 02 `node --test` **264/264 with zero
  `not ok`** (`f01-vite-ignore-config` **14/14**, `f02-source-scan` **14/14**), F11 suite
  **19/19**, barrel pin **103**, `packages/shared/src` **51** files, `packages/storage` 4 files
  / 51 tests. **That one clone also closes the ten outstanding `B-02-02`…`B-02-19` items**
  (they are blocked only by `D-01-F11-1`).
  **`B-02-22`** (new at the F11 gate, non-blocking): two 10,000-case property suites
  (`f09-property.test.ts`, `f10-merge-property.test.ts`) can time out at the Vitest 5 s default
  when `pnpm build`, the Phase 01 regression and the phase-02 runner run concurrently
  (2369/2371 once; isolated ×3 → **2371/2371**, durations 3.6–4.0 s / 2.4–2.8 s). No Phase 2
  test edit; **the Phase 02 regression runs the phase-02 Vitest runner isolated**; a QA-owned
  `testTimeout` bump is a candidate later card.
  **`D-01-F08-1`** (F08, minor) is **not** backlogged — it was **fixed in rework 1** (**DR-30 B**,
  rework instruction R-01 in the F08 gate file) and **CLOSED** by QA round 2 (DR-31): the delivered
  test flips PASS unedited, 0 open defects.
  **Closed at the F01 gate:** `B-01-01` (DR-20 — QA-owned workspace guard in
  `tests/f01/workspace-contract.test.mjs`, no root script change) and `B-02-01` (DR-22 — the
  three one-line ignores; `pnpm lint` / `pnpm format:check` exit 0 with the cache present;
  the cache was never deleted or edited; `.openidea/` untouched).
  Standing gate checks still apply (`pnpm typecheck` prints **8** `Done` lines; `pnpm test`
  runs with `NODE_ENV` unset, `development`, `test`, `production`).

## Phase 01 record (approved 2026-12-15)

- Owner approval: `docs/reports/phase-01/OWNER_APPROVED.md` (APPROVED, authorized phase 02).
- Phase 01 status: **approved** (`awaiting_owner` → approved; branch `phase-01-scaffold`, final
  commit `dcc44045f2109d619d5d3d17d9bb422a748521b4`, no milestone tag — `m1-ready` is only
  eligible after Phase 11 owner approval).
- Current feature: **none — all seven Phase 01 features ACCEPTED** (F01–F05 rework loop 0,
  F06 rework loop 1, F07 rework loop 0); phase completion is **done** — phase report
  `docs/reports/phase-01/phase-report.md`, phase gate `docs/reports/phase-01/phase-gate.md`,
  QA phase regression `docs/reports/phase-01/phase-regression-report.md` (verdict **PASS**,
  0 defects, fresh clone at `dcc4404`).
- Feature order: F01, F02, F03, F04, F05, F06, F07.
- Features accepted: F01 — workspace and root tooling (gate ACCEPT, rework loop 0;
  QA verdict PASS WITH NOTES, 0 blocker, 0 major, 2 minor);
  F02 — API worker health (`apps/api` Hono + `GET /api/health` + D1 binding config; gate
  ACCEPT, rework loop 0; QA verdict PASS WITH NOTES, 0 blocker, 0 major, 1 minor);
  F03 — web app shell (`apps/web` Vite + React + Tailwind + router + nav; gate ACCEPT,
  rework loop 0; QA verdict PASS WITH NOTES, 0 blocker, 0 major, 2 minor);
  F04 — web calls `/api/health` (zod client + Vite `/api` dev proxy + Home status states,
  plus the REQ-F04-10 nav active-state fix and the `B-01-06`/`B-01-07` carryover closures;
  gate ACCEPT, rework loop 0; QA verdict PASS WITH NOTES, 0 blocker, 0 major, 1 minor —
  `D-01-F04-1` accepted as a scoping adaptation);
  F05 — PWA: manifest, 192/512 icons, generated service worker, offline app shell
  (`vite-plugin-pwa ^2.0.0` dev-only, `src/pwa/pwaConfig.ts`, `/api/` `NetworkOnly`,
  `navigateFallback '/index.html'` + `/^\/api\//` denylist, `devOptions.enabled: false`;
  gate ACCEPT, rework loop 0; QA verdict PASS WITH NOTES, 0 blocker, 0 major, **0 minor**,
  7 notes triaged in the gate report);
  **F06 — dev-only "Load demo profile" stub (`apps/web/src/dev/LoadDemoProfileStub.tsx` +
  guarded Settings mount, no network/console, fully eliminated from `dist/**`; gate ACCEPT at
  **rework loop 1** — a QA round-0 FAIL on `D-01-F06-1` was closed in rework 1; QA round 1
  verdict **PASS**, 0 open defects, 0 blocker, 0 major, 0 minor)**;
  **F07 — `test:e2e` placeholder + README setup commands (`scripts/test-e2e-placeholder.mjs`
  printing the one-line Phase 9 notice and exiting 0, root `README.md` documenting the real
  setup/check commands with the 11-key root script inventory in both directions and the
  owner-only deploy boundary, root `package.json` `test:e2e` unchanged since F01; gate ACCEPT,
  rework loop 0; QA verdict PASS WITH NOTES, 0 blocker, 0 major, 0 minor — 56/56 tests)**.
- Open backlog: `B-01-01` (`pnpm typecheck` silently skips a package with no `typecheck`
  script; **decided in DR-20** — a QA-owned workspace guard added by Phase 02 F01, root
  script unchanged; the entry closes when F01 is accepted), `B-01-03` (pnpm ignored build script
  `esbuild`/`workerd`; observation), `B-01-05` (pnpm unmet peer `vitest@^4.1.0 || ^5.0.0`
  from `@cloudflare/workers-utils`; observation, no Phase 1 action per DR-08), `B-01-09`
  (health client does not check `content-type`; observation, later API card), `B-01-10`
  (`apps/web` bundle 348.14 kB minified, 7.22 kB CSS, and the bulk of the 347.71 KiB PWA
  precache after F06; observation, later size review), `B-01-13` (F05 icon generator script
  not committed; candidate later card with `apps/web/scripts/**`), `B-01-15` (Vitest resolves
  `import.meta.env.DEV` from the ambient shell `NODE_ENV`; observation + standing gate check —
  `pnpm test` with `NODE_ENV` unset, `development`, `test` **and** `NODE_ENV=production`; the
  F06 fix landed in rework 1 and QA added the guard `tests/f06/node-env-invariance.test.mjs`).
  Closed: `B-01-02`,
  `B-01-04`, `B-01-06` (nav active state — fixed by REQ-F04-10, `tests/f03` 75/75), `B-01-07`
  (`tests/f01` 71/71 with DR-06 as amended by DR-09), `B-01-08` (`D-01-F04-1` accepted as a
  test-scope scoping adaptation, rule recorded as DR-10), `B-01-11` (fresh `git clone` at the
  F04 commit `123b0b4` matched every expected number — F04 does not reopen), `B-01-12` (fresh
  `git clone` at the F05 commit `25db9e9` matched every expected number — install/lint/
  typecheck 8/`pnpm test` 19 files 177 tests in both `NODE_ENV` environments/format/build with
  the PWA artifacts, `tests/f01` 71/71, `tests/f02` 38/38, `tests/f03` 75/75, `tests/f04`
  119/119, `tests/f05` 89/89 — F05 does not reopen), `B-01-14` (F05 nuances accepted as-is),
  **`B-01-16`** (fresh `git clone` at the F06 commit `a663a76` matched every expected number —
  install 0, lint 0, typecheck 8, `pnpm test` 21 files / 202 tests ×4 `NODE_ENV`, format 0,
  build 0 with PWA artifacts, `tests/f01` 71/71, `tests/f02` 38/38, `tests/f03` 76/76,
  `tests/f04` 120/120, `tests/f05` 89/89, `tests/f06` 56/56 — F06 does not reopen),
  **`B-01-17`** (F07 committed at `dcc4404`; QA's full phase regression from a fresh `git clone`
  at that commit matched every expected number — install 0, lint 0, typecheck 8 `Done`,
  `pnpm test` 21 files / 202 tests ×4 `NODE_ENV`, format 0, build 0 with the PWA artifacts,
  `test:e2e` 0 with the placeholder notice, dry-run 0, `tests/f01` 71/71, `tests/f02` 38/38,
  `tests/f03` 76/76, `tests/f04` 120/120, `tests/f05` 89/89, `tests/f06` 56/56, `tests/f07`
  56/56 = 506/506 — F07 does not reopen), `B-01-18` (QA regression note `N-R-01`: stale
  `dist/index.html` 0.40 kB figure in PM docs; corrected to 0.57 kB here and in `memory-bank/**`).
- Next step (historical — **discharged**): Phase 02 was completed and **approved by the owner on
  2026-12-17** (`docs/reports/phase-02/OWNER_APPROVED.md`, "Approved. Continue to next phase.
  Recorded defaults accepted as documented.", authorized next phase 03), so **`OA-05` is closed**
  and **Phase 03 is the current phase** (`in_progress`; see the top of this file). At the time of
  the Phase 02 gate the state was `awaiting_owner` on branch `phase-02-shared-schemas` at
  `1984cef`. All eleven features were
  ACCEPT (F08 at rework loop 1; F01–F07, F09, F10, F11 at rework loop 0), QA's full phase
  regression is **PASS** (0 defects, clean clone), and PM wrote `phase-report.md` + `phase-gate.md`
  (**DR-36**). **The twelve previously outstanding items are CLOSED** — `B-02-02`, `B-02-03`,
  `B-02-04`, `B-02-07`, `B-02-09`, `B-02-11`, `B-02-13`, `B-02-15`, `B-02-16`, `B-02-19` (the
  feature commits + the one fresh-clone re-check) plus `B-02-20` (the `D-01-F11-1` QA-only guard
  fix, commit `1984cef`) and `B-02-21` (the F11 commit `874aa7a` + clone re-check); earlier
  closures `B-01-01`, `B-02-01`, `B-02-06`, `B-02-14`, `B-02-17` stand. Still open,
  **non-blocking**, each owned by a later card: `B-02-05` (Phase 9 / 21), `B-02-08` (Phase 4 / 8),
  `B-02-10` (Phase 4), `B-02-12` (Phase 8), `B-02-18` (Phase 5 / 13), `B-02-22` (run the phase-02
  Vitest runner isolated; candidate later QA `testTimeout` card). **Owner review is done**:
  `docs/reports/phase-02/OWNER_APPROVED.md` exists (2026-12-17), `OA-05` is discharged with it, and
  no manual browser/375 px/offline check applied (Phase 02 is pure data code). Phase 01 and Phase
  02 are closed and approved; **no tag exists** — `m1-ready` needs the Phase 11 approval.
- Phase 01 historic owner actions: `OA-01` (health visible in the browser), `OA-02` (375 px
  usability) and `OA-03` (offline app shell — `AC-F05-11`) were due before the Phase 01
  approval, which the owner gave on 2026-12-15; `OA-04` (hosting target / real D1 id) stays
  open for Phase 12. Optional: `WRANGLER_SEND_METRICS=false` silences the wrangler CLI
  telemetry notice.
- Phase 1 plan: `docs/reports/phase-01/plan.md`; state: `docs/reports/phase-01/state.md`;
  phase report: `docs/reports/phase-01/phase-report.md`; phase gate:
  `docs/reports/phase-01/phase-gate.md`; QA phase regression:
  `docs/reports/phase-01/phase-regression-report.md`; backlog: `docs/reports/backlog.md`.
- Decisions added: DR-06 (Phase 1 dependency allowlist), DR-07 (Phase 1 defaults),
  DR-08 (`hono` 4.x line, wrangler/workers-types pins, vitest peer warning),
  DR-09 (`apps/web` dev allowlist additions: `@types/react` `^19.3.4`, `@types/react-dom`
  `^19.3.0`, `wrangler` `^4.173.1`; script texts unchanged, deploy still owner-only),
  DR-10 (colocated web source-scan scoping rule: the card decides the exception, one named
  file + one named pattern, a pinning assertion is mandatory, nothing deleted or lowered, QA
  verifies the diff), **DR-11** (A: `vite-plugin-pwa ^2.0.0` dependency record — already
  DR-06-allowlisted, dev-only Workbox 7.4.1 tree, no direct `workbox-*` declaration,
  bump/re-verification rule; B: PM written confirmation of the three `tests/f03` DR-10
  adaptations for F05), **DR-12** (A: PM written confirmation of the three F06 QA carryover
  adaptations — `tests/f03/package-contract.test.mjs`, `tests/f03/source-guards.test.mjs`,
  `tests/f04/source-guards.test.mjs`, each scoping-only with a stricter pin; B: the F03
  colocated page contract `apps/web/src/routes/pages.test.tsx` must be authorized in the card
  and updated **DEV-aware, never DEV-false-only**, with explicit `vi.stubEnv('DEV', …)` stubs
  and no global `DEV` pin in the root `vitest.config.ts`), **DR-13** (A: PM written
  confirmation of the F07 QA adaptation of `tests/f01/scope-boundary.test.mjs` — "no `scripts/`
  exists yet" became positive pinning, scoping-only and stricter; B: the `.env` rule for docs —
  AC-F07-7 bans `.env` instructions/assignments/files, a required negated "no `.env` needed"
  sentence is compliant; C: real browser e2e starts in **Phase 9**, confirmed by playbook
  Step 7 / v2 Phase 9).
- Build evidence: **gate-accepted at F03, updated at F04, F05 and F06, confirmed in the phase
  regression** — `pnpm build` runs `apps/web` `vite build` and emits `dist/index.html`
  (**0.57 kB**; F03 emitted 0.40 kB, F05 added the `theme-color` meta — `B-01-18`) +
  `dist/assets/index-*.css` (7.22 kB after F06) + `dist/assets/index-*.js` (348.14 kB │ gzip
  108.18 kB; was 263.85 kB / 83.73 kB before `zod`, `B-01-10`); since F05 it also emits
  `dist/manifest.webmanifest` (0.43 kB, contract fields + valid hex colors),
  `dist/registerSW.js` (0.13 kB), `dist/sw.js` (1312 B), `dist/workbox-*.js` and
  `dist/icons/icon-{192,512}.png` (byte-identical to `public/icons`); precache 7 entries /
  347.71 KiB with **no `/api/` URL**; built HTML/CSS/manifest carry no external origin; the
  F06 dev stub is fully eliminated from `dist/**` (grep exit 1 over all 9 dist files).
- Regression state at the phase regression (fresh clone at `dcc4404`): **`tests/f01` 71/71
  (F07 DR-13 A adaptation), `tests/f02` 38/38, `tests/f03` 76/76 (F06 QA adaptation + pin),
  `tests/f04` 120/120 (F06 QA adaptation + pin), `tests/f05` 89/89, `tests/f06` 56/56,
  `tests/f07` 56/56 — all seven QA suites green, 506/506**. Root `pnpm test` is
  **21 files / 202 tests in all four `NODE_ENV` environments** (`NODE_ENV` unset, `development`,
  `test`, `production`), zero skipped/focused/todo — `D-01-F06-1` is **closed** (rework 1).
  `pnpm test:e2e` runs the honest F07 placeholder (exit 0, one-line Phase 9 notice, no test
  results). `B-01-11`, `B-01-12`, `B-01-16` and **`B-01-17`** are closed (the F04, F05, F06 and
  F07 fresh-clone re-checks matched every number); clone `git status --porcelain` empty before
  and after all commands.
- Standing gate checks for every future gate: `pnpm typecheck` prints **8** `Done` lines
  (`B-01-01`), and `pnpm test` from the repo root is run with **`NODE_ENV` unset,
  `development`, `test` and `NODE_ENV=production`** (`B-01-15`, DR-12 B rule 5 as widened at
  the F06 ACCEPT gate), **plus (added at the F09 gate, DR-33 C) every `node --test` claim reports
  zero `not ok` lines** — `node:test` does not count a suite-definition error in `# fail`, so the
  exit code and the `# tests / # pass / # fail` summary alone can hide a `describe` that never
  registered (`D-01-F09-1`). **Added at the F11 gate (DR-35 C): the phase-02 Vitest runner is
  run isolated** — the two 10,000-case property suites can time out at the 5 s default under
  concurrent load (`B-02-22`; isolated ×3 → 2371/2371).
