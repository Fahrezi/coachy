import type Dexie from 'dexie';

import { STORAGE_MIGRATIONS } from './migrations';
import { COLLECTION_NAMES, type CollectionName } from './types';

/** Default database name of the local (Dexie) adapter. */
export const STORAGE_DB_NAME = 'coach-app';

/** Highest schema version this build knows about (`DR-67`: v2 adds the five review tables). */
export const STORAGE_SCHEMA_VERSION = 2;

/** Lowest schema version that carries an upgrade function (`v1` has nothing to upgrade from). */
const FIRST_UPGRADABLE_VERSION = 2;

/**
 * Index string shared by every store: `id` is the primary key, `updatedAt` and
 * `deletedAt` are the two indexes the date-range and visibility filters need.
 * No compound index and no extra table (`DR-66`).
 */
const STORE_INDEXES = 'id, updatedAt, deletedAt';

/**
 * The nine Phase 4 collections exactly as version `1` declared them. Spelled
 * out rather than derived, so a later reordering of `COLLECTION_NAMES` cannot
 * silently change what version `1` means.
 */
const BASE_COLLECTION_NAMES = [
  'profile',
  'plans',
  'activities',
  'laps',
  'strength',
  'advice',
  'adjustments',
  'settings',
  'syncQueue',
] as const satisfies readonly CollectionName[];

function buildStores(names: readonly CollectionName[]): Readonly<Record<CollectionName, string>> {
  const stores: Partial<Record<CollectionName, string>> = {};
  for (const name of names) {
    stores[name] = STORE_INDEXES;
  }
  return Object.freeze(stores as Record<CollectionName, string>);
}

/**
 * Store definitions per schema version. Version `1` holds exactly the nine
 * Phase 4 collections; version `2` adds the five review tables. Later versions
 * may only add stores (never drop, rename or reorder one).
 */
export const STORAGE_STORES_BY_VERSION: Readonly<
  Record<number, Readonly<Record<CollectionName, string>>>
> = Object.freeze({
  1: buildStores(BASE_COLLECTION_NAMES),
  2: buildStores(COLLECTION_NAMES),
});

/** Versions already registered per `Dexie` instance (idempotency, no leaks). */
const APPLIED_VERSIONS = new WeakMap<Dexie, Set<number>>();

function invalidVersion(version: string, expectation: string): RangeError {
  return new RangeError(`storage: STORAGE_MIGRATIONS version "${version}" ${expectation}`);
}

function missingStoreMap(version: number): RangeError {
  return new RangeError(`storage: missing store map for schema version ${version}`);
}

/**
 * Validate the frozen migration registry and the store maps before a single
 * version descriptor is registered, so a broken registry can never leave a
 * half-applied schema behind (`DR-67`).
 *
 * Keys are the target version: an integer `> 1` (v1 has nothing to upgrade
 * from) and `<= STORAGE_SCHEMA_VERSION` (no orphan migration is ever skipped),
 * with a function value and a store map for that version.
 */
function assertRegistry(): void {
  for (const [rawKey, migration] of Object.entries(STORAGE_MIGRATIONS)) {
    const version = Number(rawKey);
    if (!Number.isInteger(version) || version <= 1) {
      throw invalidVersion(rawKey, 'is invalid (expected an integer version > 1)');
    }
    if (version > STORAGE_SCHEMA_VERSION) {
      throw invalidVersion(
        rawKey,
        `exceeds STORAGE_SCHEMA_VERSION ${STORAGE_SCHEMA_VERSION} (no such schema version)`,
      );
    }
    if (STORAGE_STORES_BY_VERSION[version] === undefined) {
      throw missingStoreMap(version);
    }
    if (typeof migration !== 'function') {
      throw invalidVersion(rawKey, 'must map to an upgrade function');
    }
  }

  for (let version = FIRST_UPGRADABLE_VERSION; version <= STORAGE_SCHEMA_VERSION; version += 1) {
    if (STORAGE_STORES_BY_VERSION[version] === undefined) {
      throw missingStoreMap(version);
    }
  }
}

/**
 * Register every known schema version on `db`, in ascending order, chaining the
 * matching `STORAGE_MIGRATIONS` upgrade function when one exists.
 *
 * Throws a `RangeError` naming the offending version when the registry or the
 * store map is inconsistent; nothing is registered in that case.
 *
 * Idempotent: each version is registered at most once per `Dexie` instance, so
 * calling this twice (or after a later `STORAGE_SCHEMA_VERSION` is added) only
 * registers the versions that are still missing.
 */
export function applySchema(db: Dexie): void {
  assertRegistry();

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
