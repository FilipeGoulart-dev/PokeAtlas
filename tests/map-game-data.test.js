import test from 'node:test';
import assert from 'node:assert/strict';
import { region } from '../src/mapRegion.js';
import locations from '../src/data/pba-locations.js';
import { mapNodeForArea, filterMapRecords } from '../src/kantoMap.js';

const group = (id) => region.groups.find((entry) => entry.id === id);

test('áreas identificadas dos dados atuais aparecem nos destinos corretos do mapa', () => {
  for (const [area, node] of [
    ['Vila Pallet (bosques) (todos os modos de encontro)', 'pallet'],
    ['Bosque de Pallet (todos os modos de encontro; chuva)', 'pallet'],
    [
      'Cidade de Viridian (parque do lago e bosque noroeste) (todos os modos de encontro)',
      'viridian',
    ],
    ['Lago da Cidade de Viridian (nado)', 'viridian'],
    ['Cidade de Pewter (arvoredo e jardim de flores) (todos os modos de encontro)', 'pewter'],
    ['Cidade de Cerulean (Canal dos Barcos) (nado)', 'cerulean'],
    ['Profundezas de Cerulean (A Fossa) (todos os modos de encontro)', 'cerulean'],
    ['Floresta de Viridian (interior do enxame de Butterfree) (encontros visíveis)', 'forest'],
    ['Águas da Rota 24 (nado)', 'route-24'],
    ['Cidade de Vermilion (porto) (nado)', 'vermilion'],
    ['Monte Lua (1º andar) (encontros visíveis)', 'moon'],
    ['New Bark Town (jardins) (encontros visíveis)', 'galeford'],
    ['Rota 26 (lago) (nado)', 'route-26'],
    ['Caverna de Cerulean (1º andar · águas) (nado)', 'cerulean-cave'],
    ['Vulcão de Cinnabar (lava) (encontros visíveis)', 'volcano'],
  ]) {
    assert.equal(mapNodeForArea(area), node, area);
    assert.ok(
      group(node).areas.some((item) => item.name === area),
      area,
    );
  }
  assert.ok(group('pallet').records.some((r) => r.pokemonName === 'Pidgey' && r.weight === 20));
  assert.ok(group('forest').records.some((r) => r.pokemonName === 'Bulbasaur'));
  assert.equal(mapNodeForArea('Pokémon aquáticos dos lagos (nado; Vara Boa)'), 'unmapped');
  assert.ok(
    group('unmapped').areas.some((a) => a.name === 'Pokémon aquáticos dos lagos (nado; Vara Boa)'),
  );
});

test('índice preserva cada encontro original, níveis, pesos e horários sem duplicar', () => {
  const indexed = region.groups
    .flatMap((g) => g.records)
    .map(({ pokemonId, pokemonName, ...r }) => JSON.stringify([pokemonId, r]))
    .sort();
  const original = Object.entries(locations.species)
    .flatMap(([id, entry]) => entry.encounters.map((r) => JSON.stringify([Number(id), r])))
    .sort();
  assert.deepEqual(indexed, original);
  const day = filterMapRecords(group('pallet').records, { period: 'dia' });
  assert.ok(day.length > 0);
  assert.ok(day.every((r) => r.period === 'dia' || r.period === 'sempre'));
  assert.ok(day.length < group('pallet').records.length);
});
