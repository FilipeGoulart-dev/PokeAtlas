import contestSpecies from './data/pue-contest-species.json' with { type: 'json' };
import mining from './data/pue-guide-mining.json' with { type: 'json' };
import talents from './data/pue-talents.json' with { type: 'json' };
import { shinyChance } from './shinyHunts.js';

export const talentTrees = talents;
export const tierThresholds = { 1: 0, 2: 5, 3: 15 };

export function treePoints(tree, ranks, beforeTier = 4) {
  return tree.reduce((sum, talent) => {
    if (talent.tier >= beforeTier) return sum;
    return sum + (ranks[talent.id] ?? 0) * talent.cost;
  }, 0);
}

export function talentPoints(ranks) {
  return Object.values(talentTrees).reduce((sum, tree) => sum + treePoints(tree, ranks), 0);
}

const effectsByRank = {
  folego: (rank) => 10 * rank + '% a menos de recarga e gasto de vigor na esquiva.',
  'leitura-do-golpe': (rank) => 6 * rank + '% a mais no tempo de preparo dos golpes adversários.',
  ritmo: (rank) => 4 * rank + '% a menos na recarga dos seus golpes.',
  instinto: (rank) =>
    4 * rank + '% a mais de dano contra Pokémon de treinador, líder, chefe e lendário.',
  'entrada-segura': (rank) =>
    '+' + (rank / 2).toLocaleString('pt-BR') + ' s de proteção ao entrar por troca.',
  'ultima-reserva': (rank) => 5 * rank + '% a mais de dano com menos de 25% de HP.',
  'leitura-de-iv': (rank) => 'Revela os IVs de ' + 2 * rank + ' atributos.',
  'faixas-de-potencial': (rank) =>
    'Mostra até o potencial ' + ['Ótimo', 'Excelente', 'Perfeito'][rank - 1] + '.',
  'choca-rapido': (rank) => 25 * rank + '% menos passos para chocar ovos.',
  'creche-generosa': (rank) => 'Ovos da Creche ficam prontos ' + 25 * rank + '% mais cedo.',
  'laco-forte': (rank) => '+' + 20 * rank + '% de amizade obtida. Soma com Soothe Bell.',
  'cozinha-de-campo': (rank) =>
    'Receitas adicionais: ' +
    [
      'Legumes e Chá de Ervas',
      'Legumes, Chá de Ervas, Ensopado e Curry',
      'Legumes, Chá de Ervas, Ensopado, Curry, Gratinado e Caldo',
    ][rank - 1] +
    '.',
  'mao-boa': (rank) => 10 * rank + '% a mais de cura com poções, frutas e comida.',
  'exp-compartilhada': (rank) => 'O Pokémon marcado recebe ' + [38, 47, 55][rank - 1] + '% do XP.',
  'voz-de-confianca': (rank) =>
    20 * rank + '% menos chance de um Pokémon acima do limite desobedecer.',
};

export function talentEffect(talent, rank) {
  return (rank > 0 && effectsByRank[talent.id]?.(rank)) || talent.effect;
}

function meetsPrerequisite(talent, ranks) {
  return !talent.requires || (ranks[talent.requires.id] ?? 0) >= talent.requires.rank;
}

export function talentBlock(talent, tree, ranks, remaining) {
  if ((ranks[talent.id] ?? 0) >= talent.max) return 'Nível máximo';
  const threshold = tierThresholds[talent.tier];
  if (treePoints(tree, ranks, talent.tier) < threshold) {
    return 'Gaste ' + threshold + ' pontos nas faixas anteriores desta árvore.';
  }
  if (!meetsPrerequisite(talent, ranks)) {
    const prerequisite = tree.find(({ id }) => id === talent.requires.id);
    return 'Requer ' + prerequisite.name + ' no nível ' + talent.requires.rank + '.';
  }
  return remaining < talent.cost ? 'Pontos insuficientes.' : '';
}

export function removeTalentRank(talent, tree, ranks) {
  if (!ranks[talent.id]) return null;
  const next = { ...ranks, [talent.id]: ranks[talent.id] - 1 };
  if (next[talent.id] === 0) delete next[talent.id];

  const invalid = tree.some(
    (entry) =>
      next[entry.id] &&
      (treePoints(tree, next, entry.tier) < tierThresholds[entry.tier] ||
        !meetsPrerequisite(entry, next)),
  );
  return invalid ? null : next;
}

const allTalents = Object.values(talentTrees).flat();

export function sanitizeTalentRanks(value) {
  const ranks = {};
  for (const talent of allTalents) {
    const rank = value?.[talent.id];
    if (Number.isInteger(rank) && rank >= 1 && rank <= talent.max) ranks[talent.id] = rank;
  }
  for (const tree of Object.values(talentTrees)) {
    for (const talent of tree) {
      if (
        treePoints(tree, ranks, talent.tier) < tierThresholds[talent.tier] ||
        !meetsPrerequisite(talent, ranks)
      )
        delete ranks[talent.id];
    }
  }
  return ranks;
}

export const captureContests = {
  bug: {
    name: 'Inseto · Pousada da Floresta',
    prizes: [
      [100, '5 Great Ball e 1 Silver Powder', 'Quick Claw'],
      [70, '3 Great Ball e 3 Net Ball'],
      [40, '3 Net Ball e 3 Oran Berry'],
      [1, '2 Oran Berry'],
    ],
  },
  water: {
    name: 'Água · Margem Oeste de Cerulean',
    prizes: [
      [100, '5 Great Ball e 2 Pearl', 'Mystic Water'],
      [70, '3 Great Ball e 3 Net Ball'],
      [40, '3 Net Ball e 2 Fresh Water'],
      [1, '2 Fresh Water'],
    ],
  },
};

export const eligibleContestSpecies = Object.fromEntries(
  Object.keys(captureContests).map((type) => [
    type,
    contestSpecies.filter((species) => species.types.includes(type)),
  ]),
);

export function contestResult(type, slug, level, shiny) {
  const species = eligibleContestSpecies[type]?.find((entry) => entry.slug === slug);
  if (!species || !Number.isInteger(level) || level < 1 || level > 100) return null;
  const points = level * 8 + (255 - species.catchRate) / 4 + (shiny ? 50 : 0);
  const [minimum, prize, firstPrize] = captureContests[type].prizes.find(
    ([threshold]) => points >= threshold,
  );
  return { points, catchRate: species.catchRate, minimum, prize, firstPrize };
}

export const miningItems = [
  ...new Set(Object.values(mining).flatMap((drops) => drops.map(({ name }) => name))),
].sort((a, b) => a.localeCompare(b, 'pt-BR'));

// veio.gd 125–138: filter catalog IDs and level before normalizing the weights.
// A 15% default ambush precedes the item draw only when an eligible battle can occur.
export function miningOdds(area, level = 0, ambushPossible = true) {
  if (
    !Number.isInteger(level) ||
    level < 0 ||
    level > 50 ||
    typeof ambushPossible !== 'boolean' ||
    !Object.hasOwn(mining, area)
  )
    return null;
  const eligible = mining[area].filter((row) => row.minLevel <= level);
  const weight = eligible.reduce((sum, row) => sum + row.weight, 0);
  return mining[area].map((row) => ({
    ...row,
    chance:
      weight && row.minLevel <= level ? ((ambushPossible ? 85 : 100) * row.weight) / weight : 0,
  }));
}

export function miningResult(item, quarryVeins, caveVeins, level = 0, ambushPossible = true) {
  if (
    !miningItems.includes(item) ||
    ![quarryVeins, caveVeins].every(
      (value) => Number.isInteger(value) && value >= 0 && value <= 999,
    )
  )
    return null;
  const quarryRows = miningOdds('pedreira', level, ambushPossible);
  const caveRows = miningOdds('caverna', level, ambushPossible);
  if (!quarryRows || !caveRows) return null;
  const quarryRow = quarryRows.find(({ name }) => name === item);
  const caveRow = caveRows.find(({ name }) => name === item);
  const quarry = quarryRow?.chance ?? 0;
  const cave = caveRow?.chance ?? 0;
  const quarryChance = quarry > 0 ? shinyChance(quarryVeins, 100 / quarry) : 0;
  const caveChance = cave > 0 ? shinyChance(caveVeins, 100 / cave) : 0;
  return {
    quarry,
    cave,
    quarryChance,
    caveChance,
    quarryMinLevel: quarryRow?.minLevel ?? null,
    caveMinLevel: caveRow?.minLevel ?? null,
    total: quarryChance + caveChance - quarryChance * caveChance,
  };
}
