import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  buildMapPins,
  destinationForRequest,
  destinationForTmObtain,
  destinationForTrainerArea,
  destinationForZone,
  pinSummary,
  pinTypesFor,
} from '../src/mapPins.js';

const read = (name) =>
  JSON.parse(readFileSync(new URL(`../src/data/${name}`, import.meta.url), 'utf8'));
const sources = {
  fishing: read('pue-fishing.json'),
  swimmers: read('pue-swimmers.json'),
  catalogues: read('pba-game-catalogues.json'),
  exploration: read('pue-exploration.json'),
  rosters: read('pue-battle-rosters.json'),
  staticEncounters: read('pue-static-encounters.json'),
};
const pins = buildMapPins(sources);
const worldMap = read('pue-world-map.json');
const positioned = new Set(worldMap.map(({ mapId }) => mapId));

test('map-pins.json gravado é exatamente a agregação dos datasets atuais', () => {
  assert.deepEqual(read('map-pins.json'), pins);
});

test('toda camada agregada cai num destino com posição existente no mapa', () => {
  assert.equal(worldMap.length, 53);
  assert.equal(positioned.size, 51);
  for (const destinationId of Object.keys(pins.destinations))
    assert.ok(positioned.has(destinationId), destinationId);
  // 45 dos 51 lugares posicionados têm alguma camada além dos encontros.
  assert.equal(Object.keys(pins.destinations).length, 45);
  for (const id of ['diglett', 'mill-hill', 'route-7', 'sea-cottage', 'tower', 'victory'])
    assert.equal(pins.destinations[id], undefined, id);
});

test('contagens fecham com as fontes, sem perder registro', () => {
  assert.deepEqual(pins.meta.contagens, {
    destinosComCamadas: 45,
    zonasPesca: 42,
    registrosPesca: 658,
    locaisNadadores: 46,
    registrosNadadores: 256,
    obtencoesTm: 57,
    tmsSemObtencao: 1,
    segredos: 6,
    pedidos: 38,
    treinadoresRegionais: 41,
  });
  const tms = sources.catalogues.items.filter((item) => item.category === 'tm');
  assert.equal(tms.length, 52);
  assert.equal(
    tms.filter((item) => (item.guideObtain ?? []).length > 0).length,
    51,
    '51 de 52 TMs têm localização conhecida',
  );
});

test('sem posição: só o que os dados não nomeiam, rotulado e sem pino', () => {
  assert.deepEqual(
    pins.unmapped.fishing.map((zone) => [zone.zone, zone.records.length]),
    [['pond_swim', 15]],
  );
  assert.deepEqual(
    pins.unmapped.swimmers.map((zone) => [zone.zone, zone.records.length]),
    [['pond_swim', 6]],
  );
  assert.deepEqual(
    pins.unmapped.tms.map((tm) => tm.name),
    ['TM40 Aerial Ace', 'TM51 Submission'],
  );
  assert.equal(pins.unmapped.tms[1].obtain, null);
  assert.deepEqual(
    pins.unmapped.trainers.map((trainer) => trainer.name),
    ['Tobias', 'Lis', 'Ivo'],
  );
  assert.equal(pins.unmapped.requests.length, 0);
  assert.equal(pins.unmapped.secrets.length, 0);
});

test('mapeamento de zonas, pedidos, treinadores e TMs usa só o que o dado nomeia', () => {
  assert.equal(destinationForZone('route_25_cove'), 'route-25');
  assert.equal(destinationForZone('cerulean_cave_1f_water'), 'cerulean-cave');
  assert.equal(destinationForZone('safari_vale_brejo'), 'safari');
  assert.equal(destinationForZone('pond_swim'), null);

  assert.equal(
    destinationForRequest({ id: 'floresta_bussola', area: 'FLORESTA DE VIRIDIAN' }),
    'forest',
  );
  assert.equal(
    destinationForRequest({ id: 'rota1_espantalho', area: 'SÍTIO SOL NASCENTE' }),
    'route-1',
  );
  assert.equal(destinationForRequest({ id: 'x', area: 'PEIXARIA, MARGEM OESTE' }), 'cerulean');

  assert.equal(destinationForTrainerArea('Floresta de Viridian oeste'), 'forest');
  assert.equal(destinationForTrainerArea('New Bark Town'), 'galeford');
  assert.equal(destinationForTrainerArea('Área expandida (ba)'), null);

  assert.equal(destinationForTmObtain('Rota 12, item no chão (requer Surf)'), 'route-12');
  assert.equal(destinationForTmObtain('Mt. Moon, na toca do Onix'), 'moon');
  assert.equal(destinationForTmObtain('Compra: Platô Indigo: TMs'), 'indigo');
  assert.equal(destinationForTmObtain('Presente do Victor, no terraço do CLUB'), null);
});

test('painel do lugar junta as camadas do destino', () => {
  const cerulean = pins.destinations.cerulean;
  assert.ok(cerulean.fishing.some((zone) => zone.zone === 'cerulean_lake'));
  assert.ok(cerulean.swimmers.some((zone) => zone.zone === 'cerulean_canal'));
  assert.ok(cerulean.tms.some((tm) => tm.name.startsWith('TM03')));
  assert.ok(cerulean.requests.length >= 3);
  assert.ok(cerulean.trainers.length >= 1);
  assert.deepEqual(pinTypesFor(cerulean, 10), [
    'encounters',
    'fishing',
    'swimmers',
    'tms',
    'quests',
  ]);

  const seafoam = pins.destinations.seafoam;
  assert.ok(seafoam.secrets.some((secret) => secret.dexId === 144));
  assert.ok(pinTypesFor(seafoam, 5).includes('secrets'));

  const summary = pinSummary(pins.destinations['route-25']);
  assert.ok(summary.some((item) => item.id === 'fishing' && item.label.includes('4 zonas')));
  assert.deepEqual(pinSummary(undefined), []);
  assert.deepEqual(pinTypesFor(undefined, 0), []);
});

test('os pinos do Safari refletem as duas novas linhas de nado de Blastoise', () => {
  const zones = pins.destinations.safari.swimmers;
  for (const id of ['safari_center', 'safari_west']) {
    const zone = zones.find((row) => row.zone === id);
    assert.deepEqual(zone.records.find((row) => row[0] === 9).slice(0, 5), [9, 38, 40, 0.17, 'any']);
  }
});
