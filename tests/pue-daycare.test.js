import test from 'node:test';
import assert from 'node:assert/strict';
import { daycareStats, simulateDaycare } from '../src/pueDaycare.js';

const equalIVs = (iv) => Object.fromEntries(daycareStats.map(([key]) => [key, iv]));
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-10, `${actual} vs ${expected}`);

test('a Creche usa a forma base do PUE e um único Pokémon', () => {
  assert.equal(simulateDaycare(6, equalIVs(20), 1).egg.name, 'Charmander');
  assert.equal(simulateDaycare(25, equalIVs(20), 1).egg.name, 'Pichu');
  assert.equal(simulateDaycare(700, equalIVs(20), 1).egg.name, 'Eevee');
  assert.equal(simulateDaycare(144, equalIVs(20), 1).egg.name, 'Articuno');
  assert.equal(simulateDaycare(-1, equalIVs(20), 1), null);
  assert.equal(simulateDaycare(6, { ...equalIVs(20), hp: 32 }, 1), null);
  assert.equal(simulateDaycare(6, equalIVs(20), 16), null);
});

test('herança sem bônus soma a probabilidade de todos os ajustes que caem no mesmo IV', () => {
  const { stats: [ordinary] } = simulateDaycare(6, equalIVs(20), 1);
  near(ordinary.sameChance, .40);
  near(ordinary.higherChance, .20);
  near(ordinary.lowerChance, .40);
  const { stats: [atZero] } = simulateDaycare(6, equalIVs(0), 1);
  const { stats: [atMax] } = simulateDaycare(6, equalIVs(31), 1);
  near(atZero.sameChance, .80);
  near(atMax.perfectChance, .60);
});

test('nível 15 garante IV 31 nos três melhores atributos e mínimo 25 nos dois seguintes', () => {
  const result = simulateDaycare(6, { hp: 30, atk: 28, def: 26, spa: 24, spd: 22, spe: 20 }, 15);
  assert.deepEqual(result.plan, { perfect: 3, above: 2 });
  for (const stat of result.stats.slice(0, 3)) near(stat.perfectChance, 1);
  for (const stat of result.stats.slice(3, 5)) assert.equal(stat.outcomes[0].iv, 25);
  assert.equal(result.stats[5].outcomes[0].iv, 10);
});

test('um empate distribui as vagas garantidas sem aumentar a chance total', () => {
  const { stats } = simulateDaycare(6, equalIVs(20), 15);
  for (const stat of stats) {
    near(stat.perfectChance, .5);
    near(stat.outcomes.reduce((sum, { probability }) => sum + probability, 0), 1);
  }
});
