import { REVIEW_TRANSLATION_EN } from '@coach/shared';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState, type ReactElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

import { REVIEW_UI_EN } from '../translation';
import { RunReviewDetails } from './RunReviewDetails';
import { emptyRunReviewForm, type RunReviewFormState } from './runForm';

/**
 * Tests for the "Add details" layer (REQ-F02-3): completion and its conditional reason, the pain
 * block, leg soreness, the challenge cap, the tank answer, sleep quality and the note.
 */

/** A stateful harness, so a change is rendered back like the screen does. */
function Details(initial: RunReviewFormState): ReactElement {
  const [form, setForm] = useState(initial);

  return <RunReviewDetails value={form} onChange={setForm} />;
}

afterEach(() => {
  cleanup();
});

describe('RunReviewDetails (REQ-F02-3)', () => {
  it('shows the completion choices and no reason row for as_planned', () => {
    render(<Details {...emptyRunReviewForm()} />);

    expect(screen.getByText(REVIEW_UI_EN.runReview.completionLegend)).toBeTruthy();

    for (const value of [
      'as_planned',
      'shortened',
      'extended',
      'stopped_early',
      'skipped',
    ] as const) {
      expect(
        screen.getByRole('button', { name: REVIEW_TRANSLATION_EN.completionValues[value] }),
      ).toBeTruthy();
    }

    expect(screen.queryByText(REVIEW_UI_EN.runReview.completionReasonLegend)).toBeNull();
  });

  it('shows the reason choices only when the completion is not as planned', () => {
    render(<Details {...emptyRunReviewForm()} />);

    fireEvent.click(
      screen.getByRole('button', { name: REVIEW_TRANSLATION_EN.completionValues.shortened }),
    );

    expect(screen.getByText(REVIEW_UI_EN.runReview.completionReasonLegend)).toBeTruthy();
    fireEvent.click(
      screen.getByRole('button', { name: REVIEW_TRANSLATION_EN.completionReasons.time }),
    );
    expect(
      screen
        .getByRole('button', { name: REVIEW_TRANSLATION_EN.completionReasons.time })
        .getAttribute('aria-pressed'),
    ).toBe('true');

    fireEvent.click(
      screen.getByRole('button', { name: REVIEW_TRANSLATION_EN.completionValues.as_planned }),
    );
    expect(screen.queryByText(REVIEW_UI_EN.runReview.completionReasonLegend)).toBeNull();
  });

  it('opens the pain block and collects a complete entry', () => {
    render(<Details {...emptyRunReviewForm()} />);

    fireEvent.click(screen.getByRole('button', { name: REVIEW_TRANSLATION_EN.painLabels.niggle }));

    expect(screen.getByLabelText(REVIEW_UI_EN.painBlock.area)).toBeTruthy();
    fireEvent.change(screen.getByLabelText(REVIEW_UI_EN.painBlock.area), {
      target: { value: 'achilles' },
    });
    fireEvent.change(screen.getByLabelText(REVIEW_UI_EN.painBlock.effect), {
      target: { value: 'none' },
    });
    fireEvent.click(screen.getByRole('button', { name: REVIEW_TRANSLATION_EN.painSides.both }));

    expect(screen.getByLabelText(REVIEW_UI_EN.painBlock.area)).toHaveProperty('value', 'achilles');
    expect(
      screen
        .getByRole('button', { name: REVIEW_TRANSLATION_EN.painSides.both })
        .getAttribute('aria-pressed'),
    ).toBe('true');
  });

  it('offers leg soreness 0-3 with a descriptor for each value', () => {
    render(<Details {...emptyRunReviewForm()} />);

    expect(screen.getByText(REVIEW_UI_EN.runReview.legSorenessLegend)).toBeTruthy();

    for (const value of ['0', '1', '2', '3'] as const) {
      expect(screen.getByText(REVIEW_TRANSLATION_EN.legSoreness[value])).toBeTruthy();
    }
  });

  it('AC-F02-5: stores four challenges and refuses a fifth', () => {
    const four = ['legs_heavy', 'breathing', 'stomach', 'mental'] as const;

    render(<Details {...emptyRunReviewForm()} challenges={four} />);

    const fifth = screen.getByRole('button', {
      name: REVIEW_TRANSLATION_EN.challenges.hydration.label,
    });

    expect(fifth.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(fifth);
    expect(screen.getByRole('status').textContent).toBe('You can pick up to 4');
    expect(
      screen
        .getByRole('button', { name: REVIEW_TRANSLATION_EN.challenges.hydration.label })
        .getAttribute('aria-pressed'),
    ).toBe('false');
  });

  it('offers the tank answers, the sleep scale and the note field', () => {
    render(<Details {...emptyRunReviewForm()} />);

    for (const value of ['empty', 'little', 'plenty'] as const) {
      expect(screen.getByRole('button', { name: REVIEW_TRANSLATION_EN.tank[value] })).toBeTruthy();
    }

    expect(screen.getByText(REVIEW_UI_EN.runReview.sleepQualityLegend)).toBeTruthy();
    expect(screen.getByText(REVIEW_UI_EN.runReview.sleepQuality['5'])).toBeTruthy();
    expect(screen.getByLabelText(REVIEW_UI_EN.note.label)).toBeTruthy();
  });

  it('AC-F02-11: no control is smaller than 44 px and nothing fixes a width', () => {
    const { container } = render(<Details {...emptyRunReviewForm()} />);

    for (const button of screen.getAllByRole('button')) {
      expect(button.className).toMatch(/min-h-11/);
      expect(button.getAttribute('style')).toBeNull();
    }

    for (const element of container.querySelectorAll('*')) {
      expect(element.className).not.toMatch(/(?:min-|max-)?w-\[\d+px\]/);
    }
  });
});
