/**
 * Phase 04 F06 QA acceptance — determinism, the environment matrix, purity and
 * output neutrality (AC-F06-9; REQ-F06-10, plus DR-61 N-05 for `generatePlan`).
 *
 * Written from the feature card before reading
 * `packages/planner/src/{diff,rebaseline}.ts`: two rebaselines with the same
 * `newVdot`/`now` give a byte-identical `newPlan` and `diff`; the result is
 * byte-identical across 4 × `NODE_ENV` × 2 × `TZ` (a pure module must not read the
 * ambient environment); the planner `src` set is the exact flat 17-file Phase 04
 * set with the eight production modules pure (no `Date`, `Math.random`, `eval`,
 * `Function`, `new RegExp`, `console.`, `node:`, `zod`) and no `any`; and F06 is
 * **output-neutral for `generatePlan`** — the F05 owner snapshot still matches, so
 * no snapshot regeneration is authorised by this feature.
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

import { diffPlans } from '../../../packages/planner/src/diff';
import { rebaselinePlan } from '../../../packages/planner/src/rebaseline';
import type { Plan } from '../../../packages/shared/src/domain/plan';

import {
  IMPROVED_VDOT,
  PLANNER_SRC,
  REPO_ROOT,
  builtinTemplate,
  codeSpecifiers,
  json,
  listFiles,
  ownerPlan,
  readText,
  stripLiteralsAndComments,
  violations,
} from './helpers';

/** The exact flat `packages/planner/src` set after Phase 10 F01 (`src` 17 -> 19, DR-123 C). */
const SRC_FILES = [
  'builtin-template.test.ts',
  'config.test.ts',
  'config.ts',
  'diff.test.ts',
  'diff.ts',
  'expression.test.ts',
  'expression.ts',
  'generate-plan.test.ts',
  'generate-plan.ts',
  'ics.test.ts',
  'ics.ts',
  'index.test.ts',
  'index.ts',
  'pace-token.test.ts',
  'pace-token.ts',
  'parse-template.test.ts',
  'parse-template.ts',
  'rebaseline.test.ts',
  'rebaseline.ts',
];

/** The nine production modules after Phase 10 F01 (F01 adds `ics.ts`). */
const PRODUCTION_MODULES = [
  'config.ts',
  'diff.ts',
  'expression.ts',
  'generate-plan.ts',
  'ics.ts',
  'index.ts',
  'pace-token.ts',
  'parse-template.ts',
  'rebaseline.ts',
];

/** The ten colocated test files after Phase 10 F01 (F01 adds `ics.test.ts`). */
const COLOCATED_TEST_FILES = [
  'builtin-template.test.ts',
  'config.test.ts',
  'diff.test.ts',
  'expression.test.ts',
  'generate-plan.test.ts',
  'ics.test.ts',
  'index.test.ts',
  'pace-token.test.ts',
  'parse-template.test.ts',
  'rebaseline.test.ts',
];

/** DR-60 A: the single `node:fs` read seam, one file and one specifier. */
const NODE_FS_SEAM_FILE = 'builtin-template.test.ts';
const NODE_FS_SEAM_SPECIFIER = 'node:fs';

function isNodeFsSeam(file: string, specifier: string): boolean {
  return file === NODE_FS_SEAM_FILE && specifier === NODE_FS_SEAM_SPECIFIER;
}

function midNow(plan: Plan): string {
  return plan.weeks[14].startDate;
}

describe('AC-F06-9 — determinism', () => {
  it('two rebaselines with the same newVdot/now give byte-identical newPlan and diff', () => {
    const plan = ownerPlan();
    const now = midNow(plan);

    const first = rebaselinePlan(plan, IMPROVED_VDOT, now);
    const second = rebaselinePlan(plan, IMPROVED_VDOT, now);

    expect(json(second.newPlan)).toBe(json(first.newPlan));
    expect(json(second.diff)).toBe(json(first.diff));
    expect(json(second.diff)).toBe(json(diffPlans(plan, first.newPlan)));
  });

  it('diffPlans is deterministic over the same pair', () => {
    const plan = ownerPlan();
    const { newPlan } = rebaselinePlan(plan, IMPROVED_VDOT, midNow(plan));

    expect(json(diffPlans(plan, newPlan))).toBe(json(diffPlans(plan, newPlan)));
  });
});

describe('AC-F06-9 — purity of packages/planner/src', () => {
  const files = listFiles(PLANNER_SRC);

  it('is the exact flat nineteen-file set with the exact production/test split', () => {
    expect(files).toEqual(SRC_FILES);
    expect([...PRODUCTION_MODULES, ...COLOCATED_TEST_FILES].sort()).toEqual(SRC_FILES);
    expect(PRODUCTION_MODULES.some((file) => file.endsWith('.test.ts'))).toBe(false);
    expect(COLOCATED_TEST_FILES.every((file) => file.endsWith('.test.ts'))).toBe(true);
    expect(files.filter((file) => file.includes('/'))).toEqual([]);
  });

  it.each(PRODUCTION_MODULES)('%s passes the purity table as raw text', (file) => {
    expect(violations(readText(join(PLANNER_SRC, file))), file).toEqual([]);
  });

  it('the colocated tests pass the same table once literals and comments are stripped', () => {
    for (const file of COLOCATED_TEST_FILES) {
      expect(
        violations(stripLiteralsAndComments(readText(join(PLANNER_SRC, file)))),
        `${file} must not use a forbidden token as CODE`,
      ).toEqual([]);
    }
  });

  it('the stripped scan still bites on planted code (bite control)', () => {
    for (const [label, planted] of [
      ['eval', "const x = eval('1');"],
      ['new Function', "const f = new Function('return 1');"],
      ['new RegExp', "const r = new RegExp('^a');"],
      ['Date.now', 'const t = Date.now();'],
      ['new Date', 'const d = new Date();'],
      ['Math.random', 'const n = Math.random();'],
      ['console.', 'console.log(1);'],
      ['process.', 'process.exit(1);'],
      ['fetch(', "fetch('https://example.test');"],
    ] as ReadonlyArray<readonly [string, string]>) {
      expect(violations(stripLiteralsAndComments(planted)), label).toContain(label);
    }
    // Data stays data.
    expect(violations(stripLiteralsAndComments('const s = "eval(1)";'))).toEqual([]);
    expect(violations("import fs from 'node:fs';")).toContain('node: import');
  });

  it('the two new modules never even mention `Date` (REQ-F06-10: no clock)', () => {
    for (const file of ['diff.ts', 'rebaseline.ts']) {
      expect(readText(join(PLANNER_SRC, file)), file).not.toMatch(/\bDate\b/);
    }
  });

  it('imports only relative modules, @coach/shared, @coach/fitness and vitest in tests', () => {
    const seamSpecifiers = codeSpecifiers(readText(join(PLANNER_SRC, NODE_FS_SEAM_FILE)));
    expect(seamSpecifiers).toContain(NODE_FS_SEAM_SPECIFIER);
    expect(seamSpecifiers.filter((specifier) => specifier.startsWith('node:'))).toEqual([
      NODE_FS_SEAM_SPECIFIER,
    ]);

    for (const file of SRC_FILES) {
      for (const specifier of codeSpecifiers(readText(join(PLANNER_SRC, file)))) {
        if (specifier.startsWith('./') || specifier.startsWith('../')) continue;
        if (file.endsWith('.test.ts') && specifier === 'vitest') continue;
        if (isNodeFsSeam(file, specifier)) continue;
        expect(
          ['@coach/shared', '@coach/fitness'].includes(specifier),
          `${file} imports disallowed specifier "${specifier}"`,
        ).toBe(true);
      }
    }
  });

  it('never imports zod, dexie, hono, a node builtin or another workspace package', () => {
    for (const file of SRC_FILES) {
      for (const specifier of codeSpecifiers(readText(join(PLANNER_SRC, file)))) {
        expect(specifier, `${file} must not import zod`).not.toMatch(/^zod(\/|$)/);
        expect(specifier, `${file} must not import dexie`).not.toMatch(/^dexie$/);
        expect(specifier, `${file} must not import hono`).not.toMatch(/^hono$/);
        if (isNodeFsSeam(file, specifier)) continue;
        expect(specifier, `${file} must not import node:`).not.toMatch(/^node:/);
        if (specifier.startsWith('@coach/')) {
          expect(['@coach/shared', '@coach/fitness']).toContain(specifier);
        }
      }
    }
  });

  it('the AST import scan ignores string-literal payloads but catches real specifiers (bite control)', () => {
    expect(codeSpecifiers("import fs from 'fs';")).toContain('fs');
    expect(codeSpecifiers("export * from 'node:fs';")).toContain('node:fs');
    expect(codeSpecifiers("const fs = require('fs');")).toContain('fs');
    expect(codeSpecifiers("const fs = await import('fs') as typeof import('fs');")).toContain('fs');
    expect(codeSpecifiers('const s = \'require("fs")\';')).toEqual([]);
    expect(codeSpecifiers('const s = "import(\'fs\')";')).toEqual([]);
  });

  it('the two new modules declare no explicit `any`', () => {
    for (const file of ['diff.ts', 'rebaseline.ts', 'diff.test.ts', 'rebaseline.test.ts']) {
      const source = readText(join(PLANNER_SRC, file));
      expect(source, file).not.toMatch(/:\s*any\b/);
      expect(source, file).not.toMatch(/as\s+any\b/);
      expect(source, file).not.toMatch(/<any>/);
      expect(source, file).not.toMatch(/\bany\[\]/);
    }
  });

  it('the barrel stays a relative-only re-export with no dynamic code', () => {
    const source = readText(join(PLANNER_SRC, 'index.ts'));
    expect(/from\s+['"](?:zod|@coach\/|node:)/m.test(source)).toBe(false);
    expect(/require\s*\(/.test(source)).toBe(false);
    expect(/^\s*import\s/m.test(source)).toBe(false);
  });
});

describe('AC-F06-9 / DR-61 N-05 — F06 is output-neutral for generatePlan', () => {
  it('the F05 owner snapshot still matches, so no snapshot regeneration is due', () => {
    const snapshotPath = join(
      REPO_ROOT,
      'tests/phase-04/f05-builtin-template/owner-plan.snapshot.json',
    );
    const snapshot = JSON.parse(readText(snapshotPath)) as { plan: Plan };

    expect(json(ownerPlan())).toBe(json(snapshot.plan));
    expect(json(builtinTemplate())).toBe(json(builtinTemplate()));
  });
});

/* -------------------------------------------------------------------------- */
/* AC-F06-9 — the NODE_ENV x TZ environment matrix                             */
/* -------------------------------------------------------------------------- */

const TSC = join(REPO_ROOT, 'node_modules', '.bin', 'tsc');
const NODE_ENVS: ReadonlyArray<string | null> = [null, 'development', 'test', 'production'];
const TIME_ZONES = ['UTC', 'Australia/Sydney'] as const;
const TIME_ZONE_ALIASES: Readonly<Record<string, readonly string[]>> = {
  UTC: ['UTC', 'Etc/UTC'],
  'Australia/Sydney': ['Australia/Sydney'],
};

let tmpRoot = '';
let compiledRebaseline = '';
let fixturePlan = '';
let fixtureNow = '';

describe('AC-F06-9 — byte-identity across 8 NODE_ENV x TZ combinations', () => {
  beforeAll(() => {
    const plan = ownerPlan();
    fixturePlan = json(plan);
    fixtureNow = midNow(plan);

    tmpRoot = mkdtempSync(join(tmpdir(), 'f06-env-matrix-'));
    expect(existsSync(TSC), `expected ${TSC}`).toBe(true);

    writeFileSync(
      join(tmpRoot, 'tsconfig.json'),
      `${JSON.stringify(
        {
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
          files: [join(REPO_ROOT, 'packages/planner/src/rebaseline.ts')],
        },
        null,
        2,
      )}\n`,
    );

    const compiled = spawnSync(TSC, ['-p', join(tmpRoot, 'tsconfig.json')], {
      encoding: 'utf8',
      cwd: REPO_ROOT,
      timeout: 180_000,
    });
    expect(compiled.status, `${compiled.stdout}${compiled.stderr}`).toBe(0);

    compiledRebaseline = join(tmpRoot, 'out/packages/planner/src/rebaseline.js');
    expect(existsSync(compiledRebaseline), `expected ${compiledRebaseline}`).toBe(true);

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
  }, 240_000);

  afterAll(() => {
    if (tmpRoot !== '') rmSync(tmpRoot, { recursive: true, force: true });
  });

  function childScript(): string {
    return `
const { rebaselinePlan } = require(${JSON.stringify(compiledRebaseline)});
const plan = JSON.parse(${JSON.stringify(fixturePlan)});
const result = rebaselinePlan(plan, ${IMPROVED_VDOT}, ${JSON.stringify(fixtureNow)});
process.stdout.write(
  JSON.stringify({
    newPlan: JSON.stringify(result.newPlan),
    diff: JSON.stringify(result.diff),
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    nodeEnv: typeof process.env.NODE_ENV === 'string' ? process.env.NODE_ENV : null,
  }),
);
`;
  }

  it('all eight combinations produce the same newPlan and diff', () => {
    const script = childScript();
    const observations: Array<{ where: string; stable: string }> = [];
    const expectedResult = rebaselinePlan(ownerPlan(), IMPROVED_VDOT, fixtureNow);
    const expectedPayload = JSON.stringify({
      newPlan: json(expectedResult.newPlan),
      diff: json(expectedResult.diff),
    });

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
          newPlan: string;
          diff: string;
          timeZone: string;
          nodeEnv: string | null;
        };
        expect(TIME_ZONE_ALIASES[timeZone], `TZ did not reach the child`).toContain(
          payload.timeZone,
        );
        expect(payload.nodeEnv, 'NODE_ENV did not reach the child').toBe(nodeEnv);
        expect(payload.newPlan.length).toBeGreaterThan(1000);

        observations.push({
          where: `${timeZone}/${String(nodeEnv)}`,
          stable: JSON.stringify({ newPlan: payload.newPlan, diff: payload.diff }),
        });
      }
    }

    expect(observations).toHaveLength(8);
    for (const observation of observations) {
      expect(observation.stable, `output differs at ${observation.where}`).toBe(expectedPayload);
    }
  }, 240_000);
});
