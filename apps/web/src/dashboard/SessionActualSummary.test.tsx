import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import type { Plan } from '@coach/shared';

import { formatUiText, UI_TRANSLATION_EN } from '../ui/translation';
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

function rowText(actualDuration: string, actualPace: string, plannedPace: string, delta: string) {
  return formatUiText(TEXT.actualSummaryLine, {
    title: 'Easy shakeout',
    actualDuration,
    actualPace,
    plannedPace,
    delta,
  });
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
    expect(
      screen.getByText(
        rowText('30:00', '5:00', '6:00', formatUiText(TEXT.deltaFaster, { seconds: '60' })),
      ),
    ).toBeTruthy();
  });

  it('shows a slower completed session against its planned target', () => {
    render(
      <SessionActualSummary
        plan={makePlan()}
        activities={[linkedActivity(2520)]}
        todayLocalDate={TEST_TODAY}
      />,
    );

    expect(
      screen.getByText(
        rowText('42:00', '7:00', '6:00', formatUiText(TEXT.deltaSlower, { seconds: '60' })),
      ),
    ).toBeTruthy();
  });

  it('shows an on-target session when the actual pace matches the planned target', () => {
    render(
      <SessionActualSummary
        plan={makePlan()}
        activities={[linkedActivity(2160)]}
        todayLocalDate={TEST_TODAY}
      />,
    );

    expect(screen.getByText(rowText('36:00', '6:00', '6:00', TEXT.deltaOnTarget))).toBeTruthy();
  });

  it('hides itself when there are no completed sessions, no plan, or no planned pace', () => {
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
    rerender(
      <SessionActualSummary
        plan={noPace}
        activities={[linkedActivity(1800)]}
        todayLocalDate={TEST_TODAY}
      />,
    );
    expect(container.innerHTML).toBe('');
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
    expect(container.querySelector('li')?.className).toContain('bg-[var(--card)]');
  });
});
