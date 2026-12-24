/**
 * F01 — the `ai_coach` flag is false and frozen (AC-F01-6; REQ-F01-6; DR-110 E).
 *
 * Source/bundle proof that the flag never renders AI UI and that no gateway or
 * AI route/setting exists lives in the QA node guard (`f01-source-pins.test.mjs`);
 * this acceptance test pins the runtime value and immutability.
 */
import { describe, expect, it } from 'vitest';

import { FLAGS } from '../../../apps/web/src/config/flags';

describe('AC-F01-6 — ai_coach flag', () => {
  it('exposes only ai_coach=false and is frozen so no code path can enable it', () => {
    expect(Object.keys(FLAGS)).toEqual(['ai_coach']);
    expect(FLAGS.ai_coach).toBe(false);
    expect(Object.isFrozen(FLAGS)).toBe(true);
    expect(Reflect.set(FLAGS, 'ai_coach', true)).toBe(false);
    expect(FLAGS.ai_coach).toBe(false);
  });
});
