import data from './data/pue-battle.json' with { type: 'json' };
import catalogue from './data/pba-game-catalogues.json' with { type: 'json' };

export const pueBattle = data;
export const pueStatKeys = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
const movesById = new Map(catalogue.moves.map((move) => [move.id, move]));
const statNatures = {
  hardy: [],
  lonely: ['atk', 'def'],
  brave: ['atk', 'spe'],
  adamant: ['atk', 'spa'],
  naughty: ['atk', 'spd'],
  bold: ['def', 'atk'],
  docile: [],
  relaxed: ['def', 'spe'],
  impish: ['def', 'spa'],
  lax: ['def', 'spd'],
  timid: ['spe', 'atk'],
  hasty: ['spe', 'def'],
  serious: [],
  jolly: ['spe', 'spa'],
  naive: ['spe', 'spd'],
  modest: ['spa', 'atk'],
  mild: ['spa', 'def'],
  quiet: ['spa', 'spe'],
  bashful: [],
  rash: ['spa', 'spd'],
  calm: ['spd', 'atk'],
  gentle: ['spd', 'def'],
  sassy: ['spd', 'spe'],
  careful: ['spd', 'spa'],
  quirky: [],
};
export const pueNatures = Object.keys(statNatures);
const boostTypes = {
  silver_powder: 'bug',
  poison_barb: 'poison',
  sharp_beak: 'flying',
  soft_sand: 'ground',
  twisted_spoon: 'psychic',
  hard_stone: 'rock',
  magnet: 'electric',
  spell_tag: 'ghost',
  never_melt_ice: 'ice',
  dragon_fang: 'dragon',
  miracle_seed: 'grass',
  charcoal: 'fire',
  mystic_water: 'water',
  black_glasses: 'dark',
};
export const pueHeldItems = catalogue.items.filter(
  ({ id }) =>
    Object.hasOwn(boostTypes, id) ||
    ['air_balloon', 'thick_club', 'metal_powder', 'quick_claw'].includes(id),
);
const pinchTypes = { overgrow: 'grass', blaze: 'fire', torrent: 'water', swarm: 'bug' };
const absorbTypes = {
  water_absorb: 'water',
  volt_absorb: 'electric',
  flash_fire: 'fire',
  lightning_rod: 'electric',
  levitate: 'ground',
  earth_eater: 'ground',
};
const persistentStatus = ['burn', 'poison', 'paralysis', 'sleep', 'freeze'];
const hiddenPowerTypes = [
  'fighting',
  'flying',
  'poison',
  'ground',
  'rock',
  'bug',
  'ghost',
  'steel',
  'fire',
  'water',
  'grass',
  'electric',
  'psychic',
  'ice',
  'dragon',
  'dark',
];
const hiddenPowerOrder = ['hp', 'atk', 'def', 'spe', 'spa', 'spd'];
const critChances = [1 / 24, 1 / 8, 0.5, 1];
const hitFloor = (amount) => Math.max(1, Math.trunc(amount));
const stageMultiplier = (stage) => (stage >= 0 ? (2 + stage) / 2 : 2 / (2 - stage));
const accuracyMultiplier = (stage) => (stage >= 0 ? (3 + stage) / 3 : 3 / (3 - stage));
const accuracyFactor = (side) =>
  accuracyMultiplier(Math.max(-6, Math.min(6, (side.accuracyStage ?? 0) - (side.smoke ? 2 : 0))));
const missableKinds = new Set([
  'dash',
  'arc',
  'multi_arc',
  'whip',
  'projectile',
  'aoe_target',
  'zone',
  'orbs',
]);
const missableStreams = new Set(['heat_wave', 'dragon_breath', 'twister']);
const soundMoves = new Set([
  'snore',
  'uproar',
  'hyper_voice',
  'bug_buzz',
  'snarl',
  'round',
  'echoed_voice',
  'disarming_voice',
  'alluring_voice',
  'relic_song',
  'sparkling_aria',
  'clanging_scales',
  'clangorous_soul',
  'overdrive',
  'torch_song',
]);
const hasCloudNine = (attacker, defender) =>
  attacker.ability === 'cloud_nine' || defender.ability === 'cloud_nine';

// Moves._execute and Moves.hit in a one-on-one battle. Geometry and active dodges
// are resolved in real time, so this measures the rolls up to the first contact.
export function estimatePueHitChance({
  attacker,
  defender,
  move,
  sandstorm = false,
  rain = false,
}) {
  const manualAim = attacker.aim === 'manual';
  const locked = attacker.aim === 'lock-on' && !move.skill_shot;
  const identified = defender.foresight;
  const missable = !move.counter && missableKinds.has(move.kind);
  const arenaCloud = move.kind === 'aoe_self' && move.arena;
  const noGuard = attacker.ability === 'no_guard' || defender.ability === 'no_guard';
  const skipsTargetRoll =
    noGuard || (move.id === 'thunder' && rain && !hasCloudNine(attacker, defender));
  const evasionStage = identified ? 0 : (defender.evasionStage ?? 0);
  const levelDiff = (attacker.level ?? 50) - (defender.level ?? 50);
  if (move.ohko && levelDiff < 0) return { chance: 0, tooLowLevel: true };
  const baseAccuracy =
    move.ohko && !manualAim ? Math.min(100, 30 + levelDiff) : (move.accuracy ?? 0);
  const usesAccuracy =
    baseAccuracy > 0 &&
    (arenaCloud ||
      (!skipsTargetRoll &&
        !manualAim &&
        !locked &&
        !move.spore_bomb &&
        (missable || missableStreams.has(move.id))));
  // Smog rolls per target in _arena_cloud, without the Compound Eyes multiplier.
  const ability = !arenaCloud && attacker.ability === 'compound_eyes' ? 1.3 : 1;
  const cast = usesAccuracy
    ? Math.min(
        1,
        (baseAccuracy * ability * accuracyFactor(attacker)) /
          accuracyMultiplier(evasionStage) /
          100,
      )
    : 1;
  const decoys = !manualAim && !identified && missable ? (defender.decoys ?? 0) : 0;
  const bypassEvasion =
    noGuard || locked || identified || ['vital_throw', 'future_sight'].includes(move.id);
  const minimize = !bypassEvasion && defender.minimized ? 0.3 : 0;
  const sandVeil =
    !bypassEvasion && sandstorm && !hasCloudNine(attacker, defender) && defender.ability === 'sand_veil' && baseAccuracy > 0 ? 0.2 : 0;

  return {
    chance: (cast / (decoys + 1)) * (1 - minimize) * (1 - sandVeil),
    baseAccuracy,
    usesAccuracy,
    manualAim,
    decoys,
    minimize,
    sandVeil,
  };
}

export function pueBattleMoves(species, level, { includeStatus = false } = {}) {
  const levelMoves = species.learnset.filter(([at]) => at <= level).map(([, id]) => id);
  const available = levelMoves.length ? levelMoves : species.defaults;
  return [...new Set([...available, ...species.extraMoves])]
    .map((id) => movesById.get(id))
    .filter((move) =>
      move.category === 'status'
        ? includeStatus
        : move.power > 0 && ['physical', 'special'].includes(move.category),
    )
    .sort((a, b) => a.name.localeCompare(b.name));
}

// StatCalc.stat and Mon's special-case HP for Shedinja.
export function pueStats(species, { level = 50, ivs = {}, evs = {}, nature = 'hardy' } = {}) {
  const [up, down] = statNatures[nature] ?? [];
  return Object.fromEntries(
    pueStatKeys.map((key) => {
      const core = Math.trunc(
        ((2 * species.base[key] + (ivs[key] ?? 31) + Math.trunc((evs[key] ?? 0) / 4)) * level) /
          100,
      );
      const value =
        key === 'hp'
          ? species.name === 'Shedinja'
            ? 1
            : core + level + 10
          : Math.trunc((core + 5) * (key === up ? 1.1 : key === down ? 0.9 : 1));
      return [key, value];
    }),
  );
}

export function pueEffectiveness(type, defendingTypes) {
  return defendingTypes.reduce((mult, defend) => mult * (data.chart[type]?.[defend] ?? 1), 1);
}

// Dex.move_for and Moves.resolve_dynamic run before the cooldown is recorded.
function resolveMoveForUse(move, user) {
  let { type, category, power, kind, range } = move;
  let windup = move.species_windup?.[user.species.name] ?? move.windup;
  const { dynamic } = move;
  if (
    ['bind', 'wrap'].includes(move.id) &&
    !['Onix', 'Ekans', 'Arbok', 'Dratini', 'Dragonair'].includes(user.species.name)
  ) {
    kind = 'whip';
    range = 6;
  }
  if (dynamic === 'hidden_power') {
    const bits = (bit) =>
      hiddenPowerOrder.reduce(
        (sum, key, index) => sum + ((((user.ivs?.[key] ?? 31) >> bit) & 1) << index),
        0,
      );
    type = hiddenPowerTypes[Math.trunc((15 * bits(0)) / 63)];
    power = 30 + Math.trunc((40 * bits(1)) / 63);
    category = 'special';
  }
  if (dynamic === 'user_type') type = user.species.types[0];
  if (dynamic === 'facade') {
    const boosted = ['burn', 'poison', 'paralysis'].includes(user.status);
    power = boosted ? 140 : 70;
    windup = boosted ? 0.6 : 0.1;
  }
  if (dynamic === 'return' || dynamic === 'frustration') {
    const friend = user.friendship ?? 70;
    power = hitFloor((10 * (dynamic === 'return' ? friend : 255 - friend)) / 25);
    if (dynamic === 'frustration') {
      windup = friend <= 30 ? 0.52 : friend <= 200 ? 0.26 : 0.1;
    }
  }
  return { ...move, type, category, power, kind, range, windup };
}

function resolveMove(move, user, target) {
  const resolved = resolveMoveForUse(move, user);
  let { power } = resolved;
  const { id } = resolved;
  if (move.hp_power) {
    const side = move.hp_power === 'target' ? target : user;
    power = hitFloor((power * side.hp) / side.stats.hp);
  }
  if (move.rage_fist) power = Math.min(200, power + 15 * (user.hitsTaken ?? 0));
  if (id === 'fury_cutter') power *= 2 ** (user.furyStreak ?? 0);
  if (id === 'revenge' && user.revenge) power *= 2;
  if (move.sucker_punch && !target.attacking) power = Math.floor(power * 0.55);
  if (move.spit_up) power *= user.stockpile ?? 0;
  if (id === 'flail' || id === 'reversal') {
    const fraction = hitFloor((user.hp * 48) / user.stats.hp);
    power = [
      [1, 200],
      [4, 150],
      [9, 100],
      [16, 80],
      [32, 40],
      [48, 20],
    ].find(([limit]) => fraction <= limit)[1];
  }
  return { ...resolved, power };
}

const prepareByKind = {
  dash: 0.18,
  arc: 0.15,
  multi_arc: 0.15,
  whip: 0.15,
  projectile: 0.15,
  homing: 0.15,
  stream: 0.2,
  self_buff: 0.2,
  debuff_aoe: 0.2,
  clones: 0.2,
  zone: 0.2,
};
const meleeCooldownKinds = ['dash', 'arc', 'multi_arc', 'whip'];
const formulaCooldownKinds = [...meleeCooldownKinds, 'stream', 'aoe_self', 'aoe_target', 'zone'];
const snapHalfSecond = (seconds) => Math.round(seconds * 2) / 2;
const usesMoveCostFormula = ({ kind, power }) =>
  ['dash', 'arc', 'multi_arc'].includes(kind) || (power > 0 && formulaCooldownKinds.includes(kind));
const recoveryFactor = (side) => (side.status === 'paralysis' ? 0.8 : 1);
const fatigueAnchors = [
  [5, 20],
  [10, 17],
  [40, 10],
];

// Dex._pp_cost_base rounds before applying the shared PP_COST_MULT.
function baseMovePpCost(move) {
  let cost = move.pp_cost;
  if (cost === undefined) {
    if (usesMoveCostFormula(move)) {
      const power = Math.max(move.cost_power ?? move.power, 1);
      const speed = move.speed ?? 10;
      const accuracy = Math.max(move.accuracy ?? 100, 1);
      cost = 4 * (power / 35) * (speed / 10) ** 1.5 * (95 / accuracy) ** 0.5;
    } else if (move.uses !== undefined) {
      cost = 100 / Math.max(1, move.uses);
    } else if (move.category === 'status') {
      cost = 3;
    } else {
      cost = Math.min(12, Math.ceil((move.power * Math.max(1, move.count ?? 1)) / 20));
    }
  }
  return Math.max(1, Math.round(cost));
}

function moveFatigue(move) {
  if (move.fatigue !== undefined) return Math.floor(move.fatigue);
  if (move.uses === undefined) return baseMovePpCost(move) * 10;
  const uses = Math.max(1, move.uses);
  if (uses <= fatigueAnchors[0][0]) return fatigueAnchors[0][1];
  for (let i = 1; i < fatigueAnchors.length; i++) {
    const [lowUses, lowCost] = fatigueAnchors[i - 1];
    const [highUses, highCost] = fatigueAnchors[i];
    if (uses <= highUses) {
      const ratio = (Math.log(uses) - Math.log(lowUses)) / (Math.log(highUses) - Math.log(lowUses));
      return Math.floor(lowCost + (highCost - lowCost) * ratio);
    }
  }
  return fatigueAnchors.at(-1)[1];
}

export function puePpCapacity(side) {
  return ((side.species.pp ?? 100) * (5 + (side.ppUps ?? 0))) / 5;
}

export function pueMoveCost(move) {
  return { pp: baseMovePpCost(move) * 0.5, stamina: moveFatigue(move) };
}

// Moves.use spends the two resources up front. Combatant regenerates stamina
// against the shrinking PP pool; spending all PP does not create passive PP recovery.
export function estimatePueMoveResources({ attacker, defender, move }) {
  const mv = resolveMoveForUse(move, attacker);
  const hasPressure = defender.ability === 'pressure';
  const cost = pueMoveCost(mv);
  const pp = cost.pp * (hasPressure ? 1.5 : 1);
  const { stamina } = cost;
  const maxPp = puePpCapacity(attacker);
  const currentPp = Math.max(0, Math.min(maxPp, attacker.currentPp ?? maxPp));
  const currentStamina = Math.max(0, Math.min(currentPp, attacker.currentStamina ?? currentPp));
  const canPay = currentPp >= pp;
  const ppAfter = canPay ? currentPp - pp : currentPp;
  const exhausted = canPay && currentStamina < stamina;
  const staminaAfter = canPay
    ? Math.max(0, Math.min(currentStamina - stamina, ppAfter))
    : currentStamina;
  const regenPerSecond = ppAfter * 0.1 * recoveryFactor(attacker);
  return {
    pp,
    stamina,
    hasPressure,
    maxPp,
    ppAfter,
    staminaAfter,
    canPay,
    exhausted,
    regenPerSecond,
    recoverySeconds: regenPerSecond > 0 ? (ppAfter - staminaAfter) / regenPerSecond : 0,
  };
}

// Dex.cooldown for the simulator's damaging moves, before the launch accuracy adjustment.
function baseMoveCooldown(move) {
  const { id, kind, power, cooldown, windup, accuracy = 100 } = move;
  const min = move.min_cd ?? 0;
  if (['bind', 'wrap', 'clamp'].includes(id)) return Math.max(3, min);
  if (cooldown === undefined && kind === 'stream' && !move.once && power > 0) {
    return Math.max(snapHalfSecond(Math.max(2, 3 + (power - 65) / 22.5)), min);
  }
  if (cooldown === undefined && kind === 'projectile' && power > 0) {
    const projectile =
      2.5 * (Math.max(power, 1) / 40) ** 0.3 * (100 / Math.max(accuracy, 1)) ** 0.2;
    return Math.max(snapHalfSecond(Math.max(projectile, 1.5)), min);
  }
  let seconds;
  if (usesMoveCostFormula(move)) {
    const melee = meleeCooldownKinds.includes(kind);
    const reach = Math.max(move.range ?? move.radius ?? 4, 0.1);
    const weightedPower = Math.max(move.cost_power ?? power, 1);
    const speed = move.speed ?? 10;
    seconds =
      (melee ? 1 : 2.5) *
      (weightedPower / 35) ** 0.5 *
      (speed / 10) ** 1.1 *
      (reach / 4) ** 0.3 *
      (95 / Math.max(accuracy, 1)) ** 0.2;
    seconds = Math.max(seconds, melee ? 0.6 : 1.6);
  } else if (cooldown !== undefined) {
    seconds = Math.max(cooldown, 1.6);
  } else {
    const weight = move.fatigue ?? baseMovePpCost(move) * 5;
    seconds = Math.max(1.6, ((windup ?? 0) + (move.duration ?? 0) + weight / 40) * 2.5);
  }
  if (cooldown === undefined) {
    const tell = (kind === 'dash' ? move.cd_tell : windup) ?? 0.3;
    seconds *= 1.4 * Math.max(0.3 / Math.max(tell, 0.15), 1) ** 0.75;
  }
  return Math.max(snapHalfSecond(seconds), min);
}

// PUE velocidade.gd: ritmo() and curva(), normalized to level on both sides.
export function relativeSpeedCurve(mine, mineLevel, theirs, theirLevel) {
  const a = Math.max(0.001, mine / (Math.max(1, mineLevel) + 3));
  const b = Math.max(0.001, theirs / (Math.max(1, theirLevel) + 3));
  const x = Math.max(-1, Math.min(1, Math.log2(a / b)));
  return x * (1.5 - 0.5 * x * x);
}

// Catalog estimates, not a reproduction of the unavailable Dex implementation.
export function estimatePueMoveReference(move) {
  return {
    ...pueMoveCost(move),
    estimatedCooldown: baseMoveCooldown(move),
    precisionBase: move.acc_base ?? move.accuracy,
    prepEstimate: move.windup ?? prepareByKind[move.kind] ?? 0.15,
  };
}

// Combatant.speed_factor, recovery_factor and begin_move_cooldown.
export function estimatePueMoveTiming({ attacker, defender, move, sun = false, rain = false }) {
  const mv = resolveMoveForUse(move, attacker);
  const effectiveSpeed = (side) => {
    const climateBoost = !hasCloudNine(attacker, defender) &&
      ((sun && side.ability === 'chlorophyll') || (rain && side.ability === 'swift_swim'));
    return (
      pueStats(side.species, side).spe *
      stageMultiplier(side.stages?.spe ?? 0) *
      (climateBoost ? 1.5 : 1) *
      (side.tailwind ? 1.5 : 1)
    );
  };
  const attackerSpeed = effectiveSpeed(attacker);
  const defenderSpeed = effectiveSpeed(defender);
  const speedBonus = 0.15 * relativeSpeedCurve(attackerSpeed, attacker.level ?? 50, defenderSpeed, defender.level ?? 50);
  const paralyzed = attacker.status === 'paralysis';
  const prepareSpeed = (1 + speedBonus) * (paralyzed ? 0.6 : 1);
  const cooldownFactor = (attacker.item === 'quick_claw' ? 0.8 : 1) / recoveryFactor(attacker);
  const precision = mv.acc_base ?? mv.accuracy;
  const scaledPrecision =
    (precision ?? 0) * accuracyFactor(attacker) * (attacker.ability === 'compound_eyes' ? 1.3 : 1);
  const usePrecision =
    precision > 0 &&
    !mv.skill_shot &&
    !['self_buff', 'clones', 'transform', 'aoe_self'].includes(mv.kind);
  const precisionDelay =
    usePrecision && scaledPrecision < 99.9 ? (100 / Math.max(30, scaledPrecision)) ** 0.8 : 1;
  const area = ['aoe_self', 'aoe_target'].includes(mv.kind);
  let areaWarning;
  if (mv.kind === 'aoe_target') areaWarning = [(mv.windup ?? 1) * precisionDelay];
  if (mv.kind === 'aoe_self' && !mv.style_a?.petal_storm) {
    areaWarning = mv.fx === 'quake' ? (mv.magnitude ? [0.2, 0.4] : [0.3]) : [mv.windup ?? 0.4];
  }
  const truantLock = attacker.ability === 'truant' ? 7 : 0;
  return {
    prepare: area
      ? 0
      : ((mv.windup ?? prepareByKind[mv.kind] ?? 0.15) * precisionDelay) / prepareSpeed,
    areaWarning,
    attackerSpeed,
    defenderSpeed,
    speedBonus,
    precisionDelay,
    cooldown: Math.max(baseMoveCooldown(mv) * cooldownFactor, truantLock),
    globalCooldown: 0.5 * cooldownFactor,
    postMoveLock: mv.recharge ?? 0,
    truantLock,
    rainBlocked: rain && mv.no_rain,
  };
}

function combatStat(side, key, crit, attacking) {
  let stage = side.stages?.[key] ?? 0;
  if (crit) stage = attacking ? Math.max(0, stage) : Math.min(0, stage);
  let value = side.stats[key] * stageMultiplier(stage);
  if (key === 'atk') {
    if (side.item === 'thick_club' && ['Cubone', 'Marowak'].includes(side.species.name)) value *= 2;
    if (side.ability === 'guts' && persistentStatus.includes(side.status)) value *= 1.5;
    if (side.status === 'burn' && side.ability !== 'guts') value *= 0.5;
  }
  if (key === 'def' && side.item === 'metal_powder' && side.species.name === 'Ditto') value *= 2;
  return value;
}

// Moves.hit, neutral arena unless specified. The range is for damage rolls that connect.
export function estimatePueDamage({
  attacker,
  defender,
  move,
  sun = false,
  field = '',
  crit = false,
}) {
  const prepare = (side) => {
    const stats = pueStats(side.species, side);
    const hp = Math.max(1, Math.round((stats.hp * (side.hpPercent ?? 100)) / 100));
    return { level: 50, ...side, stats, hp };
  };
  const user = prepare(attacker);
  const target = prepare(defender);
  const mv = resolveMove(move, user, target);
  const { id, type, category } = mv;
  const isPhysical = category === 'physical';
  const moldBreaker = user.ability === 'mold_breaker';
  const defendingTypes = target.species.types.filter(
    (t) =>
      !(target.foresight && ['normal', 'fighting'].includes(type) && t === 'ghost') &&
      !(target.grounded && type === 'ground' && t === 'flying'),
  );
  let effectiveness = pueEffectiveness(type, defendingTypes);
  if (id === 'thousand_arrows' && defendingTypes.includes('flying')) effectiveness = 1;
  if (id === 'flying_press') effectiveness *= pueEffectiveness('flying', defendingTypes);
  if (id === 'freeze_dry' && defendingTypes.includes('water')) {
    effectiveness =
      2 *
      pueEffectiveness(
        type,
        defendingTypes.filter((t) => t !== 'water'),
      );
  }
  const stab = user.species.types.includes(type) ? (user.ability === 'adaptability' ? 2 : 1.5) : 1;
  const { hp } = target;
  const baseResult = { hp, maxHp: target.stats.hp, type, category, effectiveness, stab };
  const format = (min, max, extra = {}) => ({
    ...baseResult,
    min,
    max,
    crit: false,
    critChance: 0,
    minPercent: Math.round((min / hp) * 1000) / 10,
    maxPercent: Math.round((max / hp) * 1000) / 10,
    ...extra,
  });
  const noDamage = (reason) => format(0, 0, { reason });
  if (mv.counter || mv.future_sight || id === 'doom_desire') {
    return {
      ...baseResult,
      unavailable: 'O dano depende de uma reação ou de um acerto posterior.',
    };
  }
  if (id === 'dream_eater' && target.status !== 'sleep')
    return noDamage('O alvo precisa estar dormindo.');
  if (id === 'poltergeist' && !target.item)
    return noDamage('O alvo precisa estar segurando um item.');
  if (mv.asleep_only && user.status !== 'sleep')
    return noDamage('O atacante precisa estar dormindo.');
  if (
    (mv.self_destruct || id === 'mind_blown') &&
    !moldBreaker &&
    (user.ability === 'damp' || target.ability === 'damp')
  )
    return noDamage('Damp impede este golpe.');
  if (id === 'sheer_cold' && defendingTypes.includes('ice'))
    return noDamage('O tipo Gelo bloqueia Sheer Cold.');
  const sturdyBlocks = !moldBreaker && target.ability === 'sturdy';
  if (mv.ohko && (sturdyBlocks || target.level > user.level)) {
    return noDamage(sturdyBlocks ? 'Sturdy bloqueia o golpe.' : 'O alvo está em um nível maior.');
  }
  if (effectiveness === 0) return noDamage('Imunidade de tipo.');
  const arrowsBypass = id === 'thousand_arrows' && target.ability !== 'earth_eater';
  const levitateGrounded = target.grounded && target.ability === 'levitate';
  const balloon = type === 'ground' && target.item === 'air_balloon';
  if (
    !arrowsBypass &&
    (balloon || (!moldBreaker && !levitateGrounded && type === absorbTypes[target.ability]))
  ) {
    return noDamage(
      target.item === 'air_balloon' && type === 'ground'
        ? 'Air Balloon bloqueia o dano.'
        : (data.abilities[target.ability] ?? target.ability) + ' bloqueia o dano.',
    );
  }
  if (!moldBreaker && target.ability === 'soundproof' && soundMoves.has(id)) {
    return noDamage('Soundproof bloqueia o golpe.');
  }
  if (!moldBreaker && id !== 'struggle' && target.ability === 'wonder_guard' && effectiveness < 1.5)
    return noDamage('Wonder Guard bloqueia o golpe.');
  if (mv.power <= 0) return noDamage('O golpe precisa de uma carga de Stockpile.');

  let fixed;
  if (id === 'dragon_rage') fixed = 40;
  if (id === 'sonic_boom') fixed = 20;
  if (['seismic_toss', 'night_shade'].includes(id)) fixed = user.level;
  if (id === 'super_fang' || mv.half_hp) fixed = Math.max(1, Math.trunc(hp / 2));
  if (mv.ohko) fixed = hp;
  if (id === 'endeavor') {
    if (user.hp >= hp) return noDamage('O alvo precisa ter mais HP atual que o atacante.');
    fixed = hp - user.hp;
  }

  const critChance =
    fixed !== undefined ||
    (!moldBreaker && ['shell_armor', 'battle_armor'].includes(target.ability))
      ? 0
      : critChances[Math.max(0, Math.min(3, (mv.crit ?? 0) + (user.critStage ?? 0)))];
  const critical = critChance > 0 && (crit || critChance === 1);
  const attack = combatStat(user, isPhysical ? 'atk' : 'spa', critical, true);
  const defense = combatStat(target, isPhysical ? 'def' : 'spd', critical, false);
  let powerMult = data.fields[field]?.[type] ?? 1;
  if (boostTypes[user.item] === type) powerMult *= 1.1;
  if (pinchTypes[user.ability] === type && user.hp * 3 <= user.stats.hp) powerMult *= 1.5;
  if (user.ability === 'flash_fire' && user.flashFire && type === 'fire') powerMult *= 1.5;
  if (id === 'acrobatics' && !user.item) powerMult *= 2;
  if (id === 'knock_off' && target.item && target.ability !== 'sticky_hold') powerMult *= 1.5;
  const castPower = resolveMoveForUse(move, user).power;
  if (user.ability === 'technician' && castPower > 0 && castPower <= 60) powerMult *= 1.5;
  if (user.ability === 'sheer_force' && castPower > 0 && mv.effect && !mv.effect.self)
    powerMult *= 1.3;
  const powers = mv.magnitude
    ? mv.magnitude.map(([, power]) => power * powerMult)
    : [mv.power * powerMult];
  let damageMult = stab * effectiveness * (critical ? 1.5 : 1);
  if (!moldBreaker && target.ability === 'thick_fat' && ['fire', 'ice'].includes(type))
    damageMult *= 0.5;
  if (!moldBreaker && target.ability === 'multiscale' && target.hp === target.stats.hp)
    damageMult *= 0.5;
  if (user.ability === 'tinted_lens' && effectiveness < 1) damageMult *= 2;
  if (sun && !hasCloudNine(user, target) && type === 'fire') damageMult *= 1.5;
  if (sun && !hasCloudNine(user, target) && type === 'water') damageMult *= 0.5;
  if (user.wet) damageMult *= data.wet.out[type] ?? 1;
  if (target.wet) damageMult *= data.wet.in[type] ?? 1;
  if (target.muddy) damageMult *= data.mud[type] ?? 1;
  if (!critical && !mv.break_screens && (isPhysical ? target.reflect : target.lightScreen))
    damageMult *= 0.5;
  if (mv.vs_minimize && target.minimized) damageMult *= 2;

  const roll = (power, random) =>
    hitFloor(
      ((((2 * user.level) / 5 + 2) * power * attack) / Math.max(1, defense) / 50 + 2) *
        damageMult *
        random,
    );
  const split = !mv.power_per_hit && ((mv.hits ?? 1) > 1 || mv.kind === 'stream');
  const sturdy = sturdyBlocks && hp === target.stats.hp && hp > 1;
  const cap = (damage) => (mv.leave_one || (sturdy && !split) ? Math.min(damage, hp - 1) : damage);
  // Regra de duração do PUE 1.0.4 (arena_advanced/duracao.gd): dano de golpe
  // x0,65, eficácia de tipo suavizada (eficácia^0,678) e firmeza — um golpe
  // tira no máximo 65% do HP máximo, salvo atacante mais de 8 níveis acima.
  // OHKO e Endeavor ficam fora; metade da vida só recebe o teto; golpes de
  // dano fixo (Dragon Rage, Sonic Boom, Seismic Toss, Night Shade) só o x0,65.
  const durationCap =
    user.level - target.level > 8 ? 0 : Math.max(1, Math.ceil(target.stats.hp * 0.65));
  const applyDuration = (damage) => {
    if (damage <= 0 || mv.ohko || id === 'endeavor') return damage;
    let out = damage;
    if (id === 'super_fang' || mv.half_hp) {
      out = damage;
    } else if (['dragon_rage', 'sonic_boom', 'seismic_toss', 'night_shade'].includes(id)) {
      out = Math.max(1, Math.round(damage * 0.65));
    } else if (effectiveness > 0) {
      out = Math.max(1, Math.round(damage * 0.65 * (effectiveness ** 0.678 / effectiveness)));
    }
    return durationCap > 0 ? Math.min(out, durationCap) : out;
  };
  return format(
    cap(applyDuration(fixed ?? roll(Math.min(...powers), 0.85))),
    cap(applyDuration(fixed ?? roll(Math.max(...powers), 1))),
    {
      duration: { factor: 0.65, typeExponent: 0.678, cap: durationCap || null },
      fixed: fixed !== undefined,
      crit: critical,
      critChance,
      split,
      sturdy,
      power: Math.min(...powers),
      maxPower: Math.max(...powers),
      attack,
      defense,
      perHit: mv.power_per_hit || (mv.count ?? 1) > 1,
      hitCounts: mv.power_per_hit ? (mv.hit_counts ?? [mv.hits ?? 1]) : undefined,
    },
  );
}
