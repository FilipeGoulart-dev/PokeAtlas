import test from 'node:test';
import assert from 'node:assert/strict';
import catalogue from '../src/data/pba-game-catalogues.json' with { type: 'json' };
import { estimatePueDamage, pueBattle, pueBattleMoves, pueStats } from '../src/pueBattle.js';

const findMove = (id) => catalogue.moves.find((move) => move.id === id);
const side = (id, overrides) => ({ species: pueBattle.species[id], level: 50, ...overrides });
const calc = (attacker, defender, moveId, options) =>
  estimatePueDamage({ attacker, defender, move: findMove(moveId), ...options });
const range = ({ min, max }) => [min, max];

test('uses the PUE stats, dex forms and moves rather than the national game data', () => {
  assert.equal(pueBattle.version, '0.2.0h');
  assert.deepEqual(
    pueBattle.forms[745].map(({ name }) => name),
    ['Lycanroc Midnight', 'Lycanroc Dusk'],
  );
  assert.deepEqual(pueStats(pueBattle.species[6]), {
    hp: 153,
    atk: 104,
    def: 98,
    spa: 129,
    spd: 105,
    spe: 120,
  });
  assert.equal(
    pueStats(pueBattle.species[6], { level: 50, evs: { spa: 252 }, nature: 'modest' }).spa,
    177,
  );
  assert.equal(pueStats(pueBattle.species[292]).hp, 1);
  assert.equal(pueBattle.species[1025], undefined);
  assert.ok(pueBattleMoves(pueBattle.species[6], 50).some(({ id }) => id === 'seismic_toss'));
  assert.ok(
    !pueBattleMoves(pueBattle.species[6], 20).some(
      ({ id }) => id === 'blast_burn' && !pueBattle.species[6].extraMoves.includes(id),
    ),
  );
  assert.ok(pueBattleMoves(pueBattle.species[6], 62).some(({ id }) => id === 'flare_blitz'));
  assert.deepEqual(pueBattleMoves(pueBattle.species[789], 50), []);
});

test('truncates at the end of the PUE damage roll and uses the defender’s own level', () => {
  const result = calc(side(6), side(9), 'flamethrower');
  assert.deepEqual(range(result), [27, 32]);
  assert.equal(result.hp, 154);
  assert.equal(result.effectiveness, 0.5);
  assert.equal(result.stab, 1.5);
  assert.deepEqual(range(calc(side(6), side(9, { level: 25 }), 'flamethrower')), [51, 60]);
  assert.deepEqual(range(calc(side(6), side(9), 'flamethrower', { sun: true })), [40, 48]);
});

test('critical hits ignore adverse stages and screens while retaining burn', () => {
  const attacker = side(6, { stages: { spa: -2 } });
  const defender = side(9, { stages: { spd: 2 }, lightScreen: true });
  assert.deepEqual(range(calc(attacker, defender, 'flamethrower')), [3, 4]);
  assert.deepEqual(range(calc(attacker, defender, 'flamethrower', { crit: true })), [40, 48]);
  assert.equal(
    calc(attacker, side(9, { ability: 'shell_armor' }), 'flamethrower', { crit: true }).crit,
    false,
  );
  const burned = calc(side(6, { status: 'burn' }), side(9), 'slash', { crit: true });
  assert.equal(burned.attack, 52);
});

test('fixed damage bypasses STAB and screens, and immunities still block it', () => {
  assert.deepEqual(
    range(calc(side(6), side(9, { lightScreen: true }), 'dragon_rage', { crit: true })),
    [40, 40],
  );
  assert.deepEqual(range(calc(side(6), side(94), 'seismic_toss')), [0, 0]);
  assert.deepEqual(range(calc(side(6, { level: 51 }), side(9), 'seismic_toss')), [51, 51]);
  assert.deepEqual(range(calc(side(20), side(9), 'super_fang')), [77, 77]);
  assert.deepEqual(range(calc(side(20, { hpPercent: 50 }), side(9), 'endeavor')), [89, 89]);
});

test('models STAB abilities, low HP, held items and multi-hit power without multiplying the roll', () => {
  assert.equal(
    calc(side(6, { ability: 'blaze', hpPercent: 30, item: 'charcoal' }), side(9), 'flamethrower')
      .power,
    148.5,
  );
  assert.equal(calc(side(6), side(9, { item: 'air_balloon' }), 'earthquake').max, 0);
  assert.equal(calc(side(25), side(9, { ability: 'volt_absorb' }), 'thunderbolt').max, 0);
  const variable = calc(side(6), side(9), 'magnitude');
  assert.equal(variable.power, 10);
  assert.equal(variable.maxPower, 150);
  const multi = calc(side(20), side(9), 'fury_swipes');
  assert.equal(multi.power, 18);
  assert.equal(multi.perHit, true);
  assert.deepEqual([...new Set(multi.hitCounts)], [2, 3, 4, 5]);
});
