import test from 'node:test';
import assert from 'node:assert/strict';
import dex from '../src/data/pue-pokedex.json' with { type: 'json' };
import battle from '../src/data/pue-battle.json' with { type: 'json' };
import methods from '../src/data/pue-move-methods-140c.json' with { type: 'json' };
import { gameMoveForms, gameMoveRecord, moveMethodRows } from '../src/pueMoveMethods.js';
import { pueLearnableMoves } from '../src/pueLearnsets.js';
const changes = [[61,'kings_rock',186],[79,'kings_rock',199],[349,'prism_scale',350],[366,'deep_sea_tooth',367],[366,'deep_sea_scale',368],[525,'linking_cord',526],[533,'linking_cord',534],[588,'linking_cord',589],[684,'whipped_dream',685],[708,'linking_cord',709],[710,'linking_cord',711]];
test('all eleven added evo item methods agree in both datasets and preserve prior paths',()=>{
 for(const [id,item,target] of changes)for(const ds of [dex,battle])assert.ok(ds.species[id].evolution.some(x=>x.method==='item'&&x.item===item&&x.id===target));
 assert.ok(dex.species[61].evolution.some(x=>x.method==='trade'&&x.id===186));
 assert.ok(dex.species[211].evolution.some(x=>x.id===904));
});
test('source-backed compatibility integrated for level + extra; source_todo never confirmed via TM',()=>{
 assert.equal(Object.keys(methods.species).length,968);
 assert.ok(moveMethodRows(gameMoveRecord(19)).some(x=>x.id==='body_slam'&&x.evidence.tm.length));
 assert.ok(!pueLearnableMoves(19).some(x=>x.key==='bodyslam'), 'informative overlay must not feed the recommendation pool');
 let count=0;
 for(const e of Object.values(methods.species))for(const m of Object.values(e))if(m.tmUnconfirmed){count++;assert.equal(m.tm,undefined)}
 assert.equal(count,21);
 const ditto=pueLearnableMoves(132);assert.deepEqual(ditto.map(x=>x.key),['transform']);
});
test('exact four gameplay forms select records; historical extra remains unconfirmed',()=>{
 assert.deepEqual([745,902,916].flatMap(id=>gameMoveForms(id).map(x=>x.name)),['Lycanroc Midnight','Lycanroc Dusk','Basculegion Female','Oinkologne Female']);
 const mid=gameMoveRecord(745,'Lycanroc Midnight');const dusk=gameMoveRecord(745,'Lycanroc Dusk');
 assert.ok(moveMethodRows(mid).some(x=>x.id==='counter'&&x.evidence.evolution));
 assert.ok(moveMethodRows(dusk).some(x=>x.id==='crush_claw'&&x.evidence.evolution));
 assert.equal(moveMethodRows(mid).find(x=>x.id==='sucker_punch').confirmed,false);
 assert.equal(moveMethodRows(dusk).find(x=>x.id==='sunny_day').confirmed,false);
 assert.equal(gameMoveRecord(745,'unknown'),null);
});
