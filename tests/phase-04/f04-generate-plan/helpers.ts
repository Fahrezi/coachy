/**
 * Phase 04 F04 QA acceptance — shared fixtures, contract arithmetic and
 * invariant checkers for `generatePlan(template, profile, goal, vdotInfo, now)`.
 *
 * Written from the feature card
 * (`docs/reports/phase-04/features/F04-generate-plan.md`, REQ-F04-1 … REQ-F04-12,
 * AC-F04-1 … AC-F04-12) **before** reading
 * `packages/planner/src/generate-plan.ts`. Every number in this file comes from
 * the card, the build plan (Appendix A/B/C) or an `@coach/fitness` public call —
 * never from the delivered implementation.
 *
 * Deterministic: fixed data, local files only, no network, no clock, no
 * randomness.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import ts from 'typescript';

import {
  FITNESS_CONFIG,
  equivalentTime,
  trainingPaces,
  vdotFromResult,
  type TrainingPaces,
} from '../../../packages/fitness/src/index';
import {
  generatePlan,
  type FitnessProfileLike,
  type GoalLike,
  type PlanWarning,
  type VdotInfo,
} from '../../../packages/planner/src/generate-plan';
import { parsePaceToken } from '../../../packages/planner/src/pace-token';
import { parseTemplate } from '../../../packages/planner/src/parse-template';
import type { Plan, PlannedTarget, PlanWeek } from '../../../packages/shared/src/domain/plan';
import type { Template, TemplateSession } from '../../../packages/shared/src/domain/template';

export const REPO_ROOT = resolve(import.meta.dirname, '..', '..', '..');
export const PLANNER_DIR = join(REPO_ROOT, 'packages', 'planner');
export const PLANNER_SRC = join(PLANNER_DIR, 'src');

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
 * Every static/dynamic import and re-export specifier in a TypeScript source,
 * detected from the TypeScript AST (the DR-54 form): string literals are ignored
 * by construction, so a hostile payload written as data is not counted as an
 * import while every real specifier is.
 */
export function codeSpecifiers(source: string): string[] {
  const file = ts.createSourceFile(
    'f04-import-probe.ts',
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
/* Contract arithmetic (REQ-F04-2 / REQ-F04-4 / REQ-F04-6 / REQ-F04-7)         */
/* -------------------------------------------------------------------------- */

/** Round half-up to a whole number (the card's rounding for meters and seconds). */
export function roundHalfUp(value: number): number {
  return Math.floor(value + 0.5);
}

/** Round half-up to 0.1 km, the plan's distance granularity (REQ-F04-3 / REQ-F04-5). */
export function roundToTenth(value: number): number {
  return Math.floor(value * 10 + 0.5) / 10;
}

/** A local calendar date shifted by whole days (pure UTC arithmetic, tests only). */
export function addDays(date: string, days: number): string {
  const [year, month, day] = date.split('-').map(Number);
  const shifted = new Date(Date.UTC(year, month - 1, day) + days * 86_400_000);
  const mm = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(shifted.getUTCDate()).padStart(2, '0');
  return `${shifted.getUTCFullYear()}-${mm}-${dd}`;
}

/** Monday-based index of the seven weekday ids (`mon` = 0 … `sun` = 6). */
export const WEEKDAY_INDEX: Readonly<Record<string, number>> = {
  mon: 0,
  tue: 1,
  wed: 2,
  thu: 3,
  fri: 4,
  sat: 5,
  sun: 6,
};

/**
 * The worst-case slack of the +10 % rule caused by the 0.1 km rounding of
 * `plannedKm`: with `aTrue ∈ [a − 0.05, a + 0.05]` and `bTrue ∈ [b − 0.05, b + 0.05]`
 * and `bTrue ≤ aTrue × (1 + pct)`, the reported values satisfy
 * `b ≤ a × (1 + pct) + 0.05 × (1 + pct) + 0.05`. At pct = 0.10 that is 0.105; the
 * constant below is the exact bound rounded up to two decimals.
 */
export const VOLUME_ROUNDING_SLACK = 0.11;

/** The recovery-week comparison slack: two 0.1 km roundings plus the factor (AC-F04-4). */
export const RECOVERY_ROUNDING_SLACK = 0.11;

/**
 * The effective VDOT of week `week` (1-based) per REQ-F04-7 / DR-50 §A6:
 * the linear line from the current VDOT to the goal VDOT, capped by
 * `FITNESS_CONFIG.realisticMaxRate` VDOT points per week; no invented decline
 * when the goal is not faster.
 */
export function blendVdot(
  currentVdot: number,
  goal: GoalLike,
  week: number,
  totalWeeks: number,
): number {
  const goalVdot = vdotFromResult(goal.distance_m, goal.time_s);
  if (goalVdot <= currentVdot) {
    return currentVdot;
  }
  const targetLine =
    currentVdot + ((goalVdot - currentVdot) * (week - 1)) / Math.max(1, totalWeeks - 1);
  const cap = currentVdot + FITNESS_CONFIG.realisticMaxRate * (week - 1);
  return Math.min(targetLine, cap);
}

/** The VDOT-derived pace field of each of the six fitness bases (REQ-F04-6 / DR-50 §A6). */
const PACE_FIELD: Readonly<Record<string, keyof TrainingPaces>> = {
  easy_slow: 'easySlow',
  easy_fast: 'easyFast',
  marathon: 'marathon',
  threshold: 'threshold',
  interval: 'interval',
  rep: 'repetition',
};

/**
 * The pace a source token string must resolve to for a week whose effective VDOT
 * is `vdot` (REQ-F04-6): the `@coach/fitness` value for the six VDOT bases, the
 * goal line for `goal`, the template target distance for `current_race`, plus the
 * token's `±N s` offset.
 */
export function expectedPaceSecPerKm(
  label: string,
  vdot: number,
  goal: GoalLike,
  templateTargetDistanceM: number,
): number {
  const token = parsePaceToken(label);
  if (token === null) {
    throw new Error(`QA fixture problem: "${label}" is not a pace token`);
  }
  if (token.base === 'goal') {
    return roundHalfUp(goal.time_s / (goal.distance_m / 1000)) + token.offsetSeconds;
  }
  if (token.base === 'current_race') {
    const km = templateTargetDistanceM / 1000;
    return roundHalfUp(equivalentTime(vdot, templateTargetDistanceM) / km) + token.offsetSeconds;
  }
  return trainingPaces(vdot)[PACE_FIELD[token.base]] + token.offsetSeconds;
}

/* -------------------------------------------------------------------------- */
/* Fixtures — Appendix A profile, §4.1 template values, every phase populated   */
/* -------------------------------------------------------------------------- */

/** The Appendix A demo profile (build plan Appendix A), structural for `FitnessProfileLike`. */
export const OWNER_PROFILE: FitnessProfileLike = {
  longestRecentRunKm: 12,
  avgWeeklyKm4w: 20,
  runsPerWeek: 2,
  runDays: ['sat', 'sun'],
  strengthDays: ['mon', 'wed', 'thu'],
};

/** The Appendix A goal: marathon in 4:00:00 on 2027-06-20. */
export const OWNER_GOAL: GoalLike = { distance_m: 42_195, time_s: 14_400, raceDate: '2027-06-20' };

/** The Appendix C VDOT of the owner's half marathon (2:22:22). */
export const OWNER_VDOT = 29.72;

/** The `now` of the owner scenario (a Monday), 30 whole weeks before the race week. */
export const OWNER_NOW = '2026-11-23';

/** The stale baseline the owner has (Appendix A: 5K time trial in week 1). */
export const OWNER_STALE: VdotInfo = { currentVdot: OWNER_VDOT, confidence: 'stale' };

/** The §4.1 example / Appendix B weekly constraints (the QA fixture template's values). */
export const WEEKLY = Object.freeze({
  maxWeeklyIncreasePct: 10,
  allowLongRunShareAbove: 0.6,
  recoveryWeekEvery: 4,
  recoveryWeekFactor: 0.7,
  maxLongRunKm: 30,
  taperWeeks: 3,
  weeksMin: 20,
  weeksIdeal: 30,
  weeksMax: 40,
});

/** The same fitness, measured — no week-1 time trial (REQ-F04-9). */
export const OWNER_MEASURED: VdotInfo = { currentVdot: OWNER_VDOT, confidence: 'measured' };

/**
 * A complete §4.1-shaped template: the example's weeks/constraints/pattern and
 * Appendix B's four phases, each with one quality and one long session so every
 * generated week can carry both slots (AC-F04-2). Values only; no derived data.
 */
export function templateDoc(): Record<string, unknown> {
  return {
    schemaVersion: 1,
    id: 'qa-marathon-2day-v1',
    name: 'QA marathon, 2 runs per week',
    author: 'qa',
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
        id: 'q-base-strides',
        phase: 'base',
        slot: 'quality',
        kind: 'easy',
        segments: [
          { type: 'easy', distanceKm: 'fill', pace: 'easy_fast' },
          { type: 'strides', count: 4, seconds: 20 },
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
        segments: [
          { type: 'warmup', distanceKm: 2, pace: 'easy_slow' },
          { type: 'tempo', distanceKm: 'progress-4', pace: 'threshold' },
          { type: 'cooldown', distanceKm: 2, pace: 'easy_slow' },
        ],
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
        segments: [
          { type: 'warmup', distanceKm: 2, pace: 'easy_slow' },
          { type: 'race', distanceKm: 'progress-2', pace: 'goal' },
          { type: 'cooldown', distanceKm: 2, pace: 'easy_slow' },
        ],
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
        segments: [
          { type: 'warmup', distanceKm: 2, pace: 'easy_slow' },
          { type: 'race', distanceKm: 'progress-3', pace: 'goal+3s' },
          { type: 'cooldown', distanceKm: 2, pace: 'easy_slow' },
        ],
      },
      {
        id: 'l-taper-easy',
        phase: 'taper',
        slot: 'long',
        kind: 'long',
        segments: [{ type: 'easy', distanceKm: 'progress', pace: 'easy_fast' }],
      },
    ],
    tests: [
      { week: 'fraction:0.55', kind: 'race', distance_m: 21_097, label: 'Half marathon test' },
    ],
  };
}

/** A parsed `Template` from a (possibly mutated) document, through F03's `parseTemplate`. */
export function templateFrom(doc: Record<string, unknown> = templateDoc()): Template {
  return parseTemplate(JSON.stringify(doc));
}

/** A parsed `Template` from an explicit document (a fixture of its own shape). */
export function parsedTemplate(doc: Record<string, unknown>): Template {
  return parseTemplate(JSON.stringify(doc));
}

/** The default complete template (fresh copy on every call). */
export function fullTemplate(): Template {
  return templateFrom(templateDoc());
}

/** Parse a template after `mutate` edits its document, so a fixture stays one shape. */
export function mutatedTemplate(mutate: (doc: Record<string, unknown>) => void): Template {
  const doc = templateDoc();
  mutate(doc);
  return parseTemplate(JSON.stringify(doc));
}

/** Set one `constraints` field on a fresh document and parse it. */
export function templateWithConstraint(
  field: string,
  value: number,
  extra?: (doc: Record<string, unknown>) => void,
): Template {
  return mutatedTemplate((doc) => {
    (doc.constraints as Record<string, unknown>)[field] = value;
    extra?.(doc);
  });
}

export interface GenerateOptions {
  template?: Template;
  profile?: FitnessProfileLike;
  goal?: GoalLike;
  vdotInfo?: VdotInfo;
  now?: string;
}

/** `generatePlan` with the owner scenario as the default (AC-F04-1). */
export function generate(options: GenerateOptions = {}): {
  plan: Plan;
  warnings: PlanWarning[];
} {
  return generatePlan(
    options.template ?? fullTemplate(),
    options.profile ?? OWNER_PROFILE,
    options.goal ?? OWNER_GOAL,
    options.vdotInfo ?? OWNER_STALE,
    options.now ?? OWNER_NOW,
  );
}

/** `generatePlan` with every argument passed verbatim (no default fallback). */
export function generateRaw(
  template: unknown,
  profile: unknown,
  goal: unknown,
  vdotInfo: unknown,
  now: unknown,
): { plan: Plan; warnings: PlanWarning[] } {
  return generatePlan(
    template as Template,
    profile as FitnessProfileLike,
    goal as GoalLike,
    vdotInfo as VdotInfo,
    now as string,
  );
}

/* -------------------------------------------------------------------------- */
/* Plan accessors                                                             */
/* -------------------------------------------------------------------------- */

/** The run sessions of a week (everything that is not a strength session). */
export function runSessions(week: PlanWeek) {
  return week.sessions.filter((session) => session.slot !== 'strength');
}

/** Sum of the week's run distances in km, rounded half-up to 0.1 km (REQ-F04-5). */
export function plannedKmOf(week: PlanWeek): number {
  const meters = runSessions(week).reduce((sum, session) => sum + session.plannedDistanceM, 0);
  return roundToTenth(meters / 1000);
}

/** The week with `weekNo`, or a thrown error when the plan does not carry it. */
export function week(plan: Plan, weekNo: number): PlanWeek {
  const found = plan.weeks.find((entry) => entry.weekNo === weekNo);
  if (found === undefined) throw new Error(`plan has no week ${weekNo}`);
  return found;
}

/** Every target of every run session, with the week and session it belongs to. */
export function allRunTargets(plan: Plan): Array<{
  weekNo: number;
  sessionId: string;
  token: string;
  target: PlannedTarget;
}> {
  return plan.weeks.flatMap((entry) =>
    runSessions(entry).flatMap((session) =>
      session.targets.map((target) => ({
        weekNo: entry.weekNo,
        sessionId: session.id,
        token: session.templateSessionId ?? 'test',
        target,
      })),
    ),
  );
}

/** The labels of a week's targets, in declaration order (deduplicated by the contract). */
export function labelsOf(weekEntry: PlanWeek): string[] {
  return weekEntry.sessions.flatMap((session) => session.targets.map((target) => target.label));
}

/** Truthy when the plan carries a session on `day` in `weekNo`. */
export function hasSessionOn(plan: Plan, weekNo: number, day: string): boolean {
  return week(plan, weekNo).sessions.some((session) => session.day === day);
}

/* -------------------------------------------------------------------------- */
/* Invariant checkers (each returns the violations it finds)                    */
/* -------------------------------------------------------------------------- */

/**
 * The long-run share of a week: the largest run distance in km over the week's
 * planned km (the `volumeReadiness` definition of the peak long-run share).
 */
export function longRunShareOf(weekEntry: PlanWeek): number {
  const sessions = runSessions(weekEntry);
  if (sessions.length === 0 || weekEntry.plannedKm === 0) return 0;
  const longestKm = Math.max(...sessions.map((session) => session.plannedDistanceM / 1000));
  return longestKm / weekEntry.plannedKm;
}

export interface VolumeRuleOptions {
  /** `Template.constraints.maxWeeklyIncreasePct`. */
  maxWeeklyIncreasePct: number;
  /** `Template.constraints.allowLongRunShareAbove` — the §4.2 share-flag exception. */
  allowLongRunShareAbove: number;
  /**
   * When true, a pair whose later week carries a fixed test/race distance is
   * skipped. Kept for the grid arm that isolates the ramp rule; since the
   * rework-1 gate (DR-58) the carve-out of REQ-F04-5(c) is part of the rule
   * itself, so the unfiltered arms are asserted without it.
   */
  skipTestWeeks?: boolean;
}

/**
 * The week's template-declared fixed test / time-trial distance in km
 * (REQ-F04-5(c), gate §3.1): the sessions whose distance is a fixed
 * `tests[].distance_m` or the stale week-1 5K time trial, i.e. the run sessions
 * with `templateSessionId === null`. Rounding is the plan's 0.1 km granularity.
 */
export function fixedTestKm(weekEntry: PlanWeek): number {
  const meters = runSessions(weekEntry)
    .filter((session) => session.templateSessionId === null)
    .reduce((sum, session) => sum + session.plannedDistanceM, 0);
  return roundToTenth(meters / 1000);
}

/**
 * Every +10 % violation of REQ-F04-5 / AC-F04-3: two consecutive **non-recovery**
 * weeks where the later week rises by more than `maxWeeklyIncreasePct`, outside
 * the three exceptions of REQ-F04-5 — (a) the return from a recovery week (not a
 * consecutive non-recovery pair), (b) a rise justified by the template's long-run
 * share flag, and (c) a rise attributable to a template-declared fixed
 * test/time-trial distance, bounded by the gate's two bounds (DR-58 / gate §3.1):
 *
 *   (c1) `plannedKm(w) − fixedTestKm(w) ≤ cap × plannedKm(prev) + 0.11`
 *   (c2) `plannedKm(w) ≤ cap × plannedKm(prev) + fixedTestKm(w) + 0.11`
 *
 * `VOLUME_ROUNDING_SLACK` (0.11) is applied once per bound and is unchanged; the
 * cap and its exceptions are unchanged for weeks without a fixed test. A
 * planner-caused rise (everything that is not the fixed distance) is still a
 * violation, and a week may exceed the cap by at most the fixed distance itself.
 */
export function volumeRuleViolations(plan: Plan, options: VolumeRuleOptions): string[] {
  const violations: string[] = [];
  const factor = 1 + options.maxWeeklyIncreasePct / 100;

  for (let index = 0; index + 1 < plan.weeks.length; index += 1) {
    const previous = plan.weeks[index];
    const next = plan.weeks[index + 1];
    if (previous.isRecovery || next.isRecovery) continue;
    if (options.skipTestWeeks === true && hasTestOn(next)) continue;

    const allowed = previous.plannedKm * factor + VOLUME_ROUNDING_SLACK;
    if (next.plannedKm <= allowed) continue;

    const shareJustified = longRunShareOf(next) > options.allowLongRunShareAbove;
    if (shareJustified) continue;

    const fixed = fixedTestKm(next);
    if (fixed > 0) {
      const plannerChosen = next.plannedKm - fixed;
      const remainderOverCap = plannerChosen > allowed;
      const hardBoundOverCap = next.plannedKm > allowed + fixed;
      if (!remainderOverCap && !hardBoundOverCap) continue;
      violations.push(
        `week ${next.weekNo} rises ${previous.plannedKm.toFixed(1)} -> ` +
          `${next.plannedKm.toFixed(1)} km (> ${options.maxWeeklyIncreasePct} % allowed ` +
          `${allowed.toFixed(2)} km; fixed test ${fixed.toFixed(1)} km => planner-chosen ` +
          `${plannerChosen.toFixed(1)} km, c1 ${remainderOverCap ? 'FAIL' : 'ok'} / ` +
          `c2 ${hardBoundOverCap ? 'FAIL' : 'ok'})`,
      );
      continue;
    }

    violations.push(
      `week ${next.weekNo} rises ${previous.plannedKm.toFixed(1)} -> ` +
        `${next.plannedKm.toFixed(1)} km (> ${options.maxWeeklyIncreasePct} % allowed ` +
        `${allowed.toFixed(2)} km)`,
    );
  }

  return violations;
}

/** True when the week carries a session whose distance is a fixed test/race distance. */
export function hasTestOn(weekEntry: PlanWeek): boolean {
  return weekEntry.sessions.some(
    (session) => session.templateSessionId === null && session.slot !== 'strength',
  );
}

/**
 * The week's distance that a recovery week can inherit: its run sessions that came
 * from a template session. A fixed test/race distance (`plannedDistanceM =
 * distance_m`, REQ-F04-9) cannot be scaled, so it is excluded here — a recovery week
 * that directly follows a test week is checked against the scalable part and the
 * measured deviation is recorded in the QA report.
 */
export function scalableKm(weekEntry: PlanWeek): number {
  const meters = runSessions(weekEntry)
    .filter((session) => session.templateSessionId !== null)
    .reduce((sum, session) => sum + session.plannedDistanceM, 0);
  return roundToTenth(meters / 1000);
}

export function hasFixedTest(weekEntry: PlanWeek): boolean {
  return runSessions(weekEntry).some((session) => session.templateSessionId === null);
}

/**
 * The template session a week's `slot` must use (REQ-F04-8): the sessions of
 * that slot and phase, cycled by the week's index inside its phase.
 */
export function selectedTemplateSession(
  template: Template,
  phase: string,
  slot: 'quality' | 'long',
  phaseIndex: number,
): TemplateSession | null {
  const matching = template.sessions.filter(
    (session) => session.slot === slot && session.phase === phase,
  );
  if (matching.length === 0) return null;
  return matching[phaseIndex % matching.length] ?? null;
}

/** The week's index inside its phase, counting from 0 (REQ-F04-8). */
export function phaseIndexOf(plan: Plan, weekNo: number): number {
  const target = plan.weeks.find((entry) => entry.weekNo === weekNo);
  if (target === undefined) throw new Error(`plan has no week ${weekNo}`);
  return plan.weeks.filter((entry) => entry.phase === target.phase && entry.weekNo < weekNo).length;
}

/**
 * The session's resolved distance in tenths per the card's segment rules
 * (REQ-F04-3, REQ-F04-4): a numeric `distanceKm` is fixed; `progress` and `fill`
 * fill the slot target beside the fixed segments; `progress-<N>` is the literal
 * `max(0.1, target - N)`; a recovery week scales every segment by
 * `recoveryWeekFactor` (never below 0.1 km).
 */
export function expectedSessionTenths(
  session: TemplateSession,
  targetTenths: number,
  isRecovery = false,
  factor = 0.7,
): number {
  const fixed = session.segments.map((segment) =>
    typeof segment.distanceKm === 'number' ? Math.max(0, roundHalfUp(segment.distanceKm * 10)) : 0,
  );
  const fixedTotal = fixed.reduce((sum, tenths) => sum + tenths, 0);

  const resolved = session.segments.map((segment, index) => {
    const distanceKm = segment.distanceKm;
    if (distanceKm === undefined) return 0;
    if (typeof distanceKm === 'number') return fixed[index];
    if (distanceKm === 'progress' || distanceKm === 'fill') {
      return Math.max(10, targetTenths - fixedTotal);
    }
    const offset = Number(distanceKm.slice('progress-'.length));
    return Math.max(10, targetTenths - offset * 10);
  });

  const scaled = isRecovery
    ? resolved.map((tenths) => (tenths <= 0 ? 0 : Math.max(10, roundHalfUp(tenths * factor))))
    : resolved;
  return scaled.reduce((sum, tenths) => sum + tenths, 0);
}

/**
 * Every recovery-week violation of AC-F04-4: `isRecovery` exactly at every
 * `recoveryWeekEvery`-th week that is not a taper week, and each recovery week's
 * `plannedKm` at the previous non-recovery week × `recoveryWeekFactor` within the
 * 0.1 km rounding.
 */
export function recoveryViolations(plan: Plan, every: number, factor: number): string[] {
  const violations: string[] = [];

  for (const [index, entry] of plan.weeks.entries()) {
    const shouldBeRecovery = entry.weekNo % every === 0 && entry.phase !== 'taper';
    if (entry.isRecovery !== shouldBeRecovery) {
      violations.push(
        `week ${entry.weekNo} (phase ${entry.phase}) isRecovery=${entry.isRecovery}, expected ${shouldBeRecovery}`,
      );
    }
    if (!shouldBeRecovery) continue;

    let prior = index - 1;
    while (prior >= 0 && plan.weeks[prior].isRecovery) prior -= 1;
    if (prior < 0) {
      // The first week of a plan cannot reference an earlier non-recovery week
      // (only reachable with `recoveryWeekEvery === 1`); the flag check above is
      // the whole rule there.
      continue;
    }
    const expected = scalableKm(plan.weeks[prior]) * factor;
    const measured = hasFixedTest(plan.weeks[prior]) ? scalableKm(entry) : entry.plannedKm;
    if (Math.abs(measured - expected) > RECOVERY_ROUNDING_SLACK) {
      violations.push(
        `week ${entry.weekNo} recovery km ${measured.toFixed(1)} vs ` +
          `${expected.toFixed(2)} (${scalableKm(plan.weeks[prior]).toFixed(1)} x ${factor})`,
      );
    }
  }

  return violations;
}

/**
 * Every taper/phase violation of AC-F04-5 / REQ-F04-3: the last `taperWeeks`
 * weeks are `taper`, every earlier week is `base|build|peak`, and the plan ends
 * at the race week.
 */
export function taperViolations(plan: Plan, taperWeeks: number): string[] {
  const violations: string[] = [];
  const total = plan.weeks.length;

  for (const entry of plan.weeks) {
    const inTaper = entry.weekNo > total - taperWeeks;
    if (inTaper && entry.phase !== 'taper') {
      violations.push(`week ${entry.weekNo} must be taper, is ${entry.phase}`);
    }
    if (!inTaper && entry.phase === 'taper') {
      violations.push(`week ${entry.weekNo} must not be taper`);
    }
    if (!inTaper && !['base', 'build', 'peak'].includes(entry.phase)) {
      violations.push(`week ${entry.weekNo} has phase ${entry.phase}`);
    }
  }

  return violations;
}

/**
 * Every pace violation of AC-F04-6 / REQ-F04-6 over one plan: at least one target
 * per run session, every label re-parses, every pace is an integer in
 * `[1, 3600]`, and every label is ≤ 50 characters.
 */
export function paceContractViolations(plan: Plan): string[] {
  const violations: string[] = [];

  for (const entry of plan.weeks) {
    for (const session of runSessions(entry)) {
      if (session.targets.length === 0) {
        violations.push(`week ${entry.weekNo} session ${session.id} has no target`);
      }
      for (const target of session.targets) {
        if (parsePaceToken(target.label) === null) {
          violations.push(`week ${entry.weekNo} label "${target.label}" does not parse`);
        }
        if (target.label.length > 50) {
          violations.push(`week ${entry.weekNo} label "${target.label}" is too long`);
        }
        if (!Number.isInteger(target.paceSecPerKm)) {
          violations.push(
            `week ${entry.weekNo} pace ${String(target.paceSecPerKm)} is not an integer`,
          );
        } else if (target.paceSecPerKm < 1 || target.paceSecPerKm > 3600) {
          violations.push(`week ${entry.weekNo} pace ${target.paceSecPerKm} is outside 1..3600`);
        }
      }
    }
  }

  return violations;
}

/** A deep, mutable copy of a plan (for bite controls, never for a contract assert). */
export function mutableCopy(plan: Plan): Plan {
  return JSON.parse(JSON.stringify(plan)) as Plan;
}
