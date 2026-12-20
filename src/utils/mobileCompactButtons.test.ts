import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { countTextLines, extractButtonLabel } from './mobileCompactButtons';

describe('mobileCompactButtons helpers', () => {
  it('counts single-line rects within vertical tolerance as 1 line', () => {
    assert.equal(
      countTextLines([
        { top: 100, width: 40, height: 16 },
        { top: 101.5, width: 32, height: 15 },
      ]),
      1
    );
  });

  it('detects multi-line wrapping rects and ignores empty rects', () => {
    assert.equal(
      countTextLines([
        { top: 100, width: 0, height: 16 },
        { top: 100, width: 80, height: 16 },
        { top: 120, width: 44, height: 16 },
      ]),
      2
    );
  });

  it('normalizes button text into a clean accessible label', () => {
    assert.equal(extractButtonLabel('  Créer   une\n  nouvelle   séance  '), 'Créer une nouvelle séance');
  });
});
