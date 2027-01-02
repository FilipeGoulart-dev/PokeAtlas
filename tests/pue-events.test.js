import test from 'node:test';
import assert from 'node:assert/strict';
import { PUE_EVENT_DATA, EVENT_TYPES, eventAreaMapHref, eventLocationsForPokemon, groupEventLocations } from '../src/pueEventEncounters.js';
import locations from '../src/data/game-locations.json' with { type: 'json' };
import worldMap from '../src/data/pue-world-map.json' with { type: 'json' };
import staticEncounters from '../src/data/pue-static-encounters.json' with { type: 'json' };

test('eventos usam espécies e áreas válidas, sem adulterar encontros selvagens', () => {
  assert.equal(PUE_EVENT_DATA.source.version, '1.4.0c');
  const rows = Object.entries(PUE_EVENT_DATA.species).flatMap(([id, entries]) =>
    entries.map((entry) => ({ ...entry, id })),
  );
  assert.equal(rows.length, PUE_EVENT_DATA.coverage.rows);
  assert.equal(Object.keys(PUE_EVENT_DATA.species).length, PUE_EVENT_DATA.coverage.species);
  assert.equal(locations.coverage.encounterRecords, 1445);
  for (const row of rows) {
    assert.ok(locations.species[row.id], row.id);
    assert.ok(EVENT_TYPES[row.type], row.type);
    assert.equal(PUE_EVENT_DATA.areas[row.area].length, 2);
    assert.equal(row.chance, undefined);
    assert.equal(row.nodeId, undefined);
  }
  assert.ok(staticEncounters[447] && staticEncounters[280], 'preserve eventos existentes');
});

test('Dratini tem prêmio, observação e o jackpot do ferido do Túnel de Pedra', () => {
  const rows = eventLocationsForPokemon(147);
  assert.deepEqual(rows.map(({ type, area }) => [type, area]), [
    ['observation', 'glass_lagoon'],
    ['reward', 'game_corner'],
    ['wounded_jackpot', 'rock_tunnel_1f'],
    ['wounded_jackpot', 'rock_tunnel_b1f'],
  ]);
  const prize = rows.find(({ type }) => type === 'reward');
  assert.equal(prize.level, 18);
  assert.equal(prize.coins, 2800);
  assert.equal(locations.species[147].encounters.length, 2);
});

test('resgates aleatórios e feridos exibem possibilidades, tutoriais ficam separados', () => {
  const rattata = groupEventLocations(19);
  const caterpie = eventLocationsForPokemon(10);
  assert.ok(rattata.some(({ type, entries }) => type === 'wounded_tutorial' && entries.some((e) => e.area === 'route_1')));
  assert.ok(caterpie.some((e) => e.type === 'rescue_tutorial' && e.area === 'viridian_forest'));
  for (const events of Object.values(PUE_EVENT_DATA.species)) {
    for (const event of events.filter((r) => r.type === 'rescue_possible' || r.type === 'wounded_possible')) {
      assert.match(event.area, /^(route_|mt_moon_|rock_tunnel_|viridian_forest)/);
      if (event.type === 'wounded_possible') assert.ok(event.tables.length);
    }
  }
  assert.ok(eventLocationsForPokemon(77).some((r) => r.type === 'quest' && r.area === 'pallet_pier'));
});


test('links de evento levam apenas à região existente, não a pinos de captura', () => {
  const mapIds = new Set(worldMap.map(({ mapId }) => mapId));
  for (const area of Object.keys(PUE_EVENT_DATA.areas)) {
    const href = eventAreaMapHref(area);
    if (area.startsWith('island_')) {
      assert.equal(href, null, area);
      continue;
    }
    assert.ok(href, area);
    assert.ok(mapIds.has(href.slice('#map/place/'.length)), href);
  }
  assert.equal(eventAreaMapHref('glass_lagoon'), '#map/place/safari');
  assert.equal(eventAreaMapHref('game_corner'), '#map/place/celadon');
});

test('ilha: 16 viajantes, 2 chefes e a antena com métodos e níveis separados', () => {
  const expectedTravelers = [
    [252, 'island_whistle_woods', 8], [255, 'island_stranded_beach', 10],
    [258, 'island_ebbtide_marsh', 9], [447, 'island_watch_ridge', 22],
    [280, 'island_lilac_grove', 14], [133, 'island_ranger_cove', 18],
    [404, 'island_watch_ridge', 32], [334, 'island_watch_ridge', 46],
    [393, 'island_glass_lake', 12], [153, 'island_whistle_woods', 30],
    [159, 'island_ebbtide_marsh', 27], [744, 'island_watch_ridge', 16],
    [181, 'island_glass_lake', 50], [444, 'island_watch_ridge', 40],
    [419, 'island_twin_falls', 42], [190, 'island_mist_orchard', 24],
  ];
  for (const [id, area, level] of expectedTravelers) {
    const row = eventLocationsForPokemon(id).find((r) => r.type === 'island_daily_traveler');
    assert.ok(row);
    assert.equal(row.area, area);
    assert.equal(row.level, level);
    assert.equal(eventAreaMapHref(area), null);
  }
  for (const [id, area] of [[150, 'island_sanctuary'], [151, 'island_lilac_grove']]) {
    const row = eventLocationsForPokemon(id).find((r) => r.type === 'island_boss');
    assert.equal(row.area, area);
    assert.equal(row.level, 60);
    assert.equal(eventAreaMapHref(area), null);
  }
  const corviknight = eventLocationsForPokemon(823).find((r) => r.type === 'island_calm');
  assert.equal(corviknight.area, 'island_antenna');
  assert.equal(corviknight.level, undefined);
  assert.equal(eventAreaMapHref(corviknight.area), null);
  assert.equal(eventAreaMapHref('glass_lagoon'), '#map/place/safari');
  assert.equal(PUE_EVENT_DATA.coverage.types.island_daily_traveler, 16);
  assert.equal(PUE_EVENT_DATA.coverage.types.island_boss, 2);
  assert.equal(PUE_EVENT_DATA.coverage.types.island_calm, 1);
  assert.equal(PUE_EVENT_DATA.coverage.rows, 816);
  assert.equal(PUE_EVENT_DATA.coverage.species, 196);
});

test('seis objetivos de apresentação apontam apenas para regiões existentes', () => {
  for (const id of [35, 173, 36, 337]) {
    const row = eventLocationsForPokemon(id).find((r) => r.type === 'show_quest_target');
    assert.equal(row.area, 'cerulean_moon_show');
    assert.equal(eventAreaMapHref(row.area), '#map/place/cerulean');
  }
  for (const id of [120, 121]) {
    const row = eventLocationsForPokemon(id).find((r) => r.type === 'show_quest_target');
    assert.equal(row.area, 'route25_stargazers');
    assert.equal(eventAreaMapHref(row.area), '#map/place/route-25');
  }
  assert.equal(PUE_EVENT_DATA.coverage.types.show_quest_target, 6);
  assert.equal(PUE_EVENT_DATA.coverage.types.quest_target, 21);
});
