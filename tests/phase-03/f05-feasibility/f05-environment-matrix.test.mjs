/**
 * F05 QA acceptance — AC-F05-7 environment matrix.
 *
 * The F05 module is compiled once with the repo's TypeScript (CommonJS, out of
 * tree) with its three dependencies, then evaluated in eight child processes —
 * 4 × `NODE_ENV` (unset/development/test/production) × 2 × `TZ` (`UTC`,
 * `Europe/Berlin`, the two values the card names). The owner scenario, the
 * exact label boundaries, the negative-gain case, config overrides and the
 * failure messages must be byte-identical in all eight, and the child echoes
 * the timezone and NODE_ENV it actually saw so the matrix cannot go vacuous.
 *
 * Deterministic: no network, no clock, synthetic Appendix A/C values.
 * Run: node --test tests/phase-03/f05-feasibility/*.test.mjs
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
const TIME_ZONES = ['UTC', 'Europe/Berlin'];

/**
 * `Intl.DateTimeFormat().resolvedOptions().timeZone` reports the ICU/tzdata
 * canonical id, which may be an alias of the requested zone. Accepting the
 * canonical alias still proves `TZ` reached the child.
 */
const TIME_ZONE_ALIASES = {
  UTC: ['UTC', 'Etc/UTC'],
  'Europe/Berlin': ['Europe/Berlin'],
};

function childScript(feasibilityPath, configPath) {
  return `
const { feasibility } = require(${JSON.stringify(feasibilityPath)});
const { FITNESS_CONFIG } = require(${JSON.stringify(configPath)});

const ownerCurrent = 29.72477198378049;
const owner = feasibility(ownerCurrent, 42195, 14400, 30);
const goalVdot = feasibility(ownerCurrent, 42195, 14400, 30).goalVdot;
const exactRealistic = feasibility(goalVdot - 1.5, 42195, 14400, 10);
const exactAmbitious = feasibility(goalVdot - 3, 42195, 14400, 10);
const negative = feasibility(ownerCurrent, 5000, 2400, 30);
const zeroGain = feasibility(29.72477198378049, 21097.5, 8542, 30);
const overrideRealistic = feasibility(ownerCurrent, 42195, 14400, 30, {
  ...FITNESS_CONFIG,
  realisticMaxRate: 0.3,
  ambitiousMaxRate: 0.3,
});
const overrideUnlikely = feasibility(ownerCurrent, 42195, 14400, 30, {
  ...FITNESS_CONFIG,
  ambitiousMaxRate: 0.2,
});
const overrideRates = feasibility(ownerCurrent, 42195, 14400, 30, {
  ...FITNESS_CONFIG,
  bGoalRates: [0.1, 0.2],
});

const errors = [];
for (const call of [
  () => feasibility(ownerCurrent, 42195, 14400, 0),
  () => feasibility(ownerCurrent, 42195, 14400, -1),
  () => feasibility(ownerCurrent, 42195, 14400, 1.5),
  () => feasibility(ownerCurrent, 42195, 14400, Number.NaN),
  () => feasibility(0, 42195, 14400, 30),
  () => feasibility(ownerCurrent, 200001, 14400, 30),
  () => feasibility(ownerCurrent, 42195, 604801, 30),
]) {
  try {
    call();
    errors.push('no throw');
  } catch (error) {
    errors.push(error.name + ':' + error.message);
  }
}

const payload = {
  owner,
  exactRealistic,
  exactAmbitious,
  negative,
  zeroGain,
  overrideRealistic,
  overrideUnlikely,
  overrideRates,
  errors,
  timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  nodeEnv: typeof process.env.NODE_ENV === 'string' ? process.env.NODE_ENV : null,
};
process.stdout.write(JSON.stringify(payload));
`;
}

describe('AC-F05-7 — feasibility is identical under NODE_ENV × TZ', () => {
  let outDir = '';

  before(() => {
    assert.ok(existsSync(TSC), `expected ${TSC}`);
    outDir = mkdtempSync(join(tmpdir(), 'f05-fitness-env-'));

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
        join(SRC, 'config.ts'),
        join(SRC, 'vdot.ts'),
        join(SRC, 'equivalent-time.ts'),
        join(SRC, 'feasibility.ts'),
      ],
      { encoding: 'utf8', cwd: REPO_ROOT },
    );

    assert.equal(
      result.status,
      0,
      `tsc failed to compile the package for the matrix: ${result.stdout}${result.stderr}`,
    );
    for (const file of ['config.js', 'vdot.js', 'equivalent-time.js', 'feasibility.js']) {
      assert.ok(existsSync(join(outDir, file)), `expected ${file}`);
    }
  });

  after(() => {
    if (outDir !== '') {
      rmSync(outDir, { recursive: true, force: true });
    }
  });

  it('returns byte-identical output in all 8 environment combinations', () => {
    const script = childScript(join(outDir, 'feasibility.js'), join(outDir, 'config.js'));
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
        owner: payload.owner,
        exactRealistic: payload.exactRealistic,
        exactAmbitious: payload.exactAmbitious,
        negative: payload.negative,
        zeroGain: payload.zeroGain,
        overrideRealistic: payload.overrideRealistic,
        overrideUnlikely: payload.overrideUnlikely,
        overrideRates: payload.overrideRates,
        errors: payload.errors,
      });
      assert.ok(observation.stable.length > 0, 'the child produced no output');
    }

    const [first, ...rest] = observations;
    for (const observation of rest) {
      assert.equal(
        observation.stable,
        first.stable,
        `F05 output differs byte-for-byte at ${observation.timeZone}/${String(observation.nodeEnv)}`,
      );
    }
  });

  it('the environment-independent values are still the card results', () => {
    const script = childScript(join(outDir, 'feasibility.js'), join(outDir, 'config.js'));
    const child = spawnSync(nodeProcess.execPath, ['-e', script], {
      encoding: 'utf8',
      env: { ...nodeProcess.env, TZ: 'Europe/Berlin', NODE_ENV: 'production' },
      cwd: REPO_ROOT,
    });

    assert.equal(child.status, 0, child.stderr);

    const payload = JSON.parse(child.stdout);

    assert.equal(payload.owner.label, 'ambitious');
    assert.ok(Math.abs(payload.owner.goalVdot - 37.9) <= 0.05, 'goalVdot within ±0.05');
    assert.ok(Math.abs(payload.owner.neededGain - 8.18) <= 0.1, 'neededGain within ±0.1');
    assert.ok(Math.abs(payload.owner.neededRate - 0.2727) <= 0.002, 'neededRate within ±0.002');
    assert.deepEqual(
      payload.owner.bGoalTable.map((row) => row.ratePerWeek),
      [0.1, 0.15, 0.2, 0.25, 0.3],
    );
    assert.equal(payload.exactRealistic.label, 'realistic');
    assert.equal(payload.exactRealistic.neededRate, 0.15);
    assert.equal(payload.exactAmbitious.label, 'ambitious');
    assert.equal(payload.exactAmbitious.neededRate, 0.3);
    assert.ok(payload.negative.neededGain < 0);
    assert.equal(payload.negative.label, 'realistic');
    assert.equal(payload.zeroGain.neededRate, 0);
    assert.equal(payload.zeroGain.label, 'realistic');
    assert.equal(payload.overrideRealistic.label, 'realistic');
    assert.equal(payload.overrideUnlikely.label, 'unlikely');
    assert.equal(payload.overrideRates.bGoalTable.length, 2);

    assert.equal(payload.errors.length, 7);
    for (const error of payload.errors) {
      assert.match(error, /^RangeError:/);
    }
  });
});
