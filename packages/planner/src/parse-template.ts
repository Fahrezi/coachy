/**
 * Template trust boundary (F03, build plan §4.1, DR-50 A1/A2).
 *
 * `parseTemplate` is the single point where an uploaded template becomes trusted: a JSON
 * document (or a CSV session table plus its header) turns into the shared `Template` only after
 * the strict shared schema, the size and string limits, the pace grammar, the distance tokens,
 * the expression grammar, the phase cross-references and the test-week grammar all pass.
 * Anything else throws `TemplateValidationError` with aggregated, sorted issues.
 *
 * Every string is untrusted data (AGENTS.md): control characters are rejected, never stripped,
 * and nothing is ever evaluated — expression strings stay strings (REQ-F03-7).
 *
 * Pure: no clock, no randomness, no I/O, no logging, no Node builtin import, no dynamic code.
 */
import { templateSchema, type Template } from '@coach/shared';

import { PLANNER_LIMITS } from './config';
import { parseExpression } from './expression';
import { parsePaceToken } from './pace-token';

export type TemplateFormat = 'json' | 'csv';

/** One deterministic problem: the location plus a fixed English summary (REQ-F03-2). */
export interface TemplateIssue {
  path: string;
  message: string;
}

/** Everything a `Template` carries except its session table (DR-50 A2). */
export type TemplateHeader = Omit<Template, 'sessions'>;

export interface ParseTemplateOptions {
  format?: TemplateFormat;
  header?: TemplateHeader;
}

const JSON_FORMAT = 'json';
const CSV_FORMAT = 'csv';

/** Path of a document-root issue (REQ-F03-3) and of a CSV header issue (REQ-F03-6). */
const ROOT_PATH = '$';
const HEADER_PATH = 'header';

/** Longest issue message emitted, so no summary can echo more than 200 characters (REQ-F03-2). */
const MAX_ISSUE_MESSAGE_LENGTH = 200;

/** DR-50 A1: phase fractions must sum to 1 within this tolerance. */
const FRACTION_TOLERANCE = 1e-9;

/** DR-50 A1: a `progress-<N>` token resolves `N` in `1..200`. */
const MIN_DISTANCE_PROGRESS = 1;
const MAX_DISTANCE_PROGRESS = 200;
const PROGRESS_COUNT_PATTERN = /^[1-9]\d{0,2}$/;

/** DR-50 A1: an integer `tests[].week` is `1..104`; the fraction form is at most six decimals. */
const MIN_TEST_WEEK = 1;
const MAX_TEST_WEEK = 104;
const FRACTION_WEEK_PATTERN = /^fraction:(0(\.\d{1,6})?|1(\.0{1,6})?)$/;

/** DR-50 A2: the CSV session table. */
const CSV_HEADER_LINE = 'week,day,kind,distance_km,segments';
const CSV_COLUMN_COUNT = 5;
const CSV_CELL_SEPARATOR = ',';
const CSV_SEGMENT_SEPARATOR = ';';
const CSV_FIELD_SEPARATOR = ':';
const CSV_SESSION_ID_PREFIX = 'csv-';
const BYTE_ORDER_MARK = '\uFEFF';
const DECIMAL_CELL_PATTERN = /^-?(?:\d+(?:\.\d+)?|\.\d+)$/;

/**
 * The header probe's placeholder session: a schema-valid stand-in so the strict shared schema can
 * validate the header half of a CSV upload on its own (DR-50 A2). It never reaches a result.
 */
const HEADER_PROBE_SESSION: unknown = {
  id: 'header-probe',
  phase: 'header-probe',
  slot: 'quality',
  kind: 'header-probe',
  segments: [{ type: 'header-probe' }],
};

/** The `distanceKm` vocabulary, split out of the frozen F01 authority once (REQ-F03-5). */
const EXACT_DISTANCE_TOKENS: readonly string[] = PLANNER_LIMITS.distanceTokens.filter(
  (token) => !token.endsWith('-'),
);
const PREFIXED_DISTANCE_TOKENS: readonly string[] = PLANNER_LIMITS.distanceTokens.filter((token) =>
  token.endsWith('-'),
);

const DISTANCE_MESSAGE = `Distance must be a positive number or one of ${EXACT_DISTANCE_TOKENS.join(
  ', ',
)}, ${PREFIXED_DISTANCE_TOKENS.join(', ')}<N> with N from ${MIN_DISTANCE_PROGRESS} to ${MAX_DISTANCE_PROGRESS}`;

const TEST_WEEK_MESSAGE = `Test week must be an integer from ${MIN_TEST_WEEK} to ${MAX_TEST_WEEK} or a "fraction:<0..1>" string`;

const EXPRESSION_MESSAGE = 'Start distance must be a positive number or a supported expression';

/** The row-level message for a broken `distance_km` cell: fixed English, no user data (REQ-F03-6). */
const CSV_DISTANCE_MESSAGE = 'The distance cell must be a positive number or a distance token';

/**
 * A rejected template (REQ-F03-2).
 *
 * The summary is a fixed English sentence carrying the issue count only, so no user text can
 * reach it; `issues` is aggregated (never first-only), deduplicated, frozen, and sorted by path
 * and then message so two runs of the same input produce the same list.
 */
export class TemplateValidationError extends Error {
  readonly issues: readonly TemplateIssue[];

  constructor(issues: readonly TemplateIssue[]) {
    const sorted = normalizeIssues(issues);
    super(
      `Template validation failed with ${sorted.length} issue${sorted.length === 1 ? '' : 's'}`,
    );
    this.name = 'TemplateValidationError';
    this.issues = sorted;
  }
}

/**
 * Validates an uploaded template source into a shared `Template`.
 *
 * Validation order (DR-50 A1): the source type, the UTF-8 byte limit (no further work after it),
 * the format option, then the JSON or CSV pipeline: decoding, the doc-wide string rules, the
 * strict shared schema, the semantic rules.
 *
 * @throws {TemplateValidationError} for every rejection; never returns a partial template.
 */
export function parseTemplate(source: string, options?: ParseTemplateOptions): Template {
  if (typeof source !== 'string') {
    throw new TemplateValidationError([
      { path: ROOT_PATH, message: 'Template source must be a string' },
    ]);
  }

  if (exceedsMaxTemplateBytes(source)) {
    throw new TemplateValidationError([
      {
        path: ROOT_PATH,
        message: `Template source must not exceed ${PLANNER_LIMITS.maxTemplateBytes} bytes of UTF-8`,
      },
    ]);
  }

  if (readFormat(options) === CSV_FORMAT) {
    return parseCsvTemplate(source, options);
  }

  return validateDecoded(parseJsonSource(source));
}

/**
 * The shared schema, the doc-wide string rules and the semantic rules, in one place: both the
 * JSON document and the assembled CSV document go through exactly this pipeline (REQ-F03-6).
 */
function validateDecoded(decoded: unknown): Template {
  const stringIssues = collectStringIssues(decoded);
  const parsed = templateSchema.safeParse(decoded);

  if (!parsed.success) {
    // A schema violation means the shape is wrong; the schema's own per-field message is more
    // precise than the doc-wide length backstop, so only the control-character rule is merged in.
    throw new TemplateValidationError([
      ...stringIssues.control,
      ...mapSchemaIssues(parsed.error.issues),
    ]);
  }

  const contentIssues = [
    ...stringIssues.control,
    ...stringIssues.length,
    ...collectSemanticIssues(parsed.data),
  ];
  if (contentIssues.length > 0) {
    throw new TemplateValidationError(contentIssues);
  }

  return cloneTemplate(parsed.data);
}

/** Decodes a JSON source in one guarded step (REQ-F03-4): no uncaught `SyntaxError`, no echo. */
function parseJsonSource(source: string): unknown {
  try {
    return JSON.parse(source) as unknown;
  } catch {
    // The source text never reaches the message: a malformed upload is one fixed issue.
    throw new TemplateValidationError([
      { path: ROOT_PATH, message: 'Template source is not valid JSON' },
    ]);
  }
}

/** The CSV path: a required header, then one session row per non-empty line (REQ-F03-6). */
function parseCsvTemplate(source: string, options: unknown): Template {
  const headerValue = readOption(options, 'header');
  if (!isPlainObject(headerValue)) {
    throw new TemplateValidationError([
      { path: HEADER_PATH, message: 'A CSV template requires a header object' },
    ]);
  }

  if (source.startsWith(BYTE_ORDER_MARK)) {
    throw new TemplateValidationError([
      {
        path: HEADER_PATH,
        message: `The first line must be exactly "${CSV_HEADER_LINE}" with no byte-order mark`,
      },
    ]);
  }

  // The session table comes from the CSV text: a header that also carries one is repaired, not
  // honoured, so it fails closed instead (the headline rule of this boundary).
  if ('sessions' in headerValue) {
    throw new TemplateValidationError([
      { path: HEADER_PATH, message: 'The CSV header must not carry its own sessions' },
    ]);
  }

  const probed = templateSchema.safeParse({ ...headerValue, sessions: [HEADER_PROBE_SESSION] });
  if (!probed.success) {
    // The parent issue names the offending object (REQ-F03-6); the field issues say where.
    throw new TemplateValidationError([
      { path: HEADER_PATH, message: 'The CSV header must match the template structure' },
      ...mapSchemaIssues(probed.error.issues, HEADER_PATH),
    ]);
  }
  const header = probed.data;

  const lines = source.split('\n');
  const headerIndex = lines.findIndex((line) => line.trim().length > 0);
  const headerLine = headerIndex < 0 ? '' : lines[headerIndex].trim();
  if (headerLine !== CSV_HEADER_LINE) {
    throw new TemplateValidationError([
      { path: HEADER_PATH, message: `The first line must be exactly "${CSV_HEADER_LINE}"` },
    ]);
  }

  const issues: TemplateIssue[] = [];
  const sessions: unknown[] = [];
  let rowNumber = 0;

  for (let index = headerIndex + 1; index < lines.length; index += 1) {
    const line = lines[index].trim();
    if (line.length === 0) {
      continue;
    }
    rowNumber += 1;
    const session = buildCsvSession(line, rowNumber, header, issues);
    if (session !== null) {
      sessions.push(session);
    }
  }

  if (issues.length > 0) {
    throw new TemplateValidationError(issues);
  }

  return validateDecoded({ ...header, sessions });
}

/** One CSV row: `week,day,kind,distance_km,segments` into one template session. */
function buildCsvSession(
  line: string,
  rowNumber: number,
  header: Template,
  issues: TemplateIssue[],
): unknown | null {
  const rowPath = `row ${rowNumber}`;
  const cells = line.split(CSV_CELL_SEPARATOR);

  if (cells.length !== CSV_COLUMN_COUNT) {
    issues.push({
      path: rowPath,
      message: `A session row must have exactly ${CSV_COLUMN_COUNT} cells`,
    });
    return null;
  }

  const weekCell = cells[0];
  const dayCell = cells[1];
  const kindCell = cells[2];
  const distanceCell = cells[3];
  const segmentsCell = cells[4];

  const declaredPhases = new Set(header.phases.map((phase) => phase.name));
  if (!declaredPhases.has(weekCell)) {
    issues.push({
      path: rowPath,
      message: 'The week cell must name a phase declared in the header',
    });
    return null;
  }

  let slot: 'quality' | 'long';
  if (dayCell === header.weekPattern.quality) {
    slot = 'quality';
  } else if (dayCell === header.weekPattern.long) {
    slot = 'long';
  } else {
    issues.push({
      path: rowPath,
      message: 'The day cell must be the header quality or long weekday',
    });
    return null;
  }

  if (kindCell.length === 0) {
    issues.push({ path: rowPath, message: 'The kind cell must not be empty' });
    return null;
  }

  // The cell grammar is unconditional (REQ-F03-6, AC-F03-12): the row's `distance_km` is checked
  // on every row, before it is used or dropped, so an off-grammar token, a control character or an
  // empty cell fails the row instead of being silently discarded when the first segment brings its
  // own distance.
  const rowDistance = parseRowDistanceCell(distanceCell);
  if (rowDistance === null) {
    issues.push({ path: rowPath, message: CSV_DISTANCE_MESSAGE });
    return null;
  }

  const segments = buildCsvSegments(segmentsCell, rowDistance, issues, rowPath);
  if (segments === null) {
    return null;
  }

  return {
    id: `${CSV_SESSION_ID_PREFIX}${rowNumber}`,
    phase: weekCell,
    slot,
    kind: kindCell,
    segments,
  };
}

/**
 * The `segments` cell: `;`-separated `type[:distanceKm[:pace]]` items.
 *
 * The row's `distance_km` value (already validated by `parseRowDistanceCell`) is the distance of
 * the first segment unless that item names its own distance; a pace cell must match the F02
 * grammar (an issue on the row when it does not).
 */
function buildCsvSegments(
  cell: string,
  rowDistance: number | string,
  issues: TemplateIssue[],
  rowPath: string,
): unknown[] | null {
  if (cell.length === 0) {
    issues.push({ path: rowPath, message: 'The segments cell must list at least one segment' });
    return null;
  }

  const segments: Record<string, unknown>[] = [];

  for (const item of cell.split(CSV_SEGMENT_SEPARATOR)) {
    if (item.length === 0) {
      issues.push({ path: rowPath, message: 'A segment item must not be empty' });
      return null;
    }

    const fields = item.split(CSV_FIELD_SEPARATOR);
    if (fields.length > 3) {
      issues.push({
        path: rowPath,
        message: 'A segment item must be type[:distanceKm[:pace]]',
      });
      return null;
    }

    const type = fields[0];
    if (type.length === 0) {
      issues.push({ path: rowPath, message: 'A segment item must declare a non-empty type' });
      return null;
    }

    const segment: Record<string, unknown> = { type };
    const distanceField = fields.length >= 2 ? fields[1] : '';
    if (distanceField.length > 0) {
      segment.distanceKm = parseDistanceCell(distanceField);
    }

    const paceField = fields.length >= 3 ? fields[2] : '';
    if (paceField.length > 0) {
      if (parsePaceToken(paceField) === null) {
        issues.push({ path: rowPath, message: 'A segment pace must match the pace grammar' });
        return null;
      }
      segment.pace = paceField;
    }

    segments.push(segment);
  }

  const first = segments[0];
  if (first.distanceKm === undefined) {
    first.distanceKm = rowDistance;
  }

  return segments;
}

/** A CSV distance cell is a decimal number or a distance token kept as a string (REQ-F03-5). */
function parseDistanceCell(cell: string): number | string {
  return DECIMAL_CELL_PATTERN.test(cell) ? Number(cell) : cell;
}

/**
 * The row `distance_km` cell, validated unconditionally (REQ-F03-6, AC-F03-12): a finite decimal
 * `> 0` or one of the REQ-F03-5 distance tokens. `null` means the cell is off-grammar, so the row
 * fails closed — the value is never repaired, stripped or carried into the assembled template.
 *
 * The token grammar is `isValidDistance`'s (one shared source of truth, built on
 * `PLANNER_LIMITS.distanceTokens`), so the CSV cell and a JSON `distanceKm` cannot diverge.
 */
function parseRowDistanceCell(cell: string): number | string | null {
  const value = parseDistanceCell(cell);

  if (typeof value === 'number') {
    // `Number` of a long digit string can be `Infinity`; the cell grammar wants a finite `> 0`.
    return isValidDistance(value) && Number.isFinite(value) ? value : null;
  }

  return isValidDistance(value) ? value : null;
}

interface StringIssues {
  readonly control: TemplateIssue[];
  readonly length: TemplateIssue[];
}

/**
 * Walks every string of a decoded value (arrays and plain objects, iteratively so a deep or wide
 * upload cannot exhaust the stack) and applies the doc-wide rules of REQ-F03-3.
 */
function collectStringIssues(decoded: unknown): StringIssues {
  const control: TemplateIssue[] = [];
  const length: TemplateIssue[] = [];
  const stack: Array<{ path: string; value: unknown }> = [{ path: '', value: decoded }];

  while (stack.length > 0) {
    const current = stack.pop();
    if (current === undefined) {
      break;
    }

    const node = current.value;
    if (typeof node === 'string') {
      if (hasControlCharacter(node)) {
        control.push({
          path: rootPathOf(current.path),
          message: 'String must not contain a control character (U+0000-U+001F, U+007F)',
        });
      }
      if (node.length > PLANNER_LIMITS.maxStringLength) {
        length.push({
          path: rootPathOf(current.path),
          message: `String must not exceed ${PLANNER_LIMITS.maxStringLength} characters`,
        });
      }
      continue;
    }

    if (Array.isArray(node)) {
      for (let index = node.length - 1; index >= 0; index -= 1) {
        stack.push({ path: childPath(current.path, index), value: node[index] });
      }
      continue;
    }

    if (isPlainObject(node)) {
      const keys = Object.keys(node);
      for (let index = keys.length - 1; index >= 0; index -= 1) {
        const key = keys[index];
        stack.push({ path: childPath(current.path, key), value: node[key] });
      }
    }
  }

  return { control, length };
}

/** The semantic rules of REQ-F03-5, applied only after the schema has passed. */
function collectSemanticIssues(template: Template): TemplateIssue[] {
  const issues: TemplateIssue[] = [];
  const declaredPhaseNames = new Set(template.phases.map((phase) => phase.name));
  const allowedPhaseNames = new Set(PLANNER_LIMITS.planPhases);
  const seenPhaseNames = new Set<string>();

  template.phases.forEach((phase, index) => {
    if (!allowedPhaseNames.has(phase.name)) {
      issues.push({
        path: `phases.${index}.name`,
        message: `Phase name must be one of ${PLANNER_LIMITS.planPhases.join(', ')}`,
      });
    }
    if (seenPhaseNames.has(phase.name)) {
      issues.push({ path: `phases.${index}.name`, message: 'Phase name must be unique' });
    }
    seenPhaseNames.add(phase.name);
  });

  const fractionTotal = template.phases.reduce((total, phase) => total + phase.fraction, 0);
  if (!(Math.abs(fractionTotal - 1) <= FRACTION_TOLERANCE)) {
    issues.push({ path: 'phases', message: 'Phase fractions must sum to 1' });
  }

  if (!(template.weeks.min <= template.weeks.ideal && template.weeks.ideal <= template.weeks.max)) {
    issues.push({ path: 'weeks', message: 'Weeks must satisfy min <= ideal <= max' });
  }

  if (template.weekPattern.quality === template.weekPattern.long) {
    issues.push({ path: 'weekPattern', message: 'Quality and long weekdays must differ' });
  }

  // A taper as long as the plan cannot be placed in front of the race.
  if (!(template.constraints.taperWeeks < template.weeks.max)) {
    issues.push({
      path: 'constraints.taperWeeks',
      message: 'Taper weeks must be fewer than weeks.max',
    });
  }

  template.sessions.forEach((session, sessionIndex) => {
    const sessionPath = `sessions.${sessionIndex}`;

    if (!declaredPhaseNames.has(session.phase)) {
      issues.push({
        path: `${sessionPath}.phase`,
        message: 'Session phase must be declared in phases',
      });
    }

    session.segments.forEach((segment, segmentIndex) => {
      const segmentPath = `${sessionPath}.segments.${segmentIndex}`;

      if (segment.pace !== undefined && parsePaceToken(segment.pace) === null) {
        issues.push({
          path: `${segmentPath}.pace`,
          message: 'Segment pace must match the pace grammar',
        });
      }

      if (segment.distanceKm !== undefined && !isValidDistance(segment.distanceKm)) {
        issues.push({ path: `${segmentPath}.distanceKm`, message: DISTANCE_MESSAGE });
      }
    });
  });

  // `stepKm` needs no rule here: the shared schema already rejects a negative value and the
  // contracted "hold" value 0 is accepted as is (REQ-F03-5).
  const progressions: ReadonlyArray<readonly [string, { readonly startKm: number | string }]> = [
    ['long', template.progression.long],
    ['quality', template.progression.quality],
  ];
  for (const [name, progression] of progressions) {
    if (typeof progression.startKm === 'string' && !parseExpression(progression.startKm).ok) {
      issues.push({ path: `progression.${name}.startKm`, message: EXPRESSION_MESSAGE });
    }
  }

  const tests = template.tests ?? [];
  tests.forEach((test, index) => {
    if (!isValidTestWeek(test.week)) {
      issues.push({ path: `tests.${index}.week`, message: TEST_WEEK_MESSAGE });
    }
  });

  return issues;
}

function isValidDistance(distanceKm: number | string): boolean {
  if (typeof distanceKm === 'number') {
    return distanceKm > 0;
  }

  if (EXACT_DISTANCE_TOKENS.includes(distanceKm)) {
    return true;
  }

  for (const prefix of PREFIXED_DISTANCE_TOKENS) {
    if (!distanceKm.startsWith(prefix)) {
      continue;
    }
    const digits = distanceKm.slice(prefix.length);
    if (!PROGRESS_COUNT_PATTERN.test(digits)) {
      continue;
    }
    const count = Number(digits);
    if (count >= MIN_DISTANCE_PROGRESS && count <= MAX_DISTANCE_PROGRESS) {
      return true;
    }
  }

  return false;
}

function isValidTestWeek(week: number | string): boolean {
  if (typeof week === 'number') {
    return Number.isInteger(week) && week >= MIN_TEST_WEEK && week <= MAX_TEST_WEEK;
  }

  return FRACTION_WEEK_PATTERN.test(week);
}

interface SchemaIssueLike {
  readonly path: readonly PropertyKey[];
  readonly message: string;
}

/** Maps shared-schema issues onto dotted paths, optionally under a prefix (REQ-F03-4). */
function mapSchemaIssues(schemaIssues: readonly SchemaIssueLike[], prefix = ''): TemplateIssue[] {
  return schemaIssues.map((issue) => ({
    path: mapSchemaPath(issue.path, prefix),
    message: sanitizeMessage(issue.message),
  }));
}

function mapSchemaPath(path: readonly PropertyKey[], prefix: string): string {
  const dotted = path.map((segment) => String(segment)).join('.');

  if (prefix === '') {
    return dotted === '' ? ROOT_PATH : dotted;
  }

  return dotted === '' ? prefix : `${prefix}.${dotted}`;
}

/** Aggregates, deduplicates and orders issues deterministically (REQ-F03-2). */
function normalizeIssues(issues: readonly TemplateIssue[]): readonly TemplateIssue[] {
  const frozen = issues.map((issue) => Object.freeze({ path: issue.path, message: issue.message }));

  frozen.sort(
    (left, right) => compareText(left.path, right.path) || compareText(left.message, right.message),
  );

  const unique: TemplateIssue[] = [];
  for (const issue of frozen) {
    const previous = unique[unique.length - 1];
    if (
      previous !== undefined &&
      previous.path === issue.path &&
      previous.message === issue.message
    ) {
      continue;
    }
    unique.push(issue);
  }

  return Object.freeze(unique);
}

/** Code-unit comparison: deterministic on every host, unlike a locale-aware collation. */
function compareText(left: string, right: string): number {
  if (left < right) {
    return -1;
  }
  if (left > right) {
    return 1;
  }
  return 0;
}

/** Truncates and de-controls a third-party message before it reaches a caller (REQ-F03-2). */
function sanitizeMessage(text: string): string {
  let sanitized = '';
  for (const character of text) {
    const code = character.codePointAt(0);
    sanitized += code === undefined || code <= 0x1f || code === 0x7f ? ' ' : character;
  }

  return sanitized.length > MAX_ISSUE_MESSAGE_LENGTH
    ? `${sanitized.slice(0, MAX_ISSUE_MESSAGE_LENGTH - 3)}...`
    : sanitized;
}

function hasControlCharacter(text: string): boolean {
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    if (code <= 0x1f || code === 0x7f) {
      return true;
    }
  }

  return false;
}

/**
 * The UTF-8 byte length limit of REQ-F03-3, computed from code units so no platform encoder is
 * needed; the scan stops at the first byte over the limit, so an oversized upload is cheap.
 */
function exceedsMaxTemplateBytes(text: string): boolean {
  const maxBytes = PLANNER_LIMITS.maxTemplateBytes;
  let bytes = 0;

  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);

    if (code < 0x80) {
      bytes += 1;
    } else if (code < 0x800) {
      bytes += 2;
    } else if (code >= 0xd800 && code <= 0xdbff) {
      const next = index + 1 < text.length ? text.charCodeAt(index + 1) : 0;
      if (next >= 0xdc00 && next <= 0xdfff) {
        bytes += 4;
        index += 1;
      } else {
        // A lone surrogate is encoded as the replacement character.
        bytes += 3;
      }
    } else {
      bytes += 3;
    }

    if (bytes > maxBytes) {
      return true;
    }
  }

  return false;
}

function readFormat(options: unknown): TemplateFormat {
  const format = readOption(options, 'format');

  if (format === undefined) {
    return JSON_FORMAT;
  }

  if (format === JSON_FORMAT || format === CSV_FORMAT) {
    return format;
  }

  throw new TemplateValidationError([
    { path: ROOT_PATH, message: 'Template format must be "json" or "csv"' },
  ]);
}

/** Reads one option defensively: `options` may be any value at a JavaScript call site. */
function readOption(options: unknown, key: string): unknown {
  if (typeof options !== 'object' || options === null) {
    return undefined;
  }

  return (options as Record<string, unknown>)[key];
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }

  const prototype = Object.getPrototypeOf(value);
  return prototype === null || prototype === Object.prototype;
}

function childPath(parent: string, segment: string | number): string {
  return parent === '' ? String(segment) : `${parent}.${segment}`;
}

function rootPathOf(path: string): string {
  return path === '' ? ROOT_PATH : path;
}

/**
 * A validated template is JSON-safe by construction (the shared schema emits only strings,
 * finite numbers, booleans, nulls, arrays and plain objects), so a JSON round-trip is an exact
 * deep copy: the result shares no reference with the input or with `options.header` (REQ-F03-7).
 */
function cloneTemplate(template: Template): Template {
  return JSON.parse(JSON.stringify(template)) as Template;
}
