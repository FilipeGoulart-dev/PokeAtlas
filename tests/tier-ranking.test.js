import test from 'node:test';
import assert from 'node:assert/strict';
import data from '../src/data/tier-ranking.json' with { type: 'json' };
import { pokemon } from '../src/pokedex.js';
import { validateRanking, selectRanking, TIERS } from '../src/tierRanking.js';
test('validated 1.4.0c data, 296 complete /100 plus Wimpod partial /85', () => {
  assert.equal(validateRanking(data), data);
  assert.equal(data.gameVersion, '1.4.0c');
  assert.equal(data.sourceVersion, '1.4.0b');
  assert.equal(data.journey.rows.length, 212);
  assert.equal(data.strength.rows.length, 297);
  const complete = data.strength.rows.filter((r) => r.status === 'scored'),
    partial = data.strength.rows.filter((r) => r.status === 'partial');
  assert.equal(complete.length, 296);
  assert.equal(partial.length, 1);
  assert.equal(partial[0].id, 767);
  assert.equal(partial[0].scoreMax, 85);
  assert.equal(partial[0].tier, null);
  assert.equal(partial[0].bestAbility, null);
  assert(!Object.hasOwn(partial[0].components, 'abilities'));
  assert(
    complete.every(
      (r) =>
        r.scoreMax === 100 &&
        TIERS.includes(r.tier) &&
        r.components.abilities === data.strength.abilityTable[r.bestAbility].points,
    ),
  );
  assert.equal(complete.filter((r) => r.unconfirmedOptions.length > 0).length, 6);
  assert.equal(
    Object.values(data.strength.abilityTable).filter((r) => r.points === null).length,
    5,
  );
  assert.equal(data.journey.rows[0].id, 258);
  assert.equal(data.strength.rows[0].id, 130);
  for (const v of ['journey', 'strength']) {
    const rows = selectRanking({ data, view: v, pokemon });
    assert.equal(rows.length, data[v].rows.length);
    for (const cut of data[v].cuts)
      assert.equal(rows.filter((p) => p.rank.tier === cut.tier).length, cut.n);
  }
});
test('filters separate complete, partial and unscored and never fabricate points', () => {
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
  const partial = selectRanking({ data, view: 'strength', pokemon, status: 'partial' });
  assert.equal(partial.length, 1);
  assert.equal(partial[0].id, 767);
  assert.equal(
    selectRanking({ data, view: 'strength', pokemon, status: 'classified' }).length,
    296,
  );
  assert.equal(
    selectRanking({ data, view: 'strength', pokemon, status: 'excluded' }).length,
    pokemon.length - 297,
  );
  assert.equal(
    selectRanking({ data, view: 'strength', pokemon, search: 'Wimpod', tier: 'E' }).length,
    0,
  );
  assert.equal(
    selectRanking({ data, view: 'strength', pokemon, search: '#150', tier: 'SSS' })[0].rank.score,
    79.84834281030685,
  );
});
test('reject invalid ability score, tier, missing unknown alternatives or fabricated partial ability', () => {
  let bad = structuredClone(data);
  bad.strength.abilityTable.intimidate.points = 15;
  assert.throws(() => validateRanking(bad));
  bad = structuredClone(data);
  bad.strength.rows.find((r) => r.id === 767).tier = 'E';
  assert.throws(() => validateRanking(bad));
  bad = structuredClone(data);
  bad.strength.rows.find((r) => r.id === 767).components.abilities = 0;
  assert.throws(() => validateRanking(bad));
  bad = structuredClone(data);
  bad.strength.rows.find(
    (r) => r.unconfirmedOptions.length && r.status === 'scored',
  ).unconfirmedOptions = [];
  assert.throws(() => validateRanking(bad));
  bad = structuredClone(data);
  bad.strength.rows[0].components.stats = 99;
  assert.throws(() => validateRanking(bad));
  bad = structuredClone(data);
  bad.strength.cuts[0].n++;
  assert.throws(() => validateRanking(bad));
});
