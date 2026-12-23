/**
 * Phase 08 F02 — the fourteen delivered rule modules, imported by relative path
 * (REQ-F02-1; no barrel export in F02 — AC-F02-7).
 *
 * Single place the metadata / contract tests read the exact id → code → file mapping
 * from, so a renamed file, id or code fails one shared test with a clear message.
 */
import { R01 } from '../../../packages/coach-engine/src/rules/r01-volume-jump';
import { R02 } from '../../../packages/coach-engine/src/rules/r02-missed-quality';
import { R03 } from '../../../packages/coach-engine/src/rules/r03-missed-long';
import { R04 } from '../../../packages/coach-engine/src/rules/r04-easy-hr-high';
import { R05 } from '../../../packages/coach-engine/src/rules/r05-quality-too-slow';
import { R06 } from '../../../packages/coach-engine/src/rules/r06-easy-too-fast';
import { R07 } from '../../../packages/coach-engine/src/rules/r07-high-rpe';
import { R08 } from '../../../packages/coach-engine/src/rules/r08-pain';
import { R09 } from '../../../packages/coach-engine/src/rules/r09-fueling-reminder';
import { R10 } from '../../../packages/coach-engine/src/rules/r10-strength-conflict';
import { R11 } from '../../../packages/coach-engine/src/rules/r11-readiness-check';
import { R12 } from '../../../packages/coach-engine/src/rules/r12-easy-trend';
import { R13 } from '../../../packages/coach-engine/src/rules/r13-back-to-back';
import { R14 } from '../../../packages/coach-engine/src/rules/r14-stale-fitness';
import type { Rule } from '../../../packages/coach-engine/src/index';

export interface RuleEntry {
  readonly id: string;
  readonly code: string;
  readonly file: string;
  readonly rule: Rule;
}

/** The exact R01–R14 contract: id, snake_code and module basename (F02 REQ-F02-1). */
export const RULES: readonly RuleEntry[] = [
  { id: 'R01', code: 'volume_jump', file: 'r01-volume-jump', rule: R01 },
  { id: 'R02', code: 'missed_quality', file: 'r02-missed-quality', rule: R02 },
  { id: 'R03', code: 'missed_long', file: 'r03-missed-long', rule: R03 },
  { id: 'R04', code: 'easy_hr_high', file: 'r04-easy-hr-high', rule: R04 },
  { id: 'R05', code: 'quality_too_slow', file: 'r05-quality-too-slow', rule: R05 },
  { id: 'R06', code: 'easy_too_fast', file: 'r06-easy-too-fast', rule: R06 },
  { id: 'R07', code: 'high_rpe', file: 'r07-high-rpe', rule: R07 },
  { id: 'R08', code: 'pain', file: 'r08-pain', rule: R08 },
  { id: 'R09', code: 'fueling_reminder', file: 'r09-fueling-reminder', rule: R09 },
  { id: 'R10', code: 'strength_conflict', file: 'r10-strength-conflict', rule: R10 },
  { id: 'R11', code: 'readiness_check', file: 'r11-readiness-check', rule: R11 },
  { id: 'R12', code: 'easy_trend', file: 'r12-easy-trend', rule: R12 },
  { id: 'R13', code: 'back_to_back', file: 'r13-back-to-back', rule: R13 },
  { id: 'R14', code: 'stale_fitness', file: 'r14-stale-fitness', rule: R14 },
];
