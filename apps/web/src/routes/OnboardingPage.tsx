import type { ReactElement } from 'react';

import { UI_TRANSLATION_EN } from '../ui/translation';

/** `/onboarding` stub: the wizard arrives in F02; no fake data and one h1. */
export default function OnboardingPage(): ReactElement {
  return (
    <section className="flex flex-col gap-2">
      <h1 className="text-2xl font-semibold">{UI_TRANSLATION_EN.common.onboardingHeading}</h1>
      <p className="text-base text-slate-700 dark:text-slate-300">
        {UI_TRANSLATION_EN.common.arrivesInFeature.onboarding}
      </p>
    </section>
  );
}
