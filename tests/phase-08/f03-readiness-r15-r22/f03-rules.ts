/**
 * Phase 08 F03 — the eight delivered rule modules R15–R22, imported by relative path
 * (REQ-F03-2, REQ-F03-11: no individual rule export from the barrel).
 *
 * Single place the metadata / contract tests read the exact id → code → file mapping from,
 * so a renamed file, id or code fails one shared test with a clear message.
 */
import { R15 } from '../../../packages/coach-engine/src/rules/r15-pain-escalation';
import { R16 } from '../../../packages/coach-engine/src/rules/r16-challenge-pattern';
import { R17 } from '../../../packages/coach-engine/src/rules/r17-skip-pattern';
import { R18 } from '../../../packages/coach-engine/src/rules/r18-strength-progress';
import { R19 } from '../../../packages/coach-engine/src/rules/r19-strength-add-set';
import { R20 } from '../../../packages/coach-engine/src/rules/r20-strength-overreach';
import { R21 } from '../../../packages/coach-engine/src/rules/r21-strength-to-run-conflict';
import { R22 } from '../../../packages/coach-engine/src/rules/r22-low-feel-streak';
import type { Rule } from '../../../packages/coach-engine/src/index';

export interface RuleEntry {
  readonly id: string;
  readonly code: string;
  readonly file: string;
  readonly rule: Rule;
}

/** The exact R15–R22 contract: id, snake_code and module basename (REQ-F03-2). */
export const RULES: readonly RuleEntry[] = [
  { id: 'R15', code: 'pain_escalation', file: 'r15-pain-escalation', rule: R15 },
  { id: 'R16', code: 'challenge_pattern', file: 'r16-challenge-pattern', rule: R16 },
  { id: 'R17', code: 'skip_pattern', file: 'r17-skip-pattern', rule: R17 },
  { id: 'R18', code: 'strength_progress', file: 'r18-strength-progress', rule: R18 },
  { id: 'R19', code: 'strength_add_set', file: 'r19-strength-add-set', rule: R19 },
  { id: 'R20', code: 'strength_overreach', file: 'r20-strength-overreach', rule: R20 },
  { id: 'R21', code: 'strength_to_run_conflict', file: 'r21-strength-to-run-conflict', rule: R21 },
  { id: 'R22', code: 'low_feel_streak', file: 'r22-low-feel-streak', rule: R22 },
];

/** Look up one rule entry by its id. */
export function ruleById(id: string): RuleEntry {
  const found = RULES.find((entry) => entry.id === id);
  if (found === undefined) {
    throw new Error(`unknown rule id ${id}`);
  }
  return found;
}
