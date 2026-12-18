/**
 * F04 QA acceptance — AC-F04-7 environment matrix.
 *
 * The F04 modules are compiled once with the repo's TypeScript (CommonJS, out
 * of tree), then evaluated in eight child processes — 4 × `NODE_ENV`
 * (unset/development/test/production) × 2 × `TZ` (`UTC`, `America/Adak`, the
 * two values the card names). The owner scenario, the 56/57-day window edges,
 * the fallback, the smoothing rule and the failure messages must be
 * byte-identical in all eight, and the child echoes the timezone and NODE_ENV it
 * actually saw so the matrix cannot go vacuous.
 *
 * Deterministic: no network, no clock, synthetic Appendix A/C values.
 * Run: node --test tests/phase-03/f04-baseline-vdot/*.test.mjs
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
const TIME_ZONES = ['UTC', 'America/Adak'];

/**
 * `Intl.DateTimeFormat().resolvedOptions().timeZone` reports the ICU/tzdata
 * canonical id, which may be an alias of the requested zone. Accepting the
 * canonical alias still proves `TZ` reached the child.
 */
const TIME_ZONE_ALIASES = {
  UTC: ['UTC', 'Etc/UTC'],
  'America/Adak': ['America/Adak', 'America/Adak'],
};

function childScript(baselinePath, configPath) {
  return `
const { selectBaselineVdot, smoothVdot } = require(${JSON.stringify(baselinePath)});
const { FITNESS_CONFIG } = require(${JSON.stringify(configPath)});
const owner = [{ distance_m: 21097.5, time_s: 8542, date: '2026-08-23', allOut: true }];
const inside = [{ distance_m: 5000, time_s: 1500, date: '2026-10-22', allOut: true }];
const outside = [
  { distance_m: 5000, time_s: 1500, date: '2026-10-21', allOut: true },
  { distance_m: 10000, time_s: 4200, date: '2026-12-10', allOut: false },
];
const future = [
  { distance_m: 5000, time_s: 1200, date: '2027-01-01', allOut: true },
];
const errors = [];
for (const value of [
  () => selectBaselineVdot([], '2026-02-30'),
  () => selectBaselineVdot([{ distance_m: 5000, time_s: 1500, date: '2026-02-30', allOut: true }], '2026-12-17'),
  () => smoothVdot(0, 33, false),
  () => smoothVdot(30, Number.NaN, true),
]) {
  try {
    value();
    errors.push('no throw');
  } catch (error) {
    errors.push(error.name + ':' + error.message);
  }
}
const selection = selectBaselineVdot(owner, '2026-12-17');
const payload = {
  config: FITNESS_CONFIG,
  owner: {
    confidence: selection.confidence,
    vdot: selection.vdot,
    sameResult: selection.result === owner[0],
  },
  inside: selectBaselineVdot(inside, '2026-12-17').confidence,
  outside: {
    confidence: selectBaselineVdot(outside, '2026-12-17').confidence,
    result: selectBaselineVdot(outside, '2026-12-17').result.date,
  },
  future: selectBaselineVdot(future, '2026-12-17'),
  smoothing: [smoothVdot(30, 33, false), smoothVdot(30, 33, true), smoothVdot(30, 30, false)],
  errors,
  timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  nodeEnv: typeof process.env.NODE_ENV === 'string' ? process.env.NODE_ENV : null,
};
process.stdout.write(JSON.stringify(payload));
`;
}

describe('AC-F04-7 — baseline selection and smoothing are identical under NODE_ENV × TZ', () => {
  let outDir = '';

  before(() => {
    assert.ok(existsSync(TSC), `expected ${TSC}`);
    outDir = mkdtempSync(join(tmpdir(), 'f04-fitness-env-'));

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
        join(SRC, 'baseline.ts'),
      ],
      { encoding: 'utf8', cwd: REPO_ROOT },
    );

    assert.equal(
      result.status,
      0,
      `tsc failed to compile the package for the matrix: ${result.stdout}${result.stderr}`,
    );
    assert.ok(existsSync(join(outDir, 'baseline.js')), 'expected baseline.js');
    assert.ok(existsSync(join(outDir, 'vdot.js')), 'expected vdot.js');
    assert.ok(existsSync(join(outDir, 'config.js')), 'expected config.js');
  });

  after(() => {
    if (outDir !== '') {
      rmSync(outDir, { recursive: true, force: true });
    }
  });

  it('returns byte-identical output in all 8 environment combinations', () => {
    const script = childScript(join(outDir, 'baseline.js'), join(outDir, 'config.js'));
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
        owner: payload.owner,
        inside: payload.inside,
        outside: payload.outside,
        future: payload.future,
        smoothing: payload.smoothing,
        errors: payload.errors,
      });
      assert.ok(observation.stable.length > 0, 'the child produced no output');
    }

    const [first, ...rest] = observations;
    for (const observation of rest) {
      assert.equal(
        observation.stable,
        first.stable,
        `F04 output differs byte-for-byte at ${observation.timeZone}/${String(observation.nodeEnv)}`,
      );
    }
  });

  it('the environment-independent values are still the card results', () => {
    const script = childScript(join(outDir, 'baseline.js'), join(outDir, 'config.js'));
    const child = spawnSync(nodeProcess.execPath, ['-e', script], {
      encoding: 'utf8',
      env: { ...nodeProcess.env, TZ: 'America/Adak', NODE_ENV: 'production' },
      cwd: REPO_ROOT,
    });

    assert.equal(child.status, 0, child.stderr);

    const payload = JSON.parse(child.stdout);

    assert.equal(payload.owner.confidence, 'stale');
    assert.ok(Math.abs(payload.owner.vdot - 29.72) <= 0.05, 'owner VDOT within ±0.05');
    assert.equal(payload.owner.sameResult, true, 'the chosen result must be returned by reference');
    assert.equal(payload.inside, 'measured');
    assert.equal(payload.outside.confidence, 'stale');
    assert.equal(payload.outside.result, '2026-12-10');
    assert.equal(payload.future, null);
    assert.ok(Math.abs(payload.smoothing[0] - 30.9) <= 1e-12, '0.7/0.3 blend');
    assert.equal(payload.smoothing[1], 33);
    assert.equal(payload.smoothing[2], 30);

    assert.equal(payload.errors.length, 4);
    for (const error of payload.errors) {
      assert.match(error, /^RangeError:/);
    }
  });
});
