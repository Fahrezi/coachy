import { describe, expect, it } from 'vitest';

import { PACKAGE_NAME } from './index';

describe('@coach/planner placeholder package', () => {
  it('exports its package name', () => {
    expect(PACKAGE_NAME).toBe('@coach/planner');
  });
});
