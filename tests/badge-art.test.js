import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BADGE_ART, BADGE_IDS } from '../src/components/badgeArt.js';
import { BADGE_GEM_ART } from '../src/data/badgeGemArt.js';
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

test('pedras preciosas cobrem as 8 insígnias, em WebP embutido e leve', () => {
  assert.deepEqual(Object.keys(BADGE_GEM_ART), BADGE_IDS);
  let total = 0;
  for (const id of BADGE_IDS) {
    const art = BADGE_GEM_ART[id];
    assert.match(art, /^data:image\/webp;base64,[A-Za-z0-9+/=]+$/);
    // RIFF/WEBP no cabeçalho do binário decodificado.
    const bytes = Buffer.from(art.split(',')[1], 'base64');
    assert.equal(bytes.subarray(0, 4).toString(), 'RIFF');
    assert.equal(bytes.subarray(8, 12).toString(), 'WEBP');
    total += bytes.length;
  }
  // 8 pedras de 192×192: bem abaixo de 120 KB no total.
  assert.ok(total < 120_000, `total ${total} bytes`);
});
