/**
 * Core storage contracts shared by every StorageAdapter implementation
 * (Local/Dexie in Phase 5, Drive in Phase 13, FileExport in Phase 5).
 *
 * Pure module: no I/O, no clock, no randomness.
 */
export type CollectionName =
  | 'profile'
  | 'plans'
  | 'activities'
  | 'laps'
  | 'strength'
  | 'advice'
  | 'adjustments'
  | 'settings'
  | 'syncQueue'
  | 'runReviews'
  | 'strengthReviews'
  | 'followUps'
  | 'weeklyReviews'
  | 'drafts';

/**
 * The nine Phase 4 collections, in the contracted order, followed by the five
 * review tables of Review §7A in their contracted order (DR-03, DR-67).
 */
export const COLLECTION_NAMES: readonly CollectionName[] = Object.freeze([
  'profile',
  'plans',
  'activities',
  'laps',
  'strength',
  'advice',
  'adjustments',
  'settings',
  'syncQueue',
  'runReviews',
  'strengthReviews',
  'followUps',
  'weeklyReviews',
  'drafts',
]);

/** The five review collections this phase adds, in the contracted order. */
export const REVIEW_COLLECTION_NAMES: readonly CollectionName[] = Object.freeze([
  'runReviews',
  'strengthReviews',
  'followUps',
  'weeklyReviews',
  'drafts',
]);

/** Minimal record envelope every adapter stores. */
export interface SyncableRecord {
  id: string;
  schemaVersion: number;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

/** The minimum `mergeRecords` needs; any `SyncableRecord` is assignable to it. */
export interface MergeableRecord {
  id: string;
  updatedAt: string;
  deletedAt: string | null;
}

/** Optional filters for `StorageAdapter.list`. */
export interface ListQuery {
  ids?: string[];
  updatedSince?: string;
  includeDeleted?: boolean;
  limit?: number;
  offset?: number;
}

/** Change notification delivered to `StorageAdapter.onChange` subscribers. */
export interface StorageChange {
  collection: CollectionName;
  id: string;
  type: 'write' | 'delete';
}

/** Export container: one record array per collection plus integrity metadata. */
export interface ExportBlob {
  schemaVersion: number;
  exportedAt: string;
  checksum: string;
  collections: Record<CollectionName, SyncableRecord[]>;
}

/** Dry-run summary returned by `StorageAdapter.import`. */
export interface ImportResult {
  added: number;
  updated: number;
  deleted: number;
  skipped: number;
}
