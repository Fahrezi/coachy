# Home White/Orange, Shadcn UI, 5-Slot Nav, Glossary Tooltips, and Phased Plan Update — Rework Plan v3

Date: 2026-12-26
Status: Draft — awaiting owner approval
Repo: `D:\NEW_ERA\CODE\coachy` · branch `phase-11-m1-hardening` (continues after Phase 13 commit `133b53c`)
Supersedes: the remaining Phase 14–17 cards of `docs/superpowers/plans/2026-12-26-mobile-insights-ai-rework.md` for now. Those old cards are deferred, not deleted. Phases 12–13 remain as built.
Note: plan mode is read-only; moving this plan into `docs/superpowers/plans/`, updating `docs/reports/decisions.md`, and updating the SDD ledger happen on implementation start.

## Goal

Rework the app around a beginner runner's daily question: **"What should I do today, can I understand it, and how do I change my plan if my goal or current condition changes?"**

Deliver a white-and-orange shadcn/ui app with:

1. A day-aware Home schedule (defaults to today) with plain-language explanations and beginner tooltips for terms like VDOT and RPE.
2. A 5-slot bottom navigation with icons and a center orange CTA that starts the schedule/plan update.
3. A phased Plan Update flow: goal/run type + expected finish time → current condition → calculated training requirements → review/apply.
4. Existing and new components built on shadcn/ui primitives with shared tokens.
5. Hallmark app-scope discipline: tokens only, accessible contrast/focus/44 px targets, reduced-motion fallbacks, no fake data, no external origins, sloplint gate.

## Hallmark Pre-flight (app scope)

```
Pre-flight findings:
· No design.md / DESIGN.md, no .hallmark brand spec (project root)
· Font stack: system-ui stack in apps/web/src/ui/theme.ts:46 and glass.css:27; no web fonts, no external origin allowed (source-scan.test.ts)
· Palette: orange/white glass tokens in glass.css:2-48 + theme.ts:8-32 (#f97316 primary, #fff7ed background, #ffffff surface, stone dark mode); no shadcn CSS variables
· Motion: none (no animation library); no motion tokens or reduced-motion fallbacks yet
· Spacing: --glass-space-* (xs 0.25rem … touch 44px) in glass.css:22-26
· Framework: React 19 + Vite 7 + Tailwind v4 (CSS-first) PWA, React Router 7, Vitest + Testing Library + jsdom; no shadcn/ui, no radix, no icon library
· Existing UI: owned glass primitives (ui/glass/*), ui/states.tsx, ChartFrame, theme-adoption guard; legacy phase-09 F03/F04 source pins
· Dev server: running at http://localhost:5173 (shell task s0mrq1sj)
· AGENTS.md: new dependency needs a PM decision record; never weaken tests/guards; 44 px targets, focus-visible, contrast, no invented data
Hallmark will preserve: local-first routes/data, existing 44 px/focus/contrast discipline, test-first guards, offline PWA, no external origins or tracking.
Hallmark will introduce: white/orange shadcn token system + Hallmark stamp, shadcn/ui primitives, 5-slot icon nav with center CTA, glossary tooltip system, day-first Home, phased Plan Update, sloplint gate.
```

### Hallmark direction / Picks

**Hallmark · v2.0.0**

- **Screen** · app scope: Home daily schedule, 5-slot bottom nav, phased Plan Update route. States for each data region: loading, empty, error, full.
- **Shape** · app screen — day-first schedule card with a week strip and selected-day detail, plan-update entry, then compact secondary sections. No marketing hero, no hero fold, no stock photos.
- **Theme** · custom direction from the owner's words, not a catalog theme: **calm, clear, beginner-friendly, white ground with one orange accent** (explicit user direction beats a dealt theme; no theme deal).
- **Chrome** · bottom dock, exactly 5 slots: Home · Plan · **Update plan (center orange CTA button)** · Progress · More. Icons from one library (`lucide-react`), visible labels on the four tabs, 44 px targets, safe-area padding. More opens a sheet linking Strength, Advice, Fitness, Settings, Reviews. All existing routes stay reachable; no route is deleted.
- **Signature** · the day-first schedule card + plain-language "what this means" + the center orange **Update plan** action leading into the phased requirements flow ("what you need to reach your expected time").
- **Material** · real: the app's own plan, activity, review and fitness data (local IndexedDB; synthetic demo generator); absent: stock photos, invented metrics, logos, testimonials, fake people.
- **Sweep** · after each phase: `node <skill-dir>/scripts/sloplint.mjs <changed files> --scope app` (static tier; render tier via `--url http://localhost:5173/<route>` when `puppeteer-core` + Chrome are available), plus repo checks.

### Visual rules for the rework

- **White and orange**: warm white/near-white page ground, white cards, warm neutral ink; orange is the one accent and is reserved for primary action, current selection and real state. No rainbows, no purple/blue gradients, no glass blur on every card.
- **Tokens only**: every colour/radius/shadow/font comes from `:root` tokens (`--background`, `--foreground`, `--card`, `--primary`, `--primary-foreground`, `--muted`, `--border`, `--ring`, `--radius`, plus legacy `--glass-*` aliases during migration). Contrast AA: orange fill uses dark ink (`#1c1917`-family) or a darker orange with white; never white small text on `#f97316`. Keep dark mode via `prefers-color-scheme` tokens.
- **Glass dose**: remove page-wide glassmorphism; solid white surfaces + hairline border + subtle shadow only on floating sheets/nav. No decorative gradients, orbs, glows, grids, emoji, arrows on every button, or tracked-uppercase labels.
- **App density**: controls visually 32–40 px with 44 px hit targets; one container width; one radius per nesting level; sentence-case labels in the body face; no middle-dot meta strings (rewrite existing `Kind: … · Distance: …` lines as separate lines/labels).
- **Motion**: state changes only (`transform`/`opacity`), short durations, `prefers-reduced-motion: reduce` fallback; no auto-rotating content, no decorative loops.
- **Hallmark stamp**: first non-empty line of `apps/web/src/index.css` (before `@import` rules) gets the Hallmark stamp, pre-emit critique line, and any waivers/answers.
- **Accessibility**: focus-visible instant outline ≥3:1; tooltips open on focus immediately, hover after 800–1000 ms, and on tap/click for touch; Esc closes; glossary also available as a full help sheet so no meaning is tooltip-only.

## What changes and what stays

- **Stays**: all existing routes (`/`, `/plan`, `/activity/:activityId`, `/trends`, `/advice`, `/strength`, `/fitness`, `/settings`, `/onboarding`, `/reviews`), local-first Dexie storage, pure `@coach/*` packages, R01–R22 engine, demo data, `.ics` export, offline PWA, no server toggles, 44 px/focus/contrast guards, synthetic-only test data.
- **Changes**: visual system (white/orange + shadcn tokens), shell nav (7 links → 5-slot dock with center CTA), Home hierarchy (day-first schedule + plain-language explanation), all UI primitives (glass → shadcn wrappers and native shadcn components), new Plan Update route and service.
- **New route**: `/plan/update` (deep-linkable full-screen wizard; center nav CTA navigates here). It is not a 6th nav slot.

## New dependency decision (must land in `docs/reports/decisions.md` before install)

Append the next free DR: **shadcn/ui stack allowlist for `apps/web`**:

- `class-variance-authority`, `clsx`, `tailwind-merge` (shadcn utility deps)
- `lucide-react` (one icon library for nav/tooltips; no emoji icons)
- `radix-ui` (or the exact `@radix-ui/react-*` packages required by the selected shadcn components: dialog, tooltip, popover, select, tabs, separator, progress, radio-group, switch, scroll-area)
- No `tw-animate-css`/framer-motion; motion is CSS transform/opacity with reduced-motion fallback (avoid animation dependency and animation slop).
- Styling stays Tailwind v4 CSS-first; no new Tailwind config file unless shadcn requires `components.json` + `@theme inline`; no other runtime dependency.
- shadcn/ui components are copied into `apps/web/src/components/ui/` (source owned by this repo), not a paid service.

## Phase 14 — White/Orange Design Foundation + shadcn/ui (new)

**Outcome:** tokens, Hallmark stamp, shadcn setup and core primitives exist; existing screens still work through compatibility aliases; a guard pins white/orange + tokens + 44 px + focus.

### Task 14.1 — Dependency record + shadcn workspace wiring
- Files: `docs/reports/decisions.md` (new DR), `apps/web/package.json`, root `pnpm-lock.yaml`, `apps/web/components.json`, `apps/web/tsconfig.json` (`baseUrl`/`paths` for `@/*`), `apps/web/vite.config.ts` (Vite alias `@` → `./src`), `apps/web/src/lib/utils.ts` (`cn`).
- Tests: workspace contract/source pins still assert exact dependency allowlist only after DR update; `cn` unit test; typecheck/build pass; no external origin.

### Task 14.2 — White/orange token system + Hallmark stamp
- Files: `apps/web/src/index.css` (first line Hallmark stamp; `@import` ordering unchanged below it; shadcn `:root` tokens and dark block via `prefers-color-scheme`; `@theme inline` mapping; base `html, body { overflow-x: clip }`, body font/ground, focus-visible base, reduced-motion rule), `apps/web/src/ui/tokens.css` (new source of truth, or evolve `glass.css` with legacy `--glass-*` aliases mapped to new tokens), `apps/web/src/ui/theme.ts` (update tokens to match; keep exports until migration completes), `apps/web/src/ui/theme.test.ts`, `apps/web/src/ui/theme-css.test.ts` (updated to new tokens/stamp/aliases; contrast checks for primary ink/background and dark mode), `apps/web/src/ui/tokens.test.ts` (new).
- Token decisions: white/near-white ground (`--background` warm white), `--card` white, warm neutral ink/muted/border, `--primary` orange + `--primary-foreground` dark ink with AA contrast, `--primary-strong` for orange text on white, `--ring` visible focus, radii sm/md/lg/pill, spacing tokens incl. `--space-touch: 44px`, `--font-body` system stack (no web font). Dark mode mirrors existing stone/orange strategy.
- Acceptance: tokens declared once; no literal colors outside token block; contrast tests pass; old screens still styled through aliases; sloplint app-scope static on tokens/index.css.

### Task 14.3 — shadcn primitives (copy-in) + bridge from glass wrappers
- Files: create `apps/web/src/components/ui/{button,card,badge,input,label,textarea,select,tooltip,popover,dialog,sheet,separator,progress,radio-group,switch,tabs,scroll-area}.tsx` (scaffold all needed in later phases; start with button/card/input/label/textarea/tooltip/popover/dialog/sheet).
- Bridge: re-implement `apps/web/src/ui/glass/{GlassButton,GlassCard,GlassField,GlassSheet,GlassSegmented,GlassChip,GlassStates}.tsx` over shadcn primitives (same exported APIs so existing screens keep working); keep `ui/glass/index.ts` exports until Phase 18 removes them. Update their colocated tests to assert roles/aria/44 px/focus/contrast instead of literal class names where needed.
- Rules: shadcn components use tokens only; Button variants `primary | secondary | outline | ghost | destructive`, default sizes meeting 44 px hit target (app range); Dialog/Sheet use Radix focus trap, Esc, overlay, `aria-modal`, labelled title; Tooltip focus delay 0 / hover 800–1000 ms; all interactive states (`hover`, `active`, `focus-visible`, `disabled`, `aria-invalid`, loading) and reduced motion.
- Tests: `button.test.tsx`, `card.test.tsx`, `dialog/sheet` keyboard/focus/escape, `tooltip` focus/hover delay/Esc, label association, no external origin, no fixed width >320 px.
- Acceptance: `pnpm exec eslint apps/web/src`, `pnpm --filter @coach/web typecheck`, focused tests, `pnpm --filter @coach/web build`, `sloplint --scope app`; Phase 14 owner gate.

## Phase 15 — 5-Slot Icon Nav with Center Plan-Update CTA

**Outcome:** bottom dock max 5 slots, icons, center orange CTA, existing screens all reachable, legacy nav tests rewritten to the new contract (not weakened).

### Task 15.1 — AppShell dock + nav contract
- Files: rewrite `apps/web/src/components/AppShell.tsx`; add `apps/web/src/components/BottomNav.tsx` and `apps/web/src/components/MoreSheet.tsx` (shadcn Sheet); update `apps/web/src/components/AppShell.test.tsx`, `AppShell.mobile.test.tsx`, `apps/web/src/source-scan.test.ts` nav pins, `theme-adoption.test.tsx`.
- Slots (exactly 5): **Home** (`/`), **Plan** (`/plan`), **Update plan** (center `<button>` navigating to `/plan/update`; orange filled, icon + short visible label; aria-label "Update plan"), **Progress** (`/trends`), **More** (opens sheet: Strength `/strength`, Advice `/advice`, Fitness `/fitness`, Settings `/settings`, Reviews `/reviews`, Help/Glossary).
- Top header keeps app name and adds a Help/Glossary trigger (icon button, aria-label "Running terms guide") — no extra nav links. Safe-area bottom padding; sticky bottom dock at all widths with centered max-width; active item: orange marker + `aria-current="page"`; labels sentence case; icons `aria-hidden="true"`.
- Reachability check: every existing route is reachable from Home/Plan/More/links; no route deleted. Center CTA is a button (not a nav link) and is excluded from `aria-current` checks; when on `/plan/update` it shows active/pressed style.
- Tests: exactly 5 slots; 4 links + 1 button; icon present with hidden semantics; active state per route; More sheet lists destinations and closes on Esc; center CTA calls navigation to `/plan/update`; 44 px targets; keyboard order; 375 px; safe-area classes; no external origin.
- Acceptance: full web tests updated/passing (old 7-link assertions replaced by 5-slot contract; all route tests still pass), sloplint app scope; Phase 15 owner gate.

## Phase 16 — Day-First Home + Glossary Tooltips

**Outcome:** opening the app shows the plan schedule for the day it is opened, explains the session in beginner language with accessible tooltips/glossary, and offers the update-plan CTA.

### Task 16.1 — Glossary module + InfoTip
- Files: `apps/web/src/ui/translation.ts` (additive `glossary` group + any new UI copy; never rename existing keys), `apps/web/src/ui/glossary.ts` (term ids, plain-language short/long/example, type-safe lookup), `apps/web/src/ui/glossary.test.ts`; `apps/web/src/components/ui/InfoTip.tsx` + `InfoTip.test.tsx` (icon button + shadcn Tooltip/Popover; focus opens immediately, hover 800–1000 ms, click/tap toggles on touch, Esc/outside closes, `aria-label` `What is {term}?`, 44 px hit target, text rendered as text).
- Required terms: VDOT, RPE, felt strength, easy pace, marathon pace, threshold pace, interval pace, repetition pace, long run, quality run, recovery week, taper, weekly volume, readiness, feasibility (on track / borderline / off track), heart rate, cadence. Copy is beginner-friendly, no formulas or unexplained abbreviations; examples use the user's own data where available (never invented numbers).
- Add a **Glossary/Help sheet** (shadcn Sheet/Accordion or route `/help`) listing all terms; linked from header Help button and More sheet. Meanings are never tooltip-only.

### Task 16.2 — Day-aware schedule card + week strip
- Files: new `apps/web/src/dashboard/WeekStrip.tsx`, `apps/web/src/dashboard/DaySchedule.tsx`; rework `apps/web/src/dashboard/TodaySessionCard.tsx` (or replace with `DayScheduleCard.tsx`, keeping compatibility wrapper if tests/pins require), update `apps/web/src/dashboard/HomeDashboard.tsx`, `HomePage.tsx` (health probe moved off Home to Settings/dev footer), `apps/web/src/dashboard/TodaySessionCard.test.tsx`, new tests for WeekStrip/DaySchedule; update `HomeDashboard.test.tsx`.
- Behavior:
  - Uses injected `services.now()` + `services.timeZone` to derive today's local date (no new clock/randomness); selected day defaults to **today** on open.
  - Horizontal 7-day week strip (Mon–Sun of the week containing today) with day/date, today highlighted, session-type marker; tapping a day selects it. Days without sessions read as "Rest day" with an honest explanation ("No run planned today. Next: …").
  - Selected day shows every planned session that day: type (easy/long/quality/strength/rest), title, distance/duration/pace targets in plain language, "what this means" (e.g. "Easy run: you can talk in full sentences"), status (Done/Partial/Planned/Missed via `matchActivities`), primary Complete/Update action (existing `CompleteSessionSheet`), and explanatory InfoTips on paces/terms.
  - If plan missing: honest empty state with link/action to Onboarding; if no sessions today: rest state + next session preview. No session invented.
  - Strength sessions show template + exercise count summary (or link to Strength/Reviews), no fake data.
  - Home order: day header/week strip + day schedule → actual-vs-planned compact summary → upcoming → last activity/advice/adjustments (shadcn Card/Accordion where dense) → reviews. Keep existing data sections reachable; don't remove features.
  - Copy: sentence-case labels, no middle-dot meta strings, no arrows glued to links, no emoji; beginner wording paired with term names.
- Tests: today default; selecting another day; rest day; no-plan; strength day; status Done/Planned; Complete/Update callbacks; week strip markers; 375 px; 44 px; InfoTip opens on focus/tap and terms present for VDOT/RPE/easy pace; no network/console; existing HomeDashboard assertions updated to new structure (data assertions kept, structure assertions re-pinned).
- Acceptance: focused + Home/AppShell/theme/source tests pass; sloplint app scope; Phase 16 owner gate.

## Phase 17 — Phased Plan Update Flow (the center CTA)

**Outcome:** the center **Update plan** action opens a stepped flow that asks goal, expected finish time, and current condition, then calculates what training is needed to reach the expectation and lets the user review and apply the new plan.

### Task 17.1 — Pure requirements + future-plan calculation (no I/O)
- Files: new `packages/fitness/src/plan-requirements.ts` (+ `index.ts` export, tests) and `packages/planner/src/regenerate-future.ts` (+ `index.ts` export, tests). Reuse existing functions only: `selectBaselineVdot`, `feasibility`, `trainingPaces`, `equivalentTime`, `volumeReadiness`, `generatePlan`, `diffPlans`; never recompute VDOT/pace/feasibility in UI.
- `summarizePlanRequirements({ profile, goal, today, startDate, template })` returns current VDOT/confidence, goal VDOT, neededGain, neededRate, feasibility label, weeksAvailable, training paces, predicted times, volume/long-run readiness + missing-weeks warnings, and plain-language training requirement fields (all from package outputs; configurable thresholds in `FITNESS_CONFIG`).
- `regenerateFutureWeeks({ existingPlan, template, profile, goal, vdotInfo, today })` returns `{ plan, diff }` keeping all weeks/dates before today frozen and regenerating only future weeks; deterministic; existing plan versions retained for undo.
- Tests: owner Appendix C example (half 2:22:22 / 30 weeks / sub-4 marathon → VDOT 29.72 → goal 37.90, neededRate ≈0.27, `ambitious`, paces 6:06–7:17 easy etc.); faster/slower goals; impossible goals (unlikely + B-goal table); volume ramp warnings; past weeks byte-identical; future weeks changed; future/after-race edge cases; no NaN/Infinity.
- Acceptance: package tests + typecheck; invariant tests for frozen past weeks.

### Task 17.2 — Wizard forms, validation and persistence service (web)
- Files: new `apps/web/src/planUpdate/` (`types.ts`, `formState.ts`, `requirements.ts`, `service.ts`, tests), optional additive `crossTrainingDays` in `packages/shared/src/domain/profile.ts` if owner approves "other training" category (additive optional, update planner `FitnessProfileLike`, schema tests, decision record); reuse `goalForm.ts`, `profileForm.ts`, `onboarding/schemas.ts`, `writeGoalRecord`, `writeProfileRecord`, `writePlanRecord`, `defaultStartDate`, `localToday`, built-in template.
- Step data:
  1. **Goal** — "What are you training for?": 5K / 10K / Half / Marathon / custom distance; expected finish time; race date; optional B goal.
  2. **Current condition** — current time result (distance, time, date, all-out), longest recent run, average weekly km, runs per week, run days, other training days (strength + optional cross-training), experience, injury history, optional HR/age.
  3. **What you need** — computed requirement view (Task 17.1): current vs goal VDOT, needed gain/rate, plain-language feasibility label, paces, volume/long-run readiness, training suggestion summary. Read-only, no invented numbers.
  4. **Review & apply** — plain-language summary + plan diff (future weeks only), Apply / Back / Cancel; Apply writes Goal + Profile + Plan version locally (no server/network), preserves past weeks; old plan kept for undo; on failure show clear error and write nothing.
- Draft policy: keep wizard state in the route; closing with changes asks confirmation (no partial writes until Apply). Validation errors are bounded, plain-language and never echo raw values; free text sanitized.
- Tests: validation per step; owner example full path; apply writes goal/profile/plan and past weeks unchanged; cancel writes nothing; failure paths; no console/network; deterministic computation; cross-training field round-trip if added; reading back updated records.

### Task 17.3 — Plan Update UI (route `/plan/update`, shadcn, tooltips)
- Files: new `apps/web/src/routes/PlanUpdatePage.tsx` (add route in `App.tsx`; not a nav link), `apps/web/src/planUpdate/PlanUpdateWizard.tsx`, `StepGoalType.tsx`, `StepCondition.tsx`, `StepRequirements.tsx`, `StepReviewApply.tsx`, `WizardProgress.tsx`; tests colocated; update `AppShell` center CTA + Home CTA + Plan page entry to navigate to `/plan/update`.
- UI: full-screen app wizard, shadcn Card/Button/Input/Select/RadioGroup/Progress/Separator/Tooltip; step indicator with text "Step 1 of 4" and back/next; 44 px targets; 375 px; keyboard/focus management; all data states (loading, validation error, compute error, empty/no plan, success); beginner copy; InfoTips on VDOT, RPE, paces, feasibility, recovery, taper; plain-language result card ("You are here… You want… What you need…") with the numbers from the engine. No AI; deterministic local write.
- Wiring: center bottom nav CTA and Home "Update plan" card CTA open `/plan/update`; after Apply returns to Home/Plan with updated plan and a status line; Plan screen shows an "Update plan" button too.
- Tests: step navigation/labels; required fields; result renders owner example numbers; Apply updates Home schedule on reload; cancel/back; center CTA and Home CTA navigate; accessibility (fields labelled, tooltips, focus trap if sheet used); no fixed width >320 px; theme-adoption list includes new surfaces.
- Acceptance: focused + Home tests, full build, `sloplint --scope app`; Phase 17 owner gate.

## Phase 18 — Existing Screen Migration, Regression, Hallmark Sweep

**Outcome:** existing screens use shadcn/ui components consistently; legacy glass layer is removed or reduced to aliases; guards re-pinned once; full regression + Hallmark sweep clean; Phase 18 owner gate.

### Task 18.1 — Migrate remaining screens to shadcn primitives
- Files: `apps/web/src/routes/*` pages, `dashboard/*`, `fitness/*`, `onboarding/*`, `reviews/**`, `import/**`, `calendar/*`, `demoData/*` — replace direct glass classes/HTML controls with shadcn `Button/Card/Input/Label/Select/Textarea/Badge/Sheet/Tabs/Separator/Progress` and bridge wrappers; preserve routes and behavior; update `ui/glass.css`/glass wrappers to shadcn tokens; remove unused glass CSS classes only after no references (or keep aliases mapped to tokens).
- Test updates: rewrite class-literal pins to semantic/token assertions (44 px, focus-visible, aria roles/labels, no fixed widths, tokens only); update `theme-adoption.test.tsx` to white/orange token guard; keep legacy phase-09 F03/F04 source pins passing or re-pin once with a PM record (never weaken accessibility/security/honesty guards).
- Stabilize the pre-existing `SettingsPage.test.tsx` parallel-load flake (await state flush / fix test without weakening assertions).
- Acceptance: all suites pass; no glass-only literal colors; sloplint app scope on changed files.

### Task 18.2 — Final verification, Hallmark sweep, release report
- Files: `docs/superpowers/plans/...-progress.md` (ledger), phase report, any authorized guard re-pins.
- Checks: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm --filter @coach/web build`, legacy node pins, `sloplint --scope app` (static + render via localhost:5173 when puppeteer/Chrome present), browser smoke at 375 px (Home day switch, Complete/Update, center CTA → Plan Update → apply, tooltips focus/tap, bottom nav 5 slots).
- Acceptance: no open FAIL/REFLEX, report lists open owner actions, owner approval; tag/merge only after approval.

## Decision records to add before/within phases

- **shadcn/ui dependency allowlist** (Phase 14.1).
- **White/orange token system + glass reduction** (Phase 14.2): primary orange fill + dark ink for AA; accent reserved for primary action/selection/state; white/near-white surfaces; dark mode retained via tokens.
- **5-slot nav IA + More sheet + `/plan/update` route** (Phase 15.1): 4 destinations + center CTA; existing routes preserved.
- **Glossary copy location + accessible tooltip behavior** (Phase 16.1): glossary in `ui/translation.ts` (or dedicated glossary module), focus/tap accessible, help sheet.
- **Plan Update persistence + cross-training field** (Phase 17.2): write Goal/Profile/Plan only on Apply; past weeks frozen; plan version retained; optional additive `crossTrainingDays` if approved.

## Verification / gates

- Every task: TDD (tests first, RED→GREEN), focused tests, `pnpm exec eslint apps/web/src` + affected packages, `pnpm --filter @coach/web typecheck`, `pnpm --filter @coach/web build`; phase end: full web suite, legacy phase-09 node pins, Hallmark `sloplint --scope app` (and render tier when available), owner review gate before next phase.
- Keep the dev server at `http://localhost:5173` for manual owner checks; run `pnpm dev:api` only if health probe is needed.
- Do not push; commits stay local on `phase-11-m1-hardening` until owner asks.
- Pre-existing `SettingsPage` timing flake under the parallel suite is tracked for stabilization in Phase 18 (not caused by this rework).

## Assumptions / open owner choices

1. Step 1 "type of run" = race/goal type (5K, 10K, Half, Marathon, Custom) + expected finish time + race date; general-fitness-only plans are deferred because `Goal` requires distance/time/raceDate. If owner wants a "general fitness" goal, add a new goal variant later.
2. "Other time / other category" = availability for other training categories (strength days + optional cross-training days); existing `strengthDays` reused; `crossTrainingDays` added only as optional additive field if approved.
3. Center CTA label: "Update plan"; route `/plan/update`; the four tabs are Home, Plan, Progress (Trends), More. More sheet carries Strength, Advice, Fitness, Settings, Reviews, Help/Glossary.
4. Dark mode stays via `prefers-color-scheme` tokens (owner specified white/orange; dark remains a readable fallback, not a separate custom theme).
5. No new web fonts or remote assets; system stack stays (source-scan enforces no external origins).

## Approval

Approve Phase 14 to start the foundation, or request edits to this plan. No implementation has started under this new plan.
