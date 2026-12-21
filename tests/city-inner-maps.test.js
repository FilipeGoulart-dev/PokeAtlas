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

test('mapas internos do lote 11 vêm do PUE 1.0.11 com Pallet, Viridian, Pewter e Cerulean', () => {
  assert.equal(data.version, 'PUE 1.0.11');
  assert.deepEqual(Object.keys(data.zones), ['pallet', 'viridian', 'pewter', 'cerulean']);
  // Áreas recortadas dos retângulos de pallet_town.json (146×40),
  // viridian_city.json (148×90), pewter_city.json (96×124) e
  // cerulean_city.json (178×121): um mapa inteiro por área. Pallet
  // Woods fica fora, por decisão do Filipe.
  assert.deepEqual(
    Object.values(data.zones).map((zone) =>
      zone.floors.map((floor) => `${floor.id} ${floor.width}x${floor.height}`).join(' · '),
    ),
    [
      'vila 48x40 · vila-leste 54x40 · farol-e-horta 44x40',
      'norte 88x49 · sul 88x41 · leste 60x90',
      'norte 96x52 · centro 96x42 · sul 96x30',
      'margem-oeste-norte 44x61 · margem-oeste-sul 72x60 · centro-norte 62x61 · centro-sul 62x60 · leste 44x121',
    ],
  );
  for (const zone of Object.values(data.zones)) {
    assert.equal(zone.theme, 'city');
    assert.equal(zone.unit, 'área');
    assert.ok(find(zone, zone.defaultPin), `${zone.id}: pino padrão existe`);
    const ids = pinsOf(zone).map(({ pin }) => pin.id);
    assert.equal(new Set(ids).size, ids.length, `${zone.id}: pinos sem duplicar`);
    for (const floor of zone.floors) {
      assert.ok(floor.pins.length > 0, `${zone.id}/${floor.id}: área com pinos`);
      assert.ok(floor.art.buildings.length + floor.art.water.length > 0);
      for (const pin of floor.pins) {
        assert.ok(pin.pos[0] >= 0 && pin.pos[0] <= floor.width, `${pin.id} dentro da área (x)`);
        assert.ok(pin.pos[1] >= 0 && pin.pos[1] <= floor.height, `${pin.id} dentro da área (y)`);
        assert.ok(pin.world, `${pin.id} com posição de mundo real`);
        assert.ok(pin.detail.length > 10, `${pin.id} com detalhe`);
      }
      for (const habitat of floor.habitat) {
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
