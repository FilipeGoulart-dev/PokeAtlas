import assert from 'node:assert/strict';
import test from 'node:test';
import data from '../src/data/viridian-forest-inner.json' with { type: 'json' };

test('mapa interno da Floresta de Viridian vem do PUE 1.0.11 com geometria real', () => {
  assert.equal(data.version, 'PUE 1.0.11');
  assert.ok(data.forest.paths.length >= 40, 'caminhos da floresta');
  assert.ok(data.forest.grass.length >= 40, 'grama alta da floresta');
  assert.ok(data.forest.trees.length >= 400, 'árvores da floresta');
  assert.ok(data.oldWoods.trees.length > 0, 'árvores da faixa do Bosque Antigo');
});

test('clareiras e Deer Glade estão nos pinos com coordenadas do jogo', () => {
  const byId = new Map(data.pins.map((pin) => [pin.id, pin]));
  for (const id of [
    'west-woods',
    'vf_butterfree',
    'vf_beedrill',
    'vfo_cogumelos',
    'vfo_carvalho',
    'vfo_clareira_ralts',
    'swarm-glade',
    'forest-lodge',
    'deer-glade',
  ]) {
    assert.ok(byId.has(id), `pino ${id}`);
  }
  assert.deepEqual(byId.get('deer-glade').pos, [-64, -378]);
  assert.equal(byId.get('deer-glade').pt, 'Clareira dos Cervos');
  assert.deepEqual(byId.get('vf_butterfree').pos, [-52, -260]);
  // Shrine of Years e Fallen Giant ficam fora da faixa, sem pino inventado.
  assert.ok(!byId.has('ba_santuario'));
  assert.ok(!byId.has('ba_tronco'));
});

test('todos os pinos estão dentro dos limites do desenho', () => {
  const { bounds } = data;
  for (const pin of data.pins) {
    assert.ok(pin.pos[0] >= bounds.minX && pin.pos[0] <= bounds.maxX, pin.id);
    assert.ok(pin.pos[1] >= bounds.minZ && pin.pos[1] <= bounds.maxZ, pin.id);
    assert.ok(pin.detail, `detalhe de ${pin.id}`);
  }
  const categories = new Set(data.pins.map((pin) => pin.category));
  for (const category of ['sublocal', 'item', 'trainer', 'npc', 'entrance']) {
    assert.ok(categories.has(category), category);
  }
});

test('encontros por subárea incluem as tabelas da floresta e da Deer Glade', () => {
  for (const id of [
    'viridian_forest',
    'viridian_forest_west',
    'viridian_forest_enxame',
    'viridian_forest_cogumelos',
    'viridian_forest_carvalho',
    'old_woods',
    'old_woods_horda',
  ]) {
    assert.ok(data.tables[id]?.entries.length > 0, id);
  }
  const deer = data.tables.old_woods_horda.entries;
  assert.ok(deer.some((entry) => entry.species === 'Stantler' && entry.behaviour === 'aggressive'));
  assert.ok(deer.some((entry) => entry.species === 'Oddish' && entry.weight === 86));
});
