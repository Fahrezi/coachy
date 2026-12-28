import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import type { AppServices } from '../app/services';
import { createFakeAdapter } from './fixtures';
import { TrendsScreen } from './TrendsScreen';
import { TWO_YEAR_NOW, createTwoYearRecords } from './trendsFixture';

/** REQ-F04-10 / DR-113: 2-year fixture renders Trends within 1000 ms in jsdom (median of 3). */
const fixture = createTwoYearRecords();

function seededServices(): AppServices {
  const fake = createFakeAdapter();
  if (fixture.records.profile !== null) fake.seed('profile', fixture.records.profile);
  if (fixture.records.goal !== null) fake.seed('profile', fixture.records.goal);
  for (const plan of fixture.records.plans) fake.seed('plans', plan);
  for (const activity of fixture.records.activities) fake.seed('activities', activity);
  for (const review of fixture.records.runReviews) fake.seed('runReviews', review);
  for (const review of fixture.records.strengthReviews) fake.seed('strengthReviews', review);

  return {
    adapter: fake.adapter,
    now: () => TWO_YEAR_NOW,
    timeZone: 'Asia/Jakarta',
  };
}

afterEach(() => {
  cleanup();
});

describe('TrendsScreen — 2-year render budget (REQ-F04-10, DR-113)', () => {
  it('constructs the deterministic 2-year fixture (104 weeks, ~200 activities, ~200 run reviews, 100 strength reviews)', () => {
    expect(fixture.plan.weeks).toHaveLength(104);
    expect(fixture.activityCount).toBeGreaterThanOrEqual(200);
    expect(fixture.runReviewCount).toBeGreaterThanOrEqual(200);
    expect(fixture.strengthReviewCount).toBe(100);
  });

  it('renders the whole Trends screen within 1000 ms (median of three runs) and reports DOM nodes', async () => {
    const durations: number[] = [];
    let nodes = 0;

    for (let run = 0; run < 3; run += 1) {
      const services = seededServices();
      const started = performance.now();
      const { container } = render(<TrendsScreen services={services} />);
      await screen.findByRole('heading', { name: 'Weekly volume vs plan' });
      const recovery = screen.getByRole('tab', { name: 'Recovery' });
      fireEvent.mouseDown(recovery, { button: 0 });
      fireEvent.click(recovery);
      await screen.findByRole('heading', { name: 'Per-exercise strength progress' });
      await screen.findByText(/weekly checkpoints:/);
      durations.push(performance.now() - started);
      nodes = container.querySelectorAll('*').length;
      cleanup();
    }

    durations.sort((left, right) => left - right);
    const median = durations[1] ?? Number.POSITIVE_INFINITY;

    if (process.env['F04_MEASURE'] === '1') {
      process.stdout.write(
        `[DR-113] Trends 2-year render median=${median.toFixed(1)}ms runs=${durations
          .map((value) => value.toFixed(1))
          .join('/')} domNodes=${String(nodes)}\n`,
      );
    }

    expect(nodes).toBeGreaterThan(0);
    expect(median).toBeLessThanOrEqual(1000);
  });
});
