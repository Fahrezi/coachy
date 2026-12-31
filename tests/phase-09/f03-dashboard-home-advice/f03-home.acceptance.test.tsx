/**
 * F03 — Home: today's session, the last activity, advice cards, proposed adjustments
 * with Accept / Reject / Undo and a diff, and the preserved Phase 7 Home behaviour
 * (AC-F03-5, AC-F03-6, AC-F03-9, AC-F03-10, AC-F03-11; REQ-F03-3, REQ-F03-6,
 * REQ-F03-10; DR-110 D).
 *
 * Everything expected on screen is derived from the fixture plan and the engine
 * oracles — session titles, distances, target paces (`formatPace`), durations
 * (`formatDuration`), advice messages, `RULES[].why`, adjustment reasons and the
 * `applyAdjustment` diff — so the suite never pins copy the card does not fix.
 */
/** @vitest-environment jsdom */
import { cleanup, render, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { RULES } from '@coach/coach-engine';
import {
  adjustmentSchema,
  formatDuration,
  formatPace,
  planSchema,
  type Adjustment,
  type Advice,
  type Plan,
  type PlannedSession,
} from '@coach/shared';

import HomePage from '../../../apps/web/src/routes/HomePage';
import type { ReviewServices } from '../../../apps/web/src/reviews/services';
import { createReviewStore } from '../../../apps/web/src/reviews/store';

import {
  createMemoryAdapter,
  daysBefore,
  makeActivityRecord,
  makeAdviceRecord,
  makeGoalRecord,
  makeProfileRecord,
  makeProposedAdjustment,
  makeRunReviewRecord,
  makeStrengthAdjustment,
  makeTestServices,
  mutableWeekNo,
  nowOn,
  oracleApply,
  oracleEvaluate,
  oracleValidate,
  ownerPlan,
  pickEmptyDay,
  pickToday,
  readStored,
  sessionsOn,
  type MemoryAdapterDouble,
  type TestServices,
} from './f03-fixtures';
import {
  alertsIn,
  buttonNearText,
  buttonsMatching,
  click,
  h1s,
  linkHrefs,
  mainText,
  numberPattern,
  renderAppAt,
  stubFetch,
  waitForCondition,
  waitForMainText,
  type FetchDouble,
} from './f03-dom';

const NO_SESSION_TODAY = /no session today|no session planned today|no sessions today/i;
const NO_PLAN_YET = /no plan yet|no plan saved|no plan is saved/i;

let fetchDouble: FetchDouble | null = null;

function installFetch(options: { healthFails?: boolean } = {}): FetchDouble {
  fetchDouble ??= stubFetch(options);
  return fetchDouble;
}

interface HomeCase {
  readonly adapter: MemoryAdapterDouble;
  readonly plan: Plan;
  readonly today: string;
  readonly now: string;
  readonly services: TestServices;
  readonly sessions: readonly PlannedSession[];
}

function seedHome(): HomeCase {
  const plan = ownerPlan();
  const picked = pickToday(plan);
  const today = picked.date;
  const now = nowOn(today);
  const adapter = createMemoryAdapter();
  adapter.seed('profile', makeGoalRecord());
  adapter.seed('profile', makeProfileRecord({}));
  adapter.seed('plans', plan);

  return {
    adapter,
    plan,
    today,
    now,
    services: makeTestServices(adapter.adapter, now),
    sessions: picked.sessions,
  };
}

/** Every target label as a tolerant matcher (`easy_slow` -> `easy\W*slow`). */
function labelPattern(label: string): RegExp | null {
  if (!/^[a-z_]+$/i.test(label)) {
    return null;
  }

  return new RegExp(label.split('_').join('\\W*'), 'i');
}

function containsValue(text: string, value: string): boolean {
  const numeric = Number(value);

  if (value !== '' && Number.isFinite(numeric)) {
    return numberPattern(numeric).test(text);
  }

  return text.includes(value);
}

function diffTokens(diff: {
  weeks: { beforePlannedKm: number; afterPlannedKm: number }[];
  sessions: { before: unknown; after: unknown }[];
}): string[] {
  const weekTokens = diff.weeks.flatMap((week) => [
    String(week.beforePlannedKm),
    String(week.afterPlannedKm),
  ]);

  if (weekTokens.length > 0) {
    return weekTokens;
  }

  return diff.sessions
    .flatMap((session) => [session.before, session.after])
    .filter((value) => typeof value === 'number' || typeof value === 'string')
    .map((value) => String(value))
    .filter((value) => value.length > 0);
}

afterEach(() => {
  cleanup();
  fetchDouble?.restore();
  fetchDouble = null;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('AC-F03-5 — today’s session and the empty lines', () => {
  it('shows today’s session with title, kind, distance and every target pace with its label', async () => {
    installFetch();
    const { services, sessions } = seedHome();
    const todaySessions = sessions;
    expect(todaySessions.length).toBeGreaterThan(0);

    const firstPace = todaySessions
      .flatMap((session) => session.targets)
      .find((target) => target.paceSecPerKm !== null);
    expect(firstPace, 'QA fixture problem: today has no target pace').toBeDefined();
    const paceText = formatPace(firstPace?.paceSecPerKm ?? 0);

    renderAppAt('/', services);
    await waitForMainText(paceText, 'today’s target pace did not appear');

    expect(h1s()).toHaveLength(1);
    const text = mainText();

    for (const session of todaySessions) {
      expect(text, `today’s session title ${session.title}`).toContain(session.title);
      const kindForms = [session.kind, session.kind.replace(/[_-]/g, ' ')].map((form) =>
        form.toLowerCase(),
      );
      expect(
        kindForms.some((form) => text.toLowerCase().includes(form)),
        `today’s session kind ${session.kind}`,
      ).toBe(true);

      if (session.plannedDistanceM > 0) {
        const km = session.plannedDistanceM / 1000;
        expect(
          new RegExp(`${String(km).replace('.', '\\.')}(?:\\.0+)?\\s*km`, 'i').test(text),
          `today’s session distance ${km} km`,
        ).toBe(true);
      }

      for (const target of session.targets) {
        if (target.paceSecPerKm === null) {
          continue;
        }

        expect(text, `target pace ${target.label}`).toContain(formatPace(target.paceSecPerKm));

        const pattern = labelPattern(target.label);
        if (pattern !== null) {
          expect(pattern.test(text), `target label ${target.label}`).toBe(true);
        }
      }
    }

    expect(text).not.toMatch(NO_SESSION_TODAY);
  });

  it('shows the honest “no session today” and “no plan yet” empty lines', async () => {
    installFetch();
    const plan = ownerPlan();
    const emptyDay = pickEmptyDay(plan);
    const noSessionAdapter = createMemoryAdapter();
    noSessionAdapter.seed('profile', makeGoalRecord());
    noSessionAdapter.seed('profile', makeProfileRecord({}));
    noSessionAdapter.seed('plans', plan);
    const noSessionServices = makeTestServices(noSessionAdapter.adapter, nowOn(emptyDay));
    expect(sessionsOn(plan, emptyDay)).toHaveLength(0);

    renderAppAt('/', noSessionServices);
    await waitForMainText(NO_SESSION_TODAY, 'the “no session today” line did not appear');
    expect(h1s()).toHaveLength(1);
    cleanup();

    const noPlanAdapter = createMemoryAdapter();
    noPlanAdapter.seed('profile', makeGoalRecord());
    noPlanAdapter.seed('profile', makeProfileRecord({}));
    const noPlanServices = makeTestServices(noPlanAdapter.adapter, nowOn(emptyDay));

    renderAppAt('/', noPlanServices);
    await waitForMainText(NO_PLAN_YET, 'the “no plan yet” line did not appear');
    expect(noPlanAdapter.rows('advice')).toHaveLength(0);
    expect(noPlanAdapter.rows('adjustments')).toHaveLength(0);
  });

  it('writes nothing and does not crash when no record exists at all', async () => {
    installFetch();
    const adapter = createMemoryAdapter();
    const services = makeTestServices(adapter.adapter, nowOn('2026-12-05'));

    renderAppAt('/', services);
    await waitForCondition(
      () => (mainText().length > 0 ? !/loading/i.test(mainText()) : false),
      'the empty Home screen never settled',
    );

    expect(h1s()).toHaveLength(1);
    expect(mainText()).toMatch(/onboarding|no plan yet/i);
    expect(adapter.writes).toHaveLength(0);
    expect(adapter.rows('advice')).toHaveLength(0);
    expect(adapter.rows('adjustments')).toHaveLength(0);
  });
});

describe('AC-F03-5 — the last activity card', () => {
  it('shows date, distance, duration, average HR, the RPE of a review and a link to the activity', async () => {
    installFetch();
    const plan = ownerPlan();
    const today = pickToday(plan).date;
    const adapter = createMemoryAdapter();
    adapter.seed('profile', makeGoalRecord());
    adapter.seed('profile', makeProfileRecord({}));
    adapter.seed('plans', plan);
    const activityDate = daysBefore(today, 1);
    const activity = makeActivityRecord(0, activityDate, {
      distanceM: 20_000,
      movingTimeS: 7_200,
      avgHr: 145,
    });
    adapter.seed('activities', activity);
    adapter.seed(
      'runReviews',
      makeRunReviewRecord(0, activityDate, { activityId: activity.id, rpe: 6 }),
    );

    renderAppAt('/', makeTestServices(adapter.adapter, nowOn(today)));
    await waitForCondition(
      () => linkHrefs().includes(`/activity/${activity.id}`),
      'the last-activity link did not appear',
    );

    const text = mainText();
    expect(text).toContain('20');
    expect(text).toContain(formatDuration(7_200));
    expect(text).toContain('145');
    expect(text).toMatch(/rpe|effort/i);
    expect(text).toMatch(/(?:rpe|effort)[^0-9]{0,14}6(?![0-9])/i);
    expect(
      linkHrefs().filter((href) => href === `/activity/${activity.id}`).length,
      'the last-activity link',
    ).toBeGreaterThanOrEqual(1);
  });

  it('shows no RPE when the activity has no review yet', async () => {
    installFetch();
    const plan = ownerPlan();
    const today = pickToday(plan).date;
    const adapter = createMemoryAdapter();
    adapter.seed('profile', makeGoalRecord());
    adapter.seed('profile', makeProfileRecord({}));
    adapter.seed('plans', plan);
    const activity = makeActivityRecord(0, daysBefore(today, 1), { rpe: null });
    adapter.seed('activities', activity);

    renderAppAt('/', makeTestServices(adapter.adapter, nowOn(today)));
    await waitForCondition(
      () => linkHrefs().includes(`/activity/${activity.id}`),
      'the last-activity link did not appear',
    );

    expect(mainText()).not.toMatch(/(?:rpe|effort)\D{0,10}[1-9]/i);
    expect(adapter.rows('runReviews')).toHaveLength(0);
    expect(adapter.rows('strengthReviews')).toHaveLength(0);
  });
});

describe('AC-F03-6 — advice cards and proposed adjustments', () => {
  it('shows at most the five newest advice records with a severity word, the message and the registry why', async () => {
    installFetch();
    const { adapter, services, today } = seedHome();
    const ruleIds = ['R14', 'R09', 'R11', 'R04', 'R07', 'R12'];
    const seeded: Advice[] = ruleIds.map((ruleId, index) => {
      const date = daysBefore(today, index + 1);
      return makeAdviceRecord(index, {
        ruleId,
        date,
        severity: index % 3 === 0 ? 'info' : index % 3 === 1 ? 'warn' : 'alert',
        message: `QA home advice ${index + 1}`,
        createdAt: `${date}T12:00:00.000Z`,
        updatedAt: `${date}T12:00:00.000Z`,
      });
    });
    for (const advice of seeded) {
      adapter.seed('advice', advice);
    }

    const oracle = oracleEvaluate(adapter, nowOn(today));
    const merged = [
      ...seeded.map((advice) => ({ message: advice.message, date: advice.date })),
      ...oracle.advice.map((advice) => ({ message: advice.message, date: advice.date })),
    ].sort((left, right) =>
      left.date === right.date
        ? left.message.localeCompare(right.message)
        : right.date.localeCompare(left.date),
    );
    const shown = merged.slice(0, 5);
    const hidden = merged.slice(5);
    expect(shown.length).toBe(5);
    expect(hidden.length).toBeGreaterThan(0);

    renderAppAt('/', services);
    await waitForMainText(shown[0]?.message ?? '', 'the newest advice card did not appear');

    const text = mainText();
    for (const advice of shown) {
      expect(text, `advice card ${advice.message}`).toContain(advice.message);
    }
    for (const advice of hidden) {
      expect(text, `advice card beyond the five newest: ${advice.message}`).not.toContain(
        advice.message,
      );
    }
    expect(text).toMatch(/\b(?:info|warn|alert)/i);

    const shownRuleIds = seeded
      .filter((advice) => shown.some((entry) => entry.message === advice.message))
      .map((advice) => advice.ruleId)
      .filter((ruleId): ruleId is string => ruleId !== null);
    expect(shownRuleIds.length).toBeGreaterThan(0);
    for (const ruleId of shownRuleIds) {
      const rule = RULES.find((candidate) => candidate.id === ruleId);
      expect(rule, `QA fixture problem: ${ruleId} is not in RULES`).toBeDefined();
      expect(text, `the why of ${ruleId}`).toContain(rule?.why ?? '');
    }
  });

  it('shows a proposed adjustment with its reason and diff, applies it on Accept and restores it on Undo', async () => {
    installFetch();
    const { adapter, plan, today, services } = seedHome();
    const weekNo = mutableWeekNo(plan, today);
    const adjustment = makeProposedAdjustment(weekNo, {
      reason: 'QA reason: ease the next week by 10 percent',
    });
    adapter.seed('adjustments', adjustment);
    const records = readStored(adapter);
    const validation = oracleValidate(records, nowOn(today), adjustment, []);
    expect(validation.ok, JSON.stringify(validation.violations)).toBe(true);
    const oracle = oracleApply(records, nowOn(today), adjustment, []);
    const tokens = diffTokens(oracle.diff);
    expect(tokens.length).toBeGreaterThan(0);

    renderAppAt('/', services);
    await waitForMainText(adjustment.reason, 'the proposed adjustment did not appear');

    const before = mainText();
    expect(before).toContain(adjustment.reason);
    for (const token of tokens) {
      expect(containsValue(before, token), `the diff value ${token} is missing`).toBe(true);
    }
    expect(buttonsMatching(/accept/i).length).toBeGreaterThan(0);
    expect(buttonsMatching(/reject/i).length).toBeGreaterThan(0);

    click(buttonNearText(adjustment.reason, /accept/i));
    await waitForCondition(
      () => (adapter.rows('plans') as Plan[]).length === 2,
      'Accept did not write a new plan version',
    );

    const plans = adapter.rows('plans') as Plan[];
    const accepted = plans.find((row) => row.id !== plan.id);
    expect(accepted).toBeDefined();
    expect(planSchema.parse(accepted).version).toBe(plan.version + 1);
    const acceptedRecord = adjustmentSchema.parse(
      (adapter.rows('adjustments') as Record<string, unknown>[]).find(
        (row) => row.id === adjustment.id,
      ),
    );
    expect(acceptedRecord.status).toBe('accepted');
    expect(acceptedRecord.appliedAt).toBe(services.now());

    await waitForCondition(
      () => buttonsMatching(/undo/i).length > 0,
      'Undo was not offered after Accept',
    );
    click(buttonNearText(adjustment.reason, /undo/i));

    await waitForCondition(
      () => (adapter.rows('plans') as Plan[]).length === 3,
      'Undo did not write the restored plan version',
    );
    const restored = [...(adapter.rows('plans') as Plan[])].sort(
      (left, right) => right.version - left.version,
    )[0];
    expect(JSON.stringify(restored?.weeks)).toBe(JSON.stringify(plan.weeks));
    const undone = adjustmentSchema.parse(
      (adapter.rows('adjustments') as Record<string, unknown>[]).find(
        (row) => row.id === adjustment.id,
      ),
    );
    expect(undone.status).toBe('proposed');
    expect(undone.appliedAt).toBeNull();
  });

  it('shows the “no plan change” note and the params for a weights/sets-only adjustment', async () => {
    installFetch();
    const { adapter, plan, today, services } = seedHome();
    const strength = plan.weeks
      .flatMap((week) => week.sessions)
      .find((session) => session.slot === 'strength' && session.date > today);
    expect(strength, 'QA fixture problem: no mutable strength session').toBeDefined();
    if (strength === undefined) {
      return;
    }

    const adjustment: Adjustment = makeStrengthAdjustment(strength.weekNo, strength.id, {
      reason: 'QA reason: hold the squat load',
    });
    adapter.seed('adjustments', adjustment);
    const validation = oracleValidate(readStored(adapter), nowOn(today), adjustment, []);
    expect(validation.ok, JSON.stringify(validation.violations)).toBe(true);
    const oracle = oracleApply(readStored(adapter), nowOn(today), adjustment, []);
    expect(oracle.diff.weeks).toHaveLength(0);
    expect(oracle.diff.sessions).toHaveLength(0);

    renderAppAt('/', services);
    await waitForMainText(adjustment.reason, 'the strength adjustment did not appear');

    const text = mainText();
    expect(text).toMatch(/no plan change/i);
    expect(text).toContain('squat');
    expect(text).toContain('50');
    expect(text).toContain(adjustment.reason);
  });

  it('disables Accept with a text reason when validateAdjustment rejects the adjustment', async () => {
    installFetch();
    const { adapter, plan, today, services } = seedHome();
    const weekNo = mutableWeekNo(plan, today);
    const adjustment = makeProposedAdjustment(weekNo, {
      params: { pct: 999 },
      reason: 'QA reason: an out-of-range volume cut',
    });
    adapter.seed('adjustments', adjustment);
    const validation = oracleValidate(readStored(adapter), nowOn(today), adjustment, []);
    expect(validation.ok, 'QA fixture problem: the invalid adjustment validated').toBe(false);

    renderAppAt('/', services);
    await waitForMainText(adjustment.reason, 'the invalid adjustment did not appear');

    const accepts = buttonsMatching(/accept/i);
    expect(accepts.length, 'the Accept control must still be present').toBeGreaterThan(0);
    expect(
      accepts.some((button) => button.disabled),
      'Accept must be disabled when validateAdjustment rejects',
    ).toBe(true);

    const text = mainText();
    const shownViolation = validation.violations.some(
      (violation) => text.includes(violation.code) || text.includes(violation.message),
    );
    expect(shownViolation, 'the violation text must be on screen').toBe(true);
    expect(adapter.rows('plans')).toHaveLength(1);
  });
});

describe('AC-F03-11 — existing Home behaviour is preserved', () => {
  it('keeps one h1 on Home and shows the health probe on Settings', async () => {
    installFetch();
    const { services } = seedHome();

    renderAppAt('/', services);
    await waitForMainText('Today', 'Home did not load');

    expect(h1s()).toHaveLength(1);
    expect(h1s()[0]?.textContent ?? '').toMatch(/welcome back/i);
    expect(mainText()).not.toMatch(/API: ok/);
    cleanup();

    renderAppAt('/settings', services);
    await waitForMainText(/API: ok/, 'the health probe did not appear on Settings');
    expect(mainText()).toMatch(/API: ok/);
  });

  it('still renders the Phase 7 pending-review card with the link of today’s session', async () => {
    installFetch();
    const { adapter, services, sessions } = seedHome();
    const todaySession = sessions[0];
    expect(todaySession, 'QA fixture problem: today has no session').toBeDefined();
    const reviewServices: ReviewServices = {
      store: createReviewStore(adapter.adapter),
      now: services.now,
      timeZone: services.timeZone,
    };

    // The F01 mount pattern: the review seam is injected over the same stored rows.
    const view = render(
      <MemoryRouter initialEntries={['/']}>
        <HomePage services={reviewServices} />
      </MemoryRouter>,
    );

    await waitFor(() => {
      const hrefs = Array.from(view.container.querySelectorAll('a')).map((anchor) =>
        anchor.getAttribute('href'),
      );

      if (!hrefs.includes(`/reviews?review=${todaySession?.id ?? ''}`)) {
        throw new Error(
          `the pending-review link for today’s session is missing; links: ${hrefs.join(', ')}`,
        );
      }
    });
    expect(view.container.querySelectorAll('script')).toHaveLength(0);
  });
});

describe('REQ-F03-3 — the engine runs on load and after an observed activity write', () => {
  it('runs once on load and writes new advice when an activity write is observed', async () => {
    installFetch();
    const { adapter, today, services } = seedHome();
    const before = oracleEvaluate(adapter, nowOn(today));
    expect(
      before.advice.map((advice) => advice.ruleId),
      'QA fixture problem: R09 already fires before the long run',
    ).not.toContain('R09');

    renderAppAt('/', services);
    await waitForCondition(
      () => adapter.rows('advice').length === before.advice.length,
      'the engine did not persist the advice of the screen load',
    );

    const activity = makeActivityRecord(0, today, { distanceM: 20_000, movingTimeS: 7_200 });
    adapter.seed('activities', activity);
    adapter.emitChange('activities', activity.id);

    const after = oracleEvaluate(adapter, nowOn(today));
    const longRunAdvice = after.advice.find((advice) => advice.ruleId === 'R09');
    expect(longRunAdvice, 'QA fixture problem: R09 does not fire after the long run').toBeDefined();

    await waitForCondition(
      () => (adapter.rows('advice') as Advice[]).some((row) => row.ruleId === 'R09'),
      'no R09 advice was written after the observed activity write',
    );

    const storedMessages = (adapter.rows('advice') as Advice[]).map((row) => row.message);
    for (const advice of after.advice) {
      expect(storedMessages, `missing advice ${advice.ruleId}`).toContain(advice.message);
    }

    await waitForMainText(longRunAdvice?.message ?? '', 'the new advice card did not appear');
    expect(adapter.rows('plans')).toHaveLength(1);
  });
});

describe('AC-F03-9 — Home loading and error states', () => {
  it('shows a loading line, then an error line with Retry that recovers', async () => {
    installFetch();
    const { adapter, services, sessions } = seedHome();
    adapter.setLoadGate(new Promise<void>(() => undefined));

    renderAppAt('/', services);
    await waitForCondition(
      () => /loading/i.test(mainText()),
      'the loading line did not appear while the read is pending',
    );
    cleanup();

    adapter.setLoadGate(Promise.resolve(), true);
    renderAppAt('/', services);
    await waitForCondition(
      () => buttonsMatching(/retry/i).length > 0,
      'the error line with a Retry button did not appear',
    );
    expect(alertsIn().length).toBeGreaterThan(0);
    expect(mainText()).not.toContain('storage offline');
    expect(h1s()).toHaveLength(1);

    adapter.setLoadGate(null);
    click(buttonsMatching(/retry/i)[0] as HTMLButtonElement);
    await waitFor(() => {
      if (!mainText().includes(sessions[0]?.title ?? '\u0000')) {
        throw new Error('Retry did not reload the Home data');
      }
    });
  });
});
