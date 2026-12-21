import assert from 'node:assert/strict';
import test from 'node:test';
import closing from '../src/data/closing-inner-maps.json' with { type: 'json' };
import cave from '../src/data/cave-inner-maps.json' with { type: 'json' };
import safari from '../src/data/safari-inner-maps.json' with { type: 'json' };
import dungeonA from '../src/data/dungeon-inner-maps-a.json' with { type: 'json' };
import dungeonB from '../src/data/dungeon-inner-maps-b.json' with { type: 'json' };
import route from '../src/data/route-inner-maps.json' with { type: 'json' };
import city from '../src/data/city-inner-maps.json' with { type: 'json' };
import places from '../src/data/pue-world-map.json' with { type: 'json' };

const pinsOf = (zone) => zone.floors.flatMap((floor) => floor.pins);

test('lote 14 vem do PUE 1.0.11 com 22 destinos e 66 pinos de esquema', () => {
  assert.equal(closing.version, 'PUE 1.0.11');
  assert.deepEqual(Object.keys(closing.zones), [
    'pewter',
    'cerulean',
    'vermilion',
    'fuchsia',
    'viridian',
    'celadon',
    'saffron',
    'cinnabar',
    'indigo',
    'forest',
    'safari',
    'moon',
    'route-5',
    'route-6',
    'route-7',
    'route-8',
    'route-11',
    'route-12',
    'route-15',
    'route-18',
    'route-22',
    'route-23',
  ]);
  const total = Object.values(closing.zones).reduce(
    (sum, zone) => sum + pinsOf(zone).length,
    0,
  );
  assert.equal(total, 66);
});

test('todo destino do mapa interativo tem mapa interno ou esquema rotulado', () => {
  const datasets = [cave, safari, dungeonA, dungeonB, route, city];
  const destinationIds = [...new Set(places.map((place) => place.mapId))];
  assert.equal(destinationIds.length, 51);
  for (const id of destinationIds) {
    const covered =
      id === 'forest' ||
      datasets.some((dataset) => dataset.zones[id]) ||
      closing.zones[id];
    assert.ok(covered, `destino sem cobertura: ${id}`);
  }
});

test('esquemas usam tamanhos reais de sala e rotulam o limite', () => {
  const celadon = closing.zones.celadon;
  const dept = celadon.floors.find((floor) => floor.id === 'loja-departamentos');
  assert.equal(dept.pins.length, 7);
  assert.match(dept.pins[0].coordLabel, /sala de 13×13 nos dados/);
  assert.match(dept.pins[1].detail, /balcões de itens/);
  const mansion = celadon.floors.find((floor) => floor.id === 'mansao-celadon');
  assert.equal(mansion.pins.length, 3);
  for (const zone of Object.values(closing.zones)) {
    assert.match(zone.note, /lote 14/);
    for (const pin of pinsOf(zone)) {
      assert.ok(pin.detail.length > 40, `detalhe curto: ${pin.id}`);
      assert.ok(
        pin.coordLabel.includes('esquema do interior') ||
          pin.coordLabel.includes('sem sala nem posição'),
        `pino sem rótulo de esquema: ${pin.id}`,
      );
    }
  }
});

test('limites honestos: mansão vazia, Liga sem Elite Four, Santuário Lunar', () => {
  const empty = pinsOf(closing.zones.cinnabar).find(
    (pin) => pin.id === 'cinnabar-mansao-vazia',
  );
  assert.match(empty.detail, /sem retângulo nem posição inventada/);
  assert.match(closing.zones.indigo.note, /não há Elite Four clássica/);
  assert.match(closing.zones.indigo.note, /16 participantes/);
  const sanctuary = pinsOf(closing.zones.moon)[0];
  assert.match(sanctuary.detail, /Geodude Alfa fixo de nível 28, não capturável/);
  assert.match(closing.zones.safari.note, /alavancas\/iscas.*sem posição/);
});

test('Caminho Subterrâneo nos quatro destinos e portões interiores', () => {
  for (const id of ['route-5', 'route-6', 'route-7', 'route-8']) {
    assert.ok(
      closing.zones[id].floors.some((floor) => floor.id === 'caminho-subterraneo'),
      `${id} sem Caminho Subterrâneo`,
    );
  }
  for (const id of ['route-11', 'route-12', 'route-15', 'route-18', 'route-22', 'route-23']) {
    assert.ok(closing.zones[id], `${id} sem portão interior`);
  }
});
