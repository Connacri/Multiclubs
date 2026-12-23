import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_DATA_COLLECTIONS,
  CONFIRM_FORCE_WIPE_PHRASE,
  FOUNDER_AUDIT_COLLECTIONS,
  SUBCOLLECTION_GROUP_NAMES,
  canTriggerFounderForceWipe,
  deleteBatchWithForceFallback,
  getCollectionsToWipe,
} from './founderWipe';

describe('founderWipe — force delete all Firestore collections', () => {
  it('includes platform_config, users, and admins in exact order and optionally appends audit logs', () => {
    const standard = getCollectionsToWipe({ includeAuditLogs: false });
    assert.ok(standard.includes('platform_config'));
    assert.ok(!standard.includes('founder_audit_logs'));
    assert.ok(!standard.includes('platform_catalog_audit'));
    assert.equal(standard[standard.length - 2], 'users');
    assert.equal(standard[standard.length - 1], 'admins');

    const full = getCollectionsToWipe({ includeAuditLogs: true });
    assert.equal(full.length, ALL_DATA_COLLECTIONS.length + FOUNDER_AUDIT_COLLECTIONS.length);
    assert.ok(full.includes('founder_audit_logs'));
    assert.ok(full.includes('platform_catalog_audit'));
    assert.equal(full[full.length - 1], 'admins');
    assert.ok(full.indexOf('founder_audit_logs') < full.indexOf('admins'));
    assert.deepEqual(SUBCOLLECTION_GROUP_NAMES, ['items', 'memberships', 'private']);
  });

  it('requires verified primary Founder and exact confirmation phrase', () => {
    assert.equal(
      canTriggerFounderForceWipe({
        isPrimaryAdmin: false,
        confirmPhrase: CONFIRM_FORCE_WIPE_PHRASE,
        wiping: false,
      }),
      false
    );
    assert.equal(
      canTriggerFounderForceWipe({
        isPrimaryAdmin: true,
        confirmPhrase: 'supprimer',
        wiping: false,
      }),
      false
    );
    assert.equal(
      canTriggerFounderForceWipe({
        isPrimaryAdmin: true,
        confirmPhrase: '  supprimer tout  ',
        wiping: false,
      }),
      true
    );
    assert.equal(
      canTriggerFounderForceWipe({
        isPrimaryAdmin: true,
        confirmPhrase: CONFIRM_FORCE_WIPE_PHRASE,
        wiping: true,
      }),
      false
    );
  });

  it('falls back to per-document force deletion when a batch fails on one bad doc', async () => {
    const removed: string[] = [];
    const result = await deleteBatchWithForceFallback({
      items: ['d1', 'bad', 'd3'],
      commitBatch: async () => {
        throw new Error('permission-denied on bad');
      },
      deleteOne: async (id) => {
        if (id === 'bad') throw new Error('still denied');
        removed.push(id);
      },
      isQuotaError: () => false,
    });

    assert.deepEqual(removed, ['d1', 'd3']);
    assert.equal(result.deleted, 2);
    assert.equal(result.failed, 1);
    assert.equal(result.abortedByQuota, false);
  });

  it('aborts immediately on quota errors without issuing per-document retries', async () => {
    let singleCalls = 0;
    const result = await deleteBatchWithForceFallback({
      items: ['d1', 'd2', 'd3'],
      commitBatch: async () => {
        throw new Error('Quota exceeded');
      },
      deleteOne: async () => {
        singleCalls += 1;
      },
      isQuotaError: (err) => String(err).includes('Quota exceeded'),
    });

    assert.equal(singleCalls, 0);
    assert.equal(result.deleted, 0);
    assert.equal(result.failed, 3);
    assert.equal(result.abortedByQuota, true);
  });
});
