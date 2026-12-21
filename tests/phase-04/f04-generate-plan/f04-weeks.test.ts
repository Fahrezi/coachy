/**
 * Phase 04 F04 QA acceptance — weeks, start Monday and the race week
 * (AC-F04-1, REQ-F04-2, part of AC-F04-9).
 *
 * Written from the feature card before reading
 * `packages/planner/src/generate-plan.ts`: `startMonday = mondayOfWeek(now)` when
 * `now` is a Monday else the next Monday; `available = weeksBetween(startMonday,
 * mondayOfWeek(raceDate)) + 1`; `totalWeeks` is `available` when it is below
 * `weeks.min` (compressed, `compressed_plan`) and `weeks.max` when it is above it
 * (extra easy base weeks first, no warning); week 1 starts on `startMonday` and the
 * last week is the race week.
 */
import { describe, expect, it } from 'vitest';

import { mondayOfWeek, weeksBetween } from '../../../packages/shared/src/date/week';
import { planSchema } from '../../../packages/shared/src/domain/plan';

import {
  OWNER_GOAL,
  OWNER_MEASURED,
  OWNER_NOW,
  OWNER_PROFILE,
  OWNER_STALE,
  generate,
  templateWithConstraint,
  week,
} from './helpers';

function addDays(date: string, days: number): string {
  const [year, month, day] = date.split('-').map(Number);
  const shifted = new Date(Date.UTC(year, month - 1, day) + days * 86_400_000);
  const mm = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(shifted.getUTCDate()).padStart(2, '0');
  return `${shifted.getUTCFullYear()}-${mm}-${dd}`;
}

/** REQ-F04-2: the Monday the plan starts on. */
function expectedStartMonday(now: string): string {
  const monday = mondayOfWeek(now);
  return monday === now ? monday : addDays(monday, 7);
}

/** REQ-F04-2: `available` weeks from the start Monday to the race week, inclusive. */
function availableWeeks(now: string, raceDate: string): number {
  return weeksBetween(expectedStartMonday(now), mondayOfWeek(raceDate)) + 1;
}

/**
 * REQ-F04-2: the first `startDate` the plan reports. When `available` exceeds
 * `weeks.max` the plan keeps `weeks.max` weeks **ending at the race week**, so the
 * earliest weeks are dropped instead of the plan starting on `startMonday`.
 */
function expectedFirstStart(now: string, raceDate: string, weeksMax: number): string {
  const available = availableWeeks(now, raceDate);
  if (available > weeksMax) return addDays(mondayOfWeek(raceDate), -7 * (weeksMax - 1));
  return expectedStartMonday(now);
}

const RACE_DATE = OWNER_GOAL.raceDate;

describe('AC-F04-1 — the Appendix A owner scenario is a 30-week plan ending at the race week', () => {
  const { plan, warnings } = generate();

  it('has 30 weeks starting Monday 2026-11-23 and ending with the race week 2027-06-14', () => {
    expect(plan.weeks).toHaveLength(30);
    expect(plan.weeks[0].startDate).toBe('2026-11-23');
    expect(plan.weeks.at(-1)?.startDate).toBe('2027-06-14');
    expect(mondayOfWeek(RACE_DATE)).toBe('2027-06-14');
  });

  it('numbers the weeks 1..30, every startDate a Monday, one week apart', () => {
    expect(plan.weeks.map((entry) => entry.weekNo)).toEqual(
      Array.from({ length: 30 }, (_, index) => index + 1),
    );
    for (const entry of plan.weeks) {
      expect(mondayOfWeek(entry.startDate), `week ${entry.weekNo} is not a Monday`).toBe(
        entry.startDate,
      );
    }
    for (let index = 1; index < plan.weeks.length; index += 1) {
      expect(plan.weeks[index].startDate).toBe(addDays(plan.weeks[index - 1].startDate, 7));
    }
  });

  it('passes planSchema (the output is a valid Plan)', () => {
    const parsed = planSchema.safeParse(plan);
    expect(parsed.success, JSON.stringify(parsed.error?.issues ?? [])).toBe(true);
  });

  it('is byte-identical for identical inputs (determinism, REQ-F04-10)', () => {
    const second = generate();
    expect(JSON.stringify(second.plan)).toBe(JSON.stringify(plan));
    expect(second.warnings).toEqual(warnings);
  });

  it('never mutates its inputs (REQ-F04-1)', () => {
    const profile = structuredClone(OWNER_PROFILE);
    const goal = structuredClone(OWNER_GOAL);
    const vdotInfo = structuredClone(OWNER_STALE);
    const templateName = generate().plan.templateId;
    const snapshot = JSON.stringify({ profile, goal, vdotInfo, templateName });

    generate({ profile, goal, vdotInfo });

    expect(JSON.stringify({ profile, goal, vdotInfo, templateName })).toBe(snapshot);
  });
});

describe('REQ-F04-2 — start Monday and the week count follow the card rule', () => {
  it('starts on the next Monday when now is not a Monday', () => {
    // 2026-11-25 is a Wednesday: startMonday = mondayOfWeek(now) + 7 = 2026-11-30.
    const { plan } = generate({ now: '2026-11-25' });
    expect(mondayOfWeek('2026-11-25')).toBe('2026-11-23');
    expect(plan.weeks[0].startDate).toBe('2026-11-30');
    expect(plan.weeks).toHaveLength(availableWeeks('2026-11-25', RACE_DATE));
    expect(plan.weeks.at(-1)?.startDate).toBe(mondayOfWeek(RACE_DATE));
  });

  it.each([
    ['2026-08-03', 'above weeks.max'],
    ['2026-09-14', 'above weeks.max'],
    ['2026-11-23', 'the owner scenario'],
    ['2026-12-17', 'a 26-week horizon'],
    ['2027-02-01', 'weeks.min exactly'],
    ['2027-02-08', 'compressed'],
    ['2027-03-01', 'more compressed'],
    ['2027-06-14', 'available = 1 (the race week)'],
  ])('now %s follows the card week rule (%s)', (now, label) => {
    const { plan, warnings } = generate({ now });
    const available = availableWeeks(now, RACE_DATE);

    expect(plan.weeks[0].startDate, label).toBe(expectedFirstStart(now, RACE_DATE, 40));
    expect(plan.weeks.at(-1)?.startDate, label).toBe(mondayOfWeek(RACE_DATE));
    expect(plan.weeks).toHaveLength(available < 20 ? available : Math.min(available, 40));

    const compressed = warnings.filter((warning) => warning.code === 'compressed_plan');
    if (available < 20) {
      expect(compressed, `available ${available} must warn`).toHaveLength(1);
      expect(compressed[0].message.length).toBeGreaterThan(0);
    } else {
      expect(compressed, `available ${available} must not warn`).toHaveLength(0);
    }
    expect(planSchema.safeParse(plan).success, label).toBe(true);
  });

  it.each([
    ['2026-08-03', 40],
    ['2026-09-14', 40],
    ['2026-11-23', 30],
    ['2026-12-17', 26],
    ['2027-02-01', 20],
    ['2027-02-08', 19],
    ['2027-03-01', 16],
    ['2027-06-14', 1],
  ])('now %s yields exactly %i weeks', (now, expectedWeeks) => {
    expect(generate({ now }).plan.weeks).toHaveLength(expectedWeeks);
  });

  it('a one-week plan is the race week and keeps the taper (taperWeeks clamped)', () => {
    const { plan } = generate({ now: '2027-06-14' });
    expect(plan.weeks).toHaveLength(1);
    expect(week(plan, 1).startDate).toBe('2027-06-14');
    expect(mondayOfWeek(RACE_DATE)).toBe('2027-06-14');
    // REQ-F04-3: the last `taperWeeks` weeks are taper; with one week that is it.
    expect(week(plan, 1).phase).toBe('taper');
  });

  it('drops base weeks first when the plan is compressed', () => {
    const compressed = generate({ now: '2027-02-08' }).plan; // 19 weeks
    const longer = generate({ now: '2027-01-04' }).plan; // 24 weeks

    const baseWeeks = (plan: typeof longer) =>
      plan.weeks.filter((entry) => entry.phase === 'base').length;

    expect(compressed.weeks).toHaveLength(19);
    expect(longer.weeks).toHaveLength(24);
    expect(baseWeeks(compressed)).toBeLessThan(baseWeeks(longer));
    // The taper survives a compressed plan.
    expect(compressed.weeks.filter((entry) => entry.phase === 'taper')).toHaveLength(3);
  });

  it('adds easy base weeks first when there are more weeks than weeks.max', () => {
    const { plan, warnings } = generate({ now: '2026-08-03', vdotInfo: OWNER_MEASURED });
    expect(plan.weeks).toHaveLength(40);
    expect(plan.weeks[0].startDate).toBe(addDays(mondayOfWeek(RACE_DATE), -7 * 39));
    expect(plan.weeks[0].phase).toBe('base');
    expect(warnings.map((warning) => warning.code)).not.toContain('compressed_plan');
    expect(warnings.map((warning) => warning.code)).not.toContain('stale_fitness');
  });

  it('exactly weeks.min weeks is not a compressed plan', () => {
    const { plan, warnings } = generate({ now: '2027-02-01', vdotInfo: OWNER_MEASURED });
    expect(plan.weeks).toHaveLength(20);
    expect(warnings.map((warning) => warning.code)).not.toContain('compressed_plan');
  });

  it('exactly weeks.max is honoured without a warning', () => {
    const template = templateWithConstraint('taperWeeks', 1, (doc) => {
      doc.weeks = { min: 4, ideal: 8, max: 12 };
    });
    const { plan, warnings } = generate({ template, now: '2027-03-01', vdotInfo: OWNER_MEASURED });
    // 16 available weeks clamp to weeks.max = 12.
    expect(plan.weeks).toHaveLength(12);
    expect(plan.weeks.at(-1)?.startDate).toBe(mondayOfWeek(RACE_DATE));
    expect(warnings.map((warning) => warning.code)).not.toContain('compressed_plan');
  });

  it('a race in the past fails closed with a RangeError naming raceDate', () => {
    const goal = { ...OWNER_GOAL, raceDate: '2026-11-01' };
    expect(() => generate({ now: OWNER_NOW, goal })).toThrow(RangeError);
    expect(() => generate({ now: OWNER_NOW, goal })).toThrow(/raceDate/);
  });

  it('accepts a race date in the start week (available = 1)', () => {
    const { plan } = generate({ goal: { ...OWNER_GOAL, raceDate: '2026-11-26' } });
    expect(plan.weeks).toHaveLength(1);
    expect(plan.weeks[0].startDate).toBe('2026-11-23');
  });

  it('honours non-default weeks bounds (min 4 / max 8)', () => {
    const template = templateWithConstraint('taperWeeks', 1, (doc) => {
      doc.weeks = { min: 4, ideal: 6, max: 8 };
    });
    const seven = generate({ template, now: '2027-05-03' }).plan;
    expect(seven.weeks).toHaveLength(availableWeeks('2027-05-03', RACE_DATE));
    expect(seven.weeks.length).toBeLessThanOrEqual(8);

    const capped = generate({ template, now: '2027-03-01' }).plan;
    expect(capped.weeks).toHaveLength(8);
    expect(capped.weeks.at(-1)?.startDate).toBe(mondayOfWeek(RACE_DATE));
  });
});
