/**
 * Phase 11 F03 — rule matrix R01–R22 fires on the 12-week demo data through the app's
 * engine path (AC-F03-2; REQ-F03-4; DR-133 B1).
 *
 * Every named case scans the `loadEngineRecords` -> `buildEvaluateContext` -> `evaluate`
 * path across every plan date of the seeded demo dataset and requires:
 * - the rule id is present in the engine output;
 * - an advice line (or, for the draft-only strength rules R18/R19/R20, a matching draft) that
 *   names a concrete session/date/activity the dataset owns;
 * - the rule's own severity and registry `why` are present (registry `why` for drafts).
 */
import { describe, expect, it } from 'vitest';

import {
  RULE_FIRE_META,
  RULE_IDS,
  adviceOwnedBy,
  demoData,
  draftOwnedBy,
  ruleEvidence,
  ruleOf,
} from './f03-fixtures';

describe('AC-F03-2 — every rule R01–R22 fires on the 12-week demo data', () => {
  for (const ruleId of RULE_IDS) {
    it(`${ruleId} fires with its own severity/why and an owned session or date`, async () => {
      const evidence = await ruleEvidence();
      const entry = evidence.byRule.get(ruleId);
      const meta = RULE_FIRE_META[ruleId];
      const data = demoData();
      const registry = ruleOf(ruleId);

      expect(meta, `fixture: no metadata for ${ruleId}`).toBeDefined();
      expect(entry, `${ruleId} did not fire across the 12-week demo dataset`).toBeDefined();
      expect(registry.why.length).toBeGreaterThan(0);

      if (meta.advice) {
        expect(entry?.advice.length ?? 0, `${ruleId} advice line`).toBeGreaterThan(0);

        const owned = (entry?.advice ?? []).filter((item) => adviceOwnedBy(item.advice, data));
        expect(
          owned.length,
          `${ruleId} must name a concrete session/date/activity the demo data owns`,
        ).toBeGreaterThan(0);

        const own = owned.filter(
          (item) =>
            meta.severities.includes(item.advice.severity) &&
            item.advice.why === registry.why &&
            item.advice.message.length > 0,
        );
        expect(
          own.length,
          `${ruleId} must carry its own severity ${JSON.stringify(meta.severities)} and registry why`,
        ).toBeGreaterThan(0);
      } else {
        expect(entry?.advice.length ?? 0, `${ruleId} is a draft-only rule`).toBe(0);
        expect(entry?.drafts.length ?? 0, `${ruleId} draft proposal`).toBeGreaterThan(0);

        const owned = (entry?.drafts ?? []).filter((item) => draftOwnedBy(item.draft, data));
        expect(
          owned.length,
          `${ruleId} must target a plan week/session/exercise the demo data owns`,
        ).toBeGreaterThan(0);

        const own = owned.filter(
          (item) =>
            item.draft.type === meta.draftType &&
            item.draft.ruleId === ruleId &&
            item.draft.reason.length > 0,
        );
        expect(
          own.length,
          `${ruleId} must carry its own draft type ${String(meta.draftType)} and a reason`,
        ).toBeGreaterThan(0);
      }
    });
  }

  it('covers all 22 rule ids R01…R22 and no unregistered rule id across the dataset', async () => {
    const evidence = await ruleEvidence();
    const fired = [...evidence.firedRuleIds].sort();

    expect(fired).toStrictEqual([...RULE_IDS]);
    expect(fired.filter((id) => !RULE_IDS.includes(id as (typeof RULE_IDS)[number]))).toStrictEqual(
      [],
    );

    const adviceIds = [...evidence.adviceRuleIds].sort();
    const draftIds = [...evidence.draftRuleIds].sort();
    expect([...new Set([...adviceIds, ...draftIds])].sort()).toStrictEqual([...RULE_IDS]);
  });
});
