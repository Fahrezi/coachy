import type { ReactElement } from 'react';

import { UI_TRANSLATION_EN } from '../ui/translation';
import { TodaySessionCard, type TodaySessionCardProps } from './TodaySessionCard';

/**
 * Compatibility wrapper for the former Phase 9 Today section. The Today/next session card moved
 * to `TodaySessionCard` (Phase 13 Task 5); the export stays so existing screen and source pins
 * keep working, and it supplies the translated section heading.
 */
export type TodaySectionProps = TodaySessionCardProps;

export function TodaySection(props: TodaySectionProps): ReactElement {
  return <TodaySessionCard {...props} heading={UI_TRANSLATION_EN.dashboard.todayHeading} />;
}
