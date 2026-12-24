import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { descriptions, filterPokemon } from '../src/lib.js';
import { pokemonById, sanitizePokemonIds, validPokemonIds } from '../src/pokedex.js';
import { attackMultiplier, defenseMatchups } from '../src/typeChart.js';
const pokemon = JSON.parse(readFileSync(new URL('../src/data/pokemon.json', import.meta.url)));
test('Pokédex nacional contém 1025 espécies, sem duplicar a linha Coop', () => {
  assert.equal(pokemon.length, 1025);
  for (let i = 1; i <= 1025; i++) {
    const p = pokemon[i - 1];
    assert.equal(p.id, i);
    assert.equal(Object.keys(p.stats).length, 6);
    assert.ok(p.types.length && p.abilities.length);
    if (i <= 151 || (i >= 443 && i <= 445)) {
      assert.ok(existsSync(`public/pokemon/${i}.gif`));
      assert.ok(existsSync(`public/sprites/${i}.png`));
    } else assert.equal(p.referenceOnly, true);
  }
  assert.equal(pokemon[151].name, 'Chikorita');
  assert.equal(pokemon[1024].name, 'Pecharunt');
});
test('types, stats and abilities use original Generation III data', () => {
  assert.deepEqual(pokemon[34].types, ['Normal']);
  assert.deepEqual(pokemon[80].types, ['Electric', 'Steel']);
  assert.equal(pokemon[24].stats.Defense, 30);
  assert.equal(pokemon[11].stats['Sp. Attack'], 80);
  assert.deepEqual(pokemon[93].abilities, ['Levitate']);
});
test('search and collection filters compose without mutating source', () => {
  assert.equal(filterPokemon(pokemon, { search: '#025' })[0].name, 'Pikachu');
  assert.equal(filterPokemon(pokemon.slice(0, 151), { search: 'char', type: 'Fire' }).length, 3);
  assert.equal(filterPokemon(pokemon, { status: 'caught', caught: [25, 151] }).length, 2);
  assert.equal(filterPokemon(pokemon, { status: 'favorites', favorites: [6] })[0].id, 6);
  assert.equal(filterPokemon(pokemon.slice(0, 151), { sort: 'name' })[0].name, 'Abra');
  assert.equal(pokemon[0].name, 'Bulbasaur');
});
test('reference Pokémon data and its importer contain no alternative location source', () => {
  for (const p of pokemon) assert.equal(Object.hasOwn(p, 'encounters'), false);
  const importer = readFileSync(new URL('../scripts/import-data.py', import.meta.url), 'utf8');
  assert.equal(importer.includes('wild_encounters.json'), false);
  assert.equal(importer.includes("'encounters':"), false);
});
test('Generation III defensive type multipliers include double weaknesses and immunities', () => {
  const charizard = defenseMatchups(['Fire', 'Flying']);
  assert.equal(charizard.find((x) => x.type === 'Rock').multiplier, 4);
  assert.equal(charizard.find((x) => x.type === 'Ground').multiplier, 0);
  assert.equal(defenseMatchups(['Steel']).find((x) => x.type === 'Ghost').multiplier, 0.5);
});

test('Coop Gible family has official stats and linked evolutions', () => {
  const [gible, gabite, garchomp] = pokemon.slice(442, 445);
  assert.deepEqual(gible.types, ['Dragon', 'Ground']);
  assert.equal(gible.stats.HP, 58);
  assert.equal(gabite.stats.Speed, 82);
  assert.equal(garchomp.stats.Attack, 130);
  assert.deepEqual(gible.evolution.next, [['444', 'Level 24']]);
  assert.deepEqual(gabite.evolution.next, [['445', 'Level 48']]);
  assert.deepEqual(garchomp.evolution.prev, ['444', 'Level 48']);
  assert.equal(filterPokemon(pokemon, { search: '#0443' })[0].name, 'Gible');
});

test('descrições PT-BR da Pokédex da linha Coop usam registros de Pokémon Scarlet', () => {
  assert.match(descriptions[443], /Esconde-se em cavernas/);
  assert.match(descriptions[443], /lascar seus dentes/);
  assert.match(descriptions[444], /troca de pele e perde as escamas/);
  assert.match(descriptions[444], /revigorar até um corpo exausto/);
  assert.match(descriptions[445], /lâminas de vento capazes de derrubar árvores próximas/);
  for (const id of [443, 444, 445])
    assert.match(descriptions[id], /linha Coop de Pokémon Ultimate Evolved/);
});

test('descrições PT-BR cobrem todas as espécies da Pokédex nacional', () => {
  assert.deepEqual(
    Object.keys(descriptions).map(Number),
    pokemon.map((p) => p.id),
  );
  for (const p of pokemon) {
    assert.equal(typeof descriptions[p.id], 'string', p.name);
    assert.ok(descriptions[p.id].trim().length > 0, p.name);
  }
});

test('cada evolução da Pokédex nacional está ligada nos dois sentidos, sem duplicatas', () => {
  for (const p of pokemon) {
    const { prev, next = [] } = p.evolution;
    if (prev) {
      const children = pokemonById[prev[0]].evolution.next;
      assert.deepEqual(
        children?.filter(([id]) => Number(id) === p.id),
        [[String(p.id), prev[1]]],
        p.name,
      );
    }
    for (const [id, method] of next) {
      assert.deepEqual(pokemonById[id].evolution.prev, [String(p.id), method], p.name);
    }
  }
  assert.deepEqual(
    pokemonById[123].evolution.next.map(([id]) => Number(id)),
    [212, 900],
  );
  assert.match(pokemonById[865].evolution.prev[1], /Forma de Galar/);
});

test('as ferramentas usam o mesmo conjunto de IDs e a busca nacional não confunde números', () => {
  assert.deepEqual(
    [...validPokemonIds],
    pokemon.map((p) => p.id),
  );
  assert.deepEqual(Object.values(pokemonById), pokemon);
  for (const [search, id] of [
    ['025', 25],
    ['#25', 25],
    ['152', 152],
    ['#0443', 443],
    ['flabebe', 669],
    ['1025', 1025],
  ]) {
    assert.deepEqual(
      filterPokemon(pokemon, { search }).map((p) => p.id),
      [id],
    );
  }
  assert.deepEqual(
    sanitizePokemonIds(['152', true, -1, null, 152, '0443', 1025, 1026]),
    [152, 443, 1025],
  );
  assert.deepEqual(sanitizePokemonIds(null), []);
});

test('relações de Fada complementam a tabela de FR/LG', () => {
  assert.equal(attackMultiplier('Fairy', ['Dragon', 'Dark']), 4);
  assert.equal(attackMultiplier('Fairy', ['Poison', 'Steel']), 0.25);
  assert.equal(attackMultiplier('Dragon', ['Fairy']), 0);
  assert.equal(attackMultiplier('Dark', ['Fairy']), 0.5);
  assert.equal(attackMultiplier('Steel', ['Fairy']), 2);
});
