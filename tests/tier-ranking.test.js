import test from 'node:test';
import assert from 'node:assert/strict';
import data from '../src/data/tier-ranking.json' with { type: 'json' };
import { pokemon } from '../src/pokedex.js';
import { validateRanking, selectRanking, TIERS } from '../src/tierRanking.js';
test('validated data, distinct partial vs classified and exact cohorts', () => {
  assert.equal(validateRanking(data), data);
  assert.equal(data.gameVersion, '1.4.0c');
  assert.equal(data.sourceVersion, '1.4.0b');
  assert.equal(data.journey.rows.length, 212);
  assert.equal(data.strength.rows.length, 297);
  assert(
    data.strength.rows.every(
      (r) =>
        r.tier === null &&
        TIERS.includes(r.provisionalTier) &&
        !Object.hasOwn(r.components, 'abilities'),
    ),
  );
  assert.equal(data.journey.rows[0].id, 258);
  assert.equal(data.strength.rows[0].id, 150);
  for (const v of ['journey', 'strength']) {
    const rows = selectRanking({ data, view: v, pokemon });
    assert.equal(rows.length, data[v].rows.length);
    for (const cut of data[v].cuts)
      assert.equal(
        rows.filter((p) => (v === 'strength' ? p.rank.provisionalTier : p.rank.tier) === cut.tier)
          .length,
        cut.n,
      );
  }
});
test('filters and unscored never fabricate points', () => {
  const byName = selectRanking({
    data,
    view: 'journey',
    pokemon,
    search: 'mudkip',
    type: 'Water',
    tier: 'SSS',
  });
  assert.equal(byName.length, 1);
  assert.equal(byName[0].id, 258);
  const excluded = selectRanking({ data, view: 'journey', pokemon, status: 'excluded' });
  assert.equal(excluded.length, pokemon.length - 212);
  assert(excluded.every((p) => p.rank === null));
  assert.equal(
    selectRanking({ data, view: 'strength', pokemon, search: '#150', tier: 'SSS' })[0].rank.score,
    data.strength.rows[0].score,
  );
});
test('reject invalid component or final tier on partial score', () => {
  const bad = structuredClone(data);
  bad.strength.rows[0].tier = 'SSS';
  assert.throws(() => validateRanking(bad));
  bad.strength.rows[0].tier = null;
  bad.strength.rows[0].components.stats = 99;
  assert.throws(() => validateRanking(bad));
});
