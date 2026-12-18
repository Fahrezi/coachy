/**
 * QA type probe (negative control): writes to the frozen contract must fail to
 * typecheck under `--strict` (readonly scalar property + readonly array).
 */
import { PLANNER_LIMITS } from '../../../../packages/planner/src/config';

PLANNER_LIMITS.maxTemplateBytes = 1;
PLANNER_LIMITS.paceTokens.push('tampered');
