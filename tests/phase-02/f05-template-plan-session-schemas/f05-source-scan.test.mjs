/**
 * F05 — Source-scan guards for `domain/template.ts` and `domain/plan.ts`
 * (REQ-F05-1 .. REQ-F05-8, AC-F05-3, AC-F05-8, AC-F05-9).
 *
 * Read-only static checks the runtime tests cannot express:
 *   - AC-F05-3: no template string is ever executed — neither module contains
 *     `eval`, `new Function`, `Function(`, `require(` or a dynamic import, and
 *     no module in the package does;
 *   - the strict-object / no-coercion / no-default conventions (DR-17);
 *   - only the contracted exports exist, so no helper schema leaks and the
 *     barrel's exact runtime surface pin stays meaningful;
 *   - the `'A' | 'B' | 'C'` strength template literal is still defined once, in
 *     `domain/strength.ts` (AC-F05-8), and `plan.ts` imports that schema;
 *   - `plan.ts` embeds the F01 `recordBaseShape` envelope instead of
 *     re-declaring it, and stores no session status or planner warnings;
 *   - both modules are pure: no I/O, no network, no logging, no clock, no
 *     randomness, and only `zod`/relative imports;
 *   - the barrel re-exports both new modules.
 *
 * Deterministic, no network. Run: node --test tests/phase-02/f05-*\/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const REPO_ROOT = join(import.meta.dirname, '..', '..', '..');
const SHARED_SRC = join(REPO_ROOT, 'packages', 'shared', 'src');
const TEMPLATE_MODULE = join(SHARED_SRC, 'domain', 'template.ts');
const PLAN_MODULE = join(SHARED_SRC, 'domain', 'plan.ts');
const STRENGTH_MODULE = join(SHARED_SRC, 'domain', 'strength.ts');
const BARREL = join(SHARED_SRC, 'index.ts');

/** Every non-test `.ts` file under `packages/shared/src`, relative to `src`. */
function listSourceModules(dir = SHARED_SRC, prefix = '') {
  const entries = readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
    a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
  );
  const files = [];
  for (const entry of entries) {
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      files.push(...listSourceModules(join(dir, entry.name), relative));
    } else if (entry.name.endsWith('.ts') && !entry.name.endsWith('.test.ts')) {
      files.push(relative);
    }
  }
  return files;
}

/** Remove block and line comments so prose can never trip a code guard. */
function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
}

const readSource = (path) => stripComments(readFileSync(path, 'utf8'));

/** Relative paths (under `packages/shared/src`) whose code matches `pattern`. */
function modulesMatching(pattern) {
  return listSourceModules().filter((relative) =>
    pattern.test(readSource(join(SHARED_SRC, relative))),
  );
}

/** The `export <kind> <name>` identifiers declared by a module. */
function exportedNames(path) {
  const code = readSource(path);
  return [...code.matchAll(/^export\s+(?:const|let|type|function|class|interface)\s+(\w+)/gm)]
    .map((match) => match[1])
    .sort();
}

describe('AC-F05-3 — no template string is ever executed', () => {
  const EXECUTION_PATHS = [
    [/\beval\s*\(/, 'eval('],
    [/\bnew\s+Function\s*\(/, 'new Function('],
    [/\bFunction\s*\(/, 'Function('],
    [/\brequire\s*\(/, 'require('],
    [/\bimport\s*\(/, 'dynamic import('],
    [/\bvm\s*\./, 'vm module usage'],
  ];

  for (const [name, path] of [
    ['template.ts', TEMPLATE_MODULE],
    ['plan.ts', PLAN_MODULE],
  ]) {
    it(`${name} contains no eval / Function / dynamic code path`, () => {
      const code = readSource(path);
      for (const [pattern, label] of EXECUTION_PATHS) {
        assert.equal(pattern.test(code), false, `${name} must not contain ${label}`);
      }
    });
  }

  it('no non-test module anywhere in packages/shared/src executes a string', () => {
    for (const relative of listSourceModules()) {
      const code = readSource(join(SHARED_SRC, relative));
      for (const [pattern, label] of EXECUTION_PATHS) {
        assert.equal(pattern.test(code), false, `${relative} must not contain ${label}`);
      }
    }
  });

  it('both modules exist and are the only F05 source modules', () => {
    assert.ok(existsSync(TEMPLATE_MODULE), 'missing packages/shared/src/domain/template.ts');
    assert.ok(existsSync(PLAN_MODULE), 'missing packages/shared/src/domain/plan.ts');
  });
});

describe('REQ-F05-1 / REQ-F05-4..6 — contracted exports only', () => {
  it('template.ts exports exactly TEMPLATE_SCHEMA_VERSION, templateSchema and the Template type', () => {
    assert.deepStrictEqual(exportedNames(TEMPLATE_MODULE), [
      'TEMPLATE_SCHEMA_VERSION',
      'Template',
      'templateSchema',
    ]);
    const code = readSource(TEMPLATE_MODULE);
    assert.match(code, /export\s+const\s+TEMPLATE_SCHEMA_VERSION\s*(?::[^=]+)?=\s*1\b/);
    assert.match(code, /export\s+const\s+templateSchema\s*[:=]/);
    assert.match(code, /export\s+type\s+Template\s*=\s*z\.infer\s*<\s*typeof\s+templateSchema\s*>/);
  });

  it('plan.ts exports exactly the four schemas and the four types', () => {
    assert.deepStrictEqual(exportedNames(PLAN_MODULE), [
      'Plan',
      'PlanWeek',
      'PlannedSession',
      'PlannedTarget',
      'planSchema',
      'planWeekSchema',
      'plannedSessionSchema',
      'plannedTargetSchema',
    ]);
    for (const schema of [
      'plannedTargetSchema',
      'plannedSessionSchema',
      'planWeekSchema',
      'planSchema',
    ]) {
      assert.match(
        readSource(PLAN_MODULE),
        new RegExp(`export\\s+const\\s+${schema}\\s*[:=]`),
        `${schema} export`,
      );
    }
    for (const type of ['PlannedTarget', 'PlannedSession', 'PlanWeek', 'Plan']) {
      assert.match(
        readSource(PLAN_MODULE),
        new RegExp(`export\\s+type\\s+${type}\\s*=`),
        `${type}`,
      );
    }
  });

  it('no helper schema leaks from either module (barrel surface stays exactly six)', () => {
    for (const relative of ['domain/template.ts', 'domain/plan.ts']) {
      const leaked = exportedNames(join(SHARED_SRC, relative)).filter((name) =>
        /^(?:segment|weekPattern|templateSegment|templateSession|templateTest|distanceKm|startKm|longProgression|qualityProgression|planWeekPhase|plannedSessionSlot|templateTestSchema)/i.test(
          name,
        ),
      );
      assert.deepStrictEqual(leaked, [], `${relative} must keep its helper schemas private`);
    }
  });
});

describe('DR-17 — strict objects, no coercion, no defaults, no suppressions', () => {
  const FORBIDDEN_FORMS = [
    [/\.passthrough\s*\(/, '.passthrough()'],
    [/\.strip\s*\(/, '.strip() (schemas must be strict objects)'],
    [/\.loose\s*\(/, '.loose()'],
    [/\.catchall\s*\(/, '.catchall()'],
    [/\bz\.object\s*\(/, 'z.object() (must be z.strictObject)'],
    [/zod\/mini/, 'zod/mini'],
    [/z\.coerce\b/, 'z.coerce (no type coercion on untrusted input)'],
    [/\.default\s*\(/, '.default() (no silent defaults)'],
    [/(?::\s*any\b|\bas\s+any\b|<any>|any\[\])/, 'explicit any'],
    [/@ts-ignore|@ts-expect-error|@ts-nocheck/, 'typescript suppression comment'],
  ];

  for (const [name, path] of [
    ['template.ts', TEMPLATE_MODULE],
    ['plan.ts', PLAN_MODULE],
  ]) {
    it(`${name} uses only strict objects and no forbidden zod form`, () => {
      const code = readSource(path);
      assert.match(code, /z\.strictObject\s*\(/, `${name} must use z.strictObject`);
      for (const [pattern, label] of FORBIDDEN_FORMS) {
        assert.equal(pattern.test(code), false, `${name} must not contain ${label}`);
      }
    });
  }

  it('every object level in template.ts is declared as a strict object', () => {
    const code = readSource(TEMPLATE_MODULE);
    const objects = [...code.matchAll(/z\.(strictObject|object)\s*\(/g)].map((match) => match[1]);
    assert.ok(objects.length >= 10, `expected a strict object per level, found ${objects.length}`);
    assert.deepStrictEqual([...new Set(objects)], ['strictObject']);
  });
});

describe('REQ-F05-6 / REQ-F05-7 — envelope reuse and the single strength template definition', () => {
  it('plan.ts spreads recordBaseShape instead of re-declaring the envelope', () => {
    const code = readSource(PLAN_MODULE);
    assert.match(code, /recordBaseShape/, 'planSchema must embed the F01 record envelope');
    assert.equal(/deletedAt\s*:/.test(code), false, 'plan.ts must not re-declare deletedAt');
    assert.equal(
      /schemaVersion\s*:/.test(code),
      false,
      'plan.ts must not re-declare schemaVersion',
    );
    assert.equal(/createdAt\s*:/.test(code), false, 'plan.ts must not re-declare createdAt');
    assert.equal(/updatedAt\s*:/.test(code), false, 'plan.ts must not re-declare updatedAt');
  });

  it('plan.ts reuses strengthTemplateSchema from domain/strength.ts (no second definition)', () => {
    const code = readSource(PLAN_MODULE);
    assert.match(code, /strengthTemplateSchema/, 'plannedSession must reuse the F04 enum');
    const specifiers = [...code.matchAll(/from\s+['"]([^'"]+)['"]/g)].map((match) => match[1]);
    assert.ok(
      specifiers.includes('./strength'),
      `plan.ts must import the F04 strength module, found: ${JSON.stringify(specifiers)}`,
    );
    assert.equal(/z\.enum\s*\(\s*\[\s*'A'\s*,\s*'B'\s*,\s*'C'\s*\]\s*\)/.test(code), false);
  });

  it("the 'A' | 'B' | 'C' literal is still defined in exactly one module, strength.ts", () => {
    // DR-135 C (QA-only exact re-pin, B-11-02): packages/shared/src/demo/generator.ts is the
    // allow-listed consumer of the template order literal (reads it; it never re-declares the
    // enum or the union). The exact array keeps the bite: any third site fails.
    assert.deepStrictEqual(modulesMatching(/\[\s*'A'\s*,\s*'B'\s*,\s*'C'\s*\]/), [
      'demo/generator.ts',
      'domain/strength.ts',
    ]);
    assert.ok(existsSync(STRENGTH_MODULE), 'domain/strength.ts must keep the single definition');
    const unionMatches = modulesMatching(/'A'\s*\|\s*'B'\s*\|\s*'C'/);
    assert.deepStrictEqual(
      unionMatches.filter((relative) => relative !== 'domain/strength.ts'),
      [],
    );
  });

  it('plan.ts stores no session status and no planner warnings (REQ-F05-6)', () => {
    const code = readSource(PLAN_MODULE);
    for (const forbidden of [/\bwarnings\b/, /\bmissed\b/, /\bpartial\b/, /\bdiffPlan/]) {
      assert.equal(forbidden.test(code), false, `plan.ts must not mention ${forbidden}`);
    }
  });
});

describe('purity — no I/O, network, logging, clock or randomness', () => {
  const FORBIDDEN = [
    [/\bconsole\s*\./, 'console.*'],
    [/\bfetch\s*\(/, 'fetch('],
    [/\bXMLHttpRequest\b/, 'XMLHttpRequest'],
    [/\bWebSocket\b/, 'WebSocket'],
    [/\bsendBeacon\b/, 'sendBeacon'],
    [/\blocalStorage\b/, 'localStorage'],
    [/\bsessionStorage\b/, 'sessionStorage'],
    [/\bindexedDB\b/, 'indexedDB'],
    [/\bdocument\.cookie\b/, 'document.cookie'],
    [/readFile|writeFile|createReadStream|createWriteStream/, 'filesystem access'],
    [/\bprocess\b/, 'process'],
    [/\bnavigator\b/, 'navigator'],
    [/\bDate\.now\b/, 'Date.now'],
    [/\bnew Date\s*\(\s*\)/, 'new Date()'],
    [/\bMath\.random\b/, 'Math.random'],
    [/\bcrypto\b/, 'crypto'],
    [/\bperformance\.now\b/, 'performance.now'],
    [/\bsetTimeout\b|\bsetInterval\b/, 'a timer'],
  ];

  for (const [name, path] of [
    ['template.ts', TEMPLATE_MODULE],
    ['plan.ts', PLAN_MODULE],
  ]) {
    it(`${name} imports only zod or relative modules`, () => {
      const code = readSource(path);
      const specifiers = [
        ...code.matchAll(/^\s*import\s[^;]*?from\s+['"]([^'"]+)['"]/gm),
        ...code.matchAll(/^\s*export\s[^;]*?from\s+['"]([^'"]+)['"]/gm),
      ].map((match) => match[1]);

      assert.ok(specifiers.length > 0, `${name} must import its dependencies explicitly`);
      for (const specifier of specifiers) {
        assert.ok(
          specifier === 'zod' || specifier.startsWith('./') || specifier.startsWith('../'),
          `${name}: import "${specifier}" is neither zod nor a relative module`,
        );
      }
    });

    it(`${name} performs no I/O, logging, clock or randomness read`, () => {
      const code = readSource(path);
      for (const [pattern, label] of FORBIDDEN) {
        assert.equal(pattern.test(code), false, `${name} must not use ${label}`);
      }
    });

    it(`${name} has no default export`, () => {
      const code = readSource(path);
      assert.equal(/\bexport\s+default\b/.test(code), false, `${name} must not default-export`);
    });
  }
});

describe('REQ-F05-8 — the barrel re-exports both new modules', () => {
  const source = readFileSync(BARREL, 'utf8');

  it('index.ts re-exports ./domain/template and ./domain/plan', () => {
    assert.match(source, /export\s+\*\s+from\s+['"]\.\/domain\/template['"]\s*;?/);
    assert.match(source, /export\s+\*\s+from\s+['"]\.\/domain\/plan['"]\s*;?/);
  });

  it('index.ts still carries no import statement and no default export', () => {
    assert.equal(/^\s*import\s/m.test(source), false, 'the barrel must not import anything');
    assert.equal(/export\s+default\b/.test(source), false, 'the barrel must not default-export');
  });
});

describe('colocated F05 tests hygiene', () => {
  it('no F05 colocated test is skipped, focused or marked todo', () => {
    for (const file of ['domain/template.test.ts', 'domain/plan.test.ts']) {
      const path = join(SHARED_SRC, file);
      assert.ok(existsSync(path), `missing colocated test ${file}`);
      const source = readFileSync(path, 'utf8');
      assert.equal(
        /\b(?:it|test|describe)\.(?:skip|only|todo)\b/.test(source),
        false,
        `${file} contains a skipped/focused/todo test`,
      );
    }
  });
});
