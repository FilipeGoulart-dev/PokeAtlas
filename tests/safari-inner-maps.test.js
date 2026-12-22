import assert from 'node:assert/strict';
import test from 'node:test';
import data from '../src/data/safari-inner-maps.json' with { type: 'json' };
import { floorIdForTable } from '../src/components/innerMapFloors.js';

const pinsOf = (zone) => zone.floors.flatMap((floor) => floor.pins.map((pin) => ({ floor, pin })));
const byCategory = (zone) => {
  const counts = {};
  for (const { pin } of pinsOf(zone)) counts[pin.category] = (counts[pin.category] ?? 0) + 1;
  return counts;
};

test('mapas internos do Safári vêm do PUE 1.0.11 com os 5 setores e o Vale', () => {
  assert.equal(data.version, 'PUE 1.0.11');
  assert.deepEqual(Object.keys(data.zones), ['safari', 'safari-vale']);
  const shape = (zone) => zone.floors.map((floor) => `${floor.id} ${floor.width}x${floor.height}`);
  // Retângulos das regiões de safari_zone.json (242×112 no total).
  assert.deepEqual(shape(data.zones.safari), [
    'center 80x54',
    'north 88x68',
    'east 82x56',
    'west 76x60',
    'entry 34x14',
  ]);
  assert.deepEqual(shape(data.zones['safari-vale']), ['vale 176x112']);
});

test('contagens de pinos conferem com os arquivos do jogo', () => {
  // 5 construções, 18 placas, 14 itens, 3 chegadas, Lance, túnel e entrada.
  assert.deepEqual(byCategory(data.zones.safari), {
    building: 5,
    sign: 18,
    item: 14,
    entrance: 4,
    trainer: 1,
    sublocal: 1,
  });
  // 6 chegadas nomeadas, 4 placas bilíngues, 3 itens e a Pesquisadora Lina.
  assert.deepEqual(byCategory(data.zones['safari-vale']), {
    entrance: 6,
    sign: 4,
    item: 3,
    npc: 1,
  });
});

test('pinos marcantes estão nas coordenadas de mundo dos arquivos', () => {
  const find = (zone, id) => pinsOf(zone).find(({ pin }) => pin.id === id);
  const lance = find(data.zones.safari, 'lance');
  assert.equal(lance.floor.id, 'center');
  assert.deepEqual(lance.pin.world, [367.5, 18.5]);
  assert.match(lance.pin.detail, /Dragonite nv\. 75/);
  assert.deepEqual(find(data.zones.safari, 'sz_secret').pin.world, [243.5, -10.815]);
  assert.equal(find(data.zones.safari, 'sz_secret').floor.id, 'west');
  assert.match(find(data.zones.safari, 'sign-SZ_IlhasSign').pin.detail, /MUD ISLANDS/);
  assert.match(find(data.zones.safari, 'sign-SZ_CanaisSign').pin.detail, /não têm posição/);
  assert.equal(find(data.zones.safari, 'vale-tunnel').floor.id, 'north');
  const lina = find(data.zones['safari-vale'], 'lina');
  assert.deepEqual(lina.pin.world, [334, -79.2]);
  assert.match(
    find(data.zones['safari-vale'], 'sign-SV_TunelSign').pin.detail,
    /VALE DA GRANDE TRAVESSIA/,
  );
});

test('todos os pinos estão dentro do setor, com detalhe e id único', () => {
  for (const zone of Object.values(data.zones)) {
    const ids = new Set();
    for (const { floor, pin } of pinsOf(zone)) {
      assert.ok(pin.pos[0] >= 0 && pin.pos[0] <= floor.width, pin.id);
      assert.ok(pin.pos[1] >= 0 && pin.pos[1] <= floor.height, pin.id);
      assert.ok(pin.detail, `detalhe de ${pin.id}`);
      assert.ok(!ids.has(pin.id), `id duplicado ${pin.id}`);
      ids.add(pin.id);
    }
    assert.ok(zone.floors.some((floor) => floor.id === zone.defaultFloor));
    assert.ok(ids.has(zone.defaultPin), `pino padrão de ${zone.id}`);
  }
});

test('spawn zones por setor e tabela conferem (76 na Zona, 5 no Vale)', () => {
  const habitat = data.zones.safari.floors.flatMap((floor) => floor.habitat);
  const byTable = {};
  for (const entry of habitat) byTable[entry.table] = (byTable[entry.table] ?? 0) + 1;
  // Centros dentro de algum setor (fronteiras compartilham a fileira).
  assert.ok(byTable.safari_center >= 19);
  assert.ok(byTable.safari_north >= 26);
  assert.ok(byTable.safari_east >= 19);
  assert.ok(byTable.safari_west >= 12);
  const valeHabitat = data.zones['safari-vale'].floors[0].habitat;
  assert.equal(valeHabitat.length, 5);
  assert.deepEqual(valeHabitat.map((entry) => entry.table).sort(), [
    'safari_vale_brejo',
    'safari_vale_brejo',
    'safari_vale_manada',
    'safari_vale_planicie',
    'safari_vale_planicie',
  ]);
});

test('tabelas de encontro dos setores e do Vale, com natação e bandos', () => {
  const safari = data.zones.safari.tables;
  assert.deepEqual(
    Object.fromEntries(Object.entries(safari).map(([id, t]) => [id, t.entries.length])),
    { safari_center: 21, safari_north: 32, safari_east: 22, safari_west: 18 },
  );
  assert.ok(safari.safari_center.entries.some((e) => e.species === 'Dratini' && e.mode === 'swim'));
  assert.ok(safari.safari_west.entries.some((e) => e.species === 'Happiny'));
  const vale = data.zones['safari-vale'].tables;
  assert.ok(
    vale.safari_vale_brejo.entries.some((e) => e.species === 'Dragonair' && e.mode === 'swim'),
  );
  const herd = Object.fromEntries(vale.safari_vale_manada.entries.map((e) => [e.species, e.herd]));
  assert.deepEqual(herd, { Doduo: [3, 4], Tauros: [3, 5], Rhyhorn: [2, 3] });
});

test('botão de encontros troca o mapa do setor junto', () => {
  assert.equal(floorIdForTable(data.zones.safari, 'safari_center'), 'center');
  assert.equal(floorIdForTable(data.zones.safari, 'safari_north'), 'north');
  assert.equal(floorIdForTable(data.zones.safari, 'safari_east'), 'east');
  assert.equal(floorIdForTable(data.zones.safari, 'safari_west'), 'west');
});

test('cada setor tem desenho e pinos próprios', () => {
  const floors = data.zones.safari.floors;
  const arts = floors.map((floor) => JSON.stringify(floor.art));
  assert.equal(new Set(arts).size, arts.length);
  const pinSets = floors.map((floor) => floor.pins.map((pin) => pin.id).join(','));
  assert.equal(new Set(pinSets).size, pinSets.length);
  // Grama alta real desenhada por setor (180 retângulos no mapa inteiro).
  const grass = floors.reduce((sum, floor) => sum + floor.art.grass.length, 0);
  assert.ok(grass >= 180, `grama alta recortada: ${grass}`);
});
