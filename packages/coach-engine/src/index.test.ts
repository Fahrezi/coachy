import { describe, expect, it } from 'vitest';

import { PACKAGE_NAME } from './index';

describe('@coach/coach-engine placeholder package', () => {
  it('exports its package name', () => {
    expect(PACKAGE_NAME).toBe('@coach/coach-engine');
  });
});
