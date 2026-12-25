import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addBaseItem,
  addBerry,
  autoPlaceBerry,
  berryData,
  canFillStatusSlot,
  cookingBerries,
  emptyPot,
  flavorSummary,
  matchRecipe,
  picnicMealsPerDay,
  picnicRecipes,
  picnicVersion,
  potRecipe,
  removeBaseItem,
  removeBerry,
  statusSummary,
} from '../src/picnic.js';

const potWithBase = (entries) => {
  let pot = emptyPot();
  for (const [itemId, count] of Object.entries(entries)) {
    for (let i = 0; i < count; i++) pot = addBaseItem(pot, itemId);
  }
  return pot;
};

test('picnic data mirrors the PUE 1.0.14 cooking table: 13 berries, 8 recipes, no Aspear', () => {
  assert.equal(picnicVersion, '1.0.14');
  assert.equal(picnicMealsPerDay, 3);
  assert.equal(cookingBerries.length, 13);
  assert.equal(berryData('aspear_berry'), null);
  assert.equal(picnicRecipes.length, 8);
  assert.deepEqual(
    picnicRecipes.map(({ id }) => id),
    ['porridge', 'vegetables', 'tisane', 'stew', 'curry', 'gratin', 'broth', 'feast'],
  );
  const lum = berryData('lum_berry');
  assert.deepEqual(
    { flavor: lum.flavor, stat: lum.stat, opposite: lum.opposite, status: lum.status },
    { flavor: 'wild', stat: 'random', opposite: 'random', status: 'random' },
  );
});

test('a dish is recognized only by the exact base combination', () => {
  assert.equal(matchRecipe({})?.id ?? null, null);
  assert.equal(matchRecipe({ rice: 1 })?.id, 'porridge');
  assert.equal(matchRecipe({ rice: 1, spices: 1 })?.id, 'curry');
  assert.equal(matchRecipe({ tiny_mushroom: 2 })?.id, 'stew');
  assert.equal(matchRecipe({ big_mushroom: 1, bitter_herbs: 2, salt: 1, rice: 1 })?.id, 'broth');
  assert.equal(
    matchRecipe({ big_mushroom: 1, milk: 1, honey: 1, rice: 1, spices: 1 })?.id,
    'feast',
  );
  // Quantidade errada ou item a mais/a menos: nenhum prato.
  assert.equal(matchRecipe({ rice: 2, spices: 1 }), null);
  assert.equal(matchRecipe({ rice: 1, spices: 1, salt: 1 }), null);
  assert.equal(matchRecipe({ tiny_mushroom: 1 }), null);
  assert.equal(matchRecipe({ big_mushroom: 1, bitter_herbs: 1, salt: 1, rice: 1 }), null);
});

test('base items accumulate and leave the pot one unit at a time', () => {
  let pot = potWithBase({ tiny_mushroom: 2 });
  assert.equal(potRecipe(pot)?.id, 'stew');
  pot = removeBaseItem(pot, 'tiny_mushroom');
  assert.deepEqual(pot.base, { tiny_mushroom: 1 });
  assert.equal(potRecipe(pot), null);
  pot = removeBaseItem(pot, 'tiny_mushroom');
  assert.deepEqual(pot.base, {});
  pot = removeBaseItem(pot, 'tiny_mushroom');
  assert.deepEqual(pot.base, {});
  assert.equal(addBaseItem(pot, 'potion'), pot);
});

test('berries leave the pot when the base stops being the same dish', () => {
  let pot = potWithBase({ rice: 1 });
  pot = addBerry(pot, 'cheri_berry', 'flavor').pot;
  assert.deepEqual(pot.flavor, ['cheri_berry']);
  // Arroz + Especiarias é outro prato (Curry): as frutas da receita antiga saem.
  pot = addBaseItem(pot, 'spices');
  assert.equal(potRecipe(pot)?.id, 'curry');
  assert.deepEqual(pot.flavor, []);
  pot = addBerry(pot, 'pecha_berry', 'status').pot;
  assert.deepEqual(pot.status, ['pecha_berry']);
  // Quebrar a base também devolve as frutas.
  pot = removeBaseItem(pot, 'rice');
  assert.equal(potRecipe(pot), null);
  assert.deepEqual(pot.status, []);
});

test('slot limits follow each recipe: flavor and status caps are enforced', () => {
  // Chá de Ervas: 0 vagas de sabor e 2 de status.
  let tisane = potWithBase({ honey: 1 });
  assert.equal(addBerry(tisane, 'cheri_berry', 'flavor').error, 'cheio');
  tisane = addBerry(tisane, 'pecha_berry', 'status').pot;
  tisane = addBerry(tisane, 'rawst_berry', 'status').pot;
  assert.equal(addBerry(tisane, 'cheri_berry', 'status').error, 'cheio');

  // Gratinado: 6 vagas de sabor e nenhuma de status.
  let gratin = potWithBase({ milk: 1 });
  for (const berry of [
    'cheri_berry',
    'oran_berry',
    'pecha_berry',
    'sitrus_berry',
    'chesto_berry',
    'leppa_berry',
  ]) {
    gratin = addBerry(gratin, berry, 'flavor').pot;
  }
  assert.equal(gratin.flavor.length, 6);
  assert.equal(addBerry(gratin, 'lum_berry', 'flavor').error, 'cheio');
  assert.equal(addBerry(gratin, 'cheri_berry', 'status').error, 'cheio');

  // Sem prato reconhecido, nenhuma fruta entra.
  assert.equal(addBerry(emptyPot(), 'cheri_berry', 'flavor').error, 'sem-prato');
});

test('status slots only accept berries that cover a status; Lum counts as random', () => {
  assert.equal(canFillStatusSlot('cheri_berry'), true);
  assert.equal(canFillStatusSlot('lum_berry'), true);
  assert.equal(canFillStatusSlot('pinap_berry'), false);
  assert.equal(canFillStatusSlot('oran_berry'), false);
  assert.equal(canFillStatusSlot('aspear_berry'), false);
  const curry = potWithBase({ rice: 1, spices: 1 });
  const rejected = addBerry(curry, 'pinap_berry', 'status');
  assert.equal(rejected.error, 'sem-status');
  assert.deepEqual(rejected.pot.status, []);
  const accepted = addBerry(curry, 'lum_berry', 'status');
  assert.equal(accepted.error, null);
  assert.deepEqual(accepted.pot.status, ['lum_berry']);
});

test('auto placement prefers flavor slots and falls back to status slots', () => {
  let curry = potWithBase({ rice: 1, spices: 1 });
  let placed = autoPlaceBerry(curry, 'cheri_berry');
  assert.equal(placed.slot, 'flavor');
  curry = placed.pot;
  curry = autoPlaceBerry(curry, 'oran_berry').pot;
  // Vagas de sabor cheias: a Pecha (tem status) cai para a vaga de status…
  placed = autoPlaceBerry(curry, 'pecha_berry');
  assert.equal(placed.slot, 'status');
  curry = placed.pot;
  // …mas a Pinap (sem status) é recusada com a explicação de status.
  assert.equal(autoPlaceBerry(curry, 'pinap_berry').error, 'sem-status');
  curry = autoPlaceBerry(curry, 'rawst_berry').pot;
  assert.equal(autoPlaceBerry(curry, 'cheri_berry').error, 'cheio');
  assert.equal(autoPlaceBerry(emptyPot(), 'cheri_berry').error, 'sem-prato');
});

test('flavor and status summaries aggregate directions without inventing magnitudes', () => {
  let curry = potWithBase({ rice: 1, spices: 1 });
  curry = addBerry(curry, 'cheri_berry', 'flavor').pot;
  curry = addBerry(curry, 'persim_berry', 'flavor').pot;
  // Cheri e Persim têm o mesmo atributo: a direção aparece uma vez só.
  assert.deepEqual(flavorSummary(curry), [{ stat: 'atk', opposite: 'spa' }]);
  curry = addBerry(curry, 'pecha_berry', 'status').pot;
  curry = addBerry(curry, 'nanab_berry', 'status').pot;
  // Pecha e Nanab cobrem o mesmo status (envenenamento): uma entrada só.
  assert.deepEqual(statusSummary(curry), ['poison']);

  let gratin = potWithBase({ milk: 1 });
  gratin = addBerry(gratin, 'lum_berry', 'flavor').pot;
  gratin = addBerry(gratin, 'oran_berry', 'flavor').pot;
  assert.deepEqual(flavorSummary(gratin), [
    { stat: 'random', opposite: 'random' },
    { stat: 'def', opposite: 'spd' },
  ]);
});

test('removing a berry frees exactly that slot', () => {
  let curry = potWithBase({ rice: 1, spices: 1 });
  curry = addBerry(curry, 'cheri_berry', 'flavor').pot;
  curry = addBerry(curry, 'oran_berry', 'flavor').pot;
  curry = removeBerry(curry, 'flavor', 0);
  assert.deepEqual(curry.flavor, ['oran_berry']);
  assert.equal(removeBerry(curry, 'flavor', 5), curry);
  assert.equal(removeBerry(curry, 'status', 0), curry);
});
