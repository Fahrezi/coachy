/**
 * Phase 11 F03 — cross-process determinism entry (AC-F03-8; REQ-F03-5).
 *
 * Run by `f03-determinism-cross-process.test.mjs` through vite-node in two separate Node
 * processes with different host TZ env values. Prints one JSON line:
 * - sha256 of the generated demo dataset (every record, every id);
 * - sha256 of the app-path `evaluate(buildEvaluateContext(...))` output at three fixed
 *   `now` dates (rule ids, advice messages/links, draft params/targets and ordering).
 */
import { createHash } from 'node:crypto';

import { evaluate } from '@coach/coach-engine';

import { buildEvaluateContext, loadEngineRecords } from '../../../apps/web/src/advice/context';
import {
  ACTION_TODAY,
  CLEAN_TODAY,
  DEMO_NOW,
  DEMO_TODAY,
  freshDemoData,
  makeServices,
  nowOn,
  seededDemo,
} from './f03-fixtures';

function sha256(text: string): string {
  return createHash('sha256').update(text, 'utf8').digest('hex');
}

async function main(): Promise<void> {
  const dataset = freshDemoData();
  const { harness } = await seededDemo(DEMO_NOW);
  const loaded = await loadEngineRecords(makeServices(harness, DEMO_NOW));

  const dates = [CLEAN_TODAY, ACTION_TODAY, DEMO_TODAY];
  const outputs = dates.map((date) => {
    const context = buildEvaluateContext(makeServices(harness, nowOn(date)), loaded);
    const result = evaluate(null, context);
    return {
      date,
      advice: result.advice,
      adjustments: result.adjustments,
      order: result.advice.map((advice) => advice.ruleId),
    };
  });

  const adviceRuleIds = [
    ...new Set(outputs.flatMap((output) => output.advice.map((advice) => advice.ruleId))),
  ].sort();
  const draftRuleIds = [
    ...new Set(outputs.flatMap((output) => output.adjustments.map((draft) => draft.ruleId ?? ''))),
  ].sort();

  console.log(
    JSON.stringify({
      datasetHash: sha256(JSON.stringify(dataset)),
      outputsHash: sha256(JSON.stringify(outputs)),
      adviceRuleIds,
      draftRuleIds,
      orderHashes: outputs.map((output) => sha256(JSON.stringify(output.order))),
      activityId: dataset.activities[0]?.id ?? null,
      planId: dataset.plan.id,
    }),
  );
}

void main();
