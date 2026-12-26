import type { ReactElement } from 'react';

import { UI_TRANSLATION_EN } from '../ui/translation';

export default function NotFoundPage(): ReactElement {
  return (
    <section className="flex flex-col gap-2">
      <h1 className="text-2xl font-semibold text-[var(--foreground)]">
        {UI_TRANSLATION_EN.common.notFoundHeading}
      </h1>
      <p className="text-base text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
        {UI_TRANSLATION_EN.common.notFoundBody}
      </p>
    </section>
  );
}
