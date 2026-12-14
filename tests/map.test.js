import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseLocationsMarkdown } from '../src/parseLocationsMarkdown.js';
import { MAP_HEIGHT, MAP_WIDTH, mapNodes } from '../src/data/kanto-map.js';
import {
  buildMapIndex,
  mapNodeForArea,
  filterMapRecords,
  searchMapGroups,
} from '../src/kantoMap.js';

const pokemon = JSON.parse(readFileSync(new URL('../src/data/pokemon.json', import.meta.url)));
const data = parseLocationsMarkdown(
  readFileSync(new URL('../src/data/pba_localizacoes_pokemon.md', import.meta.url), 'utf8'),
  pokemon.filter((p) => p.id <= 151),
);
const index = buildMapIndex(data, pokemon, mapNodes);

test('map covers 26 numbered routes and keeps every legacy encounter exactly once', () => {
  assert.equal(new Set(mapNodes.map((n) => n.id)).size, mapNodes.length);
  assert.equal(mapNodes.filter((n) => n.kind === 'route').length, 26);
  assert.equal(index.areaCount, 132);
  assert.equal(index.recordCount, 1016);
  assert.equal(index.groups.length, 50);
  for (const p of pokemon.filter((p) => p.id <= 151)) {
    const actual = index.groups
      .flatMap((g) => g.records)
      .filter((e) => e.pokemonId === p.id)
      .map(({ pokemonId, pokemonName, ...record }) => record);
    const sort = (rows) => rows.map((row) => JSON.stringify(row)).sort();
    assert.deepEqual(sort(actual), sort(data.species[p.id].encounters), p.name);
  }
  assert.ok(
    index.groups.every((g) => !('pokemon' in g)),
    'No hardcoded reference-game Pokémon claims',
  );
  assert.ok(index.groups.flatMap((g) => g.records).every((e) => e.pokemonId <= 151));
});

test('source subareas group with their numbered routes and original names remain untouched', () => {
  for (const [name, id] of [
    ['route_24_water', 'route-24'],
    ['route_25_cove', 'route-25'],
    ['Rota 6 (lagoa)', 'route-6'],
    ['Floresta Viridiana', 'forest'],
    ['Parte interna da Floresta de Viridian', 'forest'],
    ['Arredores da Floresta de Viridian', 'forest'],
    ['Zona Safari Norte', 'safari'],
    ['Torre Pokémon 3F', 'tower'],
  ])
    assert.equal(mapNodeForArea(name), id);
  assert.ok(
    index.groups.find((g) => g.id === 'route-24').areas.some((a) => a.name === 'route_24_water'),
  );
  assert.equal(mapNodeForArea('Rota 26'), 'route-26');
  assert.equal(mapNodeForArea('Local futuro ainda não posicionado'), 'unmapped');
});

test('ambiguous locations retain all records without invented map coordinates', () => {
  const group = index.groups.find((g) => g.id === 'unmapped');
  assert.equal(group.x, undefined);
  assert.equal(group.y, undefined);
  assert.ok(group.areas.some((a) => a.name === 'Nadadores de lagoa'));
  for (const area of group.areas) assert.equal(mapNodeForArea(area.name), 'unmapped');
  assert.ok(
    searchMapGroups(index.groups, { query: 'Nadadores de lagoa' }).some((g) => g.id === 'unmapped'),
  );
});

test('map search composes name, number, layer, area and time filters', () => {
  assert.deepEqual(
    searchMapGroups(index.groups, { query: 'Bulbasaur' }).map((g) => g.id),
    ['forest'],
  );
  assert.deepEqual(
    searchMapGroups(index.groups, { query: '#001' }).map((g) => g.id),
    ['forest'],
  );
  assert.equal(searchMapGroups(index.groups, { query: 'Bulbasaur', period: 'dia' }).length, 0);
  assert.equal(searchMapGroups(index.groups, { query: 'Bulbasaur', period: 'noite' }).length, 1);
  assert.equal(searchMapGroups(index.groups, { layer: 'routes' }).length, 26);
  assert.ok(searchMapGroups(index.groups, { layer: 'cities' }).every((g) => g.kind === 'city'));
  assert.ok(
    searchMapGroups(index.groups, { layer: 'points' }).every(
      (g) => !['city', 'route'].includes(g.kind),
    ),
  );
  const forest = index.groups.find((g) => g.id === 'forest');
  const rows = filterMapRecords(forest.records, {
    query: 'Bulbasaur',
    period: 'noite',
    area: 'Floresta Viridiana',
  });
  assert.equal(rows.length, 1);
  assert.deepEqual([rows[0].min, rows[0].max, rows[0].chance], [4, 6, 0.09]);
  const pikachu = index.groups.flatMap((g) => g.records).filter((e) => e.pokemonId === 25);
  assert.equal(filterMapRecords(pikachu, { period: 'dia' }).length, 3);
  assert.equal(filterMapRecords(pikachu, { period: 'noite' }).length, 2);
  assert.equal(
    filterMapRecords(pikachu, { period: 'noite' }).find((e) => e.period === 'sempre').chance,
    27.99,
  );
});

test('destinations without source records never get inferred catches', () => {
  assert.deepEqual(index.groups.find((g) => g.id === 'indigo').records, []);
  assert.equal(
    index.groups.flatMap((g) => g.records).filter((e) => e.pokemonId === 2 || e.pokemonId === 150)
      .length,
    0,
  );
});

test('positioned plaques stay inside the map and match Portuguese plaque queries', () => {
  const positioned = mapNodes.filter((n) => Number.isFinite(n.x));
  assert.equal(positioned.length, 48);
  for (const node of positioned) {
    assert.ok(node.x > 0 && node.x < MAP_WIDTH, node.id);
    assert.ok(node.y > 0 && node.y < MAP_HEIGHT, node.id);
    assert.ok(Array.isArray(node.plaque) && node.plaque.length >= 1, node.id);
  }
  assert.ok(
    searchMapGroups(index.groups, { query: 'Cidade Cerulean' }).some((g) => g.id === 'cerulean'),
  );
  assert.ok(
    searchMapGroups(index.groups, { query: 'Ilha Cinnabar' }).some((g) => g.id === 'cinnabar'),
  );
});

test('Coop Gible is indexed in Rock Tunnel with estimated chance and unknown timing', async () => {
  const { withCoopLocations } = await import('../src/coopLocations.js');
  const coopIndex = buildMapIndex(withCoopLocations(data), pokemon, mapNodes);
  const rock = coopIndex.groups.find((g) => g.id === 'rock');
  const row = rock.records.find((record) => record.pokemonId === 443);
  assert.equal(row.location, 'Túnel de rocha B1F');
  assert.equal(row.chance, 16.67);
  assert.equal(row.estimated, true);
  assert.equal(row.min, null);
  assert.equal(row.period, null);
  assert.equal(filterMapRecords(rock.records, { query: '0443' }).length, 1);
  assert.equal(filterMapRecords(rock.records, { query: 'Gible', period: 'dia' }).length, 0);
});

test('mapa conta o que falta capturar por destino e respeita dia/noite', async () => {
  const { missingByGroup, nextTargets } = await import('../src/kantoMap.js');
  const all = missingByGroup(index.groups, []);
  for (const group of index.groups) assert.equal(all[group.id], group.pokemonIds.length, group.id);
  const route1 = index.groups.find((g) => g.id === 'route-1');
  const caughtRoute1 = missingByGroup(index.groups, route1.pokemonIds);
  assert.equal(caughtRoute1['route-1'], 0);
  const night = missingByGroup(index.groups, [], 'noite');
  assert.ok(index.groups.every((g) => night[g.id] <= all[g.id]));

  const targets = nextTargets(data.species, pokemon, [], { limit: 5 });
  assert.equal(targets.length, 5);
  for (let i = 1; i < targets.length; i++)
    assert.ok((targets[i - 1].encounter.chance || 0) >= (targets[i].encounter.chance || 0));
  const first = targets[0].pokemon.id;
  assert.ok(
    !nextTargets(data.species, pokemon, [first], { limit: 5 }).some((t) => t.pokemon.id === first),
  );
});
