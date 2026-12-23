# Phase 07 Report — reviews (7B run review UI, 7C strength logging and review UI)

## Summary

Phase 07 ships the local-first review UI the owner asked for, entirely on the device: a **15-second run
review** (felt strength 1–5 + RPE 1–10, both starting empty, Save schema-gated) with an optional details
layer, a pain block, challenges, a note and a skipped-session path; and a **strength session log/review**
built from templates A/B/C (per-set confirm, skip with reason, per-exercise effort answers), an
after-session review, a next-morning follow-up card, and a small per-exercise weight/reps progress chart.
Pending reviews are derived from the plan with a 7-day window and a `late` label, and surfaced as Home
"Review: `<session title>`" cards with a badge. **No network, no AI, no new dependency, no new route or
nav entry, no `packages/**` change.**

Delivered in `apps/web` only (`apps/web/src/reviews/**` + `routes/{HomePage.tsx,ReviewsPage.tsx}` +
`reviews/translation.ts`); `packages/shared/**`, `packages/storage/**`, `apps/api`, `db/`, `templates/`,
`scripts/`, `apps/web/package.json`, the root manifest and `pnpm-lock.yaml` are **unchanged** (measured
at the regression: range diff empty).

Phase record: branch `phase-07-reviews`, HEAD **`aa7a82e`** (`phase-07: cross-phase guard re-pins
[gate]` — the QA re-pin diff + the regression report). Feature commits `c8beae6` F01 · `c88d96f` F02 ·
`2ed6803` F03 · `d3cc381` F04; range `689cb74..d3cc381` = **121 files, +31 057 / −23**. **4/4 feature
gates ACCEPT at rework loop 0** (the phase's single budgeted rework is unspent); **QA full Phase 01–07
regression PASS WITH NOTES — 0 product defects, 1 minor QA-owned guard-debt defect closed in the pass**.
Decisions **DR-83 … DR-94** (`DR-94` = this phase gate); plan `plan.md`; state `state.md`
(**`awaiting_owner`**); regression `phase-regression-report.md`; time log `time-log.md`.

## Features Accepted

| Feature | Gate | Evidence |
|---|---|---|
| F01 — review data seam, draft records, pending derivation, Home pending card + badge | **ACCEPT** (rework loop 0) — `features/F01-review-data-seam-gate.md`, **DR-90** | QA **PASS**, 0 blocker / 0 major / 0 minor, **AC-F01-1 … AC-F01-8 PASS**; F01 suite **49/49 ×2** (cap 50), guards **16/16 ×2** (2 files); `vitest --project apps/web src/reviews src/routes` 10 files / 151 tests; `tests/f03/routes` + `tests/f04/*` + `tests/f06/component` 165/165; root `pnpm test` **96 / 2453** ×2, typecheck **8** `Done`, lint/format/build 0 (precache 8 / 910.01 KiB). DR-89 executed as authorized (zod importer set 3 → 4 exact paths, `deepStrictEqual` kept). QA notes N-1/N-2 → `B-07-05`/`B-07-06`, N-3 → `B-07-07`; no rework. |
| F02 — 7B run review flow on `/reviews` (quick + details + pain + skipped + draft/edit) | **ACCEPT** (rework loop 0) — `features/F02-run-review-gate.md`, **DR-91** | QA **PASS**, 0 blocker / 0 major / 0 minor, **AC-F02-1 … AC-F02-12 PASS**; **48** Vitest ×2 (cap 50) + **1** guard file / 12 assertions; ≤ 6-tap path with the count pinned; two developer-handover failures were QA-owned (AC-F02-5 id-vs-label comparison, fake-store `saveDraft` not upserting) and fixed by QA without weakening an assertion; root `pnpm test` **103 / 2532** ×2, typecheck 8 `Done`, build 0 (937.39 KiB). `B-07-07` re-bound to F04; no rework. |
| F03 — 7C strength session logging (templates A/B/C, sets, skip, per-exercise answers) | **ACCEPT** (rework loop 0) — `features/F03-strength-logging-gate.md`, **DR-92** | QA **PASS WITH NOTES**, 0 blocker / 0 major / **1 minor `D-07-F03-1`** (stale `/reviews` intro copy), **AC-F03-1 … AC-F03-11 PASS**; **49** Vitest ×2 (cap 50), **1** guard file / 16 assertions; interaction count **27 ≤ 40** pinned; one DR-88 pre-authorized additive pin; root `pnpm test` **107 / 2580** ×2, build 0 (956.11 KiB). `D-07-F03-1` ruled **fix at F04, bound** (`B-07-10`), weak pin → `B-07-11`. |
| F04 — 7C after-session review, next-morning follow-up, previous values + progress chart | **ACCEPT** (rework loop 0) — `features/F04-strength-review-followup-gate.md`, **DR-93** | QA **PASS WITH NOTES**, 0 blocker / 0 major / 0 minor, **0 production defects**, **AC-F04-1 … AC-F04-9 all PASS**; **38** Vitest ×2 (cap 50), **18** guard assertions; phase-07 runner **31 files / 184 tests**; one QA-owned harness defect fixed (`f04-dom.tsx` missing `expect` import) with no assertion weakened; bound **`B-07-10`** and **`B-07-11` CLOSED**; root `pnpm test` **112 / 2607** ×2, typecheck 8 `Done`, build 0 (973.39 KiB). **`B-07-07` → backlog, owner Phase 9** (`DR-93` A). |

Feature gate totals: **4/4 ACCEPT**, **0 blocker / 0 major**, **0 rework loops consumed** (1 budgeted,
unspent). No acceptance criterion, threshold, tolerance, guardrail or test was weakened, skipped or
deleted anywhere in the phase; no timeout was raised and no test retried to green. Every feature's test
counts sit under the QA caps (≤ 50 Vitest / ≤ 15 guard files; actual 49 / 48 / 49 / 38 tests, 5 guard
files total).

## Regression (QA, verdict PASS WITH NOTES — `phase-regression-report.md`)

One permitted guard re-pin pass, one full Phase 01–07 regression, **one fresh clone outside the
repository** (`git clone --no-hardlinks`, `git status --porcelain` **0 lines** before the first command,
at `d3cc381`), measured both pristine and with the QA-only re-pin diff applied.

- **Guard re-pin pass: 5 `tests/**` files, +30 / −6**, exact and additive/stricter, nothing deleted,
  skipped, focused, `todo`-ed or lowered: `tests/f03/source-guards.test.mjs` (`zodAllowlist` 3 → 4 paths,
  `+ apps/web/src/reviews/draft.ts`, `deepStrictEqual` kept — `B-07-14`), `tests/f06/node-env-invariance.test.mjs`
  (`EXPECTED_CASES` 10 → 15), `tests/phase-05/f01|f02|f03…source-scan.test.mjs` (adapter-name allowlist
  + `@coach/storage` importer set 3 → 6 paths). No production, config, script or PM file touched.
- **Pristine HEAD @ `d3cc381` was red: 8 failing subtests in 5 files** (1250 / 1258). Only 1 was recorded
  by F04 QA; the sweep found 4 unrecorded files / 7 subtests → **`D-07-R-01` (minor, QA test assets), closed
  in the pass**. All were stale QA pins caused by legitimate Phase 07 additions; **no AC implicated**.
- **Post-re-pin: 1258 `node --test` assertions, zero `not ok`**; the committed state `aa7a82e` is exactly
  the state the regression measured green.

| Command / layer | Result |
|---|---|
| `pnpm install --frozen-lockfile` · `pnpm lint` · `pnpm format:check` · `pnpm test:e2e` | 0 each (working tree and clone) |
| `pnpm typecheck` | 0 — **8** `Done` (`packages/{agent,coach-engine,fitness,planner,shared,storage}`, `apps/api`, `apps/web`) |
| `pnpm test` (`env -u NODE_ENV`, `development`, `test`, `production`) | **112 files / 2607 tests** in **all four** `NODE_ENV` values |
| `pnpm build` | 0 — worker **362.21 kB**, CSS **9.14 kB** │ gzip 2.71, main **624.70 kB** │ gzip 194.20 (Vite >500 kB advisory), precache 8 / **973.39 KiB**; identical hashes in working tree and clone (`B-07-09`) |
| `tests/f01…f07` node guards | **78 / 38 / 76 / 122 / 89 / 56 / 56 = 515**, zero `not ok` |
| `tests/phase-02…07` node guards | 269 / 207 / 148 / 57 / 62 = 743, zero `not ok` |
| Guard total | **1258**, zero `not ok` |
| Isolated runners | phase-02 **47 / 2372**, phase-03 **44 / 742**, phase-04 **48 / 1100**, phase-05 **29 / 553**, phase-06 **27 / 142**, phase-07 **31 / 184** |

Regression notes: one combined `tests/phase-03` node-guard invocation hit the shell timeout and was
re-run clean (207/207, 10.7 s) — an environment timeout, not a defect. No mutation testing was run.

## Phase 7 acceptance criteria (16/16 PASS — `phase-regression-report.md` §4)

7B and 7C are **verified**; **7D** (derived signals, rules R15-R22, readiness, strength adjustments —
Phase 8) and **7E** (dashboard/Trends/pain map/Advice/weekly review — Phase 9) are **absent** by decision,
not by omission (`grep` for `readiness`/`trends`/`advice`/pain map/weekly review in `apps/web/src` → 0
hits), and there is **no AI, no network, no Strava, no new dependency**.

| # | Criterion (spec) | Result |
|---|---|---|
| 1 | 7B quick run review: ≤ 6 taps, both fields empty at start, Save disabled/enabled, boundaries | PASS — "saves in 5 taps total … <= 6"; five felt faces + ten RPE buttons unselected, Save disabled; RPE 1/10, felt 1/5 |
| 2 | 7B details layer: completion + reason, leg soreness 0–3, tank, sleep 1–5, challenges cap 4, note 200/sanitized | PASS — fifth challenge refused and announced; note "accepts 200 characters, refuses or truncates the 201st, and never renders markup" |
| 3 | 7B pain block: none/niggle/pain, area + side + severity + effect, max 3, incomplete blocks Save, derived `painLevel` | PASS — Save stays disabled until one entry is complete, then `painLevel` is derived; a fourth entry is refused |
| 4 | 7B skipped session: reason only, `feltStrength`/`rpe` null, quick fields hidden, optional pain | PASS — felt faces and RPE row removed; saves with `completionReason` only; nothing written until a reason is chosen |
| 5 | Draft, restore and later edit: one row per target, sanitation, malformed row fail-closed; edit keeps `id`/`createdAt`, advances `updatedAt`, recomputes `lateByHours` | PASS |
| 6 | Pending review derivation, Home card, badge, late label, 7-day window | PASS — Jakarta/UTC/Kathmandu, DST edges, leap day, invalid → `RangeError`; exact 12 h and 7-day boundaries; late text not colour-only |
| 7 | Strength templates, sets, prefill, skip (A/B/C per Appendix D, five skip reasons, un-skip) | PASS — A 5 / B 6 / C 5 exercises; empty-weight confirm blocked; prefill last-review-first else template with empty weight |
| 8 | Effort block: disabled with a visible reason until a set is done; `repsInReserve` 0–4, `extraSetsPossible` 0–3, `form`/`difficulty`, optional joint discomfort; three-exercise interaction count | PASS — "completes three exercises with 27 interactions" (≤ 40) |
| 9 | Strength draft/edit/late/save | PASS — edit keeps `id`/`createdAt`, advances `updatedAt`, stores `lateByHours 25`; rejected save keeps draft, logs nothing, calls no network |
| 10 | After-session review: scales 1–5 / 1–10, energy, 12 challenge chips cap 4, shared pain block, note; schema-valid `StrengthReview` with derivation, `lateByHours`, injected `reviewedAt`, draft deleted | PASS |
| 11 | Next-morning follow-up: eligibility matrix (0 h / next local day / 71 h 59 m / 72 h / existing / tombstoned), card save/dismiss/nothing, on Home + `/reviews` | PASS — "not due on the same local day, is due from the next local day, and stops at exactly 72 h"; dismiss writes nothing |
| 12 | History + progress chart: last two attempts per exercise, "no history yet"; 0/1/3 sessions ascending, weight **and** reps named in text, accessible summary; malformed history safe; inline SVG | PASS — "plots three sessions ascending by date regardless of input order, with both series named"; hand-written inline `<svg>`, no chart library |
| 13 | **375 px, 44 px targets, keyboard operability, no colour-only meaning** | PASS — every tappable control ≥ 44 px (`min-h-11`, 16 occurrences), no fixed width > 320 px, every control focusable and every field labelled, state announced with ARIA + words; colour use is neutral slate plus `text-amber-700` on `role="alert"` text (meaning carried by text) |
| 14 | Translation single source (one chrome file, every option label from `REVIEW_TRANSLATION_EN`, no duplicated enum label, `formatReviewUi`) | PASS — `console.` count **0** in `apps/web/src` |
| 15 | **No network, no AI, no new dependency, no route/nav change; 7D and 7E out** | PASS — no `fetch`/`XMLHttpRequest`/`WebSocket`/`sendBeacon`, no HTML sink, no dynamic code, no `Date.now`/`Math.random`/browser storage in the review modules; `apps/web/package.json` unchanged; route tree `['/','/plan','/reviews','/settings','*']` and 4 nav entries byte-identical; range diff empty for `packages/**`, `apps/api`, `db/`, `templates/`, `scripts/`, root lockfile/manifest |
| 16 | AC-F04-9 / `B-07-10`+`B-07-11`: `/reviews` drops `strengthPending`, no "later phase" claim, positive `href` pins for both routes | PASS — `/reviews` keeps one `h1`, the intro and the pending list; `?review=` / `?strength=` links asserted positively |

**375 px / 44 px / keyboard / no colour-only / offline — how each is held (DR-85, `B-07-02`)**:
verification is Vitest + **jsdom**, so tap/44 px/offline claims are asserted **structurally** (DOM +
class/aria pins) and the spec's "15 s / 60 s scripted time" is carried as interaction counts (≤ 6 taps,
27 interactions). **Offline**: both review screens are part of the precached app shell (8 entries, no
`/api/` URL cached) and the review modules make **no** network call, so nothing on these screens depends
on a connection; a real offline reload with an open draft is Phase 9 work. A real pointer/visual pass and
real-browser e2e stay **Phase 9** (`B-06-11`, extended with these two screens).

## Backlog at this gate

**Closed (7):** **`B-07-15`** (the QA re-pin diff + regression report — committed at `aa7a82e`, the state
the regression measured green; it was the one item blocking the gate), **`B-07-14`** (stale
`tests/f03/source-guards.test.mjs` zod allowlist → 23/23, zero `not ok`), **`B-07-09`** (bundle/precache
baseline recorded for Phase 07: 973.39 KiB and reproduced identically in the fresh clone), and the clone
halves of **`B-07-04`** / **`B-07-08`** / **`B-07-12`** / **`B-07-13`** (F01–F04 commits present at
HEAD, suites and guards green in the fresh clone). `B-07-10` / `B-07-11` re-verified CLOSED. Defect
**`D-07-R-01`** (minor, QA test assets) closed in the pass.

**Open, non-blocking (6):** **`B-07-01`** (pending window anchored on session local noon — owner
**Phase 9/10**), **`B-07-02`** (**Phase 9** real-browser e2e for both screens, joins `B-06-11`),
**`B-07-03`** (strength weights start empty — Phase 11 / owner), **`B-07-05`** (`late` label vs stored
2-dp `lateByHours`, < 18 ms window), **`B-07-06`** (two-pass `Intl` at a local-midnight DST switch,
no test zone affected, Phase 9/10), **`B-07-07`** (**Phase 9** — `HomePage.tsx:78` still builds the
browser review services in the render body; accepted as-is at F04, no AC fails, no user-visible defect;
the Phase 9 card must name `HomePage.tsx`). Carried Phase 01–06 items stay open; **no earlier item
reopens**.

## Owner Review Checklist

- [ ] branch reviewed (`phase-07-reviews` @ `aa7a82e`; four feature commits + the guard re-pin commit)
- [ ] reports reviewed (`phase-gate.md`, this report, `phase-regression-report.md`, `plan.md`,
      `state.md`, the four feature gates, `backlog.md`, `decisions.md` **DR-83 … DR-94**)
- [ ] **`OA-10`** answered — accept or override the recorded Phase 07 defaults (`DR-83 … DR-93`,
      `docs/reports/owner-actions.md` §"Phase 07 owner review"; recommended default: **accept as
      recorded**), in particular the **DR-87 noon anchor**, the **DR-85 jsdom-instead-of-Playwright**
      reading of §7B/§7C, and **`B-07-07` → Phase 9** (`DR-93` A)
- [ ] six open non-blocking items acknowledged (`B-07-01`, `B-07-02`, `B-07-03`, `B-07-05`, `B-07-06`,
      `B-07-07`) and the **time-log result** acknowledged (§Time below)
- [ ] approve (only the **owner** writes `docs/reports/phase-07/OWNER_APPROVED.md`,
      `Authorized next phase: 08`) or reject with notes in `docs/reports/owner-feedback.md`

## Time

- Target: **4 h active** (the 8 h planning cap was shared with Phase 06, `TIMELINE.md`).
- **Measured wall span: `2026-12-22 17:42:45` → `2026-12-23 12:06:32` (+07:00) = 18 h 23 min 47 s**
  (phase start → this closeout), from `time-log.md` plus the orchestrator's commit time
  (`aa7a82e` = `2026-12-23 12:05:51 +07:00`) and the regression report's mtime (`12:05:20`). The
  **logged** span (first row → last logged row) is `17:42:45` → `2026-12-23 11:19:59` = **17 h 37 min 14 s**.
- **The 4 h active target is not certifiable and the wall span is not active time.** The log includes an
  unattended **overnight gap** (F02 dev row `~18:40` → next morning `10:31`), so wall clock overstates
  active work by an unknown amount; the phase-end tail (QA guard re-pin pass, full regression, fresh
  clone, PM closeout) has **no logged row at all** and is measured only by file/commit timestamps.
  **No smaller active figure is claimed** (standing rule: report what is measured, never infer).
- **Active minutes were recorded on 0 of the 13 pre-closeout rows** (the log has 16 rows including the
  three added at closeout): every PM row carries "not tool-reported" and no end stamp, and the dev/QA
  rows carry `—`. The Phase 05/06 standing rule "log active minutes per checkpoint" is **not honoured**;
  the phase-end rows were added at closeout, not at the time of work. **Log defects to fix next phase
  (`B-07-16`):** two overlapping/duplicate F03 dev+QA rows, five approximate `~` start times, and no end
  stamps on the PM rows. No check, test or command was skipped because of time, and no overrun is hidden.

**No `docs/reports/phase-07/OWNER_APPROVED.md` exists** (PM never creates it), nothing is merged into
`integration` or `main`, no tag exists (`m1-ready` is only eligible after the Phase 11 owner approval),
no deploy or secret command was run, and PM made no code, test, config or git write in this phase.
