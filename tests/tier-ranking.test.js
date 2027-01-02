import test from 'node:test';
import assert from 'node:assert/strict';
import data from '../src/data/tier-ranking.json' with { type: 'json' };
import { pokemon } from '../src/pokedex.js';
import { validateRanking, selectRanking, rankingCounts, TIERS } from '../src/tierRanking.js';

test('cohorts, score maxima, unknown options and percentile distributions are validated dynamically', () => {
  assert.equal(validateRanking(data, pokemon), data);
  assert.equal(data.gameVersion, '1.4.0c');
  const strength = data.strength,
    counts = rankingCounts(strength);
  assert.equal(counts.total, strength.expectedCount);
  assert.equal(counts.complete, strength.completeCount);
  assert.equal(counts.partial, strength.partialCount);
  assert.equal(counts.abilities, Object.keys(strength.abilityTable).length);
  if (data.coverageMode === 'expanded') assert.equal(counts.abilities, strength.abilityCount);
  assert(
    strength.rows
      .filter((r) => r.status === 'partial')
      .every(
        (r) =>
          r.scoreMax === 85 &&
          r.tier === null &&
          r.bestAbility === null &&
          !Object.hasOwn(r.components, 'abilities'),
      ),
  );
  assert(
    strength.rows
      .filter((r) => r.status === 'scored')
      .every(
        (r) =>
          r.scoreMax === 100 &&
          TIERS.includes(r.tier) &&
          r.components.abilities === strength.abilityTable[r.bestAbility].points,
      ),
  );
  for (const v of ['journey', 'strength']) {
    const rows = selectRanking({ data, view: v, pokemon });
    assert.equal(rows.length, data[v].expectedCount);
    const all = selectRanking({ data, view: v, pokemon, status: 'all' });
    assert.equal(all.length, pokemon.length);
    for (const cut of data[v].cuts)
      assert.equal(rows.filter((p) => p.rank.tier === cut.tier).length, cut.n);
  }
});
test('filters keep classified, partial and unscored separate; known intermediates are not unscored', () => {
  for (const v of ['journey', 'strength']) {
    const section = data[v],
      counts = rankingCounts(section);
    const excluded = selectRanking({ data, view: v, pokemon, status: 'excluded' });
    assert.equal(excluded.length, pokemon.length - counts.total);
    assert(excluded.every((p) => p.rank === null));
    if (data.coverageMode === 'expanded') assert(excluded.every((p) => !!p.unscoredReason));
    assert.equal(
      selectRanking({ data, view: v, pokemon, status: 'classified' }).length,
      counts.complete,
    );
    assert.equal(
      selectRanking({ data, view: v, pokemon, status: 'partial' }).length,
      counts.partial,
    );
    for (const [id, name] of [
      [161, 'Sentret'],
      [66, 'Machop'],
    ]) {
      assert(
        section.rows.some((r) => r.id === id),
        name,
      );
      assert.equal(
        selectRanking({ data, view: v, pokemon, status: 'excluded', search: name }).length,
        0,
      );
      assert.equal(selectRanking({ data, view: v, pokemon, search: '#' + id })[0].id, id);
    }
    const row = section.rows.find((r) => r.tier);
    const type = pokemon.find((p) => p.id === row.id).types[0];
    assert.equal(
      selectRanking({ data, view: v, pokemon, search: row.name, type, tier: row.tier })[0].id,
      row.id,
    );
    for (const p of selectRanking({ data, view: v, pokemon, status: 'partial' }))
      assert.equal(
        selectRanking({ data, view: v, pokemon, search: '#' + p.id, tier: 'F' }).length,
        0,
      );
  }
});
test('validate expanded synthetic metadata without hardcoded population or ability count', () => {
  const expanded = structuredClone(data);
  expanded.coverageMode = 'expanded';
  for (const r of expanded.journey.rows) r.accessEvidence ??= { pt: 'fixture', en: 'fixture' };
  expanded.strength.abilityTable.fixture_unknown = {
    impact: null,
    reliability: null,
    points: null,
    reason: 'fixture',
    source: 'fixture',
    advancedLines: [],
  };
  expanded.strength.abilityCount = Object.keys(expanded.strength.abilityTable).length;
  for (const v of ['journey', 'strength']) {
    const ids = new Set(expanded[v].rows.map((r) => r.id));
    expanded[v].unscoredReasons = Object.fromEntries(
      pokemon
        .filter((p) => !ids.has(p.id))
        .map((p) => [
          p.id,
          p.referenceOnly ? 'reference-only' : v === 'journey' ? 'stage-unknown' : 'reference-only',
        ]),
    );
  }
  assert.equal(validateRanking(expanded, pokemon), expanded);
  let bad = structuredClone(expanded);
  bad.strength.abilityCount--;
  assert.throws(() => validateRanking(bad, pokemon));
  bad = structuredClone(expanded);
  const missing = Object.keys(bad.strength.unscoredReasons)[0];
  delete bad.strength.unscoredReasons[missing];
  assert.throws(() => validateRanking(bad, pokemon));
  bad = structuredClone(expanded);
  bad.journey.unscoredReasons[bad.journey.rows[0].id] = 'post-game';
  assert.throws(() => validateRanking(bad, pokemon));
  bad = structuredClone(expanded);
  bad.journey.unscoredReasons[Object.keys(bad.journey.unscoredReasons)[0]] = 'invented';
  assert.throws(() => validateRanking(bad, pokemon));
});
test('reject invented ability, score, tier, missing components or false distribution', () => {
  let bad = structuredClone(data);
  const documented = Object.keys(bad.strength.abilityTable).find(
    (k) => bad.strength.abilityTable[k].points !== null,
  );
  bad.strength.abilityTable[documented].points = bad.strength.abilityTable[documented].points + 1;
  assert.throws(() => validateRanking(bad, pokemon));
  if (data.strength.rows.some((r) => r.status === 'partial')) {
    bad = structuredClone(data);
    bad.strength.rows.find((r) => r.status === 'partial').tier = 'F';
    assert.throws(() => validateRanking(bad, pokemon));
    bad = structuredClone(data);
    bad.strength.rows.find((r) => r.status === 'partial').components.abilities = 0;
    assert.throws(() => validateRanking(bad, pokemon));
  }
  if (data.strength.rows.some((r) => r.unconfirmedOptions.length && r.status === 'scored')) {
    bad = structuredClone(data);
    bad.strength.rows.find(
      (r) => r.unconfirmedOptions.length && r.status === 'scored',
    ).unconfirmedOptions = [];
    assert.throws(() => validateRanking(bad, pokemon));
  }
  bad = structuredClone(data);
  bad.strength.rows[0].components.stats = 99;
  assert.throws(() => validateRanking(bad, pokemon));
  bad = structuredClone(data);
  delete bad.journey.rows[0].components.defense;
  assert.throws(() => validateRanking(bad, pokemon));
  bad = structuredClone(data);
  bad.strength.cuts[0].n++;
  assert.throws(() => validateRanking(bad, pokemon));
  bad = structuredClone(data);
  bad.strength.cuts[0].cut -= 1;
  assert.throws(() => validateRanking(bad, pokemon));
});

test('rank cards and filters use PUE types, preserve original Pokédex and national fallback', () => {
  const cases = [
    [35, ['Fairy']],
    [36, ['Fairy']],
    [39, ['Normal', 'Fairy']],
    [40, ['Normal', 'Fairy']],
    [122, ['Psychic', 'Fairy']],
  ];
  const before = pokemon.map((p) => ({ id: p.id, types: [...p.types] }));
  for (const view of ['journey', 'strength']) {
    for (const [id, types] of cases) {
      const row = selectRanking({ data, view, pokemon, search: '#' + id, status: 'all', type: 'Fairy' })[0];
      assert.equal(row.id, id);
      assert.deepEqual(row.types, types);
      assert.equal(selectRanking({ data, view, pokemon, search: '#' + id, status: 'all', type: 'Fire' }).length, 0);
    }
    const ref = pokemon.find((p) => p.id === 1025);
    assert.deepEqual(selectRanking({ data, view, pokemon, search: '#1025', status: 'all' })[0].types, ref.types);
  }
  assert.deepEqual(pokemon.map((p) => ({ id: p.id, types: p.types })), before);
});
