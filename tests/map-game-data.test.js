import test from 'node:test';
import assert from 'node:assert/strict';
import { region } from '../src/mapRegion.js';
import locations from '../src/data/pba-locations.js';
import places from '../src/data/pue-world-map.json' with { type: 'json' };
import { mapNodeForArea, filterMapRecords, searchMapGroups } from '../src/kantoMap.js';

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
    ['New Bark Town (colina) (encontros visíveis)', 'mill-hill'],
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
  assert.equal(mapNodeForArea('Pokémon aquáticos dos lagos (nado)'), 'unmapped');
  assert.ok(group('unmapped').areas.some((a) => a.name === 'Pokémon aquáticos dos lagos (nado)'));
});

test('os 47 pontos do PUE têm destinos próprios, incluindo marcos sem encontros', () => {
  assert.equal(places.filter(({ entrance }) => !entrance).length, 47);
  assert.equal(new Set(places.map(({ id }) => id)).size, places.length);
  assert.equal(
    new Set(places.filter(({ entrance }) => !entrance).map(({ mapId }) => mapId)).size,
    46,
  );
  assert.ok(places.every(({ mapId }) => group(mapId) && mapId !== 'unmapped'));
  assert.equal(places.filter(({ kind }) => kind === 'route').length, 26);
  const daycare = places.find(({ id }) => id === 'route_5');
  assert.equal(daycare.name, 'ROUTE 5 DAY CARE');
  assert.equal(daycare.display, 'Creche da Rota 5');
  assert.equal(daycare.mapId, 'route-5');
  assert.ok(
    searchMapGroups(region.groups, { layer: 'routes' }).some(({ id }) => id === daycare.mapId),
  );
  assert.deepEqual(
    places.filter(({ marker, entrance }) => marker && !entrance).map(({ id, x, y }) => [id, x, y]),
    [
      ['rt_4', 0.547, 0.228],
      ['rt_7', 0.547, 0.385],
      ['rt_16', 0.445, 0.352],
      ['rt_22', 0.273, 0.479],
    ],
  );
  const anchors = Object.fromEntries(
    places.filter(({ nearby }) => nearby).map(({ mapId, nearby }) => [mapId, nearby]),
  );
  assert.deepEqual(anchors, {
    cerulean: ['cerulean-cave'],
    lavender: ['tower'],
    cinnabar: ['volcano'],
    'route-2': ['diglett'],
    'route-10': ['power'],
    'route-11': ['diglett'],
  });
  for (const id of Object.values(anchors).flat()) assert.ok(group(id).records.length > 0);
  assert.equal(group('sea-cottage').records.length, 0);
  assert.ok(group('mill-hill').records.length > 0);
  for (const [query, id] of [
    ['Sea Cottage', 'sea-cottage'],
    ['Colina dos Moinhos', 'mill-hill'],
    ['GaleFord', 'galeford'],
  ]) {
    assert.ok(
      searchMapGroups(region.groups, { query }).some((destination) => destination.id === id),
    );
  }
  assert.ok(searchMapGroups(region.groups, { layer: 'cities' }).some(({ id }) => id === 'indigo'));
});

test('as plaquinhas adicionais usam as entradas confirmadas nos mapas de zona do PUE', () => {
  const entrances = places.filter(({ entrance }) => entrance);
  assert.deepEqual(
    entrances.map(({ mapId, entrance }) => [mapId, entrance.zone, entrance.world]),
    [
      ['cerulean-cave', 'cerulean_city', [436, -445.9]],
      ['power', 'route_10', [785, -403]],
      ['tower', 'lavender_town', [744.75, -279.9]],
      ['diglett', 'route_11', [541, -80.2]],
      ['diglett', 'route_2', [38, -373.7]],
      ['volcano', 'cinnabar_island', [49.4, 237]],
    ],
  );
  for (const { mapId, x, y, marker, plaque } of entrances) {
    assert.ok(
      [x, y, marker.x, marker.y].every((n) => n > 0 && n < 1),
      mapId,
    );
    assert.ok(plaque.startsWith(group(mapId).pt), mapId);
  }
});

test('índice preserva cada encontro original, níveis, pesos e horários sem duplicar', () => {
  const indexed = region.groups
    .flatMap((g) => g.records)
    .filter((record) => !record.nodeId)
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

test('PUE 1.0.3 indexa resgates e ovos de chefe pelo destino confirmado', () => {
  for (const [species, destination, method, min, max] of [
    ['Riolu', 'route-3', 'Resgate', 9, 16],
    ['Ralts', 'forest', 'Evento da Pousada', 8, 8],
    ['Articuno', 'seafoam', 'Ovo de chefe', 55, 55],
    ['Zapdos', 'power', 'Ovo de chefe', 55, 55],
    ['Moltres', 'volcano', 'Ovo de chefe', 55, 55],
  ]) {
    const records = group(destination).records.filter(
      (row) => row.pokemonName === species && row.nodeId,
    );
    assert.equal(records.length, 1, species);
    assert.deepEqual([records[0].method, records[0].min, records[0].max], [method, min, max]);
    assert.ok(
      searchMapGroups(region.groups, { query: species }).some((row) => row.id === destination),
    );
  }
  assert.equal(
    group('cerulean-cave').records.some((row) => row.pokemonName === 'Mewtwo'),
    false,
  );
});

test('PUE 1.0.11 integra os pesos e as coordenadas do Vale da Grande Travessia', () => {
  assert.equal(locations.source.name, 'Project Ultimate Evolved 1.0.11');
  assert.equal(locations.coverage.encounterTables, 192);
  assert.equal(locations.coverage.encounterRecords, 1440);
  const safari = group('safari');
  const valley = safari.records.filter(({ location }) =>
    location.includes('Vale da Grande Travessia'),
  );
  assert.equal(valley.length, 25);
  const tauros = valley.find(
    ({ pokemonName, location }) => pokemonName === 'Tauros' && location.includes('(manada)'),
  );
  assert.deepEqual([tauros.min, tauros.max, tauros.weight], [26, 30, 10]);
  const anchor = places.find(({ mapId }) => mapId === 'safari');
  const tunnel = anchor.landmarks.find(({ id }) => id === 'sv_tunel');
  assert.deepEqual(tunnel.world, [390.5, -73.5]);
  const herd = anchor.landmarks.find(({ table }) => table === 'safari_vale_manada');
  assert.deepEqual(herd.world, [350, -152]);
  assert.equal(places.flatMap(({ landmarks }) => landmarks ?? []).length, 16);
});

test('PUE 1.0.11 desloca os encontros de Scyther e Pinsir para o Safári', () => {
  for (const id of [123, 127]) {
    const encounters = locations.species[id].encounters;
    assert.ok(encounters.length);
    assert.ok(encounters.every(({ location }) => location.startsWith('Zona Safari')));
    assert.ok(
      encounters.some(({ location, period }) => location.includes('(norte)') && period === 'noite'),
    );
  }
  assert.ok(
    locations.species[132].encounters.some(
      ({ location, disguised }) => disguised && location.includes('Gigante Caído'),
    ),
  );
});
