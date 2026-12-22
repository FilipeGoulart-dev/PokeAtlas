import assert from 'node:assert/strict';
import test from 'node:test';
import data from '../src/data/dungeon-inner-maps-b.json' with { type: 'json' };
import { floorIdForTable } from '../src/components/innerMapFloors.js';

const pinsOf = (zone) => zone.floors.flatMap((floor) => floor.pins.map((pin) => ({ floor, pin })));
const byCategory = (zone) => {
  const counts = {};
  for (const { pin } of pinsOf(zone)) counts[pin.category] = (counts[pin.category] ?? 0) + 1;
  return counts;
};
const find = (zone, id) => pinsOf(zone).find(({ pin }) => pin.id === id);
const overlayCount = (floor, chars) =>
  (floor.overlay ?? [])
    .join('')
    .split('')
    .filter((c) => chars.includes(c)).length;

test('lote B vem do PUE 1.0.11 com Victory, Cerulean Cave e Seafoam', () => {
  assert.equal(data.version, 'PUE 1.0.11');
  assert.deepEqual(Object.keys(data.zones), ['victory', 'cerulean-cave', 'seafoam']);
  const shape = (zone) => zone.floors.map((f) => `${f.id} ${f.cols}x${f.rows.length}`);
  assert.deepEqual(shape(data.zones.victory), ['1f 48x22', '2f 51x22', '3f 45x22']);
  assert.deepEqual(shape(data.zones['cerulean-cave']), ['1f 40x23', '2f 40x23', 'b1f 40x23']);
  assert.deepEqual(shape(data.zones.seafoam), [
    '1f 38x24',
    'b1f 38x23',
    'b2f 38x24',
    'b3f 38x24',
    'b4f 38x24',
  ]);
});

test('contagens de pinos conferem com os arquivos do jogo', () => {
  // Victory: 16 passagens, 13 treinadores (Ray & Tyra contam 2 objetos),
  // 10 itens, 10 pedras empurráveis, 4 interruptores e o tutor.
  assert.deepEqual(byCategory(data.zones.victory), {
    entrance: 16,
    trainer: 13,
    item: 10,
    boulder: 10,
    switch: 4,
    npc: 1,
  });
  // Cerulean: 14 subzonas, 15 passagens, 9 itens, 25 pedras quebráveis
  // e o covil do Mewtwo.
  assert.deepEqual(byCategory(data.zones['cerulean-cave']), {
    sublocal: 14,
    entrance: 15,
    item: 9,
    rock: 25,
    npc: 1,
  });
  // Seafoam: 24 subzonas, 40 passagens, 14 pedras empurráveis, 7 itens,
  // 2 placas e o ninho do Articuno.
  assert.deepEqual(byCategory(data.zones.seafoam), {
    sublocal: 24,
    entrance: 40,
    boulder: 14,
    item: 7,
    npc: 1,
    sign: 2,
  });
});

test('Victory Road sem sublocais inventados e com interruptores', () => {
  const victory = data.zones.victory;
  assert.equal(pinsOf(victory).filter(({ pin }) => pin.category === 'sublocal').length, 0);
  assert.match(victory.note, /não batem com a escala/);
  assert.deepEqual(find(victory, 'vr-1f-switch-20-16').pin.pos, [20, 16]);
  assert.match(find(victory, 'vr-3f-george').pin.detail, /Arcanine nv\. 54/);
  assert.equal(floorIdForTable(victory, 'victory_road_2f'), '2f');
  // Plataformas elevadas desenhadas a partir dos levels da grade.
  const platforms = victory.floors.reduce((sum, f) => sum + overlayCount(f, 'P'), 0);
  assert.ok(platforms > 200, `plataformas: ${platforms}`);
});

test('Cerulean Cave: lago desenhado, Den honesto e tabela do 2F vazia', () => {
  const cave = data.zones['cerulean-cave'];
  const water = Object.fromEntries(cave.floors.map((f) => [f.id, overlayCount(f, '~')]));
  assert.deepEqual(water, { '1f': 153, '2f': 0, b1f: 107 });
  const den = find(cave, 'mewtwo-den');
  assert.equal(den.floor.id, 'b1f');
  assert.deepEqual(den.pin.pos, [7, 12]);
  assert.match(den.pin.detail, /sala própria/);
  assert.match(den.pin.detail, /não a posição exata/);
  assert.deepEqual(cave.tables.cerulean_cave_2f.entries, []);
  assert.ok(cave.tables.cerulean_cave_1f_water.entries.every((e) => e.mode === 'swim'));
  assert.equal(floorIdForTable(cave, 'cerulean_cave_b1f_water'), 'b1f');
});

test('Seafoam: correntes e cachoeiras desenhadas, Nest honesto', () => {
  const seafoam = data.zones.seafoam;
  const floors = Object.fromEntries(seafoam.floors.map((f) => [f.id, f]));
  assert.equal(overlayCount(floors.b3f, 'W'), 20);
  assert.equal(overlayCount(floors.b3f, 'v>'), 56);
  assert.equal(overlayCount(floors.b4f, '^>'), 173);
  assert.ok(overlayCount(floors.b4f, '~') > 100);
  const nest = find(seafoam, 'articuno-nest');
  assert.equal(nest.floor.id, 'b4f');
  assert.deepEqual(nest.pin.pos, [9, 2]);
  assert.match(nest.pin.detail, /sala própria/);
  assert.ok(seafoam.tables.seafoam_b4f_water.entries.every((e) => e.mode === 'swim'));
  assert.equal(floorIdForTable(seafoam, 'seafoam_b3f_water'), 'b3f');
});

test('todos os pinos dentro da grade, com detalhe e id único por zona', () => {
  for (const zone of Object.values(data.zones)) {
    const ids = new Set();
    for (const { floor, pin } of pinsOf(zone)) {
      assert.ok(pin.pos[0] >= 0 && pin.pos[0] < floor.cols, pin.id);
      assert.ok(pin.pos[1] >= 0 && pin.pos[1] < floor.rows.length, pin.id);
      assert.ok(pin.detail, `detalhe de ${pin.id}`);
      assert.ok(!ids.has(pin.id), `id duplicado ${pin.id}`);
      ids.add(pin.id);
    }
    assert.ok(zone.floors.some((floor) => floor.id === zone.defaultFloor));
    assert.ok(ids.has(zone.defaultPin), `pino padrão de ${zone.id}`);
    const pinSets = zone.floors.map((floor) => floor.pins.map((pin) => pin.id).join(','));
    assert.equal(new Set(pinSets).size, pinSets.length, `pinos repetidos em ${zone.id}`);
  }
});
