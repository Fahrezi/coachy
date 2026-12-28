import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import type { PlanActual, RaceOutlook, RaceTimeEstimate } from '@coach/fitness';
import { formatDuration } from '@coach/shared';

import { ExpectedTimesCard } from './ExpectedTimesCard';
import { UI_TRANSLATION_EN } from '../ui/translation';

const TEXT = UI_TRANSLATION_EN.dashboard.expectedTimes;

const ESTIMATE: RaceTimeEstimate = {
  vdotEstimate: 42.3,
  confidence: 'medium',
  reasons: ['faster_sessions', 'limited_history'],
  times: [
    { distanceM: 5000, timeS: 1460 },
    { distanceM: 10000, timeS: 3060 },
    { distanceM: 21097.5, timeS: 6900 },
    { distanceM: 42195, timeS: 14400 },
  ],
};

const ACTUAL_AVG: PlanActual = {
  sessionCount: 4,
  plannedDistanceM: 24000,
  actualDistanceM: 24000,
  distanceDeltaM: 0,
  avgDistanceDeltaM: 0,
  actualDurationS: 8640,
  actualAvgPaceSecPerKm: 360,
  plannedAvgPaceSecPerKm: 360,
  paceDeltaSecPerKm: 0,
  status: 'on_target',
};

const OUTLOOK: RaceOutlook = {
  baseline: {
    vdot: 42.3,
    confidence: 'measured',
    result: { distance_m: 5000, time_s: 1200, date: '2026-12-01', allOut: true },
  },
  estimate: ESTIMATE,
  goalDistanceM: 42195,
  goalTimeS: 14400,
  raceDate: '2027-06-28',
  feasibility: {
    goalVdot: 42.3,
    neededGain: 0,
    neededRate: 0,
    label: 'realistic',
    bGoalTable: [],
  },
  predictedGoalTimeS: 15000,
  gapToGoalS: 600,
  bGoalTimeS: 15600,
  weeksAvailable: 26,
  daysUntilRace: 183,
  warnings: [],
};

afterEach(() => {
  cleanup();
});

describe('ExpectedTimesCard', () => {
  it('renders the expected time rows, confidence, reasons and actual average', () => {
    render(<ExpectedTimesCard estimate={ESTIMATE} actualAvg={ACTUAL_AVG} />);

    expect(screen.getByRole('heading', { name: TEXT.heading })).toBeTruthy();
    expect(screen.getByText('VDOT 42.3 with medium confidence.')).toBeTruthy();

    for (const [distance, time] of [
      ['5K', 1460],
      ['10K', 3060],
      ['Half marathon', 6900],
      ['Marathon', 14400],
    ] as const) {
      expect(screen.getByText(distance)).toBeTruthy();
      expect(screen.getByText(formatDuration(time))).toBeTruthy();
    }

    expect(screen.getByText(TEXT.reasons.faster_sessions)).toBeTruthy();
    expect(screen.getByText(TEXT.reasons.limited_history)).toBeTruthy();
    expect(screen.getByText('Average pace: 6:00 /km across 4 completed sessions. Average distance: 6 km.')).toBeTruthy();
    expect(screen.getByText(TEXT.footnote)).toBeTruthy();
  });

  it('shows the goal race, countdown, expected gap, goal check and backup goal first', () => {
    render(<ExpectedTimesCard estimate={ESTIMATE} actualAvg={ACTUAL_AVG} outlook={OUTLOOK} />);

    expect(screen.getByText('Goal: Marathon in 4:00:00')).toBeTruthy();
    expect(screen.getByText('Now expected: 4:10:00')).toBeTruthy();
    expect(screen.getByText('Goal check: on track Backup goal: 4:20:00')).toBeTruthy();
    expect(screen.getByText(/26 weeks to race day/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'What is VDOT?' })).toBeTruthy();
    expect(screen.getByText(TEXT.otherDistances)).toBeTruthy();
  });

  it('shows an honest empty state with an action when no estimate exists', () => {
    render(<ExpectedTimesCard estimate={null} actualAvg={null} />);

    expect(screen.getByRole('heading', { name: TEXT.heading })).toBeTruthy();
    expect(screen.getByText(TEXT.empty)).toBeTruthy();
    expect(screen.getByText(TEXT.actualAverageEmpty)).toBeTruthy();
    expect(screen.getByRole('link', { name: TEXT.emptyAction }).getAttribute('href')).toBe('/fitness');
    expect(screen.queryByText(TEXT.footnote)).toBeNull();
  });

  it('still shows the actual average when the estimate is missing', () => {
    render(<ExpectedTimesCard estimate={null} actualAvg={ACTUAL_AVG} />);

    expect(screen.getByText(TEXT.empty)).toBeTruthy();
    expect(
      screen.getByText('Average pace: 6:00 /km across 4 completed sessions. Average distance: 6 km.'),
    ).toBeTruthy();
  });

  it('uses flexible widths at a 375 px viewport without fixed pixel widths', () => {
    const originalWidth = window.innerWidth;
    window.innerWidth = 375;
    try {
      const { container } = render(<ExpectedTimesCard estimate={ESTIMATE} actualAvg={ACTUAL_AVG} />);
      const card = container.querySelector('[data-slot="card"]');

      expect(card).not.toBeNull();
      expect(card?.className).toContain('w-full');
      expect(card?.className).toContain('min-w-0');
      expect(container.innerHTML).not.toMatch(/width:\s*\d+px/);
    } finally {
      window.innerWidth = originalWidth;
    }
  });
});
