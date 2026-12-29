import { useEffect, useState, type ReactElement } from 'react';
import { useInRouterContext, useSearchParams } from 'react-router-dom';

import {
  AppServicesProvider,
  getBrowserAppServices,
  useOptionalAppServices,
  type AppServices,
} from '../app/services';
import { TrendsScreen, type TrendsTab } from '../dashboard/TrendsScreen';
import { LoadingLine } from '../ui/states';
import { UI_TRANSLATION_EN } from '../ui/translation';

const TAB_QUERY_KEY = 'tab';

function parseTrendsTab(value: string | null): TrendsTab {
  return value === 'fitness' || value === 'recovery' ? value : 'training';
}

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
  const inRouter = useInRouterContext();

  return inRouter ? (
    <RouterTrendsPage services={services} />
  ) : (
    <TrendsPageContent services={services} />
  );
}

function RouterTrendsPage({ services }: TrendsPageProps): ReactElement {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = parseTrendsTab(searchParams.get(TAB_QUERY_KEY));

  return (
    <TrendsPageContent
      services={services}
      initialTab={initialTab}
      onTabChange={(tab) => {
        setSearchParams(
          (previous) => {
            const next = new URLSearchParams(previous);
            if (tab === 'training') {
              next.delete(TAB_QUERY_KEY);
            } else {
              next.set(TAB_QUERY_KEY, tab);
            }
            return next;
          },
          { replace: true },
        );
      }}
    />
  );
}

function TrendsPageContent({
  services,
  initialTab,
  onTabChange,
}: TrendsPageProps & {
  readonly initialTab?: TrendsTab;
  readonly onTabChange?: (tab: TrendsTab) => void;
}): ReactElement {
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
      <h1 className="text-2xl font-semibold text-[var(--foreground)]">
        {UI_TRANSLATION_EN.nav.trends}
      </h1>
      {resolved === null ? (
        <LoadingLine />
      ) : (
        <AppServicesProvider services={resolved}>
          <TrendsScreen
            services={resolved}
            initialTab={initialTab}
            onTabChange={onTabChange}
          />
        </AppServicesProvider>
      )}
    </section>
  );
}
