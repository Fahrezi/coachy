/**
 * F06 QA acceptance — AC-F06-7 environment matrix.
 *
 * `volume.ts` (which imports nothing) is compiled once with the repo's
 * TypeScript (CommonJS, out of tree) and evaluated in eight child processes —
 * 4 × `NODE_ENV` (unset/development/test/production) × 2 × `TZ` (`UTC`,
 * `Australia/Sydney`, the two values the card names). The owner scenario, the
 * +10 % rule bite, the boundaries, the share edge and the failure messages
 * must be byte-identical in all eight, and the child echoes the timezone and
 * NODE_ENV it actually saw so the matrix cannot go vacuous.
 *
 * Deterministic: no network, no clock, synthetic §4.1 / Appendix A values.
 * Run: node --test tests/phase-03/f06-volume-readiness/*.test.mjs
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import nodeProcess from 'node:process';
import { after, before, describe, it } from 'node:test';

const HERE = import.meta.dirname;
const REPO_ROOT = join(HERE, '..', '..', '..');
const TSC = join(REPO_ROOT, 'node_modules', '.bin', 'tsc');
const SRC = join(REPO_ROOT, 'packages', 'fitness', 'src');

const NODE_ENVS = [null, 'development', 'test', 'production'];
const TIME_ZONES = ['UTC', 'Australia/Sydney'];

/**
 * `Intl.DateTimeFormat().resolvedOptions().timeZone` reports the ICU/tzdata
 * canonical id, which may be an alias of the requested zone. Accepting the
 * canonical alias still proves `TZ` reached the child.
 */
const TIME_ZONE_ALIASES = {
  UTC: ['UTC', 'Etc/UTC'],
  'Australia/Sydney': ['Australia/Sydney'],
};

function childScript(volumePath) {
  return `
const { volumeReadiness } = require(${JSON.stringify(volumePath)});

const ownerProfile = { avgWeeklyKm4w: 20, longestRecentRunKm: 12 };
const ownerConstraints = {
  maxWeeklyIncreasePct: 10,
  allowLongRunShareAbove: 0.6,
  maxLongRunKm: 30,
  peakWeeklyKm: 44,
  peakLongRunKm: 30,
  longRunStepKm: 1,
};

const owner30 = volumeReadiness(ownerProfile, ownerConstraints, 30);
const owner8 = volumeReadiness(ownerProfile, ownerConstraints, 8);
const owner18 = volumeReadiness(ownerProfile, ownerConstraints, 18);
const owner0 = volumeReadiness(ownerProfile, ownerConstraints, 0);
const unflagged8 = volumeReadiness(
  ownerProfile,
  { ...ownerConstraints, allowLongRunShareAbove: 0.7 },
  8,
);
const comfortable = volumeReadiness(
  { avgWeeklyKm4w: 60, longestRecentRunKm: 25 },
  { ...ownerConstraints, peakWeeklyKm: 50 },
  10,
);
const exactShare = volumeReadiness(
  { avgWeeklyKm4w: 50, longestRecentRunKm: 30 },
  { ...ownerConstraints, peakWeeklyKm: 50 },
  0,
);
const flagged601 = volumeReadiness(
  { avgWeeklyKm4w: 1000, longestRecentRunKm: 601 },
  { ...ownerConstraints, peakWeeklyKm: 1000, peakLongRunKm: 601, maxLongRunKm: 1000 },
  60,
);
const fractionalStep = volumeReadiness(
  { avgWeeklyKm4w: 44, longestRecentRunKm: 12 },
  { ...ownerConstraints, peakWeeklyKm: 44, longRunStepKm: 0.5 },
  36,
);
const largeStep = volumeReadiness(
  { avgWeeklyKm4w: 44, longestRecentRunKm: 12 },
  { ...ownerConstraints, peakWeeklyKm: 44, longRunStepKm: 5 },
  4,
);

const errors = [];
for (const call of [
  () => volumeReadiness(ownerProfile, { ...ownerConstraints, peakWeeklyKm: 0 }, 30),
  () => volumeReadiness(ownerProfile, { ...ownerConstraints, peakLongRunKm: 45 }, 30),
  () => volumeReadiness(ownerProfile, { ...ownerConstraints, maxWeeklyIncreasePct: 0 }, 30),
  () => volumeReadiness(ownerProfile, { ...ownerConstraints, longRunStepKm: 0 }, 30),
  () => volumeReadiness({ ...ownerProfile, avgWeeklyKm4w: 0 }, ownerConstraints, 30),
  () => volumeReadiness(ownerProfile, ownerConstraints, -1),
  () => volumeReadiness(ownerProfile, ownerConstraints, 1.5),
  () => volumeReadiness(ownerProfile, ownerConstraints, Number.NaN),
]) {
  try {
    call();
    errors.push('no throw');
  } catch (error) {
    errors.push(error.name + ':' + error.message);
  }
}

const payload = {
  owner30,
  owner8,
  owner18,
  owner0,
  unflagged8,
  comfortable,
  exactShare,
  flagged601,
  fractionalStep,
  largeStep,
  errors,
  timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  nodeEnv: typeof process.env.NODE_ENV === 'string' ? process.env.NODE_ENV : null,
};
process.stdout.write(JSON.stringify(payload));
`;
}

describe('AC-F06-7 — volumeReadiness is identical under NODE_ENV × TZ', () => {
  let outDir = '';

  before(() => {
    assert.ok(existsSync(TSC), `expected ${TSC}`);
    outDir = mkdtempSync(join(tmpdir(), 'f06-fitness-env-'));

    const result = spawnSync(
      TSC,
      [
        '--outDir',
        outDir,
        '--rootDir',
        SRC,
        '--module',
        'commonjs',
        '--moduleResolution',
        'node10',
        '--target',
        'ES2022',
        '--skipLibCheck',
        '--pretty',
        'false',
        join(SRC, 'volume.ts'),
      ],
      { encoding: 'utf8', cwd: REPO_ROOT },
    );

    assert.equal(
      result.status,
      0,
      `tsc failed to compile the package for the matrix: ${result.stdout}${result.stderr}`,
    );
    assert.ok(existsSync(join(outDir, 'volume.js')), 'expected volume.js');
  });

  after(() => {
    if (outDir !== '') {
      rmSync(outDir, { recursive: true, force: true });
    }
  });

  it('returns byte-identical output in all 8 environment combinations', () => {
    const script = childScript(join(outDir, 'volume.js'));
    const observations = [];

    for (const timeZone of TIME_ZONES) {
      for (const nodeEnv of NODE_ENVS) {
        const env = { ...nodeProcess.env, TZ: timeZone };
        if (nodeEnv === null) {
          delete env.NODE_ENV;
        } else {
          env.NODE_ENV = nodeEnv;
        }

        const child = spawnSync(nodeProcess.execPath, ['-e', script], {
          encoding: 'utf8',
          env,
          cwd: REPO_ROOT,
        });

        assert.equal(child.status, 0, `child failed for ${timeZone}/${nodeEnv}: ${child.stderr}`);
        observations.push({ timeZone, nodeEnv, stdout: child.stdout });
      }
    }

    assert.equal(observations.length, 8);

    for (const observation of observations) {
      const payload = JSON.parse(observation.stdout);
      assert.ok(
        TIME_ZONE_ALIASES[observation.timeZone].includes(payload.timeZone),
        `TZ did not take effect: requested ${observation.timeZone}, child reported ${payload.timeZone}`,
      );
      assert.equal(payload.nodeEnv, observation.nodeEnv, 'NODE_ENV did not take effect');
      observation.stable = JSON.stringify({
        owner30: payload.owner30,
        owner8: payload.owner8,
        owner18: payload.owner18,
        owner0: payload.owner0,
        unflagged8: payload.unflagged8,
        comfortable: payload.comfortable,
        exactShare: payload.exactShare,
        flagged601: payload.flagged601,
        fractionalStep: payload.fractionalStep,
        largeStep: payload.largeStep,
        errors: payload.errors,
      });
      assert.ok(observation.stable.length > 0, 'the child produced no output');
    }

    const [first, ...rest] = observations;
    for (const observation of rest) {
      assert.equal(
        observation.stable,
        first.stable,
        `F06 output differs byte-for-byte at ${observation.timeZone}/${String(observation.nodeEnv)}`,
      );
    }
  });

  it('the environment-independent values are still the card results', () => {
    const script = childScript(join(outDir, 'volume.js'));
    const child = spawnSync(nodeProcess.execPath, ['-e', script], {
      encoding: 'utf8',
      env: { ...nodeProcess.env, TZ: 'Australia/Sydney', NODE_ENV: 'production' },
      cwd: REPO_ROOT,
    });

    assert.equal(child.status, 0, child.stderr);

    const payload = JSON.parse(child.stdout);

    assert.equal(payload.owner30.ready, true);
    assert.equal(payload.owner30.weeksNeededVolume, 9);
    assert.equal(payload.owner30.weeksNeededLongRun, 18);
    assert.equal(payload.owner30.peakLongRunShare, 0.682);
    assert.equal(payload.owner30.longRunShareExceedsLimit, true);
    assert.equal(payload.owner30.longRunRampAllowed, true);

    assert.equal(payload.owner8.ready, false);
    assert.equal(payload.owner8.volumeMissingWeeks, 1);
    assert.equal(payload.owner8.longRunMissingWeeks, 10);
    assert.equal(payload.owner8.missingWeeks, 10);
    assert.equal(payload.owner8.longRunRampAllowed, true);

    assert.equal(payload.owner18.ready, true);
    assert.equal(payload.owner0.missingWeeks, 18);

    assert.equal(payload.unflagged8.longRunRampAllowed, false);
    assert.equal(payload.unflagged8.volumeReady, false);
    assert.equal(payload.unflagged8.volumeMissingWeeks, 1);
    assert.equal(payload.unflagged8.missingWeeks, 10);

    assert.equal(payload.comfortable.ready, true);
    assert.equal(payload.comfortable.weeksNeededLongRun, 5);
    assert.equal(payload.comfortable.peakLongRunShare, 0.6);
    assert.equal(payload.comfortable.longRunShareExceedsLimit, false);

    assert.equal(payload.exactShare.peakLongRunShare, 0.6);
    assert.equal(payload.exactShare.longRunShareExceedsLimit, false);
    assert.equal(payload.flagged601.peakLongRunShare, 0.601);
    assert.equal(payload.flagged601.longRunShareExceedsLimit, true);

    assert.equal(payload.fractionalStep.weeksNeededLongRun, 36);
    assert.equal(payload.fractionalStep.ready, true);
    assert.equal(payload.largeStep.weeksNeededLongRun, 4);
    assert.equal(payload.largeStep.ready, true);

    assert.equal(payload.errors.length, 8);
    for (const error of payload.errors) {
      assert.match(error, /^RangeError:/);
    }
  });
});
