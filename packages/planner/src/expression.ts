/**
 * Template expression parser and evaluator (F02, §4.1, DR-50 A3).
 *
 * A hand-written tokenizer and recursive-descent parser for the tiny template language:
 * decimal numeric literals, the four profile variables (`PLANNER_LIMITS.expressionVariables`),
 * the three named functions `max`/`min`/`round` (`PLANNER_LIMITS.expressionFunctions`),
 * `+ - * /`, parentheses and commas. Length is bounded by `PLANNER_LIMITS.maxStringLength`
 * (500) and syntactic nesting by `PLANNER_LIMITS.maxExpressionDepth` (8). The parser rejects
 * every other character, identifier, string, template syntax and operator; it never builds
 * code from input, imports nothing, reads no clock and performs no I/O.
 */

const MAX_EXPRESSION_LENGTH = 500;
const MAX_EXPRESSION_DEPTH = 8;

const VARIABLE_NAMES: readonly string[] = [
  'longestRecentRunKm',
  'avgWeeklyKm4w',
  'runsPerWeek',
  'experienceMonths',
];

const FUNCTION_NAMES: readonly string[] = ['max', 'min', 'round'];

type ExpressionVariableName =
  'longestRecentRunKm' | 'avgWeeklyKm4w' | 'runsPerWeek' | 'experienceMonths';

type FunctionName = 'max' | 'min' | 'round';

type ArithmeticOperator = '+' | '-' | '*' | '/';

export type ExpressionNode =
  | { kind: 'number'; value: number }
  | { kind: 'variable'; name: ExpressionVariableName }
  | { kind: 'max'; arguments: ExpressionNode[] }
  | { kind: 'min'; arguments: ExpressionNode[] }
  | { kind: 'round'; arguments: [ExpressionNode] }
  | {
      kind: 'binary';
      operator: ArithmeticOperator;
      left: ExpressionNode;
      right: ExpressionNode;
    };

export interface ExpressionVariables {
  longestRecentRunKm: number;
  avgWeeklyKm4w: number;
  runsPerWeek: number;
  experienceMonths: number;
}

class ExpressionSyntaxError extends Error {}

type Token =
  | { readonly type: 'number'; readonly text: string; readonly value: number }
  | { readonly type: 'identifier'; readonly text: string }
  | { readonly type: 'operator'; readonly text: ArithmeticOperator }
  | { readonly type: 'open'; readonly text: '(' }
  | { readonly type: 'close'; readonly text: ')' }
  | { readonly type: 'comma'; readonly text: ',' };

function isVariableName(name: string): name is ExpressionVariableName {
  return VARIABLE_NAMES.includes(name);
}

function isFunctionName(name: string): name is FunctionName {
  return FUNCTION_NAMES.includes(name);
}

function isDigit(character: string): boolean {
  return character >= '0' && character <= '9';
}

function isIdentifierStart(character: string): boolean {
  return (
    (character >= 'a' && character <= 'z') ||
    (character >= 'A' && character <= 'Z') ||
    character === '_'
  );
}

function isIdentifierPart(character: string): boolean {
  return isIdentifierStart(character) || isDigit(character);
}

function isOperatorCharacter(character: string): character is ArithmeticOperator {
  return character === '+' || character === '-' || character === '*' || character === '/';
}

function sanitizeFragment(text: string): string {
  const characters: string[] = [];
  for (const character of text) {
    const code = character.codePointAt(0);
    if (code === undefined || code < 0x20 || code === 0x7f) {
      characters.push('?');
    } else {
      characters.push(character);
    }
  }
  const joined = characters.join('');
  return joined.length > 60 ? `${joined.slice(0, 60)}...` : joined;
}

function describeValue(value: unknown): string {
  if (value === null) {
    return 'null';
  }
  if (typeof value === 'symbol') {
    return 'a symbol';
  }
  if (typeof value === 'string') {
    return `string "${sanitizeFragment(value)}"`;
  }
  if (typeof value === 'number') {
    return `number ${String(value)}`;
  }
  if (typeof value === 'boolean') {
    return `boolean ${String(value)}`;
  }
  if (typeof value === 'undefined') {
    return 'undefined';
  }
  if (typeof value === 'function') {
    return 'a function';
  }
  if (typeof value === 'object') {
    return Array.isArray(value) ? 'an array' : 'an object';
  }
  return `a ${typeof value}`;
}

function describeUnexpectedCharacter(character: string): string {
  if (character === '\n') {
    return 'Unexpected character "newline"';
  }
  if (character === '\r') {
    return 'Unexpected character "carriage return"';
  }
  if (character === '\t') {
    return 'Unexpected character "tab"';
  }
  const code = character.codePointAt(0);
  if (code !== undefined && (code < 0x20 || code === 0x7f)) {
    const hex = code.toString(16).toUpperCase().padStart(4, '0');
    return `Unexpected control character (code U+${hex})`;
  }
  return `Unexpected character "${sanitizeFragment(character)}"`;
}

function describeToken(token: Token): string {
  return `"${sanitizeFragment(token.text)}"`;
}

function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  let index = 0;
  let factorStart = true;

  while (index < source.length) {
    const character = source[index];
    const start = index;

    if (character === ' ') {
      index += 1;
      continue;
    }

    const nextCharacter = index + 1 < source.length ? source[index + 1] : '';

    if (isDigit(character) || (character === '-' && factorStart && isDigit(nextCharacter))) {
      if (character === '-') {
        index += 1;
      }
      while (index < source.length && isDigit(source[index])) {
        index += 1;
      }
      if (index < source.length && source[index] === '.') {
        index += 1;
        const fractionStart = index;
        while (index < source.length && isDigit(source[index])) {
          index += 1;
        }
        if (index === fractionStart) {
          let end = index;
          while (end < source.length && (isIdentifierPart(source[end]) || source[end] === '.')) {
            end += 1;
          }
          throw new ExpressionSyntaxError(
            `Invalid numeric literal "${sanitizeFragment(source.slice(start, end))}"`,
          );
        }
      }
      if (index < source.length && (isIdentifierPart(source[index]) || source[index] === '.')) {
        let end = index;
        while (end < source.length && (isIdentifierPart(source[end]) || source[end] === '.')) {
          end += 1;
        }
        throw new ExpressionSyntaxError(
          `Invalid numeric literal "${sanitizeFragment(source.slice(start, end))}"`,
        );
      }
      const text = source.slice(start, index);
      const value = Number(text);
      tokens.push({ type: 'number', text, value });
      factorStart = false;
      continue;
    }

    if (isIdentifierStart(character)) {
      let end = index + 1;
      while (end < source.length && isIdentifierPart(source[end])) {
        end += 1;
      }
      const name = source.slice(start, end);
      if (!isVariableName(name) && !isFunctionName(name)) {
        throw new ExpressionSyntaxError(`Unknown identifier "${sanitizeFragment(name)}"`);
      }
      tokens.push({ type: 'identifier', text: name });
      index = end;
      factorStart = false;
      continue;
    }

    if (isOperatorCharacter(character)) {
      tokens.push({ type: 'operator', text: character });
      index += 1;
      factorStart = true;
      continue;
    }

    if (character === '(') {
      tokens.push({ type: 'open', text: '(' });
      index += 1;
      factorStart = true;
      continue;
    }

    if (character === ')') {
      tokens.push({ type: 'close', text: ')' });
      index += 1;
      factorStart = false;
      continue;
    }

    if (character === ',') {
      tokens.push({ type: 'comma', text: ',' });
      index += 1;
      factorStart = true;
      continue;
    }

    throw new ExpressionSyntaxError(describeUnexpectedCharacter(character));
  }

  return tokens;
}

class ExpressionParser {
  private readonly tokens: readonly Token[];
  private position = 0;

  constructor(tokens: readonly Token[]) {
    this.tokens = tokens;
  }

  parse(): ExpressionNode {
    if (this.tokens.length === 0) {
      throw new ExpressionSyntaxError('Expected an expression');
    }
    const node = this.parseExpression(0);
    const leftover = this.peek();
    if (leftover !== undefined) {
      throw new ExpressionSyntaxError(`Unexpected token ${describeToken(leftover)}`);
    }
    return node;
  }

  private peek(): Token | undefined {
    return this.position < this.tokens.length ? this.tokens[this.position] : undefined;
  }

  private parseExpression(depth: number): ExpressionNode {
    let left = this.parseTerm(depth);
    for (;;) {
      const token = this.peek();
      if (
        token !== undefined &&
        token.type === 'operator' &&
        (token.text === '+' || token.text === '-')
      ) {
        this.position += 1;
        const right = this.parseTerm(depth);
        left = { kind: 'binary', operator: token.text, left, right };
        continue;
      }
      return left;
    }
  }

  private parseTerm(depth: number): ExpressionNode {
    let left = this.parseFactor(depth);
    for (;;) {
      const token = this.peek();
      if (
        token !== undefined &&
        token.type === 'operator' &&
        (token.text === '*' || token.text === '/')
      ) {
        this.position += 1;
        const right = this.parseFactor(depth);
        left = { kind: 'binary', operator: token.text, left, right };
        continue;
      }
      return left;
    }
  }

  private parseFactor(depth: number): ExpressionNode {
    const token = this.peek();
    if (token === undefined) {
      throw new ExpressionSyntaxError('Expected an expression but reached the end of input');
    }

    if (token.type === 'number') {
      this.position += 1;
      return { kind: 'number', value: token.value };
    }

    if (token.type === 'identifier') {
      if (isFunctionName(token.text)) {
        return this.parseCall(token.text, depth);
      }
      if (!isVariableName(token.text)) {
        throw new ExpressionSyntaxError(`Unknown identifier "${sanitizeFragment(token.text)}"`);
      }
      this.position += 1;
      const next = this.peek();
      if (next !== undefined && next.type === 'open') {
        throw new ExpressionSyntaxError(`Variable "${token.text}" cannot be called`);
      }
      return { kind: 'variable', name: token.text };
    }

    if (token.type === 'open') {
      this.assertDepth(depth + 1);
      this.position += 1;
      const inner = this.parseExpression(depth + 1);
      const closing = this.peek();
      if (closing === undefined || closing.type !== 'close') {
        throw new ExpressionSyntaxError('Expected ")" to close the parenthesis');
      }
      this.position += 1;
      return inner;
    }

    throw new ExpressionSyntaxError(`Unexpected token ${describeToken(token)}`);
  }

  private parseCall(name: FunctionName, depth: number): ExpressionNode {
    this.position += 1;
    const opening = this.peek();
    if (opening === undefined || opening.type !== 'open') {
      throw new ExpressionSyntaxError(`Expected "(" after function "${name}"`);
    }
    this.assertDepth(depth + 1);
    this.position += 1;

    const args: ExpressionNode[] = [];
    const immediateClose = this.peek();
    if (immediateClose !== undefined && immediateClose.type === 'close') {
      this.position += 1;
    } else {
      for (;;) {
        args.push(this.parseExpression(depth + 1));
        const separator = this.peek();
        if (separator === undefined) {
          throw new ExpressionSyntaxError('Expected ")" after function arguments');
        }
        if (separator.type === 'comma') {
          this.position += 1;
          const afterComma = this.peek();
          if (afterComma === undefined) {
            throw new ExpressionSyntaxError('Expected an expression after ","');
          }
          if (afterComma.type === 'close') {
            throw new ExpressionSyntaxError('Unexpected trailing comma "," in function arguments');
          }
          continue;
        }
        if (separator.type === 'close') {
          this.position += 1;
          break;
        }
        throw new ExpressionSyntaxError(
          `Expected "," or ")" but found ${describeToken(separator)}`,
        );
      }
    }

    if (name === 'round') {
      if (args.length !== 1) {
        throw new ExpressionSyntaxError('Function "round" requires exactly 1 argument');
      }
      const onlyArgument = args[0];
      const roundArguments: [ExpressionNode] = [onlyArgument];
      return { kind: 'round', arguments: roundArguments };
    }

    if (args.length < 2) {
      throw new ExpressionSyntaxError(`Function "${name}" requires at least 2 arguments`);
    }
    if (name === 'min') {
      return { kind: 'min', arguments: args };
    }
    return { kind: 'max', arguments: args };
  }

  private assertDepth(depth: number): void {
    if (depth > MAX_EXPRESSION_DEPTH) {
      throw new ExpressionSyntaxError(
        `Expression nesting exceeds the maximum depth of ${MAX_EXPRESSION_DEPTH}`,
      );
    }
  }
}

/**
 * Parses an expression source string into the closed `ExpressionNode` union.
 *
 * Returns `{ ok: true, node }` for a valid expression and `{ ok: false, message }` for
 * everything else: non-string input, oversize input, unknown identifiers, rejected characters,
 * unsupported syntax, malformed numbers, wrong function arity and excessive nesting. Never
 * throws and never evaluates its input.
 */
export function parseExpression(
  source: string,
): { ok: true; node: ExpressionNode } | { ok: false; message: string } {
  if (typeof source !== 'string') {
    return { ok: false, message: 'Expected expression source to be a string' };
  }
  if (source.length > MAX_EXPRESSION_LENGTH) {
    return {
      ok: false,
      message: `Expression exceeds the maximum length of ${MAX_EXPRESSION_LENGTH} characters`,
    };
  }
  try {
    const tokens = tokenize(source);
    const node = new ExpressionParser(tokens).parse();
    return { ok: true, node };
  } catch (error: unknown) {
    if (error instanceof ExpressionSyntaxError) {
      return { ok: false, message: error.message };
    }
    return { ok: false, message: 'Expression could not be parsed' };
  }
}

/**
 * Evaluates a parsed expression with the supplied profile variables.
 *
 * Pure and deterministic: `max`/`min` fold their arguments, `round` uses `Math.round` (half up
 * toward positive infinity), arithmetic follows IEEE-754 doubles. Neither the AST nor the
 * variables object is mutated.
 *
 * @throws {RangeError} for an unknown or non-finite variable, a non-finite result (including
 * division by zero), or a malformed node — checked with `typeof` first so a hostile cast cannot
 * produce a `TypeError`.
 */
export function evaluateExpression(node: ExpressionNode, variables: ExpressionVariables): number {
  if (typeof variables !== 'object' || variables === null || Array.isArray(variables)) {
    throw new RangeError(
      `Expected expression variables to be an object, received ${describeValue(variables)}`,
    );
  }
  const result = evaluateNode(node, variables);
  if (!Number.isFinite(result)) {
    throw new RangeError('Expression result must be a finite number');
  }
  return result;
}

function evaluateNode(node: unknown, variables: unknown): number {
  if (typeof node !== 'object' || node === null || Array.isArray(node)) {
    throw new RangeError(
      `Expected an expression node to be an object, received ${describeValue(node)}`,
    );
  }

  const record = node as Record<string, unknown>;
  const kind = record.kind;
  if (typeof kind !== 'string') {
    throw new RangeError(
      `Expected an expression node kind to be a string, received ${describeValue(kind)}`,
    );
  }

  switch (kind) {
    case 'number': {
      const value = record.value;
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        throw new RangeError(
          `Expected a numeric literal value to be a finite number, received ${describeValue(value)}`,
        );
      }
      return value;
    }
    case 'variable': {
      const name = record.name;
      if (typeof name !== 'string' || !isVariableName(name)) {
        throw new RangeError(`Unknown variable: ${describeValue(name)}`);
      }
      const variableValues = variables as Record<string, unknown>;
      if (!Object.prototype.hasOwnProperty.call(variableValues, name)) {
        throw new RangeError(`Variable "${name}" is missing from expression variables`);
      }
      const value = variableValues[name];
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        throw new RangeError(
          `Variable "${name}" must be a finite number, received ${describeValue(value)}`,
        );
      }
      return value;
    }
    case 'max':
    case 'min': {
      const args = record.arguments;
      if (!Array.isArray(args) || args.length === 0) {
        throw new RangeError(`Function "${kind}" requires a non-empty arguments array`);
      }
      let result = evaluateNode(args[0], variables);
      for (let index = 1; index < args.length; index += 1) {
        const value = evaluateNode(args[index], variables);
        result = kind === 'max' ? Math.max(result, value) : Math.min(result, value);
      }
      if (!Number.isFinite(result)) {
        throw new RangeError(`Function "${kind}" produced a non-finite result`);
      }
      return result;
    }
    case 'round': {
      const args = record.arguments;
      if (!Array.isArray(args) || args.length !== 1) {
        throw new RangeError('Function "round" requires exactly 1 argument');
      }
      const value = evaluateNode(args[0], variables);
      const result = Math.round(value);
      if (!Number.isFinite(result)) {
        throw new RangeError('Function "round" produced a non-finite result');
      }
      return result;
    }
    case 'binary': {
      const operator = record.operator;
      if (operator !== '+' && operator !== '-' && operator !== '*' && operator !== '/') {
        throw new RangeError(`Unknown arithmetic operator: ${describeValue(operator)}`);
      }
      const left = evaluateNode(record.left, variables);
      const right = evaluateNode(record.right, variables);
      if (operator === '/') {
        if (right === 0) {
          throw new RangeError('Division by zero in expression');
        }
        const quotient = left / right;
        if (!Number.isFinite(quotient)) {
          throw new RangeError('Division produced a non-finite result');
        }
        return quotient;
      }
      const result =
        operator === '+' ? left + right : operator === '-' ? left - right : left * right;
      if (!Number.isFinite(result)) {
        throw new RangeError('Arithmetic produced a non-finite result');
      }
      return result;
    }
    default:
      throw new RangeError(`Unknown expression node kind "${sanitizeFragment(kind)}"`);
  }
}
