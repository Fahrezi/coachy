import { describe, expect, it } from 'vitest';

import * as barrel from './index';
import { isTombstone as isTombstoneModule, mergeRecords as mergeRecordsModule } from './merge';
import { COLLECTION_NAMES as collectionNamesModule } from './types';

describe('@coach/storage public barrel', () => {
  it('re-exports the collection names', () => {
    expect(barrel.COLLECTION_NAMES).toBe(collectionNamesModule);
    expect([...barrel.COLLECTION_NAMES]).toEqual([
      'profile',
      'plans',
      'activities',
      'laps',
      'strength',
      'advice',
      'adjustments',
      'settings',
      'syncQueue',
    ]);
  });

  it('re-exports the merge helpers', () => {
    expect(barrel.isTombstone).toBe(isTombstoneModule);
    expect(barrel.mergeRecords).toBe(mergeRecordsModule);
  });

  it('exposes only the runtime contracts and no placeholder PACKAGE_NAME', () => {
    expect(Object.keys(barrel).sort()).toEqual(['COLLECTION_NAMES', 'isTombstone', 'mergeRecords']);
    expect('PACKAGE_NAME' in barrel).toBe(false);
  });
});
