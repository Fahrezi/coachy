/**
 * Phase 04 F02 QA acceptance — expression parser/evaluator (REQ-F02-3..6;
 * AC-F02-3, AC-F02-4, AC-F02-5).
 *
 * Written from the feature card before reading the implementation. The card's
 * original AST omitted an arithmetic node while its own grammar required
 * `+ - * /`; DR-53 D amended the contract with the sixth (closed) variant
 * `{ kind: 'binary', operator, left, right }` and ordered QA to pin the AST by
 * DEEP EQUALITY over the closed six-variant union, `binary` nodes included —
 * no normalisation and no "contains a node of this kind" shortcuts. That pin
 * lives in `AC-F02-3 — the contracted AST and grammar` below.
 */
import { describe, expect, it } from 'vitest';

import { PLANNER_LIMITS } from '../../../packages/planner/src/config';
import {
  evaluateExpression,
  parseExpression,
  type ExpressionNode,
  type ExpressionVariables,
} from '../../../packages/planner/src/expression';

const VARIABLES: ExpressionVariables = {
  longestRecentRunKm: 10,
  avgWeeklyKm4w: 25,
  runsPerWeek: 4,
  experienceMonths: 36,
};

const VARIABLE_NAMES = [
  'longestRecentRunKm',
  'avgWeeklyKm4w',
  'runsPerWeek',
  'experienceMonths',
] as const;

const FUNCTIONS = ['max', 'min', 'round'] as const;

function mustParse(source: string): ExpressionNode {
  const result = parseExpression(source);
  expect(result.ok, `expected "${source}" to parse`).toBe(true);
  if (!result.ok) throw new Error(`unexpected rejection of "${source}": ${result.message}`);
  return result.node;
}

function evalOk(source: string, variables: ExpressionVariables = VARIABLES): number {
  return evaluateExpression(mustParse(source), variables);
}

function expectRejected(source: unknown): string {
  let result: ReturnType<typeof parseExpression>;
  expect(() => {
    result = parseExpression(source as string);
  }).not.toThrow();
  expect(result!.ok, `expected ${String(source)} to be rejected`).toBe(false);
  if (result!.ok) return '';
  expect(typeof result!.message).toBe('string');
  expect(result!.message.length).toBeGreaterThan(0);
  return result!.message;
}

function expectRangeError(fn: () => unknown, pattern?: RegExp): RangeError {
  let caught: unknown = undefined;
  let threw = false;
  try {
    fn();
  } catch (error) {
    threw = true;
    caught = error;
  }
  expect(threw, 'expected a RangeError to be thrown').toBe(true);
  expect(caught, 'the thrown value must be a RangeError, not a TypeError or string').toBeInstanceOf(
    RangeError,
  );
  const error = caught as RangeError;
  expect(error.message.length).toBeGreaterThan(0);
  if (pattern) expect(error.message).toMatch(pattern);
  return error;
}

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const nested of Object.values(value as Record<string, unknown>)) {
      deepFreeze(nested);
    }
  }
  return value;
}

interface NodeRecord {
  kind: string;
  [key: string]: unknown;
}

/** Walk any object/array shape collecting the AST node records. */
function collectNodes(value: unknown, out: NodeRecord[] = []): NodeRecord[] {
  if (Array.isArray(value)) {
    for (const entry of value) collectNodes(entry, out);
  } else if (value !== null && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    if (typeof record.kind === 'string') out.push(record as NodeRecord);
    for (const nested of Object.values(record)) collectNodes(nested, out);
  }
  return out;
}

const ALLOWED_KINDS = new Set(['number', 'variable', 'max', 'min', 'round', 'binary']);
const OPERATORS = new Set(['+', '-', '*', '/']);

/** The contracted field set of each of the six closed variants (AC-F02-6). */
const CONTRACTED_FIELDS: Record<string, readonly string[]> = {
  number: ['kind', 'value'],
  variable: ['kind', 'name'],
  max: ['arguments', 'kind'],
  min: ['arguments', 'kind'],
  round: ['arguments', 'kind'],
  binary: ['kind', 'left', 'operator', 'right'],
};

function assertValidAst(node: ExpressionNode): void {
  const records = collectNodes(node);
  expect(records.length).toBeGreaterThan(0);
  for (const record of records) {
    expect(ALLOWED_KINDS.has(record.kind), `unexpected node kind: ${record.kind}`).toBe(true);
    expect(
      Object.keys(record).sort(),
      `unexpected field set on "${record.kind}" (closed contract)`,
    ).toEqual(CONTRACTED_FIELDS[record.kind]);
    if (record.kind === 'number') {
      expect(typeof record.value).toBe('number');
      expect(Number.isFinite(record.value)).toBe(true);
    } else if (record.kind === 'variable') {
      expect(VARIABLE_NAMES).toContain(record.name);
    } else if (record.kind === 'max' || record.kind === 'min') {
      expect(Array.isArray(record.arguments)).toBe(true);
      expect((record.arguments as unknown[]).length).toBeGreaterThanOrEqual(2);
    } else if (record.kind === 'round') {
      expect(Array.isArray(record.arguments)).toBe(true);
      expect((record.arguments as unknown[]).length).toBe(1);
    } else if (record.kind === 'binary') {
      expect(OPERATORS.has(String(record.operator))).toBe(true);
      expect(record.left).toBeTruthy();
      expect(record.right).toBeTruthy();
    }
  }
}

describe('AC-F02-3 — the contracted AST and grammar', () => {
  it('pins max(longestRecentRunKm + 1, 10) by deep equality, binary node included (DR-53 D)', () => {
    // Exact tree, no normalisation: the arithmetic node is part of the
    // contract, so it is asserted field for field.
    expect(mustParse('max(longestRecentRunKm + 1, 10)')).toStrictEqual({
      kind: 'max',
      arguments: [
        {
          kind: 'binary',
          operator: '+',
          left: { kind: 'variable', name: 'longestRecentRunKm' },
          right: { kind: 'number', value: 1 },
        },
        { kind: 'number', value: 10 },
      ],
    });
  });

  it('pins precedence and associativity by structure alone (DR-53 D)', () => {
    // The evaluator applies no precedence rule: these trees are what the
    // parser produced, and evaluation follows the tree.
    const binary = (
      operator: '+' | '-' | '*' | '/',
      left: ExpressionNode,
      right: ExpressionNode,
    ): ExpressionNode => ({ kind: 'binary', operator, left, right });
    const number = (value: number): ExpressionNode => ({ kind: 'number', value });

    expect(mustParse('1 + 2 * 3')).toStrictEqual(
      binary('+', number(1), binary('*', number(2), number(3))),
    );
    expect(mustParse('(1 + 2) * 3')).toStrictEqual(
      binary('*', binary('+', number(1), number(2)), number(3)),
    );
    expect(mustParse('2 + 3 * 4')).toStrictEqual(
      binary('+', number(2), binary('*', number(3), number(4))),
    );
    expect(mustParse('10 - 3 - 2')).toStrictEqual(
      binary('-', binary('-', number(10), number(3)), number(2)),
    );
    expect(mustParse('8 / 4 / 2')).toStrictEqual(
      binary('/', binary('/', number(8), number(4)), number(2)),
    );
    expect(mustParse('2 * -3')).toStrictEqual(binary('*', number(2), number(-3)));
    expect(mustParse('max(1, 2) + 3')).toStrictEqual(
      binary(
        '+',
        {
          kind: 'max',
          arguments: [number(1), number(2)],
        },
        number(3),
      ),
    );
    expect(mustParse('round((1 + 2) * 2.5)')).toStrictEqual({
      kind: 'round',
      arguments: [binary('*', binary('+', number(1), number(2)), number(2.5))],
    });

    // Structure, not an evaluator rule: 2 + 3 * 4 is 14 only because the tree
    // nests the product under the sum, and 8 / 4 / 2 is 1 only because the
    // tree is left-deep.
    expect(evalOk('2 + 3 * 4')).toBe(14);
    expect(evalOk('8 / 4 / 2')).toBe(1);
    expect(mustParse('2 + 3 * 4')).not.toStrictEqual(
      binary('*', number(2), binary('+', number(3), number(4))),
    );
  });

  it('evaluates max(longestRecentRunKm + 1, 10) for the three regimes', () => {
    expect(evalOk('max(longestRecentRunKm + 1, 10)', VARIABLES)).toBe(11);
    expect(evalOk('max(longestRecentRunKm + 1, 10)', { ...VARIABLES, longestRecentRunKm: 4 })).toBe(
      10,
    );
    expect(
      evalOk('max(longestRecentRunKm + 1, 10)', { ...VARIABLES, longestRecentRunKm: 100 }),
    ).toBe(101);
  });

  it('parses the contracted scalar/variable/call node shapes directly', () => {
    expect(mustParse('10')).toStrictEqual({ kind: 'number', value: 10 });
    expect(mustParse('1.5')).toStrictEqual({ kind: 'number', value: 1.5 });
    expect(mustParse('-5')).toStrictEqual({ kind: 'number', value: -5 });
    expect(mustParse('runsPerWeek')).toStrictEqual({ kind: 'variable', name: 'runsPerWeek' });
    expect(mustParse('round(2.5)')).toStrictEqual({
      kind: 'round',
      arguments: [{ kind: 'number', value: 2.5 }],
    });
    expect(mustParse('max(1, 2)')).toStrictEqual({
      kind: 'max',
      arguments: [
        { kind: 'number', value: 1 },
        { kind: 'number', value: 2 },
      ],
    });
    expect(mustParse('min(1, 2)')).toStrictEqual({
      kind: 'min',
      arguments: [
        { kind: 'number', value: 1 },
        { kind: 'number', value: 2 },
      ],
    });
  });

  it('accepts all four variables from PLANNER_LIMITS.expressionVariables', () => {
    expect([...PLANNER_LIMITS.expressionVariables].sort()).toEqual([...VARIABLE_NAMES].sort());
    expect([...PLANNER_LIMITS.expressionFunctions].sort()).toEqual([...FUNCTIONS].sort());
    for (const name of VARIABLE_NAMES) {
      expect(evalOk(name), name).toBe(VARIABLES[name]);
      expect(mustParse(name)).toStrictEqual({ kind: 'variable', name });
    }
  });

  it('keeps every parsed tree inside the closed six-variant union and its field sets (AC-F02-6)', () => {
    for (const source of [
      '1',
      '1.5',
      '-5',
      'runsPerWeek',
      'max(1, 2)',
      'min(1, 2, 3)',
      'round(2.5)',
      '1 + 2 * 3',
      '(1 + 2) * 3',
      'max(longestRecentRunKm + 1, 10)',
      'round((avgWeeklyKm4w / 2.5) + runsPerWeek)',
      'min(experienceMonths, 24) / 3',
      '2 * -3',
      '1 / 3 * 3',
    ]) {
      assertValidAst(mustParse(source));
    }

    // Negative controls: the union is closed and the field sets are exact, so
    // an invented kind or an extra field is not contracted.
    expect(() =>
      assertValidAst({ kind: 'sum', arguments: [] } as unknown as ExpressionNode),
    ).toThrow();
    expect(() =>
      assertValidAst({ kind: 'number', value: 1, extra: true } as unknown as ExpressionNode),
    ).toThrow();
    expect(() =>
      assertValidAst({
        kind: 'binary',
        operator: '%',
        left: { kind: 'number', value: 1 },
        right: { kind: 'number', value: 2 },
      } as unknown as ExpressionNode),
    ).toThrow();
  });

  it('gets arithmetic precedence and left-associativity right', () => {
    const cases: Array<[string, number]> = [
      ['1 + 2 * 3', 7],
      ['(1 + 2) * 3', 9],
      ['1 + 2 + 3', 6],
      ['10 - 3 - 2', 5],
      ['24 / 6 / 2', 2],
      ['2 * 3 + 4 * 5', 26],
      ['2 * (3 + 4)', 14],
      ['(10 - 2) / 4', 2],
      ['1.5 + 2.5', 4],
      ['100 - 4 * 5 - 10', 70],
      ['2 + 3 * 4 / 2 - 1', 7],
      ['-5 + 10', 5],
      ['10 + -5', 5],
      ['max(1, 2) + 3', 5],
      ['round(1.5) * 2', 4],
      ['1 + max(2, 3) * 2', 7],
    ];
    for (const [source, expected] of cases) {
      expect(evalOk(source), source).toBe(expected);
    }
  });

  it('evaluates max/min variadic and round half toward +Infinity', () => {
    const cases: Array<[string, number]> = [
      ['max(1, 2)', 2],
      ['max(1, 9, 4)', 9],
      ['min(3, 7)', 3],
      ['min(3, 7, 5)', 3],
      ['max(1, min(2, 3))', 2],
      ['min(max(1, 5), 3)', 3],
      ['round(max(1.2, 2.6))', 3],
      ['round(2.5)', 3],
      ['round(2.4)', 2],
      ['round(-2.5)', -2],
      ['round(-2.6)', -3],
      ['round(0)', 0],
      ['max(-1, -2)', -1],
    ];
    for (const [source, expected] of cases) {
      expect(evalOk(source), source).toBe(expected);
    }
  });

  it('accepts spaces around tokens and nested arithmetic', () => {
    expect(evalOk(' 1 + 2 ')).toBe(3);
    expect(evalOk('max( 1 , 2 )')).toBe(2);
    expect(evalOk('max(longestRecentRunKm + 1, 10) * 2')).toBe(22);
    expect(evalOk('round((1 + 2) * 2.5)')).toBe(8);
  });

  it('accepts depth 8 (parentheses and nested calls) and a 500-character source', () => {
    expect(evalOk(`${'('.repeat(8)}1${')'.repeat(8)}`)).toBe(1);
    expect(evalOk(`${'round('.repeat(8)}1${')'.repeat(8)}`)).toBe(1);

    const fiveHundred = `1+1${'+1'.repeat(248)} `;
    expect(fiveHundred).toHaveLength(500);
    expect(evalOk(fiveHundred)).toBe(250);
  });
});

describe('AC-F02-4 — invalid and hostile sources are rejected', () => {
  const HOSTILE: readonly string[] = [
    "eval('1')",
    'eval("1")',
    "Function('return 1')()",
    'Function("return 1")()',
    'constructor',
    '__proto__',
    'prototype',
    'globalThis',
    'process.exit(1)',
    "require('fs')",
    "require('child_process')",
    "import('fs')",
    'import.meta',
    '`1`',
    '`${eval("1")}`',
    '"1"',
    "'1'",
    ';',
    '1; eval(1)',
    '[1]',
    '{a:1}',
    '1e3',
    '0x10',
    '0b10',
    '0o10',
    '10 % 3',
    'a.b',
    'longestRecentRunKm.toString()',
    '1 & 2',
    '1 | 2',
    '1 ^ 2',
    '1 ? 1 : 2',
    '1 = 1',
    '1 == 1',
    '1 => 2',
    '1 !',
    '!1',
    'typeof 1',
    'void 1',
    'new Number(1)',
    'this',
    'window',
    'document',
    "fetch('x')",
    '<script>alert(1)</script>',
    'Math.max(1,2)',
    'foo(1)',
    'maxx(1,2)',
    'unknownVar + 1',
    'NaN',
    'Infinity',
    'max()',
    'min()',
    'round()',
    'max(1)',
    'min(1)',
    'round(1, 2)',
    'round(1, 2, 3)',
    'max(1,)',
    'min(1,2,)',
    'max(,1)',
    'max(1,,2)',
    'round(1,)',
    'max 1, 2',
    'max(1, 2',
    'max(1, 2))',
    '(1',
    '1)',
    '()',
    '',
    ' ',
    '   ',
    'max(1 2)',
    'max(1, 2 3)',
    'runsPerWeek(1)',
    '1abc',
    '1..2',
    '- 5',
    'round(1) +',
    '1 2',
    '1, 2',
    '1 +',
    '1 + * 2',
    '1 * / 2',
    '+1',
    '++1',
    '--1',
    '.5',
    '1.',
    '1.2.3',
    '1_000',
    '1\n+2',
    '1\r\n+2',
    '1\t+2',
    '\t1',
    '1\u0000',
    '1\u00a0+ 2',
    '1 + ２',
    `${'('.repeat(9)}1${')'.repeat(9)}`,
    `${'round('.repeat(9)}1${')'.repeat(9)}`,
    `${'1+1'}${'+1'.repeat(248)}  `,
  ];

  for (const source of HOSTILE) {
    it(`rejects ${JSON.stringify(source.length > 40 ? `${source.slice(0, 40)}…(${source.length})` : source)}`, () => {
      expectRejected(source);
    });
  }

  it('rejects a 501-character source and a 501-character padded expression', () => {
    const tooLong = `1+1${'+1'.repeat(249)}`;
    expect(tooLong.length).toBeGreaterThan(500);
    expectRejected(tooLong);
    expectRejected(' '.repeat(501));
  });

  it('names the offending fragment in the rejection message', () => {
    const fragments: Array<[string, RegExp]> = [
      ["eval('1')", /eval/],
      ["Function('return 1')()", /Function/],
      ['constructor', /constructor/],
      ['__proto__', /__proto__/],
      ['globalThis', /globalThis/],
      ['process.exit(1)', /process/],
      ["require('fs')", /require/],
      ["import('fs')", /import/],
      ['1; eval(1)', /;/],
      ['10 % 3', /%/],
      ['a.b', /a\.|\.|identifier/i],
      ['1e3', /1e3|e3/],
      ['0x10', /0x10|x10/],
      ['`1`', /`/],
      ['<script>alert(1)</script>', /<|script/i],
      ['(1', /\(|\)|unclosed|missing/i],
      ['max(1)', /max|argument|arity/i],
      ['round(1, 2)', /round|argument|arity/i],
    ];
    for (const [source, pattern] of fragments) {
      const message = expectRejected(source);
      expect(message, `message for ${source}`).toMatch(pattern);
    }
  });

  it('returns ok:false without throwing for every non-string cast', () => {
    const NON_STRINGS: readonly unknown[] = [
      null,
      undefined,
      0,
      1,
      NaN,
      true,
      false,
      {},
      [],
      ['max(1, 2)'],
      Symbol('max(1, 2)'),
      () => 'max(1, 2)',
      { toString: () => 'max(1, 2)' },
      new String('max(1, 2)'),
    ];

    for (const value of NON_STRINGS) {
      let result: ReturnType<typeof parseExpression> | undefined;
      expect(() => {
        result = parseExpression(value as unknown as string);
      }).not.toThrow();
      expect(result?.ok, String(value)).toBe(false);
      if (result && !result.ok) expect(typeof result.message).toBe('string');
    }
  });

  it('never executes eval-like payloads during parse (no side effects)', () => {
    expectRejected({ toString: () => '1' });
    expect(parseExpression('1').ok).toBe(true);
    // Hostile strings stay data and never touch the global object.
    expect(parseExpression("eval('globalThis.__pwned = true')").ok).toBe(false);
    expect((globalThis as Record<string, unknown>).__pwned).toBeUndefined();
  });
});

describe('AC-F02-5 — evaluateExpression fails closed and stays pure', () => {
  it('throws RangeError for division by zero and NaN/Infinity results', () => {
    expectRangeError(
      () => evaluateExpression(mustParse('1 / 0'), VARIABLES),
      /division|zero|finite|Infinity/i,
    );
    expectRangeError(
      () => evaluateExpression(mustParse('0 / 0'), VARIABLES),
      /finite|NaN|division|zero/i,
    );
    expectRangeError(
      () => evaluateExpression(mustParse('1 / (2 - 2)'), VARIABLES),
      /division|zero|finite|Infinity/i,
    );
  });

  it('throws RangeError when a literal or an operation overflows to a non-finite result', () => {
    const huge = '9'.repeat(400);
    const parsed = parseExpression(huge);
    // A syntactically valid decimal literal whose double value is Infinity
    // must still fail closed at evaluation (never return Infinity).
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expectRangeError(() => evaluateExpression(parsed.node, VARIABLES), /finite/);
    }
    expectRangeError(
      () => evaluateExpression(mustParse(`${'9'.repeat(200)} * ${'9'.repeat(200)}`), VARIABLES),
      /finite/,
    );
  });

  it('throws RangeError naming a variable missing at evaluation time', () => {
    const missing = {
      longestRecentRunKm: 10,
      avgWeeklyKm4w: 25,
      experienceMonths: 36,
    } as unknown as ExpressionVariables;
    expectRangeError(
      () => evaluateExpression(mustParse('runsPerWeek + 1'), missing),
      /runsPerWeek/,
    );

    const undefinedValue = {
      ...VARIABLES,
      runsPerWeek: undefined,
    } as unknown as ExpressionVariables;
    expectRangeError(
      () => evaluateExpression(mustParse('runsPerWeek + 1'), undefinedValue),
      /runsPerWeek/,
    );
  });

  it('throws RangeError for a non-finite or non-number variable value', () => {
    for (const bad of [
      NaN,
      Infinity,
      -Infinity,
      '4',
      null,
      undefined,
      {},
      [],
      true,
      Symbol('runsPerWeek'),
      4n,
    ]) {
      const variables = { ...VARIABLES, runsPerWeek: bad } as unknown as ExpressionVariables;
      expectRangeError(
        () => evaluateExpression(mustParse('runsPerWeek + 1'), variables),
        /runsPerWeek|finite|number/i,
      );
    }
  });

  it('throws RangeError for a malformed variable node or an unknown variable name', () => {
    const unknownNode = { kind: 'variable', name: 'mystery' } as unknown as ExpressionNode;
    expectRangeError(
      () => evaluateExpression(unknownNode, VARIABLES as unknown as ExpressionVariables),
      /mystery/,
    );

    const nameless = { kind: 'variable' } as unknown as ExpressionNode;
    expectRangeError(() => evaluateExpression(nameless, VARIABLES));

    const weirdName = { kind: 'variable', name: 42 } as unknown as ExpressionNode;
    expectRangeError(() => evaluateExpression(weirdName, VARIABLES));
  });

  it('throws RangeError (never TypeError) for malformed nodes, including Symbol/null casts', () => {
    const malformed: readonly unknown[] = [
      null,
      undefined,
      Symbol('node'),
      42,
      'number',
      true,
      {},
      [],
      { kind: 'bogus' },
      { kind: 'number' },
      { kind: 'number', value: '1' },
      { kind: 'number', value: NaN },
      { kind: 'number', value: Infinity },
      { kind: 'number', value: -Infinity },
      { kind: 'max' },
      { kind: 'max', arguments: 1 },
      { kind: 'max', arguments: [null] },
      { kind: 'min', arguments: 'x' },
      { kind: 'round' },
      { kind: 'round', arguments: [] },
      { kind: 'round', arguments: [Symbol('arg')] },
      { kind: 'variable', name: Symbol('x') },
      { kind: 'binary' },
      {
        kind: 'binary',
        operator: '%',
        left: { kind: 'number', value: 1 },
        right: { kind: 'number', value: 2 },
      },
      { kind: 'binary', operator: '+', left: { kind: 'number', value: 1 } },
      { kind: 'binary', operator: '/', left: { kind: 'number', value: 1 }, right: Symbol('right') },
    ];

    for (const node of malformed) {
      expectRangeError(
        () => evaluateExpression(node as unknown as ExpressionNode, VARIABLES),
        /node|kind|argument|variable|finite|number|not a|operator|arithmetic/i,
      );
    }
  });

  it('pins the malformed binary-node matrix: RangeError naming the problem, never TypeError (DR-53 D)', () => {
    const one = { kind: 'number', value: 1 } as const;
    const two = { kind: 'number', value: 2 } as const;

    // A `binary` node can only be malformed by a cast: `parseExpression`
    // rejects `%` (AC-F02-4). Each cast must fail closed exactly as the
    // contract says — RangeError first, no TypeError from property access or
    // message interpolation.
    const malformedBinary: ReadonlyArray<readonly [string, unknown]> = [
      ['no fields', { kind: 'binary' }],
      ['% operator', { kind: 'binary', operator: '%', left: one, right: two }],
      ['Symbol operator', { kind: 'binary', operator: Symbol('%'), left: one, right: two }],
      ['null operator', { kind: 'binary', operator: null, left: one, right: two }],
      ['undefined operator', { kind: 'binary', operator: undefined, left: one, right: two }],
      ['empty operator', { kind: 'binary', operator: '', left: one, right: two }],
      ['= operator', { kind: 'binary', operator: '=', left: one, right: two }],
      ['missing left', { kind: 'binary', operator: '+', right: two }],
      ['missing right', { kind: 'binary', operator: '+', left: one }],
      ['null left', { kind: 'binary', operator: '+', left: null, right: two }],
      ['null right', { kind: 'binary', operator: '+', left: one, right: null }],
      ['undefined left', { kind: 'binary', operator: '+', left: undefined, right: two }],
      ['undefined right', { kind: 'binary', operator: '+', left: one, right: undefined }],
      ['Symbol left', { kind: 'binary', operator: '+', left: Symbol('left'), right: two }],
      ['Symbol right', { kind: 'binary', operator: '+', left: one, right: Symbol('right') }],
      ['string left', { kind: 'binary', operator: '+', left: '1', right: two }],
      ['number right', { kind: 'binary', operator: '+', left: one, right: 2 }],
      ['empty-object left', { kind: 'binary', operator: '+', left: {}, right: two }],
      ['array right', { kind: 'binary', operator: '+', left: one, right: [] }],
      [
        'malformed nested left',
        {
          kind: 'binary',
          operator: '+',
          left: { kind: 'binary', operator: '%', left: one, right: two },
          right: two,
        },
      ],
    ];

    for (const [label, node] of malformedBinary) {
      const error = expectRangeError(() =>
        evaluateExpression(node as unknown as ExpressionNode, VARIABLES),
      );
      const message = error.message.toLowerCase();
      // The message names the problem, and a Symbol cast never leaks into it
      // as an unreadable interpolation (no `${symbol}` TypeError path).
      expect(
        /node|kind|argument|variable|finite|number|not a|operator|arithmetic|left|right/.test(
          message,
        ),
        `${label}: ${error.message}`,
      ).toBe(true);
    }

    // A well-formed binary node still evaluates through the tree (control).
    expect(
      evaluateExpression(
        { kind: 'binary', operator: '+', left: one, right: two } as ExpressionNode,
        VARIABLES,
      ),
    ).toBe(3);
  });

  it('throws RangeError for a malformed variables container', () => {
    for (const variables of [null, undefined, 42, 'vars', Symbol('vars'), [], [1, 2]]) {
      expectRangeError(() =>
        evaluateExpression(mustParse('runsPerWeek'), variables as unknown as ExpressionVariables),
      );
    }
  });

  it('never mutates the AST or the variables object', () => {
    const node = mustParse('max(longestRecentRunKm + 1, 10) * min(runsPerWeek, 4)');
    const snapshotNode = JSON.stringify(node);
    const variables = { ...VARIABLES };
    const snapshotVariables = JSON.stringify(variables);

    const frozenNode = deepFreeze(
      mustParse('max(longestRecentRunKm + 1, 10) * min(runsPerWeek, 4)'),
    );
    const frozenVariables = deepFreeze({ ...VARIABLES });
    expect(evaluateExpression(frozenNode, frozenVariables)).toBe(44);

    expect(evaluateExpression(node, variables)).toBe(44);
    expect(JSON.stringify(node)).toBe(snapshotNode);
    expect(JSON.stringify(variables)).toBe(snapshotVariables);
    expect(Object.isFrozen(frozenNode)).toBe(true);
    expect(Object.isFrozen(frozenVariables)).toBe(true);
  });

  it('is deterministic across repeated evaluations and parses', () => {
    const sources = [
      '1 + 2 * 3',
      'max(longestRecentRunKm + 1, 10)',
      'round((avgWeeklyKm4w / 2.5) + runsPerWeek)',
      'min(experienceMonths, 24) / 3',
    ];
    for (const source of sources) {
      const first = evalOk(source);
      for (let attempt = 0; attempt < 3; attempt += 1) {
        expect(evalOk(source), source).toBe(first);
      }
      // Fresh parse produces an equal but independent AST.
      const a = mustParse(source);
      const b = mustParse(source);
      expect(a).toStrictEqual(b);
      expect(a).not.toBe(b);
    }
  });

  it('evaluates in IEEE-754 doubles', () => {
    expect(evalOk('1 / 3 * 3')).toBe(1);
    expect(evalOk('0.1 + 0.2')).toBe(0.1 + 0.2);
    expect(evalOk('1 / 4')).toBe(0.25);
  });
});
