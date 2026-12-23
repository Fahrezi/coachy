import type { StrengthSet } from '@coach/shared';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { REVIEW_UI_EN } from '../translation';
import { ExerciseChart, type ExerciseChartSession } from './ExerciseChart';

function set(overrides: Partial<StrengthSet> = {}): StrengthSet {
  return {
    setNo: 1,
    plannedReps: 8,
    plannedWeightKg: null,
    reps: 8,
    weightKg: 40,
    done: true,
    ...overrides,
  };
}

function session(date: string, weightKg: number, reps = 8): ExerciseChartSession {
  return { date, sets: [set({ weightKg, reps })] };
}

afterEach(() => {
  cleanup();
});

describe('ExerciseChart — inline SVG progress (REQ-F04-6, AC-F04-6)', () => {
  it('shows an empty state for zero sessions and for sessions with no usable sets', () => {
    const empty = render(<ExerciseChart sessions={[]} exerciseId="squat-or-leg-press" />);

    expect(screen.getByText(REVIEW_UI_EN.exerciseChart.empty)).toBeTruthy();
    expect(empty.container.querySelector('svg')).toBeNull();
    empty.unmount();

    const unfinished = render(
      <ExerciseChart
        sessions={[{ date: '2026-12-01', sets: [] }]}
        exerciseId="squat-or-leg-press"
      />,
    );

    expect(screen.getByText(REVIEW_UI_EN.exerciseChart.empty)).toBeTruthy();
    expect(unfinished.container.querySelector('svg')).toBeNull();
  });

  it('draws one point for one session with an accessible summary naming both series', () => {
    const { container } = render(
      <ExerciseChart sessions={[session('2026-12-01', 40, 8)]} exerciseId="squat-or-leg-press" />,
    );

    const svg = container.querySelector('svg');

    expect(svg).not.toBeNull();
    expect(svg?.getAttribute('role')).toBe('img');
    expect(container.querySelectorAll('circle')).toHaveLength(1);
    expect(container.querySelectorAll('rect')).toHaveLength(1);
    expect(svg?.querySelector('title')?.textContent).toContain('Squat or leg press');
    expect(svg?.querySelector('desc')?.textContent).toContain('weight 40 kg');
    expect(svg?.querySelector('desc')?.textContent).toContain('reps 8');

    const text = container.textContent ?? '';

    expect(text).toContain(REVIEW_UI_EN.exerciseChart.weightSeries);
    expect(text).toContain(REVIEW_UI_EN.exerciseChart.repsSeries);
  });

  it('plots three sessions ascending by date with weight and reps both encoded', () => {
    const sessions = [
      session('2026-12-08', 50, 6),
      session('2026-12-01', 40, 8),
      session('2026-12-04', 45, 7),
    ];
    const { container } = render(
      <ExerciseChart sessions={sessions} exerciseId="squat-or-leg-press" />,
    );

    const circles = [...container.querySelectorAll('circle')];
    const rects = [...container.querySelectorAll('rect')];

    expect(circles.map((circle) => circle.getAttribute('data-date'))).toEqual([
      '2026-12-01',
      '2026-12-04',
      '2026-12-08',
    ]);
    expect(circles.map((circle) => circle.getAttribute('data-value'))).toEqual(['40', '45', '50']);
    expect(rects.map((rect) => rect.getAttribute('data-value'))).toEqual(['8', '7', '6']);

    const xs = circles.map((circle) => Number(circle.getAttribute('cx')));

    expect(xs[0]).toBeLessThan(xs[1] as number);
    expect(xs[1]).toBeLessThan(xs[2] as number);

    const desc = container.querySelector('desc')?.textContent ?? '';

    expect(desc).toContain('2026-12-01');
    expect(desc).toContain('2026-12-04');
    expect(desc).toContain('2026-12-08');
    expect(desc).toContain('weight 50 kg');
    expect(desc).toContain('reps 6');

    // Two series, each a line plus its markers, no colour-only encoding.
    expect(container.querySelectorAll('polyline')).toHaveLength(2);
    expect(container.querySelectorAll('circle')).toHaveLength(3);
    expect(container.querySelectorAll('rect')).toHaveLength(3);

    expect(container.innerHTML).not.toMatch(/(?:min-|max-)?w-\[\d+px\]/);
    expect(container.querySelector('svg')?.getAttribute('width')).not.toMatch(/\d+px/);
  });

  it('stays total on malformed history and falls back to the empty state', () => {
    const malformed = [
      { date: 'not-a-date', sets: [set()] },
      { date: '2026-02-30', sets: [set()] },
      { date: '2026-12-01', sets: [] },
      { date: '2026-12-02', sets: [set({ weightKg: Number.NaN })] },
    ] as unknown as readonly ExerciseChartSession[];
    const { container } = render(
      <ExerciseChart sessions={malformed} exerciseId={'<script>alert(1)</script>'} />,
    );

    expect(screen.getByText(REVIEW_UI_EN.exerciseChart.empty)).toBeTruthy();
    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('svg')).toBeNull();
  });
});
