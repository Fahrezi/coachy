# F03 Gate — Web Worker boundary, upload/preview/save UI on `/plan`

- Result: **ACCEPT**
- Rework loop: **0/3** (the phase's one budgeted rework stays spent on F02 — DR-78/DR-79; F03 consumed none; not blocked)
- Evidence checked: card `F03-worker-upload-preview-save.md` (AC-F03-1 … AC-F03-12), dev report,
  test report (verdict **PASS WITH NOTES**), QA-reproduced commands, QA-owned fix diff summary,
  pre-authorized guard re-pin diffs
- Open defects: **none** — 0 blocker / 0 major / 0 minor; notes N-1 … N-5 ruled below (`N-4` is a
  phase-end obligation, not an F03 defect)
- Next: **F04** (manual entry form + same-date matching + backfill) — PM plans F04

## 1. Evidence (accepted as sufficient)

- **AC-F03-1 … AC-F03-12 all PASS**, each with a reproduced command and an output excerpt naming the
  assertion (size gate `10 MiB + 1` refused with `parseFile` calls `0`; exactly `10 MiB` → one call of
  `10485760` bytes; edited preview → saved record deep-equal `{25 fields}`; `source 'gpx'`,
  `fileSha256 === sha256Hex(bytes)`, `localDate` re-derived from the edited start time,
  `plannedSessionId null`; second import → `Already imported for YYYY-MM-DD (N km)`, `saveActivity`
  calls stay `1`; padded re-export (digest differs — asserted) refused by the ±300 s / 5 % rule;
  corrupt / `unsupported-format` → bounded message, no preview, no write, panel still usable;
  worker failure reply, `error` event and `10 000 ms` timeout each → `ImportError` + terminate, panel
  in `error` with a working `Start over`; every control labelled and ≥ 44 px in all four states, no
  fixed width, no overflow masking; script + NUL payload stored as text with zero injected nodes).
- **Suites**: F03 QA suite **34/34** (×5 after the fixes), F03 guards **12/12** with zero `not ok`
  (×4), whole Phase 06 runner **21 files / 102 tests**, `tests/f01` **78/78**, `tests/f02` **38/38**,
  `tests/f07` **56/56**.
- **Gauntlet (QA-reproduced)**: `pnpm install --frozen-lockfile` 0, `pnpm lint` 0, `pnpm typecheck`
  **8** `Done`, `pnpm test` **86 files / 2295 tests** under `NODE_ENV` unset **and** `production`,
  `pnpm format:check` 0, `pnpm build` 0 (`parse.worker-*.js` 362.21 kB, `index-*.css` 8.01 kB,
  `index-*.js` 540.90 kB │ gzip 170.73 kB, precache 8 entries / 890.45 KiB).
- **Dev-report red explained**: the dev's `pnpm format:check` red was QA-owned **untracked**
  `tests/phase-06/f03-import-ui/**` files created concurrently in the shared workspace; the dev's
  own scope was Prettier-clean, and QA's post-fix run is 0. Not a product defect.
- **Caps (execution rules §2 / DR-76 item 4)**: 34/34 Vitest acceptance tests (cap 34), 2 guard
  files / 12 assertions (cap 8 files); no mutation testing, no per-feature clone, no per-feature root
  gauntlet. Caps held.

## 2. Rulings on the QA notes

| Note | Ruling |
|---|---|
| **N-1** preview precision (≤ 5 m) | **ACCEPT AS-IS.** The card pins the unit ("km in the UI, meters in the model") and no display precision; the stored value **equals the displayed value** (`distanceM === round(shownKm × 1000)`), so the user never sees one number and saves another, and AC-F03-2/3/4 hold as written. QA pinned the drift at **≤ 5 m** so it cannot silently widen. No F03 change; recorded as `B-06-10` with the display-precision decision assigned to a later card (owner: Phase 7 run review display or a UI-polish card). Rejected alternatives: changing `toFixed(2)` now would need a card line and a re-pin for no spec gain. |
| **N-2** route composition root | **ACCEPT WITH CARRIED DEBT.** `PlanPage` builds the real browser services itself (REQ-F03-3/8, DR-74 §C), so jsdom cannot drive the shipped save path (no `Worker`, no IndexedDB) — a card-anticipated risk, not a gap introduced here. Coverage stands on the panel suite with injected services + 12 QA source/purity assertions + the dev's 4 additive pins + the emitted worker chunk in `pnpm build`. The debt is **not waived**: recorded as `B-06-11`, owner = the Phase 9 real-browser e2e card. |
| **N-3** bundle re-pin due at phase end | **ACCEPTED AS THE PLAN.** DR-76 item 5: one measured baseline re-pin at the phase end, never waived. Measured now: worker chunk **362.21 kB**, main **540.90 kB** (Vite >500 kB advisory), CSS **8.01 kB**, precache **890.45 KiB**. The size-review observation stays with `B-01-10` (extended, see `B-06-12`); no F03 test pins a byte count. |
| **N-4** known stale guard pins | **DEFERRED TO THE ONE PHASE-END RE-PIN PASS — not an F03 defect, and a hard obligation.** No manifest/lockfile change in F03 (`git status` confirms) and QA touched none of those files; the reds predate F03 (F01 DR-74 dependencies + F02 `zod` import). Binding: the enumerated families must be **green with zero `not ok`** before the **Phase 06 gate** (`B-01-06` precedent — a QA suite cannot be red at the phase gate): `tests/f03/package-contract` **2**, `tests/f03/source-guards` **2**, `tests/f04/source-guards` **2**, `tests/f05` **1**, `tests/f06` **1**, plus the stale `tests/phase-02/f01-…/f01-workspace-manifest` pin (`B-06-03`), all under the DR-76 item 2/3 pre-authorization (exact, additive, DR-55 conditions, before → after reported). |
| **N-5** copy "10 MB" vs the 10 MiB gate | **ACCEPT AS-IS.** The string is card-pinned verbatim ("larger than the 10 MB import limit"), which matches the build plan's "max 10 MB" wording; the *gate* is `10 485 760` bytes and is asserted from both sides. Recorded as `B-06-12` (copy decision, no Phase 6 action). |

## 3. QA-owned fixes accepted (QA-06-F03-1 … QA-06-F03-3)

Accepted as **QA test-asset corrections** (`DR-69 E` class): the first pass was 32/34 with 6 reds, all
traceable to QA-authored helpers/locators, not product behaviour — no rework loop consumed and no
assertion lowered.

- **QA-06-F03-1** — `returnToIdle()` clicks the panel's single recovery control instead of assuming a
  second picker; the helper now **asserts** that escape exists (REQ-F03-4's state machine intentionally
  replaces the picker in `error`/`saved`). Strictly stronger.
- **QA-06-F03-2** — busy-state locator `/sav(e|ing)|import/i`: the caption is `Saving…`. Locator bug;
  the disabled assertion is unchanged.
- **QA-06-F03-3** — the "saves through the page" test was **infeasible** (the page builds its own
  services; an injected provider is ignored, so the real `new Worker(` throws in jsdom). It was
  replaced by a pinned idle-shape page assertion (2 paragraphs, 0 buttons, 0 links, 0 extra `<main>`,
  labelled `Activity file` control), which is **wider** on the wiring it does check. **Ruling: the
  lost through-page save coverage is carried explicitly by `B-06-11` (N-2), not silently dropped.**

## 4. Guard re-pins used (pre-authorized, DR-76 item 2 / DR-55 conditions)

- `apps/web/src/routes/pages.test.tsx` (dev, REQ-F03-10): `PlanPage` paragraphs **1 → 2**, idle
  buttons **0**; Home/Reviews/Settings/NotFound byte-identical (now pinned per page — stricter).
- `apps/web/src/source-scan.test.ts` (dev): additive only — 5 required paths + 4 pin blocks; the
  single `crypto.subtle` site pin untouched.
- `tests/f03/**`, `tests/f06/**`, `tests/f07/**`: **byte-identical** (card item 3); their reds are the
  pre-existing `N-4` pins, not re-pins.

## 5. Commit authorization

**F03 commit is AUTHORIZED** (`B-06-09`): `phase-06: web worker import, upload, preview and save [F03]`,
**explicit paths only, never `git add -A`** so `apps/web/.vite/`, `.openidea/` and the pre-existing
`.commandcode/taste/taste.md` modification stay out. In: `apps/web/src/import/parse.worker.ts`,
`workerClient{,.test}.ts`, `services{,.test}.tsx`, `ImportPanel{,.test}.tsx`, `PreviewForm{,.test}.tsx`,
`apps/web/src/routes/{PlanPage.tsx,pages.test.tsx,PlanPage.test.tsx if created}`,
`apps/web/src/source-scan.test.ts`, `tests/phase-06/f03-import-ui/**`, the F03 reports (card, dev
report, test report, this gate) and the PM doc updates. **Out**: `apps/web/package.json`,
`pnpm-lock.yaml`, `packages/**`, any root config/script, `tests/**` outside `tests/phase-06/**`.
No per-feature clone (DR-76 item 5) — the clone half rides on the single phase-end clone.

## 6. Carried to the phase end (must be green before the Phase 06 gate)

1. `N-4` guard re-pin pass (enumerated in §2) + `B-06-03`, green with zero `not ok`.
2. Commits `B-06-04` (F01), `B-06-08` (F02), `B-06-09` (F03), then F04 — explicit paths only.
3. Bundle baseline re-pin (`N-3`, DR-76 item 5) and one full regression + one fresh clone.
