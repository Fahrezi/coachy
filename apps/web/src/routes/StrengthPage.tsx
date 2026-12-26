import { useEffect, useState, type ReactElement } from 'react';

import {
  AppServicesProvider,
  getBrowserAppServices,
  useOptionalAppServices,
  type AppServices,
} from '../app/services';
import { StrengthLog } from '../dashboard/StrengthLog';
import { LoadingLine } from '../ui/states';
import { UI_TRANSLATION_EN } from '../ui/translation';

/**
 * The `/strength` route (REQ-F04-4): one `h1`, services resolved from the provider or the
 * injected prop (the browser wiring is built in an effect). The body is the Strength log: the
 * A/B/C templates, the planned strength sessions and the recent strength sessions, each linking
 * into the existing `/reviews?strength=<id>` screen. No second strength form exists here.
 */
export interface StrengthPageProps {
  /** Injected app services (tests); the provider/browser wiring is the default (DR-110 A). */
  readonly services?: AppServices;
}

export default function StrengthPage({ services }: StrengthPageProps = {}): ReactElement {
  const context = useOptionalAppServices();
  const provided = services ?? context;
  const browserOwned = provided === null;
  const [browser, setBrowser] = useState<AppServices | null>(null);

  useEffect(() => {
    if (!browserOwned) {
      return;
    }

    setBrowser(getBrowserAppServices());
  }, [browserOwned]);

  const resolved = provided ?? browser;

  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold text-[var(--foreground)] dark:text-[var(--foreground)]">
        {UI_TRANSLATION_EN.nav.strength}
      </h1>
      {resolved === null ? (
        <LoadingLine />
      ) : (
        <AppServicesProvider services={resolved}>
          <StrengthLog services={resolved} />
        </AppServicesProvider>
      )}
    </section>
  );
}
