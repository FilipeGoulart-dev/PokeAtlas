import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  isGenerationOneMove,
  isGenerationOneItem,
  validateGenerationOne,
} from '../src/generationOne.js';
import { parseMovesMarkdown, parseItemsMarkdown } from '../src/parseGuideMarkdown.js';
import {
  filterMoves,
  filterItems,
  itemImage,
  displayItemName,
  portugueseGuideText,
  normalizeGuideText,
} from '../src/guideCatalogue.js';

const read = (name) => readFileSync(new URL(`../src/data/${name}`, import.meta.url), 'utf8');
const movesMarkdown = read('pba_golpes_pokemon.md'),
  itemsMarkdown = read('pba_itens_pokemon.md');
const moves = parseMovesMarkdown(movesMarkdown),
  items = parseItemsMarkdown(itemsMarkdown);
const gameCatalogues = JSON.parse(read('pba-game-catalogues.json'));
const gameMoveDescriptionPartsPt = [1, 2, 3, 4].map((part) =>
  JSON.parse(read(`pba-game-move-descriptions-ptbr-${part}.json`)),
);
const updatedMoveDescriptionsPt = JSON.parse(read('pue-move-descriptions-ptbr.json'));
const gameMoveManualDescriptionsPt = Object.assign({}, ...gameMoveDescriptionPartsPt);
const gameItemDescriptionsPt = JSON.parse(read('pba-game-item-descriptions-ptbr.json'));
const guideMoveDescriptionsPt = new Map(
  moves.entries
    .filter((move) => move.description)
    .map((move) => [normalizeGuideText(move.name), move.description]),
);
const guideItemDescriptionsPt = new Map(
  items.entries
    .filter((item) => item.description)
    .map((item) => [normalizeGuideText(item.name), item.description]),
);

test('first-generation guides preserve 155 moves, 78 items, groups and source dates', () => {
  assert.equal(moves.entries.length, 155);
  assert.equal(items.entries.length, 78);
  assert.equal(moves.groups.length, 16);
  assert.equal(items.groups.length, 6);
  assert.equal(moves.source.extractedAt, '2026-12-04');
  assert.equal(items.source.extractedAt, '2026-12-04');
  assert.equal(moves.source.url, 'https://pbawiki.server.tec.br/pt/golpes');
  assert.equal(items.source.url, 'https://pbawiki.server.tec.br/pt/itens');
  assert.equal(new Set(moves.entries.map((e) => e.id)).size, 155);
  assert.equal(new Set(items.entries.map((e) => e.id)).size, 78);
  for (const group of items.groups)
    assert.equal(items.entries.filter((e) => e.category === group.name).length, group.count);
});
test('all in-game move and item descriptions resolve to Portuguese and cover the source catalogues', () => {
  const gameMoveIds = new Set(gameCatalogues.moves.map((move) => move.id));
  const gameItemIds = new Set(gameCatalogues.items.map((item) => item.id));
  const gameMoveDescriptionsPt = new Map(
    gameCatalogues.moves.map((move) => [
      move.id,
      updatedMoveDescriptionsPt[move.id] ||
        gameMoveManualDescriptionsPt[move.id] ||
        guideMoveDescriptionsPt.get(normalizeGuideText(move.name)) ||
        '',
    ]),
  );
  const gameMoveNamesPt = new Map(
    moves.entries.map((move) => [normalizeGuideText(move.name), move.portugueseName]),
  );
  const gameItemsPt = gameCatalogues.items.map((item) => {
    if (item.effect?.teach) {
      const taught = gameCatalogues.moves.find((move) => move.id === item.effect.teach);
      assert.ok(taught, `golpe ensinado por ${item.name}`);
      const taughtName = gameMoveNamesPt.get(normalizeGuideText(taught.name)) || taught.name;
      return {
        ...item,
        descriptionPt: `Uma Máquina Técnica que ensina o golpe ${taughtName} a um Pokémon.`,
      };
    }
    return {
      ...item,
      descriptionPt:
        item.guideDescriptionPt ||
        gameItemDescriptionsPt[item.id] ||
        guideItemDescriptionsPt.get(normalizeGuideText(item.name)) ||
        '',
    };
  });

  assert.equal(gameCatalogues.moves.length, 608);
  assert.equal(gameCatalogues.items.find(({ id }) => id === 'tm48').effect.teach, 'skill_swap');
  assert.equal(gameCatalogues.items.length, 269);
  assert.equal(Object.keys(gameMoveManualDescriptionsPt).length, 479);
  assert.equal(Object.keys(gameItemDescriptionsPt).length, 159);
  const manualMoveIds = gameMoveDescriptionPartsPt.flatMap((part) => Object.keys(part));
  assert.equal(new Set(manualMoveIds).size, manualMoveIds.length, 'sem IDs de golpes repetidos');
  for (const [index, [start, end]] of [
    [0, 240],
    [240, 360],
    [360, 480],
    [480, 607],
  ].entries()) {
    const expectedIds = gameCatalogues.moves
      .slice(start, end)
      .filter((move) => !guideMoveDescriptionsPt.has(normalizeGuideText(move.name)))
      .map((move) => move.id)
      .sort();
    assert.deepEqual(Object.keys(gameMoveDescriptionPartsPt[index]).sort(), expectedIds);
  }
  assert.deepEqual(
    Object.keys(gameMoveManualDescriptionsPt).filter((id) => !gameMoveIds.has(id)),
    [],
  );
  const expectedManualItemIds = gameCatalogues.items
    .filter(
      (item) => !item.effect?.teach && !guideItemDescriptionsPt.has(normalizeGuideText(item.name)),
    )
    .map((item) => item.id)
    .sort();
  assert.deepEqual(
    Object.keys(gameItemDescriptionsPt).filter((id) => id !== 'tm48').sort(),
    expectedManualItemIds,
  );
  assert.deepEqual(
    Object.keys(gameItemDescriptionsPt).filter((id) => !gameItemIds.has(id)),
    [],
  );
  assert.ok([...gameMoveDescriptionsPt.values()].every((description) => description.length > 20));
  assert.ok(
    gameItemsPt.every((item) => item.descriptionPt.length > 15),
    'todos os itens têm descrição PT-BR',
  );
  assert.equal(
    filterMoves(
      gameCatalogues.moves.map((move) => ({
        ...move,
        descriptionPt: gameMoveDescriptionsPt.get(move.id),
      })),
      { query: 'própria fumaça' },
    )[0]?.id,
    'smokescreen',
  );
  assert.equal(filterItems(gameItemsPt, { query: 'moída' })[0]?.id, 'razz_berry');
});
test('English move names distinguish Thunder and Thunderbolt while retaining the Portuguese prose', () => {
  const thunder = moves.entries.find((m) => m.name === 'Thunder'),
    bolt = moves.entries.find((m) => m.name === 'Thunderbolt');
  assert.equal(thunder.portugueseName, 'Trovão');
  assert.equal(bolt.portugueseName, 'Trovão');
  assert.equal(thunder.type, 'Electric');
  assert.equal(thunder.tm, 'TM25');
  assert.equal(bolt.tm, 'TM24');
  assert.notEqual(thunder.power, bolt.power);
  assert.equal(
    moves.entries.some((m) => m.name === 'Curse'),
    false,
  );
  assert.equal(moves.entries.find((m) => m.name === 'Agility').accuracy, -1);
  assert.equal(moves.entries.find((m) => m.name === 'Growth').description, null);
  assert.equal(moves.entries.find((m) => m.name === 'Hyper Beam').category, 'Físico');
});
test('item prices, unknown acquisition, special IDs and all technical machines remain source data', () => {
  const potion = items.entries.find((i) => i.name === 'Potion');
  assert.equal(potion.portugueseName, 'Poção');
  assert.equal(potion.price, 300);
  assert.match(potion.obtain, /Viridian, Pewter, Cerulean/);
  const master = items.entries.find((i) => i.name === 'Master Ball');
  assert.equal(master.price, 0);
  assert.equal(master.obtain, 'Não vendida em lojas.');
  const tms = items.entries.filter((i) => i.move);
  assert.equal(tms.length, 17);
  assert.equal(items.entries.find((i) => i.name === 'TM05 Roar').move.name, 'Roar');
  assert.equal(
    items.entries.some((i) => i.name === 'TM48'),
    false,
  );
  assert.equal(
    items.entries.some((i) => i.name === 'Bitter Herbs'),
    false,
  );
});
test('as 4 bolas novas da 1.1.0 têm fonte provada: fabricação do Técnico (profissões)', () => {
  // data/pue_profissoes.json (PUE 1.1.0, revalidado na 1.1.0b): nenhuma das 4
  // está em data/shops.json; as 4 são receitas do Técnico.
  const byId = new Map(gameCatalogues.items.map((item) => [item.id, item]));
  assert.deepEqual(byId.get('repeat_ball').guideObtain, ['Fabricação: profissão Técnico, nível 18']);
  assert.deepEqual(byId.get('heavy_ball').guideObtain, ['Fabricação: profissão Técnico, nível 24']);
  assert.deepEqual(byId.get('dusk_ball').guideObtain, ['Fabricação: profissão Técnico, nível 28']);
  assert.deepEqual(byId.get('quick_ball').guideObtain, ['Fabricação: profissão Técnico, nível 34']);
});
test('34 itens da 1.1.0b têm fonte provada: fabricação e coleta das profissões', () => {
  // data/pue_profissoes.json (PUE 1.1.0b): receitas (fabricação) e nodos de
  // coleta; mecânicas especiais em arena_advanced/profissoes.gd e prof_mundo.gd.
  const byId = new Map(gameCatalogues.items.map((item) => [item.id, item]));
  // Fabricação (18)
  assert.deepEqual(byId.get('bento_atk').guideObtain, ['Fabricação: profissão Culinária, nível 5']);
  assert.deepEqual(byId.get('bento_def').guideObtain, ['Fabricação: profissão Culinária, nível 8']);
  assert.deepEqual(byId.get('bento_spe').guideObtain, ['Fabricação: profissão Culinária, nível 11']);
  assert.deepEqual(byId.get('bento_spa').guideObtain, ['Fabricação: profissão Culinária, nível 14']);
  assert.deepEqual(byId.get('bento_spd').guideObtain, ['Fabricação: profissão Culinária, nível 17']);
  assert.deepEqual(byId.get('alloy_plate').guideObtain, ['Fabricação: profissão Técnico, nível 10']);
  assert.deepEqual(byId.get('herbal_extract').guideObtain, ['Fabricação: profissão Boticário, nível 12']);
  assert.deepEqual(byId.get('reinforced_pick').guideObtain, ['Fabricação: profissão Técnico, nível 14']);
  assert.deepEqual(byId.get('reinforced_shears').guideObtain, ['Fabricação: profissão Técnico, nível 14']);
  assert.deepEqual(byId.get('cut_gem').guideObtain, ['Fabricação: profissão Artesão, nível 16']);
  assert.deepEqual(byId.get('capture_module').guideObtain, ['Fabricação: profissão Técnico, nível 20']);
  assert.deepEqual(byId.get('capture_module_2').guideObtain, ['Fabricação: profissão Técnico, nível 30']);
  assert.deepEqual(byId.get('silver_pick').guideObtain, ['Fabricação: profissão Técnico, nível 32']);
  assert.deepEqual(byId.get('silver_shears').guideObtain, ['Fabricação: profissão Técnico, nível 32']);
  assert.deepEqual(byId.get('capture_module_3').guideObtain, ['Fabricação: profissão Técnico, nível 44']);
  assert.deepEqual(byId.get('incubator').guideObtain, ['Fabricação: profissão Geneticista, nível 5']);
  assert.deepEqual(byId.get('nature_serum').guideObtain, ['Fabricação: profissão Geneticista, nível 34']);
  assert.deepEqual(byId.get('gene_capsule').guideObtain, ['Fabricação: profissão Geneticista, nível 45']);
  // Coleta (12)
  assert.deepEqual(byId.get('copper_ore').guideObtain, ['Coleta: profissão Mineração, nível 1']);
  assert.deepEqual(byId.get('iron_ore').guideObtain, ['Coleta: profissão Mineração, nível 10']);
  assert.deepEqual(byId.get('silver_ore').guideObtain, ['Coleta: profissão Mineração, nível 20']);
  assert.deepEqual(byId.get('gold_ore').guideObtain, ['Coleta: profissão Mineração, nível 30']);
  assert.deepEqual(byId.get('meteor_shard').guideObtain, ['Coleta: profissão Mineração, nível 40']);
  assert.deepEqual(byId.get('apricorn').guideObtain, ['Coleta: profissão Botânica, nível 1']);
  assert.deepEqual(byId.get('medicinal_herb').guideObtain, ['Coleta: profissão Botânica, nível 1']);
  assert.deepEqual(byId.get('blue_apricorn').guideObtain, ['Coleta: profissão Botânica, nível 12']);
  assert.deepEqual(byId.get('vigor_root').guideObtain, ['Coleta: profissão Botânica, nível 16']);
  assert.deepEqual(byId.get('revival_herb').guideObtain, ['Coleta: profissão Botânica, nível 25']);
  assert.deepEqual(byId.get('black_apricorn').guideObtain, ['Coleta: profissão Botânica, nível 30']);
  assert.deepEqual(byId.get('moon_flower').guideObtain, ['Coleta: profissão Botânica, nível 40']);
  // Coleta especiais (4)
  assert.deepEqual(byId.get('gem_dust').guideObtain, [
    'Coleta: bônus da Mineração a partir do nível 10 (chance ao coletar)',
  ]);
  assert.deepEqual(byId.get('kelp').guideObtain, ['Coleta: profissão Pesca, em toda fisgada']);
  assert.deepEqual(byId.get('dna_sample').guideObtain, [
    'Coleta: profissão Geneticista, ao capturar ou soltar Pokémon',
  ]);
  assert.deepEqual(byId.get('rare_dna').guideObtain, [
    'Coleta: profissão Geneticista, de Pokémon Alfa; com sorte, de capturas fortes a partir do nível 25',
  ]);
});
test('move and item search work with English, Portuguese, accents, TM and combined filters', () => {
  assert.equal(filterMoves(moves.entries, { query: 'thunderbolt' })[0].name, 'Thunderbolt');
  assert.ok(filterMoves(moves.entries, { query: 'trovão', type: 'Electric' }).length >= 2);
  assert.equal(filterMoves(moves.entries, { query: 'TM24' })[0].name, 'Thunderbolt');
  assert.ok(
    filterMoves(moves.entries, { category: 'Status', tmOnly: true }).every(
      (m) => m.category === 'Status' && m.tm,
    ),
  );
  assert.deepEqual(
    filterMoves(moves.entries, { type: 'unknown' }).map((m) => m.name),
    [],
  );
  assert.ok(
    filterItems(items.entries, { query: 'pocao', category: 'Medicina' }).some(
      (i) => i.name === 'Potion',
    ),
  );
  assert.equal(filterItems(items.entries, { query: 'potion', category: 'Poké Bolas' }).length, 0);
  assert.ok(filterItems(items.entries, { query: 'Thunderbolt' }).some((i) => i.name === 'TM24'));
  assert.equal(filterMoves(moves.entries, { query: 'nonexistent move' }).length, 0);
});
test('sorting never mutates the source and uses numeric prices and power', () => {
  const first = moves.entries[0].name;
  const sorted = filterMoves(moves.entries, { sort: 'power' });
  assert.ok(sorted[0].power >= sorted[1].power);
  assert.equal(moves.entries[0].name, first);
  const byPrice = filterItems(items.entries, { sort: 'price-desc' });
  assert.equal(byPrice[0].name, 'Bicycle');
  assert.equal(filterItems(items.entries, { sort: 'price-asc' })[0].price, 0);
});
test('all 78 items have local images including the supplied Pokédex artwork', () => {
  const illustrated = items.entries.filter((i) => itemImage(i, moves.entries));
  assert.equal(illustrated.length, 78);
  for (const item of illustrated) {
    const image = itemImage(item, moves.entries);
    assert.match(image.file, /^[a-z0-9-]+\.png$/);
    const bytes = readFileSync(new URL(`../public/items/${image.file}`, import.meta.url));
    assert.equal(bytes.subarray(1, 4).toString(), 'PNG');
    assert.ok(bytes.readUInt32BE(16) >= 24);
    assert.ok(bytes.readUInt32BE(20) >= 24);
  }
  assert.equal(
    itemImage(
      items.entries.find((i) => i.name === 'Potion'),
      moves.entries,
    ).kind,
    'artwork',
  );
  assert.equal(
    itemImage(
      items.entries.find((i) => i.name === 'TM35'),
      moves.entries,
    ).file,
    'tm-fire.png',
  );
  assert.equal(
    itemImage(
      items.entries.find((i) => i.name === 'Pokedex'),
      moves.entries,
    ).file,
    'pokedex.png',
  );
  assert.equal(itemImage({ name: 'Pokédex' }, moves.entries).file, 'pokedex.png');
});
test('display localization translates labels without modifying the supplied records', () => {
  assert.equal(displayItemName({ name: 'Hp Up' }), 'HP Up');
  assert.equal(
    portugueseGuideText('Celadon 2F Items, Indigo Berries'),
    'Celadon 2º andar itens, Indigo bagas',
  );
  assert.equal(portugueseGuideText('tipo Poison e tipo Bug'), 'tipo Veneno e tipo Inseto');
  assert.equal(portugueseGuideText('MT48 Skill Swap'), 'MT48 Troca de Habilidades');
  assert.ok(items.entries.find((i) => i.name === 'Antidote').obtain.includes('2F Items'));
});
test('parsers reject bad totals, groups, duplicate rows, dates, types and malformed columns', () => {
  for (const text of [
    movesMarkdown.replace('**155 golpes**', '**154 golpes**'),
    movesMarkdown.replace('Tipo Normal (67', 'Tipo Normal (66'),
    movesMarkdown.replace('Tipo Normal', 'Tipo Inválido'),
    movesMarkdown.replace('04/12/2026', '31/02/2026'),
    movesMarkdown.replace('| **Barrage**', '| **Bind**'),
    movesMarkdown.replace('| 85 | 20 |', '| 101 | 20 |'),
    movesMarkdown.replace('| Poder | Prec. |', '| Potência | Prec. |'),
  ])
    assert.throws(() => parseMovesMarkdown(text));
  assert.throws(() => parseItemsMarkdown(itemsMarkdown.replace('**78 itens**', '**77 itens**')));
  assert.throws(() => parseItemsMarkdown(itemsMarkdown.replace('| 100 | Cura', '| -100 | Cura')));
  assert.throws(() => parseItemsMarkdown(itemsMarkdown.replace('**Roar** (Rugido)', '—')));
  assert.throws(() =>
    parseItemsMarkdown(
      itemsMarkdown.replace('https://pbawiki.server.tec.br/pt/itens', 'https://example.com'),
    ),
  );
});
test('parsers also accept CRLF and do not drop repeated Portuguese names', () => {
  assert.deepEqual(parseMovesMarkdown(movesMarkdown.replaceAll('\n', '\r\n')), moves);
  assert.deepEqual(parseItemsMarkdown(itemsMarkdown.replaceAll('\n', '\r\n')), items);
  assert.ok(moves.entries.filter((m) => m.portugueseName === 'Trovão').length === 2);
});

test('every retained entry belongs to Generation I and later entries cannot be reintroduced', () => {
  assert.ok(moves.entries.every(isGenerationOneMove));
  assert.ok(items.entries.every(isGenerationOneItem));
  assert.equal(validateGenerationOne(moves, 'moves'), moves);
  assert.equal(validateGenerationOne(items, 'items'), items);
  for (const name of ['Curse', 'Baton Pass', 'Attract', 'Iron Tail', 'Shadow Ball', 'Dragon Claw'])
    assert.equal(isGenerationOneMove({ name }), false, name);
  for (const name of [
    'Leftovers',
    'Premier Ball',
    'Oran Berry',
    'Honey',
    'Zinc',
    'Teachy Tv',
    'Silph Key Blue',
    'Flashlight',
  ])
    assert.equal(isGenerationOneItem({ name }), false, name);
  for (const name of ['Bite', 'Selfdestruct', 'Hi Jump Kick', 'Flamethrower'])
    assert.equal(isGenerationOneMove({ name }), true, name);
  assert.equal(
    moves.entries.find((m) => m.name === 'Bite').type,
    'Dark',
    'PBA types are not rewritten to historical types',
  );
  for (const name of ['Elixir', 'X Special', 'Oaks Parcel', 'Pokedex'])
    assert.equal(isGenerationOneItem({ name }), true, name);
  assert.equal(isGenerationOneItem({ name: 'TM35', move: { name: 'Flamethrower' } }), true);
  assert.equal(isGenerationOneItem({ name: 'TM51', move: { name: 'Submission' } }), false);
  assert.equal(isGenerationOneItem({ name: 'TM80', move: { name: 'Rock Slide' } }), false);
  assert.equal(isGenerationOneItem({ name: 'TM01', move: { name: 'Focus Punch' } }), false);
  assert.throws(() => validateGenerationOne({ entries: [{ name: 'Curse' }] }, 'moves'), /Curse/);
  assert.throws(
    () => validateGenerationOne({ entries: [{ name: 'Leftovers' }] }, 'items'),
    /Leftovers/,
  );
  assert.equal(
    items.groups.some((g) => ['Frutas (Bagas)', 'Ingredientes'].includes(g.name)),
    false,
  );
});
