import type { ReactElement } from 'react';

import { UI_TRANSLATION_EN } from '../ui/translation';

export default function NotFoundPage(): ReactElement {
  return (
    <section className="flex flex-col gap-2">
      <h1 className="text-2xl font-semibold glass-text">
        {UI_TRANSLATION_EN.common.notFoundHeading}
      </h1>
      <p className="text-base glass-muted dark:text-[var(--glass-text-muted)]">
        {UI_TRANSLATION_EN.common.notFoundBody}
      </p>
    </section>
  );
}
