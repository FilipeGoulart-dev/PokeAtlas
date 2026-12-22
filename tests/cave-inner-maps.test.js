import assert from 'node:assert/strict';
import test from 'node:test';
import data from '../src/data/cave-inner-maps.json' with { type: 'json' };

const pinsOf = (zone) => zone.floors.flatMap((floor) => floor.pins.map((pin) => ({ floor, pin })));
const byCategory = (zone) => {
  const counts = {};
  for (const { pin } of pinsOf(zone)) counts[pin.category] = (counts[pin.category] ?? 0) + 1;
  return counts;
};

test('mapas internos das cavernas clássicas vêm do PUE 1.0.11 com grade real', () => {
  assert.equal(data.version, 'PUE 1.0.11');
  assert.deepEqual(Object.keys(data.zones), ['power', 'moon', 'rock']);
  const shape = (zone) =>
    zone.floors.map((floor) => `${floor.label} ${floor.cols}x${floor.rows.length}`);
  assert.deepEqual(shape(data.zones.power), ['1F 49x40']);
  assert.deepEqual(shape(data.zones.moon), ['1F 48x40', 'B1F 48x40', 'B2F 48x40']);
  // B1F do Rock Tunnel já com as ampliações do PUE a leste (81 colunas).
  assert.deepEqual(shape(data.zones.rock), ['1F 48x40', 'B1F 81x40']);
  for (const zone of Object.values(data.zones)) {
    for (const floor of zone.floors) {
      for (const row of floor.rows) {
        assert.equal(row.length, floor.cols, `${zone.id} ${floor.label}`);
        assert.match(row, /^[#.]+$/);
      }
    }
  }
});

test('contagens de pinos por tipo conferem com os arquivos do jogo', () => {
  assert.deepEqual(byCategory(data.zones.power), { item: 7, npc: 3, entrance: 2 });
  assert.deepEqual(byCategory(data.zones.moon), {
    sublocal: 18,
    item: 18,
    entrance: 16,
    trainer: 12,
    npc: 3,
  });
  assert.deepEqual(byCategory(data.zones.rock), {
    sublocal: 22,
    item: 5,
    entrance: 10,
    trainer: 15,
    npc: 1,
    rock: 15,
  });
});

test('pinos marcantes estão nas coordenadas de tile dos eventos', () => {
  const find = (zone, id) => pinsOf(zone).find(({ pin }) => pin.id === id);
  assert.deepEqual(find(data.zones.power, 'zapdos').pin.pos, [5, 11]);
  assert.deepEqual(find(data.zones.moon, 'mm-domefossil').pin.pos, [13, 7]);
  assert.deepEqual(find(data.zones.moon, 'mm-helixfossil').pin.pos, [14, 7]);
  assert.equal(find(data.zones.moon, 'mm-miguel').floor.label, 'B2F');
  assert.match(find(data.zones.moon, 'mm-miguel').pin.detail, /Koffing nv\. 14/);
  const bruno = find(data.zones.rock, 'sub-b1f_bruno');
  assert.equal(bruno.floor.label, 'B1F');
  assert.match(bruno.pin.detail, /Machamp nv\. 71/);
  assert.ok(find(data.zones.rock, 'sub-b1f_foreman'));
  assert.ok(find(data.zones.rock, 'rt-rock-slide-tutor'));
});

test('todos os pinos estão dentro da grade do andar, com detalhe', () => {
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
  }
});

test('encontros por andar e área incluem as tabelas das três cavernas', () => {
  assert.ok(data.zones.power.tables.power_plant.entries.some((e) => e.species === 'Voltorb'));
  assert.ok(data.zones.power.tables.power_plant_lot.entries.length > 0);
  for (const id of ['mt_moon_1f', 'mt_moon_b1f', 'mt_moon_b2f', 'mt_moon_den', 'mt_moon_zubat']) {
    assert.ok(data.zones.moon.tables[id]?.entries.length > 0, id);
  }
  // Clareira das Clefairy: sem tabela de selvagens, com a nota do estático.
  assert.equal(data.zones.moon.tables.mt_moon_grove.entries.length, 0);
  assert.match(data.zones.moon.tables.mt_moon_grove.note, /Clefable Alfa/);
  for (const id of ['rock_tunnel', 'rock_tunnel_b1f', 'rock_tunnel_water']) {
    assert.ok(data.zones.rock.tables[id]?.entries.length > 0, id);
  }
  assert.ok(data.zones.rock.tables.rock_tunnel_water.entries.some((e) => e.species === 'Poliwag'));
});

import { floorIdForTable } from '../src/components/innerMapFloors.js';

test('cada andar tem grade e pinos próprios, diferentes dos outros andares', () => {
  for (const zone of Object.values(data.zones)) {
    const grids = zone.floors.map((floor) => floor.rows.join('\n'));
    assert.equal(new Set(grids).size, grids.length, `${zone.id}: grades repetidas entre andares`);
    const pinSets = zone.floors.map((floor) => floor.pins.map((pin) => pin.id).join(','));
    assert.equal(new Set(pinSets).size, pinSets.length, `${zone.id}: pinos repetidos entre andares`);
  }
  // Mt. Moon B1F é quase só pedra (304 tiles de chão) contra 1.157 no 1F:
  // o desenho de cada andar é outro mapa, não o mesmo com outro rótulo.
  const moonFloor = Object.fromEntries(
    data.zones.moon.floors.map((floor) => [
      floor.label,
      floor.rows.join('').split('.').length - 1,
    ]),
  );
  assert.deepEqual(moonFloor, { '1F': 1157, B1F: 304, B2F: 889 });
});

test('tabela de encontros aponta para o andar dela (troca o mapa junto)', () => {
  assert.equal(floorIdForTable(data.zones.moon, 'mt_moon_1f'), '1f');
  assert.equal(floorIdForTable(data.zones.moon, 'mt_moon_b1f'), 'b1f');
  assert.equal(floorIdForTable(data.zones.moon, 'mt_moon_b2f'), 'b2f');
  assert.equal(floorIdForTable(data.zones.moon, 'mt_moon_den'), null);
  assert.equal(floorIdForTable(data.zones.rock, 'rock_tunnel'), '1f');
  assert.equal(floorIdForTable(data.zones.rock, 'rock_tunnel_b1f'), 'b1f');
  assert.equal(floorIdForTable(data.zones.power, 'power_plant'), '1f');
});
