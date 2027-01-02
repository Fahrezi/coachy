import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import type { Plan } from '@coach/shared';

import { formatUiText, UI_TRANSLATION_EN } from '../ui/translation';
import { buildExpectedTimes } from './expectedTimes';
import { TEST_TODAY, makeActivity, makePlan, sid } from './fixtures';
import { SessionActualSummary } from './SessionActualSummary';

const TEXT = UI_TRANSLATION_EN.dashboard;

afterEach(() => {
  cleanup();
});

function linkedActivity(movingTimeS: number) {
  return makeActivity({
    id: sid(950),
    localDate: TEST_TODAY,
    startTime: '2026-12-06T05:00:00.000Z',
    distanceM: 6000,
    movingTimeS,
    avgHr: null,
    maxHr: null,
    plannedSessionId: sid(111),
  });
}

function expectRow(
  actualDuration: string,
  actualPace: string,
  plannedPace: string,
  delta?: string,
) {
  expect(screen.getByText('Easy shakeout')).toBeTruthy();
  expect(
    screen.getByText(formatUiText(TEXT.actualSummaryDurationLine, { duration: actualDuration })),
  ).toBeTruthy();
  expect(
    screen.getByText(formatUiText(TEXT.actualSummaryPaceLine, { actualPace, plannedPace })),
  ).toBeTruthy();
  if (delta !== undefined) {
    expect(screen.getByText(delta)).toBeTruthy();
  }
}

describe('SessionActualSummary', () => {
  it('shows a faster completed session against its planned target', () => {
    render(
      <SessionActualSummary
        plan={makePlan()}
        activities={[linkedActivity(1800)]}
        todayLocalDate={TEST_TODAY}
      />,
    );

    expect(screen.getByRole('heading', { level: 2, name: TEXT.actualSummaryHeading })).toBeTruthy();
    expectRow('30:00', '5:00', '6:00', formatUiText(TEXT.deltaFaster, { seconds: '60' }));
  });

  it('shows a slower completed session against its planned target', () => {
    render(
      <SessionActualSummary
        plan={makePlan()}
        activities={[linkedActivity(2520)]}
        todayLocalDate={TEST_TODAY}
      />,
    );

    expectRow('42:00', '7:00', '6:00', formatUiText(TEXT.deltaSlower, { seconds: '60' }));
  });

  it('shows an on-target session when the actual pace matches the planned target', () => {
    render(
      <SessionActualSummary
        plan={makePlan()}
        activities={[linkedActivity(2160)]}
        todayLocalDate={TEST_TODAY}
      />,
    );

    expectRow('36:00', '6:00', '6:00', TEXT.deltaOnTarget);
  });

  it('hides itself when there is no plan or no completed session', () => {
    const { container, rerender } = render(
      <SessionActualSummary plan={makePlan()} activities={[]} todayLocalDate={TEST_TODAY} />,
    );
    expect(container.innerHTML).toBe('');

    rerender(
      <SessionActualSummary
        plan={null}
        activities={[linkedActivity(1800)]}
        todayLocalDate={TEST_TODAY}
      />,
    );
    expect(container.innerHTML).toBe('');
  });

  it('shows a completed session without a planned pace target instead of hiding it', () => {
    const base = makePlan();
    const noPace: Plan = {
      ...base,
      weeks: base.weeks.map((week) => ({
        ...week,
        sessions: week.sessions.map((session) =>
          session.id === sid(111)
            ? { ...session, targets: [{ label: 'easy', paceSecPerKm: null }] }
            : session,
        ),
      })),
    };
    render(
      <SessionActualSummary
        plan={noPace}
        activities={[linkedActivity(1800)]}
        todayLocalDate={TEST_TODAY}
      />,
    );

    expect(screen.getByRole('heading', { level: 2, name: TEXT.actualSummaryHeading })).toBeTruthy();
    expect(screen.getByText('Easy shakeout')).toBeTruthy();
    expect(
      screen.getByText(formatUiText(TEXT.actualSummaryDurationLine, { duration: '30:00' })),
    ).toBeTruthy();
    expect(
      screen.getByText(formatUiText(TEXT.actualSummaryPaceNoTargetLine, { actualPace: '5:00' })),
    ).toBeTruthy();
  });

  it('shows the actual and planned distance line', () => {
    render(
      <SessionActualSummary
        plan={makePlan()}
        activities={[linkedActivity(1800)]}
        todayLocalDate={TEST_TODAY}
      />,
    );

    expect(
      screen.getByText(
        formatUiText(TEXT.actualSummaryDistanceLine, { actual: '6 km', planned: '6 km' }),
      ),
    ).toBeTruthy();
  });

  it('uses the same completed-session definition as the expected-times actual average', () => {
    const plan = makePlan();
    const activities = [linkedActivity(1800)];
    render(
      <SessionActualSummary plan={plan} activities={activities} todayLocalDate={TEST_TODAY} />,
    );

    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    const view = buildExpectedTimes({
      profile: null,
      goal: null,
      plan,
      activities,
      runReviews: [],
      strengthReviews: [],
      today: TEST_TODAY,
    });
    expect(view.actualAvg?.sessionCount).toBe(screen.getAllByRole('listitem').length);
  });

  it('keeps the layout fluid at 375 px and uses glass surfaces', () => {
    const { container } = render(
      <SessionActualSummary
        plan={makePlan()}
        activities={[linkedActivity(1800)]}
        todayLocalDate={TEST_TODAY}
      />,
    );

    expect(container.innerHTML).not.toMatch(/\b(?:min-|max-)?w-\[\d+px\]/);
    const card = container.querySelector('[data-slot="card"]');
    expect(card?.className).toContain('bg-[var(--card)]');
  });
});
