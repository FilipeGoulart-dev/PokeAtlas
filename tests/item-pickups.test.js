import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { PUE_ITEM_ART_PICKUPS } from '../src/data/pueItemArtPickups.js';
import { PUE_ITEM_ART } from '../src/data/pueItemArt.js';
import { PUE_ITEM_ART_CATALOGUE } from '../src/data/pueItemArtCatalogue.js';

const readData = (rel) =>
  JSON.parse(readFileSync(new URL(`../src/data/${rel}`, import.meta.url), 'utf8'));

const INNER_FILES = [
  'cave-inner-maps.json',
  'city-inner-maps.json',
  'dungeon-inner-maps-a.json',
  'dungeon-inner-maps-b.json',
  'route-inner-maps.json',
  'safari-inner-maps.json',
  'woods-inner-maps.json',
];

const collectPins = (dataset) => {
  const pins = [];
  const walk = (node) => {
    if (Array.isArray(node)) node.forEach(walk);
    else if (node && typeof node === 'object') {
      if (node.category === 'item') pins.push(node);
      Object.values(node).forEach(walk);
    }
  };
  walk(dataset);
  return pins;
};

const innerPins = INNER_FILES.flatMap((file) =>
  collectPins(readData(file)).map((pin) => ({ file, ...pin })),
);
const atlas = readData('atlas-projected-pins.json');
const atlasPins = Object.entries(atlas).flatMap(([map, pins]) =>
  pins.filter((pin) => pin.category === 'item').map((pin) => ({ map, ...pin })),
);

// Pinos do atlas sem casamento em nenhuma fonte (extração 1.2.0
// data/maps/*.json nem mapas internos): ids criados pela projeção original
// do atlas, sem registro nos arquivos do jogo. Ficam sem item/hidden de
// propósito; se esta lista mudar, o teste falha para a diferença ser revista.
const ATLAS_UNMATCHED = [
  'DiglettsCave:dc_barrow_big1',
  'DiglettsCave:dc_barrow_big2',
  'DiglettsCave:dc_barrow_tm39',
  'DiglettsCave:dc_spore_tiny',
  'MtMoonOnixDen:mmden_tm80',
  'PowerPlant:pp_thunder_stone',
  'RockTunnel1F:rt1f_rare_candy',
  'RockTunnel1F:rt1f_star_piece',
  'RockTunnelB1F:rtb1f_elixir',
  'RockTunnelB1F:rtb1f_nugget',
  'VolcanoEntry:vc_den_max_revive',
  'VolcanoGallery:vc_full_restore',
  'VolcanoLava:vc_fire_stone',
  'VolcanoNook:vc_nugget',
  'VolcanoNook:vc_rare_candy',
];

test('mapas internos: 344 pinos de item, todos com item e hidden', () => {
  assert.equal(innerPins.length, 344);
  for (const pin of innerPins) {
    assert.ok(pin.item, `${pin.file}: pino sem item: ${pin.id}`);
    assert.equal(typeof pin.hidden, 'boolean', `${pin.file}: hidden não booleano: ${pin.id}`);
  }
  assert.equal(innerPins.filter((pin) => pin.hidden).length, 174);
});

test('atlas: 338 pinos de item; só os 15 sem fonte ficam sem item', () => {
  assert.equal(atlasPins.length, 338);
  const semItem = atlasPins
    .filter((pin) => !pin.item)
    .map((pin) => `${pin.map}:${pin.id}`)
    .sort();
  assert.deepEqual(semItem, ATLAS_UNMATCHED);
  const comItem = atlasPins.filter((pin) => pin.item);
  assert.equal(comItem.length, 323);
  assert.equal(comItem.filter((pin) => pin.hidden).length, 163);
  for (const pin of comItem) assert.equal(typeof pin.hidden, 'boolean', pin.id);
});

test('todo item de pino existe no módulo leve, com a arte da fonte', () => {
  const fontes = { ...PUE_ITEM_ART, ...PUE_ITEM_ART_CATALOGUE };
  const usados = new Set(
    [...innerPins, ...atlasPins].filter((pin) => pin.item).map((pin) => pin.item),
  );
  assert.equal(usados.size, 94);
  assert.deepEqual(Object.keys(PUE_ITEM_ART_PICKUPS).sort(), [...usados].sort());
  for (const item of usados) {
    assert.ok(PUE_ITEM_ART_PICKUPS[item]?.startsWith('data:image/webp;base64,'), item);
    assert.equal(PUE_ITEM_ART_PICKUPS[item], fontes[item], item);
  }
});

test('módulo leve pesa menos que o catálogo pesado que ele substitui nos mapas', () => {
  const leve = statSync(new URL('../src/data/pueItemArtPickups.js', import.meta.url)).size;
  const pesado = statSync(new URL('../src/data/pueItemArtCatalogue.js', import.meta.url)).size;
  assert.ok(leve < pesado, `${leve} !< ${pesado}`);
});

test('hidden confere com o detalhe publicado e com o pino interno de mesmo id', () => {
  for (const pin of innerPins) {
    if (pin.detail?.startsWith('Item escondido')) assert.equal(pin.hidden, true, pin.id);
    if (pin.detail?.startsWith('Item visível')) assert.equal(pin.hidden, false, pin.id);
  }
  const innerById = new Map(innerPins.map((pin) => [pin.id, pin]));
  for (const pin of atlasPins) {
    const inner = innerById.get(pin.id);
    if (inner && pin.item) {
      assert.equal(pin.item, inner.item, pin.id);
      assert.equal(pin.hidden, inner.hidden, pin.id);
    }
  }
});
