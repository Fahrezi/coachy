/**
 * Phase 04 F04 QA acceptance — AC-F04-11 environment matrix.
 *
 * `generatePlan` is compiled once out of tree with the repo's TypeScript
 * (CommonJS) and evaluated in eight child processes — 4 × `NODE_ENV`
 * (unset/development/test/production) × 2 × `TZ` (`UTC`, `Australia/Sydney`) —
 * because a pure generator must not read the ambient environment. The owner plan,
 * the measured variant and the compressed variant must be byte-identical in all
 * eight, and each child echoes the `TZ`/`NODE_ENV` it actually saw so the matrix
 * cannot go vacuous.
 *
 * Deterministic: local files only, no network, no clock, synthetic data.
 */
import { spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readlinkSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import nodeProcess from 'node:process';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { OWNER_NOW, REPO_ROOT } from './helpers';

const TSC = join(REPO_ROOT, 'node_modules', '.bin', 'tsc');
const NODE_ENVS: ReadonlyArray<string | null> = [null, 'development', 'test', 'production'];
const TIME_ZONES = ['UTC', 'Australia/Sydney'] as const;

const TIME_ZONE_ALIASES: Readonly<Record<string, readonly string[]>> = {
  UTC: ['UTC', 'Etc/UTC'],
  'Australia/Sydney': ['Australia/Sydney'],
};

let tmpRoot = '';
let compiledModule = '';

function writeTempTsconfig(): void {
  const config = {
    compilerOptions: {
      target: 'ES2022',
      module: 'CommonJS',
      moduleResolution: 'Node10',
      outDir: join(tmpRoot, 'out'),
      rootDir: REPO_ROOT,
      baseUrl: REPO_ROOT,
      paths: {
        '@coach/shared': ['packages/shared/src/index.ts'],
        '@coach/fitness': ['packages/fitness/src/index.ts'],
      },
      esModuleInterop: true,
      skipLibCheck: true,
      strict: false,
      noUnusedLocals: false,
      noUnusedParameters: false,
      declaration: false,
      pretty: false,
    },
    files: [join(REPO_ROOT, 'packages/planner/src/generate-plan.ts')],
  };
  writeFileSync(join(tmpRoot, 'tsconfig.json'), `${JSON.stringify(config, null, 2)}\n`);
}

/** Stub the workspace specifiers and `zod` in the compiled tree's node_modules. */
function linkRuntimeDependencies(): void {
  const modules = join(tmpRoot, 'out', 'node_modules');
  mkdirSync(join(modules, '@coach', 'shared'), { recursive: true });
  mkdirSync(join(modules, '@coach', 'fitness'), { recursive: true });

  for (const name of ['shared', 'fitness']) {
    writeFileSync(
      join(modules, '@coach', name, 'package.json'),
      `${JSON.stringify({ name: `@coach/${name}`, main: 'index.js' }, null, 2)}\n`,
    );
    writeFileSync(
      join(modules, '@coach', name, 'index.js'),
      `module.exports = require('../../../packages/${name}/src/index.js');\n`,
    );
  }

  symlinkSync(
    readlinkSync(join(REPO_ROOT, 'packages/shared/node_modules/zod')),
    join(modules, 'zod'),
    'dir',
  );
}

function childScript(): string {
  return `
const { generatePlan } = require(${JSON.stringify(compiledModule)});

const template = ${JSON.stringify(TEMPLATE_JSON)};
const profile = ${JSON.stringify(PROFILE)};
const goal = ${JSON.stringify(GOAL)};
const stale = { currentVdot: 29.72, confidence: 'stale' };
const measured = { currentVdot: 29.72, confidence: 'measured' };

const owner = generatePlan(template, profile, goal, stale, '2026-11-23');
const measuredPlan = generatePlan(template, profile, goal, measured, '2026-11-23');
const compressed = generatePlan(template, profile, goal, measured, '2027-02-08');

process.stdout.write(
  JSON.stringify({
    owner: JSON.stringify(owner.plan),
    ownerWarnings: JSON.stringify(owner.warnings),
    measured: JSON.stringify(measuredPlan.plan),
    compressed: JSON.stringify(compressed.plan),
    compressedWarnings: JSON.stringify(compressed.warnings),
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    nodeEnv: typeof process.env.NODE_ENV === 'string' ? process.env.NODE_ENV : null,
  }),
);
`;
}

const PROFILE = {
  longestRecentRunKm: 12,
  avgWeeklyKm4w: 20,
  runsPerWeek: 2,
  runDays: ['sat', 'sun'],
  strengthDays: ['mon', 'wed', 'thu'],
};

const GOAL = { distance_m: 42_195, time_s: 14_400, raceDate: '2027-06-20' };

/** The QA fixture template as data (the child parses nothing). */
const TEMPLATE_JSON = {
  schemaVersion: 1,
  id: 'qa-marathon-2day-v1',
  name: 'QA marathon, 2 runs per week',
  target: { distance_m: 42_195 },
  runsPerWeek: 2,
  weeks: { min: 20, ideal: 30, max: 40 },
  constraints: {
    maxWeeklyIncreasePct: 10,
    allowLongRunShareAbove: 0.6,
    recoveryWeekEvery: 4,
    recoveryWeekFactor: 0.7,
    maxLongRunKm: 30,
    taperWeeks: 3,
  },
  weekPattern: { quality: 'sat', long: 'sun', strength: ['mon', 'wed', 'thu'] },
  phases: [
    { name: 'base', fraction: 0.5 },
    { name: 'build', fraction: 0.35 },
    { name: 'peak', fraction: 0.1 },
    { name: 'taper', fraction: 0.05 },
  ],
  progression: {
    long: { startKm: 'max(longestRecentRunKm + 1, 10)', peakKm: 30, stepKm: 1 },
    quality: { startKm: 6, peakKm: 14 },
  },
  sessions: [
    {
      id: 'q-base-tempo',
      phase: 'base',
      slot: 'quality',
      kind: 'quality',
      segments: [
        { type: 'warmup', distanceKm: 1.5, pace: 'easy_slow' },
        { type: 'tempo', distanceKm: 'progress', pace: 'threshold+5s' },
        { type: 'cooldown', distanceKm: 1.5, pace: 'easy_slow' },
      ],
    },
    {
      id: 'l-base-easy',
      phase: 'base',
      slot: 'long',
      kind: 'long',
      segments: [{ type: 'easy', distanceKm: 'progress', pace: 'easy_slow' }],
    },
    {
      id: 'q-build-tempo',
      phase: 'build',
      slot: 'quality',
      kind: 'quality',
      segments: [{ type: 'tempo', distanceKm: 'progress', pace: 'threshold' }],
    },
    {
      id: 'l-build-mp',
      phase: 'build',
      slot: 'long',
      kind: 'long',
      segments: [
        { type: 'easy', distanceKm: 'progress-4', pace: 'easy_slow' },
        { type: 'marathon', distanceKm: 4, pace: 'marathon-10s' },
      ],
    },
    {
      id: 'q-peak-race',
      phase: 'peak',
      slot: 'quality',
      kind: 'quality',
      segments: [{ type: 'race', distanceKm: 'progress', pace: 'goal' }],
    },
    {
      id: 'l-peak-mp-finish',
      phase: 'peak',
      slot: 'long',
      kind: 'long',
      segments: [
        { type: 'easy', distanceKm: 'progress-8', pace: 'easy_slow' },
        { type: 'marathon', distanceKm: 8, pace: 'goal' },
      ],
    },
    {
      id: 'q-taper-sharp',
      phase: 'taper',
      slot: 'quality',
      kind: 'quality',
      segments: [{ type: 'race', distanceKm: 'progress', pace: 'goal+3s' }],
    },
    {
      id: 'l-taper-easy',
      phase: 'taper',
      slot: 'long',
      kind: 'long',
      segments: [{ type: 'easy', distanceKm: 'progress', pace: 'easy_fast' }],
    },
  ],
  tests: [{ week: 'fraction:0.55', kind: 'race', distance_m: 21_097, label: 'Half marathon test' }],
};

beforeAll(() => {
  tmpRoot = mkdtempSync(join(tmpdir(), 'f04-env-matrix-'));
  expect(existsSync(TSC), `expected ${TSC}`).toBe(true);

  writeTempTsconfig();
  const compiled = spawnSync(TSC, ['-p', join(tmpRoot, 'tsconfig.json')], {
    encoding: 'utf8',
    cwd: REPO_ROOT,
    timeout: 120_000,
  });
  expect(compiled.status, `${compiled.stdout}${compiled.stderr}`).toBe(0);

  compiledModule = join(tmpRoot, 'out/packages/planner/src/generate-plan.js');
  expect(existsSync(compiledModule), `expected ${compiledModule}`).toBe(true);
  linkRuntimeDependencies();
}, 120_000);

afterAll(() => {
  if (tmpRoot !== '') rmSync(tmpRoot, { recursive: true, force: true });
});

describe('AC-F04-11 — generatePlan output is byte-identical under NODE_ENV x TZ', () => {
  it('all 8 environment combinations produce the same plan', () => {
    const script = childScript();
    const observations: Array<{ timeZone: string; nodeEnv: string | null; stable: string }> = [];

    for (const timeZone of TIME_ZONES) {
      for (const nodeEnv of NODE_ENVS) {
        const env: NodeJS.ProcessEnv = { ...nodeProcess.env, TZ: timeZone };
        if (nodeEnv === null) delete env.NODE_ENV;
        else env.NODE_ENV = nodeEnv;

        const child = spawnSync(nodeProcess.execPath, ['-e', script], {
          encoding: 'utf8',
          env,
          cwd: REPO_ROOT,
          timeout: 60_000,
        });
        expect(
          child.status,
          `child failed for ${timeZone}/${String(nodeEnv)}: ${child.stderr}`,
        ).toBe(0);

        const payload = JSON.parse(child.stdout) as {
          owner: string;
          ownerWarnings: string;
          measured: string;
          compressed: string;
          compressedWarnings: string;
          timeZone: string;
          nodeEnv: string | null;
        };
        expect(
          TIME_ZONE_ALIASES[timeZone],
          `TZ did not reach the child (${payload.timeZone})`,
        ).toContain(payload.timeZone);
        expect(payload.nodeEnv, 'NODE_ENV did not reach the child').toBe(nodeEnv);
        expect(payload.owner.length).toBeGreaterThan(1000);

        observations.push({
          timeZone,
          nodeEnv,
          stable: JSON.stringify({
            owner: payload.owner,
            ownerWarnings: payload.ownerWarnings,
            measured: payload.measured,
            compressed: payload.compressed,
            compressedWarnings: payload.compressedWarnings,
          }),
        });
      }
    }

    expect(observations).toHaveLength(8);
    const first = observations[0];
    for (const observation of observations.slice(1)) {
      expect(
        observation.stable,
        `output differs at ${observation.timeZone}/${String(observation.nodeEnv)}`,
      ).toBe(first.stable);
    }
  }, 180_000);

  it('the owner scenario inside the child is the 30-week plan (the matrix is not vacuous)', () => {
    const child = spawnSync(nodeProcess.execPath, ['-e', childScript()], {
      encoding: 'utf8',
      env: { ...nodeProcess.env, TZ: 'UTC', NODE_ENV: 'production' },
      cwd: REPO_ROOT,
      timeout: 60_000,
    });
    expect(child.status, child.stderr).toBe(0);

    const payload = JSON.parse(child.stdout) as { owner: string; compressed: string };
    const ownerPlan = JSON.parse(payload.owner) as { weeks: Array<{ startDate: string }> };
    const compressedPlan = JSON.parse(payload.compressed) as { weeks: unknown[] };

    expect(ownerPlan.weeks).toHaveLength(30);
    expect(ownerPlan.weeks[0].startDate).toBe(OWNER_NOW);
    expect(compressedPlan.weeks).toHaveLength(19);
  }, 60_000);
});
