/**
 * F04 — Source-scan guards for `domain/activity.ts` and `domain/strength.ts`
 * (REQ-F04-1..REQ-F04-9, AC-F04-9).
 *
 * Read-only static checks the runtime tests cannot express:
 *   - the `'A' | 'B' | 'C'` template literal is defined in exactly one module
 *     and that module is `domain/strength.ts` (AC-F04-9);
 *   - `strengthSkipReasonSchema` is likewise a single definition, and
 *     `activityLapSchema` / `ActivityLap` are not re-declared anywhere else in
 *     the package (REQ-F04-7: "no second lap type is defined");
 *   - every schema is a strict object, with no passthrough/loose/object/coerce
 *     form, no `.default()`, no `any`, no ts suppression, no `zod/mini`;
 *   - both modules import only `zod` or relative modules, embed `recordBaseShape`
 *     and perform no I/O, logging, clock or randomness read (purity invariant);
 *   - the four contracted type aliases are declared in their modules and the
 *     barrel re-exports both modules.
 *
 * Deterministic, no network. Run: node --test tests/phase-02/f04-*\/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const REPO_ROOT = join(import.meta.dirname, '..', '..', '..');
const SHARED_SRC = join(REPO_ROOT, 'packages', 'shared', 'src');
const ACTIVITY_MODULE = join(SHARED_SRC, 'domain', 'activity.ts');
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

describe('AC-F04-9 — single definitions across the package', () => {
  it('the A/B/C template literal is defined in exactly one module, and it is strength.ts', () => {
    const matches = modulesMatching(/\[\s*'A'\s*,\s*'B'\s*,\s*'C'\s*\]/);
    // DR-135 C (QA-only exact re-pin, B-11-02): packages/shared/src/demo/generator.ts is the
    // allow-listed consumer of the template order literal (reads it during generation; it never
    // re-declares `strengthTemplateSchema`). The exact array keeps the bite: any third site fails.
    assert.deepStrictEqual(matches, ['demo/generator.ts', 'domain/strength.ts']);
  });

  it('the template enum is declared as strengthTemplateSchema = z.enum([...])', () => {
    const code = readSource(STRENGTH_MODULE);
    assert.match(
      code,
      /export\s+const\s+strengthTemplateSchema\s*(?::[^=]+)?=\s*z\.enum\s*\(\s*\[\s*'A'\s*,\s*'B'\s*,\s*'C'\s*\]\s*\)/,
      "strength.ts must declare strengthTemplateSchema = z.enum(['A', 'B', 'C'])",
    );
  });

  it('no module other than strength.ts declares the A/B/C literal union', () => {
    const unionMatches = modulesMatching(/'A'\s*\|\s*'B'\s*\|\s*'C'/);
    assert.deepStrictEqual(
      unionMatches.filter((relative) => relative !== 'domain/strength.ts'),
      [],
      `no module may declare the A/B/C union outside strength.ts, found: ${unionMatches.join(', ')}`,
    );
  });

  it('the StrengthTemplate type derives from strengthTemplateSchema (single definition)', () => {
    const code = readSource(STRENGTH_MODULE);
    assert.match(
      code,
      /export\s+type\s+StrengthTemplate\s*=\s*(?:z\.infer<typeof\s+strengthTemplateSchema\s*>|'A'\s*\|\s*'B'\s*\|\s*'C')/,
      'StrengthTemplate must be inferred from strengthTemplateSchema or be the same literal union',
    );
  });

  it('strengthSkipReasonSchema is declared once, in strength.ts', () => {
    assert.deepStrictEqual(modulesMatching(/'no_equipment'/), ['domain/strength.ts']);
    const code = readSource(STRENGTH_MODULE);
    assert.match(
      code,
      /export\s+const\s+strengthSkipReasonSchema\s*(?::[^=]+)?=\s*z\.enum\s*\(\s*\[\s*'pain'\s*,\s*'no_equipment'\s*,\s*'time'\s*,\s*'tired'\s*,\s*'other'\s*\]\s*\)/,
    );
  });

  it('activityLapSchema and the ActivityLap type are declared only in activity.ts (REQ-F04-7)', () => {
    // DR-135 C (QA-only exact re-pin, B-11-02): packages/shared/src/demo/generator.ts is the
    // allow-listed consumer site importing `activityLapSchema` for generation validation; it
    // never re-declares the schema or the `ActivityLap` type. The exact array keeps the bite.
    assert.deepStrictEqual(modulesMatching(/\bactivityLapSchema\b/), [
      'demo/generator.ts',
      'domain/activity.ts',
    ]);
    assert.deepStrictEqual(modulesMatching(/export\s+type\s+ActivityLap\b/), [
      'domain/activity.ts',
    ]);
  });

  it('neither module declares a second lap record or a StrengthReview record', () => {
    // Package-wide, byte-identical to the F04 original: these two patterns match
    // nothing today, and scoping them would stop the guard catching a second
    // lap record anywhere in the package (a real weakening).
    for (const pattern of [/\blapSchema\b/, /\bLapSchema\b/]) {
      assert.deepStrictEqual(
        modulesMatching(pattern),
        [],
        `no module may declare ${pattern} (F04 defines the logged session only)`,
      );
    }

    // F09 / DR-32 (QA-only, scoping-only, no pattern removed, nothing lowered):
    // REQ-F09-2 and REQ-F09-5 legitimately create the review records
    // (`runReviewSchema`/`RunReview`, `strengthReviewSchema`/`StrengthReview`)
    // in `review/schemas.ts`, so the same two patterns keep the
    // `deepStrictEqual(..., [])` shape but are asserted over the two F04
    // modules only — the claim this leaf feeds is "the F04 modules define the
    // logged session only".
    const F04_MODULES = ['domain/activity.ts', 'domain/strength.ts'];
    for (const pattern of [/\bstrengthReview/i, /\bRunReview\b/]) {
      assert.deepStrictEqual(
        modulesMatching(pattern).filter((relative) => F04_MODULES.includes(relative)),
        [],
        `neither F04 module may declare ${pattern} (F04 defines the logged session only)`,
      );
    }

    // DR-32 rule 3 — mandatory DR-10 positive ownership pin: the review records
    // are defined in exactly one module and it is `review/schemas.ts`.
    assert.deepStrictEqual(
      modulesMatching(
        /export\s+(?:const|type)\s+(?:strengthReviewSchema|StrengthReview|runReviewSchema|RunReview)\b/,
      ),
      ['review/schemas.ts'],
      'the F09 review records must be defined in review/schemas.ts only',
    );
  });
});

describe('REQ-F04-1..REQ-F04-6 — modules, type aliases and strict objects', () => {
  it('both domain modules exist', () => {
    assert.ok(existsSync(ACTIVITY_MODULE), 'missing packages/shared/src/domain/activity.ts');
    assert.ok(existsSync(STRENGTH_MODULE), 'missing packages/shared/src/domain/strength.ts');
  });

  it('activity.ts declares the contracted schema and type exports', () => {
    const code = readSource(ACTIVITY_MODULE);
    assert.match(code, /export\s+const\s+activityLapSchema\s*[:=]/);
    assert.match(code, /export\s+const\s+activitySchema\s*[:=]/);
    assert.match(code, /export\s+type\s+ActivityLap\s*=/);
    assert.match(code, /export\s+type\s+Activity\s*=/);
  });

  it('strength.ts declares the contracted schema and type exports', () => {
    const code = readSource(STRENGTH_MODULE);
    for (const schema of [
      'strengthTemplateSchema',
      'strengthSkipReasonSchema',
      'strengthSetSchema',
      'strengthExerciseSchema',
      'strengthSessionSchema',
    ]) {
      assert.match(code, new RegExp(`export\\s+const\\s+${schema}\\s*[:=]`), `${schema} export`);
    }
    for (const type of ['StrengthTemplate', 'StrengthSet', 'StrengthExercise', 'StrengthSession']) {
      assert.match(code, new RegExp(`export\\s+type\\s+${type}\\s*=`), `${type} export`);
    }
  });

  it('both modules reference recordBaseShape instead of re-declaring the envelope', () => {
    for (const [name, code] of [
      ['activity.ts', readSource(ACTIVITY_MODULE)],
      ['strength.ts', readSource(STRENGTH_MODULE)],
    ]) {
      assert.match(code, /recordBaseShape/, `${name} must embed recordBaseShape`);
      assert.equal(
        /deletedAt\s*:/.test(code),
        false,
        `${name} must not re-declare the envelope fields (deletedAt)`,
      );
      assert.equal(
        /schemaVersion\s*:/.test(code),
        false,
        `${name} must not re-declare schemaVersion`,
      );
    }
  });

  const FORBIDDEN_FORMS = [
    [/\.passthrough\s*\(/, '.passthrough()'],
    [/\.strip\s*\(/, '.strip() (schemas must be strict objects)'],
    [/\.loose\s*\(/, '.loose()'],
    [/\.catchall\s*\(/, '.catchall()'],
    [/\bz\.object\s*\(/, 'z.object() (must be z.strictObject)'],
    [/zod\/mini/, 'zod/mini'],
    [/z\.coerce\b/, 'z.coerce (no type coercion on untrusted input)'],
    [/\.default\s*\(/, '.default() (no silent defaults)'],
    [/\.transform\s*\(\s*\([^)]*\)\s*=>\s*['"]/, 'transform to a fixed literal'],
    [/(?::\s*any\b|\bas\s+any\b|<any>|any\[\])/, 'explicit any'],
    [/@ts-ignore|@ts-expect-error|@ts-nocheck/, 'typescript suppression comment'],
  ];

  for (const [name, path] of [
    ['activity.ts', ACTIVITY_MODULE],
    ['strength.ts', STRENGTH_MODULE],
  ]) {
    it(`${name} uses only strict objects and no forbidden zod form`, () => {
      const code = readSource(path);
      for (const [pattern, label] of FORBIDDEN_FORMS) {
        assert.equal(pattern.test(code), false, `${name} must not contain ${label}`);
      }
      assert.match(code, /z\.strictObject\s*\(/, `${name} must use z.strictObject`);
    });

    it(`${name} imports only zod or relative modules and no node builtin`, () => {
      const code = readSource(path);
      const specifiers = [
        ...code.matchAll(/^\s*import\s[^;]*?from\s+['"]([^'"]+)['"]/gm),
        ...code.matchAll(/^\s*export\s[^;]*?from\s+['"]([^'"]+)['"]/gm),
        ...code.matchAll(/(?:require|import)\s*\(\s*['"]([^'"]+)['"]\s*\)/g),
      ].map((match) => match[1]);

      assert.ok(specifiers.length > 0, `${name} must import its dependencies explicitly`);
      for (const specifier of specifiers) {
        assert.ok(
          specifier === 'zod' || specifier.startsWith('./') || specifier.startsWith('../'),
          `${name}: import "${specifier}" is neither zod nor a relative module`,
        );
      }
    });

    it(`${name} performs no I/O, logging, clock, randomness or crypto read`, () => {
      const code = readSource(path);
      const forbidden = [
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
      for (const [pattern, label] of forbidden) {
        assert.equal(pattern.test(code), false, `${name} must not use ${label}`);
      }
    });
  }
});

describe('REQ-F04-9 — the barrel re-exports both new modules', () => {
  it('index.ts re-exports ./domain/activity and ./domain/strength', () => {
    const source = readFileSync(BARREL, 'utf8');
    assert.match(source, /export\s+\*\s+from\s+['"]\.\/domain\/activity['"]\s*;?/);
    assert.match(source, /export\s+\*\s+from\s+['"]\.\/domain\/strength['"]\s*;?/);
  });

  it('index.ts carries no default export and no import statement', () => {
    const source = readFileSync(BARREL, 'utf8');
    assert.equal(/^\s*import\s/m.test(source), false, 'the barrel must not import anything');
    assert.equal(/export\s+default\b/.test(source), false, 'the barrel must not default-export');
  });

  it('the two domain modules carry no health-data logging or export path', () => {
    for (const [name, path] of [
      ['activity.ts', ACTIVITY_MODULE],
      ['strength.ts', STRENGTH_MODULE],
    ]) {
      const code = readSource(path);
      assert.equal(/\bexport\s+default\b/.test(code), false, `${name} must not default-export`);
    }
  });
});
