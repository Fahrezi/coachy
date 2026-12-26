# Checkpoint — 2026-12-26

## Repo state

- Repo: `/Users/user/Documents/Latihan/coachy`
- Branch: `phase-11-m1-hardening`
- Git remote: **none configured** (branch is local only; copy repo or add/push remote before switching devices)
- Checkpoint commit: latest commit on this branch containing this file + the pending Task 2 focus-ring change.
- Pre-existing local-only files to leave untouched: `.commandcode/taste/taste.md` (modified), `.openidea/` (untracked).

## Approved rework docs

- Design: `docs/superpowers/specs/2026-12-26-mobile-insights-ai-rework-design.md`
- Implementation plan: `docs/superpowers/plans/2026-12-26-mobile-insights-ai-rework.md`
- Progress ledger (tracked copy): `docs/superpowers/plans/2026-12-26-mobile-insights-ai-rework-progress.md`
- Task 1 report copy: `docs/superpowers/plans/2026-12-26-mobile-insights-ai-rework-task-1-report.md`
- SDD workspace (gitignored, local only): `.superpowers/sdd/2026-12-26-mobile-insights-ai-rework/`

## Plan/roadmap status

- Phase 11 / M1 report: complete at `8608123`, **awaiting owner approval** (OA-15); `m1-ready` not tagged, phase 11 not merged to `integration`.
- Rework design approved by owner; replaces old Phase 12–23 roadmap with Phases 12–17 (25 task cards, each ≤30m active target).
- Execution method: **subagent-driven development**; stop after each phase for owner review. Current phase: **Phase 12 — Mobile design foundation** (Tasks 1–4).

## Completed progress

- **Task 1: Design tokens + glass theme — COMPLETE**
  - Commit `9046c06` (`feat: add orange glass design tokens`).
  - Review: ✅ Spec compliant, quality Approved. Minor notes only: unprefixed blur test could be stricter; CSS/TS parity one-way; focus ring should use `primaryStrong` in light; visual 375px check later.
  - Files: `apps/web/src/ui/theme.ts`, `apps/web/src/ui/glass.css`, `apps/web/src/index.css`, tests.
- **Task 2: Mobile PWA shell and navigation — PARTIAL / REVIEW PENDING**
  - Commit `c332e0b` (`feat: mobile pwa shell`) touched `AppShell.tsx`, `AppShell.mobile.test.tsx`, `pwaConfig.ts`, `pwaConfig.test.ts`, `index.html`, `glass.css`, `theme-css.test.ts`.
  - Uncommitted follow-up (included in this checkpoint commit): AppShell focus outline changed from `outline-[var(--glass-primary)]` to `outline-current`; `AppShell.mobile.test.tsx` expectation updated.
  - Task 2 has **not** been reviewed or marked complete in the SDD ledger.
- **Task 3: Core glass components — pending.**
- **Task 4: Apply theme to existing screens + responsive/a11y pass — pending.**

## Resume instructions on another device

1. Get the repo + branch `phase-11-m1-hardening` (no remote currently; copy repo or push then pull).
2. Read:
   - `docs/superpowers/specs/2026-12-26-mobile-insights-ai-rework-design.md`
   - `docs/superpowers/plans/2026-12-26-mobile-insights-ai-rework.md`
   - `docs/superpowers/plans/2026-12-26-mobile-insights-ai-rework-progress.md`
3. Confirm `git status` (only pre-existing taste/.openidea dirt expected).
4. Resume subagent-driven development:
   - Use skill `/Users/user/.agents/skills/subagent-driven-development/SKILL.md`.
   - Record base for Task 2 review = `9046c06`; generate review package:
     `bash /Users/user/.agents/skills/subagent-driven-development/scripts/review-package docs/superpowers/plans/2026-12-26-mobile-insights-ai-rework.md 9046c06 $(git rev-parse HEAD)`
   - Review Task 2 (spec + quality). Fix loop if Critical/Important. Mark Task 2 complete in ledger.
   - Generate Task 3 brief:
     `bash /Users/user/.agents/skills/subagent-driven-development/scripts/task-brief docs/superpowers/plans/2026-12-26-mobile-insights-ai-rework.md 3`
   - Implement/review Task 3 then Task 4.
   - **Stop after Task 4 for owner Phase 12 approval** before Phase 13.
5. Model used: implementers/reviewers `claude-sonnet-5-6`; final whole-branch review `claude-opus-5-6` (when all tasks complete).

## Useful commands

- Full root checks: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm format:check`, `pnpm build`
- Web build: `pnpm --filter @coach/web build`
- Task 1 focused tests: `pnpm vitest run apps/web/src/ui/theme.test.ts apps/web/src/ui/theme-css.test.ts`
- Task 2 focused tests: `pnpm vitest run apps/web/src/components/AppShell.mobile.test.tsx apps/web/src/components/AppShell.test.tsx apps/web/src/pwa/pwaConfig.test.ts`
