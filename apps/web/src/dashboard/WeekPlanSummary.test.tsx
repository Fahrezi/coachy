import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import type { StorageAdapter } from '@coach/storage';

import { AppServicesProvider, type AppServices } from '../app/services';
import { formatUiText, UI_TRANSLATION_EN } from '../ui/translation';
import { TEST_NOW, TEST_TODAY, TEST_TIME_ZONE, makeActivity, makePlan, sid } from './fixtures';
import { WeekPlanSummary } from './WeekPlanSummary';

const TEXT = UI_TRANSLATION_EN.dashboard;

afterEach(() => {
  cleanup();
});

function servicesWithUnits(units: 'metric' | 'imperial'): AppServices {
  return {
    adapter: {} as unknown as StorageAdapter,
    now: () => TEST_NOW,
    timeZone: TEST_TIME_ZONE,
    units,
  };
}

function linkedTodayActivity() {
  return makeActivity({
    id: sid(960),
    localDate: TEST_TODAY,
    startTime: '2026-12-06T05:00:00.000Z',
    distanceM: 6000,
    movingTimeS: 1800,
    plannedSessionId: sid(111),
  });
}

describe('WeekPlanSummary', () => {
  it('renders the current week plan vs done sessions and distance', () => {
    render(
      <WeekPlanSummary
        plan={makePlan()}
        activities={[linkedTodayActivity()]}
        todayLocalDate={TEST_TODAY}
      />,
    );

    expect(screen.getByRole('heading', { level: 2, name: TEXT.weekSummaryHeading })).toBeTruthy();
    expect(
      screen.getByText(
        formatUiText(TEXT.weekSummaryRange, {
          start: 'Mon, 30 Nov 2026',
          end: 'Sun, 6 Dec 2026',
        }),
      ),
    ).toBeTruthy();
    expect(
      screen.getByText(
        formatUiText(TEXT.weekSummarySessions, { done: '1', partial: '0', planned: '2' }),
      ),
    ).toBeTruthy();
    expect(
      screen.getByText(
        formatUiText(TEXT.weekSummaryDistance, { actual: '6 km', planned: '20 km' }),
      ),
    ).toBeTruthy();
    expect(screen.queryByText(TEXT.weekSummaryEmpty)).toBeNull();
  });

  it('shows the honest empty line when nothing is recorded yet this week', () => {
    render(<WeekPlanSummary plan={makePlan()} activities={[]} todayLocalDate={TEST_TODAY} />);

    expect(
      screen.getByText(
        formatUiText(TEXT.weekSummarySessions, { done: '0', partial: '0', planned: '2' }),
      ),
    ).toBeTruthy();
    expect(
      screen.getByText(
        formatUiText(TEXT.weekSummaryDistance, { actual: '0 km', planned: '20 km' }),
      ),
    ).toBeTruthy();
    expect(screen.getByText(TEXT.weekSummaryEmpty)).toBeTruthy();
  });

  it('uses imperial units when the services carry them', () => {
    render(
      <AppServicesProvider services={servicesWithUnits('imperial')}>
        <WeekPlanSummary
          plan={makePlan()}
          activities={[linkedTodayActivity()]}
          todayLocalDate={TEST_TODAY}
        />
      </AppServicesProvider>,
    );

    expect(
      screen.getByText(
        formatUiText(TEXT.weekSummaryDistance, { actual: '3.7 mi', planned: '12.4 mi' }),
      ),
    ).toBeTruthy();
  });

  it('renders nothing without a plan or without a week containing today', () => {
    const { container, rerender } = render(
      <WeekPlanSummary plan={null} activities={[]} todayLocalDate={TEST_TODAY} />,
    );
    expect(container.innerHTML).toBe('');

    rerender(<WeekPlanSummary plan={makePlan()} activities={[]} todayLocalDate="2030-01-01" />);
    expect(container.innerHTML).toBe('');
  });
});
