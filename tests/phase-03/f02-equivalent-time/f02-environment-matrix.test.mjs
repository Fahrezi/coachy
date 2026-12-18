/**
 * F02 QA acceptance — AC-F02-7 environment matrix.
 *
 * The F02 module is compiled once with the repo's TypeScript (CommonJS, out of
 * tree), then evaluated in eight child processes — 4 × `NODE_ENV`
 * (unset/development/test/production) × 2 × `TZ` (UTC, Asia/Jakarta). The
 * serialized config, equivalent-time results and bracket-failure messages must
 * be byte-identical in all eight. The child echoes the timezone and NODE_ENV it
 * actually saw, so the matrix cannot go vacuous.
 *
 * Deterministic: no network, no clock, synthetic Appendix C values.
 * Run: node --test tests/phase-03/f02-equivalent-time/*.test.mjs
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
const TIME_ZONES = ['UTC', 'Asia/Jakarta'];

function childScript(equivalentPath, vdotPath, configPath) {
  return `
const { equivalentTime } = require(${JSON.stringify(equivalentPath)});
const { vdotFromResult } = require(${JSON.stringify(vdotPath)});
const { FITNESS_CONFIG } = require(${JSON.stringify(configPath)});
const v0 = vdotFromResult(21097.5, 8542);
const v1 = vdotFromResult(42195, 14400);
const cases = [
  [v0, 5000],
  [v0, 10000],
  [v0, 21097.5],
  [v0, 42195],
  [v1, 5000],
  [v1, 10000],
  [v1, 21097.5],
  [v1, 42195],
  [50, 1000],
  [15, 42195],
  [30, 200000],
  [70, 5000],
];
const values = cases.map(([vdot, distance_m]) => equivalentTime(vdot, distance_m));
const errors = [];
for (const [vdot, distance_m] of [[30, 1], [5, 200000]]) {
  try {
    equivalentTime(vdot, distance_m);
    errors.push('no throw');
  } catch (error) {
    errors.push(error.name + ':' + error.message);
  }
}
const payload = {
  config: FITNESS_CONFIG,
  values,
  errors,
  timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  nodeEnv: typeof process.env.NODE_ENV === 'string' ? process.env.NODE_ENV : null,
};
process.stdout.write(JSON.stringify(payload));
`;
}

describe('AC-F02-7 — equivalentTime output is identical under NODE_ENV × TZ', () => {
  let outDir = '';

  before(() => {
    assert.ok(existsSync(TSC), `expected ${TSC}`);
    outDir = mkdtempSync(join(tmpdir(), 'f02-fitness-env-'));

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
      ],
      { encoding: 'utf8', cwd: REPO_ROOT },
    );

    assert.equal(
      result.status,
      0,
      `tsc failed to compile the package for the matrix: ${result.stdout}${result.stderr}`,
    );
    assert.ok(existsSync(join(outDir, 'equivalent-time.js')), 'expected equivalent-time.js');
    assert.ok(existsSync(join(outDir, 'vdot.js')), 'expected vdot.js');
    assert.ok(existsSync(join(outDir, 'config.js')), 'expected config.js');
  });

  after(() => {
    if (outDir !== '') {
      rmSync(outDir, { recursive: true, force: true });
    }
  });

  it('returns byte-identical output in all 8 environment combinations', () => {
    const script = childScript(
      join(outDir, 'equivalent-time.js'),
      join(outDir, 'vdot.js'),
      join(outDir, 'config.js'),
    );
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
      assert.equal(payload.timeZone, observation.timeZone, 'TZ did not take effect');
      assert.equal(payload.nodeEnv, observation.nodeEnv, 'NODE_ENV did not take effect');
      observation.stable = JSON.stringify({
        config: payload.config,
        values: payload.values,
        errors: payload.errors,
      });
    }

    const [first, ...rest] = observations;
    assert.ok(first.stable.length > 0, 'the child produced no output');

    for (const observation of rest) {
      const label = `${observation.timeZone}/${String(observation.nodeEnv)}`;
      assert.equal(
        observation.stable,
        first.stable,
        `equivalentTime output differs byte-for-byte at ${label}`,
      );

      const expected = JSON.parse(first.stdout);
      const actual = JSON.parse(observation.stdout);
      assert.deepStrictEqual(actual.values, expected.values, `values differ at ${label}`);
      assert.deepStrictEqual(actual.errors, expected.errors, `errors differ at ${label}`);
      assert.deepStrictEqual(actual.config, expected.config, `config differs at ${label}`);
    }
  });

  it('the environment-independent values are still the Appendix C results', () => {
    const script = childScript(
      join(outDir, 'equivalent-time.js'),
      join(outDir, 'vdot.js'),
      join(outDir, 'config.js'),
    );
    const child = spawnSync(nodeProcess.execPath, ['-e', script], {
      encoding: 'utf8',
      env: { ...nodeProcess.env, TZ: 'Asia/Jakarta', NODE_ENV: 'production' },
      cwd: REPO_ROOT,
    });

    assert.equal(child.status, 0, child.stderr);

    const { config, values, errors } = JSON.parse(child.stdout);
    const row2 = [1855, 3859, 8542, 17_516];
    const row5 = [1514, 3142, 6966, 14_400];

    row2.forEach((expected, index) => {
      assert.ok(
        Math.abs(values[index] - expected) <= 1,
        `row 2 cell ${index}: got ${values[index]}, expected ${expected} ±1 s`,
      );
    });
    row5.forEach((expected, index) => {
      assert.ok(
        Math.abs(values[4 + index] - expected) <= 1,
        `row 5 cell ${index}: got ${values[4 + index]}, expected ${expected} ±1 s`,
      );
    });
    assert.equal(config.bisectionIterations, 200);
    assert.equal(config.equivalentTimeMinSeconds, 1);
    assert.equal(config.equivalentTimeMaxSeconds, 172_800);

    assert.equal(errors.length, 2);
    for (const error of errors) {
      assert.match(error, /^RangeError:/);
      assert.match(error, /vdot/);
      assert.match(error, /distance_m/);
    }
  });
});
