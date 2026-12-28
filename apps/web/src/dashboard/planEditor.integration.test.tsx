import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { UI_TRANSLATION_EN } from '../ui/translation';
import { HomeDashboard } from './HomeDashboard';
import { createSeededServices, sid } from './fixtures';

afterEach(() => {
  cleanup();
});

describe('Home upcoming Edit', () => {
  it('opens the plan editor instead of leaving the page', async () => {
    const { services, fake } = createSeededServices();
    render(<HomeDashboard services={services} />);

    const editButtons = await screen.findAllByRole('button', {
      name: UI_TRANSLATION_EN.dashboard.upcomingEditAction,
    });
    fireEvent.click(editButtons[0]!);

    const dialog = await screen.findByRole('dialog', {
      name: UI_TRANSLATION_EN.plan.editor.title,
    });
    expect(dialog).toBeTruthy();
    fireEvent.change(screen.getByLabelText(UI_TRANSLATION_EN.plan.editor.titleLabel), {
      target: { value: 'Edited upcoming' },
    });
    fireEvent.click(screen.getByRole('button', { name: UI_TRANSLATION_EN.plan.editor.save }));

    await waitFor(() => {
      const plans = fake.rows.get('plans') ?? [];
      expect(plans).toHaveLength(2);
    });
    const plans = fake.rows.get('plans') ?? [];
    const newest = plans.find((row) => row['version'] === 2);
    const sessions = (newest?.['weeks'] as ReturnType<typeof import('./fixtures').makePlan>['weeks'] | undefined)?.flatMap((week) => week.sessions) ?? [];
    expect(sessions.some((session) => session.id === sid(120) && session.title === 'Edited upcoming')).toBe(true);
  });
});
