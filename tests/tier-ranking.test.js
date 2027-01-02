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
    assert.equal(all.length, data.obtainableIds.length);
    for (const cut of data[v].cuts)
      assert.equal(rows.filter((p) => p.rank.tier === cut.tier).length, cut.n);
  }
});
test('filters keep classified, partial and unscored separate; known intermediates are not unscored', () => {
  for (const v of ['journey', 'strength']) {
    const section = data[v],
      counts = rankingCounts(section);
    const excluded = selectRanking({ data, view: v, pokemon, status: 'excluded' });
    assert.equal(excluded.length, data.obtainableIds.length - counts.total);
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
test('validate obtainable metadata and reject an invented or missing evidence entry', () => {
 const candidate=structuredClone(data);
 candidate.strength.abilityTable.fixture_unknown={impact:null,reliability:null,points:null,reason:'fixture',source:'fixture',advancedLines:[]};
 candidate.strength.abilityCount=Object.keys(candidate.strength.abilityTable).length;
 assert.equal(validateRanking(candidate,pokemon),candidate);
 let bad=structuredClone(candidate);bad.strength.abilityCount--;assert.throws(()=>validateRanking(bad,pokemon));
 bad=structuredClone(candidate);delete bad.obtainabilityEvidence[bad.obtainableIds[0]];assert.throws(()=>validateRanking(bad,pokemon));
 bad=structuredClone(candidate);bad.obtainableIds.push(888);assert.throws(()=>validateRanking(bad,pokemon));
 bad=structuredClone(candidate);bad.journey.rows.pop();assert.throws(()=>validateRanking(bad,pokemon));
});
test('both rankings share documented obtainable universe; no reference or future IDs leak in any filter',()=>{
 for(const view of ['journey','strength']){
  for(const status of ['all','excluded','scored','partial','classified'])for(const id of [888,792,1025])assert.equal(selectRanking({data,view,pokemon,status,search:'#'+id}).length,0);
  for(const id of [149,468,176,177,212]){
   const row=selectRanking({data,view,pokemon,status:'all',search:'#'+id})[0];assert.equal(row.id,id);assert.ok(row.rank);assert.ok(data.obtainabilityEvidence[id].source);
  }
  assert.equal(selectRanking({data,view,pokemon,status:'all'}).length,data.obtainableIds.length);
 }
 assert.ok(data.journey.rows.some(r=>r.estimatedStage===9&&r.assessment==='league-first'));
 assert.ok(data.journey.rows.some(r=>r.estimatedStage===10&&r.assessment==='league-repeat'));
 assert.equal(pokemon.length,1025);assert.ok(pokemon.some(p=>p.id===888));assert.ok(pokemon.some(p=>p.id===792));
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
    assert.equal(selectRanking({ data, view, pokemon, search: '#1025', status: 'all' }).length,0);assert.ok(ref.types.length);
  }
  assert.deepEqual(pokemon.map((p) => ({ id: p.id, types: p.types })), before);
});

test('the 14 previously unestimated species have evidence-based journey scores; future species remain excluded',()=>{
 const expected={182:2,186:3,199:3,333:10,438:5,443:10,456:8,457:8,458:8,466:5,467:6,474:5,547:4,549:4};
 assert.equal(data.obtainableIds.length,451);assert.equal(data.journey.rows.length,451);assert.deepEqual(data.journey.unscoredReasons,{});
 for(const [id,stage] of Object.entries(expected)){const row=selectRanking({data,view:'journey',pokemon,status:'classified',search:'#'+id})[0];assert.equal(row.id,+id);assert.equal(row.rank.estimatedStage,stage);assert.ok(Number.isFinite(row.rank.score));}
 for(const id of [182,547,549])assert.match(data.obtainabilityEvidence[id].pt,/Serviço de espantalho/);
 for(const id of [186,199])assert.match(data.obtainabilityEvidence[id].pt,/O segredo da sopa/);
 for(const id of [466,467,474]){assert.equal(data.obtainabilityEvidence[id].miningLevel,30);assert.match(data.obtainabilityEvidence[id].en,/Mining level 30/);}
 for(const id of [456,457,458])assert.deepEqual(data.obtainabilityEvidence[id].conditions,['marsh_badge','gyarados_done','eligible_diver']);
 const g=data.obtainabilityEvidence[443];assert.equal(g.kind,'breeding');assert.equal(g.fromId,444);assert.match(g.en,/daily island traveler, postgame/);assert.equal(data.obtainabilityEvidence[444].kind,'island_daily_traveler');
 for(const id of [888,792])assert.equal(selectRanking({data,view:'journey',pokemon,status:'all',search:'#'+id}).length,0);
});
