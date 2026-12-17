# Phase 02 Gate

- Feature gates: **all 11 ACCEPT** — F01–F07, F09, F10, F11 at rework loop **0**; **F08 at rework
  loop 1** (round 1 SEND BACK on `D-01-F08-1`, closed in rework 1 and re-verified **unedited** in
  round 2). No open defect: **0 blocker / 0 major / 0 minor** across the eleven features and the
  phase regression.
- Regression: **PASS** — QA's `docs/reports/phase-02/phase-regression-report.md`, clean clone at
  committed HEAD `1984cef072eeff01b86b13ccc9ec934a04e5bee1` (`phase-02: clone-safe F01 vite-ignore
  guard [gate]`, branch `phase-02-shared-schemas`), clone `git status --porcelain` 0 lines before
  and after every command. Root `pnpm test` **49 files / 1140 tests** ×4 `NODE_ENV`,
  `pnpm typecheck` **8** `Done`, `pnpm build` = pinned baseline, `tests/f01`…`f07` **512/512**,
  Phase 02 `node --test` **264/264 with zero `not ok`**, isolated Phase 02 Vitest **47 files /
  2371 tests** ×3 (+ production), `wrangler deploy --dry-run` 0.
- Owner gate: **REQUIRED** — status **`awaiting_owner`**. **No `OWNER_APPROVED.md` exists and PM
  never writes one.** Branch is not merged, no tag.
- Milestone tag: **not yet** — `m1-ready` is only eligible after Phase 11 owner approval.
- Next: **stop for owner review** (hard stop, `docs/workflow/WORKFLOW.md` §3-4). Phase 03 may not
  start until `docs/reports/phase-02/OWNER_APPROVED.md` exists.

## Gate Basis

Evidence: `docs/reports/phase-02/phase-regression-report.md` (QA, verdict **PASS**, 0 defects),
the eleven feature gate reports `features/F01…F11-*-gate.md`, the eleven dev and QA test
reports, and the command excerpts in `docs/reports/phase-02/phase-report.md`. Decisions in force:
**DR-14 … DR-36** (`docs/reports/decisions.md`).

### Feature gates

| Feature | Gate | Rework loop | QA verdict | Open defects |
|---|---|---|---|---|
| F01 record envelope, ULID, primitives, untrusted text (+ `zod` in `packages/shared`, guard adaptation, `B-01-01` guard, DR-22 ignores) | ACCEPT | 0 | PASS WITH NOTES | 0 (`B-01-01`, `B-02-01` closed; `B-02-02` closed here) |
| F02 unit helpers + date helpers | ACCEPT | 0 | PASS WITH NOTES | 0 (`B-02-03` closed here) |
| F03 `Goal`, `FitnessProfile` (+ `RunResult`), `UserSettings` | ACCEPT | 0 | PASS WITH NOTES | 0 (`B-02-04` closed here; `B-02-05` non-blocking → Phase 9/21) |
| F04 `Activity` (+ laps), `StrengthSession` | ACCEPT | 0 | PASS WITH NOTES | 0 open in F04 (`D-01-F04-1` pre-existing → `B-02-06`, closed in F05; `B-02-07` closed here; `B-02-08` non-blocking) |
| F05 `Template`, `Plan`, `PlannedSession` | ACCEPT | 0 | PASS WITH NOTES | 0 (`B-02-09` closed here; `B-02-10` non-blocking → Phase 4) |
| F06 `Advice`, `Adjustment`, `AgentSnapshot`, `AgentOutput` | ACCEPT | 0 | PASS WITH NOTES | 0 (`B-02-11` closed here; `B-02-12` non-blocking → Phase 8) |
| F07 review enums + English translation | ACCEPT | 0 | PASS WITH NOTES | 0 (`B-02-13` closed here; `B-02-14` closed in F08) |
| F08 `REVIEW_CONFIG`, `derivePainLevel`, `computeLateByHours`, `isLateReview` | **ACCEPT** | **1** | round 1 SEND BACK (`D-01-F08-1`) → round 2 **PASS WITH NOTES** | 0 (`D-01-F08-1` closed; `B-02-15` closed here) |
| F09 review schemas | ACCEPT | 0 | PASS WITH NOTES | 0 open in F09 (`D-01-F09-1` pre-existing → `B-02-17`, closed in F10; `B-02-16` closed here) |
| F10 `packages/storage`: `StorageAdapter`, `CollectionName`, `mergeRecords` | ACCEPT | 0 | PASS WITH NOTES | 0 (`B-02-17` closed at that gate; `B-02-19` closed here; `B-02-18` non-blocking → Phase 5/13) |
| F11 `README.md` Phase 2 refresh | ACCEPT | 0 | PASS WITH NOTES | 0 open in F11 (`D-01-F11-1` pre-existing QA guard → `B-02-20`, fixed in `1984cef`; `B-02-21` closed here; `B-02-22` non-blocking) |

### Full regression evidence (fresh clone at `1984cef`)

| Check | Result | Excerpt |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS (0) | `Packages: +588` … `Done in 4.3s`; `Lockfile is up to date`; only `Ignored build scripts: esbuild, workerd.` |
| `pnpm lint` | PASS (0) | `> eslint .` — no findings |
| `pnpm typecheck` | PASS (0) | `Scope: 8 of 9 workspace projects`; **8** `Done` lines (`B-01-01` standing check) |
| `pnpm test` ×4 `NODE_ENV` | PASS (0) each | `Test Files 49 passed (49)` / `Tests 1140 passed (1140)` with `NODE_ENV` unset, `development`, `test`, `production` |
| `pnpm format:check` | PASS (0) | `All matched files use Prettier code style!` |
| `pnpm build` | PASS (0) | `dist/index.html 0.57 kB`, `CSS 7.22 kB`, `JS 348.14 kB │ gzip 108.18 kB`, `PWA v2.0.0`, `precache 7 entries (347.71 KiB)` — the pinned baseline |
| `pnpm test:e2e` | PASS (0) | one line: `test:e2e placeholder: … arrives in Phase 9 … No tests were run and no results are reported.` |
| `wrangler deploy --dry-run` | PASS (0) | `⛅️ wrangler 4.173.1` / `Total Upload: 63.35 KiB / gzip: 16.08 KiB` / `env.DB (coach-app-db)  D1 Database` / `--dry-run: exiting now.` (no deploy) |
| `tests/f01` | **76/76** | `# tests 76 # pass 76 # fail 0`; `not ok`: 0 |
| `tests/f02` | 38/38 | `# tests 38 # pass 38 # fail 0`; `not ok`: 0 |
| `tests/f03` | 76/76 | `not ok`: 0 |
| `tests/f04` | **121/121** | `not ok`: 0 |
| `tests/f05` | 89/89 | `not ok`: 0 |
| `tests/f06` | 56/56 | `not ok`: 0 |
| `tests/f07` | 56/56 | `not ok`: 0 |
| **Phase 01 suites total** | **512/512** | 76 + 38 + 76 + 121 + 89 + 56 + 56; zero failed/skipped; zero `not ok` lines (DR-33 C) |
| `node --test tests/phase-02/f*/*.test.mjs` ×3 | **264/264** | 15 files; every run `# tests 264 # pass 264 # fail 0 # skipped 0 # todo 0`; `not ok` lines: **0**; `f01-vite-ignore-config` **14/14** in a clone without `apps/web/.vite`; `f02-source-scan` **14/14**; F11 suite **19/19** |
| Phase 02 Vitest runner (isolated) ×3 (+ `NODE_ENV=production`) | **47 files / 2371 tests** | `Test Files 47 passed (47)` / `Tests 2371 passed (2371)` each run; per-suite `206 / 312 / 401 / 339 / 326 / 132 / 165 / 114 / 296 / 80` |
| `pnpm exec vitest run packages/shared/src` · `packages/storage/src` | PASS (0) | `26 files / 889 tests` · `4 files / 51 tests` |
| F02 host-`TZ` matrix ×4 | PASS (0) | `tests/f02` `38/38` ×4; F02 Vitest `312/312` ×4 (`UTC`, `America/Adak`, `Pacific/Kiritimati`, `Asia/Jakarta`) |
| Independent QA probe (spec-derived) ×4 `TZ` | PASS | `PROBE SUMMARY: pass=213 fail=0` |
| Pins at HEAD | PASS | `packages/shared/src` **51** files; barrel **103** symbols; `packages/storage/src` flat **8** files |
| Clean clone / commit hygiene | PASS | 12 commits `e1eae9e … 1984cef` (194 files, `+54782/−189`), no `.vite/`, `.openidea/` or `taste.md` path in any; no `.env`/`.dev.vars`/`dist/` tracked; tracked secret scan empty; no `.only`/`.skip`/`.todo` test anywhere |

No deploy, secret or production-credential command was run in Phase 02; the only wrangler
subcommand executed was `deploy --dry-run`. Phase 02 is pure data code — no network, no UI, no
Dexie/IndexedDB, no secret, no training data leaving the device (`git diff --stat e1eae9e^…1984cef
-- apps/ scripts/ db/ templates/` is empty).

## Open Items

### Owner confirmation required at this review (`OA-05`)

| Id | Action | Due |
|---|---|---|
| `OA-05` | Confirm or override the recorded Phase 02 contract defaults: **DR-18** field-level defaults where the build plan is silent (key-naming rule, `bGoalTimeS`, sanity bounds, `UserSettings` with no secret field, structure-only `Template` validation, `Template` treated as a file document with a slug `id`, `PlannedSession`/`PlanWeek`/`Plan` shapes, `Activity` denormalized `localDate` + embedded `laps`, the four v2 §5.4 adjustment types only, `AgentSnapshot` compact session shape, and the **required `AgentOutput.schemaVersion: 1`**); **DR-20** (`B-01-01` closed by a QA-owned guard, root `typecheck` script unchanged); **DR-22** (the three one-line root-config ignore additions for the generated Vite cache); **DR-14** (`zod ^4.6.7` in `packages/shared` only, other `packages/*` dependency-free) | at this review (recommended default: accept as recorded; non-blocking) |

No new **manual browser / 375 px / offline** check applies to Phase 02 (there is no UI in this
phase; `OA-01`, `OA-02`, `OA-03` were discharged at the Phase 01 review). `OA-04` (web hosting
target and real D1 `database_id`) stays open for Phase 12. Record the answer in
`docs/reports/owner-feedback.md`.

### Open minor / observation backlog (does not block the gate)

Six items, each already owned by a later phase's card; none waived:

`B-02-05` (`ai.provider`/`ai.model` accept `''` and control characters; `UserSettings.timezone`
without IANA validation → Phase 9 Settings UI / Phase 21 AI-provider card), `B-02-08` (plain
bounded free-text fields with no control-character stripping: `StrengthExercise.exerciseId`/
`name`, the F05 `Template`/`PlannedSession`/`Plan`/`PlannedTarget` label fields, the F06
`Adjustment.params` string values → Phase 4 `parseTemplate`, Phase 8 diff/undo UI; F09 decided
its own), `B-02-10` (`Plan.version` no upper bound; `progression.*.peakKm`/`stepKm` PM defaults →
Phase 4 planner card), `B-02-12` (duplicated module-private enum literals in the F06 modules → Phase
8 rule-engine card), `B-02-18` (`mergeRecords` instant-grammar leniency and millisecond resolution
→ Phase 5 local-adapter / Phase 13 Drive-sync cards), `B-02-22` (two 10,000-case property suites
at the Vitest 5 s default under concurrent load → mitigated by running the phase-02 runner
**isolated**, DR-35 C; a QA-owned `testTimeout` bump is a candidate later card).

Carried from Phase 01 (unchanged observations): `B-01-03` (pnpm `Ignored build scripts: esbuild,
workerd`), `B-01-05` (unmet peer from `@cloudflare/workers-utils`, DR-08), `B-01-09` (health
client does not check `content-type`), `B-01-10` (bundle 348.14 kB JS / 7.22 kB CSS, the bulk of
the 347.71 KiB precache — later size review), `B-01-13` (icon generator not committed — candidate
later card), `B-01-15` (Vitest `DEV` follows ambient `NODE_ENV` — observation + standing
four-environment gate check).

### Closed on this regression evidence (12 items)

`B-02-02` (F01), `B-02-03` (F02), `B-02-04` (F03), `B-02-07` (F04), `B-02-09` (F05), `B-02-11`
(F06), `B-02-13` (F07), `B-02-15` (F08), `B-02-16` (F09), `B-02-19` (F10) — each "feature
uncommitted at gate time", closed by the branch commits plus the fresh-clone re-check — and
`B-02-20` (`D-01-F11-1` QA-only guard fix, commit `1984cef`) and `B-02-21` (F11 commit + clone
re-check). Earlier closures stand: `B-01-01`, `B-02-01`, `B-02-06`, `B-02-14`, `B-02-17`. See
**DR-36 C**.

### Regression notes N-R-01…N-R-08

All accepted, no action (**DR-36 D**): the two count deltas (`tests/f01` 75 → 76, `tests/f04`
120 → 121) are PM-accepted stricter adaptations; the guard run grew 206 → 245 → **264**; the two
pnpm notices are the recorded non-fatal ones; the only `zod@4.6.6` is `miniflare`'s transitive
dev copy while both workspace importers resolve `4.6.7`; `test:e2e` is the honest Phase 9
placeholder and no 375 px/offline check applies; the Vitest runner was run isolated and the
`B-02-22` timeout did not reproduce; `Scope: 8 of 9` is the root package without a `typecheck`
script by contract; `.openidea/` and the `.commandcode/taste/taste.md` modification are outside
the phase, absent from every commit and from the clone.

## Owner Decision Needed to Proceed

Approve or reject Phase 02. Approval requires the owner to write
`docs/reports/phase-02/OWNER_APPROVED.md` (date, phase, `Decision: APPROVED`, owner notes,
`Authorized next phase: 03`); the orchestrator then merges `phase-02-shared-schemas` into
`integration` (no milestone tag — `m1-ready` comes only after Phase 11 owner approval) and
`/phase 3` becomes allowed. Rejection: record notes in `docs/reports/owner-feedback.md`, stay on
the branch, and PM opens a rework loop from the owner feedback.

## Notes

- PM did not write `OWNER_APPROVED.md`. The branch is neither merged nor tagged.
- Phase 02 status: **`awaiting_owner`**; `docs/reports/phase-02/state.md`,
  `docs/reports/status.md`, `docs/reports/backlog.md`, `docs/reports/owner-actions.md`,
  `memory-bank/activeContext.md` and `memory-bank/progress.md` all record "Phase 02 complete
  pending owner approval".
- Decision records in force: DR-14 (dependency amendment), DR-15 (in-house pure ULID), DR-16
  (`packages/storage` dependency-free, nine collection names), DR-17 (envelope + strict-schema
  conventions), DR-18 (PM field-level defaults), DR-19 (review constants/`REVIEW_CONFIG`/pain/late
  rules), DR-20 (`B-01-01` guard), DR-21 (`tests/phase-02/**` layout), DR-22 (three-one-line
  `.vite` ignores), DR-23 (`recordBaseFields` not in F01), DR-24 … DR-34 (per-feature QA guard
  adaptation confirmations and note rulings), DR-35 (F11 gate), DR-36 (this gate).
- No escalation was open at any point in Phase 02. No behavior-changing spec contradiction
  arose; the field-level defaults where the build plan is silent are the DR-18 contract.
- Hard stop: Phase 03 — fitness model (VDOT, paces, feasibility, Appendix C vectors) — may not
  begin until `docs/reports/phase-02/OWNER_APPROVED.md` exists.
