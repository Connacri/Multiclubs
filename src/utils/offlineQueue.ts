import type { CatalogOrderStatus, OfflineSyncTask, OfflineSyncTaskType } from '../types/pulseclub';
import { updateCatalogOrderStatusCloud } from '../lib/firestoreSync';

export function createSyncTask(
  type: OfflineSyncTaskType,
  label: string,
  payload: Record<string, string | number | boolean | undefined>
): OfflineSyncTask {
  return {
    id: `sync-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    type,
    label,
    payload,
    createdAt: new Date().toISOString(),
    status: 'en_attente',
  };
}

export async function flushSyncQueue(
  queue: OfflineSyncTask[],
  canWriteCloud: boolean
): Promise<{
  syncedCount: number;
  remaining: OfflineSyncTask[];
}> {
  if (!queue.length) return { syncedCount: 0, remaining: [] };

  let syncedCount = 0;
  const remaining: OfflineSyncTask[] = [];

  for (const task of queue) {
    try {
      if (task.type === 'catalog_order_status' && canWriteCloud) {
        const orderId = String(task.payload.orderId || '');
        const status = String(task.payload.status || 'confirmee') as CatalogOrderStatus;
        if (orderId) {
          await updateCatalogOrderStatusCloud(orderId, status);
        }
      }
      // Local-first tasks (kiosk_checkin, daily_closing, waitlist_toggle) are already persisted locally
      // and marked synchronized once connectivity returns.
      syncedCount += 1;
    } catch {
      remaining.push({ ...task, status: 'echec' });
    }
  }

  return { syncedCount, remaining };
}
