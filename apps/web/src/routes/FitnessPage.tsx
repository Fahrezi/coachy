import { useEffect, useState, type ReactElement } from 'react';

import {
  AppServicesProvider,
  getBrowserAppServices,
  useOptionalAppServices,
  type AppServices,
} from '../app/services';
import { FitnessScreen } from '../fitness/FitnessScreen';
import { LoadingLine } from '../ui/states';
import { UI_TRANSLATION_EN } from '../ui/translation';

/**
 * The `/fitness` route (REQ-F02-10, REQ-F02-12): edit results and profile, preview a
 * re-baseline, one h1, services resolved from context/prop or built in an effect.
 */
export interface FitnessPageProps {
  /** Injected app services (tests); the provider/browser wiring is the default (DR-110 A). */
  readonly services?: AppServices;
}

export default function FitnessPage({ services }: FitnessPageProps = {}): ReactElement {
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
        {UI_TRANSLATION_EN.nav.fitness}
      </h1>
      {resolved === null ? (
        <LoadingLine />
      ) : (
        <AppServicesProvider services={resolved}>
          <FitnessScreen services={resolved} />
        </AppServicesProvider>
      )}
    </section>
  );
}
