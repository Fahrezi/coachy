import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { UI_TRANSLATION_EN } from '../ui/translation';
import { TrendsScreen } from './TrendsScreen';
import { HomeDashboard } from './HomeDashboard';
import { createSeededServices } from './fixtures';

const TEXT = UI_TRANSLATION_EN.dashboard.expectedTimes;

afterEach(() => {
  cleanup();
});

describe('ExpectedTimesCard mounts', () => {
  it('renders on Home with seeded data', async () => {
    const { services } = createSeededServices();
    render(<HomeDashboard services={services} />);

    expect(await screen.findByRole('heading', { name: TEXT.heading })).toBeTruthy();
    expect(screen.getByText(TEXT.footnote)).toBeTruthy();
    expect(screen.queryByText(TEXT.empty)).toBeNull();
  });

  it('renders on Trends with seeded data', async () => {
    const { services } = createSeededServices();
    render(<TrendsScreen services={services} />);
    await screen.findByRole('heading', { name: 'Weekly volume vs plan' });
    const fitnessTab = screen.getByRole('tab', { name: 'Fitness' });
    fireEvent.mouseDown(fitnessTab, { button: 0 });
    fireEvent.click(fitnessTab);

    expect(await screen.findByRole('heading', { name: TEXT.heading })).toBeTruthy();
    expect(screen.getByText(TEXT.footnote)).toBeTruthy();
  });

  it('renders the empty state on Home when no profile baseline exists', async () => {
    const { services } = createSeededServices({ profile: null });
    render(<HomeDashboard services={services} />);

    expect(await screen.findByRole('heading', { name: TEXT.heading })).toBeTruthy();
    expect(screen.getByText(TEXT.empty)).toBeTruthy();
  });
});
