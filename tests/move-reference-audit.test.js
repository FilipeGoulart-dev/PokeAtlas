import test from 'node:test';
import assert from 'node:assert/strict';
import catalogue from '../src/data/pba-game-catalogues.json' with {type:'json'};
import battle from '../src/data/pue-battle.json' with {type:'json'};
import translations from '../src/data/pue-move-descriptions-ptbr.json' with {type:'json'};
import { estimatePueMoveReference, relativeSpeedCurve } from '../src/pueBattle.js';
import { pueLearnersOf, moveMethodRows } from '../src/pueMoveMethods.js';
test('all 608 reference estimates are finite and distinguish base precision', () => {
  assert.equal(catalogue.moves.length, 608);
  for(const move of catalogue.moves) {
    const est = estimatePueMoveReference(move);
    assert(Number.isFinite(est.pp), move.id);
    assert(Number.isFinite(est.stamina), move.id);
    assert(Number.isFinite(est.estimatedCooldown), move.id);
    assert.equal(est.precisionBase, move.acc_base ?? move.accuracy);
    assert(est.estimatedCooldown >= (move.min_cd ?? 0));
  }
});
test('speed curve matches confirmed bilateral, saturated and level-normalized rules', () => {
  assert.equal(relativeSpeedCurve(100, 50, 200, 50), -1);
  assert.equal(relativeSpeedCurve(200, 50, 100, 50), 1);
  assert.equal(relativeSpeedCurve(23, 20, 83, 80), 0);
  const x = Math.log2(1.5);
  assert(Math.abs(relativeSpeedCurve(150, 50, 100, 50) - x*(1.5-0.5*x*x)) < 1e-12);
});
test('reverse reference includes all independently proven move-method pairs, including forms', () => {
  const index = new Map(catalogue.moves.map(m => [m.id,pueLearnersOf(m.id)]));
  let added = 0;
  for (const [id,base] of Object.entries(battle.species)) {
    for (const record of [base,...(battle.forms[id]??[])]) {
      for (const row of moveMethodRows(record).filter(r=>r.confirmed)) {
        assert(index.get(row.id).some(r=>r.id===Number(id)&&r.formName===(record===base?null:record.name)), record.name+' '+row.id);
        if (record===base && !record.extraMoves.includes(row.id) && !record.learnset.some(([,m])=>m===row.id)) added++;
      }
    }
  }
  assert.equal(added,3694);
  assert(pueLearnersOf('crush_claw').some(r=>r.formName==='Lycanroc Dusk'));
});
test('corrected real-time move descriptions use seconds rather than turns', () => {
  for(const id of ['fake_out','future_sight','solar_beam','hyper_beam','double_kick','leech_seed','thrash','stockpile','sky_attack']) assert(!translations[id].includes('turno'));
  assert.match(translations.curse,/15 segundos/);
  assert.match(translations.first_impression,/cinco segundos/);
});
