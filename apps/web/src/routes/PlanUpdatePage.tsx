import type { ReactElement } from 'react';
import { Link } from 'react-router-dom';

import { Card } from '../components/ui/card';
import { UI_TRANSLATION_EN } from '../ui/translation';

export default function PlanUpdatePage(): ReactElement {
  const text = UI_TRANSLATION_EN.planUpdate;

  return (
    <section aria-labelledby="plan-update-heading" className="flex flex-col gap-4">
      <h1 id="plan-update-heading" className="text-2xl font-semibold tracking-tight">
        {text.heading}
      </h1>
      <Card className="p-4">
        <p className="text-base text-[var(--foreground)]">{text.intro}</p>
        <p className="mt-2 text-sm text-[var(--muted-foreground)]">{text.comingSoon}</p>
      </Card>
      <Link
        to="/plan"
        className="inline-flex min-h-11 items-center self-start rounded-md px-3 text-sm font-medium text-[var(--primary-strong)] hover:bg-[var(--muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
      >
        {text.backToPlan}
      </Link>
    </section>
  );
}
