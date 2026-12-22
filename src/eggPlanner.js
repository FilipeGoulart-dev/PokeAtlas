import { pokemonById } from './pokedex.js';
import breedingData from './data/pue-breeding.json' with { type: 'json' };
import hiddenData from './data/pue-hidden-abilities.json' with { type: 'json' };
import abilityData from './data/pue-abilities.json' with { type: 'json' };
import catalogue from './data/pba-game-catalogues.json' with { type: 'json' };
import { pueBattle } from './pueBattle.js';
import { daycareSpecies } from './pueDaycare.js';

// Planejador de ovos do PUE 1.0.11 (datasets pue-breeding/pue-daycare sincronizados da 1.0.11; regras conferidas na 1.0.9 e constantes da creche reconferidas na 1.0.11). As regras vêm dos arquivos do jogo:
// - arena_advanced/creche.gd: casal, filhote, prazos e Everstone;
// - arena_advanced/habilidade_oculta.gd: 60% de herança da oculta;
// - arena_advanced/talentos.gd: natureza, golpe herdado e bônus de Criador;
// - scripts/daycare.gd + scripts/stats/mon.gd: ovo no nível 5, 1.280 passos,
//   habilidade comum sorteada 50/50 quando há duas.
// Nada aqui usa regras de breeding dos jogos oficiais que o PUE não tenha
// (sem Destiny Knot, incenso, Masuda ou egg moves clássicos).

export const EGG_PLANNER_VERSION = breedingData._meta.versao_jogo;
export const HIDDEN_INHERITANCE_CHANCE = 0.6;
export const HIDDEN_WILD_CHANCE = 0.01;
export const EGG_HATCH_STEPS = 1280;
export const EGG_LEVEL = 5;

export const EGG_GROUP_LABELS = {
  monster: 'Monstro',
  plant: 'Planta',
  dragon: 'Dragão',
  water1: 'Água 1',
  water2: 'Água 2',
  water3: 'Água 3',
  bug: 'Inseto',
  flying: 'Voador',
  ground: 'Campo',
  fairy: 'Fada',
  humanshape: 'Humanoide',
  mineral: 'Mineral',
  indeterminate: 'Amorfo',
  ditto: 'Ditto',
  'no-eggs': 'Sem ovos',
};

const moveById = new Map(catalogue.moves.map((move) => [move.id, move]));
const titleCaseId = (id) =>
  String(id ?? '')
    .split('_')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');

export const abilityLabel = (id) => titleCaseId(id);
export const moveLabel = (id) => moveById.get(id)?.name ?? titleCaseId(id);

function possibleGenders(femaleRatio) {
  if (femaleRatio < 0) return ['genderless'];
  if (femaleRatio === 0) return ['male'];
  if (femaleRatio === 1) return ['female'];
  return ['female', 'male'];
}

function blockReasons(entry) {
  const reasons = [];
  if (entry.legendary) reasons.push('lendário ou mítico não gera ovo na Creche');
  if (entry.baby) reasons.push('bebê não gera ovo; ele precisa evoluir primeiro');
  if (entry.groups.includes('no-eggs')) reasons.push('grupo “Sem ovos”');
  return reasons;
}

export const eggCatalogue = Object.entries(breedingData.species)
  .map(([id, data]) => {
    const dex = Number(id);
    const pokemon = pokemonById[dex];
    const battle = pueBattle.species[dex];
    const entry = {
      id: dex,
      name: pokemon?.name ?? battle?.name ?? `#${dex}`,
      types: pokemon?.types ?? battle?.types ?? [],
      groups: data.grupos,
      groupLabels: data.grupos.map((group) => EGG_GROUP_LABELS[group] ?? group),
      femaleRatio: data.femeas,
      genders: possibleGenders(data.femeas),
      legendary: Boolean(data.lendario),
      baby: Boolean(data.bebe),
      baseId: daycareSpecies[dex]?.id ?? dex,
      abilities: battle?.abilities ?? [],
      hiddenAbility: hiddenData.species[dex] ?? null,
      learnset: battle?.learnset ?? [],
    };
    entry.blockReasons = blockReasons(entry);
    entry.canBreed = entry.blockReasons.length === 0;
    entry.isDitto = entry.groups.includes('ditto');
    return entry;
  })
  .sort((a, b) => a.id - b.id);

export const eggById = new Map(eggCatalogue.map((entry) => [entry.id, entry]));

const TWINS = [
  [29, 32],
  [314, 313],
];

export function offspringIdsFor(determinerId) {
  const determiner = eggById.get(Number(determinerId));
  if (!determiner) return [];
  const baseId = determiner.baseId;
  const twin = TWINS.find((pair) => pair.includes(baseId));
  return twin ? [...twin] : [baseId];
}

export function initialMoves(entry) {
  const learned = [];
  for (const [level, move] of entry?.learnset ?? []) {
    if (level <= EGG_LEVEL && !learned.includes(move)) learned.push(move);
  }
  return learned.slice(-4);
}

export function abilityOutcomes(offspring, { hiddenInherited = false } = {}) {
  const common = offspring.abilities.length ? offspring.abilities : [];
  const outcomes = [];
  if (hiddenInherited && offspring.hiddenAbility) {
    outcomes.push({
      id: offspring.hiddenAbility,
      name: abilityLabel(offspring.hiddenAbility),
      effect: abilityData.effects[offspring.hiddenAbility] ?? null,
      hidden: true,
      chance: HIDDEN_INHERITANCE_CHANCE,
    });
  }
  const remaining = 1 - outcomes.reduce((sum, outcome) => sum + outcome.chance, 0);
  for (const id of common) {
    outcomes.push({
      id,
      name: abilityLabel(id),
      effect: abilityData.effects[id] ?? null,
      hidden: false,
      chance: remaining / common.length,
    });
  }
  return outcomes;
}

const QUALITY_PLANS = {
  none: { perfect: 0, above: 0, label: 'Sem Ovos de Qualidade' },
  quality1: { perfect: 1, above: 0, label: 'Ovos de Qualidade I' },
  quality2: { perfect: 2, above: 1, label: 'Ovos de Qualidade II' },
  quality3: { perfect: 3, above: 2, label: 'Ovos de Qualidade III' },
  lineage: { perfect: 4, above: 2, label: 'Linhagem Perfeita' },
};

export function inheritedMoveCandidates(mother, father, offspring) {
  if (!mother || !father || !offspring) return [];
  const childMoves = new Set(offspring.learnset.map(([, move]) => move));
  const motherMoves = new Set(mother.learnset.map(([, move]) => move));
  const fatherMoves = new Set(father.learnset.map(([, move]) => move));
  return [...childMoves]
    .filter((move) => motherMoves.has(move) || fatherMoves.has(move))
    .map((id) => ({
      id,
      name: moveLabel(id),
      fromMother: motherMoves.has(id),
      fromFather: fatherMoves.has(id),
      alreadyInitial: initialMoves(offspring).includes(id),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}

function natureOutcome({ motherNature, fatherNature, everstone, natureTalent }) {
  const label = (nature) => titleCaseId(nature);
  if (everstone === 'both') {
    return {
      kind: 'everstone-both',
      text: `50% ${label(motherNature)} (mãe) · 50% ${label(fatherNature)} (pai) — os dois seguram Everstone.`,
    };
  }
  if (everstone === 'mother' || everstone === 'father') {
    const nature = everstone === 'mother' ? motherNature : fatherNature;
    return {
      kind: 'everstone',
      text: `100% ${label(nature)} — Everstone de quem segura passa a natureza, mesmo sem talento.`,
    };
  }
  if (natureTalent) {
    return {
      kind: 'talent',
      text: `100% ${label(motherNature)} — talento Natureza Herdada usa a natureza da mãe (com Ditto, a do outro Pokémon).`,
    };
  }
  return {
    kind: 'random',
    text: 'Natureza sorteada ao criar o ovo. Everstone ou o talento Natureza Herdada deixam isso previsível.',
  };
}

export function planPair({
  motherId,
  fatherId,
  motherGender = 'female',
  fatherGender = 'male',
  motherHidden = false,
  fatherHidden = false,
  motherNature = 'adamant',
  fatherNature = 'jolly',
  everstone = 'none',
  natureTalent = false,
  moveTalent = false,
  quality = 'none',
  daycareTalent = 0,
  hatchTalent = 0,
  motherKnownMove = '',
  fatherKnownMove = '',
} = {}) {
  const mother = eggById.get(Number(motherId));
  const father = eggById.get(Number(fatherId));
  if (!mother || !father) return null;

  const reasons = [];
  for (const [role, entry] of [
    ['Mãe', mother],
    ['Pai', father],
  ]) {
    for (const reason of entry.blockReasons) reasons.push(`${role} (${entry.name}): ${reason}.`);
  }
  if (mother.isDitto && father.isDitto) reasons.push('Ditto com Ditto não gera ovo.');

  const hasDitto = mother.isDitto || father.isDitto;
  const determinerSide =
    father.isDitto && !mother.isDitto ? 'mother' : mother.isDitto ? 'father' : 'mother';
  const determiner = determinerSide === 'mother' ? mother : father;
  const determinerHidden = determinerSide === 'mother' ? motherHidden : fatherHidden;
  const sharedGroups = mother.groups.filter(
    (group) => group !== 'no-eggs' && father.groups.includes(group),
  );
  const sameSpecies = mother.id === father.id;
  let kind = null;

  if (!hasDitto) {
    const validGenders =
      (motherGender === 'female' && fatherGender === 'male') ||
      (motherGender === 'male' && fatherGender === 'female');
    if (!validGenders) {
      reasons.push('Sem Ditto, o casal precisa ter uma fêmea e um macho.');
    } else if (sameSpecies) {
      kind = 'same';
    } else if (sharedGroups.length) {
      kind = 'other';
    } else {
      reasons.push('Eles não têm grupo de ovo em comum.');
    }
  } else if (!(mother.isDitto && father.isDitto)) {
    kind = 'other';
  }

  const compatible = reasons.length === 0 && kind !== null;
  const daycareLevel = Math.max(0, Math.min(2, Math.floor(Number(daycareTalent)) || 0));
  const hatchLevel = Math.max(0, Math.min(2, Math.floor(Number(hatchTalent)) || 0));
  const daycareMultiplier = Math.max(1 - 0.25 * daycareLevel, 0.25);
  const baseDays = kind === 'same' ? [0.5, 1] : [0.75, 1.25];
  const timing = compatible
    ? {
        kind,
        gameDays: baseDays.map((days) => days * daycareMultiplier),
        // 1 dia do jogo = 72 minutos jogados (revanche.gd: DIA_S = 4320).
        playedMinutes: baseDays.map((days) => days * daycareMultiplier * 72),
        daycareTalent: daycareLevel,
      }
    : null;
  const hatch = {
    baseSteps: EGG_HATCH_STEPS,
    steps: Math.round(EGG_HATCH_STEPS * (1 - 0.25 * hatchLevel)),
    metres: Math.round(EGG_HATCH_STEPS * (1 - 0.25 * hatchLevel) * 0.8),
    talent: hatchLevel,
  };

  const offspring = compatible
    ? offspringIdsFor(determiner.id).map((id) => {
        const child = eggById.get(id);
        const hiddenInherited = Boolean(
          determinerHidden && determiner.hiddenAbility && child.hiddenAbility,
        );
        const startMoves = initialMoves(child);
        const candidates = inheritedMoveCandidates(mother, father, child);
        const candidateIds = new Set(candidates.map((candidate) => candidate.id));
        const inheritedMove =
          moveTalent &&
          motherKnownMove &&
          candidateIds.has(motherKnownMove) &&
          !startMoves.includes(motherKnownMove)
            ? motherKnownMove
            : moveTalent &&
                fatherKnownMove &&
                candidateIds.has(fatherKnownMove) &&
                !startMoves.includes(fatherKnownMove)
              ? fatherKnownMove
              : null;
        const finalMoves = inheritedMove
          ? [...(startMoves.length >= 4 ? startMoves.slice(1) : startMoves), inheritedMove]
          : startMoves;
        return {
          entry: child,
          chance: 1 / offspringIdsFor(determiner.id).length,
          hiddenInherited,
          abilities: abilityOutcomes(child, { hiddenInherited }),
          initialMoves: startMoves.map((move) => ({ id: move, name: moveLabel(move) })),
          inheritedMove: inheritedMove
            ? { id: inheritedMove, name: moveLabel(inheritedMove) }
            : null,
          finalMoves: finalMoves.map((move) => ({ id: move, name: moveLabel(move) })),
          moveCandidates: candidates,
        };
      })
    : [];

  const tips = [];
  if (compatible) {
    if (determiner.hiddenAbility && !determinerHidden) {
      tips.push(
        `Para tentar a oculta, quem precisa ter a Habilidade Oculta é ${determiner.name} (${abilityLabel(determiner.hiddenAbility)}): a chance no ovo é 60%.`,
      );
    }
    if (!determiner.hiddenAbility) {
      tips.push(
        `${determiner.name} não tem Habilidade Oculta cadastrada no PUE ${EGG_PLANNER_VERSION}; este ovo não nasce com oculta.`,
      );
    }
    if (fatherHidden && determinerSide === 'mother' && !mother.isDitto) {
      tips.push('O pai sozinho com a oculta não passa a habilidade: quem manda é a mãe.');
    }
    if (everstone === 'none' && !natureTalent) {
      tips.push('Everstone em um dos pais garante a natureza dele; nos dois, sorteia 50/50.');
    }
    if (!moveTalent) {
      tips.push(
        'Sem o talento Golpe de Herança, o filhote nasce só com os golpes de nível até o 5; não há egg moves clássicos neste sistema.',
      );
    }
  }

  return {
    mother,
    father,
    motherGender,
    fatherGender,
    compatible,
    kind,
    reasons,
    sharedGroups,
    sharedGroupLabels: sharedGroups.map((group) => EGG_GROUP_LABELS[group] ?? group),
    hasDitto,
    determiner,
    determinerSide,
    determinerHidden: Boolean(determinerHidden && determiner.hiddenAbility),
    offspring,
    hiddenChance: offspring.some((child) => child.hiddenInherited) ? HIDDEN_INHERITANCE_CHANCE : 0,
    nature: natureOutcome({ motherNature, fatherNature, everstone, natureTalent }),
    quality: QUALITY_PLANS[quality] ?? QUALITY_PLANS.none,
    timing,
    hatch,
    tips,
  };
}

export function hiddenRoute(targetId) {
  const target = eggById.get(Number(targetId));
  if (!target) return null;
  const eggIds = offspringIdsFor(target.id);
  const eggEntries = eggIds.map((id) => eggById.get(id)).filter(Boolean);
  const family = eggCatalogue.filter(
    (entry) => entry.baseId === target.baseId || eggIds.includes(entry.id),
  );
  const breedableFamily = family.filter((entry) => entry.canBreed);
  const femaleFamily = breedableFamily.filter((entry) => entry.genders.includes('female'));
  const hiddenFamily = breedableFamily.filter((entry) => entry.hiddenAbility);
  const femaleHiddenFamily = hiddenFamily.filter((entry) => entry.genders.includes('female'));
  const familyGroups = new Set(femaleFamily.flatMap((entry) => entry.groups));
  const partners = eggCatalogue.filter(
    (entry) =>
      entry.canBreed &&
      !entry.isDitto &&
      entry.genders.includes('male') &&
      entry.baseId !== target.baseId &&
      entry.groups.some((group) => familyGroups.has(group)),
  );
  const canEgg = eggEntries.every((entry) => !entry.legendary) && breedableFamily.length > 0;
  return {
    target,
    eggEntries,
    family,
    breedableFamily,
    femaleFamily,
    hiddenFamily,
    femaleHiddenFamily,
    partners,
    canEgg,
    hasHidden: eggEntries.some((entry) => entry.hiddenAbility),
    hiddenChance: HIDDEN_INHERITANCE_CHANCE,
    wildChance: HIDDEN_WILD_CHANCE,
  };
}
