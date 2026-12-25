# Phase 11 Report — demo-data generator and M1 hardening (final M1 phase)

## Summary

Phase 11 closes M1: one deterministic seeded demo-data generator, a clearly labelled "Load demo
data" button, and the QA-led M1 acceptance evidence (rules R01–R22, charts, accept/reject/undo,
export/import, 2-year render budget, no-network proof, AI-readiness checklist, one fresh clone +
full Phase 01–11 regression). Branch `phase-11-m1-hardening` from `integration` after the Phase 10
owner approval; phase-end HEAD **`04bb5b0`** (carries the two regression fixes and these reports).

- **4/4 features ACCEPT at rework loop 0** (rework budget unspent), **0 open defects**.
- **Regression PASS** after the two fixes, **0 production-behaviour defects**
  (`docs/reports/phase-11/phase-regression-report.md`).
- **State `awaiting_owner`**, owner gate **REQUIRED** (`OA-15`) — **no `OWNER_APPROVED.md`, no
  merge, no tag**; `m1-ready` is written only after the owner approves.
- M1 summary for the owner: **`docs/reports/m1-report.md`**.

## Features Accepted

| Id | Feature | Lane | ACs | Gate |
|---|---|---|---|---|
| F01 | Deterministic demo-data generator `packages/shared/src/demo/**` | dev + QA | `AC-F01-1…11` PASS | ACCEPT loop 0 (DR-135) |
| F02 | "Load demo data" button `apps/web/src/demoData/**` + `/settings` section | dev + QA | `AC-F02-1…11` PASS | ACCEPT loop 0 (DR-136) |
| F03 | M1 acceptance A — R01–R22, charts, accept/reject/undo, no network | QA-led | `AC-F03-1…8` PASS | ACCEPT loop 0 (DR-137) |
| F04 | M1 acceptance B — export/import, 2-year budget, AI-readiness, clean-room | QA-led | `AC-F04-1…8` PASS | ACCEPT loop 0 (DR-138) |

Delivered: generator (12-week `20/62/36/22/36/36/12/12`, 104-week `204/623/312/206/312/312/104/104`,
1,815,134 B; barrel surface 103 → 107); loader + button (228 writes through `services.adapter`,
two-step confirm, ships in production without a `DEV` gate, 8 additive `settings.demoData*` keys);
QA suites `tests/phase-11/f01…f04-*/**` (19 Vitest files / 161 tests). No manifest, tsconfig,
lockfile, schema, config, rule or threshold change; no AI, no network, no new dependency.

## Regression (QA, verdict PASS — `phase-regression-report.md`)

One fresh clone **outside** the repository at **`bfe3e31`** (`git status --porcelain` 0 lines before
and after), full Phase 01–11 regression; the two fixes were re-verified in the working tree and are
committed at HEAD `04bb5b0`.

- Root: install 0 · lint 0 · **typecheck 8 `Done`** · **`pnpm test` 177 files / 3080 tests under
  `NODE_ENV` unset, `development`, `test` and `production`** · format 0 · build 0 (394 modules;
  JS 981.38 kB, CSS 12.01 kB, precache **8 entries / 1325.06 KiB** — record only) · `test:e2e` 0 ·
  `wrangler deploy --dry-run` 0.
- Node guards: **1499 / 1499 assertions, 122 files, 16 families, zero `not ok`**.
- Isolated runners: phase-02 **2376** · phase-03 **742** · phase-04 **1102** · phase-05 **553** ·
  phase-06 **142** · phase-07 **184** · phase-08 **164** · phase-09 **190** · phase-10 **91** ·
  phase-11 **161** (F01 49, F02 33, F03 50, F04 29).
- **0 production-behaviour defects.** Two findings, both closed: **`D-11-R-01`** (developer: the
  generator narrows on `'error' in result` so the Phase 04 out-of-tree CommonJS probes compile;
  both specs 24/24, phase-04 runner 1102/1102) and **`D-11-R-02`** (QA-only exact/stricter re-pin
  of the phase-05 Settings banner pins for the new `<h2>` and the shipped button; phase-05 node
  **148/148 exit 0**).
- **Perf proxy (not a device claim):** 104-week medians in jsdom — Trends **228.6 ms** isolated /
  269.0–294.8 parallel, Home **120.2**, Plan **145.6**, Advice **94.6** — all ≤ 1000; headroom
  ≤ 250 met except Trends under parallel load → PASS band, recorded, **`OA-14`** opened.
- Out of scope by decision: Playwright / real-browser e2e (`B-09-05`), real-device perf (`OA-14`),
  mutation testing, TZ matrix, deploy, secrets.

## Phase 11 acceptance criteria

`AC-F01-1…11`, `AC-F02-1…11`, `AC-F03-1…8` and `AC-F04-1…8` — **all PASS** (evidence table in
`phase-regression-report.md` §3): deterministic generator and scenarios; labelled, removable demo
load; R01–R22 all fire on the demo data and stay silent in the negative matrices; every chart and
7E display equal to its model; Accept/Reject/Undo with the R22 guardrail refusal; export/import
229 records deep-equal with corrupt inputs rejected; 2-year render within budget; no network;
AI-readiness items 1–4; clean-room regression.

## Backlog at this gate

**Closed:** `B-11-01` (F01 commit `58e38e6`), `B-11-03` (F02 commit `703836c`), `B-11-05` (F03
commit `4b06d6a`), `B-11-06` (F04 commit + the DR-135 C / DR-136 B re-pins, `bfe3e31`), `B-11-02` /
`B-11-04` (re-pins applied and audited in the clone — `tests/phase-02` 271/271, `tests/phase-08`
60/60, `tests/f06` 56/56), **`B-11-08`** (the phase-end pass: clone, regression, `m1-report.md`,
these reports, state `awaiting_owner`), `B-11-09` (phase-end fix commit at `04bb5b0`), `B-09-02`
(perf proxy evidence + `OA-14`).

**Open, non-blocking:** **`B-11-07`** (a future AI-source card routes proposals through
`proposeAdjustment`), **`B-09-05`** (Playwright milestone — owner decision; sole owner of
`B-09-03`, `B-06-11`, `B-07-02`), `B-09-09` (planner `exports` gap), `B-09-13` (`SettingsPage`
timing flake — did not recur in the clone), `B-08-14` (README stale), `B-07-03` Settings "current
weights" UI half, `B-03-05`, `B-03-06`, `B-02-22`, `B-01-10` and every earlier carried item.

## Owner Review Checklist (`OA-15`)

1. Read `docs/reports/m1-report.md` (M1 definition of done, phases 1–11, R01–R22, charts, accept /
   reject / undo, export / import, perf, no-network, AI-readiness, open items).
2. Read `docs/reports/phase-11/phase-gate.md` and `phase-regression-report.md`.
3. Accept or override **DR-129 … DR-139** (scope and cards, generator and button defaults,
   measurement rules, the four feature gates, the two regression-finding rulings, this gate).
4. Decide **`B-09-05`** (Playwright / real-browser e2e milestone) — not part of M1 as it stands.
5. Optionally report **`OA-13`** (manual `.ics` import into Google/Apple Calendar — still
   unreported) and **`OA-14`** (2-year Trends render on a real mid-range phone).
6. Approve → write `docs/reports/phase-11/OWNER_APPROVED.md`; the orchestrator then merges
   `phase-11-m1-hardening` into `integration` and writes the **`m1-ready`** tag. Reject /
   request changes → notes in `docs/reports/owner-feedback.md`.

## Time

Wall span `2026-12-24T16:33:05+07:00` → closeout `2026-12-26T01:16:42+07:00` = **32 h 43 min
37 s**, which includes unattended overnight gaps — logged rows span `16:33:05` → `2026-12-25T11:42:43`
= 19 h 9 min 38 s and the QA phase-end regression pass has **no row of its own** (13 h 33 min 59 s
gap before the closeout row). Durations are exact ISO only for the PM plan (6 min 41 s); the other
rows are wall spans, several with `~` estimate starts. **Active time is not certifiable — no
smaller figure is claimed.** Detail in `docs/reports/phase-11/time-log.md`.
