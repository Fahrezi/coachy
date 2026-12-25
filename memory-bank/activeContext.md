# Active Context

- **Current (2026-12-26 — Phase 11 `phase-11-m1-hardening` — COMPLETE, `awaiting_owner` (owner gate REQUIRED, `OA-15`; M1 acceptance pending owner), `DR-139`; 4/4 features ACCEPT at rework loop 0, 0 open defects; QA full Phase 01–11 regression PASS, 0 production-behaviour defects; not blocked, no escalation open):** branch `phase-11-m1-hardening`, HEAD **`04bb5b0`** (phase-end commit: `D-11-R-01` + `D-11-R-02` fixes + Phase 11 reports); features `58e38e6` F01 · `703836c` F02 · `4b06d6a` F03 · `bfe3e31` F04. **Phase 11 gate = ACCEPT 4/4, state `awaiting_owner`** — `docs/reports/phase-11/phase-gate.md`, `phase-report.md`, **`docs/reports/m1-report.md`** (M1 definition of done, phases 1–11, demo R01–R22, charts/7E, accept/reject/undo, export/import, perf, no-network, AI-readiness, open items, M1 acceptance verdict). Regression (`phase-regression-report.md`, one fresh clone outside the repo at `bfe3e31` + the two fixes now committed): root **177 files / 3080 tests ×4 `NODE_ENV`**, typecheck **8** `Done`, install / lint / format / build / `test:e2e` / `wrangler deploy --dry-run` 0 (394 modules, JS 981.38 kB, CSS 12.01 kB, precache **8 / 1325.06 KiB** — record only), node guards **1499 / 1499 zero `not ok`** (122 files, 16 families), isolated runners phase-02 **2376** · phase-03 **742** · phase-04 **1102** · phase-05 **553** · phase-06 **142** · phase-07 **184** · phase-08 **164** · phase-09 **190** · phase-10 **91** · phase-11 **161**. **`D-11-R-01` CLOSED** (developer: generator narrows on `'error' in result` so the Phase 04 out-of-tree CommonJS probes compile; both specs 24/24); **`D-11-R-02` CLOSED** (QA-only exact/stricter phase-05 Settings pins; phase-05 node 148/148 exit 0). **Perf proxy:** Trends **228.6** isolated / 269.0–294.8 parallel, Home **120.2**, Plan **145.6**, Advice **94.6** — all ≤ 1000 (`OA-14` real phone, owner). **Backlog:** `B-11-08` CLOSED (phase-end pass done), `B-11-01`/`B-11-03`/`B-11-05`/`B-11-06`/`B-11-09` CLOSED (commits landed), `B-11-02`/`B-11-04` re-verified, `B-09-02` CLOSED; open non-blocking `B-11-07`, `B-09-05`, `B-09-09`, `B-09-13`, `B-08-14`, `B-07-03` Settings UI half, `B-03-05`, `B-03-06`, `B-02-22`, `B-01-10`. **Owner review pack:** `docs/reports/owner-actions.md` §"Phase 11 / M1 owner review" (`OA-15` — accept/override **DR-129 … DR-139**, decide `B-09-05` Playwright; `OA-14`; `OA-13` manual `.ics` import still unreported). **Next action: STOP — owner review of Phase 11 and M1.** **`m1-ready` tag NOT written** — only after `docs/reports/phase-11/OWNER_APPROVED.md`; no merge, no tag, no deploy or secret command; PM wrote `docs/**` and `memory-bank/**` only. Time not certifiable (wall span 32 h 43 min 37 s incl. unattended gaps, QA phase-end tail unlogged).
- *(Superseded — Phase 11 F04 gate ACCEPT (2026-12-25), `DR-129 … DR-138`; kept as history.)* **Current (2026-12-25 — Phase 11 `phase-11-m1-hardening` — `in_progress`, **F01 + F02 + F03 + F04 ACCEPT at rework loop 0, 0 open defects — F04 acceptance B accepted, phase-end pass pending**; `DR-129 … DR-138`; not blocked, no escalation open):** branch `phase-11-m1-hardening` from `integration` after Phase 10 owner approval. **F04 — M1 acceptance B — ACCEPT** (`docs/reports/phase-11/features/F04-m1-export-import-perf-ai-readiness-gate.md`, **DR-138**): QA **PASS**, **0 production defects**, **AC-F04-1 … AC-F04-4 PASS** (AC-F04-5 fresh clone and AC-F04-6 full Phase 01–11 regression are the phase-end pass, not this round); F04 Vitest **29 / 50** (4 files), F04 `node --test` **1 / 15** files (8 tests); export/import **229 records** deep-equal across 14 collections (104-week boundary 2,078 records, 1,815,134 B); perf medians Trends **228.6** isolated / **269.0–294.8** parallel, Home **120.2**, Plan **145.6**, Advice **94.6** — all **≤ 1000**; headroom ≤ 250 ms met except Trends in the two parallel runs (PASS band, recorded); AI-readiness items 1–4 PASS; DR-135 C / DR-136 B re-pin audit exact/stricter, no further pin edits; root lint / format:check / build 0, typecheck **8** `Done`, `pnpm test` **177 files / 3080 tests** under `NODE_ENV` unset and `production` (known `B-09-13` flake, standalone 3/3, rerun green). QA-only delivery: `tests/phase-11/f04-*/**` (6 files) + the QA report; no production/config/dependency/rule/threshold change. **Rulings:** D-F04-1 checklist wording `'rule'` → `'engine'` corrected in the card (schema frozen); D-F04-2 frozen DR-105 pipeline accepted as satisfying checklist item 4 (`proposeAdjustment` 0 production call sites; card wording corrected; future AI-source card routes through it → `B-11-07`); D-F04-3 frozen disabled `ai` settings placeholder accepted as "no AI configuration surface". **`OA-14` opened** (real mid-range-phone measurement); **`B-09-02` CLOSED** on the proxy evidence + `OA-14` opened. **F04 commit AUTHORIZED → `B-11-06`** (`phase-11: M1 acceptance B export/import, 2-year render, AI-readiness [F04]`, explicit paths only, never `git add -A`, incl. the DR-135 C / DR-136 B re-pinned guard files). **`B-11-08`** new — phase-end pass pending. **Next: phase-end pass** — commit F04 tests/report + re-pins, one fresh clone, full Phase 01–11 regression, `phase-regression-report.md`, `docs/reports/m1-report.md`, `phase-report.md`, `phase-gate.md`, state `awaiting_owner`, stop for owner review. No code, test, config or git write by PM.
- *(Superseded — Phase 11 F04 gate ACCEPT (2026-12-25), `DR-129 … DR-138`; kept as history.)* **Current (2026-12-24 — Phase 11 `phase-11-m1-hardening` — `in_progress`, **F01 + F02 + F03 ACCEPT at rework loop 0, 0 open defects — current feature F04**; `DR-129 … DR-137`; not blocked, no escalation open):** branch `phase-11-m1-hardening` from `integration` after Phase 10 owner approval. **F03 — M1 acceptance A — ACCEPT** (`docs/reports/phase-11/features/F03-m1-rule-chart-pipeline-acceptance-gate.md`, **DR-137**): QA **PASS**, **0 production defects**, **AC-F03-1 … AC-F03-8 all PASS**; F03 Vitest **4 files / 50 tests ×2** (cap 50), F03 `node --test` **3 files / 12 tests ×2** (cap 15) zero `not ok`, the 6 DR-135 files + `tests/f06/component.test.mjs` **144/144**, root lint / format:check / build 0 (precache 8 / 1325.06 KiB — record only), `pnpm typecheck` **8** `Done`, `pnpm test` **177 files / 3080 tests** under `NODE_ENV` unset and `production`. Delivered QA-only (no production file): `tests/phase-11/f03-rule-chart-pipeline/**` (9 files) — all 22 rules **R01–R22 fire** through `loadEngineRecords → buildEvaluateContext → evaluate` (exact fired set), clean-window / trimmed / empty-history / determinism negatives, every chart + 7E display with series equal to their models, Accept / Reject / Undo + latest-only + R22 guardrail refusal; no-network proof over 124 `apps/web/src` modules (`fetch(` = `api/health.ts` only), 5 demo modules and built `dist/**`; every fixture from `generateDemoData`. **Rule note ruled: R18/R19/R20 are drafts-only by engine design** (36 / 36 / 7 drafts; R21 advice + drafts) — not a defect, no card change. **DR-137 C:** the DR-135 C / DR-136 B re-pins (6 guard files / 7 arms + `tests/f06/component.test.mjs` `headingCount` 3 → 4) were applied in the F03 round, not the phase-end pass — **timing deviation only, accepted**, PM read-only diff review confirmed each exact; `'stopped'` arm in `f08`/`f09` same class, accepted as recorded; **`B-11-02` / `B-11-04` CLOSED**, F04 phase-end pass audits them in the fresh clone + full Phase 01–11 regression. **F03 commit AUTHORIZED → `B-11-05`** (`phase-11: M1 acceptance A rule, chart, pipeline and no-network proof [F03]`, explicit paths only, never `git add -A`). **Next: F04 — M1 acceptance B + phase-end pass** (`features/F04-m1-export-import-perf-ai-readiness.md`, QA-led: export/import review fields, 2-year render budget, AI-readiness checklist, re-pin audit, one fresh clone, full Phase 01–11 regression → `phase-report.md`, `phase-gate.md`, `docs/reports/m1-report.md`, state `awaiting_owner`, stop for owner review). No code, test, config or git write by PM.
- *(Superseded — Phase 11 F03 gate ACCEPT (2026-12-24), `DR-129 … DR-137`; kept as history.)* **Current (2026-12-24 — Phase 11 `phase-11-m1-hardening` — `in_progress`, **F01 + F02 ACCEPT at rework loop 0, 0 open defects — current feature F03**; `DR-129 … DR-136`; not blocked, no escalation open):** branch `phase-11-m1-hardening` from `integration` after Phase 10 owner approval ("Approved. Continue to Phase 11. After Phase 11, owner will rework the plan."). **F02 — "Load demo data" button — ACCEPT** (`docs/reports/phase-11/features/F02-load-demo-data-button-gate.md`, **DR-136**): QA **PASS**, **0 production defects**, **AC-F02-1…11 all PASS**; F02 Vitest **4 files / 33 tests ×2** (cap 50), F02 `node --test` **12/12 ×2** (cap 15) zero `not ok`, phase-05 source scans **114/114**, phase-10 `f02-source-pins` **11/11**, `f02-pages.acceptance` **8/8**, affected cross-phase node guards **614 / 613** (one fail = the F06 pin below); root install --frozen-lockfile / lint / `format:check` / build 0 (precache 8 / **1325.06 KiB** — record only), `pnpm typecheck` **8** `Done`, `pnpm test` **177 files / 3080 tests** under `NODE_ENV` unset and `production` (one known `B-09-13` flake, standalone 3/3, rerun green). Shipped `apps/web/src/demoData/{loadDemoData.ts,LoadDemoDataButton.tsx}` + colocated tests (16 + 13), one import line + one JSX line in `SettingsPage.tsx`, `SettingsPage.test.tsx` +5, 8 additive `settings.demoData*` keys (46 → 54, 17 groups unchanged) + `translation.test.ts` +1; loader writes the ten collections through `services.adapter` only (228 writes), nothing to `advice`/`adjustments`/`drafts`/`syncQueue`, repeat load upserts; guard over the ten written collections; ships in the production build (no `DEV` gate), F06 stub untouched and absent from `dist/**`; no manifest/tsconfig/lockfile/schema/config/rule/dependency change. Pins applied (DR-133 C, exact/additive): three phase-05 `storageImporters` **20 → 23**, phase-10 `TOP_LEVEL_DIRECTORIES` **16 → 17** (`+ 'demoData'`), phase-10 `/settings` `<h2>` **7 → 8**. **DR-136 B (PM enumeration gap, not a QA or developer defect):** `tests/f06/component.test.mjs:442` `headingCount` **3 → 4** — the new F02 `<h2>` "Demo data" adds a fourth heading; `tests/f06/**` is never pre-authorized so QA stopped and reported — **QA-only exact re-pin AUTHORIZED for the ONE phase-end pass** (`B-11-04`, also covering any other same-class Phase 11 pin found red at phase end; closes before the Phase 11 gate); no production change, no rework. **DR-136 C:** the F02 card's Required Test Coverage bullet "a store with only `advice` → confirm path" contradicted REQ-F02-5 — REQ-F02-5 governs (a store holding only `advice` loads directly) and the bullet is corrected; no AC moved. **F02 commit AUTHORIZED → `B-11-03`** (`phase-11: load demo data button [F02]`, explicit paths only, never `git add -A`); F01 commit `B-11-01` and the DR-135 re-pin `B-11-02` stand. **Next: F03 — M1 acceptance A** (`features/F03-m1-rule-chart-pipeline-acceptance.md`, QA-led; developer only on a PM-assigned defect), then F04 (M1 acceptance B + phase-end pass: one guard re-pin pass, one fresh clone, one full Phase 01–11 regression, `phase-report.md`, `phase-gate.md`, `docs/reports/m1-report.md`, state `awaiting_owner`, stop for owner review). Open, non-blocking: `B-09-02` (F04), `B-07-03` demo-data half (F01 — generator seeds a starting weight per exercise; Settings "current weights" UI stays open), `B-09-05` (not owned), `B-09-09`, `B-09-13`, `B-08-14`, `B-03-05`, `B-03-06`, `B-02-22`, `B-01-10` and earlier carried items. No code, test, config or git write by PM; nothing merged, no tag, no deploy or secret command.
- *(Superseded — Phase 11 F01 gate ACCEPT (2026-12-24), `DR-129 … DR-135`; kept as history.)* **Current (2026-12-24 — Phase 11 `phase-11-m1-hardening` — `in_progress`, **F01 ACCEPT at rework loop 0, 0 open defects — current feature F02**; `DR-129 … DR-135`; not blocked, no escalation open):** branch `phase-11-m1-hardening` from `integration` after Phase 10 owner approval ("Approved. Continue to Phase 11. After Phase 11, owner will rework the plan."). **F01 — deterministic demo-data generator — ACCEPT** (`docs/reports/phase-11/features/F01-demo-data-generator-gate.md`, **DR-135**): QA **PASS**, **0 production defects**, **AC-F01-1…11 all PASS**; F01 Vitest **49/49 ×2** (7 files, cap 50), F01 `node --test` **18/18 ×2** (cap 15) zero `not ok`, `tests/f01` **66/66**, phase-02 Vitest **47 / 2376**, phase-05 source scans **114/114**, `tests/f04/dependency-contract` 9/9; root install --frozen-lockfile / lint / `format:check` / build 0 (precache 8 / **1301.46 KiB** — record only), `pnpm typecheck` **8** `Done`, `pnpm test` **175 files / 3045 tests** under `NODE_ENV` unset and `production`. Shipped `packages/shared/src/demo/{index,prng,generator}.ts` + three colocated tests (exactly six files), `packages/shared/src/index.ts` one additive line (`export * from './demo';`); barrel runtime surface **103 → 107** (`DEMO_SEED`, `DEMO_PROFILE`, `generateDemoData`, `demoDatasetCounts`), `packages/shared/src` **51 → 57**; 12-week review dataset + 104-week 2-year dataset (204 activities / 623 laps / 312 strength sessions / 206 run reviews / 312 strength reviews / 312 follow-ups / 104 weekly reviews / 104 plan weeks, 1,815,134 B), **R01–R22 reachable** (thresholds read from the rule modules + `REVIEW_CONFIG`), no `advice`/`adjustments`/`drafts`, no manifest/tsconfig/lockfile/schema/config/rule/dependency change; two optional Appendix A fields (`restingHr: 58`, `maxHr: 188`) accepted as recorded (`maxHr` needed for R04 reachability). **DR-135 (PM enumeration gap — not a QA or developer defect):** **7 red assertions in 6 older cross-phase guard files** — phase-02 `f04`/`f05`/`f07` source scans (`'A'|'B'|'C'` template-order literal, `activityLapSchema`) and `f08`/`f09` source scans (`'sharp'` pain character), plus phase-08 `f01-source-pins` (shared `src` 57 vs 51) — **QA-only exact/stricter re-pin AUTHORIZED for the ONE phase-end pass** (`B-11-02`; also covers any other same-class Phase 11 pin found red at phase end; must close before the Phase 11 gate); **no production data changed to satisfy a guard**, every other arm byte-identical, a bite control per re-pinned arm, before → after reported. **F01 commit AUTHORIZED → `B-11-01`** (`phase-11: deterministic demo-data generator [F01]`, explicit paths only, never `git add -A`; `.commandcode/taste/taste.md`, `.openidea/`, `apps/web/.vite/` and the DR-135 re-pin stay out). **Next: F02 — "Load demo data" button** (`apps/web/src/demoData/**` + one `/settings` "Demo data" section; QA authors `tests/phase-11/f02-load-demo-data/**` in parallel), then F03/F04 (QA-led M1 acceptance + phase-end pass). Open, non-blocking: `B-09-02` (F04), `B-07-03` demo-data half (F01 — generator seeds a starting weight per exercise; Settings "current weights" UI stays open), `B-09-05` (not owned), `B-09-09`, `B-09-13`, `B-08-14`, `B-03-05`, `B-03-06`, `B-02-22`, `B-01-10` and earlier carried items. No code, test, config or git write by PM; nothing merged, no tag, no deploy or secret command.
- *(Superseded — Phase 11 PM plan (2026-12-24), `DR-129 … DR-134`; kept as history.)* **Current (2026-12-24 — Phase 11 `phase-11-m1-hardening` — `in_progress`, PM plan written, `DR-129 … DR-134`).** Final M1 phase; branch from `integration` after Phase 10 owner approval ("Approved. Continue to Phase 11. After Phase 11, owner will rework the plan."). **4 cards**: **F01** deterministic seeded demo generator `packages/shared/src/demo/**` (`DEMO_SEED`, `DEMO_PROFILE`, `generateDemoData({seed,startDate,weeks})`, `demoDatasetCounts`; 12-week review dataset + 104-week 2-year dataset; scenarios: normal block, missed long run, two low-strength high-RPE weeks, left-calf niggle → pain + follow-up, recovery week, heat+stomach challenge pattern, skip-reason pattern, strength RIR/extra sets for R18/R19/R20/R21, next-day soreness; every record validated by its shared schema; no advice/adjustments in the dataset); **F02** "Load demo data" button `apps/web/src/demoData/**` + one `/settings` "Demo data" section (ships in production, NOT a DEV stub; one directory + one import line + one JSX line; 8 additive `settings.demoData*` keys; two-step confirm on a non-empty store; writes the ten collections through `services.adapter` only); **F03** M1 acceptance A — **QA-led**, rules **R01–R22** fire at least once on the 12-week demo data and nothing fires when it should not (clean-window + trimmed-dataset + empty-history negatives), every dashboard chart + 7E display, accept/reject/undo through `runEngine`/`acceptAdjustment`/`rejectAdjustment`/`undoLastAccepted`, no-network scan over `apps/web/src`, the demo modules and `dist/**` (single `fetch` site = `/api/health`); **F04** M1 acceptance B — **QA-led** + phase-end pass: export/import deep-equal for every review field, 2-year render budget on `generateDemoData({ weeks: 104 })` (jsdom `performance.now()` ×3, median, **acceptance ≤ 1000 ms per screen**, headroom target ≤ 250 ms, `OA-14` real-phone owner action at the gate, never tuned), AI-readiness checklist (roadmap §3: `source: 'rule'`, check-ins per session, readiness derived + reproducible (PM ruling — no readiness snapshot record in M1), single `proposeAdjustment` call site), one cross-phase guard re-pin pass, one fresh clone, one full Phase 01–11 regression. Then `phase-report.md`, `phase-gate.md`, **`docs/reports/m1-report.md`**, state `awaiting_owner`, **stop for owner review** (`m1-ready` is the orchestrator's step after `OWNER_APPROVED.md`). **No new dependency** (DR-130), **no new workspace package** (generator inside `packages/shared/src/demo/**` so `tsc --noEmit` covers it and the manifest needs no change), **no Playwright** (DR-109 holds; `B-09-05` not owned by Phase 11), no schema/rule/threshold/config change, no AI/Coach tab/network. Owned backlog: `B-09-02` (F04), `B-07-03` demo-data half (F01). Pre-authorized QA pins (DR-133 C): `tests/f01/workspace-contract.test.mjs` (shared `src` **51 → 57**, `+ 'demo'`, floor 57), `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` (**103 → 107**), the three `tests/phase-05/f0*-source-scan.test.mjs` `storageImporters` arrays (**20 → 20 + k**), `tests/phase-09/f01-app-foundation/{f01-source-pins.test.mjs,f01-ui-primitives.acceptance.test.tsx}` exact enumerations, any Phase 09/10 pin enumerating `SettingsPage` sections or `apps/web/src` modules — exact/additive only; never `tests/f06/**`, `tests/f03/**`, `tests/f04/**`, `tests/f07/**`, `tests/f02/**`, `tests/phase-03/**`, any no-network/no-AI/privacy guard, any AC/tolerance/budget, manifests, tsconfig, lockfile. **Next: developer + QA author F01 in parallel.** Plan `docs/reports/phase-11/plan.md`, state `state.md`, cards `docs/reports/phase-11/features/F01…F04`. No code/test/config/git write by PM; nothing merged, no tag, no deploy or secret command.
- *(Superseded — Phase 10 closeout (2026-12-24), `DR-128`; kept as history.)* **Current (2026-12-24 — Phase 10 `phase-10-ics` — COMPLETE, **`awaiting_owner`** (owner gate **REQUIRED**, **`OA-13`**), `DR-128`; **2/2 features ACCEPT at rework loop 0**, **QA full Phase 01–10 regression PASS, 0 product defects**; not blocked, no escalation open, `DR-120 … DR-128`):** branch `phase-10-ics` at HEAD **`341e580`** (`phase-10: phase 5 importer pin update and phase regression [gate]` = the DR-127 three-file re-pin + the regression report); features `c5f4702` F01 · `9c0762d` F02; range `e7ad9e7..341e580` = **82 files, +11 226 / −58**; gate commit 6 files `+291 / −1` (3 phase-05 source-scan pins `+4` each, the report, 2 memory-bank files). **QA's one fresh clone outside the repo** (`git status --porcelain` 0 lines before the first command and after all runs) + full Phase 01–10 regression: **PASS**; `D-10-R-01` (3 deterministic stale exact Phase 05 `storageImporters` pins, 17 → 20) ruled a **PM enumeration gap**, no production defect, no rework, **CLOSED** by the DR-127 QA-only exact/additive three-file re-pin — phase-05 node **148/148 exit 0**. Numbers: install / lint / format / `test:e2e` / `wrangler deploy --dry-run` 0, **`typecheck` 8 `Done`**, `pnpm test` **172 files / 3013 tests** under `NODE_ENV` unset, `development`, `test` and `production` (no `SettingsPage` flake), `pnpm build` 0 (389 modules, JS 956.81 kB, CSS 12.01 kB, precache **8 / 1300.66 KiB** — record only), **1449 / 1449 `node --test` assertions zero `not ok`** (`tests/f01…f07` 533 + `tests/phase-02…08` 805 + `tests/phase-09` 65 + `tests/phase-10` 46), isolated runners phase-02 **2372** · phase-03 **742** · phase-04 **1102** · phase-05 **553** · phase-06 **142** · phase-07 **184** · phase-08 **164** · phase-09 **190** · phase-10 **91** (F01 49 + F02 42). **All Phase 10 ACs PASS** (`AC-F01-1…11`, `AC-F02-1…10`): RFC 5545 parse with `ical.js`, event times/`TZID`/`VTIMEZONE`, stable UIDs, `VALARM` on long runs only, `DESCRIPTION` + paces, framing/escaping, fail-closed `RangeError`, download UI on `/plan` and `/settings`, offline, 375 px / 44 px / a11y / dark-light, **no Google permission / OAuth / scope / sync, no network**, `ical.js` root devDependency only. **The one non-automatable line — the manual Google/Apple `.ics` import — is `OA-13`.** **CLOSED:** `B-10-04`, `B-10-01`, `B-10-03`, `B-10-02`; **open non-blocking, unchanged:** `B-09-09`, `B-09-13`, `B-09-05`, `B-08-14` and every earlier carried item. Reports `docs/reports/phase-10/phase-report.md` + `phase-gate.md`, state `docs/reports/phase-10/state.md` (**`awaiting_owner`**), owner review `docs/reports/owner-actions.md` §"Phase 10 owner review" (**`OA-13`**), decisions **DR-120 … DR-128**. **Time: Step 5 / 6 h combined with Phase 8 — NOT certifiable** — wall span `2026-12-24T14:16:13` → closeout `2026-12-24T16:19:42` (+07:00) = **2 h 3 min 29 s**, same day, no overnight gap; logged rows `14:16:13` → `16:00:48` = 1 h 44 min 35 s; active time not certifiable (durations on 3 of 6 rows; both dev+QA rows wall spans only with `~` starts; QA phase-end tail unlogged). Combined with Phase 08's measured 4 h 22 min 36 s = **6 h 26 min 5 s** on wall spans — the 6 h combined cap is **exceeded by 26 min 5 s** on the clock and can be certified neither way. **Next action: STOP — owner review of Phase 10** (`OA-13`: manual Google/Apple `.ics` import check + accept or override DR-120 … DR-127); only the owner writes `docs/reports/phase-10/OWNER_APPROVED.md` (`Authorized next phase: 11`). **No `OWNER_APPROVED.md`, nothing merged, no tag, no deploy or secret command; PM made no code, test, config or git write.**
- *(Superseded — Phase 10 F01 gate block; kept as history.)* **Current (2026-12-24 — Phase 10 `phase-10-ics` — `in_progress`, **F01 ACCEPT (rework loop 0, 0 open defects)**, **current feature F02**, not blocked, no escalation open, `DR-120 … DR-125`):** branch `phase-10-ics` from `integration` at `e7ad9e7` (Phase 09 owner-approved 2026-12-24; merged; **no milestone tag**). **F01 — RFC 5545 `.ics` builder in `packages/planner` — ACCEPT** (`docs/reports/phase-10/features/F01-plan-ics-builder-gate.md`; QA **PASS**, **0 production defects**, **49/49** acceptance tests, cap 50; `tests/f01` **79/79 ×2**; F01 `node --test` **23/23 ×2** (3 files, cap 15) zero `not ok`; root `pnpm test` **169 files / 3000 tests** under `NODE_ENV` unset **and** `production`; `pnpm typecheck` **8** `Done`; install/lint/format/build 0 — 386 modules, JS 939.16 kB, CSS 11.98 kB, precache 8). Shipped: `packages/planner/src/ics.ts` `buildPlanIcs` (one `VEVENT` per planned session incl. strength, stable UID `<session.id>@coach-app.local`, one `VTIMEZONE` from `Intl.DateTimeFormat`/`Date.UTC` — no tz library, two `VALARM`s `-PT12H`/`-PT1H` on long runs only, `DESCRIPTION` week/phase/distance + `label: m:ss/km` targets + strength template letter/Appendix D names, CRLF + ≤ 75-octet folding + RFC 5545 §3.3.11 escaping, fail-closed `RangeError` guards), `ics.test.ts`, barrel runtime surface **9 → 10** (`index.ts`/`index.test.ts`), planner `src` flat **19** files, root `devDependencies` `ical.js` `^2.2.1` (resolved **2.2.1**, test-only, no production import — DR-121 E fallback not triggered) + lockfile root importer. **DR-125 B — two out-of-scope QA pins AUTHORIZED, QA-only, exact/additive (`B-10-02`, must close before the Phase 10 gate; apply in F02 QA or the phase-end pass):** `tests/phase-02/f01-record-envelope-and-ulid/f01-workspace-manifest.test.mjs:146` (`rootAllow` + `'ical.js'`; also turns `tests/phase-04/f01-…/f01-guard-bite.test.ts` baseline green) and `tests/phase-04/f07-readme-phase4-refresh/f07-readme-phase4.test.ts:307` (planner barrel **9 → 10**) — a **PM enumeration gap** in DR-123 C, not a QA overreach; `tests/phase-02/**` and `tests/f07/**` otherwise untouched. **DR-125 C — readings ACCEPT AS-IS (owner-overridable):** DESCRIPTION line 1 distance = `session.plannedDistanceM` (strength `0.0 km`); `null`-pace target renders `<label>: no target pace`; Appendix D strength names duplicated as frozen data in `ics.ts` (package boundary); multi-transition `VTIMEZONE` uses yearly `RRULE`s; truncation before escaping. **Commit AUTHORIZED (`B-10-01`)**: `phase-10: plan ICS builder [F01]`, explicit paths only (list in the F01 gate file), never `git add -A` — `.commandcode/taste/taste.md`, `.openidea/`, `apps/web/.vite/` stay out; the `B-10-02` pins are **not** in it. **Next: F02** `docs/reports/phase-10/features/F02-ics-download-ui.md` (download button on Plan ready view + new Calendar section in Settings, Blob + object URL, local data only) — developer builds, QA authors `tests/phase-10/f02-ics-download-ui/**` and applies the two DR-125 pins → QA verify → PM gate F02 → the **one** phase-end pass (DR-123 B: cross-phase re-pin consolidation, one fresh clone outside the repo, one full Phase 01–10 regression, phase report + gate) → stop for owner. The Google/Apple manual `.ics` import stays a **pending owner action opened at the Phase 10 gate** (DR-123 E). **Backlog:** `B-10-01` closed on the gate commit, `B-10-02` open; `B-09-09`, `B-09-13`, `B-09-05` (no Playwright), `B-08-14` (no README refresh) and every earlier item unchanged; nothing reopens. No code, test, config or git write by PM; nothing merged, no tag, no deploy or secret command.
- *(Superseded — Phase 10 PM plan (2026-12-24), `DR-120 … DR-124`; kept as history.)* **Phase 10 `phase-10-ics` — `in_progress`, PM plan written, **F01 of two is the current feature**, not blocked, no escalation open, `DR-120 … DR-124`:** branch `phase-10-ics` from `integration` at `e7ad9e7` (Phase 09 owner-approved 2026-12-24 — `docs/reports/phase-09/OWNER_APPROVED.md`, "Authorized next phase: 10"; `OA-12` discharged; merged into `integration`; **no milestone tag**). **Scope: build plan Phase 10 option 2 only** — whole-plan RFC 5545 `.ics` download, **no Google permission/OAuth/scope/sync** (M2 Phase 14), no network, no new route/nav, no new runtime dependency, no Playwright. **Two cards, sequential F01 → F02**, QA authoring in parallel: **F01** `docs/reports/phase-10/features/F01-plan-ics-builder.md` — `packages/planner/src/ics.ts` `buildPlanIcs` (stable UID `<session.id>@coach-app.local`, one `VTIMEZONE` from `Intl.DateTimeFormat`/`Date.UTC`, two `VALARM`s `-PT12H`/`-PT1H` on every long run, `DESCRIPTION` with week/phase/distance + target paces, times from `UserSettings.defaultSessionTimes`, CRLF + 75-octet folding + TEXT escaping, fail-closed `RangeError` guards; barrel runtime surface 9 → 10, `src` 17 → 19) + **`ical.js` root devDependency (test-only)**; **F02** `features/F02-ics-download-ui.md` — `apps/web/src/calendar/**` export module + Blob download helper + one button on **Plan** (ready view only) and a new **Calendar** section of **Settings**; offline, 375 px, 44 px, a11y; `/plan` and `/settings` page contracts preserved. **Dependencies (DR-121):** no runtime dependency; `ical.js` (MPL-2.0) root devDependency only; registry unreachable → QA stops, PM records the fallback at the gate (not pre-authorized). **Pre-authorized pins (DR-123 C):** `tests/f01/lib.mjs` + `tests/f01/workspace-contract.test.mjs`, the three `tests/phase-04/f01-planner-skeleton-and-workspace-links/*` pins + the DR-55 blanket over `tests/phase-04/f02…f06-*/**`, `tests/phase-09/f01-app-foundation/f01-workspace-deps-pins.test.mjs` (only if it enumerates root devDependencies), the `/plan` + `/settings` page/source pins named in DR-123 C; **not** pre-authorized: `tests/f07/**`, `tests/f02/**`, `tests/phase-02/**`, `tests/phase-03/**`, `packages/**` guards, any no-network/no-AI/privacy assertion. **Acceptance that stays manual:** importing the `.ics` into Google and Apple Calendar shows correct local times — a pending owner action to be opened at the phase gate. **Backlog:** no new item (DR-124); `B-09-09`, `B-09-13`, `B-09-05`, `B-08-14` unchanged. **Next: F01 dev build + QA authoring in parallel → QA verify → PM gate → F02.** PM made no code, test, config or git write.
- *(Superseded — Phase 09 DR-119 gate, owner-approved 2026-12-24 `OWNER_APPROVED.md` "Approved. Continue to next phase. Keep fast execution rules and strict time logging.", authorized phase 10, `OA-12` discharged, merged at `e7ad9e7`, no milestone tag; kept as history.)* **Phase 09 (2026-12-24 — `phase-09-ui` — COMPLETE, **`awaiting_owner`** (owner gate **REQUIRED**, **`OA-12`**), `DR-119`; **4/4 features ACCEPT at rework loop 0**, **QA full Phase 01–09 regression PASS, 0 product defects**; not blocked, no escalation open, `DR-107 … DR-119`):** branch `phase-09-ui` at HEAD **`e67f8ce`** (`phase-09: phase 6 plan-page acceptance re-pin and phase regression [gate]` = the DR-118 one-file re-pin + the regression report); features `b45c93f` F01 · `dc6cd4e` F02 · `c4aa16e` F03 · `99fb5af` F04; range `d3e02e3..e67f8ce` = **207 files, +37 688 / −796**; gate commit 4 files, `+503 / −27`. **QA's one fresh clone outside the repo at `99fb5af`** (`git status --porcelain` 0 lines before the first command and after all runs) + full Phase 01–09 regression: **PASS**; `D-09-R-01` (one deterministic stale Phase 06 `/plan` acceptance pin, 3 `<p>` vs the delivered F04 `PlanPage` 2 `<p>`) ruled a **PM enumeration gap**, **no production defect, no rework**, **CLOSED** by the DR-118 QA-only exact/stricter one-file re-pin — phase-06 runner **27 files / 142 tests**, exit 0. Numbers: install / lint / format / `test:e2e` / `wrangler deploy --dry-run` 0, **`pnpm typecheck` 8 `Done`**, `pnpm test` **168 files / 2964 tests** under `NODE_ENV` unset, `development`, `test` and `production` (the first production run hit the known `SettingsPage` flake only — isolated **3 × 26/26**, rerun **168 / 2964**; `B-09-13`, no test tuned), `pnpm build` 0 (385 modules; precache **8 entries / 1283.41 KiB**), **1403 / 1403 `node --test` assertions with zero `not ok`** (`tests/f01…f07` 533 = 79/38/83/129/92/56/56 + `tests/phase-02…08` 805 = 271/207/148/57/62/60 + `tests/phase-09` 65), isolated runners phase-02 **47 / 2372** · phase-03 **44 / 742** · phase-04 **48 / 1100** · phase-05 **29 / 553** · phase-06 **27 / 142** (after the re-pin) · phase-07 **31 / 184** · phase-08 **35 / 164** · phase-09 **29 / 190**. **All Phase 9 ACs PASS** (`AC-F01-1…12`, `AC-F02-1…13`, `AC-F03-1…11`, `AC-F04-1…12`): onboarding wizard 1-6 + Fitness + demo profile; Home / Advice + engine integration; Plan / Activity / Strength / Trends + 7E displays; 375 px / 44 px / a11y / keyboard / dark-light / offline; **no AI / Coach tab / AI call / gateway URL**; no external dependency beyond the three workspace links. Perf **165.0 ms** median full run / **85.3 ms** isolated, **1316 DOM nodes**, jsdom, budget ≤ 1000 ms — **test environment only** (`B-09-02`). **CLOSED:** `B-09-14`, `B-09-06` / `B-09-08` / `B-09-10` / `B-09-12` (commits landed + clone ancestry), `B-09-07`, `B-07-07`. **Open, non-blocking:** `B-09-01` (TanStack Query absent — owner at `OA-12`), `B-09-02` (perf jsdom only — Phase 11 hardening), `B-09-03` (onboarding reload / real layout engine — bound to `B-09-05`), `B-09-04` (no dark/light toggle — owner at `OA-12`), `B-09-05` (Playwright milestone — owner decision; owns `B-06-11` + `B-07-02`), `B-09-09` (`@coach/planner` `exports` gap — later manifest card), `B-09-11` (metric-only distances — later units card), `B-09-13` (`SettingsPage` flake — later QA test-stability card); carried `B-02-05` (AI half), `B-08-06`, `B-08-09`, `B-08-14`. Reports `docs/reports/phase-09/phase-report.md` + `phase-gate.md`, state `docs/reports/phase-09/state.md` (`awaiting_owner`), owner review `docs/reports/owner-actions.md` §"Phase 09 owner review" (**`OA-12`**). **Time: Step 7 cap 10 h not certifiable** — measured wall span `2026-12-23T18:36:57` → closeout `2026-12-24T14:05:27` (+07:00) = **19 h 28 min 30 s**, containing an unattended overnight gap of **15 h 51 min 59 s**; logged rows `18:36:57` → `13:23:32` = 18 h 46 min 35 s; active time not certifiable (durations on 2 of 7 rows: PM plan 10 min 13 s, F02 gate ~30 min; dev/QA rows wall spans only; 3 rows carry `~`; QA phase-end tail unlogged). **Next action: STOP — owner review of Phase 09** (`OA-12`); only the owner writes `docs/reports/phase-09/OWNER_APPROVED.md` (`Authorized next phase: 10`). **No `OWNER_APPROVED.md`, nothing merged, no tag, no deploy or secret command; PM made no code, test, config or git write.**
- *(Superseded — Phase 09 DR-118 block; kept as history.)* **Current (2026-12-24 — Phase 09 `phase-09-ui`, `in_progress`, **F01–F04 all four features ACCEPT**, phase-end regression FAIL on one stale Phase 06 pin (`D-09-R-01`) — QA-only exact/stricter update AUTHORIZED (DR-118); next = QA rerun phase-06 27/142 + regression report update, then PM phase report/gate; rework loop 0, not blocked, no escalation open, `DR-107 … DR-118`):** branch `phase-09-ui`, phase-end clone HEAD `99fb5af` (F01 `b45c93f`, F02 `dc6cd4e`, F03 `c4aa16e`, F04 `99fb5af` — all four landed, backlog rows closed). **QA's one full Phase 01–09 regression at `99fb5af` (`B-09-14`, DR-111 B) is FAIL on 1 deterministic test only** — `tests/phase-06/f03-import-ui/f03-plan-page.acceptance.test.tsx:52` expects 3 `<p>` (old `/plan` placeholder + panel hint + `MatchSummary` empty state) while the delivered Phase 09 F04 `PlanPage` renders 2 `<p>` (`LoadingLine` `p[role="status"]` + ImportPanel hint); phase-06 runner 26/27 files, 141/142. **0 production defects**; 1403/1403 `node --test` assertions zero `not ok`, Phase 09 Vitest 190/190, Phase 09 node 65/65, root 168 files / 2964 tests, install/lint/typecheck (8 `Done`)/format/build/e2e/wrangler dry-run 0, all Phase 09 ACs PASS. **DR-118 ruling:** un-re-pinned point-in-time Phase 06 pin invalidated by the F04 `PlanPage` replacement, not in F04's 15-pin list — PM enumeration gap recorded, DR-111 C read as the class of pin; no production defect, **no rework (loop 0)**, F01–F04 ACCEPT stand. **Authorization:** QA-only, exact/stricter, one file only — keep the still-true shell pins (one `h1` `Plan`, 0 `<a>`, 0 `<main>`, bare mount, file input + `Activity file` label, single `Enter a run manually` button), replace the 3-`<p>` placeholder shape with the delivered 2-`<p>` idle shape + `Import an activity` `<h2>` + placeholder strings absent, and **positively pin real Plan content** in the ready state (`PlanView` weeks/dates/titles/targets/status words, no-plan `plan.empty`, error `p[role="alert"]` + Retry where deterministic); no regex broadened, no `skip`/`todo`/`only`, no other file; before → after per assertion. **QA instruction: apply the one-file update, rerun the isolated phase-06 runner to 27 files / 142 tests, update `docs/reports/phase-09/phase-regression-report.md` (`D-09-R-01` CLOSED, verdict PASS).** `B-09-14` stays open; `B-09-06`/`08`/`10`/`12` status drift corrected. No code, test, config or git write by PM; nothing merged, no tag, `OA-12` open. **Next: QA DR-118 → PM phase report + gate → owner review (`OA-12`).**
- *(Superseded — Phase 09 F04 gate ACCEPT, DR-117; kept as history.)* **Current (2026-12-24 — Phase 09 `phase-09-ui`, `in_progress`, **F01–F04 all four features ACCEPT**, next = DR-111 B phase-end pass, rework loop 0, not blocked, no escalation open, `DR-107 … DR-117`):**
  branch `phase-09-ui` from `integration` at `d3e02e3`. **F04 gate ACCEPT (rework loop 0)** —
  `docs/reports/phase-09/features/F04-plan-activity-trends-7e-gate.md` (**DR-117**): QA **PASS**,
  **0 production defects**, 0 open; **AC-F04-1 … AC-F04-12 all PASS**; every first-run red was
  QA-owned (helper null `aria-label`, adjacent-element text regexes, oracle reading the plotted SVG
  series instead of text, Dismiss selector, pre-F04 pins) — fixed with no assertion weakened, **no
  production code changed**. Shipped: Plan weeks + status words + inline session detail (ImportPanel
  still on `/plan`), Activity detail (summary, laps, pace/HR charts, note editor through the adapter),
  Strength log (templates A/B/C, links to the existing `StrengthSessionScreen`), Trends + 7E
  displays (felt/RPE chart, pain map grouped by area+side with per-area timeline, 6-week challenge
  frequency, per-exercise progress, readiness history), review markers on Plan/Activity, Sunday
  weekly review card. Evidence: F04 Vitest **44/44** (9 files, cap 50) ×2, F04 `node --test` pins
  **18/18 ×2** (2 files, cap 15), full Phase 09 QA **190/190** (29 files), Phase 09 node pins
  **65/65**, root `tests/f0N` guards **533/533**, Phase 02–08 guards **805/805**; root
  install --frozen-lockfile / lint / `format:check` / build 0, typecheck **8** `Done`, `pnpm test`
  **168 files / 2964 tests** under `NODE_ENV` unset **and** `production` (web 80/906); build 385
  modules, precache 8 entries / **1283.41 KiB** (was 1225.18 — record only). **Rule notes:** perf
  claim is **test-environment only** (QA jsdom median **225.5 ms**, runs 680.2/225.5/119.2; second
  run 197.0; **1316 DOM nodes**; dev 114.7 ms / 1752; budget ≤ 1000 PASS; real device stays
  **`B-09-02`**); **Trends presentation** (per-week km + VDOT as SVG series with title/legend/
  aria-label/text summary, not a per-value text table) recorded as an owner-overridable choice for
  **`OA-12`**; **pre-existing `SettingsPage` timing flake** → **`B-09-13`** (non-blocking, QA
  test-stability later card; standalone 3/3 pass, rerun 2964/2964). `weeklyReviewDue` = Sunday + no
  live review for the ISO week, `weekNo` = ISO week number 1–53, Dismiss in-memory; dev assumptions
  1–8 accepted as recorded. **15 QA-owned pin re-pins** (exact/stricter; **7 outside DR-111 C's
  named list** — PM enumeration gap recorded, **DR-111 C read as the class of pin**, audited at the
  DR-111 B phase-end pass). **F04 commit AUTHORIZED → `B-09-12`** (`phase-09: plan, activity
  detail, strength log, trends and 7E review displays [F04]`, explicit paths only, never
  `git add -A`); F01 (`B-09-06`, `b45c93f`), F02 (`B-09-08`, `dc6cd4e`) and F03 (`B-09-10`,
  `c4aa16e`) have landed. **`B-09-11`** unchanged (F04 makes no units claim). **Next: Phase 09
  phase-end pass (DR-111 B → `B-09-14`)** — one cross-phase guard re-pin pass, one fresh clone
  outside the repo, one full Phase 01–09 regression → PM phase report + gate, stop for owner review
  (`OA-12`). Open, non-blocking: `B-09-01` … `B-09-05` (`B-09-03` stays with `B-09-05`), `B-09-09`,
  `B-09-11`, `B-09-13`, `B-02-05` (AI half), `B-08-06`, `B-08-09`, `B-08-14`. No code, test, config
  or git write by PM; nothing merged, no tag, no `OWNER_APPROVED.md`.
- *(Superseded — Phase 09 F03 gate ACCEPT, DR-116; kept as history.)* **Current (2026-12-24 — Phase 09 `phase-09-ui`, `in_progress`, **F03 of four ACCEPT**, current
  feature **F04**, rework loop 0, not blocked, no escalation open, `DR-107 … DR-116`):** branch
  `phase-09-ui` from `integration` at `d3e02e3`. **F03 gate ACCEPT (rework loop 0)** —
  `docs/reports/phase-09/features/F03-dashboard-home-advice-gate.md` (**DR-116**): QA **PASS**, **0
  production defects**, 0 open; **2 QA-owned test-code defects fixed** (reload-Undo plan selection;
  null `aria-label` in the QA DOM helper — no assertion deleted, narrowed or weakened);
  **AC-F03-1 … AC-F03-11 all PASS**. Shipped: `apps/web/src/advice/**` (context builder feeding the
  exact `EvaluateContext`, `runEngine` with dedup, Accept/Reject/Undo + diff, formatting) and
  `apps/web/src/dashboard/**` (Home dashboard: today session + target paces, last activity, advice
  cards max 5, proposed adjustments with diff rows and Accept/Reject/Undo; Advice screen newest-first
  by date, rule id + registry `why`, unknown `ruleId` renders message without `why`). Evidence: F03
  Vitest **47/47** (6 files, cap 50) ×2 + F03 `node --test` pins **17/17 ×2** (2 files, cap 15);
  F01 re-pin **50/50 ×2**, F01 pins **19/19 ×2**, Phase 09 QA **146/146**, affected guards
  **762/762** + remaining **587/587**; root install --frozen-lockfile / lint / `format:check` / build
  0, typecheck **8** `Done`, `pnpm test` **158 files / 2916 tests** under `NODE_ENV` unset **and**
  `production`; build 375 modules, precache 8 entries / **1225.18 KiB** (was 1113.55 — record only).
  **Rule notes:** malformed stored rows incl. a bad `plans` row are **IGNORED** per DR-110 B (the
  error line with Retry is for `evaluate` throwing/malformed result and adapter failures; a screen
  with no valid plan shows its honest empty state); the **unknown adjustment `type` seed is a
  malformed-row fixture** (ignored; the engine cannot emit an unknown type; unknown `ruleId` renders
  message without `why`, unknown type label falls back raw). Recorded assumptions confirmed:
  `existingAdjustments` = accepted only, dedup `date` = local date of `createdAt`, trailing windows
  inclusive, `recentAdvice` cap 50 / `key: null`, inverted Undo diff, `templateForPlan` → `null`, Home
  dashboard injection keeps the bare-Home Phase 01/07 pins green, metric-only distances accepted
  as-is (**`B-09-11`**). **10 QA-owned pin re-pins** (exact/stricter; 6 outside DR-111 C's named list
  — PM enumeration gap recorded, **DR-111 C read as the class of pin**, audited at the DR-111 B
  phase-end pass). **F03 commit AUTHORIZED → `B-09-10`** (`phase-09: home dashboard, advice tab,
  engine integration [F03]`, explicit paths only, never `git add -A`); **F01 commit (`B-09-06`) and
  F02 commit (`B-09-08`) run first if not landed**. Next: **F04 — Plan, Activity detail, Strength log,
  Trends + 7E displays, Sunday weekly review card** (`features/F04-plan-activity-trends-7e.md`), QA
  authoring in parallel; DR-113 2-year render measured at F04. Open non-blocking: `B-09-01`…
  `B-09-05` (`B-09-03` stays with `B-09-05`), `B-09-09`, `B-09-11`, `B-02-05` (AI half), `B-08-06`,
  `B-08-09`, `B-08-14`. No code, test, config or git write by PM; nothing merged, no tag, no
  `OWNER_APPROVED.md`.
- *(Superseded — Phase 09 F02 gate ACCEPT, DR-115; kept as history.)* **Current (2026-12-24 — Phase 09 `phase-09-ui`, `in_progress`, **F02 of four ACCEPT**, current
  feature **F03**, rework loop 0, not blocked, no escalation open, `DR-107 … DR-115`):** branch
  `phase-09-ui` from `integration` at `d3e02e3`. **F02 gate ACCEPT (rework loop 0)** —
  `docs/reports/phase-09/features/F02-onboarding-and-fitness-gate.md` (**DR-115**): QA **PASS**,
  **0 production defects**; **AC-F02-1 … AC-F02-13 all PASS**; F02 Vitest **49/49** (9 files, cap 50)
  ×2 + F02 `node --test` pins **11/11 ×2** (1 file, cap 15); F01 re-pin **50/50 ×2**, F01 pins
  **19/19 ×2**, affected phase/root guards **510/510** (30 files); root `install --frozen-lockfile` /
  `lint` / `format:check` / `build` 0, `typecheck` **8** `Done`, `pnpm test` **150 files / 2839 tests**
  under `NODE_ENV` unset **and** `production`; build 329 modules, precache 8 entries / **1113.55 KiB**
  (was 994.20 — record only, no byte pin). Shipped: `/onboarding` 6-step wizard (Goal → Current
  fitness → Availability → Feasibility → Template → Plan preview) with text step indicator, Back/Next
  and resume from saved records; feasibility/Paces/predictions from `@coach/fitness`; built-in
  `marathon-2day-v1` via the byte-identical in-root copy + `parseTemplate`, JSON upload with a 1 MB
  pre-read limit and every `TemplateIssue` (`path`, `message`); plan preview = calendar + week list
  equal `generatePlan()`, one `plans` record on save; steps 7-9 absent with the single static note;
  labelled Appendix A "Load example profile (demo)"; `/fitness` edit/save + re-baseline preview equal
  to `rebaselinePlan` + `diffPlans` (Apply writes one version, Cancel writes nothing, race date never
  moved); ≤ 60 interactions pinned. **Rule note — `@coach/planner` has no `exports` map:** F02 imports
  the planner barrel through a relative bridge (`../../../../packages/planner/src/index`) plus one
  type-only `@coach/planner` under `@ts-expect-error`; **no test fails**, no manifest change, ruled
  **ACCEPT AS-IS → `B-09-09`** (owner: a later `packages/planner` manifest card adds
  `"exports": { ".": "./src/index.ts" }` and deletes the bridge); **PM card gap recorded**;
  `@coach/coach-engine` does declare `exports`, so F03 needs no bridge. **9 QA-owned pin re-pins**
  (exact/stricter; 4 outside DR-111 C's named list — PM enumeration gap recorded, **DR-111 C read as
  the class of pin**, audited at the DR-111 B phase-end pass); QA's `f02-fixtures.ts` jsdom fix
  (canonical template `?raw`) and `format:check` closure are QA-owned, no assertion changed.
  **F02 commit AUTHORIZED → `B-09-08`** (`phase-09: onboarding wizard, fitness screen, demo profile
  [F02]`, explicit paths only, never `git add -A`); **F01 commit (`B-09-06`) runs first if not landed**.
  Next: **F03 — Home + Advice tab + engine integration** (`features/F03-dashboard-home-advice.md`),
  QA authoring in parallel. Open non-blocking: `B-09-01`…`B-09-05` (`B-09-03` stays with `B-09-05`),
  `B-09-09`, `B-02-05` (AI half), `B-08-06`, `B-08-09`, `B-08-14`. DR-113 measured at F04. No code,
  test, config or git write by PM; nothing merged, no tag, no `OWNER_APPROVED.md`.
- *(Superseded — Phase 09 F01 gate ACCEPT, DR-114; kept as history.)* - **Current (2026-12-23 — Phase 09 `phase-09-ui`, `in_progress`, **F01 of four ACCEPT**, current
  feature **F02**, rework loop 0, not blocked, no escalation open, `DR-107 … DR-114`):** branch
  `phase-09-ui` from `integration` at `d3e02e3`. **F01 gate ACCEPT (rework loop 0)** —
  `docs/reports/phase-09/features/F01-app-foundation-gate.md` (**DR-114**): QA **PASS**, **0 defects**,
  **0 adaptations**; **AC-F01-1 … AC-F01-12 all PASS**; F01 Vitest **50/50** (5 files, cap 50) + F01
  `node --test` pins **19/19 ×2** (2 files, cap 15); root `install --frozen-lockfile` / `lint` /
  `format:check` / `build` 0, `typecheck` **8** `Done`, `pnpm test` **150 files / 2839 tests** under
  `NODE_ENV` unset and `production`; build precache 8 entries / **994.20 KiB** (was 973.70 — record
  only, no byte pin). Shipped: the three `workspace:*` links (`@coach/fitness`, `@coach/planner`,
  `@coach/coach-engine`, no external package, lockfile `apps/web` importer only); `AppServices`
  provider/hook/factory/lazy singleton + cancellation-safe `useResource`; 11 routes + 7-link nav in
  order (`min-h-11`, wrapping, `aria-current` on match only, one `h1` in one `<main>`); honest stub
  pages; `FLAGS = Object.freeze({ ai_coach: false })` with no AI tab/route/setting/gateway URL and
  `/api/health` as the only fetch site; real Settings screen (export, validated import counts,
  two-step per-record delete-all, units, timezone, static AI line); UI primitives + `ChartFrame` +
  formatters + one `ui/translation.ts`; `dark:` classes with no toggle/stored preference; barrel-only
  `@coach/*` imports. **`B-07-07` CLOSED** (`HomePage` resolves the review services in an effect).
  Notes ruled **as-is** (import dry-run = validated import summary counts; delete-all skips
  already-soft-deleted rows; timezone IANA probe discharges the Phase 9 half of `B-02-05`;
  `LoadDemoProfileStub` stays in DEV until F02; browser timezone fallback).
  **26 `tests/**` pin files are re-pinned in the working tree (uncommitted, `+706 / −156`)**;
  QA's "no adaptations" means they were already current and measured green, the dev report's "no
  `tests/**` file is modified" is wrong (doc-only, `B-09-07` closed) and **twelve of the 26 sit
  outside DR-111 C's named list (PM omission recorded; DR-111 C read as the class of pin, exact/
  stricter only, audited at the DR-111 B phase-end pass)**. **F01 commit AUTHORIZED → `B-09-06`**
  (explicit paths only incl. the 26 pin files, never `git add -A`; keep `.commandcode/taste/taste.md`,
  `.openidea/` and `phase-09/time-log.md` out). Next: **F02 — onboarding wizard 1-6 + Fitness screen + labelled demo
  profile**. No code, test, config or git write by PM; nothing merged, no tag, no `OWNER_APPROVED.md`.
- *(Superseded — Phase 08 `phase-08-engine`, COMPLETE, **`awaiting_owner`** (owner gate
  **REQUIRED**; **`OA-11`**), `DR-106`, not blocked, no escalation open; kept as history):** branch
  `phase-08-engine` at HEAD **`e1cc151`** (`phase-08: guard allowlist consolidation and phase regression report [gate]` =
  the QA re-pin diff + the regression report); features `51dc69d` F01 · `d6c8c29` F02 · `89f9de7` F03 ·
  `2166311` F04; range `4fdb887..2166311` = **157 files, +30 414 / −108**, plus the gate commit
  (`3 files, +283 / −17`). **4/4 features ACCEPT** — F01, F03, F04 at rework loop 0, **F02 at rework
  loop 1** (the single budgeted rework, spent and closed: `D-08-F02-1`/`D-08-F02-2` closed inside
  `rule-helpers.ts`, all 14 rule modules untouched, 5 red QA tests flipped PASS unedited); **0 blocker /
  0 major / 0 minor open**. **QA full Phase 01–08 regression PASS WITH NOTES**
  (`docs/reports/phase-08/phase-regression-report.md`): **0 product defects**; one non-blocking note
  **`D-08-R-01`** (pre-existing phase-02 `f10-merge-property` 10,000-case test exceeds Vitest's 5000 ms
  default on a loaded host — 4 of 6 isolated re-runs green 47/2372, **980 ms** alone; no test, config or
  assertion changed). **One** guard re-pin consolidation (`B-08-02`: 2 test files, `+22 / −17`,
  exact/stricter — `tests/f01/lib.mjs` `DR14_PACKAGE_DEPS` gains the two-name `coach-engine` entry,
  local `COACH_ENGINE_DEPS`/`PACKAGE_DEPENDENCY_ALLOWLIST` deleted, allowed sets identical,
  `tests/f01` **79/79** before and after) is **committed at `e1cc151`** (`B-08-13` opened and closed);
  one fresh clone outside the repo at `2166311` (`git status --porcelain` 0 lines before the first
  command; `tests/f01/clean-clone.test.mjs` green); one full regression. Numbers: install / lint /
  format / `test:e2e` 0, `typecheck` **8** `Done`, `pnpm test` **143 files / 2769 tests in all four
  `NODE_ENV` values**, `build` 0 (precache 8 / **973.70 KiB**), guards `tests/f01…f07` **516**
  (79/38/76/122/89/56/56) + `tests/phase-02…08` **805** (271/207/148/57/62/60) = **1321 `node --test`
  assertions, zero `not ok`**, isolated runners phase-02 **2372** (note above) / phase-03 **742** /
  phase-04 **1100** / phase-05 **553** / phase-06 **142** / phase-07 **184** / phase-08 **164** (35
  files: F01 50, F02 48, F03 49, F04 17). **All 8 Phase 8 acceptance rows PASS** (R01–R14; pipeline +
  guardrails; R15–R22 + readiness §6.1; `evaluate` + 22-entry registry + 9-name barrel; 10,000-case
  seeded property suite; no strength increase in `peak`/`taper`/red/pain; no AI, no UI, no network, no
  new dependency — workspace links only; barrel purity + source pins). **CLOSED:** `B-08-13`,
  `B-08-12`, `B-08-02`, `B-08-01` / `B-08-08` / `B-08-10` / `B-08-11` (commits + clone halves),
  `B-08-03` / `B-08-04` / `B-08-05` / `B-08-07` re-verified. **Open, non-blocking:** `B-08-06`
  (`ENGINE_CONFIG` threshold gap), `B-08-09` (`LOWER_BODY_EXERCISE_PATTERN`) — owner a later F01/PM
  config pass — and **`B-08-14`** (new: `README.md` stale — still says "no UI flow, local database,
  activity import, rule engine evaluation … ships yet" and "no rules or `evaluate` yet"; owner a later
  README refresh card). Reports `docs/reports/phase-08/phase-report.md` + `phase-gate.md`, state
  `docs/reports/phase-08/state.md` (**`awaiting_owner`**), decisions **DR-95 … DR-106**. Time: measured
  wall span `2026-12-23 12:29:59` → closeout `16:52:35` (+07:00) = **4 h 22 min 36 s**, same day, no
  overnight gap (11 h combined Phase 08 + Phase 10 cap not exceeded); logged rows `12:29:59` →
  `16:23:30` = 3 h 53 min 31 s; **active time not certifiable** (PM rows 27 min 36 s from ISO stamps;
  dev/QA rows wall spans only; 3 rows still carry `~`; QA phase-end tail unlogged). **Next action: STOP
  — owner review of Phase 08**; only the owner writes `docs/reports/phase-08/OWNER_APPROVED.md`
  (`Authorized next phase: 09`). **No `OWNER_APPROVED.md`, nothing merged, no tag, no deploy or secret
  command; PM made no code, test, config or git write.**

- *(Superseded — Phase 08 F04 gate, DR-105; kept as history.)* **Current (2026-12-23 — Phase 08 `phase-08-engine`, `in_progress`, **F01, F02, F03 and F04 of four
  ACCEPT (all features); next = the DR-98 phase-end pass**, not blocked, no escalation open;
  `DR-95 … DR-105`):** branch `phase-08-engine`. **F04 gate ACCEPT (rework loop 0)** —
  `docs/reports/phase-08/features/F04-evaluate-property-integration-gate.md` (**DR-105**): QA **PASS**,
  **0 blocker / 0 major / 0 minor**, **AC-F04-1…9 all PASS**; `RULES` (frozen 22 entries, `R01…R22` order,
  module-load completeness check), `evaluate` (exactly `{ advice, adjustments }`, id-ordered,
  deterministic, pure, non-mutating, fail-closed `RangeError`; rule `AdjustmentDraft`s returned unchanged
  per REQ-F04-3) and the final **9**-name barrel (`ENGINE_CONFIG`, `proposeAdjustment`,
  `validateAdjustment`, `applyAdjustment`, `undoAdjustment`, `AdjustmentValidationError`,
  `computeReadiness`, `evaluate`, `RULES`); **10,000-case** seeded property suite (guardrails, strength
  floor in `peak`/`taper`/red/pain, 12-step sequences with undo, determinism, non-mutation); F04
  acceptance **3 files / 17 tests ×2** (cap 50) + **1** `node --test` guard file 10/10 ×2; phase-08 runner
  **35 files / 164 tests** (F01 50, F02 48, F03 49, F04 17); F04 pins 10/10, F01 pins **11/11 ×2**, F02
  pins **22/22 ×2**, F03 pins **17/17 ×2**, `tests/f01/workspace-contract` **59/59 ×2** (barrel 7 → 9,
  flat `src` 13 → 15, `src/rules` 48 → 50, `./rules` arm tightened to exactly `./rules/registry` exporting
  only `RULES`; exact/stricter, nothing weakened, `f04-source-pins` green unedited); coach-engine colocated
  **32 files / 163 tests** (was 156); root `install --frozen-lockfile` / `lint` / `format:check` 0,
  `typecheck` **8** `Done`, `pnpm test` **143 files / 2769 tests** ×2 `NODE_ENV`, `build` 0 (precache 8 /
  973.70 KiB). Scope held: `src` **15** flat + **50** `src/rules`; dev wrote only F04 Allowed Files; QA
  wrote only `tests/phase-08/f04-evaluate-integration/**` (7 files), the four pre-authorized guard pins
  and its report; `tests/f01/lib.mjs` untouched. Rulings: REQ-F04-3 draft pass-through **ACCEPT as
  documented**; **`B-08-04` CLOSED** (`repeat_week` copies keep the DR-100 A exemption in the property
  suite while every other guardrail stays asserted; no copied target faster than the allowance shown);
  `B-08-06`/`B-08-09` unchanged (later config pass); `tests/f01/clean-clone.test.mjs` not run, no mutation
  testing — fresh clone and full Phase 01–08 regression ride on DR-98's **one** phase-end pass. **F04
  commit AUTHORIZED → `B-08-11`** (`phase-08: evaluate, rule registry, final barrel [F04]`, explicit paths
  only, never `git add -A`); F01/F02/F03 commits landed (`51dc69d`, `d6c8c29`, `89f9de7`). **New `B-08-12`
  = the DR-98 phase-end pass:** one cross-phase guard re-pin pass + one fresh `git clone` outside the repo
  + one full Phase 01–08 regression (root install/lint/format/typecheck 8 `Done`/`test` ×4 `NODE_ENV`/
  build, `tests/f01…f07`, phase-02/03/04 runners isolated, phase-08 runner, zero `not ok`), then one PM
  `phase-report.md` + `phase-gate.md` and **stop for owner review**; no milestone tag. F01 ACCEPT (DR-100,
  `B-08-01`), F02 ACCEPT at rework loop 1 round 2 (DR-102, `B-08-08`) and F03 ACCEPT at rework loop 0
  (DR-104, `B-08-10`) stand; F02's rework budget spent and closed, F01/F03/F04 unspent. **No code, test,
  config or git write by PM; nothing merged, no tag, no `OWNER_APPROVED.md`.**

- *(Superseded — Phase 08 F03 gate ACCEPT, DR-104; kept as history.)* **Current (2026-12-23 — Phase 08 `phase-08-engine`, `in_progress`, **F01, F02 and F03 of four ACCEPT;
  F04 of four next (not opened)**, not blocked, no escalation open; `DR-95 … DR-104`):** branch
  `phase-08-engine`. **F03 gate ACCEPT (rework loop 0)** —
  `docs/reports/phase-08/features/F03-readiness-and-r15-r22-gate.md` (**DR-104**): QA **PASS**, **0
  blocker / 0 major / 0 minor**, **AC-F03-1…9 all PASS**; `computeReadiness` (§6.1 green/amber/red with
  the exact reason codes/order) + the eight rules `r15-pain-escalation` … `r22-low-feel-streak` with exact
  ids/codes/plain `why` + the shared pure `rules/strength-helpers.ts` + the additive barrel export
  `computeReadiness`; F03 acceptance **12 files / 49 tests ×2** (cap 50) + **1** `node --test` guard file
  17/17 ×2; phase-08 runner **32 files / 147 tests ×2** (F01 50, F02 48, F03 49); F01 source pins
  **11/11 ×2**, F02 source pins **22/22 ×2**, `tests/f01/workspace-contract` **59/59 ×2** (DR-103 pins
  applied exact/stricter — barrel runtime 6 → 7, flat `src` 11 → 13, `src/rules` 48-file exact inventory,
  all `deepStrictEqual` sets kept, nothing deleted/lowered/skipped, F02-only arms intact); coach-engine
  colocated **30 files / 156 tests** (was 101); root install/lint/format 0, `typecheck` **8** `Done`,
  `pnpm test` **141 files / 2762 tests** ×2 `NODE_ENV`, `build` 0 (precache 8 / 973.70 KiB). Scope held:
  `src` **13** flat + **48** `src/rules`; dev wrote only F03 Allowed Files; QA wrote only
  `tests/phase-08/f03-readiness-r15-r22/**` (16 files), the two DR-103 pins, the pre-authorized
  `workspace-contract` arm and its report; `tests/f01/lib.mjs` untouched. Rulings: dev Known Gap 1
  (`LOWER_BODY_EXERCISE_PATTERN` in `rules/strength-helpers.ts`, no `ENGINE_CONFIG` key) **ACCEPT AS-IS →
  `B-08-09`** (later F01/PM config pass, same class as `B-08-06`); the two frozen module-local threshold
  objects (`REVIEW_SERIES_THRESHOLDS`, `STRENGTH_THRESHOLDS`) **ACCEPT AS-IS** under `B-08-06` extended;
  dev Known Gap 3 (`format:check` on 12 QA-owned F03 files) **CLOSED** by QA's formatting fix;
  `tests/f01/clean-clone` not run — the fresh clone and the full Phase 01–08 regression ride on DR-98's
  **one** phase-end pass. **F03 commit AUTHORIZED → `B-08-10`** (`phase-08: readiness and rules R15-R22
  [F03]`, explicit paths only, never `git add -A`; F01/F02 commits run first under `B-08-01`/`B-08-08` if
  not landed). **Next: commits (`B-08-01`, `B-08-08`, `B-08-10`), then F04 — `evaluate.ts` +
  `rules/registry.ts` + final barrel** (`features/F04-evaluate-property-integration.md`, 10,000-case
  seeded property/determinism suite authored by QA in parallel). F04 carries `B-08-04` (`repeat_week` pace
  exemption, AC-F04-4), `B-08-06`/`B-08-09` (config pass, non-blocking) and the DR-98 phase-end pass. F01
  ACCEPT (DR-100, `B-08-01`) and F02 ACCEPT at rework loop 1 round 2 (DR-102, `B-08-08`) stand; F02's
  rework budget spent and closed; F03's unspent; F04 not opened. **No code, test, config or git write by
  PM; nothing merged, no tag, no `OWNER_APPROVED.md`.**
- *(Superseded — Phase 08 F03 pre-gate amendment, DR-103; kept as history.)* **Current (2026-12-23 — Phase 08 `phase-08-engine`, `in_progress`, **F01 and F02 of four ACCEPT;
  F03 of four in progress (developer delivered, QA round pending)**, not blocked, no escalation open;
  `DR-95 … DR-103`):** **DR-103 — F03 pre-gate amendment (no gate yet).** Two phase-08 QA source pins
  that F03 legitimately invalidates are **QA-owned for exact/stricter updates only**:
  `tests/phase-08/f01-engine-foundation/f01-source-pins.test.mjs` and
  `tests/phase-08/f02-r01-r14/f02-source-pins.test.mjs` (neither named in the F03 card — PM omission).
  Authorized arms: barrel runtime **6 → 7** (`computeReadiness`) + readiness types, flat `src`
  **11 → 13** (`readiness.ts`, `readiness.test.ts`), flat `src/rules` exact inventory **+18** (8
  R15–R22 pairs + `strength-helpers{,.test}.ts`; dir 48 files). All `deepStrictEqual` exact sets kept;
  nothing deleted, lowered, skipped or regex-widened; only those two files; F02-only arms intact.
  `tests/f01/workspace-contract.test.mjs` coach-engine `src`/import arms stay pre-authorized additively
  (DR-96/DR-98, F03 card); `tests/f01/lib.mjs` untouched; no other `tests/**`, production, config or
  manifest change; no REQ/AC/threshold/cap moves. **QA instruction: apply both pins before the F03
  gates, report a before → after diff per arm, then run the F03 suite + `f01/f02-source-pins` +
  `workspace-contract` + the root gauntlet; the developer edits neither pin. PM then gates F03.**
  Carried to the F03 gate: dev Known Gap 1 (`LOWER_BODY_EXERCISE_PATTERN` in `strength-helpers.ts`, no
  `ENGINE_CONFIG` key) and gap 3 (`format:check` on 12 untracked QA-owned F03 test files). F01 ACCEPT
  (DR-100, `B-08-01`) and F02 ACCEPT at rework loop 1 round 2 (DR-102, `B-08-08`) stand; `B-08-06`
  open as-is; F04 not opened. **No code, test, config or git write by PM; nothing merged, no tag, no
  `OWNER_APPROVED.md`.**
- *(Superseded — Phase 08 F02 gate ACCEPT, DR-102; kept as history.)* **Current (2026-12-23 — Phase 08 `phase-08-engine`, `in_progress`, **F01 and F02 of four ACCEPT; F03 of
  four next (not opened)**, not blocked, no escalation open; `DR-95 … DR-102`):** branch
  `phase-08-engine`. **F02 gate ACCEPT (round 2 — rework loop 1 spent and closed)**
  (`docs/reports/phase-08/features/F02-rules-r01-r14-gate.md`, **DR-102**): QA **PASS**, **0 blocker / 0
  major / 0 minor**, **AC-F02-1…7 all PASS**; both round-1 majors **CLOSED** inside the allowed files
  (`rule-helpers.ts` + the 8 allowed dev colocated tests; all 14 rule modules untouched; no threshold /
  barrel / config move): **R-01** kind-first `classifySession` (strength → long → quality → easy, `slot`
  fallback only for an unrecognised kind; the built-in `q-base-strides` easy/strides session is **easy**)
  + `classifyActivity` strength fall-through; **R-02** `followUpsForStrengthSession` links by equal
  non-null `plannedSessionId`, else `null` + same date + template, `session.id` clause removed. **The 5
  previously red QA tests flipped PASS unedited** (R04 triggers + edge, R06 triggers, R12 triggers, R10
  soreness-1). Evidence: F02 acceptance **48/48** (15 files, cap 50) + **1** `node --test` guard file
  22/22; phase-08 runner **20 files / 98 tests ×2** (F01 50/50, F02 48/48); `workspace-contract` **59/59
  ×2**; coach-engine colocated **20 files / 101 tests** (was 90); root install/lint/format 0, typecheck
  **8** `Done`, `pnpm test` **131 files / 2707 tests** ×2 `NODE_ENV`, build 0 (precache 8 / 973.70 KiB).
  QA's applied pre-authorized pins accepted. **F02 commit AUTHORIZED → `B-08-08`** (`phase-08: rules
  R01-R14 [F02]`, explicit paths only, never `git add -A`; `.commandcode/taste/taste.md` and `.openidea/`
  stay out; fresh-clone re-check rides on DR-98's one phase-end pass). Backlog: `B-08-06`
  (`ENGINE_CONFIG` threshold gap, **ACCEPT AS-IS**, PM ruling unchanged) open, `B-08-08` open (commit);
  `B-08-05` (rework 1) and `B-08-07` closed. **Next: commit F02 (`B-08-08`), then developer builds F03 —
  readiness §6.1 + R15–R22** (`features/F03-readiness-and-r15-r22.md`) while QA authors
  `tests/phase-08/f03-*/**` in parallel; QA verifies, PM gates F03. F01 ACCEPT stands (`DR-100`, commit
  authorized `B-08-01`). F02's rework budget is spent and closed; F04 not opened. **No code, test, config
  or git write by PM; nothing merged, no tag, no `OWNER_APPROVED.md`.**
- *(Superseded — Phase 08 F02 gate SEND BACK, DR-101; kept as history.)* **Current (2026-12-23 — Phase 08 `phase-08-engine`, `in_progress`, **F01 ACCEPT (rework loop 0); F02 of
  four SEND BACK (rework loop 1)**, not blocked, no escalation open; `DR-95 … DR-101`):** branch
  `phase-08-engine`. **F02 gate SEND BACK** (`docs/reports/phase-08/features/F02-rules-r01-r14-gate.md`,
  **DR-101**): QA **FAIL**, **0 blocker / 2 major / 0 minor** — **`D-08-F02-1`** session/activity
  classification is slot-first (`isQualitySession` true whenever `slot === 'quality'`; the built-in
  `q-base-strides` session `{slot:'quality', kind:'easy'}` classifies quality) so R04/R06/R12 stay silent
  on matched easy runs and R02/R05/R10/R13 share the root; **`D-08-F02-2`** R10's
  `followUpsForStrengthSession` compares `review.plannedSessionId` with the logged `StrengthSession.id`
  instead of the planned session id (real reviews store the planned id), so the `legSoreness` preference
  fails; dev colocated fixture had set `review.plannedSessionId = session.id`. **5 deterministic red QA
  tests** (F02 suite 48 tests, runner 20 files / 98, 93 passed / 5 failed ×2 `pnpm vitest run --config
  tests/phase-08/vitest.config.ts`): R04 triggers + edge, R06 triggers, R12 triggers, R10 soreness-1.
  QA's applied pre-authorized guard pins accepted: `tests/phase-08/f02-r01-r14/f02-source-pins.test.mjs`
  `stripComments()` (22/22 ×2) and `tests/f01/workspace-contract.test.mjs` additive 30-file
  `src/rules` arm (59/59 ×2). Root: install/lint/format 0, typecheck 8 `Done`, `pnpm test` 131 files /
  2696 ×2 `NODE_ENV`, build 0 (precache 8 / 973.70 KiB). **Rework instructions:** **R-01** classify by
  `kind` first (order strength → long → quality → easy; `slot` fallback only for unrecognised kinds;
  `{quality,'easy'}` is easy; race/test/time_trial stay quality; `classifyActivity` follows, matched
  strength falls through to the note-marker path) and **R-02** link the review to the logged session by
  equal non-null `plannedSessionId`, or `review.plannedSessionId === null` + same date + template — never
  `review.plannedSessionId === session.id`; fix the R10 dev fixture + add negative row. **Allowed files:**
  `packages/coach-engine/src/rules/rule-helpers.ts`, `rule-helpers.test.ts`,
  `r02/r04/r05/r06/r10/r12/r13-*.test.ts`, the F02 dev report — no rule module, no `tests/**`, no
  config/barrel. **F02 uncommitted — no commit authorized while SEND BACK.** Backlog: `B-08-05` (rework 1)
  open, `B-08-06` (`ENGINE_CONFIG` threshold gap, accepted as-is) open, `B-08-07` closed. **Next: developer
  rework loop 1 (R-01/R-02) → QA re-verification (5 red tests flip PASS unedited → F02 48/48) → PM re-gate
  F02.** F01 ACCEPT stands (`DR-100`, commit authorized `B-08-01`). **No code, test, config or git write
  by PM; nothing merged, no tag, no `OWNER_APPROVED.md`.**
- *(Superseded — Phase 08 F01 gate, DR-100; kept as history.)* **Current (2026-12-23 — Phase 08 `phase-08-engine`, `in_progress`, **F01 ACCEPT (rework loop 0); now
  F02 of four**, rework loop 0, not blocked, no escalation open; `DR-95 … DR-100`):** branch
  `phase-08-engine`, created after `docs/reports/phase-07/OWNER_APPROVED.md`. Phase 8 = build plan Phase
  8 (R01–R14 + `evaluate`) + Addendum 11C non-AI (`proposeAdjustment`/`validateAdjustment`/
  `applyAdjustment` + diff/undo, guardrails) + Review 7D (readiness §6.1, R15–R22, strength adjustment
  types, R10 next-day soreness). Four cards under `docs/reports/phase-08/features/`: **F01** package
  foundation + adjustment pipeline/guardrails + shared `adjustmentTypeSchema` 4 → 12 + narrow `README.md`
  refresh → **F02** R01–R14 one file each → **F03** readiness + R15–R22 + R16 shared-tip wiring → **F04**
  `evaluate` + rule registry + 10,000-case seeded property/determinism. **F01 gate ACCEPT**
  (`docs/reports/phase-08/features/F01-engine-foundation-adjustment-pipeline-gate.md`, **DR-100**):
  QA **PASS**, **0 blocker / 0 major / 0 minor**, **AC-F01-1 … AC-F01-11 all PASS**; F01 Vitest
  **50/50 ×2** (5 files, cap 50/50) + **1** `node --test` guard file (11/11 ×2); coach-engine colocated
  5 files / 43 tests; shared colocated `adjustment` 35, `agent` 52; root `pnpm install --frozen-lockfile`
  / `lint` / `format:check` 0, `typecheck` **8** `Done`, `pnpm test` **116 files / 2649 tests** ×2
  `NODE_ENV` (unset, `production`), `build` 0 (precache 8 / **973.70 KiB**; Phase 07 baseline 973.39 —
  record only, no byte-count pin). Pins updated exact/additive: `tests/f01/workspace-contract` **59/59**
  (5 placeholder tests retired, 6 positive added), `tests/f04/dependency-contract` **9/9**,
  `tests/phase-02/f01-…` **13/13**, `tests/phase-02/f06-…` **6 files / 132/132**,
  `tests/phase-02/f11-…` **19/19**, `tests/phase-04/f07-…` **15/15**; `tests/f01/lib.mjs` byte-identical
  (local `PACKAGE_DEPENDENCY_ALLOWLIST`, `B-08-02`). **DR-99 A applied by the developer**
  (`packages/shared/src/domain/agent.test.ts` four stale four-type arms → `unknown_type`, 52/52; root
  2649/2649) and **DR-99 B applied by QA** (`f06-property.test.ts`). **DR-100 rulings:**
  **A** `repeat_week` pace/intensity exemption **accepted as-is**, bound to the **F04** property suite
  (AC-F04-4; `B-08-04`, noted in the F04 card); **B** DR-99 B read as "the pick lists naming now-valid
  ids" — **4** lists, not the 2 named (PM omission, `B-08-03` closed; value lists only, seeds / counts /
  families / bounds / `issueAt` byte-identical); **C** `lib.mjs` restraint, dev's 44 vs measured 43
  (report arithmetic), DR-99 A observed resolved, build baseline record — all accepted; **D** F01 commit
  **AUTHORIZED** → `B-08-01` (`phase-08: coach-engine foundation, adjustment pipeline, guardrails [F01]`,
  explicit paths only, never `git add -A`; `.commandcode/taste/taste.md` and `.openidea/` stay out;
  fresh-clone re-check rides on DR-98's one phase-end pass). Scope held: no `packages/fitness|planner|
  storage`, `apps/**`, `db/`, `templates/` change; no new external dependency; no AI, no UI, no network;
  no mutation testing, no timezone matrix, no per-feature clone. **Next: F02 — R01–R14**
  (`features/F02-rules-r01-r14.md`): developer builds R01–R14 one file each, QA authors
  `tests/phase-08/f02-rules/**` in parallel, QA verifies, PM gates F02. Phase-end (DR-98): one
  cross-phase guard re-pin pass, one fresh clone, one full Phase 01–08 regression, then PM report/gate
  and owner stop. Carried `B-07-16` time-log discipline owned by
  `docs/reports/phase-08/execution-rules.md`. **No code, test, config or git write by PM; nothing
  merged, no tag, no `OWNER_APPROVED.md`.**
- *(Superseded — Phase 08 F01 planning, DR-95…DR-99; kept as history.)* **Current (2026-12-23 — Phase 08 `phase-08-engine`, `in_progress`, **F01 of four**, rework loop
  0, not blocked, no escalation open; `DR-95 … DR-99`):** branch `phase-08-engine`, created after
  `docs/reports/phase-07/OWNER_APPROVED.md`. Phase 8 = build plan Phase 8 (R01–R14 + `evaluate`) +
  Addendum 11C non-AI (`proposeAdjustment`/`validateAdjustment`/`applyAdjustment` + diff/undo,
  guardrails) + Review 7D (readiness §6.1, R15–R22, strength adjustment types, R10 next-day soreness).
  Four cards under `docs/reports/phase-08/features/`: **F01** package foundation + adjustment
  pipeline/guardrails + shared `adjustmentTypeSchema` 4 → 12 + narrow `README.md` refresh; **F02**
  R01–R14 one file each; **F03** readiness + R15–R22 + R16 shared-tip wiring; **F04** `evaluate` + rule
  registry + 10,000-case seeded property/determinism. Dependencies **DR-96**: `@coach/shared` +
  `@coach/fitness` workspace links in `packages/coach-engine`, `exports` key, no new external dependency,
  lockfile importer only. Pre-authorized QA pins: `tests/f01/workspace-contract.test.mjs` (coach-engine
  placeholder → positive pinning + additive `src` set), `tests/f04/dependency-contract.test.mjs`,
  `tests/phase-02/f01-.../f01-workspace-manifest.test.mjs`, the `tests/phase-02/f06-*` adjustment-type
  enum arms, and the README placeholder inventory pins (`tests/phase-02/f11-*`, `tests/phase-04/f07-*`).
  Contract defaults **DR-97**; test layout/caps/phase-end **DR-98**; scope/cards **DR-95**; **DR-99** =
  F01 amendments (developer Allowed Files add `packages/shared/src/domain/agent.test.ts` for its stale
  four-type assertions → genuinely unknown ids only; QA pre-authorized list adds an exact extension to
  `tests/phase-02/f06-advice-adjustment-agent-schemas/f06-property.test.ts` for the two generated bad-id
  pick lists only). QA caps
  ≤ 50 Vitest / ≤ 15 guard files per feature; parallel dev + QA authoring; one cross-phase re-pin pass,
  one fresh clone, one full Phase 01–08 regression at phase end. No AI, no UI, no network. **F01 developer
  report received (44 coach-engine + 35 shared colocated tests, lint/typecheck 8 `Done`/format/build
  green, root `pnpm test` 2646/2649 — only the 3 stale shared `agent.test.ts` assertion groups). Next:
  developer applies DR-99 A, QA applies DR-99 B plus the remaining pre-authorized pins; then PM gates
  F01.** Carried `B-07-16` time-log discipline owned by `docs/reports/phase-08/execution-rules.md`.
- *(Superseded — Phase 07 gate, DR-94; kept as history.)* **Current (2026-12-23 — Phase 07 COMPLETE, **`awaiting_owner`** — owner gate REQUIRED, `DR-94`, `OA-10`):
  branch `phase-07-reviews` at HEAD **`aa7a82e`** (`phase-07: cross-phase guard re-pins [gate]`); features
  `c8beae6` F01, `c88d96f` F02, `2ed6803` F03, `d3cc381` F04; **4/4 feature gates ACCEPT at rework loop 0**
  (F01, F02, F03, F04), phase rework budget unspent, not blocked, no escalation open.** **QA full Phase
  01–07 regression PASS WITH NOTES** (`docs/reports/phase-07/phase-regression-report.md`): **0 blocker / 0
  major / 0 production defects**, **1 minor QA-owned guard-debt defect `D-07-R-01` closed in the pass**
  (pristine `d3cc381` was red in 5 guard files / 8 subtests — 4 files unrecorded by F04 QA; all stale QA
  pins, no AC implicated). The **one** guard re-pin pass (5 `tests/**` files, `+30 / −6`, exact/additive/
  stricter: `B-07-14` zod allowlist 3 → 4 paths, `tests/f06/node-env-invariance` `EXPECTED_CASES` 10 → 15,
  `tests/phase-05/f01|f02|f03` source scans) is **committed at `aa7a82e`** (`B-07-15` CLOSED), so the
  branch HEAD is the state the regression measured green. Numbers (working tree + **one fresh clone**
  outside the repo, `git status` 0 lines): install/lint/format/e2e 0, `typecheck` **8** `Done`, `pnpm test`
  **112 files / 2607 tests in all four `NODE_ENV` values**, `build` 0 (worker 362.21 kB, CSS 9.14 kB, main
  624.70 kB │ gzip 194.20, precache 8 / **973.39 KiB**), guards `tests/f01…f07` **515**
  (78/38/76/122/89/56/56) + `tests/phase-02…07` **743** (269/207/148/57/62) = **1258 `node --test`
  assertions, zero `not ok`**, isolated runners **2372 / 742 / 1100 / 553 / 142 / 184**. **All 16 Phase 7
  acceptance rows PASS**: 7B and 7C verified; **no 7D (Phase 8), no 7E (Phase 9)**; no AI, no network, no
  new dependency, no route/nav change, no `packages/**` change (measured 0); **375 px / 44 px / keyboard /
  no colour-only** held. **CLOSED:** `B-07-15`, `B-07-14`, `B-07-09`, and the clone halves of
  `B-07-04`/`B-07-08`/`B-07-12`/`B-07-13`; `B-07-10`/`B-07-11` re-verified CLOSED. **Open, non-blocking,
  unchanged:** `B-07-01` (noon anchor, Phase 9/10), `B-07-02` (**Phase 9** real-browser e2e), `B-07-03`
  (Phase 11), `B-07-05`, `B-07-06` (Phase 9/10), `B-07-07` (**Phase 9** — `HomePage.tsx:78` render-body
  services, `DR-93` A). Report `docs/reports/phase-07/phase-report.md`, gate `phase-gate.md`, state
  `docs/reports/phase-07/state.md` (**`awaiting_owner`**), decisions **DR-83 … DR-94**. Time: measured wall
  span `2026-12-22 17:42:45` → `2026-12-23 12:06:32` (+07:00) = **18 h 23 min 47 s** incl. an unattended
  overnight gap (logged span 17 h 37 min 14 s); phase-end tail uninstrumented; **0 of 13 pre-closeout rows carry
  active minutes** → the 4 h active target is **not certifiable**, no smaller figure claimed. **Next: STOP — owner
  review of Phase 07** (owner gate **REQUIRED**; **`OA-10`** in `docs/reports/owner-actions.md` §"Phase 07
  owner review"); only the owner writes `docs/reports/phase-07/OWNER_APPROVED.md` (`Authorized next phase:
  08`). **No `OWNER_APPROVED.md`, nothing merged, no tag, no deploy or secret command; PM made no code,
  test, config or git write.**
- *(Superseded — Phase 07 F04 gate, DR-93; kept as history.)* **Current (2026-12-23 — Phase 07 **F04 ACCEPT** at rework loop 0: **all four features ACCEPT**, next
  action the phase-end pass): Phase 07 `in_progress`, rework loop 0 (phase budget unspent), no feature in
  progress, not blocked, no escalation open.** F04 gate
  `docs/reports/phase-07/features/F04-strength-review-followup-gate.md` (**DR-93**): QA **PASS WITH
  NOTES**, **0 production defects**, **0 blocker / 0 major / 0 minor**, **AC-F04-1 … AC-F04-9 all PASS**;
  F04 Vitest **38/38 ×2** (7 files, cap 50), F04 `node --test` guards **18/18 ×2**, phase-07 runner **31
  files / 184 tests** (F01+F02 97, F03 49, F04 38), F03 guards **16/16 ×2**, `tests/f03/routes` **22/22
  ×2**, DR-89 A guard **21/21 ×2 unedited** (`followUp.ts` imports `nextDayFollowUpSchema` from
  `@coach/shared`); root `pnpm lint` **0**, `typecheck` **8** `Done`, `pnpm test` **112 files / 2607
  tests** ×2 `NODE_ENV`, `format:check` **0**, `build` 0 (precache 8 / **973.39 KiB** → `B-07-09`). QA fixed
  one harness defect of its own (`f04-dom.tsx` missing `expect` import) without weakening an assertion and
  ran only the two pre-authorized pins (F03 module list 4 → 9 additive, `deepEqual` kept; the `/reviews`
  arm only of `tests/f03/routes.test.mjs:165-176`). Bound items **CLOSED**: `B-07-10` (`D-07-F03-1` —
  `reviewsPage.strengthPending` + its `<p>` removed as the single DR-89 C exception, AC-F04-9 added) and
  `B-07-11` (`pages.test.tsx:215` → positive `href` assertion for both routes). **`B-07-07` (`HomePage.tsx:78`
  services in the render body): ACCEPT AS-IS → backlog, owner Phase 9** — third skip, the fault is the PM
  card (a bound item must name its file in Allowed Files); no AC fails, no user-visible defect, the
  phase-end pass stays pins + regression + clone. **Pre-existing `tests/f03/source-guards.test.mjs:370`
  zod-allowlist failure on F01's `apps/web/src/reviews/draft.ts` → the single phase-end re-pin pass**
  (`B-07-14`, exact additive path, `deepStrictEqual` kept, green before the Phase 07 gate; PM-owned
  omission). Dev recorded defaults 1-7 accepted as recorded. **`B-07-13` — F04 commit AUTHORIZED**
  (`phase-07: strength review, follow-up, history and chart [F04]`, explicit paths only, never
  `git add -A`); F01 `c8beae6`, F02 `c88d96f`, F03 `2ed6803` landed. Branch `phase-07-reviews`; records
  **DR-83 … DR-93**; backlog **`B-07-01` … `B-07-14`**. **Next: commit F04, then the single DR-88
  phase-end pass** — one guard re-pin pass (now carrying `B-07-14` and `B-07-09`), one full Phase 01–07
  regression, one fresh clone (F01–F04 clone re-checks ride on it) — then the PM phase-end report and the
  owner gate. No code, test, config or git write by PM; nothing merged, no tag.
- *(Superseded — Phase 07 F03 gate, DR-92; kept as history.)* **Current (2026-12-23 — Phase 07 **F03 ACCEPT** at rework loop 0, current feature **F04**): Phase 07
  `in_progress`, rework loop 0 (phase budget unspent), not blocked, no escalation open.** F01, F02 and F03
  ACCEPT (all rework loop 0). F03 gate `docs/reports/phase-07/features/F03-strength-logging-gate.md`
  (**DR-92**): QA **PASS WITH NOTES**, **0 blocker / 0 major / 1 minor `D-07-F03-1`**, **AC-F03-1 …
  AC-F03-11 all PASS**; F03 Vitest **49/49 ×2** (11 files, cap 50), F03 `node --test` guards **16/16 ×2**
  (1 file), F01 suite 49/49, F01+F02 97/97, `apps/web` reviews+routes **21 files / 278 tests**, DR-89 A
  guard **21/21 unedited** (`sessionForm.ts` adds no second zod importer), F02 guards **12/12 ×2** after
  QA's one DR-88 pre-authorized additive pin (`f02-source-pins.test.mjs` + `'strength'`, `assert.deepEqual`
  kept); root `pnpm lint` **0**, `typecheck` **8** `Done`, `pnpm test` **107 files / 2580 tests** ×2
  `NODE_ENV`, `format:check` **0**, `build` 0 (precache 8 / **956.11 KiB** — folded into `B-07-09`). QA
  edited only its own tests (one pin) and its report; dev's one reported stale pin (Known Gap 1) is closed
  by it. **`D-07-F03-1` (minor) — stale `/reviews` intro copy** (`REVIEW_UI_EN.reviewsPage.strengthPending`
  "Strength reviews arrive in a later phase.", `translation.ts:188`, rendered at `ReviewsPage.tsx:52`,
  pinned at `pages.test.tsx:214` + its shared `/later phase/` arm, indirectly keeping
  `tests/f03/routes.test.mjs:165-176` green): **ruled FIX AT F04, BOUND — not backlog-only, not
  phase-end-only** → **`B-07-10`** (DR-92 A) — F04 removes the `<p>` and the key (the single named
  exception to DR-89 C; any replacement is a new accurate additive key), re-pins `pages.test.tsx`
  (`ReviewsPage` `paragraphs` 2 → 1 + the `/later phase/` arm scoped so `/` keeps `HomePage.tsx:108`) and
  tightens its `:215` `textContent` arm to a positive `href` assertion → **`B-07-11`**; F04 QA re-pins only
  the `/reviews` arm of `tests/f03/routes.test.mjs` (DR-88 pre-authorization, before → after diff) and
  **AC-F04-9** was added to the F04 card; no F03 REQ/AC moves and F03's 49/49 suite stays green unedited
  (no F01/F02/F03 pin references `strengthPending`). QA notes N-3 (save split — F03 stages, F04 owns the
  new-record write), N-4, N-5 accepted; dev Known Gap 4 and all dev recorded defaults accepted as
  recorded. **`B-07-12` — F03 commit AUTHORIZED** (`phase-07: strength session logging [F03]`, explicit
  paths only, never `git add -A`); **F01 `c8beae6` and F02 `c88d96f` commits landed** (commit half of
  `B-07-04`/`B-07-08` discharged). Branch `phase-07-reviews`; records **DR-83 … DR-92**; backlog
  **`B-07-01` … `B-07-12`**. **Next: commit F03, then developer builds F04 (7C after-session review,
  next-morning follow-up, previous values + progress chart) while QA authors
  `tests/phase-07/f04-strength-review-followup/**`; PM gates F04.** F04 carries three bound items:
  `B-07-10` (DR-92 A / AC-F04-9), `B-07-11`, `B-07-07` (DR-91 B). DR-88 phase-end items still owed (one
  re-pin pass, one full Phase 01–07 regression, one fresh clone — F01/F02/F03 clone re-checks ride on it).
  No code, test, config or git write by PM; nothing merged, no tag.
- *(Superseded — Phase 07 F02 gate, DR-91; kept as history.)* **Current (2026-12-23 — Phase 07 **F02 ACCEPT** at rework loop 0, current feature **F03**): Phase 07
  `in_progress`, rework loop 0 (phase budget unspent), not blocked, no escalation open.** F01 and F02 ACCEPT
  (both rework loop 0). F02 gate `docs/reports/phase-07/features/F02-run-review-gate.md` (`**DR-91**`): QA
  **PASS**, **0 blocker / 0 major / 0 minor**, **AC-F02-1 … AC-F02-12 all PASS**; F02 Vitest **48/48 ×2** (cap
  50), F02 `node --test` guards **12/12 ×2** (1 file), affected F01 suite 49/49, combined guards 28/28, DR-89 A
  guard 21/21 unedited (F02 added no zod importer); root `pnpm lint` **0**, `typecheck` **8** `Done`, `pnpm test`
  **103 files / 2532 tests** ×2 `NODE_ENV`, `format:check` **0**, `build` 0 (precache 8 / 937.39 KiB). The 2
  developer-reported failures were **QA-owned** (AC-F02-5 compared stored `ChallengeId` ids to labels;
  `createFakeReviewStore.saveDraft` appended instead of upserting by `id`/`targetKey`) and fixed by QA with no
  assertion weakened and no production change; QA notes N-1/N-2/N-3 as-is. Recorded defaults: felt-strength
  accessible name is the shared `REVIEW_TRANSLATION_EN` label only; closed-window `?review=` guard (a live
  existing run review stays editable). **`B-07-07` NOT closed — re-bound to F04** (`HomePage.tsx:78` still
  calls `getBrowserReviewServices()` in the render body; F02 skipped the HomePage touch under DR-90 C, the
  `ReviewsPage` composition root resolves services in an effect; F04 owns the move and already opens
  `HomePage.tsx`). **`B-07-08` — F02 commit AUTHORIZED** (`phase-07: run review flow on /reviews [F02]`,
  explicit paths only, never `git add -A`); `B-07-09` bundle baseline move for the single phase-end re-pin
  pass. Branch `phase-07-reviews`; records **DR-83 … DR-91**; backlog **`B-07-01` … `B-07-09`**. **Next: commit
  F02, then developer builds F03 (7C strength session logging) while QA authors
  `tests/phase-07/f03-strength-logging/**`.** DR-88 phase-end items still owed (one re-pin pass, one Phase
  01–07 regression, one fresh clone). No code, test, config or git write by PM; nothing merged, no tag.
- *(Superseded — Phase 07 F01 gate, DR-90; kept as history.)* **Current (2026-12-22 — Phase 07 **F01 ACCEPT** at rework loop 0, current feature **F02**): Phase 07
  `in_progress`, rework loop 0 (phase budget unspent), not blocked, no escalation open.** F01 gate
  `docs/reports/phase-07/features/F01-review-data-seam-gate.md` (**DR-90**): QA **PASS**, **0 blocker / 0 major
  / 0 minor**, **AC-F01-1 … AC-F01-8 all PASS**, phase-07 runner **49/49** (cap 50), guards **16/16** (2 files),
  `apps/web` reviews+routes **10 files / 151 tests**, `tests/f03/routes`+`tests/f04/*`+`tests/f06/component`
  **165/165**; root `pnpm lint` **0**, `typecheck` **8** `Done`, `pnpm test` **96 files / 2453 tests** ×2
  `NODE_ENV`, `format:check` **0**, `build` 0 (precache 8 / 910.01 KiB). DR-89 executed as authorized (zod
  importer set **3 → 4** exact paths, `deepStrictEqual` kept; QA-owned lint red fixed with the
  control-character coverage preserved; `tests/f01`/`f05`/`f07` green unedited). **Notes ruled:** N-1 DR-87
  label vs stored 2-dp `lateByHours` (< 18 ms) **AS-IS** → `B-07-05`; N-2 DST-at-local-midnight two-pass
  `Intl` **AS-IS** (no test zone affected; Phase 9/10 with `B-07-01`) → `B-07-06`; N-3 `HomePage` render-body
  composition root **ACCEPT + F02-bound follow-up** → `B-07-07` (F02 card Allowed Files amended, DR-90 C);
  N-4…N-7 as-is. **`B-07-04` — F01 commit AUTHORIZED** (`phase-07: review data seam, drafts, pending
  derivation, Home card [F01]`), explicit paths only, never `git add -A`. Branch `phase-07-reviews`; records
  **DR-83 … DR-90**; backlog **`B-07-01` … `B-07-07`**. **Next: commit F01, then developer builds F02 (7B run
  review flow) while QA authors `tests/phase-07/f02-run-review/**`.** DR-88 phase-end items still owed (one
  re-pin pass, one Phase 01–07 regression, one fresh clone). No code, test, config or git write by PM; nothing
  merged, no tag.
- *(Superseded — Phase 07 F01 dev report + DR-89; kept as history.)* **Phase 07
  `in_progress`, feature **F01**, rework loop 0, not blocked, no escalation open.** The F01 developer report
  (`docs/reports/phase-07/features/F01-review-data-seam-dev-report.md`) delivered the seam (`store.ts`,
  `draft.ts`, `pending.ts`, `services.tsx`, `translation.ts`, `HomeReviewCards.tsx`), the Home mount, 151
  colocated web tests, `pnpm test` **2453/2453** ×2 `NODE_ENV`, `typecheck` 8 `Done`, `build` green — and
  flagged three items. PM ruled them in **DR-89** (no REQ/AC/threshold changed, no rework loop opened):
  **(A)** `tests/f04/source-guards.test.mjs` zod-importer pin gains `apps/web/src/reviews/draft.ts` — a
  **QA-only exact additive re-pin** (the `deepStrictEqual` exact set becomes four paths; pre-authorized in the
  same form for any further `apps/web/src/reviews/**` zod site in F02-F04); **(B)** `pnpm lint` /
  `pnpm format:check` fail **only** on QA-owned `tests/phase-07/f01-review-data-seam/**` (one
  `no-control-regex` at `f01-draft-schema.acceptance.test.ts:66`, 9 Prettier files) — **QA fixes its own
  assets** with the control-character coverage preserved, `tests/f01`/`f05`/`f07` untouched, both commands 0
  at the F01 gate; **(C)** `apps/web/src/reviews/translation.ts` stays F01's file and **F02/F03/F04 add keys
  additively** (cards amended, `D-01-F06-1` class). F01 card QA-owned line + Amendment Log, F02-F04 Amendment
  Logs, `docs/reports/phase-07/state.md` (record + **QA instruction**), `status.md` updated. **Next: QA runs
  the F01 round** (author/run `tests/phase-07/f01-review-data-seam/**`, apply DR-89 A, fix DR-89 B, report
  verdict with commands + excerpts); PM then gates F01 against AC-F01-1 … AC-F01-8. Branch
  `phase-07-reviews`; records **DR-83 … DR-89**; backlog **`B-07-01` … `B-07-03`**. No code, test, config or
  git write by PM; nothing merged, no tag.
- *(Superseded — Phase 07 START: review UI, 7B run review + 7C strength logging/review):
  Phase 07 `in_progress`, feature **F01**, rework loop 0, not blocked, no escalation open.** Branch
  `phase-07-reviews`, created by the orchestrator from `integration` after
  `docs/reports/phase-06/OWNER_APPROVED.md` (2026-12-22, "Approved. Continue to next phase. Keep the faster
  execution rules.", `Authorized next phase: 07`; no milestone tag). Review spec §7 replaces Roadmap Phase 7
  and **7A is already delivered** (DR-03: enums/`REVIEW_TRANSLATION_EN`/`REVIEW_CONFIG`/`derivePainLevel`/
  `computeLateByHours` + `runReview`/`strengthReview`/`followUp`/`weeklyReview` schemas in Phase 2, the five
  Dexie tables + v1→v2 registry in Phase 5), so this phase is **7B + 7C only**: 7D rules stay in Phase 8
  (DR-02), 7E dashboard in Phase 9, demo reviews in Phase 11; **no AI, no Strava, no network**. Artifacts:
  `docs/reports/phase-07/plan.md`, `state.md` (**F01**), four cards
  `features/F01-review-data-seam.md` (seam/drafts/pending + Home card), `F02-run-review.md` (7B quick +
  details + pain + skipped + draft/edit), `F03-strength-logging.md` (templates A/B/C, sets, skip, per-exercise
  RIR/extra sets/form/difficulty/joint discomfort), `F04-strength-review-followup.md` (after-session block,
  next-morning follow-up, previous values + SVG chart); `execution-rules.md`, `time-log.md`; records
  **DR-83 … DR-88**; backlog **`B-07-01`** (noon anchor for the pending window → Phase 9/10 session times),
  **`B-07-02`** (real-browser coverage of these two screens joins **`B-06-11`**, Phase 9), **`B-07-03`**
  (strength weights start empty → Phase 11 demo data). Decisions in force: **DR-83** (scope + 4-card split;
  **no `packages/shared`/`packages/storage` change**, no new dependency, chart is inline SVG), **DR-84**
  (no new route/nav: `/reviews` hosts both flows via `?review=`/`?strength=`, Home hosts the pending +
  follow-up cards, strength on Reviews not Plan, `PlanPage.tsx` untouched), **DR-85** (Vitest + jsdom +
  Testing Library instead of the spec's Playwright; interaction counts instead of "15 s/60 s scripted";
  real e2e stays Phase 9), **DR-86** (`ReviewServices`/`ReviewStore` seam over the Phase 5 adapter,
  `drafts` record shape with `targetKey`, autosave on every change, save deletes the draft, schema-validated
  records, no logging), **DR-87** (`dueInstant` = the session's **local noon** via a two-pass `Intl` helper;
  pending from local `00:00` for `lateReviewMaxDays` 7; `late` when `now - dueInstant > lateAfterHours` 12;
  `STRENGTH_TEMPLATES` (Appendix D) in `apps/web/src/reviews/strength/templates.ts` with
  `plannedWeightKg: null` and last-review-first prefill; option labels **only** from `REVIEW_TRANSLATION_EN`,
  chrome in a web-local `REVIEW_UI_EN`), **DR-88** (tests `tests/phase-07/**`, caps ≤ 50 Vitest / ≤ 15 node
  guards per feature, no mutation/TZ matrix/per-feature clone, **pre-authorized pins**: Home/Reviews
  placeholder copy in `tests/f03/routes.test.mjs` + `tests/f06/component.test.mjs`, the two probe tables, and
  the dev-owned `pages.test.tsx`/`HomePage.test.tsx`/`source-scan.test.ts`; one re-pin pass at the phase end,
  one regression, one clone). **Next: developer builds F01 while QA authors
  `tests/phase-07/f01-review-data-seam/**` in parallel**; PM gates on the QA report. **No code, test, config
  or git write by PM; nothing merged, no tag.**
- *(Superseded — Phase 06 GATE; kept as history.)* **Phase 06 GATE: phase COMPLETE, `awaiting_owner`,
  STOPPED FOR OWNER REVIEW** (later **owner-approved 2026-12-22**, `Authorized next phase: 07`):
  Phase 06 `awaiting_owner`, **4/4 features ACCEPT** (F01, F03, F04 at rework loop 0; **F02 at rework
  loop 1, round 2**, the phase's single budgeted rework, spent and closed), **0 blocker / 0 major /
  0 product defects**, not blocked, no escalation open; branch `phase-06-activity-import` at **`baecac0`**
  (features at `91ad39b`; commits `f9db360` F01 · `d34a271` F02 · `2d829d1` F03 · `91ad39b` F04 =
  **125 files, +26 895/−29**, plus the QA re-pin commit — 12 `tests/**` files, `+348/−48`)** — records
  **DR-74 … DR-82** (**DR-82** = this gate), owner action **`OA-09`**. Artifacts:
  `docs/reports/phase-06/phase-gate.md`, `phase-report.md`, `phase-regression-report.md`, `plan.md`,
  `state.md` (**`awaiting_owner`**), four cards + dev/test/gate reports, `time-log.md`,
  `execution-rules.md`. **Phase 6 acceptance: 14/14 PASS** — manual entry (note 200 accepted / 201
  refused, not truncated), FIT/GPX/TCX parsers (1 % band, 10 MiB gate asserted from both sides, clear
  corrupt error, `ImportError` only, bounded payload-free messages), worker + editable preview + save
  (posted once / replied once / terminated, 10 s timeout, emitted `parse.worker-*.js` 362.21 kB),
  duplicate refusal (SHA-256 digest matching `node:crypto`, else ±300 s **and** 5 %), same-local-date
  matching (7 000/10 000 `done`, 6 999 `partial`, 3 000 `partial`, 2 999 `missed`; `17:30Z` → Jakarta
  `2026-12-23` vs UTC `2026-12-22`), `missed` on open **derived on read, only `activities` written**,
  backfill 2020 accepted + `missed → done` with no migration, **no Strava** (no `strava` in any Phase 06
  source; `apps/api`, `packages/{shared,planner,fitness,coach-engine,agent}`, `db`, `templates`,
  `scripts` **0 lines**), 375 px (every control labelled, ≥ 44 px in all four states, no fixed width
  > 320 px) and offline (precache 8 entries, no `/api/` URL), XSS/control-char handling, privacy
  (`console.` 0 hits in `apps/web/src`). **QA full Phase 01–06 regression PASS WITH NOTES** — one guard
  re-pin pass (12 files, exact/additive) closing the `N-3`/`N-4` debt **plus 10 assertions the
  enumeration had missed** (`D-06-R-01` 9 un-enumerated stale pins + 1 more, `D-06-R-02` the AC-F01-10
  detector, `D-06-R-03` the Phase 04 knock-on of `B-06-03`); root `pnpm test` **90 files / 2352 tests**
  ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, install/lint/format/build 0, **1196 `node --test`
  assertions with zero `not ok`** (`tests/f01…f07` **515** · 78/38/76/122/89/56/56 + `tests/phase-02…06`
  **681** · 269/207/148/57), runners phase-02 **47 / 2372**, phase-03 **44 / 742**, phase-04
  **48 / 1100**, phase-05 **29 / 553**, phase-06 **27 / 142**, one fresh clone outside the repo, build
  re-pinned **once** (worker **362.21 kB**, CSS **8.41 kB**, main **551.86 kB** │ gzip 174.29, precache
  **8 / 901.53 KiB**, identical content hashes in all three build states). `D-06-R-04` (Phase 04 runner
  5 s default under concurrent load; 3 isolated runs 1100/1100) → **`B-06-16`**, not fixed here. **Backlog:
  CLOSED 7** — **`B-06-15`** (QA re-pin committed at `baecac0`; it was the only gate blocker),
  `B-06-03` (`tests/phase-02/f01-…` 35/35), `B-06-04`, `B-06-08`, `B-06-09`, `B-06-13` (all four commits
  present, one clone discharged them), `B-06-12` (bundle baseline recorded ×3); `B-06-01`/`B-06-02`
  re-verified, `B-06-06` superseded. **Open non-blocking: 6** — `B-06-05` (FIT cadence), `B-06-07`
  (truncation classification), `B-06-10` (≤ 5 m preview round-trip), **`B-06-11` (Phase 9** e2e +
  note-render pin), `B-06-14` (cap 40/40), `B-06-16`. **TIME: the 4 h active target is NOT CERTIFIABLE**
  — measured span `2026-12-22 10:53:39` → `13:47:43` (+07:00) = **2 h 54 min 04 s**, phase-end tail
  (re-pin, regression, clone, closeout) uninstrumented, active minutes logged for only 2 of 7
  checkpoints, and the log has overlapping/duplicate F03 rows to fix next phase; no smaller active
  figure is claimed. **Next: STOP — owner review of Phase 06** (owner gate **REQUIRED**); read the gate +
  report + regression, answer **`OA-09`** (accept/override **DR-74 … DR-82**, recommended **accept as
  recorded**; acknowledge the six open items and the time-log result), then only the owner writes
  `docs/reports/phase-06/OWNER_APPROVED.md` (`Authorized next phase: 07`), after which the orchestrator
  merges `phase-06-activity-import` into `integration` (**no milestone tag**; `m1-ready` only after the
  Phase 11 approval) and `/phase 7` becomes allowed. **No `OWNER_APPROVED.md`, nothing merged, no tag, no
  deploy or secret command, no code/test/config/git write by PM.**
- *(Superseded — Phase 06 F04 gate; kept as history.)* **Phase 06 `in_progress`, phase end in progress, **all four
  features ACCEPT**, rework loop 1 spent and closed on F02, not blocked; F04 ACCEPT at rework loop 0**
  (`docs/reports/phase-06/features/F04-manual-entry-matching-and-backfill-gate.md`, **DR-81**). QA **PASS
  WITH NOTES** — **0 blocker / 0 major / 0 minor**, **AC-F04-1 … AC-F04-12 all PASS**; F04 QA suite
  **40/40** (×3), guards **15/15** with zero `not ok` (×2), whole Phase 06 runner **27 files / 142 tests**
  (×3), `vitest --project apps/web` **33 files / 456 tests**, `tests/f01` 78/78, `tests/f02` 38/38,
  `tests/f07` 56/56; gauntlet (QA-reproduced) install 0, lint 0, `pnpm typecheck` **8** `Done`, `pnpm test`
  **90 files / 2352 tests** under `NODE_ENV` unset and `production`, `pnpm format:check` **0** (was 7
  QA-owned untracked files, whitespace-only fix), `pnpm build` 0 (`parse.worker-*.js` 362.21 kB, CSS
  8.41 kB, main 551.86 kB │ gzip 174.29 kB, precache 8 entries / 901.53 KiB — phase-end re-pin). Caps held:
  **40/40** Vitest (exactly at the cap) and 3 guard files / 15 assertions. The three items QA found were
  **its own test assets**, fixed in-pass (`QA-06-F04-1` a fixture dated after `TODAY` expecting `missed`;
  `QA-06-F04-2` an unsatisfiable `outerHTML` no-`onerror` assertion → attribute-level property;
  `QA-06-F04-3` the F03 page pin re-pinned textually) — **no rework consumed**, each strictly stronger.
  **Ratified (DR-81 A): `selectPlan`** in `ImportPanel.tsx` — most recently `updatedAt` plan, lowest `id` on
  an exact tie, `null` when empty; one definition shared by the save link (`saveActivityDraft` →
  `resolvePlannedSessionId`) and the `PlanPage` derived read; `match.ts` still exports exactly two functions
  and four constants; **card updated post-gate, no AC changed**. Note rulings: **N-2 AS-IS with the path
  carried** (the note-render half has no F04 surface → the Phase 9 note-display pin joins `B-06-11`, not
  waived); **N-3 DEFERRED AND BINDING** (`tests/f03/package-contract` 2, `tests/f03/source-guards` 2,
  `tests/f04/source-guards` 2, `tests/f05` 1, `tests/f06` 1, `B-06-03` and the new `match.ts` **type-only**
  `@coach/shared` import — all **green with zero `not ok` before the Phase 06 gate** in the one post-F04
  re-pin pass); **N-4** bundle baseline re-pinned **once** at the phase end (DR-76 item 5); **N-5 CAP HELD at
  40/40 — no seeded property sweep** (AC-F04-10's planned ×3 determinism block is the recorded evidence →
  `B-06-14`); **N-6** dev-owned test audit accepted (exact `pages.test.tsx` re-pin, additive `source-scan`
  pins, no `tests/**` edit); **N-7 AS-IS** (`settings.timezone` stays with the Settings UI card, DR-75 item
  6). **`B-06-13` — F04 commit AUTHORIZED** (`phase-06: manual entry, session matching and backfill [F04]`,
  **explicit paths only, never `git add -A`**). Backlog: new `B-06-13`/`B-06-14`, `B-06-11` extended;
  `B-06-03`/`B-06-04`/`B-06-08`/`B-06-09` unchanged and due before the Phase 06 gate. **Next: phase end** —
  the one QA guard re-pin pass, the bundle re-pin, the four commits, **one** full Phase 01–06 regression
  (build-bearing suites sequential; phase-02 Vitest runner isolated) + **one** fresh `git clone`, then PM
  closeout (`phase-report.md` + `phase-gate.md`) and `state.md` → `awaiting_owner`. **No
  `OWNER_APPROVED.md`, nothing merged, no tag, no deploy or secret command, no code/test/git write by PM.**
- *(Superseded — Phase 06 F03 gate; kept as history.)* **Current (2026-12-22 — Phase 06 F03 gate): Phase 06 `in_progress`, feature F04, rework loop 1 spent and
  closed, not blocked; F03 ACCEPT at rework loop 0** (`docs/reports/phase-06/features/F03-worker-upload-preview-save-gate.md`,
  **DR-80**). QA **PASS WITH NOTES** — **0 blocker / 0 major / 0 minor**, **AC-F03-1 … AC-F03-12 all
  PASS**; F03 QA suite **34/34** (×5 after the fixes), guards **12/12** with zero `not ok` (×4), whole
  Phase 06 runner **21 files / 102 tests**, `tests/f01` 78/78, `tests/f02` 38/38, `tests/f07` 56/56;
  gauntlet (QA-reproduced) install 0, lint 0, `pnpm typecheck` **8** `Done`, `pnpm test` **86 files /
  2295 tests** under `NODE_ENV` unset and `production`, format 0, build 0 (`parse.worker-*.js` 362.21 kB,
  CSS 8.01 kB, main 540.90 kB, precache 8 / 890.45 KiB). Caps held (34/34 Vitest — at the card cap — and
  2 guard files / 12 assertions). The three items QA found were **its own test assets**, fixed in-pass
  (`QA-06-F03-1` recovery helper now asserts the escape; `QA-06-F03-2` busy-caption locator;
  `QA-06-F03-3` an infeasible through-page save test replaced by a wider pinned idle-shape assertion) —
  **no rework consumed**. Rulings: **N-1 ACCEPT AS-IS** (preview shows km at 2 dp and saves exactly that
  value; ≤ 5 m round-trip vs the parser, pinned so it cannot widen → `B-06-10`); **N-2 ACCEPT WITH
  CARRIED DEBT** (`PlanPage` is the composition root per REQ-F03-3/8 / DR-74 §C, so jsdom cannot drive the
  shipped save path — coverage stands on source pins + the emitted worker chunk; owner of the real-browser
  smoke test is the **Phase 9 e2e card** → `B-06-11`); **N-3** bundle baseline re-pinned **once** at the
  phase end (DR-76 item 5; >500 kB main-chunk advisory joins the `B-01-10` size review → `B-06-12`);
  **N-4 DEFERRED AND BINDING** — the pre-existing stale pins (`tests/f03/package-contract` 2,
  `tests/f03/source-guards` 2, `tests/f04/source-guards` 2, `tests/f05` 1, `tests/f06` 1) plus `B-06-03`
  predate F03 (F01 DR-74 deps + F02 `zod`) and must be **green with zero `not ok` before the Phase 06
  gate** in the one post-F04 re-pin pass; **N-5 ACCEPT AS-IS** (card-pinned "10 MB" copy → `B-06-12`).
  Guard re-pins used were pre-authorized and exact: dev `pages.test.tsx` (`PlanPage` paragraphs 1 → 2,
  buttons 0; other pages byte-identical) and dev `source-scan.test.ts` (additive only); `tests/f03/**`,
  `tests/f06/**`, `tests/f07/**` byte-identical. **`B-06-09` — F03 commit AUTHORIZED**
  (`phase-06: web worker import, upload, preview and save [F03]`, **explicit paths only, never
  `git add -A`**; no per-feature clone — DR-76 item 5). `B-06-03`/`B-06-04`/`B-06-08` unchanged, due
  before the Phase 06 gate. **Next: PM plans F04** (manual entry form + same-date matching + backfill);
  no `OWNER_APPROVED.md`, nothing merged, no tag, no deploy or secret command, no code/test/git write by
  PM.
- *(Superseded — Phase 06 F02 gate round 2; kept as history.)* **Current (2026-12-22 — Phase 06 F02 gate round 2): Phase 06 `in_progress`, feature F03, rework loop 1
  spent and closed, not blocked; F02 ACCEPT at rework loop 1**
  (`docs/reports/phase-06/features/F02-fit-gpx-tcx-parsers-gate.md` **§Round 2**, **DR-79**; round 1 =
  DR-78 SEND BACK, superseded). QA **PASS WITH NOTES** — **0 blocker / 0 major / 1 minor `D-06-F02-4`**,
  **AC-F02-1 … AC-F02-11 all PASS**; the four round-1 red tests flipped PASS **unedited** (QA files
  hash-pinned, mtimes predate the rework edits); caps unchanged (40 Vitest acceptance tests + 4 guard files
  / 5 suites / 19 assertions, DR-76 items 4-5); root gauntlet green (install 0, lint 0, `pnpm typecheck`
  **8** `Done`, `pnpm test` **82 files / 2251 tests** under `NODE_ENV` unset and `production`,
  `pnpm format:check` 0, `pnpm build` 0 = **DR-77 baseline** → **no re-pin at F02**). Rework audit (QA,
  independent): Allowed Files only (3 production + 3 colocated tests + dev report), no new file, no new
  dependency, no `any`, no extra public surface beyond the authorised `hasForbiddenDeclaration`; reader
  order `decode → declaration → XMLValidator → root → parser → asNode`; DOCTYPE refused in `detectFormat`
  before the root sniff with one declaration definition. **Closed:** `D-06-F02-1` (major) and
  `D-06-F02-3` (major) and `D-06-F02-2` (minor) — malformed/truncated XML → `ImportError('corrupt')` with
  nothing returned (**810-cut sweep: zero silent imports**), DOCTYPE/ENTITY → `corrupt` on both
  `detectFormat` and `parseActivityFile` with no entity text, `TCX_NS3_HR` → `avgHr 152` / `maxHr 152`.
  **New minor `D-06-F02-4`** (a 1-4-byte cut or a cut leaving a partial root name reports
  `unsupported-format` instead of `corrupt`) → **backlog `B-06-07`**, **not** a rework: fail-closed,
  bounded, payload-free, imports no numbers, AC-F02-5's named cases pass, no AC change, nothing pinned as
  guaranteed. **`B-06-08` — F02 commit AUTHORIZED** (`phase-06: pure FIT/GPX/TCX parsers [F02]`, **explicit
  paths only, never `git add -A`**; `apps/web/package.json` + `pnpm-lock.yaml` are unchanged by F02 and
  belong to the F01 commit); `B-06-06` superseded. Round-1 ratifications stand (`B-06-05` FIT `cadence`
  `null`; split/lap/sentinel defaults). `B-06-03` (stale phase-02 F01 pin) and `B-06-04` (F01 commit)
  unchanged, both due before the Phase 06 gate; no per-feature clone and no full regression per feature —
  they run once after F04 (DR-76 item 5). **Next: PM plans F03** (worker boundary + upload/preview/save
  UI); no `OWNER_APPROVED.md`, nothing merged, no tag, no deploy or secret command, no code/test/git write
  by PM.
- *(Superseded — Phase 06 F02 round-1 SEND BACK; kept as history.)* **Current (2026-12-22 — Phase 06 F02 gate): Phase 06 `in_progress`, feature F02, rework loop 1,
  not blocked; F02 SEND BACK** (`docs/reports/phase-06/features/F02-fit-gpx-tcx-parsers-gate.md`,
  **DR-78**): QA verdict **FAIL** — **0 blocker / 2 major / 1 minor**, AC-F02-2 and AC-F02-5 FAIL (the
  other nine PASS), 4 deterministic red tests over 5 runs, 40 Vitest acceptance tests (cap 40) + 4 guard
  files / 19 assertions (cap 6); dev gauntlet green otherwise (install 0, lint 0, typecheck **8** `Done`,
  `pnpm test` **82 files / 2237 tests** ×2 `NODE_ENV`, format 0, build 0 at the DR-77 baseline). Rework
  (allowed files `parse/{gpx,tcx,index}.ts` + colocated tests + dev report; **no** `tests/**`, no
  manifest, no new dependency, no `any`): **R-01** `D-06-F02-1` (major) — prove well-formedness in
  `readXmlDocument` with the already-installed `XMLValidator`, so malformed/truncated XML throws
  `ImportError('corrupt')` instead of returning `distanceM 56 / movingTimeS 30` or `distanceM 1100`;
  **R-02** `D-06-F02-2` (minor) — refuse the shared `<!DOCTYPE`/`<!ENTITY` pattern in `detectFormat`
  **before** the root sniff (one definition exported from `gpx.ts`) so those files are `corrupt`, not
  `unsupported-format`; **R-03** `D-06-F02-3` (major) — read TCX HR through `Extensions` → `<child>` →
  `hr` local name (`ns3:hr`), `TCX_NS3_HR` → `avgHr 152` / `maxHr 152`, same depth for `cad`
  (`gpxtpx:cad`), unknown elements still ignored. Caps kept: QA re-verifies the **same 40 tests
  unedited** (adds none), re-runs the 4 guard files; no mutation, no cross-timezone matrix, no per-feature
  clone, no root gauntlet (DR-76 items 4-5). **This is the phase's single budgeted rework** (execution
  rules §2) — a second failed verify marks `state.md` blocked and escalates to the owner instead of loop 2.
  Ratified (no AC change): FIT `cadence` `null` (library drops `avg_running_cadence`; `B-06-05`), and the
  split/lap/sentinel defaults (1 km interpolation, sub-meter remainder dropped, unusable laps →
  auto-splits, `0xFF`-style sentinels = not reported). QA's added diagnostic assertion in
  `f02-corrupt-and-errors.acceptance.test.ts` accepted (additive, nothing loosened). **No F02 commit while
  SEND BACK** (`B-06-06`; explicit paths only at ACCEPT). `B-06-03` (stale phase-02 F01 pin) and
  `B-06-04` (F01 commit) unchanged, due before the Phase 06 gate. Next: developer applies R-01/R-02/R-03,
  then QA re-verifies F02.
- *(Superseded — Phase 06 F01 gate; kept as history.)* **Phase 06 `in_progress`, feature F02, rework loop 0,
  not blocked; F01 ACCEPT at rework loop 0** (`docs/reports/phase-06/features/F01-activity-write-path-and-duplicates-gate.md`):
  QA **PASS WITH NOTES**, 0 blocker / 0 major / 0 minor, AC-F01-1 … AC-F01-10 PASS; F01 suite **28/28**
  (+`TZ=UTC`, `TZ=Pacific/Kiritimati` 28/28), F01 guards **11/11** with zero `not ok`,
  `tests/f01/workspace-contract` **58/58**, `tests/f04/dependency-contract` **9/9**, lint 0,
  `pnpm typecheck` **8** `Done`, `pnpm test` **74 files / 2134 tests** ×2 `NODE_ENV`, format 0, build 0
  (CSS **7.40 kB** new measured baseline; JS 348.71 kB │ gzip 108.40 kB = DR-71 baseline). Deliverable:
  activity write path (`parseActivityDraft` → `buildActivityRecord` → `StorageAdapter.write('activities')`),
  duplicate refusal (lowercase SHA-256 digest, else ±300 s **and** 5 % similarity, deterministic tie-break),
  store/browser-store wiring, and the phase's only dependency/manifest movement (DR-74). **Ratified
  clarifications/defaults:** extra export `parseActivityDraft`; `deriveLocalDate` rejects a bare UTC
  offset (`'+07:00'`) with `RangeError` (explicit IANA zone, DR-75 item 6 read strictly); draft
  `elapsedTimeS: null` → **absent** record field (shared schema `.optional()`, not nullable) — F03/F04
  must not invent a `null` spelling. **Rulings:** the DR-76 item 4 cap counts guard **files** (2 ≤ 6);
  the stale `tests/phase-02/f01-…/f01-workspace-manifest.test.mjs` pin stays stale to the one phase-end
  pass (`B-06-03`); parser-library bundle cost lands in the phase-end baseline re-pin. QA-owned fixes
  `B-06-01`/`B-06-02`; **F01 commit AUTHORIZED** (`B-06-04`, explicit paths only, never `git add -A`).
  No fresh clone / no full regression per feature (DR-76 item 5). Next: **developer builds F02** (pure
  FIT/GPX/TCX parsers, 10 MB cap, typed `ImportError`, laps or 1 km splits) with QA authoring
  `tests/phase-06/f02-*/**` in parallel.
- *(Superseded — Phase 06 start, `DR-74` / `DR-75` / `DR-76`; kept as history.)* **Phase 06 `in_progress`,
  feature F01, rework loop 0, not blocked.** Branch `phase-06-activity-import`, created from `integration` after
  `docs/reports/phase-05/OWNER_APPROVED.md` (2026-12-22: "Approved. Apply faster execution rules to
  Phase 6: per-agent active-time logging, capped QA suites, one guard re-pin pass per phase, focused
  tests."; authorized next phase 06). Artifacts: `docs/reports/phase-06/plan.md`,
  `docs/reports/phase-06/state.md` (**current feature F01**), four cards
  `features/F01-activity-write-path-and-duplicates.md`, `F02-fit-gpx-tcx-parsers.md`,
  `F03-worker-upload-preview-save.md`, `F04-manual-entry-matching-and-backfill.md`; records **DR-74**
  (deps: `fit-file-parser` + `fast-xml-parser` runtime in `apps/web`, `@coach/shared` +
  `@coach/storage` `workspace:*` links, `packages/storage` one additive `exports` key, lockfile once in
  F01, pure parse modules + thin worker adapter + injected `ImportServices` so no Worker/IndexedDB in
  unit tests, no `fake-indexeddb` in `apps/web`; stop-and-report if a library fails in a worker build),
  **DR-75** (defaults: duplicate `±300 s` **and** `5 %`; `< 30 %` → not done/partial; same-day matched
  activities sum; strength sessions always `pending`; session status derived on read, never stored;
  backfill has no lower bound and rejects start times > 5 min in the future; `localDate` uses
  `settings.timezone` else the runtime zone; device laps else 1 km auto-splits else `[]`; cadence in spm
  with no bike doubling; rounding + `movingTimeS` fallback; UI on the existing `/plan` route with no new
  nav entry/`<a>`; bounded `ImportError` surface), **DR-76** (test layout `tests/phase-06/**` with a
  QA-owned vitest config + `tests/fixtures/phase-06/**` synthetic fixtures; per-feature caps ≤50 Vitest /
  ≤15 node guards, no mutation, no cross-TZ matrix, no per-feature fresh clone; pre-authorized exact QA
  re-pins on `tests/f01/lib.mjs`, `tests/f01/workspace-contract.test.mjs`,
  `tests/f04/dependency-contract.test.mjs`, `tests/phase-02/f01-…/f01-workspace-manifest.test.mjs` and
  the dev-owned `apps/web/src/source-scan.test.ts` / `apps/web/src/routes/pages.test.tsx`; **one** guard
  re-pin pass after F04, then one full regression and one fresh clone). Scope: activity write path +
  duplicate detection + dependency foundation → pure FIT/GPX/TCX parsers (10 MB cap, 1 % distance/time
  acceptance, typed errors, laps or 1 km splits, DOCTYPE/ENTITY refused, fuzz-safe) → Worker boundary +
  upload/preview/save UI at 375 px/offline → manual entry + same-local-date matching (done ≥70 %,
  partial 30–70 %, missed on open) + backfill. Explicitly out: **Strava** (Phase 15), any
  `packages/shared/**` or `packages/storage/src/**` change, persisted session status, route/nav
  expansion, network/server data, Activity detail/charts (Phase 9). Open escalations: **none**.
  Next action: **developer builds F01** while QA authors `tests/phase-06/f01-*/**` in parallel; PM gates
  on the QA report. No code, test, config or git write by PM.
- *(Superseded — Phase 05 was owner-approved 2026-12-22; kept as history.)* **Phase 05 gate
  (2026-12-22 — `DR-73`): Phase 05 COMPLETE — `awaiting_owner`,
  STOPPED FOR OWNER REVIEW.** Branch `phase-05-local-database` at
  **`a959b4c8a0db3145455f4c31a8277da9336538e2`** (`phase-05: file export and validated import [F03]`;
  three commits `3f1a117` F01 · `cdef174` F02 · `a959b4c` F03; range **92 files, `+19 300/−148`**).
  Artifacts: `docs/reports/phase-05/phase-gate.md`, `phase-report.md`,
  `phase-regression-report.md`, `plan.md`, `state.md` (**`awaiting_owner`**),
  `features/F01…F03-*`; decision **DR-73** in `docs/reports/decisions.md`; **`OA-08`** + the Phase 05
  review section in `docs/reports/owner-actions.md`. **Feature gates 3/3 ACCEPT** (F01 `DR-70`, F02
  `DR-71`, F03 `DR-72` — **every one at rework loop 0/3**), **0 blocker / 0 major**; minors `B-05-01`
  (closed at F03, independent bite proof), `B-05-05` (owner Phase 09), `B-05-06` (QA-owned, not
  reproduced), `D-05-F03-02` fixed QA-only. **QA Phase 05 full regression PASS WITH NOTES, 0 product
  defects**, fresh clone outside the repo: clone clean before/after every command, commit leak check 0,
  install 0 (`Done in 536ms`), lint 0, format 0, `pnpm typecheck` **8** `Done`, `pnpm test` **69 files /
  2094 tests** ×4 `NODE_ENV`, `pnpm build` = **`DR-71` baseline unchanged** (348.71 kB │ gzip
  108.40 kB, precache 7 / 348.36 KiB), `test:e2e` 0, wrangler dry-run 0 (no deploy, no secret);
  `tests/f01`…`f07` **515/515** sequential zero `not ok` (f01 **78** with the exact flat **16**-file
  storage `src` set / **16**-name surface, f02 38, f03 76, f04 **whole 122/122**, f05 89, f06 56,
  f07 56); phase-02 node **269/269** + isolated Vitest **47 / 2372** (3 of 4 runs); phase-03 node
  **207/207** + isolated **44 / 742**; phase-04 isolated **48 / 1100** (2 of 3 runs); phase-05 isolated
  **29 / 553** ×3 + `node --test` **148/148** ×2; `packages/storage` **8 / 169**; **independent probe
  15/15 ×3**. **2 minor QA-owned runner flakes → backlog, not product defects:** `D-05-R-01` →
  **`B-05-08`** (phase-02 runner 5 s default timeout, slowest test 3 444 ms — the `B-05-03` class;
  QA-only headroom fix next) and `D-05-R-02` → **`B-05-09`** (phase-04 runner load flake, `tsc` +
  500-case grid arms, both green standalone 17/17 and 8/8). Nothing retried until green, no timeout
  raised, no assertion changed. **Backlog: `B-05-07` CLOSED** (F03 commit + the single phase-end clone
  discharged every commit/clone item); `B-05-01`/`B-05-02` remain closed and were re-verified;
  **open non-blocking:** `B-05-03`, `B-05-04` (watch item only, no owner action left), `B-05-05`
  (**Phase 09 Settings UI**), `B-05-06`, `B-05-08`, `B-05-09`. **`OA-08`** asks the owner to confirm or
  override **DR-65 … DR-73** (incl. escalation **`E-05-01`/`DR-68`** — hand-written fail-closed import
  validation instead of `zod` in `packages/storage`, recommended default **B**; every behavioural AC is
  mechanism-neutral), and to acknowledge `B-05-05` and the **time overrun**. **TIME: the 4 h active
  target was EXCEEDED — measured span `2026-12-21 19:15:45` → `2026-12-22 10:22:49` = 15 h 07 min wall
  clock**, recorded in the phase report and the time log; per-checkpoint active minutes were never
  instrumented, so no smaller active figure is claimed — **standing rule for Phase 06 onward: log
  active minutes per checkpoint.** **Next action: STOP — owner review of Phase 05** (owner gate
  **REQUIRED**); only the owner writes `docs/reports/phase-05/OWNER_APPROVED.md` (`Authorized next
  phase: 06`), after which the orchestrator merges `phase-05-local-database` into `integration`
  (**no milestone tag**; `m1-ready` only after the Phase 11 approval) and `/phase 6` becomes allowed.
  **No `OWNER_APPROVED.md` exists; nothing merged; no tag; no deploy or secret command; no code, test,
  config or git write by PM; no escalation open; not blocked.**
- *(Superseded by the phase gate above — kept as history:)* **F03 gate (2026-12-21 — `DR-72`): Phase 05 `in_progress` — ALL THREE features
  ACCEPT (F01, F02, F03, each at rework loop 0); ALL F03 criteria PASS; no feature left in the phase.**
  Branch `phase-05-local-database`. Gate:
  `docs/reports/phase-05/features/F03-file-export-import-gate.md`; state
  `docs/reports/phase-05/state.md` (current feature **none**, rework loop 0, not blocked);
  decision `DR-72` in `docs/reports/decisions.md`. QA verdict **PASS WITH NOTES**, **0 blocker /
  0 major / 2 minor** (both QA-owned, pre-existing), **AC-F03-1 … AC-F03-12 all PASS**; nothing
  waived or lowered; no rework round consumed. Accepted: `file-export.ts` (`ImportValidationError`,
  `canonicalExportJson`, `checksumOf`, `exportAll`, `importAll`) + `LocalAdapter.export`/`import`
  delegation with the F01 placeholder removed; export covers all fourteen collections with
  `schemaVersion` 2 + `sha256:` checksum over a recursively key-sorted canonical form
  (cross-checked against an independent node `createHash`); 52-arm fail-closed validation
  (field paths only, no payload leak, byte-identical data after every rejection); dry-run returns
  identical counters and writes nothing; one transaction, injected failure rolls back with the
  original error re-thrown by identity; round-trip `export → deleteDatabase → import → export`
  checksum-identical over 14 collections (tombstones, nested review payloads, hostile text);
  7 000-record volume boundary. `packages/storage/src` **16** files, runtime surface **16** names
  (measured). Measured (QA, reproduced): phase-05 runner **29 files / 553** ×2 (f03-only 10 / 152),
  phase-05 `node --test` surface **148/148** ×2 zero `not ok` (`f01-source-scan` **36**,
  `f02-source-scan` **49** — re-pinned), `packages/storage` **8 / 169**, root `pnpm test`
  **69 files / 2094 tests** (`NODE_ENV` unset + `production`; four-value matrix mandatory at the
  regression), `tests/f01` **78/78**, `tests/f03` 76/76, `tests/f04` **whole 122/122**, `tests/f06`
  56/56, `tests/f07` 56/56, phase-02 node **269/269** + isolated vitest **47 / 2372**, typecheck
  **8** `Done`, lint/format 0, e2e 0, build **348.71 kB** │ gzip **108.40 kB** = `DR-71` baseline
  (unchanged). Rulings: **`D-05-F03-01` → `B-05-06`** (F06 root-commands aggregate load flake,
  QA-owned, not a rework, not a commit blocker; binding terms — report as measured, a red that
  reproduces standalone or twice in a row is a real defect; any harness fix QA-only with
  before → after); **`D-05-F03-02` CLOSED** (five stale Phase-05 scan arms fixed QA-only under
  `DR-69 E`, every retired expectation replaced by an equal or stricter pin — nothing deleted or
  loosened); **`B-05-01` CLOSED** (independent bite proof: `write` restored → `TS2578`);
  **`REQ-F03-10`** read as one bullet per README block (AC-mandated); `crypto` `FORBIDDEN` entry
  replaced by a **stricter** dedicated arm (`DR-70` item 3 honoured); `B-05-03`/`B-05-04`/`B-05-05`
  stay open non-blocking (`B-05-04` now also exercised on the export path, watch item only);
  escalation **E-05-01**/`DR-68` recorded default (B) stands. **`B-05-07` — F03 uncommitted at gate
  time; commit AUTHORIZED** (`phase-05: file export and validated import [F03]`, **explicit paths
  only, never `git add -A`**; `pnpm-lock.yaml`, `packages/storage/package.json`/`tsconfig.json` stay
  out, `.vite/`/`.openidea/`/taste file stay out). **Next action: orchestrator commits F03, then QA
  runs the full Phase 05 regression + the single phase-end fresh `git clone` (`B-05-07` carries the
  expected numbers); PM then writes `phase-report.md` + `phase-gate.md` and the phase moves to
  `awaiting_owner`.** Owner gate still required — no `OWNER_APPROVED.md`, nothing merged, no
  milestone tag. No code, test or git write by PM; not blocked.
- *(Superseded by the F03 gate above — kept as history:)* **Current (2026-12-21 — Phase 05 F02 gate, `DR-71`): Phase 05 `in_progress`, F01 and F02 ACCEPT at
  rework loop 0 — ALL F02 criteria PASS; current feature now F03.** Branch `phase-05-local-database`.
  Gate: `docs/reports/phase-05/features/F02-review-tables-migrations-persist-gate.md`; state
  `docs/reports/phase-05/state.md` (**F03**, rework loop 0, not blocked); decision `DR-71` in
  `docs/reports/decisions.md`. QA verdict **PASS WITH NOTES**, **0 blocker / 0 major / 1 minor**
  (`D-05-F02-01`), **AC-F02-1 … AC-F02-12 all PASS**; nothing waived or lowered; no rework round
  consumed. Accepted: `COLLECTION_NAMES` 9 → **14** (DR-67 order, Phase-4 head byte-identical) +
  frozen `REVIEW_COLLECTION_NAMES`; `STORAGE_SCHEMA_VERSION` **2** with an explicit v1 store map, a
  v2 14-store map (all `'id, updatedAt, deletedAt'`) and registry `{2}` (data no-op, validated
  **before** registration — `RangeError` naming the key for `3`, `2.5`, `1`, zero descriptors);
  genuine raw-Dexie **v1 database** (9 stores, rows + tombstones in all nine) reopened to v2 with
  every row deep-equal, five new tables empty, upgrade exactly once, second open no-op, fresh DB at
  v2; review CRUD + round-trip in all five tables (nested payloads, 5 000-char note,
  `<script>`/control chars as data); `requestPersistentStorage` matrix (`true`→granted,
  `false`/`undefined`→denied, non-boolean never granted, absence/throw/rejection→unavailable,
  `this`-bound, never throws/logs/no network); one `role="status"` `<p>` with the byte-exact DR-67
  text on `'denied'` only, once per mount across re-renders. `packages/storage/src` = **14** files
  (unchanged), runtime surface **12** (measured). Measured (QA, reproduced): phase-05 runner
  **19 files / 399** (f02-only 10 / 230), `f02-source-scan` **47/47** ×2, `f02-persist-banner`
  **24/24** zero `not ok`, `packages/storage` **138/138**, `apps/web` **195/195**, root `pnpm test`
  **68 files / 2063 tests** ×4 `NODE_ENV`, `tests/f01` **58/58**, `tests/f03` **76/76**, `tests/f06`
  **56/56**, phase-02 node **268/268** + isolated vitest **47 / 2372**, typecheck **8** `Done`,
  lint/format 0, e2e 0, build **348.71 kB** │ gzip **108.40 kB** (**`DR-69 C` baseline re-pinned**,
  +0.57 kB for the helper + banner). **`D-05-F02-01` (minor: React StrictMode in a dev build runs
  the mount effect twice → 2 `persist()` calls; prod once, banner once, advisory/idempotent)
  BACKLOGGED as `B-05-05`, owner the Phase 09 Settings UI card** — not a rework, not a commit
  blocker; closure = a `useRef` mount guard + a dev-StrictMode bite proof, `DR-67` text and the
  Settings pins unchanged. **`G-05-02-01` (PM card omission) CLOSED on the spot**: QA's edit to
  `tests/phase-02/f01-…/f01-workspace-manifest.test.mjs` is scoping-only and stricter (exact
  `DEPENDENCY_FREE_PACKAGES`, exact `packageAllow.storage`, new exact storage lockfile-importer pin);
  the file joins the F02 commit and the F03 card's QA-owned line. **`B-05-02` CLOSED** (all four
  `NODE_ENV` values measured). Gate directive: F03 QA + the phase regression run the **whole**
  `tests/f04` suite (expected **122/122**), not only `dependency-contract.test.mjs` (9). **Commit
  authorized (`DR-69 D`): `phase-05: review tables, v1→v2 migration registry, persist helper [F02]`,
  explicit paths only, never `git add -A`; `pnpm-lock.yaml`, `packages/storage/package.json` and
  `tsconfig.json` stay out (no new dependency)**; QA fresh-clone re-check stays in the single
  phase-end clone. **Next action: developer builds F03** (`features/F03-file-export-import.md`:
  FileExport export/import with `sha256:` checksum, dry-run summary, corrupt-reject, round-trip
  equality; escalation **E-05-01**/`DR-68` recorded default (B) stands); QA authors
  `tests/phase-05/f03-file-export-import/**` in parallel. No code, test or git write by PM; no
  escalation open; not blocked.
- *(Superseded by the F02 gate above — kept as history:)* **Current (2026-12-21 — Phase 05 F01 gate, `DR-70`): Phase 05 `in_progress`, F01 ACCEPT at rework
  loop 0 — ALL F01 criteria PASS; current feature now F02.** Branch `phase-05-local-database`.
  Gate: `docs/reports/phase-05/features/F01-dexie-local-adapter-gate.md`; state
  `docs/reports/phase-05/state.md` (**F02**, rework loop 0, not blocked); decision `DR-70` in
  `docs/reports/decisions.md`. QA verdict **PASS WITH NOTES**, **0 blocker / 0 major / 1 minor**
  (`D-05-F01-01`), **AC-F01-1 … AC-F01-15 all PASS**; nothing waived, nothing lowered, no rework
  round consumed. Accepted: `packages/storage/src/{schema,migrations,local-adapter,index}{,.test}.ts`
  (`STORAGE_DB_NAME` `'coach-app'`, `STORAGE_SCHEMA_VERSION` `1`, nine-store v1 map + idempotent
  `applySchema`, frozen empty `STORAGE_MIGRATIONS`, `LocalAdapter`/`createLocalAdapter` with injected
  `now`/`IDBFactory`, upsert + envelope/query fail-closed `RangeError`s naming the field path only,
  inclusive `updatedSince`, `includeDeleted` default `false`, soft delete `deletedAt === updatedAt`,
  per-commit `onChange`, isolated throwing listeners, `close()`/`deleteDatabase()`, `export`/`import`
  as the exact `STORAGE_FILE_EXPORT_PENDING` placeholder), three barrel lines
  (`src` **8 → 14** files, runtime surface **3 → 11**), `package.json` = exactly `dexie` ^4.4.7 +
  `fake-indexeddb` ^6.2.9 (resolved 4.4.7 / 6.2.9), `tsconfig` `lib: ['ES2022','DOM']`,
  `pnpm-lock.yaml`. Measured (QA, independently reproduced): F01 QA suite **9 files / 169 tests**;
  QA source scan **35/35** zero `not ok`; `tests/f01` **78/78**, `tests/f04` **122/122**; phase-02
  `node --test` **35/35** zero `not ok` + isolated vitest **47 files / 2372 tests ×3**;
  `packages/storage` **113/113**; root `pnpm test` **67 files / 2013 tests** under `NODE_ENV` unset
  and `production`; `pnpm typecheck` **8** `Done`; lint/format 0; build = pinned baseline
  (`348.14 kB` JS │ gzip `108.18 kB`); `test:e2e` 0; `install --frozen-lockfile` up to date;
  clean-copy guard **13/13**. Five pre-authorized `DR-69 B`/`DR-69 E` QA guard adaptations confirmed
  in writing (additive, exact, stricter; `FORBIDDEN` lists byte-identical; bite controls kept; the
  phase-02 dynamic-import arm narrowed because its old regex matched the contract-mandated
  `async import(blob)` — no conforming adapter could pass). **`D-05-F01-01` (minor, dev-owned vacuous
  `@ts-expect-error` at `index.test.ts:95`) BACKLOGGED as `B-05-01` with owner F03**, whose card
  already edits those F01 pins; AC-F01-1's substance is proven independently (complete
  `implements StorageAdapter` class → 0 diagnostics; same class minus `write` → `TS2420`/`TS2741`,
  exit 2), and closure requires a bite proof (restoring `write` → tsc exit 0). **Commit authorized
  (`DR-69 D`): `phase-05: Dexie schema and local adapter over the nine base collections [F01]`,
  explicit paths only, never `git add -A`, `pnpm-lock.yaml` in this commit only**, QA fresh-clone
  re-check folded into the single phase-end clone. **Opened non-blocking: `B-05-02`** (root
  `pnpm test` measured in only 2 of the 4 `DR-69 C` `NODE_ENV` values — `development`/`test`
  **unmeasured, not waived**, due F02 QA + mandatory at the phase regression), **`B-05-03`**
  (phase-02 default 5 s runner timeout under heavy load; isolated 2372/2372 ×3; `DR-35 C`
  isolated-runner rule stays), **`B-05-04`** (`LocalAdapter` reads via Dexie `db.backendDB()` + raw
  `getAll()` because an injected `IDBFactory` cannot supply `IDBKeyRange` — accepted watch item for
  F02/F03). **Next action: developer builds F02** (`features/F02-review-tables-migrations-persist.md`:
  five review tables + v1→v2 migration registry + `requestPersistentStorage` + Settings banner); QA
  authors `tests/phase-05/f02-review-tables-migrations-persist/**` in parallel. No code, test or git
  write by PM; no escalation open; not blocked.
- *(Superseded by the F01 gate above — kept as history:)* **Current (2026-12-21 — Phase 05 start, `DR-65` … `DR-69`): Phase 05 `in_progress` — local database
  (`Dexie LocalAdapter` + review tables + FileExport + persist).** Branch `phase-05-local-database`
  (from `integration` after the Phase 04 owner approval, `docs/reports/phase-04/OWNER_APPROVED.md`,
  2026-12-21, "Authorized next phase: 05", **4-hour active-time target**). Artifacts:
  `docs/reports/phase-05/plan.md`, `state.md` (**current feature F01**, rework loop 0, not blocked),
  `features/F01-dexie-local-adapter.md`, `features/F02-review-tables-migrations-persist.md`,
  `features/F03-file-export-import.md`; time log `docs/reports/phase-05/time-log.md`.
  Feature order **F01 → F02 → F03**, one at a time, QA authoring each acceptance suite **in parallel**.
  F01: Dexie schema (v1 = nine base stores) + `LocalAdapter` (read/write/list filters/soft-delete/
  `onChange`, fake-indexeddb) with `export`/`import` as explicit `STORAGE_FILE_EXPORT_PENDING`
  placeholders. F02: five review tables (`runReviews`, `strengthReviews`, `followUps`,
  `weeklyReviews`, `drafts`), `STORAGE_SCHEMA_VERSION` 1 → 2 through an ordered migration registry with
  a real v1→v2 upgrade test, `requestPersistentStorage` + one minimal `role="status"` Settings banner
  on `'denied'`. F03: FileExport — export all 14 collections with `schemaVersion` + `sha256:` checksum,
  validated import with dry-run summary, corrupt/mismatched reject with **no** data change,
  export→empty→import equality.
  Dependencies (`DR-65`): **`dexie` runtime + `fake-indexeddb` dev in `packages/storage` only**; no
  `@coach/shared` link, no `zod` there, no other dependency; `packages/storage/tsconfig.json` gains
  exactly `"lib": ["ES2022","DOM"]`. Guard extensions pre-authorized QA-only and exact (`DR-69`):
  `tests/f01/workspace-contract.test.mjs` (storage `src` **8 → 14 → 14 → 16**, import allowlist,
  manifest dependency arm, barrel, tsconfig), `tests/f04/dependency-contract.test.mjs` (storage
  importer = exactly `{dexie, fake-indexeddb}`), `tests/phase-02/f10-…/**`, `tests/f03/**`/`tests/f06/**`
  (Settings pins only), `apps/web/src/source-scan.test.ts` (`DR-10` form for `navigator.storage`).
  **Escalation E-05-01 (`DR-68`, non-blocking, recorded default):** import-file validation uses
  hand-written fail-closed guards with field-path-only issues instead of adding `zod` to
  `packages/storage`; every F03 acceptance criterion is mechanism-neutral, so an owner override changes
  internals only. Next action: developer builds **F01**; PM gates on the QA test report.
- **Phase 04 record (superseded — approved by the owner 2026-12-21, "Authorized next phase: 05"):
  Phase 04 COMPLETE and (then) `awaiting_owner` —
  STOPPED FOR OWNER REVIEW.** Branch `phase-04-planner` at
  `e0862d4bfb42b5a3acda3735f6d096601bd38c46` (`phase-04: README Phase 4 refresh [F07]`; seven Phase 04
  commits `c8931d9` F01 · `5ddd74f` F02 · `8fdb9b8` F03 · `88e660d` F04 · `cef4551` F05 · `bbdb127` F06
  · `e0862d4` F07; range `f5de866..e0862d4` = **123 files, +38 749/−77**). Artifacts:
  `docs/reports/phase-04/phase-gate.md`, `phase-report.md`, `phase-regression-report.md`, `plan.md`,
  `state.md` (**`awaiting_owner`**), `features/F01…F07-*.md`; decision **DR-64** in
  `docs/reports/decisions.md`; **`OA-07`** + the Phase 04 review section in
  `docs/reports/owner-actions.md`.
  **Feature gates: 7/7 ACCEPT** (F01, F02, F05, F06, F07 at rework loop 0; **F03 and F04 at rework loop
  1**, both rounds closed) with **0 blocker / 0 major / 0 minor open** — nothing waived, nothing
  backlogged in place of a fix, no acceptance criterion, tolerance, threshold, guardrail or test
  weakened anywhere in the phase.
  **QA Phase 04 full regression: PASS, 0 defects**, clean clone at `e0862d4`: clone
  `git status --porcelain` 0 lines before and after every command; `pnpm install --frozen-lockfile` 0;
  `pnpm lint` 0; `pnpm format:check` 0; `pnpm typecheck` **8** `Done`; `pnpm test` **64 files / 1951
  tests** ×4 `NODE_ENV` (planner **9 / 466**); `pnpm build` = pinned baseline (0.57 kB HTML / 7.22 kB
  CSS / 348.14 kB JS gzip 108.18 kB / precache 7 entries 347.71 KiB); `pnpm test:e2e` 0;
  `wrangler deploy --dry-run` 0 (**no deploy, no secret command**); `tests/f01` **78/78** (exact flat
  **17**-file planner `src`, **9**-name surface), f02 38/38, f03 76/76, f04 **121/121**, f05 **89/89**,
  f06 56/56, f07 56/56 → Phase 01 **514/514** sequential (`--test-concurrency=1`), zero `not ok`;
  Phase 02 `node --test` **265/265** zero `not ok` (adapted F11 **19/19**) + isolated Vitest **47 /
  2371**; Phase 03 `node --test` **71 suites / 207 tests** zero `not ok` + isolated Vitest **44 / 742**;
  **isolated Phase 04 runner 48 files / 1100 tests in 3 of 3 runs**; plus **43 independent
  spec-derived probe assertions ×3**, stable across `NODE_ENV` × `TZ` (owner plan **30 weeks**
  `2026-11-23` → `2027-06-14`, recovery **4/8/12/16/20/24**, taper long runs **14 / 10 / 6** km,
  `plannedKm` **18 / 14 / 10**, owner `{plan, warnings}` byte-identical to the 75 222 B snapshot,
  `rebaselinePlan` freezing the 10 past weeks and re-pricing the 20 future ones).
  **Regression notes N-R-01 … N-R-10 ruled, none a defect:** **N-R-01** `D-04-F06-1`/`B-04-19` and
  `D-04-F03-2`/`B-04-08` **did not reproduce** (1100/1100 ×3; standalone `f01` 57/57), so the QA-only
  load-headroom fix — authorized only if an arm reproduces — **was not applied**: timeouts,
  assertions and bite controls byte-unchanged, no `skip`, no retry, nothing serialized, both items stay
  open non-blocking; **N-R-02** `B-04-04` measured **57/57** where its closure asked 56/56 (QA's own
  DR-55 additions — met and exceeded, recorded as measured); **N-R-03** `rebaselinePlan` re-paces every
  future week from `trainingPaces(newVdot)` with **no reconstructed goal blend** (DR-50 A9), so a
  *faster* rebaseline can make late-plan **easy** paces numerically slower where the plan had blended
  toward the goal (measured taper-week `easy_slow` 475 → **498** s/km at `newVdot 32`) — the recorded
  contract, **flagged for owner review** in `OA-07`; **N-R-04** at `newVdot 32` `changedWeeks` lists 29
  of 30 because one week's blended pace coincides exactly with `trainingPaces(32).easySlow` (still
  re-paced; at `newVdot 40` all 30) — a value coincidence, not a frozen-week defect; **N-R-05** the
  delivery-shape observations stand as recorded; **N-R-06** only the expected non-fatal pnpm notice +
  8 `Done` lines; **N-R-07** the Phase 02 property suites did not time out isolated; **N-R-08**
  `pnpm test:e2e` is the honest Phase 9 placeholder and no 375 px / offline check applies (no UI);
  **N-R-09** `?? .openidea/` and the modified `.commandcode/taste/taste.md` are pre-existing, in no
  Phase 04 commit and absent from the clone; **N-R-10** probe fingerprints recorded (`inputHash` of the
  owner plan `fnv1a32:3fa935e1`).
  **Backlog: CLOSED on the single clone at `e0862d4` — `B-04-01`, `B-04-02`, `B-04-03`, `B-04-04`,
  `B-04-07`, `B-04-10`, `B-04-17`, `B-04-18`, `B-04-21`** (one clone discharged all nine commit +
  fresh-clone re-checks); `B-03-01` closed at the F07 gate. **Open, non-blocking:** `B-04-05`,
  `B-04-06`, `B-04-08`, `B-04-09` (Phase 8 R01), `B-04-11`, `B-04-12`, `B-04-13`, `B-04-14`, `B-04-15`,
  `B-04-16`, `B-04-19`, `B-04-20` + carried Phase 01/02/03 items. **Discharged, not defects:**
  `B-02-10`, `B-03-11` (F04); `B-02-08`'s Phase 4 half stays CLOSED (its Phase 8 half belongs to the
  Phase 8 rule-engine / diff-undo UI card).
  **Next action: STOP — owner review of Phase 04** (`phase-gate.md`, `phase-report.md`,
  `phase-regression-report.md`, **`OA-07`**). The owner either writes
  `docs/reports/phase-04/OWNER_APPROVED.md` (`Authorized next phase: 05`; the orchestrator then merges
  `phase-04-planner` into `integration`, **no milestone tag** — `m1-ready` is only eligible after the
  Phase 11 owner approval) or records notes in `docs/reports/owner-feedback.md` (the phase stays on the
  branch; PM opens a rework loop). **No `OWNER_APPROVED.md` exists; nothing is merged; no tag; no
  deploy or secret command; no code, test, config or git write by PM; no escalation open.**
- *(Superseded by the Phase 04 gate above — kept as history:)* **F07 gate (`DR-63`, 2026-12-17): Phase
  04 `in_progress`; F07 ACCEPT at rework loop 0 —
  ALL SEVEN Phase 04 FEATURES ACCEPT; no feature in progress.** Branch `phase-04-planner`. Gate:
  `docs/reports/phase-04/features/F07-readme-phase4-refresh-gate.md` §1-§8; state
  `docs/reports/phase-04/state.md` (§"F07 gate record", §"F07 commit and the one-clone group",
  §"Phase 04 regression (next)"); decision **DR-63** in `docs/reports/decisions.md`.
  **F07 ACCEPT — QA `PASS WITH NOTES`, 0 blocker / 0 major / 0 minor, AC-F07-1 … AC-F07-8 PASS, no
  rework round consumed (loop 0/3).** Accepted: `README.md` only (`git diff --numstat` `30 9`,
  **7 hunks**) inside the three permitted regions — the opening summary (names `packages/fitness`,
  `packages/planner` and `templates/`, states the **derived** placeholder count **2**, drops the stale
  "four placeholder packages" / "no training logic ships yet" claims, keeps the plain
  no-UI/local-database/import/rule-engine/AI sentence), the `## Workspace layout` block (four real
  packages described, one `templates/` entry = directory line + file line naming both
  `marathon-2day-v1` files, `coach-engine/` and `agent/` byte-identical) and `## What exists after
  Phase 4 — and what does not exist yet` (four real / two placeholder, fitness + planner bullets,
  training bullet reduced to `Phases 5–11`). No code, script, config, manifest, lockfile or
  `templates/**` change; the developer edited no `tests/**` file.
  **The Phase 02 F11 adaptation is confirmed in writing as authorized QA-only, scoping-only and
  stricter** (PM read the file, not the report): the three validators (`checkSummary`, `checkLayout`,
  `checkWhatExists`) re-pinned to the **derived** inventory (`packageInventory()` from
  `packages/*/src/index.ts` containing `PACKAGE_NAME`, with `>= 6` manifests and "not every package"
  guards; `statesCount()` accepts a digit or the English word but pins the derived number), the exact
  remaining-line `deepEqual` plus `current.length === base.length + templateLines.length` **and**
  `templateLines.length === 2`, the derived later range (`< 5` rejected), the required still-missing
  list and the **non-empty** does-not-exist block, with every Phase 1 bullet verbatim, the five other
  validators and seven helpers byte-identical, all 12 negative controls kept (9 byte-identical; NC-5 /
  NC-7 / NC-12 re-pointed only where the anchor literal is the stale claim the refresh legitimately
  removes, each re-pinning the new positive fact), the fixture `f11-phase1-baseline.md` and
  `tests/f07/**` untouched, **DR-55 (1)-(5)** satisfied.
  **PM-read evidence:** `README.md` in full; `packages/planner/src` = exactly **17** `*.ts`;
  `index.ts` value exports = **9** names (`PLANNER_LIMITS`, `diffPlans`, `evaluateExpression`,
  `parseExpression`, `generatePlan`, `parsePaceToken`, `TemplateValidationError`, `parseTemplate`,
  `rebaselinePlan`) — every capability the README claims is a real export, nothing overstated.
  **Measured (QA, independently reproduced):** F07 QA suite **15/15**; `tests/f07` **56/56**
  byte-untouched; adapted F11 **19/19 ×3** zero `not ok` (red-first 12 pass / 7 fail, exactly the seven
  the dev disclosed); `tests/phase-02` **265/265** zero `not ok`; install/lint/format 0; `pnpm
  typecheck` **8** `Done`; `pnpm test` **64 files / 1951 tests** ×4 `NODE_ENV` (planner **9 / 466**);
  build = pinned baseline; `pnpm test:e2e` 0; `tests/f01` **78/78**, `f02` 38/38, `f03` 76/76, `f04`
  **121/121**, `f05` 89/89, `f06` 56/56, `f07` 56/56 (**514/514** sequential, zero `not ok`); isolated
  Phase 02 **47 / 2371**; isolated Phase 03 **44 / 742** + `node --test` **71 suites / 207 tests**;
  isolated phase-04 runner **48 files / 1100 tests** — **3 of 6** passes `1100/1100`, **3 of 6**
  `1099/1100` (`D-04-F06-1` only). Bite evidence: the Phase 1 fixture still fails all three adapted
  validators (25 / 22 / 17 problems), 9 QA mutants + the third-placeholder boundary + the
  empty-does-not-exist mutant each fire, and the new F07 suite's 5 README mutants each fail 1-2 arms.
  **Notes ruled:** **N-01** AC-F07-7's predicted `tests/phase-02` denominator **264 → 265** as measured
  (criterion is "zero `not ok`"; card corrected in its Amendment Log, no defect); **N-02**
  **`D-04-F06-1` (`B-04-19`) DEFERRED to the phase regression policy** — reproduced in 3 of 6 isolated
  runs, pre-existing QA-owned F01 arm, byte-unchanged by F07, real assertion + bite control kept, no
  `skip`/`todo`/retry, red reported in both forms, QA-only load-headroom fix authorized at the phase
  regression if it recurs; **N-03** the dev's Known Gaps reproduced exactly (the developer correctly
  stopped instead of editing `tests/**`); **N-04** the word/digit count wording accepted (the guard
  pins the **derived** number either way; the third-placeholder boundary is proved); **N-05**
  `templates/` is **two** layout lines — inside the authorized scope, positively pinned as exactly two
  lines, card clarified (no AC change).
  **`B-03-01` CLOSED** (the README refresh landed; both suites green with zero `not ok`).
  **`B-04-21` — F07 commit + fresh-clone re-check AUTHORIZED:** `phase-04: README Phase 4 refresh
  [F07]`, **explicit paths only, never `git add -A`** (`README.md`, the adapted
  `tests/phase-02/f11-readme-phase2-refresh/f11-readme-phase2.test.mjs`, the new
  `tests/phase-04/f07-readme-phase4-refresh/f07-readme-phase4.test.ts`, the F07 reports, the PM doc
  updates; `apps/web/.vite/`, `.openidea/` and the pre-existing `.commandcode/taste/taste.md`
  modification stay out); that **one clone closes `B-04-01`, `B-04-02` (clone half), `B-04-03`,
  `B-04-04` (clone half), `B-04-07`, `B-04-10`, `B-04-17`, `B-04-18` and `B-04-21`**, with the
  **F07-era** numbers superseding the F06-era ones (`pnpm test` **64 / 1951**, planner **9 / 466**,
  `tests/f01` **78/78** at the exact flat **17**-file `src` / **9**-name surface, Phase 01 **514/514**
  sequential, `tests/phase-02` **265/265**, isolated phase-04 runner **48 / 1100** ×3).
  **Next action (in order): (1) orchestrator commits F07; (2) QA fresh-clone re-check (closes the
  one-clone group); (3) QA Phase 04 full regression** (Phases 01-04, phase-04 runner **isolated**,
  phase-02 Vitest isolated, build-bearing suites sequential, zero `not ok` lines);
  **(4) PM writes `phase-report.md` + `phase-gate.md`, sets `state.md` to `awaiting_owner` and updates
  `status.md` / `backlog.md` / `memory-bank/**`; (5) STOP for owner review** — only the owner writes
  `OWNER_APPROVED.md`; **no milestone tag** (`m1-ready` only after Phase 11 owner approval).
  **Open, non-blocking:** `B-04-05`, `B-04-06`, `B-04-08`, `B-04-09`, `B-04-11`, `B-04-12`, `B-04-13`,
  `B-04-14`, `B-04-15`, `B-04-16`, **`B-04-19`**, `B-04-20`. **Discharged:** `B-02-10`, `B-03-11`
  (F04); `B-02-08` Phase 4 half stays CLOSED. **No escalation open; no code, test, config or git write
  by PM; no `OWNER_APPROVED.md` for Phase 04, nothing merged, no tag.**
- *(Superseded by the F07 ACCEPT above — kept as history:)* **F06 gate (`DR-62`): Phase 04 `in_progress`; F06 ACCEPT at rework loop 0;
  current feature **F07 — `README.md` Phase 4 refresh (`B-03-01`) — pending dev, the LAST Phase 04
  feature.** Branch `phase-04-planner`. F06 gate:
  `docs/reports/phase-04/features/F06-diff-and-rebaseline-gate.md` §1-§8; state
  `docs/reports/phase-04/state.md` (§"F06 gate record", §"F06 commit and the one-clone group"); decision
  **DR-62** in `docs/reports/decisions.md`.
  **F06 ACCEPT — QA `PASS WITH NOTES`, 0 blocker / 0 major / 1 minor (`D-04-F06-1`, QA-owned
  **pre-existing** F01 arm, not F06 code → `B-04-19`), AC-F06-1 … AC-F06-10 PASS, no rework round
  consumed (loop 0/3).** Accepted: `packages/planner/src/diff.ts` (**397** lines — `diffPlans` +
  `SessionDiff`/`WeekDiff`/`PlanDiff`; weeks ascending by `weekNo`, sessions by `(day, slot, id)`,
  `changedFields` in the REQ-F06-2 order, `before`/`after` rebuilt field by field as deep copies) and
  `rebaseline.ts` (**288** lines — `rebaselinePlan(plan, newVdot, now)`: `week.startDate <= now` passes
  through untouched, every future week re-priced from `trainingPaces(newVdot)` + the label's own `±N s`
  offset for the six VDOT tokens only, `version + 1`, `updatedAt = ${now}T00:00:00.000Z`, every other
  envelope field verbatim, `planSchema.parse`, then `diff = diffPlans(plan, newPlan)`), one colocated
  test per module (**27** + **66**), the additive barrel lines and `index.test.ts` names. `src`
  **13 → 17**, runtime surface **7 → 9** (DR-51 B / DR-52 G); **`generate-plan.ts` untouched** — REQ-F06-7's
  label form was already delivered — so **`generatePlan` is output-neutral** and the QA-owned F05
  snapshot was **not** regenerated (`f05-owner-snapshot` **22/22**); no `tests/**` edit by the developer.
  **PM-read evidence (not report-only):** `src` = exactly **17** `*.ts`; `index.ts` value exports = **9**
  names (`PLANNER_LIMITS`, `diffPlans`, `evaluateExpression`, `parseExpression`, `generatePlan`,
  `parsePaceToken`, `TemplateValidationError`, `parseTemplate`, `rebaselinePlan`) with the three F06
  types type-only; no `new Date`/`Date.now`/`Math.random`/`console.`/`node:`/`process.` in the two new
  modules; `rebaseline.ts` imports only `@coach/fitness`, `@coach/shared`, `./diff`, `./pace-token`;
  `generate-plan.ts:1118/1123` `resolveTargets` → `const label = segment.pace;` (`:1498` the
  `goal`/`current_race` test branch); `tests/f01/workspace-contract.test.mjs:526` `src contains exactly
  the seventeen F06 files`; `f01-package-and-purity.test.ts:34` `SRC_FILES` = **17** (comment `:28-33`
  states the DR-55 (1) form); `f06-barrel.test.ts:21-36` exact 9-name array + `toHaveLength(9)`; the F05
  snapshot present and unmoved.
  **Safety evidence:** three delivered-code mutants killed by the QA suite — **M1** `<=` → `<` on the
  frozen-week rule (**7** failed / 149 passed), **M2** the version bump dropped (**6** / 150), **M3** the
  label offset dropped (**4** / 152) — restored copy **156/156**; the frozen-past contract proven at the
  mid-plan, week-start, ±1-day, all-future and all-past boundaries **and on the real owner plan**
  (**17 of 30** weeks byte-identical, `changedWeeks` exactly `18…30`, in-progress week 17 frozen); only
  paces move and `goal`/`current_race` stay byte-equal.
  **Measured (QA, independently reproduced):** F06 suite **8 files / 156 tests ×3 isolated, zero
  flakes**; isolated phase-04 runner **47 files / 1085 tests** — **20/22** runs `1085/1085`, **2/22**
  `1084/1085` (only `D-04-F06-1`), that file isolated **17/17 ×3**; `pnpm test` **64 files / 1951
  tests** ×4 `NODE_ENV` (planner **9 / 466**); `tests/f01` **78/78**, `tests/f04` **121/121**,
  `tests/f05` **89/89**, `tests/f06` 56/56, `tests/f07` 56/56; `tests/phase-02` **265/265** zero
  `not ok` + isolated **47 / 2371** (one concurrent run `2369/2371` = the `B-02-22` load class);
  isolated Phase 03 **44 / 742** + `node --test` **71 suites / 207 tests** zero `not ok`;
  install/lint/format 0; `pnpm typecheck` **8** `Done`; build = pinned baseline.
  **`DR-55` (1)-(5) confirmed for all twelve** extended QA files (planner `src` **13 → 17**,
  `PRODUCTION_MODULES` **6 → 8**, `COLOCATED_TEST_FILES` **7 → 9**, `ALLOWED_PRODUCTION_PATHS` **+4** in
  `f02-`/`f03-scope-boundary`, surface **7 → 9** in the four barrel suites, `f05-scope-seam` **13 → 17**;
  nothing deleted/skipped/focused/lowered; both new names in every exact barrel array — `f05` correctly
  carries none; every bite control still biting, `f01-guard-bite` 8/8, `f05-scope-seam` 19/19,
  `f01-package-and-purity` 17/17; per-assertion before → after reported). `G-04-F02-01` /
  `G-04-F03-01` stay CLOSED; no new guard-scope omission (`G-04-F06-01` not needed).
  **`D-04-F06-1` — BACKLOGGED as `B-04-19`, not stabilized now:** the F01
  `typechecks a virtual planner module … (strict)` arm (`f01-package-and-purity.test.ts:519-543`,
  `ts.createProgram` + `getPreEmitDiagnostics`) is QA-owned, pre-existing since F01 and **byte-unchanged**
  by this pass; **2 of 22** exhaustive-isolated full-runner invocations red (`1084/1085`), green isolated
  **17/17 ×3** and in the 19 runs that followed, no AC depends on it, and a blind
  timeout/serialization/retry fix inside a feature pass would breach DR-55 C(2) / the F03 gate §4 /
  DR-57 D policy. Policy until closed: strict assertion + bite control kept, no `skip`/`todo`/`only`, no
  retry-to-green; every runner claim reported in **both** forms; the **phase regression runs the
  phase-04 runner isolated** and may apply a **QA-only load-headroom fix to that one arm** there if it
  reproduces (assertion kept, before → after reported).
  **Notes ruled:** **N-01** the `[1, 3600]` guard is reachable from below (`rep-600s` at VDOT 85) with
  only its upper bound unreachable → confirmed, guard kept, no clamp, dev Assumption 6 narrowed;
  **N-02** an **empty** label is rejected by `planSchema` first (message names `plan`) → accepted,
  fail-closed either way, validation order `plan → newVdot → now` recorded as the contract, AC-F06-7's
  "naming the label" arm proven with a non-empty unknown label + hostile payloads (no HTML echo, no
  execution); **N-03** session ordering is string-lexicographic `(day, slot, id)` → the literal
  REQ-F06-2 contract, forward note **`B-04-20`**; **N-04** `diffPlans` guards the shape only, the deep
  parse lives in `rebaselinePlan` → accepted; **N-05** output-neutral, snapshot untouched, no before →
  after owed; **N-06** QA cannot reproduce the dev's pre-pass red baseline (pins already applied) →
  accepted. **Dev assumptions 1-10 confirmed, none a card change** — incl. `changedFields:
  readonly string[]` per the printed Interface Contract (the narrower union is **not** required), the
  whole-week add/remove `changedFields: []` + `startDate` from the present side **recorded as the PM
  default**, and the `version` safe-integer `RangeError` as **REQ-F06-9's own clause inside the planner**
  (not a schema ceiling → **`B-02-10` stays discharged**).
  **`B-04-18` — F06 commit + fresh-clone re-check AUTHORIZED:** `phase-04: diff and rebaseline [F06]`,
  **explicit paths only, never `git add -A`** (path list in gate §7 and `state.md`); F06 is uncommitted
  (QA "clean clone: no", HEAD `cef4551`). **One clone at that HEAD closes `B-04-01`, `B-04-02` (clone
  half), `B-04-03`, `B-04-04` (clone half), `B-04-07`, `B-04-10`, `B-04-17` and `B-04-18`**, and the
  **F06-era** numbers (`pnpm test` **64 / 1951**, planner **9 / 466**, `tests/f01` **78/78** with the
  exact flat **17**-file `src` and surface **9**, isolated phase-04 runner **47 / 1085** ×3)
  **supersede** the F05-era per-feature expectations.
  **Open, non-blocking:** `B-04-05`, `B-04-06`, `B-04-08`, `B-04-09`, `B-04-11`, `B-04-12`, `B-04-13`,
  `B-04-14`, `B-04-15`, `B-04-16`, **`B-04-19`**, **`B-04-20`**. **Discharged:** `B-02-10`, `B-03-11`
  (F04; `B-02-10` reconfirmed at F06); `B-02-08` Phase 4 half stays CLOSED. **Next action: PM re-reads
  `features/F07-readme-phase4-refresh.md` against the F06-delivered surface → developer edits
  `README.md` only (naming the three Phase 02 F11 README assertions for a QA-only scoping adaptation
  with positive pinning + the 17-file / 9-name planner surface) → QA verifies → PM gate → Phase 04
  completion (QA full regression, `phase-report.md`, `phase-gate.md`, `awaiting_owner`).** **No
  escalation open; no code, test, config or git write by PM; no `OWNER_APPROVED.md` for Phase 04,
  nothing merged, no tag (`m1-ready` only after Phase 11).**
- *(Superseded by the F06 ACCEPT above — kept as history:)* **F05 gate (`DR-61`): Phase 04 `in_progress`; F05 ACCEPT at rework loop 0;
  current feature **F06 — `diffPlans` + `rebaselinePlan` — pending dev.** Branch `phase-04-planner`.
  F05 gate: `docs/reports/phase-04/features/F05-builtin-marathon-template-gate.md` §1-§7; state
  `docs/reports/phase-04/state.md` (§"F05 gate record", §"F05 commit and the one-clone group"); decision
  **DR-61** in `docs/reports/decisions.md`.
  **F05 ACCEPT — QA `PASS WITH NOTES`, 0 blocker / 0 major / 0 minor, AC-F05-1 … AC-F05-9 PASS, no
  defect in the delivery** (its only defect was the card's own, corrected **before** any QA round by
  `DR-60 B`, so F05's loop stayed **0**). Accepted: `templates/marathon-2day-v1.json` (**4 573 B**, §4.1
  header verbatim + **13** sessions; taper longs `l-taper-16/20/24` → resolved **14 / 10 / 6** km,
  `plannedKm` **18 / 14 / 10**, week 30 Sunday **6 km** on `2027-06-20`), `templates/marathon-2day-v1.csv`
  (**896 B**, header + **13** rows, LF, comma-free cells, three `taper` long rows in rotation order),
  `packages/planner/src/builtin-template.test.ts` (**12** colocated tests, the **only** `node:` importer,
  `import.meta.url` paths) and the QA-owned snapshot
  `tests/phase-04/f05-builtin-template/owner-plan.snapshot.json` (**75 222 B**, byte-identical ×3 runs).
  `packages/planner/src` **12 → 13**, runtime surface stays **7**, no `tests/**` edit by the developer.
  **Measured (QA, independently reproduced):** phase-04 runner **34 / 837 with the 12 authorised reds →
  39 files / 927 tests green ×3** (0 flakes); `pnpm test` **62 files / 1856 tests** ×4 `NODE_ENV`
  (planner **7 / 371**); `tests/f01` **76/78 → 78/78**; `tests/f04` **121/121**; `tests/f05` **89/89**;
  phase-02 **265/265** zero `not ok` + isolated **47 / 2371**; Phase 03 **44 / 742** + `node --test`
  **71 suites / 207 tests** zero `not ok`; install/lint/format 0; `pnpm typecheck` **8** `Done`; build =
  pinned baseline. **PM-read evidence (not report-only):** `grep -rn "from 'node:" packages/planner/src`
  → **1 hit** (`builtin-template.test.ts:1`, exactly `node:fs`), planner `src` = exactly **13** files,
  CSV = **14** lines with the three taper rows.
  **`DR-60 A` confirmed exactly as authorised** (`tests/f01/workspace-contract.test.mjs:551-554`
  `NODE_FS_SEAM_FILE` / `NODE_FS_SEAM_SPECIFIER` / `isNodeFsSeam`; only that file's `node:` arm exempt at
  `:581-582` so `zod`/`dexie`/`hono` still bite; positive pin at `:564-577` requiring `node:fs` **and** a
  node-specifier set of exactly `['node:fs']`; allowlist arm gains only
  `if (isNodeFsSeam(file, specifier)) continue;` at `:593`; `files.length >= 8` floor and the flat exact
  13-file `src` pin unchanged). **`DR-55` (1)-(5) confirmed for all seven** edited QA files — exact flat
  sets, nothing deleted/skipped/focused/lowered, the new file in every exact set with **no** new runtime
  symbol (the four barrel pins correctly unedited at **7**), every bite control kept plus **four** bite
  proofs (`node:path` in the seam → red, `node:fs` in `generate-plan.ts` → red, unmutated copy green, the
  same mutation reding `f03-purity` + `f01-package-and-purity` on exactly their two allowance arms), and
  the before → after value per assertion reported. `f02-`/`f03-scope-boundary`
  `ALLOWED_PRODUCTION_PATHS` **+3** confirmed additive (all three paths are F05 Scope In).
  `G-04-F02-01` / `G-04-F03-01` stay CLOSED; no `G-04-F05-01` needed.
  **Notes ruled:** **N-01** the §4.1-verbatim strides week emits a 6 km quality session with **zero
  `targets`** (not an AC violation; the `Plan` model has no per-segment detail) → **`B-04-14`**;
  **N-02** the 30 km peak is reached in week 18 and held to week 27 — **not a defect**, the ramp is §4.1
  verbatim (13 + 17, arithmetically forced) and the contracted `long_run_share_above_limit` fires →
  **`B-04-15`**; **N-03** the week after the half-marathon test holds the 30 km long run — **not a
  defect**, no AC covers it and the only scaling axis is the recovery week → **`B-04-16`**; **N-04**
  `B-04-12` / `B-04-13` confirmed as recorded (race-week Sunday now **6 km**, not 30); **N-05** the
  snapshot is a regression lock → **standing rule: F06 must be output-neutral for `generatePlan`**; a
  legitimate output change regenerates it **with the reason in that feature's gate** and reports before
  → after (a silent regeneration is a PM finding); **N-06** the CSV is invisible to `pnpm format:check`
  (no Prettier CSV parser) accepted, pinned instead by the 12 colocated dev tests + the QA
  `f05-csv-parity` suite → folded into **`B-04-06`**. The dev report's delivery-time `## Files Changed`
  (11 sessions) is accepted as the point-in-time record; the appended `## Card Correction 1 (DR-60)` is
  authoritative (13 sessions, 4 573 / 896 B, 12 colocated tests).
  **`B-04-17` — F05 commit + fresh-clone re-check AUTHORIZED:** `phase-04: built-in marathon template and
  owner snapshot [F05]`, **explicit paths only, never `git add -A`** (path list in the gate §6 and
  `state.md`); F05 is uncommitted (HEAD `88e660d`, QA "clean clone: no"). **The one clone at that HEAD
  closes `B-04-01`, `B-04-02` (clone half), `B-04-03`, `B-04-04` (clone half), `B-04-07`, `B-04-10` and
  `B-04-17`**, and the F05-era expected numbers (planner `src` **13**, `pnpm test` **62 / 1856**,
  `tests/f01` **78/78**, isolated phase-04 runner **39 / 927** ×3, phase-02 **265 / 2371**, Phase 03
  **742 + 207**) **supersede** the per-feature expectations in the earlier backlog rows — do not fail the
  clone against a stale expectation.
  **Open, non-blocking:** `B-04-05`, `B-04-06` (extended with N-06), `B-04-08`, `B-04-09`, `B-04-11`,
  `B-04-12`, `B-04-13`, `B-04-14`, `B-04-15`, `B-04-16`. **Discharged:** `B-02-10`, `B-03-11` (F04);
  `B-02-08` Phase 4 half stays CLOSED. **Next action: PM plans/confirms F06** (card already written:
  `features/F06-diff-and-rebaseline.md`; expected `src` **13 → 17**, surface **7 → 9**, no
  `generatePlan` output change) → developer builds → QA verifies (extending the point-in-time pins under
  DR-55) → PM gate. **No escalation open; no code, test, config or git write by PM; no
  `OWNER_APPROVED.md` for Phase 04, nothing merged, no tag (`m1-ready` only after Phase 11).**
- *(Superseded by the F05 ACCEPT above — kept as history:)* **F05 pre-QA rulings (`DR-60`): Phase 04
  `in_progress`; F04 ACCEPT at rework loop 1 (`DR-59`); current feature **F05 — built-in `templates/marathon-2day-v1.{json,csv}` + owner
  plan snapshot — developer delivered, PM ruled `DR-60`, now in a PRE-QA card-correction round (F05's
  rework loop stays 0).** Branch `phase-04-planner`. Feature card
  `docs/reports/phase-04/features/F05-builtin-marathon-template.md` (amended: REQ-F05-2, REQ-F05-5
  annotation, AC-F05-2, **new AC-F05-9**, Allowed Files + Amendment Log), state
  `docs/reports/phase-04/state.md` (§"F05 pre-QA rulings"). Delivered as measured by the developer:
  `templates/marathon-2day-v1.json` (4 180 B, §4.1 header verbatim + **11** sessions),
  `templates/marathon-2day-v1.csv` (782 B, header + 11 rows, LF, comma-free cells),
  `packages/planner/src/builtin-template.test.ts` (396 lines, 10 colocated tests, the **only** `node:`
  importer in the package, `import.meta.url` paths); `src` **12 → 13**, runtime surface stays **7**, no
  `tests/**` edit; root gates green (install/lint/format 0, `pnpm typecheck` **8** `Done`, `pnpm test`
  **62 / 1854** ×4 `NODE_ENV`, planner **7 / 369**, build = pinned baseline, `tests/f04` **121/121**,
  phase-02 **47 / 2371**, phase-03 **44 / 742**) with the two **expected** red groups (`tests/f01`
  **76/78**, isolated phase-04 runner **825 / 837** — 12 point-in-time pins).
  **`DR-60 A` (QA-only, scoped, EXACT allowance):** the `tests/f01/workspace-contract.test.mjs`
  `no module in src imports zod, a node builtin or a package outside the workspace links` guard
  (~`:538`) goes red because the colocated test reads the shipped files with `node:fs` — **AC-F05-8
  itself** says "nothing in `packages/planner/src` imports `node:fs` **outside the test file**" and
  **REQ-F05-6** names that file, so the contract intends the exception. Authorized: one file
  (`builtin-template.test.ts`), one **exact specifier** (`node:fs` — no `node:*`, no
  `node:fs/promises`, no second `node:` specifier), **positive-pinned** (the file must import it);
  every other file keeps the byte-identical `['node:','zod','dexie','hono']` loop, `zod`/`dexie`/`hono`
  still bite on the exempt file, the allowlist arm + the `files.length >= 8` floor unchanged, **two
  bite proofs** (`node:path` in the test file → red; `node:fs` in `generate-plan.ts` → red) and the
  before → after diff per assertion reported. The `f02-scope-boundary` `ALLOWED_PRODUCTION_PATHS`
  **+3** (test file + the two `templates/` files) is confirmed additive (card Scope In, DR-55 (2)-(3)).
  **Rejected:** moving the read out of `src` (contradicts REQ-F05-6/AC-F05-7) and a blanket test-file
  `node:` allowance.
  **`DR-60 B` (card amendment, developer edit, NOT a rework):** the literal `progress` / `easy_slow`
  taper long run resolves to the held 30 km peak, so weeks 28-30 carried a 30 km Sunday long run — the
  last on the race date `2027-06-20` — contradicting Appendix B (`COACH_APP_BUILD_PLAN_V2.md:667`,
  "a **3-week taper** … **shorter volume**"). Amended: **three** relative `taper` long sessions
  `progress-16` / `progress-20` / `progress-24` → **14 / 10 / 6** km against the 30 km peak, one per
  taper week via the existing `phaseIndex % count` rotation (`progress-N` = `max(0.1, target − N)`,
  `generate-plan.ts:1178, 1183-1193` — nothing new invented). **New AC-F05-9** pins it (14.0 > 10.0 >
  6.0 km, `plannedKm` 18.0 / 14.0 / 10.0, all below the last non-taper week, week 30's Sunday session
  ≤ 6 km, taper quality still the fixed 4 km one); AC-F05-2 amended. Nothing binding moved (thresholds,
  pace-token/size/CSV rules, AC-F05-1/3/4/5/6/7/8 byte-unchanged). Allowed files: the JSON, the CSV,
  `builtin-template.test.ts`, the dev report's `## Card Correction 1 (DR-60)` — no `parse-template.ts`,
  no `generate-plan.ts`, no `index.ts`/`config.ts`, no `tests/**`; expected **13** sessions (CSV header
  + 13 rows), `src` **13**, surface **7**.
  **`DR-60 C` (accepted):** the CSV cell grammar `type[:distanceKm[:pace]]` cannot carry a repetition
  `count` or `seconds`, so the §4.1 strides (`count: 4`/`seconds: 20`) and the cruise `count: 3` are
  **JSON-only**; AC-F05-4 compares order + `phase`/`slot`/`kind` + pace tokens → **`B-04-12`**;
  **`B-04-13`** opened (the goal-race Sunday still carries a 6 km generated session; owner = Phase 8
  race-week handling / Phase 9 calendar).
  **Rework accounting: F05 stays at loop 0** — a PM card correction ordered **before any QA round**
  (the DR-41 / DR-56-narrowing precedent). **Next action: developer applies DR-60 B → QA runs the full
  F05 pass (applies DR-60 A + the DR-55 pin extensions — exact `src` **13**, `ALLOWED_PRODUCTION_PATHS`
  +3, `RUNTIME_SURFACE` stays 7 — verifies AC-F05-1 … AC-F05-9, and locks the owner snapshot on the
  **corrected** output) → PM gate.** Also outstanding: the F04 commit half of `B-04-10` appears landed
  per the F05 dev report's clean `git status` (only `?? templates/` and
  `?? packages/planner/src/builtin-template.test.ts` new); QA's **fresh-clone re-check** is still due
  and **one clone closes `B-04-01`, `B-04-02` (clone half), `B-04-03`, `B-04-04` (clone half),
  `B-04-07` and `B-04-10`**. Open, non-blocking: `B-04-05`, `B-04-06`, `B-04-08`, `B-04-09`, `B-04-11`,
  `B-04-12`, `B-04-13`. **No escalation open; no code, test, config or git write by PM; no
  `OWNER_APPROVED.md` for Phase 04, nothing merged, no tag.**
- *(State immediately before `DR-60` — kept as history:)* **F04 gate round 2 (`DR-59`): Phase 04
  `in_progress`; F04 ACCEPT at rework loop 1 (loop spent and **closed**); F05 was `pending dev`.** Branch
  `phase-04-planner` (from `integration` after the Phase 03 owner approval). Gates:
  `docs/reports/phase-04/features/F01…F07-*-gate.md`; decisions **DR-49 … DR-59** for Phase 04
  (DR-58 = the F04 round-1 SEND BACK, **DR-59 = this ACCEPT**).
  **F04 (`generatePlan` + the four warnings) — ACCEPT at rework loop 1** (gate §R2): QA **PASS WITH
  NOTES**, **0 blocker / 0 major**, **AC-F04-1 … AC-F04-14 PASS**; `D-04-F04-1` + `D-04-F04-2`
  **CLOSED** on evidence (three round-1 reds flipped PASS **unedited**, 277 → **0** grid recovery
  violations, `every=2 / factor=0.5` week 2 **6.5** / week 18 **7.6**, 26 km fixture week 6 = **26.1**
  with the long run at the reachable floor, published pins unmoved: week 1 = 18.0, week 4 = 14.7,
  week-17 long 15.2; `src` **12** files, runtime surface **7** names, no new export/file/signature/
  `PLANNER_LIMITS` key, no fifth warning code, developer edited no `tests/**`). The QA re-baseline is
  exactly the two files DR-58 §4 authorized (`helpers.ts` + `f04-volume-rule.test.ts`, 215 → 217
  tests, other nine F04 files byte-identical, two bite controls added, diff reported).
  **`D-04-F04-3` (minor) — CLOSED as a card clarification, not fixed → `B-04-11`:** the
  `shrinkWeekToCap` "retained class" (a template session whose **own fixed segments** hold it above
  0.1 km keeps the template targets: `stepKm = 0` week 17 **34.1 / long 13.0**, `40 km test` week 17
  **69.0 / long 29.0**) is **compliant** because AC-F04-14's floor clause means the **reachable**
  minimum and the shrink **stops at the first point where (c1) holds**, so template-authored volume
  already inside (c1)/(c2) is not shrunk further. Four evidenced reasons: the literal reading
  contradicts the same sentence's stop rule; the 0.1 km floor is arithmetically unreachable for that
  class (the card's own Stop-and-report case, reported by the developer instead of clamped);
  AC-F04-13's pinned default-plan week 17 long **15.2** km is the *same* fixture shape, so a literal
  reading would make AC-F04-13 and AC-F04-14 mutually unsatisfiable; and nothing is left unbounded —
  (c1) caps planner-chosen volume and a planner-caused overshoot is still a violation (QA `56.3`
  control fires c1 **and** c2). The "unconditional floor build" alternative reds `f04-warnings:101`
  (1 of 835) with no authorized re-baseline and no guardrail gain → rejected. **Nothing binding moved**
  (cap, c1, c2, **0.11** km tolerance, 0.1 km floors, the two original exceptions, four warning codes,
  the 26 km arm's `26.1` / floor list / `≤ 26.2` / both controls byte-unchanged); **no code change, no
  test change** at this gate; **no rework loop 2**.
  **Measured (QA round 2):** F04 suite **11 / 217** green ×3; phase-04 runner **34 files / 837 tests**
  green ×3; install 0; lint 0; `pnpm typecheck` **8** `Done`; `pnpm test` **61 files / 1844 tests** ×4
  `NODE_ENV` (planner **6 / 359**); format 0; `pnpm build` = pinned baseline; `tests/f01` **78/78**,
  `tests/f04` **121/121**, `tests/f05` **89/89**, `tests/f02` 38/38, `tests/f03…f07` **398/398**
  sequential (`--test-concurrency=1`); `tests/phase-02` **265/265** zero `not ok` + isolated Vitest
  **47 / 2371**; isolated Phase 03 **44 / 742** + `node --test` **71 suites / 207 tests** zero
  `not ok`.
  **Next action: orchestrator commits F04** (`phase-04: generate plan [F04]`) — **`B-04-10`
  AUTHORIZED**, explicit paths only, **never `git add -A`** (`apps/web/.vite/`, `.openidea/` and the
  pre-existing `.commandcode/taste/taste.md` modification stay out; `packages/planner/{package,
  tsconfig}.json`, `pnpm-lock.yaml`, `packages/shared/**`, `packages/fitness/**`, `templates/**` are
  unchanged and out) — then QA's fresh-clone re-check (**one clone closes `B-04-01`, `B-04-02` clone
  half, `B-04-03`, `B-04-04` clone half, `B-04-07` and `B-04-10`**), then **F05 dev**
  (`features/F05-builtin-marathon-template.md`: planner `src` **12 → 13** via
  `builtin-template.test.ts`, runtime surface stays **7**, `templates/**` new and unpinned, **`B-04-06`
  constrains the CSV** — no comma inside a cell, no quoting, no CRLF, no padding, header exactly
  `week,day,kind,distance_km,segments`).
  **Open, non-blocking:** `B-04-05` (CSV `distance_km` ergonomics), `B-04-06`, `B-04-08` (QA-owned 120 s
  F01 guard-bite timeout; Phase 04 timeout policy — runner reported in both forms, phase regression runs
  it isolated, QA-only headroom raise authorized at the phase regression if it reproduces), `B-04-09`
  (spike-week warning → Phase 8 R01; its "0.1 km floor" phrasing superseded by `B-04-11`), `B-04-11`.
  All six commit/clone items above are **due before the Phase 04 gate**. **No escalation open; no code,
  test, config or git write by PM; no `OWNER_APPROVED.md` for Phase 04, nothing merged, no tag.**
- *(Superseded record — F04 round 1, DR-58, kept as history:)*

- Stage: **Phase 04 (roadmap phase 4 of 23) — `in_progress`** — branch `phase-04-planner` (created
  from `integration` after the Phase 03 owner approval, `docs/reports/phase-03/OWNER_APPROVED.md`,
  2026-12-17, "Authorized next phase: 04"). `plan.md`, `state.md` (`in_progress`, **current feature
  F04 — SEND BACK at rework loop 1/3, not blocked**; F03's loop 1 spent and closed), seven feature cards
  `docs/reports/phase-04/features/F01…F07-*.md`, decisions **DR-49 / DR-50 / DR-51 / DR-52 / DR-53 /
  DR-54 / DR-55 / DR-56 / DR-57 / DR-58**.
  Feature order: **F01** planner skeleton + workspace links + `PLANNER_LIMITS` → **F02** pace-token
  grammar + named-function expression parser → **F03** `parseTemplate(json | csv)` → **F04**
  `generatePlan` + the four warnings → **F05** built-in
  `templates/marathon-2day-v1.{json,csv}` + owner snapshot → **F06** `diffPlans` +
  `rebaselinePlan` → **F07** `README.md` refresh (`B-03-01`). One feature at a time. **Next: F04
  rework 1 — R-01 + R-02 in one pass, then QA re-verify** (see the F04 gate bullet below; surface after
  the rework: `src` **12** files, runtime surface **7** names, so **no QA pin churn**).
  **F04 SEND BACK at rework loop 1 (DR-58, 2026-12-17)** — gate
  `docs/reports/phase-04/features/F04-generate-plan-gate.md` §1-§7. QA **FAIL**, **0 blocker / 2 major /
  0 minor**; AC-F04-1, 2, 5, 6, 7, 8, 9, 10, 11, 12 **PASS**, **AC-F04-3 / AC-F04-4 FAIL**; phase-04
  runner **34 files / 835 tests — 832 pass / 3 fail** (3/3 identical); root gates green (`pnpm test`
  **61 / 1834** ×4 `NODE_ENV`, planner **6 / 349**; `tests/f01` **78/78**, `tests/f04` **121/121**,
  `tests/f05` **89/89**, phase-02 **265/265** zero `not ok` + isolated **47 / 2371**, Phase 03
  **44 / 742** + **71 suites / 207**). Delivered `packages/planner/src/generate-plan.ts` +
  `generate-plan.test.ts` (67 colocated tests) + additive barrel/`index.test.ts` names
  (`src` **10 → 12**, surface **6 → 7**); the developer edited no `tests/**` file and flagged both gaps
  before the gate. **`D-04-F04-1` (major, delivered code, AC-F04-4 / REQ-F04-3) — fix now, R-01, not
  backlog and not a criterion waiver:** a recovery week re-derives its **own phase's** slot targets from
  the previous week's targets with independent per-segment rounding (`generate-plan.ts:369-379, 1181,
  1186-1238`), so a phase boundary drifts (non-linear shapes like `q-peak` = `2 + progress-2 + 2`), a
  quality slot the previous week did not deliver (a `tests[]` entry or the stale 5K TT) is re-introduced
  and scaled in, and rounding accumulates — measured `week 2 9.5 vs 6.50`, `week 18 10.6 vs 7.60`,
  **277** recovery violations of the 500-case grid (267 phase-boundary, 10 drift 0.11–0.15 km). R-01
  binding behaviour: base = the previous non-recovery week's **delivered template-derived** run distance
  (`templateSessionId !== null`; fixed test/TT distances **excluded**, never scaled, never re-introduced),
  `|scalable(recovery) − base × factor| ≤ 0.11 km` in **every** case, week-level reconciliation of the
  0.1 km residual into the last variable segment, a recovery week never larger than the week it recovers,
  AC-F04-2's one-quality-one-long + the 0.1 km floors + the `plannedKm` definition unchanged, determinism
  unchanged, and the green pins preserved (week 1 = 18.0, week 4 = 14.7, week-17 long 15.2,
  `longKm(recovery)`/`qualityKm(recovery)`); QA's two red tests must flip PASS **unedited** (mtime proof
  + a scratchpad pre-fix copy re-reds them). **`D-04-F04-2` (major, delivered code, AC-F04-3 /
  REQ-F04-5) — fix now, R-02, plus a narrowing card amendment:** a template-declared fixed 26 km test in
  week 6 yields 23.0 → 44.0 km (**+91 %**, long-run share 0.59 < the 0.6 flag, so neither existing
  exception applies) because `shrinkWeekToCap` (`:1284-1290`) keeps the template targets once the floor
  still exceeds the cap (an 18 km long run beside the test). PM verified **no fully compliant plan exists**
  for that fixture (26.0 + the 0.1 km floor = 26.1 needs a preceding week ≥ 23.63 km, while the template's
  own ramp — REQ-F04-4, `long = 13 + 4×1`, `quality = 6` — fixes week 5 at 23.0 and forbids raising it),
  so the ruling is **exception (c)** with **(c1)** `plannedKm − fixedTestKm ≤ cap × prev + 0.11` and
  **(c2)** `plannedKm ≤ cap × prev + fixedTestKm + 0.11`, plus **shrink-to-floor** (long run then quality,
  0.1 km steps, stop as soon as the week fits; the QA fixture must yield week 6 = **26.1**) — **not** a
  blanket test exemption, **not** fail-closed (a schema-valid template must still yield a plan; AC-F04-8
  depends on it), **not** a fifth warning code (`PlanWarningCode` is contracted; a new code would need
  `PLANNER_LIMITS.warningCodes` in `config.ts`, outside F04's allowed files, plus every exact config pin);
  spike signalling → **`B-04-09`** (Phase 8 rule R01 `volume_jump`). **Card amended additively**:
  REQ-F04-3 recovery base, REQ-F04-5 (c1)/(c2) + shrink-first, AC-F04-3 exception (c), AC-F04-4 base,
  **new AC-F04-13 / AC-F04-14** — the factor, the 0.11 km tolerance, the 0.1 km floors, the two original
  exceptions and the four warning codes are untouched, and the amended form asserts **more**, so nothing is
  weakened; the spec hook is §4.2 item 3 / line 144 / line 519 ("unless the template allows it", "not
  silently break the 10% rule"). **QA re-baseline authorized** for exactly
  `tests/phase-04/f04-generate-plan/f04-volume-rule.test.ts` + the `volumeRuleViolations`/`fixedTestKm`
  checkers in `.../helpers.ts`, under five conditions (amended form exactly; the 26 km arm asserts
  `plannedKm(week 6) ≤ 26.2`; bite controls preserved **and extended**; nothing else touched; before →
  after diff + a red-on-pre-fix / green-on-fix measurement). **Closure:** AC-F04-1 … AC-F04-14 all PASS
  with 0 blocker / 0 major and the whole root/regression gate list green; a surviving major → rework loop
  2 (max 3, then owner escalation). **`B-04-09`** and **`B-04-10`** opened (`B-04-10` = F04 uncommitted,
  HEAD `8fdb9b8`, clean clone no, **no commit while the gate is SEND BACK** — the commit decision belongs
  to the ACCEPT gate, explicit paths only, never `git add -A`); `B-04-01`, `B-04-02` (clone half),
  `B-04-03`, `B-04-04` (clone half) and `B-04-07` unchanged and due before the Phase 04 gate (**one clone
  closes all five**); `B-04-05`, `B-04-06`, `B-04-08` unchanged, non-blocking; `B-02-10` (no
  `Plan.version` ceiling) and `B-03-11` (non-degenerate `volumeReadiness` seeding) **discharged in F04**;
  the dev's own stricter "compare a post-recovery week with the previous **non-recovery** week" rule is
  **accepted-stricter** and must survive the rework (it is what pins week 17's 15.2 km). **No escalation
  open; no production code, test, config or git write by PM; no `OWNER_APPROVED.md` for Phase 04, nothing
  merged, no tag; not blocked.**
  **F03 ACCEPT at rework loop 1, round 2 (DR-57)** — QA **PASS WITH NOTES**, **0 blocker / 0 major /
  0 open F03 minor**, **AC-F03-1 … AC-F03-12 PASS**, **`D-04-F03-1` CLOSED on evidence**; the round-1
  SEND BACK (DR-56) is superseded. Rework 1 validated the CSV `distance_km` cell **unconditionally** in
  `buildCsvSession` (`parse-template.ts:313-321`, before `buildCsvSegments` :323) through the new
  module-private `parseRowDistanceCell` (:417-426) reusing `isValidDistance` (:573-597,
  `PLANNER_LIMITS.distanceTokens` + `progress-<N>` 1..200) + `DECIMAL_CELL_PATTERN` with only
  `Number.isFinite` added — **one** `row <n>` issue with a fixed 72-char message and `null`, control
  characters rejected never stripped, mapping unchanged, **no** new export/file/import/signature
  (`src` **10**, surface **6**); QA's round-1 red test flipped PASS **unedited** (mtime proof) and
  **fails** on a scratchpad round-0 mutant copy (24 AC-F03-12 cases). Measured: install 0, lint 0,
  `pnpm typecheck` **8** `Done`, `pnpm test` **60 files / 1765 tests** ×4 `NODE_ENV` (planner
  **5 / 280**), format 0, build = pinned baseline, `tests/f01` **78/78**, `tests/f04` **121/121**,
  `tests/f05` **89/89** zero `not ok`, phase-02 **265/265** (69 suites) + isolated **47 / 2371**,
  isolated Phase 03 **44 / 742** + `node --test` **71 suites / 207** zero `not ok`, F03 QA
  **12 files / 281** green (round-1 set **11 / 243**), phase-04 runner gate set **22 / 581 ×3** and
  full set **23 / 619** (11/13 invocations). **`D-04-F03-2`** (new, minor, **pre-existing QA-owned
  phase-04 test infrastructure, not F03 code**) → **`B-04-08`** with the **Phase 04 timeout policy**:
  the 120 s F01 guard-bite timeout stays and no skip/retry/deletion/assertion change is authorized;
  runner claims are reported in both forms (aggregate + isolated re-run of a red); the **phase
  regression runs the phase-04 runner isolated**; a **QA-only timeout-headroom raise or serialization
  is AUTHORIZED at the phase regression** if it reproduces (headroom only, real assertion kept, bite
  control intact, before → after reported); the runner must be green in the form it is run at the gate
  (isolated ×3). **`B-02-08` Phase 4 half CLOSED** (Phase 8 half open); **`B-04-07`** (F03 commit
  `phase-04: parse template from JSON and CSV [F03]` + fresh-clone re-check) **AUTHORIZED**, explicit
  paths only, never `git add -A`; `B-04-05` / `B-04-06` stay open non-blocking; `B-04-01` … `B-04-04`
  due before the Phase 04 gate (**one clone closes them all**). Round-2 notes N-10 … N-14 ruled
  (N-12 = QA's self-inflicted unformatted-file reds, self-disclosed and fixed on its own file only,
  re-measured 78/78 + 89/89); round-1 rulings N-01 … N-09 and dev assumptions 1-11 stand.
  **F02 ACCEPT at rework loop 0** (DR-54; QA **PASS WITH NOTES**, 0 blocker / 0 major, 1 minor
  pre-existing QA-owned F01 guard `D-04-F02-1`, AC-F02-1 … AC-F02-8 all PASS) and **F01 ACCEPT at
  rework loop 0** (DR-52; QA **PASS WITH NOTES**, 0 blocker / 0 major, 1 minor pre-existing PM-doc
  `D-04-F01-01`, AC-F01-1 … AC-F01-8 all PASS). F01 delivered:
  `packages/planner` wired to `@coach/shared` + `@coach/fitness` as `workspace:*` (no `zod`, no new
  external dependency), deep-frozen `PLANNER_LIMITS` (**10** contracted keys — the card's AC-F01-4
  "11" was corrected to 10), relative re-export barrel (`PACKAGE_NAME` retired), one additive
  `"exports": { ".": "./src/index.ts" }` key in `packages/shared/package.json` and
  `packages/fitness/package.json`, `pnpm-lock.yaml` planner importer only; `packages/planner/src` =
  exactly 4 files, runtime surface `['PLANNER_LIMITS']`. Measured: `pnpm install
  --frozen-lockfile` 0; `pnpm lint` 0; `pnpm typecheck` **8** `Done`; `pnpm test` **57 files / 1503
  tests** ×4 `NODE_ENV` (`packages/planner` 2 / 18); `pnpm format:check` 0; `pnpm build` = pinned
  baseline; `tests/f01` **78/78**, `tests/f04` **121/121**, `tests/phase-02` `node --test`
  **265/265** zero `not ok`, isolated Phase 02 Vitest **47 / 2371**, isolated Phase 03 **44 / 742**,
  isolated Phase 04 **5 / 53** ×3. The four pre-authorized DR-49 §C QA guard adaptations landed and
  are **confirmed in writing** (DR-52 D; the quote-tolerant lockfile key regex is scoping, not
  weakening). **PM-doc correction at this gate (`D-04-F01-01`, DR-52 B):** `owner-actions.md` rows
  `OA-01`/`OA-02`/`OA-03` are back to **`pending — not yet reported by the owner`** (the Phase 01
  approval note records no run of the manual checks and `owner-feedback.md` is empty) — a QA guard
  adaptation of `AC-F05-11` was **rejected** as a weakening; **standing rule: an owner action is
  discharged only by an explicit owner report, never by a phase approval alone**; `OA-06`'s row
  corrected to discharged on the owner's explicit note ("Recorded defaults accepted as documented");
  `OA-04` pending for Phase 12. **`B-04-01`** (F01 uncommitted → commit
  `phase-04: planner skeleton, workspace links, PLANNER_LIMITS [F01]`, **explicit paths only, never
  `git add -A`**, AUTHORIZED) + QA fresh-clone re-check; **`B-04-02`** (the doc correction) closed on
  the edit — its closure measurement is `tests/f05` **89/89** with zero `not ok` in the next QA pass
  / that clone (was 88/89 in the F01 working tree). **Both must close before the Phase 04 gate.**
  **DR-52 G forward corrections (no contract change — the per-card enumerations govern):** F02
  Allowed Files "(additive: two entries)" → **three** runtime names; DR-51 B's runtime surface is
  **1 → 4 → 6 → 7 → 7 → 9** names (**9** at the phase gate, not 8); the stale `tests/f01` **77/77**
  prediction in the F02…F06 cards → **78/78**.
  Phase 04 decisions in force: **DR-49** (`packages/planner` links `@coach/shared` +
  `@coach/fitness` as `workspace:*`, no `zod` in the planner, no new external dependency;
  `packages/shared/package.json` and `packages/fitness/package.json` each gain one additive
  `"exports": { ".": "./src/index.ts" }` key; `pnpm install` once in F01 with the lockfile committed;
  **four QA-only guard adaptations pre-authorized** — `tests/f01/lib.mjs`, `tests/f01/workspace-contract.test.mjs`
  planner placeholder → positive pinning, `tests/phase-02/f01-…/f01-workspace-manifest.test.mjs`,
  `tests/f04/dependency-contract.test.mjs` — **all four landed and confirmed at the F01 gate**);
  **DR-50** (the Phase 4 contract defaults: `parseTemplate`
  signature + `TemplateValidationError` + control characters **rejected** = the `B-02-08` Phase 4
  half, the 500-char doc-wide cap, CSV needing `header`, the expression/pace grammars, the
  `generatePlan` week/phase/recovery/taper/volume/blend rules, the stale week-1 5K time trial,
  `inputHash`/ULID determinism, `volumeReadiness` seeding = `B-03-11` **decided**, `Plan.version` and
  progression bounds unchanged = `B-02-10` **decided, no code change**, the 3-argument
  `rebaselinePlan` contract with `effectiveVdot = newVdot` for future weeks and `goal`/`current_race`
  targets unchanged, the built-in template values); **DR-51** (QA layout `tests/phase-04/**` +
  isolated runner; the `tests/f01` planner exact `src` pin 4 → 8 → 10 → 12 → 13 → 17 and the
  dev-owned barrel pin 1 → 4 → 6 → 7 → 7 → 9 names (DR-52 G); standing gate rules); **DR-52** (this
  gate: F01 ACCEPT, the `D-04-F01-01` PM-doc resolution, AC-F01-4 11 → 10, the four guard
  adaptations confirmed, `B-04-01` authorized, the DR-52 G forward corrections). **No escalation
  open; no production code, test or commit by PM; no `OWNER_APPROVED.md` for Phase 04, nothing
  merged, no tag.**
- **F03 gate round 2 — ACCEPT at rework loop 1 (DR-57, 2026-12-17)** — gate
  `docs/reports/phase-04/features/F03-parse-template-gate.md` §1-§7. QA round 2: **PASS WITH NOTES**,
  **0 blocker / 0 major / 0 open F03 minor**, **AC-F03-1 … AC-F03-12 PASS**, **`D-04-F03-1` CLOSED** —
  the round-1 SEND BACK (DR-56) is superseded and rework loop **1/3** is spent and closed. **Closure is
  evidentiary, not asserted:** the CSV `distance_km` cell is validated **unconditionally** in
  `buildCsvSession` (`parse-template.ts:313-321`) **before** `buildCsvSegments` (`:323`) through the new
  **module-private** `parseRowDistanceCell` (`:417-426`), which reuses the REQ-F03-5 predicate
  `isValidDistance` (`:573-597` = `PLANNER_LIMITS.distanceTokens` + the module-local `progress-<N>`
  `N` in `1..200`) and `DECIMAL_CELL_PATTERN`, adding only `Number.isFinite` on the numeric branch —
  **no second token regex, no re-declared vocabulary, no new import** (imports stay `@coach/shared`,
  `./config`, `./expression`, `./pace-token`); an off-grammar token / control character / empty cell
  each produce **exactly one** issue at `row <n>` with a fixed 72-char message (no user data) and
  `return null` — no partial session, nothing repaired or stripped; the mapping rule is unchanged
  (explicit `type:<distanceKm>` wins, a **valid unused** cell is discarded with **no** issue, a valid
  cell still fills an undeclared first segment); **no new export/file/signature/runtime name** (`src`
  **10**, surface **6**). QA's round-1 red test flipped **PASS unedited** (mtime `14:48:40` predates the
  fix `15:44:28`; QA added one new file and changed nothing in the 11 round-1 files) and on a scratchpad
  copy with the round-0 fail-open restored it **fails** (`expected a TemplateValidationError, but nothing
  was thrown`) with **24** AC-F03-12 cases red (`Tests 25 failed | 256 passed (281)`) — the fix, not the
  test, is the change, and the delta is confined to the CSV cell rule. Dev: +6 colocated cases (planner
  **274 → 280**), one assertion **relocated and made stricter** (whole-list `toEqual` on the exact single
  `row 1` issue), red-first proven; assumptions 1-6 confirmed (no rename — the gate's `parseRow` is
  `buildCsvSession`; `Number.isFinite` is part of the contracted rule; `row <n>` path; the prose-only
  comment rewording forced by the AC-F03-10 raw-text table, no test edited). QA-measured (round 2):
  install 0, lint 0, `pnpm typecheck` **8** `Done`, `pnpm test` **60 files / 1765 tests** ×4 `NODE_ENV`
  (planner **5 / 280**), format 0, build = pinned baseline, `tests/f01` **78/78**, `tests/f04` **121/121**,
  `tests/f05` **89/89** zero `not ok`, `tests/phase-02` **265/265** (69 suites) zero `not ok` + isolated
  **47 / 2371**, isolated Phase 03 **44 / 742** + `node --test` **71 suites / 207 tests** zero `not ok`,
  F03 QA suite **12 files / 281 tests** green (round-1 set **11 / 243**), F01 phase-04 suite **57/57**,
  phase-04 runner gate set **22 files / 581 tests — 581/581 ×3** and full set **23 / 619** (11 of 13
  invocations). **`D-04-F03-2`** (new, minor, **pre-existing QA-owned phase-04 test infrastructure, NOT
  F03 code**) → **`B-04-08`**: the F01 `f01-guard-bite.test.ts` stale-lockfile subtest copies the tree and
  spawns a cold `pnpm install`, so it times out at 120 s in **2 of 13** full-parallel runner invocations
  (**8/8 isolated 3/3**; other 22 files green `618/619`). **Phase 04 timeout policy (in force):** the
  120 s timeout stays and no `skip`/`todo`/`only`, early return, retry-to-green, deletion or assertion
  change is authorized; every phase-04 runner claim is reported **as measured in both forms** (aggregate
  + the isolated per-file re-run of any red); the **Phase 04 phase regression runs the phase-04 runner
  isolated** (the `B-02-22` / DR-35 C rule applied here); a **QA-only timeout-headroom raise on that one
  subtest (or runner serialization) is AUTHORIZED at the phase regression** if it reproduces — headroom
  only (real copied-tree `pnpm install --frozen-lockfile` assertion kept, no assertion added/removed/
  lowered, no skip/retry, stale-lockfile bite control still biting, before → after reported); anything
  beyond → QA stops and reports; the runner must be **green in the form it is run at the gate**
  (isolated ×3). **Accepted in this pass:** the six DR-53 C / DR-54 / DR-55 QA pin edits re-confirmed in
  writing (scoping-only, exact, stricter, bite controls kept incl. the `codeImports` AST control and the
  planted `extra.ts`, diffs reported — DR-55 C (1)-(5) hold, `G-04-F03-01` stays CLOSED, no rework loop
  consumed by the pins); `B-04-04` / `D-04-F02-1` **measured closed** (F01 phase-04 suite **57/57**);
  round-2 notes **N-10** additive counts (243→281, 581→619, 274→280, 1759→1765, 60 files unchanged,
  round-1 file byte-untouched), **N-11** new bite controls + executed mutation proof, **N-12** QA's
  self-inflicted unformatted-file reds self-disclosed and fixed on its own file only (re-measured 78/78
  + 89/89), **N-13** the property-suite load class (now covered by the §4(3) policy), **N-14** evidence
  integrity; round-1 rulings N-01 … N-09 and dev assumptions 1-11 stand. **`B-02-08` Phase 4 half —
  CLOSED** (control characters rejected, never stripped, in JSON and every CSV cell; the Phase 8 half
  stays open with its owner). **`B-04-05`** (CSV `distance_km` ergonomics) and **`B-04-06`** (CSV dialect
  breadth — F05's built-in CSV must stay comma-free inside cells, no CRLF, no padding) stay open
  non-blocking. **`B-04-07` — F03 commit + fresh-clone re-check, AUTHORIZED** (`phase-04: parse template
  from JSON and CSV [F03]`, **explicit paths only, never `git add -A`**); `B-04-01`, `B-04-02` (clone
  half), `B-04-03` and `B-04-04` (clone half) still due before the Phase 04 gate — **one clone closes
  all five**. **F04 is unblocked and current**; nothing merged, no tag, no `OWNER_APPROVED.md`, no
  code/test/git write by PM.
  *Round-1 record (superseded by the ACCEPT above):* the gate was **SEND BACK at rework loop 1 (DR-56)**
  on `D-04-F03-1` — QA **PASS WITH NOTES**, 0 blocker / 0 major, 1 minor in delivered code, AC-F03-1 …
  AC-F03-11 PASS, phase-04 runner **22 files / 581 tests — 580 pass / 1 fail**; the cell was assigned
  only when the first segment item declared no `distanceKm` (`:382-385`) and `parseDistanceCell`
  (`:390-393`) never validated, so `miles` / `fi\u0000ll` / an empty cell was **silently dropped** —
  REQ-F03-6's unconditional cell grammar + REQ-F03-3 "fail closed, do not strip". Ruled **fix now
  (R-01)** because an ACCEPT would need QA to weaken/delete its red test (forbidden; a QA suite cannot
  be red at a phase gate) or the card to drop the unconditional half of REQ-F03-6 (guardrail weakening);
  card amended (REQ-F03-6 clarification, **AC-F03-12**, the `taperWeeks` / `MAX_TAPER_WEEKS = 16` note);
  `B-04-05` / `B-04-06` opened; rework loop 1/3, not blocked.
- *Historical (the authorization that produced the pass above) —* **F03 QA authorization (DR-55,
  2026-12-17) — `G-04-F03-01` CLOSED; rework loop stayed 0 at that point.** The
  developer delivered F03 to the card (`packages/planner/src/parse-template.ts` 742 lines,
  `parse-template.test.ts` 53 tests, additive barrel + `index.test.ts` names → planner `src`
  **8 → 10**, runtime surface **4 → 6**; no `tests/**` edit) and measured **phase-04 runner 337 tests
  — 326 pass / 11 fail**, `tests/f01` **77/78**, `pnpm test` **60 files / 1759 tests** ×4 `NODE_ENV`
  (planner **5 / 274**), lint/typecheck (8 `Done`) /format/build green, `tests/f04` 121/121,
  `tests/phase-02` **265/265**. **All 11 reds are QA-owned point-in-time pins, not defects:** 6
  card-named `tests/phase-04/f01-planner-skeleton-and-workspace-links/**` reds (exact `SRC_FILES`
  8 → 10 both arms, the exact production/colocated module lists, exact runtime surface 4 → 6, the
  guard-bite baseline leg, and the **DR-54** import arm) **plus 5 in
  `tests/phase-04/f02-pace-tokens-and-expressions/**` that the card never named** (`f02-barrel`
  exact runtime surface 4 → 6, both arms; `f02-scope-boundary` exact flat 8 → 10 in two arms and
  `ALLOWED_PRODUCTION_PATHS` needing `parse-template{,.test}.ts`) — the same class as
  **`G-04-F02-01` / DR-53**, because the F02 suite was written after DR-53 C was adopted. **DR-55
  (standing, current and remaining F03–F06 features):** QA may update **any and all earlier
  phase-04 QA pin files** (f01, f02 … f0N for every `M < N`) in a feature's QA pass so each feature
  extends the exact sets, runtime surfaces, purity/scope pins and barrel arrays its contract needs —
  **QA-only, scoping-only, stricter, no PM round trip** — under five mandatory conditions: **(1)
  exact sets** (flat exact `toEqual`/`deepStrictEqual`/`length`; no wildcard, `>=`, "at least", or a
  set derived from the filesystem or the module's own exports); **(2) no deletions, skips or
  loosening** (no `skip`/`todo`/`only`, no early return, no swallow, no tolerance/threshold/timeout
  change, no allowlist widening, no non-point-in-time assertion touched); **(3) pin new symbols**
  (every runtime symbol the card enumerates, in every exact array; every new file in every exact
  set); **(4) preserve bite controls** (still biting on a removed **or** extra entry); **(5) report
  diffs** (before → after per assertion in the QA test report; the PM gate reviews the diff).
  Anything outside (1)-(4) → **QA stops and reports**; PM rules. **DR-53 C stays satisfied and is
  superseded as an enumeration.** The blanket bullet is in the **F03, F04, F05 and F06** cards (F07
  needs none — README only). The **DR-54** fix (`B-04-04`) is folded into the F03 QA pass; expected
  green: `tests/f01` **78/78**, `tests/f04` 121/121, `tests/f05` **89/89** zero `not ok`,
  `tests/phase-02` **265/265** zero `not ok`, phase-04 runner **green as measured** (337 + QA's new
  F03 tests, ×3, zero flakes). **No F03 commit while the gate was pending** (now ACCEPT → `B-04-07`);
  `B-04-01` … `B-04-04`
  still due before the Phase 04 gate.
- **F02 ACCEPT at rework loop 0 (DR-54)** — gate
  `docs/reports/phase-04/features/F02-pace-tokens-and-expressions-gate.md`; QA **PASS WITH NOTES**,
  **0 blocker / 0 major**, **1 minor `D-04-F02-1`** (pre-existing **QA-owned** guard overreach in an
  F01 pin — **not F02 code**), **AC-F02-1 … AC-F02-8 all PASS**, F02 QA suite
  `tests/phase-04/f02-pace-tokens-and-expressions/**` **6 files / 281 tests ×3 green, 0 flakes**.
  Delivered `packages/planner/src/{pace-token,expression}{,.test}.ts` + additive barrel and
  `index.test.ts` names: `packages/planner/src` **4 → 8** files, runtime surface
  `['PLANNER_LIMITS']` → **1 → 4** (`parsePaceToken`, `parseExpression`, `evaluateExpression`); a
  single anchored pace regex (eight tokens, signed offset **1…600 s**, `null` for everything else,
  never throws/coerces), a hand-written recursive-descent expression parser over the **closed
  six-variant** `ExpressionNode` union (the DR-53 D `binary` node included; `max`/`min` ≥ 2 args,
  `round` exactly 1; 500-char length, depth 8; no `eval`/`Function`/dynamic `RegExp`, **zero
  imports** — the `PLANNER_LIMITS` values are mirrored module-locally and pinned behaviourally) and a
  pure `typeof`-first evaluator with **no precedence logic** (`2 + 3 * 4` = 14 through the tree) that
  fails closed with `RangeError` (never `TypeError`, incl. malformed `binary`) and mutates nothing;
  the developer edited no `tests/**` file and flagged both gaps before the gate. Measured (QA-run):
  install 0, lint 0, `pnpm typecheck` **8** `Done`, `pnpm test` **59 files / 1704 tests** ×4
  `NODE_ENV` (planner project **4 / 219**: config 15, index 5, pace-token 73, expression 126),
  format 0, build = pinned baseline, `tests/f01` **78/78**, `tests/f04` **121/121**
  (`dependency-contract` 8/8), **`tests/f05` 89/89 with zero `not ok`** (`D-04-F01-01` closure — the
  `B-04-02` working-tree half), Phase 02 `node --test` **265/265** zero `not ok` + isolated Vitest
  **47 / 2371**, isolated Phase 03 QA **44 / 742** + `node --test` **71 suites / 207 tests** zero
  `not ok`, phase-04 runner **11 files / 337 tests — 336 passed, 1 failed (`D-04-F02-1`)**.
  **DR-53 confirmed in writing** (DR-54 C): the five QA-only test edits are scoping-only, additive and
  stricter; **DR-53 C** is in F03/F04/F05/F06 (plus the DR-54 bullet added to F03); **DR-53 D** is
  satisfied by the delivered six-variant AST (no precedence logic, malformed `binary` → `RangeError`)
  and by QA's exact deep-equality pins; notes N-01 … N-07 ruled (**N-05** cosmetic describe-title fix
  authorized, **N-07** DR-53 A's red count six → **seven** measured); **`G-04-F02-01` CLOSED**, **no
  rework loop consumed**. **`D-04-F02-1` — fixed now, QA-only (DR-54), NOT backlog-only:** the
  `f01-package-and-purity.test.ts` import arm scanned raw text and false-positived on the string
  literals AC-F02-4 requires (`require("fs")` / `import("fs")` in `expression.test.ts`); the
  authorized form is **TypeScript-AST import detection** (`ImportDeclaration` / `ExportDeclaration`
  specifiers, `ImportEqualsDeclaration` external refs, `import()`/`require()` `CallExpression`
  nodes) over the same exact 8-file set — string literals ignored by construction, **stricter**;
  naive literal-stripping rejected as vacuous; a bite control required (a real `import 'fs'` written
  as code still fails) plus the cosmetic title correction. Closure: F01 phase-04 suite **56/56**,
  phase-04 runner green (337 expected, reported as measured) ×3, `tests/f01` **78/78** — **before the
  Phase 04 gate** → **`B-04-04`**. **`B-04-03`** — F02 uncommitted at gate time; commit
  `phase-04: pace tokens and expression parser [F02]` **AUTHORIZED** (explicit paths only, never
  `git add -A`; the DR-54 fix preferably its own commit `phase-04: AST import detection in F01 QA
  guard [gate]`) plus the QA fresh-clone re-check (clone clean; install 0; lint 0; format 0;
  `pnpm typecheck` **8** `Done`; `pnpm test` **59 / 1704** ×4 `NODE_ENV`, planner **4 / 219**; build =
  pinned baseline; `test:e2e` 0; `tests/f01` **78/78**, `tests/f02` 38/38, `tests/f03…f07`
  **398/398** sequential → Phase 01 **514/514**, `tests/f04` **121/121**, `tests/f05` **89/89**;
  `tests/phase-02` **265/265** zero `not ok` + isolated **2371/2371**; Phase 03 isolated **742** +
  node **207**; Phase 04 isolated **11 / 337**, green with the DR-54 fix). **`B-04-01`**,
  **`B-04-02`** (clone half), **`B-04-03`** and **`B-04-04`** must all close before the Phase 04
  gate; **one clone closes the first three**.
- *Phase 03 record (closed — approved 2026-12-17; see `docs/reports/phase-03/OWNER_APPROVED.md`):*
  **Phase 03 (roadmap phase 3 of 23) — `awaiting_owner`, phase complete (stopped for owner
  review)** — **all six features ACCEPT** (F01–F05 at rework loop 0, **F06 ACCEPT at rework loop 1,
  round 2**); **QA Phase 03 full regression PASS, 0 defects, clean clone at `bfc0c0d`**;
  **`phase-report.md` + `phase-gate.md` written (DR-48)**; **owner gate REQUIRED; no
  `OWNER_APPROVED.md`, nothing merged into `integration`, no milestone tag** (`m1-ready` is only
  eligible after Phase 11 owner approval); **`OA-06`** opened for the owner's confirmations. Branch
  `phase-03-fitness-model`,
  created from
  `integration` after the Phase 02 owner approval (`docs/reports/phase-02/OWNER_APPROVED.md`,
  2026-12-17, "Approved. Continue to next phase. Recorded defaults accepted as documented.",
  authorized phase 03) at `bfc0c0d` (`phase-03: volume readiness [F06]`; six Phase 03 commits
  `59dbb3a` F01 · `377ecd8` F02 · `ee437ba` F03 · `7683733` F04 · `20631fb` F05 · `bfc0c0d` F06). Plan
  `docs/reports/phase-03/plan.md`, state
  `docs/reports/phase-03/state.md` (`awaiting_owner`), report
  `docs/reports/phase-03/phase-report.md`, gate `docs/reports/phase-03/phase-gate.md`, QA regression
  `docs/reports/phase-03/phase-regression-report.md`, six feature cards
  `docs/reports/phase-03/features/F01…F06-*.md`, decisions **DR-37 … DR-48** (DR-46 / DR-47 / DR-48
  written at this gate — regression note **N-R-01** fixed), backlog **`B-03-01`** (README drift →
  Phase 4 card), **`B-03-03`** (48 h bracket reachability → Phase 9 screen), **`B-03-05`**
  (build-bearing suites run sequentially), **`B-03-06`** (the `Symbol`/`TypeError` class — `D-03-F03-1`
  plus the `baseline.ts` and `feasibility.ts` guard sites; minor, backlogged not reworked,
  non-blocking) and **`B-03-11`** (forward note to the Phase 4 `generatePlan` card) stay open
  non-blocking; **`B-03-02`, `B-03-04`, `B-03-07`, `B-03-08`, `B-03-09` and `B-03-10` are CLOSED** on
  the clone at `bfc0c0d`. **F01, F02, F03, F04, F05 and F06 ACCEPT (F01–F05 at rework loop 0, F06 at
  rework loop 1 round 2); no feature in progress, no blocker.** Phases 01 and 02 are closed and
  approved (`m1-ready` is only eligible after
  Phase 11 owner approval; no tag exists yet).
- **F06 — ACCEPT at rework loop 1 (round 2)** (`docs/reports/phase-03/features/F06-volume-readiness-gate.md`;
  QA verdict **PASS WITH NOTES**, **0 blocker / 0 major / 0 minor**, **`D-03-F06-1` CLOSED**, **8/8
  ACs PASS**; `D-03-F06-2` closed in the round-1 QA pass and accepted at the round-1 gate). Delivered
  `packages/fitness/src/volume.ts` (**283** lines, imports nothing — `VolumeReadinessProfile`,
  `VolumeReadinessConstraints`, `VolumeReadiness`, `volumeReadiness`, module-private
  `weeksForVolume`/`weeksForLongRun`/`roundShare`/`assert*` guards + `PERCENT_SCALE`/`SHARE_SCALE`/
  `HALF_UNIT`/`NO_WEEKS` **plus the rework's four guards**), `src/volume.test.ts` (**88** colocated
  tests, was 79), two barrel lines and the additive `'volumeReadiness'` name in `src/index.test.ts`
  (**eight** names); `packages/fitness/src` = exactly **16** files. **Rework 1 (DR-46 R-01) landed
  exactly its allowed scope:** guard (a) `1 + maxWeeklyIncreasePct / PERCENT_SCALE === 1` in
  `weeksForVolume` (tolerance-free, **no `1e-14` literal**), guard (b)
  `!Number.isFinite(peakWeeklyKm / avgWeeklyKm4w)`, guard (c)
  `!Number.isFinite((peakLongRunKm - longestRecentRunKm) / longRunStepKm)`, and the final
  finite-result invariant on both week counts — all `RangeError` naming the argument and the received
  value; **no export / signature / file-set change** (`src` **16**, runtime surface **8** names), no
  `Math.log1p`, no formula rewrite, no clamp (grep for
  `1e-14|log1p|1.1|1e-15|1e-13|MAX_VALUE|MAX_SAFE` → no matches), the two conditional guards still
  accept `0`/negative/`Number.MIN_VALUE`/`1e-15` while the target is flat, nothing in `tests/**`
  edited by the developer. QA round-2 evidence (as measured): the **two-sided repro** — the three
  R-01 repro calls **returned `Infinity`** against the pre-rework mirror of `volume.ts` and **throw
  `RangeError`** naming the argument + value against the delivered code (QA's new pin file 8 failed /
  9 passed on the mirror → **17/17** delivered); **finiteness, not magnitude** (`maxWeeklyIncreasePct`
  `1e-13` succeeds, `avgWeeklyKm4w` `1e-9` → `peakWeeklyKm` `1e9` @10 % → **435** weeks,
  `longRunStepKm` `1e-9` → **18e9** weeks, `1e300/1e-8` finite succeeds / `1e300/1e-9` throws); a
  **175**-call valid grid + a **10 000**-case seeded extreme-magnitude sweep → **0** non-finite fields
  in any of the eleven fields, guard counters (a)/(b)/(c) 2 801 / 1 797 / 819, **0** unexpected throws;
  every round-1 value unchanged (owner scenario `toEqual` 9 / 18 weeks, `missingWeeks` 0, `ready`
  true, share **0.682**, flag true; 8-week case `missingWeeks` 10 **with the flag true**; AC-F06-4
  table; share edges; the 72-test invalid-input matrix; determinism + 8-combination `NODE_ENV` × `TZ`
  byte-identity; purity/source scans **14/14**; the 10 000 seeded oracle cases, pools bounded and
  counters not weakened; barrel identity + exact eight-name surface; `tsc` probes). **F06 QA 8 files
  / 148 tests** ×3 isolated, **Phase 3 QA 44 files / 742 tests** ×3 isolated, `node --test` **71
  suites / 207 tests** ×3 with **zero `not ok`** (**38** F06); `tests/f01` **77/77**, `tests/f02`
  38/38, `tests/f03…f07` **398/398** sequential (Phase 01 total **513/513**); `tests/phase-02` 2371
  Vitest + **264/264** `node --test`; `pnpm test` **56 files / 1486 tests** ×4 `NODE_ENV`
  (`packages/fitness` **8 / 347**), `pnpm typecheck` **8** `Done`, `pnpm lint`/`format:check` 0, build
  = pinned baseline. **Mutation controls: targeted 7-control set for the rework hunks only — 6 killed
  (guards (a)/(b)/(c) removed, the forbidden `1e-14` tolerance form, a magnitude ceiling instead of
  finiteness), 1 equivalent survivor (M05, the defensive final invariant; note N8) — NO overall F06
  mutation score is claimed** (the round-1 28-mutant harness has no complete run). Accepted in this
  pass: the seven round-1 QA-owned pin adaptations (`tests/f01` exact `src` **14 → 16**; five
  `f0N-package-contract.test.mjs` suites at **16** incl. `length`; five barrel arrays **7 → 8**
  names), the dev-owned `index.test.ts` additive name, QA's new
  `f06-nonfinite-guard.acceptance.test.ts` (**17** tests), notes N7-N12 ruled. **Records DR-47.**
  **F06 is uncommitted → `B-03-10` now AUTHORIZED** (commit `phase-03: volume readiness [F06]`,
  explicit paths only, never `git add -A`) + QA fresh-clone re-check (one clone also closing
  `B-03-02`, `B-03-04`, `B-03-07`, `B-03-08`, `B-03-09`), then **Phase 03 completion**. **All six
  Phase 03 features ACCEPT; F01–F05 do not reopen; no owner approval implied, no milestone tag.**
- *Round-1 record (superseded) — **F06 was SEND BACK at rework loop 1 on `D-03-F06-1`*** (`docs/reports/phase-03/features/F06-volume-readiness-gate.md` §History
  — the gate **and** rework instruction R-01; QA verdict **PASS WITH NOTES**, **0 blocker / 0 major /
  1 minor open**, 8/8 ACs "pass with the noted edge", **mutation controls not run** — tool permission
  denial, accepted as a limitation, no mutation score may be claimed). Delivered
  `packages/fitness/src/volume.ts` (249 lines, imports nothing — `VolumeReadinessProfile`,
  `VolumeReadinessConstraints`, `VolumeReadiness`, `volumeReadiness`, module-private
  `weeksForVolume`/`weeksForLongRun`/`roundShare`/`assertFiniteNumber`/`assertFiniteNonNegative`/
  `assertPositiveFinite`/`assertWeeksAvailable` + `PERCENT_SCALE`/`SHARE_SCALE`/`HALF_UNIT`/
  `NO_WEEKS`), `src/volume.test.ts` (**79** colocated tests), two barrel lines and the additive
  `'volumeReadiness'` name in `src/index.test.ts` (**eight** names); `packages/fitness/src` = exactly
  **16** files. QA evidence: owner scenario `toEqual` (9 / 18 weeks, `missingWeeks` 0, `ready` true,
  share **0.682**, flag true), the 8-week case (`missingWeeks` 10 **with the flag true** — the +10 %
  rule never relaxed), the AC-F06-4 table (20→40 @10 % 8 / @20 % 4, 20→25 3, 50→60 2; long run 12→30
  at step 1/2/0.5/5 → 18/9/36/4), share edges (30/50 with 0.6 unflagged, 601/1000 and 30/30 flagged,
  round-before-compare), the 72-test invalid-input matrix (conditional guards accepted while flat,
  script payloads and `null`/`undefined`/`true`/`{}` casts → `RangeError`, no `TypeError`),
  determinism + 8-combination `NODE_ENV` × `TZ` byte-identity, purity/source scans with bite samples,
  10 000 seeded oracle cases, barrel identity + exact eight-name surface, `tsc` positive/negative
  probes; Phase 3 QA **43 files / 725 tests** ×3 isolated (**131** F06) + `node --test` **71 suites /
  207 tests** with zero `not ok` (**38** F06); `tests/f01` **77/77**; `tests/phase-02` 2371 Vitest +
  **264/264** `node --test`; `pnpm test` **56 files / 1477 tests** ×4 `NODE_ENV` (`packages/fitness`
  **8 / 338**), `pnpm typecheck` **8** `Done`, `pnpm lint`/`format:check` 0, build = pinned baseline.
  **`D-03-F06-1` (PM-confirmed IEEE-754 arithmetic):** three guard-valid classes return
  **successfully with `Infinity`** — `maxWeeklyIncreasePct` in `(0, ≈1.11e-14]` makes `1 + pct/100
  === 1` → `Math.log(1) === 0`; `avgWeeklyKm4w: Number.MIN_VALUE` overflows `peakWeeklyKm /
  avgWeeklyKm4w`; `longRunStepKm: Number.MIN_VALUE` overflows `remainingKm / longRunStepKm` —
  breaching REQ-F06-8 ("No `NaN`, no `Infinity`, no negative week count"), AC-F06-6 ("no
  `NaN`/`Infinity`/negative week count in a successful result") and `volume.ts:110`. **Records
  DR-46:** SEND BACK, **fail closed with `RangeError`** — not a clamp (F05 `B-03-03` "no clamp"
  precedent; the card's own `avgWeeklyKm4w: 0` → `RangeError` ruling), not a `Math.log1p`/formula
  rewrite (REQ-F06-3 states the formula literally; the developer must stop and report if they prefer
  it), condition expressed tolerance-free (`1 + pct/PERCENT_SCALE === 1`, **no `1e-14` literal**), no
  new upper bounds, the two conditional guards unchanged, finite-but-huge answers still accepted
  (QA's `1e-9 → 1e9` pair → **435 / 1e9** weeks is the bite proof that the boundary is **finiteness,
  not magnitude**). Allowed Files: `volume.ts`, `volume.test.ts`, the dev report's "## Rework 1"
  section only — **not** `index.ts`/`index.test.ts` (`src` stays **16**, runtime surface stays **8**),
  nothing in `tests/**`. Accepted in this pass, no action: `D-03-F06-2` **CLOSED** in QA (the
  `peakWeeklyKm: 0` / `peakLongRunKm: 0` assertion gap + negative control, no production change), the
  **seven QA-owned pin adaptations** (`tests/f01` exact `src` **14 → 16**; five
  `f0N-package-contract.test.mjs` suites at **16** incl. `length` assertions; five barrel arrays
  **7 → 8** names), the dev-owned `index.test.ts` additive name, note N2 comment-only correction.
  Notes N1-N4/N6 accepted; **N5** → **`B-03-11`** (Phase 4 seeding / non-degenerate constraints).
  **F06 is uncommitted and no commit is authorized while the gate is SEND BACK → `B-03-10`. F06 is
  not accepted; F01–F05 do not reopen.**
- **F05 — ACCEPT at rework loop 0** (`docs/reports/phase-03/features/F05-feasibility-gate.md`; QA
  **PASS WITH NOTES**, **0 blocker / 0 major / 0 minor**, **8/8 ACs PASS**, **20/20 mutation
  controls killed**, scratch mirror only). Delivered `packages/fitness/src/feasibility.ts`
  (`FeasibilityLabel = 'realistic' | 'ambitious' | 'unlikely'`, `BGoalRow`, `Feasibility`,
  `feasibility(currentVdot, goalDistance, goalTime, weeksAvailable, config = FITNESS_CONFIG)` —
  `goalVdot = vdotFromResult(goalDistance, goalTime)`, `neededGain = goalVdot - currentVdot`,
  `neededRate = neededGain / weeksAvailable` all **unrounded**, `classifyRate` with `neededRate <= 0
  → 'realistic'` then `<= config.realisticMaxRate` → `'realistic'`, `<= config.ambitiousMaxRate` →
  `'ambitious'`, else `'unlikely'`, `buildBGoalTable` over `config.bGoalRates` at the four
  `config.predictionDistancesM` via `equivalentTime`, module-private `resolveConfig` /
  `assertCurrentVdot` / `assertGoalDistance` / `assertGoalTime` / `assertWeeksAvailable` throwing
  `RangeError` naming argument and value, `MAX_DISTANCE_M = 200_000` and `MAX_TIME_S = 604_800` as
  the DR-18 bounds mirroring `vdot.ts`), `src/feasibility.test.ts` (54 colocated tests), two barrel
  lines (one value + one typed line for the three types) and the **DR-41 A** additive name in
  `src/index.test.ts` (`'feasibility'`; runtime surface now exactly `['FITNESS_CONFIG',
  'equivalentTime','feasibility','selectBaselineVdot','smoothVdot','trainingPaces','vdotFromResult']`
  — seven names). `packages/fitness/src` = exactly **14** files;
  `package.json`/`tsconfig.json`/`pnpm-lock.yaml` unchanged. Evidence (QA-run): the Phase 3 headline
  — `feasibility(vdotFromResult(21097.5, 8542), 42195, 14400, 30)` → `label === 'ambitious'`,
  `goalVdot` 37.904316 (Δ 0.004 vs 37.90, band 0.05), `neededGain` 8.179544 (Δ 0.00046 vs 8.18, band
  0.1), `neededRate` 0.272651 (Δ 0.00005 vs 0.2727, band 0.002), five rows at `[0.1, 0.15, 0.2,
  0.25, 0.3]`; Appendix C row 8 marathon column **16 223 / 15 647 / 15 113 / 14 615 / 14 149**
  (Δ 0 s, ±1 s) and `vdotAfterWeeks` 32.7248 … 38.7248 (Δ ≤ 0.025), half/10K/5K columns Δ 0 s, strict
  per-row ordering, table independent of the goal (3 goals share it); the four label boundaries on
  both sides (exactly 0.15 → `'realistic'`, `0.1500000012` → `'ambitious'` — the **unrounded**
  comparison proven, exactly 0.30 → `'ambitious'`, `0.30001` → `'unlikely'`, zero gain →
  `'realistic'`), negative gain (`v0, 5000, 2400, 30` → −8.048) → `'realistic'` with five finite
  rows; three config overrides change only the label/row count (`goalVdot`/`neededGain`/`neededRate`
  identical by `toBe`), `null` cast and `undefined` fall back to `FITNESS_CONFIG`, frozen config
  unchanged; the full AC-F05-6 `RangeError` matrix (weeks `0/-1/1.5/2.5/-0.5/-0/NaN/±Infinity`,
  distance `200 001`/`1e9`, time `604 801`, script payloads, `null`/`undefined`/boolean casts) with
  endpoints **1 m** / **200 000 m** / **604 800 s** accepted; fresh objects, no leak from a mutated
  result, **8**-combination `NODE_ENV` × `TZ` child-process byte-identity, source scan (no threshold
  literal, no rate-list array literal, **only the three label ids** as quoted literals) and purity
  scan over all 14 src files, **10 000** seeded property cases against an independent oracle with 0
  failures; Phase 3 QA **36 files / 594 tests** ×3 isolated (F05 **8 files / 100 tests**) +
  `node --test` **169/169** ×3 (**38** F05) with zero `not ok`; `tests/f01` **77/77**;
  `tests/phase-02` / `tests/f02…f07` **not re-measured and not invalidated** (only
  `packages/fitness/src`, `tests/f01/workspace-contract.test.mjs` and `tests/phase-03/**` changed); 
  `pnpm test` **55 files / 1398 tests** ×4 `NODE_ENV` (`packages/fitness` 7 files / 259 tests),
  `pnpm typecheck` **8** `Done`, `pnpm lint` / `format:check` 0, build = pinned baseline. Records
  **DR-45** (**A** accept evidence; **B** the **nine** QA-owned pin adaptations confirmed in writing
  — exact `src` **12 → 14** in `tests/f01/workspace-contract.test.mjs` (56/57 → 57/57) and in the
  four earlier package-contract suites (`F01_`/`F02_`/`F03_`/`F04_SRC_FILES`, the f04 suite's
  `RUNTIME_SURFACE` 6 → 7; 68/73 → 73/73); the four earlier barrel arrays **6 → 7** names
  (`feasibility`; 22/26 → 26/26); **no barrel-line regex edit needed** (DR-43 C held; DR-44 B's
  predicted F04 pins were exactly the reds) — plus the **F06 card amendment** ("seven names at F06"
  → **eight**, earlier-suite set stated as **five**); **C** assumptions 1-7 confirmed (module-private
  `resolveConfig` without widening the signature; zero/negative rate short-circuited to
  `'realistic'` per the literal REQ-F05-3 sentence; thresholds/rates/distances only from the config
  with `200_000`/`604_800` as named DR-18 bounds; `predictionDistancesM` read **by position** —
  forward note: Phase 4 keeps the four ascending distances; `equivalentTime` called without a config
  argument because that is F02's contract; message naming; no extra export); **D** notes — **N1**
  verbatim value echo in `RangeError` messages **confirmed as the contract** → **`B-03-06`
  extended** to the four `feasibility.ts` guard sites (not reworked), **N2** unphysical guard-valid
  inputs fail closed through `equivalentTime`'s `RangeError`, no clamp → **`B-03-03` updated**, 
  **N3** `tests/f01` clean-copy timing → `B-03-05` sequential rule, red-first note accepted;
  **E** **`B-03-09` authorized**). **F05 is uncommitted → `B-03-09`** (commit `phase-03: feasibility
  label and B-goal table [F05]`, explicit paths only, never `git add -A`, then QA's fresh-clone
  re-check — **one clone recommended, closing `B-03-02`, `B-03-04`, `B-03-07`, `B-03-08` and
  `B-03-09`**). **F05 does not reopen.**
- **F04 — ACCEPT at rework loop 0** (`docs/reports/phase-03/features/F04-baseline-vdot-gate.md`;
  QA **PASS WITH NOTES**, **0 blocker / 0 major / 0 minor**, **8/8 ACs PASS**, **20/20 mutation
  controls killed**). Delivered `packages/fitness/src/baseline.ts` (`RunResultLike`,
  `BaselineConfidence`, `BaselineVdot`, `selectBaselineVdot(results, now)` — inclusive 56-day window
  from `FITNESS_CONFIG.baselineWindowWeeks`, highest VDOT among in-window all-out results, tie chain
  VDOT → later date → earlier index, `stale` fallback to the most recent result **of any kind** with
  tie chain later date → higher VDOT → earlier index, `null` on an empty or all-future list,
  future-dated results ignored, unrounded VDOT, chosen result by reference — and
  `smoothVdot(oldVdot, measuredVdot, isRace)` — race replaces exactly, otherwise the configured
  0.7/0.3 blend; module-private `keepHigherVdot` / `keepMoreRecent` / `assertPositiveFinite` /
  `dayNumberOf` / `isLeapYear` / `lengthOfMonth` / `daysBeforeYear`, dates validated **component by
  component** with pure integer civil-calendar arithmetic and **no `Date` token** — DR-44 C),
  `src/baseline.test.ts` (69 colocated tests), four barrel lines (two values + three types) and the
  **DR-41 A** additive names in `src/index.test.ts` (`'selectBaselineVdot'`, `'smoothVdot'`; runtime
  surface now exactly `['FITNESS_CONFIG','equivalentTime','selectBaselineVdot','smoothVdot',
  'trainingPaces','vdotFromResult']`). `packages/fitness/src` = exactly **12** files;
  `package.json`/`tsconfig.json`/`pnpm-lock.yaml` unchanged. Evidence (QA-run): the Appendix A owner
  result → `stale` with `vdot === vdotFromResult(21097.5, 8542)` inside ±0.05 of **29.72** and
  `result` by identity; the inclusive 56/57-day window (both directions) plus `now` / `now + 1` /
  leap-day / year-boundary edges and 50 candidates; **10 000/10 000** seeded property cases against an
  independent oracle; future-dated results ignored (older valid candidate → `measured`, future-only →
  `null`, future corrupt numbers never read); 63 date-validation tests (all seven AC vectors + 15
  further invalid strings, `RangeError` naming the value for `now` **and** `result.date`, empty list
  still validates `now`, 48-check month sweep for leap 2024 and common 2026, century rule,
  `'2026-02-30'` rejected while the real `'2026-03-02'` is accepted, `9999-12-31` accepted /
  `0000-12-31` rejected); `smoothVdot(30, 33, false)` = **30.9** and `(30, 33, true)` = **33**
  exactly, the full `RangeError` matrix on both sides and both `isRace` values; deep-frozen
  immutability, `Object.is` determinism, **8**-combination `NODE_ENV` × `TZ` identity, purity scan
  over all 12 src files; Phase 3 QA **28 files / 494 tests** ×3 isolated + `node --test` **131/131**
  ×3 (F04 **34/34**), zero `not ok`; `tests/f01` **77/77**, `tests/f02` 38/38, `tests/f03…f07`
  **436/436** (`--test-concurrency=1`); `pnpm test` **54 files / 1344 tests** ×4 `NODE_ENV`,
  `pnpm typecheck` **8** `Done`, `pnpm lint` / `format:check` 0, build = pinned baseline. Records
  **DR-44** (**A** accept evidence; **B** the **seven** QA-owned pin adaptations confirmed in writing
  — `tests/f01` `src` 10 → 12, `F01_`/`F02_`/`F03_SRC_FILES` 10 → 12, the three earlier barrel
  arrays 4 → 6 names, **no barrel-line regex edit needed** (DR-43 C held) — plus the card arithmetic
  corrections ("five names at F04" → six, F05's "six names" → seven); **C** the no-`Date` integer
  civil-calendar arithmetic **confirmed** over the card's `Date.UTC` suggestion with a forward rule
  that no later QA scan may require a `Date.UTC` literal; **D** notes N1-N3 ruled — N1 the
  `Symbol`/`TypeError` class → **`B-03-06` extended** to the two `baseline.ts` guard sites, N2 a
  future-dated result's date is validated before its numbers are ignored **confirmed as the
  contract**, N3 → `B-03-08`; **E** `B-03-08` authorized). `tests/phase-02` guards **not re-measured
  and not invalidated** by F04 (only `packages/fitness/src` changed). **F04 was uncommitted at gate
  time → `B-03-08`; the commit landed at `7683733`** (`phase-03: baseline VDOT selection and
  smoothing [F04]`) — only QA's fresh-clone re-check remains, discharged by the clone in `B-03-09`.
  **F04 does not reopen.**
- **F03 — ACCEPT at rework loop 0** (`docs/reports/phase-03/features/F03-training-paces-gate.md`;
  QA **PASS WITH NOTES**, **0 blocker / 0 major / 1 minor `D-03-F03-1`**, **8/8 ACs PASS**, **10/10
  mutation controls killed**). Delivered `packages/fitness/src/paces.ts` (`TrainingPaces` +
  `trainingPaces` — the four fraction paces solved from §3.2's quadratic with the fractions read only
  from `FITNESS_CONFIG`, `1000 / v * 60` in one `paceFromVelocity`, half-up `Math.floor(x + 0.5)` in
  one `roundHalfUp`, `marathon = roundHalfUp(equivalentTime(vdot, 42_195) / 42.195)` reusing F02 and
  never bisecting again, module-private `assertVdot` / `assertWholePace` `RangeError` guards),
  `src/paces.test.ts` (28 colocated tests), two barrel lines (value + `TrainingPaces` type) and the
  DR-41 A additive name in `src/index.test.ts` (runtime surface now exactly `['FITNESS_CONFIG',
  'equivalentTime', 'trainingPaces', 'vdotFromResult']`). `packages/fitness/src` = exactly **10**
  files; `package.json`/`tsconfig.json`/`pnpm-lock.yaml` unchanged. Evidence (QA-run):
  `trainingPaces(29.7)` = **526 / 443 / 415 / 387 / 356 / 337** (deviations 0/0/0/0/+1/+1 vs printed
  Appendix C row 3, all inside **±2 s/km** — the mandated half-up rounding, never tuned to printed
  strings) and `trainingPaces(37.9)` = **437 / 366 / 341 / 319 / 293 / 277** **exact**; the §3.3b
  composition from `vdotFromResult(21097.5, 8542)` = 29.72 ±0.05; strict `easySlow > easyFast >
  marathon > threshold > interval > repetition` on the `{15,20,29.7,37.9,50,70}` grid **and** 10 000
  seeded VDOTs; monotonicity 40 vs 30 + 10 000 `vdot → vdot+0.25` pairs; the full AC-F03-6
  `RangeError` matrix plus 10 non-number casts, script payloads and extreme finite VDOTs (`1e21`,
  `Number.MAX_VALUE`); `NODE_ENV` × `TZ` **8**-combination byte-identity; Phase 3 QA **22 files / 365
  tests** ×3 isolated + F03 `node --test` **31/31** ×3 (F01+F02 **66/66**), zero `not ok`;
  `tests/f01` **77/77**, `tests/f02` 38/38, `tests/f03…f07` **398/398** (`--test-concurrency=1`),
  `tests/phase-02` **264/264**; `pnpm test` **53 files / 1275 tests** ×4 `NODE_ENV`, `pnpm typecheck`
  **8** `Done`, `pnpm lint` / `format:check` 0, build = pinned baseline. Records **DR-43** (A accept
  evidence; **B** `D-03-F03-1` → **`B-03-06`**, not reworked; **C** the five QA-owned guard
  adaptations confirmed, incl. the barrel-line regex `(?:type\s+)?` as scoping-only; **D** QA's four
  test corrections accepted; **E** notes N1-N6 ruled; **F** `B-03-07` authorized). **F03 is
  uncommitted → `B-03-07`** (commit `phase-03: training paces from VDOT [F03]`, explicit paths only,
  then QA's fresh-clone re-check — **one clone recommended, closing `B-03-02`, `B-03-04` and
  `B-03-07`**). **F03 does not reopen.**
- **F02 — ACCEPT at rework loop 0** (`docs/reports/phase-03/features/F02-equivalent-time-gate.md`;
  QA **PASS WITH NOTES**, **0 blocker / 0 major / 0 minor**, **8/8 ACs PASS**, **21 mutants / 20
  killed / 1 equivalent (M09)**). Delivered `packages/fitness/src/equivalent-time.ts`
  (`equivalentTime` — pure 200-step bisection over `FITNESS_CONFIG`'s bracket `[1, 172 800]`,
  `mid = (lo + hi) / 2`, `lo = mid` when `vdotFromResult(d, mid) > vdot` else `hi = mid`, half-up
  whole seconds, both bracket failures `RangeError` naming `vdot` and `distance_m`, no clamp, no
  early exit; distance guards delegated to `vdotFromResult` — no second validation path),
  `src/equivalent-time.test.ts` (57 colocated tests), one barrel line, and the **DR-41 A** additive
  name in `src/index.test.ts` (`+5 / −1`; runtime surface now exactly `['FITNESS_CONFIG',
  'equivalentTime', 'vdotFromResult']`). `packages/fitness/src` = exactly **8** files;
  `package.json`/`tsconfig.json`/`pnpm-lock.yaml` unchanged. Evidence (QA-run): Appendix C rows 2
  and 5 **exact** (1855 / 3859 / 8542 / 17 516 and 1514 / 3142 / 6966 / 14 400, Δ 0 s); 36-cell
  inverse grid **0** nearest-second violations, worst deviations **0.07266** at 1 000 m (band 0.10)
  and **0.04311** at 5 000 m (band **0.05 unchanged**); 10 000 seeded rounding-bracket + reference
  cases; independent 200-step half-up reference exact on 36 + 14 + 10 000 cases (20-step probe
  differs); real bracket failures `equivalentTime(30, 1)` / `(5, 200_000)`; `NODE_ENV` × `TZ`
  **8**-combination byte-identity; Phase 3 QA **15 files / 277 tests** ×3 isolated + **66/66**
  `node --test` ×3 with zero `not ok`; `tests/f01` **77/77** (red before → green after QA's 6 → 8
  extension: 56/57 → 57/57, 38/39 → 39/39), `tests/f02` 38/38, `tests/f03…f07` **398/398**
  (`--test-concurrency=1`), `tests/phase-02` **264/264**; `pnpm test` **52 files / 1247 tests** ×4
  `NODE_ENV`, `pnpm typecheck` **8** `Done`, `pnpm lint` / `format:check` 0, build = pinned
  baseline. Records **DR-41** (pre-QA rulings, discharged) and **DR-42** (gate). **F02 is
  uncommitted → `B-03-04`** (commit `phase-03: equivalent race times by bisection [F02]`, explicit
  paths only, then QA's fresh-clone re-check — which also discharges `B-03-02`). **F02 does not
  reopen.**
- **F02 round 1 — DR-41 rulings (2026-12-17, pre-QA) — DISCHARGED by the F02 gate (DR-42).** All
  four rulings were applied and verified: the authorized edit landed exactly, the three QA-owned pins
  went red → green (`tests/f01` **77/77**), and the amended AC-F02-3 / AC-F02-5 were the criteria QA
  verified. Historical record. The round-0 dev report implemented
  `equivalentTime` to contract (bisection `[1, 172 800]`, exactly 200 steps, whole seconds,
  `RangeError` outside the bracket; 57 colocated tests; `pnpm lint`, `pnpm typecheck` **8** `Done`,
  `pnpm format:check`, `pnpm build` green) and stopped on one card omission plus two card-vs-math
  conflicts. PM ruled all three — **no rework** (no QA round has run; the omission is a **PM card
  defect**):
  - **(A) AUTHORIZED:** `packages/fitness/src/index.test.ts:28` is a **developer-owned** F01 barrel
    pin (`toEqual(['FITNESS_CONFIG','vdotFromResult'])`) that REQ-F02-7 necessarily breaks. It gains
    exactly `'equivalentTime'` — the exact array stays exact (stricter), nothing else changes; card
    Allowed Files + REQ-F02-8 amended. Expected after the edit: `pnpm test` **52 files / 1247
    tests** ×4 `NODE_ENV` green, `tests/f01` **76/77** (the single red is QA's `src`-set extension).
  - **(B) QA-owned pins re-confirmed:** `tests/f01/workspace-contract.test.mjs` exact `src` set
    **6 → 8**; `f01-package-contract.test.mjs` `F01_SRC_FILES` **6 → 8** (**expected red at 8
    files** — PM correction of dev Known Gap 5); `f01-barrel.acceptance.test.ts:21` array gains
    `equivalentTime`. Developer never edits `tests/**`.
  - **(C) AC-F02-3 amended:** binding criterion is now **tolerance-free nearest-second optimality**
    (36/36 cells); tolerance bands per distance — `≥ 5 000 m` **0.05 unchanged** (measured worst
    0.0431), `1 000 m` **0.10** (measured worst 0.0727; 0.05 is arithmetically unattainable at 1 km
    with whole-second output — §3.2 gradient ≈0.30 VDOT/s at VDOT 50, ≈0.56 at VDOT 70); the
    "two combinations outside the bracket" clause is **retired as vacuous** (0 of 36) and replaced
    by the two real bracket-failure cases `equivalentTime(30, 1)` / `equivalentTime(5, 200_000)`.
  - **(D) AC-F02-5 amended:** the **48 h** endpoint is reachable only from ≈72.7 km up (§3.2's
    `vo2(v)` is negative below ≈25.2 m/min) → asserted at **200 000 m**; a 48 h attempt at 5 000 m /
    42 195 m must throw `RangeError` (correct, not a defect) → forward note `B-03-03`.
  - **(E) Forward rule:** every card names developer-owned colocated point-in-time pins as well as
    QA-owned guard files — **F03…F06 cards pre-authorized** for their own runtime names
    (`trainingPaces`; `selectBaselineVdot`+`smoothVdot`; `feasibility`; `volumeReadiness`).

- **F01 — ACCEPT at rework loop 0, committed at `59dbb3a`** (`phase-03: fitness package skeleton,
  FITNESS_CONFIG and vdotFromResult [F01]`; fresh-clone re-check outstanding → `B-03-02`, discharged
  by the clone in `B-03-04`)
  (`docs/reports/phase-03/features/F01-package-skeleton-and-vdot-gate.md`): QA **PASS WITH NOTES**,
  **0 blocker / 0 major / 0 minor**, **9/9 ACs PASS**, **19 mutants / 19 killed**. Delivered
  `packages/fitness/src/config.ts` (`FitnessConfig` + the single deep-frozen `FITNESS_CONFIG`, 15
  contracted keys, widened types per DR-37), `src/vdot.ts` (`vdotFromResult` §3.2 exactly + DR-18
  `RangeError` guards, no clamp, never `NaN`/`Infinity`; DR-18 bounds stay **module-private**, not
  config-overridable — DR-40 N2), `src/index.ts` (barrel of two relative re-exports, `PACKAGE_NAME`
  retired) + 3 colocated test files (51 tests). `packages/fitness/src` = exactly **6** files;
  `package.json`/`tsconfig.json`/`pnpm-lock.yaml` unchanged (no dependency — DR-37). Evidence:
  Appendix C row 1 `29.72477198378049` (δ 0.0048) / row 4 `37.904316180851566` (δ 0.0043) ±0.05,
  8-row independent recomputation, monotonicity, deep freeze, 10-token threshold scan, 15-row
  `RangeError` matrix (`not TypeError`), 23-pattern purity scan, `NODE_ENV` × `TZ` **8**-matrix,
  Phase 3 QA **7 files / 99 tests** ×3 isolated + **39** `node --test` with zero `not ok`,
  `tests/f01` **77/77**, `pnpm test` **51 files / 1190 tests** ×4 `NODE_ENV`, `pnpm typecheck`
  **8** `Done`, build = pinned baseline.
- **F01 PM rulings (DR-40):** the `tests/f01` adaptation confirmed in writing (5 placeholder `it`s
  retired → 6 positive pins, `+117/−4`, measured **77** = 76 − 5 + 6, other packages
  byte-identical, MG1/MG2/MV11 bite); the AC-F01-5 **`0.8` scan rule** (a §3.2 formula constant is
  not a threshold → digit-aware boundaries `(?<![\w.])8(?![\w.])` / `(?<![\w.])200(?![\w.])` with
  12 positive + 7 negative bite controls, comments stripped, no pattern removed); notes N1-N6 ruled
  (N3 `PACKAGE_NAME`-absence pin accepted, N4 → **F02 card amended** to name
  `tests/phase-03/f01-…/**`, N5/N6 accepted).
- **Next action:** **STOP — owner review of Phase 03** (`awaiting_owner`; owner gate **REQUIRED**).
  Branch `phase-03-fitness-model` at `bfc0c0d`; **all six features ACCEPT**; **QA full regression
  PASS, 0 defects, clean clone at `bfc0c0d`**; `docs/reports/phase-03/phase-report.md` +
  `phase-gate.md` written (**DR-48**). The owner reads the gate / report / regression, answers
  **`OA-06`** (`docs/reports/owner-actions.md` §"Phase 03 owner review": DR-38 items 1-5 incl. the
  **0.15 / 0.30** label boundaries and the Appendix C composition, DR-37, DR-41 C/D incl. **0.10 at
  1 000 m**, DR-46/DR-47, `B-03-01`), then writes `docs/reports/phase-03/OWNER_APPROVED.md`
  (`Authorized next phase: 04`) or records notes in `docs/reports/owner-feedback.md`. **PM wrote no
  `OWNER_APPROVED.md`, merged nothing, tagged nothing, ran no deploy or secret command, and made no
  code, test or git change.** Rework loop **1** (F06, closed), not blocked; no escalation open.
- *Historical (discharged — Phase 03 is complete and `awaiting_owner`; see the "Next action" bullet
  immediately above):* **orchestrator commit F06 → QA fresh-clone re-check → QA Phase 03 full
  regression → PM phase completion** (the F06 gate was **ACCEPT at rework loop 1, round 2**,
  `docs/reports/phase-03/features/F06-volume-readiness-gate.md`; record **DR-47**; QA **PASS WITH
  NOTES**, 0 blocker / 0 major / 0 minor, **`D-03-F06-1` CLOSED**, 8/8 ACs PASS). (1) Orchestrator
  commits **`phase-03: volume readiness [F06]`** (**`B-03-10` AUTHORIZED** — explicit paths only, never
  `git add -A`, so `apps/web/.vite/`, `.openidea/` and the pre-existing `.commandcode/taste/taste.md`
  modification stay out): `packages/fitness/src/volume.ts`, `volume.test.ts`, `index.ts`,
  `index.test.ts` (the DR-41 A additive name `'volumeReadiness'`, **eight** names),
  `tests/f01/workspace-contract.test.mjs` (`src` **14 → 16**), the five earlier `tests/phase-03/f01…f05`
  package-contract + barrel acceptance suites (**seven → eight** names), `tests/phase-03/f06-volume-readiness/**`
  (incl. QA's new `f06-nonfinite-guard.acceptance.test.ts`, 17 tests), the F06 reports (card, dev
  report incl. "## Rework 1", test report incl. the round-2 addendum, gate) and the PM doc updates;
  `packages/fitness/package.json`, `packages/fitness/tsconfig.json` and `pnpm-lock.yaml` unchanged and
  out. (2) QA runs the **fresh-clone re-check** at that HEAD (expected numbers in `state.md` §"F06
  fresh-clone re-check": `pnpm test` **56 files / 1486 tests** ×4 `NODE_ENV`, `packages/fitness`
  **8 / 347**, `pnpm typecheck` **8** `Done`, build = pinned baseline, `tests/f01` **77/77**,
  `tests/f02` 38/38, `tests/f03…f07` **398/398** sequential, `tests/phase-02` **264/264 with zero
  `not ok`**, Phase 3 QA Vitest **44 files / 742 tests**, `node --test` **71 suites / 207 tests** with
  zero `not ok`) — **one clone discharging `B-03-02`, `B-03-04`, `B-03-07`, `B-03-08`, `B-03-09` and
  `B-03-10`** (the F05 commit is at `20631fb`). (3) QA runs the **Phase 03 full regression**
  (current + earlier phases; the phase-02 Vitest runner isolated, build-bearing suites sequential,
  zero `not ok` lines in every `node --test` claim). (4) PM writes `phase-report.md` +
  `phase-gate.md`, sets `state.md` to `awaiting_owner`, updates `status.md`, `backlog.md`,
  `memory-bank/activeContext.md` and `progress.md`, and **stops for owner review** (owner gate
  REQUIRED; **no `OWNER_APPROVED.md`**, nothing merged, **no milestone tag** — `m1-ready` is only
  eligible after Phase 11 owner approval). Rework loop **1**, not blocked; no escalation open; no
  code, test or git action by PM.

- Phase 03 in one line: `packages/fitness` becomes a real **dependency-free pure** package — one
  frozen `FITNESS_CONFIG` threshold object plus `vdotFromResult`, `equivalentTime`,
  `trainingPaces`, `selectBaselineVdot`, `smoothVdot`, `feasibility` (goal VDOT, needed rate,
  `realistic|ambitious|unlikely`, B-goal table at 0.10…0.30) and `volumeReadiness` (+10 % weekly
  rule, long-run ramp, long-run share flag) — with the Appendix C vectors (tolerance 1 s / 0.05 /
  2 s/km) as the acceptance evidence. No UI, no storage, no network, no secrets.
- Phase 03 feature order: **F01, F02, F03, F04, F05, F06** — all six cards written; **F01, F02, F03,
  F04 and F05 ACCEPT (all at rework loop 0) and F06 ACCEPT at rework loop 1 (round 2) — all six
  features accepted, no feature in progress** — F06's round-1 SEND BACK on `D-03-F06-1` (fail-closed
  `RangeError` for the three non-finite input classes, DR-46) was closed by rework 1 and QA round 2
  (DR-47; gate `features/F06-volume-readiness-gate.md`).
  Guard watch: `tests/f01/workspace-contract.test.mjs` (the five `packages/fitness`
  placeholder assertions retired in F01; the exact `src` file set grows 6 → **8** → **10** → **12**
  → **14** → 16 — F01…F05 done), **plus** the point-in-time exact `src`-set and runtime-surface pins in
  every `tests/phase-03/fNN-…/**` suite (QA-owned; all named in the F03–F06 cards, DR-42 D; F03's
  suite joined for F04, the F04 suite for F05 and **the F05 suite joins for F06 — five earlier
  suites**, DR-45 B) and the developer-owned barrel pin
  `packages/fitness/src/index.test.ts:28` (DR-41 A). **Added at the F03 gate (DR-43 C):** the four
  QA-owned barrel-line regexes are now type-aware (only an optional `(?:type\s+)?` added —
  scoping-only), so F04/F05/F06's typed exports need no regex edit (held at F04 and F05). After F06:
  `src` **16** files, runtime surface **8** names, and the six `tests/phase-03/f01…f06/**` suites
  become the point-in-time suites the Phase 4 cards must name.
  The two Phase 02 package-wide source scans, the `tests/f04` lockfile guard, the `tests/f07`
  README/root-script guards and the Phase 02 F11 README guard are **not** invalidated (DR-39; the
  README refresh is deferred → `B-03-01`).
- Phase 03 owner-awareness items (non-blocking, defaults recorded — `plan.md` §"Owner Decisions
  Needed"): **DR-38 item 1** Appendix C vectors are asserted as compositions from the measured
  VDOT (the printed 2-dp labels lose ~3 s on a marathon equivalent), **item 2** the 0.15/0.30 label
  boundaries (`<= 0.15` realistic, `<= 0.30` ambitious, negative → realistic), **item 3** `now` is
  a local calendar date with an inclusive 56-day window, **item 4** `volumeReadiness` takes
  `peakWeeklyKm`/`peakLongRunKm`/`longRunStepKm` from the caller and reports the long-run share
  flag without applying it, **item 5** the `stale` fallback takes any result, `null` on empty and
  ignores future-dated results; **DR-37** no new dependency + structural input types;
  **`B-03-01`** README drift deferred to the Phase 4 card.
- **Phase 02 is closed and approved** (`docs/reports/phase-02/OWNER_APPROVED.md`, 2026-12-17;
  `OA-05` discharged with it — "Recorded defaults accepted as documented"); branch
  `phase-02-shared-schemas` at `1984cef`, all eleven features ACCEPT (F08 at rework loop 1),
  regression PASS, **DR-36** the phase gate. The Phase 02 block below is the historical record.
- Phase 02 final feature state: **all eleven Phase 02 features ACCEPT** (F01–F07, F09, F10, F11 at
  rework loop 0; **F08 at rework loop 1**, round 2, `D-01-F08-1` closed). Phase artifacts:
  `docs/reports/phase-02/phase-report.md`, `phase-gate.md`, `phase-regression-report.md`
  (QA verdict **PASS**, 0 defects, clean clone at `1984cef`), `plan.md`, `state.md`
  (`awaiting_owner` at gate time; **owner-approved 2026-12-17**), `features/F01…F11-*-gate.md`.
  Decision records **DR-14 … DR-36**
  (**DR-36** = the phase gate: regression PASS, the twelve backlog closures, notes
  N-R-01…N-R-08 ruled, owner gate REQUIRED).
- **Phase 02 regression (QA, clean clone at `1984cef`, PASS, 0 defects):** `pnpm install
  --frozen-lockfile` 0; `pnpm lint` 0; `pnpm typecheck` **8** `Done`; `pnpm test` **49 files /
  1140 tests** under `NODE_ENV` unset / `development` / `test` / `production`; `pnpm format:check`
  0; `pnpm build` = pinned baseline (`dist/index.html` 0.57 kB, CSS 7.22 kB, JS 348.14 kB │ gzip
  108.18 kB, precache 7 entries / 347.71 KiB); `pnpm test:e2e` 0 (Phase 9 notice);
  `wrangler deploy --dry-run` 0 (no deploy); `tests/f01` **76/76**, `tests/f02` 38/38, `tests/f03`
  76/76, `tests/f04` **121/121**, `tests/f05` 89/89, `tests/f06` 56/56, `tests/f07` 56/56
  (**512/512**, zero `not ok`); Phase 02 `node --test` **264/264 ×3 with zero `not ok`**
  (`f01-vite-ignore-config` **14/14** in the clone, `f02-source-scan` **14/14**, F11 suite
  **19/19**); isolated Phase 02 Vitest **47 files / 2371 tests** ×3 (+ production);
  `packages/shared/src` **51** files; barrel **103** symbols; `packages/storage` 4 files / 51
  tests; plus 213 independent spec-derived probe assertions under four host timezones; clone
  `git status --porcelain` empty before and after every command.
- **Next (historical — discharged):** Phase 02 went to owner review
  (`docs/reports/owner-actions.md` §"Phase 02 owner review") and the owner **approved it on
  2026-12-17** (`docs/reports/phase-02/OWNER_APPROVED.md`, "Approved. Continue to next phase.
  Recorded defaults accepted as documented."), which discharges **`OA-05`**. **No new manual
  browser / 375 px / offline check applied** — Phase 02 is pure data code (no network, no UI, no
  Dexie, no secrets, no training data leaving the device). **Phase 03 (fitness model) is the
  current phase** — see the top of this file.
- **F11 is ACCEPT (rework loop 0)** — gate: `features/F11-readme-phase2-refresh-gate.md`. QA
  **PASS WITH NOTES**, **0 blocker / 0 major / 1 minor `D-01-F11-1`** (pre-existing **QA-owned
  F01 guard**, not F11 code → fixed now, QA-only, `B-02-20`; F11 does not reopen), **6/6 ACs
  PASS**; F11 QA **19/19** `node --test` ×3 with 0 `not ok` (7 acceptance + 12 negative controls,
  biting on the committed Phase 01 README fixture), `tests/f07` **56/56 with `tests/**`
  untouched**, README diff `21 11` in the three permitted regions only, `tests/f01` **76/76**,
  `tests/f02`…`f07` **512/512**, QA Phase 02 Vitest **2371/2371** (47 files), Phase 02
  `node --test` **264/264** in the working tree and **243/245** in a fresh clone at `5db4d7e`
  (the one guard), root `pnpm test` **49 files / 1140 tests** ×4 `NODE_ENV`, `pnpm typecheck`
  **8** `Done`, `pnpm build` = pinned baseline; notes N1-N4 ruled (**DR-35 C**); **`B-02-20`**
  and **`B-02-21`** AUTHORIZED, **`B-02-22`** opened non-blocking; F11 card QA-owned line amended
  to name the authorized file.
- **F10 is ACCEPT (rework loop 0)** — gate:
  `docs/reports/phase-02/features/F10-storage-adapter-and-merge-gate.md`. QA **PASS WITH NOTES**,
  **0 blocker / 0 major / 0 minor**, **10/10 ACs PASS**, F10 **80** Vitest ×3 + **33**
  `node --test` ×3, QA Phase 02 **2371/2371** (47 files), Phase 02 guard run **245/245** with
  **0 `not ok`**, **14 mutants / 14 killed**, `tests/f01` **76/76**, `tests/f04` **121/121**,
  root `pnpm test` **49 files / 1140 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`,
  `pnpm build` = pinned baseline; the DR-14 `packages/storage` guard adaptation and the
  **`B-02-17` fix** confirmed in writing (**DR-34 A**), notes N1-N6 ruled (**DR-34 C**);
  **`B-02-17` CLOSED**; new **`B-02-18`** (non-blocking) and **`B-02-19`** (commit AUTHORIZED).
- **F09 is ACCEPT (rework loop 0)** — gate: `docs/reports/phase-02/features/F09-review-schemas-gate.md`.
  QA **PASS WITH NOTES**, 0 blocker / 0 major / **1 minor `D-01-F09-1`** (pre-existing F02 guard, not
  F09 code), **14/14 ACs PASS**, F09 **296/296** Vitest ×3 + **20/20** `node --test` ×3, QA Phase 02
  **2291/2291** (43 files), **9/9 mutants killed** (M1-M6 schema + G1-G3 guard), `tests/f01`
  **75/75** (`src` pin **51**), `tests/f04` **121/121**, barrel pin **103**, root `pnpm test`
  **46 files / 1090 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, `pnpm build` = pinned
  baseline; the three guard adaptations confirmed in writing (**DR-33 A**, incl. the DR-32 F04-scan
  form); notes N1-N7 ruled; **new standing rule: zero `not ok` lines in every `node --test` claim**
  (**DR-33 C**); F10/F11 re-checked — neither invalidates a `tests/phase-02` package-wide scan.
  **F08 is ACCEPT (rework loop 1, round 2)** — gate:
  `docs/reports/phase-02/features/F08-review-config-pain-late-helpers-gate.md`. Round 2 evidence:
  QA **PASS WITH NOTES**, **0 blocker / 0 major / 0 minor**, `D-01-F08-1` **CLOSED** (delivered test
  flips PASS **unedited**, 3/3), 8/8 ACs PASS, F08 **114/114** Vitest ×3 + **26/26** `node --test`
  ×3, QA Phase 02 **1995/1995** ×3 + **186/186** `node --test`, colocated review **112/112**,
  `tests/f01` **75/75**, `tests/f04` **121/121**, root `pnpm test` **45 files / 993 tests** ×4
  `NODE_ENV`, `pnpm typecheck` **8** `Done`, `pnpm build` = pinned baseline; mutation controls
  ML1/ML2/ML5 killed by the delivered test (+ML3 by colocated rows; ML4/ML6/ML7 equivalent);
  accepted grammar **not narrowed** (0 of 7,704 schema-valid instants lost); guard pins unchanged
  **49 / 97**. Records: **DR-30 A/B** (round 1) and **DR-31** (round 2 ACCEPT, notes N1-N4 ruled).
  **`B-02-14` CLOSED**; **`B-02-15` AUTHORIZED** — orchestrator commit
  `phase-02: review config, pain and late helpers [F08]`, explicit paths only, never `git add -A`
  (`apps/web/.vite/`, `.openidea/`, `.commandcode/taste/taste.md` stay out), then QA's
  fresh-`git clone` re-check (expected numbers in the gate's §Fresh-Clone Re-check). No further
  `tests/f04` action (`B-02-06` closed).
  **F07 is ACCEPT (rework loop 0)** — gate:
  `docs/reports/phase-02/features/F07-review-enums-and-translation-gate.md`. F07 evidence: QA
  **PASS WITH NOTES**, 0 blocker / 0 major / 0 minor, 9/9 ACs PASS, **18 mutants / 18 kills**;
  `tests/f01` **75/75**, `tests/f04` **121/121**, QA suites **165 + 23** (`tests/phase-02` total
  **1881** Vitest + **160** `node --test`), `pnpm test` **42 files / 928 tests** ×4 `NODE_ENV`,
  `packages/shared` review tests 47/47, `pnpm typecheck` **8** `Done`, `pnpm build` = pinned
  baseline — working-tree evidence only (F07 uncommitted → `B-02-13`).
- Phase 02 feature order: **F01, F02, F03, F04, F05, F06, F07, F08, F09, F10, F11** — eleven
  cards written; **all eleven accepted** (F08 at rework loop 1; F01–F07, F09, F10 and F11 at
  rework loop 0). **No feature in progress — the phase is at completion.**
  `state.md`: `docs/reports/phase-02/state.md`; plan: `docs/reports/phase-02/plan.md`.
  - F01 record envelope, ULID, primitives, untrusted text (+ `zod` in `packages/shared`, F01
    guard adaptation, `B-01-01` guard) — **ACCEPT (rework loop 0)**, `tests/f01` 75/75, QA
    suites 206 + 33, `B-01-01` and `B-02-01` closed
  - F02 unit helpers (`paceSecPerKm`, `formatPace`, `parsePace`, `formatDuration`,
    `parseDuration`) + date helpers (`isValidLocalDate`, `toLocalDate`, `mondayOfWeek`,
    `weeksBetween`) — **ACCEPT (rework loop 0)**, `tests/f01` 75/75, QA suites 312 + 11,
    `pnpm test` 30 files / 530 tests ×4 `NODE_ENV`, DR-24, `B-02-03` open
  - F03 `Goal`, `FitnessProfile` (+ `RunResult`), `UserSettings` — **ACCEPT (rework loop 0)**,
    `tests/f01` 75/75, QA suites 401 + 20 (`tests/phase-02` 919 Vitest + 64 `node --test`),
    DR-25, `B-02-04` and `B-02-05` open
  - F04 `Activity` (+ `ActivityLap`), `StrengthSession` (+ sets/exercises, the single
    `strengthTemplateSchema`) — **ACCEPT (rework loop 0)**, `tests/f01` 75/75, QA suites
    339 + 20 (`tests/phase-02` 1258 Vitest + 84 `node --test`), **DR-26**, `B-02-06` (QA-only
    DR-14 adaptation of `tests/f04/dependency-contract.test.mjs`, authorized), `B-02-07` (F04
    uncommitted) and `B-02-08` (`exerciseId`/`name` plain strings) open
  - F05 `Template` (+ `TEMPLATE_SCHEMA_VERSION`, structure only), `Plan` (+ `PlanWeek`),
    `PlannedSession` (+ `PlannedTarget`) — **ACCEPT (rework loop 0)**, `tests/f01` 75/75,
    `tests/f04` 121/121, QA suites 326 + 23 (`tests/phase-02` 1584 Vitest + 107 `node --test`),
    `pnpm test` 37 files / 772 tests ×4 `NODE_ENV`, **DR-27**, **`B-02-06` CLOSED**, `B-02-09`
    (F05 uncommitted) and `B-02-10` (`Plan.version` unbounded / `peakKm`·`stepKm` defaults,
    non-blocking) open, `B-02-08` extended
  - F06 `Advice`, `Adjustment`, `AgentSnapshot`, `AgentOutput` — **ACCEPT (rework loop 0)**,
    `tests/f01` 75/75, `tests/f04` 121/121, QA suites **132 + 30** (`tests/phase-02` 1716
    Vitest + 137 `node --test`), `pnpm test` **40 files / 881 tests** ×4 `NODE_ENV`,
    `packages/shared` 20 files / 680 tests, **21 mutants / 21 kills**, **DR-28**, new
    **`B-02-11`** (F06 uncommitted) and **`B-02-12`** (duplicated private enums), `B-02-08`
    extended
  - F07 review enums (versioned constants) + English translation file — **ACCEPT (rework loop
    0)**, `tests/f01` 75/75, `tests/f04` 121/121, QA suites **165 + 23** (`tests/phase-02`
    **1881** Vitest + **160** `node --test`), `pnpm test` **42 files / 928 tests** ×4 `NODE_ENV`,
    **18 mutants / 18 kills**, **DR-29**, new **`B-02-13`** (F07 uncommitted) and **`B-02-14`**
    (felt-strength bundle pin)
  - F08 `REVIEW_CONFIG`, `derivePainLevel`, `computeLateByHours`, `isLateReview` — **ACCEPT
    (rework loop 1, round 2)**: round 1 SEND BACK on `D-01-F08-1` (calendar-impossible instants
    rolled over by `Date.parse`) → rework 1 (module-local component check in `review/late.ts`,
    no F01 import, no new export/file/signature, accepted grammar un-narrowed) → QA round 2
    **0 open defects**, `D-01-F08-1` **CLOSED** with the delivered test flipping PASS **unedited**;
    QA guard adaptations **DR-30 A**, dev flags **DR-30 B**, round-2 notes N1-N4 and the ACCEPT
    rulings in **DR-31**; **`B-02-14` CLOSED**, **`B-02-15` (F08 commit + fresh-clone re-check)
    AUTHORIZED**
  - F09 review schemas (`PainEntry`, `RunReview`, `StrengthExerciseReview`,
    `StrengthReview`, `NextDayFollowUp`, `WeeklyReview`) — **ACCEPT (rework loop 0)**: gate
    `features/F09-review-schemas-gate.md`, QA **PASS WITH NOTES**, 0 blocker / 0 major / 1 minor
    `D-01-F09-1` (pre-existing F02 guard, not F09 code → fix authorized now, `B-02-17`), 14/14 ACs
    PASS, F09 **296/296** + **20/20** `node --test`, QA Phase 02 **2291/2291**, 9/9 mutants,
    `tests/f01` **75/75** (`src` pin **51**), `tests/f04` **121/121**, barrel pin **103**;
    **DR-33**, **`B-02-16` (F09 commit + fresh-clone re-check) AUTHORIZED**
  - F10 `packages/storage`: `StorageAdapter`, `CollectionName`, `mergeRecords` — **ACCEPT
    (rework loop 0)**: gate `features/F10-storage-adapter-and-merge-gate.md`, QA **PASS WITH
    NOTES**, **0 blocker / 0 major / 0 minor**, **10/10 ACs PASS**, F10 **80** Vitest ×3 + **33**
    `node --test` ×3, QA Phase 02 **2371/2371** (47 files), Phase 02 guard run **245/245** with
    **0 `not ok`**, **14 mutants / 14 killed**, `tests/f01` **76/76**, `tests/f04` **121/121**,
    root `pnpm test` **49 files / 1140 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`,
    `pnpm build` = pinned baseline; **DR-34** (guard adaptation + `B-02-17` fix confirmed in
    writing, notes N1-N6 ruled); **`B-02-17` CLOSED**; **`B-02-18`** (non-blocking) and
    **`B-02-19`** (commit AUTHORIZED)
  - F11 `README.md` Phase 2 refresh (layout + what-exists lists only) — **ACCEPT (rework loop
    0)**: gate `features/F11-readme-phase2-refresh-gate.md`, QA **PASS WITH NOTES**, 0 blocker /
    0 major / **1 minor `D-01-F11-1`** (pre-existing QA-owned F01 guard, **not** F11 code → fixed
    now, QA-only, `B-02-20`), **6/6 ACs PASS**, F11 QA **19/19** ×3 with 0 `not ok`, `tests/f07`
    **56/56 with `tests/**` untouched**, README diff `21 11`, `tests/f01` **76/76**, Phase 02
    Vitest **2371/2371**, Phase 02 `node --test` **264/264** (working tree) / **243/245** (fresh
    clone at `5db4d7e`), root `pnpm test` **49 files / 1140 tests** ×4 `NODE_ENV`,
    `pnpm typecheck` **8** `Done`, `pnpm build` = pinned baseline; **DR-35**; **`B-02-20`**
    (fix, AUTHORIZED), **`B-02-21`** (F11 commit + fresh-clone re-check, AUTHORIZED),
    **`B-02-22`** (property-suite timeout headroom, non-blocking). **Last feature — the phase is
    at completion (see the Next list at the top of this file).**
- Blocker: **none.** No open escalation: the build plan is silent on some field-level shapes
  and on two review details, and those are recorded as PM contract defaults (DR-18/DR-19),
  not behavior-changing contradictions. The owner-awareness items are in
  `docs/reports/phase-02/plan.md` §"Owner Decisions Needed" (DR-18 defaults, incl. a
  **required `AgentOutput.schemaVersion`**; DR-20 `B-01-01` disposition; DR-22 three-line
  root-config ignore amendment).

## Phase 03 (complete, `awaiting_owner` — `packages/fitness`)

- **Status:** **phase complete and stopped for owner review** — **6/6 feature gates ACCEPT** (F01–F05
  at rework loop 0, **F06 at rework loop 1** round 2), **QA full regression PASS with 0 defects,
  clean clone at `bfc0c0d`**, `phase-report.md` + `phase-gate.md` written (**DR-48**), state
  `awaiting_owner` (owner gate REQUIRED; no `OWNER_APPROVED.md`, nothing merged, no tag), `OA-06`
  opened. **Six backlog items CLOSED** (`B-03-02`, `B-03-04`, `B-03-07`, `B-03-08`, `B-03-09`,
  `B-03-10`); **five stay open non-blocking** (`B-03-01`, `B-03-03`, `B-03-05`, `B-03-06`,
  `B-03-11`); regression notes N-R-01…N-R-10 ruled (**N-R-01 fixed at this gate** — DR-46, DR-47 and
  DR-48 written in `decisions.md`).
  Current feature **none — F06 (`volumeReadiness`) ACCEPT at rework loop 1 (round 2)**
  (`features/F06-volume-readiness-gate.md`; **committed at `bfc0c0d`**, fresh-clone re-check
  discharged by the regression clone — `B-03-10` CLOSED; `D-03-F06-1` CLOSED; rework loop **1** of 3
  used; not blocked; **all six features ACCEPT, phase complete — `awaiting_owner`**). Artifacts:
  `docs/reports/phase-03/{plan,state}.md`, `docs/reports/phase-03/features/F01…F06-*.md`; records
  **DR-37** (dependency-free package, one frozen `FITNESS_CONFIG`, structural inputs,
  units/rounding/RangeError policy), **DR-38** (the PM contract defaults, incl. the Appendix C
  composition form and the 0.15/0.30 boundaries), **DR-39** (test layout + the `tests/f01` guard
  adaptation + the gate rules), **DR-40** (F01 gate: ACCEPT, confirmed adaptation, the `0.8` scan
  rule, N1-N6 rulings, `B-03-02`), **DR-41** (F02 pre-QA rulings: the authorized additive
  `index.test.ts` barrel pin, the re-confirmed QA pin extensions, the AC-F02-3 tolerance/combination
  correction, the AC-F02-5 48 h qualification, the dev-owned-pin forward rule — **discharged**),
  **DR-42** (F02 gate: ACCEPT at rework loop 0, the three QA pin adaptations and the DR-41 C/D use
  confirmed, notes N1-N5 ruled, the sequential build-suite rule, the F03–F06 card amendments,
  `B-03-04` / `B-03-05`), **DR-43** (F03 gate: ACCEPT at rework loop 0, `D-03-F03-1` → **`B-03-06`**
  backlogged-not-reworked, the five QA guard adaptations + the type-aware barrel-line regex
  confirmed as scoping, QA's four test corrections accepted, notes N1-N6 ruled, **`B-03-07`**
  authorized), **DR-44** (F04 gate: ACCEPT at rework loop 0, QA **PASS WITH NOTES** 0/0/0, 8/8 ACs,
  20/20 mutants; the **seven** QA-owned pin adaptations confirmed in writing — `tests/f01` `src`
  10 → 12, `F01_`/`F02_`/`F03_SRC_FILES` 10 → 12 incl. `length === 12`, the three earlier barrel
  arrays 4 → 6 names, **no barrel-line regex edit needed** (DR-43 C held); the card arithmetic
  corrections (F04 "five names" → six, F05 "six names" → seven); the no-`Date` integer
  civil-calendar arithmetic confirmation with the forward rule that no later QA scan may require a
  `Date.UTC` literal; notes N1-N3 ruled — **N1** `Symbol`/`TypeError` → **`B-03-06` extended** to the
  two `baseline.ts` guard sites, **N2** a future-dated result's date is validated before its numbers
  are ignored **confirmed as the contract**, **N3** → **`B-03-08`**; red-first note accepted;
  `tests/phase-02` guards not re-measured and not invalidated; **`B-03-08` authorized**),
  **DR-45** (F05 gate: ACCEPT at rework loop 0, QA **PASS WITH NOTES** 0/0/0, 8/8 ACs, 20/20
  mutants; the **nine** QA-owned pin adaptations confirmed in writing — `tests/f01` `src`
  12 → 14 (56/57 → 57/57), `F01_`/`F02_`/`F03_`/`F04_SRC_FILES` 12 → 14, the f04 suite's
  `RUNTIME_SURFACE` 6 → 7 (68/73 → 73/73), the four earlier barrel arrays 6 → 7 names
  (22/26 → 26/26), **no barrel-line regex edit needed** (DR-43 C held); the F06 card amended
  ("seven names at F06" → **eight**, **five** earlier suites); assumptions 1-7 confirmed (incl. the
  forward notes that Phase 4 keeps the four ascending prediction distances and that
  `equivalentTime`'s no-config signature is F02's contract); notes N1-N3 ruled — **N1** verbatim
  value echo in `RangeError` messages **confirmed as the contract** → **`B-03-06` extended** to the
  four `feasibility.ts` guard sites (not reworked), **N2** unphysical guard-valid inputs fail closed
  through `equivalentTime`'s `RangeError`, no clamp → **`B-03-03` updated**, **N3** `tests/f01`
  clean-copy timing → `B-03-05` sequential rule; red-first note accepted; `tests/phase-02` guards
  not re-measured and not invalidated; **`B-03-09` authorized**), **DR-46** (F06 gate: **SEND BACK at
  rework loop 1**, QA **PASS WITH NOTES** 0 blocker / 0 major / **1 minor open `D-03-F06-1`**; the
  three non-finite input classes return `Infinity` successfully, breaching REQ-F06-8 / AC-F06-6 /
  `volume.ts:110`; ruling: **fail closed with `RangeError`**, no clamp, no `Math.log1p` rewrite, no
  backlog; allowed files `volume.ts` + `volume.test.ts` + the dev report; closure conditions; the
  seven QA-owned pin adaptations and `D-03-F06-2` accepted; mutation controls not run; N1-N4/N6
  ruled, N5 → **`B-03-11`**; **`B-03-10`** opened, commit NOT authorized), **DR-47** (F06 gate
  **round 2: ACCEPT at rework loop 1**, QA **PASS WITH NOTES** 0 blocker / 0 major / 0 minor,
  **`D-03-F06-1` CLOSED**, 8/8 ACs PASS; rework 1 landed exactly R-01's scope in `volume.ts`
  (249 → 283 lines: guards (a)/(b)/(c) + the final finite-result invariant, tolerance-free
  `1 + pct/PERCENT_SCALE === 1` with **no `1e-14` literal**, no `log1p`, no clamp, `src` **16**,
  runtime surface **8** names); the two-sided repro (three calls returned `Infinity` before, throw
  `RangeError` naming argument + value after; QA pin file 8 fail → 17/17); finiteness-not-magnitude
  boundaries (`1e-13` ok, `1e-9 → 1e9` → **435**, `1e-9` step → **18e9**, `1e308` ok / `1e309`
  throws); **175**-call grid + **10 000**-case extreme sweep, 0 non-finite fields; targeted mutation
  set **6 killed / 1 equivalent (M05)** — no overall F06 mutation score claimed; notes N7-N12 ruled;
  **`B-03-10` AUTHORIZED**, `B-03-11` stays open non-blocking; all six Phase 03 features ACCEPT; no
  owner approval implied).

- **File layout (planned, `packages/fitness/src`):** `config.ts` (F01), `vdot.ts` (F01),
  `equivalent-time.ts` (F02), `paces.ts` (F03), `baseline.ts` (F04), `feasibility.ts` (F05),
  `volume.ts` (F06), `index.ts` (barrel, edited by every feature) + one colocated `*.test.ts` per
  module → the exact `src` set is **6 / 8 / 10 / 12 / 14 / 16** files after F01…F06.
- **Per-feature headline evidence to expect:** F01 `vdotFromResult(21097.5, 8542)` = 29.72 ±0.05
  and `vdotFromResult(42195, 14400)` = 37.90 ±0.05; F02 the four equivalent times at the measured
  VDOT (±1 s) incl. 4:51:56 and the 37.90 set (25:14 / 52:22 / 1:56:06); F03 the two pace rows
  (±2 s/km) incl. easy 7:23-8:46 and 6:06-7:17; F04 the owner result `stale` and the 56/57-day
  window edges; F05 `ambitious` at neededRate ≈ 0.2727 with the five-row B-goal table
  (4:30:23 … 3:55:49 ±1 s); F06 the owner readiness (9 / 18 weeks needed at +10 %, share 0.682).
- **Guard watch:** `tests/f01/workspace-contract.test.mjs` + the point-in-time exact pins in
  **every** earlier `tests/phase-03/fNN-…/**` suite — each `F0N_SRC_FILES` exact `src` set and each
  exact runtime-surface array (all **QA-owned**, all named in the F03–F06 cards at the F02 gate,
  **DR-42 D**, extended **additively**, never loosened; measured `src` set 6 → 8 (F02 done) →
  10 (F03 done) → **12 (F04 done)** → **14 (F05 done)** → 16 (F06), runtime surface 3 → 4 (F03 done)
  → **6 (F04 done)** → **7 (F05 done)** → 8 (F06); **five earlier suites at F06** — F05 measured the
  nine QA-owned pins, incl. the f04 suite's `F04_SRC_FILES` / `RUNTIME_SURFACE`, DR-45 B; all
  four QA-owned barrel-line regexes are type-aware — DR-43 C) **and the developer-owned** barrel pin
  `packages/fitness/src/index.test.ts:28` (DR-41 A), which every card extends additively in Allowed
  Files (F02 `equivalentTime` delivered `+5 / −1`; F03 delivered `'trainingPaces'`; **F04 delivered
  `'selectBaselineVdot'` + `'smoothVdot'`**; **F05 delivered `'feasibility'`**, seven names; F06
  pre-authorized for `volumeReadiness`). Not
  invalidated: the two
  Phase 02 package-wide scans (`packages/shared/src` only),
  `tests/f04/dependency-contract.test.mjs` (`packages/fitness` importer stays `{}`),
  `tests/f01/clean-clone.test.mjs`, `tests/f01/scope-boundary.test.mjs`, `tests/f07/**`,
  `tests/phase-02/f11-readme-phase2-refresh/**` (README untouched — `B-03-01` defers the refresh to
  Phase 4).
- **Standing gate checks** unchanged: `pnpm typecheck` **8** `Done`; `pnpm test` ×4 `NODE_ENV`;
  zero `not ok` lines in any `node --test` claim; the phase-03 Vitest runner runs **isolated**;
  `pnpm build` = pinned baseline; gate numbers recorded **as measured**. **Added at the F02 gate
  (DR-42 C, note N4): build-bearing earlier-phase suites (`tests/f03/build.test.mjs`,
  `tests/f05/build-artifacts.test.mjs`) run sequentially (`--test-concurrency=1`)** in every
  regression/fresh-clone claim — `tests/f05` alone 15/15, sequential **398/398**, zero `not ok`.
- **Phase 03 backlog (at the phase gate, DR-48 D):** **CLOSED — `B-03-02`, `B-03-04`, `B-03-07`,
  `B-03-08`, `B-03-09` and `B-03-10`** (the single clean clone at `bfc0c0d` discharged all six commit
  + fresh-clone re-checks; each closure condition was "commit present + regression re-check matched",
  `tests/f01` **77/77**, Phase 03 layers **742 + 207**, no feature reopens); **open, non-blocking,
  later-card owners — `B-03-01` (Phase 4 README card), `B-03-03` (Phase 9 predicted-times screen),
  `B-03-05` (sequential build suites — procedure), `B-03-06` (`Symbol`/`TypeError` class, minor),
  `B-03-11` (Phase 4 `generatePlan`) — no earlier item reopens.** Historical per-item terms below:
  `B-03-01` (README drift — deferred to the Phase 4 card, non-blocking);
  `B-03-02` (F01 commit **landed at `59dbb3a`**; fresh-clone re-check outstanding — discharged by the
  clone in `B-03-04`/`B-03-07`/`B-03-08`/`B-03-09`); `B-03-03` (non-blocking — §3.2's `vo2(v)` is
  negative below ≈25.2 m/min, so the 48 h bracket endpoint is reachable only from ≈72.7 km; the Phase 9
  predicted-times screen and the F05 B-goal table must treat a `RangeError` there as correct
  behaviour — **updated at DR-45 D**: F05 discharged its expectation, the `RangeError` propagates
  from the B-goal table for unphysical VDOTs with **no clamp added**); **`B-03-04`**
  (new at DR-42 — F02 uncommitted → commit `phase-03: equivalent race times by bisection [F02]` +
  fresh-clone re-check, **AUTHORIZED**); **`B-03-05`** (new at DR-42 — build-bearing suites race under
  a concurrent `node --test`; run them sequentially, non-blocking — DR-45 D note N3 extended it to
  `tests/f01`'s clean-copy build suite); **`B-03-06`** (new at DR-43 —
  `D-03-F03-1`, `trainingPaces(Symbol())` → `TypeError` instead of `RangeError`: minor, outside the
  card's enumerated invalid list, unreachable through the typed signature, fail-closed → **backlogged,
  not reworked**; **extended at DR-44** to the two `packages/fitness/src/baseline.ts` guard sites —
  `assertPositiveFinite` and the date parser — and **extended at DR-45** to the four
  `packages/fitness/src/feasibility.ts` guard sites (`assertCurrentVdot`, `assertGoalDistance`,
  `assertGoalTime`, `assertWeeksAvailable`), one class-wide decision across `paces.ts`, `vdot.ts`,
  `equivalent-time.ts`, `baseline.ts` and `feasibility.ts`, QA source scan intact; owner the Phase 3
  phase-regression card / a later hardening card, non-blocking); **`B-03-07`**
  (new at DR-43 — F03 → **commit LANDED at `ee437ba`**, fresh-clone re-check outstanding, discharged by
  the clone in `B-03-08`/`B-03-09`); **`B-03-08`** (new at DR-44 — F04 → **commit LANDED at
  `7683733`**, fresh-clone re-check outstanding, discharged by the clone in `B-03-09`); and
  **`B-03-09`** (new at DR-45 — F05 uncommitted → commit `phase-03: feasibility label and B-goal
  table [F05]`, **AUTHORIZED**, explicit paths only, never `git add -A`; **one clone recommended to
  close `B-03-02`, `B-03-04`, `B-03-07`, `B-03-08` and `B-03-09`**); **`B-03-10`** (new at DR-46 —
  F06 uncommitted **and its gate was SEND BACK at rework loop 1**; the gate is now **ACCEPT at rework
  loop 1 (DR-47)**, so the commit `phase-03: volume readiness [F06]` + the fresh-clone re-check are
  **AUTHORIZED**, explicit paths only, never `git add -A`, and that clone should also close
  `B-03-02`, `B-03-04`, `B-03-07`, `B-03-08`, `B-03-09`); and **`B-03-11`** (new at DR-46 — forward note to the **Phase 4 `generatePlan`** card:
  seed a brand-new runner's starting volume (`avgWeeklyKm4w: 0` is a `RangeError`) and resolve
  non-degenerate `maxWeeklyIncreasePct`/`longRunStepKm`/`avgWeeklyKm4w`/`peakWeeklyKm`, because the
  model now fails closed instead of returning an infinite horizon; finite-but-huge still succeeds;
  the planner must not add a clamp on the model's behalf; non-blocking).

## Phase 02 Decisions In Force

- **DR-14** — Phase 2 dependency amendment: `zod ^4.6.7` allowed in **`packages/shared`
  only** (same range as `apps/web`, one resolved copy); `packages/storage` and the other four
  packages stay dependency-free. QA `tests/f01` guard adaptation terms (scoping-only): per-
  package allowlist incl. the lockfile importers, placeholder-package assertions retired per
  package with positive pinning (F01 for `packages/shared`, F10 for `packages/storage`).
- **DR-15** — ULID is in-house and pure: `ulidSchema`, `isUlid`, `createUlid(nowMs,
  randomBytes)`; no `ulid`/`uuid` library, no clock or `crypto` inside the package.
- **DR-16** — `packages/storage` stays dependency-free (no `@coach/shared` link): local
  structural `SyncableRecord`/`MergeableRecord`; `CollectionName` = the nine v2 Phase 4
  collections (review collections arrive in Phase 5, DR-03); `mergeRecords` pure and
  deterministic (tie → tombstone, then `local`; output sorted by `id`; inputs not mutated).
- **DR-17** — envelope + schema conventions: `RECORD_SCHEMA_VERSION = 1`, `id` ULID,
  `schemaVersion: z.literal(1)`, `createdAt`/`updatedAt` UTC ISO-8601, `deletedAt: string |
  null` (required); strict objects everywhere; one definition per enum; documents without an
  envelope (`Template`, `AgentSnapshot`, `AgentOutput`).
- **DR-18** — PM field-level contract defaults where the build plan is silent (key-naming
  rule, `bGoalTimeS`, sanity bounds, `UserSettings` without any secret field, structure-only
  `Template` validation, `PlannedSession`/`PlanWeek`/`Plan` shapes with `targets` and no
  status, `Activity` with denormalized `localDate` + embedded `laps`, the four v2 §5.4
  adjustment types only, `AgentSnapshot` compact session shape, `AgentOutput` with a required
  `schemaVersion: 1`, `WeeklyReview.topChallenge` restricted to challenge ids, helper
  grammars/rounding).
- **DR-19** — review constants/translation split (`review/enums.ts` ids + version,
  `review/translation.en.ts` labels/tips verbatim, typed `Record<EnumId, …>`),
  `REVIEW_CONFIG` verbatim from Review §6.3 (frozen), `derivePainLevel` per §2.2 taking a
  structural `PainEntryLike`, `computeLateByHours` clamped ≥ 0 and `isLateReview` strictly
  `> 12 h`, plus the skipped-review resolution (nullable `feltStrength`/`rpe` when
  `completion === 'skipped'`).
- **DR-20** — `B-01-01`: no root script change; closed by a QA-owned guard in
  `tests/f01/workspace-contract.test.mjs` (every `apps/*`/`packages/*` manifest declares
  `scripts.typecheck === 'tsc --noEmit'`; root `typecheck` stays `pnpm -r run typecheck`).
  **Satisfied in F01 — `B-01-01` closed.**
- **DR-21** — Phase 2 QA suites live in `tests/phase-02/fNN-<slug>/` (Phase 01's `tests/f01…f07`
  untouched); behavioural tests run through a QA-owned `tests/phase-02/vitest.config.ts`
  (`pnpm vitest run --config tests/phase-02/vitest.config.ts`); file/registry guards stay
  `node --test`; QA imports modules by relative path (`@coach/*` is not a root dependency).
- **DR-22** — the generated Vite dependency cache (`apps/web/.vite/`) is ignored by all three
  gates through **three one-line root-config edits in F01**: `.gitignore` `.vite/`,
  `eslint.config.js` `'**/.vite/**'`, `.prettierignore` `.vite/`. Nothing else in those files
  changes (no rule, script or existing ignore entry). No agent deletes or edits the cache;
  deletion is an owner/orchestrator cosmetic option only. Because the cache is now
  gitignored, `B-02-01`'s "never `git add -A`" hazard is retired. QA owns `tests/f01/**` (the
  three clean-copy command assertions pass unedited; adding `.vite` to `COPY_EXCLUDES` in
  `tests/f01/lib.mjs` is optional) and re-verifies `pnpm lint` / `pnpm format:check` from a
  fresh `git clone`. **Landed in F01 — AC-F01-15..18 green, `B-02-01` closed.**
- **DR-23** — `recordBaseFields` is **not** part of F01: `plan.md`'s file-layout row was a
  plan typo, the card is the contract, so `records.ts` exports only
  `RECORD_SCHEMA_VERSION` and `recordBaseShape`. Plan corrected; no code change, no rework.
- **DR-24** — F02 QA guard extensions confirmed in writing (DR-10 / DR-14 items 2-3,
  scoping-only and stricter): the `tests/f01/workspace-contract.test.mjs`
  `packages/shared` `src` pin is now **recursive and exact (19 files**, `date`/`units` the only
  subdirectories) and the `tests/phase-02/f01…/barrel.test.ts` exact barrel-symbol pin gains
  the 9 F02 symbols. Helper grammar bounds recorded as DR-18 defaults: `parsePace` `M:SS`
  1-3 digit minutes (so `formatPace` round-trips, `"65:00"` → 3900) and 1-3 digit hours;
  `parseDuration` `MM:SS` **1-2** digit minutes (`"100:00"` → `null`) and 1-3 digit hours;
  `toLocalDate` takes UTC-`Z` instants (F01 grammar) or a `Date` only — date-only, zone-less,
  `+07:00`, lowercase-`z` throw `RangeError`; lowercase IANA ids accepted (`Intl`
  canonicalizes); the barrel test lives at `packages/shared/src/units/barrel.test.ts`.
- **DR-25** — F03 QA guard extensions confirmed in writing (DR-10 / DR-14 item 3 / DR-24 A,
  scoping-only, exact set, stricter): the `tests/f01/workspace-contract.test.mjs`
  `packages/shared/src` pin is now the recursive exact **25**-file set (`domain/*` added,
  floor 19 → 25) and the `tests/phase-02/f01…/barrel.test.ts` exact surface is **27** symbols
  (`F03_EXPORTS` block added; still `toEqual(...)`). Plus the strict-object unknown-key
  assertion convention: assert the **parent** path + the key in `issue.keys` + the key in
  `issue.message` (zod 4.6.7 `unrecognized_keys`), never the key's own path. Plus the ruling
  that `ai.provider`/`ai.model` (empty string, control chars) and `UserSettings.timezone`
  (no IANA validation) stay as the literal F03/DR-18 contract — tightening is decided by the
  Settings UI card (Phase 9) and the AI-provider card (Phase 21), backlog `B-02-05`.
- **DR-26** — F04 QA guard extensions confirmed in writing (DR-10 / DR-14 item 3 / DR-24 A /
  DR-25 A, scoping-only, exact set, stricter): the `tests/f01/workspace-contract.test.mjs`
  `packages/shared/src` pin is the recursive exact **29**-file set (`floor 25 → 29`) and the
  `tests/phase-02/f01…/barrel.test.ts` exact surface is **34** symbols (`F04_EXPORTS` added;
  still `toEqual(...)`). **Plus the permission for a QA-only, scoping-only adaptation of
  `tests/f04/dependency-contract.test.mjs` to DR-14** (`D-01-F04-1`, red since F01): keep the
  per-importer structure, the `blocks.size > 0` guard, the `apps/web`/`apps/api` branches and
  the `FORBIDDEN` list byte-identical; the `packages/*` branch becomes per-package —
  `packages/shared` must declare **exactly `zod`**, the other five importers stay `{}`, a newly
  added `packages/*` importer is still required empty by default, and QA may additionally
  assert the same zod version as `apps/web` (DR-14 "one resolved copy"). No developer action,
  no manifest/lockfile change, no assertion lowered; **close before the Phase 02 gate**
  (`node --test tests/f04/*.test.mjs` → 120/120). Plus the `weightKg` ruling (fractional
  kilograms **correct** per Review §5 + REQ-F04-2; `reps`/`plannedReps` integer) and the note
  rulings (`exerciseId`/`name` plain bounded strings → `B-02-08`; `note` asymmetry,
  integer-vs-number fields, zero array lower bounds, module-private helper schemas and the
  `node --test <dir>` CLI quirk accepted as-is).
- **DR-27** — F05 QA guard adaptations confirmed in writing (DR-10 / DR-14 item 3 / DR-24 A /
  DR-25 A / DR-26 A / DR-26 B, scoping-only, stricter): the
  `tests/f01/workspace-contract.test.mjs` `packages/shared/src` pin is the recursive exact
  **33**-file set (floor 29 → 33) and the `tests/phase-02/f01…/barrel.test.ts` exact surface is
  **40** symbols (`F05_EXPORTS` added; still `toEqual(...)`); the DR-26 B adaptation of
  `tests/f04/dependency-contract.test.mjs` landed per-package (`packages/shared` exactly `zod`
  plus the same resolved version as `apps/web`, the other five importers `{}`, per-importer
  membership check kept) → `node --test tests/f04/*.test.mjs` **121/121** (8/8) and
  **`B-02-06` CLOSED** (the 120/120 closure condition satisfied and exceeded by the allowed
  stricter test). Plus the F05 note rulings: `Plan.version` has no upper bound and the
  `peakKm`/`stepKm` progression bounds are PM defaults **confirmed in force** → `B-02-10`;
  `PlannedTarget` reaching the barrel as a type accepted as-is; the F05 plain-bounded free-text
  fields → `B-02-08` extended; structure-only template validation confirmed with the Phase 4
  `parseTemplate` boundary pinned from both sides.
- **DR-28** — F06 QA guard adaptations confirmed in writing (DR-10 / DR-14 item 3 / DR-24 A /
  DR-25 A / DR-26 A / DR-27 A, scoping-only, stricter): the
  `tests/f01/workspace-contract.test.mjs` `packages/shared/src` pin is the recursive exact
  **39**-file set (floor 33 → 39) and the `tests/phase-02/f01…/barrel.test.ts` exact surface is
  **48** symbols (`F06_EXPORTS`, the eight REQ-F06-9 runtime symbols); the four F06 modules'
  types are erased. Plus the eight F06 note rulings: the dev bounds the card does not state
  **confirmed as PM defaults in force** (Phase 18 / Phase 8 cards may tighten them with their
  own line + record); the `z.record` **`__proto__` skip accepted** (the pinned invariant is no
  prototype pollution, primitives only, ≤ 20 keys, and `constructor`/root `__proto__` are
  rejected); **`Adjustment.params` string values not control-character-stripped → `B-02-08`
  extended** (the Phase 8 diff/undo UI renders them as text); duplicate
  `allowedAdjustmentTypes` entries, the extra erased `AgentSnapshotSession` type,
  `safeTextSchema` vs plain structural labels (`*.kind`), and guardrails-not-schema-rules
  accepted as-is; **duplicated module-private enums (`engine|ai`, `info|warn|alert`,
  `quality|long|strength`, `base|build|peak|taper`, the `ruleId` 1-20 bound) accepted for Phase
  2 — a DR-17 deviation forced by the exact barrel pin → `B-02-12`**, owned by the Phase 8
  rule-engine card (which may export shared definitions with its own barrel widening); DR-17
  stays the standing rule for new enums.
- **DR-29** — F07 QA guard adaptations confirmed in writing (DR-10 / DR-14 item 3 / DR-24 A /
  DR-25 A / DR-26 A / DR-27 A / DR-28 A, scoping-only, exact set, stricter): the
  `tests/f01/workspace-contract.test.mjs` `packages/shared/src` pin is the recursive exact
  **43**-file set (floor 39 → 43 — the card's conditional "43/44" measured **43**) and the
  `tests/phase-02/f01…/barrel.test.ts` exact surface is **93** symbols (`F07_EXPORTS`, the 45
  REQ-F07 runtime exports). Plus the six F07 note rulings: **`REVIEW_ENUMS.feltStrength` =
  `FELT_STRENGTH_IDS`** confirmed as the contract (`FELT_STRENGTH_VALUES` stays a top-level
  export; QA's either-list leniency → `B-02-14`); the **17-map translation contract confirmed**
  (no maps for `repsInReserve`/`extraSetsPossible`/`sleepQuality` — a Phase 7C/9 UI card may add
  one additively); one `TankValue` alias (`TankId` in REQ-F07-5 is a naming slip, the Interface
  Contract wins); numeric-scale `z.infer` aliases not required (erased; F09 may add);
  `REVIEW_TRANSLATION_EN` not frozen accepted (only `REVIEW_ENUMS` is required frozen).
- **DR-30** — F08 QA guard adaptations confirmed in writing (DR-10 / DR-14 item 3 / DR-24 A /
  DR-25 A / DR-26 A / DR-27 A / DR-28 A / DR-29 A, scoping-only, exact set, stricter): the
  `tests/f01/workspace-contract.test.mjs` `packages/shared/src` pin is the recursive exact
  **49**-file set (floor 43 → 49) and the `tests/phase-02/f01…/barrel.test.ts` exact surface is
  **97** symbols (`F08_EXPORTS`, the four REQ-F08-6 runtime exports; the three F08 types are
  erased); no `tests/f04` action. Plus the F08 gate rulings: **`D-01-F08-1` fixed in rework 1**
  (module-local calendar/time-of-day component bounds in `review/late.ts` — month `1-12`, day
  within the month with the Gregorian leap rule, `hour ≤ 23`, `minute ≤ 59`, `second ≤ 59`, as
  written, `Z` and numeric offsets; **no F01 import**, no new export/file/signature); the
  accepted instant grammar confirmed (`Date`, or an ISO instant with `Z`/numeric offset; naive
  and date-only rejected as host-`TZ` dependent); `ReviewConfig = typeof REVIEW_CONFIG`
  confirmed with a parameter widening deferred to the consuming phase's card;
  `isLateReview(Infinity) === true`, same-realm `Date` only, `derivePainLevel` trusting its typed
  input and erased-types-covered-at-source all accepted as-is; `B-02-14` closes at the F08
  ACCEPT gate (QA pinned `FELT_STRENGTH_IDS` exactly in the F08 suite, mutant M28 kills the
  alternative); **no F08 commit while the gate is SEND BACK** (`B-02-15` deferred to ACCEPT).
- **DR-31** — F08 gate **round 2 = ACCEPT at rework loop 1**: rework 1 delivered exactly R-01's
  scope (module-local calendar/time-of-day bounds in `review/late.ts`, `Date`/`Z`/numeric-offset
  grammar **un-narrowed** — 0 of 7,704 `isoDateTimeSchema`-valid Z instants lost; no F01 import, no
  new export/file/signature, `src` still **49**, barrel still **97**), the delivered `D-01-F08-1`
  test flipped PASS **unedited** (3/3), so **`D-01-F08-1` is CLOSED**. Mutation accounting: ML1/ML2/
  ML5 killed by the delivered test + two colocated rows, ML3 by the colocated rows, **ML4/ML6/ML7
  recorded as equivalent** (`Date.parse` already returns `NaN`) — 4 non-equivalent mutants / 4
  killed. QA round-2 notes ruled: **N1** (century-leap boundary pinned by colocated rows only)
  accepted as-is, no fixture edit; **N2** equivalent mutants recorded; **N3** (no byte diff possible)
  accepted, closed by `B-02-15`; **N4** QA's own probe error corrected. **`B-02-14` CLOSED**
  (`FELT_STRENGTH_IDS` pinned by identity in the F08 suite, mutant M28); **`B-02-15` AUTHORIZED**
  (F08 commit `phase-02: review config, pain and late helpers [F08]`, explicit paths only, + QA
  fresh-clone re-check with the numbers in the gate file); **F09 card's QA-owned guard line
  amended** (exact `src` pin 49 → **51**, exact barrel surface 97 → **103** — the six REQ-F09-9
  schema values; the six types are erased) to prevent the `D-01-F06-1` class.
- **DR-32** — F09 gate-prep: the dev report's **card omission closed**. A **QA-only, scoping-only
  adaptation of `tests/phase-02/f04-activity-and-strength-schemas/f04-source-scan.test.mjs` is
  authorized** — its `AC-F04-9` leaf (`:111-124`) scans **all** of `packages/shared/src` for
  `/\bstrengthReview/i` / `/\bRunReview\b/` and asserts `[]`, which F09 legitimately breaks by
  creating both names in `review/schemas.ts` (measured red: Phase-02 `node --test` **185/186**;
  `tests/f04` unaffected at **121/121**). Terms: scope **only those two patterns** to the two F04
  modules (keep the `deepStrictEqual(..., [])` shape and the pattern list); leave
  `/\blapSchema\b/`/`/\bLapSchema\b/` **package-wide and byte-identical** (scoping them would be a
  real weakening); add the DR-10 mandatory positive pinning assertion in **definition form**
  (`deepStrictEqual(modulesMatching(/export\s+(?:const|type)\s+(?:strengthReviewSchema|StrengthReview|runReviewSchema|RunReview)\b/), ['review/schemas.ts'])`)
  inside the same `it`, so `tests/f04` stays **121/121** and the Phase-02 guard run returns to
  **186/186** (a separate `it` is allowed → 122 / 187). Nothing deleted/skipped/focused/lowered; no
  developer action; no `tests/f04/dependency-contract.test.mjs` action (DR-30/DR-31 unaffected).
  The two card-named pins are **confirmed in writing**: exact `src` **49 → 51** (measured set = the
  F07+F08 set + `review/schemas{,.test}.ts`, `+2 / −0`) and exact barrel surface **97 → 103**
  (measured diff = exactly the six REQ-F09-9 schema values). **Forward rule:** every later card must
  name **every** QA guard it invalidates — including `tests/phase-02/**` **source scans that walk all
  of `packages/shared/src`**, not just the two pins; F10 (`packages/storage`) and F11 (`README.md`)
  invalidate no Phase-02 scan, PM re-checks both at the F09 gate. **No F09 commit** until an ACCEPT
  gate → `B-02-16`.
- **DR-33** — F09 gate **ACCEPT at rework loop 0**: **A** the three guard adaptations confirmed in
  writing (exact `packages/shared/src` pin **49 → 51**, exact barrel surface **97 → 103**, and the
  DR-32 F04-scan form — lap patterns package-wide byte-identical, review patterns filtered to the
  two F04 modules, definition-form ownership pin inside the same `it`, counts unchanged; guard
  mutants G1/G2/G3 killed); **B** `D-01-F09-1` (**minor, pre-existing F02 guard, not F09 code** —
  `it.each` in a `node:test` file throws at definition time, so four `AC-F02-10` assertions never
  ran and `node:test` hides it in `# fail`) is **fixed now, QA-only, one line class** in
  `tests/phase-02/f02-units-and-date-helpers/f02-source-scan.test.mjs` (`it.each(MODULES)` → a `for`
  loop of `it`, nothing else; `it.each` stays legal in **Vitest** files), closure before the F10
  gate with zero `not ok` lines and the measured per-file count (PM count 8 → **14**) → `B-02-17`,
  **not** a rework and **not** backlogged; **C** new **standing rule — every `node --test` claim
  reports zero `not ok` lines**; **D** **`B-02-16` authorized** (commit `phase-02: review schemas
  [F09]`, explicit paths only, expected fresh-clone numbers); **E** F10/F11 re-checked — neither
  invalidates a `tests/phase-02` package-wide scan, no card amendment; notes N1-N7 ruled (incl.
  `B-02-08`'s F09 decider: plain semantic labels, `safeTextSchema(200)` on the three notes, plain
  bounded `exerciseId`).
- **DR-34** — F10 gate **ACCEPT at rework loop 0**: **A** the two QA test edits confirmed in
  writing (the DR-14 item 3 `packages/storage` positive pinning in
  `tests/f01/workspace-contract.test.mjs` — 5 placeholder `it`s retired → 6 positive `it`s, exact
  flat **8-file** `src` set, `tests/f01` **76/76**, arithmetic 75 − 5 + 6; and the **`B-02-17`**
  `D-01-F09-1` fix — `it.each(MODULES)` → a `for` loop of `it`, **14/14** with **0 `not ok`**,
  Phase 02 guard run **245/245**); **B** **`B-02-17` CLOSED**; **C** notes N1-N6 ruled (N1 accept
  **76/76**, no re-merge; N2 instant-grammar leniency and N3 ms resolution accepted as-is →
  **`B-02-18`**; N4 within-input duplicate ties without tombstone preference, N5 literal
  `isTombstone`, N6 three QA-side test-expectation errors accepted); **D** **`B-02-19`** (F10
  commit `phase-02: storage adapter and merge [F10]`, explicit paths only, `package.json`/
  `pnpm-lock.yaml` unchanged and out) **AUTHORIZED**, **`B-02-18`** opened non-blocking; **E**
  the F09 commit exists at `45161f2`, `B-02-16`'s fresh-clone re-check still outstanding, F11
  re-checked — no card amendment, `B-02-08`/`B-02-12` gain no new member.
- **DR-35** — F11 gate **ACCEPT at rework loop 0**: **A** F11 accepted on **6/6 ACs** — the QA
  19-test guard (7 acceptance + 12 negative controls, biting on the committed Phase 01 README
  fixture), `tests/f07` **56/56 with `tests/**` untouched**, README diff `21 11` in the three
  permitted regions only, root gauntlet green in the working tree and in a fresh clone at
  `5db4d7e`; **B** **`D-01-F11-1` fixed now, QA-only, scoping-only, not a rework and not
  backlogged** (same class as `D-01-F09-1`) — one file
  `tests/phase-02/f01-record-envelope-and-ulid/f01-vite-ignore-config.test.mjs` (12/14 in a
  clone, 243/245, 1 `not ok`; pre-existing since `e1eae9e [F01]`, **not** F11 code): the
  cache-presence test becomes **working-tree-aware** (present → every current assertion verbatim;
  absent in a clone → the test still runs and passes on a real invariant, recommended
  `git ls-files apps/web/.vite` empty, branch visible in the name/message), the `git check-ignore`
  probe becomes **path-existence-independent** (trailing-slash directory form and/or `--no-index`,
  keeping the three probes and the `.gitignore:\d+:\.vite/` line-format pin; the sibling "nine
  Phase 01 patterns" test, the `.openidea` pin and the `AC-F01-15`/`AC-F01-17` describes stay
  byte-identical), plus a **bite proof in the clone**; closure = fresh clone
  `f01-vite-ignore-config` exits 0 / **0 `not ok`**, Phase 02 guard run **264/264 with zero
  `not ok`**, working tree the same, per-file count reported as measured (default **14**) →
  **`B-02-20`**; **C** notes N1-N4 ruled (N1 concurrent-load property-suite timeouts accepted —
  **the phase regression runs the phase-02 Vitest runner isolated** → **`B-02-22`**; N2 F11
  uncommitted → **`B-02-21`**; N3 QA-owned test defect, correctly not edited mid-pass; N4
  dev-report claims reproduced); **D** **`B-02-21` AUTHORIZED** (F11 commit
  `phase-02: README Phase 2 refresh [F11]`, explicit paths only, then the fix commit
  `phase-02: clone-safe f01 vite-ignore guard [gate]`, then QA fresh-clone re-check at that HEAD
  — one clone closes `B-02-20`, `B-02-21` and the ten outstanding `B-02-02`…`B-02-19` items);
  **F11 card QA-owned line amended** to name the authorized file; `B-02-05`/`B-02-08`/`B-02-10`/
  `B-02-12`/`B-02-18` unchanged.

## What Exists (Phase 01, approved)

- Root pnpm workspace (11 root scripts, exact texts fixed by the Phase 01 plan), eslint,
  prettier, root `vitest.config.ts` (`apps/*` + `packages/*` projects), `db/migrations/README.md`.
- Six `packages/*` placeholder packages (`PACKAGE_NAME` stub + one test each) — Phase 02
  replaces the `packages/shared` and `packages/storage` stubs.
- `apps/api` (`@coach/api`): Hono Worker, only `GET /api/health` →
  `{"status":"ok","service":"coach-api"}`, D1 binding `env.DB` with placeholder id, no
  logging/CORS/auth.
- `apps/web` (`@coach/web`): Vite + React 19 + Tailwind v4 + react-router 7, routes `/`,
  `/plan`, `/reviews`, `/settings`, `*`; `AppShell` nav; zod health client + `/api` dev
  proxy; PWA (manifest, 192/512 icons, `sw.js`, `/api/` `NetworkOnly`, precache 7 entries /
  347.71 KiB); dev-only `LoadDemoProfileStub` (absent from `dist/**`).
- `scripts/test-e2e-placeholder.mjs` + root `README.md` (the F07 contract: 11 documented
  root scripts, ordering, prerequisites wording, owner-only deploy boundary, Phase 9 e2e
  statement).
- Phase 01 QA regression: **506/506** (`tests/f01` 71, f02 38, f03 76, f04 120, f05 89, f06
  56, f07 56) from a fresh clone at `dcc4404`; `pnpm test` 21 files / 202 tests ×4 `NODE_ENV`.

## Phase 02 (complete — `awaiting_owner`; all eleven features ACCEPT, regression PASS at `1984cef`)

- **F01 — ACCEPT (rework loop 0).** `packages/shared` now exports `RECORD_SCHEMA_VERSION` /
  `recordBaseShape`, `ulidSchema` / `isUlid` / `createUlid`, `isoDateTimeSchema` /
  `localDateSchema` / `weekdaySchema` / `hhmmSchema`, `stripControlChars` / `safeTextSchema`
  (`ULID_LENGTH` also exported), declares `zod ^4.6.7`, and `src/index.ts` is a pure barrel of
  the four modules; the DR-22 ignore lines are in `.gitignore`, `eslint.config.js` and
  `.prettierignore`. Evidence: `pnpm test` **25 files / 339 tests** ×4 `NODE_ENV`,
  `pnpm typecheck` **8** `Done`, `pnpm build` = Phase 01 baseline, `tests/f01` **75/75**, QA
  suites **206 + 33**. F01 is **uncommitted** → `B-02-02`.
- **F02 — ACCEPT (rework loop 0).** `packages/shared` now also exports `paceSecPerKm`,
  `formatPace`, `parsePace` (`units/pace.ts`), `formatDuration`, `parseDuration`
  (`units/duration.ts`), `isValidLocalDate`, `toLocalDate` (`date/local-date.ts`),
  `mondayOfWeek`, `weeksBetween` (`date/week.ts`); barrel = 8 relative re-exports; colocated
  tests for the package 138 → 329 (+191: 65 pace, 49 duration, 5 barrel, 50 local-date,
  22 week). Evidence:
  `pnpm test` **30 files / 530 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`,
  `pnpm build` = pinned baseline, `tests/f01` **75/75**, QA suites **312 + 11** (518 across
  `tests/phase-02`), 5/5 mutation controls killed, four host `TZ` values identical. F02 is
  **uncommitted** → `B-02-03`.
- **F03 — ACCEPT (rework loop 0).** `packages/shared` now also exports `goalSchema` / `Goal`,
  `runResultSchema` / `RunResult`, **`injuryHistorySchema`** (the single
  `none|minor|recurring` enum F06 reuses), `fitnessProfileSchema` / `FitnessProfile`
  (`domain/profile.ts`), `userSettingsSchema` / `UserSettings` and
  `DEFAULT_AI_MONTHLY_CALL_BUDGET = 20` (`domain/settings.ts`); the barrel is 11 relative
  re-exports. All three are `z.strictObject` at every level, spread `recordBaseShape` where a
  record is required, import only `zod` + relative F01 modules, and carry no `.default()`, no
  credential field, no clock/randomness/I-O. `RunResult` has **no** envelope; `UserSettings`
  stores no secret (the device-only AI key arrives in Phase 21). Colocated tests: 77 new
  (goal 20, profile 30, settings 27; package 329 → 406). Evidence: `pnpm test` **33 files /
  607 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, `pnpm build` = pinned baseline,
  `tests/f01` **75/75**, QA suites **401 + 20** (`tests/phase-02` **919** Vitest + 64
  `node --test`), 9/9 mutation controls killed. QA guard extensions confirmed (**DR-25**); six
  QA notes ruled (1-2 → `B-02-05`, 3-6 as-is); F04 card QA-owned guard line amended
  (25 → 29 files, 27 → 34 barrel symbols). F03 is **uncommitted** → `B-02-04`.
- **F04 — ACCEPT (rework loop 0).** `packages/shared` now also exports `activityLapSchema` /
  `ActivityLap`, `activitySchema` / `Activity` (`domain/activity.ts`), `strengthTemplateSchema`
  / `StrengthTemplate` (the **single** `'A' | 'B' | 'C'` definition), `strengthSkipReasonSchema`,
  `strengthSetSchema`, `strengthExerciseSchema`, `strengthSessionSchema` / `StrengthSession`
  (`domain/strength.ts`); the barrel is 13 relative re-exports (34 runtime symbols). Both
  modules are `z.strictObject` at every level, spread `recordBaseShape` where a record is
  required, import only `zod` + relative F01 modules, and carry no clock, randomness, `console.`,
  I/O or network; the `source` enum and the shared heart-rate schema stay module-private.
  `Activity` embeds `laps` (≤ 500, may be empty), has the denormalized `localDate`, a
  lowercase-64-hex `fileSha256` and a nullable `note`; `StrengthSession.note` is optional
  (not nullable); `laps`/`sets`/`exercises` ceilings are 500 / 20 / 30. Colocated tests: 83 new
  (activity 37, strength 46; package 406 → 489). Evidence: `pnpm test` **35 files / 690 tests**
  ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, `pnpm build` = pinned baseline, `tests/f01`
  **75/75**, QA suites **339 + 20** (`tests/phase-02` **1258** Vitest + 84 `node --test`),
  **17/17 mutation controls killed**. QA guard extensions confirmed (**DR-26 A**); `weightKg`
  fractional ruling confirmed; six QA notes ruled; F05 card QA-owned line amended (29 → 33
  files, 34 → 40 barrel symbols, plus the `tests/f04` file for `B-02-06`). F04 is
  **uncommitted** → `B-02-07`; `D-01-F04-1` → `B-02-06` (QA-only DR-14 adaptation authorized,
  **must close before the Phase 02 gate**); `B-02-08` open (non-blocking).
- **F05 — ACCEPT (rework loop 0).** `packages/shared` now also exports `TEMPLATE_SCHEMA_VERSION`
  / `templateSchema` / `Template` (`domain/template.ts`) and `plannedTargetSchema` /
  `PlannedTarget`, `plannedSessionSchema` / `PlannedSession`, `planWeekSchema` / `PlanWeek`,
  `planSchema` / `Plan` (`domain/plan.ts`); the barrel is 15 relative re-exports (40 runtime
  symbols, +6). Both modules are `z.strictObject` at every level (seven template levels incl.
  module-private helpers), `planSchema` spreads `recordBaseShape`, `plannedSessionSchema`
  imports `strengthTemplateSchema` from `domain/strength.ts` (no second `'A'|'B'|'C'` literal),
  imports are `zod` + relative F01/F04 modules only, and there is no clock, randomness,
  `console.`, I/O, network, `eval` or `Function(`. `Template` is a **document** (slug `id`, no
  timestamps) validated **structurally only** — pace grammar, `distanceKm` tokens, expressions,
  fraction sums, `phase` cross-references and the 256 KB limit are Phase 4 `parseTemplate` work.
  `PlannedSession.id` is a ULID and `strengthTemplate` is non-null exactly when
  `slot === 'strength'`; `Plan` stores **no** session status and **no** planner warnings.
  Colocated tests: 82 new (template 35, plan 47; package 489 → 571). Evidence: `pnpm test`
  **37 files / 772 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, `pnpm build` = pinned
  baseline, `tests/f01` **75/75**, `tests/f04` **121/121**, QA suites **326 + 23**
  (`tests/phase-02` **1584** Vitest + **107** `node --test`), **16 mutants / 17 kills**. QA guard
  adaptations confirmed (**DR-27 A**) and **`B-02-06` CLOSED**; six notes ruled (1-2 →
  `B-02-10`, 4 → `B-02-08` extended, 3/5/6 as-is); F06 card QA-owned line amended (33 → 39
  files, 40 → 48 barrel symbols). F05 is **uncommitted** → `B-02-09`; `B-02-10` open
  (non-blocking).
- **F06 — ACCEPT (rework loop 0).** `packages/shared` now also exports `adviceSchema` / `Advice`
  (`domain/advice.ts`), `adjustmentTypeSchema` / `AdjustmentType` / `adjustmentParamsSchema` /
  `adjustmentSchema` / `Adjustment` (`domain/adjustment.ts`) and `agentSnapshotSessionSchema` /
  `agentSnapshotSchema` / `AgentSnapshot` / `proposedAdjustmentSchema` / `ProposedAdjustment` /
  `agentOutputSchema` / `AgentOutput` (`domain/agent.ts`); the barrel is 17 relative re-exports
  (48 runtime symbols, +8). All three modules are `z.strictObject` at every level,
  `adviceSchema`/`adjustmentSchema` spread `recordBaseShape`, both carry the two-direction
  `ruleId` cross-field rule, `proposedAdjustmentSchema` is defined **once** and used by both
  `agentSnapshotSchema.engine.proposedAdjustments` and `agentOutputSchema.proposedAdjustments`,
  `AgentOutput.schemaVersion: 1` is required (DR-18), neither document carries a record
  envelope, and every AI-facing string goes through `safeTextSchema` (control characters
  stripped, HTML kept as plain text, 400/200-char bounds); imports are `zod` + relative modules
  only and there is no clock, randomness, `console.`, I/O, network, `eval` or `Function(`.
  `adjustmentParamsSchema` is a flat record (≤ 20 keys, keys 1-50 chars, values string ≤ 200 /
  number / boolean / null, no nesting). Colocated tests: 109 new (advice 22, adjustment 35,
  agent 52; package 571 → 680). Evidence: `pnpm test` **40 files / 881 tests** ×4 `NODE_ENV`,
  `pnpm typecheck` **8** `Done`, `pnpm build` = pinned baseline, `tests/f01` **75/75**,
  `tests/f04` **121/121**, QA suites **132 + 30** (`tests/phase-02` **1716** Vitest + **137**
  `node --test`), **21 mutants / 21 kills**, red-first evidence recorded. QA guard adaptations
  confirmed (**DR-28 A**: 39-file `src` pin, 48-symbol barrel) — the developer stopped and
  reported the two red point-in-time pins instead of touching `tests/**`; eight notes ruled
  (PM defaults confirmed in force, `__proto__` skip accepted, `params` strings → `B-02-08`
  extended, duplicated private enums accepted → `B-02-12`); F07 card QA-owned line amended
  (39 → 43/44 files, 48 → 93 barrel symbols). F06 is **uncommitted** → `B-02-11`; `B-02-12`
  open (non-blocking).
- **F07 — ACCEPT (rework loop 0).** `packages/shared` now also exports
  `REVIEW_ENUMS_SCHEMA_VERSION = 1`, the 20 review id/range arrays (`FELT_STRENGTH_*`,
  `RPE_DESCRIPTORS`, `BODY_AREAS`, `PAIN_SIDES`/`PAIN_CHARACTERS`/`PAIN_WHEN`/`PAIN_EFFECTS`/
  `PAIN_LABELS`, `COMPLETION_VALUES`/`COMPLETION_REASONS`, `CHALLENGE_IDS`,
  `STRENGTH_CHALLENGE_IDS`, `TANK_VALUES`, `LEG_SORENESS_VALUES`, `STRENGTH_FORM_VALUES`,
  `STRENGTH_DIFFICULTY_VALUES`, `NEXT_DAY_AREAS`, `REPS_IN_RESERVE_VALUES`,
  `EXTRA_SETS_POSSIBLE_VALUES`), the 21 zod schemas (`oneToFiveSchema` shared by
  `feltStrengthSchema`/`sleepQualitySchema`), `describeRpe`, the **frozen** `REVIEW_ENUMS`
  bundle (`review/enums.ts`) and `REVIEW_TRANSLATION_EN` (`review/translation.en.ts`:
  `schemaVersion: 1`, `locale: 'en'`, the **17** contracted maps typed
  `Record<EnumId, …>`, §2.3 labels and tips verbatim, `other.tip === null`, no HTML/DOM sink);
  the barrel is 19 relative re-exports (**93** runtime symbols, +45). `enums.ts` holds ids,
  ranges, schemas and the version only — no English sentence or tip text, no `'A'|'B'|'C'` or
  `no_equipment` literal, no clock/randomness/`console.`/I-O/network/`eval`. Colocated tests:
  47 new (enums 31, translation 16; `packages/shared/src` **43** files / 727 tests). Evidence:
  `pnpm test` **42 files / 928 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, `pnpm build`
  = pinned baseline, `tests/f01` **75/75**, `tests/f04` **121/121**, QA suites **165 + 23**
  (`tests/phase-02` **1881** Vitest + **160** `node --test`), **18 mutants / 18 kills**, red-first
  evidence recorded. QA guard adaptations confirmed (**DR-29 A**: 43-file `src` pin, 93-symbol
  barrel) — the developer stopped and reported the two red point-in-time pins instead of touching
  `tests/**`; six notes ruled (`feltStrength` = `FELT_STRENGTH_IDS` → `B-02-14`, the 17-map
  translation contract confirmed, `TankValue` alias, no numeric `z.infer` aliases, unfrozen
  translation accepted, F07 uncommitted → `B-02-13`). F08 card QA-owned line amended (43 → 49
  files, 93 → 97 barrel symbols). F07 is **uncommitted** → `B-02-13`.
- **F08 — ACCEPT (rework loop 1, round 2).** `packages/shared` now also exports `REVIEW_CONFIG`
  (Review §6.3 verbatim, frozen at every level, `ReviewConfig = typeof REVIEW_CONFIG`;
  `review/config.ts`), `PainEntryLike` / `PainLevel` / `derivePainLevel` (structural input,
  thresholds read from the config, escalating `sharp`/`burning` and `slowed`/`stopped` typed with
  `satisfies`, never mutates, never throws; `review/pain.ts`) and `computeLateByHours` (clamped ≥ 0,
  2-decimal rounding, `RangeError` on an unparseable **or calendar-impossible** instant via
  module-local month/day/leap/hour/minute/second bounds checked as written before `Date.parse`, no
  clock) / `isLateReview` (strict `>`, custom config honoured; `review/late.ts`); the barrel is 19
  relative re-exports (**97** runtime symbols, +4) and `packages/shared/src` is **49** files.
  Round 1 was **SEND BACK** on `D-01-F08-1`; rework 1 (module-local component check, no F01 import,
  no new export/file/signature) closed it with the delivered test flipping PASS **unedited**.
  Evidence (round 2): F08 **114/114** Vitest ×3 + **26/26** `node --test` ×3, QA Phase 02
  **1995/1995** ×3 + **186/186** `node --test`, colocated review **112/112**, `tests/f01` **75/75**,
  `tests/f04` **121/121**, `pnpm test` **45 files / 993 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8**
  `Done`, `pnpm build` = pinned baseline; ML1/ML2/ML5 killed by the delivered test, ML3 by the
  colocated rows, ML4/ML6/ML7 equivalent; accepted grammar not narrowed. QA guard adaptations
  **DR-30 A**, dev flags **DR-30 B**, ACCEPT rulings **DR-31**; **`B-02-14` CLOSED**, **`B-02-15`
  authorized** (F08 uncommitted → commit + fresh-clone re-check).
- **F09 — ACCEPT (rework loop 0).** `packages/shared` now also exports `painEntrySchema` /
  `PainEntry`, `runReviewSchema` / `RunReview`, `strengthExerciseReviewSchema` /
  `StrengthExerciseReview`, `strengthReviewSchema` / `StrengthReview`, `nextDayFollowUpSchema` /
  `NextDayFollowUp`, `weeklyReviewSchema` / `WeeklyReview` (`review/schemas.ts`, 351 lines, six
  strict §5 records, `superRefine` cross-field rules — `feltStrength`/`rpe` nullable only for
  `completion === 'skipped'`, `completionReason` required for the four non-`as_planned` values,
  `niggle`/`pain` labels need entries, `painLevel === derivePainLevel(pain)` delegated to F08,
  ≤ 4/≤ 3/≤ 20/≤ 30/≤ 5 bounds with duplicate refines, `safeTextSchema(200)` notes) + 97 colocated
  tests; the barrel is 20 relative re-exports (**103** runtime symbols, +6) and
  `packages/shared/src` is **51** files. Evidence: F09 **296/296** Vitest ×3 + **20/20**
  `node --test` ×3, QA Phase 02 **2291/2291** (43 files), **9/9 mutants killed**, `tests/f01`
  **75/75** (`src` pin **51**), `tests/f04` **121/121**, root `pnpm test` **46 files / 1090 tests**
  ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, `pnpm build` = pinned baseline. QA **PASS WITH
  NOTES**, 0 blocker / 0 major / 1 minor `D-01-F09-1` (pre-existing F02 guard, **not** F09 code →
  fix authorized now → `B-02-17`). Records **DR-33**; **`B-02-16` authorized** (F09 commit +
  fresh-clone re-check).
- **F10 — ACCEPT (rework loop 0).** `packages/storage` is now a real package: `src/types.ts`
  (`CollectionName` = the nine Phase 4 names, `COLLECTION_NAMES` frozen in the contracted order,
  `SyncableRecord`, `MergeableRecord`, `ListQuery`, `StorageChange`, `ExportBlob`, `ImportResult`),
  `src/adapter.ts` (`StorageAdapter` — exactly the seven contracted operations, both `read`
  overloads, all `Promise`-returning except `onChange`), `src/merge.ts` (`isTombstone` literal
  `deletedAt !== null`; `mergeRecords` pure LWW by instant with tombstones kept, tie → tombstone
  then `local`, code-unit sort, no input mutation, component-wise instant validation throwing
  `RangeError` naming the id — no `Date.parse` rollover) and `src/index.ts` (barrel, `PACKAGE_NAME`
  retired) + 4 colocated test files (51 tests; `packages/storage` **4 files / 51 tests**).
  `packages/storage/package.json` unchanged and dependency-free (**DR-16**). Evidence: F10 QA
  **80** Vitest ×3 + **33** `node --test` ×3, QA Phase 02 **2371/2371** (47 files), Phase 02 guard
  run **245/245** with **0 `not ok`**, **14 mutants / 14 killed**, `tests/f01` **76/76**
  (the DR-14 `packages/storage` positive pinning: 5 placeholder `it`s → 6 positive `it`s, exact
  flat 8-file `src` set), `tests/f04` **121/121**, root `pnpm test` **49 files / 1140 tests** ×4
  `NODE_ENV`, `pnpm typecheck` **8** `Done`, `pnpm build` = pinned baseline. QA **PASS WITH
  NOTES**, **0 blocker / 0 major / 0 minor**, 10/10 ACs PASS. Records **DR-34** (guard adaptation
  + `B-02-17` fix confirmed in writing, notes N1-N6 ruled, **`B-02-17` CLOSED**, **`B-02-19`**
  authorized, **`B-02-18`** opened).
- **F11 — ACCEPT (rework loop 0).** `README.md` refreshed in the **three permitted regions
  only** (`git diff --numstat` → `21 11`): the opening summary paragraph (post-Phase 2 workspace,
  "four placeholder packages", no training-logic/UI claim), the two `packages/shared/` +
  `packages/storage/` layout lines (`@coach/shared — zod schemas, units/date helpers, review
  enums + English translation`; `@coach/storage — StorageAdapter interface and mergeRecords`),
  and the "what exists / what does not exist yet" section (heading reworded, 2 added bullets, the
  workspace bullet, the training-logic bullet with `Phases 3–11` and no `schemas, units, storage
  contracts`). Every unchanged section is byte-identical (Prerequisites `.env` sentence, Install,
  Run both dev servers, Run one app in dev, Checks, Manual browser checks, End-to-end tests,
  Worker dry-run, Deploy (owner only), the 11-row Root scripts table, the "Root tooling files"
  paragraph), the `pnpm` inventory stays **exactly 11**, URLs stay localhost-only, every
  `@coach/*`/`--filter` resolves, the owner-only deploy boundary and the Phase 9 e2e notice are
  intact, and the Phase 2 QA runner stays undocumented (REQ-F11-3 / DR-21). Evidence: F11 QA
  **19/19** `node --test` ×3 with 0 `not ok` (7 acceptance tests + 12 negative controls; the
  guard fails on the committed Phase 01 README fixture), `tests/f07` **56/56 with `tests/**`
  untouched**, `tests/f01` **76/76**, `tests/f02`…`f07` **512/512**, QA Phase 02 Vitest
  **2371/2371** (47 files), Phase 02 `node --test` **264/264** (working tree) and **243/245**
  in a fresh clone at `5db4d7e`, root `pnpm test` **49 files / 1140 tests** ×4 `NODE_ENV`,
  `pnpm typecheck` **8** `Done`, `pnpm build` = pinned baseline. QA **PASS WITH NOTES**, 0
  blocker / 0 major / **1 minor `D-01-F11-1`** (pre-existing QA-owned F01 guard, **not** F11
  code → fixed now, QA-only → **`B-02-20`**). Records **DR-35**; **`B-02-21` authorized** (F11
  commit + fresh-clone re-check); **`B-02-22`** opened non-blocking. **Last feature — the phase
  is at completion.**

## Open Backlog

**Phase 04 (in progress) — items owned so far.** **Due before the Phase 04 gate (one clone closes all
five):** `B-04-01` (F01 commit + fresh-clone re-check), `B-04-02` (clone half — `tests/f05` **89/89**
zero `not ok`, measured green in the F02 and F03 QA passes), `B-04-03` (F02 commit + clone),
`B-04-04` (`D-04-F02-1` QA-only AST fix — **measured closed in the working tree**, F01 phase-04 suite
**57/57**; clone half), `B-04-07` (**new at the F03 round-2 gate, AUTHORIZED** — F03 commit
`phase-04: parse template from JSON and CSV [F03]` + clone). **Open, non-blocking:** `B-04-05` (CSV
`distance_km` ergonomics — a grammar-valid cell is required even when every segment declares its own
distance; a future template-format revision or the owner at the Phase 04 review), `B-04-06` (CSV dialect
breadth — no quoting/escaping, cells untrimmed → **F05**'s built-in CSV must stay comma-free inside
cells), `B-04-08` (**new at the F03 round-2 gate** — `D-04-F03-2`, pre-existing **QA-owned** phase-04
test infrastructure: the F01 `f01-guard-bite` stale-lockfile subtest copies the tree and spawns a cold
`pnpm install`, timing out at 120 s in 2 of 13 full-parallel runner invocations, 8/8 isolated;
**timeout policy**: timeout unchanged, no skip/retry/deletion/assertion change, runner claims reported in
both forms, the **phase regression runs the phase-04 runner isolated**, a QA-only timeout-headroom raise
or serialization is authorized at the phase regression if it reproduces, and the runner must be green in
the form it is run at the gate — owner QA). **Closed at the F03 round-2 gate:** **`B-02-08` Phase 4
half** (control characters rejected, never stripped, in JSON and every CSV cell; the Phase 8 half stays
open with its owner).

**Phase 03 gate closure (DR-48 D) — six items CLOSED** on the regression clone at `bfc0c0d`:
`B-03-02` (F01 `59dbb3a`), `B-03-04` (F02 `377ecd8`), `B-03-07` (F03 `ee437ba`), `B-03-08` (F04
`7683733`), `B-03-09` (F05 `20631fb`), `B-03-10` (F06 `bfc0c0d`) — every expected number matched,
`tests/f01` **77/77** (exact flat **16**-file `src` set, 8 runtime names), Phase 03 QA **44 files /
742 tests** + **71 suites / 207 tests** with zero `not ok`, `tests/phase-02` **264/264**, and no
F01–F06 feature reopens. **Still open, non-blocking (5):** **`B-03-01`** (README still calls
`packages/fitness` a placeholder → **Phase 4 card**, which must name the three pinned
`tests/phase-02/f11-readme-phase2-refresh` assertions and authorize a QA-only scoping-only
adaptation), **`B-03-03`** (48 h bracket endpoint reachable only from ≈72.7 km → **Phase 9**
predicted-times screen; F05 discharged its B-goal-table expectation, no clamp), **`B-03-05`**
(build-bearing earlier-phase suites run sequentially — standing procedure, honoured in the
regression), **`B-03-06`** (`Symbol` cast throws `TypeError` instead of `RangeError` across
`paces.ts`/`vdot.ts`/`equivalent-time.ts`/`baseline.ts`/`feasibility.ts` — minor, backlogged not
reworked, unreachable through the typed signatures, fail-closed; a later hardening card may close it
as "no code change"), **`B-03-11`** (forward note to the **Phase 4 `generatePlan` card**: seed a
brand-new runner's starting volume and keep `maxWeeklyIncreasePct` / `longRunStepKm` / `avgWeeklyKm4w`
/ `peakWeeklyKm` non-degenerate; do not add a clamp on the model's behalf). Carried Phase 01/02
items stay open and non-blocking. The Phase 02 record below is kept as history.

**Phase 02 gate closure (DR-36 C) — the twelve outstanding items are CLOSED** on the regression
evidence at `1984cef`: `B-02-02` (F01 commit `e1eae9e`), `B-02-03` (F02 `716c708`), `B-02-04`
(F03 `95731a9`), `B-02-07` (F04 `e99a029`), `B-02-09` (F05 `3b36f35`), `B-02-11` (F06 `6960f97`),
`B-02-13` (F07 `966cfb4`), `B-02-15` (F08 `a6adfc0`), `B-02-16` (F09 `45161f2`), `B-02-19` (F10
`5db4d7e`), `B-02-20` (`D-01-F11-1` QA-only guard fix, `1984cef`) and `B-02-21` (F11 `874aa7a` +
the clone re-check) — each closure condition was "commit + fresh-clone re-check", satisfied by the
single clean clone at `1984cef`. Earlier closures stand: `B-01-01`, `B-02-01`, `B-02-06`,
`B-02-14`, `B-02-17`. **Still open and non-blocking (6):** `B-02-05` (Phase 9 Settings UI /
Phase 21 AI-provider card), `B-02-08` (Phase 4 `parseTemplate` / Phase 8 diff-undo UI), `B-02-10`
(Phase 4 planner card), `B-02-12` (Phase 8 rule-engine card), `B-02-18` (Phase 5 local-adapter /
Phase 13 Drive-sync cards), `B-02-22` (property-suite timeout headroom; the phase-02 Vitest runner
is run **isolated**, DR-35 C). Plus the carried Phase 01 observations `B-01-03`, `B-01-05`,
`B-01-09`, `B-01-10`, `B-01-13`, `B-01-15`. The entries below are kept as the historical record of
each item's terms and its closure evidence.

**New: `B-02-20` (open, QA-only fix AUTHORIZED, must close before the Phase 02 gate — DR-35 B)**
— `D-01-F11-1`: `tests/phase-02/f01-record-envelope-and-ulid/f01-vite-ignore-config.test.mjs`
fails **only in a fresh clone** (12/14; Phase 02 guard run 243/245, 1 `not ok`; 14/14 in the
working tree with the cache present; pre-existing since `e1eae9e [F01]`, **not** F11 code):
(a) `existsSync(apps/web/.vite)` cannot hold in a clone (untracked git-ignored cache);
(b) `git check-ignore -v apps/web/.vite` without a trailing slash exits 1 for a non-existent
path against a directory-only pattern (`apps/web/.vite/` exits 0 → `.gitignore:10:.vite/` — the
**config is correct**, the **probe form is wrong**). Fix: cache-presence test
**working-tree-aware** (present → every assertion verbatim; absent → the test still runs and
passes on a real invariant, recommended `git ls-files apps/web/.vite` empty), ignore-rule probe
**path-existence-independent** (trailing-slash directory form and/or `--no-index`, keeping the
three probes and the `.gitignore:\d+:\.vite/` pin, the sibling "nine Phase 01 patterns" test and
the `.openidea` pin byte-identical), a **bite proof in the clone**, closure = fresh clone
**264/264 with zero `not ok`** and the working tree the same, per-file count as measured
(default **14**). No developer action, no production/config/`.gitignore` change, no F11 rework.
**It is the only thing blocking the closure of the ten fresh-clone items below.**
**New: `B-02-21` (open, commit AUTHORIZED, must close before the Phase 02 gate — DR-35 D)** — F11
is uncommitted (all F11 evidence is working-tree evidence; the clone at `5db4d7e` carries the
Phase 1 README and no `tests/phase-02/f11-*`). Order: (1) commit `phase-02: README Phase 2
refresh [F11]`, explicit paths only, never `git add -A` (`README.md`,
`tests/phase-02/f11-readme-phase2-refresh/**`, the F11 reports, PM doc updates; `apps/web/.vite/`,
`.openidea/`, `.commandcode/taste/taste.md` stay out), (2) QA applies the `B-02-20` fix,
(3) commit `phase-02: clone-safe f01 vite-ignore guard [gate]` (that test file, the QA
test-report addendum, PM doc updates), (4) QA fresh-clone re-check at that HEAD: install 0, lint
0, typecheck **8** `Done`, `pnpm test` **49 files / 1140 tests** ×4 `NODE_ENV`, format 0, build =
pinned baseline, `test:e2e` 0, `tests/f01` **76/76**, `tests/f02`…`f07` 512/512, Phase 02 Vitest
**2371/2371** (isolated), Phase 02 `node --test` **264/264 with zero `not ok`**
(`f01-vite-ignore-config` **14/14**, `f02-source-scan` **14/14**), F11 suite **19/19**, barrel pin
**103**, `packages/shared/src` **51** files, `packages/storage` 4 files / 51 tests. **That one
clone also closes `B-02-02`, `B-02-03`, `B-02-04`, `B-02-07`, `B-02-09`, `B-02-11`, `B-02-13`,
`B-02-15`, `B-02-16`, `B-02-19`.**
**New: `B-02-22` (open, non-blocking — DR-35 C)** — two 10,000-case property suites
(`f09-property.test.ts`, `f10-merge-property.test.ts`) can time out at the Vitest 5 s default
under concurrent load (2369/2371 once; isolated ×3 → 2371/2371, 3.6–4.0 s / 2.4–2.8 s). No
Phase 2 test edit; **the phase regression runs the phase-02 Vitest runner isolated**; a QA-owned
`testTimeout` bump is a candidate later card.
**New: `B-02-18` (open, non-blocking — F10 notes N2/N3; DR-34 C)** — `mergeRecords` instant-grammar
leniency (`YYYY-MM-DDTHH:MMZ` without seconds accepted while `isoDateTimeSchema` requires seconds;
leniency only, the shared zod schemas stay the validation boundary) and millisecond resolution
(fractions beyond 3 digits collapse to ms). The **Phase 5 local-adapter** card and the **Phase 13
Drive-sync** card decide; no Phase 2 action.
**New: `B-02-19` (open, must close before the Phase 02 gate — commit AUTHORIZED, DR-34 D)** — F10
is uncommitted; orchestrator commit `phase-02: storage adapter and merge [F10]`, explicit paths
only, never `git add -A` (`packages/storage/package.json` and `pnpm-lock.yaml` unchanged and out;
`apps/web/.vite/`, `.openidea/`, `.commandcode/taste/taste.md` out): `packages/storage/src/
{types,adapter,merge,index}{,.test}.ts`, `tests/f01/workspace-contract.test.mjs`,
`tests/phase-02/f02-units-and-date-helpers/f02-source-scan.test.mjs`,
`tests/phase-02/f10-storage-adapter-and-merge/**`, the F10 reports and the PM doc updates; then
QA's fresh `git clone` re-check: `pnpm test` **49 files / 1140 tests** ×4 `NODE_ENV`, `pnpm
typecheck` **8** `Done`, `pnpm build` = pinned baseline, `tests/f01` **76/76**, `tests/f04`
**121/121**, QA Phase 02 Vitest **2371/2371** (f10 **80**), QA Phase 02 `node --test`
**245/245 with zero `not ok`**, barrel pin **103**.
**Closed: `B-02-17` (F10 gate, DR-34 B)** — the `it.each` → `for` fix landed;
`f02-source-scan.test.mjs` **14/14** with **zero `not ok`** lines and four visible passing module
subtests; Phase 02 guard run **245/245**. Not a rework; F09 does not reopen.
**New: `B-02-16` (open — commit landed at `45161f2 phase-02: review schemas [F09]`, fresh-clone
re-check still outstanding, must close before the Phase 02 gate — commit AUTHORIZED at the F09 gate,
DR-33 D)** — Phase 02 F09 is uncommitted (the dev report, the QA round and every F09 number are
working-tree evidence; same class as `B-02-02`…`B-02-15`). The gate is **ACCEPT at rework loop 0**,
so the orchestrator commit `phase-02: review schemas [F09]` is authorized — **explicit paths only**,
never `git add -A` (`apps/web/.vite/`, `.openidea/` and the pre-existing `.commandcode/taste/taste.md`
modification stay out): `packages/shared/src/review/schemas{,.test}.ts`,
`packages/shared/src/index.ts`, `tests/f01/workspace-contract.test.mjs`,
`tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts`,
`tests/phase-02/f04-activity-and-strength-schemas/f04-source-scan.test.mjs` (DR-32),
`tests/phase-02/f09-review-schemas/**`,
`tests/phase-02/f02-units-and-date-helpers/f02-source-scan.test.mjs` (**only if** the `B-02-17` fix
lands before the commit; otherwise it ships with F10), the F09 reports and the PM doc updates; then
QA's fresh `git clone` re-check: install 0, lint 0, typecheck **8** `Done`, `pnpm test` **46 files /
1090 tests** ×4 `NODE_ENV`, format 0, build = pinned baseline, `test:e2e` 0, `tests/f01` **75/75**
(`src` pin **51**), `tests/f04` **121/121**, `tests/f02`…`tests/f07` green, QA Phase 02 Vitest
**2291/2291** (f09 **296**), QA Phase 02 `node --test` **206 counted / 206 pass** plus the
`AC-F02-10` suite-definition line only if the fix has not landed, barrel pin **103**. Numbers in the
F09 gate §"Fresh-Clone Re-check".
**New: `B-02-17` (CLOSED at the F10 gate — DR-34 B; was QA-only, AUTHORIZED, must close before the
F10 gate)** — `D-01-F09-1`: a
`node:test` guard that silently never ran
(`tests/phase-02/f02-units-and-date-helpers/f02-source-scan.test.mjs:41` uses `it.each`, which
`node:test` lacks → the `describe` throws at definition time, the four `AC-F02-10` module-existence
assertions never executed since the F02 commit `716c708`, and the two following `it`s never
registered; `node:test` does not count a suite-definition error in `# fail`, so the run still printed
`206 / 206` and exited 0). **Fixed now (DR-33 B), not backlogged:** replace with a `for` loop of
`it` in the same `describe`, body and message verbatim, nothing else; `it.each` stays legal in
Vitest files (`f01-…/barrel.test.ts` untouched); QA sweeps every `*.test.mjs` for
`it.each`/`test.each`/`describe.each`. **Closure:** the file and the phase-02 guard run exit 0 with
**zero** `not ok` lines and four visible passing module subtests; per-file count reported as
measured (PM count 8 → **14**, QA's "8 → 11" looks low). No developer action, no production change,
nothing lowered. Earlier F02…F08 "186/186" guard claims are counted-but-incomplete (no test failed,
so no gate verdict changes). Standing rule adopted with it (**DR-33 C**): every `node --test` claim
reports zero `not ok` lines.
**`B-02-15` (open, commit AUTHORIZED at the F08 gate round 2)** — Phase 02 F08 is uncommitted at
gate time (all F08 evidence, both QA rounds, is working-tree evidence; QA Note N3). **The gate is
now ACCEPT at rework loop 1**, so the orchestrator commit
`phase-02: review config, pain and late helpers [F08]` is authorized — **explicit paths only**, never
`git add -A` (`apps/web/.vite/`, `.openidea/` and the pre-existing `.commandcode/taste/taste.md`
modification must stay out): `packages/shared/src/review/{config,pain,late}{,.test}.ts`,
`packages/shared/src/index.ts`, `tests/f01/workspace-contract.test.mjs`,
`tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts`,
`tests/phase-02/f08-review-config-pain-late-helpers/**`, the F08 reports and the PM doc updates; then
QA re-runs a fresh `git clone` re-check (`pnpm test` **45 files / 993 tests** ×4 `NODE_ENV`,
`pnpm typecheck` **8** `Done`, `pnpm build` = pinned baseline, `tests/f01` **75/75** with the 49-file
`src` pin, `tests/f04` **121/121**, QA Phase 02 **1995** Vitest (f08 **114**) + **186** `node --test`,
barrel pin **97**). Must close before the Phase 02 gate.
**`B-02-14` (CLOSED at the F08 gate round 2 — DR-31)** — the F07 bundle-test leniency is now covered
by an exact pin inside the F08 suite (`f08-barrel.acceptance.test.ts`: `REVIEW_ENUMS.feltStrength` is
`FELT_STRENGTH_IDS` by identity, is not `FELT_STRENGTH_VALUES`, five §2.1 ids checked; mutant M28
kills the alternative) and the F07 file was correctly left alone. No developer action.
**New: `B-02-13` (open, must close before the Phase 02 gate)** — Phase 02 F07 is uncommitted at
gate time (branch `phase-02-shared-schemas` + uncommitted F07 working tree; all F07 evidence is
working-tree evidence). The orchestrator commit (`phase-02: review enums and English translation
[F07]`, **explicit paths only**, never `git add -A` — `apps/web/.vite/`, `.openidea/` and the
pre-existing `.commandcode/taste/taste.md` modification must stay out) is authorized, then QA
re-runs a fresh `git clone` at that commit (`pnpm test` **42 files / 928 tests** ×4 `NODE_ENV`,
`pnpm typecheck` **8** `Done`, `pnpm build` = pinned baseline, `packages/shared` **22 files /
727 tests** (derived), `tests/f01` **75/75**, `tests/f04` **121/121**, `tests/f02`…`tests/f07`,
QA Phase 02 suites **1881** Vitest + **160** `node --test`). One clone covers `B-02-02`…`B-02-11`
too if F01–F07 are committed together.
**`B-02-14` — CLOSED at the F08 gate round 2 (see the entry above and DR-31)** — QA's F07 bundle
test accepted **either** exported felt-strength list for `REVIEW_ENUMS.feltStrength` because
REQ-F07-4 did not say which. PM ruled the contract at the F07 gate:
`REVIEW_ENUMS.feltStrength === FELT_STRENGTH_IDS`, and F08 QA pinned it exactly inside the F08 suite
(mutant M28 kills the alternative). No developer action, nothing weakened.
**New: `B-02-11` (open, must close before the Phase 02 gate)** — Phase 02 F06 is uncommitted at
gate time (branch `phase-02-shared-schemas` + uncommitted F06 working tree; all F06 evidence is
working-tree evidence). The orchestrator commit (`phase-02: advice, adjustment and agent output
schemas [F06]`, **explicit paths only**, never `git add -A`) is authorized, then QA re-runs a
fresh `git clone` at that commit (`pnpm test` **40 files / 881 tests** ×4 `NODE_ENV`,
`pnpm typecheck` **8** `Done`, `pnpm build` = pinned baseline, `tests/f01` **75/75**, `tests/f04`
**121/121**, `tests/f02`…`tests/f07`, QA Phase 02 suites **1716** Vitest + **137**
`node --test`). One clone covers `B-02-02`/`B-02-03`/`B-02-04`/`B-02-07`/`B-02-09` too if
F01–F06 are committed together.
**New: `B-02-12` (open, non-blocking)** — duplicated module-private enum literals in the F06
modules (`engine|ai`, `info|warn|alert`, `quality|long|strength`, `base|build|peak|taper`, the
`ruleId` 1-20 bound): a **DR-17 deviation forced by the exact 48-symbol barrel pin** (a shared
export would widen the public surface). Everything exportable is reused and
`proposedAdjustmentSchema` is defined once. The **Phase 8 rule-engine card** (first multi-module
consumer) decides whether to export single shared definitions with its own barrel widening;
DR-17 stays the standing rule for new enums.
**`B-02-06` — CLOSED at the F05 gate** — `D-01-F04-1`: the Phase-01
`tests/f04/dependency-contract.test.mjs` lockfile-importer guard required every `packages/*`
importer to be `{}` and was red since F01 added `zod` to `packages/shared` (DR-14). The
authorized QA-only, scoping-only adaptation (DR-26 B) landed at F05 QA: per-package membership
check kept, `packages/shared` exactly `zod` **plus** the allowed stricter same-resolved-version
assertion, the other five importers `{}` → `node --test tests/f04/*.test.mjs` **121/121** (8/8;
the 120/120 (7/7) closure condition satisfied and exceeded, no test lost). Recorded as
**DR-27 A**.
**New: `B-02-09` (open, must close before the Phase 02 gate)** — Phase 02 F05 is uncommitted at
gate time (branch `phase-02-shared-schemas` + uncommitted F05 working tree); the orchestrator
commit (`phase-02: template, plan and planned session schemas [F05]`, **explicit paths only**,
never `git add -A`) is authorized, then QA re-runs a fresh `git clone` at that commit
(`pnpm test` **37 files / 772 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, `pnpm build`
= pinned baseline, `tests/f01` **75/75**, `tests/f04` **121/121**, `tests/f02`…`tests/f07`, QA
Phase 02 suites **1584** Vitest + **107** `node --test`). One clone covers
`B-02-02`/`B-02-03`/`B-02-04`/`B-02-07` too if F01–F05 are committed together.
**New: `B-02-10` (open, non-blocking)** — `Plan.version` has no upper bound (literal REQ-F05-6
`integer ≥ 1`) and the `progression.*.peakKm`/`stepKm` bounds are PM defaults (DR-27 C); the
Phase 4 planner card (`generatePlan`/`rebaselinePlan`) decides whether to add a ceiling or
narrow the progression bounds.
**New: `B-02-07` (open, must close before the Phase 02 gate)** — Phase 02 F04 is uncommitted at
gate time (branch at `95731a9` + uncommitted F04 working tree); the orchestrator commit
(`phase-02: activity and strength session schemas [F04]`, **explicit paths only**, never
`git add -A`) is authorized, then QA re-runs a fresh `git clone` at that commit (`pnpm test`
**35 files / 690 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, `pnpm build` = pinned
baseline, `tests/f01` **75/75**, `tests/f04` **121/121**, `tests/f02`…`tests/f07`, QA Phase 02
suites **1258** Vitest + **84** `node --test`). One clone covers `B-02-02`/`B-02-03`/`B-02-04`
too if F01–F04 are committed together.
**`B-02-08` (open, non-blocking; extended at the F05 and F06 gates)** — `StrengthExercise.exerciseId`/
`name`, the F05 plain-bounded free-text fields (`Template.name`/`author`, session
`kind`/`phase`, segment `type`/`pace`/`startKm`, test `label`, `PlannedSession.title`/`kind`/
`templateSessionId`, `Plan.templateId`/`inputHash`, `PlannedTarget.label`) **and** the F06
`Adjustment.params` string values (`string ≤ 200`) carry no control-character stripping (literal
card contracts); the **F09** review schema card, the **Phase 4 `parseTemplate`** card and the
**Phase 8 rule-engine** card decide whether such a string must go through `safeTextSchema`.
Security is proven by the verbatim round-trip tests, not escaping. The UI (incl. the Phase 8
diff/undo view for `params` values) must render all of it as text regardless.

**New: `B-02-04` (open)** — Phase 02 F03 is uncommitted at gate time (branch at `716c708` +
uncommitted F03 working tree); the orchestrator commit
(`phase-02: goal, fitness profile and user settings schemas [F03]`, **explicit paths only**,
never `git add -A`) is authorized, then QA re-runs a fresh `git clone` at that commit
(`pnpm test` **33 files / 607 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, `pnpm build`
= pinned baseline, `tests/f01` **75/75**, `tests/f02`…`tests/f07` 435 (510 with `tests/f01`),
QA Phase 02 suites **919** Vitest + **64** `node --test`). **Must close before the Phase 02
gate**; one clone covers `B-02-02`/`B-02-03` too if F01/F02/F03 are committed together.
**`B-02-05` (open, non-blocking)** — `ai.provider`/`ai.model` accept `''` and control
characters; `UserSettings.timezone` is a bounded string with no IANA validation (both the
literal F03/DR-18 contract, DR-25 C). The Settings UI card (Phase 9) must trim/validate
`timezone`; the Settings UI / AI-provider card (Phase 21) decides `safeTextSchema`-style
stripping + a minimum length. No Phase 2 action.
**`B-02-03` (open)** — Phase 02 F02 is uncommitted at gate time (branch at `e1eae9e` +
uncommitted F02 working tree); the orchestrator commit
(`phase-02: unit helpers and date helpers [F02]`, **explicit paths only**, never
`git add -A`) is authorized, then QA re-runs a fresh `git clone` at that commit
(`pnpm test` 30 files / 530 tests ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, `pnpm build` =
pinned baseline, `tests/f01` **75/75**, `tests/f02`…`tests/f07` 435 (510 with `tests/f01`),
QA Phase 02 suites **518** + 44 `node --test`, F02 suite 312 under four host `TZ` values).
**Must close before the Phase 02 gate**; one clone covers `B-02-02` too if F01 and F02 are
committed together.
**`B-02-02` (open)** — Phase 02 F01 is uncommitted at gate time; the orchestrator commit
(`phase-02: record envelope, ULID, primitives, untrusted text [F01]`, **explicit paths only**,
never `git add -A`) is authorized, then QA re-runs a fresh `git clone` at that commit
(`pnpm test` 25 files / 339 tests ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, `pnpm build` =
Phase 01 baseline, `tests/f01` **75/75**, QA suites 206 + 33).
**Must close before the Phase 02 gate.**
**Closed at the F01 gate:** `B-02-01` (DR-22 — three one-line ignores; `pnpm lint` and
`pnpm format:check` exit 0 with the cache present; the cache was never deleted or edited;
`.openidea/` untouched) and `B-01-01` (DR-20 — QA-owned workspace guard in
`tests/f01/workspace-contract.test.mjs`; `pnpm typecheck` prints **8** `Done`).
`B-01-03`/`B-01-05`/`B-01-09`/`B-01-10`/`B-01-15`
(observations), `B-01-13` (icon generator script — later card). All `B-01-*` items other
than those are closed.

## Rules to Carry Forward

- Standing gate checks: `pnpm typecheck` must print **8** `Done` lines (`B-01-01`), `pnpm test`
  from the repo root must pass with **`NODE_ENV` unset, `development`, `test` and
  `NODE_ENV=production`** (`B-01-15`, DR-12 B rule 5), and **every `node --test` claim must report
  zero `not ok` lines** (added at the F09 gate, DR-33 C — `node:test` does not count a
  suite-definition error in `# fail`, so the summary and exit code alone can hide a `describe` that
  never registered, as `D-01-F09-1` showed). **Added at the F11 gate (DR-35 C): the phase-02
  Vitest runner is run isolated** — the two 10,000-case property suites (`f09-property.test.ts`,
  `f10-merge-property.test.ts`) can time out at the 5 s default under concurrent load (`B-02-22`;
  isolated ×3 → 2371/2371).
- **Fresh-clone parity is part of every gate from Phase 02 on:** a QA-owned guard that asserts
  local working-tree state (e.g. an untracked cache directory, or a `git check-ignore` probe on a
  non-existent path without a trailing slash) is a `D-01-F11-1` class defect — it passes locally
  and fails in a fresh clone, which blocks the fresh-clone re-checks. Prefer path-existence-
  independent probes and working-tree-aware assertions that still run and pass in a clone.
- Dependency rule: nothing outside DR-06/DR-09 **as amended by DR-14** without a new PM
  record. Playwright arrives in Phase 9 (DR-13 C); `zod/mini` is not approved.
- Feature cards list every earlier-owned guard they invalidate (`tests/f01/**` for F01 and
  F10, `README.md` + `tests/f07/**` for F11, and later `apps/web/src/source-scan.test.ts` /
  `routes/pages.test.tsx` per DR-10 / DR-12 B). A missing guard file in Allowed Files was the
  root cause of `D-01-F06-1`.
- **F02 QA must extend the `tests/f01` `packages/shared` `src` file-set pin** — DONE at F02
  (recursive exact 19-file set) — and the **exact barrel-symbol pin** in
  `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` (DR-14 "extended per feature",
  DR-24 A). **DONE again at F03** (25-file set; 27-symbol barrel; **DR-25**), **again at F04**
  (29-file set; 34-symbol barrel; **DR-26 A**) and **again at F05** (33-file set; 40-symbol
  barrel; the `tests/f04` DR-14 adaptation closed `B-02-06`; **DR-27 A**), **and again at F06**
  (39-file set; 48-symbol barrel; the developer stopped and reported the two red point-in-time
  pins instead of touching `tests/**`; **DR-28 A**), **and again at F07** (43-file set — the
  card's conditional "43/44" measured **43**; 93-symbol barrel; **DR-29 A**). **F08 QA repeated
  both** for `review/{config,pain,late}.ts` + their colocated tests (43 → **49** files) and the
  four REQ-F08-6 runtime exports `REVIEW_CONFIG`, `derivePainLevel`, `computeLateByHours`,
  `isLateReview` (93 → **97** symbols; the three F08 types are erased) — confirmed in writing as
  **DR-30 A**; the F08 rework (a module-local check inside `review/late.ts`) adds no file and no
  export, so both pins stay **49 / 97**. F08 QA also pinned `REVIEW_ENUMS.feltStrength` =
  `FELT_STRENGTH_IDS` exactly inside the F08 suite (**`B-02-14` CLOSED**); no further `tests/f04`
  action. **F09 QA repeats the same extension** for `review/schemas{,.test}.ts` (49 → **51** files)
  and the six REQ-F09-9 runtime schema values (97 → **103** symbols; the six types are erased) —
  both guard files are named in the F09 card's "QA-owned only" line (amended at the F08 gate,
  **DR-31 D**), and **DR-32 adds a third QA-owned file**: the card now also names
  `tests/phase-02/f04-activity-and-strength-schemas/f04-source-scan.test.mjs` (a **source scan that
  walks all of `packages/shared/src`** and asserted the absence of `/\bstrengthReview/i` /
  `/\bRunReview\b/`), authorized as scoping-only + a stricter positive ownership pin. **Every later
  card must check for these package-wide source scans too**, not just the two pins — PM confirms the
  measured set at the F09 gate. **F10 QA retires the `packages/storage` placeholder assertions** and
  replaces them with positive pinning (manifest contract + dependency-free, relative barrel re-exporting
  `./types`/`./adapter`/`./merge`, `index.test.ts` as the barrel test, the exact flat **8-file** `src`
  set, no cross-package/node:/zod/dexie import) — confirmed in writing, `tests/f01` **76/76**
  (75 − 5 + 6, DR-34 A/C), while the `packages/shared`
  `src` pin stays **51** files and the F01 barrel pin stays **103** symbols (F10 adds nothing under
  `packages/shared`). Unknown-key
  strict-object assertions use the parent path + `issue.keys` + `issue.message` convention
  (DR-25 B), never the key's own path.
- The shared barrel/binding test lives at `packages/shared/src/units/barrel.test.ts` (F02,
  pinned by name). A feature that wants it edited must list it in Allowed Files explicitly
  (`D-01-F06-1` class); F03 puts its own barrel assertions in a `domain/*.test.ts` file.
- QA never weakens an assertion; PM confirms every guard adaptation in writing (DR-10).
- **Threshold-scan rule (new, DR-40 (b)):** a constant the spec prints inside a **formula** is not a
  threshold, so a scan may exclude it — but only via digit-aware boundaries
  (`(?<![\w.])N(?![\w.])`) **plus** positive and negative bite controls, with the excluded token
  recorded in the gate/record. No pattern is ever removed from the card's token set.
- **Calendar-mechanism rule (new, DR-44 C):** in `packages/fitness`, component-checked calendar
  arithmetic is the requirement, not any particular API token — no later QA scan may require a
  `Date.UTC` literal (the delivered F04 day-number math has **no `Date` token at all**, which is
  strictly safer for years `1…9999`); the `Date.parse` / argless `new Date()` / `Date.now()` bans
  stand.
- Agents never deploy and never run `deploy:api`/`deploy:web`; the only wrangler subcommand
  allowed is `wrangler deploy --dry-run` (not needed in Phase 02).
- `OWNER_APPROVED.md` is written only by the owner. Phase 02 has none; the phase stops at
  `awaiting_owner` after F11 and the phase report.
- Phase 02 is pure data code: no network, no UI, no Dexie, no secrets, no training data
  leaving the device.


## Phase 09 (in progress — onboarding + dashboard UI + 7E, `apps/web` only)

- **Plan (2026-12-23, PM):** `docs/reports/phase-09/plan.md`, `state.md` (status `in_progress`,
  current feature F01), cards `features/F01-app-foundation.md`, `F02-onboarding-and-fitness.md`,
  `F03-dashboard-home-advice.md`, `F04-plan-activity-trends-7e.md`. Branch `phase-09-ui` from
  `integration` at `d3e02e3`; Phase 08 owner-approved 2026-12-23 (`OA-11` discharged; no tag).
- **Decisions DR-107 … DR-113** (all owner-overridable at the phase review, `OA-12`): scope + four
  cards (DR-107); three internal workspace links in `apps/web`, **no new external dependency** — no
  TanStack Query (`useResource` hook instead), no chart library (DR-108, backlog `B-09-01`); **no
  Playwright** — jsdom integration smoke tests, root `test:e2e` placeholder + `tests/f07/**` untouched,
  `B-06-11`/`B-07-02` re-owned to `B-09-05` (DR-109); UI plumbing defaults — `AppServices` seam
  `{ adapter, now, timeZone }`, no render-body construction (`B-07-07` fixed in F01), `profile`
  collection holds both `FitnessProfile` and `Goal`, templates not stored (built-in JSON imported via
  `builtinTemplates.ts` + `parseTemplate`), engine dedup + accept/reject/undo semantics, 7-item nav,
  `FLAGS.ai_coach = false` with one static Settings line, wizard steps 7-9 absent, dark/light via
  `prefers-color-scheme` only, Appendix A demo profile labelled (DR-110, `B-09-04`); test layout, caps
  and the pre-authorized pin list (DR-111); backlog posture (DR-112, `B-09-01` … `B-09-05`); 2-year
  render measured in jsdom with a ≤ 1000 ms budget and honest reporting (DR-113, `B-09-02`).
- **Invariants to keep:** no AI/Coach tab, no AI call, no gateway URL, no AI setting; nothing leaves
  the device (only the same-origin `/api/health` probe); `now`/timezone from `AppServices`; every
  calculation from `@coach/fitness` / `@coach/planner` / `@coach/coach-engine`; all free text rendered
  as text; 375 px, 44 px targets, keyboard, never color-only; one translation file
  (`apps/web/src/ui/translation.ts`, review labels from `REVIEW_TRANSLATION_EN`).
- **Pin risk (pre-authorized, DR-111):** the new route tree/nav and the removal of the Home/Settings
  placeholder copy break the Phase 03/04 route+nav guards and the Phase 05/06/07 source pins; the three
  `apps/web` workspace links break the dependency allowlists in `tests/f01/lib.mjs`
  (`DR06_APP_DEPS.web`, `DR74_APP_DEPS_WEB`), `tests/f01/workspace-contract.test.mjs` and
  `tests/f04/dependency-contract.test.mjs`. Every re-pin is exact + stricter; `tests/f07/**`, `tests/f02/**`
  and every `packages/**` guard are **not** pre-authorized.

## Phase 10 (in progress — calendar `.ics` download only, `packages/planner` + `apps/web`)

- **Plan (2026-12-24, PM):** `docs/reports/phase-10/plan.md`, `state.md` (status `in_progress`,
  current feature F01), cards `features/F01-plan-ics-builder.md`,
  `features/F02-ics-download-ui.md`. Branch `phase-10-ics` from `integration` at `e7ad9e7`
  (Phase 09 owner-approved 2026-12-24; `OA-12` discharged; no milestone tag).
- **Scope (DR-120):** build plan **Phase 10 option 2 only** — whole-plan RFC 5545 `.ics`
  download, no Google permission/OAuth/scope/sync (M2 Phase 14), no network, no new route/nav,
  no new storage, no new runtime dependency, no Playwright (DR-109), no README refresh.
- **Decisions DR-120 … DR-124** (owner-overridable at the phase review): scope + two cards
  (DR-120); dependencies — no runtime dependency, `ical.js` root devDependency **test-only**
  (DR-121); `.ics` contract defaults — UID `<session.id>@coach-app.local`, `VTIMEZONE` from
  `Intl.DateTimeFormat`/`Date.UTC`, two `VALARM`s `-PT12H`/`-PT1H` on long runs, times from
  `UserSettings.defaultSessionTimes`, durations (slowest non-null target pace, fallback 420 s/km,
  clamp 60 s…28 800 s; strength 3 600 s), `SEQUENCE:<plan.version>`, CRLF + 75-octet folding,
  fail-closed `RangeError` guards, UI fallbacks (DR-122); test layout, caps, pre-authorized pins
  and the phase-end pass (DR-123); backlog posture (DR-124).
- **Invariants to keep:** no Google permission/scope/calendars API, no OAuth, no external origin;
  `/api/health` stays the only fetch site; the builder is pure (no I/O, no `Date.now()`, no
  argless `new Date()`, no randomness, no `console`, no new dependency); free text escaped and
  truncated; `/plan` one `h1` + no `<a>` in the idle shell + DR-118 `<p>` shape; `/settings` one
  `h1` with every existing section; 7-link nav unchanged; 375 px, 44 px, keyboard, status as text.
- **Pin risk (pre-authorized, DR-123 C):** planner exact `src` **17 → 19** and runtime surface
  **9 → 10** (`tests/f01/workspace-contract.test.mjs`, the three `tests/phase-04/f01-…` pins, the
  DR-55 blanket over `tests/phase-04/f02…f06-*/**`); root dev allowlist + `ical.js`
  (`tests/f01/lib.mjs`); `/plan` + `/settings` page/source pins from Phase 03–09. **Not**
  pre-authorized: `tests/f07/**`, `tests/f02/**`, `tests/phase-02/**`, `tests/phase-03/**`,
  `packages/**` guards, any no-network/no-AI/privacy assertion.

## Phase 10 phase-end regression (2026-12-24 — DR-127) — FAIL on `D-10-R-01` only; QA-only exact/additive re-pin AUTHORIZED

- **QA half of `B-10-04` on a fresh clone at `9c0762d`** — `docs/reports/phase-10/phase-regression-report.md`
  verdict **FAIL** on **3 deterministic stale exact pins only**: sorted `deepStrictEqual`
  `storageImporters` arrays in `tests/phase-05/f01-dexie-local-adapter/f01-source-scan.test.mjs:825`,
  `tests/phase-05/f02-review-tables-migrations-persist/f02-source-scan.test.mjs:701`,
  `tests/phase-05/f03-file-export-import/f03-source-scan.test.mjs:594` pin **17** files, tree **20**
  (missing F02 test files `apps/web/src/calendar/IcsDownloadButton.test.tsx`,
  `apps/web/src/calendar/planIcsExport.test.ts`, `apps/web/src/routes/PlanPage.test.tsx`);
  phase-05 node family **145/148**, isolated rerun **114 / 111 pass / 3 fail**; **0 production defects**.
  Everything else green: fresh clone clean; root **4 × 172 files / 3013 tests**; typecheck **8**
  `Done`; install/lint/format/build/e2e/wrangler dry-run 0; all 9 isolated Vitest runners green
  (phase-10 **15 files / 91/91**); Phase 10 node **46/46**; other node families zero `not ok`
  (1446/1449 overall); `B-10-01`/`B-10-02`/`B-10-03` landed+closed; 3 dirty-worktree guards green.
- **DR-127 ruling:** PM enumeration gap (not in Phase 10's re-pin set; same class as `D-09-R-01` /
  `B-10-02`), not a QA overreach; **no rework (loop 0)**; F01 + F02 ACCEPT stand.
- **DR-127 AUTHORIZED — QA-only, exact/additive, those 3 files only:** insert the three names into
  each sorted array **17 → 20** with a one-line Phase 10 F02 comment; nothing removed, skipped,
  lowered or widened; no other file. QA reruns isolated phase-05 node to **148/148** and updates the
  regression report (`D-10-R-01` CLOSED, verdict **PASS**), then PM `phase-report.md` +
  `phase-gate.md`, `awaiting_owner`, owner review (pending Google/Apple manual `.ics` import check).
  **`B-10-04` stays open**; no code/test/config/git write by PM; nothing merged, no tag.

## Phase 10 F02 gate (2026-12-24 — DR-126) — ACCEPT, all features accepted

- **F02 ACCEPT at rework loop 0** — `docs/reports/phase-10/features/F02-ics-download-ui-gate.md`;
  QA **PASS**, **0 production defects**, **42/42** acceptance tests (5 files, cap 50), F02
  `node --test` **23/23 ×2** (3 files, cap 15) zero `not ok`, root **172 files / 3013 tests** ×2
  `NODE_ENV`, typecheck **8** `Done`, install/lint/format/build green (389 modules, JS 956.81 kB,
  CSS 12.01 kB, precache 8 — record only). **All features accepted (F01, F02 — 2 of 2).**
- **Shipped:** `apps/web/src/calendar/{planIcsExport.ts,downloadIcs.ts,IcsDownloadButton.tsx}`
  (+ colocated tests), one button on `/plan` (ready state only) and in the new Calendar `<h2>`
  section on `/settings`, 8 additive `calendar.*` translation keys, `PlanPage.test.tsx` /
  `source-scan.test.ts` updates; offline, no network, no new route/nav, no new dependency.
- **Pins applied (3, exact/additive) — `B-10-02` CLOSED:** `f01-ui-primitives.acceptance.test.tsx:163`
  (exact group list + `'calendar'`, 16 → 17); `tests/phase-02/f01-…/f01-workspace-manifest.test.mjs:147`
  (`rootAllow` + `'ical.js'`, 7 → 8); `tests/phase-04/f07-readme-phase4-refresh/f07-readme-phase4.test.ts:307`
  (planner barrel 9 → 10).
- **DR-126 rulings:** QA fixture bug (`settings` vs `[settings]`) ACCEPT AS-IS; 3 unauthorized
  dirty-worktree guards red ACCEPT AS-IS (not pin breaks — clear on the F02 commit, phase-end pass
  confirms); phase-04 strict virtual-typecheck probe timeout under concurrency = `B-09-13` class;
  `calendar.filename` not a translation key (REQ-F02-9 = 8 keys); `/plan` button ready-state-only
  literal REQ-F02-1 + DR-118; planner barrel bridge = `B-09-09` unchanged; build baseline record only.
- **Commit AUTHORIZED (`B-10-03`)**: `phase-10: ICS download on Plan and Settings [F02]`, explicit
  paths only (list in the F02 gate file), never `git add -A`; F01 commit (`B-10-01`) first if not
  landed. **Next: commit F02 → `B-10-04` the one DR-123 B phase-end pass** (cross-phase re-pin
  consolidation, one fresh clone, one full Phase 01–10 regression, phase report + gate) → stop for
  owner; Google/Apple manual `.ics` import stays a pending owner action opened at the Phase 10 gate.
  Backlog: `B-10-02` closed, `B-10-03` + `B-10-04` opened; `B-09-09`, `B-09-13`, `B-09-05`,
  `B-08-14` and every earlier item unchanged. Phase 10 stays `in_progress`, not blocked, no
  escalation open; no code, test, config or git write by PM; nothing merged, no tag.

## Phase 10 closeout (2026-12-24 — DR-128) — COMPLETE, `awaiting_owner`, `OA-13`

- **Phase 10 is COMPLETE and stopped for owner review** — branch `phase-10-ics` at HEAD
  **`341e580`** (`phase-10: phase 5 importer pin update and phase regression [gate]` = the DR-127
  three-file re-pin + the regression report); features `c5f4702` F01 · `9c0762d` F02; range
  `e7ad9e7..341e580` = **82 files, +11 226 / −58**; gate commit 6 files, `+291 / −1`.
  **2/2 features ACCEPT at rework loop 0** (phase rework budget unspent; **0 blocker / 0 major /
  0 minor open**); not blocked; no escalation open.
- **QA full Phase 01–10 regression PASS** (`docs/reports/phase-10/phase-regression-report.md`):
  one fresh clone outside the repository, clean before and after; **0 product defects**;
  `D-10-R-01` **CLOSED** by the DR-127 QA-only exact/additive three-file re-pin (phase-05 node
  **148/148 exit 0**, committed at `341e580`). Node guards **1449 / 1449** zero `not ok`; root
  **172 files / 3013 tests ×4 `NODE_ENV`** (no `SettingsPage` flake); `typecheck` **8** `Done`;
  build 389 modules / JS 956.81 kB / CSS 12.01 kB / precache 8 / **1300.66 KiB** (record only);
  install / lint / format / e2e / `wrangler deploy --dry-run` 0; isolated runners phase-02 2372,
  phase-03 742, phase-04 1102, phase-05 553, phase-06 142, phase-07 184, phase-08 164, phase-09
  190, phase-10 **91** (F01 49 + F02 42); Phase 10 node **46/46**.
- **All Phase 10 ACs PASS** (`AC-F01-1…11`, `AC-F02-1…10`): RFC 5545 parse, events/times/`TZID`/
  `VTIMEZONE`, stable UIDs, `VALARM` on long runs only, `DESCRIPTION` + paces, framing/escaping,
  fail-closed `RangeError`, download UI on `/plan` and `/settings`, offline, 375 px / 44 px / a11y /
  dark-light, **no Google permission / OAuth / scope / sync, no network**, `ical.js` root
  devDependency only. **The manual Google/Apple `.ics` import is the one non-automatable line —
  it is the owner action `OA-13`.**
- **Closed:** `B-10-04` (the DR-123 B phase-end pass), `B-10-01` / `B-10-03` (F01 / F02 commits),
  `B-10-02` (DR-125 B pins). **Open, non-blocking, unchanged:** `B-09-09`, `B-09-13`, `B-09-05`,
  `B-08-14` and every earlier carried item; **no earlier item reopens**.
- **Records:** `docs/reports/phase-10/phase-report.md`, `phase-gate.md`, state `awaiting_owner`,
  decisions **DR-120 … DR-128**, owner review §"Phase 10 owner review" (**`OA-13`**).
- **Time (recorded honestly):** wall span `2026-12-24T14:16:13` → closeout
  `2026-12-24T16:19:42` (+07:00) = **2 h 3 min 29 s**, same day, no overnight gap; logged rows
  `14:16:13` → `16:00:48` = 1 h 44 min 35 s; active time **not certifiable** (durations on 3 of
  6 rows; both dev+QA rows wall spans only with `~` starts; QA phase-end tail unlogged). Combined
  with Phase 08's measured 4 h 22 min 36 s = **6 h 26 min 5 s** on wall spans — the 6 h combined
  cap is **exceeded by 26 min 5 s** on the clock and can be certified neither way.
- **Withheld:** no `docs/reports/phase-10/OWNER_APPROVED.md`, nothing merged, no tag, no deploy or
  secret command; PM made no code, test, config or git write. **Next action: STOP — owner review of
  Phase 10 (`OA-13`).**
