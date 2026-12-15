# Running Coach App: Addendum B, Session Reviews (Monitor MVP)

Author role: senior system architect. Audience: an AI coding agent that builds the project phase by phase.

**Scope:** Milestone M1 (Monitor MVP) of `COACH_APP_ROADMAP.md`. This addendum **replaces the CheckIn definition** in `COACH_APP_AI_COACH_ADDENDUM.md` (Section 3.1) and **expands roadmap Phase 7** (check-in), **Phase 9** (UI), and **Phase 11** (demo data). It also defines the strength log. Everything stays **local-first and works without AI**.

**What the owner asked for:** after each scheduled training, a manual review with a **strength meter** (very weak to very strong), **pain points**, and **the challenges the user felt**. The same for **strength training**, including **how many more sets the user could still do**.

---

## 1. Principles

1. **Fast first.** A quick review takes 15 seconds (2 required fields). A full review takes under 60 seconds. Everything beyond the two required fields is optional and skippable.
2. **Structured over free text.** Use enums and chips so the rule engine (and later the AI) can use the answers. Free text is only a short note (max 200 characters) and is always treated as untrusted data.
3. **Attached to the scheduled session.** Each review belongs to a planned session (and to the matched activity, if any). Skipped sessions can be reviewed too, with a reason.
4. **Late reviews are allowed.** The user can fill a review for up to 7 days after the session. Store `lateByHours` so the engine can weigh memory-based answers less.
5. **Pain is engine-owned and conservative.** The engine classifies pain from the details entered, not from the label alone. The app never diagnoses; it recommends rest and seeing a qualified professional when thresholds are met.
6. **No anchoring.** Required rating fields start **empty** (no preselected value). Prefill only objective values (planned reps and weight in strength).
7. **Versioned enums.** All option lists below are constants in `packages/shared` with a `schemaVersion`, so exported data and the later AI snapshot stay stable.
8. **Thresholds are heuristics, not medical facts.** Keep every threshold in one config object so the owner can change it.

---

## 2. Run review

### 2.1 Fields

| Layer | Field | Input | Values |
|---|---|---|---|
| Required | `feltStrength` | 5 faces with labels | 1 Very weak, 2 Weak, 3 OK, 4 Strong, 5 Very strong |
| Required | `rpe` | slider 1-10 with descriptors | 1-2 very easy, 3-4 easy, 5-6 moderate, 7-8 hard, 9 very hard, 10 maximal |
| Standard | `completion` | single choice | `as_planned`, `shortened`, `extended`, `stopped_early`, `skipped` |
| Standard | `completionReason` | single choice (shown if not `as_planned`) | `tired`, `sick`, `pain`, `time`, `heat`, `rain`, `travel`, `motivation`, `schedule_conflict`, `other` |
| Standard | `pain` | see 2.2 | none, or up to 3 entries |
| Standard | `legSoreness` | 0-3 | 0 none, 1 mild, 2 moderate, 3 heavy |
| Standard | `challenges` | multi-select chips, max 4 | see 2.3 |
| Standard | `tank` | single choice: "Could you have kept going at the same effort?" | `empty`, `little`, `plenty` |
| Extra | `sleepQuality` | 1-5 (last night) | 1 very poor, 5 very good |
| Extra | `note` | text, max 200 chars | untrusted |

For `skipped` sessions only `completionReason`, `pain` (if the reason is pain), and `note` are asked.

### 2.2 Pain block

The user first picks **No pain**, **Slight niggle**, or **Pain**. A niggle or pain choice opens up to **3 entries**, each with:

- `area` (required): `foot_arch`, `heel`, `ankle`, `achilles`, `calf`, `shin`, `knee`, `quad`, `hamstring`, `hip_glute`, `groin`, `lower_back`, `other`
- `side` (required): `left`, `right`, `both`
- `severity` (required): 0-10 (0 no pain, 10 worst imaginable), shown as a slider with descriptors
- `character` (optional): `ache`, `sharp`, `burning`, `tightness`, `stiffness`, `other`
- `when` (optional): `before`, `during`, `after`, `next_morning`
- `effect` (required): `none`, `changed_form`, `slowed`, `stopped`

**Derived pain level (computed in code, not typed by the user):**

```
pain      if any entry has severity >= 4, or character in (sharp, burning), or effect in (slowed, stopped)
niggle    if there are entries but none of the above
none      otherwise
```

If the user picked "Pain" but entered no area and severity, the form must not save (the engine needs the details). The derived level overrides the label (for example a "niggle" with sharp pain of severity 5 becomes `pain`).

### 2.3 Challenge chips (each has a tip used by rule R16)

| id | Label | Tip shown when it repeats |
|---|---|---|
| `legs_heavy` | Legs felt heavy | Check strength timing and sleep; keep easy runs truly easy |
| `breathing` | Breathing or heart rate too high | Slow down; easy pace should allow full sentences |
| `pace_too_hard` | Couldn't hold the target pace | Targets may be too fast; consider a lower target or a time trial |
| `pace_too_easy` | Pace felt too easy | Do not speed up on your own; a new race or time trial result updates the paces |
| `heat_humidity` | Heat or humidity | Run earlier, hydrate, and slow down on hot days |
| `side_stitch` | Side stitch | Check breathing rhythm and recent food and drink timing |
| `stomach` | Stomach or GI problems | Practice fueling in training; avoid new foods before key runs |
| `fueling_energy` | Low energy or hit the wall | Eat before long runs and fuel during runs of 18 km or more |
| `hydration` | Thirsty or dehydrated | Start hydrated; carry water on long runs |
| `mental` | Mentally hard or unmotivated | Break the run into parts; plan routes and company |
| `sleep_stress` | Poor sleep or high stress | Treat the next quality session as optional if this repeats |
| `terrain_hills` | Hills or rough terrain | Judge effort, not pace, on hills |
| `traffic_crowd` | Traffic or crowds | Prefer car-free roads for quality runs where possible |
| `gear_blister` | Shoes, gear, or blisters | Check shoe fit and age; test gear before long runs |
| `time_pressure` | Rushed or short on time | Move the session or shorten it deliberately |
| `other` | Other (use the note) | |

---

## 3. Strength review

### 3.1 During the session (log per set, fast)

For each planned exercise, show the planned sets, reps, and weight, **prefilled** from the plan (or from the last session). The user taps a set to confirm it or edits `reps` and `weight` (kg). Support adding or removing a set. Support "Skip exercise" with a reason (`pain`, `no_equipment`, `time`, `tired`, `other`).

### 3.2 After each exercise (two quick taps)

| Field | Question shown in the UI | Values |
|---|---|---|
| `repsInReserve` | "After your last set, how many more reps could you have done with good form?" | 0, 1, 2, 3, 4 or more |
| `extraSetsPossible` | "How many more sets could you still do at this weight with good form?" | 0, 1, 2, 3 or more |
| `form` | "How was your form?" | `clean`, `ok`, `breaking_down` |
| `difficulty` | "Compared with what you expected" | `easier`, `as_expected`, `harder` |
| `jointDiscomfort` | optional | none, or an `area` from the pain list with `severity` 0-10 |

`extraSetsPossible` is the owner's "how many more sets can you do" question. `repsInReserve` is the standard way to measure how close a set was to failure, and the engine needs both to decide on weight and set changes.

### 3.3 After the session

| Field | Input | Values |
|---|---|---|
| `strengthFeel` | 5 faces (same labels as the run meter) | 1 Very weak ... 5 Very strong |
| `rpe` | slider 1-10 | session effort |
| `energyBefore` | 1-5 | how fresh you were when starting |
| `challenges` | chips, max 4 | `low_energy`, `tired_from_run`, `form_breaking`, `balance`, `grip`, `weight_too_heavy`, `weight_too_light`, `equipment_unavailable`, `time_short`, `joint_discomfort`, `motivation`, `other` |
| `pain` | same block as 2.2 | |
| `note` | text, max 200 chars | untrusted |

### 3.4 Next-morning follow-up (important for runners)

The next morning (or the next time the app opens within 72 hours), show a small card: **"How do your legs feel today?"** with `legSoreness` 0-3 and optional area chips (`quads`, `hamstrings`, `glutes`, `calves`, `other`). This is the number that links strength to running (rule R20). It is optional and takes 5 seconds.

---

## 4. UX requirements

- **Trigger:** when a planned session's time has passed or an activity is matched to it, the Home screen shows a card "Review: <session title>" with a badge for pending reviews. Pending reviews stay available for 7 days and show "late" after 12 hours. No server and no push are needed. In M1, the card and badge are the reminder (optional: browser notifications while the app is open).
- **Quick path:** the first screen asks only for `feltStrength` and `rpe`, with a **Save** button, and a **"Add details"** button for the standard layer. Saving the quick review is valid and counted by the engine; missing details are treated as unknown, never as zero.
- **Draft autosave:** every change is saved as a draft locally, so closing the app loses nothing.
- **Edit:** any review can be edited later; keep an `updatedAt`.
- **Mobile first:** works at 375 px width, large tap targets (at least 44 px), usable one-handed, keyboard accessible, and labels are never color-only.
- **Language:** all labels come from one translation file (English first, Indonesian-ready).

Run review screen sketch:

```
Review: Sat quality, 8 km
How strong did you feel?
 [1 Very weak] [2 Weak] [3 OK] [4 Strong] [5 Very strong]
How hard was it? (RPE)   1 ----o---- 10   "hard"
[ Save ]            [ Add details v ]
--- details ---
Did you do it as planned?   (as planned) (shortened) (extended) (stopped early) (skipped)
Any pain?   (none) (slight niggle) (pain)   -> area, side, severity, what it did to your run
Leg soreness  [0] [1] [2] [3]
What was hard? [Legs heavy] [Breathing] [Heat] [Stomach] [Mental] ...   (max 4)
Could you have kept going?  (no) (a little) (plenty)
Sleep last night [1..5]     Note [..............]
```

Strength exercise row sketch:

```
Romanian deadlift   planned 3 x 8 @ 40 kg
 Set 1  8 reps  40 kg  [ok]
 Set 2  8 reps  40 kg  [ok]
 Set 3  7 reps  40 kg  [ok]
 After the last set: reps left?  [0] [1] [2] [3] [4+]
 More sets you could do?         [0] [1] [2] [3+]
 Form (clean | ok | breaking down)   Felt (easier | as expected | harder)
```

---

## 5. Data model (zod schemas in `packages/shared`, all records have `id` (ULID), `schemaVersion`, `createdAt`, `updatedAt`, `deletedAt|null`)

```ts
type PainEntry = {
  area: 'foot_arch'|'heel'|'ankle'|'achilles'|'calf'|'shin'|'knee'|'quad'|'hamstring'|'hip_glute'|'groin'|'lower_back'|'other';
  side: 'left'|'right'|'both';
  severity: number;            // 0-10 integer
  character?: 'ache'|'sharp'|'burning'|'tightness'|'stiffness'|'other';
  when?: 'before'|'during'|'after'|'next_morning';
  effect: 'none'|'changed_form'|'slowed'|'stopped';
};

type RunReview = {
  id: string; plannedSessionId: string | null; activityId: string | null;
  sessionDate: string;                        // local date
  reviewedAt: string; lateByHours: number;    // computed
  feltStrength: 1|2|3|4|5; rpe: number;       // 1-10
  completion?: 'as_planned'|'shortened'|'extended'|'stopped_early'|'skipped';
  completionReason?: string;                  // enum from 2.1
  painLabel: 'none'|'niggle'|'pain'; pain: PainEntry[];     // max 3
  painLevel: 'none'|'niggle'|'pain';          // DERIVED, never typed
  legSoreness?: 0|1|2|3; challenges: string[]; // max 4, enum ids from 2.3
  tank?: 'empty'|'little'|'plenty'; sleepQuality?: 1|2|3|4|5; note?: string; // max 200
};

type StrengthSet = { setNo: number; plannedReps: number|null; plannedWeightKg: number|null; reps: number; weightKg: number; done: boolean };
type StrengthExerciseReview = {
  exerciseId: string; skipped?: boolean; skipReason?: string;
  sets: StrengthSet[];
  repsInReserve?: 0|1|2|3|4;                   // 4 means 4 or more
  extraSetsPossible?: 0|1|2|3;                 // 3 means 3 or more
  form?: 'clean'|'ok'|'breaking_down'; difficulty?: 'easier'|'as_expected'|'harder';
  jointDiscomfort?: { area: string; severity: number } | null;
};
type StrengthReview = {
  id: string; plannedSessionId: string | null; date: string; template: 'A'|'B'|'C';
  exercises: StrengthExerciseReview[];
  strengthFeel: 1|2|3|4|5; rpe: number; energyBefore?: 1|2|3|4|5;
  challenges: string[]; painLabel: 'none'|'niggle'|'pain'; pain: PainEntry[]; painLevel: 'none'|'niggle'|'pain';
  note?: string; reviewedAt: string; lateByHours: number;
};
type NextDayFollowUp = { strengthReviewId: string; date: string; legSoreness: 0|1|2|3; areas?: string[] };
type WeeklyReview = { weekNo: number; energy: 1|2|3|4|5; motivation: 1|2|3|4|5; sleepAvg?: 1|2|3|4|5; stress?: 1|2|3|4|5; topChallenge?: string; note?: string };
```

Rules for validation: `rpe` and `severity` are integers; `challenges` max 4 and only known ids; `pain` max 3 entries; `note` max 200 characters, control characters stripped; a `painLabel` of `niggle` or `pain` requires at least one entry; `extraSetsPossible` and `repsInReserve` require at least one completed set. Weekly review (optional, shown on Sunday) is a 20-second card.

---

## 6. How the engine uses the reviews

### 6.1 Readiness status update (replaces Addendum A Section 3.2 conditions for pain and strength)

- **red:** derived `pain` level in any review of the last 7 days, **or** `feltStrength <= 2` **and** RPE at least 2 above expected in 2 of the last 3 run sessions, **or** soreness 3 on 2 consecutive reviews.
- **amber:** a `niggle`, **or** `feltStrength <= 2` on any one of the last 2 reviews, **or** next-day soreness 2 or more after strength, **or** load ratio above 1.3, **or** `tank = empty` on an easy run.
- **green:** otherwise.

### 6.2 New rules (added to R01-R14; each in its own file with a plain-English "why" and at least 3 tests)

| Rule | Trigger | Output |
|---|---|---|
| **R15 pain_escalation** | Derived `pain` level; or the same `area` appears in 2 or more reviews within 14 days; or severity rises across 3 consecutive reviews in the same area | `alert` for pain: recommend rest and seeing a qualified professional if it persists or repeats; block volume and intensity increases for 7 days; propose `reduce_volume` or `swap_quality_for_easy` for the next session. A niggle repeated in the same area gives `warn` |
| **R16 challenge_pattern** | The same challenge id in 3 or more of the last 6 run reviews | `info` with the tip from the table in 2.3 (shown once per pattern per 14 days) |
| **R17 skip_pattern** | The same `completionReason` on 3 skipped or shortened sessions in 4 weeks | `info`, suggesting to move the session to another day or shorten the plan; propose `repeat_week` only if 2 key sessions were missed |
| **R18 strength_progress** | All working sets reach the planned reps and `repsInReserve >= 2` on 2 consecutive sessions of the same exercise, `form` is not `breaking_down`, and running readiness is green, and phase is `base` (or `build` with readiness green) | Propose `strength_increase_weight`: +2.5 kg for upper-body and +5 kg for lower-body lifts (or the user's smallest plate increment), rounded to the user's plate setting |
| **R19 strength_add_set** | `extraSetsPossible >= 2` and `repsInReserve >= 3` on 2 consecutive sessions, phase is `base`, readiness green, sets below the template maximum (default 4) | Propose `strength_add_set` (+1 set), never in `build`, `peak`, or `taper` phases |
| **R20 strength_overreach** | `repsInReserve = 0` or any set below planned reps on 2 consecutive sessions, or `form = breaking_down`, or `difficulty = harder` on 2 consecutive sessions | Propose `strength_hold` (keep the weight); on a third time, `strength_reduce` (-5% to -10% weight or -1 set). In `peak` and `taper`, only `strength_reduce` is allowed |
| **R21 strength_to_run_conflict** | Next-day `legSoreness >= 2` after lower-body strength, and a quality or long run within 48 hours | `warn`; after 2 occurrences propose `strength_move_earlier` (move heavy lower-body work to the earliest weekday) or a lighter version before quality days |
| **R22 low_feel_streak** | `feltStrength <= 2` on 3 consecutive reviews (runs or strength) | `warn` and propose `extend_recovery` (an early recovery week) |

The existing rules (R07 high_rpe, R10 strength_conflict, R13 back_to_back) use the new fields where relevant: R10 now prefers the next-day soreness answer over the assumption "heavy leg strength was done".

**Guardrails stay unchanged and apply to all strength proposals too:** every proposal is a draft that the user accepts or rejects (with a diff and undo); no increases after a pain alert or while readiness is red; no weight or set increases in the `peak` and `taper` phases (maintenance only, as in the loading phases of the strength plan); the last heavy session is at least 10 days before the race; at most one strength progression per exercise per week.

**Important for the later AI phase:** weight and set *increases* come only from the rule engine (R18, R19), and the AI may never propose harder training. The AI can read these reviews through the snapshot (new compact keys: `pain: [[area, side, severity, effect]]`, `chal: [ids]`, `tank`, `rir`, `xsets`, `form`, `fu24`), and can only keep, reduce, or move strength work.

### 6.3 Configuration (one object, owner-editable)

```ts
export const REVIEW_CONFIG = {
  lateReviewMaxDays: 7, lateAfterHours: 12,
  pain: { painSeverityMin: 4, niggleMax: 3, sameAreaDays: 14 },
  challenge: { repeatCount: 3, window: 6, tipCooldownDays: 14 },
  strength: { rirProgressMin: 2, extraSetsMin: 2, rirAddSetMin: 3, maxSetsDefault: 4,
              upperStepKg: 2.5, lowerStepKg: 5, reduceWeightPct: [5, 10] },
  readiness: { lowFeel: 2, soreRed: 3, loadRatioAmber: 1.3 }
};
```

---

## 7. Build phases (these replace roadmap Phase 7 and extend Phases 9 and 11)

### Phase 7A: Review schemas, enums, and storage

**Prompt:**
```text
In packages/shared add the review enums (felt-strength labels, RPE descriptors, body areas, pain character, effect, challenge ids with their tips,
completion reasons, strength challenge ids) as versioned constants with an English translation file, and the zod schemas from Section 5
(RunReview, StrengthReview, StrengthExerciseReview, PainEntry, NextDayFollowUp, WeeklyReview). Implement derivePainLevel(entries) per Section 2.2 and
computeLateByHours(sessionEnd, reviewedAt). In packages/storage add Dexie tables: runReviews, strengthReviews, followUps, weeklyReviews, drafts (with an upgrade
function and test). Tests: valid and invalid cases for each schema (rpe 0 and 11, 4 challenges vs 5, 4 pain entries, niggle without entries, note with 500 chars,
HTML in notes), derivePainLevel table tests (severity 3 ache none = niggle; severity 4 = pain; severity 2 sharp = pain; effect slowed = pain), and a storage
round-trip test including export and import.
```
**Acceptance:** all tests pass; the derived pain table matches Section 2.2 exactly.

---

### Phase 7B: Run review UI

**Prompt:**
```text
In apps/web build the run review flow per Sections 2 and 4: the quick screen (felt strength, RPE; both start empty), the 'Add details' layer (completion and reason,
pain block with area/side/severity/character/when/effect, leg soreness, challenge chips with max 4, tank, sleep, note), draft autosave, edit later, skipped-session path
(reason only), and the Home 'Review pending' card and badge with the 7-day window and 'late' label after 12 hours.
Save the review linked to plannedSessionId and activityId. 375 px layout, tap targets of 44 px or more, keyboard accessible, no color-only meaning, all text from the translation file.
Tests (Playwright): a quick review can be completed in 6 taps or fewer and in under 15 seconds of scripted time; Save is disabled until both required fields are set;
choosing 'Pain' without an area and severity blocks Save; a note containing a script tag is displayed as text; closing and reopening restores the draft;
a review for a skipped session saves with only a reason.
```
**Acceptance:** all Playwright tests pass; the quick path needs 6 taps or fewer.

---

### Phase 7C: Strength logging and review UI

**Prompt:**
```text
In apps/web build the strength flow per Section 3: a session screen built from templates A, B, and C (Appendix D of COACH_APP_BUILD_PLAN_V2.md), with each exercise prefilled
from the plan or last session; tap-to-confirm sets with editable reps and weight (kg); add or remove a set; skip an exercise with a reason; after each exercise two taps
(repsInReserve 0-4+, extraSetsPossible 0-3+) plus form and difficulty; optional joint discomfort; after the session strengthFeel, RPE, energyBefore, challenges, pain, and note.
Add the next-morning follow-up card ('How do your legs feel today?', soreness 0-3 and area chips), shown the next day or at the next app open within 72 hours.
Show the previous values and a small progress chart per exercise (weight and reps over time). Implement the same draft autosave, late-review, and edit behavior as the run review.
Tests (Playwright): complete a three-exercise session in under 60 scripted seconds; prefilled values are editable; extraSetsPossible is blocked until at least one set is done;
the follow-up card appears the next day and not after 72 hours; the exercise chart shows the logged history.
```
**Acceptance:** all tests pass; a full strength session can be logged in about a minute.

---

### Phase 7D: Derived signals and new rules

**Prompt:**
```text
In packages/coach-engine implement the readiness updates in Section 6.1 and rules R15-R22 in Section 6.2, using the REVIEW_CONFIG object in Section 6.3.
Add the adjustment types strength_increase_weight, strength_add_set, strength_hold, strength_reduce, and strength_move_earlier to the adjustment pipeline
with validateAdjustment (no increases during pain alerts, red readiness, peak, or taper; one progression per exercise per week; plate rounding; the race date
and the 10-days-before-race rule) and applyAdjustment (pure, with diff and undo). Update R10 to use next-day soreness when present.
Every rule has at least 3 tests (trigger, no trigger, edge) using fixtures; add property tests: no strength proposal ever increases load in the peak or taper phase
or after a pain alert, and readiness is deterministic for the same input. Add the tip table for R16 from Section 2.3.
```
**Acceptance:** all tests pass; property tests pass for 10,000 random cases.

---

### Phase 7E: Dashboard and advice display

**Prompt:**
```text
Show review data across the app: on the Plan and Activity screens, show feltStrength, RPE, pain markers, and challenge chips per session; on Trends add
(1) a felt-strength and RPE chart over time, (2) a pain map listing area, side, severity, and date with a timeline per area, (3) a challenge frequency chart for the last 6 weeks,
(4) per-exercise strength progress (weight, reps, repsInReserve), and (5) a readiness history (green, amber, red). On the Advice tab list rule advice with its
'why' and any proposed adjustments with Accept, Reject, and Undo. Add the optional Sunday weekly review card (energy, motivation, sleep, stress, top challenge).
Tests: charts render with empty, small, and 2-year data; the pain map groups entries by area and side; the weekly review is optional and saves.
```
**Acceptance:** all screens work offline; empty states are clear; a 2-year dataset renders within 1 second.

---

### Phase 11 addition: Demo data

Extend the demo-data generator with realistic reviews: normal weeks, two weeks of low felt strength with high RPE, a niggle in the left calf that turns into pain, a heat-and-stomach challenge pattern, a skipped session with a reason pattern, strength sessions with RIR and extra sets that trigger R18, R19, R20, and R21, and next-day soreness answers. Verify that every rule R15-R22 fires at least once and that nothing fires when it should not.

---

## 8. Definition of done (Phase 7 group)

- A run review (quick) takes 6 taps or fewer, and a full strength session is logged in about a minute.
- Pain, challenge, and strength answers are stored as structured data and appear on the dashboard.
- Rules R15-R22 produce advice and proposed adjustments, always as drafts that the user accepts, rejects, or undoes.
- Export/import keeps all review data, and nothing leaves the device.
- All new data keys are stable enums, ready for the AI snapshot in M3.

## Appendix: Notes template for the first week (before the app exists)

Your plan starts on Monday 2026-11-23, so keep these notes in any notes app or on paper, and add them to the app later (Phase 6 supports backfill):

**After each run:** date, session (for example "Sat quality 6 km"), distance, time, average heart rate (from Garmin), strength meter 1-5 (1 very weak, 5 very strong), effort RPE 1-10, pain (area, left/right, 0-10, what it did to your run, or "none"), leg soreness 0-3, what was hard (heat, legs heavy, breathing, stomach, mental, and so on), could you have kept going (no, a little, plenty).

**After each strength session:** per exercise, sets x reps x kg, reps you could still have done after the last set (0-4+), extra sets you could still do (0-3+), form (clean, ok, breaking down); then overall strength meter 1-5, effort RPE 1-10, and next morning leg soreness 0-3.

Do the **5K time trial** in week 1 and note the exact time. It becomes your new fitness baseline.
