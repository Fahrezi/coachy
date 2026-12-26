// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { cn } from './utils';

describe('cn', () => {
  it('joins class names and drops false values', () => {
    expect(cn('one', false, undefined, null, 'two')).toBe('one two');
  });

  it('resolves Tailwind conflicts with the last class winning', () => {
    expect(cn('p-2 text-sm', 'p-4')).toBe('text-sm p-4');
    expect(cn('bg-red-500', 'bg-blue-500')).toBe('bg-blue-500');
  });

  it('accepts arrays and objects through clsx', () => {
    expect(cn(['a', { b: true, c: false }])).toBe('a b');
  });
});
