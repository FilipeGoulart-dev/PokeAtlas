import test from 'node:test';
import assert from 'node:assert/strict';
import {pokemon} from '../src/pokedex.js';
import {buildForms,buildSubject,buildMoves,buildPreset,availableBuildProfiles,withCappedEv} from '../src/buildProfiles.js';
import {STAT_KEYS,recommendBuild,perfectNatureId} from '../src/teamBuilder.js';
import {suggestionMoves} from '../src/pueLearnsets.js';
const get=id=>pokemon.find(p=>p.id===id);
test('all 1025 defaults preserve team recommendation, all available profiles cap EVs',()=>{
 for (const p of pokemon) {
  assert.deepEqual(buildPreset(p),recommendBuild(p));
  for(const [id] of availableBuildProfiles(p)){const b=buildPreset(p,id);assert.ok(Object.values(b.evs).every(n=>n>=0&&n<=252));assert.ok(Object.values(b.evs).reduce((a,b)=>a+b,0)<=510);assert.ok(b.nature.id)}
 }
 assert.equal(buildPreset(get(113)).nature.id,'bold');
 assert.equal(perfectNatureId(get(113).stats),'timid');
 assert.equal(buildPreset(get(823)).nature.id,'impish');
 assert.equal(buildPreset(get(65)).nature.id,'timid');
 assert.deepEqual(availableBuildProfiles(get(132)).map(([id])=>id),['auto']);
 assert.deepEqual(availableBuildProfiles(get(292)).map(([id])=>id),['auto']);
});
test('EV mutation cannot exceed 252/510 and editing down releases capacity',()=>{
 let evs=buildPreset(get(823)).evs;
 evs=withCappedEv(evs,'Attack',252);assert.equal(evs.Attack,2);assert.equal(Object.values(evs).reduce((a,b)=>a+b,0),510);
 evs=withCappedEv(evs,'Defense',0);evs=withCappedEv(evs,'Attack',500);assert.equal(evs.Attack,252);
 assert.equal(withCappedEv(evs,'Attack',-20).Attack,0);
});
test('forms use their actual stats and level-up only; original suggestion pool unchanged',()=>{
 assert.equal([745,902,916].flatMap(buildForms).length,4);
 const {pokemon:p,form}=buildSubject(get(902),'Basculegion Female');
 assert.notEqual(p.stats['Sp. Attack'],get(902).stats['Sp. Attack']);
 assert.equal(buildPreset(p).role.id,'bulky-mixed');
 assert.equal(buildPreset(p).nature.id,'mild');
 const {moves}=buildMoves(p,form);assert.ok(moves.length);assert.equal(buildMoves(p,form).source,'pue-form-level');
 assert.deepEqual(buildMoves(get(19),null),suggestionMoves(19));
 assert.ok(!buildMoves(get(19),null).moves.some(m=>m.key==='bodyslam'));
});
