import { pokemonById } from './pokedex.js';
import breedingData from './data/pue-breeding.json' with { type: 'json' };
import hiddenData from './data/pue-hidden-abilities.json' with { type: 'json' };
import abilityData from './data/pue-abilities.json' with { type: 'json' };
import catalogue from './data/pba-game-catalogues.json' with { type: 'json' };
import { pueBattle } from './pueBattle.js';
import { daycareSpecies } from './pueDaycare.js';
import { pairCompatibility, defaultGender, QUALITY_PLANS, offspringIdsFor } from './puePair.js';
import { gameMoveRecord, moveMethodRows } from './pueMoveMethods.js';
export { offspringIdsFor };

// Planejador PUE 1.4.0c: regras de casal/talentos revalidadas; eclosão, nível e
// slots comuns são referências históricas da 1.0.11, não reconfirmadas nos scripts-base atuais.
// - arena_advanced/creche.gd: casal, filhote, prazos e Everstone;
// - arena_advanced/habilidade_oculta.gd: 60% de herança da oculta;
// - arena_advanced/talentos.gd: natureza, golpe herdado e bônus de Criador;
// - scripts/daycare.gd + scripts/stats/mon.gd: ovo no nível 5, 1.280 passos,
//   habilidade comum sorteada 50/50 quando há duas.
// Nada aqui usa regras de breeding dos jogos oficiais que o PUE não tenha
// (sem Destiny Knot, incenso, Masuda ou egg moves clássicos).

export const EGG_PLANNER_VERSION = '1.4.0c';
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

// O jogo testa o golpe realmente conhecido contra o learnset do filhote.
 // Métodos provados são sugestões, não confirmação de que o pai conhece o golpe.
function suggestedMoves(entry) {
  return new Set([...entry.learnset.map(([,move])=>move), ...moveMethodRows(gameMoveRecord(entry.id)).filter(row=>row.confirmed).map(row=>row.id)]);
}
export function inheritedMoveCandidates(mother,father,offspring) {
  if (!mother || !father || !offspring) return [];
  const motherMoves=suggestedMoves(mother),fatherMoves=suggestedMoves(father);
  return [...new Set(offspring.learnset.map(([,move])=>move))].map(id=>({
    id,name:moveLabel(id),fromMother:motherMoves.has(id),fromFather:fatherMoves.has(id),
    alreadyInitial:initialMoves(offspring).includes(id),
  })).sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));
}

function natureOutcome({ motherNature, fatherNature, everstone, natureTalent, determinerSide }) {
  const label = (nature) => titleCaseId(nature);
  if (everstone === 'both') {
    return {
      kind: 'everstone-both',
      text: `50% ${label(motherNature)} (Pokémon A) · 50% ${label(fatherNature)} (Pokémon B) — os dois seguram Everstone.`,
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
      text: `100% ${label(determinerSide === 'father' ? fatherNature : motherNature)} — talento Natureza Herdada usa a natureza da mãe (com Ditto, a do outro Pokémon).`,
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
  motherGender,
  fatherGender,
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
  motherBall = 'poke_ball',
  fatherBall = 'poke_ball',
} = {}) {
  const mother = eggById.get(Number(motherId));
  const father = eggById.get(Number(fatherId));
  if (!mother || !father) return null;

  motherGender ??= defaultGender(motherId,'female');
  fatherGender ??= defaultGender(fatherId,'male');
  const pair=pairCompatibility(motherId,fatherId,motherGender,fatherGender);
  const reasons=[];
  for (const [role,entry] of [['Pokémon A',mother],['Pokémon B',father]]) {
    for (const reason of entry.blockReasons) reasons.push(`${role} (${entry.name}): ${reason}.`);
  }
  const reasonText={
    'double-ditto':'Ditto com Ditto não gera ovo.',
    'invalid-gender':'O sexo selecionado não corresponde à espécie.',
    'missing-gender':'Informe o sexo dos dois Pokémon.',
    'opposite-gender':'Sem Ditto, o casal precisa ter uma fêmea e um macho.',
    'no-group':'Eles não têm grupo de ovo em comum.',
  };
  if(reasonText[pair.reason])reasons.push(reasonText[pair.reason]);
  const hasDitto=mother.isDitto||father.isDitto;
  const determinerSide=pair.determinerSide==='B'?'father':'mother';
  const determiner=determinerSide==='mother'?mother:father;
  const determinerHidden=determinerSide==='mother'?motherHidden:fatherHidden;
  const sharedGroups=pair.sharedGroups, kind=pair.kind;
  const compatible=pair.compatible===true;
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
        const eligible = new Set(candidates.filter(candidate=>!candidate.alreadyInitial).map(candidate=>candidate.id));
        const orderedKnown = determinerSide==='mother'?[motherKnownMove,fatherKnownMove]:[fatherKnownMove,motherKnownMove];
        const inheritedMove = moveTalent ? orderedKnown.find(move=>move&&eligible.has(move))??null : null;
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
    if ((determinerSide === 'mother' ? fatherHidden : motherHidden) && !hasDitto) {
      tips.push('O progenitor que não determina o filhote não passa sozinho a Habilidade Oculta.');
    }
    if (everstone === 'none' && !natureTalent) {
      tips.push('Everstone em um dos pais garante a natureza dele; nos dois, sorteia 50/50.');
    }
    if (!moveTalent) {
      tips.push(
        'Sem Golpe de Herança, considere apenas os golpes iniciais de nível 5 (referência histórica); não há egg moves clássicos neste sistema.',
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
    hiddenChance: offspring.reduce((sum,child)=>sum+(child.hiddenInherited?child.chance*HIDDEN_INHERITANCE_CHANCE:0),0),
    nature: natureOutcome({ motherNature, fatherNature, everstone, natureTalent, determinerSide }),
    ball: compatible ? ballOutcomes(mother, father, determinerSide, motherBall, fatherBall) : [],
    quality: QUALITY_PLANS[quality] ?? QUALITY_PLANS.none,
    timing,
    hatch,
    tips,
  };
}

// Pokébola vem da mãe/non-Ditto; mesma espécie, 50/50; Master Ball não passa.
export function ballOutcomes(a,b,determinerSide,aBall,bBall) {
  const normalize = ball => !ball || ball==='master_ball'?'poke_ball':ball;
  const first=normalize(determinerSide==='mother'?aBall:bBall);
  const second=normalize(determinerSide==='mother'?bBall:aBall);
  return a.id===b.id&&first!==second?[{id:first,chance:.5},{id:second,chance:.5}]:[{id:first,chance:1}];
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
