import { useEffect, useState, type ReactElement } from 'react';

import {
  AppServicesProvider,
  getBrowserAppServices,
  useOptionalAppServices,
  type AppServices,
} from '../app/services';
import { OnboardingWizard } from '../onboarding/OnboardingWizard';
import { LoadingLine } from '../ui/states';
import { UI_TRANSLATION_EN } from '../ui/translation';

/**
 * The `/onboarding` route (REQ-F02-1 .. REQ-F02-9): the six-step wizard, one h1, services
 * resolved from context/prop or built in an effect (never in a render body).
 */
export interface OnboardingPageProps {
  /** Injected app services (tests); the provider/browser wiring is the default (DR-110 A). */
  readonly services?: AppServices;
}

export default function OnboardingPage({ services }: OnboardingPageProps = {}): ReactElement {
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
        {UI_TRANSLATION_EN.common.onboardingHeading}
      </h1>
      {resolved === null ? (
        <LoadingLine />
      ) : (
        <AppServicesProvider services={resolved}>
          <OnboardingWizard services={resolved} />
        </AppServicesProvider>
      )}
    </section>
  );
}
