import test from 'node:test';
import assert from 'node:assert/strict';
import { pokemonById } from '../src/pokedex.js';
import {
  TRAINING_DATA,
  TRAINING_TABLES,
  TRAINING_TYPES,
  TRAINING_VERSION,
  attackMultiplier,
  bestEffectiveness,
  rankTraining,
  tableStats,
  threatMultiplier,
} from '../src/training.js';

test('dataset de treino: selo 1.0.15 e tabelas íntegras', () => {
  assert.equal(TRAINING_VERSION, '1.0.15');
  assert.equal(TRAINING_DATA.coverage.tables, TRAINING_TABLES.length);
  assert.ok(TRAINING_TABLES.length >= 300, 'esperadas 300+ tabelas (encontros + pesca)');
  assert.ok(TRAINING_DATA.coverage.fishingTables > 100, 'pesca entra como local próprio');
  assert.equal(TRAINING_DATA.coverage.excludedWeather, 14);
  assert.equal(TRAINING_DATA.coverage.excludedDitto, 46);
  const typeSet = new Set(TRAINING_TYPES);
  assert.equal(typeSet.size, 18);
  for (const table of TRAINING_TABLES) {
    assert.ok(table.place, 'tabela sem local');
    assert.ok(table.entries.length > 0, `${table.id} sem espécies`);
    const sum = table.entries.reduce((total, entry) => total + entry.share, 0);
    assert.ok(Math.abs(sum - 1) < 0.01, `${table.id}/${table.mode} fatias somam ${sum}`);
    for (const entry of table.entries) {
      assert.ok(pokemonById[entry.id], `${entry.name} sem ficha na Pokédex`);
      assert.equal(pokemonById[entry.id].name, entry.name);
      assert.ok(
        entry.types.every((type) => typeSet.has(type)),
        `${entry.name} com tipo fora da tabela`,
      );
      assert.ok(entry.baseExp > 0, `${entry.name} sem experiência base`);
      assert.ok(entry.min >= 1 && entry.max >= entry.min, `${entry.name} com faixa inválida`);
      assert.ok(entry.share > 0 && entry.share <= 1, `${entry.name} com fatia inválida`);
    }
  }
});

test('tabela de tipos do jogo: relações usadas pela métrica', () => {
  assert.equal(attackMultiplier('Rock', ['Flying']), 2);
  assert.equal(attackMultiplier('Rock', ['Grass', 'Flying']), 2);
  assert.equal(attackMultiplier('Ground', ['Electric', 'Steel']), 4);
  assert.equal(attackMultiplier('Ground', ['Flying']), 0);
  assert.equal(attackMultiplier('Grass', ['Rock', 'Ground']), 4);
  assert.equal(bestEffectiveness(['Rock', 'Ground'], ['Electric']), 2);
  assert.equal(bestEffectiveness(['Rock', 'Ground'], ['Electric', 'Steel']), 4);
  assert.equal(threatMultiplier(['Grass', 'Flying'], ['Rock', 'Ground']), 4);
  assert.equal(threatMultiplier(['Electric'], ['Rock', 'Ground']), 0);
});

test('métrica numa tabela de mentira: rendimento, fracos e perigo conferem à mão', () => {
  const table = {
    id: 'fixture',
    place: 'Fixture',
    mode: 'both',
    entries: [
      {
        id: 81,
        name: 'Magnemite',
        types: ['Electric', 'Steel'],
        baseExp: 89,
        min: 20,
        max: 20,
        share: 0.5,
      },
      {
        id: 16,
        name: 'Pidgey',
        types: ['Normal', 'Flying'],
        baseExp: 50,
        min: 10,
        max: 10,
        share: 0.5,
      },
    ],
  };
  const stats = tableStats(table, ['Rock', 'Ground']);
  // Magnemite: melhor eficácia 4 (Terra), 0,5 × 4 × 89 × 20 = 3560.
  // Pidgey: melhor eficácia 2 (Pedra), 0,5 × 2 × 50 × 10 = 500.
  assert.equal(stats.score, 4060);
  assert.equal(stats.weakShare, 1);
  assert.equal(stats.avgLevel, 15);
  // Perigo: Magnemite tem Aço (2× em Pedra) → 0,5; Pidgey não ameaça → 0,5.
  assert.equal(stats.dangerShare, 0.5);
});

// Validação cruzada com o cálculo manual de 25 dez 2026 para o Rhyhorn do
// Filipe (Pedra/Terra, nv. 31): os escores abaixo foram os do cálculo à mão
// sobre a mesma extração (1.0.15), antes de existir a página.
test('validação cruzada Pedra+Terra: escores do cálculo manual do Rhyhorn', () => {
  const rows = rankTraining(TRAINING_TABLES, ['Rock', 'Ground']);
  const find = (id, mode) => rows.find((row) => row.table.id === id && row.table.mode === mode);
  const expected = new Map([
    ['cerulean_cave_1f', 15625],
    ['volcano_lava', 12397],
    ['volcano_2f', 7830],
    ['volcano_1f', 7440],
    ['power_plant', 7105],
    ['galeford_hill', 7521],
  ]);
  for (const [id, score] of expected) {
    const row = find(id, 'visible');
    assert.ok(row, `${id} fora do ranking`);
    assert.ok(Math.abs(row.score - score) <= 2, `${id}: escore ${row.score} ≠ manual ${score}`);
  }
});

test('validação cruzada Pedra+Terra: Usina no topo dos acessíveis e Mill Hill sinalizada', () => {
  const rows = rankTraining(TRAINING_TABLES, ['Rock', 'Ground']);
  const accessible = rows.filter(
    (row) => !row.table.id.startsWith('cerulean_cave') && !row.table.id.startsWith('victory_road'),
  );
  const position = (id, mode) =>
    accessible.findIndex((row) => row.table.id === id && row.table.mode === mode);
  const powerPlant = accessible[position('power_plant', 'visible')];
  assert.ok(position('power_plant', 'visible') < 6, 'Usina de Energia fora do top 6 acessível');
  assert.equal(
    Math.round(powerPlant.weakShare * 100),
    100,
    'Usina: 100% fracos contra Terra/Pedra',
  );
  assert.ok(
    position('volcano_1f', 'visible') < 6,
    'Vulcão de Cinnabar (1º andar) fora do top 6 acessível',
  );
  const millHill = accessible[position('galeford_hill', 'visible')];
  assert.ok(position('galeford_hill', 'visible') < 10, 'Mill Hill fora do top 10 acessível');
  assert.ok(
    millHill.dangerShare >= 0.5,
    `Mill Hill devia ter perigo alto (metade Grama) e tem ${millHill.dangerShare}`,
  );
  assert.equal(millHill.table.scalesWithParty, true, 'Mill Hill é tabela que escala com a equipe');
});

test('ranking muda com o tipo: Água odeia a Usina, Elétrico adora a pesca', () => {
  const water = rankTraining(TRAINING_TABLES, ['Water']);
  const powerPlantWater = water.find(
    (row) => row.table.id === 'power_plant' && row.table.mode === 'visible',
  );
  assert.equal(Math.round(powerPlantWater.weakShare * 100), 0);
  const electricTop = rankTraining(TRAINING_TABLES, ['Electric']).slice(0, 10);
  assert.ok(
    electricTop.some((row) => row.table.mode === 'pesca' || row.table.mode === 'swim'),
    'top 10 de Elétrico devia ter local de água/pesca',
  );
});
