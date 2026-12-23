/**
 * The ordered rule registry (Phase 08 F04; DR-97 §3).
 *
 * All 22 rules are listed once in id order R01…R22. A runtime check at module load rejects a
 * missing, duplicate, reordered or incomplete entry, and each rule must carry a non-empty `code`,
 * a non-empty plain-English `why` and a callable `evaluate`.
 */
import type { Rule } from '../types';
import { R01 } from './r01-volume-jump';
import { R02 } from './r02-missed-quality';
import { R03 } from './r03-missed-long';
import { R04 } from './r04-easy-hr-high';
import { R05 } from './r05-quality-too-slow';
import { R06 } from './r06-easy-too-fast';
import { R07 } from './r07-high-rpe';
import { R08 } from './r08-pain';
import { R09 } from './r09-fueling-reminder';
import { R10 } from './r10-strength-conflict';
import { R11 } from './r11-readiness-check';
import { R12 } from './r12-easy-trend';
import { R13 } from './r13-back-to-back';
import { R14 } from './r14-stale-fitness';
import { R15 } from './r15-pain-escalation';
import { R16 } from './r16-challenge-pattern';
import { R17 } from './r17-skip-pattern';
import { R18 } from './r18-strength-progress';
import { R19 } from './r19-strength-add-set';
import { R20 } from './r20-strength-overreach';
import { R21 } from './r21-strength-to-run-conflict';
import { R22 } from './r22-low-feel-streak';

const EXPECTED_RULE_IDS = [
  'R01',
  'R02',
  'R03',
  'R04',
  'R05',
  'R06',
  'R07',
  'R08',
  'R09',
  'R10',
  'R11',
  'R12',
  'R13',
  'R14',
  'R15',
  'R16',
  'R17',
  'R18',
  'R19',
  'R20',
  'R21',
  'R22',
] as const;

const REGISTERED_RULES: readonly Rule[] = [
  R01,
  R02,
  R03,
  R04,
  R05,
  R06,
  R07,
  R08,
  R09,
  R10,
  R11,
  R12,
  R13,
  R14,
  R15,
  R16,
  R17,
  R18,
  R19,
  R20,
  R21,
  R22,
];

function assertCompleteRegistry(rules: readonly Rule[]): void {
  if (rules.length !== EXPECTED_RULE_IDS.length) {
    throw new RangeError(
      `Expected ${EXPECTED_RULE_IDS.length} registered rules, received ${rules.length}`,
    );
  }

  const ids = new Set<string>();
  const codes = new Set<string>();
  const whys = new Set<string>();
  for (let index = 0; index < rules.length; index += 1) {
    const rule = rules[index];
    if (typeof rule !== 'object' || rule === null) {
      throw new RangeError(`Expected RULES[${index}] to be a rule object`);
    }
    const expectedId = EXPECTED_RULE_IDS[index];
    if (rule.id !== expectedId) {
      throw new RangeError(
        `Expected RULES[${index}].id to be ${JSON.stringify(expectedId)}, received ${JSON.stringify(rule.id)}`,
      );
    }
    if (typeof rule.code !== 'string' || rule.code.trim().length === 0) {
      throw new RangeError(`Expected ${rule.id}.code to be a non-empty string`);
    }
    if (typeof rule.why !== 'string' || rule.why.trim().length === 0) {
      throw new RangeError(`Expected ${rule.id}.why to be a non-empty string`);
    }
    if (typeof rule.evaluate !== 'function') {
      throw new RangeError(`Expected ${rule.id}.evaluate to be a function`);
    }
    if (ids.has(rule.id)) {
      throw new RangeError(`Duplicate rule id ${JSON.stringify(rule.id)}`);
    }
    if (codes.has(rule.code)) {
      throw new RangeError(`Duplicate rule code ${JSON.stringify(rule.code)}`);
    }
    if (whys.has(rule.why)) {
      throw new RangeError(`Duplicate rule why for ${JSON.stringify(rule.id)}`);
    }
    ids.add(rule.id);
    codes.add(rule.code);
    whys.add(rule.why);
  }
}

assertCompleteRegistry(REGISTERED_RULES);

/** All 22 rules in id order R01…R22; frozen so no caller can reorder the registry. */
export const RULES: readonly Rule[] = Object.freeze(REGISTERED_RULES);
