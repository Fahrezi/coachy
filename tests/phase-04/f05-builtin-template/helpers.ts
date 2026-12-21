/**
 * Phase 04 F05 QA acceptance — shared fixtures, file access and invariant
 * checkers for the built-in `marathon-2day-v1` template pair
 * (`templates/marathon-2day-v1.json` + `templates/marathon-2day-v1.csv`) and
 * the owner 30-week plan snapshot.
 *
 * Written from the feature card
 * (`docs/reports/phase-04/features/F05-builtin-marathon-template.md`, REQ-F05-1 …
 * REQ-F05-7, AC-F05-1 … AC-F05-9, amended 2026-12-17 by DR-60) **before** reading
 * `packages/planner/src/generate-plan.ts` / `parse-template.ts`. Every number
 * here comes from the card, the build plan (§4.1, Appendix A/B/C) or a
 * `@coach/fitness` public call — never from the delivered implementation.
 *
 * Deterministic: fixed data, local files only, no network, no clock, no
 * randomness, no writes outside the OS temp directory of the guard-bite arm.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

import {
  generatePlan,
  type FitnessProfileLike,
  type GoalLike,
  type PlanWarning,
  type VdotInfo,
} from '../../../packages/planner/src/generate-plan';
import { parsePaceToken } from '../../../packages/planner/src/pace-token';
import {
  parseTemplate,
  TemplateValidationError,
} from '../../../packages/planner/src/parse-template';
import type { Plan, PlanWeek, PlannedSession } from '../../../packages/shared/src/domain/plan';
import type { Template } from '../../../packages/shared/src/domain/template';

export { TemplateValidationError };

export const REPO_ROOT = resolve(import.meta.dirname, '..', '..', '..');
export const PLANNER_DIR = join(REPO_ROOT, 'packages', 'planner');
export const PLANNER_SRC = join(PLANNER_DIR, 'src');
export const TEMPLATES_DIR = join(REPO_ROOT, 'templates');

export const JSON_NAME = 'marathon-2day-v1.json';
export const CSV_NAME = 'marathon-2day-v1.csv';
export const JSON_PATH = join(TEMPLATES_DIR, JSON_NAME);
export const CSV_PATH = join(TEMPLATES_DIR, CSV_NAME);

/** REQ-F05-4: the JSON document must stay small enough to read by hand. */
export const MAX_JSON_BYTES = 16 * 1024;

/** REQ-F05-5: the documented CSV header line, verbatim. */
export const CSV_HEADER_LINE = 'week,day,kind,distance_km,segments';

/** AC-F05-9: the taper quality session stays the fixed 4 km one. */
export const TAPER_QUALITY_KM = 4;

/** AC-F05-9: the three taper long runs resolve to 14 / 10 / 6 km (DR-60 B). */
export const TAPER_LONG_KM = [14, 10, 6] as const;

/** AC-F05-9: the three taper weeks' `plannedKm` (4 km quality + the taper long run). */
export const TAPER_PLANNED_KM = [18, 14, 10] as const;

/** REQ-F05-2 / AC-F05-2: the three taper long-run distance tokens, in rotation order. */
export const TAPER_LONG_TOKENS = ['progress-16', 'progress-20', 'progress-24'] as const;

export function readText(filePath: string): string {
  return readFileSync(filePath, 'utf8');
}

/** The UTF-8 byte length of a text (the size rule counts bytes, REQ-F05-4). */
export function byteLength(text: string): number {
  return Buffer.byteLength(text, 'utf8');
}

/** Sorted entry names of a directory (POSIX-style, flat). */
export function listNames(dir: string): string[] {
  return readdirSync(dir).sort();
}

/* -------------------------------------------------------------------------- */
/* The shipped files                                                          */
/* -------------------------------------------------------------------------- */

export function jsonText(): string {
  return readText(JSON_PATH);
}

export function csvText(): string {
  return readText(CSV_PATH);
}

/** The JSON template through the F03 trust boundary (AC-F05-1). */
export function templateJson(): Template {
  return parseTemplate(jsonText());
}

/** The decoded JSON document, for the relative-terms audits (AC-F05-2). */
export function rawJsonDocument(): Record<string, unknown> {
  return JSON.parse(jsonText()) as Record<string, unknown>;
}

/** `Template` minus `sessions` — the header a CSV upload supplies (REQ-F03-6 / DR-50 A2). */
export function headerOf(template: Template): Omit<Template, 'sessions'> {
  const { sessions, ...header } = template;
  if (sessions.length === 0)
    throw new Error('QA fixture problem: the template carries no sessions');
  return header;
}

/** The CSV file through the same boundary, with the caller-supplied header (REQ-F05-5). */
export function templateCsv(
  header: Omit<Template, 'sessions'> = headerOf(templateJson()),
): Template {
  return parseTemplate(csvText(), { format: 'csv', header });
}

/** The CSV data rows as cell arrays (header line dropped). */
export function csvRows(text: string = csvText()): string[][] {
  return text
    .split('\n')
    .filter((line) => line.length > 0)
    .slice(1)
    .map((line) => line.split(','));
}

/** A control character (U+0000-U+001F, U+007F), other than the line feed ending a line. */
export function hasControlCharacter(text: string): boolean {
  for (const character of text) {
    const code = character.codePointAt(0);
    if (code !== undefined && (code <= 0x1f || code === 0x7f) && character !== '\n') return true;
  }
  return false;
}

/** Every string value of a decoded document, walked iteratively. */
export function collectStrings(value: unknown): string[] {
  const found: string[] = [];
  const stack: unknown[] = [value];
  while (stack.length > 0) {
    const node = stack.pop();
    if (typeof node === 'string') {
      found.push(node);
      continue;
    }
    if (Array.isArray(node)) {
      stack.push(...node);
      continue;
    }
    if (typeof node === 'object' && node !== null) {
      stack.push(...Object.values(node));
    }
  }
  return found;
}

/* -------------------------------------------------------------------------- */
/* Appendix A / Appendix C — the owner scenario (REQ-F05-7 / AC-F05-5)         */
/* -------------------------------------------------------------------------- */

/** Appendix A: the owner goal (a marathon in 4:00:00 on 2027-06-20). */
export const OWNER_GOAL: GoalLike = {
  distance_m: 42_195,
  time_s: 14_400,
  raceDate: '2027-06-20',
};

/** Appendix A: the synthetic demo profile — no real health data, no identifier. */
export const OWNER_PROFILE: FitnessProfileLike = {
  longestRecentRunKm: 12,
  avgWeeklyKm4w: 20,
  runsPerWeek: 2,
  runDays: ['sat', 'sun'],
  strengthDays: ['mon', 'wed', 'thu'],
};

/** Appendix A result: the half marathon used for the VDOT (Appendix C: 29.72). */
export const OWNER_HALF_RESULT = { distance_m: 21_097.5, time_s: 8_542 } as const;

/** Appendix C: "VDOT of half marathon 2:22:22" = 29.72. */
export const OWNER_VDOT = 29.72;

/** Appendix A: "Expected output: VDOT 29.7, confidence stale". */
export const OWNER_VDOT_INFO: VdotInfo = { currentVdot: OWNER_VDOT, confidence: 'stale' };

/** The card's `now` for the owner scenario (a Monday). */
export const OWNER_NOW = '2026-11-23';

/** The card's `now` for the owner scenario (a Monday). */
export const OWNER_WEEKS = 30;

export interface GenerationOptions {
  template?: Template;
  profile?: FitnessProfileLike;
  goal?: GoalLike;
  vdotInfo?: VdotInfo;
  now?: string;
}

/** `generatePlan` for the Appendix A + built-in template scenario (AC-F05-5). */
export function ownerGeneration(options: GenerationOptions = {}): {
  plan: Plan;
  warnings: PlanWarning[];
} {
  return generatePlan(
    options.template ?? templateJson(),
    options.profile ?? OWNER_PROFILE,
    options.goal ?? OWNER_GOAL,
    options.vdotInfo ?? OWNER_VDOT_INFO,
    options.now ?? OWNER_NOW,
  );
}

/* -------------------------------------------------------------------------- */
/* Contract arithmetic (from the card / the build plan, not the implementation) */
/* -------------------------------------------------------------------------- */

/** Round half-up to a whole number. */
export function roundHalfUp(value: number): number {
  return Math.floor(value + 0.5);
}

/** AC-F05-6: the half-marathon test week = `roundHalfUp(0.55 × weeks)`. */
export const HALF_TEST_WEEK = roundHalfUp(0.55 * OWNER_WEEKS);

/** The Monday-based weekday index of the seven ids (`mon` = 0 … `sun` = 6). */
export const WEEKDAY_INDEX: Readonly<Record<string, number>> = {
  mon: 0,
  tue: 1,
  wed: 2,
  thu: 3,
  fri: 4,
  sat: 5,
  sun: 6,
};

/** A local calendar date shifted by whole days (pure UTC arithmetic, tests only). */
export function addDays(date: string, days: number): string {
  const [year, month, day] = date.split('-').map(Number);
  const shifted = new Date(Date.UTC(year, month - 1, day) + days * 86_400_000);
  const mm = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(shifted.getUTCDate()).padStart(2, '0');
  return `${shifted.getUTCFullYear()}-${mm}-${dd}`;
}

/* -------------------------------------------------------------------------- */
/* Plan accessors                                                             */
/* -------------------------------------------------------------------------- */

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

/** The sessions a week places on `day`. */
export function sessionsOn(week: PlanWeek, day: string): PlannedSession[] {
  return week.sessions.filter((session) => session.day === day);
}

/** The Sunday long run of a week, or `undefined`. */
export function longRunOf(week: PlanWeek): PlannedSession | undefined {
  return week.sessions.find((session) => session.slot === 'long');
}

/** The Saturday quality session of a week, or `undefined`. */
export function qualityOf(week: PlanWeek): PlannedSession | undefined {
  return week.sessions.find((session) => session.slot === 'quality');
}

/** The labels of every target of a session, in declaration order. */
export function labelsOf(session: PlannedSession): string[] {
  return session.targets.map((target) => target.label);
}

/* -------------------------------------------------------------------------- */
/* Invariant checkers (each returns the violations it finds)                    */
/* -------------------------------------------------------------------------- */

/**
 * AC-F05-6 slot placement: in every week the Saturday session is the quality
 * slot and the Sunday session is the long slot, plus the template's strength
 * days. A week carrying a test/race still uses the quality slot on Saturday.
 */
export function placementViolations(plan: Plan, qualityDay: string, longDay: string): string[] {
  const violations: string[] = [];
  for (const entry of plan.weeks) {
    const quality = sessionsOn(entry, qualityDay).filter((s) => s.slot === 'quality');
    const long = sessionsOn(entry, longDay).filter((s) => s.slot === 'long');
    if (quality.length !== 1) {
      violations.push(
        `week ${entry.weekNo} has ${quality.length} quality sessions on ${qualityDay}`,
      );
    }
    if (long.length !== 1) {
      violations.push(`week ${entry.weekNo} has ${long.length} long sessions on ${longDay}`);
    }
    for (const session of entry.sessions) {
      if (session.slot === 'quality' && session.day !== qualityDay) {
        violations.push(`week ${entry.weekNo} quality session on ${session.day}`);
      }
      if (session.slot === 'long' && session.day !== longDay) {
        violations.push(`week ${entry.weekNo} long session on ${session.day}`);
      }
    }
  }
  return violations;
}

/** AC-F05-6 pace contract: every target re-parses and is an integer in [1, 3600]. */
export function paceViolations(plan: Plan): string[] {
  const violations: string[] = [];
  for (const entry of plan.weeks) {
    for (const session of runSessions(entry)) {
      for (const target of session.targets) {
        if (parsePaceToken(target.label) === null) {
          violations.push(`week ${entry.weekNo} label "${target.label}" is not a pace token`);
        }
        if (target.paceSecPerKm === null || !Number.isInteger(target.paceSecPerKm)) {
          violations.push(
            `week ${entry.weekNo} pace ${String(target.paceSecPerKm)} is not an integer`,
          );
        } else if (target.paceSecPerKm < 1 || target.paceSecPerKm > 3600) {
          violations.push(`week ${entry.weekNo} pace ${target.paceSecPerKm} outside 1..3600`);
        }
      }
    }
  }
  return violations;
}

/**
 * AC-F05-6 / AC-F05-9 taper structure: the last three weeks are `taper`, their
 * long runs shrink strictly week by week, their `plannedKm` shrink strictly and
 * stay below the last non-taper week, the final week's Sunday session is at most
 * 6 km, and the taper quality session is the fixed 4 km one.
 *
 * This is the criterion itself, so the pre-DR-60 negative control (a bare
 * `progress` taper long run at the held 30 km peak) must fail it.
 */
export function taperViolations(plan: Plan, taperWeeks = 3): string[] {
  const violations: string[] = [];
  const total = plan.weeks.length;
  const taper = plan.weeks.filter((entry) => entry.phase === 'taper');

  if (taper.length !== taperWeeks) {
    violations.push(`expected ${taperWeeks} taper weeks, found ${taper.length}`);
  }
  const firstTaperWeekNo = total - taperWeeks + 1;
  for (const entry of taper) {
    if (entry.weekNo < firstTaperWeekNo) {
      violations.push(`taper week ${entry.weekNo} is not in the last ${taperWeeks} weeks`);
    }
  }

  const longs = taper.map((entry) => longRunOf(entry));
  if (longs.some((session) => session === undefined)) {
    violations.push('a taper week carries no long session');
  }
  const longKm = longs.map((session) => (session ? session.plannedDistanceM / 1000 : Number.NaN));

  for (let index = 1; index < longKm.length; index += 1) {
    if (!(longKm[index] < longKm[index - 1])) {
      violations.push(
        `taper long run week ${taper[index].weekNo} = ${longKm[index]} km is not below ` +
          `${longKm[index - 1]} km`,
      );
    }
  }

  const planned = taper.map((entry) => entry.plannedKm);
  for (let index = 1; index < planned.length; index += 1) {
    if (!(planned[index] < planned[index - 1])) {
      violations.push(
        `taper plannedKm week ${taper[index].weekNo} = ${planned[index]} is not below ` +
          `${planned[index - 1]}`,
      );
    }
  }

  const beforeTaper = plan.weeks[firstTaperWeekNo - 2];
  if (beforeTaper === undefined) {
    violations.push('the plan has no week before the taper');
  } else {
    for (const entry of taper) {
      if (!(entry.plannedKm < beforeTaper.plannedKm)) {
        violations.push(
          `taper week ${entry.weekNo} plannedKm ${entry.plannedKm} is not below the last ` +
            `non-taper week ${beforeTaper.weekNo} (${beforeTaper.plannedKm})`,
        );
      }
    }
  }

  const lastWeek = taper.at(-1);
  if (lastWeek !== undefined) {
    const sunday = sessionsOn(lastWeek, 'sun');
    if (sunday.length === 0) violations.push(`week ${lastWeek.weekNo} has no Sunday session`);
    for (const session of sunday) {
      if (session.plannedDistanceM > TAPER_LONG_KM.at(-1)! * 1000) {
        violations.push(
          `week ${lastWeek.weekNo} Sunday session is ${session.plannedDistanceM / 1000} km ` +
            `(> ${TAPER_LONG_KM.at(-1)} km) on the race week`,
        );
      }
    }
  }

  for (const entry of taper) {
    for (const session of sessionsOn(entry, 'sat')) {
      if (session.plannedDistanceM !== TAPER_QUALITY_KM * 1000) {
        violations.push(
          `taper quality session week ${entry.weekNo} = ${session.plannedDistanceM / 1000} km ` +
            `(expected the fixed ${TAPER_QUALITY_KM} km)`,
        );
      }
    }
  }

  return violations;
}

/** True when every taper-week long run is a strictly decreasing, positive distance. */
export function taperIsReduced(plan: Plan): boolean {
  return taperViolations(plan).length === 0;
}

/** Collect every `pace` cell (string or `undefined`) of a template's sessions. */
export function paceCells(template: Template): Array<string | undefined> {
  return template.sessions.flatMap((session) => session.segments.map((segment) => segment.pace));
}

/** The `Template` session a plan week used for a slot, by template session id. */
export function templateSessionIdOf(week: PlanWeek, slot: 'quality' | 'long'): string | null {
  const session = week.sessions.find((entry) => entry.slot === slot);
  return session?.templateSessionId ?? null;
}
