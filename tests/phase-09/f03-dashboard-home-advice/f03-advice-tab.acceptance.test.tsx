/**
 * F03 — the Advice tab: every stored advice record with its plain-English `why`,
 * the registry lookup, the adjustments section with Accept / Reject / Undo and the
 * diff, and the loading / error / empty states (AC-F03-7, AC-F03-9, AC-F03-10;
 * REQ-F03-7, REQ-F03-9; Review §7 Phase 7E).
 *
 * The `why` texts, the diff values and the violation codes all come from the
 * package oracles (`RULES`, `applyAdjustment`, `validateAdjustment`), so a
 * re-implemented rule message or a missing registry lookup fails.
 */
/** @vitest-environment jsdom */
import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { RULES } from '@coach/coach-engine';
import { adjustmentSchema, planSchema, type Adjustment, type Plan } from '@coach/shared';

import {
  createMemoryAdapter,
  daysBefore,
  makeActivityRecord,
  makeAdviceRecord,
  makeGoalRecord,
  makeProfileRecord,
  makeProposedAdjustment,
  makeTestServices,
  mutableWeekNo,
  nowOn,
  oracleApply,
  oracleEvaluate,
  oracleValidate,
  ownerPlan,
  pickToday,
  readStored,
  sid,
  type MemoryAdapterDouble,
  type TestServices,
} from './f03-fixtures';
import {
  alertsIn,
  buttonNearText,
  buttonsMatching,
  click,
  h1s,
  mainText,
  numberPattern,
  renderAppAt,
  stubFetch,
  waitForCondition,
  waitForMainText,
  type FetchDouble,
} from './f03-dom';

let fetchDouble: FetchDouble | null = null;

function installFetch(): FetchDouble {
  fetchDouble ??= stubFetch();
  return fetchDouble;
}

function whyOf(ruleId: string): string {
  const rule = RULES.find((candidate) => candidate.id === ruleId);
  if (rule === undefined) {
    throw new Error(`QA fixture problem: ${ruleId} is not a rule in the registry`);
  }
  return rule.why;
}

function containsValue(text: string, value: string): boolean {
  const numeric = Number(value);

  if (value !== '' && Number.isFinite(numeric)) {
    return numberPattern(numeric).test(text);
  }

  return text.includes(value);
}

afterEach(() => {
  cleanup();
  fetchDouble?.restore();
  fetchDouble = null;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

interface AdviceCase {
  readonly adapter: MemoryAdapterDouble;
  readonly plan: Plan;
  readonly today: string;
  readonly now: string;
  readonly services: TestServices;
}

function seedAdviceTab(): AdviceCase {
  const plan = ownerPlan();
  const today = pickToday(plan).date;
  const now = nowOn(today);
  const adapter = createMemoryAdapter();
  adapter.seed('profile', makeGoalRecord());
  adapter.seed('profile', makeProfileRecord({}));
  adapter.seed('plans', plan);

  return { adapter, plan, today, now, services: makeTestServices(adapter.adapter, now) };
}

describe('AC-F03-7 — the advice list', () => {
  it('lists advice newest first with severity, message, rule id, the registry why and the linked session title', async () => {
    installFetch();
    const { adapter, plan, today, services } = seedAdviceTab();
    const session = plan.weeks.flatMap((week) => week.sessions).find((item) => item.date === today);
    expect(session, 'QA fixture problem: today has no planned session').toBeDefined();
    const activity = makeActivityRecord(0, daysBefore(today, 1));
    adapter.seed('activities', activity);

    const newest = makeAdviceRecord(0, {
      ruleId: 'R14',
      severity: 'info',
      date: daysBefore(today, 1),
      message: 'QA advice newest line',
      createdAt: `${daysBefore(today, 1)}T12:00:00.000Z`,
      updatedAt: `${daysBefore(today, 1)}T12:00:00.000Z`,
    });
    const middle = makeAdviceRecord(1, {
      ruleId: 'R09',
      severity: 'warn',
      date: daysBefore(today, 2),
      message: 'QA advice middle line',
      plannedSessionId: session?.id ?? null,
      activityId: activity.id,
      createdAt: `${daysBefore(today, 2)}T12:00:00.000Z`,
      updatedAt: `${daysBefore(today, 2)}T12:00:00.000Z`,
    });
    const oldest = makeAdviceRecord(2, {
      ruleId: 'R11',
      severity: 'alert',
      date: daysBefore(today, 3),
      message: 'QA advice oldest line',
      createdAt: `${daysBefore(today, 3)}T12:00:00.000Z`,
      updatedAt: `${daysBefore(today, 3)}T12:00:00.000Z`,
    });
    for (const advice of [newest, middle, oldest]) {
      adapter.seed('advice', advice);
    }

    renderAppAt('/advice', services);
    await waitForMainText(newest.message, 'the newest advice line did not appear');

    const text = mainText();
    expect(h1s()).toHaveLength(1);

    for (const advice of [newest, middle, oldest]) {
      expect(text).toContain(advice.message);
      expect(text, `rule id ${advice.ruleId}`).toContain(advice.ruleId ?? '');
      expect(text, `the registry why of ${advice.ruleId}`).toContain(whyOf(advice.ruleId ?? ''));
    }

    expect(text).toMatch(/\b(?:info|warn|alert)/i);
    expect(text, 'the linked session title').toContain(session?.title ?? '');
    expect(text.indexOf(newest.message)).toBeLessThan(text.indexOf(middle.message));
    expect(text.indexOf(middle.message)).toBeLessThan(text.indexOf(oldest.message));
  });

  it('renders the message without crashing when the rule id is not in the registry', async () => {
    installFetch();
    const { adapter, services } = seedAdviceTab();
    expect(RULES.some((rule) => rule.id === 'R99')).toBe(false);
    const orphan = makeAdviceRecord(0, {
      ruleId: 'R99',
      message: 'QA advice from an unknown rule',
    });
    adapter.seed('advice', orphan);

    renderAppAt('/advice', services);
    await waitForMainText(orphan.message, 'the unknown-rule advice did not appear');

    const text = mainText();
    expect(text).toContain(orphan.message);
    expect(text).not.toContain('undefined');
    expect(text).not.toMatch(/\[object Object\]/);
    expect(h1s()).toHaveLength(1);
  });

  it('still lists advice older than the 12-week context window, after the newer lines', async () => {
    installFetch();
    const { adapter, today, services } = seedAdviceTab();
    const recent = makeAdviceRecord(0, {
      ruleId: 'R14',
      date: daysBefore(today, 2),
      message: 'QA advice recent line',
      createdAt: `${daysBefore(today, 2)}T12:00:00.000Z`,
      updatedAt: `${daysBefore(today, 2)}T12:00:00.000Z`,
    });
    const old = makeAdviceRecord(1, {
      ruleId: 'R09',
      date: daysBefore(today, 210),
      message: 'QA advice from twenty weeks ago',
      createdAt: `${daysBefore(today, 210)}T12:00:00.000Z`,
      updatedAt: `${daysBefore(today, 210)}T12:00:00.000Z`,
    });
    adapter.seed('advice', recent);
    adapter.seed('advice', old);

    renderAppAt('/advice', services);
    await waitForMainText(old.message, 'the old advice line did not appear');

    const text = mainText();
    expect(text).toContain(recent.message);
    expect(text.indexOf(recent.message)).toBeLessThan(text.indexOf(old.message));
  });
});

describe('AC-F03-7 — the adjustments section', () => {
  it('offers Accept/Reject and Undo with the diff, and Undo restores the previous plan', async () => {
    installFetch();
    const plan = ownerPlan();
    const today = pickToday(plan).date;
    const now = nowOn(today);
    const weekNo = mutableWeekNo(plan, today);
    const adapter = createMemoryAdapter();
    adapter.seed('profile', makeGoalRecord());
    adapter.seed('profile', makeProfileRecord({}));
    adapter.seed('plans', plan);

    const reasonAccepted = 'QA reason: ease the next week by 10 percent';
    const reasonProposed = 'QA reason: a smaller cut for the same week';
    const acceptedProposal = makeProposedAdjustment(weekNo, { reason: reasonAccepted });
    const oracle = oracleApply(readStored(adapter), now, acceptedProposal, []);
    const acceptedPlan = planSchema.parse({
      ...oracle.plan,
      id: sid(21),
      version: plan.version + 1,
      createdAt: now,
      updatedAt: now,
    });
    adapter.seed('plans', acceptedPlan);
    const accepted: Adjustment = adjustmentSchema.parse({
      ...acceptedProposal,
      status: 'accepted',
      appliedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    adapter.seed('adjustments', accepted);
    adapter.seed(
      'adjustments',
      makeProposedAdjustment(weekNo, {
        id: sid(84),
        params: { pct: 5 },
        reason: reasonProposed,
      }),
    );

    const services = makeTestServices(adapter.adapter, now);
    renderAppAt('/advice', services);
    await waitForMainText(reasonAccepted, 'the accepted adjustment did not appear');

    const text = mainText();
    expect(text).toContain(reasonProposed);
    expect(buttonsMatching(/accept/i).length, 'Accept for the proposed adjustment').toBeGreaterThan(
      0,
    );
    expect(buttonsMatching(/reject/i).length, 'Reject for the proposed adjustment').toBeGreaterThan(
      0,
    );
    expect(buttonsMatching(/undo/i).length, 'Undo for the accepted adjustment').toBeGreaterThan(0);

    const tokens = [
      ...oracle.diff.weeks.flatMap((week) => [
        String(week.beforePlannedKm),
        String(week.afterPlannedKm),
      ]),
    ];
    expect(tokens.length).toBeGreaterThan(0);
    for (const token of tokens) {
      expect(containsValue(text, token), `the diff value ${token} is missing`).toBe(true);
    }

    click(buttonNearText(reasonAccepted, /undo/i));

    await waitForCondition(
      () => (adapter.rows('plans') as Plan[]).length === 3,
      'Undo did not write the restored plan version',
    );

    const plans = adapter.rows('plans') as Plan[];
    const restored = [...plans].sort((left, right) => right.version - left.version)[0];
    expect(JSON.stringify(restored?.weeks)).toBe(JSON.stringify(plan.weeks));

    const undone = adjustmentSchema.parse(
      (adapter.rows('adjustments') as Record<string, unknown>[]).find(
        (row) => row.id === accepted.id,
      ),
    );
    expect(undone.status).toBe('proposed');
    expect(undone.appliedAt).toBeNull();
    expect(adapter.deletes).toHaveLength(0);
  });

  it('disables Accept with a text reason when validateAdjustment rejects the adjustment', async () => {
    installFetch();
    const { adapter, plan, today, services } = seedAdviceTab();
    const weekNo = mutableWeekNo(plan, today);
    const adjustment = makeProposedAdjustment(weekNo, {
      params: { pct: 999 },
      reason: 'QA reason: an out-of-range volume cut',
    });
    adapter.seed('adjustments', adjustment);
    const validation = oracleValidate(readStored(adapter), nowOn(today), adjustment, []);
    expect(validation.ok, 'QA fixture problem: the invalid adjustment validated').toBe(false);

    renderAppAt('/advice', services);
    await waitForMainText(adjustment.reason, 'the invalid adjustment did not appear');

    const accepts = buttonsMatching(/accept/i);
    expect(accepts.length).toBeGreaterThan(0);
    expect(accepts.some((button) => button.disabled)).toBe(true);

    const text = mainText();
    expect(
      validation.violations.some(
        (violation) => text.includes(violation.code) || text.includes(violation.message),
      ),
      'the violation text must be on screen',
    ).toBe(true);
    expect(adapter.rows('plans')).toHaveLength(1);
  });
});

describe('AC-F03-7 / AC-F03-9 — empty, loading and error states', () => {
  it('explains the empty state when there is nothing to advise about', async () => {
    installFetch();
    const plan = ownerPlan();
    const today = pickToday(plan).date;
    const adapter = createMemoryAdapter();
    adapter.seed('profile', makeGoalRecord());
    adapter.seed(
      'profile',
      makeProfileRecord({
        results: [
          {
            distance_m: 21_097.5,
            time_s: 8_542,
            date: daysBefore(today, 10),
            allOut: true,
          },
        ],
      }),
    );
    adapter.seed('plans', plan);
    const oracle = oracleEvaluate(adapter, nowOn(today));
    expect(
      oracle.advice.length,
      'QA fixture problem: the quiet fixture still makes the engine speak',
    ).toBe(0);

    renderAppAt('/advice', makeTestServices(adapter.adapter, nowOn(today)));
    await waitForCondition(
      () => mainText().length > 0 && !/loading/i.test(mainText()),
      'the advice screen never settled',
    );

    const text = mainText();
    expect(h1s()).toHaveLength(1);
    expect(text).toMatch(/advice/i);
    expect(text).toMatch(/sessions?|reviews?/i);
    expect(adapter.rows('advice')).toHaveLength(0);
    expect(adapter.rows('adjustments')).toHaveLength(0);
  });

  it('shows a loading line, then an error line with Retry that recovers', async () => {
    installFetch();
    const { adapter, services } = seedAdviceTab();
    const advice = makeAdviceRecord(0, { message: 'QA advice after retry' });
    adapter.seed('advice', advice);
    adapter.setLoadGate(new Promise<void>(() => undefined));

    renderAppAt('/advice', services);
    await waitForCondition(
      () => /loading/i.test(mainText()),
      'the loading line did not appear while the read is pending',
    );
    cleanup();

    adapter.setLoadGate(Promise.resolve(), true);
    renderAppAt('/advice', services);
    await waitForCondition(
      () => buttonsMatching(/retry/i).length > 0,
      'the error line with a Retry button did not appear',
    );
    expect(alertsIn().length).toBeGreaterThan(0);
    expect(mainText()).not.toContain('storage offline');

    adapter.setLoadGate(null);
    click(buttonsMatching(/retry/i)[0] as HTMLButtonElement);
    await waitForCondition(
      () => mainText().includes(advice.message),
      'Retry did not reload the advice list',
    );
  });
});
