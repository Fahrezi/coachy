import type { ReactElement } from 'react';
import { useParams } from 'react-router-dom';

import { UI_TRANSLATION_EN } from '../ui/translation';

/**
 * `/activity/:activityId` stub: the Activity detail screen arrives in F04.
 *
 * This build renders no activities, so every id is unknown: the page states the stub line and one
 * honest not-found line, never fake data and never a crash.
 */
export default function ActivityPage(): ReactElement {
  const { activityId } = useParams<{ activityId: string }>();
  const hasId = typeof activityId === 'string' && activityId !== '';

  return (
    <section className="flex flex-col gap-2">
      <h1 className="text-2xl font-semibold">{UI_TRANSLATION_EN.common.activityHeading}</h1>
      <p className="text-base text-slate-700 dark:text-slate-300">
        {UI_TRANSLATION_EN.common.arrivesInFeature.activity}
      </p>
      {hasId ? (
        <p role="status" className="text-base text-slate-700 dark:text-slate-300">
          {UI_TRANSLATION_EN.common.activityUnknown}
        </p>
      ) : null}
    </section>
  );
}
