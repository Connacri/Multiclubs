/**
 * Canonical manifest and pure helper logic for Founder-only force deletion
 * of all Firestore collections and subcollections.
 */

export const CONFIRM_FORCE_WIPE_PHRASE = 'SUPPRIMER TOUT';

/**
 * All root data collections managed by PulseClub.
 * `users` and `admins` are intentionally placed at the end so governance stays
 * coherent until the final step of the sweep.
 */
export const ALL_DATA_COLLECTIONS: readonly string[] = [
  'ads',
  'catalog_items',
  'catalog_orders',
  'club_role_requests',
  'club_votes',
  'clubs',
  'coaches',
  'enrollments',
  'feedbacks',
  'friction_pins',
  'groups',
  'holidays',
  'karma_gifts',
  'members',
  'minute_offers',
  'mood_checkins',
  'moonshot_votes',
  'payments',
  'role_profiles',
  'schedule_events',
  'skill_barter',
  'social_beacons',
  'tournaments',
  'trust_items',
  'platform_config',
  'users',
  'admins',
];

/**
 * Audit collections — updates remain strictly forbidden; only the verified Founder
 * may force-delete them when performing a complete database reset.
 */
export const FOUNDER_AUDIT_COLLECTIONS: readonly string[] = [
  'platform_catalog_audit',
  'founder_audit_logs',
];

/**
 * Subcollection group names swept before root collections so orphaned nested docs
 * (whose parent doc may no longer exist) are also removed.
 */
export const SUBCOLLECTION_GROUP_NAMES: readonly string[] = [
  'items',
  'memberships',
  'private',
];

/**
 * Returns the exact ordered list of root collections to wipe.
 * Keeps `users` and `admins` last, placing audit collections right before `admins`
 * when `includeAuditLogs` is enabled.
 */
export function getCollectionsToWipe(options: { includeAuditLogs: boolean }): string[] {
  const withoutTrailing = ALL_DATA_COLLECTIONS.filter(
    (name) => name !== 'users' && name !== 'admins'
  );
  const result = [...withoutTrailing, 'users'];
  if (options.includeAuditLogs) {
    result.push(...FOUNDER_AUDIT_COLLECTIONS);
  }
  result.push('admins');
  return result;
}

/**
 * Strict double-gate before executing a Founder force-delete sweep.
 */
export function canTriggerFounderForceWipe(params: {
  isPrimaryAdmin: boolean;
  confirmPhrase: string;
  wiping: boolean;
}): boolean {
  if (!params.isPrimaryAdmin || params.wiping) return false;
  return params.confirmPhrase.trim().toUpperCase() === CONFIRM_FORCE_WIPE_PHRASE;
}

export interface ForceDeleteResult {
  deleted: number;
  failed: number;
  abortedByQuota: boolean;
  firstError?: unknown;
}

/**
 * Attempts a fast batch deletion first; if the batch fails for a non-quota reason
 * (e.g., a single protected/malformed document), falls back to deleting each doc
 * individually so remaining documents in the batch are still force-deleted.
 */
export async function deleteBatchWithForceFallback<T>(params: {
  items: readonly T[];
  commitBatch: (items: readonly T[]) => Promise<void>;
  deleteOne: (item: T) => Promise<void>;
  isQuotaError: (error: unknown) => boolean;
}): Promise<ForceDeleteResult> {
  if (params.items.length === 0) {
    return { deleted: 0, failed: 0, abortedByQuota: false };
  }

  try {
    await params.commitBatch(params.items);
    return { deleted: params.items.length, failed: 0, abortedByQuota: false };
  } catch (batchErr) {
    if (params.isQuotaError(batchErr)) {
      return {
        deleted: 0,
        failed: params.items.length,
        abortedByQuota: true,
        firstError: batchErr,
      };
    }

    let deleted = 0;
    let failed = 0;
    let firstError: unknown = batchErr;

    for (const item of params.items) {
      try {
        await params.deleteOne(item);
        deleted += 1;
      } catch (singleErr) {
        if (params.isQuotaError(singleErr)) {
          return {
            deleted,
            failed: failed + (params.items.length - deleted - failed),
            abortedByQuota: true,
            firstError: singleErr,
          };
        }
        failed += 1;
        if (!firstError) firstError = singleErr;
      }
    }

    return { deleted, failed, abortedByQuota: false, firstError };
  }
}
