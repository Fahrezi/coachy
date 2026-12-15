# Phase 01 State

- Phase: 01
- Title: scaffold
- Status: **awaiting_owner**
- Current feature: **none — all seven features ACCEPTED (F01–F07); feature list complete,
  phase complete pending owner approval**
- Feature order: F01, F02, F03, F04, F05, F06, F07
- Rework loop: **0** (F06 closed at loop 1 of max 3)
- Blocked: no
- Next: **owner review** — hard stop (`WORKFLOW.md` §3-4). The owner reviews branch
  `phase-01-scaffold` at commit `dcc4404` and the Phase 01 reports, runs the manual checks
  `OA-01`/`OA-02`/`OA-03`, answers `OA-04`, and records the result in
  `docs/reports/owner-feedback.md`. Approval requires the owner to write
  `docs/reports/phase-01/OWNER_APPROVED.md` (PM never creates it); then the orchestrator
  merges the branch into `integration` (no tag — `m1-ready` comes after Phase 11) and `/phase 2`
  becomes allowed. Rejection: notes in `owner-feedback.md`, stay on the branch, PM opens a
  rework loop.

## Feature Tracking
| Feature | Slug | Card | Dev report | Test report | Gate | Status |
|---|---|---|---|---|---|---|
| F01 | workspace-root-tooling | `features/F01-workspace-root-tooling.md` | `features/F01-workspace-root-tooling-dev-report.md` | `features/F01-workspace-root-tooling-test-report.md` | `features/F01-workspace-root-tooling-gate.md` | accepted (ACCEPT, rework loop 0) |
| F02 | api-worker-health | `features/F02-api-worker-health.md` | `features/F02-api-worker-health-dev-report.md` | `features/F02-api-worker-health-test-report.md` | `features/F02-api-worker-health-gate.md` | accepted (ACCEPT, rework loop 0) |
| F03 | web-app-shell | `features/F03-web-app-shell.md` | `features/F03-web-app-shell-dev-report.md` (round 1 BLOCKED on AC-F03-9 -> DR-09; round 2 READY) | `features/F03-web-app-shell-test-report.md` (PASS WITH NOTES) | `features/F03-web-app-shell-gate.md` | **accepted (ACCEPT, rework loop 0)** |
| F04 | web-health-integration | `features/F04-web-health-integration.md` (PM addendum: `B-01-06` nav active-state fix = `REQ-F04-10` / `AC-F04-12`; post-gate: `apps/web/src/source-scan.test.ts` added to Allowed Files, `D-01-F04-1` accepted) | `features/F04-web-health-integration-dev-report.md` | `features/F04-web-health-integration-test-report.md` (PASS WITH NOTES, 0 blocker, 0 major, 1 minor) | `features/F04-web-health-integration-gate.md` | **accepted (ACCEPT, rework loop 0)** |
| F05 | web-pwa | `features/F05-web-pwa.md` (PM note at F04 gate: DR-10 scan rule, no source-scan exception expected — none was needed; post-gate note: DR-11 B confirms the 3 QA `tests/f03` adaptations) | `features/F05-web-pwa-dev-report.md` | `features/F05-web-pwa-test-report.md` (PASS WITH NOTES, 0 blocker, 0 major, 0 minor, 7 notes) | `features/F05-web-pwa-gate.md` | **accepted (ACCEPT, rework loop 0)** |
| F06 | web-demo-profile-stub | `features/F06-web-demo-profile-stub.md` (`apps/web/src/source-scan.test.ts` pre-authorized for the `localStorage` marker scoping, DR-10; **rework 1: `apps/web/src/routes/pages.test.tsx` authorized**, `REQ-F06-9` / `AC-F06-10` added) | `features/F06-web-demo-profile-stub-dev-report.md` (round 0 + `## Rework Round 1 (D-01-F06-1)`) | `features/F06-web-demo-profile-stub-test-report.md` (round 0: FAIL, 1 major `D-01-F06-1`; **round 1 re-verification: PASS**, 0 open defects, `D-01-F06-1` closed) | `features/F06-web-demo-profile-stub-gate.md` (**ACCEPT**, rework loop 1) | **accepted (ACCEPT, rework loop 1)** |
| F07 | readme-e2e-placeholder | `features/F07-readme-e2e-placeholder.md` (`## PM Post-Gate Notes` added: AC-F07-7 `.env` ruling = DR-13 B, Phase 9 confirmed = DR-13 C, root `package.json` needed no edit, DR-13 A adaptation) | `features/F07-readme-e2e-placeholder-dev-report.md` | `features/F07-readme-e2e-placeholder-test-report.md` (PASS WITH NOTES, 0 blocker, 0 major, 0 minor) | `features/F07-readme-e2e-placeholder-gate.md` (**ACCEPT**, rework loop 0) | **accepted (ACCEPT, rework loop 0)** |

## Gate Outcomes
- **F01** — ACCEPT (QA: PASS WITH NOTES, 0 blocker, 0 major, 2 minor). Evidence: 9/9 AC pass;
  `pnpm lint` / `pnpm typecheck` / `pnpm test` (6 files, 6 tests) / `pnpm format:check` exit 0
  at repo root and in a clean copy; QA suite 71/71 pass. `pnpm build` exit 0 is NOT build
  evidence (no `build` script exists yet).
  - D-01-F01-1 (minor) -> `B-01-01`: `pnpm typecheck` silently skips a package without a
    `typecheck` script; needs a PM script-contract change in a later card. Not waived.
  - D-01-F01-2 (minor) -> `B-01-02`: F01 uncommitted, clean-copy check not a real `git clone`.
    Now CLOSED at the F02 gate (real `git clone` at `8fd2dcf`, install and checks pass).
  - D-01-F01-3-class observation -> `B-01-03`: pnpm "Ignored build scripts: esbuild"
    (repeats as `workerd`; observation only).
- **F02** — ACCEPT (QA: PASS WITH NOTES, 0 blocker, 0 major, 1 minor; rework loop 0).
  Evidence: 9/9 AC pass; `pnpm lint` 0, `pnpm typecheck` 0 (7 `Done` lines = 6 `packages/*` +
  `apps/api`, satisfying the `B-01-01` standing check), `pnpm test` 0 (10 files / 29 tests,
  `|apps/api|` 4 files / 23 tests), `pnpm format:check` 0,
  `wrangler deploy --dry-run` exit 0 listing `env.DB (coach-app-db) D1 Database`;
  QA suite `tests/f02` 38/38 three times; `tests/f01` 71/71; live local `wrangler dev` probe
  matches the contract and was cleaned up. `pnpm build` still not build evidence (F03 adds
  `vite build`).
  - D-01-F02-1 (minor) -> `B-01-04`: `HEAD /api/health` returns 200 via Hono's default HEAD
    mapping. Decision: ACCEPT AS-IS (RFC 9110 GET=>HEAD, no extra route, empty body, no data
    leak); card clarified post-gate; no code change, not waived against the AC (the tested
    method set `POST/PUT/DELETE/PATCH/OPTIONS` is unchanged).
  - F01 test adaptations (`tests/f01/**`): PM confirmed scoping-only for approved Phase 1
    workspace growth, lockfile DR-06 guard is per-importer and stricter; no weakening.
  - New observation `B-01-05`: pnpm unmet peer `vitest@^4.1.0 || ^5.0.0` from
    `@cloudflare/workers-utils`; disposition recorded in DR-08 (no Phase 1 bump).
  - Decision record added: DR-08 (`hono` 4.x line, `wrangler`/`@cloudflare/workers-types`
    pins, vitest peer warning).
- **F03** — **ACCEPT** (QA: PASS WITH NOTES, 0 blocker, 0 major, 2 minor; rework loop 0).
  Evidence: 10/10 AC evidenced (AC-F03-7 structural PASS; manual 375 px check stays owner
  action `OA-02`); `pnpm lint` 0, `pnpm typecheck` 0 with **8** `Done` lines (6 `packages/*` +
  `apps/api` + `apps/web`, `B-01-01` standing check satisfied), `pnpm test` 0 (14 files / 64
  tests, `|apps/web|` 4 files / 35 tests), `pnpm format:check` 0, `NODE_ENV=production pnpm
  test` 0, `pnpm build` 0 (**first real build evidence in Phase 1**: `dist/index.html` 0.40 kB
  + `index-BRBo_7oC.css` 6.49 kB + `index-597YS5cp.js` 263.85 kB), `pnpm install
  --frozen-lockfile` 0; QA suite `tests/f03` 72 tests / 71 pass / 1 deterministic fail;
  `tests/f02` 38/38; `tests/f01` 69/71 in the working tree and 71/71 from a fresh clone at
  `ae02775`; DR-09 dependency contract verified (3 `apps/web` dev additions, single resolved
  `wrangler@4.173.1`, bundle byte-identical to round 1, no wrangler command run).
  - D-01-F03-1 (minor) -> `B-01-06`: nested path `/plan/extra` renders `Not found` while the
    `Plan` nav link carries `aria-current="page"` (`end` only on `/`). **Fixed now**: folded
    into the F04 card as `REQ-F04-10` / `AC-F04-12` with `AppShell.tsx` in allowed files.
    Closure condition: `tests/f03` 72/72 with no test edit, F03 nav contract unchanged.
  - D-01-F03-2 (minor, test-scope) -> `B-01-07`: `tests/f01` DR-06 allowlist predates DR-09.
    QA-only scoping adaptation confirmed by PM (same class as the F02 adaptation; no
    assertion lowered). Closure condition: `tests/f01` 71/71 in the working tree and from a
    fresh clone.
  - Both `B-01-06` and `B-01-07` **must be closed before the Phase 1 gate**: the phase gate
    cannot claim regression PASS while a QA suite is red.
  - Decision record: none new at this gate (DR-09 was recorded before QA ran and is now
    evidenced).
- **F04** — **ACCEPT** (QA: PASS WITH NOTES, 0 blocker, 0 major, 1 minor; rework loop 0).
  Evidence: 12/12 AC pass (`AC-F04-1..12`), `REQ-F04-1..10` evidenced; `pnpm install
  --frozen-lockfile` 0, `pnpm lint` 0, `pnpm typecheck` 0 with **8** `Done` lines (`B-01-01`
  standing check satisfied), `pnpm test` 0 (**17 files / 156 tests**, was 14/64), `NODE_ENV=
  production pnpm test` 17/156, `pnpm format:check` 0, `pnpm build` 0 (`dist/index.html`
  0.40 kB + `index-*.css` 6.91 kB + `index-*.js` 348.13 kB │ gzip 108.18 kB); QA suites
  `tests/f04` **119/119** (×3), `tests/f03` **75/75** (×3), `tests/f01` **71/71** (×3),
  `tests/f02` **38/38** — **all four QA suites green for the first time in Phase 1**. QA also
  ran a negative mutation set (M1-M8: schema strictness, timeout reason mapping, missing
  `clearTimeout`, nav matching, missing unmount abort, `dangerouslySetInnerHTML`, proxy
  target, deleted client) and every mutation failed the new tests, so the suite is proven to
  fail on broken behaviour. Fresh `git clone` at HEAD `3d9e26a` confirms the F03 baseline
  (F02 38/38 green; `tests/f01` 69/71 = `B-01-07`; `tests/f03` 71/72 = `B-01-06`).
  - **Carryovers closed:** `B-01-06` (REQ-F04-10 nav active state: 16-path matrix green, the
    F03 assertion flipped to PASS **unedited**, `tests/f03` 75/75, F03 nav contract
    unchanged, `App.tsx`/page files untouched) and `B-01-07` (`tests/f01` 71/71 with DR-06 as
    amended by DR-09, membership guard intact). No QA suite is red.
  - `D-01-F04-1` (minor, test-scope) -> `B-01-08` (**closed**): developer edited
    `apps/web/src/source-scan.test.ts` (not in Allowed Files) to re-scope the tree-wide
    `fetch(` scan for the sanctioned `apps/web/src/api/health.ts` and add a pinning assertion
    — nothing deleted, no assertion lowered, disclosed in the dev report. **PM decision:
    accepted as a scoping adaptation, no rework loop**; the card omission was a PM defect.
    Card updated post-gate (file added to F04 Allowed Files), standing rule **DR-10**
    recorded, **F06 pre-authorized** (its `localStorage` marker collides with the scan's
    storage rule), F05 card noted (no exception expected).
  - Observations -> backlog, accepted as-is: `B-01-09` (`content-type` not checked by the
    health client), `B-01-10` (`apps/web` bundle 263.85 kB → 348.13 kB minified after adding
    full `zod`).
  - `OA-01` (health visible in the browser) is now **actionable** — owner-only, non-blocking;
    `OA-02` still pending. Both due before the Phase 1 owner review.
  - Decision record added: **DR-10** (colocated web source-scan scoping rule).
- **F05** — **ACCEPT** (QA: PASS WITH NOTES, 0 blocker, 0 major, 0 minor; 7 notes; rework
  loop 0). Evidence: 11/11 AC evidenced (10 automated + `AC-F05-11` structural PASS with the
  manual half tracked as owner action `OA-03`, same class as `AC-F03-7` / `OA-02` per DR-07),
  `REQ-F05-1..11` evidenced; `pnpm install --frozen-lockfile` 0, `pnpm lint` 0, `pnpm
  typecheck` 0 with **8** `Done` lines (`B-01-01` standing check satisfied), `pnpm test` 0
  (**19 files / 177 tests**, was 17/156), `NODE_ENV=production pnpm test` 19/177,
  `pnpm format:check` 0, `pnpm build` 0 (`dist/manifest.webmanifest` 0.43 kB,
  `dist/registerSW.js` 0.13 kB, `dist/sw.js` 1312 B, `dist/workbox-*.js`, both icons, plus
  the F04 assets; precache 7 entries / 347.43 KiB, no `/api/` URL); QA suites `tests/f05`
  **89/89** (×3), `tests/f03` **75/75**, `tests/f01` **71/71**, `tests/f02` **38/38**,
  `tests/f04` **119/119** — **all five suites green**. QA also ran a fail-first pass against
  the F04 state (34 pass / 29 fail / 26 cancelled) and 6 negative mutations (M1-M6:
  `devOptions.enabled: true`, `NetworkFirst`, wrong denylist, wrong icon `sizes`, wrong
  `navigateFallback`, 1×1 icon) — every mutation failed a named test.
  - **`B-01-11` CLOSED**: fresh `git clone` at the F04 commit `123b0b4` matched every expected
    number (install/lint/typecheck 8/test 17-156/format/build 0, `tests/f01` 71/71,
    `tests/f02` 38/38, `tests/f03` 75/75, `tests/f04` 119/119) — F04 does not reopen.
  - **PM written confirmation per DR-10 (QA note N-07-F05):** the three `tests/f03` carryover
    adaptations (built-HTML script split-out, "F05 artifacts present / F06 stub absent" build
    guard, "`public/icons` + `src/pwa` present, `src/dev` absent" package guard) are accepted
    as **scoping-only, no weakening** — each replaces a point-in-time scope guard with a
    stricter positive assertion plus a pin; no assertion deleted, skipped or lowered;
    `tests/f03` 72/75 → **75/75**; `tests/f03/source-guards.test.mjs` needed no edit (the new
    `apps/web/src/pwa/pwaConfig.ts` imports nothing). Confirmed in **DR-11 B** and in the gate
    report. The developer did **not** edit `apps/web/src/source-scan.test.ts` — DR-10 rule 1
    followed (the card predicted no exception and none was needed).
  - Notes -> backlog, accepted as-is: `B-01-12` (F05 uncommitted → commit + fresh-clone
    re-check folded into F06 QA), `B-01-13` (icon generator not committed; candidate later
    card with `apps/web/scripts/**`), `B-01-14` (unanchored runtime `urlPattern` vs anchored
    navigation denylist; additive manifest `lang: 'en'`; Workbox runtime as a separate
    same-origin chunk — all accepted as-is), `B-01-10` updated (precache now carries the
    348.13 kB JS bundle — later size review). `B-01-01`, `B-01-03`, `B-01-05`, `B-01-09`
    unchanged.
  - `OA-03` (offline app shell) is now **actionable** — owner-only, non-blocking for F05;
    `OA-01` also actionable, `OA-02` pending. All due before the Phase 1 owner review.
  - Decision record added: **DR-11** — (A) `vite-plugin-pwa ^2.0.0` dependency record
    (already DR-06-allowlisted; version pin, dev-only Workbox 7.4.1 tree, no direct
    `workbox-*` declaration, bump/re-verification rule); (B) written confirmation of the
    three `tests/f03` DR-10 adaptations. DR-06 gained a pointer to DR-11 A.

- **F06** — **ACCEPT, rework loop 1** (QA round 0: **FAIL**, 1 major `D-01-F06-1`;
  **QA round 1 re-verification: PASS**, `D-01-F06-1` **closed**, **0 open defects** — 0
  blocker, 0 major, 0 minor). Gate: `features/F06-web-demo-profile-stub-gate.md` (round 0
  SEND BACK kept in `## Gate History`); rework instruction:
  `features/F06-web-demo-profile-stub-rework-1.md`. Evidence: `AC-F06-1..AC-F06-10b` and
  `REQ-F06-1..9` all PASS; `pnpm lint` 0, `pnpm typecheck` 0 with **8** `Done` (`B-01-01`
  standing check satisfied), `pnpm format:check` 0, `pnpm build` 0 (`dist/assets/index-*.css`
  7.22 kB, `dist/assets/index-*.js` 348.14 kB, precache 7 entries / 347.71 KiB, PWA artifacts
  present); root `pnpm test` **21 files / 202 tests** with `NODE_ENV` **unset, `development`,
  `test` and `production`** (202 ≥ round-0 figure 197, zero skipped/focused/todo, ×2 runs
  each); production `dist/**` free of `Load demo profile` / `coach.dev.demoProfileStub` /
  `LoadDemoProfileStub` / `Demo profile stub loaded` (grep exit 1 over all 9 dist files,
  `tests/f06/build.test.mjs` 5/5); regression `tests/f01` 71/71, `tests/f02` 38/38,
  `tests/f03` 76/76, `tests/f04` 120/120, `tests/f05` 89/89, `tests/f06` **56/56** (×3
  deterministic).
  - **Round 0 (history) — `D-01-F06-1` (major) → rework 1.** `env -u NODE_ENV pnpm test` and
    `NODE_ENV=development pnpm test` = **1 failed / 196 passed (197)**, deterministic 3/3:
    `FAIL |apps/web| src/routes/pages.test.tsx > route pages > 'SettingsPage' renders exactly
    one <h1> and honest placeholder content` — the F03 guard
    `expect(screen.queryAllByRole('button')).toHaveLength(0)` saw the dev-only stub button
    because Vitest resolves `import.meta.env.DEV` from the **ambient shell `NODE_ENV` at Vite
    config-resolution time**. **Accepted as a real defect, not waived** (`AC-F06-8` names
    `pnpm test` from the root). Test-scope only: F06's product behaviour was correct and did
    not change. Root cause is a **PM card omission** — the file was absent from the round-0
    Allowed Files, so the developer correctly stopped and reported it (dev report Known Gaps
    1). Card updated: `REQ-F06-9` + `AC-F06-10` added; `apps/web/src/routes/pages.test.tsx`
    authorized; **DR-12 B** recorded (page-contract tests stay DEV-aware, never
    DEV-false-only, with explicit env stubs and no global `DEV` pin). No existing requirement
    or AC was relaxed.
  - **Rework 1 fix verified (by QA, re-read by PM):** `apps/web/src/routes/pages.test.tsx`
    now stubs `DEV` per case (`vi.stubEnv('DEV', dev)` + `vi.unstubAllEnvs()`), case matrix
    `5 pages × [true, false]` = **10 cases** (was 5), the whole F03 contract (one `h1`, one
    paragraph `/later phase/`, zero links/images/tables) retained in **both** DEV branches,
    and the buttons guard **kept DEV-aware instead of dropped** — `0` on
    `HomePage`/`PlanPage`/`ReviewsPage`/`NotFoundPage` in both branches, `0` on Settings with
    `DEV=false`, exactly `1` named `Load demo profile` on Settings with `DEV=true`. QA proved
    non-vacuity both ways (the `DEV=true` case would fail with 0 buttons if the stub were a
    no-op; the `DEV=false` case fails under `env -u NODE_ENV` with the round-0 file). **No
    product/config/dependency change in round 1** (mtime + diff audit: `SettingsPage.tsx`,
    `apps/web/src/dev/**`, `source-scan.test.ts`, `vitest.config.ts`, `package.json`,
    `pnpm-lock.yaml`, `tests/**` untouched); nothing deleted, skipped, focused or loosened
    (grep clean); test count 197 → 202.
  - **New QA guard accepted:** `tests/f06/node-env-invariance.test.mjs` (+4 tests, `tests/f06`
    52 → **56**) runs the page contract under all four `NODE_ENV` values and pins exit 0 / 10
    passed / both SettingsPage DEV branches. This is why the F06 QA suite figure is 56/56, not
    the 52/52 quoted in the rework instruction's regression row — same suite plus the new
    guard, no existing assertion changed.
  - **QA carryover adaptations CONFIRMED in writing per DR-10 (→ DR-12 A):**
    `tests/f03/package-contract.test.mjs` (`src/dev` existence + content scope regex),
    `tests/f03/source-guards.test.mjs` (one-file `localStorage` exemption + DR-10 pin) and
    `tests/f04/source-guards.test.mjs` (same). Scoping-only, each added a stricter pin,
    `tests/f03` 75 → **76/76**, `tests/f04` 119 → **120/120**, `tests/f05` 89/89,
    `tests/f03/build.test.mjs` needed no change (F06 strings still forbidden in `dist`).
  - **`B-01-12` CLOSED** (round 0): QA fresh `git clone` at committed HEAD `25db9e9` (F05)
    matched every expected number — `pnpm install --frozen-lockfile` 0, `pnpm lint` 0,
    `pnpm typecheck` 0 (**8** `Done`), `pnpm test` **19 files / 177 tests** (and
    `env -u NODE_ENV pnpm test` also 19/177, proving `D-01-F06-1` is introduced by F06),
    `pnpm format:check` 0, `pnpm build` 0 with the PWA artifacts, `tests/f01` 71/71,
    `tests/f02` 38/38, `tests/f03` 75/75, `tests/f04` 119/119, `tests/f05` 89/89. F05 does
    not reopen.
  - Records: **`B-01-15`** (Vitest `DEV`/`NODE_ENV` fragility → standing gate check, widened
    to the four-environment matrix), **`B-01-16`** (F06 uncommitted → orchestrator commit +
    fresh-clone re-check; expected numbers updated to the rework-1 figures),
    **`B-01-10`** updated with the F06 build sizes (observation), **DR-12** (A + B).
  - Rework loop closed at **1 of 3**; no further rework. F07 was `planned` and is now
    `in_progress` — it may be delegated to the developer.
- **F07** — **ACCEPT, rework loop 0** (QA: **PASS WITH NOTES**, 0 blocker, 0 major, 0 minor —
  "None found" in the defects table). Gate: `features/F07-readme-e2e-placeholder-gate.md`.
  Evidence: `AC-F07-1..8` and `REQ-F07-1..7` all PASS; `pnpm test:e2e` exit 0 printing the
  one-line notice (`test:e2e placeholder: the end-to-end suite is not implemented in Phase 1.
  Real browser e2e coverage (Playwright) arrives in Phase 9 (onboarding and dashboard UI). No
  tests were run and no results are reported.`), script output 1 line, 0 matches for
  `pass|passed|passing|green` and for digit+test-word patterns, imports only `node:process`,
  exit 0 as a lone file in an empty dir / from another cwd / with extra args; README ↔ root
  `scripts` inventory equal in both directions (11 keys, verified by PM reading
  `package.json`); `pnpm install --frozen-lockfile` 0, `pnpm lint` 0, `pnpm typecheck` 0 with
  **8** `Done` (`B-01-01` standing check), `pnpm test` **21 files / 202 tests** in all four
  `NODE_ENV` environments (DR-12 B rule 5), `pnpm format:check` 0, `pnpm build` 0 (precache 7
  entries / 347.71 KiB), `wrangler deploy --dry-run` 0; dev-server smoke `pnpm dev:api` →
  `GET /api/health` 200 `{"status":"ok","service":"coach-api"}`, `pnpm dev:web` → 200 HTML,
  `pnpm dev` → both 200; `deploy:api`/`deploy:web` documented owner-only and never run. QA
  suites `tests/f07` **56/56** (×3), `tests/f01` **71/71** (adapted guard), `tests/f02`
  38/38, `tests/f03` 76/76, `tests/f04` 120/120, `tests/f05` 89/89, `tests/f06` 56/56 — 506
  tests, zero red.
  - **QA carryover adaptation CONFIRMED in writing per DR-10 (→ DR-13 A):**
    `tests/f01/scope-boundary.test.mjs` "no `scripts/` directory exists yet" → **positive
    pinning** (`scripts/` must exist, exactly one regular file `test-e2e-placeholder.mjs`, no
    nested file, no `*.test.*`/`*.spec.*`); scoping-only, stricter than the guard it replaced,
    no other F01 assertion changed; PM confirmed by reading the file. The developer did not
    edit `tests/**` (DR-10 rule 1 followed).
  - **AC-F07-7 clarified (DR-13 B):** "no `.env` references" = no `.env` instruction,
    assignment or file; the single negated prerequisite sentence mandated by `REQ-F07-3` is
    compliant. QA's strictness (only negated `.env` lines) is the intended reading.
  - **"which later phase adds it" = Phase 9 confirmed (DR-13 C)** by
    `COACH_APP_CLINE_PLAYBOOK.md` Step 7 and `COACH_APP_BUILD_PLAN_V2.md` Phase 9; the Phase 9
    card that installs Playwright updates the notice and README.
  - Root `package.json` needed no edit (`test:e2e` exact since F01; 11 contracted keys
    verified). No new dependency, no config/CI/API/storage change.
  - Notes accepted as-is: `N-03` (`pnpm test:e2e` raw stream is 3 lines — the 2-line pnpm
    banner is not script output), `N-02` (`.env` wording tension → DR-13 B), `N-05` (README
    layout tree form), `N-07` (clean copy without `.git` gave `tests/f01` 70/71 on
    `AC-F01-9`'s `git check-ignore`; the real clone was 71/71). No colocated test for the
    script is expected (root Vitest projects collect only `apps/*`/`packages/*`); README drift
    is a later-card duty.
  - **`B-01-16` CLOSED** — QA fresh `git clone` at committed HEAD `a663a76` (F06) matched every
    expected number (install 0, lint 0, typecheck 8, `pnpm test` 21/202 ×4 envs, format 0,
    build 0 with PWA artifacts, `tests/f01` 71/71, `tests/f02` 38/38, `tests/f03` 76/76,
    `tests/f04` 120/120, `tests/f05` 89/89, `tests/f06` 56/56). F06 does not reopen.
  - **New `B-01-17`** — F07 uncommitted at gate time (AC-F07-4's clean-clone half used a clean
    directory copy); commit **AUTHORIZED**, QA fresh-clone re-check at the F07 commit, **must
    close before the phase-01 gate**. QA noted unrelated working-tree noise
    (`.commandcode/taste/taste.md` modified, `.openidea/` untracked) that must stay out of the
    F07 commit (`N-06`).
  - Decision record added: **DR-13** (A, B, C). **All seven Phase 01 features are now
    ACCEPTED**; phase completion (QA phase regression, `phase-report.md`, `phase-gate.md`) is
    the only remaining PM/orchestrator work before the owner review.

## Orchestrator Actions Outstanding
- **None open for Phase 01 work.** F07 was committed as
  `phase-01: test:e2e placeholder and README setup commands [F07]` at HEAD `dcc4404` (the
  commit contains neither `.openidea/` nor the working-tree `.commandcode/taste/taste.md`
  change, per QA `N-06`), and QA ran the full phase regression from a fresh `git clone` at that
  commit — `docs/reports/phase-01/phase-regression-report.md`, verdict **PASS**, 0 defects.
  **`B-01-17` is closed.**
- **PM files written (this step):** `docs/reports/phase-01/phase-report.md`,
  `docs/reports/phase-01/phase-gate.md`; this `state.md` set to `awaiting_owner`; updates to
  `docs/reports/status.md`, `docs/reports/backlog.md` (`B-01-17` closed, `B-01-18` opened and
  closed), `docs/reports/owner-actions.md` (owner review instructions),
  `memory-bank/activeContext.md`, `memory-bank/progress.md`.
- **Then stop.** The orchestrator must not merge, tag, or write
  `OWNER_APPROVED.md`. Phase 02 stays blocked until the owner writes
  `docs/reports/phase-01/OWNER_APPROVED.md`.
- **On owner approval:** merge `phase-01-scaffold` into `integration` (no milestone tag —
  `m1-ready` is only eligible after Phase 11 owner approval), then `/phase 2` becomes allowed.
- On owner rejection: stay on the branch, record the notes in
  `docs/reports/owner-feedback.md`, and PM opens a rework loop from the owner feedback.
- All previously outstanding per-feature orchestrator actions are resolved: F04 committed at
  `123b0b4` (`B-01-11` closed), F05 at `25db9e9` (`B-01-12` closed), F06 at `a663a76`
  (`B-01-16` closed), F07 at `dcc4404` (`B-01-17` closed). No F01–F07 action remains.
- Standing gate checks for Phase 2 onward: `pnpm typecheck` prints **8** `Done` lines
  (`B-01-01`), and every gate re-runs `pnpm test` from the repo root with **`NODE_ENV` unset,
  `development`, `test` and `NODE_ENV=production`** (`B-01-15`, DR-12 B rule 5 as widened at
  the F06 gate). Both were satisfied at every Phase 01 gate, including the phase regression.
- `OA-01` (health visible in the browser), `OA-02` (375 px manual check) and `OA-03` (offline
  app shell) remain owner actions due before Phase 01 approval; `OA-04` (hosting target / D1
  id) is due at this review.

## Phase Completion Record
- Phase regression: **PASS** — fresh `git clone` at `dcc4404`; QA suites **f01 71/71, f02
  38/38, f03 76/76, f04 120/120, f05 89/89, f06 56/56, f07 56/56 = 506/506**; root
  `pnpm install --frozen-lockfile` 0, `pnpm lint` 0, `pnpm typecheck` 0 (**8** `Done`),
  `pnpm test` **21 files / 202 tests** in all four `NODE_ENV` environments, `pnpm format:check`
  0, `pnpm build` 0 (PWA build: `dist/index.html` 0.57 kB, CSS 7.22 kB, JS 348.14 kB gzip
  108.18 kB, `dist/manifest.webmanifest`, `dist/registerSW.js`, `dist/sw.js`,
  `dist/workbox-*.js`, both icons, precache 7 entries / 347.71 KiB, no `/api/` URL),
  `pnpm test:e2e` 0 (one-line Phase 9 notice), `pnpm --filter @coach/api exec wrangler deploy
  --dry-run` 0 (`env.DB (coach-app-db) D1 Database`), dev-only stub absent from `dist/**`
  (grep exit 1 over 9 files); clone `git status --porcelain` empty before and after.
- Feature gates: **all 7 ACCEPT** (F01–F05 rework 0, **F06 rework 1**, F07 rework 0); 0 open
  blocker, 0 major, 0 minor.
- Phase report: `docs/reports/phase-01/phase-report.md`. Phase gate:
  `docs/reports/phase-01/phase-gate.md` — owner gate **REQUIRED**, status `awaiting_owner`,
  milestone tag **not yet**, next = owner review.
- No `OWNER_APPROVED.md` exists; the branch is not merged and not tagged.

## Escalations
- none (no behavior-changing spec contradiction found; see plan.md "Owner Decisions Needed"
  for non-blocking defaults)

## Notes
- Branch: `phase-01-scaffold` (created from `integration` by the orchestrator).
- F01 accepted: root workspace (`package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`,
  `eslint.config.js`, prettier configs, `vitest.config.ts`, `.gitignore`, `pnpm-lock.yaml`),
  six placeholder packages (`packages/{shared,fitness,planner,coach-engine,agent,storage}`),
  and `db/migrations/README.md`.
- F02 accepted: `apps/api` (`@coach/api`) with `src/{app,env,index,vite-raw-d}.ts`,
  `src/routes/health.ts`, `wrangler.toml` (placeholder `database_id`, no account_id/routes/
  vars/secrets/assets/observability), `package.json`, `tsconfig.json`, four colocated test
  files. Root `vitest.config.ts` unchanged — its dynamic `apps/*` collection already registers
  `apps/api` with `environment: 'node'`. Root `package.json` unchanged.
- F03 accepted: `apps/web` (`@coach/web`) — `index.html`, `vite.config.ts` (react +
  `@tailwindcss/vite` only; F04 adds the proxy, F05 the PWA), `tsconfig.json`,
  `src/{main.tsx,index.css,App.tsx}`, `src/components/AppShell.tsx` (header + 4-item
  `<nav aria-label="Primary">` + `<main>`), five route pages
  (`HomePage/PlanPage/ReviewsPage/SettingsPage/NotFoundPage`), four colocated test files
  (35 tests), and a source-scan guard test. Root `vitest.config.ts` gained
  `apps/web` -> `environment: 'jsdom'` plus `test.env: { NODE_ENV: 'test' }`. Root
  `package.json` unchanged. `apps/web` devDependencies: DR-06 names plus DR-09's
  `@types/react ^19.3.4`, `@types/react-dom ^19.3.0`, `wrangler ^4.173.1`.
- F04 accepted: `apps/web/src/api/health.ts` (zod strict client: `HEALTH_ENDPOINT`,
  `HEALTH_TIMEOUT_MS = 5000`, `healthResponseSchema`, `HealthResult`, `fetchHealth` —
  never throws, never logs, `AbortController` + cleared timer) + colocated
  `health.test.ts`/`devProxy.test.ts`; `routes/HomePage.tsx` renders `Checking API…` /
  `API: ok` + `service` as untrusted text / `API: unreachable (<reason>)`, aborts on unmount;
  `components/AppShell.tsx` nav active state via `Link` + react-router `matchPath`
  (REQ-F04-10, closes `B-01-06`); `vite.config.ts` dev proxy `/api` →
  `http://127.0.0.1:8787` (`changeOrigin: false`); `apps/web/package.json` adds `zod ^4.6.7`
  (DR-06 allowlist; lockfile delta confined to the `apps/web` importer + `zod@4.6.7`).
  `apps/web` colocated tests 7 files / 127 tests; root `pnpm test` 17 files / 156 tests. No
  new dependency outside DR-06, no server change, no root config change.
- F05 accepted: PWA on `apps/web` — `src/pwa/pwaConfig.ts` (`pwaManifest` with
  `name 'Running Coach'`/`short_name 'Coach'`/`start_url '/'`/`scope '/'`/
  `display 'standalone'`/`theme_color '#0f172a'`/`background_color '#f8fafc'`/two icon
  entries, `runtimeCaching` = one `{ urlPattern: /\/api\//, handler: 'NetworkOnly' }`,
  `pwaWorkboxOptions` = `globPatterns ['**/*.{js,css,html}']` + `navigateFallback
  '/index.html'` + `navigateFallbackDenylist [/^\/api\//]` + `runtimeCaching`; module imports
  nothing) + 2 colocated test files (21 tests); `vite.config.ts` registers
  `VitePWA({ registerType: 'autoUpdate', injectRegister: 'auto', devOptions: { enabled:
  false }, manifest, workbox })` after `react()`/`tailwindcss()` with the F04 proxy
  byte-identical; `index.html` gains `<meta name="theme-color" content="#0f172a" />`;
  `public/icons/icon-{192,512}.png` (synthetic 8-bit RGBA PNGs, 2014 B / 5619 B);
  `apps/web/package.json` adds devDependency `vite-plugin-pwa ^2.0.0` (resolved 2.0.0,
  DR-06 allowlist, record in DR-11 A; no direct `workbox-*` declaration anywhere).
  Build now emits `dist/manifest.webmanifest` (0.43 kB), `dist/registerSW.js` (0.13 kB),
  `dist/sw.js` (1312 B), `dist/workbox-*.js`, `dist/icons/*`; precache 7 entries /
  347.43 KiB with no `/api/` URL. Root `pnpm test` 19 files / 177 tests. No API route, no
  storage, no new runtime dependency, no root config change.
- Approved dependencies and Phase 1 defaults are recorded in `docs/reports/decisions.md`
  as DR-06, DR-07, DR-08, DR-09, DR-10, **DR-11**, **DR-12**, **DR-13**. Any dependency
  outside that allowlist needs a PM record first. DR-10 is the colocated web source-scan
  (`apps/web/src/source-scan.test.ts`) scoping rule added at the F04 gate: the card decides
  the exception, the exemption is one named file + one named pattern, a new pinning assertion
  is mandatory, no assertion may be deleted or lowered, and QA verifies the diff. DR-11 A
  records the `vite-plugin-pwa ^2.0.0` pin + the dev-only Workbox 7.4.1 tree + the bump rule;
  DR-11 B confirms the three `tests/f03` DR-10 adaptations in writing.
- `wrangler deploy --dry-run` is the only wrangler subcommand agents may run; the guard hook
  denies a real deploy, `wrangler secret`, and remote D1 commands. F03 and F05 ran **no**
  wrangler command; F04 ran only `pnpm --filter @coach/api dev` (`wrangler dev --port 8787`)
  for a local proxy probe and stopped it — no deploy command, no `deploy:web`/`deploy:api`.
- Standing check from F01 (`B-01-01`): at each feature gate QA confirms `pnpm typecheck`
  prints one `Done` line per workspace package that defines `typecheck` (7 after F02,
  **8 after F03, 8 after F04, 8 after F05, 8 at F06, 8 at F07**).
- Standing check from F06 (`B-01-15`, DR-12 B rule 5, widened at the F06 ACCEPT gate):
  `pnpm test` from the repo root must pass with **`NODE_ENV` unset**, **`development`**,
  **`test`** and **`NODE_ENV=production`** — Vitest resolves `import.meta.env.DEV` from the
  ambient shell `NODE_ENV` at Vite config-resolution time, so a dev-only branch covered by a
  colocated test must stub `DEV` explicitly (`vi.stubEnv('DEV', …)` + `vi.unstubAllEnvs()`).
  The root `vitest.config.ts` must not be edited to pin `DEV` globally. QA guard:
  `tests/f06/node-env-invariance.test.mjs`.
- Build evidence now exists: `pnpm build` runs `vite build` for `apps/web` and emits
  `dist/index.html` + JS + CSS; after F04 the bundle is `dist/index.html` 0.40 kB +
  `index-*.css` 6.91 kB + `index-*.js` 348.13 kB (gzip 108.18 kB). **After F06** it is
  `index-*.css` 7.22 kB + `index-*.js` 348.14 kB (gzip 108.18 kB) with precache 7 entries /
  347.71 KiB — the F06 dev stub is fully eliminated from `dist/**`. The JS/CSS growth from
  `zod` is tracked as `B-01-10`. Since **F07** `pnpm test:e2e` runs the honest placeholder
  script (exit 0, one-line Phase 9 notice, no test results); no build output changed.
- F06 accepted deliverables: `apps/web/src/dev/LoadDemoProfileStub.tsx` (one
  `<button type="button">` labelled exactly `Load demo profile`, writes only
  `localStorage.setItem('coach.dev.demoProfileStub', '1')` inside a try/catch, shows
  `Demo profile stub loaded — placeholder only, no training data` once after a successful
  write, no fetch/console/dynamic HTML, fluid layout) + colocated
  `LoadDemoProfileStub.test.tsx` (10 tests); `apps/web/src/routes/SettingsPage.tsx` mounts it
  under `{import.meta.env.DEV ? <LoadDemoProfileStub /> : null}` below the placeholder
  paragraph (`<h1>Settings</h1>` and nav unchanged); `SettingsPage.test.tsx` (7 tests, DEV
  true/false matrix); `source-scan.test.ts` DR-10 one-file `localStorage` exemption with
  stricter pins (13 tests); **rework 1**: `apps/web/src/routes/pages.test.tsx` DEV-aware and
  env-independent (5 pages × 2 DEV branches = 10 cases, buttons pinned DEV-aware). Root
  `pnpm test` 21 files / **202 tests** in all four `NODE_ENV` environments. No new
  dependency, no config, no API/server change.
- F07 accepted deliverables: `scripts/test-e2e-placeholder.mjs` (dependency-free Node ESM,
  single import `node:process`, prints one stdout line — `test:e2e placeholder: the end-to-end
  suite is not implemented in Phase 1. Real browser e2e coverage (Playwright) arrives in Phase
  9 (onboarding and dashboard UI). No tests were run and no results are reported.` — sets
  `process.exitCode = 0`, never reads `process.argv`, no network/I/O/child process); root
  `README.md` (summary, prerequisites with Node ≥ 20 + corepack pnpm `10.18.0` + "No secrets
  and no `.env` files are needed in Phase 1.", install, `pnpm dev` 5173/8787, `dev:web`/
  `dev:api`, checks, `test:e2e` with the placeholder warning, the sanctioned
  `pnpm --filter @coach/api exec wrangler deploy --dry-run`, owner-only `deploy:api`/
  `deploy:web` "Agents never run them", the 11-key `## Root scripts` inventory, workspace
  layout, what exists / what does not exist yet — no secrets, no external URL, `.env` only in
  the required negative line). Root `package.json` **unchanged** (`test:e2e` exact since F01).
  QA `tests/f07/**` 7 files / **56 tests**. No new dependency, no config, no API/server
  change; `dist/**` build output identical to F06.
- Open owner actions before the Phase 1 owner review (`docs/reports/owner-actions.md`):
  `OA-01` (health result visible in the browser — **actionable now**), `OA-02` (manual 375 px
  check) still pending, `OA-03` (offline app shell — **actionable now**, after F05; it is the
  only F05 acceptance criterion not evidenced by automation), `OA-04` (web hosting target /
  real D1 id) at the Phase 1 review. All owner-only and non-blocking.