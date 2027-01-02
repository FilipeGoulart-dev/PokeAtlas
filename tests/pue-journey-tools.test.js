import test from 'node:test';
import assert from 'node:assert/strict';
import {
  contestResult,
  eligibleContestSpecies,
  miningResult,
  miningOdds,
  miningItems,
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

test('mining uses exact eligible weights, profession level and possible ambush', () => {
  assert.equal(miningResult('Fire Stone', 0, 0).total, 0);
  assert.equal(miningResult('Fire Stone', 0, 8).total, 0);
  assert.equal(miningResult('Fire Stone', -1, 8), null);
  assert.equal(miningResult('missing', 1, 8), null);
  assert.equal(miningResult('Hard Stone', 1, 1, 51), null);
  assert(!miningItems.includes('Sachet'));
  let plan = miningResult('Hard Stone', 5, 8, 0, true);
  assert.equal(plan.quarry, (85 * 26) / 64);
  assert.equal(plan.cave, (85 * 22) / 56);
  const expected = 1 - (1 - plan.quarry / 100) ** 5 * (1 - plan.cave / 100) ** 8;
  assert.ok(Math.abs(plan.total - expected) < 1e-12);
  assert.equal(miningResult('Everstone', 1, 1, 4).quarry, 0);
  assert.equal(miningResult('Everstone', 1, 1, 5).quarry, (85 * 2) / 74);
  assert.equal(miningResult('Everstone', 1, 1, 50).cave, (85 * 2) / 110);
  assert.equal(miningResult('Helix Fossil', 1, 0, 24).quarry, 0);
  assert.equal(miningResult('Helix Fossil', 1, 0, 25).quarry, 85 / 102);
  assert.equal(miningResult('Rare Candy', 0, 1, 34).cave, 0);
  assert.equal(miningResult('Rare Candy', 0, 1, 35).cave, 85 / 110);
  assert.equal(miningResult('Deep Sea Scale', 0, 1, 30).cave, 85 / 109);
  assert.equal(miningResult('Hard Stone', 1, 1, 0, false).quarry, (100 * 26) / 64);
  for (const a of ['pedreira', 'caverna'])
    for (const level of [0, 5, 20, 30, 35, 50])
      for (const ambush of [true, false]) {
        const rows = miningOdds(a, level, ambush);
        assert.ok(Math.abs(rows.reduce((s, r) => s + r.chance, 0) - (ambush ? 85 : 100)) < 1e-9);
        assert(rows.every((r) => r.minLevel <= level || r.chance === 0));
      }
});
