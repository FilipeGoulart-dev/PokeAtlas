import assert from 'node:assert/strict';
import test from 'node:test';
import data from '../src/data/city-inner-maps.json' with { type: 'json' };

const pinsOf = (zone) => zone.floors.flatMap((floor) => floor.pins.map((pin) => ({ floor, pin })));
const byCategory = (zone) => {
  const counts = {};
  for (const { pin } of pinsOf(zone)) counts[pin.category] = (counts[pin.category] ?? 0) + 1;
  return counts;
};
const find = (zone, id) => pinsOf(zone).find(({ pin }) => pin.id === id);

test('mapas internos dos lotes 11, 12 e 13 vêm do PUE 1.0.11 com treze zonas', () => {
  assert.equal(data.version, 'PUE 1.0.11');
  assert.deepEqual(Object.keys(data.zones), [
    'pallet',
    'viridian',
    'pewter',
    'cerulean',
    'lavender',
    'celadon',
    'saffron',
    'vermilion',
    'fuchsia',
    'cinnabar',
    'volcano',
    'indigo',
    'galeford',
  ]);
  // Áreas recortadas dos retângulos de pallet_town.json (146×40),
  // viridian_city.json (148×90), pewter_city.json (96×124) e
  // cerulean_city.json (178×121): um mapa inteiro por área. Pallet
  // Woods fica fora, por decisão do Filipe.
  assert.deepEqual(
    Object.values(data.zones).map((zone) =>
      zone.floors
        .map((floor) => `${floor.id} ${floor.width ?? floor.cols}x${floor.height ?? floor.rows.length}`)
        .join(' · '),
    ),
    [
      'vila 48x40 · vila-leste 54x40 · farol-e-horta 44x40',
      'norte 88x49 · sul 88x41 · leste 60x90',
      'norte 96x52 · centro 96x42 · sul 96x30',
      'margem-oeste-norte 44x61 · margem-oeste-sul 72x60 · centro-norte 62x61 · centro-sul 62x60 · leste 44x121',
      // Lote 12: lavender_town.json (128×40), celadon_city.json
      // (120×160), saffron_city.json (136×110) + esquema da Silph Co.
      // e vermilion_city.json (96×80) + esquema do S.S. Anne.
      'vila 60x40 · leste-e-morro 68x40',
      'norte 120x46 · centro-oeste-norte 64x23.5 · centro-leste-norte 56x23.5 · centro-oeste-sul 64x30.5 · centro-leste-sul 56x30.5 · sul 120x60',
      'noroeste 68x55 · nordeste 68x55 · sudoeste 68x55 · sudeste 68x55 · silph-1f-4f 59x57 · silph-5f-8f 59x57 · silph-9f-terraco 61x54',
      'norte 96x40.5 · sul-e-porto 96x39.5 · ss-anne-1f 66.5x55 · ss-anne-2f 52x60.5 · ss-anne-b1f 49x49.5',
      // Lote 13: fuchsia_city.json (152×80), cinnabar_island.json
      // (48×40), volcano_floors.json (grade por câmara),
      // indigo_plateau.json (68×76) e galeford_city.json (134×116).
      'zoo-oeste 74x48.2 · zoo-leste 78x48.2 · rua-sul-oeste 74x31.8 · rua-sul-leste 78x31.8',
      'ilha 48x40',
      'entrada 34x30 · galeria 38x22 · toca 14x10 · lava 40x34 · moltres 36x26',
      'liga-e-lojas 68x52.5 · praca-e-estacao 68x23.5',
      'noroeste 70.5x58.5 · nordeste 63.5x58.5 · sudoeste 70.5x57.5 · sudeste 63.5x57.5',
    ],
  );
  for (const zone of Object.values(data.zones)) {
    if (zone.id === 'volcano') {
      assert.equal(zone.theme, 'volcano');
      assert.equal(zone.unit, 'câmara');
    } else {
      assert.equal(zone.theme, 'city');
      assert.equal(zone.unit, 'área');
    }
    assert.ok(find(zone, zone.defaultPin), `${zone.id}: pino padrão existe`);
    const ids = pinsOf(zone).map(({ pin }) => pin.id);
    assert.equal(new Set(ids).size, ids.length, `${zone.id}: pinos sem duplicar`);
    for (const floor of zone.floors) {
      assert.ok(floor.pins.length > 0, `${zone.id}/${floor.id}: área com pinos`);
      if (floor.art) {
        assert.ok(
          floor.art.buildings.length +
            floor.art.water.length +
            floor.art.paths.length +
            floor.art.trees.length >
            0,
        );
      } else {
        // Câmara do vulcão: grade real de tiles, sem arte externa.
        assert.ok(floor.rows.every((row) => row.length === floor.cols));
      }
      if (floor.interior) {
        // Esquema de interior: salas sem coordenada de mundo, com o
        // limite rotulado no pino (coordLabel), sem pino inventado.
        for (const pin of floor.pins) {
          assert.equal(pin.world, undefined, `${pin.id} sem posição de mundo inventada`);
          assert.match(pin.coordLabel, /esquema do interior/);
          assert.match(pin.detail, /não traz grade nem posição de NPC\/item/);
        }
      }
      for (const pin of floor.pins) {
        const width = floor.width ?? floor.cols;
        const height = floor.height ?? floor.rows.length;
        assert.ok(pin.pos[0] >= 0 && pin.pos[0] <= width, `${pin.id} dentro da área (x)`);
        assert.ok(pin.pos[1] >= 0 && pin.pos[1] <= height, `${pin.id} dentro da área (y)`);
        assert.ok(pin.world || pin.coordLabel, `${pin.id} com posição real ou esquema rotulado`);
        assert.ok(pin.detail.length > 10, `${pin.id} com detalhe`);
      }
      for (const habitat of floor.habitat ?? []) {
        assert.ok(zone.tables[habitat.table], `${zone.id}: habitat ${habitat.table} tem tabela`);
      }
    }
    for (const [tableId, entry] of Object.entries(zone.tables)) {
      assert.ok(entry.entries.length > 0, `${tableId} com encontros`);
      assert.ok(
        zone.floors.some((floor) => floor.id === entry.floor),
        `${tableId} aponta para uma área da cidade`,
      );
    }
  }
});

test('Pallet Town: vila, rancho, píer, farol e horta, sem Pallet Woods', () => {
  const zone = data.zones.pallet;
  assert.deepEqual(byCategory(zone), {
    sublocal: 7,
    entrance: 3,
    building: 7,
    npc: 10,
    sign: 10,
    item: 4,
  });
  assert.equal(find(zone, 'lab').floor.id, 'vila');
  assert.match(find(zone, 'lab').pin.detail, /interior não tem coordenada/);
  assert.equal(find(zone, 'pt_ranch').floor.id, 'vila-leste');
  assert.equal(find(zone, 'pt_farol').floor.id, 'farol-e-horta');
  assert.deepEqual(Object.keys(zone.tables), ['pallet_town', 'pallet_grove', 'pond_swim']);
  assert.ok(!JSON.stringify(zone).includes('pallet_woods'));
});

test('Viridian City: ginásio fechado, escola, centro, campo de treino e leste', () => {
  const zone = data.zones.viridian;
  assert.deepEqual(byCategory(zone), {
    sublocal: 6,
    entrance: 4,
    building: 17,
    npc: 33,
    sign: 10,
    item: 3,
    trainer: 2,
  });
  assert.equal(find(zone, 'gym').floor.id, 'norte');
  assert.match(find(zone, 'gym').pin.detail, /VIRIDIAN GYM's doors are locked/);
  assert.equal(find(zone, 'pokecenter').floor.id, 'sul');
  assert.equal(find(zone, 'vc_camp').floor.id, 'sul');
  assert.equal(find(zone, 'pue_vcl_trainee_duda').floor.id, 'leste');
  assert.match(find(zone, 'pue_vcl_trainee_duda').pin.detail, /Mankey nv\. 7/);
  assert.deepEqual(Object.keys(zone.tables), [
    'viridian_city',
    'viridian_grove',
    'viridian_pond',
    'pond_swim',
  ]);
});

test('Pewter City: pedreira, observatório, museu, ginásio do Brock e campo de treino', () => {
  const zone = data.zones.pewter;
  assert.deepEqual(byCategory(zone), {
    sublocal: 6,
    building: 22,
    trainer: 1,
    npc: 25,
    sign: 13,
    item: 5,
    entrance: 3,
  });
  assert.equal(find(zone, 'pw_quarry').floor.id, 'norte');
  assert.equal(find(zone, 'museum').floor.id, 'centro');
  assert.equal(find(zone, 'gym').floor.id, 'centro');
  assert.equal(find(zone, 'pw_camp').floor.id, 'sul');
  assert.match(find(zone, 'pue_pwn_hiker_cid').pin.detail, /Geodude nv\. 11/);
  assert.deepEqual(Object.keys(zone.tables), [
    'pewter_city',
    'pewter_grove',
    'pewter_pedreira',
    'pewter_pedreira_horda',
  ]);
  const quarry = zone.tables.pewter_pedreira.entries.map((entry) => entry.species);
  assert.ok(quarry.includes('Rhyhorn') && quarry.includes('Ditto'));
});

test('Cerulean City: margem oeste, centro, ginásio da Misty, caverna e leste', () => {
  const zone = data.zones.cerulean;
  assert.deepEqual(byCategory(zone), {
    sublocal: 8,
    entrance: 5,
    npc: 43,
    sign: 19,
    building: 16,
    trainer: 5,
    item: 7,
  });
  assert.equal(find(zone, 'cerulean_cave').floor.id, 'margem-oeste-norte');
  assert.match(find(zone, 'cerulean_cave').pin.detail, /depois da Liga/);
  assert.equal(find(zone, 'ce_west_bank_garden').floor.id, 'margem-oeste-sul');
  assert.equal(find(zone, 'gym').floor.id, 'centro-norte');
  assert.equal(find(zone, 'ce_camp').floor.id, 'centro-norte');
  assert.equal(find(zone, 'rocket_pocket_boss').floor.id, 'leste');
  assert.match(find(zone, 'rocket_pocket_boss').pin.detail, /Drowzee nv\. 22/);
  assert.deepEqual(Object.keys(zone.tables), [
    'cerulean_city',
    'cerulean_grove',
    'cerulean_lake',
    'cerulean_canal',
    'cerulean_juncos',
    'cerulean_juncos_horda',
    'cerulean_jardim_mares',
  ]);
  const garden = zone.tables.cerulean_jardim_mares.entries.map((entry) => entry.species);
  assert.ok(garden.includes('Eevee'));
});

test('Lavender Town: torre, jardim memorial, vila leste e morro', () => {
  const zone = data.zones.lavender;
  assert.deepEqual(byCategory(zone), {
    sublocal: 3,
    entrance: 4,
    building: 13,
    npc: 24,
    sign: 9,
    item: 3,
  });
  assert.equal(find(zone, 'poke_tower').floor.id, 'vila');
  assert.equal(find(zone, 'lv_oficina').floor.id, 'leste-e-morro');
  assert.equal(find(zone, 'lv_morro').floor.id, 'leste-e-morro');
  assert.deepEqual(Object.keys(zone.tables), ['lavender_grove', 'lavender_tower_yard']);
  const yard = zone.tables.lavender_tower_yard.entries.map((entry) => entry.species);
  assert.ok(yard.includes('Cubone') && yard.includes('Misdreavus'));
});

test('Celadon City: departamento, mansão, ginásio da Erika, Game Corner e sul', () => {
  const zone = data.zones.celadon;
  assert.deepEqual(byCategory(zone), {
    sublocal: 8,
    entrance: 2,
    building: 31,
    trainer: 2,
    npc: 73,
    sign: 17,
  });
  assert.equal(find(zone, 'dept_store').floor.id, 'centro-oeste-norte');
  assert.equal(find(zone, 'gym').floor.id, 'centro-oeste-sul');
  assert.equal(find(zone, 'game_corner').floor.id, 'centro-leste-sul');
  assert.equal(find(zone, 'rb_guard_m').floor.id, 'centro-leste-sul');
  assert.match(find(zone, 'rb_guard_m').pin.detail, /Zubat nv\. 29/);
  assert.equal(find(zone, 'cc_estufa_door').floor.id, 'sul');
  assert.deepEqual(Object.keys(zone.tables), ['celadon_city', 'celadon_garden', 'celadon_pond']);
  const garden = zone.tables.celadon_garden.entries.map((entry) => entry.species);
  assert.ok(garden.includes('Ditto') && garden.includes('Flabébé'));
});

test('Saffron City: ginásio da Sabrina, dojo, Silph Co. e esquema dos andares', () => {
  const zone = data.zones.saffron;
  assert.deepEqual(byCategory(zone), {
    sublocal: 2,
    building: 60,
    npc: 102,
    sign: 13,
  });
  assert.equal(find(zone, 'saffron_gym').floor.id, 'nordeste');
  assert.equal(find(zone, 'silph_co').floor.id, 'sudoeste');
  assert.match(find(zone, 'silph_co').pin.detail, /trava psíquica/);
  // Lojas nomeadas pela linha de porta trancada dos dados.
  assert.equal(find(zone, 'shop_1').pin.name, 'Gold Exchange');
  assert.equal(find(zone, 'shop_35').pin.name, 'City Exchange');
  // Esquema da Silph: 1F–11F + terraço, treinadores por andar.
  const silphPins = zone.floors.filter((floor) => floor.interior).flatMap((floor) => floor.pins);
  assert.equal(silphPins.length, 12);
  assert.match(find(zone, 'silph-silph3f').pin.detail, /executivo Proton/);
  assert.match(find(zone, 'silph-silph5f').pin.detail, /executivo Ariana/);
  assert.match(find(zone, 'silph-silph9f').pin.detail, /executivo Archer/);
  assert.match(find(zone, 'silph-silph11f').pin.detail, /Sem treinadores registrados/);
  assert.deepEqual(Object.keys(zone.tables), ['saffron_city']);
});

test('Vermilion City: ginásio do Lt. Surge, porto, farol e esquema do S.S. Anne', () => {
  const zone = data.zones.vermilion;
  assert.deepEqual(byCategory(zone), {
    sublocal: 6,
    entrance: 3,
    building: 45,
    npc: 37,
    sign: 9,
    item: 3,
  });
  assert.equal(find(zone, 'gym').floor.id, 'sul-e-porto');
  assert.equal(find(zone, 'vm_ss_anne').floor.id, 'sul-e-porto');
  assert.match(find(zone, 'vm_ss_anne').pin.detail, /S\.S\. Ticket/);
  assert.equal(find(zone, 'lighthouse').floor.id, 'sul-e-porto');
  // Esquema do navio: 3 decks, 18 cabines, cozinha, capitão e porão.
  const shipPins = zone.floors.filter((floor) => floor.interior).flatMap((floor) => floor.pins);
  assert.equal(shipPins.length, 25);
  assert.equal(shipPins.filter((pin) => pin.pt.startsWith('Cabine')).length, 19);
  assert.ok(find(zone, 'ss-anne-ssannecaptain'));
  assert.ok(find(zone, 'ss-anne-ssannecargohold'));
  assert.match(zone.note, /17 treinadores do navio/);
  assert.deepEqual(Object.keys(zone.tables), [
    'vermilion_shore',
    'vermilion_wood',
    'vermilion_bay_water',
    'vermilion_harbor_water',
  ]);
});

test('Fuchsia City: zoo com estáticos, portão da Zona Safari e ginásio do Koga', () => {
  const zone = data.zones.fuchsia;
  assert.deepEqual(byCategory(zone), {
    sublocal: 3,
    entrance: 3,
    building: 9,
    npc: 43,
    sign: 18,
    item: 1,
  });
  assert.equal(find(zone, 'fc_safari_gate').floor.id, 'zoo-oeste');
  assert.equal(find(zone, 'fc_zoo_kangaskhan').floor.id, 'zoo-oeste');
  assert.match(find(zone, 'fc_zoo_kangaskhan').pin.detail, /grupo de 2/);
  assert.equal(find(zone, 'fc_gym').floor.id, 'rua-sul-oeste');
  assert.match(find(zone, 'fc_gym').pin.detail, /Porta trancada em parte da história/);
  assert.equal(find(zone, 'fc_east').floor.id, 'rua-sul-leste');
  // Tabelas da praia/anel vêm vazias nos arquivos: só a da água entra.
  assert.deepEqual(Object.keys(zone.tables), ['fuchsia_water']);
  assert.match(zone.note, /vêm vazias nos arquivos/);
});

test('Cinnabar Island: laboratório, ginásio do Blaine, mansão vazia e boca do vulcão', () => {
  const zone = data.zones.cinnabar;
  assert.deepEqual(byCategory(zone), {
    sublocal: 5,
    entrance: 1,
    building: 7,
    npc: 8,
    sign: 5,
  });
  assert.equal(find(zone, 'door-volcano').floor.id, 'ilha');
  assert.match(find(zone, 'cn_gym').pin.detail, /Porta trancada em parte da história/);
  assert.match(find(zone, 'cn_villa').pin.detail, /vazia desde o incêndio/);
  assert.deepEqual(Object.keys(zone.tables), ['cinnabar_beach', 'cinnabar_ring', 'cinnabar_water']);
  const beach = zone.tables.cinnabar_beach.entries.map((entry) => entry.species);
  assert.ok(beach.includes('Krabby') && beach.includes('Crabrawler'));
});

test('Cinnabar Volcano: grade e lava reais, sem pino inventado de Moltres/item/treinador', () => {
  const zone = data.zones.volcano;
  assert.deepEqual(
    zone.floors.map((floor) => floor.id),
    ['entrada', 'galeria', 'toca', 'lava', 'moltres'],
  );
  // Um único pino rotulado por câmara, no centro do desenho.
  assert.equal(pinsOf(zone).length, 5);
  for (const { pin } of pinsOf(zone)) {
    assert.equal(pin.category, 'sublocal');
    assert.equal(pin.world, undefined, `${pin.id} sem posição de mundo inventada`);
    assert.match(pin.coordLabel, /sem posição de NPC\/item\/treinador/);
    assert.match(pin.detail, /não traz/);
  }
  assert.match(find(zone, 'volcano-moltres').pin.detail, /não traz a posição do Moltres/);
  // Lava real dos arquivos nas câmaras de lava e do Moltres.
  assert.deepEqual(find(zone, 'volcano-lava').floor.lava, [
    [5, 10, 17, 25],
    [22, 10, 34, 25],
  ]);
  assert.deepEqual(find(zone, 'volcano-moltres').floor.lava, [
    [3, 7, 8, 17],
    [27, 7, 32, 17],
  ]);
  assert.deepEqual(Object.keys(zone.tables), [
    'volcano_1f',
    'volcano_2f',
    'volcano_den',
    'volcano_lava',
  ]);
  assert.match(zone.note, /nenhum|nenhuma posição/);
});

test('Indigo Plateau: Liga, lojas de preparo, estação e saída da Estrada da Vitória', () => {
  const zone = data.zones.indigo;
  assert.deepEqual(byCategory(zone), {
    entrance: 4,
    sublocal: 4,
    building: 8,
    npc: 23,
    sign: 1,
  });
  assert.equal(find(zone, 'door-league_hall').floor.id, 'liga-e-lojas');
  assert.match(find(zone, 'door-league_hall').pin.detail, /nenhum pino de Elite Four/);
  assert.equal(find(zone, 'door-victory_road_2f').floor.id, 'praca-e-estacao');
  assert.equal(find(zone, 'ip_platform').floor.id, 'praca-e-estacao');
  // Sem tabela de encontros selvagens do planalto nos arquivos.
  assert.deepEqual(Object.keys(zone.tables), []);
});

test('New Bark Town/Galeford: museu, oficina de pipas, ginásio em obras e fazenda', () => {
  const zone = data.zones.galeford;
  assert.deepEqual(byCategory(zone), {
    sublocal: 8,
    entrance: 1,
    building: 22,
    npc: 22,
    sign: 10,
    item: 5,
  });
  assert.equal(find(zone, 'gf_museum').floor.id, 'nordeste');
  assert.match(find(zone, 'gf_gym').pin.detail, /em obras/);
  assert.equal(find(zone, 'gf_center').floor.id, 'nordeste');
  assert.equal(find(zone, 'galeford-hill').floor.id, 'noroeste');
  // Nomes [EN, PT] dos dados viram name + pt no pino.
  const ilda = pinsOf(zone).find(({ pin }) => pin.name === 'Farmer Ilda');
  assert.equal(ilda.pin.pt, 'Fazendeira Ilda');
  assert.deepEqual(Object.keys(zone.tables), [
    'galeford_gardens',
    'galeford_hill',
    'galeford_river',
    'galeford_reeds',
  ]);
  assert.match(zone.tables.galeford_reeds.note, /não tem zona de spawn/);
});
