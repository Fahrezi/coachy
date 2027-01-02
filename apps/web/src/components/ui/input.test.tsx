import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { Input } from './input';
import { Label } from './label';
import { Textarea } from './textarea';

afterEach(() => {
  cleanup();
});

describe('shadcn Input, Label and Textarea', () => {
  it('associates a Label with an Input and keeps the 44 px target', () => {
    render(
      <div>
        <Label htmlFor="distance">Distance (km)</Label>
        <Input id="distance" placeholder="6" />
      </div>,
    );

    const input = screen.getByLabelText('Distance (km)');
    expect(input.tagName).toBe('INPUT');
    expect(input.getAttribute('placeholder')).toBe('6');
    expect(input.className).toContain('min-h-11');
    expect(input.className).toContain('border-[var(--color-field-border)]');
    expect(input.className).toContain('focus-visible:outline-2');
  });

  it('marks an invalid input and a textarea with the error token class', () => {
    render(
      <div>
        <Input aria-label="RPE" aria-invalid />
        <Textarea aria-label="Note" rows={3} />
      </div>,
    );

    expect(screen.getByLabelText('RPE').className).toContain(
      'aria-invalid:border-[var(--color-error)]',
    );
    const textarea = screen.getByLabelText('Note');
    expect(textarea.className).toContain('min-h-11');
    expect(textarea.className).toContain('aria-invalid:border-[var(--color-error)]');
  });
});
