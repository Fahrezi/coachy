# F02 Test Report

## Scope

F02 — pure FIT / GPX / TCX parsers (10 MB cap, typed errors, laps or 1 km auto-splits).
Card `docs/reports/phase-06/features/F02-fit-gpx-tcx-parsers.md`, AC-F02-1 … AC-F02-11;
DR-74 A/B, DR-75 items 7–11, DR-76 items 1–4, DR-77, DR-78 (gate: SEND BACK, rework R-01/R-02/R-03).

Suites: `tests/phase-06/f02-parse/**` — **40** Vitest acceptance tests (card cap 40) in 8 files +
**4** QA `node --test` guard files (5 suites / 19 assertions; cap 6 guard files). Fixtures:
`tests/fixtures/phase-06/activity-files.ts` (synthetic, deterministic, no real health data).

Two QA passes are recorded:

| Pass | When | Scope | Verdict |
|---|---|---|---|
| **PASS 1 — verify** | 2026-12-22 | first verify of the build; classified 4 red tests (D-06-F02-1/2/3) | **FAIL** (0 blocker / 2 major / 1 minor) |
| **PASS 2 — rework re-verify** | 2026-12-22 (this pass) | same 40 tests **unedited**, no test added; rework diff audited; adversarial probes | **PASS WITH NOTES** (0 blocker / 0 major / 1 minor) |

Pass 2 is the verdict of record. Pass 1 is retained because the gate and the developer's R-01..R-03
before/after measurements cite it.

## Environment

- clean clone: **no** — phase-end only per DR-76 item 5; run in place on `phase-06-activity-import`
  with the dev + QA working tree, nothing staged, no commit by QA (F02 commit authorised only at
  ACCEPT, `B-06-06`).
- Node 22.19.0, pnpm 10.18.0, vitest 3.2.7; QA runner `tests/phase-06/vitest.config.ts`
  (`environment: node`, `NODE_ENV=test`, `testTimeout: 20_000`).
- Determinism: seeded generator (`mulberry32`, fixed seed), synthetic bytes only, no network, no
  IndexedDB, no Worker, no `sleep`, no skipped/focused/expected-fail test (grep for
  `.only`/`.skip`/`todo(`/`.fails(` over `tests/phase-06/f02-parse`: **0 hits**).

---

# PASS 2 — rework 1 re-verification (verdict of record)

## Rework diff scope audit (independent of the dev report)

`git status` shows the parse modules are still untracked (no F02 commit); every tracked modification
in the tree is a PM/doc/memory-bank file. Nothing in the rework's blast radius moved outside the
gate's Allowed Files:

| Check | Result | Evidence |
|---|---|---|
| Files the rework touched | **3 production + 3 colocated tests + dev report, all gate-allowed** | `apps/web/src/import/parse/{gpx,index,tcx}.ts` mtimes 12:08–12:09; their `.test.ts` 12:09; no other path changed |
| New file / new module | **none** | `parse/` still holds exactly the 8 modules + 8 tests; `tests/phase-06/` = `f01-*`, `f02-parse`, `vitest.config.ts` only (probe deleted) |
| New dependency | **none** (DR-74 stands) | `git status -- apps/web/package.json pnpm-lock.yaml package.json` → empty; `pnpm install --frozen-lockfile` 0 |
| New public export | **none beyond the gate-authorised one** | `index.ts` exports unchanged (`ImportError`, `MAX_IMPORT_BYTES`, `MAX_LAPS`, `parsedActivitySchema`, the two types, `detectFormat`, `parseActivityFile`); only `gpx.ts` gained `hasForbiddenDeclaration`, which R-02 authorises; `tcx.ts` exports unchanged |
| `any` introduced | **none** | `grep ": any|as any|<any>"` over the 8 modules → none (`pnpm typecheck` strict, 8 `Done`) |
| Validator bounded | **yes** | `assertWellFormed` (`gpx.ts:202-214`) accepts only the literal `true`; the validator's error object (text/code/line/column) is dropped, and a validator throw is mapped too; the thrown message is the plain `IMPORT_ERROR_MESSAGES.corrupt` (71 chars) |
| Reader order | **decode → declaration → validator → root → parser → `asNode`** | `gpx.ts:155-187` matches R-01's required order |
| DOCTYPE before sniff | **yes** | `index.ts:62-76`: extension gate → empty gate → `hasForbiddenDeclaration(head)` → `corrupt`, *then* `xmlRootName`; the FIT branch is untouched |
| One declaration definition | **yes** | the only pattern is `gpx.ts:72`; `index.ts` imports it; no duplicate regex anywhere in `parse/` |
| TCX `hr` 152 | **yes** | probe + `f02-tcx` assertion: `TCX_NS3_HR` → `avgHr 152`, `maxHr 152`, cadence 176, distance 1200, moving 360, elevation 6, `splitSource 'laps'`, lap unchanged |
| QA tests unedited | **yes** | the 13 QA files hash-pinned at the start of this pass (`shasum -a 256`, scratchpad `qa-file-hashes.txt`); their mtimes (11:43–12:01) all **predate** the rework edits (12:08–12:09), and the suite count is still 40 tests / 4 guard files |

## The 4 red tests — flipped PASS, unedited

All four reproduce green in every run of this pass, same file, same title, same assertions, no
weakening (tolerance `0.01`, codes, message bounds unchanged):

| # | Test (from PASS 1) | PASS 1 symptom | PASS 2 |
|---|---|---|---|
| 1 | `f02-corrupt-and-errors` — "AC-F02-5: malformed XML is corrupt for both GPX and TCX" | returned numbers | **PASS** |
| 2 | `f02-corrupt-and-errors` — "AC-F02-5/REQ-F02-4: `<!DOCTYPE`/`<!ENTITY` refused case-insensitively" | `unsupported-format` | **PASS** |
| 3 | `f02-corrupt-and-errors` — "REQ-F02-8/REQ-F02-9: only ImportError escapes…" | loop hit the malformed GPX first | **PASS** |
| 4 | `f02-tcx` — "REQ-F02-5: ns3:hr and Cadence local names…" | `null` vs `152` | **PASS** |

## Defect closure (D-06-F02-1, D-06-F02-2, D-06-F02-3)

Measured this pass against the same fixtures (before-values are PASS 1 measurements):

| Fixture | PASS 1 (defect) | PASS 2 (measured) | Closed by |
|---|---|---|---|
| `GPX_MALFORMED` (`malformed.gpx`, cut mid-document) | `distanceM 56, movingTimeS 30, avgHr 140, laps 1` | `ImportError('corrupt')`, `"This file could not be read. It is corrupt or not an activity file."` (71 chars), **nothing returned** | R-01 |
| `TCX_MALFORMED` (`malformed.tcx`, mismatched close tag) | `distanceM 1100, movingTimeS 330, splitSource 'laps'` | `ImportError('corrupt')`, same bounded message, nothing returned | R-01 |
| `GPX_DOCTYPE` | `threw unsupported-format` | `ImportError('corrupt')`, same bounded message (both `detectFormat` and `parseActivityFile`) | R-02 |
| `GPX_ENTITY_BOMB` | `threw unsupported-format` | `ImportError('corrupt')`, no entity text in the message (`lollol` absent) | R-02 |
| `TCX_ENTITY` | `threw unsupported-format` | `ImportError('corrupt')` | R-02 |
| `TCX_NS3_HR` | `avgHr null, maxHr null, cadence 176` | `avgHr 152, maxHr 152`, cadence 176, distance 1200, moving 360, elevation 6, laps unchanged | R-03 |

## Adversarial probes (independent of the dev report)

Written from the card text as a **temporary** Vitest file (`tests/phase-06/f02-probe/probe.test.ts`,
24 probes), run to completion, then **deleted** — the capped 40-test suite and the 4 guard files are
unchanged. Log: `$COMMANDCODE_SCRATCHPAD/f02-probe.log`.

- **R-01 truncation sweep — 810 truncations, zero silent activities.** `GPX_RUN` (401 sampled cuts)
  and `TCX_MAIN` (409 sampled cuts) were parsed at every `step ≈ len/400` offset. Not one truncation
  returned a `ParsedActivity`; every throw was a bounded, control-free, payload-free `ImportError`
  (no `line`/`column`/`unexpected`/`<`/`>`/`<?xml`/`doctype`/`entity` substring). This is the
  acceptance-critical check of R-01 and it holds.
- **R-01 structural mutations — all `corrupt`**: stray root `</gpx></gpx>`, mismatched `</trkPt>`,
  removed `</trkseg>`, unclosed CDATA, unbalanced attribute (`<gpx x=1 …>`), unterminated start tag
  (`<gpx`), removed `</Lap>`, stray `</Activity>`.
- **R-02 declaration order — all `corrupt`**: `<!  DoCtYpE …>`, `<!entity …>`, internal-subset entity
  bomb, all before the root, on both `detectFormat` and `parseActivityFile`; a DOCTYPE **inside** the
  root stays `corrupt` (reader guard); a DOCTYPE **beyond** the 4096-byte sniff window is accepted by
  `detectFormat` (expected — out of window) and still ends `corrupt` in the parser, exactly as R-02
  requires; `run.txt` + DOCTYPE → `unsupported-format`, empty `.gpx` → `no-records`, empty no-ext →
  `unsupported-format`, renamed TCX in `.gpx` → `unsupported-format` (gates unchanged).
- **R-03 extension depth — the boundary is exactly where the card puts it**: `Extensions` →
  `<child>` → `hr`; one level deeper (`Extensions/TPX/deep/hr`) → `null`; unknown local name
  (`heartrate`) → `null`; attributes-only `<ns3:TPX note="x"/>` → `null`; `<Extensions/>` → `null`;
  two sibling extension children → **first finite in document order wins** (`140` before `152`);
  a sibling carrying `cad` is ignored (cadence stays the `<Cadence>` 176); extension HR `300` and
  point cadence `400` → `corrupt` (bounds `25..250` / `0..300` unchanged).
- **AC-F02-7 hostile branch — acceptable**: `GPX_HOSTILE_CONTROL_CHARS` now takes the **rejection**
  branch (`corrupt`, 71-char message, no `alert`), which AC-F02-7 explicitly allows ("stays data **or**
  is rejected"). Independently confirmed *why*: a **well-formed** copy of `GPX_RUN` carrying
  `\u0000/\u001f/\u007f` + `<script>alert(1)</script>` in `<name>` still **parses as data**
  (`distanceM 11509`, payload absent from the result), so the rejection comes from the unsaturated
  attribute `<img src=x onerror=alert(1)>` in that fixture — not from the control characters, and not
  from a hidden "reject anything with control chars" rule. Both AC-F02-7 branches remain exercised.
- **Validator vs green fixtures**: no fixture that a currently green assertion requires to parse is
  rejected (the 40/40 green run is the proof); the validator was therefore not weakened and the
  gate's stop-and-report condition was not hit.

## Acceptance Evidence (PASS 2)

| Criterion | Test or command | Result | Evidence |
|---|---|---|---|
| AC-F02-1 each fixture parses; distance + moving time within 1 % | `f02-{fit,gpx,tcx}.acceptance.test.ts` "AC-F02-1" (band `0.01`, never widened) | PASS | `Tests 40 passed (40)` ×2; band unchanged in `f02-helpers.expectWithinPercent` |
| AC-F02-2 start time, avg/max HR, cadence, elevation, `splitSource`, lap count | same files "AC-F02-2"; FIT laps "AC-F02-8" | **PASS** (was FAIL) | TCX `ns3:hr` now `152/152` (D-06-F02-3 closed); FIT cadence `null` per ratified `B-06-05` |
| AC-F02-3 exactly 10 MiB accepted, +1 byte `too-large` before parse | `f02-format-and-size` "accepts exactly 10 MiB…" | PASS | 1086–1107 ms, both halves in one test; the 10 MiB document is also validator-clean |
| AC-F02-4 mismatch / unknown ext / empty / record-less → documented code | `f02-format-and-size` (5 tests) + "no-records" | PASS | detection matrix unchanged by R-02 (probe re-checked all four gates) |
| AC-F02-5 truncated FIT, bad CRC, malformed XML, DOCTYPE/ENTITY → `corrupt`, bounded message | `f02-corrupt-and-errors` (6 tests) | **PASS** (was FAIL) | D-06-F02-1 + D-06-F02-2 closed; 810-truncation sweep found no silent import |
| AC-F02-6 ≥200 seeded inputs → only `ImportError`, no hang/memory blow-up | `f02-fuzz-and-determinism` "AC-F02-6" | PASS | 453–468 ms; corpus ≥200, 1.5 s/input bound unchanged |
| AC-F02-7 hostile text/XSS/control chars never reach a message, never execute | `f02-gpx` "AC-F02-7" + `expectBoundedMessage` | PASS | both branches live: well-formed+control chars = data, malformed = `corrupt` with bounded message |
| AC-F02-8 device laps, 1 km auto-splits + final partial, point-less → `laps: []` | `f02-{fit,gpx,tcx}` AC-F02-8 + 500/501 boundary | PASS | unchanged by the rework (probe: TCX lap fields identical) |
| AC-F02-9 out-of-bounds values fail closed | `f02-bounds` (5 tests) | PASS | includes the new extension path: HR 300 / cadence 400 in `Extensions` → `corrupt` |
| AC-F02-10 deterministic ×3, independent of `TZ`/`NODE_ENV` | `f02-fuzz-and-determinism` "AC-F02-10" | PASS | deep-equal per fixture across `TZ` and `NODE_ENV`; validator adds no state |
| AC-F02-11 no DOM/network/worker/console/clock; only `parse/*` + F01 types | `f02-purity-guard`, `f02-imports-guard`, `f02-module-inventory`, `f02-fixtures-guard` | PASS | `# tests 19 # suites 5 # pass 19 # fail 0` ×2 |

## Commands Run (reproduced independently, this pass)

| Command | Result | Last output |
|---|---|---|
| `npx vitest run --config tests/phase-06/vitest.config.ts f02-parse` (×2, run 2 `--reporter=verbose`) | **PASS** | `Test Files 8 passed (8)` / `Tests 40 passed (40)` both runs |
| `node --test tests/phase-06/f02-parse/*.test.mjs` (×2) | PASS | `# tests 19 # suites 5 # pass 19 # fail 0` both runs |
| `pnpm install --frozen-lockfile` | PASS | `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 495ms using pnpm v10.18.0` |
| `pnpm lint` | PASS | `> eslint .` — no diagnostics (exit 0) |
| `pnpm typecheck` | PASS — **8** `Done` | `packages/planner typecheck: Done` / `apps/web typecheck: Done` |
| `env -u NODE_ENV pnpm test` | PASS | `Test Files 82 passed (82)` / `Tests 2251 passed (2251)` |
| `NODE_ENV=production pnpm test` | PASS | `Test Files 82 passed (82)` / `Tests 2251 passed (2251)` |
| `pnpm format:check` | PASS | `All matched files use Prettier code style!` |
| `pnpm build` | PASS | `dist/assets/index-DXtZEPP7.css 7.40 kB │ gzip: 2.35 kB` / `dist/assets/index-cWnSMChS.js 348.71 kB │ gzip: 108.40 kB` / `precache 7 entries (348.45 KiB)` / `Done` |
| temporary probe `npx vitest run --config tests/phase-06/vitest.config.ts f02-probe` | PASS 24/24, file deleted afterwards | `Tests 24 passed (24)` |

Build/bundle is byte-identical to the DR-77 Phase 6 baseline (same CSS/JS content hashes) because no
page imports the parse modules yet (F03 adds the worker call site) → **no re-pin triggered by F02**.
Root suite count `2237 → 2251` is exactly the 14 colocated dev tests the rework added, matching the
dev report.

## Extra Checks

- **security/XSS**: entity bomb never expands (message has no `lollol`, no DTD text); script payloads
  stay data or are refused with a payload-free message; the validator's own error text never leaks
  (`line`, `column`, `unexpected`, `<`, `>`, `<?xml` all absent from every probed message).
- **failure modes**: 810 truncations + 8 structural mutations + all corrupt fixtures → only
  `ImportError`, no `TypeError`/`RangeError`, no hang (whole 40-test suite ~2 s; 10 MiB case ~1.1 s).
- **privacy invariants**: guard proves no `console.`, no `process.env`, no storage/network in
  `apps/web/src/import/parse/**`; error messages carry no file name or content (`ECHO_TOKENS`).
- **offline / 375 px**: n/a for F02 (no UI/DOM; F03 owns it).
- **flakiness**: F02 suite now run **3×** this pass (2 verify runs + 1 probe-free re-run earlier in the
  pass) — identical `40 passed` each time; guard files 2× → 19/19 both. No retry-until-green, no
  suspicious result left unclassified.
- **regression (phase-end deferred)**: the full Phases 01–06 regression and the 4-value `NODE_ENV`
  matrix remain DR-76 item 5 work; only the requested root gauntlet ran here (both `NODE_ENV` halves).

## Defects

| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|
| D-06-F02-4 (**new, minor, classification only**) | **minor** | AC-F02-5 / R-01 "exact cases"; REQ-F02-1 | `parseActivityFile('probe.tcx', TCX_MAIN.bytes.subarray(0, 1..4))` and cuts leaving a **partial root element name** (`…?>\n<T`, `…<Tra`, `…<TrainingCenterDataba`, i.e. offsets 41–69 of that fixture) | **Expected** (R-01 reading): `ImportError('corrupt')` for a truncated document. **Actual** `ImportError('unsupported-format')`. Cause: `detectFormat` runs before the reader, and a 1–4-byte head / partial root name is neither `<?xml`-prefixed nor a matching root, so it takes the content-mismatch branch (REQ-F02-1) — the reader's new validator never sees it. Note `<?xml` and longer intact-prolog cuts **are** `corrupt` (5 bytes onwards), and the reader itself is `corrupt` for all of them, so the dev's 8-case malformed suite is truthful at the module level. Impact: fail-closed, bounded, payload-free, **no numbers imported** (810-cut sweep: zero silent activities) — message accuracy only, same class as the already-minor D-06-F02-2. **No rework requested**; PM routing (backlog) suggested, no AC change by QA. |

No blocker, no major. D-06-F02-1 (major), D-06-F02-3 (major) and D-06-F02-2 (minor) are **closed** by
this pass with the evidence above.

## Notes for the gate (no action taken by QA)

1. **Rework budget**: this is the phase's single budgeted rework (execution rules §2 / DR-76 item 4).
   The four red tests flipped **unedited**, QA added **no** test to the capped suite (40 tests / 4
   guard files unchanged), and the only new observation is the minor classification item above.
2. **`GPX_HOSTILE_CONTROL_CHARS` risk branch is acceptable** as reported: AC-F02-7 allows "data or
   rejected", the message is bounded and payload-free, and the well-formed control-char probe still
   parses as data — so the fixture's rejection does not hide a broader "control chars ⇒ reject" rule.
   No AC change needed.
3. **Ratified items unchanged** from PASS 1 / DR-78: FIT `cadence` `null` (`B-06-05`); split/lap and
   sentinel defaults (1 km interpolation, sub-meter remainder dropped, unusable laps → auto-splits,
   `0xFF`-style sentinels = "not reported").
4. **Caps**: Vitest acceptance tests **40** (cap 40), `node --test` **4** guard files / 5 suites /
   19 assertions (cap 6 files). No mutation testing, no cross-timezone matrix, no fresh clone, no
   per-feature full regression (DR-76 items 4-5).
5. **Commit**: still unauthorised while F02 is unaccepted (`B-06-06`); QA made no git operation.

## Verdict

**PASS WITH NOTES** — 0 blocker / 0 major / 1 minor.

All three rework items are fixed and independently reproduced: R-01 (well-formedness gate via
`XMLValidator`, bounded payload-free `corrupt`, 810-truncation sweep with zero silent imports),
R-02 (DOCTYPE/ENTITY → `corrupt` before the root sniff, one declaration definition, no input left
reaching `unsupported-format`), R-03 (TCX `Extensions` → `<child>` → `hr`/`cad`, `TCX_NS3_HR` →
`152/152` with every other field unchanged, depth/unknown-name/bounds behaviour intact). The four
previously red acceptance tests now pass **unedited**, the QA caps are unchanged, the rework diff
stays inside the gate's Allowed Files (no new dependency, no new file, no `any`, no public-surface
change beyond the authorised `hasForbiddenDeclaration`), and the full root gauntlet is green
(install, lint, **8** typecheck `Done`, `82 / 2251` tests under both `NODE_ENV` halves,
`format:check`, build at the DR-77 baseline). The one new minor (truncation classification for a
partial root name) is fail-closed, message-only, and recommended for backlog rather than rework.

---

# PASS 1 — first verify (superseded, retained for history)

## The 4 failing tests — classified

| # | Failing test | Symptom | Classification |
|---|---|---|---|
| 1 | `f02-corrupt-and-errors` — "AC-F02-5: malformed XML is corrupt for both GPX and TCX" | `expected the parser to throw` — no throw | **production defect D-06-F02-1** (major) |
| 2 | `f02-corrupt-and-errors` — "AC-F02-5/REQ-F02-4: `<!DOCTYPE`/`<!ENTITY` refused case-insensitively" | `expected code corrupt, received "unsupported-format"` | **production defect D-06-F02-2** (minor) |
| 3 | `f02-corrupt-and-errors` — "REQ-F02-8/REQ-F02-9: only ImportError escapes…" | `gpx fixture "gpx-malformed": expected a throw` | **same root cause as D-06-F02-1** |
| 4 | `f02-tcx` — "REQ-F02-5: ns3:hr and Cadence local names…" | `expected null to be 152` (`avgHr`/`maxHr`) | **production defect D-06-F02-3** (major) |

Measured then (raw fixture probes):

```
GPX_MALFORMED  -> returned {distanceM: 56, movingTimeS: 30, avgHr: 140, splitSource:'auto-1km'}
TCX_MALFORMED  -> returned {distanceM: 1100, movingTimeS: 330, splitSource:'laps'}
GPX_DOCTYPE    -> threw code=unsupported-format "This file type is not supported…"
GPX_ENTITY_BOMB-> threw code=unsupported-format
TCX_ENTITY     -> threw code=unsupported-format
TCX_NS3_HR     -> returned {avgHr: null, maxHr: null, cadence: 176}
doctype-inside-root -> code=corrupt (guard itself works)
```

Defects raised (all **closed** in PASS 2):

| Id | Severity | Spec ref | Expected vs actual |
|---|---|---|---|
| D-06-F02-1 | major | AC-F02-5, REQ-F02-4/8 | malformed/truncated XML must be `corrupt`; it was half-parsed into a complete-looking activity |
| D-06-F02-2 | minor | AC-F02-5, REQ-F02-4 | DOCTYPE/ENTITY must be `corrupt`; it was `unsupported-format` (root sniff read `!DOCTYPE`) |
| D-06-F02-3 | major | REQ-F02-5 (`ns3:hr`), AC-F02-2 | TCX `Extensions/TPX/hr` must yield `avgHr 152, maxHr 152`; it was `null/null` |

Pass 1 verdict: **FAIL** (0/2/1), rework loop 1. Pass 1 also recorded the QA-side diagnostic
assertion in `f02-corrupt-and-errors.acceptance.test.ts` (additive only, nothing loosened) that the
gate accepted, and the two ratified notes (FIT cadence `null`; split/lap/sentinel defaults).

## QA-side changes (QA-owned files only, nothing weakened)

| Id | File | Change | Why |
|---|---|---|---|
| Diagnostic (pass 1, accepted by the gate) | `f02-corrupt-and-errors.acceptance.test.ts` | added `expect(error, \`${fixtureLabel(fixture)}: malformed XML must be refused\`).toBeDefined()` before the typed-code assertion | let the rework developer (and this pass) see which malformed fixture fails; assertion added, none removed or loosened |
| Pass 2 | — | **no change** | the 4 red tests had to flip PASS unedited; all 40 tests / 4 guard files are byte-unchanged (hashes in the scratchpad) |

No production, config, PM or fixture file was edited by QA; no tolerance, bound or guardrail lowered.
