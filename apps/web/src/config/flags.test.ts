import { describe, expect, it } from 'vitest';

import { FLAGS } from './flags';

describe('Phase 9 feature flags (REQ-F01-6, DR-110 E)', () => {
  it('exposes only ai_coach and keeps it false', () => {
    expect(Object.keys(FLAGS)).toStrictEqual(['ai_coach']);
    expect(FLAGS.ai_coach).toBe(false);
  });

  it('is frozen so no code path can turn the AI flag on at runtime', () => {
    expect(Object.isFrozen(FLAGS)).toBe(true);
    expect(Reflect.set(FLAGS, 'ai_coach', true)).toBe(false);
    expect(FLAGS.ai_coach).toBe(false);
  });
});
