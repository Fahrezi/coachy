# Phase 09 Plan — onboarding, dashboard UI, 7E review displays (no AI)

## Goal

Turn the M1 monitoring app into a usable mobile-first PWA in `apps/web`: a six-step onboarding
wizard that turns plain race results into VDOT, paces and a feasibility check and then generates a
saved plan; the read screens (Home, Plan, Activity detail, Trends, Strength log, Fitness, Settings);
a rule-based **Advice** tab with accept / reject / undo and a diff; and the Review 7E displays
(felt strength, RPE, pain, challenges, readiness history, Sunday weekly review). Everything is local,
offline, 375 px, 44 px targets, accessible, dark/light. **No Coach/AI tab, no AI calls, no gateway
URL, no AI settings** (roadmap §4, AI-readiness checklist).

## Spec Sources

- `COACH_APP_BUILD_PLAN_V2.md` — Phase 9 (`Onboarding and dashboard UI`, lines 527-544): wizard steps
  1-6 (7-9 are M2/M3), the screen list, TanStack Query over the StorageAdapter, loading/error/empty
  states, Playwright smoke tests, demo profile (Appendix A), "new user can finish onboarding in under
  5 minutes", "all screens work offline". §3 (fitness inputs/derived/feasibility), §4 (template and
  plan), §5.6 (settings: provider, model, key, budget — **M3 only**).
- `COACH_APP_REVIEW_SPEC.md` — §2 (run review fields, pain block, challenge chips), §3 (strength
  logging/review, next-morning follow-up), §4 UX requirements (375 px, 44 px, keyboard, never
  color-only, one translation file), §5 data model, §6.1 readiness, §7 **Phase 7E** (lines 318-328:
  Plan/Activity feltStrength/RPE/pain/challenges; Trends five review displays; Advice tab with why +
  Accept/Reject/Undo; optional Sunday weekly review card; 2-year data renders within 1 s).
- `COACH_APP_ROADMAP.md` — §2 phase 9 row (Advice tab replaces the Coach tab), §3 (AI-readiness:
  `source: 'rule' | 'ai'`, `ai_coach` flag default off, no gateway URL), §4 (v2 Phase 9 replacement).
- `docs/workflow/TIMELINE.md` — phase 9 = v2 Phase 9 + Review 7E, Step 7 cap **10 h**, DR-02 (7E in
  phase 9).
- `docs/reports/phase-09/execution-rules.md` — max **4** cards, exact time-log rows, QA test authoring
  in parallel with the build, caps 50 Vitest / 15 guard files per feature, PM pre-authorizes pins, one
  phase-end pin pass + fresh clone + full regression, no Coach/AI tab.
- Decisions in force: DR-84 (route/nav mounting), DR-85 (jsdom acceptance, no Playwright), DR-86
  (services seam pattern), DR-87 (translation file), DR-93 A (`B-07-07` owner = Phase 9), DR-97/DR-105
  (engine context/result contracts), DR-106 (Phase 08 gate), new **DR-107 … DR-113**.

## Scope In

- `apps/web` only (plus the three internal workspace links in `apps/web/package.json` and
  `pnpm-lock.yaml`, and the QA-owned pin files listed in DR-111).
- Onboarding wizard 1-6 (goal, current fitness, availability, feasibility, template pick/upload +
  preview + validation, plan preview) with local save per step; steps 7-9 (Drive, Calendar, AI) are
  **absent with a single "not in this build" note** per DR-110.
- Screens/routes: Home, Plan (weeks + session detail), Activity detail, Trends, Strength log, Fitness,
  Settings, Advice; `/reviews` (Phase 7) and the Home review cards stay.
- 7E: review markers on Plan/Activity, five Trends review displays, Advice tab with why +
  Accept/Reject/Undo + diff, Sunday weekly review card.
- Deterministic demo profile from Appendix A (labelled, removable) — **not** the Phase 11 generator.
- Guard re-pins for the route/nav set, the removed Home/Settings placeholder copy, the apps/web
  dependency allowlist and the new source-file inventories (exact/stricter, DR-111).

## Scope Out

- No Coach/AI tab, no AI settings screen, no `packages/agent`, no gateway URL, no network call other
  than the existing same-origin `/api/health` probe and the local page load.
- No Playwright, no browser harness, no new external dependency (DR-109, DR-108).
- No new storage collection, no Dexie migration, no `packages/*` change, no `apps/api` change, no
  `db/` change, no `templates/` change.
- No Phase 11 demo-data generator, no performance harness beyond the 2-year render test (7E).
- No Google Drive/Calendar/Strava, no Phase 10 `.ics`.
- `README.md` stays as is (`B-08-14` stays open, owner a later README refresh card).

## Feature List

| Id | Feature | Allowed files | Depends on |
|---|---|---|---|
| F01 | App foundation: 3 workspace links, `AppServices` seam + resource hooks, route tree/nav, UI primitives (states, chart frame, formatters, UI translation), `ai_coach` flag, real Settings screen, `HomePage` render-body fix (`B-07-07`) | `apps/web/package.json`, `pnpm-lock.yaml`, `apps/web/src/App.tsx`, `apps/web/src/components/**`, `apps/web/src/routes/{HomePage,SettingsPage,NotFoundPage,OnboardingPage,TrendsPage,ActivityPage,StrengthPage,FitnessPage,AdvicePage}.tsx` (new pages are stubs until F02–F04), `apps/web/src/app/**`, `apps/web/src/ui/**`, `apps/web/src/config/**`, `apps/web/src/storage/localDb.ts` | none |
| F02 | Onboarding wizard 1-6 + Fitness screen (edit results, re-baseline preview) + labelled Appendix A demo profile | `apps/web/src/onboarding/**`, `apps/web/src/fitness/**`, `apps/web/src/routes/{OnboardingPage,FitnessPage}.tsx`, `apps/web/src/app/services.tsx` (additive only), `apps/web/src/ui/translation.ts` (additive) | F01 |
| F03 | Dashboard: Home (today session + target paces, last activity, advice cards, proposed adjustments Accept/Reject + diff, review/weekly cards kept), Advice tab (rule-based, why, accept/reject/undo), engine integration (`evaluate` → advice/adjustments records; `applyAdjustment`/`undoAdjustment`) | `apps/web/src/dashboard/**`, `apps/web/src/advice/**`, `apps/web/src/routes/{HomePage,AdvicePage}.tsx`, `apps/web/src/app/**` (additive), `apps/web/src/ui/translation.ts` (additive) | F01, F02 |
| F04 | Plan (weeks status + session detail), Activity detail (summary, laps, pace/HR charts, review, note), Strength log (templates A/B/C, reuse `StrengthSessionScreen`), Trends + 7E displays (5 review charts, per-session review markers, Sunday weekly review card) | `apps/web/src/dashboard/**` (additive), `apps/web/src/reviews/**` (additive), `apps/web/src/routes/{PlanPage,ActivityPage,StrengthPage,TrendsPage}.tsx`, `apps/web/src/ui/translation.ts` (additive), `apps/web/src/app/**` (additive) | F01–F03 |

QA test authoring runs in parallel with each developer build (`tests/phase-09/fNN-*/**`,
`tests/fixtures/phase-09/**`). One guard re-pin pass, one fresh clone and one Phase 01–09 regression
after F04 (DR-111).

## Interface Contracts

### `AppServices` seam (F01, `apps/web/src/app/services.tsx`)

Mirrors the two existing seams (DR-74 §C, DR-86) — a provider plus a lazy browser singleton:

```ts
export interface AppServices {
  adapter: StorageAdapter;      // @coach/storage; LocalAdapter in the browser
  now: () => string;            // ISO-8601 instant; the only clock the UI reads
  timeZone: string;             // IANA zone from UserSettings.timezone (fallback: resolved local)
}
export function AppServicesProvider(props: { services: AppServices; children: ReactNode }): ReactElement;
export function useAppServices(): AppServices;
export function createBrowserAppServices(): AppServices;
export function getBrowserAppServices(): AppServices;   // lazy singleton, built in an effect or module scope, never in a render body
```

Resource hooks replace TanStack Query (DR-108): `useResource<T>(load: (s: AppServices) => Promise<T>, deps)`
returns `{ status: 'loading' | 'ready' | 'error' | 'empty', data, error, reload }` with a
cancellation-safe effect (no state write after unmount, no unhandled rejection). Every screen renders
exactly one of: loading line, error line with a Retry button, empty-state line, or data — all text
from the translation file; no raw error text, no console output.

### Route tree and navigation (F01, `apps/web/src/App.tsx`, `components/AppShell.tsx`)

Routes: `/` Home, `/plan`, `/activity/:activityId`, `/trends`, `/advice`, `/strength`, `/fitness`,
`/settings`, `/onboarding`, `/reviews` (unchanged), `*` Not found. Nav items in this order: Home,
Plan, Trends, Advice, Strength, Fitness, Settings (7; `min-h-11`, wrap at 375 px). `/onboarding`,
`/activity/:activityId` and `/reviews` are reachable in-page and outside the primary nav. Every page
renders exactly one `h1` inside the single `<main>`; `aria-current="page"` on the matching link only.

### Feature flag (F01, `apps/web/src/config/flags.ts`)

```ts
export const FLAGS = Object.freeze({ ai_coach: false }) as Readonly<{ ai_coach: boolean }>;
```

`ai_coach` is `false` and nothing in the bundle renders AI UI, calls a gateway or holds an AI
setting; Settings shows one static line: "AI coach is not part of this build." No `ai` value is ever
written to `UserSettings` beyond the schema default.

### Persistence mapping (F01/F02, no new collection — DR-110)

- `settings` → one `UserSettings` record (timezone, units, `ai.enabled: false`).
- `profile` → the `FitnessProfile` record **and** the `Goal` record (the collection is generic; each
  read validates with its own zod schema and the newest `updatedAt`, tie-break `id`, wins).
- `plans` → the generated `Plan` (new `version`, old row kept).
- `advice` → `Advice` records from engine advice (`source: 'engine'`, `ruleId` set).
- `adjustments` → `Adjustment` records (`status: 'proposed' | 'accepted' | 'rejected'`, params, reason,
  ruleId, `targetWeekNo`, `targetSessionId`).
- Templates are **not** stored: the built-in `templates/marathon-2day-v1.json` is imported once
  through `apps/web/src/onboarding/builtinTemplates.ts` and validated with `parseTemplate`; an uploaded
  template is validated with `parseTemplate` and used immediately (fallback if the outside-root
  import breaks the build: a byte-identical copy under `apps/web/src/onboarding/` pinned by a guard —
  dev report must state which path was taken).

### Derivations (F02/F03) — never re-implemented in the UI

`selectBaselineVdot`, `trainingPaces`, `feasibility`, `equivalentTime`, `rebaselinePlan`,
`diffPlans`, `generatePlan`, `parseTemplate` (`@coach/planner`, `@coach/fitness`), `evaluate`,
`computeReadiness`, `applyAdjustment`, `undoAdjustment`, `proposeAdjustment`, `AdjustmentValidationError`
(`@coach/coach-engine`), `derivePainLevel`, `REVIEW_TRANSLATION_EN`, units/pace formatters
(`@coach/shared`). `evaluate` context is built in `apps/web/src/advice/context.ts`
(`{ profile, goal, fitness: { baseline, paces }, plan, activities: last 12 weeks, strength: last 4
weeks, runReviews: last 12 weeks, recentAdvice, now }`); `now` comes from `AppServices`.

## Acceptance-to-Test Map

| Phase acceptance criterion | Feature | Test or command |
|---|---|---|
| Onboarding steps 1-6 in order, each saves locally, resumable | F02 | jsdom acceptance `tests/phase-09/f02-*/**` |
| Feasibility result shows current VDOT, predicted times, easy pace range, goal VDOT, needed rate, label, B-goal table, warnings | F02 | acceptance vs `feasibility()` oracle |
| Template pick / upload: preview, validation errors shown clearly | F02 | acceptance with valid, malformed and hostile templates |
| Plan preview (calendar + week list) then saved; new user finishes in ≤ 5 minutes = ≤ 60 interactions pinned | F02 | acceptance interaction-count pin |
| Home: today session + target paces, last activity, advice cards, adjustments Accept/Reject + diff | F03 | acceptance + `diffPlans`/`AppliedAdjustment.diff` oracle |
| Advice tab: rule advice with `why`; Accept / Reject / Undo | F03 | acceptance; undo restores the plan byte-equal |
| Plan weeks status colours (never colour-only) + session detail | F04 | acceptance |
| Activity detail: summary, laps, pace/HR charts, review + note (text only) | F04 | acceptance, XSS payload as text |
| Strength log: templates A/B/C, sets/reps/weight, reuse of the Phase 7 strength UI | F04 | acceptance |
| Trends: volume vs plan, long-run progress, easy pace, VDOT history, readiness | F04 | acceptance with empty, small, 2-year fixtures |
| 7E: felt-strength/RPE chart, pain map + per-area timeline, challenge frequency (6 weeks), per-exercise progress, readiness history, Plan/Activity review markers, Sunday weekly review card | F04 | acceptance per display |
| 375 px, 44 px targets, keyboard, no color-only meaning, dark/light | F01–F04 | source/DOM pins + acceptance |
| Loading / error / empty states everywhere; offline (no network beyond `/api/health`) | F01–F04 | acceptance + source scan |
| No AI/Coach tab, no AI call, no gateway URL, `ai_coach` false | F01/F03 | source scan + flag test |
| Settings: storage status, export/import, delete data, AI absent, units, timezone | F01 | acceptance with fake adapter |
| 2-year dataset renders within 1 s (7E) | F04 | deterministic measure (render budget, jsdom) |
| No new external dependency | F01 | `tests/f01` dependency guards (re-pinned) |

## Risks

- **Pin churn is the biggest schedule risk** (DR-111): the new routes/nav break the Phase 03/04 route
  and nav guards and the Phase 05/06/07 source pins that pin `App.tsx`/`AppShell.tsx`/placeholders, and
  the three new `apps/web` workspace links break the dependency allowlists in `tests/f01/lib.mjs`.
  All are pre-authorized for the owning feature (exact + stricter, nothing removed or widened).
- **TanStack Query and a chart library are both new dependencies**; DR-108 replaces them with a
  ~40-line resource hook and hand-rolled SVG primitives (the existing `ExerciseChart` is the pattern).
  Owner can override at review at the cost of a lockfile + allowlist change.
- **Playwright is not added** (DR-109); the build plan's Playwright line is met with jsdom integration
  smoke tests, consistent with DR-85, and `B-06-11` / `B-07-02` stay open as the real-browser item.
- **Time**: 10 h Step 7 cap for 9 screens plus 4 cards; F01 carries the plumbing so F02–F04 stay mostly
  presentational. The time log is strict per `execution-rules.md` (`B-07-16` class must not repeat).
- **2-year render within 1 s** cannot be certified in jsdom; F04 records the measurement method and the
  number honestly (render budget + count of DOM nodes), and any claim beyond it goes to the backlog.
- **The built-in template import from `templates/`** (outside the Vite root) has a stated byte-identical
  fallback (see Persistence mapping).

## Owner Decisions Needed

- None blocking. Recorded defaults **DR-107 … DR-113** (scope/cards; dependencies incl. no TanStack
  Query and no chart library; **no Playwright**; UI plumbing defaults incl. the 7-item nav and the
  `profile`-collection goal mapping; test layout/pins; backlog) are owner-overridable at the phase
  review (`OA-12`).
