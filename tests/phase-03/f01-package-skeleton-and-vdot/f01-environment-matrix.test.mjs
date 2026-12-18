/**
 * F01 QA acceptance — AC-F01-7 environment matrix.
 *
 * "the F01 suite is byte-identical across `NODE_ENV` unset / `development` /
 * `test` / `production` and two `TZ` values (`UTC`, `Asia/Jakarta`)".
 *
 * Method: `packages/fitness/src/{config,vdot}.ts` are compiled once with the
 * repo's own TypeScript (CommonJS, out of tree), then evaluated in eight child
 * processes — 4 × `NODE_ENV` × 2 × `TZ` — and the serialized config plus VDOT
 * results must be byte-identical in all eight. The child also reports the
 * timezone and the `NODE_ENV` it actually saw, so the test fails loudly if the
 * matrix did not vary (no vacuous "same environment twice").
 *
 * Deterministic: no network, no clock, synthetic vectors.
 * Run: node --test tests/phase-03/f01-package-skeleton-and-vdot/*.test.mjs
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

const PAIRS = [
  [21_097.5, 8542],
  [42_195, 14_400],
  [5000, 1500],
  [1, 1],
  [200_000, 604_800],
];

const NODE_ENVS = [null, 'development', 'test', 'production'];
const TIME_ZONES = ['UTC', 'Asia/Jakarta'];

/** Child script: CJS require of the compiled package, deterministic output. */
function childScript(vdotPath, configPath) {
  return `
const { vdotFromResult } = require(${JSON.stringify(vdotPath)});
const { FITNESS_CONFIG } = require(${JSON.stringify(configPath)});
const pairs = ${JSON.stringify(PAIRS)};
const payload = {
  config: FITNESS_CONFIG,
  values: pairs.map(([distance_m, time_s]) => vdotFromResult(distance_m, time_s)),
  timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  nodeEnv: typeof process.env.NODE_ENV === 'string' ? process.env.NODE_ENV : null,
};
process.stdout.write(JSON.stringify(payload));
`;
}

describe('AC-F01-7 — the package output is identical under NODE_ENV × TZ', () => {
  let outDir = '';

  before(() => {
    assert.ok(existsSync(TSC), `expected ${TSC}`);
    outDir = mkdtempSync(join(tmpdir(), 'f01-fitness-env-'));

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
      ],
      { encoding: 'utf8', cwd: REPO_ROOT },
    );

    assert.equal(
      result.status,
      0,
      `tsc failed to compile the package for the matrix: ${result.stdout}${result.stderr}`,
    );
    assert.ok(existsSync(join(outDir, 'vdot.js')), 'expected the compiled vdot.js');
    assert.ok(existsSync(join(outDir, 'config.js')), 'expected the compiled config.js');
  });

  after(() => {
    if (outDir !== '') {
      rmSync(outDir, { recursive: true, force: true });
    }
  });

  it('returns byte-identical output in all 8 environment combinations', () => {
    const script = childScript(join(outDir, 'vdot.js'), join(outDir, 'config.js'));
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

    // The matrix really varied: the host-visible TZ and NODE_ENV follow the run.
    for (const observation of observations) {
      const payload = JSON.parse(observation.stdout);
      assert.equal(payload.timeZone, observation.timeZone, 'TZ did not take effect');
      assert.equal(payload.nodeEnv, observation.nodeEnv, 'NODE_ENV did not take effect');
      // Only the computed output is compared below: the echoed environment is
      // expected to differ, the package output is not.
      observation.stable = JSON.stringify({ config: payload.config, values: payload.values });
    }

    const [first, ...rest] = observations;
    assert.ok(first.stable.length > 0, 'the child produced no output');

    for (const observation of rest) {
      const label = `${observation.timeZone}/${String(observation.nodeEnv)}`;
      assert.equal(
        observation.stable,
        first.stable,
        `package output differs byte-for-byte at ${label}`,
      );

      const expected = JSON.parse(first.stdout);
      const actual = JSON.parse(observation.stdout);

      assert.deepStrictEqual(actual.config, expected.config, `config differs at ${label}`);
      actual.values.forEach((value, index) => {
        assert.ok(
          Object.is(value, expected.values[index]),
          `value ${index} differs at ${label}: ${value} vs ${expected.values[index]}`,
        );
      });
    }
  });

  it('the environment-independent values are still the Appendix C results', () => {
    const script = childScript(join(outDir, 'vdot.js'), join(outDir, 'config.js'));
    const child = spawnSync(nodeProcess.execPath, ['-e', script], {
      encoding: 'utf8',
      env: { ...nodeProcess.env, TZ: 'Asia/Jakarta', NODE_ENV: 'production' },
      cwd: REPO_ROOT,
    });

    assert.equal(child.status, 0, child.stderr);

    const { config, values } = JSON.parse(child.stdout);
    assert.equal(Math.abs(values[0] - 29.72) <= 0.05, true, `row 1 = ${values[0]}`);
    assert.equal(Math.abs(values[1] - 37.9) <= 0.05, true, `row 4 = ${values[1]}`);
    assert.equal(Math.abs(values[2] - 38.3093629077) <= 0.05, true, `5 km = ${values[2]}`);
    assert.equal(config.baselineWindowWeeks, 8);
    assert.equal(config.realisticMaxRate, 0.15);
  });
});
