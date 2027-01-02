import test from 'node:test';
import assert from 'node:assert/strict';
import catalogue from '../src/data/pba-game-catalogues.json' with { type: 'json' };
import {
  estimatePueDamage,
  estimatePueHitChance,
  estimatePueMoveResources,
  estimatePueMoveTiming,
  pueBattle,
  pueBattleMoves,
  pueStats,
} from '../src/pueBattle.js';

const findMove = (id) => catalogue.moves.find((move) => move.id === id);
const side = (id, overrides) => ({ species: pueBattle.species[id], level: 50, ...overrides });
const calc = (attacker, defender, moveId, options) =>
  estimatePueDamage({ attacker, defender, move: findMove(moveId), ...options });
const range = ({ min, max }) => [min, max];
const resources = (moveId, attacker = side(6), defender = side(9)) =>
  estimatePueMoveResources({ attacker, defender, move: findMove(moveId) });

test('calculates the PUE PP and stamina costs, including move overrides and status moves', () => {
  const flamethrower = resources('flamethrower');
  assert.equal(flamethrower.maxPp, 125);
  assert.deepEqual([flamethrower.pp, flamethrower.stamina], [5, 14]);
  const cost = (id) => {
    const { pp, stamina } = resources(id);
    return [pp, stamina];
  };
  assert.deepEqual(cost('tackle'), [2, 10]);
  assert.deepEqual(cost('dragon_breath'), [2.5, 13]);
  assert.deepEqual(cost('hyper_beam'), [8.5, 100]);
  assert.deepEqual(cost('protect'), [5, 17]);
  assert.deepEqual(cost('fury_swipes'), [3, 14]);
  assert.deepEqual(
    pueBattleMoves(pueBattle.species[789], 50, { includeStatus: true }).map(({ id }) => id),
    ['splash', 'teleport'],
  );
});

test('deducts from shared PP, caps stamina regeneration and keeps Pressure separate from stamina', () => {
  const exhausted = resources(
    'flamethrower',
    side(6, { currentPp: 60, currentStamina: 10, ppUps: 3, status: 'paralysis' }),
    side(150, { ability: 'pressure' }),
  );
  assert.equal(exhausted.maxPp, 200);
  assert.equal(exhausted.pp, 7.5);
  assert.equal(exhausted.stamina, 14);
  assert.equal(exhausted.ppAfter, 52.5);
  assert.equal(exhausted.exhausted, true);
  assert.equal(exhausted.staminaAfter, 0);
  assert.equal(exhausted.regenPerSecond, 4.2);
  assert.equal(exhausted.recoverySeconds, 12.5);
  const noPp = resources('flamethrower', side(6, { currentPp: 4, currentStamina: 8 }));
  assert.equal(noPp.canPay, false);
  assert.equal(noPp.ppAfter, 4);
  assert.equal(noPp.staminaAfter, 4);
  const empty = resources('flamethrower', side(6, { currentPp: 5 }));
  assert.equal(empty.canPay, true);
  assert.equal(empty.ppAfter, 0);
  assert.equal(empty.regenPerSecond, 0);
  assert.equal(
    resources('flamethrower', side(6, { currentPp: 50, currentStamina: 14 })).exhausted,
    false,
  );
});
const timing = (moveId, attacker = side(6), defender = side(6), options) =>
  estimatePueMoveTiming({ attacker, defender, move: findMove(moveId), ...options });
const roundSeconds = (n) => Math.round(n * 1000) / 1000;

test('relative Speed accelerates standard preparation without changing the cooldown', () => {
  const equal = timing('flamethrower');
  const fast = timing('flamethrower', side(6, { stages: { spe: 2 } }));
  const slower = timing('flamethrower', side(6), side(6, { stages: { spe: 2 } }));
  assert.equal(equal.prepare, 0.3);
  assert.equal(fast.speedBonus, 0.15);
  assert.equal(roundSeconds(fast.prepare), 0.261);
  assert.equal(roundSeconds(slower.prepare), 0.353);
  assert.equal(slower.speedBonus, -0.15);
  assert.equal(fast.cooldown, equal.cooldown);
  assert.equal(equal.cooldown, 4);
  assert.equal(equal.globalCooldown, 0.5);
  const tailwind = timing('flamethrower', side(6, { tailwind: true }));
  const sun = timing('flamethrower', side(6, { ability: 'chlorophyll' }), side(6), { sun: true });
  const rain = timing('flamethrower', side(6, { ability: 'swift_swim' }), side(6), { rain: true });
  assert.equal(tailwind.attackerSpeed, 180);
  assert.equal(sun.prepare, tailwind.prepare);
  assert.equal(rain.prepare, tailwind.prepare);
});

test('uses acc_base for launch timing, with move-specific area warnings and exceptions', () => {
  const fire = timing('fire_blast');
  const strained = timing('fire_blast', side(6, { accuracyStage: -1 }));
  assert.equal(roundSeconds(fire.prepare), 0.569);
  assert.equal(roundSeconds(strained.prepare), 0.717);
  assert.equal(strained.cooldown, fire.cooldown);
  assert.equal(fire.cooldown, 3.5);
  const fast = side(6, { stages: { spe: 2 } });
  assert.equal(timing('thunder', fast).prepare, 0);
  assert.deepEqual(timing('thunder', fast).areaWarning.map(roundSeconds), [0.665]);
  assert.deepEqual(timing('magnitude').areaWarning, [0.2, 0.4]);
  assert.deepEqual(timing('fissure', side(6, { accuracyStage: -6 })).areaWarning, [0.4]);
  assert.equal(timing('petal_dance').areaWarning, undefined);
});

test('paralysis and Quick Claw affect cooldowns, and special moves keep their separate locks', () => {
  const claw = timing('flamethrower', side(6, { item: 'quick_claw' }));
  const paralysis = timing('flamethrower', side(6, { status: 'paralysis' }));
  assert.equal(claw.cooldown, 3.2);
  assert.equal(claw.globalCooldown, 0.4);
  assert.equal(claw.prepare, 0.3);
  assert.equal(paralysis.prepare, 0.5);
  assert.equal(paralysis.cooldown, 5);
  assert.equal(paralysis.globalCooldown, 0.625);
  assert.equal(timing('flamethrower', side(6, { ability: 'truant' })).cooldown, 7);
  assert.equal(timing('hyper_beam').postMoveLock, 1.2);
  assert.equal(timing('hyper_beam').cooldown, 7);
  assert.equal(timing('facade', side(6, { status: 'burn' })).prepare, 0.6);
  assert.equal(timing('frustration', side(6, { friendship: 30 })).prepare, 0.52);
  assert.equal(timing('solar_beam', side(6), side(6), { rain: true }).rainBlocked, true);
});
const hitPercent = (moveId, attacker = {}, defender = {}, options) => {
  const { chance } = estimatePueHitChance({
    attacker,
    defender,
    move: findMove(moveId),
    ...options,
  });
  return Math.round(chance * 10000) / 100;
};

test('uses current move accuracy, separate accuracy and evasion stages, smoke and Compound Eyes', () => {
  assert.equal(hitPercent('fire_blast'), 93);
  assert.equal(hitPercent('fire_blast', { accuracyStage: -1 }, { evasionStage: 1 }), 52.31);
  assert.equal(
    hitPercent('fire_blast', { accuracyStage: -1, smoke: true }, { evasionStage: 1 }),
    34.88,
  );
  assert.equal(hitPercent('fire_blast', { accuracyStage: -6, smoke: true }), 31);
  assert.equal(hitPercent('fire_blast', { ability: 'compound_eyes' }), 100);
  assert.equal(hitPercent('fire_blast', { ability: 'compound_eyes' }, { evasionStage: 1 }), 90.68);
  assert.equal(hitPercent('smog', { ability: 'compound_eyes', aim: 'manual' }), 85);
});

test('applies the release roll only where the targeted move uses it', () => {
  assert.equal(hitPercent('flamethrower', { accuracyStage: -3 }, { evasionStage: 3 }), 100);
  assert.equal(hitPercent('heat_wave', { accuracyStage: -3 }, { evasionStage: 3 }), 23.75);
  assert.equal(hitPercent('fire_blast', { aim: 'manual' }, { evasionStage: 6 }), 100);
  assert.equal(hitPercent('fissure', { aim: 'lock-on' }), 20);
  assert.equal(hitPercent('swift', { accuracyStage: -6 }), 100);
});

test('models the first contact through decoys, Minimize, Sand Veil and Foresight', () => {
  const defender = { decoys: 3, minimized: true, ability: 'sand_veil', evasionStage: 2 };
  const weather = { sandstorm: true };
  assert.equal(hitPercent('fire_blast', {}, defender, weather), 7.81);
  assert.equal(hitPercent('fire_blast', { aim: 'manual' }, defender, weather), 56);
  assert.equal(hitPercent('fire_blast', { aim: 'lock-on' }, defender, weather), 25);
  assert.equal(hitPercent('fire_blast', {}, { ...defender, foresight: true }, weather), 93);
  assert.equal(hitPercent('swift', {}, { ...defender, minimized: false }, weather), 100);
  assert.equal(hitPercent('swift', {}, defender, weather), 70);
  assert.equal(hitPercent('vital_throw', {}, defender, weather), 25);
});

test('uses the PUE stats, dex forms and moves rather than the national game data', () => {
  assert.equal(pueBattle.version, '1.0.14');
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

test('PUE 1.0 models fixed Sonic Boom, Freeze-Dry and new effectiveness abilities', () => {
  assert.deepEqual(range(calc(side(81), side(9), 'sonic_boom')), [13, 13]); // fixo 20 x0,65 (1.0.4)
  assert.equal(calc(side(131), side(130), 'freeze_dry').effectiveness, 4);
  assert.equal(calc(side(718), side(6), 'thousand_arrows').effectiveness, 1);
  assert.equal(calc(side(6), side(94, { ability: 'levitate' }), 'earthquake').max, 0);
  assert.ok(
    calc(side(6, { ability: 'mold_breaker' }), side(94, { ability: 'levitate' }), 'earthquake')
      .max > 0,
  );
  const regular = calc(side(6), side(9), 'flamethrower');
  assert.ok(calc(side(6, { ability: 'tinted_lens' }), side(9), 'flamethrower').max > regular.max);
  assert.ok(calc(side(6), side(9, { ability: 'multiscale' }), 'flamethrower').max < regular.max);
});

test('PUE 1.0 Thunder skips the accuracy roll under rain, with Cloud Nine and decoys respected', () => {
  assert.ok(hitPercent('thunder') < 100);
  assert.equal(hitPercent('thunder', {}, {}, { rain: true }), 100);
  assert.equal(
    hitPercent('thunder', {}, { ability: 'cloud_nine' }, { rain: true }),
    hitPercent('thunder'),
  );
  assert.equal(hitPercent('fire_blast', {}, { ability: 'no_guard', minimized: true }), 100);
  assert.equal(hitPercent('fire_blast', { ability: 'no_guard' }, { decoys: 1 }), 50);
});

test('truncates at the end of the PUE damage roll and uses the defender’s own level', () => {
  const result = calc(side(6), side(9), 'flamethrower');
  assert.deepEqual(range(result), [22, 26]); // com a regra de duração da 1.0.4
  assert.equal(result.hp, 154);
  assert.equal(result.effectiveness, 0.5);
  assert.equal(result.stab, 1.5);
  assert.deepEqual(range(calc(side(6), side(9, { level: 25 }), 'flamethrower')), [41, 49]);
  assert.deepEqual(range(calc(side(6), side(9), 'flamethrower', { sun: true })), [33, 39]);
});

test('critical hits ignore adverse stages and screens while retaining burn', () => {
  const attacker = side(6, { stages: { spa: -2 } });
  const defender = side(9, { stages: { spd: 2 }, lightScreen: true });
  assert.deepEqual(range(calc(attacker, defender, 'flamethrower')), [2, 3]); // com a regra de duração da 1.0.4
  assert.deepEqual(range(calc(attacker, defender, 'flamethrower', { crit: true })), [33, 39]);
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
    [26, 26], // fixo 40 x0,65 (1.0.4)
  );
  assert.deepEqual(range(calc(side(6), side(94), 'seismic_toss')), [0, 0]);
  assert.deepEqual(range(calc(side(6, { level: 51 }), side(9), 'seismic_toss')), [33, 33]); // fixo = nível, x0,65 (1.0.4)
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

test('level-normalized bilateral movement curve and Cloud Nine cancel weather speed effects', () => {
  const noWeather = timing('flamethrower', side(3, { ability: 'chlorophyll' }), side(6, { ability: 'cloud_nine' }));
  const cloudNine = timing('flamethrower', side(3, { ability: 'chlorophyll' }), side(6, { ability: 'cloud_nine' }), {sun: true});
  assert.deepEqual(cloudNine, noWeather);
});
