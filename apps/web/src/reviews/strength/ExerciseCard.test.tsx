import { REVIEW_TRANSLATION_EN } from '@coach/shared';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState, type ReactElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

import { REVIEW_UI_EN, formatReviewUi } from '../translation';
import { ExerciseCard } from './ExerciseCard';
import { exerciseFormFromReview, prefillExercises, type StrengthExerciseForm } from './sessionForm';

/**
 * One exercise card of the 7C strength session (REQ-F03-3 … REQ-F03-8, AC-F03-4 … AC-F03-7).
 *
 * The card is presentational; the harness keeps the state so a change renders back the way the
 * screen does. All controls are found by their accessible name, which comes from the chrome file.
 */

const UI = REVIEW_UI_EN.strengthSession;

/** A stateful harness around the card. */
function Card(initial: StrengthExerciseForm): ReactElement {
  const [exercise, setExercise] = useState(initial);

  return <ExerciseCard exercise={exercise} onChange={setExercise} />;
}

/** The first exercise of template A, prefilled exactly as the screen prefills it. */
function firstExercise(): StrengthExerciseForm {
  const prefilled = prefillExercises({ template: 'A', lastReviews: [] })[0];

  if (prefilled === undefined) {
    throw new Error('template A must have a first exercise');
  }

  return exerciseFormFromReview(prefilled);
}

function label(template: string, setNo: number): string {
  return formatReviewUi(template, { set: String(setNo) });
}

function confirmName(setNo: number): string {
  return label(UI.confirmSet, setNo);
}

function weightName(setNo: number): string {
  return label(UI.weightLabel, setNo);
}

function repsName(setNo: number): string {
  return label(UI.repsLabel, setNo);
}

function removeName(setNo: number): string {
  return label(UI.removeSet, setNo);
}

afterEach(() => {
  cleanup();
});

describe('ExerciseCard — planned values and sets (REQ-F03-3, REQ-F03-4)', () => {
  it('shows the name, the planned line and one row per planned set with an empty weight', () => {
    render(<Card {...firstExercise()} />);

    expect(screen.getByRole('heading', { level: 3, name: 'Squat or leg press' })).toBeTruthy();
    expect(screen.getByText('planned 3 x 8')).toBeTruthy();

    for (const setNo of [1, 2, 3]) {
      expect(screen.getByLabelText(repsName(setNo))).toHaveProperty('value', '8');
      expect(screen.getByLabelText(weightName(setNo))).toHaveProperty('value', '');
      expect(
        screen.getByRole('button', { name: confirmName(setNo) }).getAttribute('aria-pressed'),
      ).toBe('false');
    }
  });

  it('refuses to confirm a set with an empty weight, and confirms it once a weight is typed', () => {
    render(<Card {...firstExercise()} />);
    const confirm = screen.getByRole('button', { name: confirmName(1) });

    fireEvent.click(confirm);
    expect(confirm.getAttribute('aria-pressed')).toBe('false');

    fireEvent.change(screen.getByLabelText(weightName(1)), { target: { value: '40' } });
    fireEvent.click(screen.getByRole('button', { name: confirmName(1) }));

    expect(screen.getByRole('button', { name: confirmName(1) }).getAttribute('aria-pressed')).toBe(
      'true',
    );
    expect(screen.getByRole('button', { name: confirmName(1) }).textContent).toBe(UI.confirmed);
    expect(screen.getByLabelText(weightName(1))).toHaveProperty('value', '40');
  });

  it('keeps an edited reps value and un-confirms a set when its weight becomes empty', () => {
    render(<Card {...firstExercise()} />);

    fireEvent.change(screen.getByLabelText(repsName(1)), { target: { value: '12' } });
    fireEvent.change(screen.getByLabelText(weightName(1)), { target: { value: '60' } });
    fireEvent.click(screen.getByRole('button', { name: confirmName(1) }));
    expect(screen.getByRole('button', { name: confirmName(1) }).getAttribute('aria-pressed')).toBe(
      'true',
    );

    fireEvent.change(screen.getByLabelText(weightName(1)), { target: { value: '' } });
    expect(screen.getByRole('button', { name: confirmName(1) }).getAttribute('aria-pressed')).toBe(
      'false',
    );
    expect(screen.getByLabelText(repsName(1))).toHaveProperty('value', '12');
  });

  it('adds a set and removes one, renumbering the rows 1..n', () => {
    render(<Card {...firstExercise()} />);

    fireEvent.click(screen.getByRole('button', { name: UI.addSet }));
    expect(screen.getByLabelText(repsName(4))).toBeTruthy();
    expect(screen.getByRole('button', { name: confirmName(4) }).getAttribute('aria-pressed')).toBe(
      'false',
    );

    fireEvent.click(screen.getByRole('button', { name: removeName(2) }));

    expect(screen.getByLabelText(repsName(3))).toBeTruthy();
    expect(screen.queryByLabelText(repsName(4))).toBeNull();
    expect(screen.queryByText(formatReviewUi(UI.setLabel, { set: '4' }))).toBeNull();
  });
});

describe('ExerciseCard — skip and effort block (REQ-F03-5, REQ-F03-6)', () => {
  it('offers the five reasons and skips with the chosen one, hiding sets and effort', () => {
    render(<Card {...firstExercise()} />);

    const skip = screen.getByRole('button', { name: UI.skipExercise });

    expect(skip.getAttribute('aria-pressed')).toBe('false');
    expect(screen.queryByRole('button', { name: UI.skipReasons.pain })).toBeNull();

    fireEvent.click(skip);

    expect(screen.getByRole('button', { name: UI.skipExercise }).getAttribute('aria-pressed')).toBe(
      'true',
    );
    expect(screen.getByText(UI.skippedNoReason)).toBeTruthy();
    expect(screen.queryByLabelText(weightName(1))).toBeNull();
    expect(screen.queryByText(UI.repsInReserveLegend)).toBeNull();

    for (const reason of ['pain', 'no_equipment', 'time', 'tired', 'other'] as const) {
      expect(screen.getByRole('button', { name: UI.skipReasons[reason] })).toBeTruthy();
    }

    fireEvent.click(screen.getByRole('button', { name: UI.skipReasons.time }));

    expect(
      screen.getByRole('button', { name: UI.skipReasons.time }).getAttribute('aria-pressed'),
    ).toBe('true');
    expect(
      screen.getByText(formatReviewUi(UI.skippedNotice, { reason: UI.skipReasons.time })),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: UI.unskip }));

    expect(screen.getByLabelText(weightName(1))).toBeTruthy();
    expect(screen.getByText(UI.repsInReserveLegend)).toBeTruthy();
    expect(screen.getByRole('button', { name: UI.skipExercise }).getAttribute('aria-pressed')).toBe(
      'false',
    );
  });

  it('disables the two effort answers with a visible reason until a set is confirmed', () => {
    render(<Card {...firstExercise()} />);
    const reserve = screen
      .getAllByRole('button', { name: String(0) })
      .filter((button) =>
        button.closest('fieldset')?.textContent?.includes(UI.repsInReserveLegend),
      );
    const reserveGroup = reserve[0]?.closest('fieldset') ?? null;

    expect(reserveGroup?.textContent).toContain(UI.effortDisabledHint);

    for (const button of reserveGroup?.querySelectorAll('button') ?? []) {
      expect(button.disabled).toBe(true);
    }

    fireEvent.change(screen.getByLabelText(weightName(1)), { target: { value: '40' } });
    fireEvent.click(screen.getByRole('button', { name: confirmName(1) }));

    const enabledGroup = screen
      .getAllByRole('button', { name: String(0) })
      .filter((button) =>
        button.closest('fieldset')?.textContent?.includes(UI.repsInReserveLegend),
      )[0]
      ?.closest('fieldset');

    expect(enabledGroup?.textContent).not.toContain(UI.effortDisabledHint);

    for (const button of enabledGroup?.querySelectorAll('button') ?? []) {
      expect(button.disabled).toBe(false);
    }
  });

  it('offers the exact effort bounds and the shared form and difficulty labels', () => {
    render(<Card {...firstExercise()} />);

    fireEvent.change(screen.getByLabelText(weightName(1)), { target: { value: '40' } });
    fireEvent.click(screen.getByRole('button', { name: confirmName(1) }));

    expect(screen.getByRole('button', { name: UI.repsInReserveOrMore })).toBeTruthy();
    expect(screen.getByRole('button', { name: UI.extraSetsOrMore })).toBeTruthy();

    for (const form of ['clean', 'ok', 'breaking_down'] as const) {
      expect(
        screen.getByRole('button', { name: REVIEW_TRANSLATION_EN.strengthForm[form] }),
      ).toBeTruthy();
    }

    for (const difficulty of ['easier', 'as_expected', 'harder'] as const) {
      expect(
        screen.getByRole('button', { name: REVIEW_TRANSLATION_EN.strengthDifficulty[difficulty] }),
      ).toBeTruthy();
    }

    fireEvent.click(screen.getByRole('button', { name: UI.repsInReserveOrMore }));
    expect(
      screen.getByRole('button', { name: UI.repsInReserveOrMore }).getAttribute('aria-pressed'),
    ).toBe('true');
  });

  it('collects the optional joint discomfort: area from the pain list and severity 0-10', () => {
    render(<Card {...firstExercise()} />);

    expect(screen.getByText(UI.jointLegend)).toBeTruthy();

    const area = screen.getByLabelText(REVIEW_UI_EN.painBlock.area);
    const severity = screen.getByLabelText(UI.jointSeverity);

    expect(severity).toHaveProperty('value', '');

    fireEvent.change(area, { target: { value: 'knee' } });
    fireEvent.change(severity, { target: { value: '4' } });

    expect(screen.getByLabelText(REVIEW_UI_EN.painBlock.area)).toHaveProperty('value', 'knee');
    expect(screen.getByLabelText(UI.jointSeverity)).toHaveProperty('value', '4');
    expect(screen.getByRole('option', { name: REVIEW_TRANSLATION_EN.bodyAreas.knee })).toBeTruthy();
  });
});
