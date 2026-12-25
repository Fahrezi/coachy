/**
 * F07 — Source-scan guards for `review/enums.ts` and
 * `review/translation.en.ts` (REQ-F07-1..8, AC-F07-7, AC-F07-8, AC-F07-9).
 *
 * Read-only static checks the runtime tests cannot express:
 *   - AC-F07-7 / REQ-F07-6: `enums.ts` carries ids, numeric ranges, schemas and
 *     the version only — no English label/tip text and no English sentence;
 *   - AC-F07-7 / REQ-F07-7: no `'A' | 'B' | 'C'` literal, no `no_equipment`
 *     literal and no strength template/skip schema re-declared or re-exported;
 *   - REQ-F07-2: the exact exported value surface + the contracted type aliases;
 *   - `oneToFiveSchema` is defined once and reused by `feltStrengthSchema` and
 *     `sleepQualitySchema`;
 *   - purity: no I/O, network, logging, clock, randomness, `eval`, `Function`,
 *     `console.`, `any`, coercion, defaults, passthrough/loose objects;
 *   - imports are only `zod` or relative modules; no default exports;
 *   - translation text is plain text (no HTML sink in the module);
 *   - the barrel re-exports both new modules;
 *   - colocated test hygiene (no skipped/focused/todo tests).
 *
 * Deterministic, no network. Run: node --test tests/phase-02/f07-*\/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const REPO_ROOT = join(import.meta.dirname, '..', '..', '..');
const SHARED_SRC = join(REPO_ROOT, 'packages', 'shared', 'src');
const REVIEW_DIR = join(SHARED_SRC, 'review');
const ENUMS_MODULE = join(REVIEW_DIR, 'enums.ts');
const TRANSLATION_MODULE = join(REVIEW_DIR, 'translation.en.ts');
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

const readRaw = (path) => readFileSync(path, 'utf8');
const readSource = (path) => stripComments(readRaw(path));

/** Relative paths (under `packages/shared/src`) whose code matches `pattern`. */
function modulesMatching(pattern) {
  return listSourceModules().filter((relative) =>
    pattern.test(readSource(join(SHARED_SRC, relative))),
  );
}

/** The `export const/let/var/function/class` identifiers declared by a module. */
function exportedValues(path) {
  return [...readSource(path).matchAll(/^export\s+(?:const|let|var|function|class)\s+(\w+)/gm)]
    .map((match) => match[1])
    .sort();
}

/** The `export type` identifiers declared by a module. */
function exportedTypes(path) {
  return [...readSource(path).matchAll(/^export\s+type\s+(\w+)/gm)].map((match) => match[1]).sort();
}

/** All single/double/backtick-quoted string literals in comment-stripped code. */
function stringLiterals(source) {
  const code = stripComments(source);
  return [...code.matchAll(/(['"`])((?:\\.|(?!\1)[^\\])*)\1/g)].map((match) => match[2]);
}

const EXPECTED_CONSTANTS = [
  'BODY_AREAS',
  'CHALLENGE_IDS',
  'COMPLETION_REASONS',
  'COMPLETION_VALUES',
  'EXTRA_SETS_POSSIBLE_VALUES',
  'FELT_STRENGTH_IDS',
  'FELT_STRENGTH_VALUES',
  'LEG_SORENESS_VALUES',
  'NEXT_DAY_AREAS',
  'PAIN_CHARACTERS',
  'PAIN_EFFECTS',
  'PAIN_LABELS',
  'PAIN_SIDES',
  'PAIN_WHEN',
  'REPS_IN_RESERVE_VALUES',
  'REVIEW_ENUMS_SCHEMA_VERSION',
  'RPE_DESCRIPTORS',
  'STRENGTH_CHALLENGE_IDS',
  'STRENGTH_DIFFICULTY_VALUES',
  'STRENGTH_FORM_VALUES',
  'TANK_VALUES',
];

const EXPECTED_SCHEMAS = [
  'bodyAreaSchema',
  'challengeIdSchema',
  'completionReasonSchema',
  'completionValueSchema',
  'extraSetsPossibleSchema',
  'feltStrengthSchema',
  'legSorenessSchema',
  'nextDayAreaSchema',
  'oneToFiveSchema',
  'painCharacterSchema',
  'painEffectSchema',
  'painLabelSchema',
  'painSideSchema',
  'painWhenSchema',
  'repsInReserveSchema',
  'rpeSchema',
  'sleepQualitySchema',
  'strengthChallengeIdSchema',
  'strengthDifficultySchema',
  'strengthFormSchema',
  'tankSchema',
];

const EXPECTED_VALUES = [
  ...EXPECTED_CONSTANTS,
  ...EXPECTED_SCHEMAS,
  'REVIEW_ENUMS',
  'describeRpe',
].sort();

/** The §2.3 challenge table verbatim (labels + tips) — must live only in the translation file. */
const CHALLENGE_LABELS_AND_TIPS = [
  'Legs felt heavy',
  'Check strength timing and sleep; keep easy runs truly easy',
  'Breathing or heart rate too high',
  'Slow down; easy pace should allow full sentences',
  "Couldn't hold the target pace",
  'Targets may be too fast; consider a lower target or a time trial',
  'Pace felt too easy',
  'Do not speed up on your own; a new race or time trial result updates the paces',
  'Heat or humidity',
  'Run earlier, hydrate, and slow down on hot days',
  'Side stitch',
  'Check breathing rhythm and recent food and drink timing',
  'Stomach or GI problems',
  'Practice fueling in training; avoid new foods before key runs',
  'Low energy or hit the wall',
  'Eat before long runs and fuel during runs of 18 km or more',
  'Thirsty or dehydrated',
  'Start hydrated; carry water on long runs',
  'Mentally hard or unmotivated',
  'Break the run into parts; plan routes and company',
  'Poor sleep or high stress',
  'Treat the next quality session as optional if this repeats',
  'Hills or rough terrain',
  'Judge effort, not pace, on hills',
  'Traffic or crowds',
  'Prefer car-free roads for quality runs where possible',
  'Shoes, gear, or blisters',
  'Check shoe fit and age; test gear before long runs',
  'Rushed or short on time',
  'Move the session or shorten it deliberately',
  'Other (use the note)',
];

/** Spec-printed §2.1/§2.2 labels (single-word labels included). */
const SPEC_LABELS = [
  'Very weak',
  'Weak',
  'OK',
  'Strong',
  'Very strong',
  'very easy',
  'easy',
  'moderate',
  'hard',
  'very hard',
  'maximal',
  'None',
  'Mild',
  'Moderate',
  'Heavy',
  'No',
  'A little',
  'Plenty',
  'No pain',
  'Slight niggle',
  'Pain',
];

describe('F07 modules exist and export exactly the contracted surface', () => {
  it('review/enums.ts and review/translation.en.ts exist', () => {
    assert.ok(existsSync(ENUMS_MODULE), 'missing packages/shared/src/review/enums.ts');
    assert.ok(
      existsSync(TRANSLATION_MODULE),
      'missing packages/shared/src/review/translation.en.ts',
    );
  });

  it('enums.ts declares exactly the 44 contracted runtime values', () => {
    assert.deepStrictEqual(exportedValues(ENUMS_MODULE), EXPECTED_VALUES);
    assert.equal(EXPECTED_CONSTANTS.length, 21);
    assert.equal(EXPECTED_SCHEMAS.length, 21);
    assert.equal(EXPECTED_VALUES.length, 44);
  });

  it('translation.en.ts declares exactly REVIEW_TRANSLATION_EN', () => {
    assert.deepStrictEqual(exportedValues(TRANSLATION_MODULE), ['REVIEW_TRANSLATION_EN']);
  });

  it('enums.ts declares the contracted type aliases', () => {
    const types = exportedTypes(ENUMS_MODULE);
    const required = [
      'BodyArea',
      'ChallengeId',
      'CompletionReason',
      'CompletionValue',
      'FeltStrengthId',
      'NextDayArea',
      'PainCharacter',
      'PainEffect',
      'PainLabel',
      'PainSide',
      'PainWhen',
      'RpeDescriptorId',
      'StrengthChallengeId',
      'StrengthDifficulty',
      'StrengthForm',
    ];
    for (const name of required) {
      assert.ok(types.includes(name), `enums.ts must declare the ${name} type alias`);
    }
    assert.ok(
      types.includes('TankId') || types.includes('TankValue'),
      'enums.ts must declare the tank type alias (TankId or TankValue)',
    );
  });

  it('no F07 module default-exports or re-exports another package', () => {
    for (const [name, path] of [
      ['enums.ts', ENUMS_MODULE],
      ['translation.en.ts', TRANSLATION_MODULE],
    ]) {
      const code = readSource(path);
      assert.equal(/\bexport\s+default\b/.test(code), false, `${name} must not default-export`);
      assert.equal(/from\s+['"]@coach\//.test(code), false, `${name} must not import a package`);
      assert.equal(/from\s+['"]node:/.test(code), false, `${name} must not import a node builtin`);
    }
  });
});

describe('AC-F07-7 / REQ-F07-6 — no English label or tip text in enums.ts', () => {
  it('no string literal in enums.ts equals a spec label or tip', () => {
    const literals = new Set(stringLiterals(ENUMS_MODULE));
    const forbidden = [...CHALLENGE_LABELS_AND_TIPS, ...SPEC_LABELS];
    for (const text of forbidden) {
      assert.equal(
        literals.has(text),
        false,
        `enums.ts must not contain the label/tip literal "${text}"`,
      );
    }
  });

  it('no string literal in enums.ts contains a sentence/space (ids and ranges only)', () => {
    const withSpace = stringLiterals(ENUMS_MODULE).filter((literal) => /\s/.test(literal));
    assert.deepStrictEqual(
      withSpace,
      [],
      `enums.ts must not carry prose string literals: ${JSON.stringify(withSpace)}`,
    );
  });

  it('enums.ts raw source (comments included) quotes no challenge label or tip', () => {
    const raw = readRaw(ENUMS_MODULE);
    for (const text of CHALLENGE_LABELS_AND_TIPS) {
      assert.equal(raw.includes(text), false, `enums.ts must not quote "${text}" in comments`);
    }
    for (const text of SPEC_LABELS.filter((label) => /\s/.test(label))) {
      assert.equal(raw.includes(text), false, `enums.ts must not quote "${text}" in comments`);
    }
  });

  it('enums.ts declares no strength template or skip-reason literals (REQ-F07-7)', () => {
    const raw = readRaw(ENUMS_MODULE);
    const code = readSource(ENUMS_MODULE);
    assert.equal(
      /\[\s*['"]A['"]\s*,\s*['"]B['"]\s*,\s*['"]C['"]\s*\]/.test(code),
      false,
      'enums.ts must not re-declare the A/B/C template literal',
    );
    assert.equal(
      /['"]A['"]\s*\|\s*['"]B['"]\s*\|\s*['"]C['"]/.test(code),
      false,
      'enums.ts must not re-declare the A|B|C template union',
    );
    for (const literal of ['no_equipment', 'strengthTemplateSchema', 'strengthSkipReasonSchema']) {
      assert.equal(raw.includes(literal), false, `enums.ts must not mention ${literal}`);
    }
  });

  it('the A/B/C template literal is still defined only in domain/strength.ts', () => {
    // DR-135 C (QA-only exact re-pin, B-11-02): packages/shared/src/demo/generator.ts is the
    // allow-listed consumer of the template order literal (reads it; never re-declares the enum
    // or the union). The exact array keeps the bite: any third site fails.
    assert.deepStrictEqual(modulesMatching(/\[\s*'A'\s*,\s*'B'\s*,\s*'C'\s*\]/), [
      'demo/generator.ts',
      'domain/strength.ts',
    ]);
  });

  it('oneToFiveSchema is defined once and reused by feltStrengthSchema and sleepQualitySchema', () => {
    assert.deepStrictEqual(modulesMatching(/export\s+const\s+oneToFiveSchema\b/), [
      'review/enums.ts',
    ]);
    const code = readSource(ENUMS_MODULE);
    assert.match(code, /export\s+const\s+oneToFiveSchema\s*[:=]/);
    assert.match(
      code,
      /export\s+const\s+feltStrengthSchema\s*[:=][^;]*oneToFiveSchema/,
      'feltStrengthSchema must be defined from oneToFiveSchema',
    );
    assert.match(
      code,
      /export\s+const\s+sleepQualitySchema\s*[:=][^;]*oneToFiveSchema/,
      'sleepQualitySchema must be defined from oneToFiveSchema',
    );
  });
});

describe('DR-17 — no forbidden zod form or TypeScript suppression', () => {
  const FORBIDDEN_FORMS = [
    [/\.passthrough\s*\(/, '.passthrough()'],
    [/\.strip\s*\(/, '.strip()'],
    [/\.loose\s*\(/, '.loose()'],
    [/\.catchall\s*\(/, '.catchall()'],
    [/\bz\.object\s*\(/, 'z.object()'],
    [/zod\/mini/, 'zod/mini'],
    [/z\.coerce\b/, 'z.coerce'],
    [/\.default\s*\(/, '.default()'],
    [/(?::\s*any\b|\bas\s+any\b|<any>|any\[\])/, 'explicit any'],
    [/@ts-ignore|@ts-expect-error|@ts-nocheck/, 'typescript suppression comment'],
  ];

  for (const [name, path] of [
    ['enums.ts', ENUMS_MODULE],
    ['translation.en.ts', TRANSLATION_MODULE],
  ]) {
    it(`${name} uses no forbidden zod form, any or suppression`, () => {
      const code = readSource(path);
      for (const [pattern, label] of FORBIDDEN_FORMS) {
        assert.equal(pattern.test(code), false, `${name} must not contain ${label}`);
      }
    });
  }

  it('enums.ts uses no coercion and derives numeric schemas from the constants', () => {
    const code = readSource(ENUMS_MODULE);
    assert.equal(/z\.coerce/.test(code), false, 'no numeric coercion from strings');
    assert.equal(/\.transform\s*\(/.test(code), false, 'no transform on enum schemas');
  });
});

describe('purity and plain-text safety', () => {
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

  const EXECUTION_PATHS = [
    [/\beval\s*\(/, 'eval('],
    [/\bnew\s+Function\s*\(/, 'new Function('],
    [/\bFunction\s*\(/, 'Function('],
    [/\brequire\s*\(/, 'require('],
    [/\bimport\s*\(/, 'dynamic import('],
    [/\bvm\s*\./, 'vm module usage'],
  ];

  for (const [name, path] of [
    ['enums.ts', ENUMS_MODULE],
    ['translation.en.ts', TRANSLATION_MODULE],
  ]) {
    it(`${name} imports only zod or relative modules`, () => {
      const code = readSource(path);
      const specifiers = [
        ...code.matchAll(/^\s*import\s[^;]*?from\s+['"]([^'"]+)['"]/gm),
        ...code.matchAll(/^\s*export\s[^;]*?from\s+['"]([^'"]+)['"]/gm),
      ].map((match) => match[1]);

      for (const specifier of specifiers) {
        assert.ok(
          specifier === 'zod' || specifier.startsWith('./') || specifier.startsWith('../'),
          `${name}: import "${specifier}" is neither zod nor a relative module`,
        );
      }
    });

    it(`${name} performs no I/O, logging, clock, randomness or code execution`, () => {
      const code = readSource(path);
      for (const [pattern, label] of [...FORBIDDEN, ...EXECUTION_PATHS]) {
        assert.equal(pattern.test(code), false, `${name} must not use ${label}`);
      }
    });
  }

  it('translation.en.ts contains no HTML/markup sink (values are plain text)', () => {
    const raw = readRaw(TRANSLATION_MODULE);
    const code = readSource(TRANSLATION_MODULE);
    for (const pattern of [
      /dangerouslySetInnerHTML/,
      /innerHTML/,
      /outerHTML/,
      /insertAdjacentHTML/,
      /document\.write/,
      /eval\s*\(/,
    ]) {
      assert.equal(pattern.test(raw), false, `translation.en.ts must not match ${pattern}`);
    }
    assert.equal(
      /['"`][^'"`]*<\/?[a-z][a-z0-9]*[\s>]/i.test(code),
      false,
      'translation.en.ts must not contain HTML tags in its strings',
    );
  });

  it('translation.en.ts imports nothing from the barrel or other packages', () => {
    const code = readSource(TRANSLATION_MODULE);
    assert.equal(/from\s+['"]\.\.\/index['"]/.test(code), false);
    assert.equal(/from\s+['"]@coach\//.test(code), false);
  });
});

describe('REQ-F07-8 — the barrel re-exports both new modules', () => {
  const source = readRaw(BARREL);

  it('index.ts re-exports ./review/enums and ./review/translation.en', () => {
    assert.match(source, /export\s+\*\s+from\s+['"]\.\/review\/enums['"]\s*;?/);
    assert.match(source, /export\s+\*\s+from\s+['"]\.\/review\/translation\.en['"]\s*;?/);
  });

  it('index.ts still carries no import statement and no default export', () => {
    assert.equal(/^\s*import\s/m.test(source), false, 'the barrel must not import anything');
    assert.equal(/export\s+default\b/.test(source), false, 'the barrel must not default-export');
  });
});

describe('colocated F07 tests hygiene', () => {
  it('both colocated test files exist and are not skipped/focused/todo', () => {
    for (const file of ['review/enums.test.ts', 'review/translation.en.test.ts']) {
      const path = join(SHARED_SRC, file);
      assert.ok(existsSync(path), `missing colocated test ${file}`);
      const source = readFileSync(path, 'utf8');
      assert.equal(
        /\b(?:it|test|describe)\.(?:skip|only|todo)\b/.test(source),
        false,
        `${file} contains a skipped/focused/todo test`,
      );
      assert.match(source, /expect\s*\(/, `${file} must assert with expect()`);
    }
  });
});
