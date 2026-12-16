# F01 — Record envelope, ULID, primitives, untrusted text (+ `zod` in `packages/shared`)

## Goal
`packages/shared` stops being a placeholder and gains the foundation every later schema
reuses: the record envelope (`id`, `schemaVersion`, `createdAt`, `updatedAt`,
`deletedAt|null`), the ULID validator/generator, the local-date/ISO-datetime/weekday/`HH:MM`
primitives, and the untrusted-free-text schema helper. `packages/shared` also declares
`zod` (same range as `apps/web`), and the Phase 1 dependency/placeholder guards for
`packages/shared` are adapted scoping-only. This feature also lands the guard that closes
backlog `B-01-01`.

## Spec References
- `COACH_APP_BUILD_PLAN_V2.md` Phase 1 prompt: "Every record has id (ULID), createdAt,
  updatedAt, deletedAt|null", "all with schemaVersion"; Agent rules: UTC ISO-8601, meters /
  seconds / seconds-per-km, zod for all external input, free text is untrusted, pure
  packages (no I/O, no `Date.now()`, no unseeded randomness).
- `COACH_APP_REVIEW_SPEC.md` Section 5: "all records have `id` (ULID), `schemaVersion`,
  `createdAt`, `updatedAt`, `deletedAt|null`".
- `docs/reports/decisions.md` DR-14 (dependency allowlist amendment + guard terms), DR-15
  (in-house ULID, no library), DR-17 (envelope and strict-schema conventions), DR-20
  (`B-01-01`), DR-21 (Phase 2 test layout), **DR-22** (generated Vite cache ignored by git,
  ESLint and Prettier — the three root config edits authorized below), **DR-23**
  (`recordBaseFields` is not part of F01 — the card is the contract).

## Requirements
- REQ-F01-1: `packages/shared/package.json` adds exactly one dependency,
  `"zod": "^4.6.7"` (the same range `apps/web` declares). No `devDependencies`, no other
  field changes; `name`, `private`, `type`, `scripts.typecheck` stay as fixed in Phase 1.
- REQ-F01-2: `packages/shared/src/records.ts` exports `RECORD_SCHEMA_VERSION = 1` and
  `recordBaseShape`: `id` (`ulidSchema`), `schemaVersion` (`z.literal(1)`), `createdAt`
  (`isoDateTimeSchema`), `updatedAt` (`isoDateTimeSchema`), `deletedAt`
  (`isoDateTimeSchema.nullable()`). `deletedAt` is required and nullable — `undefined` is
  rejected, `null` is accepted.
- REQ-F01-3: `packages/shared/src/ulid.ts` exports `ulidSchema` and `isUlid(value)`.
  Canonical form only: 26 characters, Crockford base32 `[0-9A-HJKMNP-TV-Z]`, first character
  `0-7` (48-bit timestamp). Lowercase, 25 or 27 characters, `I`/`L`/`O`/`U`, and any
  non-string are invalid.
- REQ-F01-4: `createUlid(nowMs: number, randomBytes: (count: number) => Uint8Array): string`
  returns a canonical 26-character ULID: 10 characters of the 48-bit millisecond timestamp
  (Crockford base32, most significant first) followed by 16 characters (80 bits) encoded
  from `randomBytes(10)`. It is pure: the clock and the randomness are injected; the module
  never calls `Date.now`, `Math.random` or `crypto`. Invalid `nowMs` (negative,
  non-integer, not finite) or `randomBytes` returning fewer than 10 bytes throws a
  `RangeError`.
- REQ-F01-5: `packages/shared/src/primitives.ts` exports `isoDateTimeSchema`: a UTC
  ISO-8601 instant string that ends in `Z` and parses to a real instant (a local-offset
  string, a date-only string, or a malformed string is rejected).
- REQ-F01-6: `primitives.ts` exports `localDateSchema`: exactly `YYYY-MM-DD` and a real
  calendar date (`2026-02-30`, `2026-13-01`, `2026-2-3`, `2026-12-06T00:00:00Z` rejected).
- REQ-F01-7: `primitives.ts` exports `weekdaySchema` (`z.enum(['mon','tue','wed','thu',
  'fri','sat','sun'])`) and the `Weekday` type.
- REQ-F01-8: `primitives.ts` exports `hhmmSchema`: `^([01]\d|2[0-3]):[0-5]\d$` (`24:00`,
  `7:30`, `07:60` rejected).
- REQ-F01-9: `packages/shared/src/text.ts` exports `stripControlChars(text: string): string`
  (removes C0 and C1 control characters except `\n` and `\t`; HTML markup is **kept as
  plain text**) and `safeTextSchema(max: number)` = `z.string().max(max).transform(
  stripControlChars)`: a value longer than `max` fails validation (it is not silently
  truncated), and an accepted value has its control characters removed.
- REQ-F01-10: `packages/shared/src/index.ts` becomes the public barrel, re-exporting every
  module above (and, in later features, every module they add). `PACKAGE_NAME` is retired
  from `packages/shared/src/index.ts`; `index.test.ts` is rewritten to assert the barrel's
  public exports and re-export the module tests' expectations.
- REQ-F01-11: every module in `packages/shared/src/**` imports only `zod` and relative
  modules; no cross-package import, no `any`, no `console.*`, no `fetch`, no storage API,
  no `Date.now`, no `Math.random`, no `crypto` (the only clock/randomness is a parameter).
- REQ-F01-12 (**DR-22, root config — added at the F01 re-scope, rework loop 0**): the
  generated Vite dependency cache is ignored by all three gates, by **one added line per
  file** and with nothing else changed:
  1. `.gitignore` gains `.vite/` (unprefixed, so it covers `apps/web/.vite/` and any future
     nested cache);
  2. `eslint.config.js` gains `'**/.vite/**'` as one more entry of the flat-config `ignores`
     array;
  3. `.prettierignore` gains `.vite/`.
  Every pre-existing line in those three files (existing ignore entries, the ESLint rule set
  incl. `@typescript-eslint/no-explicit-any`, all root scripts) stays byte-identical. No
  agent deletes `apps/web/.vite/` or edits anything inside it; `.openidea/` is untouched.

## Scope In
- The five new modules, the barrel, colocated `*.test.ts` files, and the one-line `zod`
  dependency in `packages/shared/package.json`.
- The three one-line root-config ignore edits of REQ-F01-12 (`.gitignore`,
  `eslint.config.js`, `.prettierignore`) — DR-22.
- `pnpm install` output (`pnpm-lock.yaml` is regenerated by the install, not hand-edited).

## Scope Out
- Any schema beyond the envelope/primitives (`FitnessProfile`, `Goal`, `Template`, `Plan`,
  `Activity`, `StrengthSession`, `Advice`, `Adjustment`, `AgentSnapshot`, `AgentOutput`,
  `UserSettings`, review schemas → F03-F09).
- Unit and date helpers (`F02`); anything in `packages/storage` (F10).
- Any `uuid`/`ulid` library (DR-15), `zod/mini` (DR-06/DR-14).
- Any root config change **other than** the three one-line ignore edits of REQ-F01-12:
  `package.json`, `pnpm-workspace.yaml`, `vitest.config.ts`, `tsconfig*.json`, `.prettierrc*`,
  `.editorconfig`, `README.md`, `db/**`, `scripts/**`, `apps/**` stay untouched (DR-22).
- Deleting or editing `apps/web/.vite/` (DR-22: the fix is the config ignore, not a deletion);
  `.openidea/` (not Phase 2 work).
- `recordBaseFields` — the phase plan mentioned it, the card does not; the card is the
  contract (DR-23). Do not add it.

## Interface Contract
```ts
// packages/shared/src/records.ts
export const RECORD_SCHEMA_VERSION = 1;
export const recordBaseShape: {
  id: z.ZodString;
  schemaVersion: z.ZodLiteral<1>;
  createdAt: z.ZodString;
  updatedAt: z.ZodString;
  deletedAt: z.ZodNullable<z.ZodString>;
};

// packages/shared/src/ulid.ts
export const ULID_LENGTH = 26;
export const ulidSchema: z.ZodString;                              // ^[0-7][0-9A-HJKMNP-TV-Z]{25}$
export function isUlid(value: string): boolean;
export function createUlid(nowMs: number, randomBytes: (count: number) => Uint8Array): string;

// packages/shared/src/primitives.ts
export const isoDateTimeSchema: z.ZodString;
export const localDateSchema: z.ZodString;
export const weekdaySchema: z.ZodEnum<{ mon: 'mon'; tue: 'tue'; wed: 'wed'; thu: 'thu'; fri: 'fri'; sat: 'sat'; sun: 'sun' }>;
export type Weekday = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';
export const hhmmSchema: z.ZodString;

// packages/shared/src/text.ts
export function stripControlChars(text: string): string;
export function safeTextSchema(max: number): z.ZodType<string>;     // max length + control-char strip
```
- All Zod objects are strict (`z.strictObject`); extra keys are rejected.
- Error messages must be readable and carry the offending field path (zod issue `path`).

## Allowed Files
- `packages/shared/package.json`
- `packages/shared/src/records.ts`, `packages/shared/src/ulid.ts`,
  `packages/shared/src/primitives.ts`, `packages/shared/src/text.ts`,
  `packages/shared/src/index.ts`, `packages/shared/src/index.test.ts`
- colocated tests `packages/shared/src/*.test.ts`
- **root config ignores (DR-22, one added line each, nothing else):** `.gitignore`,
  `eslint.config.js`, `.prettierignore`
- `pnpm-lock.yaml` (regenerated by `pnpm install`; never hand-edited)
- `docs/reports/phase-02/features/F01-record-envelope-and-ulid-dev-report.md`

QA-owned only (the developer must not edit): `tests/f01/**`,
`tests/phase-02/f01-record-envelope-and-ulid/**`, `tests/phase-02/vitest.config.ts`,
`docs/reports/phase-02/features/F01-*-test-report.md`.

Not allowed to anyone in this feature: deleting or editing `apps/web/.vite/**`, editing
`.openidea/**`, editing `packages/shared/src/**` to add `recordBaseFields` (DR-23).

## Acceptance Criteria
| Id | Criterion | Planned test |
|---|---|---|
| AC-F01-1 | `packages/shared/package.json` declares exactly `dependencies.zod = "^4.6.7"`, no devDependencies; the lockfile importer `packages/shared` lists only `zod` at specifier `^4.6.7` resolving to the same version as `apps/web` | QA manifest + lockfile guard (`tests/phase-02/f01-*`) |
| AC-F01-2 | `ulidSchema`/`isUlid` accept canonical 26-char ULIDs and reject lowercase, 25/27 chars, `I`/`L`/`O`/`U`, first char `8`-`9`, and non-strings | unit + QA boundary vectors |
| AC-F01-3 | `createUlid` output is 26 canonical chars, starts with the encoded `nowMs`, is deterministic for the same `(nowMs, randomBytes)` and differs when either input differs; `randomBytes` is called once with 10; invalid input throws `RangeError` | unit + QA determinism/boundary tests |
| AC-F01-4 | No clock/randomness inside the package (`Date.now`, `Math.random`, `crypto`, `performance.now` absent from `packages/shared/src/**` non-test sources) | QA source scan |
| AC-F01-5 | `isoDateTimeSchema` accepts `2026-12-06T05:30:00.000Z` and `2026-12-06T05:30:00Z`; rejects `2026-12-06T05:30:00+07:00`, `2026-12-06`, `not-a-date`, `2026-13-01T00:00:00Z` | unit + QA invalid table |
| AC-F01-6 | `localDateSchema` accepts `2026-12-06` and a leap day `2028-02-29`; rejects `2026-02-30`, `2026-13-01`, `2026-2-3`, `2026-12-06T00:00:00Z` | unit + QA boundary tests |
| AC-F01-7 | `weekdaySchema` accepts only the seven lowercase 3-letter ids; `hhmmSchema` accepts `00:00`, `05:30`, `18:00`, `23:59` and rejects `24:00`, `7:30`, `07:60`, `0730` | unit + QA boundary tests |
| AC-F01-8 | `safeTextSchema(200)` accepts a 200-char string, rejects 201 and 500 chars; strips `\u0000`, `\u0007`, `\u001b`, `\u007f` and keeps `\n`/`\t`; a `<script>alert(1)</script>` note is accepted as plain text and returned unchanged (no escaping, no execution) | unit + QA untrusted-text tests |
| AC-F01-9 | `recordBaseShape` (inside a strict object) rejects a missing `deletedAt`, a `deletedAt: undefined`, a non-ULID `id`, a `schemaVersion: 2`, a local-offset `createdAt`, and any extra key; `deletedAt: null` is accepted | unit + QA accept/reject tests |
| AC-F01-10 | `packages/shared/src/index.ts` re-exports `RECORD_SCHEMA_VERSION`, `recordBaseShape`, `ulidSchema`, `isUlid`, `createUlid`, `isoDateTimeSchema`, `localDateSchema`, `weekdaySchema`, `hhmmSchema`, `stripControlChars`, `safeTextSchema`; it no longer exports `PACKAGE_NAME` | unit barrel test + QA export check |
| AC-F01-11 | `packages/shared/src/**` imports only `zod` and relative paths; no `any`, no `console.`, no `fetch(`, no storage API | QA source scan |
| AC-F01-12 | Readable errors: the parse failure for an invalid field has `issue.path` containing the field name and a non-empty message | QA error-shape tests |
| AC-F01-13 | Root gates pass: `pnpm install --frozen-lockfile` 0, `pnpm lint` 0, `pnpm typecheck` 0 with **8** `Done` lines, `pnpm test` green with `NODE_ENV` unset, `development`, `test` and `production`, `pnpm format:check` 0, `pnpm build` 0 (build output unchanged from Phase 01) — **in the working tree that still contains `apps/web/.vite/`** | developer + QA command runs |
| AC-F01-14 | `tests/f01` suite is green after the QA adaptation described under "Test-Only Requirements" (`node --test tests/f01/*.test.mjs`, zero failed/skipped) — incl. the three `clean-clone.test.mjs` command assertions that failed only because of the Vite cache | QA f01 regression |
| AC-F01-15 | REQ-F01-12 landed: `.gitignore` contains `.vite/`, `eslint.config.js` `ignores` contains `'**/.vite/**'`, `.prettierignore` contains `.vite/`; each of the three files differs from its Phase 01 state by **one added line only**, with every other line byte-identical (no rule, entry, script or ordering change) | QA diff guard over the three files (`tests/phase-02/f01-*`) |
| AC-F01-16 | `pnpm lint` exits 0 **with the cache present** (no `apps/web/.vite/` file reported) and `pnpm format:check` exits 0 (0 files flagged), while the probes of AC-F01-17 prove the ignores are scoped to `.vite` only | developer + QA command runs |
| AC-F01-17 | Scoped ignores (positive pinning): a probe file inside a `.vite/` directory is ignored by ESLint and by Prettier, while a probe file under `packages/shared/src/` with the same extension/formatting violation is still reported by both; `.gitignore` still ignores `node_modules/`, `dist/`, `coverage/`, `.wrangler/`, `.env`, `.env.*`, `.dev.vars`, `*.local`, `.DS_Store` exactly as before | QA guard (`node --test`, temp probes in a copy) |
| AC-F01-18 | `apps/web/.vite/` is still present after the feature (not deleted, not modified by any agent), and `git status`/`git check-ignore -v apps/web/.vite` shows the cache ignored by `.gitignore` | QA environment check (`git check-ignore`, read-only) |

## Required Test Coverage
- happy path: valid envelope record, valid ULID, valid ISO datetime, valid local date, valid
  weekday, valid `hh:mm`, 200-char note.
- boundaries: 25/26/27-char ids, first-char `7` vs `8`, `randomBytes` length 9 vs 10,
  `nowMs = 0` and `2 ** 48 - 1` vs over-range, 200 vs 201 chars, leap day, `00:00`/`23:59`.
- invalid input: every rejection vector in AC-F01-2/5/6/7/8/9, non-string inputs, extra
  keys, missing keys.
- failure modes: `createUlid` throws `RangeError` on bad clock/randomness; a `randomBytes`
  callback that throws propagates (no silent fallback).
- security/XSS: HTML and script-looking notes are accepted as text, stored verbatim, never
  escaped into markup and never evaluated; control characters stripped.
- purity/privacy invariants: no network, no storage, no `console.*`, no `Date.now`, no
  `Math.random`, no `crypto` in `packages/shared/src/**`.
- config-ignore guards (REQ-F01-12 / AC-F01-15..18): one-line diff of each of the three
  config files; `git check-ignore` on `apps/web/.vite` and on the Phase 01 ignore list;
  probes proving `.vite` is ignored by ESLint and Prettier while a source file with the same
  violation is not (run in a temporary copy, never inside `packages/*/src`).
- offline / 375 px: not applicable (no UI in this feature).

## Test-Only Requirements (QA-owned, PM-confirmed in DR-14 and DR-22)
The developer must not edit `tests/**`; if a guard blocks the work, stop and report.
1. `tests/f01/workspace-contract.test.mjs` dependency allowlist: `packages/shared` may
   declare only `zod` (runtime); `packages/agent`, `packages/coach-engine`,
   `packages/fitness`, `packages/planner`, `packages/storage` stay dependency-free; the
   lockfile guard keeps its per-importer **membership** check and the `packages/shared`
   importer may list only `zod`.
2. `tests/f01/workspace-contract.test.mjs` placeholder assertions for `packages/shared`
   only: retire "`package.json` has no dependencies", "`src/index.ts` is exactly
   `PACKAGE_NAME` and imports nothing", "`src` contains exactly `index.ts` and
   `index.test.ts`" and replace them with positive pinning — `src/index.ts` exists and
   contains only re-exports of relative modules, `src/` contains only `.ts` files whose
   names match the layout in `plan.md` (extended per feature), and every `src/**/*.test.ts`
   is colocated. The other five packages keep the exact Phase 01 placeholder assertions.
3. New workspace guard closing `B-01-01`: every manifest in `apps/*` and `packages/*`
   declares `scripts.typecheck === 'tsc --noEmit'`, and the root `typecheck` script stays
   exactly `pnpm -r run typecheck`. A package added later without the script fails the
   suite loudly instead of being skipped by pnpm.
4. **DR-22 clean-copy terms (QA-owned):** `tests/f01/clean-clone.test.mjs` `copyTree` copied
   `apps/web/.vite/` into the "clean" copy, which is why `AC-F01-2: pnpm lint exits 0`,
   `AC-F01-5: pnpm format:check exits 0` and `AC-F01-5: format:check ignores markdown under
   docs/` were red in the F01 working tree. With REQ-F01-12 landed those three assertions
   pass **unedited**. QA **may** also add `.vite` to `COPY_EXCLUDES` in `tests/f01/lib.mjs`
   so the copy matches a fresh clone more closely (scoping-only, no assertion lowered —
   DR-10); that is optional, not required. QA re-verifies `pnpm lint` and `pnpm format:check`
   from a **fresh `git clone`** (where the cache never exists) as the phase-regression
   baseline.
5. New DR-22 guards (QA-owned): (a) the three config files each contain the one new ignore
   line and are otherwise unchanged from Phase 01; (b) probe-based scope test inside a
   temporary copy — a lint/format violation inside a `.vite/` directory is ignored, the same
   violation under `packages/shared/src/` is still reported; (c) `git check-ignore` confirms
   `apps/web/.vite` matches `.gitignore` and the nine Phase 01 ignore patterns still match.
   Collect these under `tests/phase-02/f01-record-envelope-and-ulid/`.
6. No assertion may be deleted, skipped, focused or loosened; every adaptation adds a
   stricter pin (DR-10).

## Risks / Notes
- The exact ULID encoding is a PM default (DR-15): Crockford base32, uppercase canonical,
  timestamp first. A future reader must not add a library without a new record.
- `zod` must stay on one range (`^4.6.7`) across `apps/web` and `packages/shared`; a second
  major would break the single-copy assumption (QA checks the resolved version).
- `safeTextSchema` intentionally does **not** truncate: a too-long note is a validation
  error so the UI can show a readable message. Truncation for display/AI payloads is the
  caller's job (Phase 18/21).
- `tests/f01/scope-boundary.test.mjs` already forbids files matching
  `negative|scratch|tmp|probe` in `packages/*/src` — do not name a fixture file with those
  words, and never place the AC-F01-17 probe files inside the repo.
- **DR-22 (Vite cache ignores):** the three root-config edits are the only root-config
  changes this card authorizes, one added line each. `apps/web/.vite/` is **not** deleted by
  any agent — the ignore is the fix, the cache may stay. A grep that reports the `.vite` cache
  is not evidence against F01; evidence is `pnpm lint` / `pnpm format:check` exit 0 with the
  cache present.
- **DR-23 (`recordBaseFields`):** the phase plan's file-layout table mentioned it; the card
  does not, and no later Phase 2 card references it. **The card is the contract** —
  `records.ts` exports only `RECORD_SCHEMA_VERSION` and `recordBaseShape`. The developer's
  omission was correct; `plan.md` was corrected rather than the code. A later feature that
  wants a second envelope helper asks for it in its own card.

## PM Re-Scope Note (after the round-0 developer report)

The developer stopped correctly: F01 code, tests and `pnpm install` were complete and green
except for two items outside the card, both now resolved without a rework loop (`rework
loop 0` stays 0 — this is a **card amendment**, not a defect):

1. **Known Gaps 1 → REQ-F01-12 / AC-F01-15..18, DR-22.** Pre-existing untracked
   `apps/web/.vite/` made `pnpm lint` (2711 problems) and `pnpm format:check` (9 files) red
   and broke three `tests/f01/clean-clone.test.mjs` command assertions. Fix: the three
   one-line ignore edits — `.gitignore` `.vite/`, `eslint.config.js` `'**/.vite/**'`,
   `.prettierignore` `.vite/`. **No agent deletes the cache**; deleting it is an
   owner/orchestrator cosmetic option only. With the ignores in place both gates pass whether
   the cache is present or absent, and a real fresh clone never has it.
2. **Known Gaps 2 → DR-23.** `plan.md`'s `recordBaseFields` was a plan typo, not a card
   requirement. Plan corrected; **no code change** — do not add the symbol.
3. **Known Gaps 3 → QA tasks** (items 4 and 5 above): the five `packages/shared` `tests/f01`
   assertions come from the DR-14 adaptation QA already owns; the three clean-copy assertions
   pass unedited once REQ-F01-12 lands. QA owns `tests/f01/**` and the fresh-clone run; the
   developer must not touch either.

**Developer resume instruction:** add the three one-line ignore edits (and nothing else),
re-run `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck`, `pnpm test` (all four
`NODE_ENV`), `pnpm format:check`, `pnpm build`, then append the results to the existing
`F01-record-envelope-and-ulid-dev-report.md` (a short "Round 1 addendum" section: files
changed, commands, last output lines) — do **not** delete `apps/web/.vite/`, do not edit
`tests/**`, do not add `recordBaseFields`.
