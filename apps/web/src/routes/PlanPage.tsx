import { useEffect, useState, type ReactElement } from 'react';

import { deriveLocalDate } from '../import/activity';
import { ImportPanel, selectPlan } from '../import/ImportPanel';
import { matchActivities, type SessionMatch } from '../import/match';
import { MatchSummary } from '../import/MatchSummary';
import {
  getBrowserImportServices,
  ImportServicesProvider,
  useImportServices,
  type ImportServices,
} from '../import/services';

/**
 * The `/plan` route: the import section (file upload + manual entry) and the derived session
 * statuses.
 *
 * It keeps its page contract (REQ-F04-9, DR-75 item 10): exactly one level-1 heading reading
 * `Plan`, one shell main landmark, no anchor element and no new route or nav entry — the import
 * and manual-entry UI live here. The page is the composition root (DR-74 §C): it supplies the
 * store, the parser, the clock and the IANA zone through the `ImportServices` seam, so the
 * components below never construct one.
 *
 * "Missed on app open" is **derived on read** (REQ-F04-8, DR-75 item 4): the page loads the
 * activities and the plan, computes `matchActivities` with `today = deriveLocalDate(now(),
 * timeZone)`, and re-reads after every save. No status is written anywhere, so neither a plan nor
 * an activity record is ever mutated to carry one.
 */

export interface PlanPageProps {
  /** Injected services (tests); the browser wiring is the default. */
  services?: ImportServices;
}

const PAGE_PLACEHOLDER = 'Your training plan arrives in a later phase. No plan is generated yet.';
const MATCH_HEADING = 'Session matches';

export default function PlanPage({ services }: PlanPageProps = {}): ReactElement {
  const resolved = services ?? getBrowserImportServices();

  return (
    <section className="flex flex-col gap-3">
      <h1 className="text-2xl font-semibold">Plan</h1>
      <p className="text-base text-slate-700">{PAGE_PLACEHOLDER}</p>
      <ImportServicesProvider value={resolved}>
        <PlanScreen />
      </ImportServicesProvider>
    </section>
  );
}

function PlanScreen(): ReactElement {
  const { store, now, timeZone } = useImportServices();

  const [matches, setMatches] = useState<readonly SessionMatch[]>([]);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      const next = await readMatches();
      if (!cancelled) {
        setMatches(next);
      }
    })();

    return () => {
      cancelled = true;
    };
    // The services seam and the reload counter are the triggers; `now` is read through the
    // seam's clock, so a fresh function identity cannot re-trigger the read.
  }, [store, timeZone, reloadKey]);

  /**
   * Read the plan and the activities and derive the statuses.
   *
   * A store that cannot be read, or a zone that cannot be converted, leaves nothing to show: the
   * page stays usable and silent rather than inventing a status or echoing a storage error.
   */
  async function readMatches(): Promise<readonly SessionMatch[]> {
    try {
      const [activities, plans] = await Promise.all([store.listActivities(), store.listPlans()]);

      return matchActivities({
        plan: selectPlan(plans),
        activities,
        today: deriveLocalDate(now(), timeZone),
      });
    } catch {
      return [];
    }
  }

  /** A save re-reads the store and recomputes, instead of patching a status in place. */
  function afterSave(): void {
    setReloadKey((key) => key + 1);
  }

  return (
    <>
      <ImportPanel onSaved={afterSave} />

      <section className="flex flex-col gap-2 rounded border border-slate-200 bg-white p-4">
        <h2 className="text-lg font-semibold">{MATCH_HEADING}</h2>
        <MatchSummary matches={matches} />
      </section>
    </>
  );
}
