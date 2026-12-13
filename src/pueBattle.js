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
    Object.hasOwn(boostTypes, id) || ['air_balloon', 'thick_club', 'metal_powder'].includes(id),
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

// Moves._execute and Moves.hit in a one-on-one battle. Geometry and active dodges
// are resolved in real time, so this measures the rolls up to the first contact.
export function estimatePueHitChance({ attacker, defender, move, sandstorm = false }) {
  const manualAim = attacker.aim === 'manual';
  const locked = attacker.aim === 'lock-on' && !move.skill_shot;
  const identified = defender.foresight;
  const missable = !move.counter && missableKinds.has(move.kind);
  const arenaCloud = move.kind === 'aoe_self' && move.arena;
  const accuracyStage = Math.max(
    -6,
    Math.min(6, (attacker.accuracyStage ?? 0) - (attacker.smoke ? 2 : 0)),
  );
  const evasionStage = identified ? 0 : (defender.evasionStage ?? 0);
  const levelDiff = (attacker.level ?? 50) - (defender.level ?? 50);
  if (move.ohko && levelDiff < 0) return { chance: 0, tooLowLevel: true };
  const baseAccuracy =
    move.ohko && !manualAim ? Math.min(100, 30 + levelDiff) : (move.accuracy ?? 0);
  const usesAccuracy =
    baseAccuracy > 0 &&
    (arenaCloud ||
      (!manualAim && !locked && !move.spore_bomb && (missable || missableStreams.has(move.id))));
  // Smog rolls per target in _arena_cloud, without the Compound Eyes multiplier.
  const ability = !arenaCloud && attacker.ability === 'compound_eyes' ? 1.3 : 1;
  const cast = usesAccuracy
    ? Math.min(
        1,
        (baseAccuracy * ability * accuracyMultiplier(accuracyStage)) /
          accuracyMultiplier(evasionStage) /
          100,
      )
    : 1;
  const decoys = !manualAim && !identified && missable ? (defender.decoys ?? 0) : 0;
  const bypassEvasion = locked || identified || ['vital_throw', 'future_sight'].includes(move.id);
  const minimize = !bypassEvasion && defender.minimized ? 0.3 : 0;
  const sandVeil =
    !bypassEvasion && sandstorm && defender.ability === 'sand_veil' && baseAccuracy > 0 ? 0.2 : 0;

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

export function pueBattleMoves(species, level) {
  const levelMoves = species.learnset.filter(([at]) => at <= level).map(([, id]) => id);
  const available = levelMoves.length ? levelMoves : species.defaults;
  return [...new Set([...available, ...species.extraMoves])]
    .map((id) => movesById.get(id))
    .filter((move) => move.power > 0 && ['physical', 'special'].includes(move.category))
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

function resolveMove(move, user, target) {
  let { type, category, power } = move;
  const { id, dynamic } = move;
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
  if (dynamic === 'facade' && ['burn', 'poison', 'paralysis'].includes(user.status)) power = 140;
  if (dynamic === 'return' || dynamic === 'frustration') {
    const friend = user.friendship ?? 70;
    power = hitFloor((10 * (dynamic === 'return' ? friend : 255 - friend)) / 25);
  }
  if (move.hp_power) {
    const side = move.hp_power === 'target' ? target : user;
    power = hitFloor((power * side.hp) / side.stats.hp);
  }
  if (move.rage_fist) power = Math.min(200, power + 15 * (user.hitsTaken ?? 0));
  if (id === 'fury_cutter') power *= 2 ** (user.furyStreak ?? 0);
  if (id === 'revenge' && user.revenge) power *= 2;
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
  return { ...move, type, category, power };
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
  const defendingTypes =
    target.foresight && ['normal', 'fighting'].includes(type)
      ? target.species.types.filter((t) => t !== 'ghost')
      : target.species.types;
  const effectiveness = pueEffectiveness(type, defendingTypes);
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
  if (mv.ohko && (target.ability === 'sturdy' || target.level > user.level)) {
    return noDamage(
      target.ability === 'sturdy' ? 'Sturdy bloqueia o golpe.' : 'O alvo está em um nível maior.',
    );
  }
  if (effectiveness === 0) return noDamage('Imunidade de tipo.');
  if (
    type === absorbTypes[target.ability] ||
    (type === 'ground' && target.item === 'air_balloon')
  ) {
    return noDamage(
      target.item === 'air_balloon' && type === 'ground'
        ? 'Air Balloon bloqueia o dano.'
        : (data.abilities[target.ability] ?? target.ability) + ' bloqueia o dano.',
    );
  }
  if (target.ability === 'soundproof' && ['snore', 'uproar'].includes(id)) {
    return noDamage('Soundproof bloqueia o golpe.');
  }
  if (target.ability === 'wonder_guard' && effectiveness < 1.5)
    return noDamage('Wonder Guard bloqueia o golpe.');
  if (mv.power <= 0) return noDamage('O golpe precisa de uma carga de Stockpile.');

  let fixed;
  if (id === 'dragon_rage') fixed = 40;
  if (['seismic_toss', 'night_shade'].includes(id)) fixed = user.level;
  if (id === 'super_fang' || mv.half_hp) fixed = Math.max(1, Math.trunc(hp / 2));
  if (mv.ohko) fixed = hp;
  if (id === 'endeavor') {
    if (user.hp >= hp) return noDamage('O alvo precisa ter mais HP atual que o atacante.');
    fixed = hp - user.hp;
  }

  const critChance =
    fixed !== undefined || ['shell_armor', 'battle_armor'].includes(target.ability)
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
  const powers = mv.magnitude
    ? mv.magnitude.map(([, power]) => power * powerMult)
    : [mv.power * powerMult];
  let damageMult = stab * effectiveness * (critical ? 1.5 : 1);
  if (target.ability === 'thick_fat' && ['fire', 'ice'].includes(type)) damageMult *= 0.5;
  if (sun && type === 'fire') damageMult *= 1.5;
  if (sun && type === 'water') damageMult *= 0.5;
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
  const sturdy = target.ability === 'sturdy' && hp === target.stats.hp && hp > 1;
  const cap = (damage) => (mv.leave_one || (sturdy && !split) ? Math.min(damage, hp - 1) : damage);
  return format(
    cap(fixed ?? roll(Math.min(...powers), 0.85)),
    cap(fixed ?? roll(Math.max(...powers), 1)),
    {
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
