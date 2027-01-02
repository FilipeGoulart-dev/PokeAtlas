import test from 'node:test';
import assert from 'node:assert/strict';
import { daycareStats, simulateDaycare } from '../src/pueDaycare.js';
const ivs=iv=>Object.fromEntries(daycareStats.map(([key])=>[key,iv]));
const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-10,`${actual} vs ${expected}`);
const couple=(a=ivs(20),b=ivs(20),quality='none',overrides={})=>simulateDaycare({parentAId:6,parentBId:132,parentAGender:'female',parentBGender:'genderless',parentAIVs:a,parentBIVs:b,quality,...overrides});
test('a Creche usa casal válido e forma base do determinante',()=>{
  assert.equal(couple().egg.name,'Charmander');
  assert.equal(couple(undefined,undefined,undefined,{parentAId:25}).egg.name,'Pichu');
  assert.equal(couple(undefined,undefined,undefined,{parentAId:700}).egg.name,'Eevee');
  assert.equal(couple(undefined,undefined,undefined,{parentAId:144}),null);
  assert.equal(couple(undefined,undefined,undefined,{parentAId:172}),null);
  assert.equal(couple(undefined,undefined,undefined,{parentAId:132,parentAGender:'genderless'}),null);
  assert.equal(couple(undefined,undefined,undefined,{parentAId:-1}),null);
  assert.equal(couple({...ivs(20),hp:32}),null);
  assert.equal(couple(ivs(20),{...ivs(20),spe:NaN}),null);
  assert.equal(couple(undefined,undefined,'unknown'),null);
  assert.equal(couple(undefined,undefined,undefined,{parentAId:25,parentBId:39,parentAGender:'male',parentBGender:'female'}).egg.name,'Igglybuff');
  assert.deepEqual(couple(undefined,undefined,undefined,{parentAId:29}).eggs.map(e=>e.id),[29,32]);
});
test('herança sem bônus mistura 50/50 os IVs de cada progenitor',()=>{
 const [ordinary]=couple().stats;near(ordinary.sameChance,.4);near(ordinary.higherChance,.2);near(ordinary.lowerChance,.4);
 near(couple(ivs(0),ivs(0)).stats[0].sameChance,.8);
 near(couple(ivs(31),ivs(31)).stats[0].perfectChance,.6);
 const [mixed]=couple(ivs(0),ivs(31)).stats;near(mixed.perfectChance,.3);near(mixed.sameChance,.4);
 const [swapped]=couple(ivs(31),ivs(0)).stats;near(swapped.perfectChance,.3);
 assert.deepEqual(mixed.outcomes.map(x=>x.iv),swapped.outcomes.map(x=>x.iv));
 mixed.outcomes.forEach((o,i)=>near(o.probability,swapped.outcomes[i].probability));
});
test('hipótese histórica de prioridade: qualidade III e linhagem usam talentos, não nível antigo',()=>{
 const input={hp:30,atk:28,def:26,spa:24,spd:22,spe:20};
 const result=couple(input,input,'quality3');assert.equal(result.conditionalRank,true);assert.equal(result.plan.perfect,3);assert.equal(result.plan.above,2);
 for(const s of result.stats.slice(0,3))near(s.perfectChance,1);
 assert.equal(result.stats[3].outcomes[0].iv,25);assert.equal(result.stats[4].outcomes[0].iv,25);
 const lineage=couple(input,input,'lineage');assert.equal(lineage.plan.perfect,4);
 for(const s of lineage.stats.slice(0,4))near(s.perfectChance,1);
 for(const s of lineage.stats.slice(4))assert.ok(s.outcomes.every(x=>x.iv>=25));
});
test('mistura com rank condicional enumera 64 combinações e contabiliza empates',()=>{
 const result=couple(ivs(20),ivs(20),'quality3');
 for(const stat of result.stats){near(stat.perfectChance,.5);near(stat.outcomes.reduce((sum,x)=>sum+x.probability,0),1);}
 const a={hp:31,atk:28,def:25,spa:22,spd:19,spe:16},b={hp:0,atk:3,def:6,spa:9,spd:12,spe:15};
 const x=couple(a,b,'quality2'),y=couple(b,a,'quality2');
 for(let i=0;i<6;i++){near(x.stats[i].outcomes.reduce((sum,o)=>sum+o.probability,0),1);near(x.stats[i].perfectChance,y.stats[i].perfectChance);}
});
