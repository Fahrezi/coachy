import type Dexie from 'dexie';

import { STORAGE_MIGRATIONS } from './migrations';
import { COLLECTION_NAMES, type CollectionName } from './types';

/** Default database name of the local (Dexie) adapter. */
export const STORAGE_DB_NAME = 'coach-app';

/** Highest schema version this build knows about; F02 raises it to 2. */
export const STORAGE_SCHEMA_VERSION = 1;

/**
 * Index string shared by every store: `id` is the primary key, `updatedAt` and
 * `deletedAt` are the two indexes the date-range and visibility filters need.
 * No compound index and no extra table (`DR-66`).
 */
const STORE_INDEXES = 'id, updatedAt, deletedAt';

function buildBaseStores(): Readonly<Record<CollectionName, string>> {
  const stores: Partial<Record<CollectionName, string>> = {};
  for (const name of COLLECTION_NAMES) {
    stores[name] = STORE_INDEXES;
  }
  return Object.freeze(stores as Record<CollectionName, string>);
}

/**
 * Store definitions per schema version. Version `1` holds exactly the nine
 * Phase 4 collections; later versions may only add stores (never drop, rename
 * or reorder one).
 */
export const STORAGE_STORES_BY_VERSION: Readonly<
  Record<number, Readonly<Record<CollectionName, string>>>
> = Object.freeze({ 1: buildBaseStores() });

/** Versions already registered per `Dexie` instance (idempotency, no leaks). */
const APPLIED_VERSIONS = new WeakMap<Dexie, Set<number>>();

/**
 * Register every known schema version on `db`, in ascending order, chaining the
 * matching `STORAGE_MIGRATIONS` upgrade function when one exists.
 *
 * Idempotent: each version is registered at most once per `Dexie` instance, so
 * calling this twice (or after a later `STORAGE_SCHEMA_VERSION` is added) only
 * registers the versions that are still missing.
 */
export function applySchema(db: Dexie): void {
  let appliedVersions = APPLIED_VERSIONS.get(db);
  if (appliedVersions === undefined) {
    appliedVersions = new Set<number>();
    APPLIED_VERSIONS.set(db, appliedVersions);
  }

  for (let version = 1; version <= STORAGE_SCHEMA_VERSION; version += 1) {
    if (appliedVersions.has(version)) {
      continue;
    }
    const stores = STORAGE_STORES_BY_VERSION[version];
    if (stores === undefined) {
      continue;
    }
    const descriptor = db.version(version).stores({ ...stores });
    const migration = STORAGE_MIGRATIONS[version];
    if (migration !== undefined) {
      descriptor.upgrade(migration);
    }
    appliedVersions.add(version);
  }
}
