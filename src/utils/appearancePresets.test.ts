import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  AD_APPEARANCE_PRESETS,
  CARD_APPEARANCE_PRESETS,
  DEFAULT_APPEARANCE_PREFERENCES,
  PROFILE_APPEARANCE_PRESETS,
  isValidAdAppearance,
  isValidCardAppearance,
  isValidProfileAppearance,
  normalizeAppearancePreferences,
} from './appearancePresets';

describe('appearancePresets', () => {
  it('exposes 4 distinct presets for profiles, cards, and ads', () => {
    assert.equal(PROFILE_APPEARANCE_PRESETS.length, 4);
    assert.equal(CARD_APPEARANCE_PRESETS.length, 4);
    assert.equal(AD_APPEARANCE_PRESETS.length, 4);
  });

  it('validates known and unknown appearance identifiers', () => {
    assert.equal(isValidProfileAppearance('top_fade'), true);
    assert.equal(isValidProfileAppearance('glass_immersive'), true);
    assert.equal(isValidProfileAppearance('legacy_neon'), false);
    assert.equal(isValidCardAppearance('editorial_hatch'), true);
    assert.equal(isValidCardAppearance('liquid_wave'), true);
    assert.equal(isValidCardAppearance('invalid'), false);
    assert.equal(isValidAdAppearance('ticket_split'), true);
    assert.equal(isValidAdAppearance('bold_orange'), true);
    assert.equal(isValidAdAppearance('popup_spam'), false);
  });

  it('normalizes partial or malformed stored preferences safely', () => {
    assert.deepEqual(normalizeAppearancePreferences(null), DEFAULT_APPEARANCE_PREFERENCES);
    const out = normalizeAppearancePreferences({
      profileStyle: 'split_blur',
      cardStyle: 'unknown',
      adStyle: 'glass_overlay',
      animatedBg: false,
      clubStyles: { c1: 'framed_card', c2: 'bad_id' },
      adStyles: { a1: 'bold_orange', a2: 123 },
    });
    assert.equal(out.profileStyle, 'split_blur');
    assert.equal(out.cardStyle, 'editorial_hatch');
    assert.equal(out.adStyle, 'glass_overlay');
    assert.equal(out.animatedBg, false);
    assert.deepEqual(out.clubStyles, { c1: 'framed_card' });
    assert.deepEqual(out.adStyles, { a1: 'bold_orange' });
  });
});
