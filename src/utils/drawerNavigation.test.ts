import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { groupDrawerNavItems } from './drawerNavigation';
import type { WorkspaceView } from './roleAccess';

describe('groupDrawerNavItems', () => {
  it('groups items by functional type and sorts by relevance inside each group', () => {
    const raw: Array<{ id: WorkspaceView; label: string }> = [
      { id: 'about', label: 'À propos' },
      { id: 'cash_register', label: 'Caisse' },
      { id: 'feature_visibility', label: 'Onglets & Features' },
      { id: 'dashboard', label: 'Tableau de bord' },
      { id: 'governance', label: 'Gouvernance' },
      { id: 'ads', label: 'Publicités' },
      { id: 'catalog', label: 'Catalogue' },
      { id: 'schedule', label: 'Planning' },
      { id: 'tournaments', label: 'Tournois' },
      { id: 'clubs', label: 'Clubs' },
      { id: 'groups', label: 'Groupes' },
      { id: 'profile', label: 'Profil' },
    ];

    const grouped = groupDrawerNavItems(raw);
    assert.deepEqual(
      grouped.map((g) => g.key),
      ['pilotage', 'planning', 'communaute', 'finance', 'outils']
    );
    assert.deepEqual(
      grouped[0].items.map((i) => i.id),
      ['dashboard', 'governance', 'feature_visibility', 'clubs']
    );
    assert.deepEqual(
      grouped[1].items.map((i) => i.id),
      ['schedule', 'tournaments']
    );
    assert.deepEqual(
      grouped[2].items.map((i) => i.id),
      ['groups', 'ads']
    );
    assert.deepEqual(
      grouped[3].items.map((i) => i.id),
      ['catalog', 'cash_register']
    );
    assert.deepEqual(
      grouped[4].items.map((i) => i.id),
      ['profile', 'about']
    );
  });

  it('omits empty groups and never drops any item', () => {
    const raw: Array<{ id: WorkspaceView; label: string }> = [
      { id: 'organizer', label: 'Mes horaires' },
      { id: 'clubs', label: 'Carte & Clubs' },
    ];
    const grouped = groupDrawerNavItems(raw);
    assert.equal(grouped.length, 1);
    assert.equal(grouped[0].key, 'pilotage');
    assert.equal(grouped[0].items.length, 2);
  });
});
