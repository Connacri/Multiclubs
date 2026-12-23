import { useEffect, useMemo, useState } from 'react';
import type { Club } from '../types/pulseclub';
import { useFirebase } from '../contexts/FirebaseContext';
import { fetchAccessibleClubs } from '../lib/firestoreSync';

/**
 * Fetches accessible clubs from Firestore and merges them with local `db.clubs`.
 * Guarantees every role and form sees real cloud clubs immediately even on cold load.
 */
export function useMergedClubs(
  localClubs: Club[] = [],
  options?: { enabled?: boolean; maxCount?: number; refreshKey?: unknown }
): { clubs: Club[]; loading: boolean } {
  const { user, authReady, isAdmin } = useFirebase();
  const enabled = options?.enabled !== false;
  const maxCount = options?.maxCount ?? 50;
  const [cloudClubs, setCloudClubs] = useState<Club[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!enabled || !authReady || !user) return;
    let active = true;
    setLoading(true);
    void fetchAccessibleClubs(user, isAdmin, maxCount)
      .then((list) => {
        if (active && list.length > 0) {
          setCloudClubs(list);
        }
      })
      .catch(() => {
        // Fallback silently to localClubs when offline or quota-limited.
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [enabled, authReady, user, isAdmin, maxCount, options?.refreshKey]);

  const clubs = useMemo(() => {
    const byId = new Map<string, Club>();
    localClubs.forEach((c) => byId.set(c.id, c));
    cloudClubs.forEach((c) => {
      const existing = byId.get(c.id);
      byId.set(
        c.id,
        existing
          ? {
              ...existing,
              ...c,
              logoUrl: existing.logoUrl || c.logoUrl,
              imageUrl: existing.imageUrl || c.imageUrl,
            }
          : c
      );
    });
    return Array.from(byId.values());
  }, [localClubs, cloudClubs]);

  return { clubs, loading };
}

/**
 * Keeps a form's selected `clubId` synchronized when `clubs` loads asynchronously
 * or when the previous value points to a stale/non-existent club ID (e.g. 'club-centre').
 */
export function useSyncClubId(
  clubs: Club[],
  clubId: string,
  setClubId: (id: string) => void,
  preferredId?: string,
  options?: { allowEmpty?: boolean }
): void {
  const allowEmpty = Boolean(options?.allowEmpty);
  useEffect(() => {
    if (clubs.length === 0) return;
    const isCurrentValid = Boolean(clubId && clubs.some((c) => c.id === clubId));
    if (isCurrentValid) return;
    if (allowEmpty && clubId === '') return;

    const isPreferredValid = Boolean(
      preferredId && clubs.some((c) => c.id === preferredId)
    );
    const nextId = isPreferredValid ? (preferredId as string) : clubs[0].id;
    if (nextId !== clubId) {
      setClubId(nextId);
    }
  }, [clubs, clubId, setClubId, preferredId, allowEmpty]);
}
