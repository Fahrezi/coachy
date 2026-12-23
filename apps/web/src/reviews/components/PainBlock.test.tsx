import { REVIEW_TRANSLATION_EN } from '@coach/shared';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { EMPTY_PAIN_ENTRY, PAIN_ENTRY_LIMIT, type RunReviewPainEntryForm } from '../run/runForm';
import { REVIEW_UI_EN } from '../translation';
import { PainBlock } from './PainBlock';

/**
 * Unit tests for the shared §2.2 pain block (REQ-F02-3/4).
 *
 * The block only collects answers: the derived `painLevel` is computed from these entries when the
 * record is built, so a label and its entries can never disagree.
 */

const ISSUE_FREE_ENTRY: RunReviewPainEntryForm = {
  area: 'calf',
  side: 'left',
  severity: 5,
  character: 'sharp',
  when: 'during',
  effect: 'slowed',
};

afterEach(() => {
  cleanup();
});

describe('PainBlock (AC-F02-3, REQ-F02-4)', () => {
  it('offers the three labels from the shared translation and presses none of them', () => {
    render(<PainBlock value={{ painLabel: null, pain: [] }} onChange={() => undefined} />);

    expect(screen.getByText(REVIEW_UI_EN.painBlock.labelLegend)).toBeTruthy();

    for (const label of ['none', 'niggle', 'pain'] as const) {
      const button = screen.getByRole('button', { name: REVIEW_TRANSLATION_EN.painLabels[label] });

      expect(button.getAttribute('aria-pressed')).toBe('false');
    }
  });

  it('opens one entry when a niggle or pain label is picked', () => {
    const onChange = vi.fn();

    render(<PainBlock value={{ painLabel: null, pain: [] }} onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: REVIEW_TRANSLATION_EN.painLabels.pain }));

    expect(onChange).toHaveBeenCalledWith({ painLabel: 'pain', pain: [EMPTY_PAIN_ENTRY] });
  });

  it('clears the entries when the label goes back to no pain', () => {
    const onChange = vi.fn();

    render(
      <PainBlock value={{ painLabel: 'niggle', pain: [ISSUE_FREE_ENTRY] }} onChange={onChange} />,
    );
    fireEvent.click(screen.getByRole('button', { name: REVIEW_TRANSLATION_EN.painLabels.none }));

    expect(onChange).toHaveBeenCalledWith({ painLabel: 'none', pain: [] });
  });

  it('reports every field of an entry through onChange', () => {
    const onChange = vi.fn();

    render(
      <PainBlock value={{ painLabel: 'pain', pain: [EMPTY_PAIN_ENTRY] }} onChange={onChange} />,
    );

    fireEvent.change(screen.getByLabelText(REVIEW_UI_EN.painBlock.area), {
      target: { value: 'calf' },
    });
    expect(onChange).toHaveBeenLastCalledWith({
      painLabel: 'pain',
      pain: [{ ...EMPTY_PAIN_ENTRY, area: 'calf' }],
    });

    fireEvent.click(screen.getByRole('button', { name: REVIEW_TRANSLATION_EN.painSides.left }));
    expect(onChange).toHaveBeenLastCalledWith({
      painLabel: 'pain',
      pain: [{ ...EMPTY_PAIN_ENTRY, side: 'left' }],
    });

    fireEvent.change(screen.getByLabelText(REVIEW_UI_EN.painBlock.severity), {
      target: { value: '7' },
    });
    expect(onChange).toHaveBeenLastCalledWith({
      painLabel: 'pain',
      pain: [{ ...EMPTY_PAIN_ENTRY, severity: 7 }],
    });

    fireEvent.change(screen.getByLabelText(REVIEW_UI_EN.painBlock.effect), {
      target: { value: 'slowed' },
    });
    expect(onChange).toHaveBeenLastCalledWith({
      painLabel: 'pain',
      pain: [{ ...EMPTY_PAIN_ENTRY, effect: 'slowed' }],
    });
  });

  it('states the severity descriptor as text, next to the slider', () => {
    render(
      <PainBlock
        value={{ painLabel: 'pain', pain: [{ ...EMPTY_PAIN_ENTRY, severity: 5 }] }}
        onChange={() => undefined}
      />,
    );

    expect(screen.getByText(/5 — Manageable discomfort/)).toBeTruthy();
    expect(
      screen.getByLabelText(REVIEW_UI_EN.painBlock.severity).getAttribute('aria-valuetext'),
    ).toBe('Manageable discomfort');
  });

  it('caps the entries at three and announces the refusal', () => {
    const onChange = vi.fn();
    const three = [ISSUE_FREE_ENTRY, ISSUE_FREE_ENTRY, ISSUE_FREE_ENTRY];

    render(<PainBlock value={{ painLabel: 'pain', pain: three }} onChange={onChange} />);

    const addButton = screen.getByRole('button', { name: REVIEW_UI_EN.painBlock.addEntry });

    expect(PAIN_ENTRY_LIMIT).toBe(3);
    expect(addButton.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(addButton);

    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole('status').textContent).toBe('Use up to 3 pain entries');
  });

  it('adds and removes entries below the cap', () => {
    const onChange = vi.fn();

    render(
      <PainBlock value={{ painLabel: 'pain', pain: [ISSUE_FREE_ENTRY] }} onChange={onChange} />,
    );

    fireEvent.click(screen.getByRole('button', { name: REVIEW_UI_EN.painBlock.addEntry }));
    expect(onChange).toHaveBeenLastCalledWith({
      painLabel: 'pain',
      pain: [ISSUE_FREE_ENTRY, EMPTY_PAIN_ENTRY],
    });

    fireEvent.click(screen.getByRole('button', { name: 'Remove pain entry 1' }));
    expect(onChange).toHaveBeenLastCalledWith({ painLabel: 'pain', pain: [] });
  });

  it('AC-F02-11: every control is a labelled native control of at least 44 px', () => {
    const { container } = render(
      <PainBlock
        value={{ painLabel: 'pain', pain: [ISSUE_FREE_ENTRY] }}
        onChange={() => undefined}
      />,
    );

    for (const button of screen.getAllByRole('button')) {
      expect(button.className).toMatch(/min-h-11/);
    }

    for (const select of container.querySelectorAll('select')) {
      expect(select.className).toMatch(/min-h-11/);
      expect(select.id).not.toBe('');
      expect(container.querySelector(`label[for="${select.id}"]`)).not.toBeNull();
    }

    for (const element of container.querySelectorAll('*')) {
      expect(element.className).not.toMatch(/(?:min-|max-)?w-\[\d+px\]/);
    }
  });
});
