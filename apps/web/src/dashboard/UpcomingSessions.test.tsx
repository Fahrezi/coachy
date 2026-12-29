import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { formatFriendlyDate } from '../ui/formatters';
import { formatUiText, UI_TRANSLATION_EN } from '../ui/translation';
import { TEST_TODAY, makePlan, sid } from './fixtures';
import { UpcomingSessions } from './UpcomingSessions';

const TEXT = UI_TRANSLATION_EN.dashboard;

afterEach(() => {
  cleanup();
});

describe('UpcomingSessions', () => {
  it('lists the next three future sessions in date order with a quick Edit action', () => {
    const onEdit = vi.fn();
    render(<UpcomingSessions plan={makePlan()} todayLocalDate={TEST_TODAY} onEdit={onEdit} />);

    expect(screen.getByRole('heading', { level: 2, name: TEXT.upcomingHeading })).toBeTruthy();
    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(3);
    expect(items[0]?.textContent).toContain(formatFriendlyDate('2026-12-09'));
    expect(items[0]?.textContent).toContain('Intervals');
    expect(items[1]?.textContent).toContain(formatFriendlyDate('2026-12-13'));
    expect(items[1]?.textContent).toContain('Long run');
    expect(items[2]?.textContent).toContain(formatFriendlyDate('2026-12-20'));
    expect(items[2]?.textContent).toContain('Long run');

    const edit = within(items[0] as HTMLElement).getByRole('button', {
      name: TEXT.upcomingEditAction,
    });
    expect(edit.className).toContain('min-h-11');
    expect(edit.className).toContain('focus-visible:outline');
    fireEvent.click(edit);
    expect(onEdit).toHaveBeenCalledWith(sid(120));
  });

  it('excludes past sessions and today from the list', () => {
    render(<UpcomingSessions plan={makePlan()} todayLocalDate="2026-12-10" onEdit={vi.fn()} />);

    expect(screen.queryByText(formatFriendlyDate('2026-12-09'))).toBeNull();
    expect(screen.queryByText(formatFriendlyDate('2026-12-06'))).toBeNull();
    expect(screen.queryByText(formatFriendlyDate('2026-11-07'))).toBeNull();
    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[0]?.textContent).toContain(formatFriendlyDate('2026-12-13'));
    expect(items[0]?.textContent).toContain('Long run');
    expect(items[1]?.textContent).toContain(formatFriendlyDate('2026-12-20'));
    expect(items[1]?.textContent).toContain('Long run');
  });

  it('shows the distance line and renders values as text', () => {
    render(<UpcomingSessions plan={makePlan()} todayLocalDate={TEST_TODAY} onEdit={vi.fn()} />);

    const items = screen.getAllByRole('listitem');
    expect(items[0]?.textContent).toContain(
      formatUiText(TEXT.sessionDistance, { distance: '8 km' }),
    );
    expect(items[1]?.textContent).toContain('Long run');
    expect(items[1]?.textContent).toContain(formatFriendlyDate('2026-12-13'));
  });

  it('hides itself when there is no plan or no future session', () => {
    const { container, rerender } = render(
      <UpcomingSessions plan={null} todayLocalDate={TEST_TODAY} onEdit={vi.fn()} />,
    );
    expect(container.innerHTML).toBe('');

    rerender(<UpcomingSessions plan={makePlan()} todayLocalDate="2027-01-01" onEdit={vi.fn()} />);
    expect(container.innerHTML).toBe('');
  });

  it('keeps the layout fluid at 375 px', () => {
    const { container } = render(
      <UpcomingSessions plan={makePlan()} todayLocalDate={TEST_TODAY} onEdit={vi.fn()} />,
    );

    expect(container.innerHTML).not.toMatch(/\b(?:min-|max-)?w-\[\d+px\]/);
    for (const button of screen.getAllByRole('button')) {
      expect(button.className).toContain('min-h-11');
    }
  });
});
