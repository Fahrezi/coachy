/**
 * F02 — Host-timezone independence sweep (AC-F02-7).
 *
 * `toLocalDate` must compute the calendar date of an instant in the *given*
 * IANA zone and never fall back to the host `TZ`. This guard re-runs the QA F02
 * acceptance suite in child processes whose `TZ` is set to four different
 * zones (including the UTC+14 and UTC-10 extremes) and requires every run to be
 * green with the same test count.
 *
 * First it proves the `TZ` override actually reaches the child runtime (the
 * offsets of the probe processes must differ), so the sweep cannot silently be
 * a no-op.
 *
 * Deterministic, no network. Run: node --test tests/phase-02/f02-*\/*.test.mjs
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import process from 'node:process';
import { describe, it } from 'node:test';

const REPO_ROOT = join(import.meta.dirname, '..', '..', '..');
const QA_CONFIG = 'tests/phase-02/vitest.config.ts';
const SUITE = 'f02-units-and-date-helpers';

const ZONES = ['UTC', 'America/Adak', 'Pacific/Kiritimati', 'Asia/Jakarta'];

/** Run a command with an explicit host `TZ` and return status plus output. */
function runWithZone(command, args, zone) {
  const result = spawnSync(command, args, {
    cwd: REPO_ROOT,
    encoding: 'utf8',
    timeout: 180_000,
    env: { ...process.env, TZ: zone },
  });
  return {
    status: result.status,
    output: `${result.stdout ?? ''}${result.stderr ?? ''}`,
  };
}

describe('AC-F02-7 — the TZ override reaches the child runtime', () => {
  it('the probe processes report the four expected 2026 UTC offsets', () => {
    const offsets = ZONES.map((zone) => {
      const probe = runWithZone(
        process.execPath,
        [
          '-e',
          "process.stdout.write(String(new Date('2026-12-06T12:00:00Z').getTimezoneOffset()))",
        ],
        zone,
      );
      assert.equal(probe.status, 0, `TZ=${zone} probe failed: ${probe.output}`);
      return Number(probe.output.trim());
    });

    // UTC 0, America/Adak (UTC-10 in December) 600, Pacific/Kiritimati (UTC+14) -840,
    // Asia/Jakarta (UTC+7) -420.
    assert.deepStrictEqual(offsets, [0, 600, -840, -420]);
    assert.ok(new Set(offsets).size === ZONES.length, 'every TZ must give a distinct offset');
  });
});

describe('AC-F02-7 — the F02 acceptance suite is green in every host TZ', () => {
  let cachedRuns = null;

  function runs() {
    if (cachedRuns === null) {
      cachedRuns = ZONES.map((zone) => ({
        zone,
        ...runWithZone('pnpm', ['exec', 'vitest', 'run', '--config', QA_CONFIG, SUITE], zone),
      }));
    }
    return cachedRuns;
  }

  it('every host TZ run exits 0 with no failing test', () => {
    for (const run of runs()) {
      assert.equal(run.status, 0, `TZ=${run.zone} failed:\n${run.output}`);
      assert.equal(
        /failed/.test(run.output),
        false,
        `TZ=${run.zone} reported a failure:\n${run.output}`,
      );
    }
  });

  it('every host TZ run executes the same non-zero number of tests', () => {
    const counts = runs().map((run) => {
      const match = /Tests\s+(\d+) passed/.exec(run.output);
      assert.ok(match !== null, `TZ=${run.zone} printed no test count:\n${run.output}`);
      return Number(match[1]);
    });

    assert.ok(
      counts.every((count) => count > 0),
      `test counts: ${counts.join(', ')}`,
    );
    assert.equal(new Set(counts).size, 1, `test counts differ per TZ: ${counts.join(', ')}`);
  });
});
