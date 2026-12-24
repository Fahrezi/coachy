# F01 Gate

- Result: **ACCEPT**
- Rework loop: **0** (none used)
- Evidence checked: card `features/F01-app-foundation.md` (REQ-F01-1…12, AC-F01-1…12),
  `F01-app-foundation-dev-report.md`, `F01-app-foundation-test-report.md` (QA **PASS**, **0 defects**,
  0 adaptations), `plan.md`, `state.md`, `status.md`, `backlog.md`, **DR-107 … DR-113**.
- Open defects: **0**; no rework consumed.
- Next: **F02 — onboarding wizard 1-6 + Fitness screen + labelled demo profile**. Commit of F01
  **AUTHORIZED** → `B-09-06`. PM rulings recorded as **DR-114**.

## Evidence summary (from the QA report, not re-run by PM)

- **AC-F01-1 … AC-F01-12 all PASS**: `apps/web` declares exactly the three new `workspace:*` links
  (`@coach/fitness`, `@coach/planner`, `@coach/coach-engine`) and no external package (lockfile
  `apps/web` importer only); `AppServices` provider/hook/factory/lazy singleton; `useResource`
  (`loading | ready | empty | error | reload`, cancellation-safe, no console output); 11 routes +
  7-link nav in order with `min-h-11`, `flex-wrap`, `aria-current` on the matching link only, one `h1`
  inside one `<main>`; honest stubs incl. unknown `/activity/:id`; `FLAGS.ai_coach = false` frozen and
  no AI tab/route/setting/gateway URL, single fetch site `/api/health`; real Settings screen
  (export, import counts, two-step delete-all over `COLLECTION_NAMES` per record, units, timezone,
  static AI line); primitives + `ChartFrame` + formatters + one `translation.ts`; `dark:` classes with
  no toggle and no stored preference; no `Date.now()`/`Math.random()`, bare `new Date()` only in the
  browser factories; barrel-only `@coach/*` imports.
- Suites: F01 Vitest **50/50** (5 files, cap 50/50); F01 `node --test` pins **19/19 ×2**
  (2 files, cap 15); medium and large environments both green.
- Root: `pnpm install --frozen-lockfile` 0 · `pnpm lint` 0 · `pnpm typecheck` **8** `Done` ·
  `pnpm test` **150 files / 2839 tests** under `NODE_ENV` unset **and** `production` ·
  `pnpm format:check` 0 · `pnpm build` 0 (287 modules; precache 8 entries / **994.20 KiB**).
- Scope held: `apps/web` (`package.json`, `src/app/**`, `src/config/**`, `src/ui/**`, `src/App.tsx`,
  `src/components/**`, `src/routes/**`, `src/storage/localDb.ts`), `pnpm-lock.yaml` (apps/web
  importer), `tests/phase-09/f01-app-foundation/**` + `tests/phase-09/vitest.config.ts`, the 26 QA-owned
  pin re-pins under `tests/**`, and the two reports. No `packages/**`, `apps/api/**`, `db/**`, `templates/**`, `README.md` change; no new
  external dependency; no AI, no Playwright; no assertion lowered.

## Rulings (notes as-is)

| Note | Ruling |
|---|---|
| Import has no dry-run flag; Settings shows the validated `adapter.import()` summary counts | **ACCEPT AS-IS** — the card's "dry-run counts shown" is met by the adapter's validated all-or-nothing summary; nothing is written on a malformed file. |
| Delete-all skips already-soft-deleted rows and reports live records removed | **ACCEPT AS-IS** — per-record `delete` over `COLLECTION_NAMES` with `includeDeleted`, no `import`/`export` shortcut; the count is honest ("live records removed"). |
| `ui/` timezone validation: bounded-string schema plus an IANA probe via the shared `toLocalDate` before writing | **ACCEPT AS-IS** — unknown zones show the one translated `invalidTimezone` message and write nothing; the Phase 9 half of `B-02-05` is discharged (its AI-provider half stays open, Phase 21). |
| `LoadDemoProfileStub` still rendered on Settings in DEV | **ACCEPT AS-IS** — pre-existing DR-01 placeholder, pinned by `source-scan.test.ts`; the labelled Appendix A demo profile is F02. |
| Browser timezone falls back to the runtime zone until a stored `UserSettings.timezone` is read/saved | **ACCEPT AS-IS** — recorded default; `now` and the zone stay behind `AppServices`. |
| **Pins are re-pinned in the working tree, not at HEAD** — 26 `tests/**` files, `+706 / −156` | **ACCEPT AS-IS.** QA's report means "already re-pinned in the working tree" (no test-report-pass edit), and QA measured them green (19/19 ×2, root 2839 ×2). The dev report's line "No `tests/**` file is modified in the working tree" is **wrong** — documentation-only, no rework (`B-09-07`, closed). The 26 files are part of the F01 commit (`B-09-06`). |
| **PM enumeration gap in DR-111 C** | **ACCEPT AS-IS, recorded as a PM omission.** Twelve of the 26 re-pinned files are outside DR-111 C's named list (`tests/f03/{package-contract.test.mjs,probe/scenarios.tsx}`, `tests/f04/probe/home-scenarios.tsx`, `tests/f05/{dependency-contract.test.mjs,shell-regression.test.mjs}`, `tests/f06/{component,node-env-invariance,source-guards}.test.mjs`, `tests/phase-02/f01-…/f01-workspace-manifest.test.mjs`, `tests/phase-05/f01-…/f01-source-scan.test.mjs`, `tests/phase-05/f03-…/f03-source-scan.test.mjs`, `tests/phase-06/f01-…/{f01-manifest-and-lockfile,f01-source-scan}.test.mjs`); all are the same class as the enumerated ones — route/nav/placeholder copy, `apps/web` dependency allowlist + lockfile-importer arm, `apps/web/src` file inventory — QA-owned, pin-only, no production code, `+1…+33` lines each, nothing outside `tests/**`, and no assertion class the DR-111 C "not pre-authorized" list names (`tests/f07/**`, `tests/f02/**`, `packages/**` guards, privacy/no-network/no-AI) was touched. Reading DR-111 C as **the class of pin, not only the enumerated paths**; a phase-end audit (DR-111 B) confirms the diff is exact/stricter only. Any *other* pin change would still need PM. |
| Build baseline **973.70 → 994.20 KiB** (precache 8 entries; F01 adds the Phase 9 bundle) | **ACCEPT** — record only; no test pins a byte count (`tests/f03/build.test.mjs` checks artifacts). DR-111 B's phase-end pass owns the baseline record. |
| DR-113 (2-year render budget, ≤ 1000 ms in jsdom) | Not an F01 item — measured at **F04** (Trends), reported honestly per DR-113; `B-09-02` unchanged. |

**No REQ, AC, interface, cap or threshold moved.**

## Backlog

- **`B-07-07` CLOSED** — `HomePage.tsx` resolves the review services in an effect (no store, adapter
  or clock in a render body), keeping one `h1`, the health probe and the pending-review card; pinned
  by the QA source pins and the 9-test services/resource acceptance suite.
- **`B-09-06`** opened and closed on the gate commit (F01 commit authorization, below).
- **`B-09-07`** opened and closed (dev-report stale-pins text + the PM enumeration gap in DR-111 C,
  documentation-only).
- **Pin re-pins in the working tree:** 26 `tests/**` files, `+706 / −156`, QA-owned and uncommitted —
  they go into the F01 commit; the phase-end pass (DR-111 B) audits them exact/stricter only.
- Open and unchanged: `B-09-01`…`B-09-05` (non-blocking, owner decisions / later milestones),
  `B-02-05` (AI-provider half), `B-08-06`, `B-08-09`, `B-08-14`. Nothing reopens.

## Commit authorization (`B-09-06`)

F01 is uncommitted at gate time (all evidence is working-tree evidence). On this ACCEPT the
orchestrator commits `phase-09: app foundation [F01]` with **explicit paths only — never
`git add -A`**, keeping `.commandcode/taste/taste.md` (modified), `.openidea/` (untracked),
`docs/reports/phase-09/time-log.md` (PM-owned, modified) and `apps/web/dist` (gitignored) out:

`apps/web/package.json`, `pnpm-lock.yaml` (apps/web importer only),
`apps/web/src/App.tsx`, `apps/web/src/App.test.tsx`,
`apps/web/src/components/{AppShell.tsx,AppShell.test.tsx}`,
`apps/web/src/routes/{HomePage.tsx,NotFoundPage.tsx,SettingsPage.tsx,SettingsPage.test.tsx,pages.test.tsx}`,
`apps/web/src/routes/{OnboardingPage,TrendsPage,ActivityPage,StrengthPage,FitnessPage,AdvicePage}.tsx`,
`apps/web/src/app/**`, `apps/web/src/config/**`, `apps/web/src/ui/**`,
`apps/web/src/source-scan.test.ts`, `apps/web/src/storage/localDb.ts`,
`tests/phase-09/vitest.config.ts`, `tests/phase-09/f01-app-foundation/**`,
the **26 re-pinned `tests/**` files** (exact paths, listed in `B-09-06`; QA-owned, uncommitted in the
working tree),
the F01 reports (`F01-app-foundation{-dev-report,-test-report,-gate}.md`), `docs/reports/phase-09/state.md`
and the PM doc updates (`docs/reports/{decisions.md,status.md,backlog.md,owner-actions.md}`,
`memory-bank/{activeContext,progress}.md`).

F01's fresh-clone re-check is **not** claimed here — DR-111 B's **one** phase-end pass after F04
(one cross-phase guard re-pin consolidation, one fresh clone, one full Phase 01–09 regression) covers
F01–F04 together.

## Scope of this gate

Documentation only: PM made no code, test, config or git write. Nothing merged, no tag, no deploy or
secret command, no `OWNER_APPROVED.md`. Phase 09 stays **`in_progress`**, **F01 of four accepted**,
now **F02 of four**, rework loop 0, not blocked, no escalation open (`OA-12` still open for the owner).
