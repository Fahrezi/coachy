/**
 * Pace-token grammar (F02, §4.1, DR-50 A3).
 *
 * Parses the exact pace token syntax `<token>`, `<token>+<N>s` or `<token>-<N>s` with one
 * anchored, module-level regex literal. The eight tokens are the `PLANNER_LIMITS.paceTokens`
 * vocabulary in the §4.1 order and the offset bound is `PLANNER_LIMITS.maxPaceOffsetSeconds`
 * (600). The module imports nothing, reads no clock, performs no I/O and never executes code
 * from its input: anything outside the grammar returns `null` and the function never throws.
 */

export type PaceBase =
  | 'easy_slow'
  | 'easy_fast'
  | 'threshold'
  | 'interval'
  | 'rep'
  | 'marathon'
  | 'goal'
  | 'current_race';

export interface PaceToken {
  base: PaceBase;
  offsetSeconds: number;
}

const MAX_PACE_OFFSET_SECONDS = 600;

const PACE_TOKEN_PATTERN =
  /^(easy_slow|easy_fast|threshold|interval|rep|marathon|goal|current_race)(?:([+-])([1-9]\d{0,2})s)?$/;

/**
 * Parses a pace token string into `{ base, offsetSeconds }`:
 *
 * - the eight §4.1 tokens bare, with `+<N>s` (positive offset) or `-<N>s` (negative offset);
 * - `1 <= N <= 600`, decimal digits only with no leading zero;
 * - no surrounding or embedded spaces, no alternate casing, no unknown token.
 *
 * Returns a fresh object for a valid token and `null` for anything else (including non-string
 * input). Never throws and never coerces its input.
 */
export function parsePaceToken(source: string): PaceToken | null {
  if (typeof source !== 'string') {
    return null;
  }

  const match = PACE_TOKEN_PATTERN.exec(source);
  if (match === null) {
    return null;
  }

  const base = match[1] as PaceBase;
  const sign = match[2];
  const digits = match[3];

  let offsetSeconds = 0;
  if (sign !== undefined && digits !== undefined) {
    const magnitude = Number(digits);
    if (!Number.isInteger(magnitude) || magnitude < 1 || magnitude > MAX_PACE_OFFSET_SECONDS) {
      return null;
    }
    offsetSeconds = sign === '+' ? magnitude : -magnitude;
  }

  return { base, offsetSeconds };
}
