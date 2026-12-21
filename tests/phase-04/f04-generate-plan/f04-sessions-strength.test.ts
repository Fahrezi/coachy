/**
 * Phase 04 F04 QA acceptance — session placement, strength days and the test
 * sessions (AC-F04-2, AC-F04-7, AC-F04-8; REQ-F04-8, REQ-F04-9).
 *
 * Written from the feature card before reading the implementation: one quality
 * session on `weekPattern.quality` and one long session on `weekPattern.long` in
 * every week (a test or the week-1 5K time trial replaces the template quality
 * session on that day); one strength session per `profile.strengthDays` day that
 * does not already carry a run session, templates A/B/C by position, 0 km, no
 * targets; each `tests[]` entry lands in its resolved week on the quality day; a
 * stale VDOT adds the week-1 5K time trial and the `stale_fitness` warning.
 */
import { describe, expect, it } from 'vitest';

import { planSchema } from '../../../packages/shared/src/domain/plan';

import {
  WEEKDAY_INDEX,
  addDays,
  generate,
  mutatedTemplate,
  roundHalfUp,
  runSessions,
  week,
} from './helpers';

const QUALITY_DAY = 'sat';
const LONG_DAY = 'sun';

describe('AC-F04-2 — one quality session on Saturday and one long session on Sunday every week', () => {
  const { plan } = generate();

  it('carries exactly one quality and one long slot session in every week', () => {
    for (const entry of plan.weeks) {
      const quality = runSessions(entry).filter((session) => session.slot === 'quality');
      const long = runSessions(entry).filter((session) => session.slot === 'long');
      expect(quality, `week ${entry.weekNo} quality`).toHaveLength(1);
      expect(long, `week ${entry.weekNo} long`).toHaveLength(1);
      expect(quality[0].day).toBe(QUALITY_DAY);
      expect(long[0].day).toBe(LONG_DAY);
    }
  });

  it('dates each session inside its week (Monday + 5 = Saturday, Monday + 6 = Sunday)', () => {
    for (const entry of plan.weeks) {
      const quality = runSessions(entry).find((session) => session.slot === 'quality');
      const long = runSessions(entry).find((session) => session.slot === 'long');
      expect(quality?.date, `week ${entry.weekNo} quality date`).toBe(
        addDays(entry.startDate, WEEKDAY_INDEX[QUALITY_DAY]),
      );
      expect(long?.date, `week ${entry.weekNo} long date`).toBe(
        addDays(entry.startDate, WEEKDAY_INDEX[LONG_DAY]),
      );
    }
  });

  it('keeps exactly one session on the quality day when a test replaces the run', () => {
    const testWeek = roundHalfUp(0.55 * plan.weeks.length);
    expect(testWeek).toBe(17);
    const sessionsOnSaturday = week(plan, testWeek).sessions.filter(
      (session) => session.day === QUALITY_DAY,
    );
    expect(sessionsOnSaturday).toHaveLength(1);
    expect(sessionsOnSaturday[0].templateSessionId).toBeNull();
  });

  it('derives the quality kind and title from the template session, no user text', () => {
    const quality = runSessions(week(plan, 2)).find((session) => session.slot === 'quality');
    expect(quality?.templateSessionId).not.toBeNull();
    expect(quality?.title).toMatch(/^(quality|easy) \d+(\.\d+)? km$/);
    expect((quality?.title.length ?? 0) <= 200).toBe(true);
  });
});

describe('AC-F04-7 — strength sessions follow profile.strengthDays', () => {
  const { plan } = generate();

  it('adds one session per strength day, in the given order, with templates A/B/C', () => {
    for (const entry of plan.weeks) {
      const strength = entry.sessions.filter((session) => session.slot === 'strength');
      expect(
        strength.map((session) => session.day),
        `week ${entry.weekNo}`,
      ).toEqual(['mon', 'wed', 'thu']);
      expect(strength.map((session) => session.strengthTemplate)).toEqual(['A', 'B', 'C']);
      expect(strength.map((session) => session.title)).toEqual([
        'Strength A',
        'Strength B',
        'Strength C',
      ]);
      expect(strength.map((session) => session.kind)).toEqual(['strength', 'strength', 'strength']);
      for (const session of strength) {
        expect(session.plannedDistanceM).toBe(0);
        expect(session.targets).toEqual([]);
        expect(session.templateSessionId).toBeNull();
        expect(session.date).toBe(addDays(entry.startDate, WEEKDAY_INDEX[session.day]));
      }
    }
  });

  it('skips a strength day that already carries a run session', () => {
    const template = mutatedTemplate((doc) => {
      (doc.weekPattern as Record<string, unknown>).quality = 'mon';
    });
    const { plan: mondayQuality } = generate({ template });

    const entry = week(mondayQuality, 2);
    const strengthDays = entry.sessions
      .filter((session) => session.slot === 'strength')
      .map((session) => session.day);
    expect(strengthDays).not.toContain('mon');
    expect(strengthDays).toEqual(['wed', 'thu']);
    expect(
      entry.sessions.filter((session) => session.day === 'mon').map((session) => session.slot),
    ).toEqual(['quality']);
  });

  it('cycles the templates beyond the third strength day (A, B, C, A)', () => {
    const { plan: fourDays } = generate({
      profile: {
        longestRecentRunKm: 12,
        avgWeeklyKm4w: 20,
        runsPerWeek: 2,
        runDays: ['sat', 'sun'],
        strengthDays: ['mon', 'tue', 'wed', 'thu'],
      },
    });

    expect(
      week(fourDays, 2)
        .sessions.filter((session) => session.slot === 'strength')
        .map((session) => session.strengthTemplate),
    ).toEqual(['A', 'B', 'C', 'A']);
  });

  it('adds no strength session when the profile lists no strength day', () => {
    const { plan: noStrength } = generate({
      profile: {
        longestRecentRunKm: 12,
        avgWeeklyKm4w: 20,
        runsPerWeek: 2,
        runDays: ['sat', 'sun'],
        strengthDays: [],
      },
    });

    for (const entry of noStrength.weeks) {
      expect(entry.sessions.some((session) => session.slot === 'strength')).toBe(false);
    }
    expect(planSchema.safeParse(noStrength).success).toBe(true);
  });
});

describe('AC-F04-8 — tests land in their resolved week on the quality day', () => {
  const { plan } = generate();

  it('places the fraction:0.55 half-marathon test in week 17', () => {
    const testSessions = week(plan, 17).sessions.filter(
      (session) => session.templateSessionId === null && session.slot !== 'strength',
    );
    expect(testSessions).toHaveLength(1);
    const test = testSessions[0];
    expect(test.slot).toBe('quality');
    expect(test.day).toBe(QUALITY_DAY);
    expect(test.kind).toBe('race');
    expect(test.title).toBe('Half marathon test');
    expect(test.plannedDistanceM).toBe(21_097);
    expect(test.strengthTemplate).toBeNull();
    expect(test.targets).toHaveLength(1);
    expect(test.targets[0].label).toBe('current_race');
    // The template quality session is dropped for that week.
    expect(week(plan, 17).sessions.filter((session) => session.slot === 'quality')).toHaveLength(1);
  });

  it('resolves an integer test week and clamps it to totalWeeks', () => {
    const template = mutatedTemplate((doc) => {
      doc.tests = [
        { week: 5, kind: 'time_trial', distance_m: 5_000, label: 'Integer week 5K' },
        { week: 100, kind: 'race', distance_m: 10_000, label: 'Clamped 10K' },
      ];
    });
    const { plan: placed } = generate({ template });

    const week5 = placed.weeks
      .find((entry) => entry.weekNo === 5)
      ?.sessions.filter(
        (session) => session.templateSessionId === null && session.slot !== 'strength',
      );
    expect(week5?.map((session) => session.title)).toEqual(['Integer week 5K']);

    const lastWeek = placed.weeks
      .at(-1)
      ?.sessions.filter(
        (session) => session.templateSessionId === null && session.slot !== 'strength',
      );
    expect(lastWeek?.map((session) => session.title)).toEqual(['Clamped 10K']);
    expect(planSchema.safeParse(placed).success).toBe(true);
  });

  it('resolves a :fraction test from totalWeeks (fraction:0.2 -> week 6 of 30)', () => {
    const template = mutatedTemplate((doc) => {
      doc.tests = [{ week: 'fraction:0.2', kind: 'race', distance_m: 21_097, label: 'Early test' }];
    });
    const { plan: fractional } = generate({ template });

    expect(roundHalfUp(0.2 * 30)).toBe(6);
    const qualityWeek6 = week(fractional, 6).sessions.filter(
      (session) => session.slot === 'quality',
    );
    expect(qualityWeek6.map((session) => session.title)).toEqual(['Early test']);
  });

  it('uses a goal target when the test distance equals the goal distance', () => {
    const template = mutatedTemplate((doc) => {
      doc.tests = [{ week: 10, kind: 'race', distance_m: 42_195, label: 'Goal-distance test' }];
    });
    const { plan: goalDistance } = generate({ template });

    const test = week(goalDistance, 10).sessions.find(
      (session) => session.templateSessionId === null && session.slot !== 'strength',
    );
    expect(test?.targets.map((target) => target.label)).toEqual(['goal']);
  });

  it('adds the week-1 5K time trial for a stale VDOT, replacing the quality session', () => {
    const week1 = week(plan, 1);
    const quality = week1.sessions.filter((session) => session.slot === 'quality');
    expect(quality).toHaveLength(1);
    expect(quality[0].kind).toBe('time_trial');
    expect(quality[0].title).toBe('5K time trial');
    expect(quality[0].plannedDistanceM).toBe(5_000);
    expect(quality[0].day).toBe(QUALITY_DAY);
    expect(quality[0].templateSessionId).toBeNull();
    expect(quality[0].targets).toHaveLength(1);
    expect(quality[0].targets[0].label).toBe('current_race');

    const codes = generate().warnings.map((warning) => warning.code);
    expect(codes).toContain('stale_fitness');
  });

  it('adds no time trial for a measured VDOT', () => {
    const { plan: measured, warnings } = generate({
      vdotInfo: { currentVdot: 29.72, confidence: 'measured' },
    });

    const week1Sessions = week(measured, 1).sessions;
    expect(week1Sessions.some((session) => session.kind === 'time_trial')).toBe(false);
    const quality = week1Sessions.filter((session) => session.slot === 'quality');
    expect(quality).toHaveLength(1);
    expect(quality[0].templateSessionId).not.toBeNull();
    expect(warnings.map((warning) => warning.code)).not.toContain('stale_fitness');
  });

  it('chooses a template session deterministically by cycling within the phase', () => {
    const { plan: measured } = generate({
      vdotInfo: { currentVdot: 29.72, confidence: 'measured' },
    });
    const baseQuality = measured.weeks
      .filter((entry) => entry.phase === 'base')
      .map((entry) => runSessions(entry).find((session) => session.slot === 'quality'));
    const ids = baseQuality.map((session) => session?.templateSessionId);

    // The base phase declares two quality sessions: index % 2 over the phase.
    expect(new Set(ids)).toEqual(new Set(['q-base-tempo', 'q-base-strides']));
    for (let index = 0; index < ids.length; index += 1) {
      const expected = index % 2 === 0 ? 'q-base-tempo' : 'q-base-strides';
      expect(ids[index], `base week index ${index}`).toBe(expected);
    }
  });

  it('caps a week at 14 sessions (schema bound) deterministically', () => {
    const template = mutatedTemplate((doc) => {
      doc.tests = Array.from({ length: 12 }, (_, index) => ({
        week: 7,
        kind: 'race',
        distance_m: 1_000 + index,
        label: `Test ${index}`,
      }));
    });
    const { plan: crowded } = generate({
      template,
      profile: {
        longestRecentRunKm: 12,
        avgWeeklyKm4w: 20,
        runsPerWeek: 2,
        runDays: ['sat', 'sun'],
        strengthDays: ['mon', 'tue', 'wed', 'thu', 'fri'],
      },
    });

    expect(week(crowded, 7).sessions.length).toBeLessThanOrEqual(14);
    expect(planSchema.safeParse(crowded).success).toBe(true);
    for (const entry of crowded.weeks) {
      expect(entry.sessions.length).toBeLessThanOrEqual(14);
      expect(entry.sessions.length).toBeGreaterThanOrEqual(1);
    }
  });

  it('keeps hostile template text inert in titles (security)', () => {
    const template = mutatedTemplate((doc) => {
      const sessions = doc.sessions as Array<Record<string, unknown>>;
      sessions[7].kind = 'long';
      sessions[0].kind = '<script>alert(1)</script>';
      sessions[0].id = 'q-hostile';
      (doc.tests as Array<Record<string, unknown>>)[0].label = '<script>alert(2)</script>';
    });
    const { plan: hostile } = generate({ template });

    const titles = hostile.weeks.flatMap((entry) => entry.sessions.map((session) => session.title));
    const scripted = titles.filter((title) => title.includes('<script>'));
    expect(scripted.length).toBeGreaterThan(0);
    for (const title of scripted) {
      // Plain data: no HTML entity decoding, no execution, still a single string.
      expect(typeof title).toBe('string');
      expect(title.length).toBeLessThanOrEqual(200);
    }
    expect(planSchema.safeParse(hostile).success).toBe(true);
  });
});
