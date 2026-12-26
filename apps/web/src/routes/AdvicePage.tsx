import { useEffect, useState, type ReactElement } from 'react';

import {
  AppServicesProvider,
  getBrowserAppServices,
  useOptionalAppServices,
  type AppServices,
} from '../app/services';
import { AdviceScreen } from '../dashboard/AdviceScreen';
import { LoadingLine } from '../ui/states';
import { UI_TRANSLATION_EN } from '../ui/translation';

/**
 * The `/advice` route (REQ-F03-7): the rule-based Advice tab — every stored advice record with
 * its rule `why`, the linked session/activity title and, below, the adjustments with
 * Accept / Reject / Undo and their diffs. One `h1`; services come from the provider/prop or are
 * built in an effect (never in a render body).
 */
export interface AdvicePageProps {
  /** Injected app services (tests); the provider/browser wiring is the default (DR-110 A). */
  readonly services?: AppServices;
}

export default function AdvicePage({ services }: AdvicePageProps = {}): ReactElement {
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
        {UI_TRANSLATION_EN.nav.advice}
      </h1>
      {resolved === null ? (
        <LoadingLine />
      ) : (
        <AppServicesProvider services={resolved}>
          <AdviceScreen services={resolved} />
        </AppServicesProvider>
      )}
    </section>
  );
}
