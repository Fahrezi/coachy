/**
 * Phase 04 F06 QA acceptance — future-week re-pricing and the label grammar
 * (AC-F06-4, AC-F06-7; REQ-F06-5, REQ-F06-6, REQ-F06-7).
 *
 * Written from the feature card before reading
 * `packages/planner/src/{diff,rebaseline}.ts`: in a future week each run session's
 * targets re-resolve from `newVdot` using each target's **own label** — the pace
 * token including its optional `±N s` offset (`easy_slow`, `threshold+5s`,
 * `marathon-10s`, …) — the six VDOT-derived tokens from `trainingPaces(newVdot)`
 * plus the offset; `goal` and `current_race` stay untouched; distances, `kind`,
 * `title`, `date`, `day`, `slot`, `templateSessionId`, `phase`, `startDate`,
 * `plannedKm` and `isRecovery` do not move; a future week with no target change is
 * reported unchanged; an unparseable label in a future week is a `RangeError`
 * naming the label (fail closed, and `<script>` payloads are data only).
 *
 * Deterministic: fixed fixtures from the shipped template, no clock, no network.
 */
import { describe, expect, it } from 'vitest';

import { diffPlans } from '../../../packages/planner/src/diff';
import { parsePaceToken } from '../../../packages/planner/src/pace-token';
import { rebaselinePlan } from '../../../packages/planner/src/rebaseline';
import type { Plan, PlannedTarget } from '../../../packages/shared/src/domain/plan';

import {
  IMPROVED_VDOT,
  builtinTemplate,
  copy,
  expectedChangedWeekNos,
  expectedPaceFor,
  futurePaceViolations,
  futureWeeks,
  json,
  nonPaceViolations,
  ownerPlan,
  readText,
  runSessions,
  runSessionsOf,
  weekOf,
} from './helpers';

/** `now` inside the plan, so both frozen and future weeks exist. */
function midNow(plan: Plan): string {
  return plan.weeks[14].startDate;
}

/** The first run session of a future week. */
function firstFutureRunSession(plan: Plan, weekNo: number) {
  const session = runSessions(weekOf(plan, weekNo))[0];
  if (session === undefined)
    throw new Error(`QA fixture problem: week ${weekNo} has no run session`);
  return session;
}

describe('AC-F06-4 — future weeks move; everything but the paces stays', () => {
  it('re-resolves every VDOT target of every future week from newVdot = 32', () => {
    const plan = ownerPlan();
    const now = midNow(plan);

    const { newPlan } = rebaselinePlan(plan, IMPROVED_VDOT, now);

    expect(futurePaceViolations(plan, newPlan, IMPROVED_VDOT, now)).toEqual([]);
    expect(nonPaceViolations(plan, newPlan)).toEqual([]);
  });

  it('re-resolves the offset labels with their own offset (threshold+5s, marathon-10s)', () => {
    const plan = ownerPlan();
    const now = midNow(plan);
    const week = futureWeeks(plan, now)[0];
    const session = firstFutureRunSession(plan, week.weekNo);
    const targets: PlannedTarget[] = [
      { label: 'threshold+5s', paceSecPerKm: 1 },
      { label: 'marathon-10s', paceSecPerKm: 1 },
      { label: 'easy_slow-30s', paceSecPerKm: 1 },
      { label: 'rep', paceSecPerKm: 1 },
    ];
    session.targets = targets;
    const edited = copy(plan);

    const { newPlan } = rebaselinePlan(edited, IMPROVED_VDOT, now);
    const resolved = runSessions(weekOf(newPlan, week.weekNo))[0].targets;

    const expected = [
      expectedPaceFor('threshold+5s', IMPROVED_VDOT),
      expectedPaceFor('marathon-10s', IMPROVED_VDOT),
      expectedPaceFor('easy_slow-30s', IMPROVED_VDOT),
      expectedPaceFor('rep', IMPROVED_VDOT),
    ];
    expect(resolved.map((target) => target.paceSecPerKm)).toEqual(expected);
    expect(resolved.map((target) => target.label)).toEqual(targets.map((target) => target.label));
    // The offsets are really applied: `threshold+5s` is 5 s slower than `threshold`.
    expect(resolved[0].paceSecPerKm).toBe(
      (expectedPaceFor('threshold', IMPROVED_VDOT) as number) + 5,
    );
    expect(resolved[1].paceSecPerKm).toBe(
      (expectedPaceFor('marathon', IMPROVED_VDOT) as number) - 10,
    );
  });

  it('leaves goal and current_race targets untouched in a future week', () => {
    const plan = ownerPlan();
    const now = midNow(plan);
    const week = futureWeeks(plan, now)[1];
    const session = firstFutureRunSession(plan, week.weekNo);
    session.targets = [
      { label: 'goal', paceSecPerKm: 343 },
      { label: 'current_race', paceSecPerKm: 300 },
      { label: 'easy_fast', paceSecPerKm: 1 },
    ];
    const edited = copy(plan);

    const { newPlan } = rebaselinePlan(edited, IMPROVED_VDOT, now);
    const resolved = runSessions(weekOf(newPlan, week.weekNo))[0].targets;

    expect(resolved[0]).toEqual({ label: 'goal', paceSecPerKm: 343 });
    expect(resolved[1]).toEqual({ label: 'current_race', paceSecPerKm: 300 });
    expect(resolved[2].paceSecPerKm).toBe(expectedPaceFor('easy_fast', IMPROVED_VDOT));
  });

  it('reports a future week with no target change as unchanged', () => {
    const plan = ownerPlan();
    const now = midNow(plan);
    const untouchedWeek = futureWeeks(plan, now)[2];
    for (const session of runSessions(weekOf(plan, untouchedWeek.weekNo))) {
      session.targets = [{ label: 'goal', paceSecPerKm: 343 }];
    }

    const { newPlan, diff } = rebaselinePlan(plan, IMPROVED_VDOT, now);

    expect(json(weekOf(newPlan, untouchedWeek.weekNo))).toBe(
      json(weekOf(plan, untouchedWeek.weekNo)),
    );
    expect(diff.changedWeeks.map((entry) => entry.weekNo)).not.toContain(untouchedWeek.weekNo);
    expect(diff.changedWeeks.map((entry) => entry.weekNo)).toEqual(
      expectedChangedWeekNos(plan, IMPROVED_VDOT, now),
    );
  });

  it('keeps the strength sessions (no targets) byte-identical in future weeks', () => {
    const plan = ownerPlan();
    const now = midNow(plan);
    let checked = 0;

    const { newPlan } = rebaselinePlan(plan, IMPROVED_VDOT, now);

    for (const week of futureWeeks(plan, now)) {
      const before = week.sessions.filter((session) => session.slot === 'strength');
      const after = weekOf(newPlan, week.weekNo).sessions.filter(
        (session) => session.slot === 'strength',
      );
      expect(after).toEqual(before);
      checked += before.length;
    }
    expect(checked, 'the fixture must carry strength sessions in future weeks').toBeGreaterThan(0);
  });

  it('the fixed test sessions keep their distance, kind and title (only paces may move)', () => {
    // The stale-baseline week 1 carries a time trial with `templateSessionId null`;
    // a rebaseline never rescales a session — only `targets[].paceSecPerKm` moves,
    // and `nonPaceViolations` pins exactly that over the whole plan.
    const plan = ownerPlan();
    const fixed = plan.weeks
      .flatMap((week) => week.sessions)
      .filter((session) => session.templateSessionId === null);
    expect(fixed.length, 'the owner plan carries at least one fixed test session').toBeGreaterThan(
      0,
    );
    const snapshot = fixed.map((session) => ({
      id: session.id,
      plannedDistanceM: session.plannedDistanceM,
      kind: session.kind,
      title: session.title,
      date: session.date,
      labels: session.targets.map((target) => target.label),
    }));

    const { newPlan } = rebaselinePlan(plan, IMPROVED_VDOT, midNow(plan));

    const after = fixed.map((session) => {
      const updated = newPlan.weeks
        .flatMap((week) => week.sessions)
        .find((entry) => entry.id === session.id);
      if (updated === undefined) throw new Error(`session ${session.id} disappeared`);
      return {
        id: updated.id,
        plannedDistanceM: updated.plannedDistanceM,
        kind: updated.kind,
        title: updated.title,
        date: updated.date,
        labels: updated.targets.map((target) => target.label),
      };
    });
    expect(after).toEqual(snapshot);
    expect(nonPaceViolations(plan, newPlan)).toEqual([]);
  });
});

describe('AC-F06-7 — labels are self-describing pace tokens', () => {
  it('every PlannedTarget.label emitted by generatePlan parses via parsePaceToken', () => {
    const plan = ownerPlan();
    const labels = runSessionsOf(plan).flatMap(({ session }) =>
      session.targets.map((target) => target.label),
    );
    expect(labels.length).toBeGreaterThan(0);
    for (const label of labels) {
      expect(parsePaceToken(label), `label "${label}" must parse`).not.toBeNull();
      expect(label.length).toBeLessThanOrEqual(50);
    }
  });

  it('every emitted label is a source token of the template (token + optional offset)', () => {
    const plan = ownerPlan();
    const template = builtinTemplate();
    const templateTokens = new Set(
      template.sessions.flatMap((session) =>
        session.segments
          .map((segment) => segment.pace)
          .filter((pace): pace is string => pace !== undefined),
      ),
    );
    const families = new Set(
      [...templateTokens].map((token) => parsePaceToken(token)?.base ?? token),
    );

    for (const { session } of runSessionsOf(plan)) {
      if (session.templateSessionId === null) continue;
      for (const target of session.targets) {
        const token = parsePaceToken(target.label);
        expect(token).not.toBeNull();
        expect(families, `label "${target.label}" is not a template pace token`).toContain(
          token?.base,
        );
      }
    }
  });

  it('round-trips through rebaselinePlan: every future label resolves from newVdot', () => {
    const plan = ownerPlan();
    const now = midNow(plan);
    const { newPlan } = rebaselinePlan(plan, IMPROVED_VDOT, now);

    for (const week of futureWeeks(plan, now)) {
      const before = runSessions(week).flatMap((session) => session.targets);
      const after = runSessions(weekOf(newPlan, week.weekNo)).flatMap((session) => session.targets);
      expect(after).toHaveLength(before.length);
      for (const [index, target] of before.entries()) {
        const expected = expectedPaceFor(target.label, IMPROVED_VDOT);
        if (expected === null) {
          expect(after[index].paceSecPerKm).toBe(target.paceSecPerKm);
          continue;
        }
        expect(after[index].paceSecPerKm, `"${target.label}"`).toBe(expected);
      }
    }
  });

  it('a hand-edited plan with an unparseable label is a RangeError naming the label', () => {
    const plan = ownerPlan();
    const now = midNow(plan);
    const week = futureWeeks(plan, now)[0];
    firstFutureRunSession(plan, week.weekNo).targets = [
      { label: 'qa-bogus-label', paceSecPerKm: 300 },
    ];
    const edited = copy(plan);

    let error: unknown;
    try {
      rebaselinePlan(edited, IMPROVED_VDOT, now);
    } catch (caught) {
      error = caught;
    }

    expect(error).toBeInstanceOf(RangeError);
    expect((error as Error).message).toContain('qa-bogus-label');
    expect((error as Error).message).not.toBe('');
  });

  it('a future week whose label is the empty string is a RangeError', () => {
    const plan = ownerPlan();
    const now = midNow(plan);
    firstFutureRunSession(plan, futureWeeks(plan, now)[0].weekNo).targets = [
      { label: '', paceSecPerKm: 300 },
    ];

    expect(() => rebaselinePlan(copy(plan), IMPROVED_VDOT, now)).toThrow(RangeError);
  });

  it('a <script> payload as a label is data only: RangeError, no evaluation', () => {
    const plan = ownerPlan();
    const now = midNow(plan);
    const payload = '<script>alert(1)</script>';
    firstFutureRunSession(plan, futureWeeks(plan, now)[0].weekNo).targets = [
      { label: payload, paceSecPerKm: 300 },
    ];

    expect(parsePaceToken(payload)).toBeNull();
    let error: unknown;
    try {
      rebaselinePlan(copy(plan), IMPROVED_VDOT, now);
    } catch (caught) {
      error = caught;
    }
    expect(error).toBeInstanceOf(RangeError);
    expect((error as Error).message).toContain('script');
  });

  it('the delivered generator and this suite agree on the token grammar (source scan)', () => {
    // AC-F06-10's purity/grammar hook: the planner resolves a label only through
    // `parsePaceToken` (no second regex, no dynamic RegExp) in the two new modules.
    for (const file of ['diff.ts', 'rebaseline.ts']) {
      const source = readText(`${import.meta.dirname}/../../../packages/planner/src/${file}`);
      expect(source).not.toMatch(/new RegExp/);
      expect(source).not.toMatch(/\beval\s*\(/);
      expect(source).not.toMatch(/\bFunction\s*\(/);
    }
  });
});

describe('AC-F06-4 — the diff of the pair is self-consistent', () => {
  it('`diff` equals `diffPlans(plan, newPlan)` and lists only future weeks', () => {
    const plan = ownerPlan();
    const now = midNow(plan);

    const { newPlan, diff } = rebaselinePlan(plan, IMPROVED_VDOT, now);

    expect(json(diff)).toBe(json(diffPlans(plan, newPlan)));
    const futureWeekNos = new Set(futureWeeks(plan, now).map((week) => week.weekNo));
    for (const weekDiff of diff.changedWeeks) {
      expect(futureWeekNos, `week ${weekDiff.weekNo}`).toContain(weekDiff.weekNo);
      expect(weekDiff.change).toBe('changed');
      expect(weekDiff.changedFields).toEqual([]);
      for (const sessionDiff of weekDiff.sessions) {
        expect(sessionDiff.change).toBe('changed');
        expect([...sessionDiff.changedFields]).toEqual(['targets']);
      }
    }
  });
});
