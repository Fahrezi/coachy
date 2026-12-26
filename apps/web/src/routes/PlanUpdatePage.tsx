import type { ReactElement } from 'react';
import { Link } from 'react-router-dom';

import { AppServicesProvider, useOptionalAppServices, type AppServices } from '../app/services';
import { useResource } from '../app/useResource';
import { Card } from '../components/ui/card';
import { PlanUpdateWizard } from '../planUpdate/PlanUpdateWizard';
import { loadPlanUpdateRecords } from '../planUpdate/service';
import { ErrorLine, LoadingLine } from '../ui/states';
import { UI_TRANSLATION_EN } from '../ui/translation';

const TEXT = UI_TRANSLATION_EN.planUpdate;

export interface PlanUpdatePageProps {
  /** Injected app services (tests); the provider value is the default. */
  readonly services?: AppServices;
}

function PlanUpdateScreen({ services }: { readonly services: AppServices }): ReactElement {
  const resource = useResource(loadPlanUpdateRecords, [services]);

  if (resource.status === 'loading') {
    return <LoadingLine text={TEXT.loading} />;
  }

  if (resource.status === 'error' || resource.data === null) {
    return <ErrorLine onRetry={resource.reload} text={TEXT.loadError} retryLabel={TEXT.retry} />;
  }

  if (resource.data.plan === null) {
    return (
      <Card className="flex flex-col gap-3 p-4">
        <p className="text-base text-[var(--foreground)]">{TEXT.noPlan}</p>
        <Link
          to="/onboarding"
          className="inline-flex min-h-11 items-center self-start rounded-md px-3 text-sm font-medium text-[var(--primary-strong)] hover:bg-[var(--muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
        >
          {TEXT.openOnboarding}
        </Link>
      </Card>
    );
  }

  return <PlanUpdateWizard services={services} records={resource.data} />;
}

export default function PlanUpdatePage({ services }: PlanUpdatePageProps = {}): ReactElement {
  const context = useOptionalAppServices();
  const resolved = services ?? context;

  return (
    <section aria-labelledby="plan-update-heading" className="flex flex-col gap-4">
      <h1 id="plan-update-heading" className="text-2xl font-semibold tracking-tight">
        {TEXT.heading}
      </h1>
      {resolved === null ? (
        <p className="text-base text-[var(--muted-foreground)]">{TEXT.missingServices}</p>
      ) : (
        <AppServicesProvider services={resolved}>
          <PlanUpdateScreen services={resolved} />
        </AppServicesProvider>
      )}
    </section>
  );
}
