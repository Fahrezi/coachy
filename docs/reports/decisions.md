# Decision Records

## DR-01: Phase 1 includes a minimal app shell

The roadmap puts onboarding in Phase 9, but the import screen (Phase 6) and review screens
(Phase 7) need something to live in. Phase 1 therefore adds routing and navigation
(Home, Plan, Reviews, Settings) and a development-only "Load demo profile" stub.

## DR-02: Review-spec Phase 7D runs after Phase 8

Phase 7D adds the rules R15-R22 and the strength adjustment types to the adjustment
pipeline (`validateAdjustment`, `applyAdjustment`), and that pipeline is built in Phase 8.
Order: 7A, 7B, 7C, then Phase 8, then 7D, then 7E (inside Phase 9).

## DR-03: Phase 7A is split

The enums, zod schemas, and `derivePainLevel` are built in Phase 2 (shared schemas). The
Dexie tables (`runReviews`, `strengthReviews`, `followUps`, `weeklyReviews`, `drafts`)
and their upgrade function are built in Phase 5 (local database).

## DR-04: Owner-gated phase workflow

The playbook fast-track relaxations are overridden by the owner's review gate. Each
roadmap phase is split into feature cards and run through PM -> developer -> QA -> PM gate.
The workflow stops after every phase. The next phase requires
`docs/reports/phase-<NN-1>/OWNER_APPROVED.md` and is triggered explicitly by the owner.

## DR-05: Command Code sub-agent runtime

The workflow runs on Command Code project sub-agents in `.commandcode/agents/`
(`pm`, `developer`, `qa`). The main session is the orchestrator and owns git writes.
Workflow instructions live in `.commandcode/skills/phase-workflow/SKILL.md` and are
triggered by `/phase <N>`.

## DR-06: Phase 1 dependency allowlist

Phase 1 may add only these dependencies (per `AGENTS.md`: no new dependency without a PM
record). Anything else needs a new record before it is installed.

| Scope | Allowed dependencies |
|---|---|
| Root (dev) | `typescript`, `eslint`, `@eslint/js`, `typescript-eslint`, `prettier`, `vitest` (`@vitest/coverage-v8` optional) |
| `apps/api` | `hono` (runtime); `wrangler`, `@cloudflare/workers-types`, `vitest` (dev) |
| `apps/web` | `react`, `react-dom`, `react-router-dom`, `zod` (runtime); `vite`, `@vitejs/plugin-react`, `typescript`, `tailwindcss`, `@tailwindcss/vite`, `vite-plugin-pwa`, `@testing-library/react`, `jsdom`, `vitest` (dev) |
| `packages/*` | none in Phase 1 |

Playwright, TanStack Query, Dexie, and any AI/LLM library are out of scope for Phase 1.
Package tooling (`pnpm` via corepack) is environment setup, not an added dependency.

Amended by **DR-09** (F03): the `apps/web` dev allowlist also includes `@types/react`,
`@types/react-dom` (type declarations for `react@19.x`) and `wrangler` (`^4.173.1`, same
range as `apps/api`, for the owner-only `deploy` script). No other additions.

Version/tree records for allowlisted packages: `hono` → DR-08; `vite-plugin-pwa` (listed
above since F01, dev-only) → **DR-11 A** (`^2.0.0`, resolved 2.0.0, Workbox 7.4.1
transitively, no direct `workbox-*` declaration).

## DR-07: Phase 1 defaults (PM choices where the spec is silent)

- `deploy:web` targets Cloudflare Pages via `wrangler pages deploy dist` with placeholder
  project name `coach-app-web` (free tier). Owner-only; agents never run deploy scripts.
  Pending owner confirmation at Phase 1 review; no code behavior depends on it.
- `apps/api/wrangler.toml` uses placeholder `database_id`
  `00000000-0000-0000-0000-000000000000`, valid for `wrangler deploy --dry-run` only. Owner
  replaces it when D1 is created (Phase 12).
- `GET /api/health` returns `{"status":"ok","service":"coach-api"}` with no timestamp, so the
  response is deterministic and carries no request or environment data.
- The dev-only "Load demo profile" stub (DR-01) writes only the marker
  `localStorage['coach.dev.demoProfileStub'] = '1'` and shows a placeholder message. It stores
  no profile, plan, or health data; the real data comes from the Phase 11 generator.
- Phase 1 `test:e2e` is a placeholder script that prints a notice and exits 0 (per playbook
  Step 1). Real e2e coverage (Playwright) arrives with the UI phases.
- 375 px and offline verification are structural tests plus a documented manual browser check
  in Phase 1, because no browser harness is installed yet.

## DR-08: Phase 1 API worker dependency versions and the vitest peer warning

`hono` is a DR-06 allowlisted dependency without a pinned major. Developer selected
`hono@^4.13.27` (resolved 4.13.27, the maintained `latest-4` line) instead of the
five-day-old `5.0.3` major. PM record: accepted for Phase 1 — the 4.x line is the mature,
documented line for Workers, and the F02 contract (exact body bytes, explicit
`content-type`, route table `['GET /api/health']`, default 404 for unmatched methods) is
verified by tests. Migrating to Hono 5 is allowed only in a later card that re-verifies
those contracts.

`@cloudflare/workers-types` is pinned to `5.20261208.1` (the version `wrangler@4.173.1`
depends on) and `wrangler` to `4.173.1`. `vitest` stays at the root F01 version
(`^3.2.7`); `apps/api` declares no separate vitest version.

Known non-fatal side effect: pnpm reports
`@cloudflare/workers-utils@0.64.0 ── ✕ unmet peer vitest@"^4.1.0 || ^5.0.0": found 3.2.7`.
PM record: accepted as an observation only (backlog `B-01-05`). No Phase 1 action — bumping
`vitest` to 4/5 would change F01 root tooling fixed by DR-06 and would require re-verifying
all F01/F02 tests, with no functional gain (`lint`, `typecheck`, `test`, `format:check`,
`wrangler deploy --dry-run`, and a local `wrangler dev` probe all pass). Re-evaluate in a
later phase if a real peer conflict or vitest feature need appears.

`pnpm install` also prints `Ignored build scripts: workerd` (same class as `B-01-03`).
No build-script approval in Phase 1; both wrangler commands work with the binary resolved
from optional dependencies.

## DR-09: `apps/web` React type packages and the `deploy:web` wrangler resolution

Raised by the F03 developer report (blocker on AC-F03-9 typecheck; `deploy:web` script
resolution gap). This record amends the DR-06 allowlist for `apps/web` **dev** dependencies
only, and nothing else. Both parts were decided before F03 was gated; F03 stays the current
feature and the rework loop stays 0 (a dependency question, not a failed QA round).

### A. `@types/react` and `@types/react-dom` allowed in `apps/web` (dev only)

Facts: `react@19.3.1` / `react-dom@19.3.1` ship no type declarations; `apps/web` typecheck
fails with 67 `error TS7016`/`TS7026` and DR-06 did not list the type packages. They are
declared *optional* peers of `@testing-library/react`, so pnpm does not install them
automatically.

Decision: add `@types/react` and `@types/react-dom` to the `apps/web` **dev** allowlist.
Nothing else is added — no other `@types/*`, no `typescript` declaration in `apps/web`
(root `tsc` resolution, unchanged since F02), no root or `packages/*` additions, no new
runtime dependency.

- License/cost: both are MIT (DefinitelyTyped). Free/open, no paid service, no account.
  They are compile-time only and erased from the bundle, so the shipped app is unchanged.
- Versions: major 19, matching `react@^19.3.1`. The developer's approved probe ranges are
  `@types/react` `^19.3.4` and `@types/react-dom` `^19.3.0`. If the registry does not serve
  those ranges, the developer uses the latest published 19.x of each and records the exact
  resolved versions and the reason in the dev report. Never a 18.x or 20.x line while
  `react` is 19.x.
- Evidence this is the only missing piece (developer probe in a throwaway copy outside the
  repo, repo untouched): with only those two devDependencies added, all 8 typechecking
  projects print `Done`, `pnpm typecheck` exits 0, and `pnpm lint`, `pnpm format:check`,
  `pnpm test` (14 files, 64 tests) and `pnpm build` still pass. No source change is
  required.
- Explicitly not approved in Phase 1: `@types/node`, `@types/react-router-dom`
  (react-router-dom 7 ships its own types), `@types/jsdom`, `@testing-library/jest-dom`,
  or any other `@types/*` package.

### B. `wrangler` declared in `apps/web` (dev only) so `deploy:web` resolves

Facts: root `deploy:web` is `pnpm --filter @coach/web deploy` and `apps/web` `deploy` is
`wrangler pages deploy dist` (both fixed by `docs/reports/phase-01/plan.md` §Root scripts);
`wrangler` is declared only in `apps/api` (DR-06/DR-08). Under pnpm's isolated
`node_modules` layout, an `apps/web` script only sees its own `node_modules/.bin`, so
`wrangler` would not resolve and `pnpm deploy:web` would fail. Workspace hoisting cannot be
assumed (pnpm's default `publicHoistPattern` covers only eslint/prettier patterns), and
adding `shamefully-hoist` / `publicHoistPattern` to root config would be a broader tooling
change for one owner-only command.

Options considered:
1. **Add `wrangler` to `apps/web` devDependencies at the same pin as `apps/api`**
   (`^4.173.1`, DR-08). Keeps both script texts exactly as the plan fixed them.
2. Re-point the scripts at `apps/api`'s wrangler
   (`pnpm --filter @coach/api exec wrangler pages deploy ../../apps/web/dist`). Changes the
   plan's fixed script text in two places, couples web deploy to the api package path, and
   breaks the root script contract F07 documents and QA checks.
3. Hoist `wrangler` at the root workspace. Widens the allowlist and root tooling for a
   command agents never run.

Decision: option 1. DR-06 amendment: add `wrangler` to the `apps/web` **dev** allowlist,
version `^4.173.1` — the same range as `apps/api`, so pnpm resolves one copy in the store
and `pnpm-lock.yaml` shows a single resolved wrangler version. This is a second declaration
of an already-approved tool, not a new tool: MIT-licensed, already allowed in Phase 1 for
`apps/api`, no paid service, no runtime dependency. `apps/web` `deploy` stays
`wrangler pages deploy dist` and root `deploy:web` stays `pnpm --filter @coach/web deploy`.

Guardrails unchanged: `deploy:web` and `deploy:api` remain owner-only and are never run by
agents; the only wrangler subcommand agents may run is `wrangler deploy --dry-run` (an
`apps/api` command, unchanged). F03 must not run any wrangler command, and
`pnpm install` must not trigger a deploy. If a later card bumps wrangler, it must bump both
packages together.

Owner note (non-blocking, DR-07 pending confirmation, OA-04): `wrangler pages deploy dist`
without `--project-name` may prompt or fail non-interactively, so the owner may need
`--project-name coach-app-web` when actually deploying. The script text is left exactly as
the plan fixed it until the owner confirms the hosting target at the Phase 1 review.

## DR-10: Colocated web source-scan scoping (dev/test-owned guards on feature boundaries)

Raised by the F04 gate (minor `D-01-F04-1`, backlog `B-01-08`). `apps/web/src/source-scan.test.ts`
is a developer-owned, feature-colocated guard that asserts tree-wide invariants over every
non-test file in `apps/web/src` (no `fetch(`/`XMLHttpRequest`/`WebSocket`/`sendBeacon`, no
`localStorage`/`sessionStorage`/`indexedDB`/`document.cookie`, no `console.`, no HTML
injection sink, no external origin, no fixed width > 320 px). It is written at one feature
and scanned tree-wide, so a later feature that deliberately introduces one of those
capabilities (F04's `fetch`-based health client; F06's dev-only `localStorage` marker)
necessarily invalidates the literal assertion. QA's `tests/**` suites have the same
point-in-time property and were handled the same way (`B-01-07` for `tests/f01`, the six
`tests/f03` scope adaptations at F04).

Rule, decided before the F04 gate closed and applying to every later feature:

1. **The card decides.** A feature card whose requirement introduces a capability covered by
   the scan must list `apps/web/src/source-scan.test.ts` in **Allowed Files**, with the exact
   exception spelled out. F04 (`apps/web/src/api/health.ts`, `fetch`) was added to the card
   post-gate; F06 (`apps/web/src/dev/LoadDemoProfileStub.tsx`, `localStorage`) was
   pre-authorized at the F04 gate. If a card does not list it, the developer **stops and
   reports** — editing the scan anyway is the process miss this record prevents.
2. **Scoping only, never weakening.** The exemption is one named file and one named pattern;
   the identical regex keeps applying to every other non-test file, and all other rules in
   the scan (and all other patterns within the exempt file) stay in force.
3. **Every exception carries a new pinning assertion** so the exception cannot drift: the
   exempt capability appears at exactly one call site in `apps/web/src`, in the named file
   only, and does only what the contract allows (F04: single `fetch(` call site, no other
   transport, endpoint literal present; F06: `localStorage.setItem` with the single key
   `coach.dev.demoProfileStub`, no `getItem`/`removeItem`/`clear`, no other key).
4. **No assertion may be deleted, skipped, focused, or given a looser tolerance.** If a
   feature needs more than a scoping exception, that is a PM escalation, not an edit.
5. QA verifies the diff (`git diff` on the scan file) at the feature's gate and reports any
   exception as a minor defect for PM triage, as it did for `D-01-F04-1`.

Reviewer note: the same class of adaptation applies to QA-owned `tests/**` guards, where PM
confirms the adaptation in writing (as at the F02 and F04 gates); QA never weakens an
assertion to make a suite green.

## DR-11: F05 dependency record (`vite-plugin-pwa` 2.x) and confirmation of the F03 test adaptations

Raised at the F05 gate. Two parts: the dependency record written down at QA's request, and the
DR-10 written confirmation for the QA-owned carryover adaptations.

### A. `vite-plugin-pwa ^2.0.0` (dev, `apps/web`) — recorded

The package itself was already in the DR-06 `apps/web` dev allowlist (no new allowlist entry).
This part records the version choice, the transitive tree, and the rules that follow, the same
way DR-08 recorded `hono`.

- **Decision:** `apps/web` devDependency `"vite-plugin-pwa": "^2.0.0"`, resolved **2.0.0**
  (registry `latest`). MIT, free, no account, no paid service. Dev-only: it generates
  `dist/sw.js`, `dist/registerSW.js` and `dist/workbox-*.js` at build time; the shipped
  runtime dependency set is unchanged (`react`, `react-dom`, `react-router-dom`, `zod`).
- **Transitive tree:** `workbox-build` / `workbox-*` **7.4.1**, `@babel/*`, `terser`, `ajv`,
  plus the deprecated `glob@11.1.0` / `node-domexception@1.0.0` notices (dev-only, never
  shipped). Lockfile audit by QA: **0** existing package versions changed; the 8 keys the diff
  appears to remove are re-added at the same version plus the `(terser@5.51.4)` peer suffix;
  the rest of the large diff is pnpm re-sorting.
- **REQ-F05-9 stays in force:** no `workbox-*` package may be declared directly in any
  `package.json` (verified: `grep -rn workbox --include=package.json` → none; `tests/f01`
  DR-06 + DR-09 allowlist guard 71/71). A future need to import a Workbox module directly is a
  new card + PM record, not a follow-on of this one.
- **Bump rule:** any later bump (`vite-plugin-pwa` 3.x or a Workbox major) must re-verify the
  F05 contracts — manifest fields and colors, the two icon entries, the 7-entry precache with
  no `/api/` URL, the `NetworkOnly` rule for `/api/`, `navigateFallback` + `/^\/api\//`
  denylist, `devOptions.enabled: false`, and no SW registration in the dev-served HTML.
  Migrating is allowed only in a card that re-verifies those.
- **Existing warnings, unchanged:** `Ignored build scripts: workerd` (`B-01-03`) and the unmet
  peer `vitest@"^4.1.0 || ^5.0.0": found 3.2.7` (`B-01-05`, now printed for both `apps/api`
  and `apps/web` because both declare `wrangler`). No Phase 1 action (DR-08).
- **Guardrails unchanged:** no wrangler command was run in F05; `deploy:web`/`deploy:api`
  remain owner-only; `apps/web` `deploy` and root `deploy:web` script texts are untouched;
  `pnpm install` must never trigger a deploy.

### B. F03 test adaptations for F05 — PM confirmation in writing (DR-10)

QA adapted three `tests/f03` assertions that the F05 artifacts legitimately invalidate. PM
confirms the adaptation as **scoping-only, no weakening** (same class as `B-01-07` and
`B-01-08`), and QA verified the diff. Summary (detail in `features/F05-web-pwa-gate.md`
§F03 test adaptations):

1. `tests/f03/build.test.mjs` `AC-F03-5`: the single injected
   `<script id="vite-plugin-pwa:register-sw" src="/registerSW.js">` is split out; every other
   script keeps the original `type="module"` + `assets/*.js` assertions. Pin: exactly one
   registration script, same-origin `src`, `dist/registerSW.js` exists.
2. `tests/f03/build.test.mjs` scope guard: now requires the five F05 PWA artifacts to
   **exist**, while the F06 strings (`Load demo profile`, `coach.dev.demoProfileStub`) stay
   forbidden and the app bundle still must not register a SW. Pin: `dist/registerSW.js` calls
   `serviceWorker.register` exactly once, same-origin `/sw.js`, `scope: '/'`, no external
   origin.
3. `tests/f03/package-contract.test.mjs` scope guard: `public/icons` and `src/pwa` must
   exist, F06 `src/dev` stays absent, F04 `src/api` pin unchanged. Pin: `public/icons` is
   exactly `['icon-192.png','icon-512.png']`; `src/pwa` may hold only `pwaConfig.ts` and
   colocated `*.test.ts(x)`.

No assertion was deleted, skipped, focused, or loosened; `tests/f03` is **75/75** (was 72/75)
with no test lost. `tests/f03/source-guards.test.mjs` needed no edit at all (the new
`apps/web/src/pwa/pwaConfig.ts` imports nothing, so its "no PWA/state-library imports" guard
stays as strict as at F03). Separately, the developer did **not** edit
`apps/web/src/source-scan.test.ts` (`git diff --stat` empty) — DR-10 rule 1 was followed
exactly: the card predicted no exception and none was needed.

## DR-12: F06 QA carryover adaptations confirmed; colocated page-contract tests are DEV-aware

Raised at the F06 gate (`D-01-F06-1`, rework 1). Two parts: the DR-10 written confirmation for
the QA-owned adaptations QA made at F06, and the rule that follows from the developer-owned
colocated page contract that the round-0 F06 card forgot to authorize.

### A. F06 QA `tests/f03` / `tests/f04` adaptations — PM confirmation in writing (DR-10)

QA adapted three point-in-time guards that F06 legitimately invalidates (`REQ-F06-1`,
`REQ-F06-2`, `REQ-F06-3`). PM confirms them as **scoping-only, no weakening** (same class as
the F02 adaptation, `B-01-07`, `B-01-08` and DR-11 B):

1. `tests/f03/package-contract.test.mjs` — "`apps/web/src/dev` must not exist" → "`src/dev` and
   `LoadDemoProfileStub.tsx` must exist", plus the directory-content scope regex
   `^LoadDemoProfileStub(?:\.test)?\.tsx$`. Pin: unexpected files under `src/dev` still fail.
2. `tests/f03/source-guards.test.mjs` — the `localStorage` ban skips **only**
   `apps/web/src/dev/LoadDemoProfileStub.tsx`. Pin: single `localStorage` call site, that file
   only, `setItem` only, exact key/value `coach.dev.demoProfileStub` = `'1'`, no bracket
   access, no `getItem`/`removeItem`/`clear`; `sessionStorage`/`indexedDB`/`document.cookie`
   still banned in every file **including** the stub.
3. `tests/f04/source-guards.test.mjs` — the same one-file exemption and the same DR-10 pin.

No assertion was deleted, skipped, focused or loosened; each adaptation added a stricter pin
(`tests/f03` 75 → **76/76**, `tests/f04` 119 → **120/120**); `tests/f05` stayed 89/89; and
`tests/f03/build.test.mjs` needed no change — the F06 strings stay forbidden in `dist`, which
is exactly `REQ-F06-3` / `AC-F06-5`. The developer's own `apps/web/src/source-scan.test.ts`
scoping was pre-authorized in the card (DR-10 rules 1-4 followed) and QA verified the diff.

### B. Colocated page-contract test (`apps/web/src/routes/pages.test.tsx`) — DEV-aware rule

`D-01-F06-1` was caused by a PM card omission: `apps/web/src/routes/pages.test.tsx` (F03)
asserts "no links, no images, no tables, no buttons" for every route page, and the F06 card
did not list it in Allowed Files even though `REQ-F06-3` legitimately puts one dev-only button
on Settings. The developer correctly stopped and reported it (Known Gaps 1) rather than
editing outside scope — the behaviour DR-10 rule 1 asks for.

Rules from F06 on:

1. **Card rule.** A feature card whose requirement makes a route page render anything the F03
   page contract forbids (button, link, image, table, extra paragraph) must list
   `apps/web/src/routes/pages.test.tsx` in **Allowed Files** with the exact, narrow exception.
   F06 round 1 authorizes it for that purpose only
   (`features/F06-web-demo-profile-stub-rework-1.md`).
2. **DEV-aware, never DEV-false-only.** The dev-only branch must stay asserted with the exact
   accessible name (Settings: exactly one button named `Load demo profile` when `DEV` is
   true); the guard must not be narrowed to the production branch, its assertion list, or a
   placeholder-element scope.
3. **Env-independent.** Vitest resolves `import.meta.env.DEV` from the **ambient shell
   `NODE_ENV` at Vite config-resolution time** (the root `test.env: { NODE_ENV: 'test' }` is
   applied after that), so a test that reads `DEV` implicitly is environment-dependent. Tests
   covering a DEV-guarded branch must stub it explicitly (`vi.stubEnv('DEV', …)` +
   `vi.unstubAllEnvs()`), which QA proved env-independent at F06.
4. **No global pin.** The root `vitest.config.ts` must not be edited to force `DEV` — that
   would delete dev-mode coverage of `REQ-F06-3`. A feature needing such a change is a PM
   escalation, not an edit.
5. **Gate check (also `B-01-15`).** From F06 on, every gate requires `pnpm test` from the repo
   root to be run with `NODE_ENV` unset **and** with `NODE_ENV=production`; a red run in
   either is a real defect, not an environment quirk.

**Addendum (F06 ACCEPT gate, rework loop 1):** the standing check is widened to the
**four-environment matrix** — `NODE_ENV` unset, `development`, `test` and `production` — since
rework 1 proved all four are meaningful (`202/202` each) and QA added
`tests/f06/node-env-invariance.test.mjs` as the machine guard for the page-contract
invariance. Rule 2 was exercised exactly as written in rework 1: the `DEV=true` Settings branch
keeps the exact accessible name `Load demo profile` (one button) and the `DEV=false` branch
keeps zero buttons, so the guard was made DEV-aware, never DEV-false-only.

## DR-13: F07 QA adaptation confirmed (DR-10); the `.env` rule for docs; real e2e starts in Phase 9

Raised at the F07 gate (QA verdict PASS WITH NOTES, 0 blocker, 0 major, 0 minor). Three
rulings; no requirement, acceptance criterion or threshold was changed.

### A. `tests/f01/scope-boundary.test.mjs` — PM confirmation in writing (DR-10)

F01 asserted "no `scripts/` directory exists yet" (`scripts/ belongs to F07`); the file's own
header names F07 as the feature that retires it. QA replaced the assertion with **positive
pinning** (verified by PM reading the file, not just the report):

- `scripts/` must exist;
- `scripts/` must contain exactly one entry — regular file `test-e2e-placeholder.mjs`
  (`assert.deepStrictEqual` on `{name, isFile}`, so any extra or nested entry fails);
- a recursive listing must contain no `*.test.*` / `*.spec.*` file (no fake e2e coverage);
- no other F01 assertion changed.

Classified **scoping-only, no weakening** (same class as the F02 adaptation, `B-01-07`,
`B-01-08`, DR-11 B, DR-12 A) — the guard is narrower than before, not looser. `tests/f01`
**71/71** in the working tree and 71/71 from the fresh clone at `a663a76`. The developer did
not edit `tests/**` (DR-10 rule 1 followed; disclosed as dev report Known Gaps 1).

### B. `.env` mentions in documentation — ruling for AC-F07-7 and later doc cards

The F07 card's AC-F07-7 forbids "`.env` references" while REQ-F07-3 requires stating that no
secrets or `.env` files are needed in Phase 1. Ruling: the AC bans `.env` **instructions,
assignments, and files**, not the required negative prerequisite sentence. A README or doc
card may therefore say that no `.env`/secrets are needed, provided that:

1. every `.env` mention is negated ("not needed", "do not commit") and appears only in the
   prerequisite/security context;
2. there is no instruction to create, read, edit or commit `.env`/`.env.*`/`.dev.vars`;
3. there is no env-var assignment sample, token placeholder or `.env.example` file;
4. QA keeps the strictness it used at F07: only negated `.env` lines are allowed, everything
   else fails.

### C. "Which later phase adds real e2e" = **Phase 9** — confirmed

The F07 card required the placeholder notice to name the later phase without fixing a number.
`COACH_APP_CLINE_PLAYBOOK.md` Step 7 (roadmap Phase 9) requires Playwright end-to-end tests and
`COACH_APP_BUILD_PLAN_V2.md` Phase 9 says "add Playwright smoke tests"; Phase 11 reuses the
demo generator inside Playwright tests. Phase 9 is therefore the first phase that installs
real browser e2e, which is what the F07 script and README say. No change; the README and the
script are updated by the Phase 9 card that installs Playwright.

## DR-14: Phase 2 dependency allowlist amendment and the `tests/f01` guard terms

Raised at Phase 2 planning. `packages/shared` cannot import `zod` without declaring it
(pnpm's isolated `node_modules`), so the DR-06 row "`packages/*` none in Phase 1" needs an
amendment, and the Phase 01 guard `tests/f01/workspace-contract.test.mjs` encodes exactly
that row (`packages/*` manifests and lockfile importers must be empty).

Decision:

1. **`zod` allowed in `packages/shared` only** — `"zod": "^4.6.7"`, the same range `apps/web`
   declares, so pnpm resolves one copy (4.6.7) in the store. MIT, free, no account, no
   paid service, no new tool: `zod` has been on the allowlist since DR-06. No other
   dependency is added to any package in Phase 2 (no `uuid`/`ulid` library — DR-15; no
   `dexie`/`@coach/shared` link in `packages/storage` — DR-16; `zod/mini` is not approved).
   `packages/agent`, `packages/coach-engine`, `packages/fitness`, `packages/planner` and
   `packages/storage` stay dependency-free in Phase 2; each package that later needs a
   dependency gets its own record.
2. **QA guard adaptation (DR-10 class, scoping-only, PM-confirmed in writing here):**
   `tests/f01/workspace-contract.test.mjs` keeps its per-importer **membership** check and
   its "no dependency outside the allowlist" rule; the `packages/*` arm becomes a per-package
   allowlist where only `packages/shared → zod` is permitted and the other five stay empty,
   in `package.json` **and** in the lockfile importer blocks. No assertion is deleted,
   skipped, focused or loosened.
3. **Placeholder-package assertions retire per package**, one feature at a time, with
   positive pinning: F01 for `packages/shared`, F10 for `packages/storage` (the other four
   keep the exact Phase 01 assertions until their own phase touches them). Retired for those
   two only: "`dependencies`/`devDependencies` are `undefined`", "`src/index.ts` is exactly
   `export const PACKAGE_NAME = '<name>';\n` and imports nothing", "`src` contains exactly
   `index.ts` and `index.test.ts`". Replacements pin: `src/index.ts` exists and contains
   only re-exports of relative modules (plus `zod` in `packages/shared`); `src/` contains
   only `.ts` files matching the layout in `docs/reports/phase-02/plan.md`; `index.test.ts`
   exists as the barrel test; no cross-package import.
4. The QA-owned new-workspace guard closing `B-01-01` (DR-20) lives in the same file.
5. The developer never edits `tests/**`; a guard that blocks the work is a stop-and-report
   (DR-10 rule 1).

## DR-15: ULID handling is in-house and pure (`packages/shared`)

`COACH_APP_BUILD_PLAN_V2.md` requires every record `id` to be a ULID but names no library,
and the packages are pure (no `Date.now()`, no unseeded randomness). Adding a `ulid`/`uuid`
package would also import its own clock/`crypto` calls into a pure package.

Decision: no dependency. `packages/shared/src/ulid.ts` implements `ulidSchema` +
`isUlid` (canonical 26-char Crockford base32, first character `0-7`) and
`createUlid(nowMs, randomBytes)` where the clock and the randomness are **parameters**; the
browser/orchestrator supplies `crypto.getRandomValues` at the call site when the first
record-writing feature arrives (Phase 5/7). Rationale: zero new dependencies, deterministic
tests, and the purity invariant stays intact. A later use of a library needs a new record.

## DR-16: `packages/storage` stays dependency-free in Phase 2

`StorageAdapter` and `mergeRecords` only need `id`, `updatedAt` and `deletedAt`, so
`packages/storage` defines its own structural `MergeableRecord`/`SyncableRecord` types and
does not declare `@coach/shared` (which would be a workspace link plus another
`tests/f01` dependency-guard change). Any `SyncableRecord` from `packages/shared` is
structurally assignable, so no cast is needed at the call sites.

Also fixed here:
- `CollectionName` is the nine collections the build plan's Phase 4 prompt names (`profile`,
  `plans`, `activities`, `laps`, `strength`, `advice`, `adjustments`, `settings`,
  `syncQueue`). The review tables (`runReviews`, `strengthReviews`, `followUps`,
  `weeklyReviews`, `drafts`) are **not** added — DR-03 puts them in Phase 5, whose card
  extends the union together with the Dexie tables.
- `mergeRecords` is pure and deterministic: union by `id` including tombstones,
  later `updatedAt` (compared as instants) wins, tie → tombstone, then `local`; output sorted
  by `id` (code-unit); inputs never mutated; an unparseable `updatedAt` throws
  `RangeError` naming the id (callers validate records with the shared zod schemas first).

## DR-17: Record envelope and strict-schema conventions (`packages/shared`)

- `RECORD_SCHEMA_VERSION = 1`; every record schema embeds `recordBaseShape` with
  `id` (ULID), `schemaVersion: z.literal(1)`, `createdAt` and `updatedAt` (UTC ISO-8601
  with a `Z` suffix) and `deletedAt` (nullable, required — `undefined` is rejected).
- Every schema is a **strict** object (`z.strictObject`) at every level: unknown keys are
  rejected (AGENTS.md: validate all external input). `deletedAt`/`undefined` hygiene and
  "optional per spec → `.optional()`" are the only variations.
- Naming: `xxxSchema` for the zod value, `type Xxx = z.infer<typeof xxxSchema>`. One
  definition per enum: `strengthTemplateSchema`/`strengthSkipReasonSchema` live in
  `domain/strength.ts` (F04), `injuryHistorySchema` in `domain/profile.ts` (F03),
  `oneToFiveSchema` in `review/enums.ts` (F07); importers reuse them and never repeat a
  literal.
- Documents that are **not** stored records carry no envelope: `Template` (slug `id`,
  `schemaVersion: 1`), `AgentSnapshot` (`snapshotVersion: 1`), `AgentOutput`
  (`schemaVersion: 1`). `PlannedSession` has a ULID `id` but no timestamps.
- `zod` full entry only (no `zod/mini`), no `any`, no `.passthrough()`.

## DR-18: PM contract defaults where the build plan is silent on field-level shapes

The phase prompt names the schemas but not every field. The PM fixed the following and
declares them revisitable: a later card (Phase 4 planner, Phase 5 storage, Phase 18 context
builder) may tighten a shape with its own card + record; nothing here changes behavior the
spec does define.

- **Key naming rule**: keys the spec prints in a JSON example keep the spec's exact spelling
  (`distance_m`, `time_s`, `raceDate`, `results[].{distance_m,time_s,date,allOut}`, template
  keys, snapshot/output keys); everything the spec never names is camelCase (`bGoalTimeS`,
  `timezone`, `units`, `defaultSessionTimes`, `ai`, `plannedDistanceM`, `targets`, …).
- **`Goal`**: `distance_m`, `time_s`, `raceDate`, optional `bGoalTimeS` (the "B goal" time the
  spec names without a key).
- **Numeric sanity bounds** everywhere (e.g. distance ≤ 200 km, time ≤ 7 days, HR 25-120 /
  60-250, age 5-120, `lateByHours` ≤ 8760). They reject nonsense; they do not judge
  plausibility.
- **`UserSettings`**: `timezone` (bounded string, IANA validity checked by `toLocalDate`),
  `units: 'metric' | 'imperial'`, `defaultSessionTimes: { quality, long, strength }` (from
  the Phase 10 prompt examples), `ai: { enabled, monthlyCallBudget, provider?, model? }`.
  **No secret field** — the API key is device-only (Phase 21). Only
  `DEFAULT_AI_MONTHLY_CALL_BUDGET = 20` is exported as a default (§5.6); no zod `.default()`.
- **`Template`** is a document (DR-17). Phase 2 validates **structure only**; pace grammar,
  `distanceKm` tokens, expression strings, fraction sums, phase cross-references and the
  256 KB file limit belong to the Phase 4 `parseTemplate` card.
- **`PlannedSession`**: `id`, `weekNo`, `day`, `date`, `slot: 'quality'|'long'|'strength'`,
  `kind`, `title` (for the "Review: <session title>" card), `plannedDistanceM`,
  `targets: [{ label, paceSecPerKm | null }]` (the spec's "target paces"),
  `strengthTemplate | null` (non-null exactly for `slot: 'strength'`), `templateSessionId |
  null`. **`PlanWeek`**: `weekNo`, `phase: 'base'|'build'|'peak'|'taper'` (the four names
  Review §6.2 uses), `startDate`, `plannedKm`, `isRecovery`, `sessions`. **`Plan`**: envelope
  + `templateId`, `version`, `inputHash`, `weeks` — no session status (derived from
  activities) and no planner warnings (returned by `generatePlan`).
- **`Activity`**: `source`, `startTime` (UTC), denormalized `localDate` (same-local-date
  matching), `distanceM`, `movingTimeS`, optional `elapsedTimeS`, `avgHr|maxHr|cadence|
  elevationGainM|rpe|note|plannedSessionId|fileSha256` nullable, `painFlag`, embedded
  `laps: ActivityLap[]` (`index`, `distanceM`, `durationS`, `avgHr | null`). The Phase 5
  `laps` collection indexes the same shape.
- **`StrengthSession`** is the logged session (`date`, `template`, `plannedSessionId`,
  `exercises[{ exerciseId, name, skipped, skipReason, sets }]`, optional `note`) and reuses
  the Review §5 `StrengthSet` shape verbatim; the post-session `StrengthReview` is F09.
- **`Advice`**: `source: 'engine'|'ai'`, `ruleId | null` (engine requires a rule id, AI
  requires `null`), `severity: 'info'|'warn'|'alert'`, `message` ≤ 400 chars, `date`,
  `plannedSessionId | null`, `activityId | null`.
- **`Adjustment`**: the four v2 §5.4 types only (`repeat_week`, `adjust_pace`, `swap_days`,
  `reduce_volume`); `params` is a flat record of ≤ 20 keys with string (≤ 200) / number /
  boolean / null values; `status: 'proposed'|'accepted'|'rejected'`; `appliedAt | null`;
  `targetWeekNo | null`; `targetSessionId | null`. Review 6.2's extra types
  (`swap_quality_for_easy`, `extend_recovery`, `strength_*`, `strength_move_earlier`) arrive
  with Phase 8 (7D, DR-02).
- **`AgentSnapshot`**: mirrors §5.3, `snapshotVersion: 1`, `confidence: 'measured' | 'stale'`,
  `feasibility: 'realistic' | 'ambitious' | 'unlikely'`, compact
  `currentWeek.sessions[{ day, date, slot, kind, plannedDistanceM, done }]` (the piece §5.3
  elides), `engine.proposedAdjustments` reuses the §5.4 proposal shape, arrays bounded
  (advice ≤ 20, proposals ≤ 10, `last4Weeks` ≤ 12).
- **`AgentOutput`**: §5.4 exactly plus a **required `schemaVersion: 1`** — the Phase 1
  prompt says every schema carries `schemaVersion` while §5.4's example omits it. Phase 21
  must include the field in the system prompt; the owner may override this at the phase
  review.
- **`WeeklyReview.topChallenge`** is restricted to the known challenge ids (§1.2 "structured
  over free text"), not an arbitrary string.
- **Helpers (F02)**: `parsePace`/`parseDuration` accept `M:SS` and `H:MM:SS` (trimmed) and
  return `null` on invalid text; `formatPace`/`formatDuration` throw `RangeError` on
  negative/non-finite input; `paceSecPerKm` rounds to the nearest second; `weeksBetween` is
  `Math.floor(days / 7)` and may be negative.

## DR-19: Review constants, `REVIEW_CONFIG`, and the derived pain / late rules

- **Constant/translation split**: `review/enums.ts` holds ids, numeric ranges, zod schemas
  and `REVIEW_ENUMS_SCHEMA_VERSION = 1` (frozen bundle `REVIEW_ENUMS`); all user-facing
  English text (labels, RPE descriptors, the §2.3 challenge tips verbatim, `tip: null` for
  `other`) lives in `review/translation.en.ts` (`REVIEW_TRANSLATION_EN`, `locale: 'en'`,
  same `schemaVersion`), typed `Record<EnumId, …>` so a missing or extra id fails the
  typecheck. English labels for ids the spec gives without text (body areas, completion
  reasons, pain character/effect/side/when, strength challenges, next-day areas) are PM
  choices, correctable in one file. A future Indonesian file adds beside it; no i18n library.
- **`REVIEW_CONFIG`** is the Review §6.3 object verbatim in `review/config.ts`, frozen, with
  no added key; `derivePainLevel` and `isLateReview` read their thresholds from it.
- **`derivePainLevel(entries)`** implements §2.2 exactly: `pain` if any entry has
  `severity >= pain.painSeverityMin`, or `character` `'sharp'`/`'burning'`, or `effect`
  `'slowed'`/`'stopped'`; else `niggle` when there is at least one entry; else `none`. It
  takes a structural `PainEntryLike` (no import of the F09 record — no cycle) and never
  throws.
- **`computeLateByHours(sessionEnd, reviewedAt)`** = hours rounded to 2 decimals, clamped at
  `0` when `reviewedAt <= sessionEnd`, no clock; **`isLateReview`** is strictly `>` 12 hours
  (exactly 12 is not late). The 7-day pending window (`lateReviewMaxDays`) is exported as
  config only; its enforcement is Phase 7B/8.
- **Review schema tension resolved**: §5 lists `feltStrength`/`rpe` as required while §2.1
  says a `skipped` review asks only `completionReason`, `pain`, `note`. F09 therefore makes
  both **nullable** with a conditional refine: non-null unless `completion === 'skipped'`.
  A skipped review saves with `feltStrength: null` and `rpe: null`.
- Further F09 rules from the spec: `completion` present and not `as_planned` requires
  `completionReason`; `painLabel` `niggle`/`pain` requires ≥ 1 pain entry; the stored
  `painLevel` must equal `derivePainLevel(pain)`; `repsInReserve`/`extraSetsPossible` require
  a completed set; `skipped: true` requires `skipReason`; challenge/area lists reject
  duplicates.

## DR-20: Backlog `B-01-01` — a QA-owned workspace guard, root script unchanged

`pnpm -r run typecheck` exits 0 and silently skips a workspace package that has no
`typecheck` script (pnpm 10.18 has no inverse of `--if-present`). The alternative fixes
(replace the root `typecheck` body with a script in `scripts/`, or a `tsc -b` project
reference build) would change the root script contract fixed by the Phase 01 plan, the
11-script README inventory (`tests/f07`) and the `scripts/` scope guard
(`tests/f01/scope-boundary.test.mjs`) — a large blast radius for a tooling nit in a phase
about schemas.

Decision: **no root script change in Phase 2.** `B-01-01` is closed by a QA-owned guard in
`tests/f01/workspace-contract.test.mjs` (added in F01): every manifest under `apps/*` and
`packages/*` must declare `scripts.typecheck === 'tsc --noEmit'`, and the root `typecheck`
script must stay exactly `pnpm -r run typecheck`. A future package without the script now
fails the suite loudly instead of being skipped quietly; the standing "8 `Done` lines" gate
check stays. The backlog entry moves to "closed" only when F01 is accepted with the guard
green.

## DR-21: Phase 2 test layout and QA runner

Phase 01 named its QA suites `tests/f01` … `tests/f07` after that phase's feature ids, so
Phase 2 (also F01…F11) would collide.

Decision: from Phase 02 on, QA acceptance suites live under `tests/phase-NN/fNN-<slug>/`
(this phase: `tests/phase-02/f01-record-envelope-and-ulid/`, …). Phase 01's `tests/f01…f07`
stay where they are and are the durable regression suites.

- Behavioural acceptance tests are TypeScript Vitest files run through a **QA-owned**
  `tests/phase-02/vitest.config.ts`: `pnpm vitest run --config tests/phase-02/vitest.config.ts`.
  The root `vitest.config.ts`, the root `test` script and the 11-script inventory are not
  touched; root `pnpm test` continues to cover `apps/*` and `packages/*` only.
- File/registry-level guards (manifests, lockfile, README, source scans) stay
  `node --test` `.mjs` files, as in Phase 01.
- QA imports the modules under test by relative path (`packages/shared/src/...`); `@coach/*`
  is not a root dependency and adding it would need its own record.
- `tests/` is linted by ESLint and formatted by Prettier (`pnpm format:check`), so QA files
  must satisfy both.

## DR-22: Generated Vite cache is ignored by git, ESLint and Prettier (root config)

At the start of Phase 02 the working tree carried a pre-existing untracked `apps/web/.vite/`
directory — the Vite dependency cache generated by QA dev-server probes in Phase 01 (9 files
under `.vite/deps/`, directory mtime long before F01). It is **generated, not source**, and no
card owns it. Because it was neither gitignored, ESLint-ignored nor Prettier-ignored, it made
`pnpm lint` fail (2711 problems, every reported file under `apps/web/.vite/deps/`) and
`pnpm format:check` fail (9 files) in the F01 working tree, and it broke the three
`tests/f01/clean-clone.test.mjs` command assertions (`copyTree` copies the working tree, so
the "clean" copy carried the cache too).

Decision: fix it **in config, permanently**, inside the Phase 02 **F01** card (the feature that
already carries the shared-toolchain work). Deleting the cache was rejected as the fix: it
leaves the repo red the next time any dev server runs, and it is an agent deleting
owner-machine files for a tooling problem.

- `.gitignore`: add the single line `.vite/` (unprefixed, so it covers `apps/web/.vite/` and
  any future nested cache).
- `eslint.config.js`: add `'**/.vite/**'` to the flat-config `ignores` array (ESLint v9 flat
  config does lint dot-directories by default — that is why the cache was reported).
- `.prettierignore`: add `.vite/` (same style as the existing `dist/`, `.wrangler/`,
  `coverage/` entries).

Constraints recorded:
- Each of the three files changes by **one added line only**. Every existing ignore entry,
  rule and script stays byte-identical (root `lint` = `eslint .`, `format:check` =
  `prettier --check .`, and the 11-script inventory are unchanged).
- `apps/web/.vite/` is **not deleted** by any agent and no file inside it is edited. Deletion
  stays an owner/orchestrator cosmetic option, never a requirement: with the three ignores in
  place both gates pass whether the cache is present or absent.
- `.openidea/` is already ignored (`.gitignore`-adjacent `.prettierignore` entry) and stays
  untouched.
- Valued side effect: once `.vite/` is gitignored, the "never `git add -A`" hazard recorded as
  `B-02-01` is retired — a feature commit can no longer sweep the cache into git.
- The developer never edits `tests/**`. QA owns the `tests/f01` side: with the config change
  the three clean-copy command assertions pass unedited; QA may additionally add `.vite` to
  `COPY_EXCLUDES` in `tests/f01/lib.mjs` so the copy mirrors a fresh clone more closely
  (scoping-only, no assertion lowered — DR-10), and must re-verify `pnpm lint` and
  `pnpm format:check` from a fresh `git clone` (where the cache never exists).
- One new QA guard pins the scope: a probe file **inside** a `.vite/` directory is ignored by
  ESLint and by Prettier, while a probe file under `packages/shared/src` is still checked — the
  ignore must not widen to dotfiles or to generated-looking names elsewhere.

## DR-23: `recordBaseFields` is not part of F01 — the card is the contract

`docs/reports/phase-02/plan.md` §"File layout in `packages/shared/src`" listed
`recordBaseFields` beside `RECORD_SCHEMA_VERSION` and `recordBaseShape` in `records.ts`, while
the F01 card (REQ-F01-2, its Interface Contract, and AC-F01-10's pinned barrel export list)
names only the first two. No other Phase 2 card (F02-F11) references `recordBaseFields`, and
the developer correctly implemented the card and flagged the gap instead of inventing a symbol.

Decision: **the card rules.** `plan.md` is corrected to drop `recordBaseFields`; `records.ts`
exports only `RECORD_SCHEMA_VERSION` and `recordBaseShape` (plus the barrel's `ULID_LENGTH`
re-export already noted at the F01 gate). No code change, no rework loop. A later feature that
wants a second envelope helper must request it in its own card with its own interface contract
and acceptance criteria.

## DR-24: F02 QA guard extensions confirmed (DR-10 / DR-14); helper grammar bounds recorded

Raised at the F02 gate (QA verdict PASS WITH NOTES, 0 blocker, 0 major, 0 minor). Two parts:
the DR-10 written confirmation of the QA-owned guard extensions QA made at F02 (the DR-14
item 3 "extended per feature" terms), and the PM rulings on the two grammar bounds the
developer disclosed as assumptions.

### A. F02 QA guard extensions — PM confirmation in writing (DR-10 / DR-14 items 2-3)

QA extended two point-in-time pins that the F02 modules legitimately invalidate (the cards
that add F02's files and barrel exports). PM confirms both as **scoping-only, no weakening**
(same class as the F01 adaptation, `B-01-07`, `B-01-08`, DR-11 B, DR-12 A, DR-13 A):

1. `tests/f01/workspace-contract.test.mjs` — the `packages/shared` `src` file-set pin becomes
   **recursive and exact**: the top-level entries must be exactly `date`, `units`,
   `index.ts`, `index.test.ts`, `primitives*`, `records*`, `text*`, `ulid*`, and the
   recursive listing must be exactly the **19 files** (the 10 F01 files +
   `date/{local-date,week}{.ts,.test.ts}`, `units/{pace,duration}{.ts,.test.ts}`,
   `units/barrel.test.ts`). The "no cross-package import / no node builtin" test now walks the
   tree through a local `listSharedSrcFiles()` helper, so the F02 modules get the **same** two
   regexes plus a `>= 19` file-count floor. Any extra, renamed or missing file fails.
2. `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` — the exact runtime-surface
   pin of `packages/shared/src/index.ts` now expects the 9 F02 symbols
   (`paceSecPerKm`, `formatPace`, `parsePace`, `formatDuration`, `parseDuration`,
   `isValidLocalDate`, `toLocalDate`, `mondayOfWeek`, `weeksBetween`) in addition to the F01
   set + `ULID_LENGTH`. It stays an exact set comparison.

No assertion was deleted, skipped, focused or loosened; `tests/f01` stayed **75/75** (×3) and
`tests/phase-02/f01` **33/33**. The developer did not edit `tests/**` (DR-10 rule 1 / DR-14
item 5). **Rule for every later Phase 2 feature:** adding files under `packages/shared/src`
or adding barrel exports invalidates those two pins — QA extends them again with the same
"exact set, made stricter" pattern, and PM confirms it in writing at that feature's gate.

### B. Helper grammar bounds recorded (dev assumptions, no code change)

The F02 card and DR-18 fixed the accepted text grammars but not the digit counts. PM accepts
the implemented bounds as the DR-18 helper defaults:

- `parsePace`: `M:SS` with **1-3** digit minutes and `H:MM:SS` with 1-3 digit hours;
  minutes/seconds fields exactly two digits `00`-`59`. So every `formatPace` value round-trips
  (`"65:00"` → 3900) and `"100:00"` → 6000.
- `parseDuration`: `MM:SS` with **1-2** digit minutes (`"0:30"` → 30, `"100:00"` → `null`,
  matching `formatDuration`, which only emits `mm:ss` below 3600 s) and `H:MM:SS` with 1-3
  digit hours (`"100:00:00"` → 360 000).
- Both stay **regex-only** (no `Date` parsing of user text), trim surrounding whitespace,
  return `null` for anything invalid including non-string input, and never throw.
- `toLocalDate` accepts UTC ISO-8601 `…Z` strings (the F01 `isoDateTimeSchema` grammar) or a
  `Date`; date-only, zone-less, `+07:00` and lowercase-`z` strings throw `RangeError` —
  rejecting non-`Z` text is what keeps parsing host-`TZ` independent. A later UI card that
  holds offset strings must request it in its own card.
- `Intl` canonicalizes lowercase IANA ids (`"asia/jakarta"`), so they are accepted; only
  *unknown* zones throw. Year `0000`/BC stays out of range (pre-100 years are covered).
- The F02 barrel/binding test lives at `packages/shared/src/units/barrel.test.ts` (the card's
  Allowed Files did not include `src/index.test.ts`; the developer stopped and reported). It
  is accepted and now pinned by name. A later card that wants to extend it must list that file
  in Allowed Files explicitly (`D-01-F06-1` class).

## DR-25: F03 QA guard extensions confirmed (DR-10 / DR-14 / DR-24); unknown-key assertion convention

Raised at the F03 gate (QA verdict PASS WITH NOTES, 0 blocker, 0 major, 0 minor, 9/9 ACs
PASS, 9/9 mutation controls killed). Two parts: the DR-10 written confirmation of the two
QA-owned guard extensions QA made at F03, and the assertion convention for strict-object
unknown-key failures that F03's zod 4.6.7 behaviour forces.

### A. F03 QA guard extensions — PM confirmation in writing (DR-10 / DR-14 item 3 / DR-24 A)

QA extended the same two point-in-time pins the F03 modules legitimately invalidate (the
pattern DR-24 A fixed for every later Phase 2 feature). PM confirms both as **scoping-only,
no weakening** (same class as the F01 adaptation, `B-01-07`, `B-01-08`, DR-11 B, DR-12 A,
DR-13 A, DR-24 A); the F03 card's "QA-owned only" line pre-authorized both, and PM read both
files:

1. `tests/f01/workspace-contract.test.mjs` — the recursive, exact `packages/shared/src`
   file-set pin goes 19 → **25** files: `domain` is a top-level entry and the six
   `domain/{goal,profile,settings}{,.test}.ts` files are listed; the "no cross-package import /
   no node builtin" floor follows the set (19 → 25). Any extra, renamed or missing file fails.
2. `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` — a `F03_EXPORTS` block (the
   six runtime symbols of REQ-F03-8: `goalSchema`, `runResultSchema`, `injuryHistorySchema`,
   `fitnessProfileSchema`, `userSettingsSchema`, `DEFAULT_AI_MONTHLY_CALL_BUDGET`) joins the
   exact runtime-surface comparison, which stays
   `toEqual([...CONTRACTED_EXPORTS, ...F02_EXPORTS, ...F03_EXPORTS, 'ULID_LENGTH'].sort())` =
   **27** symbols. The four F03 types are erased at runtime, like `Weekday` in F01.

No assertion was deleted, skipped, focused or loosened; QA proved both pins **red** against
the pre-adaptation file versions in a throwaway copy outside the repo; `tests/f01` stayed
**75/75** (×3) and `tests/phase-02` went 517 pass / 1 fail → **919/919**. The developer did
not edit `tests/**` (it reported the two red pins as Known Gaps 1-2 — DR-10 rule 1 / DR-14
item 5). `packages/shared/src/units/barrel.test.ts` was **not** edited: F03's own barrel
assertions live in the QA suite, per the card's barrel note. **Rule unchanged and restated for
F04+:** adding files under `packages/shared/src` or adding barrel exports invalidates both
pins — QA extends them (exact set, stricter), the card names them, PM confirms in writing at
that gate.

### B. Strict-object unknown-key failures are asserted on the parent path (zod 4.6.7)

zod 4.6.7 reports a strict-object violation as an `unrecognized_keys` issue on the **parent**
object's path (`[]` at the root, `['ai']`, `['defaultSessionTimes']`, `['results', 0]`) with
the offending key in `issue.keys` and in `issue.message` (`Unrecognized key: "<key>"`). Every
field-level violation (bounds, type, enum, duplicate weekday, envelope) still reports the
field's own path (`results.0.distance_m`, `injuryHistory`, `runDays`,
`defaultSessionTimes.quality`).

Rule for Phase 2 QA suites: a strict-object unknown-key test asserts the **parent path** plus
the **key name in `issue.keys` and in `issue.message`** — never the key's own path, and never
just "some message". That is stricter than a path string and matches the F01 precedent
(`records.test.ts`). The F03 developer's first-draft assertion was corrected **upward** to
this form; no assertion was lowered. AC examples that name a field path
(`results.0.distance_m`, `injuryHistory`, …) are all field-level violations and are unaffected.

### C. `ai.provider` / `ai.model` and `timezone` tightening deferred (QA notes 1-2)

`ai.provider`/`ai.model` are `string ≤ 100` with no minimum and no control-character
stripping, and `UserSettings.timezone` is a bounded string with no IANA validation
(`toLocalDate` throws `RangeError` on an unknown zone). Both are the literal F03/DR-18
contract, so they are accepted as-is and recorded as backlog `B-02-05`: the card that renders
or transmits the value decides the tightening — the Settings UI card (Phase 9) for `timezone`,
and the Settings UI / AI-provider card (Phase 21) for `provider`/`model` (there `safeTextSchema`
stripping plus a minimum length is the expected shape). No Phase 2 action, no code change.

## DR-26: F04 QA guard extensions confirmed; QA-only DR-14 adaptation of `tests/f04/dependency-contract.test.mjs`; F04 rulings

Raised at the F04 gate (QA verdict **PASS WITH NOTES**, 0 blocker, 0 major, 1 minor
`D-01-F04-1`, 10/10 ACs PASS, 17/17 mutation controls killed). Three parts: the DR-10 written
confirmation of the two F04 guard extensions, the permission for a QA-only adaptation of a
stale Phase-01 dependency guard, and the rulings on the dev/QA notes.

### A. F04 QA guard extensions — PM confirmation in writing (DR-10 / DR-14 item 3 / DR-24 A / DR-25 A)

QA extended the same two point-in-time pins the F04 modules legitimately invalidate (the
pattern DR-24 A / DR-25 A fixed for every later Phase 2 feature). PM read both files and
confirms them as **scoping-only, no weakening**; the F04 card's "QA-owned only" line
pre-authorized both:

1. `tests/f01/workspace-contract.test.mjs` — the recursive, exact `packages/shared/src`
   file-set pin goes 25 → **29** files (`domain/{activity,strength}{,.test}.ts` added); the
   "no cross-package import / no node builtin" floor follows the set (25 → 29). Any extra,
   renamed or missing file fails.
2. `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` — an `F04_EXPORTS` block with
   the seven REQ-F04-9 runtime symbols (`strengthTemplateSchema`, `strengthSkipReasonSchema`,
   `strengthSetSchema`, `strengthExerciseSchema`, `strengthSessionSchema`,
   `activityLapSchema`, `activitySchema`) joins the exact runtime-surface comparison, which
   stays `toEqual([...CONTRACTED_EXPORTS, ...F02_EXPORTS, ...F03_EXPORTS, ...F04_EXPORTS,
   'ULID_LENGTH'].sort())` = **34** symbols (was 27). The four F04 types are erased at runtime.
   Any extra export still fails (proven by mutant M11).

No assertion was deleted, skipped, focused or loosened; QA measured both pins **red** against
the pre-adaptation file versions before editing; `tests/f01` stayed **75/75** (×3) and
`tests/phase-02` went 918 pass / 1 fail → **1258/1258**. The developer did not edit `tests/**`
(it reported the two red pins as Known Gaps 1-2 — DR-10 rule 1 / DR-14 item 5). **Rule
restated for F05+:** adding files under `packages/shared/src` or adding barrel exports
invalidates both pins — QA extends them (exact set, stricter, compressing F05's expected
numbers: 29 → **33** files, 34 → **40** symbols), the card names them (F05 card amended at this
gate), PM confirms in writing at that gate.

### B. `tests/f04/dependency-contract.test.mjs` — QA-only adaptation to DR-14 authorized (`D-01-F04-1`)

The Phase-01 **F04** suite (the web health client — a different feature from Phase 02 F04)
fails one assertion, 3/3 runs:
`it('lockfile importers stay per-importer and inside the allowlist')` requires every
`packages/*` importer block in `pnpm-lock.yaml` to be exactly `${importer}: {}`
(`tests/f04/dependency-contract.test.mjs:163-171`), but **DR-14** (Phase 02 decision, landed in
F01) allows `zod ^4.6.7` in `packages/shared` only, so the lockfile carries
`packages/shared: dependencies: zod (specifier ^4.6.7, version 4.6.7)` and the guard has been
red since F01. The failure predates F04, is not caused by F04, and touches no F04 requirement
or acceptance criterion; the file was outside F04's QA-owned list, so QA correctly left it
alone (DR-10 rule 1).

**Permission (QA only, scoping-only, no assertion lowered):** the `packages/*` branch of that
one assertion becomes per-package —

- `packages/shared` must declare **exactly `zod`** and nothing else (DR-14: same range as
  `apps/web`, one resolved copy — at gate: `specifier: ^4.6.7`, `version: 4.6.7`).
- the other five importers (`packages/agent`, `packages/coach-engine`, `packages/fitness`,
  `packages/planner`, `packages/storage`) stay exactly `{}`; any newly added `packages/*`
  importer is still required empty by default.
- the per-importer structure, the `blocks.size > 0` parse guard, the `apps/web` and `apps/api`
  branches, the `FORBIDDEN` list and every other test in the file stay byte-identical.
- QA may additionally assert that `packages/shared` resolves the **same** zod version as
  `apps/web` (DR-14 "one resolved copy") — stricter is always allowed.
- No developer action, no manifest, lockfile, config or production change, no rework loop.
  The F05 card's QA-owned line now names this file (`D-01-F06-1` class prevention).

**Closure condition:** `node --test tests/f04/*.test.mjs` → **120/120** (7/7 in
`dependency-contract.test.mjs`) in the next QA report with a PM diff review confirming the
change is scoping-only. Backlog **`B-02-06`**; **must close before the Phase 02 gate** — a
Phase 01 QA suite cannot be red at the phase gate.

### C. F04 rulings (no code change, no rework)

- **`weightKg` / `plannedWeightKg` accept fractional kilograms — confirmed correct.** Spec
  precedence puts `COACH_APP_REVIEW_SPEC.md` above the build plan, and §5 prints
  `StrengthSet = { setNo: number; plannedReps: number|null; plannedWeightKg: number|null;
  reps: number; weightKg: number; done: boolean }` with no integer annotation (the same spec
  annotates integers explicitly where it means them, e.g. `repsInReserve?: 0|1|2|3|4`,
  `rpe: 1..10`). The card's field contract (REQ-F04-2) states "`reps` **integer** 0-100,
  `weightKg` **number** 0-500" — a deliberate asymmetry matching §5 — and AC-F04-7's only
  example (`reps: 8.5`) is a `reps` vector. AC-F04-7 is therefore read as "`reps`/
  `plannedReps` reject non-integers; `weightKg`/`plannedWeightKg` reject negatives and
  out-of-range values". Real fractional plates (2.5 / 7.5 / 1.25 kg) argue the same way, and
  mutant M7 (`weightKg` → `.int()`) is killed, so the suite pins the requirement rather than a
  lucky pass. Integer kilograms would need a new card and a decision record overriding §5.
- **`exerciseId` / `name` are plain bounded strings** (literal REQ-F04-3) — accepted as-is,
  backlog **`B-02-08`**: the card that first consumes `name` from an external template file
  decides whether it must go through `safeTextSchema` — the **F09** review schema card
  (`StrengthExerciseReview`) and the Phase 4 `parseTemplate` card. The UI must render it as
  text regardless (AGENTS.md untrusted-free-text rule).
- **`Activity.note` required-and-nullable vs `StrengthSession.note` optional-and-not-nullable**
  — accepted as-is (literal REQ-F04-6 / REQ-F04-4; both forms pinned by tests).
- **`rpe`/`avgHr`/`maxHr` integer vs `cadence`/`elevationGainM` number**, **array lower bounds
  of 0**, **module-private helper schemas** (`activitySourceSchema`, the shared HR schema) —
  accepted as-is, no backlog (literal REQ-F04-6 / the card's ceilings-only bounds / the
  contract names no such export and the barrel pin is an exact set).
- **`node --test <dir>` (bare directory) fails on Node v22.19.0** — a Node CLI behaviour, not
  a suite failure; later QA reports reproduce with the explicit file glob
  (`tests/f01/*.test.mjs`).

## DR-27: F05 QA guard extensions confirmed; `B-02-06` closed; F05 note rulings

Raised at the F05 gate (QA verdict **PASS WITH NOTES**, 0 blocker / 0 major / 0 minor, 9/9 ACs
PASS, 349 QA tests = 326 Vitest + 23 `node --test`, 16 mutants / 17 kills). Three parts: the
DR-10 written confirmation of the three F05 guard adaptations (including the authorized DR-26 B
adaptation and the `B-02-06` closure), the rulings on the six QA notes, and the confirmed
field-bound defaults.

### A. F05 QA guard adaptations — PM confirmation in writing (DR-10 / DR-14 item 3 / DR-24 A / DR-25 A / DR-26 A / DR-26 B)

All three are QA-owned, named in the F05 card's "QA-owned only" line, measured **red before** the
edit and green after, and **scoping-only with stricter pins**. No assertion was deleted, skipped,
focused or loosened. PM read all three files.

1. `tests/f01/workspace-contract.test.mjs` — the recursive, exact `packages/shared/src` file-set
   pin goes 29 → **33** files (`domain/{plan,template}{,.test}.ts` added); the "no cross-package
   import / no node builtin" floor follows the set (29 → 33). `tests/f01` stays **75/75**.
2. `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` — an `F05_EXPORTS` block with
   the six REQ-F05-8 runtime symbols (`TEMPLATE_SCHEMA_VERSION`, `templateSchema`,
   `plannedTargetSchema`, `plannedSessionSchema`, `planWeekSchema`, `planSchema`) joins the exact
   runtime-surface comparison, which stays `toEqual([...CONTRACTED_EXPORTS, ...F02_EXPORTS,
   ...F03_EXPORTS, ...F04_EXPORTS, ...F05_EXPORTS, 'ULID_LENGTH'].sort())` = **40** symbols
   (was 34). The five F05 types are erased at runtime; any extra export still fails.
3. `tests/f04/dependency-contract.test.mjs` (`D-01-F04-1`, backlog `B-02-06`, DR-26 B) — the
   `packages/*` arm of the lockfile importer check is now per-package: `packages/shared` must
   declare exactly `zod`, the other five importers stay exactly `{}`, a newly added `packages/*`
   importer is still required empty by default; the per-importer structure, the `blocks.size > 0`
   guard, the `apps/web`/`apps/api` branches and the `FORBIDDEN` list are unchanged; QA added
   the stricter "same resolved zod version as `apps/web`" assertion (DR-14 "one resolved copy").

**`B-02-06` closure:** DR-26 B's closure condition was "`node --test tests/f04/*.test.mjs` →
120/120 (7/7)". QA's result is **121/121 (8/8)** — the extra test is the stricter same-version
pin, which DR-26 B explicitly allows, and no test was lost. PM rules the condition satisfied and
exceeded → **`B-02-06` CLOSED**. Mutants M10 (extra `uuid` in the `packages/shared` importer) and
M11 (`packages/fitness` importer made non-empty) prove the adapted guard still fails on a
violation.

**Rule restated for F06+:** adding files under `packages/shared/src` or adding barrel exports
invalidates the two pins — QA extends them (exact set, stricter), the card names them with the
expected numbers, and PM confirms in writing at that gate. F06's expected numbers are fixed now:
`src` 33 → **39** files, barrel 40 → **48** symbols (card amended at the F05 gate).

### B. F05 note rulings (no code change, no rework)

- **`Plan.version` has no upper bound** — accepted as-is: REQ-F05-6 says only "`version`
  (integer ≥ 1)", so `.int().gte(1)` is the literal contract and QA pinned exactly that without
  inventing a ceiling. A cap would be a new card line; the **Phase 4 planner card**
  (`generatePlan`/`rebaselinePlan`) decides. Backlog **`B-02-10`** (non-blocking).
- **`PlannedTarget` reaches the barrel as a type** — accepted as-is, no backlog. The card's
  Interface Contract declares the type, it is erased at runtime, the exact 40-symbol runtime pin
  is unaffected, and REQ-F05-8's ten-name list stays as written. Durability of the F05 types is
  pinned by the QA source scan (QA suites are outside every package `tsconfig`, so a type-level
  pin cannot be enforced by `pnpm typecheck` here).
- **Free-text-looking fields are plain bounded strings** (template `name`/`author`/session
  `kind`/`phase`/segment `type`/`pace`/`startKm`/test `label`, `PlannedSession.title`/`kind`/
  `templateSessionId`, `Plan.templateId`/`inputHash`, `PlannedTarget.label`) — accepted as-is:
  the literal card contract, same class as F04's `exerciseId`/`name`. Security is proven by the
  verbatim round-trip tests (no execution path — mutant M6), not by escaping. The **Phase 4
  `parseTemplate`** card and the **F09** review card decide whether an externally supplied
  template string must go through `safeTextSchema`; the UI must render it as text regardless.
  Backlog **`B-02-08`** extended to name these fields.
- **Structure-only template validation is deliberate** — confirmed as the contract. REQ-F05-3
  defers pace grammar, `distanceKm` tokens, expression strings, fraction sums, `phase`
  cross-references and the 256 KB limit to Phase 4 `parseTemplate`; QA pinned the boundary from
  both sides (an undeclared session `phase`, fractions ≠ 1 and off-grammar tokens are asserted
  to be **accepted**, and the no-execution scan is separate). A parsed `Template` must never be
  read as "safe to generate from".
- Other dev assumptions accepted as-is, no backlog: the duplicate-strength-weekday `.refine` on
  `['weekPattern','strength']` with a naming message; union fields yielding one `invalid_union`
  issue on the field's own path; the cross-field rule as a `.superRefine` that still returns the
  same `ZodObject`; optional template fields staying absent rather than `undefined`;
  `template.ts` comments avoiding the words `eval`/`Function` so the literal AC-F05-3 grep stays
  clean (mutant M6 proves the scan catches real code); no source scans inside the colocated tests
  (`node:` imports are forbidden under `packages/shared/src` — QA owns those scans).

### C. Confirmed field-bound defaults

Where REQ-F05-1/2 are silent, the implemented PM defaults are **confirmed in force**:
`progression.long.peakKm` and `progression.quality.peakKm` are `number > 0 ≤ 200`;
`stepKm` is `number ≥ 0 ≤ 200` (0 = "hold the value"), required on `long` (the §4.1 example
prints it) and optional on `quality` (the §4.1 example omits it); `constraints.maxLongRunKm`
accepts `0` because the card's literal bound is `0-200`. QA correctly pinned only what the card
states, so no PM default became a requirement. The Phase 4 planner card may narrow these with its
own card line + record (backlog `B-02-10`).

## DR-28: F06 QA guard adaptations confirmed; F06 note rulings

Raised at the F06 gate (QA verdict **PASS WITH NOTES**, 0 blocker / 0 major / 0 minor, 10/10 ACs
PASS, 162 QA tests = 132 Vitest + 30 `node --test`, 21 mutants / 21 kills). Two parts: the DR-10
written confirmation of the two F06 guard adaptations, and the rulings on the eight QA notes.

### A. F06 QA guard adaptations — PM confirmation in writing (DR-10 / DR-14 item 3 / DR-24 A / DR-25 A / DR-26 A / DR-27 A)

Both are QA-owned, named in the F06 card's "QA-owned only" line with these exact numbers,
measured **red before** the edit and green after, and **scoping-only with stricter pins**. No
assertion was deleted, skipped, focused or loosened. PM read both files.

1. `tests/f01/workspace-contract.test.mjs` — the recursive, exact `packages/shared/src` file-set
   pin goes 33 → **39** files (`domain/{advice,adjustment,agent}{,.test}.ts`); the "no
   cross-package import / no node builtin" floor follows (33 → 39). Diff `+18/−5`, test count
   unchanged (55), `tests/f01` stays **75/75**; mutant M21 (stray source file) proves the pin
   still fails on a violation.
2. `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` — an `F06_EXPORTS` block with
   the eight REQ-F06-9 runtime symbols (`adviceSchema`, `adjustmentTypeSchema`,
   `adjustmentParamsSchema`, `adjustmentSchema`, `agentSnapshotSessionSchema`,
   `agentSnapshotSchema`, `proposedAdjustmentSchema`, `agentOutputSchema`) joins the exact
   runtime-surface comparison, which stays `toEqual([...].sort())` = **48** symbols (was 40).
   The six F06 types are erased at runtime; module-private helpers stay out (mutant M20). Diff
   `+24/−0`; red before with a measured diff of exactly the eight contracted symbols.

No `tests/f04/dependency-contract.test.mjs` action was needed (`B-02-06` closed at the F05
gate, DR-27 A).

**Rule restated for F07+:** adding files under `packages/shared/src` or adding barrel exports
invalidates the two pins — QA extends them (exact set, stricter), the card names them with the
expected numbers, PM confirms in writing at that gate. F07's QA-owned line was amended at the
F06 gate: `src` 39 → 43/44 files, barrel 48 → **93** symbols (the 45 REQ-F07 runtime exports).

### B. F06 note rulings (no code change, no rework)

- **Dev bounds the card does not state are deliberately not pinned** (`weeksLeft` 0-104,
  `vdot`/`goalVdot` > 0 ≤ 100, `plannedKm`/`doneKm` 0-500, `lastActivity.kind` 1-50,
  `avgPace_s_per_km` ≥ 0, `avgHr` 25-250, `maxWeeklyIncreasePct` 0-100,
  `currentWeek.sessions` ≤ 14, `allowedAdjustmentTypes` ≤ 4) — the implemented PM defaults are
  **confirmed in force**; QA correctly pinned only what the card states and did not turn a DR-18
  default into a requirement. The Phase 18 context-builder card and the Phase 8 rule-engine card
  may tighten any of them with their own card line + record.
- **`__proto__` inside `params` is skipped by zod's `z.record`, not rejected** — accepted as-is,
  no code change, no backlog. The pinned invariant is what matters: no `Object.prototype`
  pollution, prototype of the parsed record unchanged, only JSON-stable primitives materialized,
  ≤ 20 keys; a nested object under `constructor` **is** rejected and an own `__proto__` key on
  `AgentOutput` **is** rejected (`unrecognized_keys` on the root path). A later card may add an
  explicit rejection; the boundary is safe either way because the schema never recurses into
  untrusted structure.
- **`params` string values are not control-character-stripped** — accepted as-is (literal
  REQ-F06-2: plain `string ≤ 200`); backlog **`B-02-08` extended** to name
  `Adjustment.params` string values. `reason`, `message`, `userNote` and every other AI-facing
  text field do go through `safeTextSchema`. The **Phase 8 diff/undo UI** must render `params`
  values as text (AGENTS.md untrusted-free-text rule); the Phase 8 rule-engine card may decide
  whether `params` values must be stripped.
- **Duplicate entries in `limits.allowedAdjustmentTypes` are accepted** — accepted as-is, no
  backlog (only `safetyFlags` bans duplicates, exactly as REQ-F06-7 states; the array is capped
  at 4).
- **One extra erased type export, `AgentSnapshotSession`** — accepted as-is, no backlog (same
  class as the accepted F05 `PlannedTarget`); erased at runtime, the exact 48-symbol runtime pin
  is unaffected.
- **Duplicated module-private enums** (`engine|ai`, `info|warn|alert`,
  `quality|long|strength`, `base|build|peak|taper`, the `ruleId` 1-20 bound) — accepted for
  Phase 2; a **DR-17 deviation recorded**, backlog **`B-02-12`** (non-blocking). The exact
  48-symbol barrel pin leaves no option inside this card: a shared export would widen the public
  surface and break the DR-27 A pin. Everything exportable **is** reused (F03
  `injuryHistorySchema`, `fitnessProfileSchema.shape.*`, `goalSchema.shape.*`,
  `adjustmentTypeSchema`/`adjustmentParamsSchema`, `recordBaseShape`, `ulidSchema`,
  `localDateSchema`, `weekdaySchema`, `isoDateTimeSchema`, `safeTextSchema`) and
  `proposedAdjustmentSchema` is defined once (AC-F06-8). The **Phase 8 rule-engine card** (first
  multi-module consumer) decides whether to export single shared definitions with its own barrel
  widening; DR-17 stays the standing rule for new enums.
- **`safeTextSchema` vs plain bounded structural labels** — accepted as-is: every AI-facing text
  field is `safeTextSchema`; `lastActivity.kind` and `agentSnapshotSession.kind` are plain
  `1-50` labels, the same class as `PlannedSession.kind`/template session `kind` (F05 →
  `B-02-08`).
- **Guardrails are deliberately not schema rules** ("never harder after pain", "AI never
  proposes harder training") — confirmed as the contract: they are `validateAdjustment`
  (Phase 8) and `validateAgentOutput` (Phase 21) logic. A parsed `AgentOutput` must never be
  read as "safe to apply".
- Other dev assumptions accepted as-is, no backlog: `adjustmentParamsSchema` reporting the
  21-key rule on the record path and a bad value on the value's own path; `z.number()` already
  rejecting `NaN`/`Infinity` in zod 4.6.7 (no `.finite()` needed); `lastActivity`
  required-and-nullable while `last4Weeks: []`/`sessions: []` are accepted;
  `neededRatePerWeek` a plain finite number (it may be negative); the `ruleId` cross-field rules
  as a `.superRefine` that still returns the same `ZodObject`; `agentSnapshotSessionSchema` not
  cross-checking `done` against a derived session status (F05/DR-18 stores no status); no source
  scans inside the colocated tests (`node:` imports are forbidden under `packages/shared/src` —
  QA owns those scans).

## DR-29: F07 QA guard adaptations confirmed; F07 note rulings

Raised at the F07 gate (QA verdict **PASS WITH NOTES**, 0 blocker / 0 major / 0 minor, 9/9 ACs
PASS, 188 QA tests = 165 Vitest + 23 `node --test`, 18 mutants / 18 kills). Two parts: the DR-10
written confirmation of the two F07 guard adaptations, and the rulings on the six QA notes.

### A. F07 QA guard adaptations — PM confirmation in writing (DR-10 / DR-14 item 3 / DR-24 A / DR-25 A / DR-26 A / DR-27 A / DR-28 A)

Both are QA-owned, named in the F07 card's "QA-owned only" line amended at the F06 gate,
measured **red before** the edit and green after, and **scoping-only with stricter pins**. No
assertion was deleted, skipped, focused or loosened. PM read both files.

1. `tests/f01/workspace-contract.test.mjs` — the recursive, exact `packages/shared/src` file-set
   pin goes 39 → **43** files (`review` top-level entry +
   `review/{enums,translation.en}{,.test}.ts`); the "no cross-package import / no node builtin"
   floor follows (39 → 43). The card's conditional "43/44" is **43** — the exact set the dev
   report lists. Diff `+16/−3` (the superseded F06 title line and the two floor lines, each
   replaced by the stricter F07 equivalent); test count unchanged (55), `tests/f01` stays
   **75/75**.
2. `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` — an `F07_EXPORTS` block with
   the 45 REQ-F07 runtime symbols (`REVIEW_ENUMS_SCHEMA_VERSION`, the 20 id/range arrays, the 21
   zod schemas incl. `oneToFiveSchema`, `describeRpe`, `REVIEW_ENUMS`, `REVIEW_TRANSLATION_EN`)
   joins the exact runtime-surface comparison, which stays `toEqual([...].sort())` = **93**
   symbols (was 48). The 21 type aliases are erased at runtime; no private helper leaks (mutant
   M17). Diff `+60/−0`; red before with a measured diff of exactly 45 new symbols.

No `tests/f04/dependency-contract.test.mjs` action was needed (`B-02-06` closed at the F05 gate).

**Rule restated for F08+:** adding files under `packages/shared/src` or adding barrel exports
invalidates the two pins — QA extends them (exact set, stricter), the card names them with the
expected numbers, PM confirms in writing at that gate. F08's QA-owned line was amended at the
F07 gate: `src` 43 → **49** files, barrel 93 → **97** symbols (the four REQ-F08-6 runtime
exports `REVIEW_CONFIG`, `derivePainLevel`, `computeLateByHours`, `isLateReview`).

### B. F07 note rulings (no code change, no rework)

- **`REVIEW_ENUMS.feltStrength` = `FELT_STRENGTH_IDS`** — the assumption is confirmed as the
  contract. REQ-F07-4 names the key without saying which felt-strength list it holds; the ids are
  correct because the bundle mirrors the translation map (keyed by ids, REQ-F07-5), the
  requirement's own wording is "all id lists and ranges", and the ids are the stable value across
  the 1-5 numbering. `FELT_STRENGTH_VALUES` stays a top-level export (REQ-F07-1) and the two
  lists are index-aligned, so the UI pairs them by index. QA's bundle test accepts either list
  because the card was silent; that leniency is no longer needed, so a later QA pass (F08 QA,
  QA-owned, optional) may tighten it to pin the ids list exactly — backlog **`B-02-14`**
  (non-blocking, no developer action).
- **The translation contract is exactly the 17 maps printed in the Interface Contract** — no
  `repsInReserve`, `extraSetsPossible` or `sleepQuality` maps. The card's Interface Contract and
  REQ-F07-5 list the same 17 maps, and Review §2.1/§3.2 give no per-value text for those three
  numeric scales (the UI prints the scales itself). QA correctly pinned the 17 maps and their
  `Object.keys()` against the enum ids instead of inventing maps. The **Phase 7C / Phase 9 UI
  card** may add a map additively (translation file only) with its own card line.
- **`TankId` vs `TankValue`** — one erased alias `TankValue` (`z.infer<typeof tankSchema>`) is
  exported and used in the translation interface; REQ-F07-5's `Record<TankId, string>` is a
  naming slip against the card's Interface Contract (`Record<TankValue, string>`), which wins.
  No duplicate definition.
- **Numeric-scale schemas have no named `z.infer` aliases** — accepted. REQ-F07-2's "the
  matching `type` aliases" is read as the 14 enum-id aliases plus `RpeDescriptor`,
  `FeltStrengthId` and `RpeDescriptorId`; the numeric scales are plain integers. The aliases are
  erased at runtime, so the exact 93-symbol barrel pin is unaffected. A later card that wants
  named numeric aliases (F09 consumes those scales) may export them with the barrel widening
  that card owns; DR-17's "one definition per enum" stays the standing rule.
- **`REVIEW_TRANSLATION_EN` is not frozen** — accepted: AC-F07-6 and REQ-F07-4 require
  `Object.freeze` for `REVIEW_ENUMS` only. The translation object is a plain object typed by a
  module-private `Record<EnumId, …>` interface, so a missing or extra id fails `pnpm typecheck`
  while the runtime barrel stays the 45 contracted symbols.
- **F07 was uncommitted at gate time** — backlog **`B-02-13`** (orchestrator commit
  `phase-02: review enums and English translation [F07]`, explicit paths only, + QA fresh-`git
  clone` re-check at that commit; must close before the Phase 02 gate).
- Other dev assumptions accepted as-is, no backlog: `REVIEW_TRANSLATION_EN`'s interface is
  module-private so the barrel stays exact; the numeric schemas derive their bounds from the
  exported value lists via a module-private `integerRangeSchema` (`rpeSchema` from the
  `RPE_DESCRIPTORS` table); `feltStrength` is keyed by id while the stored field is the number
  1-5; the DR-19 English labels for ids the spec prints without text are PM choices correctable
  in one file; no source scan inside the colocated tests (QA owns those).

## DR-30: F08 QA guard adaptations confirmed; F08 gate rulings (SEND BACK, rework 1)

Raised at the F08 gate (QA verdict **PASS WITH NOTES**, 0 blocker / 0 major / **1 minor
`D-01-F08-1`**, 8/8 ACs PASS, QA F08 suites 113/114 Vitest + 26 `node --test`, 28 mutants / 28
kills, red-first evidence recorded). PM gate result: **SEND BACK — rework loop 1 of max 3**.
Two parts: the DR-10 written confirmation of the two F08 guard adaptations, and the rulings on
`D-01-F08-1`, the two dev flags and the QA notes.

### A. F08 QA guard adaptations — PM confirmation in writing (DR-10 / DR-14 item 3 / DR-24 A / DR-25 A / DR-26 A / DR-27 A / DR-28 A / DR-29 A)

Both are QA-owned, named in the F08 card's "QA-owned only" line amended at the F07 gate,
measured **red before** the edit and green after, and **scoping-only with stricter exact-set
pins**. No assertion was deleted, skipped, focused or loosened; test counts are unchanged in
both files. PM read both files.

1. `tests/f01/workspace-contract.test.mjs` — the recursive, exact `packages/shared/src` file-set
   pin goes 43 → **49** files (`review/{config,pain,late}.ts` plus their colocated
   `review/*.test.ts` — the six files the dev report lists), and the "no cross-package import /
   no node builtin" floor follows (43 → 49). Diff `+17/−3` (the removed lines are the superseded
   F07 title line and the two floor lines, each replaced by the stricter F08 equivalent);
   `tests/f01` stays **75/75** (workspace-contract 55).
2. `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` — an `F08_EXPORTS` block with
   the four REQ-F08-6 runtime symbols (`REVIEW_CONFIG`, `derivePainLevel`, `computeLateByHours`,
   `isLateReview`) joins the exact runtime-surface comparison, which stays
   `toEqual([...].sort())` = **97** symbols (was 93). `ReviewConfig`, `PainEntryLike` and
   `PainLevel` are erased and absent from the runtime surface. Diff `+18/−0`; red before with a
   measured diff of exactly those four names.

No `tests/f04/dependency-contract.test.mjs` action was needed (`B-02-06` closed at the F05 gate;
`tests/f04` **121/121**). **Rule restated for F09+:** adding files under `packages/shared/src` or
adding barrel exports invalidates the two pins — QA extends them (exact set, stricter), the card
names them with the expected numbers, PM confirms in writing at that gate.

### B. F08 gate rulings

- **`D-01-F08-1` (minor) is FIXED NOW — SEND BACK, rework loop 1**, not accepted-with-backlog.
  `computeLateByHours` accepts calendar-impossible instants (`2026-02-30T10:00:00Z` →
  `96` h, `2026-02-29` in a non-leap year → `120` h, `2026-04-31` → `96` h,
  `2026-02-30T10:00:00+07:00` → `103` h, `2026-12-06T24:00:00Z` → `12` h) because
  `parseUtcInstantMs` relies on `Date.parse`, and V8 rolls these over instead of returning
  `NaN`. Ruling: REQ-F08-3 says an unparseable instant throws `RangeError`, and a string naming
  a day that does not exist names no instant (ECMA-262 requires in-range components, so the
  rollover is an engine-specific leniency → the result is runtime-dependent and the computed
  `lateByHours` belongs to a **different** instant). The package's own `isoDateTimeSchema`
  (`isRealCalendarDate`) already rejects exactly these inputs, and F09's review schemas will run
  it on the stored `sessionEnd`/`reviewedAt` that feed this helper — the shared layer must not
  disagree with itself. ACCEPT + backlog was rejected because it would leave a red QA test in an
  accepted feature (`B-01-06` precedent: the phase gate cannot claim regression PASS with a red
  suite), and deleting or skipping the test would weaken delivered coverage. **Required:** a
  module-local component check in `review/late.ts` (month `1-12`, day `1..daysInMonth` with the
  Gregorian leap-year rule, `hour ≤ 23`, `minute ≤ 59`, `second ≤ 59`, as written, both the `Z`
  and numeric-offset forms), throwing `RangeError` in both argument positions; **no F01 import**
  (REQ-F08-5 and the QA source scan stay untouched); no new export, no new file, no signature
  change. Allowed files: `packages/shared/src/review/late.ts`,
  `packages/shared/src/review/late.test.ts`, the F08 dev report. QA re-verifies with the
  delivered `D-01-F08-1` test flipping PASS unedited. Full instruction: rework instruction R-01 in
  `docs/reports/phase-02/features/F08-review-config-pain-late-helpers-gate.md`. Card clarified
  (REQ-F08-3 + AC-F08-6) — clarification only, nothing weakened.
- **Accepted instant grammar confirmed as the contract** (dev flag 2): `Date`, or an ISO-8601
  instant with an explicit designator (`Z` or a numeric offset such as `+07:00`); naive
  timestamps and date-only strings throw `RangeError` (host-`TZ` independence, same reasoning as
  DR-24 B for `toLocalDate`); the optional-seconds form stays. A deterministic superset of
  REQ-F08-3's wording; narrowing it later would be a card decision.
- **`ReviewConfig = typeof REVIEW_CONFIG` confirmed as the contract** (dev flag 1): the
  Interface Contract is implemented verbatim, so `lateAfterHours` is the literal `12` and a
  caller with a different threshold must cast (QA reproduced `TS2352` with a single `as`).
  No F08 change. If a settings-driven override must pass a threshold without a cast, the card of
  the consuming phase (Phase 8 / Phase 9) widens the parameter (`Pick<ReviewConfig,
  'lateAfterHours'> | { lateAfterHours: number }`) together with the barrel pin it owns.
- **`B-02-14` closes at the F08 ACCEPT gate.** QA's optional tightening landed in the F08 suite
  (`f08-barrel.acceptance.test.ts`: `REVIEW_ENUMS.feltStrength` is `FELT_STRENGTH_IDS` by
  identity, not `FELT_STRENGTH_VALUES`; mutant **M28** proves it bites) and the F07 file was
  correctly left alone — the ruling recorded at the F07 gate (DR-29 B ruling 1) is now enforced
  by an exact pin. No developer action, no backlog change beyond the closure note.
- **Other QA notes accepted as-is, no backlog:** `computeLateByHours` accepts same-realm `Date`
  objects only (`instanceof Date`; not reachable from the Phase 2 / 7B call sites);
  `isLateReview(Infinity) === true` (the card fixes only `NaN` and negative → `false`, the rest
  is pinned as "a boolean matching the arithmetic"); `derivePainLevel` trusts its typed input;
  the three erased F08 types are covered at source level plus a `tsc --strict` probe.
- **F08 is not committed while the gate is SEND BACK** — no commit authorized. The F01–F07
  commit + fresh-clone items (`B-02-02`/`B-02-03`/`B-02-04`/`B-02-07`/`B-02-09`/`B-02-11`/
  `B-02-13`) are unchanged; the F08 uncommitted item (`B-02-15`) is deferred to the F08 ACCEPT
  gate.

## DR-31: F08 ACCEPT at rework loop 1 — `D-01-F08-1` closed, `B-02-14` closed, `B-02-15` authorized

Raised at the **F08 gate round 2**. QA round-2 verdict: **PASS WITH NOTES**, **0 blocker / 0 major /
0 minor**, **`D-01-F08-1` CLOSED**, 8/8 ACs PASS, F08 suite **114/114** Vitest ×3 + **26/26**
`node --test` ×3, QA Phase 02 Vitest **1995/1995** ×3, `node --test` guards **186/186**,
`tests/f01` **75/75**, `tests/f04` **121/121**, root `pnpm test` **45 files / 993 tests** ×4
`NODE_ENV`, `pnpm typecheck` **8** `Done`, `pnpm build` = pinned baseline. PM gate result:
**ACCEPT — rework loop 1 used, no further rework.**

### A. `D-01-F08-1` is CLOSED — rework 1 delivered exactly R-01's scope

- The round-1 red test flips **PASS unedited** (`late.acceptance.test.ts > AC-F08-6 …`, 3/3 runs,
  `1 passed | 113 skipped`); the QA test and fixture files were not edited (mtimes predate
  `late.ts`/`late.test.ts`, `git diff --numstat -- tests/` unchanged, F08 suite still 114 tests,
  source scan still 26). The five measured rollover vectors (`2026-02-30T10:00:00Z` → was 96,
  `2026-02-29` non-leap → was 120, `2026-04-31` → was 96, `2026-02-30T10:00:00+07:00` → was 103,
  `2026-12-06T24:00:00Z` → was 12) now throw `RangeError` in **both** argument positions.
- Scope is exactly the allowed list: only `review/late.ts` + `review/late.test.ts` (+ the dev
  report) changed; **no F01 import** (imports only `./config`; source scan green unedited), **no
  signature/export change** (`computeLateByHours`/`isLateReview`, arities 2/1; `tsc --strict`
  contract probe exit 0 with four `@ts-expect-error` negatives consumed), **no new file**
  (`packages/shared/src` **49**), **no new barrel symbol** (**97**).
- **The accepted grammar was not narrowed:** 0 of **7,704** `isoDateTimeSchema`-valid `Z` instants
  lost; `Date`, `Z` with 1-9 fraction digits, numeric offsets and the optional-seconds form still
  resolve exactly; naive/date-only/lowercase-`z`/padded/`+0700` still throw. Independent
  **31,752**-string corpus: every impossible component combination rejected, all **5,136** real
  instants resolving to the exact instant they name; century rule correct both ways
  (`1900-02-29`/`2100-02-29` rejected, `2024-02-29`/`2000-02-29` accepted).
- Arithmetic/clamp/2-decimal rounding and the no-clock rule unchanged; no `.skip`/`.only`/`.todo`.
- **Mutation control (required by R-01):** **ML1** (flat 31-day month bound), **ML2**
  (`hour <= 23` dropped) and **ML5** (validation bypassed) are each killed by the delivered
  `D-01-F08-1` test **and** two colocated rows; **ML3** (leap rule weakened) is killed by the
  colocated rows. Record as **4 non-equivalent mutants / 4 killed**: **ML4/ML6/ML7 are equivalent
  mutants** (`Date.parse` already returns `NaN` for `:60`, `+24:00`, `day 00`, so the pre-existing
  `Number.isFinite` guard already throws) — QA Note N2, not untested behaviour.

### B. Round-2 QA notes ruled (no action, no backlog)

- **N1** (QA fixture holds the five gate vectors; the century-leap boundary is pinned by the
  developer's colocated rows only): **accepted as-is**. ML3 is killed by a delivered colocated test,
  so a real regression turns `pnpm test` red; AC-F08-6 names exactly the five vectors. No QA fixture
  edit is authorized now (it would be an additive change with no defect behind it).
- **N2** (three equivalent mutants): recorded so the numbers are not misread; mutation score is not
  an F08 gate criterion and the required control is met.
- **N3** (no byte diff possible — `late.ts`/`late.test.ts` never committed): accepted; QA
  substituted structural + behavioural evidence. The gap closes with `B-02-15` (commit + fresh
  clone), the same route as F01–F07.
- **N4** (QA probe expectation error on `2026-12-06T00:30:00-05:00`): QA corrected its own probe; no
  product change.
- **Round-1 rulings stand** (DR-30 B): literal `ReviewConfig = typeof REVIEW_CONFIG` typing and the
  accepted instant grammar are the contract; a threshold override that must avoid a cast belongs to
  the consuming phase's card, with its own barrel widening.

### C. `B-02-14` CLOSED; `B-02-15` AUTHORIZED

- **`B-02-14` closed at this gate:** QA's exact pin landed inside the F08 suite
  (`f08-barrel.acceptance.test.ts` — `REVIEW_ENUMS.feltStrength` is `FELT_STRENGTH_IDS` by identity,
  is not `FELT_STRENGTH_VALUES`, five §2.1 ids checked; mutant **M28** kills the alternative) and the
  F07 file was correctly left alone. The F07-gate ruling (DR-29 B ruling 1) is now enforced.
- **`B-02-15` authorized:** orchestrator commit
  `phase-02: review config, pain and late helpers [F08]` with **explicit paths only** (never
  `git add -A`; `apps/web/.vite/`, `.openidea/` and the pre-existing `.commandcode/taste/taste.md`
  modification stay out), paths `packages/shared/src/review/{config,pain,late}{,.test}.ts`,
  `packages/shared/src/index.ts`, `tests/f01/workspace-contract.test.mjs`,
  `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts`,
  `tests/phase-02/f08-review-config-pain-late-helpers/**`, the F08 reports and the PM doc updates;
  then QA's fresh-`git clone` re-check with the expected numbers recorded in the F08 gate file
  (`pnpm test` **45 files / 993 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, `pnpm build` =
  pinned baseline, `tests/f01` **75/75**, `tests/f04` **121/121**, QA Phase 02 **1995** Vitest +
  **186** `node --test`, `src` pin 49, barrel pin 97). Must close before the Phase 02 gate.

### D. Forward rule for F09 (card amendment, no scope change)

The **F09** card's "QA-owned only" line now names **both** guard files it invalidates —
`tests/f01/workspace-contract.test.mjs` (exact `src` pin 49 → **51**: `review/schemas.ts` +
`review/schemas.test.ts`) and
`tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` (exact runtime surface 97 → **103**: the
six REQ-F09-9 schema values; QA confirms the measured set). This closes the `D-01-F06-1` class gap
(a guard file missing from a card's Allowed Files) before F09 is issued. DR-30 A's rule is restated:
every feature that adds files under `packages/shared/src` or adds barrel exports invalidates both
pins — QA extends them (exact set, stricter), the card names them with the expected numbers, PM
confirms in writing at that gate.

## DR-32: F09 card omission — QA-only scoping adaptation of the F04 source scan authorized; the two F01 guard extensions confirmed

Raised at the **F09 dev report** (Known Gap 3) before QA verification. F09 delivered
`packages/shared/src/review/schemas.ts` (+ 97 colocated tests, + one barrel line, six runtime
exports) and reported three point-in-time pins red: the two named in the card, and a third the card
does **not** name — the F04 Phase-02 source scan.

### A. The omission is a PM card defect (`D-01-F06-1` class), not a developer defect

`tests/phase-02/f04-activity-and-strength-schemas/f04-source-scan.test.mjs:111-124`, the leaf
`neither module declares a second lap record or a StrengthReview record` inside
`AC-F04-9 — single definitions across the package`, runs four patterns over **every** non-test
module under `packages/shared/src` (`modulesMatching()` → `listSourceModules()`) and asserts
`deepStrictEqual(modulesMatching(pattern), [])`:

- `/\blapSchema\b/` and `/\bLapSchema\b/` still match nothing (F09 adds no lap record);
- `/\bstrengthReview/i` and `/\bRunReview\b/` now match `["review/schemas.ts"]`, because
  REQ-F09-2/REQ-F09-5 legitimately create `runReviewSchema`/`RunReview` and
  `strengthReviewSchema`/`StrengthReview` there.

The leaf's own message scopes its intent to the F04 modules ("F04 defines the logged session
only"), so the package-wide scan was always broader than the claim it feeds; F09 is simply the
first feature that makes that visible. The developer correctly did **not** touch the file (DR-10
rule 1 / DR-14 item 5) and reported it. Measured red before any QA edit:
`node --test tests/phase-02/f0*/*.test.mjs` → **185/186** (`not ok 22 - AC-F04-9 …`, leaf `not ok`
at `:111-124`, measured diff exactly `["review/schemas.ts"]`); `tests/f04/*.test.mjs` stays
**121/121** and `tests/f01` is unaffected by this leaf.

### B. Authorized adaptation — QA-only, scoping-only, plus a stricter positive pin

No assertion deleted, skipped, focused or loosened; no pattern removed from the list; no other test
file touched; no developer action, no production change.

1. **Scope only the two review patterns** to the two F04 modules: assert `/\bstrengthReview/i` and
   `/\bRunReview\b/` match neither `domain/activity.ts` nor `domain/strength.ts`, keeping the existing
   `deepStrictEqual(..., [])` shape and the same pattern list.
2. **Leave `/\blapSchema\b/` and `/\bLapSchema\b/` package-wide and byte-identical** — they match
   nothing today, and scoping them would stop the guard from catching a second lap record anywhere in
   the package (a real weakening, therefore forbidden).
3. **Add the mandatory DR-10 positive pinning assertion, package-wide:** exactly one module declares
   these names and it is `review/schemas.ts`, in definition form —
   `deepStrictEqual(modulesMatching(/export\s+(?:const|type)\s+(?:strengthReviewSchema|StrengthReview|runReviewSchema|RunReview)\b/), ['review/schemas.ts'])`.
   Definition-form rather than bare `\bName\b` so a later module that merely *imports* the type does
   not trip it while a second *definition* still does.
4. **Keep the test counts:** put the new positive assertion inside the existing leaf `it(...)`, so
   `node --test tests/f04/*.test.mjs` stays **121/121** and the Phase-02 guard run returns to
   **186/186**. If QA prefers a separate `it`, the counts become 122 / 187 and QA reports the new
   numbers — nothing else changes.
5. QA reports the measured before/after diff and PM reviews it at the F09 gate. **No
   `tests/f04/dependency-contract.test.mjs` action** (`B-02-06` closed at the F05 gate).

### C. F09's two card-named guard extensions confirmed in writing (DR-31 D restated)

- `tests/f01/workspace-contract.test.mjs` — recursive exact `packages/shared/src` file-set pin
  49 → **51** files. The dev-reported measured set is exactly the F07+F08 set plus
  `review/schemas.ts` and `review/schemas.test.ts` (`+2 / −0`, nothing removed); `tests/f01` must
  return to **75/75**.
- `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` — exact runtime-surface pin
  97 → **103** symbols. The measured diff is exactly the six REQ-F09-9 schema values
  (`painEntrySchema`, `runReviewSchema`, `strengthExerciseReviewSchema`, `strengthReviewSchema`,
  `nextDayFollowUpSchema`, `weeklyReviewSchema`); the six `*` types stay erased and must not appear in
  the runtime surface. Red before the edit: `AC-F01-10` (205/206 in the f01 suite,
  `tests/phase-02` 1994/1995).
- Both stay QA-owned, both are named in the card, both are measured red before the edit and green
  after, and neither file's own test count changes.

### D. Forward rule (cards from F09 on)

The F09 card's "QA-owned only" line now names **three** QA-owned files. Every future card must name
**every** QA guard the feature invalidates — and that includes `tests/phase-02/**` **source scans
that walk all of `packages/shared/src`**, not just the two pins. Evidence used at this gate: the dev
measured exactly one red `node --test` leaf (this one), and a grep of `tests/**` for the F09 symbol
names (`RunReview|strengthReview|StrengthReview|painEntry|PainEntry|weeklyReview|nextDayFollowUp`)
finds no other guard asserting their absence — the F01…F08 scans are per-module literal or already
updated. **F10** adds `packages/storage` only and **F11** touches `README.md`, so neither invalidates
a `tests/phase-02` scan; PM re-checks both cards at the F09 gate before they are issued.

### E. F09 state

F09 is **uncommitted** and all F09 evidence so far (the dev report) is working-tree evidence — same
class as `B-02-02`…`B-02-15`, recorded as backlog **`B-02-16`**. **No commit is authorized**:
authorization happens only at an ACCEPT gate (DR-30 B precedent). F09 has not been QA-verified yet;
rework loop **0**. *(Superseded by DR-33 D: F09 is ACCEPT and the commit is authorized.)*

## DR-33: F09 ACCEPT at rework loop 0 — guard adaptations confirmed, `D-01-F09-1` fix-authorized, `B-02-16` authorized

Raised at the **F09 gate**. QA verdict **PASS WITH NOTES**, **0 blocker / 0 major / 1 minor
`D-01-F09-1`**, 14/14 ACs PASS. Five parts.

### A. The three F09 guard adaptations confirmed in writing (DR-10 / DR-14 item 3 / DR-24 A … DR-31 D / DR-32)

PM read all three files; measured red before, green after; scoping-only, no assertion deleted,
skipped, focused or loosened; `git diff --stat -- tests/` = 3 files `+67 / −9` plus the new F09 suite;
no file's own test count changed except by the authorized additions.

1. `tests/f01/workspace-contract.test.mjs` — recursive exact `packages/shared/src` pin **49 → 51**
   (`review/schemas.ts`, `review/schemas.test.ts`; the measured set is the F08 set `+2 / −0`), floor
   `>= 51`, title/comment updated → `tests/f01` **75/75** (was 74/75).
2. `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` — exact runtime surface **97 → 103**
   via a `F09_EXPORTS` block of exactly the six REQ-F09-9 schema values spliced into the existing
   `toEqual([...].sort())`; still an exact set; the six `*` types absent → f01 suite **206/206**
   (was 205/206).
3. `tests/phase-02/f04-activity-and-strength-schemas/f04-source-scan.test.mjs` — the **DR-32 A/B
   form exactly**: `/\blapSchema\b/` and `/\bLapSchema\b/` package-wide and byte-identical; only
   `/\bstrengthReview/i` and `/\bRunReview\b/` filtered to the two F04 modules keeping
   `deepStrictEqual(..., [])` and the pattern list; the DR-32 rule 3 positive ownership pin in
   definition form **inside the same `it`** → `tests/f04` **121/121**, Phase 02 guard run 186 → **206**
   (+20 F09 guards). Guard mutants G1/G2/G3 killed, so the adaptation is stricter, not looser. No
   `tests/f04/dependency-contract.test.mjs` action.

### B. `D-01-F09-1` — fix authorized now, QA-only, **not** a rework and **not** backlogged

Defect (minor, pre-existing, **not F09 code**): `tests/phase-02/f02-units-and-date-helpers/
f02-source-scan.test.mjs:41` calls `it.each(MODULES)`, which `node:test` does not provide, so the
`describe` body throws at definition time and the four `AC-F02-10` module-existence assertions have
**never run** since the F02 commit `716c708` (the two following `it`s in that `describe` are never
registered either). `node:test` does not count a suite-definition error in `# fail`, so the run still
printed `206 / 206` and exited 0.

**Ruling: fixed now** (`B-01-06` / `B-02-06` precedent). A guard that silently does not guard
undermines the "all guards green" basis of every phase gate — the accurate form of the F02…F08 guard
claims is "counted tests + 1 suite-definition error + 4 never-registered assertions" — and the fix
strictly **adds** executed coverage, so rule 2 (never weaken) points at fixing. A rework loop on F09
(which has no F09 defect) would be the wrong instrument and would stall F10.

Terms: allowed file `tests/phase-02/f02-units-and-date-helpers/f02-source-scan.test.mjs` **only**;
replace `it.each(MODULES)(…)` with a `for (const relativePath of MODULES)` loop of `it(...)` in the
same `describe`, keeping the `assert.ok(existsSync(...))` body and message **verbatim**; nothing else
changes; the **Vitest** file `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` legitimately
keeps `it.each` and must not be edited; QA sweeps every `*.test.mjs` (`node:test`) file for
`it.each`/`test.each`/`describe.each` and reports it. **Closure condition** (evidence in the F10 test
report, recorded at the F10 gate, must be CLOSED before the Phase 02 gate): the file exits 0 with
**zero** `not ok` lines and four visible passing module subtests, the phase-02 guard run exits 0 with
zero `not ok` and total ≥ 206, and the per-file count is reported as measured (PM's count is 10 plain
`it(` + 4 `it.each` cases = **14** after the fix versus **8** registering today — QA's "8 → 11"
estimate looks low; report the measurement, do not tune to a target). No developer action, no
production change, nothing lowered or skipped. Tracked as **`B-02-17`**.

### C. New standing rule — `node --test` claims must show zero `not ok` lines

From this gate on, every `node --test` evidence line in a QA or feature report must include a check
for `not ok` (a grep, not only the exit code and the `# tests / # pass / # fail` summary), because
`node:test` masks **suite-definition** errors: the summary can print a full pass count with exit 0
while a whole `describe` never registered. This is how `D-01-F09-1` was found. Applies to the phase
gate too (standing gate checks: 8 `Done` lines, four-environment `pnpm test`, and now zero `not ok`).

### D. `B-02-16` authorized

F09 is uncommitted and every F09 number is working-tree evidence. Because the gate is **ACCEPT**, the
orchestrator commit `phase-02: review schemas [F09]` is authorized — **explicit paths only**, never
`git add -A` (so `apps/web/.vite/`, `.openidea/` and the pre-existing `.commandcode/taste/taste.md`
modification stay out): `packages/shared/src/review/schemas{,.test}.ts`, `packages/shared/src/index.ts`,
`tests/f01/workspace-contract.test.mjs`, `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts`,
`tests/phase-02/f04-activity-and-strength-schemas/f04-source-scan.test.mjs`,
`tests/phase-02/f09-review-schemas/**`, `tests/phase-02/f02-units-and-date-helpers/
f02-source-scan.test.mjs` **only if** the authorized `D-01-F09-1` fix lands before the commit
(otherwise it ships with the F10 commit), the F09 reports and the PM doc updates. Then QA's fresh
`git clone` re-check: install 0, lint 0, typecheck **8** `Done`, `pnpm test` **46 files / 1090 tests**
×4 `NODE_ENV`, format 0, build = pinned baseline, `test:e2e` 0, `tests/f01` **75/75** (`src` pin
**51**), `tests/f04` **121/121**, `tests/f02`…`tests/f07` green, QA Phase 02 Vitest **2291/2291**
(f09 **296**), QA Phase 02 `node --test` **206 counted / 206 pass** plus the `AC-F02-10` line if the
fix has not landed (zero `not ok` if it has), barrel pin **103**. Must close before the Phase 02 gate.

### E. F10 / F11 re-check (DR-32 D duty) and note rulings

F10 (`packages/storage/src/{types,adapter,merge,index}.ts`) invalidates **no** `tests/phase-02` scan
(the only reference is the lockfile importer list, satisfied because REQ-F10-1 keeps the package
dependency-free) and already names `tests/f01/**` in its QA-owned line; F11 (`README.md`) requires
`tests/f07` **56/56 with no edit**, i.e. the suite is the guard. **Neither card needs amendment.**

Notes ruled: N1 (no red-first possible; bite proven by 9/9 mutants) accepted; N2 (`painLabel: 'none'`
with entries accepted when `painLevel` follows — one-direction rule, pinned as accepted; the Phase 7B
form derives both) accepted; N3 (`skipReason` without `skipped: true`, `completionReason` with
`as_planned` accepted — literal single-direction readings) accepted; N4 closed by `B-02-16`; N5 →
the standing rule in C; N6 (≈60,000 seeded property cases) accepted; N7 confirmed by the PM file
review in A. `B-02-08`'s F09 decider is answered: F09 keeps plain semantic labels
(`painLabel`/`painLevel` are F07 enum schemas), `safeTextSchema(200)` on all three notes and a plain
bounded `StrengthExerciseReview.exerciseId` (literal REQ-F09-4) — no new backlog action.

## DR-34: F10 ACCEPT at rework loop 0 — guard adaptation and `B-02-17` fix confirmed, notes N1–N6 ruled, `B-02-19` authorized

Raised at the **F10 gate**. QA verdict **PASS WITH NOTES**, **0 blocker / 0 major / 0 minor**,
10/10 ACs PASS; **14 mutants / 14 killed**; F10 QA **80** Vitest ×3 + **33** `node --test` ×3,
Phase 02 QA Vitest **2371/2371** (47 files) and the guard run **245/245 with zero `not ok`**
lines; `tests/f01` **76/76**; root `pnpm test` **49 files / 1140 tests** ×4 `NODE_ENV`;
`pnpm typecheck` **8** `Done`; `pnpm build` = pinned baseline. Five parts.

### A. The two QA test edits confirmed in writing (DR-10 / DR-14 item 3 / DR-16 / DR-33 B)

PM read both files; scoping-only and stricter, no assertion deleted, skipped, focused or
loosened.

1. `tests/f01/workspace-contract.test.mjs` — the **DR-14 item 3 adaptation for
   `packages/storage`** exactly as the card's §"Test-Only Requirements" authorizes: the
   placeholder block excludes `shared` and `storage` (`PLACEHOLDER_PACKAGES`); a new
   `packages/storage — DR-14 positive pinning (F10)` block adds **6** `it`s (manifest contract +
   dependency-free per **DR-16**; `tsconfig` `extends` + `noEmit`; `src/index.ts` a relative
   re-export barrel with `./types`/`./adapter`/`./merge` pinned positively, no `PACKAGE_NAME`,
   no `import`; `index.test.ts` as the barrel test; the exact flat **8-file** `src` set; no
   `@coach/`/`node:`/`zod`/`dexie` import in any `src` module). The four remaining placeholder
   packages keep their Phase 01 assertions verbatim; the dependency guards still require
   `packages/storage` empty. Red before (`tests/f01` 73/75) → **76/76**, 0 `not ok`; the file's
   own count stays 55.
2. `tests/phase-02/f02-units-and-date-helpers/f02-source-scan.test.mjs` — the **`B-02-17` /
   `D-01-F09-1` fix** landed per the authorized terms (`it.each(MODULES)` → a `for` loop of `it`
   in the same `describe`, body and message verbatim, comment added): **before** 8 tests + 1
   `not ok` line (`it.each is not a function`), **after** `# tests 14 / # pass 14 / # fail 0`
   with **0 `not ok`** lines and four visible passing module subtests; the measured count **14**
   equals PM's prediction, so nothing was tuned. QA's sweep finds no remaining `.each` call site
   in any `*.test.mjs`; the 32 Vitest `.ts` files legitimately keep `it.each` (the
   `f01-…/barrel.test.ts` file was not edited).

### B. `B-02-17` CLOSED

Closed before the F10 gate as DR-33 B required (per-file **14**, phase-02 guard run 245/245 with
zero `not ok`). Not a rework; F09 does not reopen. The F02 guard's four `AC-F02-10`
module-existence assertions now actually execute.

### C. PM rulings on the QA notes

- **N1 (tests/f01 measured 76/76, not 75/75) — accept 76/76.** Arithmetic:
  75 − 5 retired placeholder `it`s + 6 positive `it`s = 76 (the `packages/shared` replacement
  also went 5 → 6 in F01); every retired assertion has a stricter replacement; the file's own
  count is unchanged; QA reported the measurement rather than tuning to a target. **No re-merge.**
- **N2 (instant-grammar leniency — `YYYY-MM-DDTHH:MMZ` without seconds accepted) — accepted
  as-is.** Leniency only: every `isoDateTimeSchema`-valid instant is accepted and ordered
  correctly (126-instant corpus), and card §Risks is the contract — Phase 5/13 callers validate
  with the shared zod schemas first. Recorded in **`B-02-18`**.
- **N3 (fractions beyond 3 digits collapse to ms; equal instants fall to the tie rule) —
  accepted as-is.** REQ-F10-6 requires instant comparison, not sub-millisecond resolution; no
  Phase 2 schema emits sub-ms `updatedAt`. Recorded in **`B-02-18`**.
- **N4 (within-input duplicate ties have no tombstone preference) — accepted as-is.** The
  literal reading of REQ-F10-6 rules 4–5 and DR-16; the property invariant was written against
  the collapsed side winners.
- **N5 (`isTombstone` is the literal `deletedAt !== null`, so a runtime `undefined` reads as a
  tombstone) — accepted as-is.** The literal REQ-F10-6 definition, pinned by a documented test.
- **N6 (three QA-side test-expectation errors corrected during the first run) — accepted.** All
  in QA's own files; no implementation defect, no delivered assertion moved; bite proven by
  14/14 mutants.

### D. `B-02-19` authorized; `B-02-18` opened

F10 is uncommitted (all evidence is working-tree evidence). Because the gate is **ACCEPT**, the
orchestrator commit `phase-02: storage adapter and merge [F10]` is authorized — **explicit paths
only**, never `git add -A` (so `apps/web/.vite/`, `.openidea/` and the pre-existing
`.commandcode/taste/taste.md` modification stay out): `packages/storage/src/{types,adapter,merge,index}{,.test}.ts`,
`tests/f01/workspace-contract.test.mjs`,
`tests/phase-02/f02-units-and-date-helpers/f02-source-scan.test.mjs`,
`tests/phase-02/f10-storage-adapter-and-merge/**`, the F10 reports and the PM doc updates —
`packages/storage/package.json` and `pnpm-lock.yaml` are **unchanged** and must not be
committed. Then QA's fresh `git clone` re-check: install 0, lint 0, typecheck **8** `Done`,
`pnpm test` **49 files / 1140 tests** ×4 `NODE_ENV`, format 0, build = pinned baseline,
`pnpm test:e2e` 0, `tests/f01` **76/76**, `tests/f04` **121/121**, `tests/f02`…`tests/f07` green, QA
Phase 02 Vitest **2371/2371** (f10 **80**), QA Phase 02 `node --test` **245/245 with zero
`not ok`**, barrel pin **103**, `packages/shared/src` **51** files. Must close before the
Phase 02 gate. **`B-02-18`** (non-blocking) records N2/N3 for the Phase 5 local-adapter card and
the Phase 13 Drive card.

### E. F09 commit observation and F11 re-check

QA's environment line records branch head `45161f2 phase-02: review schemas [F09]`, so the F09
commit exists and the `B-02-17` fix shipped with the F10 working tree (not in that commit),
exactly as authorized. **`B-02-16`'s fresh-clone re-check is still outstanding** (it may cover
`B-02-02`…`B-02-16` in one clone if the earlier feature commits are in the branch; PM cannot
verify without git access). **F11** (`README.md` only) still invalidates no guard: `tests/f07`
**56/56 with no edit** is its AC, and the card needs no amendment. `B-02-08`/`B-02-12` gain no
new member from F10 (no free-text field, no enum). No card amendment at this gate.

## DR-35: F11 ACCEPT at rework loop 0 — `D-01-F11-1` QA-only fix authorized, notes N1–N4 ruled, `B-02-20`/`B-02-21` authorized

Raised at the **F11 gate** (`docs/reports/phase-02/features/F11-readme-phase2-refresh-gate.md`).
QA verdict **PASS WITH NOTES**, **0 blocker / 0 major / 1 minor `D-01-F11-1`** (a pre-existing
QA-owned F01 guard, **not** F11 code); **6/6 ACs PASS**; F11 QA **19/19** `node --test` ×3 with
zero `not ok` (7 acceptance tests + 12 negative controls, biting on the committed Phase 01
README fixture); `tests/f07` **56/56 with `tests/**` untouched before QA's own files**; README
diff `21 11` in the three permitted regions only; root gauntlet green in the working tree and in
a fresh clone at `5db4d7e` (install 0, lint 0, typecheck **8** `Done`, `pnpm test` **49 files /
1140 tests** ×4 `NODE_ENV`, format 0, build = pinned baseline, `test:e2e` 0, `tests/f01`…`f07`
**512/512**, QA Phase 02 Vitest **2371/2371**, Phase 02 node guards **264/264** in the working
tree). Four parts.

### A. F11 ACCEPT — the evidence and the scope

All six ACs pass with automated evidence. The QA guard
`tests/phase-02/f11-readme-phase2-refresh/f11-readme-phase2.test.mjs` pins the three permitted
regions positively and re-asserts the unchanged sections, the 16-anchor section order, the exact
11-script `pnpm` inventory in both directions, the single negated `.env` sentence, localhost-only
URLs, real `@coach/*`/`--filter` targets, the owner-only deploy boundary and the Phase 9 e2e
notice; its 12 negative controls reject every class of dishonest or out-of-scope README edit.
Both dev-report assumptions are the honest reading of REQ-F11-1/REQ-F11-3 and are accepted
("four placeholder packages", later phases `Phases 3–11`); the Phase 2 QA runner stays
undocumented (REQ-F11-3 / DR-21). No `tests/f07` adaptation was needed or made; README is `*.md`
(Prettier-ignored) so no formatting fallout.

### B. `D-01-F11-1` — fixed now, QA-only, scoping-only → `B-02-20` (not a rework, not backlogged)

`tests/phase-02/f01-record-envelope-and-ulid/f01-vite-ignore-config.test.mjs` (committed
`e1eae9e [F01]`, QA-owned) fails **only in a fresh clone** (12/14, 243/245, 1 `not ok`):
(a) `the cache directory is still present and non-empty (not deleted by any agent)` asserts
`existsSync(apps/web/.vite)` — an untracked git-ignored Vite cache cannot exist in a clone; and
(b) `git check-ignore matches apps/web/.vite through the .vite/ .gitignore line` probes
`apps/web/.vite` **without a trailing slash**, which exits 1 for a non-existent path against a
directory-only pattern (`apps/web/.vite/` exits 0 → `.gitignore:10:.vite/` — **the configuration
is correct, the probe form is wrong**). Working tree with the cache present is 14/14 and
264/264. **Authorized terms (one file, QA-owned; no developer action, no
production/config/`.gitignore`/root-script change, no `tests/f07` or F11-suite edit):**

1. the cache-presence test becomes **working-tree-aware** — cache present: every current
   assertion verbatim (`existsSync`, `isDirectory`, non-empty walk, `deps/_metadata.json`, a
   generated `.js` bundle); cache absent (a clone): the test still **runs and passes** (no
   `skip`/`todo`, no vacuous early return) and asserts a real invariant (recommended:
   `git ls-files apps/web/.vite` is empty), with the branch taken visible in the test name or
   assertion message. The DR-22 rule stands: no agent creates, deletes or edits the cache;
2. the ignore-rule probe becomes **path-existence-independent** — trailing-slash directory form
   (`apps/web/.vite/`) and/or `--no-index`, keeping the three probes' coverage and the
   `.gitignore:\d+:\.vite/` line-format pin; the sibling "nine Phase 01 patterns" test, the
   `.openidea` pin, the `AC-F01-15`/`AC-F01-17` describes stay **byte-identical**;
3. a **bite proof in the clone** — the fixed assertion still fails when the `.vite/` line is
   removed from `.gitignore`;
4. **closure before the Phase 02 gate**: in a fresh clone at a HEAD containing F11 + the fix,
   `f01-vite-ignore-config` exits 0 with `# fail 0` and **0 `not ok`**, the whole Phase 02 guard
   run is **264/264 with zero `not ok`** (245 + 19), the working tree returns the same counts,
   and the per-file count is reported as measured (default 14 — assertion-level change inside
   two existing `it`s). Not a rework loop; F11 does not reopen; same class as `D-01-F09-1`.

### C. PM rulings on the QA notes (N1–N4)

- **N1 (two 10,000-case property suites timed out at the 5 s default under concurrent load;
  2369/2371 in one run, isolated ×3 → 2371/2371)** — **accepted as-is, no Phase 2 test edit.**
  A harness-load observation in the documented sequential usage, not an F11 effect. **The phase
  regression runs the phase-02 Vitest runner isolated** (not concurrent with `pnpm build` and
  the phase-01 suites). Recorded non-blocking in **`B-02-22`**.
- **N2 (F11 uncommitted)** — expected; the commit is now **AUTHORIZED** → **`B-02-21`**. PM
  assigns `B-02-20` to the `D-01-F11-1` fix (it closes first) and `B-02-21` to the F11 commit +
  fresh-clone re-check (QA's suggestion of a single `B-02-20` is not used). Recommended order:
  commit F11 → QA fix → commit the fix → QA fresh-clone re-check at that HEAD.
- **N3 (`D-01-F11-1` is a QA-owned test defect, QA correctly did not edit it mid-pass)** —
  confirmed; the fix is authorized under B above.
- **N4 (every dev-report claim reproduced, `git diff --stat` README-only)** — accepted.

### D. `B-02-20`/`B-02-21` authorized, `B-02-22` opened, F11 card QA-owned line amended

- **`B-02-20`** — QA-only fix of `f01-vite-ignore-config.test.mjs`, terms in B, must close
  before the Phase 02 gate.
- **`B-02-21`** — orchestrator commit `phase-02: README Phase 2 refresh [F11]`, **explicit paths
  only**, never `git add -A` (so `apps/web/.vite/`, `.openidea/` and the pre-existing
  `.commandcode/taste/taste.md` modification stay out): `README.md`,
  `tests/phase-02/f11-readme-phase2-refresh/**`, the F11 reports and the PM doc updates; then,
  after the QA fix, commit `phase-02: clone-safe f01 vite-ignore guard [gate]`:
  `tests/phase-02/f01-record-envelope-and-ulid/f01-vite-ignore-config.test.mjs`, the QA
  test-report addendum and the PM doc updates. Then QA's fresh-clone re-check at that HEAD:
  clone clean; install 0; lint 0; typecheck **8** `Done`; `pnpm test` **49 files / 1140 tests**
  ×4 `NODE_ENV`; format 0; build = pinned baseline; `test:e2e` 0; `tests/f01` **76/76**,
  `tests/f02` 38/38, `tests/f03` 76/76, `tests/f04` **121/121**, `tests/f05` 89/89, `tests/f06`
  56/56, `tests/f07` 56/56; QA Phase 02 Vitest **2371/2371** (47 files, isolated); QA Phase 02
  `node --test` **264/264 with zero `not ok`** (incl. `f01-vite-ignore-config` **14/14**,
  `f02-source-scan` **14/14**); F11 suite **19/19**; barrel pin **103**; `packages/shared/src`
  **51** files; `packages/storage` 4 files / 51 tests; the clone's README is the **Phase 2**
  README. A single combined commit is acceptable only if the clone is at a HEAD containing both.
- **`B-02-22`** — non-blocking: 10,000-case property suites at the 5 s Vitest default under
  concurrent load (a QA-owned `testTimeout` bump is a later card); the Phase 02 regression runs
  the phase-02 runner isolated.
- **`B-02-02`/`B-02-03`/`B-02-04`/`B-02-07`/`B-02-09`/`B-02-11`/`B-02-13`/`B-02-15`/`B-02-16`/
  `B-02-19`** — still open and **blocked only by `D-01-F11-1`**: in the clone at `5db4d7e` every
  expected cumulative number matched **except** the Phase 02 node guard run (243/245). One
  clone at the post-fix HEAD closes all ten together with `B-02-20`/`B-02-21`. They must close
  before the Phase 02 gate. **`B-02-05`/`B-02-08`/`B-02-10`/`B-02-12`/`B-02-18`** unchanged
  (F11 is docs-only: no new free-text field, enum, schema or storage behaviour).
  **`B-01-01`/`B-02-01`/`B-02-06`/`B-02-14`/`B-02-17`** closed, not reopened.
- **F11 card QA-owned line amended** (PM-owned file) to name
  `tests/phase-02/f01-record-envelope-and-ulid/f01-vite-ignore-config.test.mjs` for the
  authorized fix — the `D-01-F06-1` class prevention. No requirement, AC or scope change.

## DR-36: Phase 02 gate — full regression PASS at `1984cef`, twelve backlog items closed, notes N-R-01–N-R-08 ruled, owner gate required

Raised at the **Phase 02 gate** (`docs/reports/phase-02/phase-gate.md`), on QA's
`docs/reports/phase-02/phase-regression-report.md` (verdict **PASS**, 0 defects, clean clone at
`1984cef072eeff01b86b13ccc9ec934a04e5bee1`, branch `phase-02-shared-schemas`). Six parts.

### A. Feature gates — all eleven ACCEPT

F01, F02, F03, F04, F05, F06, F07, F09, F10, F11 at rework loop **0**; **F08 at rework loop 1**
(round 1 SEND BACK on `D-01-F08-1`, closed in rework 1 and re-verified **unedited** in round 2).
No feature in Phase 02 is open, blocked or red. Phase defects: **0 blocker / 0 major / 0 minor
open** across the eleven gates — `D-01-F04-1` (F04) closed via `B-02-06` in F05, `D-01-F09-1`
(F09) via `B-02-17` in F10, `D-01-F11-1` (F11) via `B-02-20` in the gate commit; `D-01-F08-1` by
rework 1. Every QA guard adaptation was PM-confirmed in writing (DR-14/DR-24…DR-35).

### B. Regression — PASS

Clean clone at `1984cef`, `git status --porcelain` 0 lines before and after every command:
`pnpm install --frozen-lockfile` 0; `pnpm lint` 0; `pnpm typecheck` 0 with **8** `Done` lines
(`B-01-01` standing check); `pnpm test` **49 files / 1140 tests** under `NODE_ENV` unset,
`development`, `test` and `production`; `pnpm format:check` 0; `pnpm build` = the pinned
baseline (`dist/index.html` 0.57 kB, CSS 7.22 kB, JS 348.14 kB │ gzip 108.18 kB, PWA artifacts,
precache 7 entries / 347.71 KiB); `pnpm test:e2e` 0 (Phase 9 notice);
`wrangler deploy --dry-run` 0 (no deploy). Phase 01 durable suites **512/512** (`tests/f01`
**76/76**, `f02` 38/38, `f03` 76/76, `f04` **121/121**, `f05` 89/89, `f06` 56/56, `f07` 56/56) —
all with **zero `not ok`** lines (DR-33 C). Phase 02 QA layers: `node --test tests/phase-02` ×3 →
**264/264 with zero `not ok`** (`f01-vite-ignore-config` **14/14** in a clone without
`apps/web/.vite`, `f02-source-scan` **14/14**, F11 suite **19/19**); isolated Phase 02 Vitest
runner ×3 (+ production) → **47 files / 2371 tests**. Plus QA's own spec-derived probe:
**213 assertions / 0 failures** across four host timezones. No deploy, secret or production
credential was used; no `.env`, secret or health data exists in the phase.

### C. Twelve backlog items CLOSED on the regression evidence

`B-02-02`, `B-02-03`, `B-02-04`, `B-02-07`, `B-02-09`, `B-02-11`, `B-02-13`, `B-02-15`,
`B-02-16`, `B-02-19`, `B-02-20`, `B-02-21` — each was a "feature uncommitted at gate time" or the
authorized `D-01-F11-1` guard fix, and each closure condition is the fresh-clone re-check. All
twelve shipped in branch commits `e1eae9e` (F01) … `1984cef` (the guard fix), and the clone at
`1984cef` reproduces **every** expected cumulative number, so the single clone closes all twelve
together exactly as DR-35 D anticipated. The measured HEAD numbers are equal to or a strict
superset of each feature-era expectation; the only two count deltas are the PM-accepted,
*stricter* guard adaptations (`tests/f01` 75 → 76 = DR-34 A positive pinning; `tests/f04` 120 →
121 = DR-27 A DR-26 B adaptation). Nothing was deleted, skipped or lowered anywhere.

### D. PM rulings on the regression notes N-R-01–N-R-08 (no action)

- **N-R-01** (`tests/f01` 76, `tests/f04` 121 supersede the feature-era 75/120) — **accepted**;
  both are PM-accepted stricter adaptations (DR-34 A, DR-27 A), measured not tuned.
- **N-R-02** (guard run is 264 at HEAD; 206 at F01, 245 at F10, +19 F11) — accepted; every
  earlier gate figure is a strict subset of today's run.
- **N-R-03** (`Ignored build scripts: esbuild, workerd`; `@cloudflare/workers-utils` unmet peer
  notice) — accepted as the already-recorded non-fatal pnpm notices (`B-01-03`, `B-01-05`,
  DR-08); no action.
- **N-R-04** (the only `zod@4.6.6` in the lockfile is `miniflare`'s transitive dev copy) —
  accepted; both workspace importers (`apps/web`, `packages/shared`) resolve `4.6.7`, so DR-14's
  "one resolved copy" holds for the code under test.
- **N-R-05** (`pnpm test:e2e` is the honest Phase 9 placeholder; no 375 px/offline check applies)
  — accepted; Phase 02 has no UI (DR-13 C, `OA-01`…`OA-03` were discharged at the Phase 01
  review).
- **N-R-06** (Phase 02 Vitest runner run isolated; the `B-02-22` timeout risk did not
  reproduce) — accepted; the isolated-run rule (DR-35 C) is confirmed as the standing practice.
- **N-R-07** (`Scope: 8 of 9 workspace projects`) — accepted; the ninth project is the root
  package, which has no `typecheck` script by contract (DR-20 / `B-01-01`).
- **N-R-08** (`.openidea/` untracked and `.commandcode/taste/taste.md` modified in the working
  repo) — accepted; both are outside Phase 02 scope, absent from all twelve Phase 02 commits and
  from the clone; no agent touched them.

### E. Non-blocking backlog carried forward (unchanged, each owned by a later card)

`B-02-05` (`ai.provider`/`ai.model` empty-string + control chars; `UserSettings.timezone` without
IANA validation → Phase 9 Settings UI / Phase 21 AI-provider card), `B-02-08` (`StrengthExercise
.exerciseId`/`name`, the F05 plain-bounded free-text fields, the F06 `Adjustment.params` string
values → F09 (**decided** in F09: plain semantic labels, `safeTextSchema(200)` on the three
notes — DR-33 E N2), Phase 4 `parseTemplate`, Phase 8 diff/undo UI), `B-02-10` (`Plan.version`
no upper bound; `progression.*.peakKm`/`stepKm` PM defaults → Phase 4 planner card), `B-02-12`
(duplicated module-private enum literals in the F06 modules → Phase 8 rule-engine card),
`B-02-18` (`mergeRecords` instant-grammar leniency and millisecond resolution → Phase 5
local-adapter / Phase 13 Drive-sync cards), `B-02-22` (two 10,000-case property suites at the
Vitest 5 s default under concurrent load → mitigated by running the phase-02 runner isolated; a
QA-owned `testTimeout` bump is a candidate later card). None blocks the gate; none is waived —
each is recorded against the card that must decide it. `B-01-01`, `B-02-01`, `B-02-06`,
`B-02-14`, `B-02-17` and the twelve items in C stay closed and are not reopened.

### F. Phase gate — owner gate REQUIRED, `awaiting_owner`

`docs/reports/phase-02/phase-report.md` and `docs/reports/phase-02/phase-gate.md` written;
`state.md` set to **`awaiting_owner`**; `status.md`, `docs/reports/backlog.md`,
`docs/reports/owner-actions.md`, `memory-bank/activeContext.md` and `memory-bank/progress.md`
updated. **PM did not write `OWNER_APPROVED.md`; the branch is not merged and not tagged.**
Milestone tag: **not yet** — `m1-ready` becomes eligible only after Phase 11 owner approval. The
owner review carries no new manual browser check (Phase 02 is pure data code: no network, no UI,
no Dexie, no secrets, no training data leaving the device); it carries one confirmation item,
**`OA-05`** — confirm or override the recorded Phase 02 contract defaults (DR-18 field-level
defaults incl. the required `AgentOutput.schemaVersion: 1` and the `Template` slug `id`; DR-20
`B-01-01` disposition; DR-22 three-line root-config ignore amendment; DR-14 `zod ^4.6.7` in
`packages/shared` only). Phase 03 may not start until
`docs/reports/phase-02/OWNER_APPROVED.md` exists.

## DR-37: Phase 3 — `packages/fitness` stays dependency-free, one frozen config object, units and rounding

Phase 03 planning record (`docs/reports/phase-03/plan.md`, written after the Phase 02 owner
approval of 2026-12-17).

- **No new dependency.** `packages/fitness/package.json` and `tsconfig.json` are **unchanged**:
  no `zod`, no `@coach/shared`, no `dexie`, no `node:` builtins, no test library beyond the root
  tooling. `tests/f01/workspace-contract.test.mjs` (dependency-free placeholder assertions) and
  `tests/f04/dependency-contract.test.mjs` (the `packages/fitness` lockfile importer must stay
  `{}`) therefore keep holding. Phase 3 needs no `pnpm install`.
- **Structural input types instead of schema imports.** `RunResultLike`,
  `VolumeReadinessProfile` and `VolumeReadinessConstraints` are minimal local interfaces that the
  real `RunResult` / `FitnessProfile` / `Template.constraints` satisfy without a cast (the
  `packages/storage` DR-16 precedent and F08's `PainEntryLike`). Workspace links and a `zod`
  dependency are out of scope; a later card that wants them needs its own record.
- **One threshold object.** `packages/fitness/src/config.ts` is the only place a threshold lives:
  `baselineWindowWeeks: 8`, `realisticMaxRate: 0.15`, `ambitiousMaxRate: 0.30`,
  `bGoalRates: [0.10, 0.15, 0.20, 0.25, 0.30]`, the six pace fractions (`0.74`/`0.59`/`0.88`/
  `0.98`/`1.05`), the smoothing weights (`0.7`/`0.3`), `bisectionIterations: 200`, the bracket
  bounds `1 s`/`172 800 s`, and `predictionDistancesM: [5000, 10 000, 21 097.5, 42 195]`
  (§3.3/§3.3b and Appendix C are the source of every value). The object is frozen at every level;
  its **types are widened** (`number`, `readonly number[]`) so `feasibility` and the QA suites can
  pass `{ ...FITNESS_CONFIG, … }` and still typecheck. A QA source scan fails if any module repeats
  one of those numbers as a threshold literal.
- **Signatures are the prompt's.** `vdotFromResult(distance_m, time_s)`,
  `equivalentTime(vdot, distance_m)`, `trainingPaces(vdot)`, `selectBaselineVdot(results, now)`,
  `smoothVdot(old, measured, isRace)`, `volumeReadiness(profile, templateConstraints,
  weeksAvailable)`; only `feasibility(currentVdot, goalDistance, goalTime, weeksAvailable,
  config = FITNESS_CONFIG)` takes the config the prompt names. No extra export is invented (no
  `predictedTimes`, no `riegel`, no `pacesForGoal`).
- **Units and rounding** (AGENTS.md: meters, seconds, seconds per km, integer; format only in the
  UI): VDOT, `neededGain`, `neededRate` and `smoothVdot` return **unrounded** numbers;
  `equivalentTime` and every `*Time_s` return **whole seconds** (round half-up); every pace is an
  **integer s/km** (half-up). `RangeError` with the offending value named for non-finite,
  non-positive or out-of-range input (DR-18 sanity bounds: distance ≤ 200 km, time ≤ 604 800 s,
  km ≤ 200); never `NaN`, never `Infinity`, never a silent clamp. No English text in the package —
  `feasibility.label` is the id `realistic | ambitious | unlikely`.
- **Purity is unchanged from AGENTS.md:** no `Date.now`, no argument-less `new Date()`, no
  `Date.parse`, no `Math.random`, no `crypto`, no `fetch`, no `console.`, no `process`, no
  ambient `NODE_ENV`/`TZ`/locale read, no `any`, no `eval`/`Function(`. `now` is always passed in;
  the bisection iteration count comes from the config, so the output is deterministic.

## DR-38: Phase 3 PM contract defaults where the prompt is silent or the Appendix is 2-dp rounded

Recorded and revisitable; each item keeps every Appendix C number inside its own stated tolerance
(times 1 s, VDOT 0.05, paces 2 s/km) — nothing is loosened. A later card may tighten any item with
its own card + record; the owner may override at the phase review (`plan.md` §"Owner Decisions
Needed").

1. **Appendix C vectors are assertions of compositions, not of the rounded label.** Appendix C
   prints VDOT to two decimals (`29.72`, `37.90`), which loses up to ~3 s on a marathon equivalent
   (the printed 4:51:56 is 4:51:59 if the rounded 29.72 is fed to the bisection; the 4:30:23 B-goal
   row drifts ~2 s the same way). The card form is therefore
   `equivalentTime(vdotFromResult(21097.5, 8542), d)` / `feasibility(vdotFromResult(21097.5,
   8542), …)` against the printed numbers, with the measured VDOT separately asserted within 0.05
   of the printed value. The alternative (rounding VDOT to 2 dp before every downstream call) would
   make the printed marathon time unreachable inside 1 s and force a tolerance change, so it is
   rejected. If a row still misses by more than 1 s in the card form, that is a defect report:
   the phase escalates instead of widening the tolerance.
2. **§3.3's label table overlaps at 0.15 and 0.30** (`<= 0.15` realistic, `0.15 to 0.30`
   ambitious, `> 0.30` unlikely). Reading: `neededRate <= realisticMaxRate` → `'realistic'`;
   `<= ambitiousMaxRate` → `'ambitious'`; otherwise `'unlikely'`. A negative or zero rate (goal
   already within reach) is `'realistic'`. Both sides of both boundaries are pinned by the F05 ACs.
3. **`now` for the baseline rule is a local calendar date** (`YYYY-MM-DD`, the Phase 2
   `localDateSchema` grammar), never an instant, so the package stays clock- and timezone-free. The
   8-week window is **inclusive on both ends** (`now - 56 days <= date <= now`), computed from
   validated calendar components (`Date.UTC` arithmetic; no `Date.parse`, so `2026-02-30` throws
   instead of rolling over — the `D-01-F08-1`/`B-02-18` lesson). An invalid `now` or `date` throws
   `RangeError` naming the value.
4. **`volumeReadiness` inputs.** `Template` (Phase 2) carries `constraints` and both progressions
   but no resolved peak week, so the caller passes `peakWeeklyKm` (the peak-week volume it resolved;
   44 km for the §4.1 template = long 30 + quality 14), `peakLongRunKm`
   (`progression.long.peakKm`) and `longRunStepKm` (`progression.long.stepKm`, ~1 km/week per
   Appendix B) on top of the three `constraints` fields §3.3 names. The long-run ramp is linear
   km/week (the template's own step), while the +10 % rule governs the weekly **total**.
   `peakLongRunShare > allowLongRunShareAbove` (strict) sets both `longRunShareExceedsLimit` and
   `longRunRampAllowed` — the §3.3 "explicit template flag"; it is **reported, never applied**
   (`ready` is unaffected), because the warning/compression behavior is Phase 4's. A volume ramp
   that does not fit stays `volumeReady: false` even when the flag is set: the 10 % rule is never
   silently relaxed. `avgWeeklyKm4w: 0` with a rising target is a `RangeError` (division by zero
   would otherwise be `Infinity` weeks) — Phase 4 owns seeding a starting volume.
5. **Baseline selection details.** The `stale` fallback takes the most recent result of **any**
   kind (the spec says "the most recent result") — ties prefer the higher VDOT, then the earlier
   array index; the measured candidate winner is the highest VDOT, ties prefer the later date, then
   the earlier index. No results at all → `null` (there is no estimate to report). A result dated
   after `now` is ignored entirely (never a candidate, never the fallback): it is corrupt data, and
   ignoring it is deterministic. `confidence` is `'measured'` only for the in-window all-out winner.
6. **`equivalentTime` bracket and output.** Bisection over `t ∈ [1 s, 172 800 s]` for exactly
   `bisectionIterations` (200) steps — the §3.2 instruction, no Newton and no table — with the
   result rounded half-up to whole seconds. A target VDOT outside the bracket (faster than the
   bracket can express, or a marathon slower than 48 h) throws `RangeError` naming `vdot` and
   `distance_m`; there is no clamp and no early exit.
7. **No Riegel, no `predictedTimes`.** Appendix C lists Riegel "for comparison only; the app uses
   VDOT", so no Riegel function exists. The four predicted times are four `equivalentTime` calls;
   the result screen that shows them (with the "model estimates" caveat, the B-goal table and the
   HR check) is Phase 9, and `trainingPaces` returns numbers, not `7:23` strings.
8. **`trainingPaces` naming.** `easySlow` is the 59 % end (slower, larger s/km) and `easyFast` the
   74 % end — Appendix C prints the range `fast-slow`; `marathon` is
   `equivalentTime(vdot, 42 195) / 42.195`, rounded half-up. Exactly six keys, no seventh pace.

## DR-39: Phase 3 test layout, the `tests/f01` guard adaptation, and the gate rules

- **Developer tests** are colocated (`packages/fitness/src/*.test.ts`) and are discovered by the
  root `pnpm test` (`packages/*` project) — no root `vitest.config.ts` change.
- **QA tests** live in `tests/phase-03/fNN-<slug>/**` with a **QA-owned**
  `tests/phase-03/vitest.config.ts` (the DR-21 pattern), run as
  `pnpm vitest run --config tests/phase-03/vitest.config.ts` and **isolated** from `pnpm build` /
  the Phase 01 suites (DR-35 C). File/registry guards, if any, are `*.test.mjs` under
  `node --test` and must report **zero `not ok`** lines (DR-33 C). QA imports the modules under test
  by relative path (`packages/fitness/src/...`); `@coach/*` is not a root dependency.
- **The one invalidated guard: `tests/f01/workspace-contract.test.mjs`.** `packages/fitness` is
  currently pinned as a Phase 01 placeholder (five assertions: manifest contract, `tsconfig`,
  `src/index.ts` === `export const PACKAGE_NAME = '@coach/fitness';\n`, the colocated
  `PACKAGE_NAME` test, `src` === exactly `index.ts` + `index.test.ts`). **QA-only and
  scoping-only** (DR-14 item 3 / DR-34 A terms): in F01 those five retire for `packages/fitness`
  only and are replaced by positive pinning — manifest contract kept **and** dependency-free,
  `tsconfig`, `src/index.ts` a barrel of relative re-exports with no `PACKAGE_NAME`,
  `src/index.test.ts` as the barrel test, the exact `src` file set, and "no module imports another
  workspace package, a node builtin or a Phase 2 dependency". The exact set grows **6 → 8 → 10 →
  12 → 14 → 16** over F01…F06; PM confirms the arithmetic in writing at each gate and QA reports
  the **measured** count. The other packages' assertions are byte-identical; nothing is deleted,
  skipped or loosened. The developer never edits `tests/**`; a red point-in-time pin is stopped and
  reported (DR-10 rule 1 / DR-14 item 5).
- **No other guard is invalidated — re-checked at phase start:** `tests/phase-02/f02-source-scan`
  and `tests/phase-02/f04-activity-and-strength-schemas/f04-source-scan` walk
  `packages/shared/src` only; `tests/f04/dependency-contract.test.mjs` requires the
  `packages/fitness` lockfile importer to stay `{}` (guaranteed by DR-37);
  `tests/f01/clean-clone.test.mjs` only counts "at least one test file per package";
  `tests/f01/scope-boundary.test.mjs` forbids stray `negative|scratch|tmp|probe` names (the cards'
  file names avoid them); `tests/phase-02/f11-readme-phase2-refresh/**` and the
  `tests/f07` README/root-script guards are untouched because Phase 3 changes neither `README.md`
  nor a script (the README refresh is deferred — backlog **`B-03-01`**, owned by the Phase 4 card).
- **Standing gate checks** (carried, unchanged): `pnpm typecheck` prints **8** `Done` lines;
  `pnpm test` from the repo root runs with `NODE_ENV` unset / `development` / `test` /
  `production`; every `node --test` claim reports zero `not ok` lines; the phase Vitest runner runs
  isolated; `pnpm build` must equal the pinned baseline. **Gate numbers are recorded as measured,
  never predicted** — Phase 3 adds files and tests to `packages/fitness`, so the root `pnpm test`
  count necessarily changes and is quoted per gate.
- **Phase 3 is pure arithmetic:** no UI, storage, network, secret or external input, so no manual
  browser / 375 px / offline / privacy check applies; test data is synthetic (Appendix A/C values)
  and no real health data is committed.

## DR-40: Phase 3 F01 gate — ACCEPT, the confirmed `tests/f01` adaptation, the `0.8` scan rule, note rulings, and the F01 commit

F01 gate record (`docs/reports/phase-03/features/F01-package-skeleton-and-vdot-gate.md`). QA verdict
**PASS WITH NOTES**, **0 blocker / 0 major / 0 minor**, **9/9 ACs PASS**, **19 mutants / 19 killed**.
Delivered: `packages/fitness/src/config.ts` (`FitnessConfig` + the single deep-frozen
`FITNESS_CONFIG`, types widened), `src/vdot.ts` (`vdotFromResult`, §3.2 exactly, module-private
`vo2OfVelocity`/`percentOfMax`, DR-18 guards), `src/index.ts` (barrel of two relative re-exports,
`PACKAGE_NAME` retired) + three colocated test files (51 tests; `packages/fitness/src` = exactly
**6** files).

- **(a) The `tests/f01/workspace-contract.test.mjs` adaptation is confirmed in writing** (DR-10
  reviewer note, DR-39 terms): the five `packages/fitness` Phase 01 placeholder `it`s retire by
  excluding `fitness` from `PLACEHOLDER_PACKAGES`, replaced by six positive pins (manifest contract
  **and** dependency-free, `tsconfig`, relative barrel with no `PACKAGE_NAME`, `index.test.ts` as the
  barrel test, exact flat **6**-file `src` set, no cross-package/node-builtin/`zod`/`dexie` import).
  Diff `+117 / −4`; `planner`/`coach-engine`/`agent` and the `shared`/`storage` pinning blocks
  byte-identical; nothing deleted, skipped or loosened. **Arithmetic measured: 76 − 5 + 6 = 77**
  (`tests/f01` **77/77** ×3, zero `not ok`); the dev report's "75 − 5 + 6 = 76" used an F09-era
  baseline and is superseded. Bite: `MG1`/`MG2`/`MV11` each turn the new block red; red-first proof
  recorded against the pre-adaptation file.
- **(b) AC-F01-5 `0.8` resolution confirmed as scoping, not weakening — standing rule.** The §3.2
  `pct(t)` intercept `0.8` is a **formula constant the spec prints**, not a threshold, and AC-F01-5
  scopes the scan to "a threshold literal". Exclusion is allowed **only** via digit-aware boundaries
  — `(?<![\w.])8(?![\w.])` (ignores `0.8`, `18`, `80`, `0.88`, `172_800`) and
  `(?<![\w.])200(?![\w.])` (ignores the DR-18 bound `200_000`, matches `bisectionIterations: 200`) —
  **plus** positive (12) and negative (7) bite controls, comment stripping before matching, and no
  pattern removed from the card's 10-token set (`MV8`/`MV9` killed). A future card repeating this
  pattern must record the excluded token and its controls here or in its own gate.
- **(c) Notes N1-N6 ruled.** **N1** resolved by (b). **N2** — the DR-18 sanity bounds
  (`MAX_DISTANCE_M = 200_000`, `MAX_TIME_S = 604_800`) stay **module-private in `vdot.ts`** and are
  deliberately **not** `FITNESS_CONFIG` keys: REQ-F01-2 enumerates no bound and DR-18 owns them, so
  the guards are **not config-overridable**; F02 reuses that validation and must not add a second
  path, and any later card wanting an overridable bound needs its own card line + record. **N3** —
  `index.test.ts` naming `PACKAGE_NAME` only inside `expect('PACKAGE_NAME' in barrel).toBe(false)` is
  **accepted as the stricter form** (`shared`/`storage` precedent). **N4** — the two point-in-time
  exact-set pins are authorized for **additive** extension by F02: the F02 card's QA-owned line now
  also names `tests/phase-03/f01-package-skeleton-and-vdot/**` (flat `src` set 6 → 8; both
  barrel-surface pins gain `equivalentTime`), avoiding the `D-01-F06-1` card-omission class; no
  assertion weakened, no "≥" form allowed. **N5** — QA-suite TypeScript is outside every `tsconfig`
  include (same class as DR-27 B); accepted because type-correctness is exercised at runtime plus the
  `tsc --strict` widened-type probe **with** its negative control (non-zero exit tells).
  **N6** — `config.ts` as the only threshold owner with `bGoalRates`/`predictionDistancesM` frozen
  twice accepted as delivered.
- **(d) `B-03-02` opened — F01 is uncommitted, commit + fresh-clone re-check AUTHORIZED.** Orchestrator
  commit `phase-03: fitness package skeleton, FITNESS_CONFIG and vdotFromResult [F01]`, **explicit
  paths only**, never `git add -A` (`apps/web/.vite/`, `.openidea/`, `.commandcode/taste/taste.md`
  stay out; `packages/fitness/package.json`, `packages/fitness/tsconfig.json` and `pnpm-lock.yaml`
  are unchanged and must stay out), then QA's fresh `git clone` re-check with the numbers in
  `docs/reports/phase-03/state.md` §"F01 fresh-clone re-check" (`pnpm test` **51 files / 1190
  tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, build = pinned baseline, `tests/f01`
  **77/77**, `tests/f02`…`f07` **513/513** with `tests/f01`, `tests/phase-02` **264/264 with zero
  `not ok`**, Phase 3 QA Vitest **99** ×3 isolated + `node --test` **39** with zero `not ok`).
- **(e) Guard watch unchanged:** `tests/f01/workspace-contract.test.mjs` remains the only invalidated
  guard (next: **6 → 8** in F02); the two Phase 02 package-wide source scans,
  `tests/f04/dependency-contract.test.mjs` (`packages/fitness` importer `{}`), `tests/f01/clean-clone`,
  `tests/f01/scope-boundary`, `tests/f07/**` and `tests/phase-02/f11-readme-phase2-refresh/**` are
  not invalidated and were measured green. `B-03-01` unchanged (README refresh deferred to Phase 4).
  **F01 does not reopen; rework loop stays 0.**

## DR-41: Phase 3 F02 pre-QA rulings — the authorized additive `index.test.ts` barrel pin, the re-confirmed QA pin extensions, the AC-F02-3 tolerance/combination correction, the AC-F02-5 48 h qualification

F02 round-0 developer report (`docs/reports/phase-03/features/F02-equivalent-time-dev-report.md`)
stopped on one card omission and flagged two card-vs-math conflicts. **Rework loop stays 0:** no QA
round has run, so there is no defect to rework — these are a **PM card defect** (Allowed Files
omitted a developer-owned point-in-time pin) and **two card statements that measurement falsifies**.
The developer correctly stopped and reported instead of editing out-of-scope files (DR-10 rule 1 /
`D-01-F06-1` class) and made no contract deviation.

### A. AUTHORIZED — additive update to the developer-owned F01 barrel pin

`packages/fitness/src/index.test.ts:28` is a **developer-owned** (F01) exact runtime-surface pin:

```ts
expect(Object.keys(barrel).sort()).toEqual(['FITNESS_CONFIG', 'vdotFromResult']);
```

REQ-F02-7 mandates one barrel re-export line, so the array must gain exactly one name.

- **Authorization:** add `'equivalentTime'` to that expected array — **one name, nothing else**. The
  assertion stays an exact `toEqual` set (it gets **stricter**: three contract names pinned instead
  of two); no other line of the file changes; no assertion is deleted, skipped, focused, loosened or
  turned into a `≥`/length check.
- **Card amended:** `packages/fitness/src/index.test.ts` is now in F02's Allowed Files, and
  REQ-F02-8 now reads "the F01 files are not modified **except** the barrel line and this one
  additive name in the F01 barrel pin".
- **Why this is not a rework:** the omission is PM's (the card named the two QA-owned barrel pins
  and the F01 source modules, but not F01's own colocated barrel test). Same class as DR-40 (c) N4;
  the developer resumes inside the same build round, rework loop stays **0**.
- Consequence to expect after the edit: root `pnpm test` returns to green (**52 files / 1247
  tests**, +1 file / +57 tests over F01's 51/1190) and `tests/f01` returns to **76/77** — the one
  remaining red is the QA-owned exact `src` set (6 → 8), which the developer must **not** touch.

### B. QA-owned pin extensions re-confirmed (QA applies them; developer never edits `tests/**`)

All three were already named in the F02 card's QA-owned line (amended at the F01 gate, DR-40 (c)
N4). Re-confirmed in writing with the exact terms:

1. `tests/f01/workspace-contract.test.mjs` — the `packages/fitness` exact flat `src` set **6 → 8**
   (`equivalent-time.ts`, `equivalent-time.test.ts`), still `assert.deepStrictEqual`, still "no
   subdirectory", message text updated as measured.
2. `tests/phase-03/f01-package-skeleton-and-vdot/f01-package-contract.test.mjs` — `F01_SRC_FILES`
   (`:32-39`) **6 → 8**; the exact-set `assert.deepStrictEqual(readdirSync(SRC_DIR).sort(), …)`
   (`:170-171`) is **expected red at 8 measured files**. **PM correction of the dev report's Known
   Gap 5:** that pin *cannot* "still pass at 6 files" — QA reports it as measured and extends it
   (the `files.length >= 6` scan guard at `:179` is the only relaxed one and stays as delivered).
3. `tests/phase-03/f01-package-skeleton-and-vdot/f01-barrel.acceptance.test.ts:21` — the exact
   runtime-surface array gains the single name `equivalentTime`.

No assertion deleted, skipped, focused or loosened; PM confirms the measured arithmetic at the F02
gate. **Forward rule (new, standing):** every card must name **developer-owned colocated
point-in-time pins** (`packages/*/src/*.test.ts` whose exact assertions a new export or file
invalidates) in Allowed Files, *in addition to* the QA-owned guard files — F03…F06 each add a barrel
export and grow the `src` set, so the same class would otherwise repeat four times.

### C. AC-F02-3 RULED — tolerance bands per distance, plus a tolerance-free binding criterion

Card/math conflict confirmed by PM arithmetic. Because REQ-F02-1/REQ-F02-3 (DR-38 item 6) fix
**whole-second** output, the VDOT round-trip residual is bounded by *half the local VDOT gradient*.
Daniels-Gilbert §3.2 gives at **1 000 m**: |dVDOT/dt| ≈ **0.30** VDOT/s at VDOT 50 and ≈ **0.56**
at VDOT 70 (≈ 0.18 at VDOT 37.9) — so the card's `<= 0.05` at 1 km is unattainable by **any correct
implementation**, and would fail correct code rather than catch wrong code. At **5 000 m** the same
gradient is ≈ 0.08 VDOT/s at VDOT 70, so 0.05 is meaningful there (measured worst **0.0431**) and is
**kept unchanged**. Revised criterion (card table updated):

- **(a) Binding, tolerance-free — nearest-second optimality.** For `t = equivalentTime(v, d)` and
  every in-bracket neighbour: `|vdotFromResult(d, t) − v| ≤ |vdotFromResult(d, t±1) − v|`. No
  whole second may be closer to the target VDOT than the returned one. Holds in all **36** cells
  (dev-measured, 0 violations) and cannot be satisfied by a clamp, an early exit, a wrong bracket
  side or an off-by-one. This is **stricter** than any tolerance and is the criterion at 1 km.
- **(b) Tolerance band, distance-dependent.** `d ≥ 5 000 m` → **≤ 0.05** (unchanged from the
  card; headroom is thin at 5 000 m/VDOT 70, recorded as 0.0431 so a future regression is visible).
  `d = 1 000 m` → **≤ 0.10** on the fixed 6 × 6 grid (measured worst **0.0727** at VDOT 50, 0.0597
  at VDOT 37.9) — the whole-second quantization allowance, not a free pass: it must not be
  extended to new 1 000 m VDOT values without recomputing the gradient, and it must never be
  tightened back to 0.05.
- **(c) The "two combinations outside the bracket" clause is RETIRED as vacuous.** Measured over
  all 36 cells, **0** fall outside the bracket, so the card's claim does not survive measurement.
  Out-of-bracket behaviour is instead asserted by the two **real** cases the developer built:
  `equivalentTime(30, 1)` (fast side — `vdotFromResult(1, 1)` is negative) and
  `equivalentTime(5, 200_000)` (slow side — `vdotFromResult(200 000, 172 800)` is a small positive
  VDOT), each `RangeError` naming `vdot` and `distance_m`. QA reports the measured endpoint values
  rather than a predicted number.

Nothing is weakened unjustifiably: the binding criterion is *stronger* than the original tolerance,
the 5 km+ band is untouched, and the single adjusted number (1 km) is set at the measured ceiling
for a bound that the spec's own whole-second contract makes unattainable at 0.05.

### D. AC-F02-5 RULED — the 48 h endpoint is qualified, not general

`vdotFromResult(d, 172 800)` is **negative** for `d < ≈ 72 660 m` (Appendix §3.2's `vo2(v)` goes
negative below ≈ 25.2 m/min) and REQ-F02-5 rejects `vdot <= 0`, so `t = 172 800 s` is selectable
**only from ≈ 72.7 km up**. The AC now reads: the bracket minimum `t = 1 s` is reachable exactly;
the bracket maximum is asserted at **200 000 m** with a target VDOT just inside the measured slow
limit; the same 48 h attempt at 5 000 m / 42 195 m must throw `RangeError` from the `vdot > 0`
guard — **correct behaviour, not a defect**. Forward note recorded as backlog **`B-03-03`**
(callers: Phase 9 predicted times, F05 B-goal table).

### E. Disposition

`state.md` updated (F02 in progress, developer round 1, rework loop **0**, not blocked);
`status.md`, `memory-bank/activeContext.md`, `memory-bank/progress.md` and `backlog.md` updated.
No code, test, git or config change by PM. **F01 does not reopen**; no escalation to the owner
(spec precedence resolves none of this — the Appendix C tolerance is a *value* tolerance, not a
round-trip bound, so no higher spec is contradicted).

## DR-42: Phase 3 F02 gate — ACCEPT at rework loop 0, the three confirmed QA pin adaptations, the DR-41 C/D confirmations, note rulings N1-N5, the sequential build-suite rule, and the F03 card amendment

F02 QA round: **PASS WITH NOTES**, **0 blocker / 0 major / 0 minor**, **8/8 ACs PASS**, **21 mutants
/ 20 killed / 1 equivalent (M09)**. Gate: `docs/reports/phase-03/features/F02-equivalent-time-gate.md`.
Rework loop stays **0** (round 0 was a PM card omission resolved pre-QA by DR-41 A; no QA round had
run). Evidence verified against the **amended** card.

### A. ACCEPT — decisive evidence (QA-produced)

- Appendix C rows 2 and 5 composed from the measured VDOT (DR-38 item 1) land **exactly**: `1855 /
  3859 / 8542 / 17 516` and `1514 / 3142 / 6966 / 14 400`, all Δ **0 s** (±1 s).
- AC-F02-3 (amended): 36-cell grid, **0** tolerance-free nearest-second violations; worst deviations
  **0.07266** at 1 000 m (band 0.10) and **0.04311** at 5 000 m (band **0.05 unchanged**); 10 000
  seeded rounding-bracket cases 0 failures; real bracket failures `equivalentTime(30, 1)` and
  `equivalentTime(5, 200_000)` each `RangeError` naming both arguments; an independent 200-step
  half-up reference matches on all 36 cells + 14 edge/Appendix cases + 10 000 seeded pairs, and a
  20-step probe differs (non-vacuous).
- AC-F02-5 (amended): min endpoint `1 s` exact; max endpoint **172 800 s** at 200 000 m; 5 000 m and
  42 195 m 48 h attempts throw `RangeError` from the `vdot > 0` guard (correct, not a defect).
- Root gates (QA-run): `pnpm test` **52 files / 1247 tests** ×4 `NODE_ENV`; `pnpm typecheck` **8**
  `Done`; lint / format 0; build = pinned baseline; Phase 3 QA Vitest **15 files / 277 tests**
  (isolated ×3) and node **66/66** ×3 with zero `not ok`; `tests/f01` **77/77**; `tests/f02` 38/38;
  `tests/f03…f07` **398/398** with `--test-concurrency=1`; `tests/phase-02` **264/264**.

### B. The DR-41 A edit and the three QA-owned pin adaptations — CONFIRMED in writing

- **Developer-owned** `packages/fitness/src/index.test.ts` (`+5 / −1`, the single exact-array
  extension): the runtime surface is now `['FITNESS_CONFIG', 'equivalentTime', 'vdotFromResult']`,
  an exact `toEqual` set that got **stricter**; nothing else in the file changed, nothing lowered.
  Mutants M17 (dropped re-export) and M18 (leaked extra export) prove the pin bites.
- **QA-owned** (DR-10 / DR-39 terms: additive, scoping-only, stricter; red before, green after):
  `tests/f01/workspace-contract.test.mjs` exact `src` set **6 → 8** (`+4 / −2`, 56/57 → 57/57);
  `tests/phase-03/f01-package-skeleton-and-vdot/f01-package-contract.test.mjs` `F01_SRC_FILES`
  **6 → 8** (`+9 / −6`, 38/39 → 39/39 — the dev report's round-0 "still passes at 6 files" claim
  corrected by measurement); `tests/phase-03/f01-package-skeleton-and-vdot/f01-barrel.acceptance.test.ts:21`
  exact runtime-surface array gains `equivalentTime` (`+6 / −2`, 98/99 → 277/277 with the F02 suite).
  Measured `tests/f01` **77/77** (the extension flips an existing red `it` green and adds no test).
  No assertion deleted, skipped, focused, turned into a `>=` check, or lowered; no other `tests/**`
  file was touched by anyone.
- **DR-41 C and D were used**: the tolerance-free nearest-second criterion is the binding one; the
  0.05 band from 5 000 m up is unchanged and the 1 000 m band is 0.10 (never tightened back); the
  vacuous "two outside-bracket combinations" clause is retired in favour of the two real
  bracket-failure cases; the 48 h endpoint is asserted at 200 000 m and its `RangeError` at 5 km /
  42 195 m is recorded as correct. AC-F02-1/2/4/6/7/8 stand unchanged and pass.

### C. Notes N1-N5 ruled

- **N1** — AC-F02-3(a) nearest-second optimality is **grid-scoped** confirmed as the contract: the
  mandated half-up time rounding (REQ-F02-1/2/3) can differ from nearest-in-VDOT outside the grid at
  high VDOT / short distances (3 of 10 000 seeded pairs), while the module matches the independent
  200-step reference on **all 10 000**. Mathematical limit of the required rounding, not a defect;
  AC-F02-3 already opens "on an independent grid", so **no card amendment**; no backlog item (Phase 9
  and F05 display no affected second).
- **N2** — 200 iterations is the contract but behaviorally indistinguishable from >60 after double
  convergence; **M09** (`lo` instead of the midpoint) is recorded as an **equivalent** mutant (same
  rounded second on all 178 F02 tests), exactly like the Phase 02 ML4/ML6/ML7 precedent. Contract
  enforced structurally (config-driven count, single `for`, no early exit/`while`) and by reference
  equality. **Mutant accounting: 21 mutants / 20 killed / 1 equivalent.** No developer action.
- **N3** — QA's own first-run fixture corrections (an invalid `distance_m = 1` × VDOT 15 pair; the
  seeded property refined to the contract-exact rounding bracket after measuring N1) accepted as
  informational; no delivered tolerance or assertion weakened.
- **N4** — **new standing rule:** build-bearing earlier-phase suites invoke `pnpm build` against the
  shared `dist` and race in one concurrent `node --test` process (`tests/f05/build-artifacts`
  15/15 alone; sequential **398/398**, zero `not ok`). Every regression / fresh-clone claim in this
  phase and later **runs the build-bearing suites sequentially** (`--test-concurrency=1`) and reports
  the count as measured. No test or config edit → **`B-03-05`** (non-blocking observation).
- **N5** — F02 uncommitted at QA time (HEAD `59dbb3a`, the F01 commit) → **`B-03-04`** (commit
  AUTHORIZED, explicit paths only, expected fresh-clone numbers in the gate §7). Note: the F01 commit
  exists at `59dbb3a`, so **`B-03-02`'s commit half is done** and only its fresh-clone re-check is
  outstanding; one clone after the F02 commit closes both, or a clone at `59dbb3a` closes `B-03-02`
  with the F01-only numbers already recorded in `state.md`.

### D. F03 card amended at this gate (preventive, `D-01-F06-1` class)

F03 adds `paces.ts` + `paces.test.ts` and one runtime export, so five QA-owned exact pins and one
developer-owned pin move — and only one of them was named in the F03 card. The QA-owned line of
`docs/reports/phase-03/features/F03-training-paces.md` now names **all** of them: the exact
`packages/fitness/src` set **8 → 10** in `tests/f01/workspace-contract.test.mjs`, `F01_SRC_FILES`
**8 → 10** in `tests/phase-03/f01-package-skeleton-and-vdot/f01-package-contract.test.mjs`, the exact
runtime-surface array gaining `trainingPaces` in `…/f01-barrel.acceptance.test.ts:21`, the F02 suite's
own point-in-time pins (`tests/phase-03/f02-equivalent-time/f02-package-contract.test.mjs`
`F02_SRC_FILES` **8 → 10** incl. the `length === 8` assertion, and
`…/f02-barrel.acceptance.test.ts:20` gaining the same name). The developer-owned
`packages/fitness/src/index.test.ts` addition (`'trainingPaces'`; the `TrainingPaces` type is erased)
was already pre-authorized in F03's Allowed Files by DR-41 A's forward rule. **F04, F05 and F06
cards are amended with the same standing form** (their QA-owned lines now name every earlier
`tests/phase-03/**` point-in-time exact-set/barrel pin, extended additively, never loosened), so the
next four features need no stop for this class. Nothing weakened; every pin stays an exact
`deepStrictEqual`/`toEqual` set.

### E. Disposition

`state.md` (F02 **ACCEPT**, current **F03**, rework loop 0, not blocked, fresh-clone note),
`backlog.md` (`B-03-04` opened, `B-03-05` opened non-blocking, `B-03-02` commit landed at `59dbb3a`),
`status.md`, `memory-bank/activeContext.md` and `memory-bank/progress.md` updated. No code, test,
git or config change by PM. **F02 does not reopen; F01 does not reopen.** No escalation: no
behavior-changing spec contradiction surfaced (N1 is the required rounding's own limit, already
grid-scoped by the AC wording).

## DR-43: Phase 3 F03 gate — ACCEPT at rework loop 0, `D-03-F03-1` backlogged (not reworked), the five confirmed QA-owned adaptations, the four accepted QA-test corrections, and `B-03-07`

F03 QA round: **PASS WITH NOTES**, **0 blocker / 0 major / 1 minor `D-03-F03-1`**, **8/8 ACs
PASS**, **10/10 mutation controls killed** (scratch mirror only). Gate:
`docs/reports/phase-03/features/F03-training-paces-gate.md`. Rework loop stays **0**; F03 does not
reopen.

### A. ACCEPT — decisive evidence (QA-produced)

- Appendix C row 6 **exact** (`trainingPaces(37.9)` = 437 / 366 / 341 / 319 / 293 / 277); row 3
  within ±2 s/km (`trainingPaces(29.7)` = 526 / 443 / 415 / 387 / **356** / **337**, deviations
  0/0/0/0/+1/+1 — the mandated half-up rounding, card §Risks, never tuned to printed strings).
- §3.3b composition from the measured `vdotFromResult(21097.5, 8542)` = 29.72 ±0.05 → easy
  7:23-8:46, marathon 6:55, threshold 6:27 (±2 s/km), `easyFast < easySlow`.
- Strict ordering `easySlow > easyFast > marathon > threshold > interval > repetition` on the
  `{15,20,29.7,37.9,50,70}` grid **and** all 10 000 seeded VDOTs; monotonicity 40 vs 30 plus 10 000
  `vdot → vdot+0.25` pairs; six exact keys in contract order.
- AC-F03-6: full enumerated matrix (`0`, `-0`, `-0.5`, `-1`, `-1000`, `NaN`, `±Infinity`) →
  `RangeError` naming `vdot` and the value; plus 10 non-number casts, script payloads and extreme
  finite VDOTs (`1e21`, `Number.MAX_VALUE`) → `RangeError`; dense 15…80 sweep clean.
- Determinism/purity: 8 `NODE_ENV` × `TZ` child-process combinations byte-identical (child echoes
  its own zone + `NODE_ENV`); imports only `./config` + `./equivalent-time`; all five fractions and
  no fraction literal; no `for`/`while`/`do`/`break`, no `vdotFromResult`, no pct/`Math.exp`;
  `42.195` and `1000/60` in named top-level constants; no clock/random/I-O/storage/`console`/`any`.
- Barrel exactly `['FITNESS_CONFIG','equivalentTime','trainingPaces','vdotFromResult']`;
  `packages/fitness/src` exactly **10** files, flat, dependency-free; lockfile importer `{}`;
  `tsc --strict` type probe for `TrainingPaces` passes, negative string probe fails.
- Root gates: install 0, lint 0, format 0, `pnpm typecheck` **8** `Done`, `pnpm test` **53 files /
  1275 tests** ×4 `NODE_ENV` (was 52 / 1247; +1 file / +28 tests), `pnpm build` = pinned baseline;
  Phase 3 QA **22 files / 365 tests** ×3 isolated (was 15 / 277), F03 `node --test` **31/31** ×3 and
  F01+F02 **66/66**, `tests/f01` **77/77**, `tests/f03…f07` **398/398** sequential, `tests/phase-02`
  **264/264**, every `node --test` claim with **zero `not ok`**.
- The developer stopped and reported the red QA-owned point-in-time pins instead of touching
  `tests/**` (Known Gaps 1-2) — the `D-01-F06-1` class did not recur.

### B. `D-03-F03-1` — RULED: backlog **`B-03-06`**, not rework

`trainingPaces(Symbol('x'))` throws `TypeError: Cannot convert a Symbol value to a string` from the
`` `${vdot}` `` interpolation in the module-private `assertVdot`, where the dev report claims
non-number casts produce `RangeError`. **Not a rework, five reasons:** (1) outside the card as
written — REQ-F03-5 binds `RangeError` on non-finite / `vdot <= 0`, AC-F03-6 enumerates the invalid
table, and QA's Symbol probe was extra coverage beyond it, so accepting weakens nothing;
(2) unreachable through the typed `(vdot: number)` signature, and `packages/fitness` has no untyped
entry point (DR-37; Phase 4 `parseTemplate` is the validation boundary) — contrast `D-01-F08-1`,
which was SEND BACK because a *typed* input was accepted against the package's own schema;
(3) fail-closed — the call throws, never a wrong/clamped/`NaN` pace; (4) a per-feature fix would
patch the wrong scope — the same interpolation-before-type-check hazard is latent in `vdot.ts` and
`equivalent-time.ts`, so this wants one class-wide decision, and the QA source scan (`String(`/
`toString`/`JSON.stringify` banned; templates only inside `throw new RangeError(...)`) must stay
intact; (5) no QA suite is red, so nothing blocks the gate, and a rework cycle would hold back the
F03 commit and the two outstanding fresh-clone re-checks for a statically impossible call.
**`B-03-06`** owner: the Phase 3 phase-regression card / a later hardening card — recommended form
is a `typeof vdot !== 'number'` early guard naming `typeof value` (never interpolating the value),
applied to all three guard sites or explicitly declined; closing it as "typed boundary sufficient,
no code change" is acceptable. Any future card feeding untyped input into `packages/fitness` must
convert or reject before calling.

### C. QA-owned guard adaptations — CONFIRMED in writing (DR-10 / DR-42 D)

Five files, all named in the card; all pins stay exact `deepStrictEqual`/`toEqual` sets, additive
only: `tests/f01/workspace-contract.test.mjs` exact `src` set **8 → 10**; `f01-package-contract`
`F01_SRC_FILES` **8 → 10**; `f01-barrel.acceptance.test.ts:21` gains `trainingPaces` (four names);
`f02-package-contract` `F02_SRC_FILES` **8 → 10** incl. `length === 10`;
`f02-barrel.acceptance.test.ts:20` gains `trainingPaces`. Measured `tests/f01` **77/77**, zero
`not ok` (same count — the red pins flip green, no test added). **The barrel-line regex extension is
confirmed as scoping, not weakening** (dev Known Gap 2 ruled): the card's Interface Contract
mandates `export type { TrainingPaces } from './paces';`, and the three QA-owned assertions gained
**only** an optional `(?:type\s+)?` alternative before the `{…}` re-export set — relative-only
specifiers, no `* as` relaxation, all `PACKAGE_NAME`/private-leak/identity pins unchanged, still an
`assert.match` per barrel line. **Forward note:** all four QA-owned barrel-line regexes are now
type-aware, so F04's three typed exports need no further regex edit.

### D. QA-test corrections `D-03-F03-2` … `D-03-F03-5` — accepted as informational

QA's own new F03 tests: the `TZ` assertion now accepts ICU canonical aliases (`UTC`|`Etc/UTC`,
`Asia/Kolkata`|`Asia/Calcutta`) with the **anti-vacuity assertion preserved**; the blanket "no
template literal" check became a scanner allowing templates **only** inside
`throw new RangeError(...)` with a negative control (mandated by REQ-F03-5 — a QA-owned scoping
adaptation, confirmed, nothing loosened); the vectors negative control now checks the raw ≈355.67
pre-rounding pace; 7 QA files Prettier-formatted. No acceptance tolerance and no delivered assertion
lowered.

### E. Notes ruled

**N1** tiny-VDOT rounding plateau (six equal `2411` s/km paces at `1e-12` / `Number.MIN_VALUE`)
accepted as-is — the ordering invariant is pinned on the contracted grid, the plateau is the half-up
rounding's own behaviour at an unphysical input, no `NaN`/`Infinity`, and a minimum-VDOT guard
would be an invented requirement · **N2** extreme finite VDOTs throw `RangeError` instead of
clamping — confirmed as the contract (REQ-F03-1 `>= 1`, DR-37 no-silent-clamp) · **N3** marathon
pace's propagation of F02's bracket `RangeError` confirmed correct (`B-03-03`) · **N4**
`MARATHON_DISTANCE_M = 42_195` as a named constant instead of an array index confirmed (REQ-F03-6)
· **N5** six 5 s timeouts in one concurrent run of the pre-existing Phase 02 10 000-case property
suites (alone twice → 2371/2371) — the standing rule covers it: the phase-02 Vitest runner runs
**isolated** (`B-02-22` unchanged, no test edit) · **N6** 10/10 mutation controls killed, scratch
mirror only, repo never mutated.

### F. Disposition

**`B-03-07`** opened (F03 uncommitted at gate time — commit `phase-03: training paces from VDOT
[F03]` **AUTHORIZED**, explicit paths only, never `git add -A`, `package.json`/`tsconfig.json`/
`pnpm-lock.yaml` unchanged and out; then QA's fresh-clone re-check with the numbers in the gate §8,
**recommended as one clone covering `B-03-02`, `B-03-04` and `B-03-07`**). **`B-03-06`** opened
non-blocking. Unchanged: `B-03-01`, `B-03-03`, `B-03-02`, `B-03-04`, `B-03-05`, `B-02-22`.
`state.md` (F03 **ACCEPT**, current **F04**, rework loop 0, not blocked, F03 fresh-clone note),
`backlog.md`, `status.md`, `memory-bank/activeContext.md` and `memory-bank/progress.md` updated. No
code, test, git or config change by PM. **F03 does not reopen; F02 and F01 do not reopen.** No
escalation: no behavior-changing spec contradiction surfaced.


## DR-44: Phase 3 F04 gate — ACCEPT at rework loop 0, the seven confirmed QA-owned pin adaptations, the card arithmetic corrections, note rulings N1-N3, and `B-03-08`

F04 QA round: **PASS WITH NOTES**, **0 blocker / 0 major / 0 minor**, **8/8 ACs PASS**, **20/20
mutation controls killed** (scratch mirror only). Gate:
`docs/reports/phase-03/features/F04-baseline-vdot-gate.md`. Rework loop stays **0**; F04 does not
reopen.

### A. ACCEPT — decisive evidence (QA-produced)

- Appendix A owner scenario (`21097.5 m / 8542 s / '2026-08-23' / allOut` at `now = '2026-12-17'`) →
  `confidence: 'stale'`, `vdot === vdotFromResult(21097.5, 8542)` **and** within ±0.05 of **29.72**,
  `result` the same object by identity, exactly the three contracted keys, no throw.
- Inclusive 56-day window: `'2026-10-22'` measured, `'2026-10-21'` excluded (both directions), the
  highest-VDOT in-window all-out result wins over a faster non-all-out and a later slower one
  (with anti-vacuity checks), `now` / `now + 1` / leap-day / year-boundary edges, 50 candidates and
  **10 000/10 000** seeded property cases against an independent oracle.
- `stale` fallback = the most recent result of **any** kind (a slower non-all-out one), tie chain
  higher VDOT → earlier index, `[]` → `null`; a future-dated result is ignored entirely (older valid
  candidate → `'measured'`, future-only → `null`, never a future `'stale'`; future corrupt numbers
  never read, past corrupt ones propagate `RangeError`).
- Date validation component by component (63 QA tests): all seven AC vectors plus 15 further invalid
  strings → `RangeError` naming the value for `now` **and** `result.date`; empty list still validates
  `now`; exhaustive last-day/last+1 sweep for leap 2024 and common 2026 (48 checks); century rule
  (`1900`/`2100-02-29` rejected, `2000-02-29` accepted); `'2026-02-30'` rejected while the real
  `'2026-03-02'` is accepted (**no rollover**); `9999-12-31` accepted, `0000-12-31` rejected.
- Smoothing: `smoothVdot(30, 33, false)` = **30.9** (`toBeCloseTo(…, 12)` **and** `Object.is`
  against the `FITNESS_CONFIG` expression), `smoothVdot(30, 33, true) === 33` exactly,
  `(29.72, 33.456789, true) === 33.456789`; `0`/`-0`/negative/`NaN`/`±Infinity` rejected on either
  side with `isRace` false **and** true; weights only from config (source scan).
- Immutability/determinism/purity: deep-frozen input unchanged, fresh output object, chosen result by
  reference, two runs `Object.is`; **8**-combination `NODE_ENV` × `TZ` child-process byte-identity;
  purity scan over all **12** `src` files (no clock/`Date.parse`/randomness/I-O/storage/`console`/
  `process`/`node:`/`zod`/`@coach`/`eval`/`Function`/`any`/`while`), no threshold literal in
  `baseline.ts`.
- Barrel runtime surface exactly `['FITNESS_CONFIG','equivalentTime','selectBaselineVdot',
  'smoothVdot','trainingPaces','vdotFromResult']`; `packages/fitness/src` exactly **12** flat files;
  dependency-free, lockfile importer `{}`; `tsc --strict` type probe passes, negative probe fails.
- Root gates: install 0, lint 0, format 0, `pnpm typecheck` **8** `Done`, `pnpm test` **54 files /
  1344 tests** ×4 `NODE_ENV` (was 53 / 1275; +1 file / +69 tests) and `TZ=America/Adak`,
  `packages/fitness` 6 files / 205 tests, `pnpm build` = pinned baseline; Phase 3 QA **28 files /
  494 tests** ×3 isolated (was 22 / 365) and `node --test` **131/131** ×3 (F04 **34/34**), `tests/f01`
  **77/77** ×3, `tests/f03…f07` **436/436** sequential (total **513/513**), every `node --test` claim
  with **zero `not ok`**.
- The developer stopped and reported the red QA-owned point-in-time pins instead of touching
  `tests/**` (Known Gaps 1-2) — the `D-01-F06-1` class did not recur. PM read the delivered barrel
  (`src/index.ts`, the four contracted lines) and the dev-owned `index.test.ts` pin (six names,
  exact, sorted).

### B. QA-owned pin adaptations — CONFIRMED in writing (DR-10 / DR-42 D / DR-43 C)

Seven files, all named in the card, all additive, all still exact sets: `tests/f01/workspace-contract.test.mjs`
exact `src` set **10 → 12**; `f01-`, `f02-` and `f03-` `F0N_SRC_FILES` **10 → 12** (the latter two
incl. `length === 12`); the three earlier barrel runtime-surface arrays **4 → 6** names
(`selectBaselineVdot`, `smoothVdot`). Red-before re-measured by QA in a scratch mirror; measured
`tests/f01` **77/77** (same count — pins flip green, no test added), 3 package-contract suites 52/52,
3 barrel suites 19/19. **No barrel-line regex edit was needed** — DR-43 C's forward note held: all
four QA regexes were already type-aware. `packages/fitness/src/index.test.ts` is developer-owned and
carries exactly the two additive runtime names (DR-41 A forward rule). **PM card correction:** the
F04 card's "(five names at F04)" and the F05 card's "(six names at F05)" were arithmetic slips;
corrected to **six** and **seven** respectively, with no scope or criterion change.

### C. Assumption / known-gap rulings

- **Dev Assumption 1 confirmed:** day-number arithmetic is pure integer civil-calendar math with **no
  `Date` token at all**, not the `Date.UTC` the card §Risks suggested — `Date.UTC` remaps years
  `0…99` to `1900…1999`, which would contradict REQ-F04-3's year range `1…9999`. The §Risks line is
  mechanism guidance, not a requirement; every AC is satisfied identically (inclusive window, no
  rollover). **Forward rule:** no later QA scan may require a `Date.UTC` literal in `packages/fitness`.
- Assumptions 2-8 confirmed (fail-closed measurement of every non-future result so the fallback
  tie-break works; `now` validated before the empty-input short-circuit; `RangeError` message naming
  both the grammar and the value; `isRace === true` as the literal replacement condition with both
  inputs validated first; window start as an integer day-number subtraction; no threshold literal;
  typed `isRace` boundary).
- Known Gap 3 accepted as informational (a doc comment containing `": any"` tripped the `explicit
  any` pattern in three purity scans; reworded, scans pass).

### D. Notes ruled

**N1** `Symbol` casts through `smoothVdot` / `selectBaselineVdot` throw `TypeError` instead of
`RangeError` — the `B-03-06` class; **not a defect, not a rework** (typed signatures, no untyped entry
point per DR-37, fail-closed, outside AC-F04-5/6 as written) → **`B-03-06` EXTENDED** to name
`baseline.ts`'s `assertPositiveFinite` and the date parser so the class-wide decision covers all four
guard sites in one card, with the QA source scan intact · **N2** a future-dated result's `date` is
validated before its numbers are ignored — **confirmed as the contract** (REQ-F04-2 item 6 +
REQ-F04-3, fail-closed), no card change · **N3** F04 uncommitted → **`B-03-08`** · **red-first note
accepted** (the implementation pre-existed QA, so bite is proven by 20/20 mutants plus the red-before
measurement of the seven adapted pins; no test weakened).

### E. Disposition

**`B-03-08`** opened (F04 uncommitted — commit `phase-03: baseline VDOT selection and smoothing
[F04]` **AUTHORIZED**, explicit paths only, never `git add -A`,
`packages/fitness/package.json`/`tsconfig.json`/`pnpm-lock.yaml` unchanged and out; then QA's
fresh-clone re-check with the numbers in the gate §7 — **one clone recommended to close `B-03-02`,
`B-03-04`, `B-03-07` and `B-03-08`**; `B-03-07`'s F03 commit is recorded as landed at `ee437ba`).
`tests/phase-02` guards **not re-measured and not invalidated** by F04 (only `packages/fitness/src`
changed) — re-measured at the Phase 03 regression. `state.md` (F04 **ACCEPT**, current **F05**,
rework loop 0, not blocked, F04 fresh-clone note), `backlog.md`, `status.md`,
`memory-bank/activeContext.md`, `memory-bank/progress.md` and both cards updated. No code, test, git
or config change by PM. **F04 does not reopen; F03, F02 and F01 do not reopen.** No escalation: no
behaviour-changing spec contradiction surfaced.

## DR-45: Phase 3 F05 gate — ACCEPT at rework loop 0, the nine confirmed QA-owned pin adaptations, note rulings N1-N3, `B-03-06` extended, `B-03-03` updated, `B-03-09`

F05 QA round: **PASS WITH NOTES**, **0 blocker / 0 major / 0 minor**, **8/8 ACs PASS**, **20/20
mutation controls killed** (scratch mirror only). Gate:
`docs/reports/phase-03/features/F05-feasibility-gate.md`. Rework loop stays **0**; F05 does not
reopen.

### A. ACCEPT — decisive evidence (QA-produced)

- Owner acceptance (Phase 3 headline): `feasibility(vdotFromResult(21097.5, 8542), 42195, 14400, 30)`
  → `label === 'ambitious'`, `goalVdot = 37.904316…` (Δ 0.004 vs 37.90, band 0.05), `neededGain =
  8.179544…` (Δ 0.00046 vs 8.18, band 0.1), `neededRate = 0.272651…` (Δ 0.00005 vs 0.2727, band
  0.002), five rows at rates exactly `[0.1, 0.15, 0.2, 0.25, 0.3]`; second easy goal → `'realistic'`.
- Appendix C row 8 / §3.3b composed from the measured VDOT: marathon column **16 223 / 15 647 /
  15 113 / 14 615 / 14 149** (Δ 0 s, tolerance ±1 s), `vdotAfterWeeks` 32.7248 … 38.7248 (within
  ±0.05 of 32.7/34.2/35.7/37.2/38.7), half/10K/5K columns Δ 0 s, all positive whole integers strictly
  ordered, table independent of the goal (3 goals share it).
- Label boundaries (DR-38 item 2) on **both** sides, with the fixture arithmetic asserted first:
  exactly 0.15 → `'realistic'`; 0.1500000012 (which rounds to 0.15 at 2 dp) → `'ambitious'` — proving
  the comparison uses the **unrounded** rate; exactly 0.30 → `'ambitious'`; 0.30001 → `'unlikely'`;
  zero gain → `'realistic'` with `neededRate === 0`; negative gain (`feasibility(v0, 5000, 2400, 30)`
  → −8.048) → `'realistic'`, no throw, five finite rows.
- Config override: three overrides change the label / row count only — `goalVdot`/`neededGain`/
  `neededRate` **identical** (`toBe`) in all cases and equal to the default; `null` cast and explicit
  `undefined` fall back to `FITNESS_CONFIG`; frozen config unchanged, no leak to the next call.
- Failure modes: the full AC-F05-6 matrix (incl. `-0`, `2.5`, `1e9`, `±Infinity`, script payloads,
  `null`/`undefined`/boolean casts) → `RangeError` naming argument **and** value; endpoints **1 m**,
  **200 000 m**, **604 800 s** accepted; no `NaN`/`Infinity` on any valid grid.
- Determinism/purity: fresh objects, mutating a result does not affect later calls, **8**-combination
  `NODE_ENV` × `TZ` child-process byte-identity with env-echo anti-vacuity; source scan proves config
  reads, no threshold literal / rate-list array literal, **only the three label ids** as quoted
  literals; purity scan over all **14** `src` files (24 patterns, bite samples);
  **10 000** seeded property cases against an independent oracle, 0 failures, every branch reached.
- Barrel runtime surface exactly `['FITNESS_CONFIG','equivalentTime','feasibility',
  'selectBaselineVdot','smoothVdot','trainingPaces','vdotFromResult']`; `packages/fitness/src` exactly
  **14** flat files; dependency-free, lockfile importer `{}`; `tsc --strict` positive probe passes,
  negative probe fails.
- Root gates: install 0, lint 0, format 0, `pnpm typecheck` **8** `Done`, `pnpm test` **55 files /
  1398 tests** ×4 `NODE_ENV` (+1 file / +54 tests vs F04's 54 / 1344), `packages/fitness` **7 files /
  259 tests**, `pnpm build` = pinned baseline; Phase 3 QA **36 files / 594 tests** ×3 isolated (was
  28 / 494) and `node --test` **169/169** (F05 **38/38**) ×3, `tests/f01` **77/77**, every
  `node --test` claim with **zero `not ok`**.
- The developer stopped and reported the red QA-owned pins instead of touching `tests/**` (Known
  Gaps 1-2) — the `D-01-F06-1` class did not recur. PM read the delivered barrel (`src/index.ts`, the
  two contracted lines) and the dev-owned `index.test.ts` pin (seven names, exact, sorted).

### B. QA-owned pin adaptations — CONFIRMED in writing (DR-10 / DR-42 D / DR-43 C / DR-44 B)

Nine files, all named in the card's QA-owned line, all additive, all still exact sets:
`tests/f01/workspace-contract.test.mjs` exact `src` set **12 → 14** (file 56/57 → **57/57**,
`tests/f01` **77/77**); the four earlier package-contract suites `F01_`/`F02_`/`F03_`/`F04_SRC_FILES`
**12 → 14** (the latter three incl. `length === 14`) plus the f04 suite's `RUNTIME_SURFACE` **6 → 7**
(68/73 → **73/73**, the five reds being exactly the four exact-src `it`s and that runtime-surface
pin); the four earlier barrel runtime-surface arrays **6 → 7** names (`feasibility`; 22/26 →
**26/26**). Red-before measured by QA. **No barrel-line regex edit was needed** — DR-43 C held a
second time with F05's `export type { … }` line. DR-44 B's prediction that the F04 suite's two pins
would join the set was exact. `packages/fitness/src/index.test.ts` (developer-owned, DR-41 A forward
rule) carries exactly the one additive runtime name. No card arithmetic correction was needed at this
gate (src **14** ✓, **seven** names ✓). **F06 card amended:** "seven names at F06" → **eight**
(7 + 1) and the earlier-suite set is now stated as **five** (the F05 suite's two pins join it).

### C. Assumption / known-gap rulings

- Assumptions 1-7 confirmed: `config ?? FITNESS_CONFIG` via a module-private `resolveConfig` (the
  public signature is **not** widened); zero/negative `neededRate` classified `'realistic'` **before**
  the threshold comparison (the literal REQ-F05-3 sentence, safe against a sign error); thresholds,
  rates and distances read only from the config with `200_000`/`604_800` as the named DR-18 bounds
  mirroring `vdot.ts`; `bGoalTable` reads `config.predictionDistancesM` **by position** (forward:
  Phase 4 keeps the four ascending distances or brings its own record); `equivalentTime` is called
  without a config argument (F02's contracted signature — no implicit contract change); `RangeError`
  messages name argument and value; no extra export invented.
- Known Gaps 1-2 (nine red QA pins reported, not patched) correct; 3 → `B-03-09`; 4 covered by QA's
  `tsc --strict` probes; 5 out of scope confirmed. QA's own over-strict `<script>`-in-message
  assertion self-corrected, no production change; M13's doc-comment hit re-applied to code (the
  comment-stripping scan rule working).

### D. Notes ruled

**N1** `RangeError` messages echo the received value verbatim — **confirmed as the contract**
(AC-F05-6 / REQ-F05-5 require the value to be named; never parsed, executed, returned or rendered;
QA's leaf check sees only the label id) and **`B-03-06` EXTENDED** to the four `feasibility.ts` guard
sites (`assertCurrentVdot`, `assertGoalDistance`, `assertGoalTime`, `assertWeeksAvailable`) — the
class now spans `paces.ts`, `vdot.ts`, `equivalent-time.ts`, `baseline.ts` and `feasibility.ts`,
one class-wide decision, non-blocking, **not a rework** · **N2** unphysical yet guard-valid inputs
(`Number.MAX_VALUE` VDOT, `Number.MAX_SAFE_INTEGER` weeks) fail closed through `equivalentTime`'s
`RangeError` — **confirmed correct, no clamp and no second guard**, the `B-03-03` class;
**`B-03-03` updated** (F05 discharged its expectation for the B-goal table; Phase 9 still owns the
display handling) · **N3** `tests/f01` clean-copy timing (~59 s; a concurrent-with-build launch hit
the wall clock, not a test) — accepted, covered by the DR-42 C sequential rule → `B-03-05`, no new
item · **red-first note accepted** (bite proven by 20/20 mutants plus the red-before pin
measurement).

### E. Disposition

**`B-03-09`** opened (F05 uncommitted — commit `phase-03: feasibility label and B-goal table [F05]`
**AUTHORIZED**, explicit paths only, never `git add -A`,
`packages/fitness/package.json`/`tsconfig.json`/`pnpm-lock.yaml` unchanged and out; then QA's
fresh-clone re-check with the numbers in the gate §7 — **one clone recommended to close `B-03-02`,
`B-03-04`, `B-03-07`, `B-03-08` and `B-03-09`**; the F03 commit is recorded as landed at `ee437ba`
and the F04 commit at `7683733`). `tests/phase-02` guards **not re-measured and not invalidated** by
F05 (only `packages/fitness/src`, `tests/f01/workspace-contract.test.mjs` and `tests/phase-03/**`
changed) — re-measured at the Phase 03 regression. `state.md` (F05 **ACCEPT**, current **F06**,
rework loop 0, not blocked, F05 fresh-clone note), `backlog.md`, `status.md`,
`memory-bank/activeContext.md`, `memory-bank/progress.md` and the F06 card updated. No code, test,
git or config change by PM. **F05 does not reopen; F04, F03, F02 and F01 do not reopen.** No owner
approval is implied: the phase still ends at `awaiting_owner`. No escalation: no behaviour-changing
spec contradiction surfaced.

## DR-46: Phase 3 F06 gate (round 1) — SEND BACK at rework loop 1, the `D-03-F06-1` fail-closed ruling, rework instruction R-01, the scope guard, `B-03-10` / `B-03-11`

F06 QA round 1: **PASS WITH NOTES**, **0 blocker / 0 major / 1 minor open `D-03-F06-1`**
(`D-03-F06-2` CLOSED inside QA; **mutation controls not run** — tool permission denial, accepted as
an honest limitation, **no mutation score may be claimed for F06**). Gate **and** rework instruction:
`docs/reports/phase-03/features/F06-volume-readiness-gate.md` (§2 = R-01, §3 = Allowed Files, §4 =
closure conditions). Rework loop **1 of max 3**. **F06 is not accepted; F01–F05 do not reopen.** No
owner approval implied.

### A. SEND BACK, not ACCEPT-with-backlog

The defect is a **breach of the invariant the criterion itself states**, not a note on an edge:
REQ-F06-8 ("No `NaN`, no `Infinity`, no negative week count"), AC-F06-6 ("no
`NaN`/`Infinity`/negative week count in a successful result") and `volume.ts:110`'s own docblock.
Three guard-valid input classes return **successfully** with `Infinity`:

- (a) **log collapse** — `maxWeeklyIncreasePct` in `(0, ≈1.11e-14]` makes `1 + pct/100 === 1` in
  doubles → `Math.log(1) === 0` → the call **succeeds** with `weeksNeededVolume: Infinity`,
  `volumeMissingWeeks: Infinity`, `missingWeeks: Infinity`;
- (b) **volume ratio overflow** — `avgWeeklyKm4w: Number.MIN_VALUE` → `peakWeeklyKm / avgWeeklyKm4w`
  overflows → succeeds with `weeksNeededVolume: Infinity`;
- (c) **long-run quotient overflow** — `longRunStepKm: Number.MIN_VALUE` → `remainingKm /
  longRunStepKm` overflows → succeeds with `weeksNeededLongRun: Infinity`.

Accepting with a backlog entry would convert a stated acceptance criterion into a note (PM rule 2),
and the backlogged `B-03-06` class does not carry: there the inputs sit outside the card's
enumerated invalid-input list, are unreachable through the typed signature and fail **closed**; here
the inputs are ordinary finite numbers inside the card's own accepted domain and the failure is
**open**. Phase 4 `generatePlan` consumes `missingWeeks` / `volumeMissingWeeks` directly.

### B. Ruling — fail closed with `RangeError`

Not a clamp/saturation (F05 `B-03-03` "no clamp" precedent; the card's own `avgWeeklyKm4w: 0` →
`RangeError` ruling), not a `Math.log1p`/formula rewrite (REQ-F06-3 states the formula literally; the
developer must stop and report if they prefer it). Required outcome (`volume.ts`, one module, no new
export/file/signature/config parameter):

1. Guard (a): where the volume target rises and `1 + maxWeeklyIncreasePct / PERCENT_SCALE === 1` —
   the condition expressed **tolerance-free**, **no `1e-14` or equivalent literal** (REQ-F06-9 /
   QA threshold scan stays green) — throw `RangeError` naming `maxWeeklyIncreasePct` and the value.
2. Guard (b): where the volume target rises and `peakWeeklyKm / avgWeeklyKm4w` is not finite → throw
   `RangeError` naming `avgWeeklyKm4w` and its value.
3. Guard (c): where the long-run target rises and `(peakLongRunKm - longestRecentRunKm) /
   longRunStepKm` is not finite → throw `RangeError` naming `longRunStepKm` and its value.
4. Final invariant: no successful `VolumeReadiness` carries a non-finite number in any of the eleven
   fields.
5. Guards run before the arithmetic they protect; `RangeError` only, never `TypeError`; message style
   follows the module's existing form (argument name + received value).

**Scope guard (explicitly NOT authorized):** no clamp / saturation / `Number.MAX_VALUE` ceiling; no
new upper bound on `weeksAvailable` / `peakWeeklyKm` / `avgWeeklyKm4w`; no change to the two
conditional guards (`maxWeeklyIncreasePct` / `longRunStepKm` still accept `0` or negative while the
target is flat); no change to the share rounding, the strict `>` comparison, the flag semantics, the
`+10 %`-never-relaxed behaviour or the eleven-field key order. **The accepted/rejected boundary is
finiteness, not magnitude** — QA's oversized pair (`avgWeeklyKm4w` `1e-9` → `peakWeeklyKm` `1e9`
@10 %) must still return **435 / 1e9** whole weeks and `maxWeeklyIncreasePct` `1e-13` must still
succeed.

### C. Allowed Files — rework 1 (developer)

`packages/fitness/src/volume.ts`, `packages/fitness/src/volume.test.ts` and the "## Rework 1"
section of `docs/reports/phase-03/features/F06-volume-readiness-dev-report.md`. **Not** allowed:
`src/index.ts`, `src/index.test.ts` (no export change — `src` stays exactly **16** files, runtime
surface stays exactly **8** names), every other `packages/fitness/src/*`, all of `tests/**`,
package manifests, `pnpm-lock.yaml`, root configs (the package stays dependency-free, DR-37).

### D. Closure conditions (round 2 evidence required)

Colocated fail-before / pass-after pins for the three classes plus the finiteness-not-magnitude
boundary; QA round 2 shows (i) the three repro calls throw `RangeError` naming argument and value and
**succeeded with `Infinity`** against the pre-rework code (two-sided pin), (ii) a finite-invariant
sweep over a valid grid **and** the 10 000 seeded property cases (oracle expects the throw for a
degenerate tuple; no existing counter weakened), (iii) **every previously accepted F06 value
unchanged** (AC-F06-1 `toEqual` owner scenario, AC-F06-2 8/18-week cases, AC-F06-3 boundaries,
AC-F06-4 formula table, AC-F06-5 share edges, AC-F06-6 72-row invalid-input matrix, AC-F06-7
determinism / 8-combination `NODE_ENV` × `TZ` / source scans incl. **no new threshold literal**,
AC-F06-8 barrel + package contract), (iv) root gates **as measured** (`pnpm test` ×4 `NODE_ENV`,
`pnpm typecheck` **8** `Done`, `tests/f01` **77/77**, Phase 3 QA Vitest isolated + `node --test` with
**zero `not ok`** lines, DR-33 C), (v) verdict PASS / PASS WITH NOTES with **`D-03-F06-1` CLOSED**
and no new blocker/major.

### E. Accepted in this pass, no action

- `D-03-F06-2` (QA closed its own `peakWeeklyKm: 0` / `peakLongRunKm: 0` assertion gap with
  discriminating tests + a negative control) — **CLOSED**, no production change.
- The **seven QA-owned pin adaptations** confirmed in writing (additive, exact sets, nothing
  deleted/skipped/loosened): `tests/f01/workspace-contract.test.mjs` exact `src` set **14 → 16**; the
  five `f0N-package-contract.test.mjs` suites `F0N_SRC_FILES` at **16** with their `length`
  assertions; the five earlier barrel runtime-surface arrays **7 → 8** names.
- The developer-owned `src/index.test.ts` additive pin (exactly `'volumeReadiness'`, eight names,
  exact `toEqual` set — DR-41 A).
- QA note N2 (comment-only docblock correction in stale `f03`/`f04`/`f05` barrel suites) accepted.

### F. Mutation controls

**Not run** (tool permission denial on the round-1 harness) — accepted as an honest limitation.
**No mutation score may be claimed for F06**; the bite evidence for the fix is the two-sided repro
pin plus the colocated pins.

### G. Notes ruled

N1 (M22 analysis, bite closed by `D-03-F06-2`), N2, N3 (4 QA tests added, 127 → 131), N4 and **N6**
(the long-run share flag is reported, never applied — `longRunRampAllowed ===
longRunShareExceedsLimit`, the +10 % rule is never relaxed) **accepted**; **N5** `avgWeeklyKm4w: 0`
→ `RangeError` **confirmed as the contract**, and how Phase 4 seeds a brand-new runner's starting
volume is a **Phase 4 card decision** → **`B-03-11`** (with the forward note: the planner must
resolve `maxWeeklyIncreasePct`, `longRunStepKm`, `avgWeeklyKm4w` and `peakWeeklyKm` to
non-degenerate values, because the fitness model now fails closed rather than returning an infinite
horizon, and it must not add a clamp on the model's behalf). QA's PASS WITH NOTES verdict stands —
it is the AC-F06-6 invariant breach that makes the gate SEND BACK, not a QA error.

### H. Disposition

**`B-03-10`** opened (F06 uncommitted) — **no commit is authorized while the gate is SEND BACK**:
the commit `phase-03: volume readiness [F06]` + fresh-clone re-check are authorized only at an
ACCEPT gate, and that clone should also close `B-03-02`, `B-03-04`, `B-03-07`, `B-03-08` and
`B-03-09`. **`B-03-11`** opened non-blocking (forward note to the Phase 4 `generatePlan` card). No
file-set or runtime-surface movement in the rework → no QA-owned pin edit and no barrel-line regex
edit. `state.md` (F06 **SEND BACK**, rework loop 1, blocked **no** — developer rework 1 next),
`backlog.md`, `status.md`, `memory-bank/activeContext.md`, `memory-bank/progress.md` and the F06
card/gate updated. No code, test, git or config change by PM. **F06 is not accepted; F01–F05 do not
reopen.** No escalation: no behaviour-changing spec contradiction surfaced.

## DR-47: Phase 3 F06 gate (round 2) — ACCEPT at rework loop 1, `D-03-F06-1` CLOSED, notes N7-N12 ruled, `B-03-10` authorized

F06 QA round 2: **PASS WITH NOTES**, **0 blocker / 0 major / 0 minor**, **`D-03-F06-1` CLOSED**,
**8/8 ACs PASS** (`D-03-F06-2` closed in the round-1 QA pass and accepted at the round-1 gate).
Gate: `docs/reports/phase-03/features/F06-volume-readiness-gate.md` (round-2 section; the round-1
SEND BACK record is retained in its §History). Rework loop **1** (1 of max 3 used); **all six Phase
03 features are ACCEPT**; F06 does not reopen, F01–F05 do not reopen. No owner approval implied; no
milestone tag.

### A. Rework 1 landed exactly R-01's scope

`packages/fitness/src/volume.ts` **249 → 283** lines: guard (a) `1 + maxWeeklyIncreasePct /
PERCENT_SCALE === 1` in `weeksForVolume` (tolerance-free, **no `1e-14` literal**), guard (b)
`!Number.isFinite(peakWeeklyKm / avgWeeklyKm4w)`, guard (c) `!Number.isFinite((peakLongRunKm -
longestRecentRunKm) / longRunStepKm)` and the final finite-result invariant on both week counts — all
`RangeError` naming the argument and the received value. **No export, no new file, no signature or
config change** (`packages/fitness/src` still exactly **16** files, runtime surface still exactly
**8** names, `src/index.ts` and `src/index.test.ts` untouched), **no `Math.log1p`**, no formula
rewrite, no clamp/saturation/ceiling (`grep -n "1e-14\|log1p\|1\.1\|1e-15\|1e-13\|MAX_VALUE\|MAX_SAFE"`
over `volume.ts` → no matches), the two conditional guards still accept `0`/negative/
`Number.MIN_VALUE`/`1e-15` while the target is flat, nothing in `tests/**` touched by the developer,
no manifest / lockfile / root-config change (dependency-free, DR-37). Colocated
`src/volume.test.ts` grew **79 → 88**.

### B. Closure evidence accepted (QA-produced, as measured)

- **Two-sided repro:** the three R-01 calls **returned** with `Infinity` against the pre-rework
  mirror (round-1 249-line scratch copy) and **throw `RangeError`** naming argument + value against
  the delivered code (`maxWeeklyIncreasePct … received 1e-15`, `avgWeeklyKm4w … received 5e-324`,
  `longRunStepKm … received 5e-324`); QA's new pin file 8 failed / 9 passed on the mirror →
  **17/17** delivered — fail-before / pass-after on the criteria themselves.
- **Finiteness, not magnitude:** `maxWeeklyIncreasePct: 1e-13` succeeds; `avgWeeklyKm4w: 1e-9` →
  `peakWeeklyKm: 1e9` @10 % → **435** weeks; `longRunStepKm: 1e-9` → **18e9** weeks; a `1e300 /
  1e-8 = 1e308` ratio succeeds while `1e309` throws.
- **Finite-result invariant asserted, not assumed:** a **175**-call valid grid + a **10 000**-case
  seeded extreme-magnitude sweep → **0** non-finite values in any of the eleven fields, guard
  counters (a)/(b)/(c) **2 801 / 1 797 / 819**, **0** unexpected throws; the round-1 10 000-case
  oracle is unchanged (pools bounded, counters not weakened, an unexpected throw remains a recorded
  failure).
- **Every previously accepted F06 value unchanged** — owner scenario `toEqual` (9 / 18 weeks,
  `missingWeeks` 0, `ready` true, share **0.682**, both flags true), the 8-week case (`missingWeeks`
  10 with the flag true — the +10 % rule never relaxed), AC-F06-3 boundaries, the AC-F06-4 table
  (20→40 @10 % 8 / @20 % 4, 20→25 3, 50→60 2; long run 12→30 at step 1/2/0.5/5 → 18/9/36/4),
  AC-F06-5 share edges, the **72**-row invalid-input matrix, determinism + **8**-combination
  `NODE_ENV` × `TZ` byte-identity, purity/source scans **14/14** with bite samples, barrel identity +
  exact eight-name surface, `tsc` probes.
- **Root gates as measured:** `pnpm test` **56 files / 1486 tests** ×4 `NODE_ENV`
  (`packages/fitness` **8 / 347**, `src/volume.test.ts` **88**); `pnpm typecheck` **8** `Done`;
  `pnpm lint` / `format:check` 0; `pnpm build` = pinned baseline (`dist/index.html` 0.57 kB, CSS
  7.22 kB, JS 348.14 kB │ gzip 108.18 kB, precache 7 entries / 347.71 KiB); `tests/f01` **77/77**,
  `tests/f02` 38/38, `tests/f03…f07` **398/398** sequential (`--test-concurrency=1`, Phase 01 total
  **513/513**); `tests/phase-02` 2371 Vitest (isolated) + **264/264** `node --test`; Phase 3 QA
  Vitest **44 files / 742 tests** ×3 isolated (**148** F06), `node --test` **71 suites / 207 tests**
  ×3 with **zero `not ok`** (**38** F06).
- The accepted seven QA-owned pin adaptations stand as confirmed in DR-46 E; **no further pin edit
  and no barrel-line regex edit** was needed (DR-43 C held a third time). After this commit
  `tests/phase-03/f01…f06/**` are the **six** point-in-time suites the Phase 4 cards must name.

### C. Mutation controls — targeted set only

A **7-control** set over the rework hunks on a scratch mirror: **6 killed** (guards (a)/(b)/(c)
removed; the forbidden `1e-14` tolerance form; a magnitude ceiling instead of finiteness) and
**1 equivalent survivor** (M05, the final invariant — unreachable by analysis once guards (a)-(c)
hold; 0 invariant throws in 10 000 extreme cases). **No overall F06 mutation score is claimed**
(the round-1 28-mutant harness has no complete run) — accepted as an honest limitation, as recorded
in DR-46 F.

### D. Notes ruled (round 2)

**N7** (bounded property generator, no counter weakened; the degenerate class covered by the new
extreme sweep whose oracle expects the `RangeError`) accepted · **N8** (the final invariant is
defensive / M05 equivalent) **accepted as the contract**, not a coverage hole — it fails closed if a
future change opens an uncovered path · **N9** (QA's new
`tests/phase-03/f06-volume-readiness/f06-nonfinite-guard.acceptance.test.ts`, **17** tests; F06
**8 files / 148** Vitest + **38** `node --test`) accepted and added to the commit paths · **N10**
(targeted 7-control set only, 6 killed / 1 equivalent; no overall F06 mutation score) accepted and
recorded · **N11** (F06 uncommitted at round 2, working-tree evidence at HEAD `20631fb`) confirmed
· **N12** (forward note `B-03-11` re-confirmed: the model fails closed on degenerate magnitudes while
finite-but-huge answers still succeed; the Phase 4 `generatePlan` card must resolve
`maxWeeklyIncreasePct`, `longRunStepKm`, `avgWeeklyKm4w` and `peakWeeklyKm` and must not add a clamp
on the model's behalf) accepted — `B-03-11` stays open, non-blocking, **no Phase 3 action**.

### E. Disposition

**`B-03-10` AUTHORIZED** — orchestrator commits F06 (`phase-03: volume readiness [F06]`, **explicit
paths only, never `git add -A`**, so `apps/web/.vite/`, `.openidea/` and the pre-existing
`.commandcode/taste/taste.md` modification stay out): `packages/fitness/src/volume.ts`,
`volume.test.ts`, `index.ts`, `index.test.ts`, `tests/f01/workspace-contract.test.mjs`, the five
earlier `tests/phase-03/f01…f05` package-contract + barrel acceptance suites,
`tests/phase-03/f06-volume-readiness/**` (incl. `f06-nonfinite-guard.acceptance.test.ts`), the F06
reports (card, dev report incl. "## Rework 1", test report incl. the round-2 addendum, gate) and the
PM doc updates; `packages/fitness/package.json`, `packages/fitness/tsconfig.json` and
`pnpm-lock.yaml` unchanged and out. Then QA's fresh-clone re-check at that HEAD (`state.md` §"F06
fresh-clone re-check") — **one clone also closing `B-03-02`, `B-03-04`, `B-03-07`, `B-03-08` and
`B-03-09`** — then the **Phase 03 completion** (QA full regression → `phase-report.md` +
`phase-gate.md` → `awaiting_owner`). `state.md`, `backlog.md`, `status.md`,
`memory-bank/activeContext.md`, `memory-bank/progress.md` and the F06 gate updated. **All six Phase
03 features ACCEPT; F06 does not reopen; F01–F05 do not reopen.** No owner approval implied; no
milestone tag; no escalation.

## DR-48: Phase 03 phase gate — QA regression PASS at `bfc0c0d`, all six feature gates ACCEPT, regression notes N-R-01…N-R-10 ruled, backlog closures, owner gate REQUIRED

QA Phase 03 full regression: **PASS**, **0 defects** (0 blocker / 0 major / 0 minor), clean clone at
`bfc0c0daeecc5f2768ac2b4a09b855f024b5a38b` (`phase-03-fitness-model`, `phase-03: volume readiness
[F06]`). Report: `docs/reports/phase-03/phase-regression-report.md`. Phase report
`docs/reports/phase-03/phase-report.md`; phase gate `docs/reports/phase-03/phase-gate.md`.

### A. Feature gates — all six ACCEPT

F01, F02, F03, F04, F05 at rework loop 0; **F06 at rework loop 1** (round 1 SEND BACK on
`D-03-F06-1`, DR-46; round 2 ACCEPT with `D-03-F06-1` CLOSED, DR-47). 6/6 feature gates ACCEPT;
**0 blocker / 0 major / 0 minor open** (`D-03-F03-1` backlogged as `B-03-06`, `D-03-F06-1` and
`D-03-F06-2` closed).

### B. Regression evidence accepted (QA-produced, fresh clone at `bfc0c0d`)

Clone `git status --porcelain` empty before and after; `pnpm install --frozen-lockfile` 0;
`pnpm lint` 0; `pnpm typecheck` 0 with **8** `Done`; `pnpm test` **56 files / 1486 tests** under
`NODE_ENV` unset, `development`, `test` and `production` (`packages/fitness` **8 files / 347
tests**); `pnpm format:check` 0; `pnpm build` = pinned baseline (`dist/index.html` 0.57 kB, CSS
7.22 kB, JS 348.14 kB │ gzip 108.18 kB, precache 7 entries / 347.71 KiB); `pnpm test:e2e` 0 with the
Phase 9 notice; `pnpm --filter @coach/api exec wrangler deploy --dry-run` 0 (no deploy, no secret
command). Phase 01 suites **513/513** (`tests/f01` **77/77** with the exact flat **16**-file `src`
set and 8 runtime names, `tests/f02` 38/38, `tests/f03…f07` **398/398** sequential —
`--test-concurrency=1`, DR-42 C). Phase 02 `node --test` guards **264/264** ×3 with zero `not ok`
(`f01-vite-ignore-config` **14/14** in the clone, `f02-source-scan` **14/14**, `f11-readme-phase2`
**19/19**); isolated Phase 02 Vitest **47 files / 2371 tests** ×3 (+ `NODE_ENV=production`). Phase
03 `node --test` guards **71 suites / 207 tests** ×3 with zero `not ok`; isolated Phase 03 Vitest
**44 files / 742 tests** ×3 (+ production); `pnpm exec vitest run packages/fitness/src` **8 / 347**;
independent spec-derived probe **95 assertions / 0 failures** across four host timezones and four
`NODE_ENV` values — including the owner example `ambitious` at `neededRate` 0.27265 and the Appendix
C rows exact/within tolerance (VDOT Δ 0.0048 / 0.0043; times Δ 0 s; paces 0/0/0/0/+1/+1 vs ±2 s/km).

### C. Regression notes ruled

- **N-R-01 (PM doc issue — FIXED at this gate):** `docs/reports/decisions.md` carried no `DR-46` /
  `DR-47` sections although `state.md`, `status.md`, `backlog.md` (`B-03-10`), the F06 reports,
  `memory-bank/**` and `activeContext.md` cited them. Documentation drift only — no product, config
  or test effect, and PM-owned (QA correctly did not edit the file). **PM wrote both records at this
  gate (DR-46, DR-47, above) from the F06 gate file and the `state.md` records; nothing else in
  `decisions.md` changed.** *Lesson recorded: a gate record cited by another PM file must be written
  in the same pass, not only referenced.*
- **N-R-02** every Phase 03 count is a **superset** of the feature-era count (`pnpm test` 51/1190 →
  52/1247 → 53/1275 → 54/1344 → 55/1398 → **56/1486**; Phase 03 QA Vitest 99 → 277 → 365 → 494 →
  594 → **742**; Phase 03 `node --test` 39 → 66 → 97 → 131 → 169 → **207**; `src` 6 → 8 → 10 → 12 →
  14 → **16**; runtime surface 2 → 3 → 4 → 6 → 7 → **8**) — accepted, every number measured, none
  tuned.
- **N-R-03** the captured install tail carries only the expected non-fatal
  `Ignored build scripts: esbuild, workerd.` (`B-01-03` class); install exited 0 with
  `pnpm-lock.yaml` unchanged — accepted (`B-01-03`/`B-01-05` stay observations).
- **N-R-04** the isolated Phase 03 Vitest runner under DR-35 C: longest Phase 03 test 1506 ms
  (`f02-inverse-property`), the two 10,000-case Phase 02 property suites inside the 5 s default
  (`Duration 8.63s`) — `B-02-22` did not reproduce; the isolated-runner rule stands.
- **N-R-05** `pnpm test:e2e` is the honest placeholder; no UI in Phase 3, so no 375 px / offline
  manual check applies; the PWA precache is unchanged — accepted, carried to the owner review pack.
- **N-R-06** `tsc` reports `Scope: 8 of 9 workspace projects` (the root package has no `typecheck`
  script by contract, `B-01-01` guard) and `pnpm typecheck` printed **8** `Done` lines — accepted.
- **N-R-07** the working repository still carries `?? .openidea/` and a modified
  `.commandcode/taste/taste.md`; neither is Phase 03 work, neither is in any of the six Phase 03
  commits, the clone has neither, and `.openidea/` is not covered by the tracked `.gitignore` (only
  a forbidden `git add -A` could sweep it in) — accepted; the explicit-paths-only rule stands.
- **N-R-08** `trainingPaces(29.7)` returns interval 356 and repetition 337 s/km where Appendix C
  prints 5:55 / 5:36 — the documented half-up integer-rounding effect, inside ±2 s/km,
  `trainingPaces(37.9)` exact — accepted, not a defect, nothing lowered.
- **N-R-09** Riegel (Appendix C row 7, 4:56:49) is asserted **for comparison only**; the package
  exports no `riegel` / `predictedTimes` helper (exact 8-name runtime surface) — accepted.
- **N-R-10** the F06 mutation evidence is a **targeted 7-control set** (6 killed / 1 equivalent
  `M05`), not an overall mutation score; no mutation run was performed in this regression — accepted
  and recorded.

### D. Backlog closures (regression evidence at `bfc0c0d`)

**CLOSED — six items** (all were blocked only on the Phase 03 commits + the one fresh-clone
re-check, and the single clone at `bfc0c0d` closed them together, as DR-47 E anticipated):
**`B-03-02`** (F01 `59dbb3a`), **`B-03-04`** (F02 `377ecd8`), **`B-03-07`** (F03 `ee437ba`),
**`B-03-08`** (F04 `7683733`), **`B-03-09`** (F05 `20631fb`) and **`B-03-10`** (F06 `bfc0c0d`). Each
closure condition was "commit present + fresh-clone re-check matched"; every expected number matched,
`tests/f01` **77/77**, Phase 03 layers **742 + 207**, no F01–F06 feature reopens.

**Still open, non-blocking, each owned by a later card (5):** **`B-03-01`** (README drift about
`packages/fitness` — deferred to the **Phase 4 card**, which must name the three
`tests/phase-02/f11-readme-phase2-refresh` assertions it adapts), **`B-03-03`** (48 h bracket
endpoint reachable only from ≈72.7 km; the **Phase 9** predicted-times screen owns display handling;
F05 discharged its B-goal-table expectation with no clamp), **`B-03-05`** (build-bearing suites run
sequentially — standing procedure, honoured in this regression), **`B-03-06`** (`Symbol`/`TypeError`
class, minor, backlogged not reworked, one class-wide decision across `paces.ts`, `vdot.ts`,
`equivalent-time.ts`, `baseline.ts` and `feasibility.ts`), **`B-03-11`** (forward note to the
**Phase 4 `generatePlan` card**: seed a brand-new runner's starting volume and keep
`maxWeeklyIncreasePct` / `longRunStepKm` / `avgWeeklyKm4w` / `peakWeeklyKm` non-degenerate; do not
add a clamp on the model's behalf). No carried Phase 01/02 item reopens.

### E. Disposition

`docs/reports/phase-03/phase-report.md` and `docs/reports/phase-03/phase-gate.md` written;
`docs/reports/phase-03/state.md` set to **`awaiting_owner`**; `status.md`, `backlog.md`,
`owner-actions.md` (**OA-06** + the Phase 03 owner-review pack), `memory-bank/activeContext.md` and
`memory-bank/progress.md` updated. **Owner gate REQUIRED**; milestone tag **not yet** (`m1-ready` is
only eligible after Phase 11 owner approval); **no `OWNER_APPROVED.md` written by PM**, nothing
merged, nothing tagged, no deploy, no secret command, no code/test/git action by PM. Stopping for
owner review (WORKFLOW §3-4). No escalation open.

## DR-49: Phase 4 — `packages/planner` workspace links, the additive `exports` keys, and the pre-authorized QA guard adaptations

**A. Dependency record (new dependency approval, AGENTS.md "no new dependency without PM record").**
`packages/planner` declares **exactly two** runtime dependencies, both internal workspace links:
`"@coach/shared": "workspace:*"` and `"@coach/fitness": "workspace:*"`. **No external dependency is
added anywhere** — no `zod` declaration in the planner (it validates through the shared
`templateSchema` / `planSchema` and never imports `zod`), no hash/crypto library (the input hash is
a pure in-house FNV-1a), no date library, no `zod/mini`, no Dexie, no Playwright. The planner is a
**pure** package like `packages/fitness` (DR-37): no I/O, no `Date.now()`, no unseeded randomness,
no `eval`/`Function`, no `console.`, no `node:` imports — `now` and every seed are parameters.
`pnpm install` is run once in F01 and the updated `pnpm-lock.yaml` is committed; the only lockfile
change is the `packages/planner` importer (two `link:` entries) and the link resolution.

**B. Manifest entry points.** `packages/shared/package.json` and `packages/fitness/package.json`
have no entry-point field today, so `@coach/planner` cannot resolve them under
`moduleResolution: Bundler`. Each gains **one additive key only**:
`"exports": { ".": "./src/index.ts" }`. Nothing else in those manifests changes (no `main`, no
`types`, no `dependencies`, no `scripts`, no `version`); no `paths` mapping in
`tsconfig.base.json`; no `packages/shared/src` or `packages/fitness/src` change. If `pnpm typecheck`
rejects the `exports` target the developer **stops and reports** — a PM card revision follows, not a
second attempt form.

**C. QA-only guard adaptations pre-authorized in the F01 card (scoping-only, additive or exact-set
extensions, stricter than before; nothing deleted, skipped, focused or lowered; the developer never
edits `tests/**`).** These four families pinned "the other five packages are dependency-free" and
"the shared manifest has exactly six keys":

1. `tests/f01/lib.mjs` — `DR14_PACKAGE_DEPS` gains `planner: ['@coach/shared', '@coach/fitness']`;
   the per-importer membership check stays.
2. `tests/f01/workspace-contract.test.mjs` — the `packages/planner` placeholder block retires and is
   replaced by a **positive pinning** block (the `packages/fitness` F01 precedent): manifest contract
   with **exactly** the two workspace dependencies and no dev/peer/optional field, tsconfig contract,
   barrel relative-re-export rule (type-aware, `PACKAGE_NAME` retired), and the exact flat `src`
   set (starting at **4** files, extended additively by each later Phase 4 feature).
3. `tests/phase-02/f01-record-envelope-and-ulid/f01-workspace-manifest.test.mjs` —
   `DEPENDENCY_FREE_PACKAGES` loses `planner` (four remain); the allowlist map gains
   `planner: ['@coach/shared', '@coach/fitness']`; the "other five packages have empty lockfile
   importers" test becomes four; the `packages/shared` exact key list gains `'exports'`.
4. `tests/f04/dependency-contract.test.mjs` — `PACKAGE_IMPORTER_DEPS` gains
   `'packages/planner': ['@coach/shared', '@coach/fitness']`; the per-importer membership check, the
   `apps/web`/`apps/api` branches and the `FORBIDDEN` list stay byte-identical.

**D. Not invalidated (PM re-checked at phase start).** `packages/shared/src` and
`packages/fitness/src` are untouched by Phase 4 (no `packages/shared/src` file-count or barrel-symbol
pin moves); `tests/phase-03/f01…f06/**` (their fitness manifest assertions are per-field and their
`packages/fitness: {}` lockfile-importer regex still holds); the two Phase 02 source scans
(`packages/shared/src` only); `tests/f01/clean-clone.test.mjs` (the lockfile must be committed with
F01); `tests/f01/scope-boundary.test.mjs`; `tests/f05`/`f06` dependency guards; `tests/f07/**`.

## DR-50: Phase 4 PM contract defaults where §4.1-§4.3 are silent (incl. `B-02-08` Phase 4 half, `B-02-10`, `B-03-11`)

The build plan fixes the deliverables, the limits, the pace grammar, the named functions and the six
generation steps; the shape of the API and the arithmetic details below are PM defaults, recorded so
every card is testable. Each is behaviour-changing only where the spec is silent.

**A1. `parseTemplate` boundary.** `parseTemplate(source: string, options?: { format?: 'json' | 'csv';
header?: TemplateHeader }): Template` returns the shared `Template` type verbatim (expression strings
stay strings, no derived values); it throws `TemplateValidationError extends Error` with `name`,
a bounded English `message` (never echoing more than 200 characters of user data) and an aggregated,
deterministically sorted readonly `issues: TemplateIssue[]` (`{ path, message }`). Validation order:
UTF-8 byte length ≤ 262 144 (`$` issue, no parsing attempted) → `JSON.parse` guarded → plain-object
check → `templateSchema.safeParse` (strict, unknown keys rejected at every level) → semantic rules
(session phase declared; phase names ∈ `base|build|peak|taper`, no duplicate, `|Σ fractions − 1| ≤
1e-9`; `weeks.min ≤ weeks.ideal ≤ weeks.max`; `quality !== long`; every segment `pace` parses via
`parsePaceToken`; every string `distanceKm` is `fill` / `progress` / `progress-<N>` with `N ∈
1..200`; every string `startKm` parses via `parseExpression`; `tests[].week` is an integer `1..104`
or `^fraction:(0(\.\d{1,6})?|1(\.0{1,6})?)$`; `taperWeeks < weeks.max`). **Every string anywhere in
the document must be ≤ 500 characters and must contain no control character** (`U+0000`–`U+001F`,
`U+007F`) — the last is the **Phase 4 half of `B-02-08`**: fail closed (reject, never strip), so the
returned `Template` is byte-faithful to a clean input; the Phase 8 half (`Adjustment.params`) stays
open with its own owner.

**A2. CSV.** `format: 'csv'` requires `options.header` (`Template` minus `sessions`); missing or
invalid header is an issue at `header` (no hidden built-in coupling, one `Template` type). Header
line exactly `week,day,kind,distance_km,segments`; each later non-empty line is one session row of
five cells (`week` = a declared phase name; `day` = the header's quality or long weekday; `kind`;
`distance_km` = a number or a distance token; `segments` = `;`-separated `type[:distanceKm[:pace]]`)
→ session ids `csv-<rowNumber>`; the assembled document then runs the same schema + semantic
pipeline as JSON.

**A3. Pace grammar + expression grammar.** `parsePaceToken(source): PaceToken | null` — one
module-level anchored regex, tokens in the §4.1 order, optional `+Ns`/`-Ns` with `1 ≤ N ≤ 600`
(`PLANNER_LIMITS.maxPaceOffsetSeconds`), `null` for anything else (no throw, no dynamic regex).
`parseExpression(source)` — hand-written recursive descent with `max` (≥ 2 args), `min` (≥ 2 args),
`round` (exactly 1), `+ - * /`, parentheses, numeric literals, the four profile variables
(`longestRecentRunKm`, `avgWeeklyKm4w`, `runsPerWeek`, `experienceMonths`); no exponent, no unary
minus, no strings, no other identifier (rejects `eval`, `Function`, `constructor`, `__proto__`,
`prototype`, `globalThis`, `process`, `require`, `import`, backticks, `;`, `=>`, `.`, `%`),
length ≤ 500, depth ≤ 8, `{ ok: true, node } | { ok: false, message }`.
`evaluateExpression(node, variables)` throws `RangeError` (naming the problem, `typeof`-checked
first — `B-03-06` lesson) on an unknown variable, a non-finite value or result (incl. division by
zero), or a malformed node.

**A4. `PlannerLimits` (F01).** One deep-frozen `PLANNER_LIMITS` object holds every Phase 4 constant:
`maxTemplateBytes 262_144`, `maxStringLength 500`, `maxExpressionDepth 8`, `maxPaceOffsetSeconds
600`, `paceTokens`, `expressionFunctions`, `expressionVariables`, `distanceTokens`, `warningCodes`,
`planPhases`.

**A5. `generatePlan` week/phase/volume rules.** Structural inputs `FitnessProfileLike`, `GoalLike`,
`VdotInfo { currentVdot, confidence }`; `now` is a local calendar date; every invalid input fails
closed with a `RangeError` naming the argument and the value. `startMonday` = `mondayOfWeek(now)` if
`now` is a Monday else + 7 days; `raceWeekMonday = mondayOfWeek(goal.raceDate)`; `available =
weeksBetween(startMonday, raceWeekMonday) + 1` (race week included); `totalWeeks = clamp(available,
weeks.min, weeks.max)`; `available < 1` → `RangeError`; `available < weeks.min` → `available` weeks
(base dropped first) + `compressed_plan`; `available > weeks.max` → `weeks.max` weeks with extra
easy base weeks first, no warning. Last `taperWeeks` weeks are `taper`; the remaining weeks split
over the non-taper template phases proportionally (largest remainder, a positive fraction gets ≥ 1
week when possible). **Recovery weeks** = every `recoveryWeekEvery`-th week from week 1
(`weekNo % recoveryWeekEvery === 0`), never a taper week; targets × `recoveryWeekFactor` rounded
half-up to 0.1 km. `plannedKm` = sum of run-session km rounded half-up to 0.1 km. The +10 % rule is
enforced while the ramp is built, with only the two §4.2 exceptions (recovery return, long-run share
flag).

**A6. `generatePlan` paces + blend.** The eight tokens resolve from `trainingPaces(v(w))`
(`easy_slow`→`easySlow`, `easy_fast`→`easyFast`, `marathon`, `threshold`, `interval`, `rep`→
`repetition`), `goal` → `roundHalfUp(goal.time_s / (goal.distance_m / 1000))`, `current_race` →
`roundHalfUp(equivalentTime(v(w), template.target.distance_m) / (template.target.distance_m /
1000))`; offsets add/subtract seconds; a result outside `[1, 3600]` → `RangeError`, no clamp;
`equivalentTime`'s own `RangeError` propagates (`B-03-03`). **Blend cap:** `goalVdot =
vdotFromResult(goal.distance_m, goal.time_s)`; the week target line is `currentVdot + (goalVdot −
currentVdot) × (w − 1) / max(1, totalWeeks − 1)` when `goalVdot > currentVdot`, and the effective
VDOT is `min(targetLine, currentVdot + FITNESS_CONFIG.realisticMaxRate × (w − 1))`; when `goalVdot ≤
currentVdot` the effective VDOT stays `currentVdot` (no invented decline). The cap is the fitness
model's own realistic rate — no new constant is invented. `PlannedTarget.label` is the **source pace
token string including its offset** (it parses via `parsePaceToken`), so `rebaselinePlan` needs no
template.

**A7. `B-03-11` — `volumeReadiness` inputs (decided).** `generatePlan` calls the model only with
non-degenerate values: `avgWeeklyKm4w' = max(profile.avgWeeklyKm4w, week-1 planned km)` (a
brand-new runner never passes `0`); `peakWeeklyKm'` = the plan's peak week (≥ that average);
`peakLongRunKm` = the plan's peak long run; `longRunStepKm` = `progression.long.stepKm` when `> 0`,
else `peakLongRunKm` = the held start value (no zero divisor); `maxWeeklyIncreasePct === 0` → a
needed rise is reported as `volume_ramp_unreachable` **without** calling the model. The planner never
clamps on the model's behalf (`RangeError` from `volumeReadiness` propagates: caller bug) and adds
no clamp of its own.

**A8. `generatePlan` output + determinism.** `id` deterministic ULID, `createdAt = updatedAt =
`${now}T00:00:00.000Z``, `schemaVersion 1`, `deletedAt null`, `templateId`, `version 1`, `inputHash`
= pure in-house deterministic hash (`fnv1a32:<8 hex>`, ≤ 128 chars) over the canonical JSON of
`{ templateId, profile fields, goal, vdotInfo, now }`, weeks validated with `planSchema.parse`.
Session ids are deterministic ULIDs seeded from `inputHash` + week/day/slot via `createUlid` — the
whole plan is byte-identical for identical inputs. Strength sessions: one per `strengthDays` day not
already carrying a run session, template `A`/`B`/`C` by position, 0 km, no targets. Tests: integer or
`fraction:<f>` week (`max(1, min(totalWeeks, roundHalfUp(f × totalWeeks)))`), one extra session on
the quality day; a `stale` baseline adds the week-1 **5K time trial** on the quality day replacing
that week's quality session and emits `stale_fitness`. Warnings are fixed English messages with
`code` + optional `weekNo`, deterministic order.

**A9. `rebaselinePlan` / `diffPlans` (3-argument contract).** Frozen week = `startDate <= now`
(the in-progress week is history); future weeks (`startDate > now`) re-pace **only** from
`newVdot` (`effectiveVdot = newVdot` for every future week — no reconstructed blend). The six
VDOT-derived tokens re-resolve from `trainingPaces(newVdot)` + the label offset; `goal` and
`current_race` targets stay unchanged (they depend on the goal / the template's target distance,
which the 3-argument signature cannot see — no hidden state). Distances, kinds, titles, dates,
`plannedKm`, `phase`, `isRecovery` and every past week stay byte-identical. `version = plan.version
+ 1`, `updatedAt = `${now}T00:00:00.000Z``, `id`/`createdAt`/`inputHash`/`templateId` verbatim,
`newPlan` validated with `planSchema`; `diff = diffPlans(plan, newPlan)`. `diffPlans` is pure,
ordered by `weekNo` then `(day, slot, id)`, reports `identical`, `changedWeeks[]` with
`changedFields` and deep-copied `before`/`after`. Invalid inputs fail closed with `RangeError`
(`typeof` first); model `RangeError`s propagate.

**A10. `B-02-10` — decided, no code change.** `Plan.version` stays unbounded (integer ≥ 1, literal
REQ-F05-6) and the `progression.*.peakKm` / `stepKm` bounds stay as they are; the planner does not
narrow a shared schema in a planner phase. `rebaselinePlan` increments by 1 and throws only past
`Number.MAX_SAFE_INTEGER`.

**A11. Built-in template.** `templates/marathon-2day-v1.json` uses the §4.1 example's field values
verbatim (id, name, author, target, weeks, the six constraints, `weekPattern`, the four phase
fractions, both progressions, the half-marathon test at `fraction:0.55`) and expresses Appendix B in
relative terms only; `templates/marathon-2day-v1.csv` is the same session table in the A2 CSV format
with the header supplied by the caller. Two-space indent, LF, no control characters, ≤ 16 KB.

**A12. Owner-facing consequence.** These defaults are visible in the generated owner plan (the F05
snapshot). The owner may override any of them at phase review; a change is a card amendment, not a
silent edit of the snapshot.

## DR-51: Phase 4 test layout, pre-authorized guard pin extensions, and the standing gate rules

**A. QA layout.** Phase 4 QA suites live under `tests/phase-04/fNN-<slug>/**` with a QA-owned
`tests/phase-04/vitest.config.ts` (`root: tests/phase-04`, `include: ['f*/**/*.test.ts']`,
`env: { NODE_ENV: 'test' }`), run **isolated** (`pnpm vitest run --config
tests/phase-04/vitest.config.ts`), QA imports `packages/planner/src/**` by relative path (the
planner's own `@coach/shared` / `@coach/fitness` imports resolve through its workspace links); the
root `vitest.config.ts`, the root `test` script and the 11-script inventory stay untouched; no `@coach/*`
dependency is added to the root. QA suites may use `node:fs` to read `templates/**`; planner runtime
modules may not.

**B. Pre-authorized pin extensions (QA-only; every card names its own, additive and exact).**
`tests/f01/workspace-contract.test.mjs` planner exact `src` set: **4** (F01: `config{,.test}.ts`,
`index{,.test}.ts`) → **8** (F02: `expression{,.test}.ts`, `pace-token{,.test}.ts`) → **10** (F03:
`parse-template{,.test}.ts`) → **12** (F04: `generate-plan{,.test}.ts`) → **13** (F05:
`builtin-template.test.ts`) → **17** (F06: `diff{,.test}.ts`, `rebaseline{,.test}.ts`). The developer-owned
`packages/planner/src/index.test.ts` runtime-surface array is extended **additively and exactly** by
each card that adds a runtime export (F02 +3, F03 +2, F04 +1, F06 +2 = **8** names at the phase
gate) — it is never a length check. *(Corrected at the F01 gate, DR-52 G: the increments sum to
**8 new names** on top of F01's `PLANNER_LIMITS`, so the exact runtime surface runs
**1 → 4 → 6 → 7 → 7 → 9** names (F05 adds no runtime export) and stands at **9** names at the phase
gate — not 8. The per-card enumerations are the contract.)* F07 invalidates nothing but the three Phase 02 F11 README
assertions (named in the F07 card).

**C. Standing gate rules carried forward.** `pnpm lint` 0; `pnpm format:check` 0; `pnpm typecheck`
**8** `Done`; `pnpm test` ×4 `NODE_ENV` (unset, `development`, `test`, `production`); `pnpm build` =
pinned baseline; every `node --test` claim reports **zero `not ok`** lines (DR-33 C); the phase-02
and phase-04 Vitest runners run **isolated** (DR-35 C); build-bearing earlier-phase suites run
**sequentially** (DR-42 C / `B-03-05`); gate numbers are recorded **as measured**, never predicted.
No `any` unless commented; fail-closed `RangeError` naming the argument and the value; no clamp
added on a model's behalf.

## DR-52: Phase 4 F01 gate — ACCEPT (rework loop 0); `D-04-F01-01` resolved PM-doc-side (no guard adaptation), AC-F01-4 wording corrected, the DR-49 §C guard adaptations confirmed in writing, `B-04-01` authorized

**A. F01 ACCEPT at rework loop 0.** QA verdict **PASS WITH NOTES**, **0 blocker / 0 major**,
**AC-F01-1 … AC-F01-8 all PASS**, one minor `D-04-F01-01` that is a pre-existing **PM-owned doc**
row, not F01 code (gate: `docs/reports/phase-04/features/F01-planner-skeleton-and-workspace-links-gate.md`).
Evidence accepted as measured: `pnpm install --frozen-lockfile` 0; `pnpm lint` 0; `pnpm typecheck`
**8** `Done`; `pnpm test` **57 files / 1503 tests** ×4 `NODE_ENV`; `pnpm format:check` 0;
`pnpm build` = pinned baseline; `tests/f01` **78/78**, `tests/f04` **121/121**, `tests/phase-02`
`node --test` **265/265** with zero `not ok`, isolated Phase 02 Vitest **47 files / 2371 tests**;
isolated Phase 03 QA **44 files / 742 tests**; isolated Phase 04 QA **5 files / 53 tests** ×3
(0 flakes); `packages/planner/src` exactly **4** files; planner runtime surface
`['PLANNER_LIMITS']`; 7 guard-bite mutations fail closed. No rework instruction; rework loop stays
**0**; state not blocked.

**B. `D-04-F01-01` (minor, pre-existing) — RESOLVED PM-DOC-SIDE; a QA guard adaptation is
REJECTED.** `tests/f05/offline-manual.test.mjs` (`AC-F05-11`) asserts the `| OA-03 |` row of
`docs/reports/owner-actions.md` matches `/pending/i` ("OA-03 must stay pending until the owner runs
it"); the row read `**discharged — Phase 01 owner approval, 2026-12-15**`, so `tests/f05` was
**88/89** at HEAD. Facts: the guard was **green** at the Phase 01 gate (QA's fresh-clone regression
at `dcc4404` measured `tests/f05` 89/89) — the `discharged` wording was a later PM doc edit; the only
owner evidence is `docs/reports/phase-01/OWNER_APPROVED.md` ("Approved. Continue to next phase.")
and `docs/reports/owner-feedback.md` is **empty**; `AC-F05-11` is the one F05 criterion with no
automation (DR-07), so its guard encodes the only honest discharge condition — the owner **runs and
reports** the check. **Ruling:** the doc is wrong, not the guard. The PM restores rows
**`OA-01`, `OA-02`, `OA-03`** to `pending — not yet reported by the owner` (status cell only; every
instruction word — `preview`, `Offline`, `API: unreachable`, `375 px` — kept verbatim), each with a
dated note pointing here, and corrects the three narrative references in the same file. Phase 01
stays closed and approved — nothing reopens, none of the three gates a phase, all three remain
optional owner verifications reportable in `owner-feedback.md` at any review. **Rejected:** a
QA-only adaptation of the `AC-F05-11` assertion to accept a `discharged` row — a scoping adaptation
is legitimate only where a later PM decision or a spec fact invalidates a point-in-time assumption
(DR-09 / DR-14 / DR-26 B class, `B-01-07`, `B-02-06`); here the assertion **is** the criterion's
guardrail, and relaxing it would let a phase record claim the offline check with no owner report —
weakening an acceptance criterion, which the PM rules forbid. No code, config, dependency or test
change; no assertion lowered. **Closure condition (F02 QA, reported as measured):**
`node --test tests/f05/*.test.mjs` → **89/89** with **zero `not ok`** lines, re-verified from a fresh
clone in the `B-04-01` re-check; must close **before the Phase 04 phase gate** — a QA suite cannot be
red at the phase gate (`B-01-06`; `B-03-05` sequential run for the build-bearing suites).
**Standing rule adopted:** an owner action in `docs/reports/owner-actions.md` is discharged **only**
by an explicit owner report (an entry in `docs/reports/owner-feedback.md` or a specific owner note
in `OWNER_APPROVED.md`) — never by a phase approval alone. Applied consistently in the same edit:
`OA-05` and `OA-06` stay discharged (their owner notes answer the question explicitly:
"Recorded defaults accepted as documented"); `OA-06`'s row, which had been left `pending`, is
corrected to discharged with that quote (**DR-52 E**) so the table agrees with `status.md`.

**C. AC-F01-4 wording corrected ("11 contracted keys" → "10 contracted keys").** REQ-F01-4
("exactly these keys"), the card's Interface Contract and DR-50 A4 all enumerate **10** keys
(`maxTemplateBytes`, `maxStringLength`, `maxExpressionDepth`, `maxPaceOffsetSeconds`, `paceTokens`,
`expressionFunctions`, `expressionVariables`, `distanceTokens`, `warningCodes`, `planPhases`); no
eleventh key exists anywhere. The enumeration is the contract; the delivered object has exactly
those 10 keys and a colocated test pins the exact 10-key set (QA note N-01 accepted, no defect, no
rework). Card amended post-gate: AC-F01-4 → **10** keys; AC-F01-6's pre-QA counts replaced by the
**measured** `tests/f01` **78/78**, `tests/f04` **121/121**, `tests/phase-02` **265/265** (N-02).

**D. The four DR-49 §C QA guard adaptations — confirmed in writing (scoping-only, stricter than
before; developer edited no `tests/**`).** PM diff review at this gate:

1. `tests/f01/lib.mjs` — `DR14_PACKAGE_DEPS` gains
   `planner: ['@coach/shared', '@coach/fitness']`; per-importer **membership** check kept.
2. `tests/f01/workspace-contract.test.mjs` — the `packages/planner` placeholder block retired
   (`PLACEHOLDER_PACKAGES` excludes `planner`) and replaced by positive pinning: manifest
   name/version/private/type/typecheck-script, deps exactly the two workspace links,
   dev/peer/optional `undefined`, no `zod`, tsconfig contract, barrel relative-re-export pins
   (`PLANNER_LIMITS` present, `PACKAGE_NAME` absent, no `import`), import allowlist
   `['@coach/shared','@coach/fitness']` (+ `vitest` in tests), **exact flat 4-file `src` set**;
   5 placeholder `it`s → 6 positive pins, `tests/f01` **77 → 78**. The **quote-tolerant lockfile key
   regex** (`^ {6}'?<name>'?:\s*$`, QA note N-02) is confirmed as **scoping, not weakening**: pnpm
   quotes scoped workspace-link keys, and the exact allowlisted name is still required at the
   dependency key position — no name is newly permitted, no assertion lowered.
3. `tests/phase-02/f01-record-envelope-and-ulid/f01-workspace-manifest.test.mjs` —
   `DEPENDENCY_FREE_PACKAGES` loses `planner` (four remain: `agent`, `coach-engine`, `fitness`,
   `storage`); allowlist gains `planner: PLANNER_DEPS`; the empty-importer test becomes "the other
   four packages"; **added** positive pin that the `packages/planner` importer is non-empty,
   `groups === ['dependencies']`, exactly the two links, no dev dependency; the `packages/shared`
   exact key list gains `'exports'` **and** its value is pinned (`{ '.': './src/index.ts' }`);
   Phase 02 node run **264 → 265**.
4. `tests/f04/dependency-contract.test.mjs` — `PACKAGE_IMPORTER_DEPS` gains
   `'packages/planner': ['@coach/shared', '@coach/fitness']`; the per-importer membership check, the
   `apps/web`/`apps/api` branches and the `FORBIDDEN` list byte-identical (`tests/f04` **121/121**).

**E. `B-04-01` — F01 uncommitted at gate time; commit AUTHORIZED** (this gate is ACCEPT). Orchestrator
commits F01 (`phase-04: planner skeleton, workspace links, PLANNER_LIMITS [F01]`), **explicit paths
only, never `git add -A`** so `apps/web/.vite/`, `.openidea/` and the pre-existing
`.commandcode/taste/taste.md` modification stay out: `packages/planner/package.json`,
`packages/planner/src/{config,config.test,index,index.test}.ts`, `packages/shared/package.json`,
`packages/fitness/package.json`, `pnpm-lock.yaml`, `tests/f01/lib.mjs`,
`tests/f01/workspace-contract.test.mjs`,
`tests/phase-02/f01-record-envelope-and-ulid/f01-workspace-manifest.test.mjs`,
`tests/f04/dependency-contract.test.mjs`, `tests/phase-04/vitest.config.ts`,
`tests/phase-04/f01-planner-skeleton-and-workspace-links/**`, the F01 reports and the PM doc updates
(`docs/reports/owner-actions.md`, `docs/reports/backlog.md`, `docs/reports/decisions.md`,
`docs/reports/status.md`, `docs/reports/phase-04/{plan,state}.md`, `memory-bank/**`).
`packages/planner/tsconfig.json`, `packages/shared/src/**`, `packages/fitness/src/**`, root
scripts/configs, `apps/**` and `templates/**` are unchanged and stay out. Then QA re-runs from a
fresh `git clone` at that HEAD — expected numbers in the F01 gate §6: clone clean; install 0; lint 0;
`pnpm typecheck` **8** `Done`; `pnpm test` **57 files / 1503 tests** ×4 `NODE_ENV`; format 0; build =
pinned baseline; `pnpm test:e2e` 0 (Phase 9 notice); `tests/f01` **78/78**, `tests/f02` 38/38,
`tests/f03…f07` **398/398** sequential → Phase 01 **514/514**, in particular **`tests/f05` 89/89**
after the DR-52 B row correction; `tests/phase-02` node **265/265** zero `not ok` + isolated Vitest
**47 / 2371**; Phase 03 isolated **44 / 742** + `node --test` **71 suites / 207 tests**; Phase 04
isolated **5 / 53** ×3. **One clone closes `B-04-01` and the `D-04-F01-01` re-verification; must
close before the Phase 04 phase gate.**

**F. Note / assumption rulings (no code change, no rework, no backlog item).** QA notes N-01 → §C;
N-02 → §C/D; N-03 (dev numbers reproduced) and N-04 (PM/pre-existing working-tree files are not
F01) accepted; dev assumptions 1-5 accepted (the on-disk card filename governs; the contract's 10
keys; the `exports` key position is semantically neutral; `PlannerLimits` keeps `readonly string[]`
per DR-37/DR-50 A4; purity pinned by QA per DR-27 B); dev known gaps 2→§B, 3 (the `exports` target
is exercised by QA probes and by `pnpm typecheck` from F02, the first planner module that imports a
workspace package — no `tsconfig.base.json` `paths`, no `packages/shared/src` change), 4
(`packages/planner/node_modules/**` gitignored, out of the commit). Next feature: **F02**.

**G. Forward card/record corrections carried into F02…F06 (no contract change — the per-card
enumerations govern).** Three PM arithmetic slips were found while re-checking the F02 hand-off and
are corrected in the documents, not in any contract:

1. **F02 Allowed Files said "`packages/planner/src/index.test.ts` (additive: two entries)"** while
   its own REQ-F02-8 / AC-F02-7 / Interface Contract / DR-51 B require **three** new runtime names
   (`parsePaceToken`, `parseExpression`, `evaluateExpression`) → corrected to **three**, runtime
   surface **1 → 4**.
2. **DR-51 B's running total was wrong:** the increments (+3, +2, +1, +2) sum to **8 new names** on
   top of F01's `PLANNER_LIMITS`, so the exact runtime surface is **1 → 4 → 6 → 7 → 7 → 9** (F05
   adds no runtime export) — **9** names at the phase gate, not 8. DR-51 B carries an inline
   correction; the per-card enumerations are the contract.
3. **The stale `tests/f01` **77** prediction:** F02, F03, F04, F05 and F06 each say "`tests/f01`
   measured **77/77** after the additive `src`-set extension" — but the F01 gate measured
   `tests/f01` **78/78** (77 → 78 by the retired placeholder block: 5 `it`s → 6 positive pins). All
   five cards now read **78/78**; the additive `src`-set extensions change no test count, so
   `tests/f01` is expected to stay **78/78** through F02…F06 unless a card's QA adds tests (report
   the number as measured).

## DR-53: Phase 4 F02 — QA-only scoping authorization for the F01 phase-04 QA pins, and the `ExpressionNode` binary-variant contract amendment (rework loop stays 0)

**A. Situation (reported by QA and the developer; PM made no code, test or git change).** F02
delivered `packages/planner/src/{pace-token,expression}{,.test}.ts` plus the additive barrel and
`index.test.ts` runtime names (`packages/planner/src` **4 → 8** files, runtime surface
`['PLANNER_LIMITS']` → **1 → 4** names), measured by the developer as: `pnpm install
--frozen-lockfile` 0, `pnpm lint` 0, `pnpm typecheck` **8** `Done`, `pnpm test` **59 files / 1704
tests** ×4 `NODE_ENV`, `pnpm format:check` 0, `pnpm build` = pinned baseline, planner project **4
files / 219 tests** (config 15, index 5, pace-token 73, expression 126), `tests/f04` **8/8**.
QA's own F02 suite (`tests/phase-04/f02-pace-tokens-and-expressions/**`, **268** tests) passes, but
**six tests in `tests/phase-04/f01-planner-skeleton-and-workspace-links/` are red** — all six are
point-in-time pins written against the F01 state of `packages/planner/src` (4 files, 1 runtime name),
and the F02 card named only `tests/f01/workspace-contract.test.mjs` as QA-owned, so QA correctly
stopped instead of editing files the card did not authorize. The six, by cause (PM source review of
the F01 suite; QA reports them as measured):

1. `f01-package-and-purity.test.ts` — `SRC_FILES` is the exact flat **4**-file set
   (`readdirSync`/`listFiles` arm).
2. `f01-package-and-purity.test.ts` — the same `SRC_FILES` pin in the "the virtual probe never
   touches production sources on disk" arm.
3. `f01-package-and-purity.test.ts` — the 18-pattern forbidden-token purity scan walks **every**
   `src` file including `*.test.ts`, and F02's card-mandated rejection matrix legitimately carries
   the **string literals** `eval('1')`, `Function('return 1')()`, `process.exit(1)` in
   `expression.test.ts`.
4. `f01-package-and-purity.test.ts` — "no module other than `config.ts` re-declares the frozen limit
   literals" scans non-test modules for `longestRecentRunKm`, which `expression.ts` legitimately
   holds as a module-local variable vocabulary: the F02 card's REQ-F02-7 / AC-F02-6 require **zero
   imports** in both modules, so the vocabularies cannot be read from `./config`.
5. `f01-barrel.test.ts` — the exact runtime surface is pinned `toEqual(['PLANNER_LIMITS'])`.
6. `f01-guard-bite.test.ts` — the baseline leg runs `tests/f01/workspace-contract.test.mjs`, which is
   **57/58** until its own already-authorized planner `src` `4 → 8` extension
   (`tests/f01/workspace-contract.test.mjs`, card QA-only line, DR-51 B) is applied in the same pass.

**These are not QA defects and not a developer defect** (the developer edited no `tests/**` file and
flagged both gaps before the gate). The gap is a **PM card omission**: the F02 card named one of the
guards its own additive change invalidates instead of all of them. Recorded as **`G-04-F02-01`** (PM
card guard-scope omission, closed by this record) — **no defect id, no rework instruction, rework
loop stays 0/3, state not blocked.**

**B. AUTHORIZED — QA-only, scoping-only, stricter; nothing deleted, skipped, focused or lowered.**
Five edits, and only these:

1. `tests/phase-04/f01-planner-skeleton-and-workspace-links/f01-package-and-purity.test.ts` —
   `SRC_FILES` **4 → exact 8** (`config{,.test}.ts`, `expression{,.test}.ts`, `index{,.test}.ts`,
   `pace-token{,.test}.ts`), **both** usage arms; the assertion stays an exact, flat,
   `toEqual`/`deepStrictEqual` set — no wildcard, no prefix match, no `>=`, no length-only check, no
   subdirectory allowance.
2. Same file — **purity scan scoped, pattern table byte-identical (all 18 patterns, no pattern
   removed or softened):** applied to the **four production modules**
   (`config.ts`, `index.ts`, `pace-token.ts`, `expression.ts`) as an **exact pinned list** (stricter
   than "whatever is in `src`"); the two colocated test files stay in the scan with the **same**
   table after **string/template-literal and comment stripping**, plus a **bite control** proving
   the stripped scan still flags a planted `const x = eval('1');` written as code. Rationale: a
   raw-text scan of test files forbids the very hostile literals AC-F02-4 *requires* to exist and be
   rejected. No production assertion is relaxed; the production arm gains an exact file pin.
3. Same file — the literal re-declaration scan keeps `262144` / `262_144` / `compressed_plan` over
   **all non-test `src` modules** (unchanged) and its `longestRecentRunKm` arm is replaced by a
   **stricter behavioural equality pin** (in the F02 suite): `parseExpression` accepts exactly
   `PLANNER_LIMITS.expressionVariables` (each of the four evaluates to its supplied value; a fifth
   identifier is `ok: false`), `parsePaceToken` accepts exactly `PLANNER_LIMITS.paceTokens` (all
   eight parse, `'easy'` → `null`), and the mirrored bounds are pinned by behaviour (`500`/`501`
   length, depth `8`/`9`, offset `600`/`601`). The mirror is now provably equal to the F01 authority
   instead of merely absent from prose. `longestRecentRunKm` is a **vocabulary token, not a limit**;
   the scan overreached on it.
4. `tests/phase-04/f01-planner-skeleton-and-workspace-links/f01-barrel.test.ts` — the exact runtime
   surface becomes `['PLANNER_LIMITS','evaluateExpression','parseExpression','parsePaceToken']`
   (exact sorted `toEqual`; no `toContain`, no subset, no `length` check). `PACKAGE_NAME` absence and
   the frozen-limit assertions stay byte-identical.
5. `tests/phase-04/f01-planner-skeleton-and-workspace-links/f01-guard-bite.test.ts` — **no
   assertion change**; only the title/comment text "exact four-file pin" → "exact eight-file pin".
   The bite still bites: a planted `packages/planner/src/extra.ts` breaks the exact 8-file set. The
   baseline leg turns green from edit 1 + the already-authorized `tests/f01` extension.

**No other QA file is opened:** `f01-manifest-and-exports.test.ts`, `f01-config-limits.test.ts` and
`helpers.ts` need no change (`helpers.ts` may gain one **additive** exported constant only; every
existing helper stays byte-identical). `tests/phase-04/f02-*` is QA's own suite and may carry the
extra pins of edit 3. `tests/f01/workspace-contract.test.mjs` keeps exactly its already-authorized
`4 → 8` change and must measure **78/78** after this pass. No developer action, no production file,
no `tests/f01`/`tests/phase-02`/`tests/f04` change beyond what was already authorized.

**C. Standing rule adopted (applies F03 … F07).** A feature that grows `packages/planner/src` or its
runtime surface invalidates the **point-in-time exact pins in `tests/phase-04/f01-…/**` too**, not
only `tests/f01/workspace-contract.test.mjs`. Every later card must name, in its QA-only line, all
three F01 phase-04 suite files and the expected **exact** values (src set, runtime surface) — the
DR-32 "name every guard the feature invalidates" rule, extended to Phase 04's own suite. Applied
now, additively, to the F03, F04, F05 and F06 cards.

**D. `ExpressionNode` contract gap — RULED: amend the card additively; no alternative, no AC
change, no rework.** REQ-F02-3's own grammar is `expr := term (('+'|'-') term)*` and
`term := factor (('*'|'/') factor)*`, and AC-F02-3 requires `max(longestRecentRunKm + 1, 10)`,
`1 + 2 * 3` = 7 and `(1 + 2) * 3` = 9 to parse **and evaluate**; no combination of the five
contracted variants can represent a sum or a product. The Interface Contract's union was therefore
incomplete — a **PM card defect** (the developer flagged it in Assumptions 1 / Known Gaps 1 before
the gate, exactly as required, instead of shipping a silent deviation). The sixth variant is added
to the F02 card (and to `plan.md`'s surface sketch), **byte-identical to the delivered type**:

```ts
| { kind: 'binary'; operator: '+' | '-' | '*' | '/'; left: ExpressionNode; right: ExpressionNode }
```

Terms, binding on the developer, QA and the gate:

- The union is **closed at six variants**; the five contracted variants keep their exact `kind`
  strings, field names and shapes; no name, signature or export changes.
- The evaluator carries **no precedence logic** — structure is decided by the parser (`expr`/`term`
  levels, left-associative; no unary operator except a leading `-` on a numeric literal; no
  exponent, no strings, no booleans). `2 + 3 * 4` must be 14 through structure, not through an
  evaluator rule.
- A `binary` node with any other `operator` (`%`, `Symbol`), or a missing/`null`/`undefined`/`Symbol`
  `left`/`right`, is a **malformed node → `RangeError` naming the problem, never a `TypeError`**
  (`B-03-06` precedent; AC-F02-5 unchanged). `%` can only arrive by cast — `parseExpression` still
  rejects it (AC-F02-4 unchanged).
- **No tolerance, threshold, guardrail or acceptance criterion is changed.** AC-F02-3's numeric
  assertions (7, 9, `max(...)` = 11 at `longestRecentRunKm: 10`, 13.5 at 12.5), AC-F02-4's rejection
  list, AC-F02-5's `RangeError` matrix, AC-F02-6's purity scan and AC-F02-7's exact surface all
  stand as written. QA must pin the AST by **deep equality including the `binary` nodes** (no
  normalisation, no "contains a node of this kind"), and must pin the malformed-binary matrix.
- **No rework:** the delivered code already matches the amended contract; rework loop stays **0**.

**E. Unchanged / not decided here.** `tests/f04/dependency-contract.test.mjs`, the `tests/phase-02`
guards and `tests/f01`'s other pins are unaffected (no manifest, dependency or lockfile change;
`packages/shared/src` and `packages/fitness/src` untouched). `B-04-01` and `B-04-02` stand unchanged
and must still close before the Phase 04 gate. The `D-04-F01-01` / `B-04-02` closure measurement
(`node --test tests/f05/*.test.mjs` → **89/89**, zero `not ok`) remains part of this QA pass.

**F. Next.** QA applies B (edits 1-5) plus the already-authorized `tests/f01` planner `4 → 8`
extension, re-runs, and writes `docs/reports/phase-04/features/F02-pace-tokens-and-expressions-test-report.md`
with the AC-F02-1 … AC-F02-8 map and the measured numbers; PM then gates F02. **The six reds consume
no rework loop and open no defect against QA or the developer.**

## DR-54: Phase 4 F02 gate — ACCEPT at rework loop 0; DR-53 confirmed in writing; `D-04-F02-1` fixed now by a QA-only TypeScript-AST import guard (not backlogged, no rework)

**A. Situation (PM read the dev report, the QA test report and the diffs; PM made no code, test or git
change).** F02 delivered `packages/planner/src/{pace-token,expression}{,.test}.ts` plus the additive
barrel and `index.test.ts` names (`packages/planner/src` **4 → 8** files, runtime surface
`['PLANNER_LIMITS']` → **1 → 4**), measured by QA as: `pnpm install --frozen-lockfile` 0, `pnpm lint`
0, `pnpm typecheck` **8 `Done`**, `pnpm test` **59 files / 1704 tests** ×4 `NODE_ENV`, `pnpm
format:check` 0, `pnpm build` = pinned baseline, planner project **4 files / 219 tests**, `tests/f01`
**78/78**, `tests/f04` **121/121** (8/8), `tests/f05` **89/89** (zero `not ok` — the `D-04-F01-01` /
`B-04-02` closure measurement reproduces), Phase 02 node guards **265/265**, isolated Phase 02 Vitest
**47 / 2371**, isolated Phase 03 QA **44 / 742** + `node --test` **71 suites / 207 tests**. QA verdict
**PASS WITH NOTES**, **0 blocker / 0 major**, **AC-F02-1 … AC-F02-8 PASS**; QA's own suite
`tests/phase-04/f02-pace-tokens-and-expressions/**` is **6 files / 281 tests, 3× green**. One **minor**
defect remains: **`D-04-F02-1`** — `tests/phase-04/f01-planner-skeleton-and-workspace-links/
f01-package-and-purity.test.ts` › "only imports relative modules, @coach/shared, @coach/fitness and
vitest in tests" scans **raw text** with `importSpecifiers()`, whose regex also matches
`require("fs")` / `import("fs")` inside the **string literals** AC-F02-4 *requires* to exist in
`packages/planner/src/expression.test.ts:304-305,346-347` → that file **55/56**, phase-04 runner
**336/337**, deterministic 3/3. **Pre-existing and not F02 code:** `git show HEAD:…` carries the
identical arm and `expression.test.ts` is unchanged by QA (it is the first planner feature whose
colocated tests legitimately carry eval-like literals).

**B. RULED — fix now, QA-only, scoping-only and strictly stronger (not backlogged, not a rework).**
Two alternatives rejected: **(1) backlog only** — the phase-04 suite would still be red at the Phase 04
phase gate, and a false positive must not make a correct feature look red (`B-01-06` precedent: a QA
suite cannot be red at a phase gate); **(2) "strip string/template literals, then scan"** — QA's own
analysis is right that this is wrong here: every genuine module specifier in that arm *is* inside a
string literal, so stripping would make the guard vacuous (always `[]`). **Authorized:** in that one
arm of that one file, replace the raw-text `importSpecifiers()` call with **TypeScript-AST detection**
over the same exact 8-file set — `ts.createSourceFile` + a walk for `ImportDeclaration` /
`ExportDeclaration` module specifiers, `ImportEqualsDeclaration` external references, and
`import()` / `require()` **CallExpression** nodes — which ignores string literals **by construction**
(so AC-F02-4's payloads stop being counted while every real specifier still is). Terms:

- **Scope:** `tests/phase-04/f01-planner-skeleton-and-workspace-links/f01-package-and-purity.test.ts`
  only — that arm, the cosmetic N-05 title text, and removal of the now-dead raw-text helper **only
  if** no other arm in the file uses it. Nothing else in `tests/phase-04/f01-…/**`, `tests/f01/**`,
  `tests/phase-02/**`, `tests/f04/**`, `tests/phase-03/**` or the F02 suite changes.
- **Nothing lowered:** exact flat **8**-file `SRC_FILES` set (both arms), the exact import allowlist
  (relative, `@coach/shared`, `@coach/fitness`, `vitest` in tests), the 18-pattern purity table
  **byte-identical** with its scoped production/test-file arms and 14 bite controls, the
  `262144`/`262_144`/`compressed_plan` literal arms, the barrel assertions and the guard-bite suite.
- **Stricter, provably:** the AST arm keeps a **bite control** — a real `import … from 'fs'` /
  `require('fs')` / `import('fs')` written as **code** still fails, while the same text as a string
  literal is clean; no `skip`/`todo`/`only`, no early return, no empty-set shortcut.
- **Closure (must close before the Phase 04 phase gate; reported as measured, never tuned):** the F01
  phase-04 suite **56/56**, the whole phase-04 runner **green (337 expected)**, ×3 isolated, zero
  flakes, `tests/f01` stays **78/78**. Applied by QA in the next QA pass (F03 QA) or in a dedicated QA
  pass the orchestrator schedules first.
- **No F02 production change, no rework instruction, rework loop stays 0, state not blocked.** Noted
  in the F02 card §Risks/Notes and added to the **F03 card's QA-only line** so the next pass carries it.

**C. DR-53 confirmed in writing (A, B, C, D all verified by PM diff review).** The **five DR-53 B
edits** are scoping-only, additive and stricter — exact `SRC_FILES` **4 → 8** in both arms as a flat
exact `toEqual`; the 18-pattern table byte-identical over an **exact pinned four-module production
list** plus a literal-stripped test-file arm with a bite control; the `longestRecentRunKm` literal arm
replaced by the **behavioural equality pin** (`f02-mirror-equality.test.ts`); exact runtime surface
**1 → 4**; guard-bite title text only. **DR-53 C** was applied to F03/F04/F05/F06 (src
**8 → 10 → 12 → 13 → 17**, runtime **4 → 6 → 7 → 7 → 9**). **DR-53 D** is satisfied: the delivered
`ExpressionNode` is the closed **six-variant** union byte-identical to the amended card, the evaluator
carries no precedence logic (`2 + 3 * 4` = 14 through the tree), malformed `binary` → `RangeError`
never `TypeError`, and QA pinned the AST by deep equality incl. `binary` plus the 20-case
malformed-binary matrix. **No tolerance, threshold, guardrail or acceptance criterion was changed.**
Notes ruled: **N-01** five edits confirmed; **N-02** exact deep-equality AST pins accepted (suite
268 → 281); **N-03** the behavioural mirror-equality pin accepted as the preferred DR-53 B3 form;
**N-04** QA's own scope-boundary arm scoped off PM-owned `plan.md`/`state.md` accepted (QA's own new
file, no production assertion removed); **N-05** QA **authorized** to correct the stale "exact flat
four-file F01 set" describe title — **cosmetic only, no assertion change**; **N-06** QA reproduced
every developer number; **N-07** DR-53 A's "six reds" corrected to the **measured seven**, the seventh
being `D-04-F02-1`. Dev assumptions 1-8 / Known Gaps 1-3 accepted (the `ExpressionNode` gap was a PM
card defect closed by DR-53 D; the `tests/f01` red was the pre-authorized extension and is green).

**D. Outcome.** **F02 ACCEPT at rework loop 0** (gate
`docs/reports/phase-04/features/F02-pace-tokens-and-expressions-gate.md`). Backlog: **`B-04-03`** —
F02 uncommitted at gate time; commit `phase-04: pace tokens and expression parser [F02]` **AUTHORIZED**
with explicit paths only, never `git add -A`, plus the fresh-clone re-check numbers recorded in the gate
§6 (one clone also closes `B-04-01` and `B-04-02`); **`B-04-04`** — the DR-54 fix + its closure
measurement. `B-04-02`'s working-tree half is now measured green (`tests/f05` **89/89**, zero
`not ok`); only its clone re-verification remains. `B-03-06` gains no member (F02's guards are
`typeof`-first by contract). No escalation open; nothing merged, no tag, no `OWNER_APPROVED.md`.

**E. Next.** **F03** — `parseTemplate(json | csv)`: developer builds it; the next QA pass applies the
DR-54 fix (or a dedicated QA pass does, first) and re-measures the phase-04 suite green. `B-04-01`,
`B-04-02` (clone half) and `B-04-04` must all close before the Phase 04 phase gate.

## DR-55: Phase 4 F03 — QA-only scoping authorization for **every** earlier phase-04 QA pin (f01 … f0N) across F03-F06, DR-54 folded into the F03 QA pass, `G-04-F03-01` closed, rework loop stays 0

**A. Situation (PM read the F03 dev report; PM made no code, test or git change).** F03 delivered
`packages/planner/src/parse-template.ts` (742 lines), `parse-template.test.ts` (53 tests), the additive
barrel lines and `index.test.ts` names — `packages/planner/src` **8 → 10** files, runtime surface
**4 → 6** names (`TemplateValidationError`, `parseTemplate` + the four types erased). The developer
touched no `tests/**` file and measured the reds instead of editing them (correct). Measured state of
the phase-04 QA runner: **337 tests, 326 pass / 11 fail**, split as:

- **6 card-named `tests/phase-04/f01-planner-skeleton-and-workspace-links/**` reds** — exact
  `SRC_FILES` **8 → 10** (both arms), the exact `PRODUCTION_MODULES` / `COLOCATED_TEST_FILES` lists
  (`+parse-template{,.test}.ts`), the exact runtime surface **4 → 6**, the guard-bite baseline leg
  (title/comment text only), and the **DR-54** import arm (`D-04-F02-1`, the raw-text
  `importSpecifiers()` false positive on AC-F02-4's `require("fs")` / `import("fs")` string literals).
- **5 reds in `tests/phase-04/f02-pace-tokens-and-expressions/**` that the F03 card does not name** —
  `f02-barrel.test.ts` (2: "dev-owned index.test.ts pins the exact four runtime names"; "exposes
  exactly the four runtime names (1 -> 4, additive)" → **6**) and `f02-scope-boundary.test.ts` (3:
  "exact flat 8-file F02 set"; "stays flat (no nested files)" — `SRC_FILES` **8 → 10**; "changed and
  untracked paths under watched production roots stay inside the allowed list" — its
  `ALLOWED_PRODUCTION_PATHS` needs `parse-template{,.test}.ts`). Same class as the F02 gate's
  **`G-04-F02-01`** / **DR-53**: the F02 suite was written *after* DR-53 C was adopted, so no card ever
  named it, yet it carries the identical point-in-time facts.
- `tests/f01` **77/78** in the working tree — the single red is the card's own pre-authorized exact
  planner `src` pin (**8 → 10**). Nothing is red for a production reason; the developer lowered
  nothing and no delivered assertion is in question.

**B. RULED — `G-04-F03-01` (PM card guard-scope omission) is CLOSED on the spot: not a developer
defect, not a QA defect, not a rework, no rework loop consumed.** **DR-53 C was too narrow**: it named
only `tests/phase-04/f01-…/**`, on the assumption that earlier suites are the ones a new feature
invalidates. QA's own per-feature suite from the *previous* feature is the second half of the same
problem, and enumerating every file per card is exactly the round trip this record removes.

**C. AUTHORIZED — DR-55 standing rule (QA-only, scoping-only, stricter), for the current and remaining
F03, F04, F05 and F06 features.** In a feature's QA pass, QA may update **any and all earlier
phase-04 QA pin files** — `tests/phase-04/f01-…/**`, `tests/phase-04/f02-…/**`, and going forward
`tests/phase-0N/f0M-…/**` for every `M < N` — so that each feature extends the exact sets, runtime
surfaces, purity/scope pins and barrel arrays as its own delivered contract requires, **without
another PM round trip**. DR-53 C remains satisfied (and is superseded as an enumeration: a card no
longer has to list every file, though F03-F06 keep their existing lists as the expected values). Every
such edit must satisfy **all five** generic conditions:

1. **Exact sets.** Every `SRC_FILES` / exact `src` set / `PRODUCTION_MODULES` / `COLOCATED_TEST_FILES`
   / `ALLOWED_PRODUCTION_PATHS` / `RUNTIME_SURFACE` / barrel array / runtime-name array is extended to
   the **exact** post-feature list — flat exact `toEqual`/`deepStrictEqual`/`length` pins stay exact.
   No wildcard, no `>=`/`length >= n`, no "contains at least", no set derived from a filesystem walk
   or from the module's own exports (a pin derived from the thing it pins is vacuous).
2. **No deletions, skips or loosening.** No assertion deleted, commented out, `skip`/`todo`/`only`,
   early-returned, wrapped in a swallow, or turned into a warning; no tolerance, threshold, distance,
   timeout or guardrail changed; no allowlist widened beyond the paths this feature's card enumerates;
   no assertion that is **not** a point-in-time fact is touched at all (behavioural/semantic
   assertions are out of scope for this authorization).
3. **Pin new symbols.** Every new runtime symbol the card's Interface Contract enumerates is added to
   every exact runtime-surface / barrel array, and every new file to every exact file set — in every
   earlier suite, not only the card-named one.
4. **Preserve bite controls.** Every negative control, "bad sample" and guard-bite / mutant proof is
   kept and still bites: where a pin set changes, the bite proof must still fail on a removed or
   extra entry (deleting a real specifier/file/name from the pin set, or adding one, must be
   detectable). No bite control may be deleted, weakened to a tautology, or replaced by a positive
   assertion.
5. **Report diffs.** The QA test report lists every edited pin file with the **before → after** value
   per assertion, and states explicitly that conditions 1-4 hold. The PM gate then reviews that diff;
   a diff that does not fit 1-4 is a **gate failure**, not a scoping adaptation.

**Out of scope of this authorization (unchanged):** production code (`packages/**`, `templates/**`,
root configs); `tests/f01/**`, `tests/f02…f07/**`, `tests/f04/**`, `tests/phase-02/**`,
`tests/phase-03/**`; the F05 snapshot (regenerated only under the F05/F06 card terms, with the reason
recorded); any acceptance criterion, tolerance, threshold or guardrail; anything red because
**delivered code** is wrong. **If an edit cannot be made under 1-4 — a genuine loosening, a
production-behaviour disagreement, or a red caused by the delivered implementation — QA stops and
reports it** as a defect or a PM card error; the PM then rules (fix now / rework / backlog). This is
the phase-04 form of the DR-10 vocabulary: QA-side scoping adaptations are legitimate where a
feature's own additive growth invalidates a point-in-time pin, and never to make a red go away.

**D. F03 QA pass scope (authoritative instruction for the next QA pass).** QA writes
`tests/phase-04/f03-parse-template/**` from the card, then:

1. **Applies the DR-54 AST-import fix first** (`B-04-04`,
   `tests/phase-04/f01-planner-skeleton-and-workspace-links/f01-package-and-purity.test.ts`):
   TypeScript-AST detection over the same exact file set, the identical import allowlist, a **bite
   control** (a real `import 'fs'` written as code still fails), the cosmetic title correction, and
   nothing else — closure = F01 phase-04 suite **56/56**, phase-04 runner green ×3, `tests/f01`
   **78/78**.
2. **Extends the card-named `f01` pins** (expected values already in the card): exact `SRC_FILES`
   **8 → 10** in both arms + the exact production/colocated module lists, exact runtime surface
   **4 → 6**, guard-bite title "eight-file" → "ten-file" only.
3. **Extends the now-authorized `f02` pins**: `f02-barrel.test.ts` exact runtime surface **4 → 6**
   (both arms) and `f02-scope-boundary.test.ts` exact flat set **8 → 10** plus
   `ALLOWED_PRODUCTION_PATHS` `+parse-template.ts`, `+parse-template.test.ts`.
4. **Extends** `tests/f01/workspace-contract.test.mjs` exact planner `src` set **8 → 10**
   (card pre-authorized).
5. **Verifies AC-F03-1 … AC-F03-11** from the card and re-measures, reporting **as measured**: `pnpm
   install --frozen-lockfile` 0, `pnpm lint` 0, `pnpm typecheck` **8** `Done`, `pnpm test` ×4
   `NODE_ENV` (F03 dev baseline **60 files / 1759 tests**, planner project **5 / 274**), `pnpm
   format:check` 0, `pnpm build` = pinned baseline, `tests/f01` **78/78**, `tests/f04` **121/121**,
   `tests/f05` **89/89** with zero `not ok`, `tests/phase-02` `node --test` **265/265** with zero
   `not ok`, isolated Phase 02 Vitest **47 / 2371**, isolated Phase 03 **44 / 742** + `node --test`
   **71 suites / 207 tests** with zero `not ok`, and the phase-04 runner **green** (the 11 reds above
   closed; total = 337 + QA's new F03 tests, ×3 isolated, zero flakes).

**E. Outcome.** `G-04-F03-01` **CLOSED**; the blanket DR-55 bullet is added to the **F03, F04, F05
and F06** cards (F07 needs none — a README refresh grows no `packages/planner/src` and no runtime
surface, and the DR-55 rule covers it if that ever changes). **F03 rework loop stays 0**, state not
blocked, no defect is opened against the developer or QA. **No F03 commit is authorized while the F03
gate is pending** (the `B-03-10` rule): the commit + fresh-clone re-check are decided at the gate.
`B-04-01`, `B-04-02` (clone half), `B-04-03` and `B-04-04` remain due **before the Phase 04 gate**.

**F. Next.** QA runs the F03 pass as in §D and writes
`docs/reports/phase-04/features/F03-parse-template-test-report.md`; then PM gates F03. No escalation
open; nothing merged, no tag, no `OWNER_APPROVED.md`, no production code or test edited by PM.

## DR-56: Phase 4 F03 gate — SEND BACK at rework loop 1 (`D-04-F03-1`: the CSV `distance_km` cell is validated only when used, so an off-grammar token / control character / empty cell is silently dropped); R-01 authorizes one row-level validation step

**A. Situation (PM read the F03 dev report, the QA test report and the delivered row/segment code; PM
made no code, test or git change).** QA's F03 pass under DR-55 landed all six authorized pin edits,
closed `G-04-F03-01`, discharged the DR-54 fix (`B-04-04`, F01 phase-04 suite **57/57**;
`tests/f01` **78/78**) and reproduced every root gate (install 0, lint 0, `pnpm typecheck` **8**
`Done`, `pnpm test` **60 files / 1759 tests** ×4 `NODE_ENV`, format 0, build = pinned baseline,
`tests/f04` **121/121**, `tests/f05` **89/89** zero `not ok`, `tests/phase-02` **265/265** zero
`not ok` + isolated **2371**, isolated Phase 03 **742** + **207** zero `not ok`). Verdict **PASS WITH
NOTES**, **0 blocker / 0 major / 1 minor `D-04-F03-1`**, **AC-F03-1 … AC-F03-11 PASS**; the phase-04
runner is **580/581** with that one deterministic red kept on purpose.

**B. Defect — `D-04-F03-1` (minor, delivered code, REQ-F03-3 + REQ-F03-6).** `buildCsvSegments`
(`packages/planner/src/parse-template.ts:382-385`) assigns the row's `distance_km` value only when
`segments[0].distanceKm` is `undefined`, and `parseDistanceCell` (`:390-393`) only decides
decimal-vs-string — it never validates. So `base,sat,quality,miles,easy:fill`, `fi\u0000ll` and an
empty cell all **return a `Template`** with the cell discarded and no issue. That contradicts REQ-F03-6
(the cell grammar is stated unconditionally: "`distance_km` = a number or a distance token"), the
card's Goal ("rejected, never repaired") and REQ-F03-3 ("no string may contain a control character …
fail closed, do **not** strip"). Nothing dangerous reaches the `Template` and there is no execution
path — hence minor, not blocker/major — but it is fail-open acceptance of untrusted input at the
phase's single trust boundary.

**C. RULED — SEND BACK, not ACCEPT (rework loop 0 → 1).** WORKFLOW.md §2d's default (PASS WITH NOTES
+ no blocker/major → ACCEPT) is overridden because **both** ACCEPT routes breach a PM rule:

1. **ACCEPT + backlog** would leave the QA suite **580/581** at the phase gate (a QA suite cannot be
   red at a phase gate — `D-01-F11-1` / `B-01-06` precedent, DR-33 C) and would require QA to delete or
   relax its red test — weakening a test, forbidden.
2. **ACCEPT + card amendment** declaring the fail-open a PM default would delete the unconditional half
   of REQ-F03-6 and a fail-closed guardrail — forbidden (PM rules 2 and 8; AGENTS.md "never weaken
   tests, tolerances, guardrails, or acceptance criteria").

The card is **not** silent about the grammar; it was silent only about the *mapping*, which the
developer flagged (Assumption 5) instead of inventing the validation. Precedent: **DR-30 B**
(`D-01-F08-1`, F08 round 1) — a small delivered-code guard gap → rework, delivered test unedited.

**D. Rework instruction R-01 (binding; the authoritative text is the gate file §2).** Allowed files:
`packages/planner/src/parse-template.ts`, `packages/planner/src/parse-template.test.ts`, and a
`## Rework 1` section appended to the dev report. In `parseRow` (277-322), validate `distanceCell`
**unconditionally before** `buildCsvSegments`: a decimal cell only when it parses finite and `> 0`, or
a distance token reusing the **existing** REQ-F03-5 predicate (one source of truth:
`PLANNER_LIMITS.distanceTokens` for `fill` / `progress` / `progress-<N>` with `N` in `1..200`; no second
regex, no re-declared vocabulary, no new import). On failure: **exactly one** issue at the existing
`row <n>` path with a fixed English message and `return null` (no partial session); a control character
is rejected by the grammar, never stripped or carried. The mapping rule is **unchanged** (a valid value
fills `segments[0].distanceKm` only when that item declares none; a valid unused cell is discarded with
no issue). Untouched: header probe, column/order rules, week/day/kind/pace cells, ids, the
assembled-document pipeline, doc-wide rules, aggregation/sort/dedupe, the error contract, the JSON path,
existing messages, the public surface, the barrel, `src` (**10** files), runtime surface (**6** names),
manifests/lockfile, `packages/shared/**`, `tests/**`. Dev colocated cases added for the three rejections
plus the valid-unused acceptance; existing dev assertions may only be **relocated** where the same
rejection moves from a `sessions.0.*` path to `row <n>`, never deleted or relaxed.

**E. Closure (QA round 2, reported as measured).** QA's `[D-04-F03-1]` test must flip PASS
**unedited** (its regex already accepts `row 1`); F03 suite **243/243**; phase-04 runner **581/581**
green ×3 isolated, zero flakes; planner project green with the added cases; root gates as in §A;
`tests/f01` **78/78**, `tests/f04` **121/121**, `tests/f05` **89/89**, phase-02 **265/265**, Phase 03
**742 + 207** zero `not ok`; `src` stays **10**, surface stays **6**; no `tests/**` edit by the
developer; no new dependency. **Must close before the Phase 04 phase gate.** Rework loop **1/3**, state
not blocked.

**F. Accepted in this pass, no action.** The six DR-53 C / DR-54 / DR-55 QA pin edits are **confirmed in
writing** as scoping-only, additive and stricter (exact flat sets only — `SRC_FILES` 8 → **10** both
arms, `PRODUCTION_MODULES`/`COLOCATED_TEST_FILES` +1/+1, `RUNTIME_SURFACE` 4 → **6**, `ALLOWED_PRODUCTION_PATHS`
+2, `tests/f01` planner `src` 8 → **10**, `f02-barrel` 4 → **6**, `f02-scope-boundary` 8 → **10**;
nothing deleted/skipped/focused/loosened; new symbols and files pinned; every bite control still biting
incl. the new `codeImports` control and the planted `extra.ts`; titles text-only; before → after diff
table in the test report). `B-04-04` / `D-04-F02-1` **measured closed**; F01 phase-04 suite **57/57**
(DR-54 predicted 56 — the +1 is DR-54's own required AST bite control, additive; QA N-08). Notes
N-01 … N-09 ruled in the gate file: **N-01** the `taperWeeks < weeks.max` rule is only reachable with
`weeks.max ≤ 16` because of the shared `MAX_TAPER_WEEKS = 16` bound → card note added, no criterion
changed; **N-02** validation order, **N-03** `{}` root, **N-05** paths/aggregation, **N-06** 500-char,
**N-09** unrun families → confirmed/accepted; **N-04** the dev's CSV `distance_km` **mapping is
confirmed as the PM default** (the defect is the missing validation, not the mapping); **N-07** = this
SEND BACK. Dev assumptions 1-11 accepted/confirmed (1 includes the `row <n>` path for the cell; 5 = the
mapping, with the validation gap now R-01). F03 card amended: REQ-F03-6 gains the unconditional
validation + mapping sentences, **AC-F03-12** added (additive, nothing lowered), N-01 note.

**G. Backlog / forward.** **`B-04-05`** opened, non-blocking: a table whose first segment declares its
own distance still needs a grammar-valid `distance_km` cell (e.g. `fill`) — a future template-format
revision may allow an empty cell; not this phase. **`B-04-06`** opened, non-blocking: the CSV parser
has no quoting/escaping and cells are not trimmed (REQ-F03-6 literal), so **F05's
`templates/marathon-2day-v1.csv` must stay free of commas inside cells and of CRLF/padding**. `B-02-08`
Phase 4 half **closes at the F03 ACCEPT gate**; the Phase 8 half (`Adjustment.params`) stays open.
**No F03 commit is authorized while the gate is SEND BACK**; the commit + fresh-clone re-check are
decided at ACCEPT. `B-04-01`, `B-04-02` (clone half), `B-04-03` remain due before the Phase 04 gate.
F04 is blocked until F03 is ACCEPT (one feature at a time). Nothing merged, no tag, no
`OWNER_APPROVED.md`, no production code or test edited by PM.

## DR-57: F03 ACCEPT at rework loop 1 (round 2) — `D-04-F03-1` closed, `B-04-08` opened with the Phase 04 timeout policy, `B-04-07` authorized

Phase 04 F03 (`parseTemplate(json | csv)`) — gate
`docs/reports/phase-04/features/F03-parse-template-gate.md`. Date 2026-12-17.

**A. Verdict and evidence.** QA round 2: **PASS WITH NOTES**, **0 blocker / 0 major / 0 open F03
minor**, **AC-F03-1 … AC-F03-12 PASS**, **`D-04-F03-1` CLOSED**. **ACCEPT at rework loop 1** (the loop is
spent and closed; max 3). No PM override of the workflow default this time: round 1 was SEND BACK only
because the defect was a requirement violation in delivered code and both ACCEPT routes breached a rule;
rework 1 fixed it and QA re-verified **without touching its acceptance test**, so both objections are
moot. As measured: `pnpm install --frozen-lockfile` 0; `pnpm lint` 0; `pnpm typecheck` 0 with **8**
`Done`; `pnpm test` **60 files / 1765 tests** ×4 `NODE_ENV` (planner project **5 / 280**);
`pnpm format:check` 0; `pnpm build` = pinned baseline (`0.57 kB` HTML / `7.22 kB` CSS / `348.14 kB` JS │
gzip `108.18 kB` / precache 7 entries `347.71 KiB`); `tests/f01` **78/78**, `tests/f04` **121/121**,
`tests/f05` **89/89** zero `not ok`; `tests/phase-02` **265/265** (69 suites) zero `not ok` + isolated
Vitest **47 / 2371**; isolated Phase 03 **44 / 742** + `node --test` **71 suites / 207 tests** zero
`not ok`; F03 QA suite **12 files / 281 tests** green (round-1 set **11 / 243**); phase-04 runner gate
set **22 / 581 — 581/581 ×3**, full set **23 / 619** (11 of 13 invocations; §D).

**B. `D-04-F03-1` closure — evidence, not assertion.** Rework 1 landed exactly R-01's scope. The CSV
`distance_km` cell is validated **unconditionally** in `buildCsvSession` (`parse-template.ts:313-321`)
**before** `buildCsvSegments` (`:323`), through the new **module-private** `parseRowDistanceCell`
(`:417-426`), which reuses the REQ-F03-5 predicate `isValidDistance` (`:573-597` — built on
`PLANNER_LIMITS.distanceTokens` plus the module-local `progress-<N>` `N` in `1..200`) and
`DECIMAL_CELL_PATTERN`, adding only `Number.isFinite` on the numeric branch (the card's "finite value
`> 0`"). **No second token regex, no re-declared vocabulary, no new import** (imports remain
`@coach/shared`, `./config`, `./expression`, `./pace-token`). An off-grammar token, a control character
and an empty cell each produce **exactly one** issue at `row <n>` with a fixed 72-character message
carrying no user data, and `return null` — no partial session, nothing repaired or stripped. The mapping
rule is unchanged: an explicit `type:<distanceKm>` wins, a **valid unused** cell is discarded with **no**
issue, a valid cell still fills an undeclared first segment. **No new export, file, signature or runtime
name:** `src` stays exactly **10** files, the barrel still exposes exactly **6** runtime names. The
round-1 acceptance test flipped **PASS unedited** (mtime `14:48:40` predates the fix `15:44:28`; QA added
one new file and changed nothing in the 11 round-1 files) and on a scratchpad copy with the round-0
fail-open restored it **fails** (`expected a TemplateValidationError, but nothing was thrown`) with **24**
AC-F03-12 cases red (`Tests 25 failed | 256 passed (281)`; the 25th is the copy's missing `.git`
artifact) — the fix, not the test, is the change, and the delta is confined to the CSV cell rule. Dev
colocated: +6 cases (planner 274 → **280**) and one assertion **relocated and made stricter** (whole-list
`toEqual` on the exact single `row 1` issue instead of a `sessions.0.*` `toContain`); nothing deleted or
relaxed; red-first proven (4 failed → 280/280).

**C. Accepted in this pass, no action.** The six DR-53 C / DR-54 / DR-55 QA pin edits are **re-confirmed
in writing** as scoping-only, additive and stricter (exact sets only — `SRC_FILES` 8 → **10** both arms,
`PRODUCTION_MODULES`/`COLOCATED_TEST_FILES` +1/+1, `RUNTIME_SURFACE` 4 → **6**, `ALLOWED_PRODUCTION_PATHS`
+2, `tests/f01` planner `src` 8 → **10**, `f02-barrel` 4 → **6**, `f02-scope-boundary` 8 → **10**;
nothing deleted/skipped/focused/loosened; new symbols and files pinned; every bite control still biting
incl. the `codeImports` AST control and the planted `extra.ts`; titles text-only; before → after diff
table in the test report) — **(1)-(5) of DR-55 C hold**, `G-04-F03-01` stays CLOSED and no rework loop
was consumed by the pins. `B-04-04` / `D-04-F02-1` **measured closed** (F01 phase-04 suite **57/57** —
DR-54 predicted 56; the +1 is DR-54's own required AST bite control). Round-2 notes N-10 … N-14 ruled:
**N-10** count movement is additive (243→281, 581→619, 274→280, 1759→1765, 60 files unchanged, the
round-1 file byte-untouched); **N-11** the new bite controls (differential valid-cell arm + fail-order
text guard with moved/removed mutants + the executed mutation proof) are sufficient; **N-12** QA's own
new file was initially unformatted, which made `tests/f01` 76/78 and `tests/f05` 88/89 red — self-
disclosed, fixed on **its own file only**, re-measured **78/78** and **89/89**, no assertion changed —
accepted; **N-13** the property-suite load-sensitivity is the `B-02-22` class and §D(3) now covers
Phase 04; **N-14** evidence integrity accepted (throwaway copy only, repo never mutated). Round-1
rulings N-01 … N-09 and dev assumptions 1-11 stand; dev rework assumptions 1-6 confirmed (no rename —
the gate's `parseRow` is `buildCsvSession`; the new fixed 72-char message; `Number.isFinite` is part of
the contracted rule and the JSON-path predicate is untouched; leftmost-broken-cell-per-row; `row <n>`
path; the prose-only comment rewording forced by the AC-F03-10 raw-text purity table, **no test
edited**).

**D. `D-04-F03-2` — ruling: backlog `B-04-08` + the Phase 04 timeout policy.** `D-04-F03-2` is a
**minor, pre-existing, QA-owned phase-04 test-infrastructure** item, **not F03 code** and not an F03
acceptance defect: `tests/phase-04/f01-planner-skeleton-and-workspace-links/f01-guard-bite.test.ts › a
stale lockfile (planner package.json drifts) fails pnpm install --frozen-lockfile` intermittently reports
`Test timed out in 120000ms` when the whole 23-file phase-04 runner executes in parallel — **2 of 13**
invocations, both reds the same subtest, the other 22 files green (`618/619`); **isolated the file is
8/8 in 3/3 runs** (~7 s) and the full runner is **619/619** in the other **11** invocations; the gate's
own 22-file set is **581/581 ×3**. The subtest copies the tree and spawns a cold `pnpm install`, so it is
load-sensitive by construction; the behaviour it asserts is real. QA correctly did **not** change the
timeout, delete the test or retry it to green (DR-55 C(2)). **Policy, in force for the rest of Phase 04
and the phase gate:** (1) the **120 000 ms timeout stays** and no `skip`/`todo`/`only`, early return,
retry-to-green, deletion or assertion change is authorized; (2) every phase-04 runner claim is reported
**as measured in both forms** — the aggregate result *and*, whenever a red appears, the **isolated
per-file re-run** of the red file (a load timeout is never silently dropped and never excuses another
red); (3) the **Phase 04 phase regression runs the phase-04 runner isolated** (per file or one
serialized invocation — the `B-02-22` / DR-35 C rule applied here) and reports the isolated result with
the parallel observation; (4) a **QA-only timeout-headroom raise on that one subtest (or runner
serialization) is AUTHORIZED at the Phase 04 phase-regression pass if it reproduces** — headroom only:
the real copied-tree `pnpm install --frozen-lockfile` failure assertion stays, no assertion added,
removed or lowered, no skip/retry, the stale-lockfile bite control still biting, before → after reported
per assertion; anything beyond that → **QA stops and reports**; (5) the phase-04 runner must be **green
in the form it is run at the gate** (isolated ×3) with the parallel observation disclosed. Nothing here
weakens a criterion, threshold, tolerance or guardrail.

**E. Backlog.** **`B-02-08` Phase 4 half — CLOSED** (control characters are rejected, never stripped, in
JSON **and** in every CSV cell; R-01 closed the last channel, and the accept/reject boundary is proven
from both sides). The **Phase 8 half** (`Adjustment.params` string values) stays open with its Phase 8
owner. **`B-04-05`** (CSV `distance_km` ergonomics) and **`B-04-06`** (CSV dialect breadth — F05's
built-in CSV must stay comma-free inside cells, no CRLF, no padding) stay open, non-blocking.
**`B-04-08`** opened (this gate) = `D-04-F03-2`. `G-04-F02-01` / `G-04-F03-01` stay CLOSED.

**F. Forward.** **F03 ACCEPT → F04 unblocked and current** (`generatePlan` + the four warnings):
`packages/planner/src` **10 → 12** files, runtime surface **6 → 7** names; the card already carries the
DR-55 blanket bullet + DR-53 C enumeration; `B-03-11` and `B-02-10` are due there. **`B-04-07` — F03
commit + fresh-clone re-check, AUTHORIZED:** `phase-04: parse template from JSON and CSV [F03]`,
**explicit paths only, never `git add -A`** (`apps/web/.vite/`, `.openidea/` and the pre-existing
`.commandcode/taste/taste.md` modification stay out; `packages/planner/package.json`,
`packages/planner/tsconfig.json`, `pnpm-lock.yaml`, `packages/shared/**` and `packages/fitness/**` are
unchanged and out), then QA's fresh clone with the numbers in the gate §6 / `state.md` §"F03 fresh-clone
re-check" — `pnpm test` **60 / 1765** ×4 `NODE_ENV` (planner **5 / 280**), `tests/f01` **78/78** (exact
flat **10**-file planner `src`, surface **6**), `tests/f04` 121/121, `tests/f05` 89/89, phase-02
**265/265** + isolated **2371**, Phase 03 **742 + 207**, phase-04 isolated **23 / 619** ×3. **One clone
closes `B-04-01`, `B-04-02` (clone half), `B-04-03`, `B-04-04` (clone half) and `B-04-07`; all before
the Phase 04 gate.** Nothing merged, no tag, no `OWNER_APPROVED.md`, no production code, test, config or
git write by PM. Rework loop **1/3** (spent, closed); not blocked; no escalation open.

## DR-58 — Phase 4 F04 gate: SEND BACK at rework loop 1 (2026-12-17)

**A. Verdict.** F04 (`generatePlan` + the four warnings) is **SEND BACK at rework loop 1/3**, not
blocked. QA `features/F04-generate-plan-test-report.md`: **FAIL**, **0 blocker / 2 major / 0 minor**;
AC-F04-1, 2, 5, 6, 7, 8, 9, 10, 11, 12 **PASS**, **AC-F04-3 / AC-F04-4 FAIL**; phase-04 runner **34
files / 835 tests — 832 pass / 3 fail** (3/3 identical runs); root gates green (`pnpm test` **61 files /
1834 tests** ×4 `NODE_ENV`, planner **6 / 349**; `tests/f01` **78/78**, `tests/f04` **121/121**,
`tests/f05` **89/89**, phase-02 **265/265** zero `not ok` + isolated **47 / 2371**, Phase 03 **44 / 742**
+ **71 suites / 207**). Gate: `features/F04-generate-plan-gate.md` §1-§7.

**B. `D-04-F04-1` (major, delivered code) — fix now (R-01), not backlog, not a criterion waiver.** The
recovery week re-derives its **own phase's** slot targets from the previous week's targets and scales each
segment independently (`generate-plan.ts:369-379, 1181, 1186-1238`), so a phase boundary drifts (non-linear
shapes such as `q-peak` = `2 + progress-2 + 2`), a quality slot the previous week did not deliver (a
`tests[]` entry or the stale 5K TT) is re-introduced and scaled in, and per-segment rounding accumulates:
measured `week 2 recovery km 9.5 vs 6.50`, `week 18 recovery km 10.6 vs 7.60`, and **277** recovery
violations in the 500-case grid (267 at phase boundaries, 10 rounding drift 0.11-0.15 km) against
AC-F04-4 / REQ-F04-3. Backlog is impossible (two QA tests would stay red at the gate) and waiving the
criterion would delete the recovery relationship. **R-01 (allowed files:
`packages/planner/src/generate-plan.ts`, `generate-plan.test.ts`, the dev report's `## Rework 1`)**
binding behaviour: the base is the previous non-recovery week's **delivered template-derived** run
distance (`templateSessionId !== null`; fixed test/TT distances excluded, never scaled, never
re-introduced), `|scalable(recovery) − base × factor| ≤ 0.11 km` in every case, week-level reconciliation
of the 0.1 km residual into the last variable segment (no accumulated per-segment drift), a recovery week
never larger than the week it recovers, AC-F04-2's one-quality-one-long kept, the 0.1 km floors and the
`plannedKm` definition unchanged, no new export/file/signature/limit key (`src` **12**, surface **7**),
determinism unchanged, and the green pins preserved (week 1 = 18.0, week 4 = 14.7, week-17 long 15.2,
`longKm(recovery)`/`qualityKm(recovery)`). QA's two red tests must flip PASS **unedited** (mtime proof +
a scratchpad pre-fix copy re-reds them).

**C. `D-04-F04-2` (major, delivered code) — fix now (R-02) + a narrowing card amendment.** A template
declaring a fixed 26 km test in week 6 yields 23.0 → 44.0 km (**+91 %**, long-run share 0.59 < the 0.6
flag, so neither existing exception applies) because `shrinkWeekToCap` (`:1284-1290`) sees the floor still
exceeds the cap and **keeps the template targets** (an 18 km long run beside the test) instead of
minimizing. PM-verified: for that fixture **no fully compliant plan exists** (26.0 + the 0.1 km floor =
26.1 needs a preceding week ≥ 23.63 km, while the template's own ramp — REQ-F04-4, `long = 13 + 4×1`,
`quality = 6` — fixes week 5 at 23.0 and forbids raising it), so a pure "make it fit" rework is
impossible and a pure "warn" cannot satisfy a criterion measured on `plannedKm`. **Ruling: not a blanket
test exemption, not fail-closed (a schema-valid template must still produce a plan — AC-F04-8's own
accepted evidence depends on it), not a fifth warning code** (`PlanWarningCode` is contracted and a new
code would have to enter `PLANNER_LIMITS.warningCodes` in `config.ts`, outside F04's allowed files, plus
every exact config pin). Instead **exception (c)** with two bounds that become part of the rule:
**(c1)** `plannedKm(w) − fixedTestKm(w) ≤ maxWeeklyIncreasePct/100 × plannedKm(prev non-recovery) + 0.11`;
**(c2)** `plannedKm(w) ≤ cap × plannedKm(prev) + fixedTestKm(w) + 0.11`; plus **shrink-to-floor** —
`shrinkWeekToCap` must shrink the shrinkable sessions (long run first, then quality, 0.1 km steps) and
**stop as soon as the week fits**, removing the "keep the template targets" fall-back; only when the floor
is reached and the week still cannot fit may (c) be used. Expected for the QA fixture: week 6 =
**26.1 km** (not 44.0), remainder **0.1**; every planner-caused overshoot remains a violation; the two
original exceptions, the 0.1 km floor, the four warning codes, `planSchema` validity and the surface
(`src` 12, surface 7) are unchanged. **Card amended additively** (REQ-F04-3 recovery base; REQ-F04-5
(c1)/(c2) + shrink-first; AC-F04-3 exception (c); AC-F04-4 base; **new AC-F04-13** recovery
reconciliation and **AC-F04-14** fixed-test carve-out) — the factor, the 0.11 km tolerance, the 0.1 km
floors and the two original exceptions are untouched and the amended form asserts **more** (two bounds
plus the shrink rule), so nothing is weakened; the spec hook is §4.2 item 3 / line 144 / line 519
("unless the template allows it", "not silently break the 10% rule") and the carve-out is **observable**
in the plan (`templateSessionId === null`). User-facing spike signalling → **`B-04-09`** (Phase 8 rule R01
`volume_jump`, §6 line 502).

**D. QA re-baseline authorization (one file pair only).** Because AC-F04-3's criterion itself changed, QA
may re-baseline **only** `tests/phase-04/f04-generate-plan/f04-volume-rule.test.ts` and the
`volumeRuleViolations` + a new `fixedTestKm` checker in `tests/phase-04/f04-generate-plan/helpers.ts`,
under five mandatory conditions: **(1)** the amended form exactly (c1 + c2, no third bound, no widening,
`VOLUME_ROUNDING_SLACK = 0.11` and the two original exceptions byte-unchanged); **(2)** the 26 km arm
asserts the shrink — `plannedKm(week 6) ≤ 26.2` **and** the amended checker `[]`; **(3)** bite controls
preserved **and extended** (the existing ×1.8 planner-caused mutation still bites; one new control for a
remainder over the cap beside a test; one for the hard bound); **(4)** nothing else touched (no other QA
file, no `skip`/`todo`/`only`, no early return, no tolerance/timeout change, every other F04 file
byte-identical, no `tests/f01/**` or `tests/phase-04/f01…f03/**` edit — no pin churn is expected); **(5)**
report the diff (before → after per assertion) with a **red-on-pre-fix / green-on-fix** measurement on the
pre-rework code or a scratchpad copy. `D-04-F04-1`'s two red tests need **no** edit.

**E. Closure (before the F04 gate).** AC-F04-1 … AC-F04-14 all PASS with **0 blocker / 0 major**;
`recoveryViolations ≡ []` over the owner plan, the every=2/0.5 arm, the every=1 arm and the 500-case grid;
the amended `volumeRuleViolations ≡ []` over the default plan, the grid and the 26 km arm with week 6 ≤
26.2 and both new controls biting; the full root/regression gate list as measured; the developer's
`tests/**` untouched; `src` **12** / surface **7**; a surviving major → rework loop 2 (max 3, then owner
escalation).

**F. Backlog.** **`B-04-09`** opened (non-blocking; no user-facing warning for a template-declared
fixed-distance week above the cap — Phase 8 R01 owner). **`B-04-10`** opened (F04 uncommitted, HEAD
`8fdb9b8`, clean clone **no**; **no commit while the gate is SEND BACK** — decided at the ACCEPT gate,
explicit paths only, never `git add -A`). `B-04-01`, `B-04-02` (clone half), `B-04-03`, `B-04-04` (clone
half) and `B-04-07` unchanged and due before the Phase 04 gate (one clone closes all five); `B-04-05`,
`B-04-06`, `B-04-08` unchanged, non-blocking. `B-02-10` (no `Plan.version` ceiling) and `B-03-11`
(non-degenerate `volumeReadiness` seeding, brand-new runner included) were **discharged in F04** and are
not defects here.

**G. Records.** The dev's own stricter rule (a post-recovery week compared against the previous
**non-recovery** week) is **accepted-stricter** and must survive R-01/R-02 — it is what shrinks the
week-17 long run to 15.2 km. No escalation is open: the one contract gap found (a template-declared fixed
test distance vs the +10 % rule) is closed by this amendment under spec precedence, not escalated.
Nothing merged, no tag, no `OWNER_APPROVED.md`, no production code, test, config or git write by PM.

## DR-59: F04 ACCEPT at rework loop 1 — `D-04-F04-3` closed as a card clarification, `B-04-10`/`B-04-11`

Phase 4 **F04 gate round 2: ACCEPT at rework loop 1** (the loop is spent and closed; no rework loop 2).
Gate: `docs/reports/phase-04/features/F04-generate-plan-gate.md` §R2 (+ the round-1 record as history).
QA round 2 verdict **PASS WITH NOTES**, **0 blocker / 0 major / 1 minor** (`D-04-F04-3`); **AC-F04-1 …
AC-F04-14 all PASS**.

**A. `D-04-F04-1` / `D-04-F04-2` CLOSED (evidence, not assertion).** Rework 1 landed exactly the
gate's scope (`generate-plan.ts`, `generate-plan.test.ts`, the dev report; no `index.ts`/`config.ts`
change, no `tests/**` edit by the developer). The three round-1 reds flipped PASS **unedited** (mtime
proof: QA files `2026-12-20` < `generate-plan.ts` `2026-12-21 01:05`): the 500-case grid went 277 → **0**
recovery violations, `every=2 / factor=0.5` week 2 **9.5 → 6.5** and week 18 **10.6 → 7.6**,
`recoveryViolations ≡ []` everywhere, the published pins unmoved (week 1 = 18.0, week 4 = 14.7, week-17
long 15.2, default plan byte-identical), and the 26 km fixture now yields week 6 = **26.1** km with the
long run at the reachable floor and both bounds satisfied. The QA re-baseline is exactly the two
files DR-58 §4 authorized (`helpers.ts` + `f04-volume-rule.test.ts`, 215 → 217 tests, the other nine F04
files byte-identical, diff table + red-on-pre-fix/green-on-fix reported), conditions (1)-(5) satisfied.
Surface unchanged: `src` **12** files, runtime surface **7** names, no new export/file/signature/
`PLANNER_LIMITS` key, no fifth warning code.

**B. `D-04-F04-3` — CLOSED as a card clarification, NOT fixed.** The "retained class": a template
session whose **own fixed segments** keep it above 0.1 km (`progress-4` + a fixed 4 km finish ⇒ 4.1 km
minimum) keeps the template targets when the floor build still exceeds the cap — `stepKm = 0` week 17
**34.1 km / long 13.0** (cap value 20.9, floor build 25.2) and `40 km test` week 17 **69.0 / long 29.0**
(cap value 36.3, floor build 44.1). **Ruling:** AC-F04-14's floor clause is read as the **reachable
minimum** and the shrink **stops at the first point where (c1) holds** (REQ-F04-5's own "stops as soon as
the week fits"), so template-authored volume that already satisfies (c1)/(c2) is **not** shrunk further.
Four independent reasons, all evidenced: **(1)** the clause would otherwise contradict the same
sentence's stop rule (the retained class already fits, with 9 km of headroom on c1); **(2)** the 0.1 km
floor is **arithmetically unreachable** for that class by construction — the very case the card's
Stop-and-report clause anticipates, and the developer reported it instead of clamping; **(3)** the
default owner plan's week 17 is the *same* fixture shape and **AC-F04-13** + gate §2.8 pin its long run
at **15.2** km, so an unconditional clause would make AC-F04-13 and AC-F04-14 mutually unsatisfiable
(a drafting defect, not a code defect); **(4)** nothing is left unbounded — (c1) caps planner-chosen
volume at `cap × prev` in every case and a planner-caused overshoot is still a violation (QA's `56.3`
control fires c1 **and** c2). **Cost check:** the "one-condition unconditional floor build" the
developer measured reds `f04-warnings:101` (1 of 835), which DR-58 §4 does not authorize re-baselining,
buys **no** guardrail tightening, overrides a template author's declared 13 km long run, and would spend
rework loop 2 of 3 on a drafting ambiguity → rejected.

**C. Nothing weakened (clause-by-clause).** The cap, (c1), (c2), `maxWeeklyIncreasePct`, the **0.11 km**
tolerance, the 0.1 km floors, the two original exceptions (recovery return, share flag), the shrink
order, the four warning codes and their fixed messages, and the 26 km arm's `26.1` / floor list /
`fixedTestKm 26.0` / `≤ 26.2` / both bite controls are **byte-unchanged**; only AC-F04-14's floor clause
gains the "reachable minimum / stop at the fit point" reading, and REQ-F04-5 gains the same clarification
(card amended additively). No acceptance threshold, tolerance or guardrail was lowered; no test weakened;
**no QA file edited at this gate**.

**D. Measured (QA round 2, as measured).** F04 suite **11 files / 217 tests** green ×3; phase-04 runner
**34 files / 837 tests** green ×3 (0 red); `pnpm install --frozen-lockfile` 0; `pnpm lint` 0;
`pnpm typecheck` **8** `Done`; `pnpm test` **61 files / 1844 tests** ×4 `NODE_ENV` (`packages/planner`
**6 / 359**); `pnpm format:check` 0; `pnpm build` = pinned baseline (`dist/index.html` 0.57 kB, CSS
7.22 kB, JS 348.14 kB │ gzip 108.18 kB, precache 7 entries / 347.71 KiB); `tests/f01` **78/78**,
`tests/f04` **121/121**, `tests/f05` **89/89**, `tests/f02` 38/38, `tests/f03…f07` **398/398**
sequential (`--test-concurrency=1`); `tests/phase-02` **265/265** zero `not ok` + isolated Vitest
**47 / 2371**; isolated Phase 03 **44 / 742** + `node --test` **71 suites / 207 tests** zero `not ok`.
Bite evidence: the dev's scratchpad pre-rework copy reds **7 of 359** colocated tests.

**E. Backlog.** **`B-04-11`** opened (non-blocking; the retained class accepted as clarified — owner: the
owner at the Phase 04 review or a later planner/hardening card, with the one-condition fix + the
`f04-warnings:101` re-baseline cost recorded). **`B-04-10`** updated: F04 commit **AUTHORIZED**
(`phase-04: generate plan [F04]`, explicit paths only, **never `git add -A`**; the nine edited
`tests/phase-04/**` pin files and `tests/phase-04/f04-generate-plan/**` are in, `packages/planner/
{package,tsconfig}.json`, `pnpm-lock.yaml`, `packages/shared/**`, `packages/fitness/**` and
`templates/**` out) + QA fresh-clone re-check; **one clone closes `B-04-01`, `B-04-02` (clone half),
`B-04-03`, `B-04-04` (clone half), `B-04-07` and `B-04-10`** — all still due before the Phase 04 gate.
**`B-04-09`** unchanged (its "0.1 km floor" wording is superseded by the `B-04-11` reachable-minimum
clarification). `B-04-05`, `B-04-06`, `B-04-08` unchanged, non-blocking. `B-02-10` / `B-03-11` stay
discharged in F04; `B-02-08`'s Phase 8 half stays open.

**F. State.** F04 **ACCEPT**; rework loop **1/3 spent and closed**; **not blocked**; **F05
(`templates/marathon-2day-v1.{json,csv}` + owner snapshot) is the current feature** and goes to the
developer next (expected planner `src` **12 → 13** — `builtin-template.test.ts` — runtime surface stays
**7**; `templates/**` is new and unpinned; **`B-04-06` constrains the CSV**). Nothing merged, no tag, no
`OWNER_APPROVED.md` (only the owner can create it), no production code/test/config/git write by PM.

## DR-60: Phase 4 F05 pre-QA rulings — the `node:` guard allowance for the colocated template test, the taper long-run card amendment (`progress-16/20/24`), CSV `count`/`seconds` accepted JSON-only

Phase 4 **F05** = `templates/marathon-2day-v1.{json,csv}` + the owner plan snapshot. The developer
delivered both data files (4 180 B JSON, 782 B CSV, **11** sessions + the `fraction:0.55` half-marathon
test), `packages/planner/src/builtin-template.test.ts` (396 lines, 10 colocated tests, the **only**
`node:` importer in the package, paths from `import.meta.url`) and its dev report; **no QA round has
run yet** (`src` **12 → 13**, runtime surface stays **7**, no `tests/**` edit by the developer). The
dev-measured root gates are green (install/lint/format 0; `pnpm typecheck` **8** `Done`; `pnpm test`
**62 files / 1854 tests** ×4 `NODE_ENV`, planner **7 / 369**; build = pinned baseline; `tests/f04`
**121/121**; phase-02 isolated **47 / 2371**; phase-03 isolated **44 / 742**) with two **expected** red
groups (`tests/f01` **76/78**, isolated phase-04 runner **825 / 837**) plus two PM rulings requested by
the developer. PM rulings, both **before** QA and **without consuming a rework loop**.

**A. The `tests/f01` `node:`-import guard — QA-only, scoped, EXACT allowance AUTHORIZED.** The guard
`tests/f01/workspace-contract.test.mjs` §"packages/planner — positive pinning", `no module in src
imports zod, a node builtin or a package outside the workspace links` (~line 538), iterates **every**
`.ts` file in `packages/planner/src` and rejects any `from 'node:…'` specifier unconditionally, so the
new colocated test reads red. **The card's own criterion intends exactly this exception:** AC-F05-8
says "nothing in `packages/planner/src` imports `node:fs` **outside the test file**", and REQ-F05-6
names `packages/planner/src/builtin-template.test.ts` as the read seam (`node:fs` + `import.meta.url`).
Authorized form (DR-55 conditions (1)-(5) still apply; condition (2) is satisfied because the card's
Scope In enumerates the file):

1. **One file, one specifier.** Only `file === 'builtin-template.test.ts'` is exempt from the `node:`
   arm, and only for the **exact string `node:fs`** — no wildcard, no `node:*`, no
   `node:fs/promises`, no second `node:` specifier in that file.
2. **Positive pin.** That file must actually import `node:fs` (assert present), so the allowance cannot
   decay into an unused hole.
3. **Everything else byte-identical.** Every other file keeps the `['node:','zod','dexie','hono']` loop;
   `zod`/`dexie`/`hono` still bite on the exempt file; the `@coach/shared` / `@coach/fitness` /
   `vitest`-for-`.test.ts` allowlist arm and the `files.length >= 8` floor are unchanged; the exact
   `src` set **12 → 13** extension in the same file is the card's own pre-authorized DR-51/DR-55 edit.
4. **Bite proofs reported** (scratch copies): plant `node:path` in `builtin-template.test.ts` → red;
   plant `node:fs` in `generate-plan.ts` → red.
5. **Diff reported** per assertion (before → after) in the F05 test report; the PM gate reviews it.

Also confirmed in writing: `tests/phase-04/f02-…/f02-scope-boundary.test.ts`'s
`ALLOWED_PRODUCTION_PATHS` **+3** (`builtin-template.test.ts`, `templates/marathon-2day-v1.json`,
`templates/marathon-2day-v1.csv`) is authorized under DR-55 (2)-(3) — all three are this card's Scope
In, so the exact-set extension is additive, not a widening. Rejected alternatives: **moving the read
out of `packages/planner/src`** (contradicts REQ-F05-6 / AC-F05-7, which name the colocated test and
the `import.meta.url` seam; a QA-suite-only read would also lose the developer-side guard) and a
**blanket "test files may import `node:`" allowance** (a real loosening of a purity guardrail).

**B. The `taper` long run — CARD AMENDMENT, and a developer edit that is NOT a rework (loop stays 0).**
The card's literal REQ-F05-2 ("the long run is an easy long run (`progress`, `easy_slow`) in every
phase") resolves `progress` to the held `progression.long.peakKm` **30**, so the delivered plan carries
a **30 km Sunday long run in each of weeks 28-30**, the last one on the **race date `2027-06-20`**
(F04 has no taper scaling — only recovery weeks scale). Appendix B (`COACH_APP_BUILD_PLAN_V2.md:667`)
requires "a **3-week taper**" with "**shorter volume**", and the Phase 3 acceptance line
(`:404`) plus §4.2 item 2 (`:224`) make the taper a real phase; a 30 km long run two days before /
on race day is a plan-quality/safety defect **in the card**, not in the delivery — the developer did
not deviate and reported it. Amended: **three** `taper` long sessions using relative distance tokens —
`progress-16` / `progress-20` / `progress-24` → **14 / 10 / 6 km** against the 30 km peak — one per
taper week through the existing `pickTemplateSession` rotation (`phaseIndex % count` → w28 **14**,
w29 **10**, w30 **6**), each with `easy_slow` on its first segment. **Nothing new is invented:**
`progress-<N>` with `N` in `1..200` is the F03/F04 grammar and `generate-plan.ts:1178` computes
`max(0.1, targetTenths − N)` (`parseProgressOffset`, `:1183-1193`), so 30 − 16/20/24 are exactly the
three values; the taper **quality** session stays the fixed 4 km one. **Nothing weakened:** REQ-F05-2's
base/build/peak content, the peak 8 km `goal` finish, every pace-token rule, the size/control-character
rules, every CSV rule and AC-F05-1, 3, 4, 5, 6, 7, 8 are byte-unchanged, and the new **AC-F05-9**
asserts strictly more (14.0 > 10.0 > 6.0 km taper long runs, no bare `progress` in a taper long
session, every taper week below the last non-taper week, week 30's Sunday session ≤ 6 km).
Allowed files for the correction: `templates/marathon-2day-v1.json`,
`templates/marathon-2day-v1.csv`, `packages/planner/src/builtin-template.test.ts`, plus the dev
report's `## Card Correction 1 (DR-60)` addendum — **not** `parse-template.ts`/`generate-plan.ts`, no
`tests/**`, `src` stays **13**, runtime surface stays **7**, no new dependency. Expected shape after
the edit: **13** sessions (CSV header + 13 rows), JSON ↔ CSV signature still identical.
**Rework accounting: none — F05's rework loop stays 0.** This is a PM card correction ordered before
any QA round ever ran on F05 (the DR-41 F02-round-1 and DR-56 narrowing precedents: a PM-ordered
requirement fix does not consume a loop); F05's first QA verify is still **round 0**.

**C. The CSV cell grammar cannot carry `count`/`seconds` — ACCEPTED, JSON-only.** REQ-F03-5 / DR-50 A2
fix the cell grammar as `type[:distanceKm[:pace]]`, so the §4.1 strides (`count: 4`, `seconds: 20`) and
the cruise `count: 3` exist in the JSON only. Widening the cell grammar is `parse-template`'s contract
(F03, closed at AC-F03-12) and outside F05's scope; the round-trip guarantee that **must** hold is
order + `phase`/`slot`/`kind` + pace tokens (AC-F05-4), which the developer documented in the test's
`SessionSignature` comment. Recorded as the delivered behaviour → **`B-04-12`** (non-blocking).

**D. Sequencing and state.** (1) **Developer** applies **B** in the four allowed paths and re-runs the
checks, appending the addendum; (2) **QA** then runs the **full F05 pass** — applies **A** and the
DR-55 pin extensions (exact `src` **13** in `tests/f01/workspace-contract.test.mjs`, the phase-04
`f01`/`f02`/`f03`/`f04` pins, `ALLOWED_PRODUCTION_PATHS` +3, `RUNTIME_SURFACE` stays **7**), verifies
**AC-F05-1 … AC-F05-9**, and **locks the owner snapshot on the corrected output** (never to make a red
go away); (3) **PM** gates. Backlog: **`B-04-12`** (CSV cannot carry `count`/`seconds`) and
**`B-04-13`** (the goal-race Sunday still carries a generated session — 6 km after this amendment; a
Phase 8/9 card should model race day as a race) — both non-blocking. **No escalation open, nothing
merged, no tag, no `OWNER_APPROVED.md`, no production code/test/config/git write by PM, no rework loop
consumed.**

## Phase 04 — F05 gate (ACCEPT)

**DR-61 — Phase 4 F05 gate: ACCEPT at rework loop 0** (2026-12-17). Gate
`docs/reports/phase-04/features/F05-builtin-marathon-template-gate.md`.

**A. Decision and evidence.** QA verdict **PASS WITH NOTES**, **0 blocker / 0 major / 0 minor** (no defect
at all — the delivery's only defect was the card's own, fixed **before** QA by `DR-60 B`),
**AC-F05-1 … AC-F05-9 PASS**. The workflow default applies with no PM override: no criterion, tolerance,
threshold, pace-token rule, size rule, CSV dialect rule, warning code or guardrail moved, nothing waived,
nothing backlogged in place of a fix, no test or guard weakened. Independent QA reproduction of the F05-era
numbers (dev → QA): `pnpm test` **62 files / 1854 → 1856 tests** ×4 `NODE_ENV` (planner **7 / 369 → 371**);
phase-04 runner **34 / 837 with the 12 authorised reds → 39 files / 927 tests green ×3**; `tests/f01`
**76/78 → 78/78**; `tests/f04` **121/121**; `tests/f05` **89/89**; phase-02 **265/265** zero `not ok` +
isolated **47 / 2371**; Phase 03 **44 / 742** + `node --test` **71 suites / 207 tests** zero `not ok`;
install/lint/format 0; `pnpm typecheck` **8** `Done`; build = pinned baseline. PM re-verified the two
load-bearing facts in the repository itself, not from the report: `grep -rn "from 'node:"
packages/planner/src` → **1 hit**, `builtin-template.test.ts:1` importing exactly `node:fs`; planner `src` =
exactly **13** files; and `templates/marathon-2day-v1.csv` = **14** lines (header + 13 rows) with the three
`taper` long rows `progress-16 / -20 / -24`.

**B. `DR-55` / `DR-60 A`/`DR-51` QA-only adaptations confirmed in writing.** `DR-60 A` landed exactly as
authorised — PM read the guard: `tests/f01/workspace-contract.test.mjs:551-554`
(`NODE_FS_SEAM_FILE = 'builtin-template.test.ts'`, `NODE_FS_SEAM_SPECIFIER = 'node:fs'`,
`isNodeFsSeam = (file, specifier) => file === NODE_FS_SEAM_FILE && specifier === NODE_FS_SEAM_SPECIFIER`),
the `['node:','zod','dexie','hono']` loop exempting **only** that file's `node:` arm (`:581-582`) so
`zod`/`dexie`/`hono` still bite on it, the **positive pin** (`:564-577`) requiring the file to import
`node:fs` **and** its node-specifier set to deep-equal exactly `['node:fs']` (no `node:*`, no
`node:fs/promises`, no second specifier), the allowlist arm gaining only
`if (isNodeFsSeam(file, specifier)) continue;` (`:593`), and the `files.length >= 8` floor plus the flat
exact **13**-file `deepStrictEqual` `src` set unchanged. `DR-55` conditions (1)-(5) hold for all **seven**
edited QA files: exact flat sets, nothing deleted/skipped/focused/lowered, the new file added to every exact
set with **no** new runtime symbol (the surface stays **7**, so the four barrel pins are correctly unedited),
all pre-existing bite controls kept **and four bite proofs reported** (`node:path` in the seam → red;
`node:fs` in `generate-plan.ts` → red; the unmutated copy green; the same mutation reding `f03-purity` and
`f01-package-and-purity` on exactly their two allowance arms), and the before → after value per assertion
reported. The `f02-`/`f03-scope-boundary` `ALLOWED_PRODUCTION_PATHS` **+3** is additive (all three paths are
F05's Scope In). No new guard-scope omission arose; `G-04-F02-01` / `G-04-F03-01` stay CLOSED.

**C. Notes N-01 … N-06 ruled.** **N-01** (the §4.1-verbatim strides week emits a 6 km quality session with
zero `targets`) accepted — not an AC violation, the `Plan` model has no per-segment detail and the card
requires the §4.1 header verbatim → **`B-04-14`** (Phase 9 plan-display / a later `Plan`-shape card).
**N-02** (the 30 km peak is reached in week 18 and held to week 27, vs Appendix B's "peak around week 24")
**not a defect** — the ramp is §4.1 verbatim (`startKm = max(longestRecentRunKm + 1, 10)` = 13, `peakKm`
30, `stepKm` 1 ⇒ week 18 = 13 + 17, arithmetically forced), the +10 % rule bounds weekly volume not the
long-run segment, and the contracted `long_run_share_above_limit` warning fires → **`B-04-15`** for the
owner at the Phase 04 review / a template-data card. **N-03** (the week after the half-marathon test holds
the 30 km long run) **not a defect** — no AC covers the post-test week, Appendix B trims only the Saturday,
and the generator's only scaling axis is the recovery week → **`B-04-16`**, same owner class as `B-04-13`
(Phase 8 race/test handling). **N-04** `B-04-12` / `B-04-13` confirmed as recorded (the race-week Sunday is
now a generated **6 km** session, not 30 km). **N-05** the **75 222-byte** QA-owned snapshot is a regression
lock generated after reading the corrected output — **standing rule:** a later Phase 4 feature that
legitimately changes `generatePlan` output must regenerate it **with the reason in that feature's gate** and
report before → after; **F06 is expected to be output-neutral for `generatePlan`, so a snapshot change there
is a finding, not a formality**. **N-06** the CSV is invisible to `pnpm format:check` (no Prettier CSV
parser) accepted, pinned instead by the 12 colocated dev tests and the QA `f05-csv-parity` suite; recorded as
a clause on **`B-04-06`**. The dev report's delivery-time `## Files Changed` (11 sessions) is accepted as the
point-in-time record, with the appended `## Card Correction 1 (DR-60)` authoritative (13 sessions, 4 573 B /
896 B, 12 colocated tests) — the card ordered an **append**, not a rewrite.

**D. `B-04-17` — F05 commit + fresh-clone re-check AUTHORIZED; the one-clone rule re-stated.** F05 is
uncommitted (HEAD `88e660d`; QA Environment "clean clone: no"). Orchestrator commits
**`phase-04: built-in marathon template and owner snapshot [F05]`** with **explicit paths only, never
`git add -A`** (`apps/web/.vite/`, `.openidea/` and the pre-existing `.commandcode/taste/taste.md`
modification stay out): `templates/marathon-2day-v1.{json,csv}`,
`packages/planner/src/builtin-template.test.ts`, `tests/f01/workspace-contract.test.mjs`, the six edited
`tests/phase-04/f01…f04/**` pin files, `tests/phase-04/f05-builtin-template/**` (incl.
`owner-plan.snapshot.json`), the F05 reports and the PM doc updates (`packages/planner/src/index.test.ts`,
`index.ts`, `config.ts`, `parse-template.ts`, `generate-plan.ts`, `packages/planner/{package,tsconfig}.json`,
`pnpm-lock.yaml` are unchanged and out). Then QA's fresh `git clone` re-check at that HEAD, which **closes
`B-04-01`, `B-04-02` (clone half), `B-04-03`, `B-04-04` (clone half), `B-04-07`, `B-04-10` and `B-04-17`
together**, expected: clone clean before and after; install 0; lint 0; format 0; `pnpm typecheck` **8**
`Done`; `pnpm test` **62 / 1856** ×4 `NODE_ENV` (planner **7 / 371**); build = pinned baseline;
`test:e2e` 0; `tests/f01` **78/78** (exact flat **13**-file `src`, surface **7**), `tests/f02` 38/38,
`tests/f03…f07` **398/398** sequential → Phase 01 **514/514**, `tests/f04` **121/121**, `tests/f05`
**89/89**; phase-02 **265/265** zero `not ok` + isolated **47 / 2371**; isolated Phase 03 **44 / 742** +
**71 suites / 207 tests** zero `not ok`; isolated phase-04 runner **39 / 927** ×3. **The earlier per-feature
expected numbers in the `B-04-01`/`B-04-03`/`B-04-07`/`B-04-10` rows are superseded by these F05-era
numbers** — a clone must not be failed against a stale expectation.

**E. Next.** **F06 — `diffPlans` + `rebaselinePlan`** is current (`features/F06-diff-and-rebaseline.md`);
F01–F05 do not reopen. Rework loop **0** for F06. Nothing merged, no tag, **no `OWNER_APPROVED.md`** for
Phase 04 (`m1-ready` is only eligible after Phase 11 owner approval), no code/test/config/git write by PM,
no escalation open.

**DR-62 — Phase 4 F06 gate: ACCEPT at rework loop 0** (2026-12-17). Gate
`docs/reports/phase-04/features/F06-diff-and-rebaseline-gate.md` §1-§8. QA verdict **PASS WITH NOTES**,
**0 blocker / 0 major / 1 minor** (`D-04-F06-1`, QA-owned **pre-existing** F01 arm, **not** F06 code) —
the workflow ACCEPT rule applies, so **F06 is ACCEPT and no rework round is consumed (loop 0/3; F04's
loop 1 and F05's loop 0 stay closed)**. **`AC-F06-1 … AC-F06-10 all PASS`**; nothing waived, nothing
backlogged in place of a fix, no criterion/tolerance/threshold/grammar/guardrail/test lowered. Accepted:
`packages/planner/src/diff.ts` (397 lines — `diffPlans` + `SessionDiff`/`WeekDiff`/`PlanDiff`, weeks by
`weekNo`, sessions by `(day, slot, id)`, `changedFields` in the REQ-F06-2 order, `before`/`after` rebuilt
field by field as deep copies) and `rebaseline.ts` (288 lines — `rebaselinePlan(plan, newVdot, now)`:
`week.startDate <= now` passes through untouched, every future week re-priced from
`trainingPaces(newVdot)` + the label's own `±N s` offset for the six VDOT tokens only, `version + 1`,
`updatedAt = ${now}T00:00:00.000Z`, every other envelope field verbatim, `planSchema.parse`, then
`diff = diffPlans(plan, newPlan)`), one colocated test per module (**27** + **66**), the additive barrel +
`index.test.ts` names. `packages/planner/src` **13 → 17** files, barrel runtime surface **7 → 9** names
(DR-51 B / DR-52 G), `packages/planner/src` only — no `templates/**`, manifest, lockfile, root-config or
`tests/**` edit by the developer, and **`generate-plan.ts` untouched**. **PM re-read the load-bearing
facts in the repository, not from the report:** `src` = exactly **17** `*.ts`; `index.ts` value exports =
`PLANNER_LIMITS`, `diffPlans`, `evaluateExpression`, `parseExpression`, `generatePlan`, `parsePaceToken`,
`TemplateValidationError`, `parseTemplate`, `rebaselinePlan` (**9**); no `new Date`/`Date.now`/
`Math.random`/`console.`/`node:`/`process.` in the two new modules; `rebaseline.ts` imports only
`@coach/fitness`, `@coach/shared`, `./diff`, `./pace-token`; `generate-plan.ts:1123`
`const label = segment.pace;` (the source token **including its offset**), so **REQ-F06-7 needed no code
change**; `tests/f01/workspace-contract.test.mjs:526` `src contains exactly the seventeen F06 files` and
`f01-package-and-purity.test.ts:34` `SRC_FILES` extended (comment `:28-33` states the DR-55 condition-1
form); `f06-barrel.test.ts:21-36` exact 9-name surface + `toHaveLength(9)`. **Safety evidence:** three
delivered-code mutants killed by the suite — **M1** `<=` → `<` on the frozen-week rule (7 failed / 149
passed), **M2** the version bump dropped (6 / 150), **M3** the label offset dropped (4 / 152) — restored
copy green **156/156**; the frozen-past contract (REQ-F06-4 / AC-F06-3) proven at the mid-plan, week-start,
±1-day, all-future and all-past boundaries and on the **real owner plan** (17 of 30 weeks byte-identical,
`changedWeeks` exactly `18…30`); only paces move, `goal`/`current_race` byte-equal. **Measured (QA,
independently reproduced):** F06 suite **8 files / 156 tests ×3 isolated, zero flakes**; isolated phase-04
runner **47 files / 1085 tests** — **20/22** runs `1085/1085`, **2/22** `1084/1085` (only `D-04-F06-1`),
that file isolated **17/17 ×3**; `pnpm test` **64 files / 1951 tests** ×4 `NODE_ENV` (planner **9 / 466**);
`tests/f01` **78/78**, `tests/f04` **121/121**, `tests/f05` **89/89**, `tests/f06` 56/56, `tests/f07`
56/56; `tests/phase-02` **265/265** zero `not ok` + isolated **47 / 2371** (one concurrent run
`2369/2371` = the `B-02-22` load class, reproduced green serially); isolated Phase 03 **44 / 742** +
`node --test` **71 suites / 207 tests**; install/lint/format 0; `pnpm typecheck` **8** `Done`; build =
pinned baseline. **`DR-55` (1)-(5) confirmed for all twelve** extended pin files (exact flat sets —
planner `src` **13 → 17**, `PRODUCTION_MODULES` **6 → 8**, `COLOCATED_TEST_FILES` **7 → 9**,
`ALLOWED_PRODUCTION_PATHS` **+4** in the two scope suites, surface **7 → 9** in the four barrel suites,
the F05 scope-seam pin **13 → 17**; nothing deleted/skipped/focused/lowered; the two new runtime symbols in
**every** exact barrel array — `f05` correctly carries none — and the four new files in every exact set;
every bite control kept and still biting; per-assertion before → after reported). QA's six self-inflicted
first-run reds were fixed in **QA-owned files only**, self-disclosed, and no delivered-code defect was
found by any arm (the `D-04-F03-2` / N-12 class). **`D-04-F06-1` ruling — backlog `B-04-19`, NOT a
stabilization round now:** the F01 `typechecks a virtual planner module … (strict)` arm
(`f01-package-and-purity.test.ts:519-543`, `ts.createProgram` + `getPreEmitDiagnostics`) is QA-owned,
pre-existing since F01 and **byte-unchanged** by this pass, fails in **2 of 22** exhaustive-isolated runs
and is green isolated 17/17 ×3 and in the 19 runs that followed; a blind timeout/serialization/retry fix
inside a feature pass is exactly what DR-55 C(2) and the DR-57 D policy forbid, and no AC depends on it
(AC-F06-9's evidence is the 19-pattern scan + AST allowlist + the 8-combination `NODE_ENV × TZ` matrix).
Policy in force until closed: the real strict assertion and its bite control stay, no `skip`/`todo`/`only`,
no retry-to-green, no deletion; every runner claim reported **in both forms**; the **phase regression runs
the phase-04 runner isolated** and, **if the arm reproduces there**, QA may apply a **QA-only load-headroom
fix to that one arm** (timeout raise and/or serialization of that file) with the assertion kept, the bite
control intact and before → after reported; anything beyond → QA stops and reports. **Notes ruled:** **N-01**
the `[1, 3600]` guard is reachable from below (`rep-600s` at VDOT 85) and only its upper bound is
unreachable → confirmed as measured, guard kept, no clamp, dev Assumption 6 narrowed to the upper bound;
**N-02** an **empty** label is rejected by `planSchema` first so the message names `plan` → **accepted**,
fail-closed either way, validation order `plan → newVdot → now` recorded as the contract, AC-F06-7's
"naming the label" arm proven with a non-empty unknown label and the hostile payloads (no echo as HTML, no
execution); **N-03** session ordering compares `(day, slot, id)` as **strings** (`mon < sat < sun`) →
the literal REQ-F06-2 contract, QA's fixture deliberately independent of the reading, forward note →
**`B-04-20`**; **N-04** `diffPlans` guards the shape but does not run `planSchema` → accepted
(REQ-F06-9 assigns the deep parse to `rebaselinePlan`; QA pinned exactly the implemented rule); **N-05**
**F06 is output-neutral for `generatePlan`** — the QA-owned F05 snapshot (`owner-plan.snapshot.json`,
75 222 B) was **not** regenerated and the `f05-owner-snapshot` suite is **22/22**, so DR-61 N-05's standing
rule is satisfied and **no before → after is owed**; **N-06** QA cannot reproduce the dev's pre-pass red
baseline because the authorized pin extensions are already applied → accepted as the normal point-in-time
effect (every other dev number reproduced). **Dev assumptions 1-10 confirmed, none a card change:**
`changedFields: readonly string[]` exactly as the printed Interface Contract with REQ-F06-2's enumerations
as the closed value sets (the narrower union of Dev Known Gaps 4 is **not** required); session identity
`(day, slot, id)` with a moved session = `removed` + `added`; a whole-week add/remove reports
`changedFields: []` with `startDate` from the present side (**recorded as the PM default** for a case the
card does not state); `diffPlans` shape guard only; validation order with `trainingPaces(newVdot)` lazy and
at most once and a model `RangeError` propagating untouched (`B-03-03` no-clamp rule preserved); the
`[1, 3600]` guard kept though only its lower bound is reachable; the `version` safe-integer throw is
REQ-F06-9's own clause inside the planner and **not** a shared-schema ceiling, so **`B-02-10` stays
discharged**; idempotency in paces with `version`/`updatedAt` moving (REQ-F06-8's documented consequence);
the `updatedAt` form with `createdAt` fixed and no shared mutable object; and `generate-plan.ts` untouched
(PM-read `:1123` + the byte-locked snapshot). **`B-04-18` — F06 commit + fresh-clone re-check,
AUTHORIZED:** `phase-04: diff and rebaseline [F06]`, **explicit paths only, never `git add -A`** (path list
in gate §7 and `state.md`), and that **one clone closes `B-04-01`, `B-04-02` (clone half), `B-04-03`,
`B-04-04` (clone half), `B-04-07`, `B-04-10`, `B-04-17` and `B-04-18`** with the **F06-era expected numbers
superseding** the F05-era ones (planner `src` **17**, surface **9**, `pnpm test` **64 / 1951**, planner
**9 / 466**, `tests/f01` **78/78**, isolated phase-04 runner **47 / 1085** ×3). Backlog adds **`B-04-19`**
(`D-04-F06-1`) and **`B-04-20`** (diff display-order forward note), both non-blocking. **F07 — `README.md`
Phase 4 refresh (`B-03-01`) — is now current and is the last Phase 04 feature; F01–F06 do not reopen.**
Nothing merged, no tag, **no `OWNER_APPROVED.md`** for Phase 04 (`m1-ready` only after Phase 11 owner
approval), no code/test/config/git write by PM, no escalation open.

**DR-63 — Phase 4 F07 gate: ACCEPT at rework loop 0** (2026-12-17). Gate
`docs/reports/phase-04/features/F07-readme-phase4-refresh-gate.md` §1-§8. QA verdict **PASS WITH
NOTES**, **0 blocker / 0 major / 0 minor** — the workflow ACCEPT rule applies, so **F07 is ACCEPT and
no rework round is consumed (loop 0/3; F04's loop 1, F03's loop 1, F05's and F06's loop 0 stay
closed)**. **`AC-F07-1 … AC-F07-8 all PASS`**; nothing waived, nothing backlogged in place of a fix,
no criterion/guard/count/path/security assertion lowered, no `tests/f07/**` or fixture edit. Accepted:
`README.md` only (`git diff --numstat` `30 9`, **7 hunks**) inside the three permitted regions — the
opening summary (two real packages + `templates/` named, **derived** placeholder count 2, the stale
"four placeholder packages" / "no training logic ships yet" claims gone, the no-UI/storage/import/
rule-engine/AI sentence kept), the `## Workspace layout` block (`fitness/` + `planner/` described as
real, one `templates/` entry = directory line + file line naming both `marathon-2day-v1` files,
`coach-engine/`/`agent/` byte-identical) and `## What exists after Phase 4 — and what does not exist
yet` (four real / two placeholder, fitness + planner bullets, training bullet reduced to
`Phases 5–11`). No code, script, config, manifest, lockfile or `templates/**` change; the developer
edited no `tests/**` file. **PM-read evidence, not report-only:** `README.md` read in full;
`packages/planner/src` = exactly **17** `*.ts` and `index.ts` value exports = **9** names, so every
capability the README attributes to `packages/fitness`/`packages/planner` is a real export and nothing
is overstated; the adapted F11 file read — `packageInventory()` derives the placeholder set from
`packages/*/src/index.ts` containing `PACKAGE_NAME` (guards: `>= 6` manifests, not every package a
placeholder), `statesCount()` pins the **derived** number (digit or English word 0-10),
`checkLayout` keeps `deepEqual(stripAdapted(current), stripAdapted(base))` over every non-adapted
line plus `current.length === base.length + templateLines.length` **and**
`templateLines.length === 2`, `checkWhatExists` keeps every Phase 1 bullet verbatim, forbids
`fitness model`/`plan generator`/`template engine` as missing, requires the eight still-missing items,
derives the later range (`< 5` rejected) and rejects an **empty** does-not-exist block (no false
completeness claim); the five other validators and seven helpers are unchanged; 19 `it`s before and
after (no test added or removed). **Measured (QA, independently reproduced):** F07 QA suite **15/15**;
`tests/f07` **56/56** byte-untouched; adapted F11 **19/19 ×3** with zero `not ok` (red-first 12 pass /
7 fail, exactly the seven the dev disclosed); `tests/phase-02` **265/265** zero `not ok`;
install/lint/format 0; `pnpm typecheck` **8** `Done`; `pnpm test` **64 files / 1951 tests** ×4
`NODE_ENV` (planner **9 / 466**); build = pinned baseline; `pnpm test:e2e` 0; `tests/f01` **78/78**,
`f02` 38/38, `f03` 76/76, `f04` **121/121**, `f05` 89/89, `f06` 56/56, `f07` 56/56 → **514/514**
sequential, zero `not ok`; isolated Phase 02 **47 / 2371**; isolated Phase 03 **44 / 742** +
`node --test` **71 suites / 207 tests**; isolated phase-04 runner **48 files / 1100 tests** — **3 of 6**
passes `1100/1100`, **3 of 6** `1099/1100` (`D-04-F06-1` only). Bite evidence: the Phase 1 fixture
still fails all three adapted validators (25 / 22 / 17 problems), 9 QA mutants + the third-placeholder
boundary + the empty-does-not-exist mutant each fire, and the new F07 suite's 5 README mutants each
fail 1-2 arms. **Notes ruled:** **N-01** AC-F07-7's predicted `tests/phase-02` denominator (**264**)
is **265** as measured — the criterion's substance ("zero `not ok`") is met, the card is corrected in
its Amendment Log, no defect; **N-02** `D-04-F06-1` (`B-04-19`) **reproduced 3 of 6** isolated runs —
pre-existing QA-owned F01 arm, byte-unchanged by F07, **stays backlogged and is DEFERRED to the phase
regression policy** (phase-04 runner isolated, red reported in both forms, QA-only load-headroom fix
authorized there if it recurs, real assertion + bite control kept, no `skip`/`todo`/retry); **N-03**
the dev's Known Gaps reproduced exactly and the developer correctly stopped instead of editing
`tests/**`; **N-04** the word/digit count wording accepted (the guard pins the **derived** number
either way; the third-placeholder boundary is proved); **N-05** `templates/` is **two** layout lines —
inside the authorized scope, positively pinned as exactly two lines, card clarified (no AC change).
**F11 adaptation confirmed in writing (§6):** authorized, QA-only, scoping-only and **stricter** —
derived inventory, exact remaining-line `deepEqual`, four real lines + exactly two `templates/` lines,
derived range, required missing list, non-empty does-not-exist block, Phase 1 bullets verbatim, five
validators + seven helpers unchanged, 12 negative controls kept (9 byte-identical; NC-5/NC-7/NC-12
re-pointed only where the anchor literal is the stale claim the refresh legitimately removes, each
re-pinning the new positive fact), fixture and `tests/f07/**` byte-identical, **DR-55 (1)-(5)**
satisfied. **`B-03-01` CLOSED** (the README refresh landed; both suites green with zero `not ok`).
**`B-04-21` — F07 commit + fresh-clone re-check, AUTHORIZED:** `phase-04: README Phase 4 refresh
[F07]`, **explicit paths only, never `git add -A`** (`README.md`, the adapted
`tests/phase-02/f11-readme-phase2-refresh/f11-readme-phase2.test.mjs`, the new
`tests/phase-04/f07-readme-phase4-refresh/f07-readme-phase4.test.ts`, the F07 reports, the PM doc
updates; `apps/web/.vite/`, `.openidea/` and the pre-existing `.commandcode/taste/taste.md`
modification stay out); that **one clone closes `B-04-01`, `B-04-02` (clone half), `B-04-03`,
`B-04-04` (clone half), `B-04-07`, `B-04-10`, `B-04-17`, `B-04-18` and `B-04-21`**, with the **F07-era**
numbers superseding the F06-era ones (planner `src` **17**, surface **9**, `pnpm test` **64 / 1951**,
planner **9 / 466**, `tests/f01` **78/78**, Phase 01 **514/514** sequential, `tests/phase-02`
**265/265**, isolated phase-04 runner **48 / 1100** ×3). **All seven Phase 04 features are ACCEPT**
(F01, F02, F05, F06, F07 at loop 0; F03 and F04 at loop 1, both closed) — **Phase 04 is not complete
yet:** the F07 commit, QA's full phase regression (Phase 01-04, phase-04 runner isolated) and the PM
`phase-report.md` / `phase-gate.md` are outstanding. Nothing merged, no tag, **no `OWNER_APPROVED.md`**
for Phase 04 (`m1-ready` only after Phase 11 owner approval), no code/test/config/git write by PM, no
escalation open.

**DR-64 — Phase 4 phase gate: complete, `awaiting_owner`** (2026-12-21). Gate
`docs/reports/phase-04/phase-gate.md`; report `docs/reports/phase-04/phase-report.md`; state
`docs/reports/phase-04/state.md` → `awaiting_owner`. **Feature gates 7/7 ACCEPT** (F01, F02, F05, F06,
F07 at rework loop 0; **F03 and F04 at rework loop 1**, both rounds closed) with **0 blocker / 0 major
/ 0 minor open** — nothing waived, nothing backlogged in place of a fix, and no acceptance criterion,
tolerance, threshold, guardrail or test weakened anywhere in the phase. **QA Phase 04 full regression
PASS, 0 defects**, clean clone at `e0862d4bfb42b5a3acda3735f6d096601bd38c46` on branch
`phase-04-planner` (seven Phase 04 commits `c8931d9 … e0862d4`, 123 files, `+38 749/−77`): clone
`git status --porcelain` 0 lines before and after every command; `pnpm install --frozen-lockfile` 0;
`pnpm lint` 0; `pnpm format:check` 0; `pnpm typecheck` **8** `Done`; `pnpm test` **64 files / 1951
tests** ×4 `NODE_ENV` (planner **9 / 466**); `pnpm build` = pinned baseline; `pnpm test:e2e` 0;
`wrangler deploy --dry-run` 0 (**no deploy, no secret command**); Phase 01 suites **514/514**
sequential (f01 **78/78** exact flat **17**-file planner `src` / **9**-name surface, f02 38, f03 76,
f04 **121**, f05 **89**, f06 56, f07 **56**), Phase 02 `node --test` **265/265** zero `not ok` +
isolated Vitest **47 / 2371**, Phase 03 `node --test` **71 suites / 207 tests** zero `not ok` +
isolated Vitest **44 / 742**, **isolated Phase 04 runner 48 files / 1100 tests in 3 of 3 runs**, plus
**43 independent spec-derived probe assertions ×3**, stable across `NODE_ENV` × `TZ` — owner plan **30
weeks** (recovery **4/8/12/16/20/24**, taper long runs **14 / 10 / 6** km, `plannedKm` **18 / 14 /
10**), owner `{plan, warnings}` byte-identical to the 75 222 B snapshot, `rebaselinePlan` freezing the
past (10 past weeks byte-identical and absent from `changedWeeks`). **Regression notes N-R-01 … N-R-10
ruled, none a defect:** **N-R-01** both load-sensitive QA-owned F01 arms (`D-04-F06-1` / `B-04-19`,
`D-04-F03-2` / `B-04-08`) **did not reproduce** (1100/1100 ×3 isolated; standalone `f01` 57/57), so the
QA-only load-headroom fix — authorized **only if** an arm reproduces under DR-57 D / DR-62 — **was not
applied**: the timeouts, assertions and bite controls are byte-unchanged, no `skip`, no retry, nothing
serialized; **N-R-02** `B-04-04` measured **57/57** where its closure asked 56/56 (QA's own DR-55
additions) — met and exceeded, recorded as measured; **N-R-03** `rebaselinePlan` re-paces every future
week from `trainingPaces(newVdot)` with **no reconstructed goal blend** (DR-50 A9), so rebaselining to
a *faster* VDOT can make late-plan **easy** paces numerically slower where the original plan had
blended toward the goal (measured taper-week `easy_slow` 475 → **498** s/km at `newVdot 32`) — the
recorded contract, **not a defect**, flagged for **owner review** in `OA-07` (and the same surface
`B-03-11` / `B-04-20` already flag for Phase 8/9); **N-R-04** at `newVdot 32` `changedWeeks` lists
**29** of 30 because week 16's blended `easy_slow` coincides exactly with `trainingPaces(32).easySlow`
(the week is still re-paced; at `newVdot 40` all 30 are listed) — a value coincidence, not a
frozen-week defect in AC-F06-6; **N-R-05** the delivery-shape observations stand exactly as recorded
(`B-04-14` … `B-04-20`); **N-R-06** only the expected non-fatal pnpm notice and 8 `Done` lines
(`Scope: 8 of 9` — the root package has no `typecheck` script by contract, `B-01-01`); **N-R-07** the
Phase 02 property suites did not time out with the runner isolated (`B-02-22`); **N-R-08**
`pnpm test:e2e` remains the honest Phase 9 placeholder and no 375 px / offline check applies (no UI in
Phase 4); **N-R-09** `?? .openidea/` and the modified `.commandcode/taste/taste.md` are pre-existing,
in **no** Phase 04 commit and absent from the clone; **N-R-10** the probe fingerprints are recorded for
future diffs (`inputHash` of the owner plan `fnv1a32:3fa935e1`). **Backlog: CLOSED on the single clone
at `e0862d4` — `B-04-01`, `B-04-02`, `B-04-03`, `B-04-04`, `B-04-07`, `B-04-10`, `B-04-17`, `B-04-18`,
`B-04-21`** (each a commit + fresh-clone re-check that matched every expected number); `B-03-01` was
closed at the F07 gate. **Open, non-blocking:** `B-04-05`, `B-04-06`, `B-04-08`, `B-04-09` (Phase 8
R01), `B-04-11`, `B-04-12`, `B-04-13`, `B-04-14`, `B-04-15`, `B-04-16`, `B-04-19`, `B-04-20` plus the
carried Phase 01/02/03 items; **discharged, not defects:** `B-02-10`, `B-03-11` (F04), and
`B-02-08`'s Phase 4 half stays CLOSED (its Phase 8 half belongs to the Phase 8 rule-engine /
diff-undo UI card). **Owner gate REQUIRED**; **`OA-07`** opened in `docs/reports/owner-actions.md`
§"Phase 04 owner review" for the recorded Phase 4 defaults (DR-49 / DR-50 incl. the `N-R-03`
rebaseline pace behaviour / DR-51 / DR-52-63) and **`B-03-01`**. **`state.md` is `awaiting_owner` and
the workflow stops here.** No `OWNER_APPROVED.md` exists (PM never creates it), nothing is merged into
`integration`, **no milestone tag** (`m1-ready` is only eligible after the Phase 11 owner approval), no
deploy or secret command was run, and no code, test, config or git action was taken by PM. No
escalation open; not blocked.

## DR-65: Phase 5 dependencies — `dexie` (runtime) and `fake-indexeddb` (dev) in `packages/storage`; no `@coach/shared` link, no `zod`

Raised at **Phase 05 planning**. `packages/storage` has been dependency-free since `DR-16`; the build
plan's Phase 4 prompt names Dexie explicitly and the tests it requires need `fake-indexeddb`.

1. **`dexie` is approved as a runtime dependency** of `packages/storage` — the 4.x line only
   (specifier and resolved version stated in the F01 dev report; one resolved copy in
   `pnpm-lock.yaml`). No `dexie-react-hooks`, no other `dexie-*` sub-package, no direct
   `indexedDB` wrapper library.
2. **`fake-indexeddb` is approved as a dev dependency** of `packages/storage` — 6.x line, `devDependencies`
   only, imported by `src/**/*.test.ts` and never by a production module (QA source scan).
3. **No `@coach/shared` workspace link.** The review tables and FileExport only need the envelope
   (`SyncableRecord`) and the collection names, both already local; `DR-16`'s structural typing continues
   to hold, so review records are typed by callers (which own the zod schemas) and stored
   envelope-generically. This avoids pulling `zod` into `packages/storage` transitively and a second
   round of dependency-guard churn.
4. **No `zod` in `packages/storage`** (see `DR-68` / **E-05-01** for the external-file-validation
   tension). No other dependency, no root/`apps/web` manifest change in this phase.
5. **`packages/storage/tsconfig.json` gains exactly `"lib": ["ES2022", "DOM"]`** (needed for
   `IDBFactory`/Dexie types); every other line byte-identical.
6. **Guard impact (pre-authorized QA-only, scoping-only, `DR-69`):** `tests/f01/workspace-contract.test.mjs`
   (exact flat `src` set, positive import allowlist, manifest dependency arm, barrel modules, tsconfig
   arm), `tests/f01/lib.mjs` (only if the DR-06 helper needs the entries),
   `tests/f04/dependency-contract.test.mjs` (`packages/storage` importer becomes exactly
   `{ dexie, fake-indexeddb }`; the other four `packages/*` importers stay `{}`) and
   `tests/phase-02/f10-storage-adapter-and-merge/**` (dependency-free arms retired by positive
   pinning). Nothing is deleted, skipped or loosened; bite controls stay.

## DR-66: F01 contract defaults where the build plan is silent (`LocalAdapter`, nine base collections)

The build plan names the collections, Dexie, CRUD, a date-range query and changes, but not the
semantics. Recorded as PM defaults for F01 (and reused unchanged by F02/F03):

- **Identity/schema.** Database name `'coach-app'` (`STORAGE_DB_NAME`), `STORAGE_SCHEMA_VERSION = 1`,
  one store per collection with index string exactly `'id, updatedAt, deletedAt'` (`id` primary key —
  the other two are indexes for the range/visibility filters, not new fields). No compound index, no
  extra table (no `meta`/`kv` table is invented).
- **`read`.** Returns the record **including a tombstone** (tombstones are sync data); `null` only when
  the id is absent; the no-id overload returns every row of the collection (tombstones included)
  `id`-sorted. An unknown collection name is a programming error → fail-closed `RangeError` naming
  `collection`, never an empty result.
- **`write`.** Upsert by `id`; envelope validation (`id` non-empty, `schemaVersion` integer ≥ 1,
  `createdAt`/`updatedAt` calendar-valid instants, `deletedAt` `null`|instant) before the write with
  `RangeError` naming the field path and **never** the value (the `B-03-06` style). Extra own fields are
  preserved verbatim so review payloads round-trip.
- **`delete`.** Soft delete only: `deletedAt` **and** `updatedAt` set to the same injected `now()`
  instant (a tombstone must win last-write-wins in `mergeRecords`). Missing id and repeat delete are
  no-ops with no event; no hard delete is exposed.
- **`list`.** Filters `ids` (set), `updatedSince` (**inclusive**, compared as instants), `includeDeleted`
  (default **false**), `limit` (integer `0..10_000`) and `offset` (integer ≥ 0); order `id` code-unit
  ascending, then `offset`, then `limit` (deterministic, matches `mergeRecords`' sort). Invalid field or
  unknown key → `RangeError` naming `query.<field>`/`query.<key>`.
- **`onChange`.** One event `{ collection, id, type }` per committed write (`'write'`) or applied soft
  delete (`'delete'`), after the commit, in commit order; unsubscribe idempotent and terminal; a
  throwing listener cannot fail the operation, suppress other listeners, or print record data (no
  `console` anywhere in `packages/storage/src`).
- **`export`/`import` in F01.** Explicitly unsupported: both throw `STORAGE_FILE_EXPORT_PENDING` rather
  than returning a partial blob; F03 replaces them and updates those pins in the same feature.
- **Time.** `now` is injected (`LocalAdapterOptions.now`), so timestamps are exact in tests and no
  `Date.now()` appears in `src`; QA pins the source scan.
- **`close()` / `deleteDatabase()`.** Not part of `StorageAdapter`; delivered as lifecycle helpers so
  tests and the F03 empty-database round-trip can tear down and recreate cleanly.

## DR-67: F02 defaults — five review tables, v1→v2 registry, persist helper and banner

- **Collections.** The five review names are appended **after** the nine existing entries in this order:
  `runReviews`, `strengthReviews`, `followUps`, `weeklyReviews`, `drafts`; `DR-16`'s nine-entry order is
  untouched, and a new frozen `REVIEW_COLLECTION_NAMES` names the five. `ExportBlob.collections`
  therefore widens to fourteen keys with no shape change.
- **Schema/registry.** `STORAGE_SCHEMA_VERSION` **1 → 2**; `STORAGE_STORES_BY_VERSION[2]` = all fourteen
  stores with the same index string; the `2` migration function is a **data no-op** (the tables are
  created by the version declaration) but is registered and exercised through
  `applySchema`'s `.upgrade(...)` chain so a real future data migration has a tested seam. A registered
  version above `STORAGE_SCHEMA_VERSION`, or a version in range without a store map, throws `RangeError`
  naming the version. The v1→v2 test must open a genuine version-1 database with rows in all nine
  collections (tombstones included) and prove byte-identical preservation and empty new tables.
- **Persist helper.** `requestPersistentStorage(manager?)` maps `persist()` `true` → `'granted'`,
  `false`/`undefined` → `'denied'`, and any absence/throw/rejection → `'unavailable'`; it never throws,
  never logs, reads no data, and the app requests persistence **at most once per mount**.
- **Banner.** Exactly one `role="status"` region, only when the result is `'denied'`, with the fixed
  text `Storage permission was denied. Your data stays on this device, but the browser may clear it.`;
  nothing for `'granted'`/`'unavailable'`. No new route, nav entry, button, form field, network call or
  console output; every existing Settings element, label, test id and tap target stays byte-identical,
  and the region is invisible under jsdom (no `navigator.storage`) so the Phase-01 page guards stay
  green. `navigator.storage` lives **only** in `apps/web/src/storage/persist.ts`.

## DR-68: F03 FileExport format and import semantics; escalation **E-05-01** (validation mechanism)

- **Blob.** `schemaVersion = STORAGE_SCHEMA_VERSION` (2), `exportedAt = now()`, `checksum`, and
  `collections` with **all fourteen** keys (empty arrays included), records verbatim (tombstones and
  extra fields kept) sorted by `id`.
- **Checksum.** `'sha256:' + 64 lowercase hex` over the UTF-8 SHA-256 of
  `JSON.stringify({ schemaVersion, collections })` with **object keys sorted recursively**, arrays in
  stored order, no whitespace; `exportedAt` and `checksum` excluded. Permutation-invariant, platform-
  independent, and changed by any data change — this is what makes round-trip equality meaningful.
- **Import counters.** no row → `added`; existing row + later incoming `updatedAt` → `deleted` when the
  incoming record is a tombstone, else `updated`; earlier/equal → `skipped`; the four counters sum to
  the record count. Dry-run returns the same counters with no write and no event.
- **Validation (fail-closed, before any write).** Non-object input; `schemaVersion` missing/non-integer
  `< 1`/`> STORAGE_SCHEMA_VERSION` (no forward migration); `checksum` missing, malformed or mismatched;
  `exportedAt` not an instant; `collections` missing/extra key, non-array value; non-object record;
  envelope violation; duplicate `id` in one collection. `ImportValidationError` carries
  `issues` = **field paths only**, never values or record data.
- **Atomicity.** One Dexie transaction; a write-phase failure rolls the whole import back, re-throws, and
  leaves existing data byte-identical (export equality) with no events. A corrupt or mismatched file
  therefore never mutates data; the only intentional corruption is a fixture copy outside the repo/DB.
- **Rounding-out.** `export` → `deleteDatabase()` → `import` → `export` gives the same checksum and
  deep-equal collections (fourteen collections, tombstones, review payloads).
- **Escalation E-05-01 (recorded default, owner may override at the phase review).**
  `AGENTS.md` requires zod for external file input; `DR-65` keeps `packages/storage` free of `zod` and
  of the `@coach/shared` link. Options: **(A)** add `zod ^4.6.7` to `packages/storage` and express the
  import schema with it; **(B)** hand-written fail-closed structural guards inside
  `packages/storage/src/file-export.ts`, with per-record payload validation delegated to the caller
  (which owns the shared zod schemas — the `DR-16` `mergeRecords` precedent). **Recommended and
  recorded default: (B)**, because it keeps the phase's dependency decision as instructed, keeps the
  data layer testable without a schema dependency, and provably satisfies every F03 acceptance criterion
  (which are mechanism-neutral). Behavioural contract is identical under (A): validate → dry-run →
  all-or-nothing → reject corrupt/mismatched files with **no** data change. An override to (A) changes
  internals only and no acceptance criterion, tolerance or test.

## DR-69: Phase 5 test layout, pre-authorized QA-only pin extensions, and standing gate rules

- **A. Layout.** Phase 5 QA suites live under `tests/phase-05/fNN-<slug>/**` with a QA-owned
  `tests/phase-05/vitest.config.ts` (`root: tests/phase-05`, `include: ['f*/**/*.test.ts']`,
  `env: { NODE_ENV: 'test' }`), run **isolated** (`DR-35 C`); QA imports `packages/storage/src/**` by
  relative path and may import `packages/shared/src/**` for synthetic review payload shapes. The root
  `vitest.config.ts`, the root scripts and the 11-script inventory stay untouched; no `@coach/*`
  dependency is added to the root. `node --test` guards are allowed for structural scans (zero `not ok`
  lines reported, `DR-33 C`).
- **B. Pre-authorized QA-only pin extensions (additive, exact, stricter; QA never waits for PM).**
  Every item is subject to the `DR-55` (1)-(5) conditions — exact sets/arrays (never `>=`, never
  filesystem-derived), nothing deleted/skipped/loosened, new symbols positively pinned, bite controls
  kept, per-assertion before → after diffs reported in the QA test report and reviewed at the gate.
  `packages/storage/src` exact flat set **8 → 14** (F01) → **14** (F02) → **16** (F03); runtime
  surface **3 → 11 → 12 → 16** (predicted, reported as measured; the per-card enumerations govern the
  names). Named files: `tests/f01/workspace-contract.test.mjs`, `tests/f01/lib.mjs` (only if needed),
  `tests/f04/dependency-contract.test.mjs`, `tests/phase-02/f10-storage-adapter-and-merge/**`
  (`COLLECTION_ORDER` 9 → 14 at F02), `tests/f03/**` + `tests/f06/**` (Settings-page pins only,
  F02), `apps/web/src/source-scan.test.ts` (`DR-10` form for `navigator.storage`, F02),
  `tests/phase-02/f11-readme-phase2-refresh/**` + `tests/f07/**` (only if F03 edits `README.md`).
- **C. Standing gate rules carried forward.** `pnpm lint` 0; `pnpm format:check` 0; `pnpm typecheck`
  **8** `Done`; `pnpm test` under `NODE_ENV` unset, `development`, `test` **and** `production`;
  `pnpm build` = pinned baseline; `pnpm test:e2e` 0; every `node --test` claim reports **zero `not ok`**
  lines; the Phase-02 and Phase-04 vitest runners run isolated; build-bearing earlier suites run
  sequentially (`--test-concurrency=1`); numbers recorded **as measured**, never predicted; no `any`
  unless commented; fail-closed `RangeError` naming the argument/field; no clamp invented.
- **D. Commit / clone procedure.** Features commit only after an ACCEPT gate, **explicit paths only,
  never `git add -A`** (`apps/web/.vite/`, `.openidea/` and any pre-existing
  `.commandcode/taste/taste.md` modification stay out); one **fresh `git clone`** re-check at the phase
  end closes every outstanding commit item in one pass, and `pnpm-lock.yaml` joins the F01 commit only.
- **E. Rework policy.** Max 3 loops per feature (`WORKFLOW` §2d); a QA defect against **pre-existing**
  QA-owned infrastructure is fixed QA-only under the `DR-54`/`DR-55` precedent rather than consuming a
  loop, and no QA suite may be red at the phase gate (`B-01-06` precedent).

## DR-70: F01 gate — ACCEPT at rework loop 0; `D-05-F01-01` backlogged to F03; commit authorized

Raised at **Phase 05 F01 gate** (`docs/reports/phase-05/features/F01-dexie-local-adapter-gate.md`).
QA verdict **PASS WITH NOTES**, **0 blocker / 0 major / 1 minor**; **AC-F01-1 … AC-F01-15 all PASS**
(QA suite **9 files / 169 tests**, source scan **35/35**, `tests/f01` **78/78**, `tests/f04`
**122/122**, phase-02 node **35/35** + isolated vitest **47 / 2372 ×3**, `packages/storage`
**113/113**, root `pnpm test` **67 / 2013**, typecheck **8 × Done**, lint/format 0, build = pinned
baseline, e2e 0, clean-copy guard **13/13**).

1. **ACCEPT at rework loop 0** — nothing waived, nothing lowered, no rework round consumed.
2. **`D-05-F01-01` (minor, dev-owned vacuous `@ts-expect-error` at
   `packages/storage/src/index.test.ts:95`) is BACKLOGGED as `B-05-01`, not fixed now and not a
   rework.** Rationale: (a) production behaviour is correct and the AC-F01-1 contract is proven
   independently (complete `implements StorageAdapter` class → 0 diagnostics; same class minus
   `write` → `TS2420`/`TS2741`); (b) `WORKFLOW` §2d sends minors to the backlog; (c) fixing it needs
   a QA round to re-pin the `DR-69 B` "exactly one directive, at that statement" scan arm — poor
   value inside the 4 h phase budget; (d) **F03 already owns that file** (REQ-F01-8 removes the two
   placeholder members and updates the F01 pins), so the fix rides an authorized edit. Binding
   closure: the guarded literal must be non-assignable **only** because `write` is missing (bite
   proof: restoring `write` → `tsc` exit 0), and the scan pin is updated with a before → after diff.
3. **The five `DR-69 B` / `DR-69 E` QA-only guard adaptations are confirmed in writing** as
   pre-authorized, additive and stricter (flat `src` set **8 → 14**, positive `dexie`/
   `fake-indexeddb` allowlist, manifest/barrel/tsconfig/lockfile arms, `tests/f04` importer =
   `{dexie, fake-indexeddb}`, the phase-02 `f10` dependency-free arms retired by positive pinning,
   the dynamic-import arm narrowed to real `import(`, runtime surface **3 → 11** by identity, and
   QA's own five over-broad scan arms tightened) — per-assertion diffs reported, `FORBIDDEN` lists
   byte-identical, bite controls kept, nothing deleted or skipped.
4. **Commit authorized** (`DR-69 D`): `phase-05: Dexie schema and local adapter over the nine base
   collections [F01]`, **explicit paths only, never `git add -A`**, `pnpm-lock.yaml` in this commit
   only; the QA fresh-clone re-check is folded into the single phase-end clone.
5. **Opened non-blocking:** **`B-05-02`** root `pnpm test` measured in only 2 of the 4 `DR-69 C`
   `NODE_ENV` values at F01 (`development`/`test` **unmeasured, not waived** — due at F02 QA and
   mandatory at the phase regression); **`B-05-03`** phase-02 runner 5 s default timeout under heavy
   parallel load (isolated 2372/2372 ×3, reds reported in both forms, `DR-35 C` isolated rule
   stays); **`B-05-04`** the `db.backendDB()` + raw `getAll()` read path (Dexie `IDBKeyRange`
   limitation — accepted, watch item for F02/F03).
6. **Next: F02** (five review tables + v1→v2 registry + persist helper + Settings banner). Phase 05
   stays `in_progress`, rework loop 0, not blocked; no owner approval implied.

## DR-71: F02 gate — ACCEPT at rework loop 0; `D-05-F02-01` backlogged to Phase 09; build baseline re-pinned

Raised at **Phase 05 F02 gate** (`docs/reports/phase-05/features/F02-review-tables-migrations-persist-gate.md`).
QA verdict **PASS WITH NOTES**, **0 blocker / 0 major / 1 minor**; **AC-F02-1 … AC-F02-12 all PASS**
(QA phase-05 runner **19 files / 399** tests, f02-only **10 / 230**; `f02-source-scan` **47/47** ×2;
`f02-persist-banner` **24/24**, zero `not ok`; `packages/storage` **138/138**; root `pnpm test`
**68 files / 2063 tests** ×4 `NODE_ENV`; `tests/f01` **58/58**; phase-02 node **268/268** + isolated
vitest **47 / 2372**; typecheck **8** `Done`; lint/format 0; e2e 0).

1. **ACCEPT at rework loop 0** — nothing waived, nothing lowered, no rework round consumed. The one
   irreversible risk (v1→v2 data preservation) is proven against a **genuine** raw-Dexie version-1
   database with rows and tombstones in all nine collections, byte-identical after reopen, upgrade
   exactly once, second open a no-op, fresh DB directly at v2.
2. **`D-05-F02-01` (minor: dev-StrictMode double `persist()` call) is BACKLOGGED as `B-05-05`,
   owner the Phase 09 Settings UI card** — not fixed now, not a rework, not a commit blocker.
   Rationale: `WORKFLOW` §2d (minors to the backlog); production runs the effect once and the banner
   renders once in both builds; `navigator.storage.persist()` is advisory and idempotent, so there is
   no data/privacy/UX impact; no test pins the call count as a permanent guarantee (so nothing is
   weakened); and F03's Allowed Files exclude `apps/web/src/routes/SettingsPage.tsx` while the Phase 09
   Settings UI card rewrites it. **Closure:** a `useRef` mount guard → exactly one `persist()` call
   under a dev-StrictMode double effect (production one), banner still once with the byte-exact
   `DR-67` text, no new dependency, the `tests/f03`/`tests/f06`/`apps/web` Settings pins unchanged,
   bite proof = dev-StrictMode probe (1 after, 2 before).
3. **`G-05-02-01` (PM card guard-scope omission) — CLOSED on the spot, no backlog item, no rework.**
   QA edited `tests/phase-02/f01-record-envelope-and-ulid/f01-workspace-manifest.test.mjs`, which the
   F02 card's QA-owned line did not name (QA flagged it rather than hiding it). The edit is
   **scoping-only and stricter** under PM file review: `DEPENDENCY_FREE_PACKAGES` = exactly
   `['agent','coach-engine','fitness']`, `packageAllow.storage` = exactly `['dexie','fake-indexeddb']`,
   the empty-importer arm retained for the other three, and a new **exact** `packages/storage`
   lockfile-importer pin (`dexie` ^4.4.7 / `fake-indexeddb` ^6.2.9, `groups` equal). The file joins
   the F02 commit and is now named in the F03 card's QA-owned line. No assertion deleted, skipped or
   loosened; no developer defect (`DR-54`/`DR-55`/`DR-69 E` precedent).
4. **`DR-69 C` build baseline RE-PINNED to the measured F02 value**: `dist/assets/index-ByYKfX4s.js`
   **348.71 kB** │ gzip **108.40 kB**, precache 7 entries / 348.36 KiB (+0.57 kB / +0.22 kB gzip over
   the F01 348.14 / 108.18, all of it the persist helper + banner). No test pins a number; the newest
   measured value becomes the reference for the next feature and the phase regression, and each re-pin
   is recorded in writing here. **Standing rule:** a delivered feature's legitimate size delta is
   reported as measured and re-pinned, never waived by silence.
5. **`B-05-02` CLOSED** (four-`NODE_ENV` matrix measured at F02 QA: 68 files / 2063 tests each).
   **`B-05-01`** (owner F03), **`B-05-03`** (isolated-runner policy), **`B-05-04`** (owner F03; F02
   exercised the seam over all fourteen collections with deep-equal round-trips) unchanged.
6. **QA-owned coverage directive:** F03 QA and the Phase 05 regression run the **whole** `tests/f04`
   suite (expected **122/122**), not only `dependency-contract.test.mjs` (**9**) — a coverage
   completeness correction, not a defect against the developer or QA.
7. **Commit authorized** (`DR-69 D`): `phase-05: review tables, v1→v2 migration registry, persist
   helper [F02]`, **explicit paths only, never `git add -A`**; `pnpm-lock.yaml`,
   `packages/storage/package.json` and `packages/storage/tsconfig.json` stay **out** (F02 declares no
   new dependency); `apps/web/.vite/`, `.openidea/` and the pre-existing
   `.commandcode/taste/taste.md` modification stay out; QA fresh-clone re-check stays folded into the
   single phase-end clone.
8. **Next: F03** (FileExport — export all fourteen collections with `sha256:` checksum, validated
   import with dry-run summary, corrupt/mismatched reject with no data change, export→empty→import
   equality; escalation **E-05-01** / `DR-68` recorded default (B) stands). Phase 05 stays
   `in_progress`, rework loop 0, not blocked; no owner approval implied.

## DR-72: F03 gate — ACCEPT at rework loop 0 (all Phase 05 features accepted); `D-05-F03-01` backlogged, `D-05-F03-02` closed QA-only

Raised at **Phase 05 F03 gate** (`docs/reports/phase-05/features/F03-file-export-import-gate.md`).
QA verdict **PASS WITH NOTES**, **0 blocker / 0 major / 2 minor** (both QA-owned, pre-existing);
**AC-F03-1 … AC-F03-12 all PASS** (phase-05 runner **29 files / 553** ×2, phase-05 `node --test` surface
**148/148** ×2 zero `not ok`, `packages/storage` **8 / 169**, root `pnpm test` **69 files / 2094 tests**,
`tests/f01` 78/78, `tests/f04` whole **122/122**, `tests/f03`/`f06`/`f07` green, phase-02 node
**269/269** + isolated vitest **47 / 2372**, typecheck **8** `Done`, lint/format 0, build = `DR-71`
baseline, e2e 0). `packages/storage/src` exact flat set **16** files, runtime surface **16** names
(measured, identical to the `DR-69 B` prediction).

1. **ACCEPT at rework loop 0** — nothing waived, nothing lowered, no rework round consumed. The
   irreversible risk (a corrupt/checksum-mismatched file must not mutate data) is proven from both
   sides: 52 validation arms and 12 corrupt variants leave `export()` byte-identical, and the injected
   write failure rolls back with the original error re-thrown by identity; `B-05-01` is closed with an
   independent bite proof.
2. **`D-05-F03-01` (minor) → BACKLOG `B-05-06`**, not a rework, not a commit blocker: `tests/f06/
   root-commands.test.mjs` (Phase-04 QA harness, unchanged this phase) failed its `pnpm typecheck` arm
   in **1 of 3** aggregate runs (truncated pnpm log) while standalone it is exit 0 with 8 `Done` in 8 s
   and 2 of 3 aggregate runs were `56/56, # fail 0` — a load flake in a `spawnSync` harness, not F03
   behaviour, `DR-69 E` no-loop class. Binding terms in `B-05-06`.
3. **`D-05-F03-02` (minor) → CLOSED at this gate, no backlog item.** Five stale Phase-05 scan arms
   (four `f01-source-scan`, one `f02-source-scan`) were fixed **QA-only** under `DR-69 E` with
   per-assertion before → after diffs; every retired expectation is replaced by an equal or **stricter**
   pin (exact literal schema version, "exactly one `globalThis.crypto` outside string literals" +
   no other `globalThis.*`, review names owner-split to `types.ts`, exact six-file colocated allowlist,
   exact seven-specifier barrel list, positive `COLLECTION_NAMES` pin + retained bite control);
   measured **36/36** and **49/49** ×2. No production or AC impact.
4. **QA-owned repairs and `DR-69 B` re-pins confirmed in writing** as scoping-only, additive and
   stricter (two F03-suite fixture bugs — the atomicity arm now asserts full-row identity, the
   "no whitespace" arm now tests structural whitespace only plus a `JSON.stringify(JSON.parse(x)) === x`
   round-trip; `tests/f01`/`tests/phase-02/f10`/`tests/phase-05/f01`/`f02` surface 12 → 16 and
   `src` 14 → 16 pins; `tests/phase-02/f11` forbidden-claim inversion with the injected false claim
   unchanged; `tests/f07` byte-identical). **`DR-70` item 3 honoured:** the blanket `[/\bcrypto\b/]`
   `FORBIDDEN` entry is replaced by a **stricter** dedicated arm (single sanctioned `crypto.subtle` in
   `file-export.ts` positively pinned, every other crypto access and every other module forbidden,
   `node:crypto`/`createHash` still banned); all other entries byte-identical.
5. **`REQ-F03-10` ruled: "at most one bullet in the what-exists section" = one bullet per block.**
   Two README claims were false (one in "Exists now", one in "Does not exist yet"); AC-F03-12 cannot be
   satisfied without both edits, so the two-bullet edit is **AC-mandated, not scope creep**: no third
   change, `f03-readme` 10/10, `f11` 19/19, `f07` 56/56.
6. **Measured numbers re-pinned** (`DR-69 C` "as measured"): `f01-source-scan` **36**, `f02-source-scan`
   **49**, phase-05 `node --test` surface **148/148**, phase-05 vitest runner **29 / 553**, root
   `pnpm test` **69 / 2094**, `packages/storage` **169**. Build stays at the `DR-71` baseline
   (348.71 kB │ gzip 108.40 kB, precache 7 / 348.36 KiB) — F03 adds no bundle weight (storage package is
   not bundled by `apps/web`).
7. **Closed / unchanged:** **`B-05-01` CLOSED** (owner F03); **`B-05-02`** stays closed; **`B-05-03`**
   (isolated phase-02 runner), **`B-05-04`** (`backendDB()`/`getAll()` seam, now exercised on the export
   path over all fourteen collections — no owner action left in Phase 05), **`B-05-05`** (Phase 09) stay
   open non-blocking. **E-05-01** (`DR-68`) recorded default (B) stands; owner may override at the phase
   review.
8. **All three Phase 05 features are now ACCEPT** (F01, F02, F03 — each at rework loop 0). Commit
   authorized (`DR-69 D`): `phase-05: file export and validated import [F03]`, **explicit paths only,
   never `git add -A`**; then QA's full Phase 05 regression + the **single** phase-end fresh `git clone`
   (`B-05-07` carries the expected numbers), then PM writes `phase-report.md` + `phase-gate.md` and the
   orchestrator sets `state.md` to `awaiting_owner`. Phase 05 stays `in_progress`; **no owner approval
   implied**.

## DR-73: Phase 05 phase gate — complete, `awaiting_owner` (time overrun recorded)

Raised at **Phase 05 phase gate** (`docs/reports/phase-05/phase-gate.md`; report
`docs/reports/phase-05/phase-report.md`; state `docs/reports/phase-05/state.md` → **`awaiting_owner`**).

1. **Feature gates 3/3 ACCEPT** — F01 (`DR-70`), F02 (`DR-71`), F03 (`DR-72`), **every one at rework
   loop 0/3**; **0 blocker / 0 major**; three minors, none blocking: `B-05-01` (closed at F03 with an
   independent bite proof), `B-05-05` (**owner Phase 09 Settings UI**), `B-05-06` (QA-owned aggregate
   flake, not reproduced at this regression); `D-05-F03-02` was fixed QA-only at the F03 gate. Nothing
   waived, nothing lowered, no acceptance criterion, tolerance, threshold, guardrail or test weakened.
2. **QA Phase 05 full regression: PASS WITH NOTES, 0 product defects**, fresh clone **outside** the
   repository at `a959b4c8a0db3145455f4c31a8277da9336538e2` on branch `phase-05-local-database` (three
   commits `3f1a117` F01 · `cdef174` F02 · `a959b4c` F03; range **92 files, `+19 300/−148`**): clone
   `git status --porcelain` **0 lines** before and after every command; commit leak check 0; install 0
   (`Done in 536ms`); lint 0; format 0; `pnpm typecheck` **8** `Done`; `pnpm test` **69 files / 2094
   tests** in all four `NODE_ENV` values; `pnpm build` = **`DR-71` baseline unchanged** (`index-ByYKfX4s.js`
   348.71 kB │ gzip 108.40 kB, precache 7 / 348.36 KiB); `pnpm test:e2e` 0; `wrangler deploy --dry-run` 0
   (**no deploy, no secret command**); `tests/f01`…`f07` **515/515** sequential zero `not ok` (`tests/f04`
   **whole 122/122**, gate directive honoured); phase-02 `node --test` **269/269** + isolated Vitest
   **47 / 2372** (3 of 4 runs); phase-03 `node --test` **207/207** + isolated Vitest **44 / 742**;
   phase-04 isolated runner **48 / 1100** (2 of 3 runs); phase-05 isolated runner **29 / 553** ×3 +
   `node --test` **148/148** ×2; `packages/storage` **8 / 169**; **independent spec-derived probe
   15/15 ×3 runs**; every Phase 5 acceptance criterion PASS and **no defect against the phase's
   production code**.
3. **The two regression minors are QA-owned runner infrastructure, not product defects, and are
   backlogged rather than tuned away:** **`D-05-R-01` → `B-05-08`** (`tests/phase-02` isolated runner
   red in 1 of 4 runs — `2371/2372`; the runner sets no `testTimeout` and its slowest test measures
   **3 444 ms** against the 5 s default; the `B-05-03` class, QA-only headroom fix in a later card) and
   **`D-05-R-02` → `B-05-09`** (`tests/phase-04` isolated runner red in 1 of 3 runs — `1098/1100`; the
   `tsc` arm and the 500-case grid arm both pass standalone 17/17 and 8/8 → load flake). Nothing was
   retried until green, no timeout raised, no assertion changed, no test skipped; a red that reproduces
   standalone or twice in a row becomes a real defect (stop and report).
4. **Backlog:** **`B-05-07` CLOSED** (F03 commit + the single phase-end fresh clone discharged every
   commit/clone item in one pass, every expected number met); `B-05-01`/`B-05-02` stay closed and were
   re-verified in the clone. **Open, non-blocking:** `B-05-03` (Phase-02 runner timeout; now has a
   recorded regression occurrence), `B-05-04` (`backendDB()` + raw `getAll()` seam — exercised on read,
   list and export over all fourteen collections; **watch item only**), `B-05-05` (**Phase 09**),
   `B-05-06` (not reproduced), `B-05-08`, `B-05-09` (QA infra). Carried Phase 01-04 items unchanged; no
   earlier item reopens.
5. **Owner gate REQUIRED; `OA-08` opened** (`docs/reports/owner-actions.md` §"Phase 05 owner review") —
   confirm or override **DR-65 … DR-73**, incl. escalation **`E-05-01`/`DR-68`** (hand-written
   fail-closed import validation instead of adding `zod` to `packages/storage`; recommended and
   recorded default **B**, mechanism-neutral for every behavioural AC), plus acknowledgement of
   `B-05-05` (Phase 09) and the **time overrun**. Recommended default: **accept as recorded**.
6. **Time: the 4 h active-time target was EXCEEDED and is recorded, not hidden.** Against the Phase 04
   approval's 4-hour target, the measured span is `2026-12-21T19:15:45+07:00` (phase start) →
   `2026-12-22T10:22:49+07:00` (F03 ACCEPT) = **15 h 07 min wall clock**
   (`docs/reports/phase-05/time-log.md`). The log carries **no per-checkpoint active minutes**, so a
   more precise active figure is not available and none is invented; **standing rule for Phase 06
   onward: the time log records active minutes per checkpoint**, because a timestamp-only log cannot
   separate active work from idle gaps and makes the cap unenforceable. No acceptance criterion, test,
   gate step or regression command was skipped or weakened because of the overrun.
7. **`state.md` is `awaiting_owner` and the workflow stops here.** No `OWNER_APPROVED.md` exists (PM
   never creates it), nothing is merged into `integration` or `main`, **no milestone tag** (`m1-ready`
   is only eligible after the Phase 11 owner approval), no deploy or secret command was run, and PM made
   no code, test, config or git change. No escalation open; not blocked.

## DR-74: Phase 6 dependencies — `fit-file-parser` + `fast-xml-parser` in `apps/web`, the two workspace links, and the worker/test setup

Raised at **Phase 06 planning** (AGENTS.md: "no new dependency without PM record in
`docs/reports/decisions.md`"). The build-plan Phase 7 prompt names `fit-file-parser` for FIT and "a small
XML parser" for GPX/TCX; the import must be client-side and off the main thread.

**A. Dependencies (approved, MIT/free, no account, no paid service, no new tool).**
1. **`fit-file-parser`** — a **runtime** dependency of `apps/web`, FIT only, 3.x line (specifier and
   resolved version stated in the F01 dev report; **one** resolved copy in `pnpm-lock.yaml`). Imported by
   `apps/web/src/import/parse/fit.ts` only.
2. **`fast-xml-parser`** — a **runtime** dependency of `apps/web`, GPX/TCX only, current major line
   (specifier/resolved version in the F01 dev report; one copy). Imported by
   `apps/web/src/import/parse/{gpx,tcx}.ts` only. Chosen over a hand-written reader because it is small,
   dependency-free, worker-safe and auditable, and over a DOM parser because `DOMParser` does not exist
   in a Web Worker. Entity safety is enforced by the phase, not the library: any `<!DOCTYPE`/`<!ENTITY`
   is refused before parse and `htmlEntities` is off, so no external or custom entity is ever expanded.
3. **`@coach/shared` and `@coach/storage` are added to `apps/web` as `workspace:*` links** (internal, not
   external dependencies). The app needs the shared `Activity`/`ActivityLap`/`Plan` types and schema and
   the Phase 5 `LocalAdapter`; duplicating either would fork the contract. No other package manifest
   changes: `packages/shared`, `packages/fitness` and `packages/planner` are untouched.
4. **`packages/storage/package.json` gains one additive key only** — `"exports": { ".": "./src/index.ts" }`
   — because it has no entry-point field today and `apps/web` cannot resolve it under
   `moduleResolution: Bundler` (the DR-49 B precedent). Nothing else in that manifest changes; its `dexie`
   / `fake-indexeddb` set and its `src` file set stay exactly as Phase 5 left them.
5. **No other dependency**: no `zod` addition (apps/web already declares `zod ^4.6.7`), no
   `fake-indexeddb` in `apps/web` (DR-74 §C), no date/hash/crypto library, no `dexie-react-hooks`, no
   TanStack Query, no Playwright, no XML/CSV helper beyond the two libraries above, nothing added to the
   root manifest or scripts.
6. `pnpm install` runs **once in F01** and `pnpm-lock.yaml` is committed **with the F01 commit only**
   (DR-69 D). Stop-and-report: if either library fails to install, typecheck or build for a browser/worker
   target (Node-only API, unusable bundle), the developer **stops and reports**; PM then records a
   fallback (hand-written FIT decoder and/or strict-subset XML reader) rather than adding a second
   library.

**B. Worker boundary.** The parse entry points are **pure modules** (`apps/web/src/import/parse/**`, no
DOM, no worker globals, no I/O) so they run unchanged in `node`, in `jsdom` and in a worker.
`apps/web/src/import/parse.worker.ts` is a **thin adapter** (message in → `parseActivityFile` → message
out, every throw converted to a failure reply, no logging, no other logic);
`apps/web/src/import/workerClient.ts` is the **only** `new Worker(` call site and is a **one-shot** client
(terminate in every outcome, 10 s timeout → `ImportError`). This keeps the responsive-UI requirement real
while making every behaviour testable without a real worker.

**C. Test setup — no new test dependency, no Worker/IndexedDB in unit tests.** `apps/web` is a `jsdom`
Vitest project with neither a `Worker` constructor nor IndexedDB. Components therefore receive
`ImportServices` (`store`, `parseFile`, `now`, `timeZone`) through a context, so acceptance tests inject
an in-memory `ActivityStore` fake (implementing `StorageAdapter`, no Dexie) and a fake `ParseFile`; the
worker client is covered with an injected `createWorker` double. The real store
(`createBrowserActivityStore`, `createLocalAdapter`) and the real worker are exercised by the browser
build plus source pins (single `new Worker(` site, single `crypto.subtle` site). Nothing is added to the
root `vitest.config.ts` or to the 11-script root inventory.

**D. Guard impact (pre-authorized QA-only, `DR-76` item 2, exact values in the cards).**
`tests/f01/lib.mjs` `DR06_APP_DEPS.web`, `tests/f01/workspace-contract.test.mjs` (apps/web arm +
`packages/storage` manifest `exports`), `tests/f04/dependency-contract.test.mjs`
(`ALLOWED_RUNTIME`/`REQUIRED_RUNTIME`), `tests/phase-02/f01-…/f01-workspace-manifest.test.mjs` (only if
it pins the storage manifest key set) and the two dev-owned files
`apps/web/src/source-scan.test.ts` / `apps/web/src/routes/pages.test.tsx`. Nothing is deleted, skipped or
loosened; every addition is exact and positive-pinned; bite controls stay; per-assertion before → after is
reported. `FORBIDDEN` lists stay byte-identical — `dexie` remains forbidden as a **declared** `apps/web`
dependency; the sanctioned path is the `@coach/storage` link, whose transitive `dexie` is expected.

## DR-75: Phase 6 contract defaults where the build plan is silent

The build plan fixes the fields, the formats, the 10 MB cap, the 70 %/30 % match bands, the missed rule
and the backfill allowance; it does not fix the following. Each is a **PM default**, behaviour-changing
only where the spec is silent, and each is pinned by a QA acceptance test as the recorded contract (never
as a permanent guarantee):

1. **Storage target.** Activities are stored through the Phase 5 `LocalAdapter` in the `activities`
   collection. Laps stay **embedded** in the activity document (REQ-F04-7); the `laps` collection is not
   written in Phase 6. No schema, collection or schema-version change.
2. **Duplicate similarity.** A duplicate is (a) an equal non-null `fileSha256`, or (b) a start time within
   `±300 s` **and** a distance within `5 %` of the larger distance. Ties resolve to the earliest
   `startTime`, then the lowest `id`. A detected duplicate is **refused with no write** and no override
   exists in Phase 6 (recorded as a backlog observation).
3. **Match bands.** `ratio = sum(matched distanceM) / plannedDistanceM` over integers;
   `>= 0.7` → `done`, `0.3 <= ratio < 0.7` → `partial`, `< 0.3` → **not** `done`/`partial`, so the date
   decides (`missed` in the past, `pending` today/future). Multiple same-day matched activities **sum**.
   Strength sessions are always `pending` (Phase 7 owns strength matching). A `plannedDistanceM === 0`
   run session is `pending` unless an activity is explicitly linked to it, then `done`.
4. **Session status is derived, never stored.** `matchActivities` runs on every read; app open recomputes
   with `today = deriveLocalDate(now(), timeZone)`. No `plans` record is mutated to carry a status.
5. **Backfill.** Any past date is accepted — including dates before the plan's first week and before the
   app existed; there is no lower bound beyond the shared instant grammar. A start time more than **5
   minutes** in the future is rejected with a field error. A backfilled activity matches as soon as a plan
   covers its date, with no migration step.
6. **Timezone.** `localDate` and the form's `datetime-local` field use `settings.timezone` when a settings
   record exists, else the runtime `Intl.DateTimeFormat().resolvedOptions().timeZone`; the conversion is
   the shared `toLocalDate` (explicit IANA zone, process `TZ` irrelevant). An unknown zone is a
   fail-closed `RangeError`.
7. **Split fallback.** Device laps win when present (`1..500` positive-distance laps); otherwise 1 km
   auto-splits are built from cumulative-distance points, including a final partial split `> 0 m`, capped
   at 500 laps; otherwise `laps: []`. `splitSource` records which path produced them.
8. **Cadence unit.** Steps per minute, from `avg_running_cadence` (FIT) or the known `Cadence`/
   `gpxtpx:cad` elements (GPX/TCX); a bike cadence is **never** doubled into a step cadence — absent means
   `null`.
9. **Rounding.** Distance to the nearest integer meter, durations to the nearest integer second, averages
   rounded half-up; FIT `movingTimeS` falls back `total_moving_time → total_timer_time → elapsed`.
10. **Page placement.** The import and manual-entry UI live on the existing `/plan` route: no new route, no
    new nav entry, no new `<a>`, `h1` stays `Plan`. The dev-owned `pages.test.tsx` page pin is re-pinned
    **exactly** (F03 and F04) with before → after in the dev report; other pages stay byte-identical.
11. **Error surface.** Only `ImportError` escapes the parsers, `code` one of
    `too-large | unsupported-format | corrupt | no-records`, message ≤ 200 characters with no file
    content, file name, URL or record value. The same rule holds for field errors and duplicate messages.

No acceptance criterion, tolerance, threshold or guardrail from the build plan is changed by DR-74/DR-75.

## DR-76: Phase 6 test layout, execution caps, and the pre-authorized QA guard re-pin pass

Raised at **Phase 06 planning**, under `docs/reports/phase-06/execution-rules.md` and the owner's
2026-12-22 approval note ("apply faster execution rules to Phase 6").

1. **Layout.** QA suites live under `tests/phase-06/fNN-<slug>/**` with a QA-owned
   `tests/phase-06/vitest.config.ts` (`root: tests/phase-06`, `include: ['f*/**/*.test.ts']`,
   `environment: 'node'`, `env: { NODE_ENV: 'test' }`, `testTimeout: 20_000` per the `B-02-22`/`B-05-08`
   headroom precedent), run **isolated**. Component suites may use `jsdom` per project via an explicit
   `environmentMatchGlobs`-style declaration inside that QA config; the root `vitest.config.ts`, the root
   scripts and the 11-script inventory stay untouched. Synthetic fixtures live under
   `tests/fixtures/phase-06/**` with a deterministic committed generator; no real health data (AGENTS).
2. **Pre-authorized QA-only re-pins (exact, additive, nothing lowered).** Named files and expected values
   are in each card; the families are: `tests/f01/lib.mjs` (`DR06_APP_DEPS.web` + four names),
   `tests/f01/workspace-contract.test.mjs` (apps/web arm; `packages/storage` manifest gains `exports`),
   `tests/f04/dependency-contract.test.mjs` (`ALLOWED_RUNTIME`/`REQUIRED_RUNTIME` + the four names,
   `FORBIDDEN` byte-identical), `tests/phase-02/f01-…/f01-workspace-manifest.test.mjs` (only if it pins
   the storage manifest key set), and the two dev-owned `apps/web` files
   (`source-scan.test.ts` additive pins, `routes/pages.test.tsx` exact `PlanPage` re-pin in F03 and F04).
   Every item is subject to the DR-55 (1)-(5) conditions (exact sets/arrays, nothing deleted/skipped/
   loosened, new symbols positively pinned, bite controls kept, per-assertion before → after reported and
   reviewed at the gate). QA never waits for a PM round trip inside this list.
3. **One guard re-pin pass per phase.** Feature QA updates only the pins its own feature breaks. All
   remaining cross-phase re-pins happen in **one** QA pass after F04, before the phase regression; a stale
   pin is listed in the feature report instead of being re-pinned repeatedly.
4. **Caps.** Per feature: ≤ **50** Vitest acceptance tests and ≤ **15** `node --test` guards (allocated:
   F01 28/6, F02 40/6, F03 34/8, F04 40/10). **No mutation testing**, **no cross-timezone matrix**
   (an explicit IANA zone is injected instead), **no full root gauntlet per feature** (feature suite plus
   directly affected tests), **one QA verify pass plus at most one rework** per feature inside the cap.
5. **Phase end only.** One fresh `git clone` at the final Phase 6 commit, one full regression
   (Phases 01-06, build-bearing suites sequential `--test-concurrency=1`, phase-02/04/05/06 runners
   isolated, zero `not ok` lines in every `node --test` claim), one PM phase report/gate, then stop for
   owner review. The four `NODE_ENV` values (unset, `development`, `test`, `production`) stay mandatory for
   the root `pnpm test` at the regression; `pnpm typecheck` must print **8** `Done` lines; `pnpm build`
   becomes the measured baseline (DR-71-style re-pin) including the parser libraries.
6. **No `OWNER_APPROVED.md`** is created by PM, nothing is merged, no tag, no deploy, no secret command.

## DR-77: Phase 06 F01 gate — ACCEPT, three contract ratifications, two rulings

Gate `docs/reports/phase-06/features/F01-activity-write-path-and-duplicates-gate.md`; QA verdict
**PASS WITH NOTES**, **0 blocker / 0 major / 0 minor**, AC-F01-1 … AC-F01-10 PASS; **rework loop 0**
(the two QA-found items were QA-owned assets, fixed in-pass: `B-06-01`, `B-06-02`).

**A. Ratified as card clarifications/defaults** (card §Interface Contract and the gate record updated;
no acceptance criterion, tolerance or guardrail changed):
1. **`parseActivityDraft(input): ActivityDraft`** is part of the F01 contract. The card named the
   draft schema and `ActivityDraftError` but no validation entry point, which would leave the error
   class unreachable for F03/F04. It delegates to `activityDraftSchema.parse` — one validation
   contract, no package public symbol added.
2. **`deriveLocalDate` rejects a bare UTC offset (`'+07:00'`) with `RangeError`** before delegating to
   the shared `toLocalDate`. This is DR-75 item 6 read strictly: `localDate` uses an **explicit IANA
   zone**, and an offset is neither an IANA name a settings record may carry nor one that can describe
   a DST rule. Fail-closed; unknown name-shaped zones, empty zones and malformed instants still come
   from the shared helper. Pinned as the recorded contract, not a permanent guarantee.
3. **Draft `elapsedTimeS: null` → absent `elapsedTimeS` on the record.** The shared `activitySchema`
   makes the field `.optional()`, not nullable, so "no elapsed time recorded" can only be represented
   by omission. **Standing for Phase 6:** F03/F04 must not introduce an `elapsedTimeS: null` record
   spelling; the QA conditional assertion stays conditional.

**B. Rulings on QA questions.** (1) The DR-76 item 4 `node --test` cap counts **guard files**, not
`it()` blocks — F01 is 2 files ≤ 6, 11 assertions reported as measured, nothing deleted or merged.
(2) The stale `tests/phase-02/f01-record-envelope-and-ulid/f01-workspace-manifest.test.mjs` pin
(`appAllow.web`) is correctly left stale under DR-76 item 3 and is re-pinned in the one phase-end pass
(`B-06-03`); it pins no `packages/storage` manifest key set, so card re-pin item 4 does not apply. It
must be green with zero `not ok` before the Phase 06 gate.
(3) The measured CSS `7.40 kB` is the Phase 6 baseline; the parser libraries' bundle cost and that
baseline are re-pinned once at the phase end (DR-76 item 5), never waived.

**C. Commit.** F01 commit **AUTHORIZED** (`B-06-04`) — explicit paths only, never `git add -A`; the
single phase-end clone + regression carries the clone half (DR-76 item 5). No code, test, config or git
write by PM; no `OWNER_APPROVED.md`, nothing merged, no tag.

## DR-78: Phase 06 F02 gate — SEND BACK at rework loop 1, three rework instructions, two ratifications

Gate `docs/reports/phase-06/features/F02-fit-gpx-tcx-parsers-gate.md`; QA verdict **FAIL** — **0 blocker /
2 major / 1 minor**, AC-F02-2 and AC-F02-5 FAIL (the other nine PASS), 4 deterministic red tests over 5
runs. QA's FAIL is **accepted as accurate**: the four red assertions trace to card text (AC-F02-5,
REQ-F02-4, REQ-F02-5) and no test was weakened, deleted or skipped.

**A. Rework loop 1/3 — and the phase's only budgeted rework.** Execution rules §2 / DR-76 item 4 allow
"one QA verify pass plus at most one rework per feature"; a second failed F02 verify therefore sets
`state.md` blocked and stops for owner escalation instead of consuming loop 2 (stricter than the
AGENTS.md 3-loop ceiling, nothing relaxed). Caps unchanged: QA re-verifies the same **40** Vitest
acceptance tests **unedited** and adds none (card cap 40 reached), re-runs the 4 guard files (19
assertions, cap 6), no mutation testing, no cross-timezone matrix, no per-feature clone, no root gauntlet.

**B. The three defects are fixed in this rework; none is waived or backlogged.**

1. **R-01 / `D-06-F02-1` (major).** Malformed or truncated XML is silently half-parsed
   (`readXmlDocument` never checks well-formedness) and imports wrong numbers (`GPX_MALFORMED` →
   `distanceM 56, movingTimeS 30`; `TCX_MALFORMED` → `distanceM 1100, splitSource 'laps'`). Fix:
   well-formedness proven in `readXmlDocument` with the **already-installed** `XMLValidator` from
   `fast-xml-parser` (no new dependency, DR-74 stands), every violation → `ImportError('corrupt')`, the
   plain bounded message never echoing the validator's text; DOCTYPE refusal stays first, the five
   predefined entities stay unexpanded, `no-records`/wrong-root behaviour unchanged.
2. **R-02 / `D-06-F02-2` (minor).** `detectFormat` sniffs `!DOCTYPE` as the root name, so a
   DOCTYPE/ENTITY file reports `unsupported-format` ("This file type is not supported") instead of
   `corrupt`. Fix: refuse the shared declaration pattern in `detectFormat` **before** the root sniff for
   `gpx`/`tcx` (one definition exported from `gpx.ts`, no duplicated regex); the extension gate, the
   empty-file `no-records` rule, the `.fit` magic rule, mismatch handling and the 4096-byte sniff window
   stay exactly as they are, and the `readXmlDocument` guard still covers a DOCTYPE inside the root or
   beyond the window.
3. **R-03 / `D-06-F02-3` (major).** TCX HR in the Garmin ActivityExtension (`ns3:hr`) is dropped
   (`trackPointOf` reads `HeartRateBpm/Value` and a point-level `hr` only), so standard TCX files import
   with no HR. Fix: resolution order `HeartRateBpm/Value` → point `hr` → `Extensions` → `<child>` → `hr`
   local name (`removeNSPrefix` strips `ns3:`), `TCX_NS3_HR` → `avgHr 152`, `maxHr 152`; the same depth
   serves cadence (`gpxtpx:cad` → `cad`), must not change any green assertion, and unknown elements are
   still ignored, never guessed.

Allowed files for the rework: `apps/web/src/import/parse/gpx.ts`, `tcx.ts`, `index.ts` and their
colocated `.test.ts` files plus the F02 dev report. **No** `tests/**`, no fixtures, no
`apps/web/package.json`, no root file, no new dependency, no `any`; no acceptance criterion, tolerance,
threshold or guardrail changed.

**C. Ratifications (card clarifications/defaults — no AC change).** (1) **FIT `cadence` is `null`**:
REQ-F02-3 / DR-75 item 8 allow only `avg_running_cadence` and `fit-file-parser@3.1.3` drops session field
146, so "absent means `null`" is the literal contract; AC-F02-2's FIT cadence expectation is `null` and
`FIT_BIKE_CADENCE` still proves no bike doubling. A real value needs its own card (raw session-field
decode or a DR-75 mapping change) — `B-06-05`, **not** part of this rework. (2) **Split/lap/sentinel
defaults** (dev assumptions 3-6) ratified as the recorded contract, pinned as measured, never as a
permanent guarantee: 1 km boundary interpolation with whole splits exactly 1000 m and a partial final
split only when it rounds to ≥ 1 m (sub-meter remainder dropped); unusable device laps (0/`>500`,
missing/zero/negative distance, bad duration) fall back to auto-splits instead of `corrupt`; zero,
negative and `0xFF`-style sentinels in an optional measurement mean "not reported" → `null`, while a
positive out-of-bounds value is `corrupt`.

**D. No commit.** The gate is SEND BACK, so no F02 commit may be made (`B-06-06`, explicit paths only at
ACCEPT). QA's added diagnostic assertion in `f02-corrupt-and-errors.acceptance.test.ts` is accepted
(additive; nothing removed or loosened; the test stays red and now names the failing fixture). No
`OWNER_APPROVED.md`, nothing merged, no tag, no deploy or secret command; PM made no code, test, config
or git change.

## DR-79: Phase 06 F02 gate round 2 — ACCEPT at rework loop 1, one minor backlogged, commit authorized

Gate `docs/reports/phase-06/features/F02-fit-gpx-tcx-parsers-gate.md` **§Round 2** (round 1 = **DR-78**,
superseded). QA re-verify verdict **PASS WITH NOTES** — **0 blocker / 0 major / 1 minor `D-06-F02-4`**;
**AC-F02-1 … AC-F02-11 all PASS**; the four round-1 red tests flipped PASS **unedited** (QA hash-pinned its
13 files, mtimes predate the rework edits); caps unchanged (40 Vitest / 4 guard files / 19 assertions, DR-76
items 4-5); root gauntlet green (`pnpm test` **82 files / 2251 tests** under two `NODE_ENV` halves, typecheck
**8** `Done`, build = DR-77 baseline → no re-pin at F02).

**A. ACCEPT; the rework loop 1/3 is spent and closed, not blocked.** Rework audit (QA, independent):
Allowed Files only, no new file, no new dependency, no `any`, no extra public surface beyond the authorised
`hasForbiddenDeclaration`; reader order `decode → declaration → XMLValidator → root → parser → asNode`;
DOCTYPE refused in `detectFormat` **before** the root sniff with one declaration definition.

**B. Defect closures (evidenced, none waived).** `D-06-F02-1` (major) and `D-06-F02-3` (major) and
`D-06-F02-2` (minor) are **CLOSED**: malformed/truncated XML → `ImportError('corrupt')` with nothing
returned (810-cut truncation sweep, **zero silent imports**); DOCTYPE/ENTITY → `corrupt` on both
`detectFormat` and `parseActivityFile` with no entity text in the message; `TCX_NS3_HR` → `avgHr 152`,
`maxHr 152`, every other field unchanged.

**C. `D-06-F02-4` (new, minor) — BACKLOG, not a rework (`B-06-07`).** A 1-4-byte cut or a cut leaving a
partial root element name reports `unsupported-format` instead of `corrupt`, because `detectFormat` (a
REQ-F02-1 content-mismatch decision) runs before the reader. Ruled non-blocking: the failure is
**fail-closed**, bounded, payload-free, imports **no numbers**, `<?xml`-prefixed and longer prolog cuts are
already `corrupt`, the reader is `corrupt` for every such input, AC-F02-5's named cases all pass, and the
spec names no code for a partial root name — so this is message classification only. No AC change and
nothing pinned as a permanent guarantee.

**D. Commit authorized (`B-06-08`).** Orchestrator commits F02
(`phase-06: pure FIT/GPX/TCX parsers [F02]`) with **explicit paths only, never `git add -A`** so
`apps/web/.vite/`, `.openidea/` and the pre-existing `.commandcode/taste/taste.md` modification stay out;
no per-feature clone (DR-76 item 5) — the clone half rides on the single phase-end clone + full regression.
No `OWNER_APPROVED.md`, nothing merged, no tag, no deploy or secret command; PM made no code, test, config
or git change. **Next: PM plans F03** (worker boundary + upload/preview/save UI).

## DR-80: Phase 06 F03 gate — ACCEPT at rework loop 0, five note rulings, guard debt deferred to the one phase-end pass

Gate `docs/reports/phase-06/features/F03-worker-upload-preview-save-gate.md`; QA verdict **PASS WITH
NOTES** — **0 blocker / 0 major / 0 minor**, **AC-F03-1 … AC-F03-12 all PASS**, rework loop **0/3**
(the phase's one budgeted rework stays spent on F02). Caps held: 34/34 Vitest acceptance tests (cap 34),
2 guard files / 12 assertions (cap 8 files); no mutation testing, no per-feature clone, no per-feature
root gauntlet.

1. **QA-owned fixes accepted, no rework (`DR-69 E` class).** `QA-06-F03-1` (recovery-control helper now
   *asserts* the escape exists), `QA-06-F03-2` (busy-caption locator), `QA-06-F03-3` (an infeasible
   through-page save test replaced by a wider pinned idle-shape page assertion). Nothing deleted,
   skipped or loosened. The through-page save coverage is carried as `B-06-11`, **not** waived.
2. **N-1 preview precision — ACCEPT AS-IS.** Display `toFixed(2)` km / save `round(km × 1000)` gives a
   measured drift of at most **5 m** from the parser value, but the stored value **equals the displayed
   value** and the card pins the unit, not the precision; QA pinned the ≤ 5 m bound. Recorded as
   `B-06-10` (display-precision decision belongs to a later card).
3. **N-2 route composition root — ACCEPT WITH CARRIED DEBT.** `PlanPage` is the composition root
   (REQ-F03-3/8, DR-74 §C); jsdom cannot host `Worker`/IndexedDB, so the shipped path is covered by
   source pins + the emitted worker chunk in `pnpm build`. Debt recorded as `B-06-11`, **owner = the
   Phase 9 real-browser e2e card**.
4. **N-3 bundle re-pin — accepted as the plan.** DR-76 item 5: one measured baseline re-pin at the
   phase end, never waived (measured: worker chunk 362.21 kB, main 540.90 kB, CSS 8.01 kB, precache
   890.45 KiB). The >500 kB advisory joins the `B-01-10` size review (`B-06-12`).
5. **N-4 stale guard pins — DEFERRED, and binding (`B-01-06` precedent).** The reds predate F03 (F01
   DR-74 dependencies + F02 `zod` import) and F03 changed no manifest/lockfile: `tests/f03/package-contract`
   **2**, `tests/f03/source-guards` **2**, `tests/f04/source-guards` **2**, `tests/f05` **1**,
   `tests/f06` **1**, plus the stale `tests/phase-02/f01-…/f01-workspace-manifest` pin (`B-06-03`). All
   must be **green with zero `not ok` before the Phase 06 gate**, re-pinned once in the post-F04 pass
   under DR-76 item 2/3 (exact, additive, DR-55 conditions, before → after reported).
6. **N-5 copy — ACCEPT AS-IS.** "Files up to 10 MB" is the card-pinned literal matching the build plan's
   "max 10 MB"; the gate is `10 485 760` bytes, asserted from both sides (`B-06-12` records the copy
   decision only).
7. **Commit authorized (`B-06-09`).** `phase-06: web worker import, upload, preview and save [F03]`,
   **explicit paths only, never `git add -A`** (`.vite/`, `.openidea/`, `taste.md` stay out); no
   per-feature clone (DR-76 item 5). No `OWNER_APPROVED.md`, nothing merged, no tag, no deploy or secret
   command; PM made no code, test, config or git change. **Next: PM plans F04.**

## DR-81: Phase 06 F04 gate — ACCEPT at rework loop 0, `selectPlan` ratified, all four features accepted

Gate `docs/reports/phase-06/features/F04-manual-entry-matching-and-backfill-gate.md`; QA verdict **PASS
WITH NOTES** — **0 blocker / 0 major / 0 minor**, **AC-F04-1 … AC-F04-12 all PASS**, rework loop **0/3**
(the phase's one budgeted rework stays spent and closed on F02). Caps held: **40/40** Vitest acceptance
tests (cap 40), 3 guard files / 15 assertions (cap 10 files); no mutation testing, no per-feature clone,
no per-feature root gauntlet.

**A. `selectPlan` RATIFIED as a card clarification (`N-1`).** The card fixes one `Plan | null` for
matching but is silent on which plan wins when several exist. Recorded contract
(`apps/web/src/import/ImportPanel.tsx`, additive export): the **most recently `updatedAt` plan, lowest
`id` on an exact tie, `null` for an empty list** — one definition shared by the save link
(`saveActivityDraft` → `resolvePlannedSessionId`) and the `PlanPage` derived read. Constraints: no clock,
no I/O, no React, no storage access; `match.ts` still exports exactly two functions and four constants.
Rejected: an inline duplicate in `PlanPage` (two rules for one decision) and moving it into `match.ts`
(breaks the card's module contract and the purity pins). Card updated post-gate; **no AC changed** and
nothing asserted lower than the card.

**B. QA-owned fixes accepted, no rework (`DR-69 E` class).** `QA-06-F04-1` (uncovered-session fixture
dated *after* `TODAY` expecting `missed`; re-pointed to `PAST_DATE` plus two added assertions),
`QA-06-F04-2` (an unsatisfiable `outerHTML` no-`onerror` assertion replaced by the attribute-level
property; every previous assertion kept), `QA-06-F04-3` (the F03 page pin F04 legitimately breaks,
re-pinned textually and stricter). All strictly stronger; nothing deleted, skipped or loosened.

**C. Note rulings.** `N-2` **AS-IS with the path carried** — AC-F04-12's note-render half has no F04
surface, so the property is proven at the draft + no-HTML-sink level and the first **Phase 9** surface
that displays a note owns the render-as-text pin (appended to `B-06-11`, not waived). `N-3`/`N-4`
**deferred and binding** (guard re-pin pass; bundle re-pin — DR-76 items 3/5). `N-5` **cap held, no
increase**: AC-F04-10's planned test is the ×3 determinism/immutability block (green, 27 cases); a large
seeded sweep would need a cap raise and a new card, forbidden by execution rules §2/§6 → `B-06-14`.
`N-6` dev-owned test audit accepted (exact re-pin + strictly stronger pins, no `tests/**` edit).
`N-7` **AS-IS** (`settings.timezone` stays with the Settings UI card, DR-75 item 6).

**D. All four Phase 06 features are ACCEPTED** (F01 0/3, F02 1/3 spent and closed, F03 0/3, F04 0/3) —
no feature blocked, no escalation. Phase-end sequence, in order: (1) the **one** QA guard re-pin pass
(the five enumerated stale families + `B-06-03` + the `match.ts` type-only import), green with **zero
`not ok`**; (2) the bundle baseline re-pin (worker 362.21 kB, main 551.86 kB, CSS 8.41 kB, precache 8 /
901.53 KiB); (3) **one** full Phase 01–06 regression (build-bearing suites sequential; phase-02 Vitest
runner isolated) **and one** fresh `git clone` at the final Phase 06 commit, closing `B-06-04`, `B-06-08`,
`B-06-09`, `B-06-13`; (4) PM closeout (`phase-report.md` + `phase-gate.md`, status/backlog/memory-bank)
and `state.md` → `awaiting_owner`.

**E. Commit authorized (`B-06-13`).** `phase-06: manual entry, session matching and backfill [F04]` —
**explicit paths only, never `git add -A`** (`.vite/`, `.openidea/`, `taste.md` stay out); no per-feature
clone (DR-76 item 5). No `OWNER_APPROVED.md`, nothing merged, no tag, no deploy or secret command; PM
made no code, test, config or git change.

## DR-82: Phase 06 gate — phase COMPLETE, `awaiting_owner`; regression PASS WITH NOTES, guard re-pin committed, no approval implied

Gate `docs/reports/phase-06/phase-gate.md` + `phase-report.md`; QA regression
`docs/reports/phase-06/phase-regression-report.md`. Branch `phase-06-activity-import` at **`baecac0`**
(features at `91ad39b`; commits `f9db360` F01 · `d34a271` F02 · `2d829d1` F03 · `91ad39b` F04 = **125
files, +26 895 / −29**, plus the QA re-pin commit, 12 `tests/**` files, `+348 / −48`). State
`awaiting_owner`; workflow stops for owner review (WORKFLOW §3-4).

**A. Feature gates: 4/4 ACCEPT, 0 blocker / 0 major.** F01, F03 and F04 at rework loop 0; **F02 at
rework loop 1, round 2** — the phase's single budgeted rework, spent and closed (round 1 = `DR-78`, round
2 = `DR-79`); no owner escalation triggered. Every minor was a QA-owned asset or a recorded observation;
**no acceptance criterion, tolerance, threshold, guardrail or test was weakened, skipped or deleted
anywhere in the phase**, and no test was retried until green.

**B. Regression: PASS WITH NOTES — 0 product defects, 4 minor, all QA test assets.** One guard re-pin
pass (12 files, exact/additive, bite controls kept or added) closed the `N-3`/`N-4` debt **plus 10
assertions the enumeration had missed** (`D-06-R-01`, `D-06-R-02`; `D-06-R-03` was `B-06-03`'s knock-on
Phase 04 red). Root `pnpm test` **90 files / 2352 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`,
lint/format/build 0, **1196 `node --test` assertions with zero `not ok`** (`tests/f01…f07` **515** +
`tests/phase-02…06` **681**), runners phase-02 **47 / 2372**, phase-03 **44 / 742**, phase-04
**48 / 1100**, phase-05 **29 / 553**, phase-06 **27 / 142**, one fresh clone outside the repo, **all 14
Phase 6 acceptance criteria PASS**. Bundle baseline re-pinned **once** (DR-76 item 5): worker
**362.21 kB**, CSS **8.41 kB**, main **551.86 kB** │ gzip 174.29 (Vite >500 kB advisory), precache
**8 / 901.53 KiB**, identical content hashes in all three build states. `D-06-R-04` (Phase 04 runner 5 s
default under load, recurrence of `B-05-03`) is backlogged as **`B-06-16`**, not fixed here (a Phase 04
runner change is outside the pass's authorization); the phase-04 runner stays isolated and claims are
reported in both forms.

**C. Backlog.** **Closed: 7** — `B-06-15` (QA re-pin committed at `baecac0`; it was the only gate
blocker and the regression measured the identical clone + re-pin state), `B-06-03`, `B-06-04`,
`B-06-08`, `B-06-09`, `B-06-13`, `B-06-12` (one clone discharged the commit/clone group). **Open,
non-blocking: 6** — `B-06-05` (FIT cadence), `B-06-07` (truncation classification), `B-06-10` (≤ 5 m
preview round-trip), `B-06-11` (**Phase 9** e2e + note-render pin), `B-06-14` (Vitest cap 40/40),
`B-06-16` (above). Carried Phase 01–05 items stay open; **no earlier item reopens**.

**D. Owner gate REQUIRED; no approval implied.** `OA-09` opened (`docs/reports/owner-actions.md`
§"Phase 06 owner review") — accept or override **DR-74 … DR-82** (recommended default: accept as
recorded), acknowledge the six open items and the **time-log result**. **Time: the 4 h active target is
not certifiable** — measured span `2026-12-22 10:53:39` → `13:47:43` (+07:00) = **2 h 54 min 04 s**, with
the phase-end tail (re-pin, regression, clone, closeout) uninstrumented and per-checkpoint active minutes
present for only 2 of 7 rows; the Phase 05 standing rule is only partially honoured and the log has gaps
to fix in Phase 07. No smaller active figure is claimed. **No `OWNER_APPROVED.md` is written by PM;
nothing is merged into `integration` or `main`; no milestone tag** (`m1-ready` only after the Phase 11
owner approval); no deploy or secret command; PM made no code, test, config or git write.

## DR-83: Phase 07 scope and card split — review UI only (7B + 7C), four cards

- Phase 07 is the **review UI phase only**: Roadmap Phase 7 is replaced by Review spec §7's group, and
  **7A is already delivered** (DR-03: enums/schemas/`derivePainLevel`/`computeLateByHours` in Phase 2 F07/F09,
  the five Dexie tables + v1→v2 registry in Phase 5 F02). Phase 07 builds **7B** (run review UI) and **7C**
  (strength logging + review UI). **Out:** 7D derived signals/rules R15-R22 (DR-02 → **Phase 8**), 7E dashboard
  and advice display (**Phase 9**), demo reviews (**Phase 11**), AI, Strava, network/server work.
- **Nothing in `packages/shared/**` or `packages/storage/**` changes** in this phase: every enum, range,
  translation string, schema, `REVIEW_CONFIG` threshold, `derivePainLevel` and `isLateReview` is consumed
  read-only from `@coach/shared` / `@coach/storage`. If a card discovers a genuine gap it **stops and reports**
  instead of editing a package.
- **No new dependency** (no chart library, no `@testing-library/user-event`, no i18n library). The per-exercise
  progress chart is hand-written inline SVG.
- **Four cards** (execution rules cap 4, target was 3): the phase ships **two independent screens**, and one
  card per screen would have exceeded the small-card rule. Split is by screen half, not by layer:
  **F01** data seam + pending derivation + Home pending card → **F02** 7B run review flow →
  **F03** 7C strength session logging → **F04** 7C session review + next-morning follow-up + per-exercise
  history/chart.

## DR-84: Mounting — no new route, no new nav entry; `/reviews` + Home cards

- **Route tree and nav stay byte-identical**: `['/', '/plan', '/reviews', '/settings', '*']` and
  `['/', '/plan', '/reviews', '/settings']` (pinned by `tests/phase-06/f03,f04` source pins). The run review
  flow and the strength session flow render **inside `/reviews`**, selected by the query string
  `?review=<plannedSessionId>` (run) or `?strength=<plannedSessionId>` (strength); with no query the page
  lists pending reviews with links. In-page state only — no nested route, no `<a href>` to a non-shell path.
- **Home** hosts the two Review spec §4 cards: `Review: <session title>` + the pending badge (F01) and the
  next-morning follow-up card (F04). Home's existing health probe and its one `h1` stay.
- **Strength lives on `/reviews`, not `/plan`**: `/plan` is the Phase 6 import/status surface (DR-75 item 10)
  and the build plan gives the strength screen its own entry in Phase 9. Phase 7 exposes it from the Home
  pending card and the `/reviews` list; nothing in `PlanPage.tsx` changes this phase.
- None of the page's text is color-only; every new control carries a visible text label from the translation
  file, `aria-pressed`/`aria-current` where the state must be announced, and ≥ 44 px tap targets.

## DR-85: Review UI verification is Vitest + jsdom, not Playwright (real e2e stays Phase 9)

- Review spec §7B/§7C name Playwright. The repository has **no browser e2e harness by decision**: DR-13 C and
  `B-06-11` place real-browser e2e in **Phase 9**, and `pnpm test:e2e` is an honest placeholder. Phase 07
  therefore implements **every behaviour the spec lists** as jsdom acceptance tests
  (`@testing-library/react` + `fireEvent`, already installed) and pins the same assertions a browser test
  would make: tap counts, disabled Save, pain-blocking, script-tag rendering, draft restore, follow-up window.
- **No new test dependency**: no `@testing-library/user-event`, no Playwright install. "Scripted seconds"
  (15 s quick review / 60 s strength session) is measured as **interaction count + input event count**, with
  the count pinned in the test name, because wall-clock timing in jsdom is not evidence.
- Owner-overridable: accepting this keeps Phase 07 inside the existing toolchain; a real browser pass for
  these two screens is exactly the Phase 9 e2e card (`B-06-11`), which this phase **extends** rather than
  duplicates.

## DR-86: Review data seam, draft records, and save semantics

- **`ReviewServices` seam** (`apps/web/src/reviews/services.tsx`) mirrors `ImportServices` (DR-74 §C):
  `{ store: ReviewStore; now: () => string; timeZone: string }`, supplied by a provider; the browser wiring is
  built lazily (`createBrowserReviewServices()` / singleton `getBrowserReviewServices()`) so importing a page
  never opens IndexedDB. Components never construct an adapter; a missing provider **throws** (no silent
  fallback), which is what makes the screens testable with a fake store.
- **`ReviewStore`** is a thin injectable wrapper over the Phase 5 `StorageAdapter`, exactly like
  `ActivityStore`: `listRunReviews()`, `saveRunReview()`, `listStrengthReviews()`, `saveStrengthReview()`,
  `listFollowUps()`, `saveFollowUp()`, `listDrafts()`, `saveDraft()`, `deleteDraft()`, `listPlans()`,
  `listActivities()`. Adapter rejections propagate unchanged (no swallow, no retry, no log).
- **Drafts** live in the existing `drafts` collection as `SyncableRecord`s validated by a **web-local** strict
  zod schema: envelope (`id` ULID, `schemaVersion: 1`, `createdAt`, `updatedAt`, `deletedAt: null`) plus
  `targetKey` (`run:<plannedSessionId|adhoc>` / `strength:<plannedSessionId|adhoc>`), `kind`, and a
  **sanitized partial form** (enum ids/numeric ranges only; `note` truncated to 200 chars with control
  characters stripped). One row per `targetKey` (resolved by scan; a new ULID when none exists). Saving a
  review **deletes its draft**; a draft is restored on mount and an existing record is editable with its
  `updatedAt` advanced.
- **Autosave on every change**, coalesced by one in-flight write; no debounce timers (deterministic in jsdom)
  and no `Date.now()` inside components — `now` comes from the seam.
- **Save** writes the record through the shared `runReviewSchema` / `strengthReviewSchema` (which already
  enforce the cross-field rules of §2.1/§2.2/§5), so an invalid form is refused by the schema *and* by the
  form gate, never silently repaired.
- **No logging of review content** anywhere (`console.` stays 0 in `apps/web/src`); notes render as React text.

## DR-87: Pending-window anchor, template library, and where UI text comes from

- **Session anchor (spec-silent; PM default).** `PlannedSession` carries a local `date` but **no time of day**.
  Phase 07 anchors every review window on the session's **local noon**: `dueInstant = zonedInstant(date,
  "12:00", timeZone)` (two-pass `Intl` conversion, injected zone, `RangeError` on an invalid date/zone).
  Consequences, all from `REVIEW_CONFIG` (never a local literal):
  - the card is **pending** when `zonedInstant(date, "00:00", zone) <= now < that + lateReviewMaxDays (7) days`
    and no run/strength review exists for that `plannedSessionId`;
  - the **`late` label** shows when `now - dueInstant > lateAfterHours (12)` — i.e. from the next local day,
    which is the same instant, so the label and the stored `lateByHours` can never disagree;
  - `lateByHours` is stored as `computeLateByHours(dueInstant, reviewedAt)` (shared, ≥ 0, 2 dp).
  This is a **default, not a spec reading**: an owner override changes one function. When Phase 9/10 add real
  session times from `settings`/template, that real instant replaces the noon anchor — carried as a backlog
  note, not silently decided here.
- **Strength templates (Appendix D) live in `apps/web/src/reviews/strength/templates.ts`** as a frozen
  `STRENGTH_TEMPLATES: Record<'A'|'B'|'C', StrengthTemplateSpec>`: stable exercise slug ids, English names,
  planned sets/reps from Appendix D, and **`plannedWeightKg: null`** (the plan carries no weight per exercise
  and no owner weight exists yet). Prefill order per exercise: **last strength review of the same
  `exerciseId`** → template sets/reps with an empty weight input. No weight is invented; an unconfirmed set
  is `done: false` and a set cannot be confirmed while its weight field is empty.
- **Text.** Option labels, descriptors and tips come **only** from `REVIEW_TRANSLATION_EN` (DR-19, shared):
  no second copy of any enum label. Screen chrome (headings, buttons, card copy, "Add details", "Save",
  empty/offline hints) lives in one web-local file `apps/web/src/reviews/translation.ts`
  (`REVIEW_UI_EN`), so §4's "one translation file" holds for the shipped UI and an Indonesian file can be
  added later without touching a component.

## DR-88: Phase 07 test layout, caps, and pre-authorized QA pins

- **Layout**: acceptance tests `tests/phase-07/<fNN>-<slug>/**` (Vitest + jsdom project `apps/web`), synthetic
  fixtures `tests/fixtures/phase-07/**`, durable `node --test` guards only where a source pin is genuinely
  needed. Caps: **≤ 50 Vitest acceptance tests** and **≤ 15 `node --test` guard files per feature**; no
  mutation testing, no timezone matrix, no per-feature clone or full gauntlet (execution rules §"QA Caps").
- **Pre-authorized pins (one re-pin pass at the phase end; PM authorizes them here so no feature needs a
  round trip).** A feature's QA may update **only** the assertions its own feature breaks, and only where the
  assertion names Home/Reviews placeholder copy or a page-contract count that this phase legitimately changes:
  - `tests/f03/routes.test.mjs` — REQ-F03-7 "arrives in a later phase" copy for `/` and `/reviews` only
    (`/plan`, `/settings`, not-found stay byte-identical, and the pinned `h1` per route is unchanged);
  - `tests/f06/component.test.mjs` — the Home/Reviews placeholder-copy arms only (nav array, stub arms and the
    Settings pins stay byte-identical);
  - `tests/f04/probe/home-scenarios.tsx` and `tests/f06/probe/scenarios.tsx` — only if a route/copy table there
    asserts the changed placeholder text;
  - dev-owned colocated pins: `apps/web/src/routes/pages.test.tsx`, `apps/web/src/routes/HomePage.test.tsx`,
    `apps/web/src/source-scan.test.ts` (additive entries for `apps/web/src/reviews/**`).
  Every edit must stay **exact and additive/stricter**: no `skip`/`todo`/`only`, no retry-to-green, no
  deleted assertion, no widened allowlist, no lowered threshold or timeout; before → after reported in the
  QA test report. Anything outside this list → QA **stops and reports**; PM rules.
- Byte-identical and must stay green without a re-pin: the route-path and nav-entry pins
  (`tests/phase-06/f03,f04` source pins), every `tests/phase-02/**`/`tests/f0N` pin outside the list above,
  `tests/f01`/`f02`/`f05`/`f07`, and all `packages/**` tests (no package is edited this phase).
- **Build-bearing suites run sequentially** (`B-03-05`); the phase-02 Vitest runner stays isolated
  (`B-05-03`) and the phase-04 runner isolated (`B-04-08`/`B-06-16`) at the single phase-end regression.

## DR-89: F01 developer flags — QA-only additive zod re-pin, QA lint/format fix, `translation.ts` shared additively by F02-F04

Raised by the F01 developer report (`features/F01-review-data-seam-dev-report.md`, Known Gaps 1-3) before
the F01 QA round. Three rulings; **no requirement, acceptance criterion, threshold or tolerance is changed**,
and **no rework loop is opened** (F01's delivery met its card; these are a card omission, a QA-owned asset
defect and a PM-owned card split, the `D-01-F06-1` class). F01 rework loop stays **0**.

### A. `tests/f04/source-guards.test.mjs` — QA-only **exact additive** re-pin (DR-88 extension)

Fact: REQ-F01-3 / DR-86 require a web-local zod schema, so `apps/web/src/reviews/draft.ts` imports `zod`.
`tests/f04/source-guards.test.mjs:236-268` pins the zod **importer set exactly**
(`apps/web/src/api/health.ts`, `apps/web/src/import/parse/schema.ts`, `apps/web/src/import/types.ts`) with
`deepStrictEqual`, and DR-88's pre-authorized pin list did not name this file. The developer correctly did
**not** touch `tests/**` (DR-10 rule 1) and reported it as a blocker for PM.

**Authorized (QA only, additive/stricter, one pass):**

1. Add exactly `apps/web/src/reviews/draft.ts` to `zodAllowlist`; the set becomes **4** paths, sorted.
2. Keep `assert.deepEqual(zodImporters, [...zodAllowlist].sort())` as an **exact set** comparison — this is
   what makes the change additive rather than a widening. Do **not** turn it into a membership check, a
   `>=` floor, a prefix/regex match, or a set derived from the filesystem.
3. Keep the existing three paths and the "the health client must keep importing zod" assertion
   byte-identical; no other test in the file changes; before → after diff reported in the QA test report.
4. **Pre-authorized class for F02-F04:** the same additive exact re-pin is authorized for any further
   `apps/web/src/reviews/**` module whose own REQ requires zod validation (expected: the strength
   `sessionForm`/`followUp` validation seam). Add **only** the exact path the card's Interface Contract
   names, keep the exact-set comparison, and report the before → after diff in that feature's QA report. A
   re-pin for any other file, or any change to the comparison form, still needs a PM ruling.
5. No developer action; no production, config, manifest or lockfile change; nothing removed, skipped,
   focused or lowered.

### B. `pnpm lint` / `pnpm format:check` red — QA-owned files, fixed by QA in the next pass

All reported failures are inside QA-owned `tests/phase-07/f01-review-data-seam/**`: one
`no-control-regex` error (`f01-draft-schema.acceptance.test.ts:66`) and 9 Prettier-unformatted files. Nothing
under `apps/web/**`, `packages/**` or `docs/**` is involved (dev-run `eslint apps/web/src` is clean). They
also make the `pnpm lint` / `format:check` subtests of `tests/f01/clean-clone`,
`tests/f05/root-commands` and `tests/f07/root-commands` report failures — those three suites are **not** to
be edited; they go green by themselves once QA's files are clean.

**Authorized (QA only):** fix its own F01 test assets so `pnpm lint` and `pnpm format:check` exit 0.

- The control-character coverage **must stay**: the assertion that control characters are rejected/stripped
  keeps the same character set and the same inputs. Satisfy `no-control-regex` by changing **how** the check
  is written (e.g. a Unicode property escape in `u` mode, or an explicit code-point loop), never by deleting
  the case, narrowing it to one character, or replacing it with a `skip`/`todo`.
- Prettier: format only QA-owned files; `pnpm exec prettier --write` on `tests/phase-07/**` is acceptable.
- No production, config, `.prettierignore`/`eslint.config.js`, root script, `tests/f01`/`f05`/`f07` or
  `tests/f04/source-guards.test.mjs` edit for this item.
- **Gate consequence:** `pnpm lint` and `pnpm format:check` must be 0 in the F01 QA report and at the phase
  gate; a red here is a real defect, not an environment quirk.

### C. `apps/web/src/reviews/translation.ts` — F02-F04 may add keys **additively**

DR-87 puts all screen chrome in `apps/web/src/reviews/translation.ts` (`REVIEW_UI_EN`), but the plan's
per-feature file lists gave that file to **F01 only** — a PM card defect, since F02 needs "Add details",
"Save", the details headings, F03 the strength/sets/skip strings and F04 the after-session and follow-up
copy. Ruling: the file stays F01's (created there, F01 owns its shape) and **F02, F03 and F04 each add keys
additively**; the three cards' Allowed Files are amended accordingly.

Binding terms (all three features):

1. **Additive only** — new keys, or new values under existing groups. No existing key renamed, removed,
   re-typed or re-valued; no `Object.freeze` added or removed without a card line; no second chrome file, no
   per-screen copy object.
2. **No enum label duplicated.** Every option label still comes from the shared `REVIEW_TRANSLATION_EN`
   (DR-19/DR-87); `REVIEW_UI_EN` carries chrome only. F01's "`'No reviews pending'` lives in one file" pin
   and the `translation.test.ts` "no enum label duplicated" pin stay in force; a new key that repeats a
   `REVIEW_TRANSLATION_EN` string is a defect.
3. **Untrusted text never enters the file** — keys and values are literals; user data is interpolated through
   `formatReviewUi`/`safeTextSchema`-sanitized values, rendered as text.
4. **Placeholders stay formatted by `formatReviewUi`** for values (titles, counts, exercise names); no
   string concatenation of translated fragments.
5. QA pins that this file is the single chrome source (F01's existing pins) continue to apply; F02-F04 QA
   may extend them additively (`DR-88` form), never loosen them.

### D. Forward notes

- F02-F04 also keep the DR-88 pre-authorized pins; `apps/web/src/source-scan.test.ts` and
  `apps/web/src/routes/pages.test.tsx` remain the dev-owned files those cards already name.
- The F01 card's QA-owned line now names `tests/f04/source-guards.test.mjs` for A (the `D-01-F06-1`
  prevention), and the F02-F04 cards name it plus `apps/web/src/reviews/translation.ts` in A/C.
- Nothing here authorizes F01 to be gated ACCEPT; the gate still requires the QA report.

## DR-90: Phase 07 F01 gate — ACCEPT at rework loop 0; three note rulings and the commit authorization

Gate: `docs/reports/phase-07/features/F01-review-data-seam-gate.md`. QA verdict **PASS**, **0 blocker /
0 major / 0 minor**, **AC-F01-1 … AC-F01-8 all PASS**, 7 notes. **No requirement, AC, threshold, tolerance or
guardrail changed; no test weakened; no rework loop consumed** (F01 stays 0; the phase budget is unspent).
DR-89 was executed exactly as authorized (zod importer set **3 → 4** exact paths with `deepStrictEqual` kept;
QA's own lint red fixed with the control-character coverage preserved; `pnpm format:check` **0**;
`tests/f01`/`f05`/`f07` green unedited).

### A. N-1 / N-2 — ACCEPT AS-IS (recorded defaults, not defects)

1. **N-1 (`B-07-05`)** — DR-87's "the label and the stored `lateByHours` can never disagree" holds at the
   stored **2-dp resolution**, not at millisecond resolution: at `anchor + 12 h + 1 ms` the card says `late`
   (exact `isLate`, which is what REQ-F01-5 / AC-F01-5 require) while the shared `computeLateByHours` stores
   `12`; the mismatch window is **< 18 ms** and the value comes from the read-only shared helper (DR-83 forbids
   a package edit). Accepting weakens nothing; the wording is amended here rather than in the DR-87 text.
   Revisit only if the owner wants the label derived from the stored number (card + `packages/shared` change).
2. **N-2 (`B-07-06`)** — the card-mandated two-pass `Intl` conversion opens the window **1 h early** in a zone
   whose DST switch happens at local midnight (`America/Santiago`, `2026-09-06`). No test zone is affected and
   DR-87's noon anchor is the recorded default; owner is **Phase 9/10**, when real session times replace the
   anchor (`B-07-01`). No code change in Phase 07.

### B. N-3 — composition root: ACCEPT with a bound follow-up, owned by F02

`HomePage.tsx:78` calls `getBrowserReviewServices()` in the render body. It is a lazy singleton, Dexie defers a
missing IndexedDB to the first async `open()`, and the card's honest "unavailable" line covers the path — so no
AC fails; but the page impurely creates a DB wrapper during render. Ruling: **F02 owns moving the wiring into
the provider/effect when `/reviews` shares the composition root** (`B-07-07`), with `HomePage`'s one `h1`, the
health probe, the F01 card mount and the `pages.test.tsx` pins unchanged. N-4 (test-harness shape heuristic),
N-5 (`.commandcode/taste/taste.md` + `.openidea/` stay out of the commit), N-6 (PM logs the QA round) and N-7
(no stale pins) are accepted as-is.

### C. Card amendment and commit authorization

- F02 card: `apps/web/src/routes/HomePage.tsx` + `HomePage.test.tsx` join Allowed Files **for that one scoped
  edit only** (Amendment Log entry DR-90 C); the `ReviewsPage` composition root may satisfy it alone.
- **F01 commit AUTHORIZED (`B-07-04`)**: `phase-07: review data seam, drafts, pending derivation, Home card
  [F01]`, **explicit paths only, never `git add -A`**. F01's fresh-clone re-check rides on the **one**
  phase-end clone, with the single re-pin pass and the one full Phase 01–07 regression (DR-88) — **not**
  claimed at this gate.
- Nothing here closes the phase, writes `OWNER_APPROVED.md`, merges or tags anything.


## DR-91: Phase 07 F02 gate — ACCEPT at rework loop 0; `B-07-07` re-bound to F04; commit authorization

Gate: `docs/reports/phase-07/features/F02-run-review-gate.md`. QA verdict **PASS**, **0 blocker / 0 major
/ 0 minor**, **AC-F02-1 … AC-F02-12 all PASS**; F02 Vitest **48/48 ×2** (cap 50), guards **12/12 ×2** (1 file),
phase-07 runner **48/48**; root `pnpm lint` **0**, `typecheck` **8** `Done`, `pnpm test` **103 files / 2532
tests** ×2 `NODE_ENV`, `format:check` **0**, `build` 0. The 2 failures the developer handed over were
QA-owned test/fixture defects (AC-F02-5 compared stored `ChallengeId` ids to translated labels;
`createFakeReviewStore.saveDraft` appended instead of upserting by `id`/`targetKey`) and were fixed by QA
in `tests/phase-07/f02-run-review/**` and `tests/phase-07/f01-review-data-seam/f01-fixtures.ts` — no
assertion deleted, narrowed or skipped, no production change needed. **No requirement, AC, threshold,
tolerance or guardrail changed; no rework loop consumed** (F02 stays 0; the phase budget is unspent).

### A. Recorded defaults accepted (not defects)

1. **Felt-strength accessible name is the shared `REVIEW_TRANSLATION_EN` label only** (numeric prefix
   removed so `exactName` QA controls match; dev-owned colocated expectations realigned) — REQ-F02-1 +
   DR-19/DR-87.
2. **Closed-window route guard** — `/reviews?review=<id>` opens an unreviewed session only while
   `derivePendingReviews` still lists it; an existing live run review stays editable regardless of window
   (REQ-F02-7, DR-87).
3. **QA notes N-1/N-2/N-3 accepted as-is** — shared F01 fixture upsert fix (F01 49/49 green), DR-89 A pin
   untouched at 21/21 (F02 added no zod importer), no stale pins (the one phase-end re-pin pass stands).

### B. `B-07-07` — ACCEPT AS-IS, follow-up **re-bound to F04**

`HomePage.tsx:78` still calls `getBrowserReviewServices()` in the render body: the developer skipped the
`HomePage` touch under DR-90 C's "the `ReviewsPage` composition root may satisfy it alone"
(`ReviewsPage.tsx:56-66` now resolves the browser services in an effect). Ruling: **no AC fails and
behaviour is unchanged** (lazy singleton, deferred `open()`, honest unavailable line), so F02 is ACCEPT;
the impurity is real and stays open, **owner F04**, which already opens `HomePage.tsx` for the
next-morning follow-up card mount — move the wiring into the provider/effect (or memoise it), keeping the
one `h1`, the health probe and the `pages.test.tsx` pins. `B-07-07` **not closed** at this gate.

### C. Commit authorization

- **F02 commit AUTHORIZED (`B-07-08`)**: `phase-07: run review flow on /reviews [F02]`, **explicit paths
  only, never `git add -A`** (`.commandcode/taste/taste.md`, `.openidea/`, `apps/web/.vite/` stay out; no
  package/config/lockfile change belongs to it).
- DR-88's phase-end items — one guard re-pin pass, one full Phase 01–07 regression, one fresh clone —
  are **still owed** and not claimed here. Nothing closes the phase, writes `OWNER_APPROVED.md`, merges
  or tags anything.

## DR-92: Phase 07 F03 gate — ACCEPT at rework loop 0; `D-07-F03-1` fixed at F04 (bound); commit authorization

Gate: `docs/reports/phase-07/features/F03-strength-logging-gate.md`. QA verdict **PASS WITH NOTES**,
**0 blocker / 0 major / 1 minor `D-07-F03-1`**, **AC-F03-1 … AC-F03-11 all PASS**; F03 Vitest **49/49
×2** (11 files, cap 50/50), F03 `node --test` guards **16/16 ×2** (1 file, cap 15); affected: F01
**49/49**, F01+F02 **97/97**, `vitest --project apps/web src/reviews src/routes` **21 files / 278
tests**, DR-89 A guard **21/21 unedited** (`sessionForm.ts` adds no second zod importer), F02 guards
**12/12 ×2** after QA's one pre-authorized additive pin (`f02-source-pins.test.mjs` + `'strength'`,
`assert.deepEqual` kept), `tests/f03/routes` 22/22, phase-06 F03/F04 guards 27/27, `tests/f06/component`
21/21; root `pnpm lint` **0**, `pnpm typecheck` **8** `Done`, `pnpm test` **107 files / 2580 tests** ×2
`NODE_ENV`, `pnpm format:check` **0**, `pnpm build` 0 (precache 8 / **956.11 KiB** — folded into
`B-07-09` for the single phase-end re-pin pass). **No requirement, AC, threshold, tolerance or
guardrail changed; no test weakened; no rework loop consumed** (F03 stays 0; the phase budget is
unspent). F01/F02 commits have landed (`c8beae6`, `c88d96f`), closing the commit half of `B-07-04` and
`B-07-08`; their clone re-checks ride on the one phase-end clone.

### A. `D-07-F03-1` (minor) — stale `/reviews` intro copy: **FIX AT F04, BOUND** (`B-07-10`), not backlog-only and not phase-end-only

Fact (QA N-1): `REVIEW_UI_EN.reviewsPage.strengthPending` = "Strength reviews arrive in a later phase."
(`apps/web/src/reviews/translation.ts:188`) is still rendered at `apps/web/src/routes/ReviewsPage.tsx:52`
while strength rows link to `/reviews?strength=<id>` and the session screen is live. Pinned by
`apps/web/src/routes/pages.test.tsx:214` and that file's shared `/later phase/` paragraph arm (the
`ReviewsPage` row has `paragraphs: 2`), which in turn keeps `tests/f03/routes.test.mjs:165-176` green.
F03 correctly did not touch it (DR-89 C: no existing key re-valued; card forbade it). No AC fails.

**Ruling: F04** — it already owns `ReviewsPage.tsx`, `translation.ts` and the Home follow-up card, and it
is the last feature of the 7C flow. Binding scope (card amended): (1) F04 dev removes the
`reviewsPage.strengthPending` `<p>` and the key — the **single named exception** to DR-89 C's "no
existing key removed", limited to that key and that `<p>` — and, if a replacement intro line is wanted,
adds it as a **new accurate additive key** in the same chrome file (no second chrome file, no
`REVIEW_TRANSLATION_EN` label duplicated, `formatReviewUi` for interpolation); the one `h1`,
`reviewsPage.intro`/`pendingHeading`/`unknownReview`, the pending list and the `?review=`/`?strength=`
routing stay unchanged; (2) F04 dev re-pins `pages.test.tsx` inside the same edit (`ReviewsPage`
`paragraphs` 2 → 1, the shared `/later phase/` arm scoped so `/` still asserts `HomePage.tsx:108`'s own
overview line and `/plan`/`/settings`/not-found stay byte-identical, `/reviews` asserting the accurate
copy); (3) F04 QA may re-pin **only** the `/reviews` arm of `tests/f03/routes.test.mjs:165-176` (DR-88
pre-authorisation), exact/additive/stricter, before → after diff reported; (4) F04 QA adds an
assertion that `/reviews` carries no `later phase` claim and keeps one `h1` + `reviewsPage.intro` + the
pending list; (5) F03's REQs/ACs/thresholds do not move and its 49/49 suite stays green unedited — no
F01/F02/F03 pin references `strengthPending` (verified in the gate); if one turns out to, F04 QA stops
and reports. If F04 cannot land it, the phase-end re-pin pass takes it by PM ruling; F03 does not
reopen.

### B. Other rulings

1. **QA N-2 — weak F02 route pin** (`pages.test.tsx:215` asserts `not.toContain('strength=<id>')` on
   `textContent` while the strength link lives in `href`): **ACCEPT; owner F04** (`B-07-11`) — the same
   `pages.test.tsx` edit tightens it to a positive `href` assertion (`/reviews?strength=<id>` and
   `/reviews?review=<id>` present), before → after reported; if F04 does not land it, the phase-end
   re-pin pass owns it.
2. **QA N-3** (F03 stages a new session; F04 owns the new-record write): **ACCEPT** — card §Risks /
   REQ-F03-7, shared schema untouched.
3. **QA N-4** (DR-89 A guard 21/21, no re-pin due) and **N-5** (real browser stays Phase 9 / `B-07-02`):
   **ACCEPT**.
4. **Dev Known Gap 4** (per-exercise repeated `Confirm set 1` names; the exercise name is the card `h3`):
   **ACCEPT AS-IS** — no colour-only or keyboard defect, no AC fails.
5. **Dev recorded defaults** (Appendix D lower bounds of a range; template C 3×10 loading-phase base;
   prefill order and `weightKg: 0` = empty input; unanswered `null` → `0`/`plannedReps` with
   `done:false`; out-of-range numbers passed to the shared schema, never clamped; `addSet` copies the
   last confirmed set and refuses at 20; effort omitted while no set is done; skip-reason chrome labels
   not shared enum strings; draft restore order review → draft → prefill): **ACCEPTED as recorded**.
6. Dev Known Gap 1 (stale QA pin) is **CLOSED** by QA's one authorized additive re-pin; App. D template
   content is PM-owned data and stands as delivered.

### C. Card amendment and commit authorization

- **F04 card amended** (`features/F04-strength-review-followup.md`): Allowed Files gain the scoped
  `D-07-F03-1` edit (the `reviewsPage.strengthPending` removal/re-word exception to DR-89 C,
  `pages.test.tsx` re-pin incl. the `B-07-11` tightening) and the QA-owned line names the `/reviews` arm
  of `tests/f03/routes.test.mjs`; Amendment Log entry **DR-92**. No REQ or AC changed.
- **F03 commit AUTHORIZED (`B-07-12`)**: `phase-07: strength session logging [F03]`, **explicit paths
  only, never `git add -A`** (`.commandcode/taste/taste.md`, `.openidea/`, `apps/web/.vite/` stay out; no
  package/config/lockfile change belongs to it). Path list in the gate doc.
- DR-88's phase-end items — one guard re-pin pass, one full Phase 01–07 regression, one fresh clone —
  are **still owed** and not claimed here. Nothing closes the phase, writes `OWNER_APPROVED.md`, merges
  or tags anything.

## DR-93: Phase 07 F04 gate — ACCEPT at rework loop 0; all four features accepted; `B-07-07` to Phase 9; stale `tests/f03` zod pin to the phase-end re-pin pass; commit authorization

Gate: `docs/reports/phase-07/features/F04-strength-review-followup-gate.md`. QA verdict **PASS WITH
NOTES**, **0 blocker / 0 major / 0 minor**, **0 production defects**, **AC-F04-1 … AC-F04-9 all PASS**;
F04 Vitest **38/38 ×2** (7 files, cap 50/50), F04 `node --test` guards **18/18 ×2**, phase-07 runner
**31 files / 184 tests** (F01+F02 97, F03 49, F04 38), F03 guards **16/16 ×2**, `tests/f03/routes`
**22/22 ×2**, DR-89 A guard **21/21 ×2 unedited** (`followUp.ts` imports `nextDayFollowUpSchema` from
`@coach/shared`, not `zod`); root `pnpm install --frozen-lockfile` 0, `pnpm lint` **0**, `pnpm typecheck`
**8** `Done`, `pnpm test` **112 files / 2607 tests** ×2 `NODE_ENV`, `pnpm format:check` **0**, `pnpm build`
0 (precache 8 / **973.39 KiB** → `B-07-09`). QA's one harness defect (`f04-dom.tsx` missing `expect`
import, 3 `f04-save` tests) was fixed by QA without weakening an assertion; QA executed only the two
DR-88/DR-92 pre-authorized pins (F03 module list 4 → 9 additive with `deepEqual` kept; the `/reviews` arm
only of `tests/f03/routes.test.mjs:165-176`). **Nothing weakened; no threshold, tolerance, schema or
guardrail moved; no rework loop consumed** (F04 stays 0; the phase budget is unspent). Bound items
**`B-07-10`** (DR-92 A: `reviewsPage.strengthPending` + its `<p>` removed as the single named DR-89 C
exception, AC-F04-9 added) and **`B-07-11`** (`pages.test.tsx:215` tightened to a positive `href`
assertion for both routes) are **CLOSED**. Dev recorded defaults 1-7 accepted as recorded. F01 `c8beae6`,
F02 `c88d96f` and F03 `2ed6803` have landed; **all four Phase 07 features are ACCEPT at rework loop 0**.

### A. `B-07-07` — `HomePage.tsx:78` browser services in the render body: **ACCEPT AS-IS → backlog, owner Phase 9**

Skipped for the third time (F02 under DR-90 C; F04 correctly, because the F04 card's Allowed Files never
named `apps/web/src/routes/HomePage.tsx`). **The recurring fault is the PM card, not the code** — a bound
backlog item must name its file in the owning card's Allowed Files or it is not bound (process rule from
this gate on). **Ruling: not authorized for the phase-end pass, not a blocker; owner moves to Phase 9**
(`B-07-02` / `B-06-11` reopen `HomePage` for the real-browser and Trends work, and the move — into a
provider/effect or memoised — lands there with a card that names the file). Grounds: no AC fails and no
user-visible defect (lazy singleton, Dexie defers `open()`, `HomeReviewCards`' honest unavailable line
still covers a missing IndexedDB; `ReviewsPage` already resolves its services in an effect); the phase-end
pass is pins + regression + clone, and a production edit there would need its own QA round after every
feature was already gated. If impure render-time construction ever becomes an observable defect, the item
leaves the backlog.

### B. Stale `tests/f03/source-guards.test.mjs:370` zod allowlist: **the phase-end re-pin pass owns it (`B-07-14`)**

Fact (F04 QA note): that Phase 06 guard's `zodAllowlist` is still the three-path set and fails on
`apps/web/src/reviews/draft.ts`, added by F01 and authorized only in `tests/f04/source-guards.test.mjs`
(DR-89 A.1/A.4). Not a production defect; no F04 code involved; affected guard run 219 / 218 / 1 fail.
QA correctly left it (outside the pre-authorization). **PM-owned omission** (DR-89 named one guard, not
both). **Ruling: the single DR-88 phase-end re-pin pass re-pins it in the exact additive form** —
`apps/web/src/reviews/draft.ts` appended to `zodAllowlist`, the `deepStrictEqual` exact-set comparison and
the existing three paths byte-identical, before → after diff reported, no other pin in the file touched.
The guard must be **green before the Phase 07 gate** (DR-81 precedent: a full run with a `not ok` line is
not a gate-passing state). No F03/F04 code, REQ, AC or threshold moves.

### C. Commit authorization and phase-end items

- **F04 commit AUTHORIZED (`B-07-13`)**: `phase-07: strength review, follow-up, history and chart [F04]`,
  **explicit paths only, never `git add -A`** (`.commandcode/taste/taste.md`, `.openidea/`,
  `apps/web/.vite/` stay out; no package/config/lockfile change belongs to it). Path list in the gate doc.
- **F04 card unchanged** (no new REQ/AC; the DR-89 C + DR-92 amendments stand as delivered).
- **Next action: phase end.** DR-88's three items — **one guard re-pin pass** (now carrying `B-07-14`'s
  stale `tests/f03` zod path, `B-07-09`'s bundle baseline and the phase-06/07 baseline pins), **one full
  Phase 01–07 regression** (F01–F04 suites, all affected guards zero `not ok`, full `pnpm test` ×2
  `NODE_ENV`), **one fresh clone** (F01–F04 clone re-checks ride on it) — then the PM phase-end report and
  the owner gate. Nothing closes the phase, writes `OWNER_APPROVED.md`, merges or tags anything.

## DR-94: Phase 07 gate — phase COMPLETE, `awaiting_owner`; regression PASS WITH NOTES, guard re-pin committed, no approval implied

Gate `docs/reports/phase-07/phase-gate.md` + `phase-report.md`; QA regression
`docs/reports/phase-07/phase-regression-report.md`. Branch `phase-07-reviews` at **`aa7a82e`**
(`phase-07: cross-phase guard re-pins [gate]` = the QA re-pin diff, 5 `tests/**` files, `+30 / −6`, plus
the regression report); features `c8beae6` F01 · `c88d96f` F02 · `2ed6803` F03 · `d3cc381` F04 = range
`689cb74..d3cc381`, **121 files, +31 057 / −23**. State **`awaiting_owner`**; workflow stops for owner
review (WORKFLOW §3-4).

**A. Feature gates: 4/4 ACCEPT, 0 blocker / 0 major, 0 rework loops consumed** (the phase's single
budgeted rework is unspent). The one minor `D-07-F03-1` (stale `/reviews` intro copy) was fixed at F04
under `DR-92` A (`B-07-10`) and re-verified closed; `B-07-11` closed with it. **No acceptance criterion,
threshold, tolerance, guardrail or test was weakened, skipped or deleted anywhere in the phase**; no
timeout raised, no test retried to green. QA caps held (49 / 48 / 49 / 38 Vitest; 5 guard files).

**B. Regression: PASS WITH NOTES — 0 product defects, 1 minor QA-owned guard-debt defect closed in the
pass.** The single permitted re-pin pass (5 files, exact/additive/stricter) covered `B-07-14`
(`zodAllowlist` 3 → 4 paths, `deepStrictEqual` kept; **23/23**, zero `not ok`) plus **4 files / 7 subtests
the F04 QA record had missed** (`D-07-R-01`: `tests/f06/node-env-invariance.test.mjs` `EXPECTED_CASES`
10 → 15; the `tests/phase-05/f01|f02|f03` source scans' adapter-name allowlist and `@coach/storage`
importer set 3 → 6 paths). Pristine `d3cc381` was red in **5 files / 8 subtests** (1250/1258) — all stale
QA pins caused by Phase 07's own additions, **no AC implicated**; after: **1258 `node --test` assertions,
zero `not ok`** (`tests/f01…f07` **515** 78/38/76/122/89/56/56 + `tests/phase-02…07` **743**
269/207/148/57/62). Root, working tree and **one fresh clone** outside the repo (`git status
--porcelain` 0 lines): install/lint/format/`test:e2e` 0, `pnpm typecheck` **8** `Done`, `pnpm test`
**112 files / 2607 tests in all four `NODE_ENV` values**, `pnpm build` 0 — worker 362.21 kB, CSS 9.14 kB
│ gzip 2.71, main **624.70 kB** │ gzip 194.20 (Vite >500 kB advisory), precache 8 / **973.39 KiB**,
identical content hashes in working tree and clone (no test pins a byte count → record, not a re-pin).
Isolated runners phase-02 **47 / 2372**, phase-03 **44 / 742**, phase-04 **48 / 1100**, phase-05
**29 / 553**, phase-06 **27 / 142**, phase-07 **31 / 184**. **All 16 Phase 7 acceptance rows PASS**: 7B
and 7C verified; **no 7D** (Phase 8) and **no 7E** (Phase 9); no AI, no network, no new dependency, no
route/nav change, no `packages/**` change (measured 0); 375 px / 44 px / keyboard / no colour-only held.
One combined `tests/phase-03` node-guard invocation hit the shell timeout and was re-run clean (207/207)
— environment, not a defect. No mutation testing. As in Phase 06, the committed HEAD **alone** before the
gate commit was red; `aa7a82e` is now that state, so the branch HEAD is the state measured green.

**C. Backlog.** **Closed: 8** — `B-07-15` (the QA re-pin diff + regression report, committed at
`aa7a82e`; the one gate blocker), `B-07-14`, `B-07-09`, and `B-07-04` / `B-07-08` / `B-07-12` / `B-07-13`
(commits + clone halves, one clone discharged the group); `B-07-10` / `B-07-11` re-verified closed.
**Open, non-blocking: 6** — `B-07-01` (noon anchor — Phase 9/10), `B-07-02` (**Phase 9** real-browser
e2e, joins `B-06-11`), `B-07-03` (strength weights start empty — Phase 11 / owner), `B-07-05` (`late`
label vs stored 2-dp `lateByHours`, < 18 ms window), `B-07-06` (two-pass `Intl` at a local-midnight DST
switch — Phase 9/10), `B-07-07` (**Phase 9** — `HomePage.tsx:78` render-body services, `DR-93` A; **not**
part of the phase-end pass). New **`B-07-16`** (process, non-blocking): the Phase 07 time log carries no
active minutes on any row, no end stamps on the PM rows, two overlapping F03 rows and five `~` starts —
owner of the fix is the **Phase 08 execution rules**. Carried Phase 01–06 items stay open; no earlier
item reopens.

**D. Owner gate REQUIRED; no approval implied.** `OA-10` opened (`docs/reports/owner-actions.md`
§"Phase 07 owner review") — accept or override **DR-83 … DR-93** (recommended default: accept as
recorded), with three defaults called out for a conscious decision: **the noon anchor** (`DR-87` /
`B-07-01`), **jsdom instead of Playwright** for §7B/§7C (`DR-85` / `B-07-02`), and **`B-07-07` → Phase 9**
(`DR-93` A); acknowledge the six open items and the time-log result. **Time: the 4 h active target is not
certifiable.** Measured wall span `2026-12-22 17:42:45` → `2026-12-23 12:06:32` (+07:00) = **18 h 23 min
47 s**, which includes an unattended **overnight gap**; the logged span is **17 h 37 min 14 s**
(`11:19:59`); the phase-end tail (re-pin pass, regression, clone, closeout) is uninstrumented and
measured only by file/commit timestamps (`12:05:20` report, `12:05:51` commit). **0 of 13 pre-closeout rows
carry active minutes**; no smaller active figure is claimed. **No `OWNER_APPROVED.md` is written by PM;
nothing is merged into `integration` or `main`; no milestone tag** (`m1-ready` only after the Phase 11
owner approval); no deploy or secret command; PM made no code, test, config or git write.

## DR-95: Phase 08 scope and card split — rule engine + adjustment pipeline + 7D, four cards

- **Phase 08 scope** = build plan Phase 8 (R01–R14 + `evaluate`) + Addendum 11C non-AI parts
  (`proposeAdjustment`, `validateAdjustment`, `applyAdjustment` with diff/undo) + Review 7D (readiness
  §6.1, R15–R22 §6.2, strength adjustment types, R10 next-day-soreness update). **Out:** AI
  (`packages/agent`, CoachOutput/gateway), UI/routes/nav (7E is Phase 9), network/Strava, new external
  dependencies, changes to `packages/fitness`, `packages/planner`, `packages/storage`, `apps/**`, `db/`,
  `templates/`.
- **Four cards** (execution-rules cap 4): **F01** package foundation + adjustment pipeline + guardrails +
  shared `adjustmentTypeSchema` extension + narrow `README.md` refresh → **F02** R01–R14 → **F03**
  readiness §6.1 + R15–R22 (+ R16 tip wiring) → **F04** `evaluate` + rule registry + seeded property /
  determinism suite. QA test authoring runs in parallel with each developer build; QA verifies after.
- `packages/coach-engine` becomes a real package: `PACKAGE_NAME` placeholder retired, barrel of relative
  re-exports, pure (no I/O, clock, randomness, host TZ). The only `packages/shared` change is extending
  `adjustmentTypeSchema` in place (no new file, no new export symbol, file count unchanged).
- `README.md` refresh is narrow and bounded (summary placeholder count 2 → 1, `coach-engine` layout
  line, "What exists" bullet) because the tree-derived placeholder tests otherwise go red once
  `PACKAGE_NAME` is retired.
- Carried process item **`B-07-16`** (time-log discipline) is owned by `docs/reports/phase-08/execution-rules.md`:
  every agent row has exact ISO start/end, tool-returned duration and notes; no `~` starts.

## DR-96: Phase 08 dependencies — two workspace links in `packages/coach-engine`, no new external dependency

- `packages/coach-engine/package.json` declares exactly
  `dependencies: { "@coach/shared": "workspace:*", "@coach/fitness": "workspace:*" }`,
  `exports: { ".": "./src/index.ts" }`, and no dev/peer/optional/external dependency. Rationale: the
  engine reuses shared review schemas/enums/`REVIEW_CONFIG`/`derivePainLevel`/`REVIEW_TRANSLATION_EN`
  and fitness `vdotFromResult` / `equivalentTime` / `trainingPaces` / `feasibility`; nothing is re-declared.
- `pnpm-lock.yaml` changes only the `packages/coach-engine` importer (two `link:` entries); no new
  package is fetched, no other manifest changes.
- **Pre-authorized QA pins (exact, additive/stricter, one feature pass + one cross-phase re-pin pass;
  before → after in each QA report; nothing deleted/skipped/lowered):**
  - `tests/f01/workspace-contract.test.mjs` — retire the `packages/coach-engine` placeholder block →
    positive pinning (manifest with two workspace links + `exports`, tsconfig, relative barrel, delivered
    `src` file set, no node/zod/external imports); the `src` file-set arm grows exact/additively at
    F01 → F04.
  - `tests/f04/dependency-contract.test.mjs` — `PACKAGE_IMPORTER_DEPS` gains
    `'packages/coach-engine': ['@coach/shared', '@coach/fitness']`; lockfile importer exact arm for
    `packages/coach-engine`; other arms byte-identical.
  - `tests/phase-02/f01-record-envelope-and-ulid/f01-workspace-manifest.test.mjs` —
    `DEPENDENCY_FREE_PACKAGES` drops coach-engine (`['agent','fitness']`) + positive arms for the two
    workspace links and lockfile importer.
  - `tests/phase-02/f06-advice-adjustment-agent-schemas/{advice-adjustment,barrel,agent-output,agent-snapshot}.acceptance.test.ts`
    and `f06-fixtures.ts` — only the adjustment-type enum list arms (4 → 12; replace the now-valid
    `strength_hold` negative with a genuinely unknown id; `agentSchema.limits.max(4)` unchanged).
  - `tests/phase-02/f11-readme-phase2-refresh/f11-readme-phase2.test.mjs` and
    `tests/phase-04/f07-readme-phase4-refresh/f07-readme-phase4.test.ts` — only the placeholder-inventory
    / coach-engine wording arms (2 → 1 placeholder `agent`); negative controls kept.
- Anything outside these files → QA stops and reports; PM rules.

## DR-97: Phase 08 contract defaults where the specs are silent

1. **Context** (`EvaluateContext`): `profile`, `goal`, `fitness: { baseline, paces }`, `plan`,
   `activities` (last 12 weeks), `strength: { sessions, reviews, followUps }` (last 4 weeks),
   `runReviews` (last 12 weeks), optional `recentAdvice` (R16 cooldown), `now` (ISO instant with `Z` or
   `±HH:MM`). `evaluate(newActivity: Activity | null, context)` returns exactly `{ advice, adjustments }`;
   readiness is a separate exported `computeReadiness(context)`. Advice/adjustments are drafts
   (`EngineAdvice`, `AdjustmentDraft`) — no ids/envelope (persistence is Phase 9); engine `source` is
   `'engine'` only.
2. **Time**: `now` is an ISO-8601 instant with designator; the "local date" is the calendar date written
   in that instant string (no host TZ). All dates validated component-by-component (no `Date.parse`
   rollover); invalid values throw `RangeError` naming argument and value. Day windows are inclusive at
   the start/end defined per rule; 48 h uses epoch-ms arithmetic.
3. **Rule contract**: each rule file exports `R0N`/`R1N: Rule` with `id`, `code`, plain-English `why`,
   `evaluate(context, newActivity)`. Registry order and output order = id order R01…R22, then stable key
   `date, plannedSessionId, activityId, message`; runs are pure and non-mutating. Every advice has
   plain text ≤ 400 chars; no HTML.
4. **Adjustment types**: shared enum grows to 12 (existing `repeat_week`, `adjust_pace`, `swap_days`,
   `reduce_volume` + `swap_quality_for_easy`, `add_rest_day`, `extend_recovery`, `strength_increase_weight`,
   `strength_add_set`, `strength_hold`, `strength_reduce`, `strength_move_earlier`). Addendum
   `adjust_pace_slower` maps to `adjust_pace`, which is **slower-only** (`slowBySecondsPerKm` 5–20);
   `keep` is a no-op and emits no adjustment. `agentSchema.limits.allowedAdjustmentTypes` keeps `max(4)`.
5. **Guardrails**: one adjustment per rolling 7-day window ending at `now` unless readiness `red`;
   weekly planned km ≤ previous non-recovery week × (`template.constraints.maxWeeklyIncreasePct` ?? 10)
   (+ 0.11 km floor); mutable sessions are `localDate > localDate(now)` and `<= now + 14 days`; past
   sessions frozen; `goal.raceDate` immutable (any race-date change rejected); pain alert = derived
   `pain` in any review of the last 7 days; readiness `red` = the §6.1 status; paces: no adjustment may
   make a target faster than `max(goalPaceSecPerKm, paces.threshold)` (goal pace plus the current
   VDOT-derived quality pace; Phase 8 `adjust_pace` is slower-only anyway).
6. **Apply**: `applyAdjustment` throws `AdjustmentValidationError` (name + `violations`) when invalid;
   returns `{ plan, diff, previous, adjustment }` with a deep copy (input untouched), `previous` deep-equal
   to the input plan, `undoAdjustment(applied)` returns `previous`; diff lists changed weeks
   (`beforePlannedKm`/`afterPlannedKm`) and session field entries (`weekNo`, `sessionId`, `field`,
   `before`, `after`) in deterministic order; `version`/`updatedAt` unchanged (pure — Phase 9 persistence
   stamps). `repeat_week` copies the previous week's sessions into the target week with deterministic
   26-char ULIDs derived from source id + weekNo; `swap_quality_for_easy` keeps `slot` and rewrites
   `kind` + targets to easy pace; `extend_recovery` marks the next future non-recovery week `isRecovery`
   and scales its mutable sessions by `recoveryWeekFactorDefault` 0.7; `add_rest_day` removes one named
   future session and rejects a week that would become empty; `swap_days` swaps two future sessions'
   `date`/`day`; strength weight/set types validate and carry params with an **empty plan diff** (the
   `Plan` stores no per-exercise weight/set), `strength_move_earlier` re-dates the future strength
   session; `reduce_volume` pct 5–30; `adjust_pace` slower-only 5–20 s/km (`weeks` default 2).
7. **Readiness defaults (§6.1 where silent)**: red = derived pain in last 7 days, OR `feltStrength <= 2`
   with RPE ≥ expected + 2 in 2 of the last 3 runs, OR next-day soreness 3 on 2 consecutive follow-ups;
   amber = niggle in last 7 days, OR `feltStrength <= 2` in last 2 reviews (run or strength), OR
   next-day soreness ≥ 2 after strength, OR load ratio > 1.3, OR `tank === 'empty'` on an easy run
   (last 7 days); green otherwise. Expected RPE by planned session kind: easy 5, long 7, quality 8,
   race/test 9, unmatched/default 6. Load ratio = last 7 days running km ÷ average weekly km of the
   prior 28 days; zero chronic load disables that arm. Lists sorted by session date then `id`
   (consecutive tie-break).
8. **Rule defaults**: R04 easy-HR ceiling = `restingHr` (default 60 when absent) + 0.75 ×
   (`maxHr - restingHr`); no `maxHr` → no trigger. R05 quality pace = activity moving pace vs the
   matched quality session's fastest non-null target. R08 also treats a derived `pain` review as pain.
   R11 race/test = matched planned session kind matching `/race|test|time_trial/i`; labels map
   `realistic → on_track`, `ambitious → borderline`, `unlikely → off_track`. R12 compares the recent
   14 days with the prior 14 days (weekly info), not enough data → no advice. R16 cooldown is enforced
   only when `recentAdvice` is supplied (`ruleId: 'R16'`, same challenge key, date within 14 days →
   suppressed); tips are read from shared `REVIEW_TRANSLATION_EN.challenges[id].tip` (null `other` → no
   tip advice; no duplicate tip table). R17 key sessions = quality or long. R14 stale = baseline
   `confidence === 'stale'` or latest result date > 56 days before the local date of `now`.
   R18–R21 lower-body classification uses the configurable `ENGINE_CONFIG` pattern/allowlist (fixture
   ids chosen to match: squat, deadlift, rdl, lunge, leg, glute, hip, hamstring, quad, calf); plate step
   2.5 kg; R20 third occurrence reduces 5–10% or −1 set; per-exercise weekly limit counts
   `existingAdjustments` for the same `exerciseId` within the last 7 days.
9. **Config**: one deep-frozen `ENGINE_CONFIG` in `packages/coach-engine/src/config.ts`; review numbers
   are read from shared `REVIEW_CONFIG` and never duplicated.

## DR-98: Phase 08 test layout, caps, pre-authorized pins and phase-end pass

- **Layout**: acceptance suites `tests/phase-08/<fNN>-<slug>/**` (Vitest, `packages/coach-engine` project
  and/or root); synthetic fixtures `tests/fixtures/phase-08/**`; durable `node --test` guards only where a
  source pin is genuinely needed. Dev colocated tests live beside the code (`packages/coach-engine/src/**`).
- **Caps (execution rules)**: ≤ **50** Vitest acceptance tests and ≤ **15** `node --test` guard files per
  feature; no mutation testing, no timezone matrix, no per-feature fresh clone or full gauntlet.
  Property suites run **10,000** seeded cases in ≤ 10 `it` blocks with fixed seeds (deterministic repeat).
- **Pre-authorized pins**: DR-96 list + the coach-engine `src` file-set arm in
  `tests/f01/workspace-contract.test.mjs` grown exact/additively F01 → F04. A feature QA edits only the
  pins its feature breaks; everything else stays green unedited; anything outside the list → stop and
  report.
- **Phase end (one pass)**: one cross-phase guard re-pin pass, one fresh clone outside the repo, one
  full Phase 01–08 regression (root `install --frozen-lockfile`, `lint`, `format:check`, `typecheck`
  8 `Done`, `test` in all four `NODE_ENV` values, build, plus affected guard suites), then one PM
  `phase-report.md` + `phase-gate.md`; stop for owner review. No milestone tag (`m1-ready` only after
  Phase 11 owner approval).
- **Time log**: every agent row exact ISO start/end, tool-returned duration, notes; no `~`; every
  failed/interrupted run included.

## DR-99: F01 amendments — stale shared `agent.test.ts` enum expectations and the `f06-property.test.ts` pin

F01's developer report flagged two out-of-list test files broken by REQ-F01-5's 4 → 12
`adjustmentTypeSchema` extension. PM rules:

- **A. Developer authorized (F01, Allowed Files amended) to edit
  `packages/shared/src/domain/agent.test.ts`** — the colocated shared test is developer-owned, not a
  QA pin. Scope is the **stale four-type assertions only**:
  - `agentSnapshotSchema` `allowedAdjustmentTypes` arms (~481–492): `strength_hold` and
    `extend_recovery` are now valid → assert the issue with a genuinely unknown id (e.g.
    `'unknown_type'`), same paths/shape; the "all four v2 types" acceptance (~368–375) stays as-is
    because those four are still valid;
  - `proposedAdjustmentSchema` out-of-scope type arms (~639 and the shared `outOfScope`
    `extend_recovery` used by `agentSnapshotSchema`/`agentOutputSchema` ~649–661): same — unknown id only.
  - No other assertion, fixture, snapshot, test name/description of unrelated cases, or other file
    changes. Repo-wide `pnpm test` must go 2649/2649 with the 3 stale failures gone, and "unknown id
    rejected" must remain covered in every one of the four arms (no case deleted or loosened).
  - `README.md`, `packages/shared/src/domain/adjustment.ts` / `adjustment.test.ts` scope is unchanged.
- **B. QA-only exact pin extension (F01 pre-authorized list amended)**:
  `tests/phase-02/f06-advice-adjustment-agent-schemas/f06-property.test.ts` — **only** the two
  generated bad-id pick lists at `engine.proposedAdjustments.0.type` (~line 537: `strength_reduce`,
  `extend_recovery`) and `limits.allowedAdjustmentTypes` (~line 547: `strength_hold`,
  `swap_quality_for_easy`), replacing the now-valid ids with a genuinely unknown one(s). Every other
  line of that file (seeded case counts, families, bounds, `issueAt` paths, determinism) stays
  byte-identical; before → after recorded in the F01 QA report. Developer must **not** touch this file —
  the QA/developer split is `tests/**` pins → QA, colocated `packages/**` tests → developer.
- **C.** All other pins stay **pre-authorized exactly as recorded in DR-96/DR-98** and the F01 card
  (`tests/f01/workspace-contract.test.mjs`, `tests/f04/dependency-contract.test.mjs`,
  `tests/phase-02/f01-record-envelope-and-ulid/f01-workspace-manifest.test.mjs`,
  `tests/phase-02/f06-advice-adjustment-agent-schemas/{advice-adjustment,barrel,agent-output,agent-snapshot}.acceptance.test.ts`,
  `f06-fixtures.ts`, `tests/phase-02/f11-*`, `tests/phase-04/f07-*`, plus the coach-engine `src`
  file-set arm). Nothing else → QA/developer stops and reports.
- No REQ, AC, interface, cap or scope-out changes; Phase 08 stays **F01 of four**, rework loop 0, not
  blocked. PM made no code, test, config or git write; this record amends only the F01 card
  (Allowed Files + pre-authorized pins), state, status, memory bank and time log.

## DR-100: F01 gate rulings — ACCEPT (rework loop 0), `repeat_week` pace exemption for F04, DR-99 B scope

Gate `docs/reports/phase-08/features/F01-engine-foundation-adjustment-pipeline-gate.md`. QA verdict
**PASS**, **0 blocker / 0 major / 0 minor**, AC-F01-1 … AC-F01-11 all PASS; F01 Vitest **50/50 ×2**
(cap 50/50) + **1** guard file (11/11 ×2); root `pnpm install --frozen-lockfile` / `lint` /
`format:check` 0, `typecheck` **8** `Done`, `pnpm test` **116 files / 2649 tests** ×2 `NODE_ENV`,
`build` 0 (precache 8 / **973.70 KiB**). No rework consumed; no REQ, AC, interface, cap or threshold moved.

- **A. `repeat_week` pace/intensity exemption — ACCEPT AS-IS, binding note for F04.** `collectPostViolations`
  skips `repeat_week` from the pace/pain target comparison because copied sessions carry new ULIDs; matches
  the recorded dev assumption and DR-97 §6 ("copies replicate existing plan targets rather than make a
  target faster"). **F04's property suite** (AC-F04-4) treats `repeat_week` copies as an accepted exemption
  from the pace-allowance/intensity comparison and still asserts every other guardrail (weekly volume, race
  date, one-per-week, past freeze); if a copied target can be shown faster than the allowance, F04 QA
  reports to PM — F01 does not reopen. Noted in the F04 card's Risks / Notes.
- **B. DR-99 B scope read as "the pick lists that name now-valid ids".** The QA-only
  `tests/phase-02/f06-advice-adjustment-agent-schemas/f06-property.test.ts` extension needed **four** bad-id
  pick lists, not the two DR-99 B named: `adjustment.type` and `proposal.type` also named now-valid ids and
  would fail the seeded sweep. Ruled within the authorized QA-only extension — value lists only, seeds,
  case counts, families, bounds, `issueAt` paths and the determinism arms byte-identical, no assertion
  deleted/lowered/skipped, developer did not touch the file. **PM omission** (the DR-99 B enumeration was
  under-inclusive), recorded not hidden. Any other pin change still needs PM.
- **C. Other notes accepted**: `tests/f01/lib.mjs` untouched with a local `PACKAGE_DEPENDENCY_ALLOWLIST`
  in `workspace-contract.test.mjs` (the phase-end re-pin pass may consolidate); dev report's 44 colocated
  coach-engine tests vs measured 43 (report arithmetic only, no test missing); DR-99 A observed resolved
  (`agent.test.ts` 52/52, root 2649/2649); build baseline 973.39 → 973.70 KiB recorded, no byte-count pin,
  the phase-end pass owns the baseline.
- **D. F01 commit AUTHORIZED** — `B-08-01`; explicit paths only, never `git add -A`
  (`.commandcode/taste/taste.md` and `.openidea/` stay out). Fresh-clone re-check rides on DR-98's **one**
  phase-end pass; Phase 08 moves to **F02 of four**, rework loop 0, not blocked. PM made no code, test,
  config or git write.

## DR-101: F02 gate — SEND BACK (rework loop 1), R-01/R-02 rework instructions, scope and records

Gate `docs/reports/phase-08/features/F02-rules-r01-r14-gate.md`. QA verdict **FAIL**, **0 blocker /
2 major / 0 minor**; 5 deterministic red QA tests (`f02-r04-easy-hr-high` triggers + edge,
`f02-r06-easy-too-fast` triggers, `f02-r12-easy-trend` triggers, `f02-r10-strength-conflict` soreness-1;
F02 suite 48 tests, runner 20 files / 98, 93 passed / 5 failed ×2); QA's pre-authorized guard pins
applied (`f02-source-pins.test.mjs` `stripComments()` 22/22 ×2; `workspace-contract.test.mjs` additive
30-file `src/rules` arm 59/59 ×2) and accepted; root install/lint/format 0, typecheck 8 `Done`, `pnpm
test` 131 files / 2696 ×2 `NODE_ENV`, build 0 (precache 8 / 973.70 KiB). Both defects are production
defects in `packages/coach-engine/src/rules/rule-helpers.ts`; no REQ, AC, interface, cap or threshold
moves.

- **A. Gate = SEND BACK, rework loop 1 (the one rework permitted for F02).** `D-08-F02-1` (major,
  REQ-F02-5/6/9, AC-F02-3/4): session/activity classification is slot-first — `isQualitySession` is
  true whenever `slot === 'quality'` and `classifyActivity` tests it before `kind`, while
  `plannedSessionSlotSchema` has only `quality | long | strength`; the built-in template's easy/strides
  session `q-base-strides` (`slot: 'quality', kind: 'easy'`, `templates/marathon-2day-v1.json:30-33`)
  therefore classifies quality, R04/R06/R12 stay silent on matched easy runs, and R02/R05/R10/R13 share
  the root. `D-08-F02-2` (major, REQ-F02-8, AC-F02-5, Review §6.2 R10 update):
  `followUpsForStrengthSession` links a review only when `review.plannedSessionId === session.id` (the
  logged `StrengthSession` id) or, when the review has no planned id, same date + template; real
  strength reviews store the **planned** session id (`packages/shared/src/review/schemas.ts:286`,
  `apps/web/src/reviews/pending.ts:162-172`), so the `legSoreness < 2` suppression never applies; the
  colocated dev test passed only because its fixture set `review.plannedSessionId = session.id`.
- **B. Rework instruction R-01 (classification by `kind` first).** In `rule-helpers.ts`, one kind-first
  classifier over `PlannedSession`: normalise `kind = trim().toLowerCase()`; order **strength** (slot
  `strength` or kind contains `strength`) → **long** (kind contains `long`) → **quality** (kind matches
  `/(quality|tempo|threshold|interval|repetition|cruise|strides|race|test|time_trial)/`) → **easy**
  (kind contains `easy`) → **fallback to `slot`** only for an unrecognised kind label
  (`long` → long, `quality` → quality, else easy). `isQualitySession` / `isLongSession` read the
  classifier; `{slot:'quality', kind:'easy'}` is **easy**; `{quality,'quality'}` and
  `{quality,'race'|'test'|'time_trial'}` stay quality; `{long,'long'}` stays long; `{strength,'strength'}`
  is strength. `classifyActivity`: matched session → its class; a matched strength session is not a run
  class → falls through to the note-marker path; unmatched unchanged. Effects that must hold: R04/R06/R12
  see matched kind-easy as easy; R02 no longer flags a missed kind-easy/strides session; R05 excludes
  kind-easy runs; R13 does not warn on a Saturday kind-easy/strides run; R10 does not treat a kind-easy
  planned session as the quality conflict target; R03 unchanged.
- **C. Rework instruction R-02 (R10 follow-up link by planned session id).** In
  `followUpsForStrengthSession`, link a live strength review to the logged strength session when
  `session.plannedSessionId !== null && review.plannedSessionId === session.plannedSessionId`, or fall
  back (unchanged) when `review.plannedSessionId === null` and the review has the same local `date` and
  `template`; **remove** the `review.plannedSessionId === session.id` clause (a review carrying the
  logged record id must not link). Downstream unchanged: linked follow-ups sorted date then id, latest
  `legSoreness` `>= 2` warns / `< 2` suppresses, no linked follow-up → 48 h assumption warns. The dev
  colocated `r10-strength-conflict.test.ts` fixture must be rebuilt to the real shape (logged session and
  review share the same non-null planned session id) plus a negative row for the old wrong-id fixture.
- **D. Allowed Files (rework loop 1, a subset of the card's list):**
  `packages/coach-engine/src/rules/rule-helpers.ts`, `rule-helpers.test.ts`,
  `r02-missed-quality.test.ts`, `r04-easy-hr-high.test.ts`, `r05-quality-too-slow.test.ts`,
  `r06-easy-too-fast.test.ts`, `r10-strength-conflict.test.ts`, `r12-easy-trend.test.ts`,
  `r13-back-to-back.test.ts`, and `docs/reports/phase-08/features/F02-rules-r01-r14-dev-report.md`
  (§"Rework Round 1"). Not allowed: any rule module `r01…r14*.ts`, `config.ts`, `index.ts`,
  `packages/shared|fitness|planner|storage`, `apps/**`, `db/`, `templates/`, root configs, `tests/**`
  (QA's applied pins stay QA-owned), cards, QA reports, PM docs. If a rule module appears to need an
  edit, the developer stops and reports.
- **E. Rework acceptance:** the 5 red QA tests flip PASS **unedited** → F02 48/48, runner 20 files / 98,
  F02 guard 22/22, workspace-contract 59/59; colocated coach-engine suite green with added rows; root
  install/lint/format 0, typecheck 8 `Done`, `pnpm test` 131 files / 2696+ ×2 `NODE_ENV`, build green;
  purity, determinism, non-mutation, threshold sourcing and the exact 30-file `src/rules` tree and
  barrel unchanged. QA re-verifies, then PM re-gates F02. If rework 1 does not close both defects, F02
  escalates (rework budget spent).
- **F. Rulings on dev-reported items:** `ENGINE_CONFIG` threshold gap — **ACCEPT AS-IS** for F02 (all
  R01–R14 numbers live once in the frozen `RULE_THRESHOLDS` in `rule-helpers.ts`, overlapping values read
  from `ENGINE_CONFIG`, no magic thresholds in rule files; `B-08-06`, owner a later config pass); dev's
  "lint/format blocked outside scope" is not reproducible (QA ran root `pnpm lint` / `format:check` clean)
  — record only (`B-08-07`, closed). QA's two applied guard-pin updates accepted exact/additive.
- **G. Commit:** F02 is **uncommitted** and **no commit is authorized** while SEND BACK (`B-08-05`); F01's
  ACCEPT and `B-08-01` stand. F03/F04 are not opened. Phase 08 stays `in_progress`, current feature F02,
  **rework loop 1**, not blocked, no escalation open. PM made no code, test, config or git write; this
  record touches only the gate, `state.md`, `status.md`, `backlog.md`, this file, and
  `memory-bank/{activeContext,progress}.md`.

## DR-102: F02 gate (round 2) — ACCEPT, rework loop 1 spent and closed, F02 commit authorized, next F03

- **A. Decision.** F02 is **ACCEPT** at round 2. QA re-verification: **PASS**, **0 blocker / 0 major / 0
  minor**, **AC-F02-1 … AC-F02-7 all PASS**. Rework loop **1** (the one permitted for F02) is spent and
  **closed**; both round-1 major defects are **CLOSED**, no new defect, **no escalation**. No REQ, AC,
  interface, cap or threshold moved. PM made no code, test, config or git write and did not re-run QA's
  suites.
- **B. `D-08-F02-1` closed (R-01).** `rule-helpers.ts` no longer tests `slot` before `kind`:
  `classifySession` = strength (`slot === 'strength'` or kind contains `strength`) → long (kind contains
  `long`) → quality (`/(quality|tempo|threshold|interval|repetition|cruise|strides|race|test|time_trial)/i`)
  → easy (kind contains `easy`) → slot fallback only for an unrecognised kind label; `isQualitySession` /
  `isLongSession` derive from it; `classifyActivity` maps a matched session to its run class and lets a
  matched strength session fall through to the note-marker path. The built-in easy/strides session
  (`{slot:'quality', kind:'easy'}`, `q-base-strides`) is **easy**; race/test/time_trial stay quality;
  R04/R06/R12 now act on matched easy runs, R02/R05/R13/R10 no longer mistreat them, R03 unchanged.
- **C. `D-08-F02-2` closed (R-02).** `followUpsForStrengthSession` links a live strength review by equal
  non-null `plannedSessionId` (link a), else by `review.plannedSessionId === null` + same local date +
  template (link b, unchanged); the `review.plannedSessionId === session.id` clause is removed. Downstream
  unchanged (sorted date then id, latest `legSoreness` `>= 2` warns / `< 2` suppresses, no linked follow-up
  → 48 h assumption warns). Dev R10 fixture rebuilt to the real shape plus a wrong-id negative row.
- **D. Scope verified (QA, not re-run by PM).** Production change confined to
  `packages/coach-engine/src/rules/rule-helpers.ts`; dev colocated tests exactly the 8 allowed files (+11
  rows, 90 → 101); **all 14 rule modules untouched**; no `src/index.ts`, `config.ts`, `types.ts`, F01
  pipeline, other package, `apps/**`, `db/`, `templates/`, root config or `pnpm-lock.yaml` change;
  `tests/**` QA-owned and byte-identical between rounds (hashes in the QA report); `src/rules` still the
  exact 30-file tree; barrel unchanged (no new symbol).
- **E. Evidence accepted at this gate (not re-run by PM).** **5 previously red QA tests PASS unedited**
  (R04 triggers + edge, R06 triggers, R12 triggers, R10 soreness-1); F02 acceptance **15 files / 48 tests**
  (cap 50) + **1** `node --test` guard file 22/22; phase-08 runner **20 files / 98 tests ×2** (F01 50/50,
  F02 48/48); F02 source pins **22/22 ×2**; `tests/f01/workspace-contract` **59/59 ×2**; coach-engine
  colocated **20 files / 101 tests**; F01 source pins 11/11, `tests/f01` scope-boundary + clean-clone
  20/20, f04 dependency-contract 9/9, phase-02 f06 132/132 + source scan 30/30, phase-02 f01
  workspace-manifest 13/13; root `pnpm install --frozen-lockfile` / `lint` / `format:check` 0,
  `pnpm typecheck` **8** `Done`, `pnpm test` **131 files / 2707 tests** ×2 `NODE_ENV`, `pnpm build` 0
  (precache 8 / 973.70 KiB).
- **F. Rulings.** QA's applied pre-authorized guard pins **ACCEPTED** (exact/additive; before → after in
  the QA report; nothing deleted, lowered or skipped; `tests/f01/lib.mjs` untouched). **`B-08-06`
  (`ENGINE_CONFIG` threshold gap) stays ACCEPT AS-IS** — not reopened by the rework; owner a later F01/PM
  config pass. **`B-08-07` closed** (root lint/format clean in both QA rounds). QA's by-catch re-runs
  (phase-02 f06, f04 dependency contract) recorded only.
- **G. Commit (`B-08-08`).** F02 is uncommitted at gate time; **commit is AUTHORIZED**:
  `phase-08: rules R01-R14 [F02]` with **explicit paths only, never `git add -A`** —
  `packages/coach-engine/src/rules/**` (the exact 30 files), `tests/phase-08/f02-r01-r14/**` (19 QA
  files), `tests/f01/workspace-contract.test.mjs`, the F02 reports, `docs/reports/phase-08/{state.md,
  time-log.md}`, and the PM doc updates (`docs/reports/{decisions.md,status.md,backlog.md}`,
  `memory-bank/{activeContext,progress}.md`). `.commandcode/taste/taste.md` and `.openidea/` stay out; if
  the F01 commit (`B-08-01`) has not landed it runs first under its own authorization and F01 files are
  not folded into the F02 commit. F02's fresh-clone re-check rides on DR-98's **one** phase-end pass,
  not claimed here. `B-08-05` (rework) closed.
- **H. Position.** Phase 08 stays `in_progress`, **F01 and F02 ACCEPT**, current feature **F03**
  (`features/F03-readiness-and-r15-r22.md`, not opened), F02 rework budget spent and closed, not blocked,
  no escalation open, F04 not opened. Nothing merged, no tag, no deploy or secret command, no
  `OWNER_APPROVED.md`. This record touches only the gate, `state.md`, `status.md`, `backlog.md`, this
  file, and `memory-bank/{activeContext,progress}.md`.

## DR-103: F03 pre-gate — two phase-08 QA source pins QA-owned for exact/stricter F03 updates

- **A. Decision.** PM authorizes **QA-only, exact/stricter** updates to the two **phase-08** QA guard
  files that F03 legitimately moves: `tests/phase-08/f01-engine-foundation/f01-source-pins.test.mjs`
  and `tests/phase-08/f02-r01-r14/f02-source-pins.test.mjs`. Raised by the developer/QA flag (F03 dev
  report "Known Gap / PM-QA Action" item 2; the developer touched neither). The F01/F02 cards froze
  these pins against the F01 flat `src` set + the exact 30-file F02 `src/rules` tree and the six-name
  F01 barrel; F03's REQ-F03-1 (`readiness.ts`), REQ-F03-2 (8 R15–R22 rule files) and REQ-F03-11
  (additive barrel `computeReadiness`) move exactly those numbers, so this is stale QA-owned pin debt,
  not a defect. Neither pin was named in the F03 card — PM omission recorded here.
- **B. Authorized arms (exact/stricter only).** Barrel runtime surface **6 → 7** (`computeReadiness`)
  plus the readiness barrel/types arm (`ReadinessResult`, `ReadinessStatus`, `ReadinessReason` where
  the pin enumerates them); flat `src` file set **11 → 13** (`readiness.ts`, `readiness.test.ts`);
  flat `src/rules` exact inventory **+18** — the 8 R15–R22 rule pairs (`r15-pain-escalation` …
  `r22-low-feel-streak`) and `strength-helpers.ts`/`strength-helpers.test.ts` (dir now 48 files: 22
  rule pairs + `rule-helpers` pair + `strength-helpers` pair). Exact arrays (`F01_SRC_FILES`,
  `EXPECTED_RUNTIME_EXPORTS`, `EXPECTED_BARREL_RUNTIME`) are updated **in place** with
  `deepStrictEqual` kept; only the arms that actually fail are edited. The F02-only arms stay intact:
  R01–R14 ids/codes/why contract, rules purity scan, threshold sourcing, flat-rules-dir, and "no
  `./rules` re-export" (F03 adds no re-export from `./rules`; `computeReadiness` is a direct
  `./readiness` re-export).
- **C. Bounds.** Nothing deleted, lowered, skipped, regex-widened or replaced by a looser assertion;
  no new guard file; no other arm relaxed. Only those two files — `tests/phase-08/f03-readiness-r15-r22/**`
  and `tests/fixtures/phase-08/**` stay F03 QA's own. `tests/f01/workspace-contract.test.mjs`
  coach-engine `src` file-set + per-file import-allowlist arms stay pre-authorized **additively**
  (DR-96/DR-98, F03 card) and are not widened by this record; `tests/f01/lib.mjs`, any other
  `tests/**` file (incl. `tests/phase-02/**`, `tests/f04/**`), any production file, config, manifest or
  lockfile stay out. No REQ, AC, interface, threshold or cap moves.
- **D. QA instruction.** In the F03 QA round, apply both pins **before** running the gates and report a
  before → after diff per arm (failing → passing counts) plus green F03 suite, `f01/f02-source-pins`,
  `tests/f01/workspace-contract` and the root gauntlet (`install`/`lint`/`format:check`/`typecheck`/
  `test` ×2 `NODE_ENV`/`build`). The developer edits neither pin.
- **E. Carried, not ruled here.** F03 dev report Known Gap 1 (`LOWER_BODY_EXERCISE_PATTERN` lives in
  `rules/strength-helpers.ts`; `config.ts` has no key and is outside F03 Allowed Files) and gap 3
  (`pnpm format:check` red on 12 untracked QA-owned `tests/phase-08/f03-*` files) go to the F03 gate /
  QA round; no ruling and no backlog item now.
- **F. Position.** Phase 08 stays `in_progress`, **F01 and F02 ACCEPT**, current feature **F03**
  (developer delivered, QA round pending; F03 card QA-owned line + Pre-authorized QA Pins amended).
  `B-08-01` (F01 commit) and `B-08-08` (F02 commit) stand; `B-08-06` open as-is. F04 not opened; not
  blocked; no escalation open. Nothing merged, no tag, no deploy or secret command, no
  `OWNER_APPROVED.md`. PM made no code, test, config or git write; this record touches only this file,
  the F03 card, `state.md`, `status.md` and `memory-bank/{activeContext,progress}.md`.

## DR-104: F03 gate — ACCEPT (rework loop 0), config/pattern rulings, F03 commit authorized, next F04

- **A. Decision.** F03 is **ACCEPT at rework loop 0**. QA verdict **PASS**, **0 blocker / 0 major / 0
  minor**, **AC-F03-1 … AC-F03-9 all PASS**. No rework loop consumed for F03 (budget unspent). No REQ,
  AC, interface, cap or threshold moved. PM made no code, test, config or git write and did not re-run
  QA's suites. Gate: `docs/reports/phase-08/features/F03-readiness-and-r15-r22-gate.md`.
- **B. Evidence accepted (not re-run by PM).** `computeReadiness` green/amber/red with the §6.1 arms and
  the exact reason codes/order, plus the eight rules `r15` … `r22` with exact ids/codes/plain `why`,
  `rules/strength-helpers.ts` shared by R18–R21, and the additive barrel export (`computeReadiness`;
  readiness types unchanged in the type-only re-export); F03 acceptance **12 files / 49 tests ×2** (cap
  50) + **1** guard file 17/17 ×2; phase-08 runner **32 files / 147 tests ×2** (F01 50, F02 48, F03 49);
  F01 source pins **11/11 ×2**, F02 source pins **22/22 ×2**, `tests/f01/workspace-contract` **59/59 ×2**;
  coach-engine colocated **30 files / 156 tests** (was 101); root `install --frozen-lockfile` / `lint` /
  `format:check` 0, `typecheck` **8** `Done`, `pnpm test` **141 files / 2762 tests** ×2 `NODE_ENV`
  (unset, `production`), `build` 0 (precache 8 / 973.70 KiB, unchanged); `tests/f04/dependency-contract`
  9/9, `tests/f01/scope-boundary` 7/7.
- **C. DR-103 pins ACCEPTED.** QA applied both phase-08 QA source pins exact/stricter (barrel runtime
  **6 → 7** + readiness types; flat `src` **11 → 13**; `src/rules` exact **48**-file inventory) and the
  pre-authorized `workspace-contract` arm (13 `src` + 48 `src/rules` + import allowlist), before → after
  per arm in the QA report; every `deepStrictEqual` exact set kept; nothing deleted, lowered, skipped or
  regex-widened; F02-only arms intact; `tests/f01/lib.mjs` untouched.
- **D. Rulings on dev-reported gaps.** Known Gap 1 — `LOWER_BODY_EXERCISE_PATTERN` lives once in
  `rules/strength-helpers.ts` with no `ENGINE_CONFIG` key (`config.ts` is F01-owned and outside F03
  Allowed Files): **ACCEPT AS-IS → `B-08-09`**, owner a later F01/PM config pass (same class as
  `B-08-06`), not a rework. The F03 spec-silent numbers held in two frozen module-local objects
  (`REVIEW_SERIES_THRESHOLDS` in `readiness.ts`, `STRENGTH_THRESHOLDS` in `strength-helpers.ts`):
  **ACCEPT AS-IS**, extending **`B-08-06`** (F02's `RULE_THRESHOLDS` precedent — one edit point, no
  magic threshold inside a rule body, everything in `ENGINE_CONFIG`/`REVIEW_CONFIG` read from there).
  Known Gap 3 (`pnpm format:check` red on 12 untracked QA-owned F03 test files): **CLOSED**, QA
  formatted its own files (whitespace only), root `format:check` 0 in both runs. `tests/f01/clean-clone`
  not run in the F03 pass (timed out at 30 s, not claimed): the fresh clone and the full Phase 01–08
  regression ride on DR-98's **one** phase-end pass.
- **E. Commit (`B-08-10`).** F03 is uncommitted at gate time; **commit AUTHORIZED**:
  `phase-08: readiness and rules R15-R22 [F03]` with **explicit paths only, never `git add -A`** —
  `packages/coach-engine/src/{readiness.ts,readiness.test.ts,index.ts,index.test.ts}`, the **18**
  `packages/coach-engine/src/rules` F03 files (`r15-pain-escalation` … `r22-low-feel-streak` pairs +
  `strength-helpers{,.test}.ts`), `tests/phase-08/f03-readiness-r15-r22/**` (16 QA files),
  `tests/phase-08/f01-engine-foundation/f01-source-pins.test.mjs`,
  `tests/phase-08/f02-r01-r14/f02-source-pins.test.mjs`, `tests/f01/workspace-contract.test.mjs`, the F03
  reports, `docs/reports/phase-08/{state.md,time-log.md}`, and the PM doc updates
  (`docs/reports/{decisions.md,status.md,backlog.md}`, `memory-bank/{activeContext,progress}.md`).
  `.commandcode/taste/taste.md` and `.openidea/` stay out. If the F01 (`B-08-01`) or F02 (`B-08-08`)
  commit has not landed, run it first under its own authorization; do not fold F01/F02 files into the
  F03 commit (`workspace-contract.test.mjs` carries both F02's 30-file arm and F03's 13/48 pin —
  whichever commit lands first takes its own edit). F03's fresh-clone re-check rides on the DR-98
  phase-end pass, not claimed here.
- **F. Position.** Phase 08 stays `in_progress` — **F01, F02 and F03 ACCEPT**, current feature **F04**
  (`features/F04-evaluate-property-integration.md`, not opened), F04 rework loop 0, not blocked, no
  escalation open. F04 carries `B-08-04` (repeat_week pace exemption, AC-F04-4), `B-08-06`/`B-08-09`
  (config pass, non-blocking) and the DR-98 phase-end pass. Nothing merged, no tag, no deploy or secret
  command, no `OWNER_APPROVED.md`. This record touches only the gate, `state.md`, `status.md`,
  `backlog.md`, this file, `time-log.md` and `memory-bank/{activeContext,progress}.md`.

## DR-105: F04 gate — ACCEPT (rework loop 0), all four features ACCEPT, `B-08-04` closed, F04 commit authorized, next the DR-98 phase-end pass

- **A. Decision.** F04 is **ACCEPT at rework loop 0**. QA verdict **PASS**, **0 blocker / 0 major / 0
  minor**, **AC-F04-1 … AC-F04-9 all PASS**; **17** Vitest acceptance tests (3 files, cap 50) + **1**
  `node --test` guard file 10/10, and the **10,000-case** seeded property suite. No rework loop consumed
  for F04 (budget unspent). **All four Phase 08 features are now ACCEPT** (F01 DR-100, F02 DR-102, F03
  DR-104, F04 here). No REQ, AC, interface, cap or threshold moved. PM made no code, test, config or git
  write and did not re-run QA's suites. Gate:
  `docs/reports/phase-08/features/F04-evaluate-property-integration-gate.md`.
- **B. Evidence accepted (not re-run by PM).** `RULES` = frozen 22-entry registry in exact `R01…R22`
  order (unique non-empty id/code/why, module-load completeness check); `evaluate` returns exactly
  `{ advice, adjustments }`, runs every rule in registry order with the same context, id-ordered,
  deterministic, pure, non-mutating, fail-closed `RangeError` on malformed `now`/required context; final
  barrel relative-only with the exact **9**-name runtime surface (`ENGINE_CONFIG`, `proposeAdjustment`,
  `validateAdjustment`, `applyAdjustment`, `undoAdjustment`, `AdjustmentValidationError`,
  `computeReadiness`, `evaluate`, `RULES`), no individual rule export. Property suite (mulberry32, ≤ 10
  `it` blocks): every `validateAdjustment`-accepted draft applied via `applyAdjustment` keeps all
  guardrails (weekly +10 %/template cap +0.11 km, race date immutable, past/horizon sessions
  byte-identical, mutable-window containment, one per rolling 7 days unless red, no
  faster-than-allowance target); no `strength_increase_weight`/`strength_add_set` survives
  `peak`/`taper`, red readiness or a pain alert; 12-step red-readiness sequences keep every guardrail
  with `undoAdjustment` restoring each step; `computeReadiness` deterministic; repeated `evaluate`
  deep-equal on deep-frozen inputs. Suites: F04 acceptance **3 files / 17 tests ×2** + guard **10/10
  ×2**; phase-08 runner **35 files / 164 tests** (F01 50, F02 48, F03 49, F04 17); F04 pins 10/10, F01
  pins **11/11 ×2**, F02 pins **22/22 ×2**, F03 pins **17/17 ×2**, `tests/f01/workspace-contract`
  **59/59 ×2**, `tests/f04/dependency-contract` 9/9, `tests/f01/scope-boundary` 7/7; coach-engine
  colocated **32 files / 163 tests** (was 156); root `install --frozen-lockfile` / `lint` /
  `format:check` 0, `typecheck` **8** `Done`, `pnpm test` **143 files / 2769 tests** ×2 `NODE_ENV`
  (unset, `production`), `build` 0 (precache 8 / 973.70 KiB, unchanged).
- **C. QA's applied pre-authorized pins ACCEPTED.** Barrel runtime **7 → 9** (`+ RULES`, `+ evaluate`) in
  `f01/f02/f03-source-pins.test.mjs` (11/11, 22/22, 17/17 ×2 after 10/11, 19/22, 15/17); flat `src`
  **13 → 15** (`evaluate{,.test}.ts`); `src/rules` **48 → 50** exact (`registry{,.test}.ts`); the
  "no `./rules` re-export" arm in `f02`/`f03` tightened to "exactly one `./rules` module =
  `./rules/registry`, exporting only `RULES`"; `workspace-contract.test.mjs` coach-engine `src` 15 +
  `src/rules` 50 + import allowlist (`57/59 → 59/59`). Before → after per arm in the QA report; every
  `deepStrictEqual` exact set kept; nothing deleted, lowered, skipped or regex-widened; F02/F03-only
  arms intact; `f04-source-pins.test.mjs` green unedited; `tests/f01/lib.mjs` untouched. Scope held:
  `src` **15** flat + **50** `src/rules`; dev wrote only the F04 Allowed Files; QA wrote only
  `tests/phase-08/f04-evaluate-integration/**` (7 files), the four pre-authorized guard pins and its
  report; no other package, `apps/**`, `db/`, `templates/`, root config or `pnpm-lock.yaml` change.
- **D. Rulings.** REQ-F04-3 (rule `AdjustmentDraft`s returned unchanged, no `proposeAdjustment`-equivalent
  normalization; `validateAdjustment`/`applyAdjustment` remain the caller's step): **ACCEPT as
  documented** — the card's own ruling, confirmed in the dev report and exercised by the property suite.
  **`B-08-04` CLOSED** — the QA suite carries the DR-100 A `repeat_week` pace/intensity exemption inside
  the 10,000-case guardrail sweep while weekly volume, race date, one-per-week and past freeze stay
  asserted, and **no copied target faster than the allowance was shown**, so F01 does not reopen.
  `B-08-06` and `B-08-09` **unchanged, open, non-blocking** (later F01/PM config pass); F04 adds no new
  module-local threshold object. `tests/f01/clean-clone.test.mjs` not run, no mutation testing, no
  timezone matrix — **record only** per DR-98 caps; the fresh clone and the full Phase 01–08 regression
  ride on the **one** phase-end pass.
- **E. Commit (`B-08-11`).** F04 is uncommitted at gate time; **commit AUTHORIZED**:
  `phase-08: evaluate, rule registry, final barrel [F04]` with **explicit paths only, never
  `git add -A`** — `packages/coach-engine/src/{evaluate.ts,evaluate.test.ts,rules/registry.ts,
  rules/registry.test.ts,index.ts,index.test.ts}`, `tests/phase-08/f04-evaluate-integration/**` (7 QA
  files), `tests/f01/workspace-contract.test.mjs`,
  `tests/phase-08/f01-engine-foundation/f01-source-pins.test.mjs`,
  `tests/phase-08/f02-r01-r14/f02-source-pins.test.mjs`,
  `tests/phase-08/f03-readiness-r15-r22/f03-source-pins.test.mjs`,
  `docs/reports/phase-08/features/F04-evaluate-property-integration{,-dev-report,-test-report,-gate}.md`,
  `docs/reports/phase-08/{state.md,time-log.md}`, `docs/reports/{decisions.md,status.md,backlog.md}`,
  `memory-bank/{activeContext,progress}.md`. `.commandcode/taste/taste.md` and `.openidea/` stay out.
  F01/F02/F03 commits have landed (`51dc69d`, `d6c8c29`, `89f9de7`); F04 is the last feature commit of
  the phase. F04's fresh-clone re-check rides on the DR-98 phase-end pass, not claimed here.
- **F. Next — the DR-98 phase-end pass, `B-08-12` (one pass).** No feature remains. QA runs exactly one
  pass: **(1)** one cross-phase guard re-pin pass (`B-08-02`'s optional `tests/f01/lib.mjs` consolidation
  in scope; exact sets kept, nothing weakened); **(2)** one fresh `git clone` outside the repo at the
  F01–F04 HEAD; **(3)** one full Phase 01–08 regression (root `install --frozen-lockfile`, `lint`,
  `format:check`, `typecheck` **8** `Done`, `test` in all four `NODE_ENV` values, `build`, `tests/f01…f07`
  with build-bearing suites sequential per `B-03-05`, `tests/f04`, the phase-02/03/04 runners isolated,
  the phase-08 runner, every `node --test` claim with zero `not ok`, `tests/f01/clean-clone.test.mjs`
  green); **(4)** one PM `phase-report.md` + `phase-gate.md`, then **stop for owner review**
  (`awaiting_owner`). No milestone tag (`m1-ready` only after Phase 11 owner approval), no merge, no
  deploy or secret command, no `OWNER_APPROVED.md`. That one clone closes the fresh-clone half of
  `B-08-01`, `B-08-08`, `B-08-10` and `B-08-11`.
- **G. Position.** Phase 08 stays `in_progress` — **F01, F02, F03 and F04 ACCEPT (all four features)**,
  rework loops spent 0 on F01/F03/F04 and 1-and-closed on F02, not blocked, no escalation open. Open
  backlog: `B-08-11` (F04 commit), `B-08-12` (phase-end pass), `B-08-06`/`B-08-09` (config pass, as-is),
  `B-08-02` (optional `lib.mjs` consolidation); `B-08-04` closed. Nothing merged, no tag, no deploy or
  secret command, no `OWNER_APPROVED.md`. This record touches only the gate, `state.md`, `status.md`,
  `backlog.md`, this file, `time-log.md` and `memory-bank/{activeContext,progress}.md`.

## DR-106: Phase 08 gate — regression PASS WITH NOTES, owner gate REQUIRED, state `awaiting_owner`

- **A. Gate result (2026-12-23).** Phase 08 (`phase-08-engine`, HEAD `e1cc151` — `phase-08: guard
  allowlist consolidation and phase regression report [gate]`) is **COMPLETE and stopped for owner
  review**: **4/4 features ACCEPT** (F01 DR-100, F02 DR-102 at rework loop 1 — spent and closed, F03
  DR-104, F04 DR-105; rework loops spent 0 on F01/F03/F04), **0 blocker / 0 major / 0 minor open**, not
  blocked, no escalation open. Records `docs/reports/phase-08/phase-report.md` and `phase-gate.md`;
  state `docs/reports/phase-08/state.md` → **`awaiting_owner`**; owner action **`OA-11`**.
- **B. Regression (`docs/reports/phase-08/phase-regression-report.md`) — PASS WITH NOTES, 0 product
  defects.** The single DR-98 pass (`B-08-12`): one guard re-pin consolidation (`B-08-02` — 2 test
  files, `+22/−17`, exact/stricter, allowed sets identical, `tests/f01` 79/79 before and after),
  committed at `e1cc151` (`B-08-13` opened and closed); one fresh clone outside the repository at
  `2166311` (`git status --porcelain` 0 lines before the first command; `tests/f01/clean-clone.test.mjs`
  green); one full Phase 01–08 regression. Root: install/lint/format/e2e 0, `typecheck` **8** `Done`,
  `pnpm test` **143 files / 2769 tests ×4 `NODE_ENV`**, `build` 0 (precache 8 / **973.70 KiB**);
  guards `tests/f01…f07` **516** + `tests/phase-02…08` **805** = **1321 `node --test` assertions, zero
  `not ok`**; isolated runners phase-03 **742**, phase-04 **1100**, phase-05 **553**, phase-06 **142**,
  phase-07 **184**, phase-08 **164**, phase-02 **47 / 2372** green in 4 of 6 isolated re-runs and in
  the working tree. **`D-08-R-01` is a note, not a defect** (the pre-existing phase-02
  `f10-merge-property` 10,000-case test exceeds Vitest's 5000 ms default under host load — 980 ms alone
  and the file 6/6 in 1.01 s; no test/config/assertion changed; recommendation recorded for a later
  QA/config pass). **No requirement, AC, interface, threshold, tolerance, cap or guardrail was moved or
  lowered.**
- **C. Acceptance.** All 8 Phase 8 acceptance rows PASS (`phase-report.md`): R01–R14; the adjustment
  pipeline + guardrails; R15–R22 + readiness §6.1; `evaluate` + the 22-entry registry + the 9-name
  barrel; the 10,000-case seeded property suite; no strength increase in `peak`/`taper`/red
  readiness/pain; no AI, no UI, no network, no new dependency (workspace links only); barrel purity and
  source pins.
- **D. Backlog at the gate.** **Closed:** `B-08-13`, `B-08-12`, `B-08-02`, `B-08-01`, `B-08-08`,
  `B-08-10`, `B-08-11` (commit + clone half each), `B-08-03`, `B-08-04`, `B-08-05`, `B-08-07`.
  **Open, non-blocking:** `B-08-06` (`ENGINE_CONFIG` threshold gap), `B-08-09`
  (`LOWER_BODY_EXERCISE_PATTERN`) — owner a later F01/PM config pass — and **`B-08-14`** (new:
  `README.md` stale — still says "no UI flow, local database, activity import, rule engine evaluation …
  ships yet" and "no rules or `evaluate` yet"; documentation drift only; owner a later README refresh
  card, with the usual QA-only exact pin adaptation for the README guards). Carried Phase 01–07 items
  stay open; no earlier item reopens.
- **E. Owner gate.** **REQUIRED**; state **`awaiting_owner`**; **`OA-11`** opened (accept or override
  DR-95 … DR-105 incl. the `ENGINE_CONFIG` thresholds gap, the `repeat_week` exemption and the
  REQ-F04-3 draft pass-through; acknowledge `B-08-06`, `B-08-09`, `B-08-14`, the `D-08-R-01` note and
  the time-log result). **No `OWNER_APPROVED.md`, no merge, no tag, no deploy or secret command.**
- **F. Time.** Measured wall span `2026-12-23 12:29:59` → closeout `2026-12-23 16:52:35` (+07:00) =
  **4 h 22 min 36 s**, same day, no overnight gap — the 11 h combined Phase 08 + Phase 10 cap is not
  exceeded; logged rows `12:29:59` → `16:23:30` = 3 h 53 min 31 s. Active time **not certifiable**
  (PM rows 27 min 36 s from ISO stamps; dev/QA rows wall spans only; 3 rows still carry `~` estimate
  starts — an `execution-rules.md` deviation of the `B-07-16` class, recorded not hidden; the QA
  phase-end tail has no row). No smaller active figure is claimed.
- **G. Position.** Phase 08 **COMPLETE, `awaiting_owner`**; next action is the owner review. PM made
  no code, test, config or git write. This record touches only the phase report/gate, `state.md`,
  `status.md`, `backlog.md`, `owner-actions.md`, `time-log.md`, this file and
  `memory-bank/{activeContext,progress}.md`.

## DR-107: Phase 09 scope and card split — onboarding + dashboard UI + 7E, UI only, four cards

- **A. Scope (2026-12-23).** Phase 09 is the M1 UI phase: `apps/web` only. In scope: onboarding wizard
  steps 1-6 (goal, current fitness, availability, feasibility, template pick/upload + preview +
  validation, plan preview), the screens Home, Plan, Activity detail, Trends, Strength log, Fitness,
  Settings, **Advice** (rule-based, replaces the Coach tab per roadmap §4), the Review 7E displays
  (Plan/Activity review markers; Trends felt-strength/RPE chart, pain map + timeline, challenge
  frequency, per-exercise progress, readiness history; Advice tab with why + Accept/Reject/Undo; the
  optional Sunday weekly review card), and a labelled Appendix A demo profile. **Out of scope, by
  decision not omission:** Coach/AI tab, any AI call, gateway URL or AI setting (`FLAGS.ai_coach`
  stays `false`), steps 7-9 of the wizard (Drive, Calendar, AI), Phase 11's demo-data generator,
  `packages/**`, `apps/api/**`, `db/**`, `templates/**`, `README.md`.
- **B. Cards (4, sequential F01 → F02 → F03 → F04, each its own gate, rework budget 3).**
  **F01** app foundation (3 workspace links, `AppServices` seam + resource hook, route tree/nav, UI
  primitives + translation, `ai_coach` flag, real Settings screen, `HomePage` render-body fix
  `B-07-07`). **F02** onboarding wizard 1-6 + Fitness screen (edit results, re-baseline preview) +
  demo profile. **F03** Home + Advice tab + engine integration (context builder, `evaluate` → advice
  and adjustment records, Accept/Reject/Undo with diff). **F04** Plan, Activity detail, Strength log,
  Trends and the 7E displays + Sunday weekly review card. QA authoring runs in parallel with each
  developer build (`execution-rules.md`).
- **C. Owner-overridable.** Every clause above is owner-overridable at the phase review (`OA-12`).

## DR-108: Phase 09 dependencies — three internal workspace links in `apps/web`, **no new external dependency**

- **A. Added (workspace only, `workspace:*`).** `apps/web/package.json` gains `@coach/fitness`,
  `@coach/planner`, `@coach/coach-engine`. Justification: onboarding and Trends must call
  `selectBaselineVdot`, `trainingPaces`, `feasibility`, `rebaselinePlan`, `diffPlans`,
  `generatePlan`, `parseTemplate` (`@coach/fitness`, `@coach/planner`) and `evaluate`,
  `computeReadiness`, `applyAdjustment`, `undoAdjustment`, `validateAdjustment`, `RULES`
  (`@coach/coach-engine`); re-implementing any of them in the UI is forbidden (AGENTS.md invariants,
  `plan.md` §"Derivations"). `pnpm-lock.yaml` changes in the `apps/web` importer only.
- **B. Deliberately NOT added.** **TanStack Query** (build plan Phase 9 names it): an external
  runtime dependency with a lockfile + allowlist change for what Phase 09 needs from it — one
  cancellation-safe `useResource` hook (~40 lines) over `StorageAdapter` (DR-110). **No chart
  library**: SVG chart primitives inside `ChartFrame`, following the Phase 7 `ExerciseChart` pattern.
  **No date, i18n, form or router dependency.** No `@testing-library/user-event`, no Playwright
  (DR-109).
- **C. Pre-authorized pin updates (QA-owned, exact and additive only — no assertion removed, none
  widened):** `tests/f01/lib.mjs` (`DR06_APP_DEPS.web` and `DR74_APP_DEPS_WEB` gain the three
  workspace names), `tests/f01/workspace-contract.test.mjs`, `tests/f04/dependency-contract.test.mjs`
  (the `dexie`-forbidden arm stays), the `apps/web` importer arm of any lockfile pin, and any README
  inventory pin that counts `apps/web` files. Owner-overridable: adding TanStack Query or Playwright
  at review costs the same class of pin change plus a lockfile change.

## DR-109: **No Playwright in Phase 09** — smoke coverage stays Vitest + jsdom; root `test:e2e` placeholder untouched

- **A. Decision.** Phase 09 adds **no browser harness**. `pnpm test:e2e` stays the Phase 1 placeholder
  (`node scripts/test-e2e-placeholder.mjs`, one line, exit 0) and `tests/f07/e2e-placeholder.test.mjs`
  keeps passing **unedited**. The build plan line "add Playwright smoke tests for onboarding, upload,
  and plan view" is satisfied by **jsdom integration smoke tests** with `@testing-library/react`
  (already installed): full onboarding from step 1 to a saved plan, template upload → preview →
  validation → save, and the plan view, against fake services — the same substitution Phase 07 made
  and the owner accepted (DR-85).
- **B. Why (recorded so the owner can override).** Playwright is a new dev dependency plus a browser
  download (hundreds of MB, network at install), a new CI step, and it invalidates a whole pin family
  that exists to keep the placeholder honest: `tests/f07/e2e-placeholder.test.mjs` asserts the root
  `test:e2e` script string, the single-line notice, the dependency-free/offline script source and the
  "phase 1" wording; `tests/f01/lib.mjs` `ROOT_SCRIPTS['test:e2e']` pins the same string; the README
  and phase-02/04/07 README pins mention it. The Phase 09 Step 7 budget (10 h) does not carry a
  browser-harness migration on top of nine screens.
- **C. Cost if overridden.** Add `@playwright/test` to root `devDependencies` (+ `playwright install`
  in CI and on the owner machine), replace `scripts/test-e2e-placeholder.mjs` and the root script,
  re-pin the f07 suite and `ROOT_SCRIPTS`, refresh the README lines, add an `e2e/` suite. PM estimate:
  ~1.5-2 h plus network/browser install — recorded as backlog **`B-09-05`**, owner a later Playwright
  milestone.
- **D. Consequence.** `B-06-11` (real-browser `/plan` upload → preview → save against the real worker
  + Dexie, plus the note-render pin) and `B-07-02` (real-browser run review ≤ 6 taps, strength session
  ~1 minute, 44 px/375 px under a real layout engine, offline reload with an open draft) do **not**
  close in Phase 09; their owner moves from "Phase 9" to **`B-09-05`** (a later Playwright milestone,
  owner decision at review or Phase 11). Nothing in Phase 09 claims otherwise.

## DR-110: Phase 09 UI plumbing defaults where the specs are silent

- **A. `AppServices` seam** (`apps/web/src/app/services.tsx`): `{ adapter: StorageAdapter; now: () =>
  string; timeZone: string }`, provider + `useAppServices` + `createBrowserAppServices` +
  `getBrowserAppServices` lazy singleton — the DR-86 pattern. **No render body** constructs an
  adapter, a clock or a store (fixes `B-07-07`). TanStack Query is replaced by `useResource<T>(load,
  deps)` → `{ status: 'loading' | 'ready' | 'error' | 'empty', data, error, reload }`.
- **B. Persistence without a schema change.** No new collection, no Dexie migration. `settings` →
  `UserSettings`; **the `profile` collection holds both the `FitnessProfile` and the `Goal`** (the
  adapter is generic; each read validates with its own zod schema and the newest `updatedAt` wins,
  tie-break `id` ascending; a record validating as neither is ignored); `plans` → append-only plan
  versions; `advice` → `Advice` (`source: 'engine'`); `adjustments` → `Adjustment`
  (`status: 'proposed' | 'accepted' | 'rejected'`). **Templates are not stored**: the built-in
  `templates/marathon-2day-v1.json` is imported once through
  `apps/web/src/onboarding/builtinTemplates.ts` and validated with `parseTemplate`; if the
  outside-root import breaks the build, a byte-identical copy under `apps/web/src/onboarding/` pinned
  by a QA guard is the fallback (the dev report states which path was taken).
- **C. Engine integration (F03).** One context builder `apps/web/src/advice/context.ts` feeds Home,
  Advice and Trends; `template` is the built-in template when `plan.templateId` matches, else `null`.
  `evaluate` runs on screen load and on `adapter.onChange`; **dedup** by `(ruleId, date,
  plannedSessionId, activityId)` for advice and `(type, ruleId, targetWeekNo, targetSessionId, date)`
  for adjustments, any status. **Accept** = `applyAdjustment` → new `plans` version + `accepted` +
  `appliedAt`; a violation leaves the plan untouched and shows every `code`; Accept is disabled with a
  text reason when `validateAdjustment` rejects. **Reject** = `rejected`, no plan write. **Undo** =
  restore the previous `plans` row as a new version + back to `proposed` / `appliedAt: null`;
  in-memory `AppliedAdjustment.diff` when present, else `diffPlans(previous, current)`.
- **D. Routes and nav.** Routes `/`, `/plan`, `/activity/:activityId`, `/trends`, `/advice`,
  `/strength`, `/fitness`, `/settings`, `/onboarding`, `/reviews`, `*`; nav = 7 primary links in that
  order (Home, Plan, Trends, Advice, Strength, Fitness, Settings), `min-h-11`, wrapping at 375 px.
  `/reviews` keeps the Phase 7 review flows (DR-84); `/plan` keeps the Phase 6 `ImportPanel` in a
  labelled section. Supersedes DR-84's "no new nav entry" for Phase 09 only.
- **E. AI.** `FLAGS = Object.freeze({ ai_coach: false })` in `apps/web/src/config/flags.ts`; no AI
  tab, route, card, setting or gateway URL; Settings shows one static line ("AI coach is not part of
  this build."); nothing writes an `ai` value beyond the `UserSettings` schema default. The wizard's
  steps 7-9 are absent with one static note.
- **F. Translation, theme, formatting.** One Phase 09 string file `apps/web/src/ui/translation.ts`
  (English first, Indonesian-ready shape); review labels from `REVIEW_TRANSLATION_EN`. Dark/light
  follows `prefers-color-scheme` via Tailwind `dark:` classes — **no toggle and no stored preference**
  in Phase 09. Units and timezone come from `UserSettings`; `now` and the local date come from
  `AppServices`; formatting delegates to `@coach/shared` units and date helpers.
- **G. Demo profile.** Appendix A values as a labelled, synthetic "Load example profile (demo)" action
  (onboarding step 1 and the Fitness screen). Not the Phase 11 generator; no seeded history.

## DR-111: Phase 09 test layout, caps, pre-authorized QA pins and the phase-end pass

- **A. Layout and caps (per `execution-rules.md`).** QA authoring runs in parallel with each developer
  build; `tests/phase-09/fNN-*/**` + `tests/fixtures/phase-09/**`; **≤ 50 Vitest tests per feature**,
  **≤ 15 `node --test` guard files per feature**; no mutation testing, no timezone matrix, no
  per-feature fresh clone. Developer writes colocated `*.test.ts(x)`; QA writes acceptance only and
  never edits production code.
- **B. One phase-end pass after F04:** one cross-phase guard re-pin consolidation, **one** fresh clone
  outside the repository, **one** full Phase 01-09 regression (isolated phase runners per DR-35 C /
  `B-02-22`), then the phase report and gate. Stop for owner review.
- **C. Pre-authorized pins (QA-owned; every one exact + stricter, nothing removed, lowered or
  widened).** **Route/nav/placeholder pins broken by the new route tree and nav:** `tests/f03/helpers.mjs`,
  `tests/f03/routes.test.mjs`, `tests/f03/viewport.test.mjs`, `tests/f03/source-guards.test.mjs`,
  `tests/f03/build.test.mjs`, `tests/f04/helpers.mjs`, `tests/f04/nav-active.test.mjs`,
  `tests/f04/source-guards.test.mjs`, `tests/f05/build-artifacts.test.mjs` (only if it enumerates
  routes/assets), `tests/phase-05/f02-review-tables-migrations-persist/{f02-source-scan,f02-persist-banner}.test.mjs`,
  `tests/phase-06/f03-import-ui/f03-source-pins.test.mjs`,
  `tests/phase-06/f04-manual-entry-matching/f04-source-pins.test.mjs`,
  `tests/phase-07/f01-review-data-seam/f01-{route-nav-pins,source-pins}.test.mjs`,
  `tests/phase-07/f02-run-review/f02-source-pins.test.mjs`,
  `tests/phase-07/f03-strength-logging/f03-source-pins.test.mjs`,
  `tests/phase-07/f04-strength-review-followup/f04-source-pins.test.mjs`.
  **Dependency pins broken by the three workspace links:** `tests/f01/lib.mjs`
  (`DR06_APP_DEPS.web`, `DR74_APP_DEPS_WEB`), `tests/f01/workspace-contract.test.mjs`,
  `tests/f04/dependency-contract.test.mjs`, any `apps/web` lockfile-importer arm. **Inventory pins:**
  any README or guard that counts `apps/web/src` files. **Not pre-authorized:** `tests/f07/**`
  (placeholder stays), `tests/f02/**`, every `packages/**` guard, and anything that would weaken a
  privacy/no-network/no-AI assertion — those must stay green unedited.
- **D. In-repo developer-owned pins** (updated inside the allowed files, not by QA):
  `apps/web/src/{App,components/AppShell,routes/pages,routes/HomePage,routes/SettingsPage,source-scan}.test.tsx`.
- **E. Interaction and time proxies.** "Onboarding under 5 minutes" = **≤ 60 interactions** from a
  blank start with a minimal valid profile (pinned in the test name). "15 s / 60 s scripted" claims
  stay interaction-count pins (DR-85). Wall-clock is not evidence in jsdom.

## DR-112: Phase 09 backlog posture — what stays open, what is re-owned

- **Open, re-owned (no Phase 09 action beyond the above):** `B-06-11` and `B-07-02` → owner
  **`B-09-05`** (real-browser/Playwright milestone, DR-109 D); `B-07-07` → **closed in F01** when
  `HomePage.tsx` moves its services out of the render body (the card names the file); `B-07-16`
  (time-log discipline) is the standing rule for Phase 09's own log; `B-08-06` / `B-08-09`
  (`ENGINE_CONFIG` threshold/pattern gap), `B-08-14` (`README.md` stale), `B-02-22` and `D-08-R-01`
  (host-load timeout note) stay open with their existing owners.
- **New, non-blocking:** `B-09-01` precedence/descope record for the TanStack Query line (DR-108 B);
  `B-09-02` 2-year performance certification on a real phone profile stays a Phase 11 hardening item
  (DR-113); `B-09-03` onboarding step persistence across a hard reload is proven by jsdom remount only
  (no browser check, DR-109); `B-09-04` dark/light has no manual theme toggle (DR-110 F); `B-09-05`
  the Playwright milestone (owner decision).
- **Nothing reopens.** No Phase 01-08 item is reopened by Phase 09.

## DR-113: Phase 09 performance measurement honesty (7E "2-year data renders within 1 second")

- The 7E acceptance "a 2-year dataset renders within 1 second" is measured in the QA jsdom
  environment on a deterministic 2-year fixture (104 weeks, ~200 activities, ~200 run reviews, ~100
  strength reviews): `performance.now()` around the Trends render, three runs, **median reported**,
  plus the DOM node count, plus a budget of **≤ 1000 ms** in that environment. jsdom is not a
  mid-range phone, so Phase 09 claims only "≤ 1000 ms in the test environment"; a real-device
  measurement is Phase 11 hardening (`B-09-02`). If the environment cannot meet 1000 ms, the dev/QA
  report states the measured number and the PM records it as a backlog item rather than tuning the
  fixture, the budget or the assertion (`AGENTS.md`: never weaken acceptance criteria).

## DR-114: Phase 09 F01 gate — ACCEPT (rework loop 0), rule notes as-is, `B-07-07` closed

- **Verdict.** F01 (app foundation) **ACCEPT at rework loop 0**: QA **PASS**, **0 defects**, **0
  adaptations**; **AC-F01-1 … AC-F01-12 all PASS**; F01 Vitest **50/50** (5 files, cap 50) + F01
  `node --test` pins **19/19 ×2** (2 files, cap 15); root `install --frozen-lockfile` / `lint` /
  `format:check` / `build` 0, `typecheck` **8** `Done`, `pnpm test` **150 files / 2839 tests** under
  `NODE_ENV` unset **and** `production`. Gate: `docs/reports/phase-09/features/F01-app-foundation-gate.md`.
- **Rule notes as-is (recorded defaults, owner-overridable at review `OA-12`).** Import dry-run =
  the validated `adapter.import()` summary counts (the adapter exposes no dry-run flag);
  delete-all skips already-soft-deleted rows and reports live records removed (per-record `delete`
  over `COLLECTION_NAMES` with `includeDeleted`, no `import`/`export` shortcut); timezone validated by
  the bounded schema **plus** an IANA probe via the shared `toLocalDate`, one translated
  `invalidTimezone` message and no write on failure (**Phase 9 half of `B-02-05` discharged**; the
  AI-provider half stays open for Phase 21); `LoadDemoProfileStub` stays on Settings in DEV (DR-01
  placeholder, real labelled demo profile in F02); browser timezone falls back to the runtime zone
  until a stored `UserSettings.timezone` is read/saved.
- **Pins: 26 `tests/**` files are re-pinned in the working tree (uncommitted), `+706 / −156`.** QA's
  "no adaptations" means the pre-authorized re-pins were **already current in the working tree** and
  measured green (19/19 ×2, root 2839 ×2); the dev report's line "No `tests/**` file is modified in the
  working tree" is **wrong** (documentation-only, no rework — `B-09-07`, closed). The 26 files ride in
  the F01 commit. **PM omission recorded:** twelve of them are outside DR-111 C's named list
  (`tests/f03/{package-contract.test.mjs,probe/scenarios.tsx}`, `tests/f04/probe/home-scenarios.tsx`,
  `tests/f05/{dependency-contract.test.mjs,shell-regression.test.mjs}`,
  `tests/f06/{component,node-env-invariance,source-guards}.test.mjs`,
  `tests/phase-02/f01-…/f01-workspace-manifest.test.mjs`,
  `tests/phase-05/f01-…/f01-source-scan.test.mjs`, `tests/phase-05/f03-…/f03-source-scan.test.mjs`,
  `tests/phase-06/f01-…/{f01-manifest-and-lockfile,f01-source-scan}.test.mjs`) but are the same class
  (route/nav/placeholder copy, `apps/web` dependency allowlist + lockfile importer, `apps/web/src`
  inventory), QA-owned, pin-only, `+1…+33` lines each, no `tests/f07/**`, `tests/f02/**`,
  `packages/**` guard or privacy/no-network/no-AI assertion touched. **DR-111 C is read as the class of
  pin, not only the enumerated paths**; the DR-111 B phase-end pass audits the diff exact/stricter
  only. Any other pin change would still need PM.
- **Closed.** **`B-07-07` CLOSED** at this gate — `HomePage.tsx` resolves the review services in an
  effect (no store, adapter or clock in a render body) while keeping one `h1`, the health probe and
  the pending-review card (QA source pins + the 9-test services/resource acceptance suite).
- **Recorded.** Build baseline **973.70 → 994.20 KiB** (precache 8 entries; no byte pin exists, the
  DR-111 B phase-end pass owns the record). DR-113 is measured at **F04**, not F01.
- **New.** `B-09-06` = the F01 commit (`phase-09: app foundation [F01]`, explicit paths only, never
  `git add -A`, keeping `.commandcode/taste/taste.md`, `.openidea/` and `phase-09/time-log.md` out).
  `B-09-07` = the stale dev-report line plus the PM enumeration gap in DR-111 C (opened and closed,
  documentation-only).
- **No REQ, AC, interface, cap or threshold moved.** Phase 09 stays `in_progress`, **F01 of four
  ACCEPT**, current feature **F02**, rework loop 0, not blocked, no escalation open. No code, test,
  config or git write by PM; nothing merged, no tag, no `OWNER_APPROVED.md`.

## DR-115: Phase 09 F02 gate — ACCEPT (rework loop 0), `@coach/planner` `exports` gap backlogged, F02 commit authorized

- **Verdict.** F02 (onboarding wizard 1-6 + Fitness screen + labelled Appendix A demo profile)
  **ACCEPT at rework loop 0**: QA **PASS**, **0 production defects**, 0 open defects;
  **AC-F02-1 … AC-F02-13 all PASS**; F02 Vitest **49/49** (9 files, cap 50) ×2 + F02 `node --test`
  pins **11/11 ×2** (1 file, cap 15); F01 re-pin **50/50 ×2**, F01 pins **19/19 ×2**, affected
  phase/root guards **510/510** (30 files); root `install --frozen-lockfile` / `lint` /
  `format:check` / `build` 0, `typecheck` **8** `Done`, `pnpm test` **150 files / 2839 tests** under
  `NODE_ENV` unset **and** `production`; build 329 modules, precache 8 entries / **1113.55 KiB**
  (was 994.20 — record only). Gate: `docs/reports/phase-09/features/F02-onboarding-and-fitness-gate.md`.
- **Rule note — `@coach/planner` `exports` map gap (no test fails).** `apps/web` imports the planner
  through the relative bridge `../../../../packages/planner/src/index` plus one type-only
  `@coach/planner` under `@ts-expect-error`, because `packages/planner/package.json` has no `exports`
  key (`shared`, `fitness`, `coach-engine` all do) and the F02 card forbids `packages/**`. **Ruled
  ACCEPT AS-IS → `B-09-09`** (owner: a later `packages/planner` manifest card adds
  `"exports": { ".": "./src/index.ts" }` and deletes the bridge). **PM card gap recorded:** DR-108 A
  required the import and no PM document checked the manifest. `@coach/coach-engine` declares
  `exports`, so F03 needs no bridge.
- **Pins.** QA re-pinned **9** `tests/**` files (exact/stricter: F01 stub-line removal + real-screen
  checks, exact translation-group and barrel-import sets, four-package workspace allowlist,
  `apps/web/src` + `globalThis.crypto` inventories). Three of them (`tests/phase-09/f01-app-foundation/**`)
  and `tests/phase-06/f01-activity-write-path/f01-source-scan.test.mjs` sit outside DR-111 C's named
  list — **PM enumeration gap recorded**, same class as DR-114, **DR-111 C read as the class of pin**,
  audited at the DR-111 B phase-end pass. QA's `f02-fixtures.ts` jsdom fix (canonical template `?raw`)
  and the `format:check` closure are QA-owned, no assertion changed.
- **Recorded.** Resume rule: an unsaved step 5 resumes at step 4 (templates never stored, DR-110 B);
  `B-09-03` (onboarding hard-reload / real layout engine) stays with `B-09-05`.
- **New.** `B-09-08` = the F02 commit (`phase-09: onboarding wizard, fitness screen, demo profile
  [F02]`, explicit paths only, never `git add -A`, keeping `.commandcode/taste/taste.md`,
  `.openidea/`, `phase-09/time-log.md` and `apps/web/dist` out). `B-09-09` = the planner manifest
  `exports` gap.
- **No REQ, AC, interface, cap or threshold moved.** Phase 09 stays `in_progress`, **F02 of four
  ACCEPT**, current feature **F03**, rework loop 0, not blocked, no escalation open. No code, test,
  config or git write by PM; nothing merged, no tag, no `OWNER_APPROVED.md`.

## DR-116: Phase 09 F03 gate — ACCEPT (rework loop 0), malformed-plan and unknown-type notes ruled, F03 commit authorized

- **Verdict.** F03 (Home dashboard + rule-based Advice tab + engine integration: context builder,
  `evaluate` → advice/adjustment records, dedup, Accept/Reject/Undo + diff) **ACCEPT at rework loop
  0**: QA **PASS**, **0 production defects**, 0 open defects; **AC-F03-1 … AC-F03-11 all PASS**; F03
  Vitest **47/47** (6 files, cap 50) ×2 + F03 `node --test` pins **17/17 ×2** (2 files, cap 15);
  F01 re-pin **50/50 ×2**, F01 pins **19/19 ×2**, Phase 09 QA **146/146**, affected guards
  **762/762**, remaining guards **587/587**; root `install --frozen-lockfile` / `lint` /
  `format:check` / `build` 0, `typecheck` **8** `Done`, `pnpm test` **158 files / 2916 tests** under
  `NODE_ENV` unset **and** `production`; build 375 modules, precache 8 entries / **1225.18 KiB**
  (was 1113.55 — record only). Gate:
  `docs/reports/phase-09/features/F03-dashboard-home-advice-gate.md`.
- **Rule note — malformed stored plan row (error line vs ignore).** DR-110 B says a stored record
  that fails its schema is ignored; the F03 card's coverage line names "a plan row that fails
  `planSchema` (error line, no crash)". **Ruling: IGNORED per DR-110 B** — the context builder
  validates every row with its own shared schema and skips invalid ones; a screen with no valid plan
  renders its honest "no plan yet" / finish-onboarding empty state and writes nothing; the error
  line with Retry is for `evaluate` throwing or returning malformed data and for adapter failures
  (both pinned). No code change; owner-overridable at `OA-12`.
- **Rule note — unknown adjustment `type` seed.** The dev context test seeds `{ type: 'unknown_type' }`
  as a **malformed stored-row fixture**: the row fails `adjustmentSchema` and is ignored; the engine
  cannot emit an unknown type. In the UI an unknown type/diff-field token falls back to its raw
  label and an unknown advice `ruleId` renders the message without a `why` (AC-F03-7), never a
  crash.
- **Recorded assumptions confirmed:** `existingAdjustments` = accepted adjustments only (the
  engine's `weekly_limit` counts every status, so applied-only is required for a first Accept to
  succeed); adjustment dedup `date` = local calendar date of `createdAt`; trailing windows inclusive
  on the local date; `recentAdvice` cap 50 with `key: null` (frozen `Advice` schema, R16 cooldown
  silent); inverted Undo diff; `templateForPlan` returns `null` on a builtin-template error; Home
  dashboard injection keeps the bare-Home Phase 01/07 pins green. **Metric-only distances**
  (`UserSettings.units` not read) accepted as-is for F03 → **`B-09-11`** (owner F04 read screens or a
  later units card; non-blocking).
- **QA-owned fixes and pins.** The two developer-reported failures were QA test-code defects (reload
  Undo plan selection by `updatedAt` tie; null `aria-label` in the QA DOM helper), fixed by QA with
  no assertion deleted, narrowed or weakened, no rework. **10 QA-owned pin re-pins** (exact/stricter);
  six sit outside DR-111 C's named list — **PM enumeration gap recorded**, DR-111 C read as the class
  of pin, audited at the DR-111 B phase-end pass.
- **New.** `B-09-10` = F03 commit (`phase-09: home dashboard, advice tab, engine integration [F03]`,
  explicit paths only, never `git add -A`, keeping `.commandcode/taste/taste.md`, `.openidea/`,
  `phase-09/time-log.md` and `apps/web/dist` out). `B-09-11` = units (see above).
- **No REQ, AC, interface, cap or threshold moved.** Phase 09 stays `in_progress`, **F03 of four
  ACCEPT**, current feature **F04**, rework loop 0, not blocked, no escalation open. No code, test,
  config or git write by PM; nothing merged, no tag, no `OWNER_APPROVED.md`.

## DR-117: Phase 09 F04 gate — ACCEPT (rework loop 0), all four features accepted, perf/trends/flake ruled, F04 commit authorized

- **Verdict.** F04 (Plan weeks + session detail, Activity detail, Strength log, Trends + 7E
  displays, Sunday weekly review card) **ACCEPT at rework loop 0**: QA **PASS**, **0 production
  defects**, 0 open defects; **AC-F04-1 … AC-F04-12 all PASS**; every first-run red was QA-owned
  (helper null `aria-label`, adjacent-element text regexes, oracle reading visible text instead of
  the plotted SVG series, Dismiss selector, pre-F04 pins), fixed with no assertion weakened and no
  production code changed. F04 Vitest **44/44** (9 files, cap 50) ×2 + F04 `node --test` pins
  **18/18 ×2** (2 files, cap 15); full Phase 09 QA **190/190** (29 files); Phase 09 node pins
  **65/65**; root `tests/f0N` guards **533/533**; Phase 02–08 node guards **805/805**; root
  `install --frozen-lockfile` / `lint` / `format:check` / `build` 0, `typecheck` **8** `Done`,
  `pnpm test` **168 files / 2964 tests** under `NODE_ENV` unset **and** `production` (web project
  80 files / 906); build 385 modules, precache 8 entries / **1283.41 KiB** (was 1225.18 — record
  only). Gate: `docs/reports/phase-09/features/F04-plan-activity-trends-7e-gate.md`.
- **Perf note (DR-113) — test environment only.** QA measured the 2-year Trends render in jsdom:
  **median 225.5 ms** (runs 680.2 / 225.5 / 119.2; second run median 197.0 ms), **1316 DOM nodes**,
  budget **≤ 1000 ms** → PASS; the developer's own fixture/timing reported 114.7 ms / 1752 nodes.
  **Ruled: the claim is "≤ 1000 ms in the jsdom test environment" only** — jsdom is not a phone, no
  real-device claim is made, real-device measurement stays **`B-09-02`** (Phase 11 hardening);
  fixture, budget and assertion untouched.
- **Rule note — Trends presentation choice → `OA-12`.** Per-week planned/actual km and VDOT history
  are plotted SVG series (`data-value`/`data-date`) with a visible title, legend, aria-label and
  text summary (totals, latest week, latest VDOT, counts), not a per-value text table. **Ruled
  ACCEPT AS-IS, owner-overridable presentation choice at the Phase 09 review (`OA-12`)**; QA's
  oracle reads the plotted series plus the summary. A per-value text table is a presentation-only
  change if the owner asks for it.
- **Rule note — pre-existing `SettingsPage` flake → `B-09-13`.** `SettingsPage.test.tsx > creates a
  settings record when none exists` failed once in the first parallel `NODE_ENV=production` run
  (`expected 'metric' to be 'imperial'`) — the F01 write/status timing flake already noted in F03;
  standalone under `NODE_ENV=production` 3/3 pass, the rerun was 2964/2964, `NODE_ENV` unset
  2964/2964. Not introduced or changed by F04; no test edited, skipped or retried-until-green.
  **Ruled ACCEPT AS PRE-EXISTING, non-blocking → `B-09-13`** (owner a later QA test-stability card:
  deterministic await, no assertion weakened).
- **Dev assumptions accepted as recorded:** inline session detail (no `?session=`); `weekNo` = ISO
  week number 1–53 of the Sunday; per-entry `derivePainLevel`; run/strength challenge id spaces
  separate; easy range inclusive from the derived baseline VDOT; readiness history = Monday
  checkpoints over trailing 26 weeks; test-only `trendsFixture.ts` never imported by app code;
  status words via translation templates keeping the `MatchSummary` pin green. `weeklyReviewDue` =
  Sunday + no live review for that ISO week; Dismiss is in-memory (writes nothing).
- **Pins — 15 QA-owned re-pins, exact/stricter.** **7 sit outside DR-111 C's named list**
  (`tests/phase-05/{f01-dexie-local-adapter/f01-source-scan,f03-file-export-import/f03-source-scan}.test.mjs`,
  `tests/phase-06/{f01-activity-write-path/f01-source-scan,f04-manual-entry-matching/f04-status-and-write-pins}.test.mjs`,
  `tests/phase-09/f01-app-foundation/{f01-routes-nav.acceptance.test.tsx,f01-ui-primitives.acceptance.test.tsx}`,
  `tests/phase-09/f03-dashboard-home-advice/f03-source-pins.test.mjs`) — **PM enumeration gap
  recorded**, same class (source/importer/crypto inventories, route/nav stub removal + real-screen
  checks, translation groups), **DR-111 C read as the class of pin**, audited exact/stricter at the
  DR-111 B phase-end pass. No `tests/f07/**`, `tests/f02/**`, `packages/**` guard or
  privacy/no-network/no-AI assertion touched.
- **Unchanged:** `B-09-11` (metric-only distances) stays open — F04 makes no `UserSettings.units`
  claim; owner a later units card.
- **New.** `B-09-12` = F04 commit (`phase-09: plan, activity detail, strength log, trends and 7E
  review displays [F04]`, explicit paths only, never `git add -A`, keeping
  `.commandcode/taste/taste.md`, `.openidea/`, `phase-09/time-log.md` and `apps/web/dist` out).
  `B-09-13` = the pre-existing `SettingsPage` flake. **`B-09-14` = the Phase 09 phase-end pass
  (DR-111 B)** — one cross-phase guard re-pin pass (audit every Phase 09 re-pin exact/stricter),
  one fresh clone outside the repo, one full Phase 01–09 regression, then the PM phase report +
  gate and stop for owner review (`OA-12`). F01 (`B-09-06`), F02 (`B-09-08`) and F03 (`B-09-10`)
  commits have landed (`b45c93f`, `dc6cd4e`, `c4aa16e`).
- **No REQ, AC, interface, cap or threshold moved.** Phase 09 stays `in_progress`, **F01–F04 all
  four features ACCEPT**, rework loop 0, not blocked, no escalation open (`OA-12` still open).
  Next action: **DR-111 B phase-end pass (`B-09-14`)**. No code, test, config or git write by PM;
  nothing merged, no tag, no `OWNER_APPROVED.md`.

## DR-118: Phase 09 phase-end regression — `D-09-R-01` ruled a PM-omitted stale Phase 06 `/plan` acceptance pin; QA-only exact/stricter update authorized, no rework

- **Verdict.** QA's full Phase 01–09 regression at `99fb5af` (one fresh clone, `B-09-14`) returned
  **FAIL** on **one deterministic test only**: `tests/phase-06/f03-import-ui/f03-plan-page.acceptance.test.tsx:52`
  expects **3 `<p>`** paragraphs (the old `/plan` "later phase" placeholder + the import panel hint +
  the `MatchSummary` empty state) and 1 button; the delivered Phase 09 F04 `PlanPage` renders
  **2 `<p>`** (the `LoadingLine` `p[role="status"]` + the ImportPanel hint "FIT, GPX or TCX"), so
  `expected … to have a length of 3 but got 2` (isolated, 2 runs; phase-06 runner **26/27 files,
  141/142 tests**). Everything else in the regression is green: **0 production defects**, 1403/1403
  `node --test` assertions with zero `not ok`, Phase 09 **29 files / 190/190** Vitest, Phase 09 node
  **65/65**, root **168 files / 2964 tests**, install/lint/typecheck (8 `Done`)/format/build/e2e/
  wrangler dry-run 0, every Phase 09 AC PASS. Report:
  `docs/reports/phase-09/phase-regression-report.md`.
- **Ruling — no production defect, no rework.** The F03 file is an un-re-pinned point-in-time
  Phase 06 pin that the Phase 09 F04 `PlanPage` replacement invalidated; it was **not** in F04's
  pre-authorized 15 re-pinned files — **PM enumeration gap recorded** (same class as DR-114, DR-116,
  DR-117), **DR-111 C read as the class of pin** and audited at the DR-111 B phase-end pass. No
  REQ, AC, interface, cap or threshold moves; **rework loop stays 0** and F01–F04 ACCEPT stand.
- **Authorization — QA-only, exact/stricter, ONE file only:**
  `tests/phase-06/f03-import-ui/f03-plan-page.acceptance.test.tsx` (the stale arms at `:43–55`; the
  file is now named in the `B-09-14` closure condition). Terms:
  1. **Kept byte-identical where still true:** exactly one `<h1>` reading `Plan`; zero `<a>`; zero
     `<main>`; the bare mount with no ambient provider (the route supplies its own services); the
     file input present and `label[for="import-file"]` reading `Activity file`; the single button
     `Enter a run manually` (`ImportPanel` still renders it — it is **not** stale).
  2. **Stale placeholder shape replaced exact/stricter:** pin the delivered F04 `/plan` idle shape
     exactly — **2 `<p>`**: the `LoadingLine` `p[role="status"]` and the panel hint matching
     `/FIT, GPX or TCX/`; positively assert the `Import an activity` `<h2>`; assert the removed
     placeholder strings (the "later phase" paragraph and the `no planned sessions to match yet`
     summary) are **absent**. No regex broadened, no `>=`/`some`/absence-only substitute, no
     `skip`/`todo`/`only`, no tolerance or timeout change. Deletions are limited to the assertions
     that pin the removed placeholder (the `toHaveLength(3)` count, the `later phase` regex, the
     `no planned sessions to match yet` regex); before → after per assertion in the QA addendum.
  3. **Real Plan content must be positively pinned (no weakening):** add an arm that drives `/plan`
     to its **ready** state with a real stored plan (injected `services`/`appServices` or the F06
     `f04-plan-page` fake-store pattern) and asserts the delivered `PlanView` output — the plan's
     weeks, session dates/titles/targets and derived status words — plus the honest no-plan empty
     state (`UI_TRANSLATION_EN.plan.empty`) and the delivered error state (`p[role="alert"]` +
     Retry) where deterministic. **The Phase 06 `/plan` page contract (REQ-F03-8 / AC-F03-11)
     keeps every still-valid assertion and gains coverage of the real plan content** — nothing
     about the plan may be dropped, and no new production behaviour is pinned beyond the delivered
     F04 contract.
  4. **Nothing else changes:** no production code, config, dependency or other `tests/**` file; the
     other Phase 06 `/plan` pins (`f04-manual-entry-matching/f04-plan-page`, `f03-source-pins`) stay
     untouched and green; if an exact/stricter update cannot be done on these terms, **QA stops and
     reports**.
- **QA instruction.** Apply the one-file update above (target: the initial idle/loading shape `2`
  `<p>` + the `Import an activity` `h2` + real ready-state `PlanView` content + empty state +
  error state), run the isolated Phase 06 runner until **27 files / 142 tests** green (no
  skip/retry-to-green), re-check the file against `tests/phase-06/f03-import-ui/**` siblings and
  `pnpm format:check`/`pnpm lint` on it, then update
  `docs/reports/phase-09/phase-regression-report.md` — `D-09-R-01` **CLOSED**, verdict **PASS**
  (0 production defects; `B-09-13` flake note unchanged), with the before → after per assertion and
  the measured phase-06 runner total. QA writes only that one test file and its own report.
- **Backlog.** **`B-09-14`** stays open until the QA half is green then the PM phase report + gate +
  `OA-12` owner stop; record drift for `B-09-06`/`B-09-08`/`B-09-10`/`B-09-12` (commits landed,
  backlog status cells stale) is corrected in this gate's PM doc edit. No new `B-` item.
- **No REQ, AC, interface, cap or threshold moved.** Phase 09 stays `in_progress`, **F01–F04 all
  four features ACCEPT**, rework loop 0, not blocked, no escalation open (`OA-12` open). No code,
  test, config or git write by PM; nothing merged, no tag, no `OWNER_APPROVED.md`.

## DR-119: Phase 09 gate — regression PASS, owner gate REQUIRED, state `awaiting_owner`

- **Gate.** **4/4 feature gates ACCEPT at rework loop 0** (F01 DR-114, F02 DR-115, F03 DR-116, F04
  DR-117; the phase rework budget is unspent), **0 blocker / 0 major / 0 minor open**. Branch
  `phase-09-ui` at HEAD **`e67f8ce`** (`phase-09: phase 6 plan-page acceptance re-pin and phase
  regression [gate]` = the DR-118 one-file re-pin + the regression report); features `b45c93f` F01 ·
  `dc6cd4e` F02 · `c4aa16e` F03 · `99fb5af` F04; range `d3e02e3..e67f8ce` = **207 files,
  +37 688 / −796**; gate commit 4 files, `+503 / −27`.
- **Regression: PASS — 0 product defects.** QA's one fresh clone outside the repository at
  `99fb5af` (`git status --porcelain` 0 lines before the first command and after all runs) and full
  Phase 01–09 regression: install / lint / format / `test:e2e` / `wrangler deploy --dry-run` 0,
  `pnpm typecheck` **8** `Done`, `pnpm test` **168 files / 2964 tests** under `NODE_ENV` unset,
  `development`, `test` and `production` (the first production run hit the known `SettingsPage`
  flake only — isolated **3 × 26/26**, rerun **168 / 2964**; `B-09-13`, no test tuned), `pnpm build`
  0 (385 modules; precache **8 entries / 1283.41 KiB**), **1403 / 1403 `node --test` assertions with
  zero `not ok`** (`tests/f01…f07` 533 + `tests/phase-02…08` 805 + `tests/phase-09` 65), isolated
  runners phase-02 **47 / 2372** · phase-03 **44 / 742** · phase-04 **48 / 1100** · phase-05
  **29 / 553** · phase-06 **27 / 142** (after the DR-118 re-pin) · phase-07 **31 / 184** · phase-08
  **35 / 164** · phase-09 **29 / 190**. **All Phase 9 ACs PASS** (`AC-F01-1…12`, `AC-F02-1…13`,
  `AC-F03-1…11`, `AC-F04-1…12`): onboarding wizard 1-6 + Fitness + demo profile; Home / Advice +
  engine integration; Plan / Activity / Strength / Trends + 7E displays; 375 px / 44 px / a11y /
  keyboard / dark-light / offline; **no AI / Coach tab / AI call / gateway URL**; no external
  dependency beyond the three workspace links. Perf **165.0 ms** median full run / **85.3 ms**
  isolated, **1316 DOM nodes**, jsdom, budget ≤ 1000 ms — **test environment only** (`B-09-02`).
- **`D-09-R-01` CLOSED (DR-118).** The fresh-clone pass was FAIL on one deterministic stale Phase 06
  `/plan` acceptance pin; ruled a PM enumeration gap, no production defect, no rework; QA's
  exact/stricter one-file re-pin closed it at **27 files / 142 tests**, exit 0, and is committed at
  `e67f8ce` with the regression report — the branch HEAD is the state the regression measured green.
- **Backlog.** **CLOSED (7):** `B-09-14` (this phase-end pass), `B-09-06` / `B-09-08` / `B-09-10` /
  `B-09-12` (F01–F04 commits landed and in the clone ancestry), `B-09-07`, `B-07-07`. **Open,
  non-blocking (8):** `B-09-01` (TanStack Query absent — owner at `OA-12`), `B-09-02` (perf jsdom
  only — Phase 11 hardening), `B-09-03` (onboarding reload / real layout engine — bound to
  `B-09-05`), `B-09-04` (no dark/light toggle — owner at `OA-12`), `B-09-05` (Playwright milestone —
  owner decision; owns `B-06-11` + `B-07-02`), `B-09-09` (`@coach/planner` `exports` gap — later
  manifest card), `B-09-11` (metric-only distances — later units card), `B-09-13` (`SettingsPage`
  flake — later QA test-stability card). Carried Phase 01–08 items stay open; no earlier item
  reopens.
- **Owner gate REQUIRED — state `awaiting_owner`.** `OA-12` opened
  (`docs/reports/owner-actions.md` §"Phase 09 owner review"): accept or override **DR-107 … DR-118**,
  with particular attention to **no Playwright** (`B-09-05`), the **`@coach/planner` `exports` gap**
  (`B-09-09`), the **Trends presentation** (SVG series + text summary, not a per-value table), the
  **perf claim being test-environment only** (`B-09-02`) and the **time-log result**. Only the owner
  writes `docs/reports/phase-09/OWNER_APPROVED.md` (`Authorized next phase: 10`); the orchestrator
  then merges `phase-09-ui` into `integration` (**no milestone tag**; `m1-ready` only after Phase 11
  owner approval).
- **Time: Step 7 cap 10 h not certifiable.** Measured wall span `2026-12-23T18:36:57` → closeout
  `2026-12-24T14:05:27` (+07:00) = **19 h 28 min 30 s**, containing an unattended overnight gap of
  **15 h 51 min 59 s**; logged rows `18:36:57` → `13:23:32` = 18 h 46 min 35 s; active time not
  certifiable (durations on 2 of 7 rows: PM plan 10 min 13 s, F02 gate ~30 min; dev/QA rows wall
  spans only; 3 rows carry `~`; QA phase-end tail unlogged). Recorded honestly.
- **No REQ, AC, interface, cap or threshold moved.** Phase 09 is **COMPLETE**, **`awaiting_owner`**,
  not blocked, no escalation open. **No `OWNER_APPROVED.md`, nothing merged, no tag, no deploy or
  secret command; PM made no code, test, config or git write.**

## DR-120: Phase 10 scope and card split — calendar `.ics` download only, two cards

- **A. Scope (2026-12-24).** Phase 10 is **build plan Phase 10 option 2 only** (roadmap §2 phase
  10 row; phase 14 owns Google Calendar sync in M2). In scope: a pure RFC 5545 `.ics` builder for
  the **whole plan** — one `VEVENT` per planned session (strength included), **stable UID** per
  session derived from the session ULID, `VTIMEZONE` for the user's IANA zone, `VALARM` **12 h and
  1 h before every long run**, `DESCRIPTION` with structure and target paces, default session
  times from `UserSettings.defaultSessionTimes` (defaults 05:30 / 05:00 / 18:00) — plus **one
  download button on Plan and on Settings** in `apps/web`, generated locally with **no network**.
  **Out of scope, by decision not omission:** Google Calendar permission/OAuth/scope/dedicated
  calendar/event CRUD/sync (M2 Phase 14), Drive, accounts, `apps/api`, `db/`, `templates/`, new
  storage collection or migration, new route or nav entry, new runtime dependency, Playwright
  (`DR-109` holds), README refresh (`B-08-14` unchanged — the README's "Calendar sync" line stays
  true since `.ics` is a local export, no sync), Phase 11 demo data, Strava.
- **B. Cards (2, sequential F01 → F02, each its own gate, rework budget 3).** **F01** —
  `packages/planner` `.ics` builder `buildPlanIcs` (VTIMEZONE, UID, VALARM, DESCRIPTION, default
  times, CRLF/folding/escaping, fail-closed guards) + barrel export + root **test-only** parser
  dependency. **F02** — `apps/web` download: export module + Blob download helper + one button
  component on **Plan** (ready view only) and in a new **Calendar** section of **Settings**;
  offline, 375 px, 44 px, accessible, no network, no new route. QA test authoring runs in parallel
  with each developer build (`execution-rules.md`).
- **C. Owner-overridable.** Every clause above is owner-overridable at the phase review.

## DR-121: Phase 10 dependencies — **no runtime dependency**; `ical.js` root devDependency, test-only

- **A. Runtime: none.** No new `apps/web` or `packages/*` dependency, no calendar library in the
  app, no timezone library or tz database anywhere. The builder computes offsets with
  `Intl.DateTimeFormat` + `Date.UTC` (the DR-44 C calendar-mechanism rule; the planner purity
  table bans `Date.now` / argless `new Date`, not `Date.UTC` or `Intl`). `packages/planner` gains
  no zod, no `@coach/*` link, no dev dependency. The app bundle gains no new module.
- **B. Test-only: `ical.js`** (Mozilla, MPL-2.0, pure JS, free) added to the **root
  `devDependencies`** only, via `pnpm add -D -w ical.js` (2.x; the resolved version is recorded in
  the F01 dev report). It is imported by QA acceptance suites (`tests/phase-10/**`) only and by no
  production file; root `scripts` and every other manifest stay byte-identical.
- **C. Rejected alternatives.** A hand-written ICS parser in QA — rejected because the build plan
  requires "parses with an iCalendar parser" and a shared bug in builder and reader would pass
  silently. `node-ical` — node-only and pulls `rrule`; **PM may substitute it in a follow-up
  record** if `ical.js` fails to resolve/import under Node 20 ESM or the QA runners. A tz library
  (`luxon`, `date-fns-tz`, `@js-joda`) — rejected as a runtime dependency.
- **D. Pre-authorized dependency pins (QA-owned; exact, additive, nothing removed or widened):**
  `tests/f01/lib.mjs` (`DR06_ROOT_DEV` gains `'ical.js'`; comment updated, list stays exact),
  `tests/f01/workspace-contract.test.mjs` (root allowlist arm only if it restates the list),
  `pnpm-lock.yaml` root importer, and any guard that counts root devDependencies
  (`tests/phase-09/f01-app-foundation/f01-workspace-deps-pins.test.mjs` **only if** it enumerates
  them). `apps/web` and `packages/*` allowlists, importers and the `dexie`-forbidden arm stay
  untouched.
- **E. If the registry is unreachable at install:** QA stops and reports; PM records the fallback
  (a QA-owned strict RFC 5545 reader, or `node-ical`) at the gate — **not pre-authorized**.

## DR-122: Phase 10 `.ics` contract defaults where the spec is silent (owner-overridable)

1. **UID.** `UID:${session.id}@coach-app.local` — the session ULID and nothing else (never date,
   title, week or index). Stability therefore equals session-id stability: unchanged sessions keep
   their id across a re-baseline (`rebaselinePlan`), so re-exports keep identical UIDs.
2. **Calendar fields.** `PRODID:-//Running Coach//Plan Export 1.0//EN`, `VERSION:2.0`,
   `CALSCALE:GREGORIAN`, `METHOD:PUBLISH`, `X-WR-CALNAME:Running Coach` (overridable through
   `calendarName`), `X-WR-TIMEZONE:<timeZone>`. `DTSTAMP` from `now`, `SEQUENCE:<plan.version>`.
3. **Times.** Slot → wall-clock time from `defaultSessionTimes` (`quality` / `long` /
   `strength`, `HH:MM`), date from `session.date`. The build plan's "Sat 05:30, Sun 05:00,
   strength 18:00" examples are **already** the `UserSettings.defaultSessionTimes` defaults
   (Phase 2 F03), so no weekday-based mapping is added and no schema changes.
4. **Duration.** Run = `plannedDistanceM / 1000 × paceSecPerKm` with the **slowest non-null**
   target pace, fallback **420 s/km** when no target carries a pace, clamped `[60 s, 28 800 s]`,
   rounded to whole seconds; strength = **3 600 s**. This is the wall-clock duration used for
   `DTEND`; the planned distance stays the authoritative field.
5. **DESCRIPTION.** `Week <n> · <phase> · <x.x> km` line, then one `label: m:ss/km` line per
   target (`formatPace`), and for strength `Strength <A|B|C>` plus exercise names; joined with
   `\n`, TEXT-escaped, control characters stripped, truncated to 1 000 chars. `SUMMARY` = session
   title (≤ 200 chars). Free text is untrusted everywhere (AGENTS.md).
6. **VALARM.** Exactly two on every `slot === 'long'` session (`TRIGGER:-PT12H`,
   `TRIGGER:-PT1H`, `ACTION:DISPLAY`, `DESCRIPTION` reminder text); none on any other session.
7. **VTIMEZONE.** Exactly one, `TZID:<timeZone>`, with `STANDARD` and — when the zone transitions
   inside the plan window — `DAYLIGHT` observances derived from `Intl.DateTimeFormat` over the
   plan dates (`DTSTART`, `TZOFFSETFROM`, `TZOFFSETTO`, `TZNAME`, offset form `±HHMM(SS)`). No tz
   database, no dependency. Google/Apple match by TZID; the embedded observances make the file
   self-contained. A transition exactly on a plan edge may be represented by either observance —
   QA pins observable offsets per event date, not a transition instant.
8. **Framing.** CRLF everywhere; folding at ≤ 75 octets with a single-space continuation (UTF-8
   safe, never splitting a code point); the file ends with CRLF; TEXT escaping per RFC 5545
   §3.3.11.
9. **Fail-closed.** `RangeError` naming the argument for an invalid `timeZone`, malformed `HH:MM`,
   invalid `now`, empty `weeks`/zero-session week, missing phase entry, **duplicate session ids**
   (UID collision), non-finite/negative distance, non-finite/non-positive pace. No silent clamp of
   wrong input, never a `TypeError`.
10. **UI fallbacks.** `timeZone` = newest stored `UserSettings.timezone`, else `services.timeZone`;
    `defaultSessionTimes` = stored values, else `{ quality: '05:30', long: '05:00', strength:
    '18:00' }` (the existing `DEFAULT_SESSION_TIMES`); `now` = `services.now()`. Newest row by
    `updatedAt`, tie-break `id` (the Phase 09 settings rule).
11. **File hand-off.** Filename `running-coach-plan.ics`, MIME `text/calendar;charset=utf-8`;
    Blob + `URL.createObjectURL` + temporary `<a download>` + revoke (the `downloadExportBlob`
    pattern); a missing object-URL API returns a status, never a throw, and the UI does not claim
    the file was saved.

## DR-123: Phase 10 test layout, caps, pre-authorized QA pins and the phase-end pass

- **A. Layout and caps (per `execution-rules.md`).** QA authoring runs in parallel with each
  developer build; `tests/phase-10/vitest.config.ts` (aliases as in the Phase 09 runner),
  `tests/phase-10/f01-ics-builder/**`, `tests/phase-10/f02-ics-download-ui/**`,
  `tests/fixtures/phase-10/**`; **≤ 50 Vitest tests per feature**, **≤ 15 `node --test` guard
  files per feature**; no mutation testing, **no cross-timezone matrix** (a fixed set only:
  `Asia/Jakarta`, `UTC`, and one DST zone `Europe/Berlin` or `America/New_York`), no per-feature
  fresh clone. **No Playwright** (DR-109 holds; `pnpm test:e2e` stays the Phase 1 placeholder and
  `tests/f07/**` stays unedited).
- **B. One phase-end pass after F02:** one cross-phase guard re-pin consolidation, **one** fresh
  `git clone` outside the repository, **one** full Phase 01–10 regression (isolated phase runners,
  build-bearing suites sequential per `B-03-05`), then the phase report and gate. Stop for owner
  review.
- **C. Pre-authorized pins (QA-owned; exact + stricter only — nothing removed, skipped, lowered or
  widened).**
  - **Planner exact sets:** `tests/f01/workspace-contract.test.mjs` (flat `src` **17 → 19**,
    runtime surface **9 → 10** names incl. `buildPlanIcs`, type-only exports allowed),
    `tests/phase-04/f01-planner-skeleton-and-workspace-links/{f01-package-and-purity,f01-barrel,f01-guard-bite}.test.ts`
    (`SRC_FILES`, `PRODUCTION_MODULES`, `COLOCATED_TEST_FILES`, exact runtime surface), and the
    **DR-55 blanket** over the `tests/phase-04/f02…f06-*/**` package-contract / barrel /
    scope-boundary pins that enumerate the same sets (`src` **17 → 19**, runtime surface
    **9 → 10**).
  - **Dependency pins:** `tests/f01/lib.mjs` (`DR06_ROOT_DEV` + `'ical.js'`),
    `tests/phase-09/f01-app-foundation/f01-workspace-deps-pins.test.mjs` (only if it enumerates
    root devDependencies), root importer lockfile arm.
  - **Page / source pins touched by the new UI:** `tests/phase-06/f03-import-ui/f03-plan-page.acceptance.test.tsx`,
    `tests/phase-06/f04-manual-entry-matching/f04-plan-page.acceptance.test.tsx`,
    `tests/phase-09/f01-app-foundation/f01-settings.acceptance.test.tsx`,
    `tests/phase-09/f04-plan-activity-trends-7e/f04-plan.acceptance.test.tsx`,
    `tests/phase-09/f04-plan-activity-trends-7e/{f04-source-pins,f04-wiring-pins}.test.mjs`,
    `tests/phase-09/f03-dashboard-home-advice/f03-wiring-pins.test.mjs`,
    `tests/f03/{helpers.mjs,routes.test.mjs,source-guards.test.mjs,viewport.test.mjs}`,
    `tests/f04/{helpers.mjs,source-guards.test.mjs}`,
    `tests/phase-05/f02-review-tables-migrations-persist/f02-persist-banner.test.mjs`,
    `tests/phase-06/f03-import-ui/f03-source-pins.test.mjs`,
    `tests/phase-07/f01-review-data-seam/f01-route-nav-pins.test.mjs`, and any other source pin
    that enumerates `apps/web/src` files or `/plan`/`/settings` copy.
  - **Not pre-authorized:** `tests/f07/**`, `tests/f02/**`, `tests/phase-02/**`,
    `tests/phase-03/**`, the `packages/shared` / `packages/fitness` / `packages/storage` /
    `packages/coach-engine` pins, and **every** no-network / no-AI / privacy / accessibility
    assertion — those must stay green unedited.
- **D. In-repo developer-owned pins** (updated inside the allowed files, not by QA):
  `apps/web/src/source-scan.test.ts`, `apps/web/src/routes/PlanPage.test.tsx`,
  `apps/web/src/routes/SettingsPage.test.tsx`, `apps/web/src/dashboard/PlanView.test.tsx`.
- **E. Acceptance line that stays manual.** "Importing the `.ics` into Google and Apple Calendar
  shows correct local times" cannot be automated offline in this repo: QA pins parsed wall times,
  `TZID` and offsets, and the phase gate opens a **pending owner action** for the manual import
  check (the `OA-01…OA-03` pattern: pending until an owner report).

## DR-124: Phase 10 backlog posture

- **No new backlog item at phase start.** Carried open items unchanged: `B-09-09`
  (`@coach/planner` has no `exports` map — Phase 10 F02 uses the same import pattern Phase 09 F02
  already uses; no manifest change here), `B-09-13` (pre-existing `SettingsPage` timing flake —
  do not tune a test; report as measured), `B-09-05` (Playwright milestone — **no Playwright in
  Phase 10**), `B-09-01/02/03/04/11`, `B-08-06`, `B-08-09`, `B-08-14` (README stale — no README
  refresh card in Phase 10; the README's "Calendar sync" line stays true), `B-03-05` (sequential
  build-bearing suites), `B-02-05` (AI half), and every earlier item.
- **Google Calendar sync is not backlogged**: it is already M2 Phase 14 (`TIMELINE.md`).
- **Owner manual check** for the Google/Apple `.ics` import is opened as a pending owner action at
  the Phase 10 gate, not a backlog item.

## DR-125: F01 gate — two out-of-scope QA pins AUTHORIZED (exact only); `.ics` contract readings accepted

- **A. F01 ACCEPT at rework loop 0** (`docs/reports/phase-10/features/F01-plan-ics-builder-gate.md`):
  QA verdict **PASS**, **0 production defects**, **49/49** acceptance tests, `tests/f01` 79/79,
  F01 `node --test` 23/23 with zero `not ok`, root **169 files / 3000 tests** ×2 `NODE_ENV`,
  `pnpm typecheck` **8** `Done`, build/lint/format/install green. All AC-F01-1 … AC-F01-11 PASS.
  Next feature **F02**. F01 commit authorized → `B-10-01`.
- **B. Two QA pins AUTHORIZED — QA-only, exact/additive, nothing removed, skipped, lowered or
  widened.** Both are pins DR-123 C already pre-authorized as a **class** (a root-dependency
  allowlist arm and the exact planner barrel count); leaving `tests/phase-02/**` and
  `tests/f07/**` off the enumerated list was a **PM enumeration gap**, not a QA overreach — QA
  stopped and reported as instructed.
  1. `tests/phase-02/f01-record-envelope-and-ulid/f01-workspace-manifest.test.mjs` — the local
     `rootAllow` array gains `'ical.js'` (root test-only devDependency, DR-121 C/D). The list
     stays **exact** (`deepStrictEqual`, no wildcard, no `>=`). This also turns the
     pre-authorized `tests/phase-04/f01-planner-skeleton-and-workspace-links/f01-guard-bite.test.ts`
     baseline green (`phase02.status` 1 → 0).
  2. `tests/phase-04/f07-readme-phase4-refresh/f07-readme-phase4.test.ts` — the exact planner
     runtime barrel array **9 → 10** (adds `buildPlanIcs`). Nothing else in the file changes;
     `tests/f07/**` is otherwise untouched (no README refresh, `B-08-14` unchanged).
  **Apply either in F02 QA or in the one phase-end pass (DR-123 B)** — `B-10-02`, **must close
  before the Phase 10 gate** (a QA suite cannot be red at the phase gate; `B-01-06` / `B-02-20`
  precedent). No other `tests/phase-02/**` or `tests/phase-04/f07-*` file is authorized; the two
  pins are not part of the F01 commit.
- **C. `.ics` contract readings ACCEPT AS-IS (owner-overridable):** `DESCRIPTION` line 1 distance
  = the session's `plannedDistanceM` (one decimal; strength `0.0 km`); a `null`-pace target
  renders `<label>: no target pace` (no pace invented, `formatPace` takes no `null`); the
  Appendix D strength exercise names are frozen duplicates inside `packages/planner/src/ics.ts`
  because the package boundary forbids importing `apps/web/src/reviews/strength/templates.ts`;
  windows crossing more than one DST transition use one `STANDARD` + one `DAYLIGHT` with yearly
  `RRULE`s; truncation (1 000 / 200 chars) happens **before** escaping, code-point safe.
- **D. `ical.js` resolved `^2.2.1` → 2.2.1**, root devDependency only, no production import —
  **DR-121 E fallback not triggered** (no `node-ical`, no QA-owned reader).
- **E. No threshold moved.** The pre-existing `TrendsScreen2year` 1000 ms budget trip under a
  concurrent run (1146 ms; isolated rerun green without code changes) is the `B-09-13` class — no
  test tuned; the phase-end regression runs the phase runners isolated (DR-123 B).

## DR-126: F02 gate — ACCEPT at rework loop 0; all Phase 10 features accepted; notes ruled

- **A. F02 ACCEPT at rework loop 0** (`docs/reports/phase-10/features/F02-ics-download-ui-gate.md`):
  QA verdict **PASS**, **0 production defects**, **42/42** acceptance tests (5 files, cap 50), F02
  `node --test` **23/23 ×2** (3 files, cap 15) zero `not ok`, root **172 files / 3013 tests** ×2
  `NODE_ENV`, `pnpm typecheck` **8** `Done`, install/lint/format/build green. All AC-F02-1 … AC-F02-10
  PASS. **All features accepted (F01, F02 — 2 of 2).** F02 commit authorized → `B-10-03`; next is
  the **one DR-123 B phase-end pass → `B-10-04`**.
- **B. Pins applied in F02 QA (3, exact/additive) — `B-10-02` CLOSED:**
  `tests/phase-09/f01-app-foundation/f01-ui-primitives.acceptance.test.tsx:163` (exact
  `UI_TRANSLATION_EN` group list + `'calendar'`, 16 → 17; DR-123 C class),
  `tests/phase-02/f01-record-envelope-and-ulid/f01-workspace-manifest.test.mjs:147` (`rootAllow`
  + `'ical.js'`, 7 → 8; DR-125 B item 1) and
  `tests/phase-04/f07-readme-phase4-refresh/f07-readme-phase4.test.ts:307` (planner barrel
  **9 → 10**; DR-125 B item 2). No other named DR-123 C pin needed a change.
- **C. Notes ruled ACCEPT AS-IS (no rework, no threshold moved):**
  1. **QA fixture bug** — three `f02-pages` fixtures passed the single `settings` object to the
     array-only `createMemoryAdapter`; fixed to `settings: [settings]`, 42/42 with no production
     change and no assertion weakened.
  2. **Three unauthorized dirty-worktree guards red** (`tests/phase-04/f01-…/f01-package-and-purity.test.ts`,
     `f02-scope-boundary.test.ts:131`, `f03-scope-boundary.test.ts:116`) — **not pin breaks, no
     edit authorized**: all three are changed-vs-HEAD arms that fail solely on F02's uncommitted
     `apps/**` paths and clear on the F02 commit (`B-10-03`); the `B-10-04` phase-end pass confirms
     them green on the committed tree.
  3. **Phase 04 strict virtual-typecheck probe timeout under a concurrent run** (6544 ms; isolated
     3214 ms) — `B-09-13` class, no test tuned; the phase-end regression runs the phase runners
     isolated (DR-123 B).
  4. **`calendar.filename` not a translation key** — REQ-F02-9 enumerates exactly eight keys; the
     filename comes from `buildPlanIcs` (`running-coach-plan.ics`, DR-122 §11).
  5. **`/plan` button mounts only in the ready state with a non-null plan**; the no-plan
     disabled+hint state is visible on `/settings` and on direct mount — literal REQ-F02-1 +
     DR-118 (the empty `/plan` shell stays unchanged).
  6. **Planner import through the relative barrel bridge** — `B-09-09` unchanged; no manifest
     change in Phase 10.
  7. **Build baseline 389 modules, JS 956.81 kB, CSS 12.01 kB, precache 8** — record only, no byte
     pin; the `B-10-04` phase-end pass owns the baseline record.
- **D. No REQ, AC, interface, cap or threshold moved.** Phase 10 stays `in_progress`, rework loop
  0, not blocked, no escalation open; the Google/Apple manual `.ics` import stays a pending owner
  action opened at the Phase 10 gate (DR-123 E).

## DR-127: Phase 10 phase-end regression FAIL — QA-only exact/additive `storageImporters` re-pin (3 files, 17 → 20) AUTHORIZED

- **A. QA phase-end regression FAIL on `D-10-R-01` only** (`docs/reports/phase-10/phase-regression-report.md`,
  one fresh clone at `9c0762d`): **3 deterministic stale exact pins** — one in each Phase 05
  source-scan file: `tests/phase-05/f01-dexie-local-adapter/f01-source-scan.test.mjs:825`,
  `tests/phase-05/f02-review-tables-migrations-persist/f02-source-scan.test.mjs:701`,
  `tests/phase-05/f03-file-export-import/f03-source-scan.test.mjs:594`. Each sorted
  `deepStrictEqual` `storageImporters` array pins **17** files; the tree has **20** — the missing
  three are the new F02 test files `apps/web/src/calendar/IcsDownloadButton.test.tsx`,
  `apps/web/src/calendar/planIcsExport.test.ts`, `apps/web/src/routes/PlanPage.test.tsx`.
  Phase-05 node family **145/148**; isolated rerun **114 tests / 111 pass / 3 fail** (deterministic,
  no concurrency). **0 production defects**; everything else green: root **4 × (172 files / 3013
  tests)**, `typecheck` **8** `Done`, install/lint/format/build (389 modules, precache 8 / 1300.66
  KiB – record only)/e2e/wrangler dry-run exit 0, all 9 isolated Vitest runners (Phase 10 **15 files /
  91/91**), Phase 10 node **46/46**, every other node family zero `not ok` (1446/1449 overall).
- **B. Ruling: PM enumeration gap, not a QA overreach.** The three files were last re-pinned by
  Phase 09 F04 and were **not** in Phase 10's re-pin set — the same class as `D-09-R-01` /
  `B-10-02`. **No production defect, no rework (loop 0)**; F01 and F02 ACCEPT stand.
- **C. AUTHORIZED — QA-only, exact/additive, these three files only.** Insert the three file names
  into each sorted `deepStrictEqual` `storageImporters` array (**17 → 20**) with a one-line Phase 10
  F02 comment; nothing removed, skipped, lowered or widened (no regex/glob, no `>=`); no other
  test, production, config or dependency file. No code/git write by PM.
- **D. QA then reruns the isolated phase-05 node family to 148/148** and updates
  `docs/reports/phase-10/phase-regression-report.md` (`D-10-R-01` **CLOSED**, verdict **PASS**).
  **`B-10-04` stays open**; next PM `phase-report.md` + `phase-gate.md`, state `awaiting_owner`,
  owner review opened (pending Google/Apple manual `.ics` import check, DR-123 E); **no milestone
  tag**, no merge, no deploy or secret command.

## DR-128: Phase 10 gate — COMPLETE, 2/2 ACCEPT, regression PASS, `awaiting_owner`; `OA-13` opened

- **A. Phase 10 is COMPLETE and stopped for owner review** — branch `phase-10-ics` at HEAD
  **`341e580`** (`phase-10: phase 5 importer pin update and phase regression [gate]` = the DR-127
  three-file re-pin + the regression report); features `c5f4702` F01 · `9c0762d` F02; range
  `e7ad9e7..341e580` = **82 files, +11 226 / −58**; gate commit 6 files, `+291 / −1`.
  **2/2 feature gates ACCEPT at rework loop 0** (phase rework budget unspent; **0 blocker /
  0 major / 0 minor open**); not blocked; no escalation open. State file
  `docs/reports/phase-10/state.md` → **`awaiting_owner`**; reports
  `docs/reports/phase-10/phase-report.md` + `phase-gate.md`.
- **B. QA full Phase 01–10 regression PASS — 0 product defects**
  (`docs/reports/phase-10/phase-regression-report.md`): one fresh clone outside the repository,
  clean before and after; the DR-127 QA-only exact/additive three-file re-pin is committed at
  `341e580`, so the committed state is the measured state. `D-10-R-01` **CLOSED** (phase-05 node
  **148/148 exit 0**); node guards **1449 / 1449** zero `not ok` (`tests/f01…f07` 533 +
  `tests/phase-02…08` 805 + `tests/phase-09` 65 + `tests/phase-10` 46); root **172 files / 3013
  tests** under `NODE_ENV` unset, `development`, `test` and `production`; `typecheck` **8** `Done`;
  install / lint / format / `test:e2e` / `wrangler deploy --dry-run` 0; build 389 modules, JS
  956.81 kB, CSS 12.01 kB, precache **8 / 1300.66 KiB** (record only, no byte pin); isolated
  runners phase-02 **2372** · phase-03 **742** · phase-04 **1102** · phase-05 **553** · phase-06
  **142** · phase-07 **184** · phase-08 **164** · phase-09 **190** · phase-10 **91**. **Production
  defects: 0 confirmed.** No flake reproduced (`SettingsPage` green in all four root runs;
  phase-02 `f10-merge-property` no timeout); no test tuned or retried until green.
- **C. All Phase 10 acceptance criteria PASS** (`AC-F01-1…11`, `AC-F02-1…10`): RFC 5545 parse with
  `ical.js`; event counts/times/`TZID`/`VTIMEZONE`; stable UIDs; `VALARM` on long runs only;
  `DESCRIPTION` structure + paces; framing/escaping; fail-closed `RangeError`; the download UI on
  `/plan` and `/settings` with failure modes; offline local data only; 375 px / 44 px / a11y /
  dark-light; **no Google permission / OAuth scope / calendar API / sync and no network**;
  `ical.js` root devDependency only, no runtime dependency, no new `apps/web` dependency. **One
  acceptance line is NOT automatable — the manual Google/Apple `.ics` import — and it is the owner
  action `OA-13` at this gate (DR-123 E).**
- **D. Backlog closed:** `B-10-04` (the DR-123 B phase-end pass), `B-10-01` / `B-10-03` (F01 / F02
  commits landed and in the clone ancestry), `B-10-02` (closed DR-126). **Open, non-blocking,
  unchanged:** `B-09-09` (planner `exports` gap), `B-09-13` (`SettingsPage` flake), `B-09-05`
  (Playwright milestone — no Playwright in Phase 10), `B-08-14` (README stale), and every earlier
  carried item. **No earlier item reopens**; no new item opened at this gate.
- **E. `OA-13` opened** (`docs/reports/owner-actions.md` §"Phase 10 owner review"): the manual
  Google/Apple `.ics` import check (long run + easy/quality + strength; local dates/times, two
  alarms on the long run) and accept or override **DR-120 … DR-128** (recommended default: accept
  as recorded), acknowledging the four open non-blocking items and the time-log result.
- **F. Time — recorded honestly:** measured wall span `2026-12-24T14:16:13+07:00` → closeout
  `2026-12-24T16:19:42+07:00` = **2 h 3 min 29 s**, same day, no overnight gap; logged rows
  `14:16:13` → `16:00:48` = 1 h 44 min 35 s; the QA phase-end pass and this closeout had no row
  before closeout. Active time is **not certifiable** (durations on 3 of 6 rows; both dev+QA rows
  are wall spans only with `~` starts). Combined with Phase 08's measured 4 h 22 min 36 s =
  **6 h 26 min 5 s** on wall spans — the **6 h combined Phase 8 + Phase 10 cap is exceeded by
  26 min 5 s** on the measured clock and can be certified neither way. No check, test or command
  was skipped because of time.
- **G. Withholding:** **no `docs/reports/phase-10/OWNER_APPROVED.md`** (PM never creates it),
  **nothing merged** into `integration` or `main`, **no milestone tag** (`m1-ready` is only eligible
  after the Phase 11 owner approval), no deploy or secret command; PM made **no code, test, config
  or git write** in this phase. Next action: **STOP — owner review of Phase 10** (`OA-13`).

## DR-129: Phase 11 scope and card split — final M1 phase, four cards (F01 generator, F02 button, F03 M1 acceptance A, F04 M1 acceptance B + phase-end)

Raised at **Phase 11 planning** (branch `phase-11-m1-hardening`, created from `integration` after
`docs/reports/phase-10/OWNER_APPROVED.md`, 2026-12-24: "Approved. Continue to Phase 11. After
Phase 11, owner will rework the plan.").

- **A. Scope.** Final M1 phase per `docs/reports/phase-11/execution-rules.md`: a deterministic
  seeded demo generator, a clearly labelled and easily removable "Load demo data" button, and the
  M1 hardening/acceptance checks (every rule R01–R22 fires when expected and nothing fires when it
  should not; dashboard charts; adjustment accept/reject/undo on the demo data; export/import keeps
  every review field; no network calls in the M1 build; 2-year render budget; AI-readiness
  checklist; clean-room + regression), then `docs/reports/m1-report.md` and a stop for owner
  review. The `m1-ready` tag is the orchestrator's step **after** owner approval (WORKFLOW §4).
- **B. Cards (max 4).** **F01** generator (`packages/shared/src/demo/**`, developer + QA parallel
  authoring); **F02** "Load demo data" button (`apps/web/src/demoData/**` + one `/settings`
  section, developer + QA parallel authoring); **F03** M1 acceptance A — rules R01–R22 matrix,
  charts, accept/reject/undo, no-network proof (**QA-led**); **F04** M1 acceptance B — export/import
  review fields, 2-year render budget, AI-readiness checklist, clean-room + full regression
  (**QA-led**, doubles as the execution-rules phase-end pass). "Tester-led, with developers only
  fixing assigned defects" (playbook Step 8) is implemented literally: F03/F04 carry **no**
  production file; a defect needs a PM defect assignment (explicit file list, one rework loop).
- **C. Spec readings (owner-overridable).** (1) The roadmap prompt says "every rule R01-R14" and
  "use the generator in the Playwright tests"; the **roadmap M1 DoD + playbook Step 8 line "every
  rule R01-R22 fires at least once on the demo data and nothing fires when it should not"** governs
  the rule set (all 22 rules), and **DR-109** governs the harness (jsdom, no Playwright) — the
  "Playwright tests" clause is read as "the automated test suite". (2) The review-spec addition's
  "every rule R15-R22 fires at least once" is a subset of the same matrix. (3) "Mid-range phone
  profile" is defined in **DR-133** (no device harness exists; DR-113 honesty rule applies).
- **D. Scope out.** No AI, no Coach tab, no network beyond the same-origin `/api/health`, no
  Strava, no accounts/Drive, **no Playwright**, no new dependency or workspace package, no schema /
  rule / threshold / config change, no change to the Phase 01 F06 dev stub or the Phase 09
  fixtures, no README refresh (`B-08-14` stays open), no deploy/secret/merge/tag/`OWNER_APPROVED.md`.
- **E. PM writes docs only** (`docs/reports/phase-11/**`, `status.md`, `backlog.md`, `decisions.md`,
  `owner-actions.md`, `time-log.md`, `memory-bank/*`); no code, test, config or git write.

## DR-130: Phase 11 dependencies — **none new**; the generator lives inside `packages/shared/src/demo/**`, not a new package

- **A. No dependency change.** No runtime or dev dependency is added in Phase 11. **No Playwright**
  (`DR-109` stands; `jest`/`happy-dom`/`fast-check` are not added either — the seeded PRNG and the
  existing Vitest + jsdom + `@testing-library/react` + `fake-indexeddb` stack cover every card).
  Root `package.json`, `apps/*/package.json`, `packages/*/package.json` and `pnpm-lock.yaml` stay
  byte-identical; the DR-06 / DR-14 / DR-65 dependency guards stay untouched.
- **B. Generator location — `packages/shared/src/demo/**` (chosen) vs `packages/shared/demo/**`
  (rejected) vs a new `packages/demo` workspace (rejected).**
  - Chosen: `packages/shared/src/demo/`. `packages/shared/tsconfig.json` includes `["src"]` only, so
    a sibling `demo/` directory would escape `pnpm typecheck` (and the `tests/f01` purity walk);
    `src/demo/` is typechecked, covered by the existing scan and consistent with `src/review/`. It
    needs **no manifest change**: the `exports` map stays `{ ".": "./src/index.ts" }` and the four
    additive runtime symbols ride the existing barrel (the DR-14 / DR-27 A positive-pinning
    pattern).
  - Rejected: `packages/shared/demo/` (would need `tsconfig.include` + an `exports` subpath, both
    manifest/tsconfig changes a Phase 11 hardening phase should not make); a new `packages/demo`
    workspace (would move `tests/f01` `PACKAGES`, the DR-14 allowlists, `pnpm-workspace.yaml` and
    the lockfile for one dev-only module).
  - Consequence: the generator may only use **relative imports inside `packages/shared`** and
    `zod` — the `tests/f01` purity scan forbids `@coach/*` and `node:*` in `packages/shared/src/**`,
    so it cannot call `@coach/fitness` or `@coach/planner`; it builds a structurally valid `Plan`
    itself through the shared schemas (a deliberate consequence, recorded here).
- **C. No new dependency is needed for the perf measurement**: jsdom `performance.now()` (DR-113
  precedent) and the existing Vitest runner.

## DR-131: F01 generator contract defaults

- **A. Public surface (exactly 4 runtime names, additive to the `@coach/shared` barrel):**
  `DEMO_SEED`, `DEMO_PROFILE`, `generateDemoData({ seed, startDate, weeks })`,
  `demoDatasetCounts(data)`. Types `DemoData`, `DemoDataCounts`, `GenerateDemoDataInput` are erased.
- **B. Purity.** No clock, no `Math.random`, no I/O, no `node:*`, no `@coach/*`, no `process`, no
  `crypto`; a local seeded PRNG (`prng.ts`) and `createUlid(nowMs, randomBytes)` with a seeded byte
  source are the only randomness. Deterministic across runs, processes and host timezones.
- **C. Shape.** `DemoData` = `profile` (Appendix A verbatim), `goal`, `settings` (metric,
  `Asia/Jakarta`, Appendix B default session times), `plan` (Saturday quality, Sunday long,
  Strength A/B/C Mon/Wed/Thu, every 4th week recovery), `activities`, `laps`, `strengthSessions`,
  `runReviews`, `strengthReviews`, `followUps`, `weeklyReviews`. **No `advice`, no `adjustments`, no
  `drafts`** — the app's own `evaluate` run produces advice and proposals from the loaded history
  (that is the M1 proof).
- **D. Weeks.** `12` (review dataset) and `104` (2-year dataset), same code path, no second fixture.
  Any other `weeks`, a non-integer/negative `seed` or a non-Monday/malformed `startDate` throws a
  `RangeError` naming the argument.
- **E. Every record validates through its shared schema at generation time** (fail-closed
  `RangeError` naming record + field); ids are canonical ULIDs, unique, stable per seed; envelopes
  carry `schemaVersion: RECORD_SCHEMA_VERSION` and `deletedAt: null`; timestamps derive from the
  record's own date, never a clock.
- **F. Scenarios** (12-week dataset, documented week by week): normal block; missed long run; two
  low-strength high-RPE weeks; left-calf niggle → pain entry + follow-up; recovery week (~70 %);
  heat+stomach challenge pattern (R16); skipped session with reason pattern (R17); strength
  sessions with RIR/extra sets reaching R18, R19, R20, R21; next-day soreness answers; and the
  R01–R14 triggers read from `packages/coach-engine/src/rules/*` and `REVIEW_CONFIG` (**thresholds
  are read, never guessed**). A trigger that cannot be reached honestly is reported in the dev
  report, not forced.
- **G. Synthetic only**: no real health data, no identifiers, no emails, no URL string, no AI
  wording; free text synthetic ASCII within the schema caps.

## DR-132: F02 "Load demo data" button defaults

- **A. Not a dev stub.** The button **ships in the production build** (no `import.meta.env.DEV`
  gate): the owner loads the sample in the installed PWA for the M1 trial. The Phase 01 F06
  "Load demo profile" stub stays byte-identical and pinned (`tests/f06`, `tests/f03`, `tests/f04`);
  the new label "Load demo data" is distinct from the F06 "Load demo profile" string, so the
  `dist/**` F06 scan stays green unedited.
- **B. Easily removed** = `apps/web/src/demoData/**` + **one import line** + **one JSX block** in
  `apps/web/src/routes/SettingsPage.tsx` + the 8 `settings.demoData*` translation keys. No other
  production module imports the directory (QA pin).
- **C. Placement.** `/settings`, a new `<h2>` "Demo data" section, button accessible name
  "Load demo data", honest intro line (12 weeks of synthetic sample data on this device; nothing
  leaves the device). 8 additive keys in the existing `settings` group, no new group.
- **D. Behaviour.** Loader `loadDemoData(services)` computes `startDate` (the Monday 12 weeks before
  the local date of `services.now()` in `services.timeZone`) and writes the 12-week dataset through
  `services.adapter` only to `profile`, `plans`, `activities`, `laps`, `strength`, `settings`,
  `runReviews`, `strengthReviews`, `followUps`, `weeklyReviews` — nothing to `advice`, `adjustments`,
  `drafts`, `syncQueue`. Ids/timestamps are the generator's; a repeat load upserts (no duplicates).
- **E. Non-destructive.** If any record already exists in those collections, the first click only
  shows a confirmation ("Load anyway" / "Cancel"); nothing is deleted, and no record is overwritten
  except ids the loader wrote itself. Status line (`role="status"`) reports `demoDatasetCounts`; a
  failure shows one fixed error line and logs nothing.
- **F. No network, no `localStorage`/`sessionStorage`/`document.cookie`, no direct `indexedDB`, no
  `dexie`, no `LocalAdapter`/`createLocalAdapter` name, no `@coach/*` deep import, no HTML sink, no
  dynamic code, no console output, no URL. 375 px, 44 px target, keyboard reachable, dark classes.

## DR-133: Phase 11 M1 acceptance measurement rules, test layout, caps and pre-authorized QA pins

- **A. Test layout.** New QA runner `tests/phase-11/vitest.config.ts` (the Phase 10 alias pattern:
  five `@coach/*` source barrels, `zod`, React/testing-library to `apps/web/node_modules`,
  `NODE_ENV: 'test'`; per-file `// @vitest-environment jsdom` for UI suites) running
  `tests/phase-11/f*/**` only. Root `vitest.config.ts`, the root `test` script and the 11-script
  inventory stay untouched. Dirs: `f01-demo-data-generator/`, `f02-load-demo-data/`,
  `f03-…/`, `f04-…/` (QA-owned). **Caps per feature** (execution rules): ≤ **50 Vitest** tests,
  ≤ **15 `node --test` files**; no mutation suite, no TZ matrix, no per-feature fresh clone.
- **B. Measurement rules.**
  1. **Rules R01–R22:** every rule fires at least once on the 12-week demo data through the app's
     engine path (`loadEngineRecords` → `buildEvaluateContext` → `evaluate`/`runEngine`); **nothing
     fires when it should not** (clean-window absence set, trimmed-dataset absence set, empty
     history, deterministic ordering). A rule that cannot fire is a **F01 generator defect**
     reported by QA — never worked around in the test.
  2. **Charts:** rendered through the real screens with the seeded demo services; each chart must
     render a series (not the empty state) whose length matches the model from the same records.
  3. **Accept / reject / undo:** exercised through `runEngine`, `acceptAdjustment`,
     `rejectAdjustment`, `undoLastAccepted` on the demo data, including one guardrail-refused
     proposal (disabled Accept + violations). Undo is offered for the most recent accepted
     adjustment only.
  4. **2-year performance ("within 1 second on a mid-range phone profile"):** no device harness
     exists (DR-109), so the measurement is jsdom `performance.now()` around the render of
     `TrendsScreen`, `HomeDashboard`, `PlanView` and `AdviceScreen` fed by
     `generateDemoData({ weeks: 104 })` — three runs, **median** reported with min/max, DOM node
     count, record counts and generator JSON size. **Acceptance: median ≤ 1000 ms per screen**;
     **headroom target ≤ 250 ms** (a 4× slower device still fits 1 s). Between 250 ms and 1000 ms:
     PASS, the measured number recorded, a backlog item and the owner action **`OA-14`** (real
     mid-range-phone measurement) opened at the gate. Above 1000 ms: FAIL + backlog with the
     measured number. **The fixture, the budget and the assertion are never tuned** (DR-113).
  5. **No network in the M1 build:** `apps/web/src/**` (non-test) calls `fetch(` from exactly one
     site (`apps/web/src/api/health.ts`, same-origin `/api/health`), no `XMLHttpRequest`/
     `WebSocket`/`EventSource`/`sendBeacon`/`importScripts`, no external URL; the demo modules
     carry no URL and no network call; `dist/**` (after `pnpm build`, run sequentially per
     `B-03-05`) carries no second endpoint, no AI/coach route, no external origin and the PWA
     runtime rules stay the Phase 01 set.
  6. **Export/import:** `exportAll` → `importAll` into a fresh `fake-indexeddb` database is
     deep-equal field by field for the five review collections and for `activities`, `laps`,
     `strength`, `plans`, `profile`, `settings`; checksum stable; corrupt import leaves the DB
     unchanged.
  7. **AI-readiness checklist (roadmap §3):** verified item by item with evidence — (i) `Advice`
     and `Adjustment` carry `source: 'rule'` in M1 (`'ai'` never written; source scan) plus
     `status`, `reason`, `createdAt`, diff; (ii) check-ins stored per session and read by the
     aggregation through the existing helpers; (iii) readiness **derived and reproducible** —
     recomputing `computeReadiness` for any `readinessHistory` checkpoint returns the same status
     and reasons; **PM ruling: M1 stores check-ins and recomputes readiness deterministically
     instead of storing a readiness snapshot record; no new collection/schema/migration in Phase
     11 (owner-overridable)**; (iv) every `Adjustment` comes from `proposeAdjustment` through the
     single call site (`apps/web/src/advice/engine.ts` in `runEngine`) and is written only by
     `writeAdjustmentRecord`.
- **C. Pre-authorized QA-only pins (exact, additive, stricter only; no deletion, skip, `only`,
  loosened tolerance or widened allowlist; report before → after per assertion in the QA report;
  PM reviews the diff).**
  - **F01:** `tests/f01/workspace-contract.test.mjs` — exact `packages/shared/src` set
    **51 → 57** (`demo/index.ts`, `demo/index.test.ts`, `demo/prng.ts`, `demo/prng.test.ts`,
    `demo/generator.ts`, `demo/generator.test.ts`), the top-level `readdirSync` array `+ 'demo'`,
    floor **51 → 57**. `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` — exact runtime
    surface **103 → 107** (`DEMO_SEED`, `DEMO_PROFILE`, `generateDemoData`, `demoDatasetCounts`)
    plus the `it.each` entries.
  - **F02:** `tests/phase-05/f01-dexie-local-adapter/f01-source-scan.test.mjs`,
    `tests/phase-05/f02-review-tables-migrations-persist/f02-source-scan.test.mjs`,
    `tests/phase-05/f03-file-export-import/f03-source-scan.test.mjs` — exact `storageImporters`
    array **20 → 20 + k** (the new `apps/web/src/demoData/**` files importing `@coach/storage`, as
    measured); the `LocalAdapter|createLocalAdapter` allowlist must **not** grow.
    `tests/phase-09/f01-app-foundation/f01-source-pins.test.mjs` (exact module/section
    enumerations only; the AI-copy, no-URL, no-console, no-`localStorage` and barrel-import arms
    stay byte-identical); `tests/phase-09/f01-app-foundation/f01-ui-primitives.acceptance.test.tsx`
    (exact translation-key count only if pinned; the group list must not change); any Phase 09/10
    QA pin that enumerates `SettingsPage` sections/headings or the `apps/web/src` module list —
    exact, additive, as measured.
  - **F03/F04:** nothing pre-authorized; the phase-end pass audits the F01/F02 pins only.
  - **Never pre-authorized:** `tests/f06/**`, `tests/f03/**`, `tests/f04/**`, `tests/f07/**`,
    `tests/f02/**`, `tests/phase-03/**`, any no-network/no-AI/privacy guard, any AC, tolerance,
    budget or threshold, `packages/**` manifests/tsconfig, root `package.json`, `pnpm-lock.yaml`.
    A red pin outside this list: **QA stops and reports**; PM rules (fix now / rework / backlog).
- **D. One cross-phase guard re-pin pass, one fresh clone, one full regression** at the phase end
  (F04), then `docs/reports/phase-11/phase-report.md`, `phase-gate.md`,
  `docs/reports/m1-report.md`, state `awaiting_owner`, stop for the owner.

## DR-134: Phase 11 backlog posture

- **Owned by Phase 11:** **`B-09-02`** (the 2-year render measured in jsdom rather than on a phone;
  F04 measures with the generator and DR-133 §B4 decides pass/backlog + `OA-14` — it closes only
  with the proxy evidence and the owner action opened, never with a device claim) and **`B-07-03`**
  (strength weights start empty — **F01**'s demo data seeds a starting weight per exercise so the
  demo strength sessions prefill like later ones; a Settings "current weights" UI stays out of
  scope and stays open).
- **`B-09-05` (Playwright milestone) — NOT owned by Phase 11:** DR-109 stands, no browser harness
  is added, `pnpm test:e2e` stays the Phase 1 placeholder, and `B-09-03`, `B-06-11`, `B-07-02` stay
  with `B-09-05`. Owner decision (the M1 review is the next natural point).
- **Unchanged and carried (open, non-blocking):** `B-09-09` (planner `exports` gap), `B-09-13`
  (`SettingsPage` timing flake / concurrency), `B-08-14` (README stale — a later README card),
  `B-03-05` (build-bearing suites sequential), `B-03-06` (guard `TypeError` class), `B-02-22`,
  `B-01-10` (bundle size) and every earlier carried item; **nothing reopens**.
- **No new backlog item at phase start.** A defect found in a gate is added there.

## DR-135: F01 gate — ACCEPT; phase-end QA-only exact/stricter re-pin AUTHORIZED for 6 older cross-phase guards (DR-133 C enumeration gap)

Raised at the **Phase 11 F01 gate** (2026-12-24, `features/F01-demo-data-generator-gate.md`).

- **A. Gate.** F01 **ACCEPT at rework loop 0**, 0 open defects, 0 rework consumed; QA verdict
  **PASS**, **0 production defects**, 49/49 F01 Vitest acceptance tests (cap 50), 18/18 F01
  `node --test` static guards (cap 15), `tests/f01` 66/66, `pnpm test` 175 files / 3045 tests under
  `NODE_ENV` unset and `production`, `pnpm typecheck` **8** `Done`, install/lint/format/build 0,
  barrel runtime surface **103 → 107**, `packages/shared/src` **51 → 57**. **AC-F01-1 … AC-F01-11
  all PASS.** F01 commit **AUTHORIZED** → `B-11-01` (`phase-11: deterministic demo-data generator
  [F01]`, explicit paths only, never `git add -A`).
- **B. The 7 red assertions in 6 older cross-phase guard files are a PM enumeration gap, not a QA
  or developer defect.** `packages/shared/src/demo/generator.ts` is a legitimate new consumer and
  emits the contracted synthetic values: the `['A','B','C']` template-order literal, an import +
  validation reference to `activityLapSchema` (REQ-F01-7) and the `'sharp'` pain character
  (scenarios 4/8). Each red arm is a pre-`demo/` **single-definition or point-in-time** pin (five
  phase-02 `f0*-source-scan` regexes and the phase-08 `f01-source-pins` shared-`src` file count
  57 vs 51). QA correctly stopped and reported under DR-133 C rather than editing them; **no
  production data is changed to satisfy a guard.**
- **C. Authorization — QA-only, exact/stricter, in the ONE phase-end pass (DR-133 D) →
  `B-11-02`, must close before the Phase 11 gate.** Files: `tests/phase-02/f04-activity-and-strength-schemas/f04-source-scan.test.mjs`
  (2 arms), `tests/phase-02/f05-template-plan-session-schemas/f05-source-scan.test.mjs` (1),
  `tests/phase-02/f07-review-enums-and-translation/f07-source-scan.test.mjs` (1),
  `tests/phase-02/f08-review-config-pain-late-helpers/f08-source-scan.test.mjs` (1),
  `tests/phase-02/f09-review-schemas/f09-source-scan.test.mjs` (1),
  `tests/phase-08/f01-engine-foundation/f01-source-pins.test.mjs` (`packages/shared/src` **51 → 57**
  — the exact values DR-133 C already pre-authorized for `tests/f01`). Terms: the five source scans
  are re-pinned by naming `packages/shared/src/demo/generator.ts` as an explicit allow-listed
  **consumer** site (imported, never redeclared) for the `activityLapSchema` / `'A' | 'B' | 'C'` /
  `'sharp'` arms — exact path, exact value, `deepStrictEqual`/equal-or-stricter; nothing deleted,
  skipped, focused or regex-widened; every other arm byte-identical; a **bite control** per
  re-pinned arm (a second definition appearing outside the allow-list still fails); before → after
  reported per assertion in the QA report and the PM reviews the diff. **Same authorization covers
  any other same-class Phase 11 pin found red at phase end** (a point-in-time/single-definition pin
  the demo generator or the F02 loader legitimately invalidates) — QA-only, exact/stricter,
  reported; if a red is not that class, QA stops and PM rules. **Never** authorized:
  `tests/f06/**`, `tests/f03/**`, `tests/f04/**`, `tests/f07/**`, `tests/f02/**`,
  `tests/phase-03/**`, any no-network/no-AI/privacy guard, any AC/tolerance/budget/threshold,
  manifests, tsconfig, `pnpm-lock.yaml`, production code.
- **D. Rulings on F01 notes.** The two optional Appendix A fields (`restingHr: 58`, `maxHr: 188`)
  are **ACCEPTED as recorded**: `maxHr` is required for R04 to be reachable honestly (DR-97 §8) and
  every Appendix A value is verbatim. QA's two guard-bite self-test fixes (semicolon-tolerant barrel
  grammar; `node:` import token in `FORBIDDEN_TOKENS`) are accepted — QA-owned, nothing lowered, bite
  preserved. The dev-flagged `pnpm format:check` red was a QA-owned F01 acceptance file and is
  fixed; `pnpm format:check` is green.
- **E. Backlog.** New `B-11-01` (F01 commit, AUTHORIZED) and `B-11-02` (DR-135 re-pin, due before
  the Phase 11 gate). `B-09-02` (F04) and `B-07-03` demo-data half (F01 — generator seeds a starting
  weight per exercise) unchanged; everything else carried stays open and non-blocking. **Next:
  F02** (`features/F02-load-demo-data-button.md`). No REQ, AC, interface, cap or threshold moved.
  PM wrote docs only — no code, test, config or git write.

## DR-136: F02 gate — ACCEPT; QA-only exact re-pin of `tests/f06/component.test.mjs` headingCount 3 → 4 AUTHORIZED (phase-end pass); card note corrected to REQ-F02-5

Raised at the **Phase 11 F02 gate** (2026-12-24, `features/F02-load-demo-data-button-gate.md`).

- **A. Gate.** F02 **ACCEPT at rework loop 0**, 0 open defects, 0 rework consumed; QA verdict
  **PASS**, **0 production defects**, **33/33** F02 Vitest acceptance tests (4 files, cap 50),
  **12/12** F02 `node --test` static guards ×2 (cap 15) zero `not ok`, phase-05 source scans
  **114/114**, phase-10 `f02-source-pins` **11/11**, `f02-pages.acceptance` **8/8**, affected
  cross-phase node guards **614 / 613** (the one fail is the F06 pin below), root install
  --frozen-lockfile / lint / `format:check` / build 0 (precache 8 / 1325.06 KiB — record only),
  `pnpm typecheck` **8** `Done`, `pnpm test` **177 files / 3080 tests** under `NODE_ENV` unset and
  `production`. **AC-F02-1 … AC-F02-11 all PASS.** Shipped `apps/web/src/demoData/{loadDemoData.ts,
  LoadDemoDataButton.tsx}` + colocated tests, one import line + one JSX line in `SettingsPage.tsx`,
  8 additive `settings.demoData*` keys (46 → 54, 17 groups unchanged); loader writes the ten
  collections through `services.adapter` only (228 writes), nothing to `advice`/`adjustments`/
  `drafts`/`syncQueue`, repeat load upserts; guard over the ten written collections; ships in the
  production build (no `DEV` gate), F06 stub untouched and absent from `dist/**`; no manifest,
  tsconfig, lockfile, schema, config, rule or dependency change. F02 commit **AUTHORIZED** →
  `B-11-03` (`phase-11: load demo data button [F02]`, explicit paths only, never `git add -A`).
- **B. `tests/f06/component.test.mjs:442` headingCount 3 → 4 — AUTHORIZED, QA-only, exact, in the
  ONE phase-end pass (DR-133 D) → `B-11-04`, must close before the Phase 11 gate.** The new F02
  `<h2>` "Demo data" (REQ-F02-1) adds a fourth heading on `/settings`; the guard is a
  point-in-time heading count written pre-F02. `tests/f06/**` is **never pre-authorized**
  (DR-133 C, DR-135 C), so QA correctly stopped and reported rather than editing it — **PM
  enumeration gap, not a QA or developer defect; no production change; no rework.** Terms: that
  one assertion's `headingCount` **3 → 4** only; the stub/label/nav assertions in the same test
  stay byte-identical; nothing deleted, skipped, focused or widened; before → after reported in
  the QA report and the PM reviews the diff. **Same authorization covers any other same-class
  Phase 11 pin** (a point-in-time heading/section/count pin the F02 "Demo data" section
  legitimately invalidates) found red at phase end — QA-only, exact, reported; a red that is not
  that class: QA stops and PM rules. **Never** authorized: any behavioural F06 stub assertion, any
  no-network/no-AI/privacy guard, any AC/tolerance/budget/threshold, manifests, tsconfig,
  `pnpm-lock.yaml`, production code.
- **C. Card note corrected — REQ-F02-5 governs.** The F02 card's Required Test Coverage bullet
  "a store with only `advice` → confirm path" contradicted REQ-F02-5 ("the collections it writes")
  and AC-F02-11 (`advice` untouched). Dev flagged it and QA followed REQ-F02-5 + its own
  acceptance: a store holding only `advice` **loads directly** (the guard reads the ten written
  collections only). The bullet is corrected in `features/F02-load-demo-data-button.md`; no
  production change, no rework, no AC moved.
- **D. Notes ruled.** The lap-row envelope lift (`<activityId>-lap-<index>`, deterministic,
  clock-free, idempotent) is **ACCEPTED as recorded**. QA's own guard fixes (token count 2 → 3
  with the import-path and one-JSX-line assertions unchanged; group list sorted both sides +
  `length === 17`), its lint/format fixes and its 7 formatted files are accepted — QA-owned,
  nothing lowered, bite controls green. The once-seen `B-09-13` `SettingsPage` flake is the known
  pre-existing non-blocking item (DR-117), no test tuned.
- **E. Backlog.** New `B-11-03` (F02 commit, AUTHORIZED) and `B-11-04` (DR-136 re-pin, due before
  the Phase 11 gate); `B-11-01` (F01 commit) and `B-11-02` (DR-135 re-pin) stand. `B-09-02` (F04)
  and `B-07-03` demo-data half unchanged; everything else carried stays open and non-blocking.
  **Next: F03 — M1 acceptance A** (`features/F03-m1-rule-chart-pipeline-acceptance.md`, QA-led).
  No REQ, AC, interface, cap or threshold moved. PM wrote docs only — no code, test, config or git
  write.

## DR-137: F03 gate — ACCEPT; R18/R19/R20 drafts-only ruled design; the DR-135 C / DR-136 B re-pins applied in F03 (timing deviation accepted, `B-11-02`/`B-11-04` closed)

Raised at the **Phase 11 F03 gate** (2026-12-24,
`features/F03-m1-rule-chart-pipeline-acceptance-gate.md`).

- **A. Gate.** F03 **ACCEPT at rework loop 0**, 0 open defects, 0 rework consumed; QA verdict
  **PASS**, **0 production defects**, **50/50** F03 Vitest acceptance tests (4 files, cap 50) ×2,
  **12/12** F03 `node --test` guards (3 files, cap 15) ×2 zero `not ok`, the 6 DR-135 files +
  `tests/f06/component.test.mjs` **144/144**, `pnpm lint` / `format:check` / `build` 0 (precache 8 /
  1325.06 KiB — record only), `pnpm typecheck` **8** `Done`, `pnpm test` **177 files / 3080 tests**
  under `NODE_ENV` unset and `production`. **AC-F03-1 … AC-F03-8 all PASS.** All 22 rules
  R01…R22 fire on the 12-week demo data through `loadEngineRecords → buildEvaluateContext →
  evaluate` (exact fired set, no unregistered id); clean-window (weeks 1–2) absence set, three
  trimmed-dataset absence sets (R16 / R17 / R18–R21), empty history 0/0, in-process and
  cross-process determinism; every chart and 7E display rendered through the real screens with
  series equal to their models (incl. left-calf pain map, 15 RIR exercises, readiness history,
  review markers, Advice lines); Accept / Reject / Undo / undo-latest-only / R22 guardrail refusal
  (disabled Accept + `param_out_of_range`) with no valid proposal into peak/taper/red; no-network
  proof over 124 `apps/web/src` modules (`fetch(` = `api/health.ts` only), 5 demo modules and the
  built `dist/**` (endpoints `['/api/health']`, 0 AI/coach routes, PWA rules = the Phase 01 set);
  every fixture generated by `generateDemoData`. No production, config, dependency, rule or
  threshold change; no assertion deleted, skipped, focused or widened; caps respected (50/50,
  3/15 node files). F03 commit **AUTHORIZED** → `B-11-05` (`phase-11: M1 acceptance A rule, chart,
  pipeline and no-network proof [F03]`, explicit paths only, never `git add -A`; the seven re-pinned
  guard files stay out and land with the F04 phase-end pass).
- **B. Rule note — R18/R19/R20 are drafts-only by design (no defect, no card change).** The engine
  emits those three rules as adjustment drafts only (`finalizeResult([], adjustments)`:
  `strength_increase_weight` 36, `strength_add_set` 36, `strength_reduce` 7), so the matrix
  asserts their firing surface on the draft (rule id, the rule's own draft type, owned
  exercise/target, registry `why`); R21 emits 93 advice + 27 drafts. **Ruled: engine design — the
  draft assertion is the correct evidence; no defect, no rework, no backlog item.**
- **C. The DR-135 C / DR-136 B re-pins were applied in F03, not in the phase-end pass — timing
  deviation only, ACCEPTED.** The F03 card pre-authorized no edit, and DR-135 C / DR-136 B slated
  those re-pins for the one phase-end pass (DR-133 D). QA applied them in this F03 round (report
  §7): the 6 older cross-phase guard files (7 arms — `f04` 2, `f05` 1, `f07` 1, `f08` 1, `f09` 1,
  `tests/phase-08/f01-source-pins` shared `src` **51 → 57**) and `tests/f06/component.test.mjs`
  `headingCount` **3 → 4**. **PM read-only diff review confirmed** each re-pin is the exact
  authorized value, names `demo/generator.ts` as an allow-listed **consumer**, keeps
  `deepStrictEqual`/exact equality (a third site still fails) and leaves every other arm
  byte-identical. **Ruled: sequencing only, not a QA overreach or scope change** — the edits were
  already authorized, test-only, QA-owned, exact/stricter. The `'stopped'` arm in `f08`/`f09`
  (synthetic scenario-week-8 data, alongside the authorized `'sharp'`) is the same class in
  already-named files and is **accepted as recorded**; `'burning'`/`'slowed'` arms unchanged.
  **`B-11-02` and `B-11-04` CLOSED** on this diff review; the F04 phase-end pass still audits them
  to exact/stricter-only inside the fresh clone and re-runs the full Phase 01–11 regression; the
  re-pinned files commit with that pass, not with F03.
- **D. Backlog.** New `B-11-05` (F03 commit, AUTHORIZED); **`B-11-02` CLOSED**, **`B-11-04`
  CLOSED**; `B-11-01`, `B-11-03` stand as recorded. `B-09-02` (F04) and `B-07-03` demo-data half
  closed / Settings "current weights" UI open; everything else carried stays open and
  non-blocking; nothing reopens; no new defect item.
  **Next: F04 — M1 acceptance B** (`features/F04-m1-export-import-perf-ai-readiness.md`, QA-led,
  plus the phase-end pass: export/import review fields, 2-year render budget, AI-readiness
  checklist, re-pin audit, one fresh clone, full Phase 01–11 regression → `phase-report.md`,
  `phase-gate.md`, `docs/reports/m1-report.md`, state `awaiting_owner`, stop for owner review).
  No REQ, AC, interface, cap or threshold moved. PM wrote docs only — no code, test, config or git
  write.

## DR-138: F04 gate — ACCEPT (acceptance B); D-F04-1/2/3 ruled (wording corrected, frozen pipeline accepted, backlog); phase-end pass AUTHORIZED next

Raised at the **Phase 11 F04 gate** (2026-12-25,
`features/F04-m1-export-import-perf-ai-readiness-gate.md`).

- **A. Gate.** F04 **ACCEPT at rework loop 0**, 0 open defects, 0 rework consumed; QA verdict
  **PASS**, **0 production defects**, **AC-F04-1 … AC-F04-4 PASS** (AC-F04-5 fresh clone and
  AC-F04-6 full Phase 01–11 regression are **not** in this round — phase-end pass, next action);
  F04 Vitest **29 / 50** (4 files), F04 `node --test` **1 / 15** files (8 tests); export/import
  **229 records** deep-equal across 14 collections (104-week boundary 2,078 records, 1,815,134 B);
  perf medians Trends **228.6** isolated / **269.0–294.8** parallel, Home **120.2**, Plan
  **145.6**, Advice **94.6** — all **≤ 1000**; headroom ≤ 250 ms met except Trends in the two
  parallel runs (PASS band, recorded); AI-readiness items 1–4 PASS; DR-135 C / DR-136 B re-pin
  audit exact/stricter, no further pin edits; root lint / format:check / build 0, typecheck **8**
  `Done`, `pnpm test` **177 files / 3080 tests** under `NODE_ENV` unset and `production` (known
  `B-09-13` flake, standalone 3/3, rerun green). QA-only delivery: `tests/phase-11/f04-*/**`
  (6 files) + the QA report; no production, config, dependency, rule or threshold change.
- **B. D-F04-1 — wording corrected, no production change.** Card / roadmap §3 said
  `source: 'rule'`; the frozen DR-17/DR-18 schema is `'engine' | 'ai'` and M1 produces `'engine'`
  only. The F04 card REQ-F04-4.1 is corrected to `'engine'`; schema frozen, no defect.
- **C. D-F04-2 — frozen DR-105 pipeline accepted as satisfying checklist item 4; wording
  corrected; backlog `B-11-07`.** `proposeAdjustment` has **0** production call sites; the M1 path
  is `makeDraft` → `evaluate` → `runEngine` → `writeAdjustmentRecord` (single writer, 4 call
  sites). Card REQ-F04-4.4 corrected; no production change in Phase 11; a future AI-source card
  must route through `proposeAdjustment` (`B-11-07`, owner, non-blocking).
- **D. D-F04-3 — accepted as recorded, no defect.** The frozen `userSettingsSchema` keeps the
  Phase 02 `ai` sub-object as a disabled placeholder (`enabled: false`, `monthlyCallBudget: 20`,
  no provider/model/credential, no UI control); "no AI settings in M1" is read as "no AI
  configuration surface".
- **E. Perf / `OA-14` / `B-09-02`.** Trends parallel medians 269.0 / 294.8 ms are in the 250–1000
  PASS band per DR-133 B4 → **`OA-14`** opened (real mid-range-phone measurement; no device claim
  by an agent, DR-113). **`B-09-02` CLOSED** on the proxy evidence + `OA-14` opened (DR-134
  terms).
- **F. Backlog.** New **`B-11-06`** (F04 commit AUTHORIZED: `phase-11: M1 acceptance B
  export/import, 2-year render, AI-readiness [F04]`, explicit paths only, never `git add -A` —
  `tests/phase-11/f04-*/**`, the F04 reports, PM docs, **and the DR-135 C / DR-136 B re-pinned
  guard files**), **`B-11-07`** (proposeAdjustment routing, owner), **`B-11-08`** (phase-end pass
  pending: one fresh clone, full Phase 01–11 regression, `phase-regression-report.md`,
  `m1-report.md`, `phase-report.md`, `phase-gate.md`, state `awaiting_owner`, stop for owner —
  must close before the Phase 11 gate). `B-11-01`, `B-11-03`, `B-11-05` stand; `B-07-03`
  demo-data half closed / Settings UI open; everything else carried stays open, non-blocking;
  nothing reopens.
- **G. Next action.** Phase-end pass (DR-133 D): commit F04 tests/report + the DR-135/136 re-pins
  (`B-11-06`), one fresh clone, full Phase 01–11 regression, `phase-regression-report.md`, then
  `docs/reports/m1-report.md`, `phase-report.md`, `phase-gate.md`, state `awaiting_owner`, stop
  for owner review. PM wrote docs only — no code, test, config or git write.

---

## DR-139: Phase 11 gate — **ACCEPT 4/4, COMPLETE, `awaiting_owner`**; regression PASS after `D-11-R-01` / `D-11-R-02`; owner gate REQUIRED, `OA-15`; `m1-ready` only after owner approval

- **A. Phase 11 closed at rework loop 0.** All **4/4** features **ACCEPT** (F01 DR-135, F02 DR-136,
  F03 DR-137, F04 DR-138), rework budget unspent, **0 blocker / 0 major / 0 minor open**; not
  blocked; no escalation open. Branch `phase-11-m1-hardening`, HEAD **`04bb5b0`** (phase-end commit
  carrying the two regression fixes and these reports), features `58e38e6` F01, `703836c` F02,
  `4b06d6a` F03, `bfe3e31` F04.
- **B. Regression PASS — 0 production-behaviour defects** (`docs/reports/phase-11/phase-regression-report.md`,
  one fresh clone outside the repository at `bfe3e31`). Root **177 files / 3080 tests ×4
  `NODE_ENV`**, typecheck **8** `Done`, install / lint / format / build / `test:e2e` / `wrangler
  deploy --dry-run` 0 (394 modules, JS 981.38 kB, CSS 12.01 kB, precache **8 / 1325.06 KiB** —
  record only); node guards **1499 / 1499 zero `not ok`** (122 files, 16 families); isolated
  runners phase-02 **2376** · phase-03 **742** · phase-04 **1102** · phase-05 **553** · phase-06
  **142** · phase-07 **184** · phase-08 **164** · phase-09 **190** · phase-10 **91** · phase-11
  **161**. The fresh clone was FAIL on exactly two findings, both **CLOSED**: **`D-11-R-01`** — the
  two Phase 04 out-of-tree CommonJS compile probes could not compile the F01 generator (`TS2339`
  at the `result.success` narrowing without `strictNullChecks`); **developer fix** narrows on
  `'error' in result` (identical behaviour and `RangeError`), both specs **24/24** → phase-04
  runner **48 files / 1102**; **`D-11-R-02`** — stale exact Settings pins in one phase-05 banner
  test (`headingCount` 3 → 4, two `buttons` arrays gain `'Load demo data'`); **QA-only
  exact/stricter re-pin**, phase-05 node **148 / 148 exit 0**. No test weakened, no fixture, budget
  or assertion tuned, no config/manifest/tsconfig/lockfile/schema/rule/threshold change.
- **C. Perf proxy, unchanged.** 104-week medians (jsdom + fake-indexeddb, 3 runs): Trends **228.6**
  isolated / **269.0–294.8** parallel, Home **120.2**, Plan **145.6**, Advice **94.6** — all ≤ 1000;
  headroom ≤ 250 met except Trends under parallel load → PASS band, recorded; **`OA-14`** carries
  the real-device measurement. No device claim.
- **D. M1.** `docs/reports/m1-report.md` written from the QA evidence: M1 definition of done **MET**
  (every roadmap item PASS), phases 1–11 summary (56 features, 7 rework loops), demo data (F01/F02),
  rules **R01–R22** on the demo data + negatives, charts / 7E, Accept / Reject / Undo, export /
  import, perf, no-network, AI-readiness items 1–4, open items, **M1 acceptance verdict: PASS on
  evidence, owner acceptance pending**.
- **E. Owner gate REQUIRED → state `awaiting_owner`.** **`OA-15`** opened —
  `docs/reports/owner-actions.md` §"Phase 11 / M1 owner review": accept or override **DR-129 …
  DR-139**, decide **`B-09-05`** (real-browser Playwright milestone — not in M1), report `OA-13`
  (manual `.ics` import into Google/Apple Calendar — still no owner report) and `OA-14` (2-year
  render on a real mid-range phone) if pending; approve → `docs/reports/phase-11/OWNER_APPROVED.md`.
  **The `m1-ready` tag is the orchestrator's step after that file only — no tag, no merge, no
  deploy, no `OWNER_APPROVED.md` exists.**
- **F. Backlog.** **CLOSED:** `B-11-08` (the phase-end pass: clone, full regression, regression
  report, `m1-report.md`, phase report, gate, state `awaiting_owner`), `B-11-01` / `B-11-03` /
  `B-11-05` / `B-11-06` (feature commits present in the clone: `58e38e6`, `703836c`, `4b06d6a`,
  `bfe3e31`), `B-11-09` (phase-end fix commit at `04bb5b0`), `B-11-02` / `B-11-04` re-verified in
  the clone (`tests/phase-02` 271/271, `tests/phase-08` 60/60, `tests/f06` 56/56), `B-09-02`.
  **Open, non-blocking:** `B-11-07` (future AI-source card routes proposals through
  `proposeAdjustment`), `B-09-05` (Playwright — owner; sole owner of `B-09-03`, `B-06-11`,
  `B-07-02`), `B-09-09`, `B-09-13`, `B-08-14`, `B-07-03` Settings "current weights" UI half,
  `B-03-05`, `B-03-06`, `B-02-22`, `B-01-10` and every earlier carried item; nothing reopens.
- **G. Next action.** **STOP — owner review of Phase 11 and M1** (`phase-gate.md`, `m1-report.md`,
  `owner-actions.md` §"Phase 11 / M1 owner review"). PM wrote `docs/**` and `memory-bank/**` only —
  no code, test or git write by PM; no `OWNER_APPROVED.md`, nothing merged, no tag, no deploy or
  secret command. Time not certifiable (wall span 32 h 43 min 37 s incl. unattended gaps; QA
  phase-end tail unlogged) — `phase-report.md` §Time.

## DR-140: Rework v3 — shadcn/ui dependency allowlist for `apps/web`

The owner's rework plan v3 (`docs/superpowers/plans/2026-12-26-home-white-orange-shadcn-plan-update-rework.md`,
approved 2026-12-26) replaces the glass primitives with shadcn/ui components and a white/orange
token system. This record amends the DR-06 `apps/web` runtime dependency allowlist by adding:

| Package | Why |
|---|---|
| `class-variance-authority`, `clsx`, `tailwind-merge` | shadcn `cn()` helper and variant styling; no runtime service |
| `lucide-react` | the single icon library for the 5-slot bottom nav, tooltips and controls (no emoji icons) |
| `@radix-ui/react-slot`, `@radix-ui/react-dialog`, `@radix-ui/react-tooltip`, `@radix-ui/react-popover`, `@radix-ui/react-select`, `@radix-ui/react-tabs`, `@radix-ui/react-separator`, `@radix-ui/react-progress`, `@radix-ui/react-radio-group`, `@radix-ui/react-switch`, `@radix-ui/react-scroll-area`, `@radix-ui/react-label` | accessible primitives behind the copied-in shadcn components |

No `tw-animate-css`, framer-motion, Tailwind config file or paid service is added; motion stays
CSS transform/opacity with a reduced-motion fallback. shadcn components are copied into
`apps/web/src/components/ui/` and remain repo-owned. No new dependency is added to `apps/api`,
`packages/*`, or the root. The full web/source test suites and the final build must stay green
after the install; the pre-existing `SettingsPage` parallel-load flake is tracked separately and is
not waived here.

## DR-141: Rework v3 Phase 18 — guard re-pin, token migration and test stabilization

- **Legacy Phase 09 source pins (authorized re-pin):** the Phase 09 source-pin suites are updated
  additively to the rework contract delivered in Phases 14–17: the route tree has 12 routes including
  `/plan/update`; the primary navigation is the 5-slot bottom dock (`BottomNav.tsx` + `MoreSheet.tsx`:
  Home, Plan, center Update-plan CTA, Progress, More); `apps/web` runtime dependencies match the
  manifest and lockfile after DR-140; and the onboarding template fallback is byte-identical to
  `templates/marathon-2day-v1.json`. No accessibility, privacy, no-network, no-fake-data or honesty
  assertion was weakened.
- **Screen token migration:** direct `glass-*` utility class names and `--glass-*` variables in web
  screens/modules were replaced with the semantic shadcn-token utilities/variables (`--background`,
  `--foreground`, `--muted-foreground`, `--card`, `--border`, `--primary`, `--ring`, etc.).
  `GlassButton`/`GlassCard`/`GlassChip`/`GlassField`/`GlassStates` remain compatibility bridges over
  shadcn primitives; `GlassSheet`/`GlassSegmented` keep token-backed legacy markup until removed.
  Semantic `--warning`, `--warning-border` and `--warning-surface` tokens replace the remaining
  Tailwind `amber-*` alert palette classes.
- **SettingsPage export test stabilization:** the test spies on `HTMLAnchorElement.prototype.click`
  during export so jsdom does not emit an async “Not implemented: navigation to another Document”
  warning that raced under parallel load. No assertion was changed.
- **Template line endings:** the built-in template working-tree copies are normalized to LF so the
  planner LF-only pins pass on Windows checkouts (git index was already LF).

## DR-142: UI/UX rework — theme preference storage, shadcn primitives and legacy glass removal

The owner approved the 2026-12-27 UI/UX audit and rework plan
(`C:\Users\luthf\.commandcode\plans\2026-12-27-ui-ux-flow-repair-shadcn-dark-mode.md`).

- **Theme storage exception:** `apps/web/src/ui/themePreference.ts` is the only localStorage call
  site besides the DR-10 dev-only demo stub. It reads and writes one key,
  `coach.theme.preference`, with values `system | light | dark`; no training data, health data,
  tokens or notes are stored there. The source-scan guard is tightened to pin exactly the two
  allowed call sites and the single key. `apps/web/index.html` reads the same key in a tiny
  pre-paint script so the chosen theme applies before first paint; no network or external origin
  is used.
- **Dark mode:** Light/Dark/System preference is applied as `data-theme` on the document root;
  `system` removes the attribute so the token media query applies. Both the explicit
  `[data-theme='dark']` block and the OS fallback live in `ui/tokens.css`; dark shadows are off and
  semantic success/danger/warning tokens replace raw Tailwind status colours.
- **Shadcn primitives:** select, tabs, switch, scroll-area, skeleton, alert and table components
  are copied into `apps/web/src/components/ui/` using only the DR-140 allowlisted packages
  (`@radix-ui/react-select`, `tabs`, `switch`, `scroll-area` were already installed). No new
  runtime dependency is added.
- **Legacy glass removal:** the legacy `ui/glass/*` wrappers, `ui/glass.css` and `--glass-*`
  aliases are removed once all production consumers are migrated to shadcn primitives/tokens;
  guard pins are re-pinned to assert the semantic roles, 44 px targets, focus rings and token
  usage instead of the old class literals. No accessibility, privacy, no-network, no-fake-data or
  honesty assertion is weakened.
- **Plan schema:** the optional `editedSessionIds` marker for manual future-session edits is
  additive and remains export/import compatible; a separate record (DR-143) follows if the schema
  changes.

## DR-143: UI/UX Phase B carryover — plan/home tracking, health probe move, global units

- **Health probe location:** the same-origin `GET /api/health` probe moves from `HomePage` to
  `SettingsPage` (mounted through `components/HealthProbe.tsx` under an "API status" section).
  The status text contract (`Checking API…`, `API: ok <service>`, `API: unreachable (<reason>)`),
  control-character stripping, 200-character cap, abort/timeout handling and no-log rule are
  unchanged; `apps/web/src/api/health.ts` remains the single `fetch(` call site. Four node guard
  pins were re-pinned to the new location; no security, privacy or honesty assertion was
  weakened. Approved by the owner's Phase B carryover ("Move API health probe from Home to
  Settings").
- **Display units:** `AppServices` gains an optional `units?: 'metric' | 'imperial'`; the browser
  wiring exposes a `units` getter updated by `setBrowserAppServicesUnits` and Settings keeps it
  in sync on load, save and delete-all reset. `useDistanceUnits()` reads the provider and falls
  back to metric without a provider. All `formatDistanceKm` display sites and diff rows use it.
- **Plan screen:** current week listed first with a "This week" badge and friendly date range;
  session detail offers Complete/Update (wired to `CompleteSessionSheet` from `PlanPage`); new
  `AddSessionSheet` adds run or strength sessions to current/future weeks via the pure
  `addPlannedSession`, persisted as a new plan version with `saveEditedPlan`. Past weeks offer no
  add control and past sessions stay locked.
- **Home:** new `WeekPlanSummary` ("This week vs plan") derives sessions done/partial and
  actual vs planned distance through `matchActivities`; `WeekStrip` shows short session hints.
- **SessionActualSummary:** now consumes the shared `summarizeActuals` definition (the same one
  behind expected-times actual averages), shows sessions without a planned pace target with an
  honest "no planned pace target" line instead of hiding them, and adds a distance line.
- **Regenerate future weeks:** `regenerateFutureWeeks` preserves manually edited future sessions
  (`editedSessionIds`) in the regenerated week containing their date, drops edits whose date
  falls outside a shortened plan, keeps frozen weeks byte-identical and carries the kept marker.

## DR-144: UI/UX Phase C2 — semantic-only theming, copy cleanup and shadcn form migration

- **Dark-mode pairing cleanup:** all var-based `dark:<utility>-[var(...)]` classes were removed
  from production UI source; dark mode follows the `[data-theme='dark']` token block only. Tests
  that asserted the redundant `dark:` literals now assert the semantic token class instead
  (`states`, `ChartFrame`, `IcsDownloadButton`, `LoadDemoDataButton`, `SettingsPage`,
  `AppShell`).
- **Palette cleanup:** remaining Tailwind palette colours were replaced by semantic tokens:
  `PlanView` status tones (`--success`, `--warning`, `--danger`, `--muted-foreground`),
  `TrendsScreen` readiness tones, and the import error lines (`--danger`).
- **Copy cleanup:** middle-dot meta strings were removed from translation keys and components.
  `nextSessionLabel` uses a colon; `linkedActivityLine`, `plannedDate`, `recentLine`,
  `painGroupHeading`, `painEntryLine`, `readinessCheckpointLine` use commas; the unused
  `sessionButton` and `upcomingLine` keys are removed. `SessionActualSummary` rows render title,
  duration, pace, delta and distance as labelled lines (`actualSummaryDurationLine`,
  `actualSummaryPaceLine`, `actualSummaryPaceNoTargetLine`); `PlanView` week meta is separate
  lines and the session row / `UpcomingSessions` show date and title separately; `MatchSummary`
  detail and `PreviewForm` lap lines use commas. No behaviour changed; tests were re-pinned to
  the new copy.
- **Shadcn primitive migration:** `ui/states.tsx`, `ui/ChartFrame.tsx`, `IcsDownloadButton`,
  `LoadDemoDataButton`, `LoadDemoProfileStub`, `AdjustmentsSection`, `ScaleRow`, `ChipGroup`,
  `NoteField`, `PainBlock`, `PlanView` rows, `SettingsPage`, `ManualEntryForm`, `PreviewForm`,
  `ImportPanel`, `OnboardingWizard`, `ActivityDetail` and `WeekStrip` now use shadcn
  `Button`/`Input`/`Textarea`/`Label`/`Card`; native radio, checkbox, range and select controls
  remain where their semantics are needed. Showcase files keep the focus-visible/active/disabled
  utilities visible for the Hallmark sloplint contract (the shared primitives own the styling).

## DR-146: Dusk theme redesign — Home first

Owner direction (2026-12-30): "revamp UI style like dusk hallmark theme, start from homepage",
with pending list as a stack card + See more bottom sheet, badges/gaps instead of plain text
runs, and icons on titles. Hallmark verb **redesign**, depth **full**, scope **app screen**,
theme **Dusk (by request)**.

- **Tokens:** `ui/tokens.css` and `ui/theme.ts` swapped from white/orange to Dusk — light mode
  uses Dusk bone wells (`#f3efea` ground, `#fffdfb` card, first `#151820` ink) with deep
  periwinkle primary (`#3e4999`); dark mode uses Dusk slate paper (`#0e1017` ground, `#151820`
  card), warm ink (`#f4f1ed`), periwinkle primary (`#a0b0f4`), apricot second signal
  (`#f4ba87` warning), and Dusk rose (`#df9ed9`/`#862c81`) for functional danger/error. Semantic
  token names are unchanged so every component and guard keeps working. Radii are Dusk
  18px card / 10px inner / pill; headings use display weight 500 and `-0.022em` tracking; body is
  17px/1.55.
- **Surfaces:** smoked-glass tokens (`--glass`, `--glass-blur`, `--glass-hi`, Dusk shadow) are
  used on Home's today panel (dark) and bone-well card (light); no glass-on-glass, no glow. No
  hero photograph in app scope. Pills: `Button` now `rounded-full` with the lit inset edge on the
  primary action.
- **Waivers (recorded in stamps):** system font stack (external origins/`@font-face` forbidden
  by source-scan/theme tests); Dusk rose accepted as the functional danger token; no hero
  photograph (app screen scope).
- **Home composition:** WeekStrip (Dusk strip-of-nights day columns), DaySchedule (glass today
  ledger), WeekPlanSummary (ruled tally), Update-plan row, UpcomingSessions (stacked card + See
  more bottom Sheet listing every upcoming session with Edit), ExpectedTimesCard (goal block),
  SessionActualSummary, LastActivitySection, AdviceCardsSection, AdjustmentsSection, then
  HomeReviewCards and WeeklyReviewCard below the dashboard. Every section title uses a lucide
  icon (`aria-hidden`); context is split with Badges, dividers and gaps; all existing copy,
  roles, labels, handlers, links and test hooks are preserved.
- **Guards:** token/theme/PWA tests re-pinned to Dusk values while keeping AA contrast, 3:1 field
  borders, frozen tokens, tokens-only and no-URL assertions; `HomeReviewCards.test`
  width-regex made word-boundary safe and SVG-className safe (no assertion weakened). New
  translation keys: `dashboard.{adviceDate,upcomingSeeMore,upcomingCount,upcomingSheetTitle,upcomingSheetDescription}`.
  Legacy suites stay green (phase-09/10/11 Vitest 190/91/161; phase-09 Node pins 19/19);
  Hallmark sloplint clean (0 FAIL/0 REFLEX/0 WARN) on 26 changed production files.

## DR-145: UI/UX Phase C2 completion and Phase D — shell controls, URL state, native selects and guard re-pin

- **Shell/shared controls:** `AppShell`, `BottomNav`, `MoreSheet` and `InfoTip` use the shadcn
  `Button`/`buttonVariants` primitives. `BottomNav` keeps its five-slot dock and 44 px targets;
  links use `Button asChild` and the More/center Update controls are `Button`s with `aria-current`
  on the active slot. `StepTemplate` uses shadcn `Label`/`Input` for upload and a token-styled
  native `<select>` for the built-in choice. Focus/active/disabled utilities stay visible on the
  migrated controls for the Hallmark sloplint contract.
- **Native select exception:** the remaining `<select>` elements (`ProfileEditor`,
  `WeeklyReviewCard`, `AddSessionSheet`, `StepTemplate`, `StepGoal`, `PainBlock`, `ExerciseCard`)
  stay native and are documented as an intentional accessibility/mobile-picker exception. They are
  labelled, token-styled and keyboard/type-ahead accessible, and the existing form semantics and
  tests depend on native change/option behaviour.
- **URL state:** `PlanPage` reads `?week=`, `?session=` and `?edit=1` on deep links, expands the
  linked session, focuses/scrolls its week and updates the query (replace) when a session is
  selected, completed or edited. `TrendsPage` reads `?tab=` (`training | fitness | recovery`) and
  updates the query when the tab changes; `TrendsScreen` accepts `initialTab`/`onTabChange` so it
  still renders standalone without a Router. Both routes guard the Router hooks behind
  `useInRouterContext` so existing bare-page tests keep working.
- **Legacy guard re-pin:** Phase 09/10/11 isolated Vitest guards were re-pinned to the current
  5-slot dock, semantic-token theme (no `dark:` utility pairs), Settings health probe, Radix tabs
  and roving-tabindex exceptions, `/plan/update` link and tabbed Trends performance. Phase 09 Node
  source-pin probes were re-pinned for deterministic `Date.UTC` formatting, the theme preference
  module exception, `Map.delete` (not storage deletion) and semantic-token assertions (65/65 pass).
  No accessibility, privacy, offline, honesty or no-network assertion was removed or weakened.
- **Hallmark waiver:** `routes/TrendsPage.tsx` is a wrapper with no interactive markup of its own
  (its tabs live in `TrendsScreen`), so the app-scope 26a/26b "no focus-visible/active/disabled"
  findings are the same false-positive wrapper class recorded for `ActivityPage`/`ChartFrame` in
  DR-144. All other changed production files are sloplint-clean (0 FAIL / 0 REFLEX / 0 WARN).
- **Pre-existing broader Node probe drift:** the older Phase 02–08 (and some Phase 10/11) Node
  source-pin families still carry stale exact pins from earlier rework phases (dependency
  manifests, old seven-link nav, native-button/dark-class literals, package file inventory).
  They are outside this UI/UX guard scope; Phase 09 Node pins are kept green as required by the
  approved plan.

## DR-147: Motion runtime dependency and animation audit (owner-authorized)

Owner decision (2027-01-02, explicit override of the DR-06 "no new dependency without a PM record"
gate; "add new library if that get block on PM rule, update the rule, I am the boss").

- **Dependency:** `apps/web` runtime `"motion": "15.1.0"` (Motion, motion.dev; MIT, free, no
  account, no paid service). One resolved copy; transitive `motion-dom` and `motion-utils` are
  runtime packages of the same MIT project and are never declared directly. Used only through
  `motion/react` (`motion`, `useReducedMotion`) in the plan-update step transition and the Trends
  tab panel entrance. This amends the DR-06 `apps/web` runtime allowlist and the matching guard
  lists (`tests/f01/lib.mjs`, `tests/f04/dependency-contract.test.mjs`, and the Phase 09/10/11
  exact dependency pins). No contract, privacy, offline or no-network assertion is weakened.
- **Animation audit (emil-design-eng):** every animation is purposeful and cheap. Step and tab
  panels are occasional state changes: Motion entrance only (`opacity` 0→1 and `y` 6px→0, 200 ms,
  strong `ease-out` cubic-bezier(0.23, 1, 0.32, 1)); no exit animation and no keyboard-frequency
  motion. Reduced motion drops the movement and keeps a short opacity fade (`useReducedMotion`).
  Press feedback uses `scale(0.97)` on `:active` with named property transitions; `active` is
  suppressed under `motion-reduce`. Tabs, cards, buttons and the week strip use named
  `transition-[…]` properties with the shared duration/easing tokens (`--dur-short`,
  `--dur-medium`, `--ease-out`, `--ease-in-out`, `--ease-drawer`), never `transition: all`.
  Charts keep no animation (REQ-F04-9) and no colour-only encoding.
- **Rule update:** the DR-06 allowlist is amended additively with `motion`. Any later removal or
  major bump re-verifies the reduced-motion path and the two animated screens.
