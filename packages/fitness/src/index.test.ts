import { describe, expect, it } from 'vitest';

import { PACKAGE_NAME } from './index';

describe('@coach/fitness placeholder package', () => {
  it('exports its package name', () => {
    expect(PACKAGE_NAME).toBe('@coach/fitness');
  });
});
