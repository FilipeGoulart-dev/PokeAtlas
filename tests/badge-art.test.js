import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BADGE_ART, BADGE_IDS } from '../src/components/badgeArt.js';
import { PUE_LOGO_PATH } from '../src/pueLogoMark.js';
import progress from '../src/data/pue-progress.json' with { type: 'json' };

test('arte das insígnias cobre as 8 do PUE, na ordem do progresso', () => {
  assert.deepEqual(
    BADGE_IDS,
    progress.insignias.map((badge) => badge.id),
  );
  for (const id of BADGE_IDS) {
    const parts = BADGE_ART[id];
    assert.ok(parts.length >= 2, `${id} tem desenho`);
    for (const part of parts) {
      assert.match(part.d, /^M/);
      assert.ok(part.g || part.fill || part.line, `${id} parte colorida ou traço`);
      if (part.g) assert.equal(part.g.length, 3);
    }
  }
});

test('silhueta da logo do PUE é um caminho fechado utilizável no canvas', () => {
  assert.match(PUE_LOGO_PATH, /^M/);
  assert.ok(PUE_LOGO_PATH.endsWith('Z'));
  assert.ok(PUE_LOGO_PATH.length > 1000);
});
