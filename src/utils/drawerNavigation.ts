import type { WorkspaceView } from './roleAccess';

export type DrawerNavGroupKey =
  | 'pilotage'
  | 'planning'
  | 'communaute'
  | 'finance'
  | 'outils';

export interface DrawerNavGroupDefinition {
  key: DrawerNavGroupKey;
  label: string;
  defaultOpen: boolean;
  orderedIds: ReadonlyArray<WorkspaceView>;
}

/**
 * Canonical drawer navigation taxonomy organized by functional type and daily relevance.
 * Both desktop sidebar and mobile drawer consume this ordering for consistency across roles.
 */
export const DRAWER_NAV_GROUPS: ReadonlyArray<DrawerNavGroupDefinition> = [
  {
    key: 'pilotage',
    label: 'Essentiel & Pilotage',
    defaultOpen: true,
    orderedIds: [
      'dashboard',
      'governance',
      'feature_visibility',
      'organizer',
      'clubs',
      'map_discovery',
      'kiosk',
      'members',
      'enrollments',
      'coach_hub',
      'founder_data',
    ],
  },
  {
    key: 'planning',
    label: 'Planning & Compétitions',
    defaultOpen: true,
    orderedIds: [
      'schedule',
      'tournaments',
      'training',
      'challenges',
      'holidays',
    ],
  },
  {
    key: 'communaute',
    label: 'Communauté & Visibilité',
    defaultOpen: false,
    orderedIds: [
      'groups',
      'badges',
      'ads',
      'feedback',
    ],
  },
  {
    key: 'finance',
    label: 'Boutique & Finance',
    defaultOpen: false,
    orderedIds: [
      'catalog',
      'extras',
      'payments',
      'cash_register',
    ],
  },
  {
    key: 'outils',
    label: 'Suivi, Compte & Aide',
    defaultOpen: false,
    orderedIds: [
      'tracking',
      'prints',
      'innovation',
      'notifications',
      'profile',
      'settings',
      'tutorial',
      'about',
    ],
  },
];

export interface GroupedDrawerNav<T extends { id: WorkspaceView }> {
  key: DrawerNavGroupKey;
  label: string;
  defaultOpen: boolean;
  items: T[];
}

/**
 * Groups navigation items by type and sorts items within each group by relevance.
 * Any unrecognized view IDs are appended cleanly to the final group so nothing is ever hidden.
 */
export function groupDrawerNavItems<T extends { id: WorkspaceView }>(
  items: ReadonlyArray<T>
): GroupedDrawerNav<T>[] {
  const byId = new Map<WorkspaceView, T>();
  for (const item of items) {
    byId.set(item.id, item);
  }

  const assigned = new Set<WorkspaceView>();
  const result: GroupedDrawerNav<T>[] = [];

  for (const def of DRAWER_NAV_GROUPS) {
    const groupItems: T[] = [];
    for (const viewId of def.orderedIds) {
      const found = byId.get(viewId);
      if (found) {
        groupItems.push(found);
        assigned.add(viewId);
      }
    }
    if (groupItems.length > 0) {
      result.push({
        key: def.key,
        label: def.label,
        defaultOpen: def.defaultOpen,
        items: groupItems,
      });
    }
  }

  const leftovers = items.filter((item) => !assigned.has(item.id));
  if (leftovers.length > 0) {
    const last = result.find((g) => g.key === 'outils');
    if (last) {
      last.items.push(...leftovers);
    } else {
      result.push({
        key: 'outils',
        label: 'Suivi, Compte & Aide',
        defaultOpen: false,
        items: leftovers,
      });
    }
  }

  return result;
}
