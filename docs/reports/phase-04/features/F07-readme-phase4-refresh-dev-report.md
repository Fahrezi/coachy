# F07 Developer Report

## Task

F07 — `README.md` Phase 4 refresh (`B-03-01`). Documentation only: bring the README up to date
with the two packages that became real since the Phase 02 refresh (`packages/fitness` in Phase 03,
`packages/planner` + `templates/` in Phase 04) inside the three permitted regions, and keep every
other section byte-identical. No code, no script, no config, no `tests/**` edit.

## Files Changed

- `README.md` — **three regions only** (`git diff --numstat -- README.md` → `30  9 README.md`, one
  file):
  1. **Opening summary paragraph** (lines 3-16): keeps the Phase 2 workspace facts (`apps/web`,
     `apps/api`, `packages/*`, `db/migrations`, the Home/Plan/Reviews/Settings routes,
     `GET /api/health`, "serves only that health route", `packages/shared` zod schemas + units/date
     helpers + review enums + English translation, `packages/storage` `StorageAdapter` +
     `mergeRecords`), then states the two new real packages (`packages/fitness` fitness model,
     `packages/planner` template engine + plan generator, the built-in `templates/` directory) and
     the **derived placeholder count**: "Two packages (`coach-engine` and `agent`) are still
     placeholders". The stale claims "the other four packages are still placeholders" and
     "no training logic ships yet" are gone; the sentence now says plainly that no UI flow, local
     database, activity import, rule engine or AI ships yet.
  2. **Workspace layout block** (`## Workspace layout`): `fitness/` and `planner/` lines describe
     the real packages; one `templates/` entry names the built-in template directory and both files;
     `coach-engine/` and `agent/` keep their placeholder wording byte-identically; every other
     layout line (apps, shared, storage, db, scripts, docs, tests) and the trailing "Root tooling
     files" paragraph are byte-identical.
  3. **"What exists / what does not exist yet" section**: heading now reads "What exists after
     Phase 4 — and what does not exist yet"; the workspace bullet states four real packages and two
     placeholder packages (no "six placeholder" claim); new **Fitness model** and **Template engine
     and plan generator** bullets describe what `packages/fitness` and `packages/planner` export; the
     training bullet now lists only what is still missing (local database/export-import, activity
     import, check-ins/review screens, rule engine + adjustments, onboarding/dashboard/future-paces
     screens, demo-data generator — Phases 5–11). Every other exists bullet (root tooling, shared,
     storage, API Worker, web shell, `pnpm test:e2e` notice, privacy/hosting incl. the no-paid and
     M1 on-device statements) and the accounts/cloud, AI and Playwright does-not-exist bullets are
     byte-identical.
- `docs/reports/phase-04/features/F07-readme-phase4-refresh-dev-report.md` — this report.

Nothing else was touched by me. The worktree also carries a pre-existing
`.commandcode/taste/taste.md` modification and an untracked `.openidea/`; both predate this feature
and are untouched (no git write of any kind was made).

## How To Run

```sh
git diff --numstat -- README.md        # 30  9  README.md (one file)
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck                        # 8 "typecheck: Done"
pnpm test                             # x4: unset / development / test / production
pnpm format:check
pnpm build
pnpm test:e2e
node --test tests/f07/*.test.mjs      # read-only, 56/56
node --test tests/phase-02/f11-readme-phase2-refresh/*.test.mjs   # 12 pass / 7 fail pre-adaptation
```

## Tests Added

- **None.** F07 is documentation-only and the card forbids developer edits under `tests/**`; the
  README contract is already pinned by the QA-owned suites (`tests/f07/**` and the Phase 02 F11
  suite). I ran both read-only as evidence.

## Commands Run

| Command | Result | Last output lines |
|---|---|---|
| `git diff --numstat -- README.md` | PASS (3 regions) | `30	9	README.md` — the diff hunks are exactly the summary paragraph, the layout block (`fitness/`, `planner/`, `templates/`) and the what-exists section |
| `pnpm install --frozen-lockfile` | PASS (0) | `Scope: all 9 workspace projects` / `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 482ms using pnpm v10.18.0` |
| `pnpm lint` | PASS (0) | `> eslint .` (no findings) |
| `pnpm typecheck` | PASS (0, **8** `Done`) | `packages/coach-engine typecheck: Done`, `packages/fitness typecheck: Done`, `packages/agent typecheck: Done`, `packages/shared typecheck: Done`, `apps/api typecheck: Done`, `packages/storage typecheck: Done`, `apps/web typecheck: Done`, `packages/planner typecheck: Done` — `grep -c "typecheck: Done"` → `8` |
| `pnpm test` (`NODE_ENV` unset) | PASS | `Test Files 64 passed (64)` / `Tests 1951 passed (1951)` |
| `NODE_ENV=development pnpm test` | PASS | `Test Files 64 passed (64)` / `Tests 1951 passed (1951)` |
| `NODE_ENV=test pnpm test` | PASS | `Test Files 64 passed (64)` / `Tests 1951 passed (1951)` |
| `NODE_ENV=production pnpm test` | PASS | `Test Files 64 passed (64)` / `Tests 1951 passed (1951)` |
| `pnpm format:check` | PASS (0) | `Checking formatting...` / `All matched files use Prettier code style!` (`*.md` is in `.prettierignore`, so the README is not reformatted) |
| `pnpm build` | PASS (pinned baseline) | `dist/index.html 0.57 kB │ gzip: 0.34 kB` / `dist/assets/index-By-q5NCC.css 7.22 kB │ gzip: 2.29 kB` / `dist/assets/index-CT6Zp-1k.js 348.14 kB │ gzip: 108.18 kB` / `precache 7 entries (347.71 KiB)` / `Done` |
| `pnpm test:e2e` | PASS (0, Phase 9 notice kept) | `test:e2e placeholder: the end-to-end suite is not implemented in Phase 1. Real browser e2e coverage (Playwright) arrives in Phase 9 (onboarding and dashboard UI). No tests were run and no results are reported.` |
| `node --test tests/f07/*.test.mjs` — **before** the edit (read-only baseline) | PASS | `# tests 56` / `# pass 56` / `# fail 0` |
| `node --test tests/f07/*.test.mjs` — **after** the edit (read-only, `tests/f07/**` untouched) | PASS | `# tests 56` / `# suites 7` / `# pass 56` / `# fail 0` |
| `node --test tests/phase-02/f11-readme-phase2-refresh/*.test.mjs` — **before** the edit | PASS | `# tests 19` / `# pass 19` / `# fail 0` |
| same suite — **after** the edit (pre-adaptation, expected) | 12 pass / 7 fail | failing: `AC-F11-1` (layout), `AC-F11-2` (summary), `AC-F11-3` (what-exists), "all F11 validators pass together", negative control 5 ("claimed-but-missing feature in the summary"), negative control 7 ("does-not-exist list that still claims schemas/units/storage contracts"), negative control 12 ("all mutated READMEs are rejected"). **Passing:** `AC-F11-4` (section order + byte-identical Phase 1 sections + 11-script inventory), `AC-F11-5` (no `.env`/secret/external URL/12th command), the Phase-1-fixture bite proof, and negative controls 1, 2, 3, 4, 6, 8, 9, 10, 11 |
| `node --test tests/phase-02/*/*.test.mjs` (whole Phase 02 node suite, context) | 258 pass / 7 fail | `# tests 265` / `# pass 258` / `# fail 7` — the only reds are the 7 F11 lines above |
| Stale-claim grep | PASS | `grep -nE "four placeholder|no training logic|Phases 3.11|placeholder stub, pure \(Phase 3\)|placeholder stub, pure \(Phase 4\)" README.md` → exit 1 (no match) |
| Script-table count | PASS | `grep -c "^\| \`pnpm" README.md` → `11` |
| README path-token scan (scratch script) | PASS | `checked 13 path tokens, missing 2`; the two "missing" are the prose globs `apps/*` and `packages/*` — all 11 literal path tokens (`templates/marathon-2day-v1.json`, `templates/marathon-2day-v1.csv`, `apps/api/wrangler.toml`, `db/migrations`, …) exist |
| Derivation check for the summary count | PASS | `grep -rln "PACKAGE_NAME" packages/*/src/index.ts` → `packages/agent/src/index.ts`, `packages/coach-engine/src/index.ts` (exactly **2** placeholder packages) |

## Assumptions

1. **Placeholder count wording.** The summary and the workspace bullet state the count as the word
   **"Two"** ("Two packages (`coach-engine` and `agent`) are still placeholders"; "four with real
   code after Phase 4 … and two still placeholder"), matching the derived tree count of 2. I kept
   the word form because the surrounding prose is English; the tree-derived fact is pinned by the
   QA adaptation, not by a literal in the README.
2. **`templates/` placement.** One `templates/` entry between the `packages/` block and `db/`, as a
   tree line naming the directory plus both built-in files (`marathon-2day-v1.json`,
   `marathon-2day-v1.csv`). I did not add a separate section — the card asks for a layout line.
3. **Heading text.** The what-exists heading changed from "after Phase 2" to "after Phase 4"; it is
   inside permitted region (c) and still says both "what exists" and "does not exist yet" (required
   by `checkWhatExists` / the last-heading rule in `checkUnchangedSections`).
4. **Wording of the two new bullets** stays at the level the code backs: VDOT from a race result,
   baseline selection/smoothing, equivalent times, six training paces, feasibility + B-goal table,
   volume/long-run readiness for `packages/fitness`; `parseTemplate` (JSON/CSV, regex pace tokens,
   named-function expressions), `generatePlan` (phases, recovery weeks, taper, +10 % rule, strength
   days, tests, the four warning codes), `rebaselinePlan`, `diffPlans` and the built-in template for
   `packages/planner`. Nothing is claimed about UI, storage adapters, import, rule engine or AI.
5. **The `templates/` layout line is an added layout line.** The current
   `checkLayout` in the pre-adaptation F11 suite counts layout lines, so it flags
   "layout block added or removed lines" until QA applies the authorized adaptation — DR-49 §C and
   the backlog `B-03-01` row already name "the four real package layout lines … **plus a
   `templates/` line**", so this addition is inside the pre-authorized scope.

## Known Gaps

- **The Phase 02 F11 suite is red until QA applies the pre-authorized adaptation (expected, not a
  defect in the README).** Measured: 12 pass / 7 fail (`265 / 258 / 7` on the whole Phase 02 node
  suite). The 7 reds are exactly the three validators the card authorizes adapting plus the tests
  that aggregate or anchor on them:
  - `checkSummary` — still requires `/(?:four|4)\b[^.]*placeholder/i` and `no training logic ships
    yet`, and still forbids the words "fitness model"/"plan generator". Authorized adaptation:
    derive the placeholder count from `packages/*/src/index.ts` still exporting `PACKAGE_NAME`
    (measured **2**: `coach-engine`, `agent`), require the summary to state it ("Two packages
    (`coach-engine` and `agent`) are still placeholders"), drop the "no training logic" requirement
    and add a positive assertion that the summary names what now exists (it names
    `packages/fitness`, `packages/planner`, their contents and `templates/`).
  - `checkLayout` — still allows only `shared/` and `storage/` to differ and asserts the baseline
    line count. Authorized adaptation: the four real package lines (`shared/`, `storage/`,
    `fitness/`, `planner/`) may differ, the `templates/` entry is a permitted addition, and the two
    remaining placeholder lines (`coach-engine/`, `agent/`) must keep their placeholder wording —
    which they do, byte-identically.
  - `checkWhatExists` — still requires the old Training-logic bullet. Authorized adaptation: the
    exists list may add the fitness and planner bullets, the does-not-exist block may drop what now
    exists, every Phase 1 exists bullet stays required (all unchanged except the workspace bullet,
    which no longer says "six placeholder"), the placeholder count stays derived, and the
    does-not-exist block stays non-empty (it has 4 bullets).
  - Negative controls 5, 7 and 12 fail only because their `mutate()` anchors
    (`no training logic ships yet.`, the old Training-logic bullet, `other four packages are still
    placeholders`) no longer exist — literals the refresh legitimately removes. The card authorizes
    re-pointing exactly those literals; the remaining 9 negative controls and every preservation
    function (`checkUnchangedSections`, `checkScriptInventory`, `checkSectionOrder`,
    `checkPackageReferences`, `checkEnvAndSafety`) are green **now** on the refreshed README.
- **AC-F07-6 / AC-F07-7** (`tests/f07` 56/56 measured, adapted F11 suite green, `tests/phase-02`
  guard run 264/264, bite proofs) are QA-side and depend on that adaptation. My side of the
  evidence is recorded above: `tests/f07` 56/56 byte-untouched before and after, and every
  preservation guard green on the new README.
- **AC-F07-1** ("only the three permitted regions changed") is evidenced by `git diff --numstat`
  plus the hunk list; QA's own diff review remains the formal check.
- **AC-F07-8** (no file outside the allowed list changed) is evidenced by `git status --short`:
  only `README.md` (mine) plus the pre-existing `.commandcode/taste/taste.md` and `.openidea/`.
- No fresh-clone re-check was run (the phase's clone re-check items are `B-04-01` / `B-04-03` /
  `B-04-07` / `B-04-10` / `B-04-17` / `B-04-18` / `B-04-19`, PM-owned and outstanding).

## Safety-Critical Code To Review

- **Privacy / no-paid statements preserved byte-identically**: the "no paid or third-party hosted
  service is used" sentence and the "**M1 stores training data only on the device**" sentence are
  untouched, and the Worker "serves only `GET /api/health`" statement is unchanged.
- **`tests/f07/readme-security` hygiene stays green** on the new prose: no `.env` instruction or
  assignment (still exactly the one negated Phase 1 prerequisite line), no secret-shaped value, no
  external URL (localhost-only URLs unchanged), no email or measured health data, no real deploy
  command (the owner-only `deploy:api` / `deploy:web` boundary and the `--dry-run` form intact).
- **The Phase 9 e2e placeholder notice** is unchanged verbatim, and the README still never claims the
  e2e suite passes.
- **Honest-scope risk**: the new bullets are the only new claims about behavior; they are limited to
  what the delivered `packages/fitness` and `packages/planner` barrels actually export. Reviewer
  should confirm no capability is overstated (no UI, storage adapter implementation, import, rule
  engine or AI is claimed).
- **Guard-integrity risk**: the F11 adaptation must pin the *new* positive facts (derived count 2,
  four real layout lines, the `templates/` line, the fitness/planner bullets) and must not lower any
  assertion; `tests/f07/**` and the fixture `f11-phase1-baseline.md` must stay byte-identical.
