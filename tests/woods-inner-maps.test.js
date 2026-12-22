import assert from 'node:assert/strict';
import test from 'node:test';
import data from '../src/data/woods-inner-maps.json' with { type: 'json' };
import forest from '../src/data/viridian-forest-inner.json' with { type: 'json' };

const pinsOf = (zone) => zone.floors.flatMap((floor) => floor.pins.map((pin) => ({ floor, pin })));
const byCategory = (zone) => {
  const counts = {};
  for (const { pin } of pinsOf(zone)) counts[pin.category] = (counts[pin.category] ?? 0) + 1;
  return counts;
};
const find = (zone, id) => pinsOf(zone).find(({ pin }) => pin.id === id);

test('mapa interno do lote 4 vem do PUE 1.0.11 só com o Bosque Antigo', () => {
  assert.equal(data.version, 'PUE 1.0.11');
  // Sem Pallet Woods: o Filipe pediu para tirar esse mapa.
  assert.deepEqual(Object.keys(data.zones), ['old-woods']);
  // Retângulo de viridian_old_woods.json (48×92).
  assert.deepEqual(
    data.zones['old-woods'].floors.map((floor) => `${floor.id} ${floor.width}x${floor.height}`),
    ['bosque 48x92'],
  );
});

test('abas da floresta dividem os pinos sem duplicar a Deer Glade', () => {
  // Mesmo recorte do componente: Floresta (X >= -60), Bosque Oeste
  // (X < -60) e Bosque Antigo no dataset próprio, uma Deer Glade só.
  const forestPins = forest.pins.filter((pin) => pin.zone === 'Floresta de Viridian');
  assert.equal(forestPins.filter((pin) => pin.pos[0] >= -60).length, 21);
  assert.equal(forestPins.filter((pin) => pin.pos[0] < -60).length, 24);
  assert.equal(
    data.zones['old-woods'].floors[0].pins.filter((pin) => pin.id === 'deer-glade').length,
    1,
  );
});

test('contagens de pinos conferem com os arquivos do jogo', () => {
  // 3 sublocais, 4 placas, 5 itens, 3 treinadores e 5 chegadas.
  assert.deepEqual(byCategory(data.zones['old-woods']), {
    sublocal: 3,
    sign: 4,
    item: 5,
    trainer: 3,
    entrance: 5,
  });
});

test('pinos marcantes estão nas coordenadas de mundo dos arquivos', () => {
  const woods = data.zones['old-woods'];
  assert.deepEqual(find(woods, 'shrine-of-years').pin.world, [-78.5, -435.5]);
  assert.deepEqual(find(woods, 'fallen-giant').pin.world, [-65.25, -417.5]);
  assert.deepEqual(find(woods, 'deer-glade').pin.world, [-64, -378]);
  assert.deepEqual(find(woods, 'sign-BA_CorcasSign').pin.world, [-73.4, -383.4]);
  assert.match(find(woods, 'pue_ba_hiker_tobias').pin.detail, /Geodude nv\. 9, Roggenrola nv\. 9/);
  assert.match(find(woods, 'pue_ba_picnicker_lis').pin.detail, /Deerling nv\. 9, Skiddo nv\. 9/);
  assert.match(find(woods, 'pue_ba_ruin_ivo').pin.detail, /Baltoy nv\. 10, Natu nv\. 10/);
});

test('todos os pinos estão dentro do mapa, com detalhe e id único', () => {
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

test('spawn zones e tabelas de encontro conferem', () => {
  const woods = data.zones['old-woods'];
  assert.equal(woods.floors[0].habitat.length, 6);
  assert.deepEqual(
    Object.fromEntries(Object.entries(woods.tables).map(([id, t]) => [id, t.entries.length])),
    { old_woods: 17, old_woods_horda: 6, old_woods_tronco: 5, pond_swim: 6 },
  );
  const herd = Object.fromEntries(woods.tables.old_woods_horda.entries.map((e) => [e.species, e]));
  assert.equal(herd.Oddish.weight, 86);
  assert.equal(herd.Stantler.behaviour, 'aggressive');
  assert.equal(herd.Gastly.time, 'night');
  assert.equal(herd.Zubat.time, 'night');
  const fallen = Object.fromEntries(
    woods.tables.old_woods_tronco.entries.map((e) => [e.species, e.weight]),
  );
  assert.deepEqual(fallen, { Phantump: 33, Teddiursa: 33, Heracross: 33, Sudowoodo: 1, Ditto: 0 });
  assert.ok(woods.tables.pond_swim.entries.every((e) => e.mode === 'swim'));
});

test('desenho usa a geometria real (árvores, grama, lago, colunas)', () => {
  const woodsArt = data.zones['old-woods'].floors[0].art;
  assert.equal(woodsArt.trees.length, 170);
  assert.equal(woodsArt.grass.length, 6);
  assert.equal(woodsArt.water.length, 1);
  assert.equal(woodsArt.props.filter((p) => p.kind === 'column').length, 6);
});
