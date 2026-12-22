import assert from 'node:assert/strict';
import test from 'node:test';
import data from '../src/data/dungeon-inner-maps-a.json' with { type: 'json' };
import { floorIdForTable } from '../src/components/innerMapFloors.js';

const pinsOf = (zone) => zone.floors.flatMap((floor) => floor.pins.map((pin) => ({ floor, pin })));
const byCategory = (zone) => {
  const counts = {};
  for (const { pin } of pinsOf(zone)) counts[pin.category] = (counts[pin.category] ?? 0) + 1;
  return counts;
};
const find = (zone, id) => pinsOf(zone).find(({ pin }) => pin.id === id);

test('lote A vem do PUE 1.0.11 com Rocket (Celadon), Torre e Diglett', () => {
  assert.equal(data.version, 'PUE 1.0.11');
  assert.deepEqual(Object.keys(data.zones), ['celadon', 'tower', 'diglett']);
  const shape = (zone) => zone.floors.map((f) => `${f.id} ${f.cols}x${f.rows.length}`);
  assert.deepEqual(shape(data.zones.celadon), [
    'b1f 28x34',
    'b2f 32x22',
    'b3f 22x27',
    'b4f 24x26',
    'lift 5x7',
  ]);
  assert.deepEqual(
    shape(data.zones.tower),
    ['1f', '2f', '3f', '4f', '5f', '6f', '7f'].map((id) => `${id} 24x20`),
  );
  assert.deepEqual(shape(data.zones.diglett), ['north 10x8', 'b1f 85x80', 'south 10x8']);
});

test('contagens de pinos conferem com os arquivos do jogo', () => {
  // Rocket: 11 Grunts + Giovanni, 18 itens (incl. escondidos, Lift Key e
  // Silph Scope) e 13 passagens (warps vizinhos agrupados).
  assert.deepEqual(byCategory(data.zones.celadon), { entrance: 13, trainer: 12, item: 18 });
  // Torre: Blue + 13 Médiums + 3 Grunts, 10 itens, Sr. Fuji, Marowak,
  // zona purificada, NPCs do saguão e 15 passagens.
  assert.deepEqual(byCategory(data.zones.tower), {
    entrance: 15,
    npc: 9,
    trainer: 17,
    item: 10,
    sublocal: 1,
  });
  // Diglett: 12 subzonas do B1F, 6 passagens e 2 NPCs das entradas.
  assert.deepEqual(byCategory(data.zones.diglett), { entrance: 6, npc: 2, sublocal: 12 });
});

test('spin tiles do Rocket Hideout com direção e tiles de parada', () => {
  const floors = Object.fromEntries(data.zones.celadon.floors.map((f) => [f.id, f]));
  const count = (floor, chars) =>
    (floor.overlay ?? [])
      .join('')
      .split('')
      .filter((c) => chars.includes(c)).length;
  assert.equal(count(floors.b2f, 'nsew'), 42);
  assert.equal(count(floors.b2f, 'x'), 12);
  assert.equal(count(floors.b3f, 'nsew'), 16);
  assert.equal(count(floors.b3f, 'x'), 6);
  assert.equal(floors.b1f.overlay, undefined);
  // Giovanni, Silph Scope e Lift Key nas coordenadas dos objetos do B4F.
  assert.deepEqual(find(data.zones.celadon, 'giovanni').pin.pos, [19, 4]);
  assert.deepEqual(find(data.zones.celadon, 'silph-scope').pin.pos, [20, 5]);
  assert.deepEqual(find(data.zones.celadon, 'lift-key').pin.pos, [3, 2]);
  assert.equal(find(data.zones.celadon, 'giovanni').floor.id, 'b4f');
});

test('Torre: Marowak, zona purificada, Sr. Fuji e lápides por andar', () => {
  const tower = data.zones.tower;
  assert.deepEqual(find(tower, 'marowak-ghost').pin.pos, [11, 15]);
  assert.match(find(tower, 'marowak-ghost').pin.detail, /nv\. 30/);
  assert.equal(find(tower, 'purified-zone').floor.id, '5f');
  assert.deepEqual(find(tower, 'mr-fuji').pin.pos, [11, 4]);
  assert.match(find(tower, 'rival-blue').pin.detail, /Wartortle nv\. 25/);
  const tombs = (id) =>
    (tower.floors.find((f) => f.id === id).overlay ?? []).join('').split('T').length - 1;
  assert.equal(tombs('2f'), 71);
  assert.equal(tombs('5f'), 57);
  // 6F/7F usam a grade final do PUE, sem as lápides removidas.
  assert.equal(tombs('6f'), 0);
  assert.equal(tombs('7f'), 0);
});

test('tabelas da Torre e da Diglett trocam o andar junto', () => {
  const tower = data.zones.tower;
  assert.equal(floorIdForTable(tower, 'pokemon_tower_5f'), '5f');
  assert.equal(floorIdForTable(tower, 'pokemon_tower_7f'), '7f');
  assert.deepEqual(tower.tables.pokemon_tower_1f.entries, []);
  assert.deepEqual(tower.tables.pokemon_tower_6f.entries, []);
  assert.match(tower.tables.pokemon_tower_6f.note, /Marowak fantasma/);
  assert.ok(tower.tables.pokemon_tower_5f.entries.some((e) => e.species === 'Haunter'));
  assert.equal(floorIdForTable(data.zones.diglett, 'digletts_cave'), 'b1f');
  assert.deepEqual(data.zones.diglett.tables.digletts_cave.entries.map((e) => e.species).sort(), [
    'Diglett',
    'Dugtrio',
    'Paras',
    'Zubat',
  ]);
  // Rocket Hideout não tem selvagens: sem tabelas.
  assert.deepEqual(data.zones.celadon.tables, {});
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
    // Cada andar tem pinos próprios (as entradas norte/sul da Diglett
    // compartilham a mesma grade nos dados do jogo, mas não os pinos).
    const pinSets = zone.floors.map((floor) => floor.pins.map((pin) => pin.id).join(','));
    assert.equal(new Set(pinSets).size, pinSets.length, `pinos repetidos em ${zone.id}`);
  }
});
