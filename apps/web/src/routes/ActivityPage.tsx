import { useEffect, useState, type ReactElement } from 'react';
import { useParams } from 'react-router-dom';

import {
  AppServicesProvider,
  getBrowserAppServices,
  useOptionalAppServices,
  type AppServices,
} from '../app/services';
import { ActivityDetail } from '../dashboard/ActivityDetail';
import { LoadingLine } from '../ui/states';
import { UI_TRANSLATION_EN } from '../ui/translation';

/**
 * The `/activity/:activityId` route (REQ-F04-3): one `h1`, services resolved from the provider
 * or the injected prop (the browser wiring is built in an effect, never in a render body), and
 * the Activity detail body. A missing id renders the same honest not-found line as an unknown
 * one; the page never builds a mocked activity.
 */
export interface ActivityPageProps {
  /** Injected app services (tests); the provider/browser wiring is the default (DR-110 A). */
  readonly services?: AppServices;
}

export default function ActivityPage({ services }: ActivityPageProps = {}): ReactElement {
  const { activityId } = useParams<{ activityId: string }>();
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
  const hasId = typeof activityId === 'string' && activityId !== '';

  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold text-[var(--foreground)] dark:text-[var(--foreground)]">
        {UI_TRANSLATION_EN.common.activityHeading}
      </h1>
      {!hasId ? (
        <p
          role="status"
          className="text-base text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]"
        >
          {UI_TRANSLATION_EN.activity.notFound}
        </p>
      ) : resolved === null ? (
        <LoadingLine />
      ) : (
        <AppServicesProvider services={resolved}>
          <ActivityDetail activityId={activityId} services={resolved} />
        </AppServicesProvider>
      )}
    </section>
  );
}
