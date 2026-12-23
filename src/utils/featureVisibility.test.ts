import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  countHiddenFeaturesForRole,
  countTotalHiddenFeatures,
  createEmptyFeatureVisibility,
  isFeatureVisibleForRole,
  sanitizeFeatureVisibility,
  setAllFeaturesForRole,
  toggleFeatureForRole,
} from './featureVisibility';

describe('featureVisibility', () => {
  it('shows all features by default and always allows Primary Founder', () => {
    const cfg = createEmptyFeatureVisibility();
    assert.equal(isFeatureVisibleForRole(cfg, 'club', 'kiosk'), true);
    assert.equal(isFeatureVisibleForRole(cfg, 'client', 'innovation'), true);
    const locked = setAllFeaturesForRole(cfg, 'admin', false);
    assert.equal(isFeatureVisibleForRole(locked, 'admin', 'governance'), false);
    assert.equal(
      isFeatureVisibleForRole(locked, 'admin', 'governance', { isPrimaryAdmin: true }),
      true
    );
  });

  it('toggles individual features per role without affecting other roles or protected views', () => {
    let cfg = createEmptyFeatureVisibility();
    cfg = toggleFeatureForRole(cfg, 'club', 'kiosk', false, { updatedBy: 'forslog@gmail.com' });
    assert.equal(isFeatureVisibleForRole(cfg, 'club', 'kiosk'), false);
    assert.equal(isFeatureVisibleForRole(cfg, 'admin', 'kiosk'), true);
    assert.equal(countHiddenFeaturesForRole(cfg, 'club'), 1);

    // Protected tabs can never be hidden
    cfg = toggleFeatureForRole(cfg, 'club', 'profile', false);
    assert.equal(isFeatureVisibleForRole(cfg, 'club', 'profile'), true);
    assert.equal(countHiddenFeaturesForRole(cfg, 'club'), 1);

    // Re-enabling removes the entry cleanly
    cfg = toggleFeatureForRole(cfg, 'club', 'kiosk', true);
    assert.equal(isFeatureVisibleForRole(cfg, 'club', 'kiosk'), true);
    assert.equal(countTotalHiddenFeatures(cfg), 0);
  });

  it('sanitizes untrusted payloads by dropping unknown and protected IDs', () => {
    const cleaned = sanitizeFeatureVisibility({
      hiddenByRole: {
        club: ['kiosk', 'kiosk', 'profile', 'unknown_tab', 42],
        visiteur: ['ads', 'home'],
        bogus: ['x'],
      },
      updatedAt: '2026-12-23T01:00:00Z',
    });
    assert.deepEqual(cleaned.hiddenByRole.club, ['kiosk']);
    assert.deepEqual(cleaned.hiddenByRole.visiteur, ['ads']);
    assert.equal(countTotalHiddenFeatures(cleaned), 2);
  });

  it('maps legacy extra role to visiteur visibility rules', () => {
    const cfg = toggleFeatureForRole(createEmptyFeatureVisibility(), 'visiteur', 'ads', false);
    assert.equal(isFeatureVisibleForRole(cfg, 'extra', 'ads'), false);
    assert.equal(isFeatureVisibleForRole(cfg, 'visiteur', 'ads'), false);
  });

  it('supports bulk hide and bulk restore while keeping protected core views visible', () => {
    const hiddenAll = setAllFeaturesForRole(createEmptyFeatureVisibility(), 'client', false);
    assert.equal(isFeatureVisibleForRole(hiddenAll, 'client', 'home'), true);
    assert.equal(isFeatureVisibleForRole(hiddenAll, 'client', 'profile'), true);
    assert.equal(isFeatureVisibleForRole(hiddenAll, 'client', 'notifications'), true);
    assert.equal(isFeatureVisibleForRole(hiddenAll, 'client', 'innovation'), false);

    const restored = setAllFeaturesForRole(hiddenAll, 'client', true);
    assert.equal(countHiddenFeaturesForRole(restored, 'client'), 0);
    assert.equal(isFeatureVisibleForRole(restored, 'client', 'innovation'), true);
  });
});
