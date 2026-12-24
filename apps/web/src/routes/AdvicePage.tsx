import type { ReactElement } from 'react';

import { UI_TRANSLATION_EN } from '../ui/translation';

/** `/advice` stub: the rule-based Advice screen arrives in F03; no fake data and one h1. */
export default function AdvicePage(): ReactElement {
  return (
    <section className="flex flex-col gap-2">
      <h1 className="text-2xl font-semibold">{UI_TRANSLATION_EN.nav.advice}</h1>
      <p className="text-base text-slate-700 dark:text-slate-300">
        {UI_TRANSLATION_EN.common.arrivesInFeature.advice}
      </p>
    </section>
  );
}
