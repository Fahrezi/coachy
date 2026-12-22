import type { ReactElement } from 'react';

import { ImportPanel } from '../import/ImportPanel';
import { getBrowserImportServices, ImportServicesProvider } from '../import/services';

/**
 * The `/plan` route. The import UI lives here (no new route, no new nav entry, `h1` stays `Plan`,
 * DR-75 item 10) and receives its store, worker parser, clock and timezone from the route's
 * provider, so the components below never construct one themselves (REQ-F03-3).
 */
export default function PlanPage(): ReactElement {
  return (
    <section className="flex flex-col gap-3">
      <h1 className="text-2xl font-semibold">Plan</h1>
      <p className="text-base text-slate-700">
        Your training plan arrives in a later phase. No plan is generated yet.
      </p>
      <ImportServicesProvider value={getBrowserImportServices()}>
        <ImportPanel />
      </ImportServicesProvider>
    </section>
  );
}
