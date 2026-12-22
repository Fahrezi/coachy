/**
 * F02 guard — the QA fixture generator itself.
 *
 * Contract under test (AGENTS "test data synthetic only", DR-76 item 1 "synthetic fixtures with a
 * deterministic committed generator"):
 * - `tests/fixtures/phase-06/activity-files.ts` is deterministic: no clock read, no `Math.random`,
 *   no network, no file I/O — so the FIT/GPX/TCX bytes can never drift between runs or machines.
 * - The fixtures carry no real health data, no email address and no endpoint: the only URLs allowed
 *   are the XML namespace identifiers the GPX/TCX formats require.
 * - The fixture set the suites depend on is really present, so a deleted fixture fails here instead
 *   of silently shrinking an acceptance matrix.
 *
 * Run: node --test tests/phase-06/f02-parse/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import { REPO_ROOT, readText } from '../../f01/lib.mjs';

const FIXTURE_MODULE = join(REPO_ROOT, 'tests', 'fixtures', 'phase-06', 'activity-files.ts');

/** XML namespace identifiers the formats themselves require (nothing else may be a URL). */
const ALLOWED_URL_PREFIXES = [
  'http://www.topografix.com/GPX/1/1',
  'http://www.garmin.com/xmlschemas/',
];

/** Determinism markers: the seeded PRNG and its fixed seed. */
const REQUIRED_TOKENS = ['mulberry32', 'FUZZ_SEED', 'new TextEncoder()'];

/** Fixture ids the acceptance suites address by name. */
const REQUIRED_FIXTURE_IDS = [
  'fit-main',
  'fit-no-moving-time',
  'fit-elapsed-only',
  'fit-bike-cadence',
  'fit-session-only',
  'fit-file-id-only',
  'fit-zero-distance',
  'fit-bad-crc',
  'fit-truncated',
  'fit-missing-crc',
  'gpx-run',
  'gpx-small-auto-splits',
  'gpx-no-extensions',
  'gpx-hostile-text',
  'gpx-malformed',
  'gpx-doctype',
  'gpx-entity-bomb',
  'tcx-main',
  'tcx-ns3-hr',
  'tcx-lap-without-distance',
  'tcx-zero-distance-lap',
  'tcx-lap-cap',
  'tcx-laps-over-cap',
  'tcx-malformed',
  'tcx-entity',
  'tcx-distance-at-cap',
  'tcx-distance-over-cap',
  'tcx-hr-over-cap',
  'tcx-hr-at-cap',
  'tcx-cadence-over-cap',
  'tcx-elevation-over-cap',
  'tcx-elevation-at-cap',
  'tcx-distance-nan',
  'tcx-distance-infinity',
];

function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');
}

describe('F02 fixtures — deterministic and synthetic', () => {
  it('exists as the committed, deterministic generator', () => {
    assert.equal(
      existsSync(FIXTURE_MODULE),
      true,
      'missing tests/fixtures/phase-06/activity-files.ts',
    );

    const source = stripComments(readText(FIXTURE_MODULE));

    for (const token of REQUIRED_TOKENS) {
      assert.equal(
        source.includes(token),
        true,
        `the fixture generator must keep "${token}" so fixtures stay deterministic`,
      );
    }
  });

  it('reads no clock, no randomness, no network and no file', () => {
    const source = stripComments(readText(FIXTURE_MODULE));

    for (const [token, reason] of [
      ['Math.random(', 'fixtures must be seeded, never random'],
      ['Date.now(', 'fixtures must not depend on the current time'],
      ['performance.now(', 'fixtures must not depend on the current time'],
      ['fetch(', 'fixtures must not touch the network'],
      ['XMLHttpRequest', 'fixtures must not touch the network'],
      ['console.', 'no logging in a fixture generator'],
      ['require(', 'ESM only'],
    ]) {
      assert.equal(
        source.includes(token),
        false,
        `the fixture generator must not contain "${token}": ${reason}`,
      );
    }

    // `new Date()` with no argument would be a clock read; `new Date(ms)` is fine.
    assert.doesNotMatch(
      source,
      /new\s+Date\s*\(\s*\)/,
      'the fixture generator must not read the clock',
    );

    // No file I/O: fixtures are built in memory, nothing is read from disk.
    for (const token of ['node:fs', 'readFileSync', 'readFile(', 'writeFileSync']) {
      assert.equal(
        source.includes(token),
        false,
        `the fixture generator must not do file I/O (${token})`,
      );
    }
  });

  it('carries no real health data, no email address and no endpoint', () => {
    const source = stripComments(readText(FIXTURE_MODULE));

    assert.doesNotMatch(
      source,
      /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/u,
      'the fixtures must not carry an email address',
    );

    const urls = source.match(/https?:\/\/[^\s'"`<>)]+/gu) ?? [];
    assert.notEqual(
      urls.length,
      0,
      'the GPX/TCX fixtures are expected to carry their XML namespace',
    );

    for (const url of urls) {
      assert.equal(
        ALLOWED_URL_PREFIXES.some((prefix) => url.startsWith(prefix)),
        true,
        `the fixtures must not reference an endpoint: "${url}" is not an XML namespace`,
      );
    }

    // Strava is out of Phase 6 scope, so no fixture may encode it.
    assert.doesNotMatch(source, /strava/iu, 'no fixture may carry Strava data (phase scope out)');
  });

  it('still contains every fixture the acceptance suites address', () => {
    const source = stripComments(readText(FIXTURE_MODULE));

    for (const id of REQUIRED_FIXTURE_IDS) {
      assert.equal(
        source.includes(`'${id}'`),
        true,
        `the fixture generator must still provide the fixture id "${id}"`,
      );
    }
  });
});
