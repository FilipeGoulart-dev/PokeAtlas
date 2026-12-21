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

test('mapas internos dos lotes 5 a 10 vêm do PUE 1.0.11 com as Rotas 1 a 26, Casa do Mar e Morro dos Moinhos', () => {
  assert.equal(data.version, 'PUE 1.0.11');
  assert.deepEqual(Object.keys(data.zones), [
    'route-1',
    'route-2',
    'route-3',
    'route-4',
    'route-5',
    'route-6',
    'route-7',
    'route-8',
    'route-9',
    'route-10',
    'route-11',
    'route-12',
    'route-13',
    'route-14',
    'route-15',
    'route-16',
    'route-17',
    'route-18',
    'route-19',
    'route-20',
    'route-21',
    'route-22',
    'route-23',
    'route-24',
    'route-25',
    'sea-cottage',
    'route-26',
    'mill-hill',
  ]);
  // Trechos recortados dos retângulos de route_1.json … route_26.json
  // e galeford_city.json (128×85,5 / 146×188 / 216×74 / 168×76 /
  // 156×80 / 48×80 / 48×40 / 144×40 / 144×40 / 96×160 / 184×40 /
  // 48×270 / 144×48 / 48×120 / 128×40 / 96×40 / 48×320 / 120×40 /
  // 90×120 com o canal recortado em 30 de largura / 240×40 /
  // 130×193,5 com o canal das ilhotas recortado em 96 de largura /
  // 92×60 / 80×220 recortada em 64 de largura / 48×80 / 144×114 /
  // 220×70): um mapa inteiro por trecho; a Rota 7 cabe num mapa só.
  // Casa do Mar e Morro dos Moinhos não têm arquivo próprio: são
  // recortes da Rota 25 e da faixa oeste de Galeford, rotulados.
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
      'oeste 72x40 · leste 72x40',
      'norte 96x64 · sul 96x96',
      'oeste 92x40 · leste 92x40',
      'norte 48x90 · centro 48x90 · sul 48x90',
      'oeste 72x48 · leste 72x48',
      'norte 48x62 · sul 48x58',
      'oeste 64x40 · leste 64x40',
      'oeste 44x40 · leste 52x40',
      'norte 48x80 · centro-norte 48x80 · centro-sul 48x80 · sul 48x80',
      'oeste 60x40 · leste 60x40',
      'norte 30x40 · centro 30x40 · sul 30x40',
      'oeste 80x40 · centro 80x40 · leste 80x40',
      'norte 96x64 · centro 96x64 · sul 96x65.5',
      'oeste 46x60 · leste 46x60',
      'norte 64x40 · centro-norte 64x60 · centro-sul 64x60 · sul 64x60',
      'norte 48x40 · sul 48x40',
      'oeste 71x44 · leste 73x44 · promontorio-oeste 72x34 · promontorio-leste 72x34',
      'casa-e-mirante 56x48',
      'oeste 72x70 · centro 74x70 · leste 74x70',
      'norte 40x58 · sul 40x58',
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
  // Rota 9: 5 sublocais, 5 NPCs/estático, 9 treinadores, 3 placas,
  // 8 itens e 2 chegadas.
  assert.deepEqual(byCategory(data.zones['route-9']), {
    sublocal: 5,
    npc: 5,
    trainer: 9,
    sign: 3,
    item: 8,
    entrance: 2,
  });
  // Rota 10: 5 sublocais, 1 construção, 4 NPCs/estáticos (Onix e
  // Zapdos), 6 treinadores, 6 placas, 10 itens e 7 entradas/chegadas.
  assert.deepEqual(byCategory(data.zones['route-10']), {
    sublocal: 5,
    building: 1,
    entrance: 7,
    npc: 4,
    trainer: 6,
    sign: 6,
    item: 10,
  });
  // Rota 11: 3 sublocais, 1 construção, 3 NPCs/estático, 10
  // treinadores, 2 placas, 9 itens e 3 entradas/chegadas.
  assert.deepEqual(byCategory(data.zones['route-11']), {
    sublocal: 3,
    entrance: 3,
    npc: 3,
    trainer: 10,
    sign: 2,
    item: 9,
    building: 1,
  });
  // Rota 12: 4 sublocais, 2 construções, 4 NPCs/estático (Snorlax,
  // sem clareira secreta), 8 treinadores, 5 placas, 11 itens e
  // 2 chegadas.
  assert.deepEqual(byCategory(data.zones['route-12']), {
    sublocal: 4,
    building: 2,
    npc: 4,
    trainer: 8,
    sign: 5,
    item: 11,
    entrance: 2,
  });
  // Rota 13: 3 sublocais, 1 NPC (sem clareira secreta nem estático),
  // 10 treinadores, 3 placas, 6 itens e 2 chegadas.
  assert.deepEqual(byCategory(data.zones['route-13']), {
    sublocal: 3,
    npc: 1,
    trainer: 10,
    sign: 3,
    item: 6,
    entrance: 2,
  });
  // Rota 14: 4 sublocais (incl. a Clareira da Mariposa), 2 NPCs/
  // estático (Venomoth), 12 treinadores, 1 placa, 7 itens e
  // 2 chegadas.
  assert.deepEqual(byCategory(data.zones['route-14']), {
    sublocal: 4,
    trainer: 12,
    sign: 1,
    item: 7,
    entrance: 2,
    npc: 2,
  });
  // Rota 15: 3 sublocais, 1 construção (portão oeste), 1 NPC (sem
  // clareira secreta nem estático), 12 treinadores, 1 placa, 5 itens
  // e 2 chegadas.
  assert.deepEqual(byCategory(data.zones['route-15']), {
    sublocal: 3,
    building: 1,
    trainer: 12,
    item: 5,
    entrance: 2,
    npc: 1,
    sign: 1,
  });
  // Rota 16: 4 sublocais, 3 construções (2 portões e a casa),
  // 3 NPCs/estático (Snorlax), 8 treinadores, 2 placas, 4 itens e
  // 2 chegadas.
  assert.deepEqual(byCategory(data.zones['route-16']), {
    sublocal: 4,
    building: 3,
    npc: 3,
    trainer: 8,
    sign: 2,
    item: 4,
    entrance: 2,
  });
  // Rota 17: 7 sublocais (incl. a Clareira do Corredor), 2 NPCs/
  // estático (Dodrio), 10 treinadores, 6 placas, 7 itens e 2 chegadas.
  assert.deepEqual(byCategory(data.zones['route-17']), {
    sublocal: 7,
    npc: 2,
    trainer: 10,
    sign: 6,
    item: 7,
    entrance: 2,
  });
  // Rota 18: 4 sublocais (incl. o Oco Sonolento), 1 construção
  // (portão), 2 NPCs/estático (Lickitung), 3 treinadores, 2 placas,
  // 3 itens e 2 chegadas.
  assert.deepEqual(byCategory(data.zones['route-18']), {
    sublocal: 4,
    npc: 2,
    item: 3,
    entrance: 2,
    building: 1,
    trainer: 3,
    sign: 2,
  });
  // Rota 19: 2 sublocais (praia e canal), 4 NPCs/estático (Lapras),
  // 12 treinadores, 1 placa, 1 item e 1 chegada.
  assert.deepEqual(byCategory(data.zones['route-19']), {
    sublocal: 2,
    npc: 4,
    trainer: 12,
    sign: 1,
    item: 1,
    entrance: 1,
  });
  // Rota 20: 3 sublocais, 10 treinadores, 2 placas, 2 itens e as
  // 2 entradas das Ilhas Seafoam (sem NPC nem estático).
  assert.deepEqual(byCategory(data.zones['route-20']), {
    sublocal: 3,
    trainer: 10,
    sign: 2,
    item: 2,
    entrance: 2,
  });
  // Rota 21: 5 sublocais, 1 estático (Gyarados, sem clareira
  // secreta), 10 treinadores, 1 item e 1 chegada.
  assert.deepEqual(byCategory(data.zones['route-21']), {
    sublocal: 5,
    trainer: 10,
    entrance: 1,
    npc: 1,
    item: 1,
  });
  // Rota 22: 4 sublocais (incl. a Clareira dos Troncos Quebrados),
  // 1 construção (portão da Liga), 5 NPCs/estático (Primeape),
  // nenhuma treinadora/treinador, 4 placas, 4 itens e 2 chegadas.
  assert.deepEqual(byCategory(data.zones['route-22']), {
    sublocal: 4,
    building: 1,
    npc: 5,
    sign: 4,
    item: 4,
    entrance: 2,
  });
  // Rota 23: 3 sublocais (incl. o Poleiro do Fearow), 1 construção
  // (portão), 3 NPCs/estático (Fearow), 5 treinadores, 3 placas,
  // 8 itens e as 2 portas da Victory Road.
  assert.deepEqual(byCategory(data.zones['route-23']), {
    sublocal: 3,
    entrance: 2,
    npc: 3,
    sign: 3,
    item: 8,
    trainer: 5,
    building: 1,
  });
  // Rota 24: 3 sublocais (Ponte Nugget, juncos e lago), 3 NPCs,
  // 7 treinadores, 1 placa, 5 itens e 2 chegadas.
  assert.deepEqual(byCategory(data.zones['route-24']), {
    sublocal: 3,
    npc: 3,
    trainer: 7,
    sign: 1,
    item: 5,
    entrance: 2,
  });
  // Rota 25: 7 sublocais (incl. a Enseada Escondida), 1 construção
  // (Casa do Mar), 10 NPCs/estáticos (Staryu e Gyarados),
  // 13 treinadores, 7 placas, 11 itens e 1 chegada.
  assert.deepEqual(byCategory(data.zones['route-25']), {
    sublocal: 7,
    npc: 10,
    trainer: 13,
    sign: 7,
    item: 11,
    entrance: 1,
    building: 1,
  });
  // Casa do Mar: recorte da Rota 25 — 2 sublocais, a casa,
  // 6 NPCs/estáticos, 1 placa, 1 item e a porta.
  assert.deepEqual(byCategory(data.zones['sea-cottage']), {
    sublocal: 2,
    building: 1,
    npc: 6,
    sign: 1,
    item: 1,
    entrance: 1,
  });
  // Rota 26: 3 sublocais, 4 NPCs (o guarda do posto entra uma vez
  // só), 6 treinadores, 4 placas bilíngues, 6 itens e 2 chegadas.
  assert.deepEqual(byCategory(data.zones['route-26']), {
    sublocal: 3,
    npc: 4,
    trainer: 6,
    sign: 4,
    item: 6,
    entrance: 2,
  });
  // Morro dos Moinhos: recorte de Galeford — 2 sublocais,
  // 2 construções, 4 NPCs, 3 placas bilíngues, 3 itens e 1 chegada.
  assert.deepEqual(byCategory(data.zones['mill-hill']), {
    sublocal: 2,
    building: 2,
    npc: 4,
    sign: 3,
    item: 3,
    entrance: 1,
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
  assert.deepEqual(find(data.zones['route-9'], 'r9_boss').pin.world, [664.3, -414.5]);
  assert.deepEqual(find(data.zones['route-9'], 'r9_tm40_aerial_ace').pin.world, [567.6, -441]);
  assert.match(find(data.zones['route-9'], 'route9_caitlin').pin.detail, /Meowth nv\. 23/);
  assert.deepEqual(find(data.zones['route-10'], 'r10_onix').pin.world, [711, -439.6]);
  assert.deepEqual(find(data.zones['route-10'], 'static-r10_zapdos').pin.world, [785, -422.8]);
  assert.match(find(data.zones['route-10'], 'static-r10_zapdos').pin.detail, /Silph/);
  assert.deepEqual(find(data.zones['route-10'], 'power_plant').pin.world, [785, -403]);
  assert.deepEqual(find(data.zones['route-11'], 'r11_boss').pin.world, [662, -88]);
  assert.deepEqual(find(data.zones['route-11'], 'digletts_cave').pin.world, [541, -80.2]);
  assert.match(find(data.zones['route-11'], 'route11_bernie').pin.detail, /Magneton nv\. 18/);
  assert.deepEqual(find(data.zones['route-12'], 'static-r12_snorlax').pin.world, [741, -74]);
  assert.match(find(data.zones['route-12'], 'static-r12_snorlax').pin.detail, /Poké Flute/);
  assert.match(find(data.zones['route-12'], 'r12_leftovers').pin.name, /Leftovers/);
  assert.deepEqual(find(data.zones['route-13'], 'grass-pocket').pin.world, [714, 40.5]);
  assert.deepEqual(find(data.zones['route-13'], 'r13_pp_up').pin.world, [662, 60.2]);
  assert.match(find(data.zones['route-13'], 'route13_valerie').pin.detail, /Poliwag nv\. 30/);
  assert.deepEqual(find(data.zones['route-14'], 'r14_boss').pin.world, [575, 105.5]);
  assert.match(find(data.zones['route-14'], 'static-r14_boss').pin.detail, /nv\. 33/);
  assert.match(find(data.zones['route-14'], 'route14_donald').pin.detail, /Farfetch'd nv\. 33/);
  assert.deepEqual(find(data.zones['route-15'], 'r15_tm18').pin.world, [462, 118.8]);
  assert.match(find(data.zones['route-15'], 'r15_tm18').pin.name, /TM18 Rain Dance/);
  assert.deepEqual(find(data.zones['route-15'], 'r15_west_gate').pin.world, [450, 128.5]);
  assert.deepEqual(find(data.zones['route-16'], 'static-r16_snorlax').pin.world, [230, -260]);
  assert.match(find(data.zones['route-16'], 'static-r16_snorlax').pin.detail, /Poké Flute/);
  assert.deepEqual(find(data.zones['route-16'], 'r16_leftovers').pin.world, [230, -260]);
  assert.deepEqual(find(data.zones['route-17'], 'r17_boss').pin.world, [205.4, -220]);
  assert.match(find(data.zones['route-17'], 'static-r17_boss').pin.detail, /nv\. 34/);
  assert.deepEqual(find(data.zones['route-17'], 'r17_max_elixir').pin.world, [197, 69]);
  assert.match(find(data.zones['route-17'], 'route17_billy').pin.detail, /Muk nv\. 33/);
  assert.deepEqual(find(data.zones['route-18'], 'r18_boss').pin.world, [181.6, 81.6]);
  assert.match(find(data.zones['route-18'], 'static-r18_boss').pin.detail, /nv\. 34/);
  assert.deepEqual(find(data.zones['route-18'], 'r18_cycling_gate').pin.world, [259, 91.1]);
  assert.match(find(data.zones['route-18'], 'route18_ramiro').pin.detail, /Dodrio nv\. 34/);
  assert.deepEqual(find(data.zones['route-19'], 'static-r19_boss').pin.world, [369.5, 243.5]);
  assert.match(find(data.zones['route-19'], 'static-r19_boss').pin.detail, /nv\. 36/);
  assert.deepEqual(find(data.zones['route-19'], 'r19_max_elixir').pin.world, [358.9, 151.4]);
  assert.match(find(data.zones['route-19'], 'route19_axle').pin.detail, /Tentacruel nv\. 35/);
  assert.deepEqual(find(data.zones['route-20'], 'seafoam_east').pin.world, [231, 238.1]);
  assert.deepEqual(find(data.zones['route-20'], 'seafoam_west').pin.world, [207, 232.1]);
  assert.match(find(data.zones['route-20'], 'route20_tiffany').pin.detail, /Seaking nv\. 42/);
  assert.match(find(data.zones['route-20'], 'r20_pearl').pin.name, /Pearl/);
  assert.deepEqual(find(data.zones['route-21'], 'static-r21_boss').pin.world, [26.09, 118.22]);
  assert.match(find(data.zones['route-21'], 'static-r21_boss').pin.detail, /nv\. 40/);
  assert.match(find(data.zones['route-21'], 'route21_wade').pin.detail, /Magikarp nv\. 35/);
  assert.deepEqual(find(data.zones['route-22'], 'r22_primeape').pin.world, [-98, -104.5]);
  assert.match(find(data.zones['route-22'], 'static-r22_primeape').pin.detail, /nv\. 15/);
  assert.deepEqual(find(data.zones['route-22'], 'league_gate').pin.world, [-130, -135.6]);
  assert.deepEqual(find(data.zones['route-23'], 'r23_fearow').pin.world, [-115.5, -345.5]);
  assert.match(find(data.zones['route-23'], 'static-r23_fearow').pin.detail, /nv\. 52/);
  assert.deepEqual(find(data.zones['route-23'], 'victory_road_1f').pin.world, [-140, -359.4]);
  assert.match(find(data.zones['route-23'], 'cooltrainer_rolando').pin.detail, /Charizard nv\. 55/);
  assert.deepEqual(find(data.zones['route-24'], 'r24_tm45').pin.world, [462, -538]);
  assert.match(find(data.zones['route-24'], 'r24_tm45').pin.name, /TM45 Attract/);
  assert.match(find(data.zones['route-24'], 'route24_rocket').pin.detail, /Equipe Rocket/);
  assert.deepEqual(find(data.zones['route-25'], 'sea_cottage').pin.world, [606, -541.43]);
  assert.deepEqual(find(data.zones['route-25'], 'r25n_enseada').pin.world, [513.1, -565.5]);
  assert.match(find(data.zones['route-25'], 'static-r25_gyarados').pin.detail, /nv\. 27/);
  assert.match(find(data.zones['route-25'], 'r25_tm43').pin.name, /TM43 X-Scissor/);
  assert.deepEqual(find(data.zones['sea-cottage'], 'sea_cottage').pin.world, [606, -541.43]);
  assert.match(find(data.zones['sea-cottage'], 'npc-misty-sea-cottage').pin.detail, /Gyarados/);
  assert.match(data.zones['sea-cottage'].note, /recorte da Rota 25/);
  assert.deepEqual(find(data.zones['route-26'], 'pond').pin.world, [-257, -140.5]);
  assert.match(find(data.zones['route-26'], 'pue_r26_cooltrainer_iris').pin.detail, /Skarmory nv\. 30/);
  assert.match(
    find(data.zones['route-26'], 'sign-CheckpointNotice').pin.detail,
    /quatro INSÍGNIAS/,
  );
  assert.deepEqual(find(data.zones['mill-hill'], 'mill-hill-top').pin.world, [-475, -162]);
  assert.match(find(data.zones['mill-hill'], 'sign-HillSign').pin.detail, /MORRO DOS MOINHOS/);
  assert.match(data.zones['mill-hill'].note, /recorte da faixa oeste/);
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
  // nos dois mapas (Rotas 3, 4, 17, 18, 19, 21, 22, 23 e 25), por isso passa do total
  // de spawn zones.
  assert.deepEqual(habitatCounts, {
    'route-1': 17,
    'route-2': 28,
    'route-3': 30,
    'route-4': 22,
    'route-5': 20,
    'route-6': 14,
    'route-7': 4,
    'route-8': 10,
    'route-9': 10,
    'route-10': 15,
    'route-11': 12,
    'route-12': 19,
    'route-13': 15,
    'route-14': 11,
    'route-15': 7,
    'route-16': 6,
    'route-17': 37,
    'route-18': 14,
    'route-19': 32,
    'route-20': 37,
    'route-21': 42,
    'route-22': 12,
    'route-23': 13,
    'route-24': 9,
    'route-25': 19,
    'sea-cottage': 4,
    'route-26': 5,
    'mill-hill': 3,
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
  assert.deepEqual(tableCounts(data.zones['route-9']), {
    route_9: 5,
    route_9_ridge: 8,
    route_9_thicket: 8,
    route_9_water: 2,
  });
  assert.deepEqual(tableCounts(data.zones['route-10']), {
    route_10: 13,
    route_10_crag: 9,
    power_plant_lot: 8,
    route_10_water: 6,
  });
  assert.deepEqual(tableCounts(data.zones['route-11']), {
    route_11: 11,
    route_11_water: 2,
  });
  assert.deepEqual(tableCounts(data.zones['route-12']), {
    route_12: 10,
    route_12_grove: 5,
    route_12_water: 6,
  });
  assert.deepEqual(tableCounts(data.zones['route-13']), {
    route_13: 17,
    route_13_grove: 6,
    route_13_water: 12,
  });
  assert.deepEqual(tableCounts(data.zones['route-14']), {
    route_14: 18,
    route_14_grove: 9,
    route_14_water: 12,
  });
  assert.deepEqual(tableCounts(data.zones['route-15']), {
    route_15: 18,
    route_15_grove: 9,
  });
  assert.deepEqual(tableCounts(data.zones['route-16']), {
    route_16: 15,
    route_16_grove: 7,
    route_16_water: 11,
  });
  assert.deepEqual(tableCounts(data.zones['route-17']), {
    route_17: 14,
    route_17_grove: 6,
    route_17_water: 7,
  });
  assert.deepEqual(tableCounts(data.zones['route-18']), {
    route_18: 16,
    route_18_grove: 6,
    route_18_water: 7,
  });
  assert.deepEqual(tableCounts(data.zones['route-19']), { route_19_water: 12 });
  assert.deepEqual(tableCounts(data.zones['route-20']), {
    route_20_grove: 8,
    route_20_water: 11,
  });
  assert.deepEqual(tableCounts(data.zones['route-21']), {
    route_21_grass: 4,
    route_21_grove: 9,
    route_21_water: 10,
  });
  assert.deepEqual(tableCounts(data.zones['route-22']), {
    route_22: 14,
    route_22_grove: 6,
    route_22_lake: 8,
  });
  assert.deepEqual(tableCounts(data.zones['route-23']), {
    route_23: 15,
    route_23_river: 4,
  });
  assert.deepEqual(tableCounts(data.zones['route-24']), {
    route_24: 9,
    route_24_water: 7,
  });
  assert.deepEqual(tableCounts(data.zones['route-25']), {
    route_25: 9,
    route_25_cove: 1,
    route_25_water: 8,
    route_25_enseada: 6,
    route_25_pocas: 4,
    route_25_promontorio: 11,
    route_25_promontorio_horda: 6,
  });
  assert.deepEqual(tableCounts(data.zones['sea-cottage']), {
    route_25_cove: 1,
    route_25_water: 8,
  });
  assert.deepEqual(tableCounts(data.zones['route-26']), {
    route_26: 23,
    route_26_lake: 4,
  });
  assert.deepEqual(tableCounts(data.zones['mill-hill']), {
    galeford_hill: 8,
    galeford_river: 7,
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
  const thicket = Object.fromEntries(
    data.zones['route-9'].tables.route_9_thicket.entries.map((e) => [e.species, e.weight]),
  );
  assert.equal(thicket.Pancham, 4);
  const lot = Object.fromEntries(
    data.zones['route-10'].tables.power_plant_lot.entries.map((e) => [e.species, e.weight]),
  );
  assert.equal(lot.Elekid, 4);
  assert.ok(data.zones['route-10'].tables.route_10_water.entries.every((e) => e.mode === 'swim'));
  const r11 = Object.fromEntries(
    data.zones['route-11'].tables.route_11.entries.map((e) => [e.species, e.weight]),
  );
  assert.equal(r11['Mr. Mime'], 1);
  assert.equal(r11.Ditto, 0);
  const grove12 = Object.fromEntries(
    data.zones['route-12'].tables.route_12_grove.entries.map((e) => [e.species, e.weight]),
  );
  assert.equal(grove12.Ledian, 4);
  assert.ok(data.zones['route-12'].tables.route_12_water.entries.every((e) => e.mode === 'swim'));
  const r13 = Object.fromEntries(
    data.zones['route-13'].tables.route_13.entries.map((e) => [e.species, e.weight]),
  );
  assert.equal(r13["Farfetch'd"], 5);
  assert.equal(r13.Ditto, 4);
  assert.ok(data.zones['route-13'].tables.route_13_water.entries.every((e) => e.mode === 'swim'));
  const r14 = Object.fromEntries(
    data.zones['route-14'].tables.route_14.entries.map((e) => [e.species, e.weight]),
  );
  assert.equal(r14.Chansey, 3);
  const grove14 = Object.fromEntries(
    data.zones['route-14'].tables.route_14_grove.entries.map((e) => [e.species, e.weight]),
  );
  assert.equal(grove14.Yanma, 5.38);
  const r15 = Object.fromEntries(
    data.zones['route-15'].tables.route_15.entries.map((e) => [e.species, e.weight]),
  );
  assert.equal(r15.Tauros, 5);
  const grove16 = Object.fromEntries(
    data.zones['route-16'].tables.route_16_grove.entries.map((e) => [e.species, e.weight]),
  );
  assert.equal(grove16.Munchlax, 4.22);
  assert.ok(data.zones['route-16'].tables.route_16_water.entries.every((e) => e.mode === 'swim'));
  const r17 = Object.fromEntries(
    data.zones['route-17'].tables.route_17.entries.map((e) => [e.species, e.weight]),
  );
  assert.equal(r17.Weezing, 1);
  assert.equal(r17.Muk, 1);
  assert.equal(r17.Ditto, 0);
  assert.ok(data.zones['route-17'].tables.route_17_water.entries.every((e) => e.mode === 'swim'));
  const r18 = Object.fromEntries(
    data.zones['route-18'].tables.route_18.entries.map((e) => [e.species, e.weight]),
  );
  assert.equal(r18.Pidgeot, 1);
  assert.equal(r18.Lickitung, 10);
  assert.ok(data.zones['route-19'].tables.route_19_water.entries.every((e) => e.mode === 'swim'));
  const grass21 = Object.fromEntries(
    data.zones['route-21'].tables.route_21_grass.entries.map((e) => [e.species, e.weight]),
  );
  assert.equal(grass21.Tangela, 1);
  assert.equal(grass21.Ditto, 0);
  assert.ok(data.zones['route-21'].tables.route_21_water.entries.every((e) => e.mode === 'swim'));
  const sea21 = Object.fromEntries(
    data.zones['route-21'].tables.route_21_water.entries.map((e) => [e.species, e.weight]),
  );
  assert.equal(sea21.Vaporeon, 1);
  assert.ok(data.zones['route-22'].tables.route_22_lake.entries.every((e) => e.mode === 'swim'));
  const r23 = Object.fromEntries(
    data.zones['route-23'].tables.route_23.entries.map((e) => [e.species, e.weight]),
  );
  assert.equal(r23.Ditto, 0);
  const sea24 = Object.fromEntries(
    data.zones['route-24'].tables.route_24_water.entries.map((e) => [e.species, e.weight]),
  );
  assert.equal(sea24.Squirtle, 0.3);
  const cove25 = data.zones['route-25'].tables.route_25_cove.entries;
  assert.deepEqual(
    cove25.map((e) => [e.species, e.weight]),
    [['Krabby', 100]],
  );
  assert.ok(
    data.zones['route-25'].tables.route_25_promontorio_horda.entries
      .filter((e) => e.herd)
      .every((e) => e.herd[0] >= 4),
  );
  const hill = Object.fromEntries(
    data.zones['mill-hill'].tables.galeford_hill.entries.map((e) => [e.species, e.weight]),
  );
  assert.equal(hill.Skarmory, 3);
  const sea20 = Object.fromEntries(
    data.zones['route-20'].tables.route_20_water.entries.map((e) => [e.species, e.weight]),
  );
  assert.equal(sea20.Lapras, 1);
  assert.equal(sea20.Wartortle, 0.3);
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
  assert.equal(art('route-9', 'leste').water.length, 1);
  assert.equal(art('route-10', 'norte').buildings.length, 1);
  assert.ok(art('route-10', 'norte').bridges.length >= 1);
  assert.equal(art('route-11', 'leste').buildings.length, 1);
  assert.equal(art('route-12', 'norte').buildings.length, 1);
  assert.equal(art('route-12', 'sul').buildings.length, 1);
  assert.ok(art('route-13', 'leste').bridges.length >= 1);
  assert.ok(art('route-13', 'leste').water.length >= 1);
  assert.ok(art('route-14', 'norte').water.length >= 1);
  assert.equal(art('route-15', 'oeste').buildings.length, 1);
  assert.equal(art('route-16', 'leste').buildings.length, 2);
  assert.equal(art('route-16', 'oeste').buildings.length, 1);
  assert.ok(art('route-12', 'centro').bridges.length >= 10);
  assert.ok(art('route-12', 'centro').water.length >= 5);
  assert.ok(art('route-17', 'centro-norte').sand.length >= 1);
  assert.ok(art('route-17', 'norte').grass.length >= 1);
  assert.equal(art('route-18', 'leste').buildings.length, 1);
  assert.ok(art('route-18', 'leste').grass.length >= 1);
  assert.equal(art('route-19', 'norte').sand.length, 1);
  assert.ok(art('route-19', 'centro').water.length >= 1);
  assert.ok(art('route-20', 'oeste').sand.length >= 1);
  assert.ok(art('route-20', 'centro').sand.length >= 1);
  assert.ok(art('route-20', 'leste').water.length >= 1);
  assert.ok(art('route-21', 'centro').sand.length >= 1);
  assert.ok(art('route-21', 'norte').grass.length >= 1);
  assert.equal(art('route-22', 'oeste').buildings.length, 1);
  assert.ok(art('route-22', 'oeste').water.length >= 1);
  assert.equal(art('route-23', 'sul').buildings.length, 1);
  assert.ok(art('route-23', 'sul').water.length >= 1);
  assert.ok(art('route-24', 'sul').bridges.length >= 1);
  assert.equal(art('route-25', 'leste').buildings.length, 1);
  assert.ok(art('route-25', 'promontorio-oeste').water.length >= 1);
  assert.equal(art('sea-cottage', 'casa-e-mirante').buildings.length, 1);
  assert.ok(art('route-26', 'centro').water.length >= 1);
  assert.ok(art('route-26', 'leste').trees.length > 100);
  assert.equal(art('mill-hill', 'norte').buildings.length, 1);
  assert.equal(art('mill-hill', 'sul').buildings.length, 1);
});
