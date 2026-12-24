import type { ReactElement } from 'react';

import { UI_TRANSLATION_EN } from '../ui/translation';

/** `/strength` stub: the Strength log arrives in F04; no fake data and one h1. */
export default function StrengthPage(): ReactElement {
  return (
    <section className="flex flex-col gap-2">
      <h1 className="text-2xl font-semibold">{UI_TRANSLATION_EN.nav.strength}</h1>
      <p className="text-base text-slate-700 dark:text-slate-300">
        {UI_TRANSLATION_EN.common.arrivesInFeature.strength}
      </p>
    </section>
  );
}
