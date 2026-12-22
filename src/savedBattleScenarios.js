import { pokemonById } from './pokedex.js';
import { pueBattle, pueHeldItems, pueNatures, puePpCapacity, pueStatKeys } from './pueBattle.js';
import hiddenAbilities from './data/pue-hidden-abilities.json' with { type: 'json' };

export const statuses = {
  '': 'Sem condição',
  burn: 'Queimadura',
  poison: 'Veneno',
  paralysis: 'Paralisia',
  sleep: 'Sono',
  freeze: 'Congelamento',
};
export const fields = {
  '': 'Sem terreno especial',
  tall_grass: 'Grama alta',
  rock: 'Rochas',
  frozen_lake: 'Lago congelado',
  training_pit: 'Área de treino',
  haunted_altar: 'Altar assombrado',
  dragon_pond: 'Lago dos dragões',
};
export const flags = {
  reflect: 'Reflect',
  lightScreen: 'Light Screen',
  wet: 'Molhado',
  muddy: 'Coberto de lama',
  minimized: 'Minimize',
  foresight: 'Identificado (Foresight)',
  smoke: 'Dentro de Smokescreen (−2 de precisão)',
  tailwind: 'Tailwind ativo',
  grounded: 'Pousado por Smack Down ou Thousand Arrows',
  attacking: 'Executando ou preparando um golpe (Sucker Punch)',
};
export const aimModes = {
  target: 'Mira no alvo',
  manual: 'Mira manual',
  'lock-on': 'Lock-On / Mind Reader ativo',
};
const optionalNumbers = {
  ppUps: [0, 3],
  accuracyStage: [-6, 6],
  evasionStage: [-6, 6],
  critStage: [0, 3],
  decoys: [0, 3],
  friendship: [0, 255],
  hitsTaken: [0, 10],
  furyStreak: [0, 4],
  stockpile: [0, 3],
};

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const validId = (id) => Number.isInteger(id) && Boolean(pokemonById[id]);

function sanitizeSide(value) {
  if (!validId(value?.id)) return null;
  const side = {
    id: value.id,
    level: Number.isInteger(value.level) ? clamp(value.level, 1, 100) : 50,
    hpPercent: Number.isInteger(value.hpPercent) ? clamp(value.hpPercent, 1, 100) : 100,
  };
  const form = pueBattle.forms[side.id]?.find(({ name }) => name === value.form);
  if (form) side.form = form.name;
  const species = form ?? pueBattle.species[side.id];
  if (
    value.ability === '' ||
    species?.abilities.includes(value.ability) ||
    (typeof value.ability === 'string' && hiddenAbilities.species[value.id] === value.ability)
  )
    side.ability = value.ability;
  if (value.item === 'other' || pueHeldItems.some(({ id }) => id === value.item))
    side.item = value.item;
  if (Object.hasOwn(statuses, value.status)) side.status = value.status;
  if (Object.hasOwn(aimModes, value.aim)) side.aim = value.aim;
  if (pueNatures.includes(value.nature)) side.nature = value.nature;
  for (const key of [...Object.keys(flags), 'flashFire', 'revenge']) {
    if (value[key] === true) side[key] = true;
  }
  for (const [key, [min, max]] of Object.entries(optionalNumbers)) {
    if (Number.isInteger(value[key])) side[key] = clamp(value[key], min, max);
  }
  const pp = species ? puePpCapacity({ ...side, species }) : 0;
  if (Number.isFinite(value.currentPp)) side.currentPp = clamp(value.currentPp, 0, pp);
  if (Number.isFinite(value.currentStamina)) {
    side.currentStamina = clamp(value.currentStamina, 0, side.currentPp ?? pp);
  }
  let availableEVs = 510;
  for (const stat of pueStatKeys) {
    if (Number.isInteger(value.ivs?.[stat])) {
      (side.ivs ??= {})[stat] = clamp(value.ivs[stat], 0, 31);
    }
    if (Number.isInteger(value.evs?.[stat])) {
      const ev = clamp(value.evs[stat], 0, Math.min(252, availableEVs));
      (side.evs ??= {})[stat] = ev;
      availableEVs -= ev;
    }
    if (stat !== 'hp' && Number.isInteger(value.stages?.[stat])) {
      (side.stages ??= {})[stat] = clamp(value.stages[stat], -6, 6);
    }
  }
  return side;
}

export function sanitizeBattleSnapshot(value) {
  if (!Array.isArray(value?.sides) || value.sides.length !== 2) return null;
  const sides = value.sides.map(sanitizeSide);
  if (sides.includes(null)) return null;
  const foes = Array.isArray(value.roster?.foes)
    ? value.roster.foes
        .slice(0, 6)
        .filter(
          (foe) =>
            validId(foe?.id) && Number.isInteger(foe.level) && foe.level >= 1 && foe.level <= 100,
        )
        .map(({ id, level }) => ({ id, level }))
    : [];
  const roster = foes.length
    ? { name: typeof value.roster.name === 'string' ? value.roster.name.slice(0, 80) : '', foes }
    : null;
  const sun = value.sun === true;
  return {
    sides,
    picks: sides.map((_, i) =>
      typeof value.picks?.[i] === 'string' ? value.picks[i].slice(0, 80) : null,
    ),
    criticals: sides.map((_, i) => value.criticals?.[i] === true),
    sun,
    rain: !sun && value.rain === true,
    field: Object.hasOwn(fields, value.field) ? value.field : '',
    sandstorm: value.sandstorm === true,
    includeStatus: value.includeStatus === true,
    roster,
    foeIndex:
      roster && Number.isInteger(value.foeIndex) ? clamp(value.foeIndex, 0, foes.length - 1) : 0,
  };
}

export function sanitizeSavedBattleScenarios(value) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  return value.flatMap((entry) => {
    if (typeof entry?.id !== 'string' || seen.has(entry.id) || typeof entry.name !== 'string')
      return [];
    const name = entry.name.trim().slice(0, 80);
    const snapshot = sanitizeBattleSnapshot(entry.snapshot);
    if (!name || !snapshot) return [];
    seen.add(entry.id);
    return [{ id: entry.id, name, snapshot }];
  });
}
