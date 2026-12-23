import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { REVIEW_UI_EN, formatReviewUi } from '../translation';
import { NoteField } from './NoteField';

/**
 * Unit tests for the shared note field (REQ-F02-3, AC-F02-6).
 *
 * The field strips control characters, keeps the text as text, and flags an over-limit value
 * instead of truncating it behind the user's back.
 */

afterEach(() => {
  cleanup();
});

describe('NoteField (AC-F02-6)', () => {
  it('renders the translated label, the hint and the character counter', () => {
    render(<NoteField value="calf tight" onChange={() => undefined} />);

    expect(screen.getByLabelText(REVIEW_UI_EN.note.label)).toBeTruthy();

    const hint = screen.getByText(/Optional, at most 200 characters/);

    expect(hint.textContent).toContain(
      formatReviewUi(REVIEW_UI_EN.note.counter, { count: '10', max: '200' }),
    );
  });

  it('strips control characters and reports the cleaned value', () => {
    const onChange = vi.fn();

    render(<NoteField value="" onChange={onChange} />);
    fireEvent.change(screen.getByLabelText(REVIEW_UI_EN.note.label), {
      target: { value: 'left\u0000 calf\u001b' },
    });

    expect(onChange).toHaveBeenCalledWith('left calf');
  });

  it('AC-F02-6: keeps a script payload as text and never truncates it', () => {
    const payload = '<script>alert(1)</script>';
    const onChange = vi.fn();
    const { container } = render(<NoteField value={payload} onChange={onChange} />);

    expect(container.querySelector('script')).toBeNull();
    expect(screen.getByLabelText(REVIEW_UI_EN.note.label)).toHaveProperty('value', payload);

    fireEvent.change(screen.getByLabelText(REVIEW_UI_EN.note.label), {
      target: { value: 'a'.repeat(201) },
    });

    expect(onChange).toHaveBeenCalledWith('a'.repeat(201));
  });

  it('AC-F02-6: flags a 201-character value with aria-invalid and a visible sentence', () => {
    render(<NoteField value={'a'.repeat(201)} onChange={() => undefined} />);

    const field = screen.getByLabelText(REVIEW_UI_EN.note.label);

    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByText(/Use at most 200 characters/)).toBeTruthy();
  });

  it('is not over the limit at exactly 200 characters', () => {
    render(<NoteField value={'a'.repeat(200)} onChange={() => undefined} />);

    expect(screen.getByLabelText(REVIEW_UI_EN.note.label).getAttribute('aria-invalid')).toBe(
      'false',
    );
  });
});
