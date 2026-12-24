# Phase 11 Plan — demo-data generator and M1 hardening (final M1 phase)

## Goal

Close M1: ship one deterministic, seeded demo-data generator (`packages/shared`, F01), a clearly
labelled and easily removable "Load demo data" button (F02), and QA-led M1 acceptance evidence
(F03: rules R01–R22 fire when expected and nothing fires when not, dashboard charts, adjustment
accept/reject/undo, no network in the M1 build; F04: export/import keeps every review field, a
2-year dataset renders in budget, AI-readiness checklist, clean-room + full regression), then
`docs/reports/m1-report.md` and a stop for owner review. The `m1-ready` tag is the orchestrator's
step **after** owner approval (WORKFLOW §4) — Phase 11 itself does not tag.

## Spec Sources

- `COACH_APP_ROADMAP.md` §"Phase 11 prompt (new)" (lines 41–49), §"M1 definition of done" (51–56),
  §3 "AI-readiness checklist" (95–99).
- `COACH_APP_REVIEW_SPEC.md` §"Phase 11 addition: Demo data" (line 332–334), §7D R15–R22, §7E
  chart list, §8 definition of done.
- `COACH_APP_CLINE_PLAYBOOK.md` §7.2 **Step 8** ("Hardening and M1 acceptance": clean-room run,
  every rule R01–R22 fires at least once on the demo data and nothing fires when it should not,
  2 years of data render within 1 second, export/import keeps every review field, no network calls
  in the M1 build, the AI-readiness checklist; output `docs/reports/m1-report.md` + tag `m1-ready`)
  and Step 6 (`dev2` lane: the generator part).
- `docs/reports/phase-11/execution-rules.md` (caps, QA pre-authorization, one phase-end pass).
- Decisions relied on: **DR-03** (review tables in Phase 5), **DR-65** (storage deps `dexie` /
  `fake-indexeddb`, no `@coach/shared`, no `zod`), **DR-109** (no Playwright; `pnpm test:e2e`
  placeholder stays), **DR-113** (2-year performance measured in jsdom with an honest device caveat),
  `B-09-02`, `B-09-05`, `B-07-03`, `B-09-03`, `B-08-14`, `B-09-09`, `B-09-13`.
- Precedence (AGENTS.md): roadmap > review spec > build plan > addendum > playbook. Where the
  roadmap prompt says "Playwright tests" and the review spec says "every rule R15-R22", the
  **roadmap's R01–R22 / all M1 rules** reading governs and **DR-109** governs the harness (jsdom).

## Scope In

- F01 `packages/shared/src/demo/**`: deterministic seeded generator for the Appendix A demo profile
  — 12-week review dataset and a 104-week (2-year) dataset, all scenarios named by the roadmap
  prompt and the review-spec addition.
- F02 `apps/web/src/demoData/**` + one Settings section: "Load demo data" button.
- F03 M1 acceptance on the demo data: rules R01–R22 (fires / does not fire), every dashboard chart,
  adjustment accept / reject / undo, no-network proof over `apps/web/src` and `dist/**`.
- F04 M1 acceptance: export/import keeps every review field, 2-year render budget with the generator
  as the fixture, AI-readiness checklist verification, one clean-room run + one full regression.
- PM `docs/reports/m1-report.md` at the phase gate.

## Scope Out

- **No AI, no Coach tab, no network, no new endpoint** (`/api/health` remains the only call site);
  no Strava; no accounts/Drive (M2).
- **No Playwright** (DR-109 holds; `B-09-05` stays an owner decision; `B-09-03`, `B-06-11`,
  `B-07-02` stay with it).
- **No new dependency** and **no new workspace package** (DR-130).
- **No schema change, no rule change, no config default change**: R01–R22, `evaluate`,
  `validateAdjustment`, `applyAdjustment`, `undoAdjustment`, the storage collections and their
  migrations are frozen. A rule proven wrong by the demo data is a defect, not a scope item.
- No change to `templates/`, the built-in template, the `.ics` builder, the onboarding wizard, the
  Phase 09 fixtures (`apps/web/src/dashboard/trendsFixture.ts` stays), or the Phase 01 F06
  "Load demo profile" stub (still pinned by `tests/f06`, `tests/f03`, `tests/f04`).
- No README refresh (`B-08-14` stays open — owner a later README card; a Phase 11 README edit would
  re-open `tests/phase-02/f11-…`, `tests/phase-04/f07-…` and `tests/f07/**` pins for no M1 value).
- No deploy, no secret command, no merge, no tag, no `OWNER_APPROVED.md` (PM/orchestrator only,
  after the owner decides).

## Feature List

| Id | Feature | Allowed files | Depends on |
|---|---|---|---|
| F01 | Deterministic demo-data generator | `packages/shared/src/demo/**`, `packages/shared/src/index.ts`, `packages/shared/src/index.test.ts` | none |
| F02 | "Load demo data" button | `apps/web/src/demoData/**`, `apps/web/src/routes/SettingsPage.tsx`, `apps/web/src/routes/SettingsPage.test.tsx`, `apps/web/src/ui/translation.ts`, `apps/web/src/ui/translation.test.ts` | F01 |
| F03 | M1 acceptance A — rules R01–R22, charts, accept/reject/undo, no network | `tests/phase-11/vitest.config.ts`, `tests/phase-11/f03-*/**` (QA); developer work only on a PM-assigned defect | F01, F02 |
| F04 | M1 acceptance B — export/import, 2-year budget, AI-readiness, clean-room | `tests/phase-11/f04-*/**` (QA); developer work only on a PM-assigned defect | F01, F03 |

## Interface Contracts

### F01 — `@coach/shared` demo runtime surface (additive, exact 4 names)

```ts
export const DEMO_SEED: number;              // the default generator seed
export const DEMO_PROFILE: FitnessProfileInput; // Appendix A values, frozen
export function generateDemoData(input: GenerateDemoDataInput): DemoData;
export function demoDatasetCounts(data: DemoData): DemoDataCounts;
```

```ts
interface GenerateDemoDataInput {
  seed: number;         // integer; required, no default hidden in the function
  startDate: LocalDate; // Monday, `YYYY-MM-DD`; week 1 day 1
  weeks: 12 | 104;      // review dataset | 2-year dataset
}
interface DemoData {
  profile: ProfileRecord;      // fitnessProfileSchema-shaped, record envelope, id a ULID
  goal: GoalRecord;
  settings: SettingsRecord;    // units 'metric', timezone 'Asia/Jakarta', defaultSessionTimes
  plan: Plan;                  // weeks[weeks]; planned sessions for every week
  activities: Activity[]; laps: Lap[]; strengthSessions: StrengthSession[];
  runReviews: RunReview[]; strengthReviews: StrengthReview[];
  followUps: NextDayFollowUp[]; weeklyReviews: WeeklyReview[];
}
```

Rule: **no `advice` and no `adjustments` in `DemoData`** — the app's own `evaluate` run produces
them from the loaded history (that is what proves the engine on demo data).

### F02 — button contract

- Component `apps/web/src/demoData/LoadDemoDataButton.tsx`, default export, props
  `{ services?: AppServices }` (the Settings page pattern, `DR-110 A`).
- Loader `apps/web/src/demoData/loadDemoData.ts`: `loadDemoData(services): Promise<DemoDataCounts>`
  — builds `generateDemoData({ seed: DEMO_SEED, startDate, weeks: 12 })`, `startDate` = the Monday
  12 weeks before the local date of `services.now()` in `services.timeZone`, and writes every
  collection through `services.adapter` (`put`), ids as generated (idempotent upsert).
- Accessible name: **"Load demo data"**; status line `role="status"`; no raw error text, no console.

## Acceptance-to-Test Map

| Phase acceptance criterion | Feature | Test or command |
|---|---|---|
| Deterministic seeded generator, scenarios, synthetic only | F01 | F01 colocated Vitest; QA `tests/phase-11/f01-demo-data-generator/**` (determinism, schema validity, scenario markers, no URL/clock/random) |
| Generator used in tests | F01, F03, F04 | QA phase-11 suites import `generateDemoData` for every rule, chart, perf and export fixture |
| "Load demo data" clearly labelled, easily removable | F02 | F02 colocated `LoadDemoDataButton.test.tsx`; QA `tests/phase-11/f02-load-demo-data/**` (jsdom: label, confirm, counts, no network, removal surface) |
| Every rule R01–R22 fires at least once when expected, nothing fires when not | F03 | QA `tests/phase-11/f03-…/` rule matrix: `evaluate` over the 12-week demo data + a clean negative-control series |
| Every dashboard chart renders on demo data | F03 | QA chart suite (Home, Plan, Activity detail, Trends 7E displays, Advice tab) |
| Accept / reject / undo path on demo data | F03 | QA pipeline suite through the app's own advice/engine + store path |
| No network calls in the M1 build | F03 | QA scan: `apps/web/src/**` (single `fetch` site = `/api/health`), demo modules carry no URL, `dist/**` carries no AI/coach endpoint |
| 2-year data renders within 1 second (mid-range phone profile) | F04 | QA perf suite on `generateDemoData({ weeks: 104 })`, jsdom `performance.now()` ×3, median; PM budget in DR-133 |
| Export/import keeps every review field | F04 | QA round trip: `exportAll` → `importAll` into a fresh DB → field-by-field deep equality |
| AI-readiness checklist (roadmap §3) | F04 | QA verification table with evidence; PM folds it into `m1-report.md` |
| Clean-room + regression | F04 | QA one fresh clone outside the repo + full Phase 01–11 regression (execution rules) |
| `docs/reports/m1-report.md` | phase gate | PM-written from the QA evidence, before stopping for the owner |

## Decisions Written At planning

**DR-129** (scope + 4 cards), **DR-130** (no dependency, no new package, generator inside
`packages/shared/src/demo/**`), **DR-131** (generator contract defaults), **DR-132** ("Load demo
data" contract defaults), **DR-133** (M1 acceptance measurement rules, test layout, caps and
pre-authorized QA pins), **DR-134** (backlog posture).

## Risks

- **2-year performance honesty.** No phone harness exists (DR-109). The plan requires the measured
  jsdom median to be reported and a real-device check to be an owner action — no device claim is
  made by an agent (DR-113 precedent).
- **Pin churn.** F01 adds files to `packages/shared/src` and 4 barrel symbols; F02 adds files to
  `apps/web/src` and a Settings section. Both break exact point-in-time pins in earlier phases —
  all named and pre-authorized QA-only, exact/additive, in DR-133; QA stops and reports anything
  beyond them.
- **Rule coverage without inventing behaviour.** The demo data must reach each rule's own trigger
  thresholds, which live in `packages/coach-engine/src/rules/*` and `REVIEW_CONFIG`; the generator
  card requires reading those thresholds rather than guessing (a rule that cannot be reached
  honestly is reported, not forced).
- **QA-led features are thin on developer work.** F03/F04 have no production scope; a defect found
  there needs a PM defect assignment with an explicit file list and one rework loop, or it is
  backlogged. This keeps "developers only fix assigned defects" (playbook Step 8) true.
- **Warm-up of earlier defects.** `B-09-02` (perf), `B-07-03` (strength starting weights) and the
  no-network proof are the three M1-relevant carried items; everything else carried stays open and
  non-blocking (DR-134).

## Owner Decisions Needed

- **None blocking** at planning. The owner is asked at the phase gate to accept or override
  DR-129…DR-134, and to confirm `B-09-05` (Playwright milestone) stays out of M1.
