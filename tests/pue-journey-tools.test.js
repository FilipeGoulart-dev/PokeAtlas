import test from 'node:test';
import assert from 'node:assert/strict';
import {
  contestResult,
  eligibleContestSpecies,
  miningResult,
  removeTalentRank,
  sanitizeTalentRanks,
  talentBlock,
  talentEffect,
  talentPoints,
  talentTrees,
  treePoints,
} from '../src/pueJourneyTools.js';

test('the three talent trees account for costs, tiers, prerequisites and effects', () => {
  assert.equal(Object.values(talentTrees).flat().length, 29);
  for (const tree of Object.values(talentTrees)) {
    const full = Object.fromEntries(tree.map(({ id, max }) => [id, max]));
    assert.equal(treePoints(tree, full), 25);
  }

  const tree = talentTrees.Cuidador;
  const banquet = tree.find(({ id }) => id === 'banquete');
  const fieldCooking = tree.find(({ id }) => id === 'cozinha-de-campo');
  assert.match(talentBlock(banquet, tree, { 'cozinha-de-campo': 3 }, 10), /5 pontos/);
  assert.match(
    talentBlock(banquet, tree, { 'cozinha-de-campo': 2, 'laco-forte': 3 }, 10),
    /nível 3/,
  );
  const ranks = { 'cozinha-de-campo': 3, 'laco-forte': 2 };
  assert.match(talentBlock(banquet, tree, ranks, 0), /insuficientes/);
  assert.equal(talentBlock(banquet, tree, ranks, 1), '');
  const withBanquet = { ...ranks, banquete: 1 };
  assert.equal(talentPoints(withBanquet), 6);
  assert.equal(removeTalentRank(fieldCooking, tree, withBanquet), null);
  assert.deepEqual(removeTalentRank(banquet, tree, withBanquet), ranks);
  assert.deepEqual(sanitizeTalentRanks({ 'cozinha-de-campo': 2, banquete: 1, unknown: 1 }), {
    'cozinha-de-campo': 2,
  });
  assert.equal(
    talentEffect(
      tree.find(({ id }) => id === 'laco-forte'),
      2,
    ),
    '+40% de amizade obtida. Soma com Soothe Bell.',
  );
});

test('capture contests use the PUE rate, eligibility, Shiny bonus and prize thresholds', () => {
  assert.ok(eligibleContestSpecies.bug.some(({ slug }) => slug === 'caterpie'));
  assert.equal(contestResult('water', 'caterpie', 7, false), null);
  assert.equal(contestResult('bug', 'caterpie', 0, false), null);
  assert.equal(contestResult('bug', 'caterpie', 7, false).points, 56);
  const shiny = contestResult('bug', 'caterpie', 7, true);
  assert.equal(shiny.points, 106);
  assert.equal(shiny.minimum, 100);
  assert.equal(shiny.firstPrize, 'Quick Claw');
  assert.equal(contestResult('water', 'psyduck', 1, false).points, 24.25);
});

test('mining combines independent attempts with separate odds per area', () => {
  assert.equal(miningResult('Fire Stone', 0, 0).total, 0);
  assert.equal(miningResult('Fire Stone', 0, 8).total, 0);
  assert.equal(miningResult('Fire Stone', -1, 8), null);
  assert.equal(miningResult('missing', 1, 8), null);
  const plan = miningResult('Hard Stone', 5, 8);
  assert.equal(plan.quarry, 21.67);
  assert.equal(plan.cave, 16.85);
  // Chances efetivas (1.0.15b): peso ÷ total × 0,85 — a emboscada de 15% é
  // sorteada antes do item (Everstone pesa 2 desde a 1.0.6, não 8).
  assert.equal(miningResult('Everstone', 1, 1).quarry, 1.67);
  assert.equal(miningResult('Everstone', 1, 1).cave, 1.53);
  assert.equal(miningResult('Helix Fossil', 1, 0).quarry, 0.83);
  assert.equal(miningResult('Rare Candy', 0, 1).cave, 0.77);
  const expected = 1 - (1 - plan.quarry / 100) ** 5 * (1 - plan.cave / 100) ** 8;
  assert.ok(Math.abs(plan.total - expected) < 1e-12);
});
