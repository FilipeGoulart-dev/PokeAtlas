import assert from 'node:assert/strict';
import test from 'node:test';
import { itemObtainSources, SHOP_SOURCE_TRANSLATIONS } from '../src/itemObtainSources.js';
import { translateText } from '../src/i18n.js';
import { EN_DICTIONARY } from '../src/i18n-en.js';
import shopData from '../src/data/pue-shops.json' with { type: 'json' };
import catalogues from '../src/data/pba-game-catalogues.json' with { type: 'json' };
import pt from '../src/data/pba-game-item-descriptions-ptbr.json' with { type: 'json' };
import exploration from '../src/data/pue-exploration.json' with { type: 'json' };
import progress from '../src/data/pue-progress.json' with { type: 'json' };

test('PUE 1.4.0c: five use-or-trade item effects and PT/EN descriptions', () => {
  for (const id of ['deep_sea_scale', 'deep_sea_tooth', 'kings_rock', 'prism_scale', 'whipped_dream']) {
    const item = catalogues.items.find((row) => row.id === id);
    assert.deepEqual(item.effect, { evolve: true });
    assert.match(item.description, /Use it, or trade a Pokémon holding it/);
    assert.equal(item.guideDescriptionPt, pt[id]);
    assert.equal(translateText(pt[id], EN_DICTIONARY), item.description);
  }
});
test('current purchases appear once; retain distinct non-purchase guide sources and translate every shop label', () => {
  const lookup = Object.fromEntries(catalogues.items.map((item) => [item.id, item]));
  let purchases = 0;
  for (const [id, shopIds] of Object.entries(shopData)) {
    const sources = itemObtainSources(lookup[id]);
    const buys = sources.filter((s) => s.startsWith('Compra:'));
    assert.equal(buys.length, new Set(shopIds).size);
    assert.equal(sources.length, new Set(sources).size);
    purchases += buys.length;
    for (const text of buys) assert.equal(translateText(text, EN_DICTIONARY), SHOP_SOURCE_TRANSLATIONS[text]);
    for (const text of (lookup[id].guideObtain ?? []).filter((s) => !/^Compra\s*:/i.test(s.trim()))) {
      assert.ok(sources.includes(text));
    }
  }
  assert.equal(purchases, 458);
  assert.equal(Object.keys(SHOP_SOURCE_TRANSLATIONS).length, 61);
  const rope = itemObtainSources(lookup.escape_rope);
  assert.ok(rope.includes('Compra: Caixeiro itinerante 1 (cavernas)'));
  assert.ok(rope.includes('Compra: Caixeiro itinerante 2 (cavernas)'));
  assert.deepEqual(itemObtainSources({ id: 'test', guideObtain: ['Compra: antiga','Recompensa','Recompensa'] }, {}), ['Recompensa']);
});
test('three source-based quest summaries agree between tools, EN translations and no omitted steps', () => {
  for (const [id, marker] of [
    ['viridian_entrega_museu','capacete amarelo'],
    ['cabo_gaivota_correio','WINGULL'],
    ['int_pal_porto','A avó dele'],
  ]) {
    const request = exploration.requests.find((r) => r.id === id);
    const saved = progress.pedidos.find((r) => r.id === id);
    assert.equal(request.summary, saved.resumo);
    assert.ok(request.summary.includes(marker));
    assert.notEqual(translateText(request.summary, EN_DICTIONARY), request.summary);
  }
  const nico = exploration.requests.find((r) => r.id === 'int_pal_porto').summary;
  assert.match(nico, /1\).*2\).*3\)/s);
  assert.match(translateText(nico, EN_DICTIONARY), /grandmother.*1\).*2\).*3\)/s);
});
