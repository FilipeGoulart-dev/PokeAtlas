import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PUE_ITEM_ART } from '../src/data/pueItemArt.js';
import { itemImage } from '../src/guideCatalogue.js';

const gameCatalogues = JSON.parse(
  readFileSync(new URL('../src/data/pba-game-catalogues.json', import.meta.url), 'utf8'),
);

const BERRY_IDS = [
  'aspear_berry',
  'bluk_berry',
  'cheri_berry',
  'chesto_berry',
  'leppa_berry',
  'lum_berry',
  'nanab_berry',
  'oran_berry',
  'pecha_berry',
  'persim_berry',
  'pinap_berry',
  'rawst_berry',
  'razz_berry',
  'sitrus_berry',
];
const BALL_IDS = [
  'poke_ball',
  'great_ball',
  'ultra_ball',
  'safari_ball',
  'master_ball',
  'premier_ball',
  'net_ball',
  'nest_ball',
];

test('own item art covers exactly the 14 berries and the 8 balls of the game catalogue', () => {
  assert.deepEqual(Object.keys(PUE_ITEM_ART).sort(), [...BALL_IDS, ...BERRY_IDS].sort());
  const catalogueIds = new Set(gameCatalogues.items.map((item) => item.id));
  for (const id of Object.keys(PUE_ITEM_ART)) {
    assert.ok(catalogueIds.has(id), `${id} existe no catálogo do jogo`);
  }
});

test('each own art entry is an embedded WebP data URL with transparency payload', () => {
  for (const [id, url] of Object.entries(PUE_ITEM_ART)) {
    assert.ok(url.startsWith('data:image/webp;base64,'), id);
    const bytes = Buffer.from(url.slice('data:image/webp;base64,'.length), 'base64');
    assert.equal(bytes.subarray(0, 4).toString(), 'RIFF', id);
    assert.equal(bytes.subarray(8, 12).toString(), 'WEBP', id);
    assert.ok(bytes.length > 500 && bytes.length < 10000, `${id}: ${bytes.length} bytes`);
  }
});

test('itemImage resolves own art for every berry and ball of the game catalogue', () => {
  const targets = gameCatalogues.items.filter((item) =>
    [...BERRY_IDS, ...BALL_IDS].includes(item.id),
  );
  assert.equal(targets.length, 22);
  for (const item of targets) {
    const image = itemImage(item, []);
    assert.equal(image.kind, 'artwork', item.id);
    assert.equal(image.url, PUE_ITEM_ART[item.id], item.id);
  }
});

test('itemImage keeps the previous sources for guide items and other items', () => {
  // Itens do guia usam ids com hífen: não colidem com o mapa de arte própria.
  const guideBall = itemImage({ name: 'Poké Ball', id: 'poke-ball' }, []);
  assert.equal(guideBall.file, 'poke-ball.png');
  // Ingredientes da panela não têm arte própria: seguem a regra anterior.
  const honey = itemImage({ name: 'Honey', id: 'honey' }, []);
  assert.ok(!honey || !String(honey.url || '').startsWith('data:'), 'honey sem arte própria');
  // Item do jogo fora do mapa segue o manifesto (arte externa local).
  const antidote = gameCatalogues.items.find((item) => item.id === 'antidote');
  assert.equal(itemImage(antidote, []).file, 'antidote.png');
});

test('picnic pot resolution: berries by id get own art, base items do not', () => {
  const cheri = itemImage({ name: 'Cheri Berry', id: 'cheri_berry' }, []);
  assert.equal(cheri.url, PUE_ITEM_ART.cheri_berry);
  const rice = itemImage({ name: 'Rice', id: 'rice' }, []);
  assert.ok(!rice || !String(rice.url || '').startsWith('data:'), 'rice sem arte própria');
});
