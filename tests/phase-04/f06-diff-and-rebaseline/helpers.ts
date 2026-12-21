/**
 * Phase 04 F06 QA acceptance — shared fixtures, contract arithmetic and
 * invariant checkers for `diffPlans(a, b)` and `rebaselinePlan(plan, newVdot, now)`.
 *
 * Written from the feature card
 * (`docs/reports/phase-04/features/F06-diff-and-rebaseline.md`, REQ-F06-1 … REQ-F06-10,
 * AC-F06-1 … AC-F06-10) and DR-50 §A9/§A10 **before** reading
 * `packages/planner/src/{diff,rebaseline}.ts`. Every number here comes from the card,
 * the build plan (§4.3) or an `@coach/fitness` public call — never from the delivered
 * implementation.
 *
 * Deterministic: fixed data, local files only, no network, no clock, no randomness.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import ts from 'typescript';

import { trainingPaces, type TrainingPaces } from '../../../packages/fitness/src/index';
import {
  generatePlan,
  type FitnessProfileLike,
  type GoalLike,
  type VdotInfo,
} from '../../../packages/planner/src/generate-plan';
import { parsePaceToken } from '../../../packages/planner/src/pace-token';
import { parseTemplate } from '../../../packages/planner/src/parse-template';
import type { Plan, PlannedSession, PlanWeek } from '../../../packages/shared/src/domain/plan';
import type { Template } from '../../../packages/shared/src/domain/template';

export const REPO_ROOT = resolve(import.meta.dirname, '..', '..', '..');
export const PLANNER_DIR = join(REPO_ROOT, 'packages', 'planner');
export const PLANNER_SRC = join(PLANNER_DIR, 'src');
export const TEMPLATES_DIR = join(REPO_ROOT, 'templates');
export const BUILTIN_JSON = join(TEMPLATES_DIR, 'marathon-2day-v1.json');

/** The six VDOT-derived pace bases (REQ-F06-5); `goal`/`current_race` are the two frozen bases. */
export const VDOT_PACE_BASES = [
  'easy_slow',
  'easy_fast',
  'marathon',
  'threshold',
  'interval',
  'rep',
] as const;

export const FROZEN_PACE_BASES = ['goal', 'current_race'] as const;

/** The four week-level fields `WeekDiff.changedFields` may list (REQ-F06-2). */
export const WEEK_FIELDS = ['phase', 'startDate', 'plannedKm', 'isRecovery'] as const;

/** The six session-level fields `SessionDiff.changedFields` may list (REQ-F06-2). */
export const SESSION_FIELDS = [
  'date',
  'kind',
  'title',
  'plannedDistanceM',
  'targets',
  'strengthTemplate',
] as const;

export function readText(filePath: string): string {
  return readFileSync(filePath, 'utf8');
}

/** Recursively list files under `dir` as sorted POSIX-style relative paths. */
export function listFiles(dir: string, prefix = ''): string[] {
  return readdirSync(dir, { withFileTypes: true })
    .flatMap((entry) => {
      const relativePath = prefix === '' ? entry.name : `${prefix}/${entry.name}`;
      return entry.isDirectory() ? listFiles(join(dir, entry.name), relativePath) : [relativePath];
    })
    .sort();
}

/**
 * The F01 18-pattern purity table plus the F03 dynamic-`RegExp` arm — byte-identical
 * to the earlier suites, no pattern removed or softened (AC-F06-9 / REQ-F06-10).
 */
const FORBIDDEN_TOKENS: ReadonlyArray<readonly [RegExp, string]> = [
  [/\bDate\.now\b/, 'Date.now'],
  [/\bnew\s+Date\b/, 'new Date'],
  [/\bperformance\.now\b/, 'performance.now'],
  [/\bMath\.random\b/, 'Math.random'],
  [/\beval\s*\(/, 'eval'],
  [/\bnew\s+Function\b/, 'new Function'],
  [/\bFunction\s*\(/, 'Function('],
  [/\bnew\s+RegExp\b/, 'new RegExp'],
  [/\bconsole\./, 'console.'],
  [/from\s+['"]node:/, 'node: import'],
  [/\bprocess\./, 'process.'],
  [/\brequire\s*\(/, 'require('],
  [/\bfetch\s*\(/, 'fetch('],
  [/\bXMLHttpRequest\b/, 'XMLHttpRequest'],
  [/\bdangerouslySetInnerHTML\b/, 'dangerouslySetInnerHTML'],
  [/\binnerHTML\s*=/, 'innerHTML sink'],
  [/\blocalStorage\b/, 'localStorage'],
  [/\bwindow\./, 'window.'],
  [/\bdocument\./, 'document.'],
];

/** The labels of every purity pattern the given source still violates. */
export function violations(source: string): string[] {
  return FORBIDDEN_TOKENS.filter(([pattern]) => pattern.test(source)).map(([, label]) => label);
}

/** Strip string/template literals and comments so the table applies to CODE only. */
export function stripLiteralsAndComments(source: string): string {
  let out = '';
  let index = 0;
  while (index < source.length) {
    const char = source[index];
    const next = source[index + 1];
    if (char === '/' && next === '/') {
      while (index < source.length && source[index] !== '\n') index += 1;
      out += ' ';
      continue;
    }
    if (char === '/' && next === '*') {
      index += 2;
      while (index < source.length && !(source[index] === '*' && source[index + 1] === '/')) {
        index += 1;
      }
      index += 2;
      out += ' ';
      continue;
    }
    if (char === "'" || char === '"' || char === '`') {
      const quote = char;
      index += 1;
      while (index < source.length) {
        if (source[index] === '\\') {
          index += 2;
          continue;
        }
        if (source[index] === quote) {
          index += 1;
          break;
        }
        index += 1;
      }
      out += ' ';
      continue;
    }
    out += char;
    index += 1;
  }
  return out;
}

/**
 * Every static/dynamic import, `require` and re-export specifier of a TypeScript
 * source, detected from the **TypeScript AST** (DR-54): string literals are ignored
 * by construction, so a hostile payload written as data is not counted while every
 * real specifier still is.
 */
export function codeSpecifiers(source: string): string[] {
  const file = ts.createSourceFile(
    'f06-import-probe.ts',
    source,
    ts.ScriptTarget.ES2022,
    true,
    ts.ScriptKind.TS,
  );
  const found: string[] = [];

  const visit = (node: ts.Node): void => {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      const specifier = node.moduleSpecifier;
      if (specifier !== undefined && ts.isStringLiteral(specifier)) found.push(specifier.text);
    } else if (ts.isImportEqualsDeclaration(node)) {
      const reference = node.moduleReference;
      if (
        ts.isExternalModuleReference(reference) &&
        reference.expression !== undefined &&
        ts.isStringLiteral(reference.expression)
      ) {
        found.push(reference.expression.text);
      }
    } else if (ts.isCallExpression(node)) {
      const isDynamicImport = node.expression.kind === ts.SyntaxKind.ImportKeyword;
      const isRequire = ts.isIdentifier(node.expression) && node.expression.text === 'require';
      const first = node.arguments[0];
      if ((isDynamicImport || isRequire) && first !== undefined && ts.isStringLiteral(first)) {
        found.push(first.text);
      }
    }
    ts.forEachChild(node, visit);
  };

  visit(file);
  return found;
}

/* -------------------------------------------------------------------------- */
/* Fixtures — the Appendix A owner scenario on the shipped built-in template    */
/* -------------------------------------------------------------------------- */

/** Appendix A: the owner goal (a marathon in 4:00:00 on 2027-06-20). */
export const OWNER_GOAL: GoalLike = { distance_m: 42_195, time_s: 14_400, raceDate: '2027-06-20' };

/** Appendix A: the synthetic demo profile (structural for `FitnessProfileLike`). */
export const OWNER_PROFILE: FitnessProfileLike = {
  longestRecentRunKm: 12,
  avgWeeklyKm4w: 20,
  runsPerWeek: 2,
  runDays: ['sat', 'sun'],
  strengthDays: ['mon', 'wed', 'thu'],
};

/** Appendix C: the owner's half marathon (2:22:22) yields VDOT 29.72. */
export const OWNER_VDOT = 29.72;

/** Appendix A: `confidence: stale` (week 1 carries the 5K time trial). */
export const OWNER_VDOT_INFO: VdotInfo = { currentVdot: OWNER_VDOT, confidence: 'stale' };

/** The owner scenario's `now` (a Monday, 30 whole weeks before the race week). */
export const OWNER_NOW = '2026-11-23';

/** The improved VDOT of the happy path (AC-F06-3's `newVdot = 32`). */
export const IMPROVED_VDOT = 32;

/** A lower VDOT (the "declined fitness" happy-path arm). */
export const LOWER_VDOT = 27;

/** The shipped built-in template through the F03 trust boundary. */
export function builtinTemplate(): Template {
  return parseTemplate(readText(BUILTIN_JSON));
}

export interface OwnerPlanOptions {
  template?: Template;
  profile?: FitnessProfileLike;
  goal?: GoalLike;
  vdotInfo?: VdotInfo;
  now?: string;
}

/** The owner plan the card's AC-F06-3 names ("a plan generated from the built-in template"). */
export function ownerPlan(options: OwnerPlanOptions = {}): Plan {
  return generatePlan(
    options.template ?? builtinTemplate(),
    options.profile ?? OWNER_PROFILE,
    options.goal ?? OWNER_GOAL,
    options.vdotInfo ?? OWNER_VDOT_INFO,
    options.now ?? OWNER_NOW,
  ).plan;
}

/* -------------------------------------------------------------------------- */
/* Pure calendar + plan accessors (contract arithmetic, tests only)            */
/* -------------------------------------------------------------------------- */

/** A local calendar date shifted by whole days (pure UTC arithmetic, tests only). */
export function addDays(date: string, days: number): string {
  const [year, month, day] = date.split('-').map(Number);
  const shifted = new Date(Date.UTC(year, month - 1, day) + days * 86_400_000);
  const mm = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(shifted.getUTCDate()).padStart(2, '0');
  return `${shifted.getUTCFullYear()}-${mm}-${dd}`;
}

/** A deep, mutable copy of any JSON-shaped value (the tests' only mutation tool). */
export function copy<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

/** Canonical serialization — the byte-identity comparison the card's ACs use. */
export function json(value: unknown): string {
  return JSON.stringify(value);
}

/** Recursively freeze a plan so any mutation attempt throws in strict mode. */
export function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === 'object') {
    for (const entry of Object.values(value as Record<string, unknown>)) deepFreeze(entry);
    Object.freeze(value);
  }
  return value;
}

/** The week with `weekNo`, or a thrown error when the plan does not carry it. */
export function weekOf(plan: Plan, weekNo: number): PlanWeek {
  const found = plan.weeks.find((entry) => entry.weekNo === weekNo);
  if (found === undefined) throw new Error(`plan has no week ${weekNo}`);
  return found;
}

/** The run sessions of a week (everything that is not a strength session). */
export function runSessions(week: PlanWeek): PlannedSession[] {
  return week.sessions.filter((session) => session.slot !== 'strength');
}

/** Every run session of a plan with its week (AC-F06-4 / AC-F06-5 walks). */
export function runSessionsOf(plan: Plan): Array<{ week: PlanWeek; session: PlannedSession }> {
  return plan.weeks.flatMap((week) => runSessions(week).map((session) => ({ week, session })));
}

/**
 * A week is **past** when `PlanWeek.startDate <= now` and **future** when
 * `startDate > now` (REQ-F06-4 / DR-50 §A9 — the in-progress week is history).
 */
export function isPast(week: PlanWeek, now: string): boolean {
  return week.startDate <= now;
}

export function pastWeeks(plan: Plan, now: string): PlanWeek[] {
  return plan.weeks.filter((week) => isPast(week, now));
}

export function futureWeeks(plan: Plan, now: string): PlanWeek[] {
  return plan.weeks.filter((week) => !isPast(week, now));
}

/** The weekday index of the seven ids (`mon` = 0 … `sun` = 6) — for ordering fixtures. */
export const WEEKDAY_INDEX: Readonly<Record<string, number>> = {
  mon: 0,
  tue: 1,
  wed: 2,
  thu: 3,
  fri: 4,
  sat: 5,
  sun: 6,
};

/* -------------------------------------------------------------------------- */
/* Contract arithmetic — the re-resolved pace of one label (REQ-F06-5)         */
/* -------------------------------------------------------------------------- */

/** The `trainingPaces` field of each VDOT-derived base (REQ-F06-5 / DR-50 §A6). */
const PACE_FIELD: Readonly<Record<string, keyof TrainingPaces>> = {
  easy_slow: 'easySlow',
  easy_fast: 'easyFast',
  marathon: 'marathon',
  threshold: 'threshold',
  interval: 'interval',
  rep: 'repetition',
};

/**
 * The pace a label must re-resolve to for `newVdot` (REQ-F06-5): the
 * `trainingPaces(newVdot)` field of the six VDOT bases plus the label's own
 * `±N s` offset. `null` for `goal` / `current_race` (left unchanged) and for an
 * unparseable label.
 */
export function expectedPaceFor(label: string, newVdot: number): number | null {
  const token = parsePaceToken(label);
  if (token === null) return null;
  const field = PACE_FIELD[token.base];
  if (field === undefined) return null;
  return trainingPaces(newVdot)[field] + token.offsetSeconds;
}

/** True when the label re-resolves from a VDOT (the six bases, not `goal`/`current_race`). */
export function isVdotLabel(label: string): boolean {
  const token = parsePaceToken(label);
  return token !== null && (VDOT_PACE_BASES as readonly string[]).includes(token.base);
}

/**
 * The week numbers a diff MUST report for a rebaseline from `plan` to `newVdot`:
 * exactly the future weeks (`startDate > now`) whose targets contain at least one
 * label whose re-resolved pace differs from the plan's current pace (REQ-F06-4 /
 * REQ-F06-5). Past weeks can never appear; a future week whose paces happen to be
 * unchanged must not appear (the card reports a target-less change as unchanged).
 */
export function expectedChangedWeekNos(plan: Plan, newVdot: number, now: string): number[] {
  return plan.weeks
    .filter((week) => !isPast(week, now))
    .filter((week) =>
      runSessions(week).some((session) =>
        session.targets.some((target) => {
          const expected = expectedPaceFor(target.label, newVdot);
          return expected !== null && expected !== target.paceSecPerKm;
        }),
      ),
    )
    .map((week) => week.weekNo);
}

/* -------------------------------------------------------------------------- */
/* Invariant checkers (each returns the violations it finds)                    */
/* -------------------------------------------------------------------------- */

/**
 * AC-F06-3 / REQ-F06-4 — every week with `startDate <= now` in `after` must be
 * byte-identical to `before`: deep equality of the whole week (order, session
 * ids, targets, `plannedKm`, `isRecovery`, `phase`, `startDate`).
 */
export function frozenViolations(before: Plan, after: Plan, now: string): string[] {
  const violations: string[] = [];

  if (after.weeks.length !== before.weeks.length) {
    violations.push(`week count changed: ${before.weeks.length} -> ${after.weeks.length}`);
    return violations;
  }

  for (const [index, original] of before.weeks.entries()) {
    if (!isPast(original, now)) continue;
    const updated = after.weeks[index];
    if (updated === undefined) {
      violations.push(`week ${original.weekNo} disappeared`);
      continue;
    }
    if (updated.weekNo !== original.weekNo) {
      violations.push(
        `week ${original.weekNo} moved to position ${index} with weekNo ${updated.weekNo}`,
      );
    }
    if (json(updated) !== json(original)) {
      violations.push(`past week ${original.weekNo} (start ${original.startDate}) changed`);
    }
    if (updated.isRecovery !== original.isRecovery) {
      violations.push(`past week ${original.weekNo} isRecovery changed`);
    }
    if (updated.plannedKm !== original.plannedKm) {
      violations.push(`past week ${original.weekNo} plannedKm changed`);
    }
    const ids = (week: PlanWeek) => week.sessions.map((session) => session.id).join(',');
    if (ids(updated) !== ids(original)) {
      violations.push(`past week ${original.weekNo} session ids/order changed`);
    }
  }

  return violations;
}

/**
 * REQ-F06-4 / REQ-F06-5 — week order and every non-pace field survive a
 * rebaseline untouched: distances, `kind`, `title`, `date`, `day`, `slot`,
 * `templateSessionId`, `strengthTemplate`, `phase`, `startDate`, `plannedKm`,
 * `isRecovery` and every id.
 */
export function nonPaceViolations(before: Plan, after: Plan): string[] {
  const violations: string[] = [];

  if (after.weeks.length !== before.weeks.length) {
    violations.push(`week count changed: ${before.weeks.length} -> ${after.weeks.length}`);
    return violations;
  }

  for (const [index, original] of before.weeks.entries()) {
    const updated = after.weeks[index];
    if (updated === undefined) {
      violations.push(`week ${original.weekNo} disappeared`);
      continue;
    }
    if (updated.weekNo !== original.weekNo) {
      violations.push(`position ${index}: weekNo ${original.weekNo} -> ${updated.weekNo}`);
    }
    if (updated.startDate !== original.startDate) {
      violations.push(`week ${original.weekNo} startDate changed`);
    }
    if (updated.phase !== original.phase) {
      violations.push(`week ${original.weekNo} phase changed`);
    }
    if (updated.plannedKm !== original.plannedKm) {
      violations.push(`week ${original.weekNo} plannedKm changed`);
    }
    if (updated.isRecovery !== original.isRecovery) {
      violations.push(`week ${original.weekNo} isRecovery changed`);
    }
    if (updated.sessions.length !== original.sessions.length) {
      violations.push(`week ${original.weekNo} session count changed`);
      continue;
    }

    for (const [position, session] of original.sessions.entries()) {
      const next = updated.sessions[position];
      if (next === undefined) {
        violations.push(`week ${original.weekNo} session ${session.id} disappeared`);
        continue;
      }
      const label = `week ${original.weekNo} session ${session.id}`;
      if (next.id !== session.id) violations.push(`${label}: id changed`);
      if (next.day !== session.day) violations.push(`${label}: day changed`);
      if (next.slot !== session.slot) violations.push(`${label}: slot changed`);
      if (next.date !== session.date) violations.push(`${label}: date changed`);
      if (next.kind !== session.kind) violations.push(`${label}: kind changed`);
      if (next.title !== session.title) violations.push(`${label}: title changed`);
      if (next.plannedDistanceM !== session.plannedDistanceM) {
        violations.push(`${label}: plannedDistanceM changed`);
      }
      if (next.strengthTemplate !== session.strengthTemplate) {
        violations.push(`${label}: strengthTemplate changed`);
      }
      if (next.templateSessionId !== session.templateSessionId) {
        violations.push(`${label}: templateSessionId changed`);
      }
      if (next.targets.length !== session.targets.length) {
        violations.push(`${label}: target count changed`);
        continue;
      }
      for (const [targetIndex, target] of session.targets.entries()) {
        const updatedTarget = next.targets[targetIndex];
        if (updatedTarget.label !== target.label) {
          violations.push(`${label}: target ${targetIndex} label changed`);
        }
      }
    }
  }

  return violations;
}

/**
 * AC-F06-4 / REQ-F06-5/6 — in every future week (`startDate > now`) each target
 * re-resolves from `newVdot` by its own label, and every `goal` / `current_race`
 * target keeps its pace (the 3-argument contract cannot see the goal or the
 * template's target distance).
 */
export function futurePaceViolations(
  before: Plan,
  after: Plan,
  newVdot: number,
  now: string,
): string[] {
  const violations: string[] = [];

  for (const [index, original] of before.weeks.entries()) {
    if (isPast(original, now)) continue;
    const updated = after.weeks[index];
    if (updated === undefined) {
      violations.push(`future week ${original.weekNo} disappeared`);
      continue;
    }
    for (const [position, session] of original.sessions.entries()) {
      const next = updated.sessions[position];
      if (next === undefined) {
        violations.push(`future week ${original.weekNo} session ${session.id} disappeared`);
        continue;
      }
      for (const [targetIndex, target] of session.targets.entries()) {
        const updatedTarget = next.targets[targetIndex];
        const where = `week ${original.weekNo} session ${session.id} target ${targetIndex}`;
        if (updatedTarget.label !== target.label) {
          violations.push(`${where}: label changed`);
        }
        const expected = expectedPaceFor(target.label, newVdot);
        if (expected === null) {
          if (updatedTarget.paceSecPerKm !== target.paceSecPerKm) {
            violations.push(
              `${where}: "${target.label}" must keep ${String(target.paceSecPerKm)}, ` +
                `got ${String(updatedTarget.paceSecPerKm)}`,
            );
          }
          continue;
        }
        if (updatedTarget.paceSecPerKm !== expected) {
          violations.push(
            `${where}: "${target.label}" at VDOT ${newVdot} must be ${expected}, ` +
              `got ${String(updatedTarget.paceSecPerKm)}`,
          );
        }
      }
    }
  }

  return violations;
}

/**
 * AC-F06-5 / REQ-F06-8 — the `Plan` envelope: `id`, `schemaVersion`, `createdAt`,
 * `deletedAt`, `templateId` and `inputHash` verbatim, `version + 1`,
 * `updatedAt === `${now}T00:00:00.000Z`` and the same week order/count.
 */
export function envelopeViolations(before: Plan, after: Plan, now: string): string[] {
  const violations: string[] = [];

  for (const field of [
    'id',
    'schemaVersion',
    'createdAt',
    'deletedAt',
    'templateId',
    'inputHash',
  ] as const) {
    if (json(after[field]) !== json(before[field])) {
      violations.push(`${field} changed: ${json(before[field])} -> ${json(after[field])}`);
    }
  }
  if (after.version !== before.version + 1) {
    violations.push(`version ${before.version} -> ${after.version} (expected +1)`);
  }
  if (after.updatedAt !== `${now}T00:00:00.000Z`) {
    violations.push(`updatedAt ${String(after.updatedAt)} != ${now}T00:00:00.000Z`);
  }
  if (after.weeks.length !== before.weeks.length) {
    violations.push(`weeks.length ${before.weeks.length} -> ${after.weeks.length}`);
  }
  const order = (plan: Plan) => plan.weeks.map((week) => week.weekNo).join(',');
  if (order(after) !== order(before)) violations.push('week order changed');

  return violations;
}

/** Every value of every target of every run session, for equality/`Set` probes. */
export function targetLabels(plan: Plan): string[] {
  return runSessionsOf(plan).flatMap(({ session }) =>
    session.targets.map((target) => target.label),
  );
}
