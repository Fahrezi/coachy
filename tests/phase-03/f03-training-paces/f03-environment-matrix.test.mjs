/**
 * F03 QA acceptance — AC-F03-7 environment matrix.
 *
 * The F03 modules are compiled once with the repo's TypeScript (CommonJS, out
 * of tree), then evaluated in eight child processes — 4 × `NODE_ENV`
 * (unset/development/test/production) × 2 × `TZ` (UTC, Asia/Kolkata, the two
 * values the card names). The serialized keys, training-pace values and
 * failure messages must be byte-identical in all eight, and the child echoes
 * the timezone and NODE_ENV it actually saw so the matrix cannot go vacuous.
 *
 * Deterministic: no network, no clock, synthetic Appendix C values.
 * Run: node --test tests/phase-03/f03-training-paces/*.test.mjs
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
const TIME_ZONES = ['UTC', 'Asia/Kolkata'];

/**
 * `Intl.DateTimeFormat().resolvedOptions().timeZone` reports the ICU/tzdata
 * canonical id, which may be an alias of the requested zone (`Asia/Kolkata` is
 * canonicalised to `Asia/Calcutta` on macOS/ICU). Accepting the canonical alias
 * still proves `TZ` reached the child: the host zone matches neither list
 * unless the request was applied.
 */
const TIME_ZONE_ALIASES = {
  UTC: ['UTC', 'Etc/UTC'],
  'Asia/Kolkata': ['Asia/Kolkata', 'Asia/Calcutta'],
};

function childScript(pacesPath, vdotPath, configPath) {
  return `
const { trainingPaces } = require(${JSON.stringify(pacesPath)});
const { vdotFromResult } = require(${JSON.stringify(vdotPath)});
const { FITNESS_CONFIG } = require(${JSON.stringify(configPath)});
const vdots = [
  15,
  20,
  29.7,
  37.9,
  40,
  50,
  70,
  80,
  vdotFromResult(21097.5, 8542),
  vdotFromResult(42195, 14400),
];
const keys = Object.keys(trainingPaces(29.7));
const values = vdots.map((vdot) => {
  const paces = trainingPaces(vdot);
  return [paces.easySlow, paces.easyFast, paces.marathon, paces.threshold, paces.interval, paces.repetition];
});
const errors = [];
for (const value of [0, -1, NaN, Infinity, -Infinity, Number.MAX_VALUE]) {
  try {
    trainingPaces(value);
    errors.push('no throw');
  } catch (error) {
    errors.push(error.name + ':' + error.message);
  }
}
const payload = {
  config: FITNESS_CONFIG,
  keys,
  values,
  errors,
  timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  nodeEnv: typeof process.env.NODE_ENV === 'string' ? process.env.NODE_ENV : null,
};
process.stdout.write(JSON.stringify(payload));
`;
}

describe('AC-F03-7 — trainingPaces output is identical under NODE_ENV × TZ', () => {
  let outDir = '';

  before(() => {
    assert.ok(existsSync(TSC), `expected ${TSC}`);
    outDir = mkdtempSync(join(tmpdir(), 'f03-fitness-env-'));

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
        join(SRC, 'paces.ts'),
      ],
      { encoding: 'utf8', cwd: REPO_ROOT },
    );

    assert.equal(
      result.status,
      0,
      `tsc failed to compile the package for the matrix: ${result.stdout}${result.stderr}`,
    );
    assert.ok(existsSync(join(outDir, 'paces.js')), 'expected paces.js');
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
      join(outDir, 'paces.js'),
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
      assert.ok(
        TIME_ZONE_ALIASES[observation.timeZone].includes(payload.timeZone),
        `TZ did not take effect: requested ${observation.timeZone}, child reported ${payload.timeZone}`,
      );
      assert.equal(payload.nodeEnv, observation.nodeEnv, 'NODE_ENV did not take effect');
      observation.stable = JSON.stringify({
        config: payload.config,
        keys: payload.keys,
        values: payload.values,
        errors: payload.errors,
      });
      assert.equal(payload.keys.length, 6, 'expected the six contracted keys');
    }

    const [first, ...rest] = observations;
    assert.ok(first.stable.length > 0, 'the child produced no output');

    for (const observation of rest) {
      const label = `${observation.timeZone}/${String(observation.nodeEnv)}`;
      assert.equal(
        observation.stable,
        first.stable,
        `trainingPaces output differs byte-for-byte at ${label}`,
      );
    }
  });

  it('the environment-independent values are still the Appendix C results', () => {
    const script = childScript(
      join(outDir, 'paces.js'),
      join(outDir, 'vdot.js'),
      join(outDir, 'config.js'),
    );
    const child = spawnSync(nodeProcess.execPath, ['-e', script], {
      encoding: 'utf8',
      env: { ...nodeProcess.env, TZ: 'Asia/Kolkata', NODE_ENV: 'production' },
      cwd: REPO_ROOT,
    });

    assert.equal(child.status, 0, child.stderr);

    const { keys, values, errors } = JSON.parse(child.stdout);

    assert.deepStrictEqual(keys, [
      'easySlow',
      'easyFast',
      'marathon',
      'threshold',
      'interval',
      'repetition',
    ]);

    const row3 = [526, 443, 415, 387, 355, 336];
    const row6 = [437, 366, 341, 319, 293, 277];

    // Grid order is index 0..7: 15, 20, 29.7, 37.9, 40, 50, 70, 80.
    row3.forEach((expected, position) => {
      const actual = values[2][position];
      assert.ok(
        Math.abs(actual - expected) <= 2,
        `row 3 cell ${position}: got ${actual}, expected ${expected} ±2 s/km`,
      );
    });
    row6.forEach((expected, position) => {
      const actual = values[3][position];
      assert.ok(
        Math.abs(actual - expected) <= 2,
        `row 6 cell ${position}: got ${actual}, expected ${expected} ±2 s/km`,
      );
    });

    assert.equal(errors.length, 6);
    for (const error of errors) {
      assert.match(error, /^RangeError:/);
    }
  });
});
