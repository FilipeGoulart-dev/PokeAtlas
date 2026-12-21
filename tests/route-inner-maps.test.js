import assert from 'node:assert/strict';
import test from 'node:test';
import data from '../src/data/route-inner-maps.json' with { type: 'json' };

const pinsOf = (zone) => zone.floors.flatMap((floor) => floor.pins.map((pin) => ({ floor, pin })));
const byCategory = (zone) => {
  const counts = {};
  for (const { pin } of pinsOf(zone)) counts[pin.category] = (counts[pin.category] ?? 0) + 1;
  return counts;
};
const find = (zone, id) => pinsOf(zone).find(({ pin }) => pin.id === id);

test('mapas internos dos lotes 5 e 6 vêm do PUE 1.0.9 com as Rotas 1 a 8', () => {
  assert.equal(data.version, 'PUE 1.0.9');
  assert.deepEqual(Object.keys(data.zones), [
    'route-1',
    'route-2',
    'route-3',
    'route-4',
    'route-5',
    'route-6',
    'route-7',
    'route-8',
  ]);
  // Trechos recortados dos retângulos de route_1.json … route_8.json
  // (128×85,5 / 146×188 / 216×74 / 168×76 / 156×80 / 48×80 / 48×40 /
  // 144×40): um mapa inteiro por trecho; a Rota 7 cabe num mapa só.
  assert.deepEqual(
    Object.values(data.zones).map((zone) =>
      zone.floors.map((floor) => `${floor.id} ${floor.width}x${floor.height}`).join(' · '),
    ),
    [
      'estrada 66x85.5 · trilha-leste 62x85.5',
      'sul 96x58 · prado 50x58 · leste 36x130 · norte 60x30',
      'estrada-oeste 108x40 · estrada-leste 108x40 · sope-oeste 108x34 · sope-leste 108x34',
      'estrada-oeste 84x40 · estrada-leste 84x40 · vale-oeste 84x36 · vale-leste 84x36',
      'norte 96x41 · sul 96x39 · pastos 60x80',
      'norte 48x46 · sul 48x34',
      'rota-inteira 48x40',
      'oeste 72x40 · leste 72x40',
    ],
  );
});

test('contagens de pinos conferem com os arquivos do jogo', () => {
  // Rota 1: 7 sublocais, 2 construções, 8 NPCs/estático, 3 treinadores,
  // 9 placas, 14 itens e 3 chegadas.
  assert.deepEqual(byCategory(data.zones['route-1']), {
    sublocal: 7,
    building: 2,
    npc: 8,
    trainer: 3,
    sign: 9,
    item: 14,
    entrance: 3,
  });
  // Rota 2: 8 sublocais, 4 construções, 13 NPCs/estático, 7 treinadores,
  // 11 placas, 13 itens e 5 entradas/chegadas.
  assert.deepEqual(byCategory(data.zones['route-2']), {
    sublocal: 8,
    building: 4,
    npc: 13,
    trainer: 7,
    sign: 11,
    item: 13,
    entrance: 5,
  });
  // Rota 3: 7 sublocais, 1 construção, 10 NPCs/estático, 12 treinadores,
  // 9 placas, 16 itens e 4 entradas/chegadas.
  assert.deepEqual(byCategory(data.zones['route-3']), {
    sublocal: 7,
    building: 1,
    npc: 10,
    trainer: 12,
    sign: 9,
    item: 16,
    entrance: 4,
  });
  // Rota 4: 6 sublocais, 10 NPCs/estático, 6 treinadores, 8 placas,
  // 15 itens e 4 entradas/chegadas.
  assert.deepEqual(byCategory(data.zones['route-4']), {
    sublocal: 6,
    npc: 10,
    trainer: 6,
    sign: 8,
    item: 15,
    entrance: 4,
  });
  // Rota 5: 7 sublocais, 4 construções, 20 NPCs/estáticos (incl. os 6
  // hóspedes/cercado da Creche), 3 treinadores, 9 placas, 19 itens e
  // 3 chegadas.
  assert.deepEqual(byCategory(data.zones['route-5']), {
    sublocal: 7,
    building: 4,
    npc: 20,
    trainer: 3,
    sign: 9,
    item: 19,
    entrance: 3,
  });
  // Rota 6: 4 sublocais, 2 construções, 4 NPCs/estático, 6 treinadores,
  // 3 placas, 6 itens e 2 chegadas.
  assert.deepEqual(byCategory(data.zones['route-6']), {
    sublocal: 4,
    building: 2,
    npc: 4,
    trainer: 6,
    sign: 3,
    item: 6,
    entrance: 2,
  });
  // Rota 7: 2 sublocais, 2 construções, 3 NPCs/estático, nenhuma
  // treinadora/treinador nos arquivos, 3 placas, 3 itens e 2 chegadas.
  assert.deepEqual(byCategory(data.zones['route-7']), {
    sublocal: 2,
    building: 2,
    npc: 3,
    sign: 3,
    item: 3,
    entrance: 2,
  });
  // Rota 8: 4 sublocais, 2 construções, 7 NPCs/estático, 12 treinadores,
  // 5 placas, 9 itens e 2 chegadas.
  assert.deepEqual(byCategory(data.zones['route-8']), {
    sublocal: 4,
    building: 2,
    npc: 7,
    trainer: 12,
    sign: 5,
    item: 9,
    entrance: 2,
  });
});

test('pinos marcantes estão nas coordenadas de mundo dos arquivos', () => {
  assert.deepEqual(find(data.zones['route-1'], 'r1_raticate').pin.world, [-22, -84]);
  assert.deepEqual(find(data.zones['route-1'], 'r1l_gruta').pin.world, [88.9, -32.5]);
  assert.deepEqual(find(data.zones['route-1'], 'r1l_farmhouse').pin.world, [76, -66]);
  assert.match(find(data.zones['route-1'], 'pue_r1l_lass_ana').pin.detail, /Hoppip nv\. 5/);
  assert.deepEqual(find(data.zones['route-2'], 'r2_pidgeotto').pin.world, [51, -210]);
  assert.deepEqual(find(data.zones['route-2'], 'r2o_nascente').pin.world, [-74.5, -248]);
  assert.deepEqual(find(data.zones['route-2'], 'digletts_cave').pin.world, [38, -373.7]);
  assert.match(find(data.zones['route-2'], 'npc-scout-leader-cora').pin.detail, /distintivo/);
  assert.deepEqual(find(data.zones['route-3'], 'r3_boss_graveler').pin.world, [245.2, -416.7]);
  assert.deepEqual(find(data.zones['route-3'], 'r3s_prado_lua').pin.world, [225, -383.9]);
  assert.deepEqual(find(data.zones['route-3'], 'mtmoon_west').pin.world, [250, -441.3]);
  assert.match(find(data.zones['route-3'], 'lass_robin').pin.detail, /Jigglypuff nv\. 14/);
  assert.deepEqual(find(data.zones['route-4'], 'r4_boss_goldeen').pin.world, [421, -420.5]);
  assert.deepEqual(find(data.zones['route-4'], 'r4s_cratera').pin.world, [369.1, -380.4]);
  assert.deepEqual(find(data.zones['route-4'], 'mtmoon_east').pin.world, [284, -441.3]);
  assert.match(find(data.zones['route-4'], 'r4_tm05').pin.name, /TM05 Roar/);
  assert.deepEqual(find(data.zones['route-5'], 'r5_boss').pin.world, [516, -317.5]);
  assert.deepEqual(find(data.zones['route-5'], 'r5l_ninhal').pin.world, [575.2, -316.8]);
  assert.deepEqual(find(data.zones['route-5'], 'day_care').pin.world, [470, -342.144]);
  assert.match(find(data.zones['route-5'], 'npc-handler-joca').pin.detail, /entrega do leite/);
  assert.match(find(data.zones['route-5'], 'pue_r5l_jogger_caio').pin.detail, /Doduo nv\. 16/);
  assert.deepEqual(find(data.zones['route-6'], 'r6_boss').pin.world, [465, -126]);
  assert.deepEqual(find(data.zones['route-6'], 'underground_path').pin.world, [496, -173.804]);
  assert.match(find(data.zones['route-6'], 'route6_ricky').pin.detail, /Squirtle nv\. 20/);
  assert.deepEqual(find(data.zones['route-7'], 'r7_boss').pin.world, [410, -255.5]);
  assert.deepEqual(find(data.zones['route-7'], 'r7_ug_hut').pin.world, [414, -270.805]);
  assert.deepEqual(find(data.zones['route-8'], 'r8_boss').pin.world, [703.5, -277.5]);
  assert.deepEqual(find(data.zones['route-8'], 'r8_ug_hut').pin.world, [581, -267.805]);
  assert.match(find(data.zones['route-8'], 'route8_megan').pin.detail, /Pikachu nv\. 19/);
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
  const habitatCounts = Object.fromEntries(
    Object.entries(data.zones).map(([id, zone]) => [
      id,
      zone.floors.reduce((sum, floor) => sum + floor.habitat.length, 0),
    ]),
  );
  // Soma dos trechos: zonas na fronteira entre trechos são recortadas
  // nos dois mapas (Rotas 3 e 4), por isso passa do total de spawn zones.
  assert.deepEqual(habitatCounts, {
    'route-1': 17,
    'route-2': 28,
    'route-3': 30,
    'route-4': 22,
    'route-5': 20,
    'route-6': 14,
    'route-7': 4,
    'route-8': 10,
  });
  const tableCounts = (zone) =>
    Object.fromEntries(Object.entries(zone.tables).map(([id, t]) => [id, t.entries.length]));
  assert.deepEqual(tableCounts(data.zones['route-1']), {
    route_1: 10,
    route_1_east: 13,
    route_1_grove: 7,
    route_1_horda: 7,
    route_1_gruta: 5,
    pond_swim: 6,
  });
  assert.deepEqual(tableCounts(data.zones['route-2']), {
    route_2: 10,
    route_2_grove: 8,
    route_2_prado: 11,
    route_2_prado_horda: 6,
    route_2_riacho: 5,
    route_2_nascente: 3,
    pond_swim: 6,
  });
  assert.deepEqual(tableCounts(data.zones['route-3']), {
    route_3: 7,
    route_4: 8,
    route_3_sope: 14,
    route_3_sope_horda: 7,
    route_3_prado_lua: 6,
    route_3_rocks: 3,
    route_3_entrance: 1,
  });
  assert.deepEqual(tableCounts(data.zones['route-4']), {
    route_4: 8,
    route_4_vale: 13,
    route_4_vale_horda: 7,
    route_4_cratera: 8,
    route_4_lagoa: 5,
    route_4_water: 4,
    route_4_rocks: 2,
    route_4_entrance: 1,
  });
  assert.deepEqual(tableCounts(data.zones['route-5']), {
    route_5: 8,
    route_5_grove: 8,
    route_5_water: 3,
    route_5_pasto: 13,
    route_5_pasto_horda: 6,
    route_5_ninhal: 8,
  });
  assert.deepEqual(tableCounts(data.zones['route-6']), {
    route_6: 9,
    route_6_bug: 10,
    route_6_water: 4,
  });
  assert.deepEqual(tableCounts(data.zones['route-7']), { route_7: 11 });
  assert.deepEqual(tableCounts(data.zones['route-8']), {
    route_8: 11,
    route_8_grove: 8,
    route_8_water: 3,
  });
  // Raros e manadas conferidos nas tabelas.
  const gruta = Object.fromEntries(
    data.zones['route-1'].tables.route_1_gruta.entries.map((e) => [e.species, e.weight]),
  );
  assert.deepEqual(gruta, { Abra: 32.67, Vulpix: 32.67, Pichu: 32.67, Eevee: 1, Togepi: 1 });
  const nascente = Object.fromEntries(
    data.zones['route-2'].tables.route_2_nascente.entries.map((e) => [e.species, e.weight]),
  );
  assert.deepEqual(nascente, { Psyduck: 45, Slowpoke: 45, Marill: 10 });
  assert.ok(data.zones['route-1'].tables.route_1_horda.entries.every((e) => e.herd[0] >= 4));
  assert.ok(data.zones['route-4'].tables.route_4_lagoa.entries.every((e) => e.mode === 'swim'));
  const ninhal = Object.fromEntries(
    data.zones['route-5'].tables.route_5_ninhal.entries.map((e) => [e.species, e.weight]),
  );
  assert.equal(ninhal.Happiny, 1);
  assert.equal(ninhal.Togepi, 1);
  assert.ok(
    data.zones['route-5'].tables.route_5_pasto_horda.entries
      .filter((e) => e.herd)
      .every((e) => e.herd[0] >= 4),
  );
  assert.ok(data.zones['route-8'].tables.route_8_water.entries.every((e) => e.mode === 'swim'));
  const rocks = Object.fromEntries(
    data.zones['route-3'].tables.route_3_rocks.entries.map((e) => [e.species, e.weight]),
  );
  assert.deepEqual(rocks, { Geodude: 95.7, Rhyhorn: 4, Charmander: 0.3 });
});

test('desenho usa a geometria real (árvores, grama, água, construções)', () => {
  const art = (id, floorId) => data.zones[id].floors.find((floor) => floor.id === floorId).art;
  assert.equal(art('route-1', 'trilha-leste').buildings.length, 2);
  assert.equal(
    data.zones['route-2'].floors.reduce((sum, floor) => sum + floor.art.buildings.length, 0),
    4,
  );
  assert.equal(art('route-2', 'prado').bridges.length, 1);
  assert.equal(art('route-3', 'estrada-leste').buildings.length, 1);
  assert.ok(art('route-1', 'estrada').trees.length > 300);
  assert.ok(art('route-3', 'estrada-oeste').grass.length >= 20);
  assert.ok(art('route-4', 'estrada-leste').water.length >= 5);
  assert.equal(art('route-5', 'sul').buildings.length, 3);
  assert.equal(art('route-5', 'pastos').buildings.length, 1);
  assert.ok(art('route-5', 'norte').water.length >= 10);
  assert.equal(art('route-6', 'norte').buildings.length, 2);
  assert.equal(art('route-7', 'rota-inteira').buildings.length, 2);
  assert.equal(art('route-8', 'oeste').buildings.length, 2);
  assert.equal(art('route-8', 'leste').water.length, 1);
});
