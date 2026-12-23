/**
 * Adjustment guardrails and the pure plan simulation behind `validateAdjustment` (Phase 08 F01).
 *
 * All failures are violations with stable `code` strings (`plan.md` §Guardrails); nothing is
 * clamped, truncated or silently repaired. Dates are validated component by component with the
 * shared `localDateSchema` / `isValidLocalDate` grammar and converted with pure civil-calendar
 * arithmetic, so no rollover parser, clock read or host timezone can influence a result.
 *
 * The module also exports the internal normalization and evaluation helpers used by
 * `proposeAdjustment` and `applyAdjustment`; the package barrel re-exports only `validateAdjustment`.
 */
import {
  adjustmentParamsSchema,
  adjustmentTypeSchema,
  createUlid,
  derivePainLevel,
  isValidLocalDate,
  stripControlChars,
} from '@coach/shared';
import type {
  AdjustmentType,
  PainEntryLike,
  Plan,
  PlannedSession,
  PlannedTarget,
  PlanWeek,
  Weekday,
} from '@coach/shared';

import { ENGINE_CONFIG } from './config';
import type {
  AdjustmentContext,
  AdjustmentDiff,
  AdjustmentDiffValue,
  AdjustmentDraft,
  ReadinessStatus,
  SessionFieldDiff,
  ValidationResult,
  ValidationViolation,
  WeekDiffEntry,
} from './types';

const DAY_MS = 86_400_000;
const WEEKDAYS: readonly Weekday[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const MAX_RULE_ID_LENGTH = 20;
const MAX_REASON_LENGTH = 400;
const MAX_WEEK_NO = 104;
const MAX_PACE_SEC_PER_KM = 3_600;
const MAX_WEIGHT_KG = 500;
const FNV_OFFSET_BASIS = 0x811c_9dc5;
const FNV_PRIME = 0x0100_0193;
const TIMESTAMP_SHIFT = 65_536;
const ULID_SEED_BYTES = 16;
const WEEK_DAYS = 7;

const ISO_INSTANT_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,9}))?(Z|[+-]\d{2}:\d{2})$/;

const STRENGTH_PROGRESSION_TYPES = new Set<AdjustmentType>([
  'strength_increase_weight',
  'strength_add_set',
  'strength_reduce',
]);

interface ParsedInstant {
  readonly localDate: string;
  readonly epochMs: number;
}

interface ContextInfo {
  readonly now: ParsedInstant;
  readonly horizonDate: string;
  readonly plan: Plan;
}

interface SessionLocation {
  readonly week: PlanWeek;
  readonly session: PlannedSession;
}

interface SessionIndexEntry extends SessionLocation {
  readonly weekNo: number;
}

interface SimulationResult {
  readonly plan: Plan | null;
  readonly diff: AdjustmentDiff;
  readonly violations: ValidationViolation[];
}

interface AdjustmentEvaluation {
  readonly adjustment: AdjustmentDraft;
  readonly validation: ValidationResult;
  readonly applied: { readonly plan: Plan; readonly diff: AdjustmentDiff } | null;
}

/* ---------------------------------------------------------------------------------------------
 * Small runtime helpers
 * ------------------------------------------------------------------------------------------- */

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function describeValue(value: unknown): string {
  if (typeof value === 'string') {
    return JSON.stringify(value.length > 120 ? `${value.slice(0, 120)}...` : value);
  }
  if (
    typeof value === 'number' ||
    typeof value === 'boolean' ||
    value === null ||
    value === undefined
  ) {
    return String(value);
  }
  if (Array.isArray(value)) {
    return 'an array';
  }
  return 'an object';
}

function violation(code: string, message: string, field?: string): ValidationViolation {
  return field === undefined ? { code, message } : { code, message, field };
}

function dedupeViolations(violations: readonly ValidationViolation[]): ValidationViolation[] {
  const seen = new Set<string>();
  const result: ValidationViolation[] = [];
  for (const item of violations) {
    if (!seen.has(item.code)) {
      seen.add(item.code);
      result.push(item);
    }
  }
  return result;
}

function hasOwn(record: Record<string, unknown>, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(record, key);
}

function getNumberParam(
  params: Record<string, string | number | boolean | null>,
  keys: readonly string[],
): { present: boolean; value: number } {
  for (const key of keys) {
    if (hasOwn(params, key)) {
      const value = params[key];
      if (typeof value === 'number' && Number.isFinite(value)) {
        return { present: true, value };
      }
      return { present: true, value: Number.NaN };
    }
  }
  return { present: false, value: 0 };
}

function getStringParam(
  params: Record<string, string | number | boolean | null>,
  keys: readonly string[],
): string | null {
  for (const key of keys) {
    if (hasOwn(params, key)) {
      const value = params[key];
      return typeof value === 'string' && value.length > 0 ? value : null;
    }
  }
  return null;
}

/* ---------------------------------------------------------------------------------------------
 * Calendar arithmetic: pure civil dates, no host clock, no rollover parser, no host timezone
 * ------------------------------------------------------------------------------------------- */

function daysFromCivil(year: number, month: number, day: number): number {
  const adjustedYear = month <= 2 ? year - 1 : year;
  const era = Math.floor(adjustedYear / 400);
  const yearOfEra = adjustedYear - era * 400;
  const adjustedMonth = month + (month > 2 ? -3 : 9);
  const dayOfYear = Math.floor((153 * adjustedMonth + 2) / 5) + day - 1;
  const dayOfEra =
    yearOfEra * 365 + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100) + dayOfYear;
  return era * 146_097 + dayOfEra - 719_468;
}

function civilFromDays(days: number): { year: number; month: number; day: number } {
  const shifted = days + 719_468;
  const era = Math.floor(shifted / 146_097);
  const dayOfEra = shifted - era * 146_097;
  const yearOfEra = Math.floor(
    (dayOfEra -
      Math.floor(dayOfEra / 1_460) +
      Math.floor(dayOfEra / 36_524) -
      Math.floor(dayOfEra / 146_096)) /
      365,
  );
  const year = yearOfEra + era * 400;
  const dayOfYear =
    dayOfEra - (365 * yearOfEra + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100));
  const adjustedMonth = Math.floor((5 * dayOfYear + 2) / 153);
  const day = dayOfYear - Math.floor((153 * adjustedMonth + 2) / 5) + 1;
  const month = adjustedMonth + (adjustedMonth < 10 ? 3 : -9);
  return { year: year + (month <= 2 ? 1 : 0), month, day };
}

function formatCivil(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function dateParts(localDate: string): { year: number; month: number; day: number } {
  return {
    year: Number(localDate.slice(0, 4)),
    month: Number(localDate.slice(5, 7)),
    day: Number(localDate.slice(8, 10)),
  };
}

function addDays(localDate: string, days: number): string {
  const { year, month, day } = dateParts(localDate);
  const shifted = civilFromDays(daysFromCivil(year, month, day) + days);
  return formatCivil(shifted.year, shifted.month, shifted.day);
}

function daysBetween(startLocalDate: string, endLocalDate: string): number {
  const start = dateParts(startLocalDate);
  const end = dateParts(endLocalDate);
  return (
    daysFromCivil(end.year, end.month, end.day) - daysFromCivil(start.year, start.month, start.day)
  );
}

function weekdayId(localDate: string): Weekday {
  const { year, month, day } = dateParts(localDate);
  const days = daysFromCivil(year, month, day);
  const index = (((days + 3) % WEEK_DAYS) + WEEK_DAYS) % WEEK_DAYS;
  return WEEKDAYS[index];
}

function assertLocalDate(value: unknown, argument: string): string {
  if (typeof value !== 'string' || !isValidLocalDate(value)) {
    throw new RangeError(
      `Expected ${argument} to be a real calendar date as YYYY-MM-DD, received ${describeValue(value)}`,
    );
  }
  return value;
}

function tryParseInstant(value: string): ParsedInstant | null {
  const match = ISO_INSTANT_PATTERN.exec(value);
  if (match === null) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = Number(match[6]);
  const localDate = `${match[1]}-${match[2]}-${match[3]}`;

  if (!isValidLocalDate(localDate) || hour > 23 || minute > 59 || second > 59) {
    return null;
  }

  const fraction = match[7] ?? '';
  const milliseconds = fraction.length === 0 ? 0 : Number(`${fraction}000`.slice(0, 3));
  const zone = match[8] ?? 'Z';

  let offsetMinutes = 0;
  if (zone !== 'Z') {
    const offsetHours = Number(zone.slice(1, 3));
    const offsetMins = Number(zone.slice(4, 6));
    if (offsetHours > 23 || offsetMins > 59) {
      return null;
    }
    offsetMinutes = (offsetHours * 60 + offsetMins) * (zone.startsWith('+') ? 1 : -1);
  }

  const days = daysFromCivil(year, month, day);
  const epochMs =
    days * DAY_MS +
    ((hour * 60 + minute) * 60 + second) * 1000 +
    milliseconds -
    offsetMinutes * 60_000;

  if (!Number.isFinite(epochMs)) {
    return null;
  }

  return { localDate, epochMs };
}

function parseInstantStrict(value: unknown, argument: string): ParsedInstant {
  if (typeof value !== 'string') {
    throw new RangeError(
      `Expected ${argument} to be an ISO-8601 instant with Z or ±HH:MM, received ${describeValue(value)}`,
    );
  }
  const parsed = tryParseInstant(value);
  if (parsed === null) {
    throw new RangeError(
      `Expected ${argument} to be an ISO-8601 instant with Z or ±HH:MM, received ${describeValue(value)}`,
    );
  }
  return parsed;
}

function parseInstantTolerant(value: string): ParsedInstant | null {
  const parsed = tryParseInstant(value);
  if (parsed !== null) {
    return parsed;
  }
  if (isValidLocalDate(value)) {
    const { year, month, day } = dateParts(value);
    return { localDate: value, epochMs: daysFromCivil(year, month, day) * DAY_MS };
  }
  return null;
}

/* ---------------------------------------------------------------------------------------------
 * Plan cloning, lookup and diff
 * ------------------------------------------------------------------------------------------- */

function cloneTargets(targets: readonly PlannedTarget[]): PlannedTarget[] {
  return targets.map((target) => ({ label: target.label, paceSecPerKm: target.paceSecPerKm }));
}

function cloneSession(session: PlannedSession): PlannedSession {
  return {
    id: session.id,
    weekNo: session.weekNo,
    day: session.day,
    date: session.date,
    slot: session.slot,
    kind: session.kind,
    title: session.title,
    plannedDistanceM: session.plannedDistanceM,
    targets: cloneTargets(session.targets),
    strengthTemplate: session.strengthTemplate,
    templateSessionId: session.templateSessionId,
  };
}

function cloneWeek(week: PlanWeek): PlanWeek {
  return {
    weekNo: week.weekNo,
    phase: week.phase,
    startDate: week.startDate,
    plannedKm: week.plannedKm,
    isRecovery: week.isRecovery,
    sessions: week.sessions.map(cloneSession),
  };
}

function clonePlan(plan: Plan): Plan {
  return {
    id: plan.id,
    schemaVersion: plan.schemaVersion,
    createdAt: plan.createdAt,
    updatedAt: plan.updatedAt,
    deletedAt: plan.deletedAt,
    templateId: plan.templateId,
    version: plan.version,
    inputHash: plan.inputHash,
    weeks: plan.weeks.map(cloneWeek),
  };
}

function sameTargets(left: readonly PlannedTarget[], right: readonly PlannedTarget[]): boolean {
  if (left.length !== right.length) {
    return false;
  }
  return left.every(
    (target, index) =>
      target.label === right[index].label && target.paceSecPerKm === right[index].paceSecPerKm,
  );
}

function sameSession(left: PlannedSession, right: PlannedSession): boolean {
  return (
    left.id === right.id &&
    left.weekNo === right.weekNo &&
    left.day === right.day &&
    left.date === right.date &&
    left.slot === right.slot &&
    left.kind === right.kind &&
    left.title === right.title &&
    left.plannedDistanceM === right.plannedDistanceM &&
    sameTargets(left.targets, right.targets) &&
    left.strengthTemplate === right.strengthTemplate &&
    left.templateSessionId === right.templateSessionId
  );
}

function recomputeWeekKm(week: PlanWeek): void {
  const meters = week.sessions
    .filter((session) => session.slot !== 'strength')
    .reduce((sum, session) => sum + session.plannedDistanceM, 0);
  week.plannedKm = Math.floor(meters / 100 + 0.5) / 10;
}

function findWeek(plan: Plan, weekNo: number): PlanWeek | null {
  return plan.weeks.find((week) => week.weekNo === weekNo) ?? null;
}

function findSession(plan: Plan, sessionId: string): SessionLocation | null {
  for (const week of plan.weeks) {
    for (const session of week.sessions) {
      if (session.id === sessionId) {
        return { week, session };
      }
    }
  }
  return null;
}

function sortedWeeks(plan: Plan): PlanWeek[] {
  return [...plan.weeks].sort((left, right) => left.weekNo - right.weekNo);
}

function mutableSessions(week: PlanWeek, info: ContextInfo): PlannedSession[] {
  return week.sessions.filter(
    (session) => session.date > info.now.localDate && session.date <= info.horizonDate,
  );
}

function isMutableDate(date: string, info: ContextInfo): boolean {
  return date > info.now.localDate && date <= info.horizonDate;
}

interface SessionFieldSpec {
  readonly field: string;
  readonly same: (left: PlannedSession, right: PlannedSession) => boolean;
  readonly value: (session: PlannedSession) => AdjustmentDiffValue;
}

const SESSION_FIELD_SPECS: readonly SessionFieldSpec[] = [
  {
    field: 'weekNo',
    same: (left, right) => left.weekNo === right.weekNo,
    value: (session) => session.weekNo,
  },
  {
    field: 'date',
    same: (left, right) => left.date === right.date,
    value: (session) => session.date,
  },
  {
    field: 'day',
    same: (left, right) => left.day === right.day,
    value: (session) => session.day,
  },
  {
    field: 'slot',
    same: (left, right) => left.slot === right.slot,
    value: (session) => session.slot,
  },
  {
    field: 'kind',
    same: (left, right) => left.kind === right.kind,
    value: (session) => session.kind,
  },
  {
    field: 'title',
    same: (left, right) => left.title === right.title,
    value: (session) => session.title,
  },
  {
    field: 'plannedDistanceM',
    same: (left, right) => left.plannedDistanceM === right.plannedDistanceM,
    value: (session) => session.plannedDistanceM,
  },
  {
    field: 'targets',
    same: (left, right) => sameTargets(left.targets, right.targets),
    value: (session) => cloneTargets(session.targets),
  },
  {
    field: 'strengthTemplate',
    same: (left, right) => left.strengthTemplate === right.strengthTemplate,
    value: (session) => session.strengthTemplate,
  },
  {
    field: 'templateSessionId',
    same: (left, right) => left.templateSessionId === right.templateSessionId,
    value: (session) => session.templateSessionId,
  },
];

const FIELD_ORDER = ['session', ...SESSION_FIELD_SPECS.map((spec) => spec.field)];

function fieldOrder(field: string): number {
  const index = FIELD_ORDER.indexOf(field);
  return index === -1 ? FIELD_ORDER.length : index;
}

function compareStrings(left: string, right: string): number {
  if (left < right) {
    return -1;
  }
  return left > right ? 1 : 0;
}

function buildDiff(original: Plan, updated: Plan): AdjustmentDiff {
  const originalWeeks = new Map(original.weeks.map((week) => [week.weekNo, week]));
  const weeks: WeekDiffEntry[] = [];

  for (const week of sortedWeeks(updated)) {
    const before = originalWeeks.get(week.weekNo);
    if (before === undefined) {
      weeks.push({ weekNo: week.weekNo, beforePlannedKm: 0, afterPlannedKm: week.plannedKm });
      continue;
    }
    if (
      before.plannedKm !== week.plannedKm ||
      before.isRecovery !== week.isRecovery ||
      before.phase !== week.phase ||
      before.startDate !== week.startDate
    ) {
      weeks.push({
        weekNo: week.weekNo,
        beforePlannedKm: before.plannedKm,
        afterPlannedKm: week.plannedKm,
      });
    }
  }

  const originalSessions = new Map<string, PlannedSession>();
  for (const week of original.weeks) {
    for (const session of week.sessions) {
      originalSessions.set(session.id, session);
    }
  }
  const updatedSessions = new Map<string, PlannedSession>();
  for (const week of updated.weeks) {
    for (const session of week.sessions) {
      updatedSessions.set(session.id, session);
    }
  }

  const ids = [...new Set([...originalSessions.keys(), ...updatedSessions.keys()])].sort(
    compareStrings,
  );
  const sessions: SessionFieldDiff[] = [];

  for (const id of ids) {
    const before = originalSessions.get(id);
    const after = updatedSessions.get(id);
    if (before === undefined && after !== undefined) {
      sessions.push({
        weekNo: after.weekNo,
        sessionId: id,
        field: 'session',
        before: null,
        after: id,
      });
      continue;
    }
    if (before !== undefined && after === undefined) {
      sessions.push({
        weekNo: before.weekNo,
        sessionId: id,
        field: 'session',
        before: id,
        after: null,
      });
      continue;
    }
    if (before === undefined || after === undefined) {
      continue;
    }
    for (const spec of SESSION_FIELD_SPECS) {
      if (!spec.same(before, after)) {
        sessions.push({
          weekNo: after.weekNo,
          sessionId: id,
          field: spec.field,
          before: spec.value(before),
          after: spec.value(after),
        });
      }
    }
  }

  sessions.sort(
    (left, right) =>
      left.weekNo - right.weekNo ||
      compareStrings(left.sessionId, right.sessionId) ||
      fieldOrder(left.field) - fieldOrder(right.field),
  );

  return { weeks, sessions };
}

/* ---------------------------------------------------------------------------------------------
 * Normalization: structural validation, no repair
 * ------------------------------------------------------------------------------------------- */

const DRAFT_KEYS = new Set([
  'type',
  'params',
  'reason',
  'ruleId',
  'source',
  'targetWeekNo',
  'targetSessionId',
]);

function rawParamsRecord(value: unknown): Record<string, string | number | boolean | null> {
  if (!isRecord(value)) {
    return {};
  }
  return { ...(value as Record<string, string | number | boolean | null>) };
}

function normalizeDraft(input: unknown): {
  adjustment: AdjustmentDraft;
  violations: ValidationViolation[];
} {
  const violations: ValidationViolation[] = [];

  if (!isRecord(input)) {
    return {
      adjustment: {
        type: '' as AdjustmentType,
        params: {},
        reason: '',
        ruleId: null,
        source: 'engine',
        targetWeekNo: null,
        targetSessionId: null,
      },
      violations: [violation('invalid_adjustment', 'Expected an adjustment draft object')],
    };
  }

  for (const key of Object.keys(input)) {
    if (!DRAFT_KEYS.has(key)) {
      violations.push(
        violation('invalid_adjustment', `Unexpected adjustment draft key ${describeValue(key)}`),
      );
    }
  }

  const typeRaw = input['type'];
  const typeResult = adjustmentTypeSchemaSafeParse(typeRaw);
  let type: AdjustmentType;
  if (typeResult !== null) {
    type = typeResult;
  } else {
    type = (typeof typeRaw === 'string' ? typeRaw : '') as AdjustmentType;
    violations.push(
      violation(
        'invalid_adjustment',
        `Expected type to be a known adjustment type, received ${describeValue(typeRaw)}`,
        'type',
      ),
    );
  }

  const paramsRaw = input['params'];
  const paramsResult = adjustmentParamsSchemaSafeParse(paramsRaw);
  let params: Record<string, string | number | boolean | null>;
  if (paramsResult.params !== null) {
    params = paramsResult.params;
  } else {
    params = rawParamsRecord(paramsRaw);
    violations.push(violation('invalid_params', paramsResult.message, 'params'));
  }

  const reasonRaw = input['reason'];
  let reason = '';
  if (typeof reasonRaw !== 'string' || reasonRaw.length > MAX_REASON_LENGTH) {
    violations.push(
      violation(
        'invalid_reason',
        `Expected reason to be a string of at most ${MAX_REASON_LENGTH} characters, received ${describeValue(reasonRaw)}`,
        'reason',
      ),
    );
    if (typeof reasonRaw === 'string') {
      reason = stripControlChars(reasonRaw);
    }
  } else {
    reason = stripControlChars(reasonRaw);
  }

  const ruleIdRaw = input['ruleId'];
  let ruleId: string | null = null;
  if (ruleIdRaw !== undefined && ruleIdRaw !== null) {
    if (
      typeof ruleIdRaw !== 'string' ||
      ruleIdRaw.length === 0 ||
      ruleIdRaw.length > MAX_RULE_ID_LENGTH
    ) {
      violations.push(
        violation(
          'invalid_adjustment',
          `Expected ruleId to be a non-empty string of at most ${MAX_RULE_ID_LENGTH} characters, received ${describeValue(ruleIdRaw)}`,
          'ruleId',
        ),
      );
    } else {
      ruleId = ruleIdRaw;
    }
  }

  const targetWeekRaw = input['targetWeekNo'];
  let targetWeekNo: number | null = null;
  if (targetWeekRaw !== undefined && targetWeekRaw !== null) {
    if (
      typeof targetWeekRaw !== 'number' ||
      !Number.isInteger(targetWeekRaw) ||
      targetWeekRaw < 1 ||
      targetWeekRaw > MAX_WEEK_NO
    ) {
      violations.push(
        violation(
          'invalid_adjustment',
          `Expected targetWeekNo to be an integer from 1 to ${MAX_WEEK_NO} or null, received ${describeValue(targetWeekRaw)}`,
          'targetWeekNo',
        ),
      );
    } else {
      targetWeekNo = targetWeekRaw;
    }
  }

  const targetSessionRaw = input['targetSessionId'];
  let targetSessionId: string | null = null;
  if (targetSessionRaw !== undefined && targetSessionRaw !== null) {
    if (typeof targetSessionRaw !== 'string' || targetSessionRaw.length === 0) {
      violations.push(
        violation(
          'invalid_adjustment',
          `Expected targetSessionId to be a non-empty string or null, received ${describeValue(targetSessionRaw)}`,
          'targetSessionId',
        ),
      );
    } else {
      targetSessionId = targetSessionRaw;
    }
  }

  return {
    adjustment: {
      type,
      params,
      reason,
      ruleId,
      source: 'engine',
      targetWeekNo,
      targetSessionId,
    },
    violations,
  };
}

const adjustmentTypeOptions: readonly AdjustmentType[] = adjustmentTypeSchema.options;

/** Runtime type lookup through the shared enum without importing a schema library here. */
function adjustmentTypeSchemaSafeParse(value: unknown): AdjustmentType | null {
  if (typeof value !== 'string') {
    return null;
  }
  return adjustmentTypeOptions.includes(value as AdjustmentType) ? (value as AdjustmentType) : null;
}

function adjustmentParamsSchemaSafeParse(value: unknown): {
  params: Record<string, string | number | boolean | null> | null;
  message: string;
} {
  if (!isRecord(value)) {
    return {
      params: null,
      message: `Expected params to be a flat record, received ${describeValue(value)}`,
    };
  }
  const parsed = adjustmentParamsSchema.safeParse(value);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return {
      params: null,
      message:
        issue === undefined
          ? 'Expected params to be a flat record of at most 20 keys'
          : `Invalid params: ${issue.message}`,
    };
  }
  return { params: { ...parsed.data }, message: '' };
}

/* ---------------------------------------------------------------------------------------------
 * Context validation and shared context reads
 * ------------------------------------------------------------------------------------------- */

function validateContext(context: AdjustmentContext): ContextInfo {
  const raw: unknown = context;
  if (!isRecord(raw)) {
    throw new RangeError('Expected context to be an AdjustmentContext object');
  }

  const now = parseInstantStrict(raw['now'], 'now');
  const planRaw = raw['plan'];
  if (!isRecord(planRaw) || !Array.isArray(planRaw['weeks'])) {
    throw new RangeError(
      `Expected context.plan to be a Plan with a weeks array, received ${describeValue(planRaw)}`,
    );
  }

  const weeksRaw = planRaw['weeks'] as unknown[];
  for (let weekIndex = 0; weekIndex < weeksRaw.length; weekIndex += 1) {
    const weekRaw = weeksRaw[weekIndex];
    if (!isRecord(weekRaw)) {
      throw new RangeError(
        `Expected context.plan.weeks[${weekIndex}] to be a week object, received ${describeValue(weekRaw)}`,
      );
    }
    assertLocalDate(weekRaw['startDate'], `context.plan.weeks[${weekIndex}].startDate`);
    const sessionsRaw = weekRaw['sessions'];
    if (!Array.isArray(sessionsRaw)) {
      throw new RangeError(
        `Expected context.plan.weeks[${weekIndex}].sessions to be an array, received ${describeValue(sessionsRaw)}`,
      );
    }
    for (let sessionIndex = 0; sessionIndex < sessionsRaw.length; sessionIndex += 1) {
      const sessionRaw = sessionsRaw[sessionIndex];
      if (!isRecord(sessionRaw)) {
        throw new RangeError(
          `Expected context.plan.weeks[${weekIndex}].sessions[${sessionIndex}] to be a session object, received ${describeValue(sessionRaw)}`,
        );
      }
      assertLocalDate(
        sessionRaw['date'],
        `context.plan.weeks[${weekIndex}].sessions[${sessionIndex}].date`,
      );
    }
  }

  const goalRaw = raw['goal'];
  if (isRecord(goalRaw) && hasOwn(goalRaw, 'raceDate') && goalRaw['raceDate'] !== undefined) {
    assertLocalDate(goalRaw['raceDate'], 'context.goal.raceDate');
  }

  return {
    now,
    horizonDate: addDays(now.localDate, ENGINE_CONFIG.horizonDays),
    plan: context.plan,
  };
}

function readinessStatus(context: AdjustmentContext): ReadinessStatus {
  const raw: unknown = context;
  if (!isRecord(raw)) {
    return 'green';
  }
  const readiness = raw['readiness'];
  if (!isRecord(readiness)) {
    return 'green';
  }
  const status = readiness['status'];
  return status === 'red' || status === 'amber' || status === 'green' ? status : 'green';
}

function isReadinessRed(context: AdjustmentContext): boolean {
  return readinessStatus(context) === 'red';
}

function reviewDate(
  review: Record<string, unknown>,
  dateKeys: readonly string[],
  argument: string,
): string | null {
  for (const key of dateKeys) {
    if (hasOwn(review, key) && review[key] !== undefined && review[key] !== null) {
      return assertLocalDate(review[key], `${argument}.${key}`);
    }
  }
  if (typeof review['reviewedAt'] === 'string') {
    const parsed = parseInstantTolerant(review['reviewedAt']);
    if (parsed === null) {
      throw new RangeError(
        `Expected ${argument}.reviewedAt to be an ISO-8601 instant, received ${describeValue(review['reviewedAt'])}`,
      );
    }
    return parsed.localDate;
  }
  return null;
}

function reviewHasPain(review: Record<string, unknown>): boolean {
  const pain = review['pain'];
  if (Array.isArray(pain)) {
    const level = derivePainLevel(pain as readonly PainEntryLike[]);
    if (level === 'pain') {
      return true;
    }
  }
  return review['painLevel'] === 'pain';
}

function hasPainAlert(context: AdjustmentContext, info: ContextInfo): boolean {
  const raw: unknown = context;
  if (!isRecord(raw)) {
    return false;
  }

  const runReviews = Array.isArray(raw['runReviews']) ? (raw['runReviews'] as unknown[]) : [];
  for (let index = 0; index < runReviews.length; index += 1) {
    const review = runReviews[index];
    if (!isRecord(review)) {
      continue;
    }
    const date = reviewDate(review, ['sessionDate', 'date'], `context.runReviews[${index}]`);
    if (
      date !== null &&
      reviewHasPain(review) &&
      isInTrailingLocalDays(date, info, ENGINE_CONFIG.painAlertWindowDays)
    ) {
      return true;
    }
  }

  const strength = raw['strength'];
  const strengthReviews =
    isRecord(strength) && Array.isArray(strength['reviews'])
      ? (strength['reviews'] as unknown[])
      : [];
  for (let index = 0; index < strengthReviews.length; index += 1) {
    const review = strengthReviews[index];
    if (!isRecord(review)) {
      continue;
    }
    const date = reviewDate(review, ['date', 'sessionDate'], `context.strength.reviews[${index}]`);
    if (
      date !== null &&
      reviewHasPain(review) &&
      isInTrailingLocalDays(date, info, ENGINE_CONFIG.painAlertWindowDays)
    ) {
      return true;
    }
  }

  return false;
}

function isInTrailingLocalDays(date: string, info: ContextInfo, days: number): boolean {
  const difference = daysBetween(date, info.now.localDate);
  return difference >= 0 && difference <= days;
}

function readAdjustmentInstant(record: unknown): ParsedInstant | null {
  if (!isRecord(record)) {
    return null;
  }
  const deletedAt = record['deletedAt'];
  if (typeof deletedAt === 'string' && deletedAt.length > 0) {
    return null;
  }
  for (const key of ['appliedAt', 'createdAt', 'updatedAt']) {
    const value = record[key];
    if (typeof value === 'string') {
      const parsed = parseInstantTolerant(value);
      if (parsed !== null) {
        return parsed;
      }
    }
  }
  return null;
}

function existingAdjustments(context: AdjustmentContext): readonly unknown[] {
  const raw: unknown = context;
  if (!isRecord(raw) || !Array.isArray(raw['existingAdjustments'])) {
    return [];
  }
  return raw['existingAdjustments'] as unknown[];
}

function isWithinInstantWindow(
  instant: ParsedInstant,
  nowEpochMs: number,
  windowDays: number,
): boolean {
  const difference = nowEpochMs - instant.epochMs;
  return difference >= 0 && difference < windowDays * DAY_MS;
}

function templateIncreasePct(context: AdjustmentContext): number {
  const raw: unknown = context;
  if (!isRecord(raw)) {
    return ENGINE_CONFIG.maxWeeklyIncreasePctDefault;
  }
  const template = raw['template'];
  if (!isRecord(template)) {
    return ENGINE_CONFIG.maxWeeklyIncreasePctDefault;
  }
  const constraints = template['constraints'];
  if (!isRecord(constraints)) {
    return ENGINE_CONFIG.maxWeeklyIncreasePctDefault;
  }
  const value = constraints['maxWeeklyIncreasePct'];
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? value
    : ENGINE_CONFIG.maxWeeklyIncreasePctDefault;
}

function recoveryWeekFactor(context: AdjustmentContext): number {
  const raw: unknown = context;
  if (!isRecord(raw)) {
    return ENGINE_CONFIG.recoveryWeekFactorDefault;
  }
  const template = raw['template'];
  if (!isRecord(template)) {
    return ENGINE_CONFIG.recoveryWeekFactorDefault;
  }
  const constraints = template['constraints'];
  if (!isRecord(constraints)) {
    return ENGINE_CONFIG.recoveryWeekFactorDefault;
  }
  const value = constraints['recoveryWeekFactor'];
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1
    ? value
    : ENGINE_CONFIG.recoveryWeekFactorDefault;
}

function paceAllowance(context: AdjustmentContext): number | null {
  const raw: unknown = context;
  if (!isRecord(raw)) {
    return null;
  }

  let goalPace: number | null = null;
  const goal = raw['goal'];
  if (
    isRecord(goal) &&
    typeof goal['distance_m'] === 'number' &&
    Number.isFinite(goal['distance_m']) &&
    goal['distance_m'] > 0 &&
    typeof goal['time_s'] === 'number' &&
    Number.isFinite(goal['time_s']) &&
    goal['time_s'] > 0
  ) {
    goalPace = goal['time_s'] / (goal['distance_m'] / 1000);
  }

  let threshold: number | null = null;
  const fitness = raw['fitness'];
  if (isRecord(fitness)) {
    const paces = fitness['paces'];
    if (
      isRecord(paces) &&
      typeof paces['threshold'] === 'number' &&
      Number.isFinite(paces['threshold']) &&
      paces['threshold'] > 0
    ) {
      threshold = paces['threshold'];
    }
  }

  if (goalPace === null && threshold === null) {
    return null;
  }
  if (goalPace === null) {
    return threshold;
  }
  if (threshold === null) {
    return goalPace;
  }
  return Math.max(goalPace, threshold);
}

function easySlowPace(context: AdjustmentContext): number | null {
  const raw: unknown = context;
  if (!isRecord(raw)) {
    return null;
  }
  const fitness = raw['fitness'];
  if (!isRecord(fitness)) {
    return null;
  }
  const paces = fitness['paces'];
  if (
    isRecord(paces) &&
    typeof paces['easySlow'] === 'number' &&
    Number.isFinite(paces['easySlow']) &&
    paces['easySlow'] >= 1 &&
    paces['easySlow'] <= MAX_PACE_SEC_PER_KM
  ) {
    return Math.round(paces['easySlow']);
  }
  return null;
}

function raceDate(context: AdjustmentContext): string | null {
  const raw: unknown = context;
  if (!isRecord(raw)) {
    return null;
  }
  const goal = raw['goal'];
  if (
    isRecord(goal) &&
    typeof goal['raceDate'] === 'string' &&
    isValidLocalDate(goal['raceDate'])
  ) {
    return goal['raceDate'];
  }
  return null;
}

/* ---------------------------------------------------------------------------------------------
 * Static guardrails (no simulation needed)
 * ------------------------------------------------------------------------------------------- */

function raceDateParam(adjustment: AdjustmentDraft): string | null {
  for (const key of Object.keys(adjustment.params)) {
    const cleaned = key.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (cleaned.includes('racedate')) {
      return key;
    }
  }
  return null;
}

function collectStaticViolations(
  adjustment: AdjustmentDraft,
  context: AdjustmentContext,
  info: ContextInfo,
): ValidationViolation[] {
  const violations: ValidationViolation[] = [];

  if (!isReadinessRed(context)) {
    for (const record of existingAdjustments(context)) {
      const instant = readAdjustmentInstant(record);
      if (
        instant !== null &&
        isWithinInstantWindow(instant, info.now.epochMs, ENGINE_CONFIG.weeklyLimitDays)
      ) {
        violations.push(
          violation(
            'weekly_limit',
            `At most one adjustment is allowed in the ${ENGINE_CONFIG.weeklyLimitDays} days ending at now`,
          ),
        );
        break;
      }
    }
  }

  const raceParam = raceDateParam(adjustment);
  if (raceParam !== null) {
    violations.push(
      violation(
        'race_date_moved',
        `The race date is immutable; param ${describeValue(raceParam)} is not allowed`,
      ),
    );
  }

  const painActive = isReadinessRed(context) || hasPainAlert(context, info);
  if (
    painActive &&
    (adjustment.type === 'strength_increase_weight' || adjustment.type === 'strength_add_set')
  ) {
    violations.push(
      violation(
        'intensity_after_pain',
        'Strength weight or set increases are not allowed while readiness is red or a pain alert is active',
      ),
    );
  }

  if (painActive && adjustment.type === 'adjust_pace') {
    const slow = getNumberParam(adjustment.params, ['slowBySecondsPerKm']);
    if (slow.present && slow.value < 0) {
      violations.push(
        violation(
          'intensity_after_pain',
          'A faster pace is not allowed while readiness is red or a pain alert is active',
        ),
      );
    }
  }

  return violations;
}

/* ---------------------------------------------------------------------------------------------
 * Simulation: one pure copy of the plan per adjustment type
 * ------------------------------------------------------------------------------------------- */

function notFoundSession(sessionId: string): ValidationViolation {
  return violation(
    'invalid_adjustment',
    `Target session ${describeValue(sessionId)} was not found in the plan`,
  );
}

function requireMutableSession(
  plan: Plan,
  sessionId: string,
  info: ContextInfo,
  violations: ValidationViolation[],
): SessionLocation | null {
  const found = findSession(plan, sessionId);
  if (found === null) {
    violations.push(notFoundSession(sessionId));
    return null;
  }
  if (found.session.date <= info.now.localDate) {
    violations.push(
      violation(
        'past_session',
        `Past session ${describeValue(sessionId)} is frozen and cannot change`,
      ),
    );
    return null;
  }
  if (found.session.date > info.horizonDate) {
    violations.push(
      violation(
        'target_outside_window',
        `Session ${describeValue(sessionId)} is beyond the ${ENGINE_CONFIG.horizonDays}-day adjustment horizon`,
      ),
    );
    return null;
  }
  return found;
}

function requireTargetWeek(
  plan: Plan,
  weekNo: number,
  info: ContextInfo,
  violations: ValidationViolation[],
): PlanWeek | null {
  const week = findWeek(plan, weekNo);
  if (week === null) {
    violations.push(
      violation('invalid_adjustment', `Target week ${weekNo} was not found in the plan`),
    );
    return null;
  }
  const hasMutable = mutableSessions(week, info).length > 0;
  if (hasMutable) {
    return week;
  }
  const dates = week.sessions.map((session) => session.date);
  if (dates.length > 0 && dates.every((date) => date <= info.now.localDate)) {
    violations.push(violation('past_session', `Week ${weekNo} is in the past and cannot change`));
  } else {
    violations.push(
      violation(
        'target_outside_window',
        `Week ${weekNo} has no session within the ${ENGINE_CONFIG.horizonDays}-day adjustment horizon`,
      ),
    );
  }
  return null;
}

function firstMutableWeek(plan: Plan, info: ContextInfo): PlanWeek | null {
  for (const week of sortedWeeks(plan)) {
    if (mutableSessions(week, info).length > 0) {
      return week;
    }
  }
  return null;
}

function hashString(text: string): number {
  let hash = FNV_OFFSET_BASIS;
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    hash = Math.imul(hash ^ (code & 0xff), FNV_PRIME) >>> 0;
    hash = Math.imul(hash ^ (code >>> 8), FNV_PRIME) >>> 0;
  }
  return hash >>> 0;
}

function seedBytes(material: string, count: number): Uint8Array {
  const bytes = new Uint8Array(Math.max(count, ULID_SEED_BYTES));
  for (let index = 0; index < bytes.length; index += 1) {
    bytes[index] = hashString(`${material}#${index}`) >>> 24;
  }
  return bytes;
}

function deterministicUlid(material: string): string {
  const nowMs = hashString(`${material}#time`) * TIMESTAMP_SHIFT;
  return createUlid(nowMs, (count) => seedBytes(material, count));
}

function scaleDistance(meters: number, factor: number): number {
  const scaled = Math.round(meters * factor);
  return Math.max(0, scaled);
}

function simulateAdjustment(
  adjustment: AdjustmentDraft,
  context: AdjustmentContext,
  info: ContextInfo,
): SimulationResult {
  const work = clonePlan(info.plan);
  const violations: ValidationViolation[] = [];
  const params = adjustment.params;

  switch (adjustment.type) {
    case 'reduce_volume': {
      const pct = getNumberParam(params, ['pct', 'percentage', 'percent']);
      if (
        !pct.present ||
        pct.value < ENGINE_CONFIG.reduceVolumePctMin ||
        pct.value > ENGINE_CONFIG.reduceVolumePctMax ||
        !Number.isFinite(pct.value)
      ) {
        violations.push(
          violation(
            'param_out_of_range',
            `reduce_volume pct must be between ${ENGINE_CONFIG.reduceVolumePctMin} and ${ENGINE_CONFIG.reduceVolumePctMax}, received ${String(pct.value)}`,
            'params.pct',
          ),
        );
        break;
      }

      if (adjustedId(adjustment.targetSessionId) !== null) {
        const location = requireMutableSession(
          work,
          adjustment.targetSessionId as string,
          info,
          violations,
        );
        if (location !== null) {
          location.session.plannedDistanceM = scaleDistance(
            location.session.plannedDistanceM,
            (100 - pct.value) / 100,
          );
          recomputeWeekKm(location.week);
        }
      } else {
        const week =
          adjustment.targetWeekNo !== null
            ? requireTargetWeek(work, adjustment.targetWeekNo, info, violations)
            : firstMutableWeek(work, info);
        if (week !== null) {
          for (const session of mutableSessions(week, info)) {
            if (session.slot === 'strength') {
              continue;
            }
            session.plannedDistanceM = scaleDistance(
              session.plannedDistanceM,
              (100 - pct.value) / 100,
            );
          }
          recomputeWeekKm(week);
        } else if (adjustment.targetWeekNo === null) {
          violations.push(
            violation('target_outside_window', 'No mutable week is available for reduce_volume'),
          );
        }
      }
      break;
    }

    case 'adjust_pace': {
      const slow = getNumberParam(params, ['slowBySecondsPerKm']);
      if (
        !slow.present ||
        !Number.isFinite(slow.value) ||
        slow.value < ENGINE_CONFIG.slowBySecondsPerKmMin ||
        slow.value > ENGINE_CONFIG.slowBySecondsPerKmMax ||
        !Number.isInteger(slow.value)
      ) {
        violations.push(
          violation(
            'param_out_of_range',
            `adjust_pace slowBySecondsPerKm must be an integer from ${ENGINE_CONFIG.slowBySecondsPerKmMin} to ${ENGINE_CONFIG.slowBySecondsPerKmMax}, received ${String(slow.value)}`,
            'params.slowBySecondsPerKm',
          ),
        );
        if (Number.isFinite(slow.value) && slow.value < 0) {
          violations.push(
            violation(
              'pace_too_fast',
              'adjust_pace is slower-only and may not make a target faster',
            ),
          );
        }
        break;
      }

      const weeksParam = getNumberParam(params, ['weeks']);
      const weekCount = weeksParam.present
        ? weeksParam.value
        : ENGINE_CONFIG.adjustPaceDefaultWeeks;
      if (
        weeksParam.present &&
        (!Number.isFinite(weekCount) || !Number.isInteger(weekCount) || weekCount < 1)
      ) {
        violations.push(
          violation(
            'param_out_of_range',
            'adjust_pace weeks must be a positive integer',
            'params.weeks',
          ),
        );
        break;
      }

      if (adjustedId(adjustment.targetSessionId) !== null) {
        const location = requireMutableSession(
          work,
          adjustment.targetSessionId as string,
          info,
          violations,
        );
        if (location !== null) {
          slowTargets(location.session, slow.value, violations);
          recomputeWeekKm(location.week);
        }
        break;
      }

      const startWeek =
        adjustment.targetWeekNo !== null
          ? requireTargetWeek(work, adjustment.targetWeekNo, info, violations)
          : firstMutableWeek(work, info);
      if (startWeek === null) {
        if (adjustment.targetWeekNo === null) {
          violations.push(
            violation('target_outside_window', 'No mutable week is available for adjust_pace'),
          );
        }
        break;
      }

      const selected = sortedWeeks(work).filter((week) => week.weekNo >= startWeek.weekNo);
      for (const week of selected.slice(0, weekCount)) {
        for (const session of mutableSessions(week, info)) {
          slowTargets(session, slow.value, violations);
        }
        recomputeWeekKm(week);
      }
      break;
    }

    case 'swap_quality_for_easy': {
      const explicitId =
        adjustedId(adjustment.targetSessionId) ?? getStringParam(params, ['sessionId']);
      let location: SessionLocation | null = null;
      if (explicitId !== null) {
        location = requireMutableSession(work, explicitId, info, violations);
      } else {
        const candidates =
          adjustment.targetWeekNo !== null
            ? (() => {
                const week = requireTargetWeek(work, adjustment.targetWeekNo, info, violations);
                return week === null ? [] : [{ week, sessions: mutableSessions(week, info) }];
              })()
            : sortedWeeks(work).map((week) => ({
                week,
                sessions: mutableSessions(week, info),
              }));
        for (const candidate of candidates) {
          const session = candidate.sessions.find((item) => item.slot === 'quality');
          if (session !== undefined) {
            location = { week: candidate.week, session };
            break;
          }
        }
        if (location === null && violations.length === 0) {
          violations.push(
            violation('param_out_of_range', 'No future quality session is available to swap'),
          );
        }
      }

      if (location === null) {
        break;
      }
      if (location.session.slot !== 'quality') {
        violations.push(
          violation(
            'param_out_of_range',
            `swap_quality_for_easy requires a quality session, received ${describeValue(location.session.slot)}`,
          ),
        );
        break;
      }
      const pace = easySlowPace(context);
      if (pace === null) {
        violations.push(
          violation('param_out_of_range', 'context.fitness.paces.easySlow is required'),
        );
        break;
      }
      location.session.kind = 'easy';
      location.session.targets = [{ label: 'easy', paceSecPerKm: pace }];
      break;
    }

    case 'repeat_week': {
      let targetWeekNo = adjustment.targetWeekNo;
      if (targetWeekNo === null) {
        const candidate = sortedWeeks(work).find(
          (week) => week.weekNo > 1 && mutableSessions(week, info).length > 0,
        );
        targetWeekNo = candidate === undefined ? null : candidate.weekNo;
      }
      if (targetWeekNo === null) {
        violations.push(
          violation(
            'param_out_of_range',
            'repeat_week requires a target week with a previous week',
          ),
        );
        break;
      }
      const targetWeek = findWeek(work, targetWeekNo);
      if (targetWeek === null) {
        violations.push(
          violation('invalid_adjustment', `Target week ${targetWeekNo} was not found in the plan`),
        );
        break;
      }
      for (const session of targetWeek.sessions) {
        if (session.date <= info.now.localDate) {
          violations.push(
            violation(
              'past_session',
              `Week ${targetWeekNo} contains a past session that is frozen`,
            ),
          );
        } else if (session.date > info.horizonDate) {
          violations.push(
            violation(
              'target_outside_window',
              `Week ${targetWeekNo} contains a session beyond the ${ENGINE_CONFIG.horizonDays}-day horizon`,
            ),
          );
        }
      }
      if (mutableSessions(targetWeek, info).length === 0 && violations.length === 0) {
        violations.push(
          violation('target_outside_window', `Week ${targetWeekNo} has no mutable sessions`),
        );
      }
      if (violations.length > 0) {
        break;
      }

      const sourceWeek = findWeek(work, targetWeekNo - 1);
      if (sourceWeek === null) {
        violations.push(
          violation('param_out_of_range', `Previous week ${targetWeekNo - 1} was not found`),
        );
        break;
      }
      const shiftDays = daysBetween(sourceWeek.startDate, targetWeek.startDate);
      const copied: PlannedSession[] = [];
      for (const source of sourceWeek.sessions) {
        const newDate = addDays(source.date, shiftDays);
        if (!isMutableDate(newDate, info)) {
          if (newDate <= info.now.localDate) {
            violations.push(
              violation('past_session', 'repeat_week would copy a session into the past'),
            );
          } else {
            violations.push(
              violation(
                'target_outside_window',
                'repeat_week would copy a session beyond the adjustment horizon',
              ),
            );
          }
          continue;
        }
        copied.push({
          id: deterministicUlid(`${source.id}#${targetWeekNo}`),
          weekNo: targetWeekNo,
          day: weekdayId(newDate),
          date: newDate,
          slot: source.slot,
          kind: source.kind,
          title: source.title,
          plannedDistanceM: source.plannedDistanceM,
          targets: cloneTargets(source.targets),
          strengthTemplate: source.strengthTemplate,
          templateSessionId: source.templateSessionId,
        });
      }
      if (violations.length > 0) {
        break;
      }
      targetWeek.sessions = copied;
      recomputeWeekKm(targetWeek);
      break;
    }

    case 'extend_recovery': {
      let week: PlanWeek | null = null;
      if (adjustment.targetWeekNo !== null) {
        week = requireTargetWeek(work, adjustment.targetWeekNo, info, violations);
      } else {
        week =
          sortedWeeks(work).find(
            (candidate) =>
              !candidate.isRecovery &&
              candidate.sessions.some((session) => isMutableDate(session.date, info)),
          ) ?? null;
        if (week === null) {
          violations.push(
            violation('target_outside_window', 'No future non-recovery week is available'),
          );
        }
      }
      if (week === null) {
        break;
      }
      if (week.isRecovery) {
        violations.push(
          violation('param_out_of_range', `Week ${week.weekNo} is already a recovery week`),
        );
        break;
      }
      const factor = recoveryWeekFactor(context);
      for (const session of mutableSessions(week, info)) {
        if (session.slot !== 'strength') {
          session.plannedDistanceM = scaleDistance(session.plannedDistanceM, factor);
        }
      }
      week.isRecovery = true;
      recomputeWeekKm(week);
      break;
    }

    case 'add_rest_day': {
      const sessionId =
        adjustedId(adjustment.targetSessionId) ?? getStringParam(params, ['sessionId']);
      if (sessionId === null) {
        violations.push(
          violation(
            'param_out_of_range',
            'add_rest_day requires targetSessionId',
            'targetSessionId',
          ),
        );
        break;
      }
      const location = requireMutableSession(work, sessionId, info, violations);
      if (location === null) {
        break;
      }
      if (location.week.sessions.length <= 1) {
        violations.push(
          violation('param_out_of_range', `add_rest_day cannot empty week ${location.week.weekNo}`),
        );
        break;
      }
      location.week.sessions = location.week.sessions.filter(
        (session) => session.id !== location.session.id,
      );
      recomputeWeekKm(location.week);
      break;
    }

    case 'swap_days': {
      const idA =
        adjustedId(adjustment.targetSessionId) ??
        getStringParam(params, ['sessionIdA', 'firstSessionId', 'aSessionId', 'sessionId']);
      const idB = getStringParam(params, [
        'sessionIdB',
        'secondSessionId',
        'otherSessionId',
        'withSessionId',
        'swapWith',
        'targetSessionIdB',
        'sessionId2',
      ]);
      if (idA === null || idB === null) {
        violations.push(violation('param_out_of_range', 'swap_days requires two session ids'));
        break;
      }
      if (idA === idB) {
        violations.push(
          violation('param_out_of_range', 'swap_days requires two different sessions'),
        );
        break;
      }
      const locationA = requireMutableSession(work, idA, info, violations);
      const locationB = requireMutableSession(work, idB, info, violations);
      if (locationA === null || locationB === null) {
        break;
      }
      const dateA = locationA.session.date;
      locationA.session.date = locationB.session.date;
      locationB.session.date = dateA;
      locationA.session.day = weekdayId(locationA.session.date);
      locationB.session.day = weekdayId(locationB.session.date);
      recomputeWeekKm(locationA.week);
      recomputeWeekKm(locationB.week);
      break;
    }

    case 'strength_increase_weight':
    case 'strength_add_set':
    case 'strength_hold':
    case 'strength_reduce':
      simulateStrengthPrescription(adjustment, context, info, work, violations);
      break;

    case 'strength_move_earlier': {
      const sessionId =
        adjustedId(adjustment.targetSessionId) ?? getStringParam(params, ['sessionId']);
      if (sessionId === null) {
        violations.push(
          violation('param_out_of_range', 'strength_move_earlier requires targetSessionId'),
        );
        break;
      }
      const location = requireMutableSession(work, sessionId, info, violations);
      if (location === null) {
        break;
      }
      if (location.session.slot !== 'strength') {
        violations.push(
          violation(
            'param_out_of_range',
            `strength_move_earlier requires a strength session, received ${describeValue(location.session.slot)}`,
          ),
        );
        break;
      }
      const daysParam = getNumberParam(params, [
        'daysEarlier',
        'days',
        'shiftDays',
        'earlierDays',
        'byDays',
      ]);
      const days = daysParam.present ? daysParam.value : 1;
      if (
        daysParam.present &&
        (!Number.isFinite(days) || !Number.isInteger(days) || days < 1 || days > 365)
      ) {
        violations.push(
          violation(
            'param_out_of_range',
            `strength_move_earlier days must be an integer from 1 to 365, received ${String(days)}`,
          ),
        );
        break;
      }
      const newDate = addDays(location.session.date, -days);
      if (newDate <= info.now.localDate) {
        violations.push(
          violation('past_session', 'strength_move_earlier would move the session into the past'),
        );
        break;
      }
      if (newDate > info.horizonDate) {
        violations.push(
          violation('target_outside_window', 'strength_move_earlier moved beyond the horizon'),
        );
        break;
      }
      const race = raceDate(context);
      if (
        race !== null &&
        daysBetween(newDate, race) < ENGINE_CONFIG.lastHeavySessionDaysBeforeRace
      ) {
        violations.push(
          violation(
            'strength_too_close_to_race',
            `A heavy strength session must be at least ${ENGINE_CONFIG.lastHeavySessionDaysBeforeRace} days before the race`,
          ),
        );
        break;
      }

      const targetWeek = sortedWeeks(work).find(
        (week) => newDate >= week.startDate && newDate <= addDays(week.startDate, WEEK_DAYS - 1),
      );
      if (targetWeek === undefined) {
        violations.push(
          violation('target_outside_window', 'The new session date falls outside the plan weeks'),
        );
        break;
      }
      if (targetWeek.weekNo !== location.week.weekNo) {
        if (location.week.sessions.length <= 1) {
          violations.push(
            violation('param_out_of_range', 'strength_move_earlier cannot empty a week'),
          );
          break;
        }
        location.week.sessions = location.week.sessions.filter(
          (session) => session.id !== location.session.id,
        );
        location.session.weekNo = targetWeek.weekNo;
        targetWeek.sessions.push(location.session);
        recomputeWeekKm(location.week);
      }
      location.session.date = newDate;
      location.session.day = weekdayId(newDate);
      recomputeWeekKm(targetWeek);
      break;
    }

    default:
      break;
  }

  if (violations.length > 0) {
    return { plan: null, diff: { weeks: [], sessions: [] }, violations };
  }

  return {
    plan: work,
    diff: buildDiff(info.plan, work),
    violations: [],
  };
}

function adjustedId(value: string | null | undefined): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function slowTargets(
  session: PlannedSession,
  seconds: number,
  violations: ValidationViolation[],
): void {
  for (const target of session.targets) {
    if (target.paceSecPerKm === null) {
      continue;
    }
    const next = target.paceSecPerKm + seconds;
    if (!Number.isInteger(next) || next < 1 || next > MAX_PACE_SEC_PER_KM) {
      violations.push(
        violation(
          'param_out_of_range',
          `The slowed pace ${String(next)} s/km is outside the allowed range`,
          'params.slowBySecondsPerKm',
        ),
      );
      continue;
    }
    target.paceSecPerKm = next;
  }
}

/* ---------------------------------------------------------------------------------------------
 * Strength prescriptions and guardrails
 * ------------------------------------------------------------------------------------------- */

interface StrengthTarget {
  readonly week: PlanWeek | null;
  readonly session: PlannedSession | null;
}

function resolveStrengthTarget(
  adjustment: AdjustmentDraft,
  work: Plan,
  info: ContextInfo,
  violations: ValidationViolation[],
): StrengthTarget {
  if (adjustment.targetSessionId !== null) {
    const found = findSession(work, adjustment.targetSessionId);
    if (found === null) {
      violations.push(notFoundSession(adjustment.targetSessionId));
      return { week: null, session: null };
    }
    return { week: found.week, session: found.session };
  }
  if (adjustment.targetWeekNo !== null) {
    const week = findWeek(work, adjustment.targetWeekNo);
    if (week === null) {
      violations.push(
        violation('invalid_adjustment', `Target week ${adjustment.targetWeekNo} was not found`),
      );
      return { week: null, session: null };
    }
    const strength = week.sessions.find((session) => session.slot === 'strength') ?? null;
    return { week, session: strength };
  }
  for (const week of sortedWeeks(work)) {
    const strength = week.sessions.find(
      (session) => session.slot === 'strength' && isMutableDate(session.date, info),
    );
    if (strength !== undefined) {
      return { week, session: strength };
    }
  }
  return { week: null, session: null };
}

function strengthDate(target: StrengthTarget): string | null {
  if (target.session !== null) {
    return target.session.date;
  }
  if (target.week !== null) {
    return target.week.startDate;
  }
  return null;
}

function checkStrengthProgressionLimit(
  adjustment: AdjustmentDraft,
  context: AdjustmentContext,
  info: ContextInfo,
  violations: ValidationViolation[],
): void {
  if (!STRENGTH_PROGRESSION_TYPES.has(adjustment.type)) {
    return;
  }
  const exerciseId = getStringParam(adjustment.params, ['exerciseId', 'exercise_id']);
  if (exerciseId === null) {
    return;
  }
  for (const record of existingAdjustments(context)) {
    if (!isRecord(record)) {
      continue;
    }
    const recordType = record['type'];
    if (
      typeof recordType !== 'string' ||
      !STRENGTH_PROGRESSION_TYPES.has(recordType as AdjustmentType)
    ) {
      continue;
    }
    const recordParams = record['params'];
    if (!isRecord(recordParams) || recordParams['exerciseId'] !== exerciseId) {
      continue;
    }
    const instant = readAdjustmentInstant(record);
    if (
      instant !== null &&
      isWithinInstantWindow(instant, info.now.epochMs, ENGINE_CONFIG.strengthProgressionDays)
    ) {
      violations.push(
        violation(
          'strength_progression_weekly_limit',
          `Exercise ${describeValue(exerciseId)} already has a strength progression in the last ${ENGINE_CONFIG.strengthProgressionDays} days`,
          'params.exerciseId',
        ),
      );
      return;
    }
  }
}

function checkStrengthPhase(target: StrengthTarget, violations: ValidationViolation[]): void {
  if (target.week !== null && (target.week.phase === 'peak' || target.week.phase === 'taper')) {
    violations.push(
      violation(
        'strength_in_peak_or_taper',
        'Strength weight or set increases are not allowed in peak or taper',
      ),
    );
  }
}

function checkStrengthRace(
  target: StrengthTarget,
  context: AdjustmentContext,
  violations: ValidationViolation[],
): void {
  const date = strengthDate(target);
  const race = raceDate(context);
  if (date !== null && race !== null) {
    if (daysBetween(date, race) < ENGINE_CONFIG.lastHeavySessionDaysBeforeRace) {
      violations.push(
        violation(
          'strength_too_close_to_race',
          `A heavy strength session must be at least ${ENGINE_CONFIG.lastHeavySessionDaysBeforeRace} days before the race`,
        ),
      );
    }
  }
}

function checkPlateRounding(
  weight: number,
  field: string,
  violations: ValidationViolation[],
): void {
  if (!Number.isFinite(weight) || weight <= 0 || weight > MAX_WEIGHT_KG) {
    violations.push(
      violation(
        'param_out_of_range',
        `Expected ${field} to be a positive weight up to ${MAX_WEIGHT_KG} kg, received ${String(weight)}`,
        field,
      ),
    );
    return;
  }
  const step = ENGINE_CONFIG.plateStepKg;
  const units = weight / step;
  if (Math.abs(units - Math.round(units)) > 1e-9) {
    violations.push(
      violation(
        'plate_rounding',
        `Expected ${field} to be a multiple of ${step} kg, received ${String(weight)}`,
        field,
      ),
    );
  }
}

function weightParams(params: Record<string, string | number | boolean | null>): {
  weight: { present: boolean; value: number };
  currentWeight: { present: boolean; value: number };
  delta: { present: boolean; value: number };
} {
  return {
    weight: getNumberParam(params, ['weightKg', 'newWeightKg', 'targetWeightKg', 'newWeight']),
    currentWeight: getNumberParam(params, [
      'currentWeightKg',
      'fromWeightKg',
      'previousWeightKg',
      'oldWeightKg',
    ]),
    delta: getNumberParam(params, ['increaseKg', 'deltaKg', 'addKg']),
  };
}

function simulateStrengthPrescription(
  adjustment: AdjustmentDraft,
  context: AdjustmentContext,
  info: ContextInfo,
  work: Plan,
  violations: ValidationViolation[],
): void {
  const params = adjustment.params;
  const target = resolveStrengthTarget(adjustment, work, info, violations);

  if (adjustment.type === 'strength_increase_weight' || adjustment.type === 'strength_add_set') {
    const painActive = isReadinessRed(context) || hasPainAlert(context, info);
    if (painActive) {
      violations.push(
        violation(
          'intensity_after_pain',
          'Strength weight or set increases are not allowed while readiness is red or a pain alert is active',
        ),
      );
    }
    checkStrengthPhase(target, violations);
  }
  checkStrengthProgressionLimit(adjustment, context, info, violations);
  checkStrengthRace(target, context, violations);

  switch (adjustment.type) {
    case 'strength_increase_weight': {
      const { weight, delta } = weightParams(params);
      if (weight.present) {
        checkPlateRounding(weight.value, 'params.weightKg', violations);
      } else if (delta.present) {
        if (!Number.isFinite(delta.value) || delta.value <= 0 || delta.value > MAX_WEIGHT_KG) {
          violations.push(
            violation(
              'param_out_of_range',
              `Expected increaseKg to be positive, received ${String(delta.value)}`,
              'params.increaseKg',
            ),
          );
        } else {
          const step = ENGINE_CONFIG.plateStepKg;
          const units = delta.value / step;
          if (Math.abs(units - Math.round(units)) > 1e-9) {
            violations.push(
              violation(
                'plate_rounding',
                `Expected increaseKg to be a multiple of ${step} kg, received ${String(delta.value)}`,
                'params.increaseKg',
              ),
            );
          }
        }
      } else {
        violations.push(
          violation(
            'param_out_of_range',
            'strength_increase_weight requires a target weight or an increase',
            'params.weightKg',
          ),
        );
      }
      break;
    }

    case 'strength_add_set': {
      const sets = getNumberParam(params, ['sets', 'newSets', 'setCount', 'targetSets']);
      const addSets = getNumberParam(params, ['addSets', 'extraSets']);
      const currentSets = getNumberParam(params, ['currentSets', 'fromSets']);
      if (sets.present) {
        if (
          !Number.isFinite(sets.value) ||
          !Number.isInteger(sets.value) ||
          sets.value < 1 ||
          sets.value > ENGINE_CONFIG.maxStrengthSets
        ) {
          violations.push(
            violation(
              'param_out_of_range',
              `Expected sets to be an integer from 1 to ${ENGINE_CONFIG.maxStrengthSets}, received ${String(sets.value)}`,
              'params.sets',
            ),
          );
        } else if (
          currentSets.present &&
          (!Number.isFinite(currentSets.value) ||
            !Number.isInteger(currentSets.value) ||
            sets.value <= currentSets.value)
        ) {
          violations.push(
            violation(
              'param_out_of_range',
              'strength_add_set must increase the set count',
              'params.sets',
            ),
          );
        }
      } else if (addSets.present) {
        if (
          !Number.isFinite(addSets.value) ||
          !Number.isInteger(addSets.value) ||
          addSets.value < 1 ||
          addSets.value > ENGINE_CONFIG.maxStrengthSets
        ) {
          violations.push(
            violation(
              'param_out_of_range',
              `Expected addSets to be an integer from 1 to ${ENGINE_CONFIG.maxStrengthSets}, received ${String(addSets.value)}`,
              'params.addSets',
            ),
          );
        } else if (
          currentSets.present &&
          (!Number.isFinite(currentSets.value) ||
            !Number.isInteger(currentSets.value) ||
            currentSets.value + addSets.value > ENGINE_CONFIG.maxStrengthSets)
        ) {
          violations.push(
            violation(
              'param_out_of_range',
              `The resulting set count must not exceed ${ENGINE_CONFIG.maxStrengthSets}`,
              'params.addSets',
            ),
          );
        }
      } else {
        violations.push(
          violation(
            'param_out_of_range',
            'strength_add_set requires a target set count',
            'params.sets',
          ),
        );
      }
      break;
    }

    case 'strength_hold': {
      const { weight } = weightParams(params);
      if (weight.present) {
        checkPlateRounding(weight.value, 'params.weightKg', violations);
      }
      break;
    }

    case 'strength_reduce': {
      const reducePct = getNumberParam(params, [
        'reducePct',
        'weightPct',
        'reduceWeightPct',
        'pct',
      ]);
      const deltaSets = getNumberParam(params, ['deltaSets', 'setDelta']);
      const reduceSets = getNumberParam(params, ['reduceSets', 'removeSets']);
      const sets = getNumberParam(params, ['sets', 'newSets', 'setCount', 'targetSets']);
      const currentSets = getNumberParam(params, ['currentSets', 'fromSets']);
      const { weight, currentWeight } = weightParams(params);

      let hasReduction = false;

      if (reducePct.present) {
        hasReduction = true;
        if (
          !Number.isFinite(reducePct.value) ||
          reducePct.value < ENGINE_CONFIG.reduceWeightPctMin ||
          reducePct.value > ENGINE_CONFIG.reduceWeightPctMax
        ) {
          violations.push(
            violation(
              'param_out_of_range',
              `strength_reduce weight cut must be between ${ENGINE_CONFIG.reduceWeightPctMin}% and ${ENGINE_CONFIG.reduceWeightPctMax}%, received ${String(reducePct.value)}`,
              'params.reducePct',
            ),
          );
        }
      }

      if (deltaSets.present) {
        hasReduction = true;
        if (deltaSets.value !== -1) {
          violations.push(
            violation(
              'param_out_of_range',
              'strength_reduce set cut must be exactly -1 set',
              'params.deltaSets',
            ),
          );
        }
      }

      if (reduceSets.present) {
        hasReduction = true;
        if (reduceSets.value !== 1) {
          violations.push(
            violation(
              'param_out_of_range',
              'strength_reduce set cut must be exactly -1 set',
              'params.reduceSets',
            ),
          );
        }
      }

      if (sets.present) {
        hasReduction = true;
        if (
          !Number.isFinite(sets.value) ||
          !Number.isInteger(sets.value) ||
          sets.value < 1 ||
          sets.value > ENGINE_CONFIG.maxStrengthSets
        ) {
          violations.push(
            violation(
              'param_out_of_range',
              `Expected sets to be an integer from 1 to ${ENGINE_CONFIG.maxStrengthSets}, received ${String(sets.value)}`,
              'params.sets',
            ),
          );
        } else if (
          currentSets.present &&
          Number.isFinite(currentSets.value) &&
          Number.isInteger(currentSets.value) &&
          currentSets.value - sets.value !== 1
        ) {
          violations.push(
            violation(
              'param_out_of_range',
              'strength_reduce may drop exactly one set',
              'params.sets',
            ),
          );
        }
      }

      if (weight.present) {
        hasReduction = true;
        checkPlateRounding(weight.value, 'params.weightKg', violations);
        if (
          currentWeight.present &&
          Number.isFinite(currentWeight.value) &&
          currentWeight.value > 0 &&
          Number.isFinite(weight.value)
        ) {
          const pct = ((currentWeight.value - weight.value) / currentWeight.value) * 100;
          if (
            pct < ENGINE_CONFIG.reduceWeightPctMin - 1e-9 ||
            pct > ENGINE_CONFIG.reduceWeightPctMax + 1e-9
          ) {
            violations.push(
              violation(
                'param_out_of_range',
                `strength_reduce weight cut must be ${ENGINE_CONFIG.reduceWeightPctMin}–${ENGINE_CONFIG.reduceWeightPctMax}%, received ${pct.toFixed(2)}%`,
                'params.weightKg',
              ),
            );
          }
        }
      }

      if (!hasReduction) {
        violations.push(
          violation(
            'param_out_of_range',
            'strength_reduce requires a 5–10% weight cut or a one-set reduction',
          ),
        );
      }
      break;
    }

    default:
      break;
  }

  // Strength weight/set prescriptions carry params with an empty plan diff (DR-97).
}

/* ---------------------------------------------------------------------------------------------
 * Post guardrails against the simulated plan
 * ------------------------------------------------------------------------------------------- */

function collectPostViolations(
  adjustment: AdjustmentDraft,
  context: AdjustmentContext,
  info: ContextInfo,
  original: Plan,
  updated: Plan,
): ValidationViolation[] {
  const violations: ValidationViolation[] = [];
  const originalIndex = new Map<string, SessionIndexEntry>();
  for (const week of original.weeks) {
    for (const session of week.sessions) {
      originalIndex.set(session.id, { week, session, weekNo: week.weekNo });
    }
  }
  const updatedIndex = new Map<string, SessionIndexEntry>();
  for (const week of updated.weeks) {
    for (const session of week.sessions) {
      updatedIndex.set(session.id, { week, session, weekNo: week.weekNo });
    }
  }

  const diff = buildDiff(original, updated);

  for (const [id, before] of originalIndex) {
    if (before.session.date > info.now.localDate) {
      continue;
    }
    const after = updatedIndex.get(id);
    if (after === undefined || !sameSession(before.session, after.session)) {
      violations.push(
        violation('past_session', `Past session ${describeValue(id)} is frozen and cannot change`),
      );
    }
  }

  for (const entry of diff.sessions) {
    if (entry.field === 'session') {
      if (entry.after === null) {
        const before = originalIndex.get(entry.sessionId);
        if (before !== undefined) {
          if (before.session.date <= info.now.localDate) {
            violations.push(
              violation(
                'past_session',
                `Past session ${describeValue(entry.sessionId)} cannot be removed`,
              ),
            );
          } else if (before.session.date > info.horizonDate) {
            violations.push(
              violation(
                'target_outside_window',
                `Session ${describeValue(entry.sessionId)} is outside the adjustment horizon`,
              ),
            );
          }
        }
      } else {
        const after = updatedIndex.get(entry.sessionId);
        if (after !== undefined) {
          if (after.session.date <= info.now.localDate) {
            violations.push(violation('past_session', `A session cannot be added in the past`));
          } else if (after.session.date > info.horizonDate) {
            violations.push(
              violation(
                'target_outside_window',
                `Session ${describeValue(entry.sessionId)} is beyond the adjustment horizon`,
              ),
            );
          }
        }
      }
      continue;
    }

    const before = originalIndex.get(entry.sessionId);
    if (before !== undefined) {
      if (before.session.date <= info.now.localDate) {
        violations.push(
          violation('past_session', `Past session ${describeValue(entry.sessionId)} is frozen`),
        );
      } else if (before.session.date > info.horizonDate) {
        violations.push(
          violation(
            'target_outside_window',
            `Session ${describeValue(entry.sessionId)} is beyond the adjustment horizon`,
          ),
        );
      }
    }
    if (entry.field === 'date' && typeof entry.after === 'string') {
      if (entry.after <= info.now.localDate) {
        violations.push(violation('past_session', 'A session cannot move into the past'));
      } else if (entry.after > info.horizonDate) {
        violations.push(
          violation('target_outside_window', 'A session cannot move beyond the adjustment horizon'),
        );
      }
    }
  }

  const originalWeeks = new Map(original.weeks.map((week) => [week.weekNo, week]));
  const pct = templateIncreasePct(context);
  const sorted = sortedWeeks(updated);
  for (const week of sorted) {
    const before = originalWeeks.get(week.weekNo);
    if (before === undefined) {
      continue;
    }
    if (
      before.plannedKm === week.plannedKm &&
      before.isRecovery === week.isRecovery &&
      before.phase === week.phase &&
      before.startDate === week.startDate
    ) {
      continue;
    }
    if (
      (before.plannedKm !== week.plannedKm || before.isRecovery !== week.isRecovery) &&
      before.sessions.length > 0 &&
      before.sessions.every((session) => session.date <= info.now.localDate) &&
      week.sessions.every((session) => session.date <= info.now.localDate)
    ) {
      violations.push(
        violation('past_session', `Past week ${week.weekNo} is frozen and cannot change`),
      );
    }

    const previousNonRecovery = sorted
      .filter((candidate) => candidate.weekNo < week.weekNo && !candidate.isRecovery)
      .at(-1);
    if (previousNonRecovery !== undefined && before.plannedKm !== week.plannedKm) {
      const cap =
        previousNonRecovery.plannedKm * (1 + pct / 100) + ENGINE_CONFIG.weeklyIncreaseFloorKm;
      if (week.plannedKm > cap + 1e-9) {
        violations.push(
          violation(
            'volume_increase',
            `Week ${week.weekNo} planned volume ${week.plannedKm} km exceeds the allowed ${cap.toFixed(2)} km`,
          ),
        );
      }
    }
  }

  const allowance = paceAllowance(context);
  const painActive = isReadinessRed(context) || hasPainAlert(context, info);
  for (const [id, afterEntry] of updatedIndex) {
    if (adjustment.type === 'repeat_week') {
      continue;
    }
    const beforeEntry = originalIndex.get(id);
    if (beforeEntry === undefined) {
      continue;
    }
    if (!sameTargets(beforeEntry.session.targets, afterEntry.session.targets)) {
      const becameFaster = targetsBecameFaster(
        beforeEntry.session.targets,
        afterEntry.session.targets,
      );
      if (painActive && becameFaster) {
        violations.push(
          violation(
            'intensity_after_pain',
            'A pace target cannot become faster while readiness is red or a pain alert is active',
          ),
        );
      }
      if (
        allowance !== null &&
        (becameFaster || adjustment.type === 'swap_quality_for_easy') &&
        fastestNewTarget(afterEntry.session.targets) < allowance
      ) {
        violations.push(
          violation(
            'pace_too_fast',
            `A pace target cannot be faster than ${allowance.toFixed(1)} s/km`,
          ),
        );
      }
    }
  }

  return dedupeViolations(violations);
}

function targetsBecameFaster(
  before: readonly PlannedTarget[],
  after: readonly PlannedTarget[],
): boolean {
  const beforeMap = new Map<string, number | null>();
  for (const target of before) {
    beforeMap.set(target.label, target.paceSecPerKm);
  }
  for (const target of after) {
    const previous = beforeMap.get(target.label);
    if (
      target.paceSecPerKm !== null &&
      previous !== undefined &&
      previous !== null &&
      target.paceSecPerKm < previous
    ) {
      return true;
    }
  }
  return false;
}

function fastestNewTarget(targets: readonly PlannedTarget[]): number {
  let fastest = Number.POSITIVE_INFINITY;
  for (const target of targets) {
    if (target.paceSecPerKm !== null && target.paceSecPerKm < fastest) {
      fastest = target.paceSecPerKm;
    }
  }
  return fastest;
}

/* ---------------------------------------------------------------------------------------------
 * Public entry points used by the barrel and sibling modules
 * ------------------------------------------------------------------------------------------- */

export function evaluateAdjustment(
  input: unknown,
  context: AdjustmentContext,
  options: { readonly requireRuleId: boolean },
): AdjustmentEvaluation {
  const info = validateContext(context);
  const normalized = normalizeDraft(input);
  const violations: ValidationViolation[] = [...normalized.violations];

  if (options.requireRuleId && normalized.adjustment.ruleId === null) {
    violations.push(
      violation(
        'missing_rule_id',
        'Expected ruleId to be present on an engine adjustment draft',
        'ruleId',
      ),
    );
  }

  if (violations.length > 0) {
    return {
      adjustment: normalized.adjustment,
      validation: { ok: false, violations: dedupeViolations(violations) },
      applied: null,
    };
  }

  const adjustment = normalized.adjustment;
  violations.push(...collectStaticViolations(adjustment, context, info));

  const simulation = simulateAdjustment(adjustment, context, info);
  violations.push(...simulation.violations);

  if (simulation.plan !== null) {
    violations.push(
      ...collectPostViolations(adjustment, context, info, info.plan, simulation.plan),
    );
  }

  const finalViolations = dedupeViolations(violations);
  const ok = finalViolations.length === 0;
  const applied =
    ok && simulation.plan !== null ? { plan: simulation.plan, diff: simulation.diff } : null;

  return {
    adjustment,
    validation: { ok, violations: finalViolations },
    applied,
  };
}

export function validateAdjustment(
  adjustment: AdjustmentDraft,
  context: AdjustmentContext,
): ValidationResult {
  return evaluateAdjustment(adjustment, context, { requireRuleId: false }).validation;
}

export { clonePlan, sameSession };
