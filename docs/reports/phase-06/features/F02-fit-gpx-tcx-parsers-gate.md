# F02 Gate

- **Result: ACCEPT — round 2, rework loop 1/3 (2026-12-22, `DR-79`)**. Round 1 (SEND BACK, `DR-78`) is kept
  below as history; the ACCEPT record with the evidence, the defect closures, the new minor and the commit
  authorization is the **§"Round 2"** section at the end of this file.
- Next: **F03** — worker boundary + upload/preview/save UI.

## Round 1 (superseded — SEND BACK, DR-78)

- Result: **SEND BACK** (recorded as **DR-78**)
- Rework loop: **1/3** — this is the phase's **only budgeted rework** (execution rules §2 "one QA verify
  pass; one rework max per feature inside the budget" / DR-76 item 4). A second failed verify does **not**
  consume loop 2: PM marks `state.md` blocked and escalates to the owner.
- Evidence checked: `F02-fit-gpx-tcx-parsers-dev-report.md` (files changed = card's allowed files only;
  assumptions/known gaps; `pnpm install --frozen-lockfile` 0, `pnpm lint` 0, `pnpm typecheck` **8** `Done`,
  `env -u NODE_ENV pnpm test` and `NODE_ENV=production pnpm test` **82 files / 2237 tests**,
  `pnpm build` 0 at the DR-77 baseline, colocated parse suites 103/103) and
  `F02-fit-gpx-tcx-parsers-test-report.md` (verdict **FAIL**, 0 blocker / **2 major** / **1 minor**,
  AC-F02-1/3/4/6/7/8/9/10/11 PASS, AC-F02-2 and AC-F02-5 FAIL; 4 deterministic red tests in
  `tests/phase-06/f02-parse/**`, 40 Vitest tests, 4 guard files / 19 assertions, 5 identical runs).
- Open defects: **D-06-F02-1** (major, R-01), **D-06-F02-3** (major, R-03), **D-06-F02-2** (minor, R-02)
  — **all three are fixed in this rework**; none is waived, none is backlogged.
- Not defects: QA's added diagnostic assertion in `f02-corrupt-and-errors.acceptance.test.ts`
  (additive, nothing removed or loosened, the test stays red and now names the fixture) — **accepted**;
  the two QA notes are **ratified** below.
- Next: developer applies **R-01, R-02, R-03**; QA re-verifies with the **same 40 tests, unedited**.

## Why SEND BACK

Evidence rule (`AGENTS.md` "Evidence only"). QA's FAIL is accurate and the red tests are deterministic
(5/5 runs), so the feature cannot be accepted:

1. **Corrupt/truncated XML imports as a complete activity** (D-06-F02-1). `readXmlDocument`
   (`gpx.ts:141-171`) checks DOCTYPE/ENTITY, `decodeText` and the root name, then runs `XMLParser`
   **without any well-formedness check** (`fast-xml-parser` parses leniently), so a cut-off upload
   produces numbers with no error: GPX `distanceM 56, movingTimeS 30`; TCX `distanceM 1100,
   movingTimeS 330, splitSource 'laps'`. This is the worst class the card names — silently `wrong` data,
   not a refused import.
2. **TCX `ns3:hr` is dropped** (D-06-F02-3). `trackPointOf` (`tcx.ts:174-187`) reads
   `HeartRateBpm/Value` and a point-level `hr` but never descends into `Extensions` → `TPX` → `hr`, so a
   standard Garmin file (HR only in the ActivityExtension) imports with `avgHr/maxHr: null`
   (measured: `null/null`, cadence `176` fine). REQ-F02-5 names `ns3:hr` explicitly.
3. **DOCTYPE/ENTITY report the wrong code** (D-06-F02-2). `detectFormat` (`index.ts:45-78`) sniffs the
   root name, and `xmlRootName` (`gpx.ts:92-131`) returns `!DOCTYPE` as the root, so
   `readXmlDocument`'s refusal is never reached and the user sees `unsupported-format`
   ("This file type is not supported") instead of `corrupt`. Fail-closed and payload-free (no entity is
   expanded — verified), so it is a code/classification defect, not a safety hole.

No acceptance criterion, tolerance, threshold or guardrail is changed or lowered by this gate; the four
red tests stay exactly as QA wrote them and are the rework target.

## Rework instructions

Dev report must gain a `## Rework 1` section with per-requirement before → after behaviour and the
commands run. **Caps unchanged**: no `tests/**`, no fixtures, no `apps/web/package.json`, no root file,
no new dependency (DR-74 stands), no `any`, ≤ 40 QA Vitest tests / ≤ 6 guard files.

### R-01 — D-06-F02-1 (major): malformed / truncated XML must fail closed with `corrupt`

- **Allowed files:** `apps/web/src/import/parse/gpx.ts`, `apps/web/src/import/parse/gpx.test.ts`,
  `apps/web/src/import/parse/tcx.test.ts` (a `tcx.ts` edit is allowed **only** if a shared-reader change
  requires it), and the F02 dev report. Nothing else — in particular **not** `tests/**`.
- **Required behaviour:** `readXmlDocument` must prove **well-formedness** of the whole decoded document
  and convert every violation to `ImportError('corrupt')`. Use the `XMLValidator` export of the
  **already-installed** `fast-xml-parser` (no new dependency, no hand-written tag matcher); order is
  `decodeText` → forbidden-declaration refusal (unchanged) → `XMLValidator` → root-name check → `XMLParser`
  → `asNode`. Reject a validator result that is an error object; never tolerate it.
- **Exact cases that must now throw `corrupt` (and return no numbers):** `GPX_MALFORMED` (unterminated
  `<trkpt`/`<trkseg>`/`<gpx>`); `TCX_MALFORMED` (mismatched closing tag); the 2-point GPX with no closing
  tags; an unterminated start tag (`<gpx`); an extra stray `</gpx>`; a truncated `<?xml` declaration.
  Today all of these return a `ParsedActivity` — that is the defect.
- **Must not change:** DOCTYPE/ENTITY refusal stays case-insensitive and pre-parse; `processEntities:false`
  + `htmlEntities:false` (no entity expansion, incl. the five predefined ones); `removeNSPrefix:true`;
  the single pinned `XMLParser` config object and `isArray` name list; namespace-prefix stripping;
  `no-records` for a **well-formed** root with no records (`<gpx><trk><trkseg/></trk></gpx>`,
  `<gpx/>`); `unsupported-format` for a well-formed wrong root; determinism (same bytes → deep-equal);
  `TZ`/`NODE_ENV` independence.
- **Message rule (REQ-F02-9):** the thrown `ImportError` carries the **plain bounded `corrupt` message** —
  the validator's own error text/line/column and any file content must **never** be echoed into it.
- **Risk to check and report, not paper over:** AC-F02-7 allows hostile text to be "data or rejected", so a
  document carrying `\u0000`/`\u001f` may now legitimately become `corrupt` — acceptable **only** with a
  bounded, payload-free message. If the validator rejects a fixture that a current green test asserts
  parses, that fixture is not well-formed: **do not weaken the validator** — stop and report it.
- **Evidence to report:** the four red tests' fixtures' measured before → after (`GPX_MALFORMED`,
  `TCX_MALFORMED`, cut GPX), plus `pnpm vitest run --config tests/phase-06/vitest.config.ts f02-parse`
  and `node --test tests/phase-06/f02-parse/*.test.mjs`.

### R-02 — D-06-F02-2 (minor): a `<!DOCTYPE`/`<!ENTITY` document is `corrupt`, never `unsupported-format`

- **Allowed files:** `apps/web/src/import/parse/index.ts`, `apps/web/src/import/parse/index.test.ts`,
  `apps/web/src/import/parse/gpx.ts` + `gpx.test.ts` (to export the **one** existing declaration check so
  `index.ts` imports it instead of re-declaring the regex), and the dev report.
- **Required behaviour:** in `detectFormat`, after the extension gate (`extension === null` →
  `unsupported-format`) and the empty-bytes gate (→ `no-records`), and **before** any root-name sniffing,
  for the XML extensions (`gpx`, `tcx`): if the sniffed head matches the shared forbidden-declaration
  pattern (`/<!\s*(?:DOCTYPE|ENTITY)/i`, case-insensitive, whitespace-tolerant) → throw
  `ImportError('corrupt')`.
- **Exact expectations:** `GPX_DOCTYPE`, `GPX_ENTITY_BOMB`, `TCX_ENTITY` → `corrupt` (today
  `unsupported-format`); a DOCTYPE **inside** the root stays `corrupt` (already correct, keep the
  `readXmlDocument` guard); a DOCTYPE beyond the 4096-byte sniff window still ends up `corrupt` via the
  parser — together the two guards must leave **no** DOCTYPE/ENTITY input reaching `unsupported-format`.
- **Must not change:** extension is still decided first (`run.txt` + DOCTYPE → `unsupported-format`; empty
  file + unknown/missing extension → `unsupported-format`; empty `.gpx`/`.tcx`/`.fit` → `no-records`);
  `.fit` detection and magic-byte rules; extension/content mismatch for well-formed XML
  (`run.gpx` with `<TrainingCenterDatabase/>` → `unsupported-format`); BOM, `<?xml` prolog, comment and
  processing-instruction skipping; the declaration-without-root-in-window fallback; the 10 MiB gate stays
  **before** detection; message bounded and payload-free; **one** declaration definition (no duplicate
  regex), no `any`.

### R-03 — D-06-F02-3 (major): TCX `Extensions` heart rate (`ns3:hr`) is read

- **Allowed files:** `apps/web/src/import/parse/tcx.ts`, `apps/web/src/import/parse/tcx.test.ts`, and the
  dev report.
- **Required behaviour:** `trackPointOf` HR resolution order becomes
  (1) `HeartRateBpm/Value` (unchanged) → (2) point-level `hr` scalar (unchanged) →
  (3) the Garmin ActivityExtension: each `Extensions` entry (it is in `ARRAY_ELEMENTS`) → its child
  element(s) → a scalar whose **local name is `hr`** (after `removeNSPrefix`, `ns3:hr` is `hr`). First
  finite value in document order wins. `TCX_NS3_HR` must yield **`avgHr 152`, `maxHr 152`** (today
  `null/null`), with distance, moving time, cadence `176`, elevation and laps unchanged.
- **Same path for cadence (REQ-F02-5 names `gpxtpx:cad`):** when `Cadence` is absent at a point, read a
  point-level `cad` local name and the same `Extensions/<child>/cad` depth. This must **not** change any
  currently green assertion (lap/point `Cadence` `176` stays), and bike cadence is still **never** doubled
  (DR-75 item 8). If this half conflicts with a green assertion, **stop and report** instead of bending it.
- **Must not:** descend deeper than that shape, read `hr`/`cad` from arbitrary nested elements, guess from
  unknown element names (REQ-F02-5 "anything else is ignored, never guessed"), change
  `ParsedActivity`/`parsedActivitySchema`, add an export, or relax the HR `25..250` / cadence `0..300`
  bounds (an out-of-range extension value is still `corrupt`). Missing `Extensions` → still `null`.

## Process, caps, commit

- **Caps kept:** card cap ≤ 40 Vitest acceptance tests and ≤ 6 `node --test` guard files; QA is already at
  40 / 4, so the verify pass **adds no tests** — the 4 red tests must flip **PASS unedited** and the 40
  stay at 40. Guards re-run (4 files / 19 assertions, zero `not ok`). No mutation testing, no
  cross-timezone matrix, no fresh clone, no full root gauntlet per feature (DR-76 items 4-5).
- **No commit is authorized**: the gate is SEND BACK, so `git add -A` is never used and no F02 commit may
  be made now (`B-06-06`). Commit is authorized only at ACCEPT, with explicit paths.
- QA re-verifies and re-issues the verdict; PM gates again (ACCEPT or blocked + owner escalation).

## Ratifications asked by QA (card clarifications/defaults — no AC change, no rework)

1. **FIT `cadence` is `null` (QA note 1; dev Known Gap 1).** REQ-F02-3 allows only `avg_running_cadence`,
   and `fit-file-parser@3.1.3` drops session field 146, so the field is never present → `null` is the
   literal contract, not a lowered assertion. **Ratified:** AC-F02-2's FIT cadence expectation is `null`;
   `FIT_BIKE_CADENCE` still proves "no bike doubling". A real value needs its own card (raw session-field
   decode or a DR-75 mapping change) — recorded as `B-06-05`; **not** part of this rework.
2. **Split/lap defaults (QA note 2; dev assumptions 3-6).** Ratified as the recorded contract, pinned as
   measured, never as a permanent guarantee: 1 km boundary interpolation → each whole split exactly
   1000 m with a partial final split only when it rounds to ≥ 1 m (sub-meter remainder dropped); unusable
   laps (0/`>500`, missing/zero/negative distance, bad duration) fall back to auto-splits, not `corrupt`;
   zero/negative/`0xFF`-style sentinels in an optional measurement mean "not reported" → `null`, while a
   positive out-of-bounds value is `corrupt`.

## Backlog

`B-06-05` (FIT cadence unreachable → future card), `B-06-06` (F02 uncommitted — commit authorized only at
ACCEPT). `B-06-03` (stale phase-02 F01 manifest pin) and `B-06-04` (F01 commit) stand unchanged, both due
before the Phase 06 gate.

---

# Round 2 — rework 1 re-verify (2026-12-22, **ACCEPT** — `DR-79`)

- **Result: ACCEPT.** Rework loop **1/3** — the loop is **spent and closed**, not blocked (no owner
  escalation; the round-1 budget rule was not triggered because the verify passed).
- Evidence checked: `F02-fit-gpx-tcx-parsers-dev-report.md` (incl. `## Rework 1`) and
  `F02-fit-gpx-tcx-parsers-test-report.md` **PASS 2** (the verdict of record; PASS 1 retained as history).
- QA verdict: **PASS WITH NOTES** — **0 blocker / 0 major / 1 minor `D-06-F02-4`**; **AC-F02-1 … AC-F02-11
  all PASS**; the four previously red tests flipped PASS **unedited** (QA hash-pinned the 13 QA files at
  pass start; their mtimes predate the rework edits; suite count still 40 / 4 guard files).
- Caps held (`DR-76` items 4-5): **40** Vitest acceptance tests (cap 40 — no test added) + **4** guard files
  / 5 suites / 19 assertions (cap 6); no mutation testing, no cross-timezone matrix, no per-feature clone,
  no full root regression.
- Rework audit (QA, independent of the dev report): touched files = this gate's Allowed Files only
  (3 production modules + 3 colocated tests + dev report); **no** new file, **no** new dependency
  (`pnpm install --frozen-lockfile` 0, manifests untouched), **no** `any`, no public-surface change beyond
  the authorised `hasForbiddenDeclaration`; reader order `decode → declaration → XMLValidator → root →
  parser → asNode`; DOCTYPE refused in `detectFormat` **before** the root sniff with **one** declaration
  definition; the validator is bounded (accepts only the literal `true`, its error text dropped).
- Defect closures (measured, before → after):
  - **`D-06-F02-1` (major) CLOSED** — `GPX_MALFORMED` `distanceM 56 / movingTimeS 30 / laps 1` →
    `ImportError('corrupt')`, plain 71-char message, **nothing returned**; `TCX_MALFORMED`
    `distanceM 1100 / splitSource 'laps'` → `corrupt`; **810-truncation sweep → zero silent imports**.
  - **`D-06-F02-3` (major) CLOSED** — `TCX_NS3_HR` `avgHr null / maxHr null` → **`avgHr 152`, `maxHr 152`**
    with cadence 176, distance 1200, moving 360, elevation 6 and laps unchanged.
  - **`D-06-F02-2` (minor) CLOSED** — `GPX_DOCTYPE` / `GPX_ENTITY_BOMB` / `TCX_ENTITY`
    `unsupported-format` → `corrupt`; no entity text in the message (`lollol` absent); the extension gate,
    empty-file `no-records` and mismatch behaviour unchanged.
- New minor **`D-06-F02-4`** — a 1-4-byte cut, or a cut leaving a **partial root element name**, is
  classified `unsupported-format` instead of `corrupt` because `detectFormat` runs before the reader.
  **Ruled: BACKLOG → `B-06-07`, not a rework.** Facts: fail-closed (throws), bounded, payload-free,
  **no numbers imported** (810-cut sweep), `<?xml`-prefixed and longer prolog cuts **are** `corrupt`, the
  reader is `corrupt` for all of them, and AC-F02-5's named cases all pass. Message classification only, and
  the spec does not state a code for a partial root name — **no AC change and nothing pinned as a
  permanent guarantee**.
- Round-1 ratifications stand unchanged (FIT `cadence` `null` → `B-06-05`; split/lap/sentinel defaults).
  QA notes 1-5 ruled: rework budget respected, `GPX_HOSTILE_CONTROL_CHARS` rejection branch acceptable
  (AC-F02-7 allows "data **or** rejected"; a well-formed control-char copy still parses as data), ratified
  items unchanged, caps as reported, commit pending.
- Commands (QA-reproduced, independently): `vitest run --config tests/phase-06/vitest.config.ts f02-parse`
  **8 files / 40 tests** ×2; `node --test tests/phase-06/f02-parse/*.test.mjs` **19/19** ×2 with **zero
  `not ok`**; `pnpm install --frozen-lockfile` 0; `pnpm lint` 0; `pnpm typecheck` **8** `Done`;
  `env -u NODE_ENV pnpm test` **82 files / 2251 tests**; `NODE_ENV=production pnpm test` **82 / 2251**;
  `pnpm format:check` 0; `pnpm build` 0 = **DR-77 baseline** (identical CSS/JS content hashes — no page
  imports the parse modules yet, so **no baseline re-pin at F02**); root count `2237 → 2251` = exactly the
  14 colocated tests the rework added.
- No acceptance criterion, tolerance, threshold, guardrail or test changed or lowered at this gate; the
  developer edited no `tests/**` file and QA edited no production file.
- **Next: F03** (worker boundary + upload/preview/save UI) — F02 is uncommitted, so the commit decision is
  made here: **authorized** with explicit paths (`B-06-08`), never `git add -A`.
- No `OWNER_APPROVED.md`, nothing merged, no tag, no deploy or secret command; PM made no code, test,
  config or git change.
