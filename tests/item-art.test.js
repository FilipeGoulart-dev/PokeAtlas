import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PUE_DISH_ART, PUE_ITEM_ART } from '../src/data/pueItemArt.js';
import { PUE_ITEM_ART_CATALOGUE } from '../src/data/pueItemArtCatalogue.js';
import { itemImage, itemImageWithArt } from '../src/guideCatalogue.js';

const gameCatalogues = JSON.parse(
  readFileSync(new URL('../src/data/pba-game-catalogues.json', import.meta.url), 'utf8'),
);
const recipesData = JSON.parse(
  readFileSync(new URL('../src/data/pue-recipes.json', import.meta.url), 'utf8'),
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
  'dusk_ball',
  'heavy_ball',
  'quick_ball',
  'repeat_ball',
];
const INGREDIENT_IDS = ['bitter_herbs', 'honey', 'milk', 'rice', 'salt', 'spices'];
const MUSHROOM_IDS = ['big_mushroom', 'tiny_mushroom'];
const LIGHT_IDS = [...BERRY_IDS, ...BALL_IDS, ...INGREDIENT_IDS, ...MUSHROOM_IDS];

// 1.1.0: os 34 itens que entraram sem arte na PR #133 ganharam arte na
// rodada de 28 dez 2026, reaproveitando os PNGs aprovados na Mesa de
// Profissões (PR #134). Não há mais pendentes: a cobertura é total.

function assertWebpMap(map, label) {
  for (const [id, url] of Object.entries(map)) {
    assert.ok(url.startsWith('data:image/webp;base64,'), `${label}:${id}`);
    const bytes = Buffer.from(url.slice('data:image/webp;base64,'.length), 'base64');
    assert.equal(bytes.subarray(0, 4).toString(), 'RIFF', `${label}:${id}`);
    assert.equal(bytes.subarray(8, 12).toString(), 'WEBP', `${label}:${id}`);
    assert.ok(bytes.length > 500 && bytes.length < 10000, `${label}:${id}: ${bytes.length} bytes`);
  }
}

test('light art map covers exactly the picnic/catalogue-light families', () => {
  assert.deepEqual(Object.keys(PUE_ITEM_ART).sort(), [...LIGHT_IDS].sort());
  const catalogueIds = new Set(gameCatalogues.items.map((item) => item.id));
  for (const id of Object.keys(PUE_ITEM_ART)) {
    assert.ok(catalogueIds.has(id), `${id} existe no catálogo do jogo`);
  }
});

test('catalogue art map completes the game catalogue: 269 items, all with art', () => {
  assert.equal(Object.keys(PUE_ITEM_ART_CATALOGUE).length, 235);
  const light = new Set(Object.keys(PUE_ITEM_ART));
  for (const id of Object.keys(PUE_ITEM_ART_CATALOGUE)) {
    assert.ok(!light.has(id), `${id} não pode estar nos dois mapas`);
  }
  const covered = new Set([...light, ...Object.keys(PUE_ITEM_ART_CATALOGUE)]);
  assert.equal(covered.size, 269);
  assert.deepEqual(
    [...covered].sort(),
    gameCatalogues.items.map((item) => item.id).sort(),
  );
});

test('dish art covers exactly the 8 picnic recipes of the game data', () => {
  assert.deepEqual(
    Object.keys(PUE_DISH_ART).sort(),
    recipesData.recipes.map((recipe) => recipe.id).sort(),
  );
});

test('each art entry is an embedded WebP data URL with transparency payload', () => {
  assertWebpMap(PUE_ITEM_ART, 'leve');
  assertWebpMap(PUE_ITEM_ART_CATALOGUE, 'catalogo');
  assertWebpMap(PUE_DISH_ART, 'pratos');
});

test('itemImage resolves light-map art for berries, balls, ingredients and mushrooms', () => {
  const targets = gameCatalogues.items.filter((item) => LIGHT_IDS.includes(item.id));
  assert.equal(targets.length, 34);
  for (const item of targets) {
    const image = itemImage(item, []);
    assert.equal(image.kind, 'artwork', item.id);
    assert.equal(image.url, PUE_ITEM_ART[item.id], item.id);
  }
});

test('itemImageWithArt resolves catalogue art before any previous source', () => {
  // TM do catálogo: a arte do estojo vence o sprite genérico tm-<tipo>.png.
  const tm38 = gameCatalogues.items.find((item) => item.id === 'tm38');
  const tmImage = itemImageWithArt(tm38, [], PUE_ITEM_ART_CATALOGUE);
  assert.equal(tmImage.kind, 'artwork', 'tm38');
  assert.equal(tmImage.url, PUE_ITEM_ART_CATALOGUE.tm38, 'tm38');
  // Remédio: vence o arquivo local do manifesto (antidote.png).
  const antidote = gameCatalogues.items.find((item) => item.id === 'antidote');
  const antidoteImage = itemImageWithArt(antidote, [], PUE_ITEM_ART_CATALOGUE);
  assert.equal(antidoteImage.url, PUE_ITEM_ART_CATALOGUE.antidote, 'antidote');
  // Item do mapa leve segue resolvendo pela regra anterior.
  const oran = gameCatalogues.items.find((item) => item.id === 'oran_berry');
  assert.equal(itemImageWithArt(oran, [], PUE_ITEM_ART_CATALOGUE).url, PUE_ITEM_ART.oran_berry);
  // Itens do guia (ids com hífen) não colidem com nenhum dos mapas.
  const guideBall = itemImageWithArt(
    { name: 'Poké Ball', id: 'poke-ball' },
    [],
    PUE_ITEM_ART_CATALOGUE,
  );
  assert.equal(guideBall.file, 'poke-ball.png');
});

test('picnic pot resolution: berries, base items and mushrooms get art', () => {
  const cheri = itemImage({ name: 'Cheri Berry', id: 'cheri_berry' }, []);
  assert.equal(cheri.url, PUE_ITEM_ART.cheri_berry);
  const rice = itemImage({ name: 'Rice', id: 'rice' }, []);
  assert.equal(rice.url, PUE_ITEM_ART.rice);
  const honey = itemImage({ name: 'Honey', id: 'honey' }, []);
  assert.equal(honey.url, PUE_ITEM_ART.honey);
  const tiny = itemImage({ name: 'Tiny Mushroom', id: 'tiny_mushroom' }, []);
  assert.equal(tiny.url, PUE_ITEM_ART.tiny_mushroom);
});

test('the 34 items from 1.1.0 that were pending now resolve catalogue art', () => {
  const formerPending = [
    'copper_ore', 'iron_ore', 'silver_ore', 'gold_ore', 'meteor_shard', 'gem_dust',
    'apricorn', 'medicinal_herb', 'blue_apricorn', 'vigor_root', 'revival_herb',
    'black_apricorn', 'moon_flower', 'kelp', 'dna_sample', 'rare_dna',
    'alloy_plate', 'herbal_extract', 'cut_gem',
    'capture_module', 'capture_module_2', 'capture_module_3',
    'reinforced_pick', 'silver_pick', 'reinforced_shears', 'silver_shears',
    'incubator', 'nature_serum', 'gene_capsule',
    'bento_atk', 'bento_def', 'bento_spa', 'bento_spd', 'bento_spe',
  ];
  assert.equal(formerPending.length, 34);
  for (const id of formerPending) {
    const item = gameCatalogues.items.find((entry) => entry.id === id);
    assert.ok(item, `${id} existe no catálogo do jogo`);
    const image = itemImageWithArt(item, [], PUE_ITEM_ART_CATALOGUE);
    assert.equal(image.kind, 'artwork', id);
    assert.equal(image.url, PUE_ITEM_ART_CATALOGUE[id], id);
  }
});
