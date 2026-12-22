import type { Activity, Plan } from '@coach/shared';
import type { StorageAdapter } from '@coach/storage';

/**
 * The activity store: the one seam between the import UI and the local database (REQ-F01-7).
 *
 * It is a thin, dependency-injected wrapper over the Phase 5 `StorageAdapter` — activities are
 * written to the `activities` collection (laps stay embedded in the document, DR-75 item 1) and the
 * plan is read back for matching never mutated. Adapter rejections propagate unchanged: nothing is
 * swallowed, retried or logged, so the caller sees the real storage error.
 */
export interface ActivityStore {
  listActivities(): Promise<Activity[]>;
  saveActivity(activity: Activity): Promise<void>;
  listPlans(): Promise<Plan[]>;
}

export function createActivityStore(adapter: StorageAdapter): ActivityStore {
  return {
    async listActivities(): Promise<Activity[]> {
      // The adapter returns `SyncableRecord[]`; the collection only ever holds `Activity` records.
      return (await adapter.list('activities')) as Activity[];
    },

    async saveActivity(activity: Activity): Promise<void> {
      // Exactly one write per save; the adapter upserts by `id`.
      await adapter.write('activities', activity);
    },

    async listPlans(): Promise<Plan[]> {
      // Read-only: session status is derived on read and never stored (DR-75 item 4).
      return (await adapter.list('plans')) as Plan[];
    },
  };
}
