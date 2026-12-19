import { pokemon as nationalDex } from './pokedex.js';
import { pokemonGeneration } from './lib.js';

// Conquistas e estatísticas do treinador, calculadas a partir do progresso salvo.

const has = (set, ids) => ids.every((id) => set.has(id));
const hasAny = (set, ids) => ids.some((id) => set.has(id));

/** Progresso de captura por tipo em todo o catálogo. */
export function typeProgress(pokemon, caught) {
  const owned = new Set(caught);
  const rows = {};
  for (const p of pokemon) {
    for (const type of p.types) {
      rows[type] ||= { type, total: 0, caught: 0 };
      rows[type].total++;
      if (owned.has(p.id)) rows[type].caught++;
    }
  }
  return Object.values(rows).sort(
    (a, b) => b.caught / b.total - a.caught / a.total || b.total - a.total,
  );
}

/**
 * Lista de conquistas. `state` = { pokemon, caught, favorites, progress, chapters,
 * team, quizBest, completedAreas, nuzlocke }.
 */
export function computeAchievements(state) {
  const {
    pokemon = nationalDex,
    caught = [],
    favorites = [],
    progress = [],
    chapters = 12,
    team = [],
    quizBest = 0,
    completedAreas = 0,
    nuzlockeEncounters = 0,
  } = state;
  const owned = new Set(caught);
  const totalCaught = pokemon.filter((p) => owned.has(p.id)).length;
  const kanto = pokemon.filter((p) => pokemonGeneration(p.id) === 1);
  const types = typeProgress(pokemon, caught);
  const completeTypes = types.filter((t) => t.caught === t.total).length;
  const list = [
    ['first-catch', 'Primeira captura', 'Registre seu primeiro Pokémon.', totalCaught, 1],
    ['collector', 'Colecionador', 'Capture 25 Pokémon.', totalCaught, 25],
    ['researcher', 'Pesquisador', 'Capture 75 Pokémon.', totalCaught, 75],
    [
      'dex-master',
      'Pokédex nacional completa',
      `Capture as ${pokemon.length.toLocaleString('pt-BR')} espécies da Pokédex nacional.`,
      totalCaught,
      pokemon.length,
    ],
    [
      'kanto-master',
      'Kanto completa',
      'Capture todos os Pokémon de Kanto.',
      kanto.filter((p) => owned.has(p.id)).length,
      kanto.length,
    ],
    [
      'starters',
      'Trio inicial',
      'Tenha um Pokémon de cada linha inicial (Bulbasaur, Charmander e Squirtle).',
      [hasAny(owned, [1, 2, 3]), hasAny(owned, [4, 5, 6]), hasAny(owned, [7, 8, 9])].filter(Boolean)
        .length,
      3,
    ],
    [
      'eeveelutions',
      'Evolução versátil',
      'Capture Vaporeon, Jolteon e Flareon.',
      [134, 135, 136].filter((id) => owned.has(id)).length,
      3,
    ],
    [
      'fossils',
      'Paleontólogo',
      'Capture Omanyte, Kabuto e Aerodactyl.',
      [138, 140, 142].filter((id) => owned.has(id)).length,
      3,
    ],
    [
      'birds',
      'Aves lendárias',
      'Tenha Articuno, Zapdos e Moltres (no PUE, as aves deixam um ovo ao serem derrotadas).',
      [144, 145, 146].filter((id) => owned.has(id)).length,
      3,
    ],
    [
      'legends',
      'Encontro raro',
      'Capture Relicanth, do encontro único nas Profundezas de Cerulean. (Mew e Mewtwo seguem indisponíveis no PUE.)',
      has(owned, [369]) ? 1 : 0,
      1,
    ],
    [
      'coop',
      'Dragão das cavernas',
      'Capture Garchomp, da linha adicionada pelo mod Coop.',
      has(owned, [445]) ? 1 : 0,
      1,
    ],
    ['type-expert', 'Especialista', 'Complete todos os Pokémon de um tipo.', completeTypes, 1],
    [
      'explorer',
      'Explorador',
      'Capture todas as espécies de um destino do mapa.',
      completedAreas,
      1,
    ],
    ['cartographer', 'Cartógrafo', 'Complete 10 destinos do mapa.', completedAreas, 10],
    ['first-steps', 'Primeiros passos', 'Conclua uma etapa do guia.', progress.length, 1],
    [
      'champion',
      'Jornada em andamento',
      'Conclua todas as etapas disponíveis do guia.',
      progress.length,
      chapters,
    ],
    ['full-team', 'Equipe completa', 'Monte uma equipe com 6 Pokémon.', team.length, 6],
    ['fan', 'Fã número 1', 'Favorite 10 Pokémon.', favorites.length, 10],
    ['quiz-eye', 'Olho de treinador', 'Acerte 10 seguidos no quiz.', quizBest, 10],
    ['quiz-master', 'Mestre do quiz', 'Acerte 25 seguidos no quiz.', quizBest, 25],
    [
      'nuzlocke',
      'Desafio Nuzlocke',
      'Registre 8 encontros no modo Nuzlocke.',
      nuzlockeEncounters,
      8,
    ],
  ];
  return list.map(([id, title, description, value, goal]) => ({
    id,
    title,
    description,
    value: Math.min(value, goal),
    goal,
    unlocked: goal > 0 && value >= goal,
  }));
}

export function achievementSummary(achievements) {
  const unlocked = achievements.filter((a) => a.unlocked).length;
  return {
    unlocked,
    total: achievements.length,
    percent: Math.round((unlocked / achievements.length) * 100),
  };
}
