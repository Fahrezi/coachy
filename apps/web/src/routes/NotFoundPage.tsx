import type { ReactElement } from 'react';

import { UI_TRANSLATION_EN } from '../ui/translation';

export default function NotFoundPage(): ReactElement {
  return (
    <section className="flex flex-col gap-2">
      <h1 className="text-2xl font-semibold">{UI_TRANSLATION_EN.common.notFoundHeading}</h1>
      <p className="text-base text-slate-700 dark:text-slate-300">
        {UI_TRANSLATION_EN.common.notFoundBody}
      </p>
    </section>
  );
}
