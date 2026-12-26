import { useEffect, useState, type ReactElement } from 'react';

import {
  AppServicesProvider,
  getBrowserAppServices,
  useOptionalAppServices,
  type AppServices,
} from '../app/services';
import { TrendsScreen } from '../dashboard/TrendsScreen';
import { LoadingLine } from '../ui/states';
import { UI_TRANSLATION_EN } from '../ui/translation';

/**
 * The `/trends` route (REQ-F04-5, REQ-F04-6): one `h1`, services resolved from the provider or
 * the injected prop (the browser wiring is built in an effect, never in a render body), and the
 * Trends screen with its five base displays and five 7E review displays.
 */
export interface TrendsPageProps {
  /** Injected app services (tests); the provider/browser wiring is the default (DR-110 A). */
  readonly services?: AppServices;
}

export default function TrendsPage({ services }: TrendsPageProps = {}): ReactElement {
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
        {UI_TRANSLATION_EN.nav.trends}
      </h1>
      {resolved === null ? (
        <LoadingLine />
      ) : (
        <AppServicesProvider services={resolved}>
          <TrendsScreen services={resolved} />
        </AppServicesProvider>
      )}
    </section>
  );
}
