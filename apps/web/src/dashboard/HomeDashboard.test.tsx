import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { RULES } from '@coach/coach-engine';

import { loadPlanRows } from '../advice/context';
import { clearAppliedInSession } from '../advice/engine';
import { REVIEW_UI_EN } from '../reviews/translation';
import { UI_TRANSLATION_EN } from '../ui/translation';
import { formatFriendlyDate } from '../ui/formatters';
import { HomeDashboard } from './HomeDashboard';
import {
  TEST_TODAY,
  createSeededServices,
  makeActivity,
  makeAdjustment,
  makeAdvice,
  makeMatchedActivity,
  makePlan,
  makeRunReview,
  sid,
} from './fixtures';

const TEXT = UI_TRANSLATION_EN;

afterEach(() => {
  cleanup();
  clearAppliedInSession();
});

function cardOf(text: string): HTMLElement {
  const node = screen.getByText(text).closest('li');
  if (node === null) {
    throw new Error(`no card for ${text}`);
  }
  return node;
}

describe('HomeDashboard empty states (REQ-F03-6, AC-F03-6)', () => {
  it('renders every empty state when nothing is stored', async () => {
    const { services } = createSeededServices({
      profile: null,
      goal: null,
      plan: null,
      activities: [],
    });

    render(<HomeDashboard services={services} />);

    expect(await screen.findByText(TEXT.dashboard.noPlan)).toBeTruthy();
    expect(screen.getByText(TEXT.dashboard.lastActivityEmpty)).toBeTruthy();
    expect(screen.getByText(TEXT.dashboard.adviceEmptyOnboarding)).toBeTruthy();
    expect(screen.getByText(TEXT.dashboard.adjustmentsEmpty)).toBeTruthy();
    const restDayButtons = screen.getAllByRole('button');
    expect(restDayButtons).toHaveLength(7);
    expect(
      restDayButtons.every((button) => /rest day/i.test(button.getAttribute('aria-label') ?? '')),
    ).toBe(true);
  });

  it('shows "no session today" for a plan without a session on the local date', async () => {
    const { services } = createSeededServices({ plan: makePlan({ todaySession: false }) });

    render(<HomeDashboard services={services} />);

    expect(await screen.findByText(TEXT.dashboard.noSessionToday)).toBeTruthy();
    expect(screen.queryByText(TEXT.dashboard.noPlan)).toBeNull();
  });
});

describe('HomeDashboard Today section (REQ-F03-6 a, AC-F03-5)', () => {
  it("shows today's session with its kind, distance and every target pace", async () => {
    const { services } = createSeededServices();

    render(<HomeDashboard services={services} />);

    expect(await screen.findByText('Easy shakeout')).toBeTruthy();
    expect(screen.getByText(`Today is ${formatFriendlyDate(TEST_TODAY)}`)).toBeTruthy();
    expect(screen.getByText('Kind: easy')).toBeTruthy();
    expect(screen.getByText('Distance: 6 km')).toBeTruthy();
    expect(screen.getByText('easy: 6:00 /km')).toBeTruthy();
    expect(screen.getByText('marathon: 5:30 /km')).toBeTruthy();
    // Only today's session is shown in the day schedule, not the other sessions of the plan.
    expect(screen.queryByText('Kind: interval')).toBeNull();
  });
});

describe('HomeDashboard Last activity section (REQ-F03-6 b, AC-F03-5)', () => {
  it('shows the last activity with its date, distance, duration, average HR, RPE and link', async () => {
    const { services } = createSeededServices({ runReviews: [makeRunReview()] });

    render(<HomeDashboard services={services} />);

    expect(
      await screen.findByText(`Date: ${formatFriendlyDate('2026-12-02')}`),
    ).toBeTruthy();
    expect(screen.getByText('Distance: 25 km')).toBeTruthy();
    expect(screen.getByText('Duration: 2:30:00')).toBeTruthy();
    expect(screen.getByText('Average heart rate: 142 bpm')).toBeTruthy();
    expect(screen.getByText('RPE: 6')).toBeTruthy();

    const link = screen.getByRole('link', { name: TEXT.dashboard.activityLink });
    expect(link.getAttribute('href')).toBe(`/activity/${sid(200)}`);
    expect(link.className).toContain('min-h-11');
  });

  it('picks the newest activity and omits the RPE line when no review exists', async () => {
    const older = makeActivity({
      id: sid(201),
      localDate: '2026-11-20',
      startTime: '2026-11-20T23:00:00.000Z',
      distanceM: 10000,
    });
    const { services } = createSeededServices({ activities: [makeActivity(), older] });

    render(<HomeDashboard services={services} />);

    expect(
      await screen.findByText(`Date: ${formatFriendlyDate('2026-12-02')}`),
    ).toBeTruthy();
    expect(screen.queryByText(/^RPE:/)).toBeNull();
    expect(
      screen.getByRole('link', { name: TEXT.dashboard.activityLink }).getAttribute('href'),
    ).toBe(`/activity/${sid(200)}`);
  });
});

describe('HomeDashboard advice cards (REQ-F03-6 c, AC-F03-6)', () => {
  it('shows the most recent five advice records with severity word, message and why', async () => {
    const advice = [1, 2, 3, 4, 5, 6, 7].map((index) =>
      makeAdvice({
        id: sid(410 + index),
        ruleId: 'R01',
        severity: 'warn',
        message: `Advice message ${index}`,
        date: `2026-12-0${index}`,
      }),
    );
    const { services } = createSeededServices({ advice, activities: [makeMatchedActivity()] });

    render(<HomeDashboard services={services} />);

    expect(await screen.findByText('Advice message 7')).toBeTruthy();
    expect(screen.getByText('Advice message 3')).toBeTruthy();
    expect(screen.queryByText('Advice message 2')).toBeNull();
    expect(screen.queryByText('Advice message 1')).toBeNull();

    const cards = screen.getAllByText('Warning');
    expect(cards).toHaveLength(5);
    expect(screen.queryAllByText('ℹ')).toHaveLength(0);

    const why = RULES.find((rule) => rule.id === 'R01')?.why ?? '';
    expect(screen.getAllByText(`Why: ${why}`).length).toBeGreaterThanOrEqual(5);
  });

  it('explains that advice appears after sessions and reviews when the engine is ready but empty', async () => {
    const { services } = createSeededServices({ activities: [makeMatchedActivity()] });

    render(<HomeDashboard services={services} />);

    expect(await screen.findByText(TEXT.dashboard.adviceEmpty)).toBeTruthy();
  });

  it('renders markup in an advice message as literal text (AC-F03-9 XSS)', async () => {
    const { services } = createSeededServices({
      activities: [],
      advice: [
        makeAdvice({ id: sid(430), message: '<script>alert(1)</script><img src=x onerror=1>' }),
      ],
    });

    const { container } = render(<HomeDashboard services={services} />);

    expect(await screen.findByText('<script>alert(1)</script><img src=x onerror=1>')).toBeTruthy();
    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('img')).toBeNull();
  });
});

describe('HomeDashboard proposed adjustments (REQ-F03-4..6, AC-F03-6)', () => {
  it('lists proposed adjustments with type, summary, reason, diff rows and Accept/Reject', async () => {
    const { services } = createSeededServices();

    render(<HomeDashboard services={services} />);

    expect(await screen.findByText('Reduce the planned volume by 10%')).toBeTruthy();
    const reduceCard = cardOf('Reduce the planned volume by 10%');

    expect(within(reduceCard).getByText('Reduce volume')).toBeTruthy();
    expect(within(reduceCard).getByText('Proposed')).toBeTruthy();
    expect(within(reduceCard).getByText('Rule R01')).toBeTruthy();
    expect(
      within(reduceCard).getByText(/Volume is above 10% of the recent four-week average/),
    ).toBeTruthy();
    expect(within(reduceCard).getByText(TEXT.engine.diffHeading)).toBeTruthy();
    expect(within(reduceCard).getByText('Week 6')).toBeTruthy();
    expect(within(reduceCard).getByText('Planned km: 20 km → 18 km')).toBeTruthy();
    expect(within(reduceCard).getByText('Distance: 12 km → 10.8 km')).toBeTruthy();
    expect(within(reduceCard).getByRole('button', { name: 'Accept' })).toBeTruthy();
    expect(within(reduceCard).getByRole('button', { name: 'Reject' })).toBeTruthy();

    // The second proposal of the same engine run (R02 repeat_week) is listed too.
    expect(screen.getByText('Repeat week 6')).toBeTruthy();
  });

  it('accepts an adjustment: new plan version, accepted status, appliedAt, then Undo restores', async () => {
    const { services } = createSeededServices();

    render(<HomeDashboard services={services} />);
    await screen.findByText('Reduce the planned volume by 10%');
    const reduceCard = cardOf('Reduce the planned volume by 10%');

    fireEvent.click(within(reduceCard).getByRole('button', { name: 'Accept' }));

    await waitFor(() => {
      expect(within(reduceCard).getByRole('button', { name: 'Undo' })).toBeTruthy();
    });
    expect(within(reduceCard).getByText('Accepted')).toBeTruthy();
    expect(within(reduceCard).getByText(TEXT.engine.acceptedNotice)).toBeTruthy();

    const plans = await loadPlanRows(services);
    expect(plans.map((plan) => plan.version)).toStrictEqual([2, 1]);

    fireEvent.click(within(reduceCard).getByRole('button', { name: 'Undo' }));

    await waitFor(() => {
      expect(within(reduceCard).getByText(TEXT.engine.undoneNotice)).toBeTruthy();
    });
    const restored = await loadPlanRows(services);
    expect(restored.map((plan) => plan.version)).toStrictEqual([3, 2, 1]);
    expect(restored[0]?.weeks).toStrictEqual(plans[1]?.weeks);
    // The restored diff shows the change from the applied plan back to the restored one.
    expect(within(reduceCard).getByText('Planned km: 18 km → 20 km')).toBeTruthy();
    await waitFor(() => {
      expect(within(reduceCard).getByText('Proposed')).toBeTruthy();
    });
    expect(within(reduceCard).queryByRole('button', { name: 'Undo' })).toBeNull();
  });

  it('rejects an adjustment without writing a plan version', async () => {
    const { services, fake } = createSeededServices();

    render(<HomeDashboard services={services} />);
    await screen.findByText('Reduce the planned volume by 10%');
    const card = cardOf('Reduce the planned volume by 10%');
    const planWrites = fake.writes.filter((entry) => entry.collection === 'plans').length;

    fireEvent.click(within(card).getByRole('button', { name: 'Reject' }));

    await waitFor(() => {
      expect(within(card).getByText(TEXT.engine.rejectedNotice)).toBeTruthy();
    });
    expect(fake.writes.filter((entry) => entry.collection === 'plans').length).toBe(planWrites);
    expect((await loadPlanRows(services)).map((plan) => plan.version)).toStrictEqual([1]);
  });

  it('disables Accept with a text reason and shows every violation code when blocked (AC-F03-10)', async () => {
    const { services } = createSeededServices({
      activities: [],
      adjustments: [
        makeAdjustment('reduce_volume', {
          id: sid(540),
          status: 'accepted',
          appliedAt: TEST_TODAY + 'T05:00:00.000Z',
        }),
        makeAdjustment('adjust_pace', {
          id: sid(541),
          ruleId: 'R05',
          params: { slowBySecondsPerKm: 10 },
          reason: 'Quality runs are slower than the target.',
        }),
      ],
    });

    render(<HomeDashboard services={services} />);

    await screen.findByText('Slow the target paces by 10 s/km');
    const card = cardOf('Slow the target paces by 10 s/km');
    const accept = within(card).getByRole('button', { name: 'Accept' }) as HTMLButtonElement;

    expect(accept.disabled).toBe(true);
    expect(within(card).getByText(TEXT.engine.acceptBlocked)).toBeTruthy();
    expect(within(card).getByText('weekly_limit')).toBeTruthy();
    const describedBy = accept.getAttribute('aria-describedby') ?? '';
    expect(card.querySelector(`#${describedBy}`)?.textContent).toBe(TEXT.engine.acceptBlocked);
  });

  it('shows the week/session diff rows and never colour-only status (AC-F03-9)', async () => {
    const { services } = createSeededServices();

    render(<HomeDashboard services={services} />);

    await screen.findByText('Reduce the planned volume by 10%');
    const card = cardOf('Reduce the planned volume by 10%');

    // Every row is plain text with the arrow; no inline colour or style is used for meaning.
    expect(card.getAttribute('style')).toBeNull();
    expect(within(card).getByText('Distance: 8 km → 7.2 km')).toBeTruthy();
  });
});

describe('HomeDashboard inline completion (Phase 13 Task 6)', () => {
  it('opens the completion sheet from Complete, saves the activity and quick review, then reloads', async () => {
    const { services, fake } = createSeededServices({ activities: [] });
    render(<HomeDashboard services={services} />);

    fireEvent.click(
      await screen.findByRole('button', { name: UI_TRANSLATION_EN.dashboard.completeAction }),
    );
    const dialog = await screen.findByRole('dialog', {
      name: REVIEW_UI_EN.completeSession.heading,
    });
    const rpeGroup = within(dialog).getByRole('group', {
      name: REVIEW_UI_EN.runReview.rpeLegend,
    });
    fireEvent.click(within(rpeGroup).getByRole('button', { name: '7' }));
    const feltGroup = within(dialog).getByRole('group', {
      name: REVIEW_UI_EN.runReview.feltStrengthLegend,
    });
    fireEvent.click(within(feltGroup).getByRole('button', { name: '4' }));
    fireEvent.click(
      within(dialog).getByRole('button', { name: REVIEW_UI_EN.completeSession.save }),
    );

    await waitFor(() => {
      expect(fake.writes.filter((entry) => entry.collection === 'activities')).toHaveLength(1);
      expect(fake.writes.filter((entry) => entry.collection === 'runReviews')).toHaveLength(1);
    });
    await waitFor(() => {
      expect(
        screen.queryByRole('dialog', { name: REVIEW_UI_EN.completeSession.heading }),
      ).toBeNull();
    });
    expect(
      await screen.findByRole('button', { name: UI_TRANSLATION_EN.dashboard.updateAction }),
    ).toBeTruthy();
  });
});

describe('HomeDashboard update and undo completion (Phase 13 Task 7)', () => {
  it('updates a completed session from Update and undoes it back to Complete', async () => {
    const linked = makeActivity({
      id: sid(930),
      localDate: TEST_TODAY,
      startTime: '2026-12-06T05:00:00.000Z',
      distanceM: 6000,
      movingTimeS: 2160,
      avgHr: 142,
      rpe: 7,
      plannedSessionId: sid(111),
    });
    const review = makeRunReview({
      id: sid(931),
      plannedSessionId: sid(111),
      activityId: sid(930),
      sessionDate: TEST_TODAY,
      feltStrength: 4,
      rpe: 7,
    });
    const { services, fake } = createSeededServices({
      activities: [linked],
      runReviews: [review],
    });
    render(<HomeDashboard services={services} />);

    fireEvent.click(
      await screen.findByRole('button', { name: UI_TRANSLATION_EN.dashboard.updateAction }),
    );
    const dialog = await screen.findByRole('dialog', {
      name: REVIEW_UI_EN.completeSession.editHeading,
    });
    fireEvent.change(within(dialog).getByLabelText(REVIEW_UI_EN.completeSession.distanceLabel), {
      target: { value: '7' },
    });
    fireEvent.click(
      within(dialog).getByRole('button', { name: REVIEW_UI_EN.completeSession.save }),
    );

    await waitFor(() => {
      const stored = fake.rows.get('activities')?.find((row) => row['id'] === sid(930));
      expect(stored?.['distanceM']).toBe(7000);
    });
    expect(fake.rows.get('activities')).toHaveLength(1);
    await waitFor(() => {
      expect(
        screen.queryByRole('dialog', { name: REVIEW_UI_EN.completeSession.editHeading }),
      ).toBeNull();
    });

    fireEvent.click(
      await screen.findByRole('button', { name: UI_TRANSLATION_EN.dashboard.updateAction }),
    );
    const editDialog = await screen.findByRole('dialog', {
      name: REVIEW_UI_EN.completeSession.editHeading,
    });
    fireEvent.click(
      within(editDialog).getByRole('button', { name: REVIEW_UI_EN.completeSession.undo }),
    );

    await waitFor(() => {
      const stored = fake.rows.get('activities')?.find((row) => row['id'] === sid(930));
      expect(stored?.['deletedAt']).not.toBeNull();
    });
    expect(
      await screen.findByRole('button', { name: UI_TRANSLATION_EN.dashboard.completeAction }),
    ).toBeTruthy();
  });
});

describe('HomeDashboard day-first schedule and plan update (Phase 16)', () => {
  it('defaults to today and switches the schedule when another day is selected', async () => {
    const { services } = createSeededServices();

    render(<HomeDashboard services={services} />);

    expect(await screen.findByText('Easy shakeout')).toBeTruthy();
    expect(screen.getByText(TEXT.dashboard.weekStripHeading)).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /planned sessions: 1/ })).toHaveLength(2);

    fireEvent.click(screen.getByRole('button', { name: 'Tue 01, rest day' }));

    expect(await screen.findByText(TEXT.dashboard.restDayBody)).toBeTruthy();
    expect(screen.getByText(TEXT.dashboard.restDayHeading)).toBeTruthy();
    expect(screen.queryByText('Easy shakeout')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Sat 05, planned sessions: 1' }));

    expect(await screen.findByRole('heading', { level: 3, name: 'Intervals' })).toBeTruthy();
    expect(screen.queryByText('Easy shakeout')).toBeNull();
  });

  it('offers an Update plan CTA linking to /plan/update', async () => {
    const { services } = createSeededServices();

    render(<HomeDashboard services={services} />);

    const link = await screen.findByRole('link', { name: TEXT.nav.updatePlanLabel });
    expect(link.getAttribute('href')).toBe('/plan/update');
    expect(link.className).toContain('min-h-11');
    expect(screen.getByText(TEXT.dashboard.updatePlanHeading)).toBeTruthy();
  });

  it('adds tooltip buttons for target paces, RPE and heart rate', async () => {
    const { services } = createSeededServices({ runReviews: [makeRunReview()] });

    render(<HomeDashboard services={services} />);

    await screen.findByText('Easy shakeout');
    expect(screen.getByRole('button', { name: 'What is Easy pace?' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'What is Marathon pace?' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'What is RPE?' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'What is Heart rate?' })).toBeTruthy();
  });
});

describe('HomeDashboard engine failure and live refresh (REQ-F03-2, REQ-F03-3)', () => {
  it('reruns the engine when an activity write is observed through adapter.onChange', async () => {
    const { services, fake } = createSeededServices({
      activities: [makeMatchedActivity()],
      advice: [],
    });

    render(<HomeDashboard services={services} />);
    expect(await screen.findByText(TEXT.dashboard.adviceEmpty)).toBeTruthy();

    // An unrelated collection change does not reload the screen; an activity write does.
    fake.seed('advice', makeAdvice({ id: sid(440), message: 'New advice after the run' }));
    fake.emit({ collection: 'plans', id: sid(3), type: 'write' });
    expect(screen.queryByText('New advice after the run')).toBeNull();

    fake.emit({ collection: 'activities', id: sid(200), type: 'write' });
    expect(await screen.findByText('New advice after the run')).toBeTruthy();
  });

  it('shows the error line with Retry when the adapter cannot be read', async () => {
    const { services } = createSeededServices({ failReads: new Error('storage down') });

    render(<HomeDashboard services={services} />);

    expect(await screen.findByText(TEXT.states.error)).toBeTruthy();
    expect(screen.getByRole('button', { name: TEXT.states.retry })).toBeTruthy();
  });
});
