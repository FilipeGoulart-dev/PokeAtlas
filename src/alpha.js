// Localizador Alfa do PokéAtlas.
//
// Varredura completa do PUE 1.0.11 (20/12/2026, arquivos do jogo no PC do
// Filipe, somente leitura): arena_advanced/alfa.gd, scripts/spawn_zone.gd,
// scripts/encounters.gd, data/encounters/*.json (192 tabelas) e
// data/maps/*.json (zonas de spawn).
//
// Mecanismo: somente o primeiro corpo (líder) de uma manada/horda com 2+
// Pokémon pode nascer Alfa, com UM_EM = 25 (1 em 25 manadas). O Alfa fica
// 1,4× maior, ganha aura vermelha pulsante e etiqueta ALFA, recebe 3 IVs
// perfeitos e +5 a +8 níveis sobre o nível sorteado pela zona (teto 100).
// Solitário, surto, treinador, presente, inicial, ovo, encontro fixo e
// lendário nunca são Alfa; ovo não herda. Não há amuleto, isca, corrente,
// talento, som ou ícone que mude o sorteio, e Repel não afeta a manada
// visível. Shiny + Alfa é possível (rolagens independentes) e um Ditto
// disfarçado nunca é o líder (arena_advanced/ditto.gd).
//
// Cobertura real: 92 zonas de spawn têm teto de manada (max_herds = 1)
// espalhadas por 57 tabelas, mas só 45 dessas tabelas têm espécies com o
// campo "herd" — nas outras 12 (Rotas 6–11 e Bosque Oeste) o sorteio de
// manada nunca encontra uma espécie de bando e nenhuma manada nasce ali.
// As 45 tabelas abaixo são as efetivas: 70 zonas e 41 espécies. Cinco
// tabelas com "herd" ficaram fora por não terem zona com teto de manada
// (cerulean_juncos, pewter_pedreira, route_1_grove, route_26 e
// viridian_grove): sem zona, a manada nunca é gerada.
//
// Participação: spawn_zone._spawn_herd sorteia a tabela até 10 vezes
// procurando uma entrada com "herd"; condicionado a nascer uma manada, a
// espécie líder segue o peso relativo entre as entradas de manada do
// horário (peso / soma dos pesos de manada daquele horário). Entradas
// "sempre" (time: any) valem de dia e à noite. O relógio do jogo
// (data/time.json, escala 20×) marca dia de 06:00 a 17:30 e noite de
// 17:30 a 06:00 para os encontros (sunset + night contam como noite).
//
// Ciclo (estimativa a partir das constantes do código): a manada fica
// 20–30 s no campo (VISIT_MIN/VISIT_MAX) e, abaixo do teto, uma nova
// nasce após 8–12 s (respawn_min/respawn_max) — ciclo médio de ~35 s por
// zona. Batalha congela o ciclo, mas o relógio do jogo continua andando;
// menu e diálogo pausam o relógio. Observar (cartão de observação) pausa
// a visita e segura o Alfa no campo. Espécies diurnas dormem das 19h às
// 6h e a visita congela dormindo: nos pontos de liderança total à noite
// (Wooper em Cerulean, Bellsprout na Rota 14) é preciso passar a menos
// de 3,5 m a cada ciclo para acordar a manada. O Alfa não foge em
// batalha. Nada aumenta o 1/25: o ganho é ver mais líderes por hora e
// não perder o que aparecer (análise de 21/12/2026, PUE 1.0.11).

export const ALPHA_ONE_IN = 25;
export const ALPHA_CHANCE = 1 / ALPHA_ONE_IN;
export const ALPHA_LEVEL_BONUS = [5, 8];
export const ALPHA_TABLE_SOURCE = {
  mechanismVersion: '1.0.11',
  encounterVersion: '1.0.11',
  extractedAt: '2026-12-20',
  herdZones: 92,
  herdTables: 57,
  effectiveTables: 45,
  effectiveZones: 70,
};

/** Ciclo médio de uma zona, em segundos: visita média + reposição média. */
export const ALPHA_CYCLE_SECONDS = 35;
/** Manadas por hora numa zona (estimativa do ciclo do código). */
export const ALPHA_GROUPS_PER_HOUR = 3600 / ALPHA_CYCLE_SECONDS;

/** Melhores pontos de liderança total (100%) e quase total, da varredura. */
export const ALPHA_BEST_SPOTS = [
  { pokemonId: 194, tableId: 'cerulean_juncos_horda', period: 'noite' }, // Wooper
  { pokemonId: 109, tableId: 'route_4', period: 'noite' }, // Koffing
  { pokemonId: 43, tableId: 'viridian_city', period: 'noite' }, // Oddish
  { pokemonId: 41, tableId: 'route_2_prado', period: 'noite' }, // Zubat
  { pokemonId: 19, tableId: 'viridian_city', period: 'dia' }, // Rattata
  { pokemonId: 84, tableId: 'route_18', period: 'dia' }, // Doduo
  { pokemonId: 69, tableId: 'route_14', period: 'noite' }, // Bellsprout
  { pokemonId: 16, tableId: 'route_13', period: 'dia' }, // Pidgey
  { pokemonId: 128, tableId: 'safari_vale_planicie', period: 'dia' }, // Tauros
  { pokemonId: 54, tableId: 'cerulean_juncos_horda', period: 'dia' }, // Psyduck 90%
  { pokemonId: 23, tableId: 'route_4_vale_horda', period: 'noite' }, // Ekans 90%
];

/**
 * Patrulha realista de 3 zonas (análise de 21/12/2026 nos arquivos do
 * PUE 1.0.11): circular por 4 zonas sem perder manada não se sustenta no
 * deslocamento real, então a promessa honesta é 3 zonas — ~309 manadas/h,
 * ~12,4 Alfas esperados/h, espera média de ~5 min e 90% em ~11 min.
 * Clusters reais de 3 zonas alcançáveis num circuito curto: de dia as
 * Rotas 13, 14, 16/17 e 24/25; à noite, Rotas 24/25.
 */
export const ALPHA_PATROL_ZONES = 3;
export const ALPHA_PATROLS = [
  { id: 'rota-13-dia', period: 'dia', label: 'Rota 13 de dia', zones: ALPHA_PATROL_ZONES },
  { id: 'rota-14-dia', period: 'dia', label: 'Rota 14 de dia', zones: ALPHA_PATROL_ZONES },
  {
    id: 'rotas-16-17-dia',
    period: 'dia',
    label: 'Rotas 16 e 17 de dia',
    zones: ALPHA_PATROL_ZONES,
  },
  {
    id: 'rotas-24-25-dia',
    period: 'dia',
    label: 'Rotas 24 e 25 de dia',
    zones: ALPHA_PATROL_ZONES,
  },
  {
    id: 'rotas-24-25-noite',
    period: 'noite',
    label: 'Rotas 24 e 25 à noite',
    zones: ALPHA_PATROL_ZONES,
  },
];

/**
 * Ciclo mais lento do Tauros no Vale do Safári (análise de 21/12/2026):
 * ~45 s por manada na planície, ou ~80 manadas/h — abaixo do ciclo geral
 * de ~35 s. A liderança de 100% continua valendo; o ritmo é que é menor.
 */
export const ALPHA_TAUROS_SAFARI_CYCLE_SECONDS = 45;
export const ALPHA_TAUROS_SAFARI_GROUPS_PER_HOUR = 3600 / ALPHA_TAUROS_SAFARI_CYCLE_SECONDS;

export const ALPHA_HORDE_TABLES = [
  {
    id: 'cerulean_juncos_horda',
    place: 'Cidade de Cerulean',
    area: 'Margem dos Juncos · hordas',
    zones: 1,
    entries: [
      { pokemonId: 54, weight: 90, min: 12, max: 14, period: 'dia', herd: [4, 5] }, // Psyduck
      { pokemonId: 399, weight: 10, min: 12, max: 14, period: 'dia', herd: [4, 6] }, // Bidoof
      { pokemonId: 194, weight: 100, min: 12, max: 14, period: 'noite', herd: [4, 6] }, // Wooper
    ],
  },
  {
    id: 'old_woods',
    place: 'Floresta de Viridian',
    area: 'Bosque Antigo',
    zones: 1,
    entries: [
      { pokemonId: 46, weight: 15.9, min: 6, max: 9, period: 'dia', herd: [2, 3] }, // Paras
      { pokemonId: 43, weight: 15.9, min: 6, max: 9, period: 'dia', herd: [2, 3] }, // Oddish
      { pokemonId: 41, weight: 28.67, min: 6, max: 9, period: 'noite', herd: [2, 3] }, // Zubat
    ],
  },
  {
    id: 'old_woods_horda',
    place: 'Floresta de Viridian',
    area: 'Clareira dos Cervos',
    zones: 1,
    entries: [
      { pokemonId: 43, weight: 86, min: 6, max: 8, period: 'dia', herd: [4, 6] }, // Oddish
      { pokemonId: 234, weight: 10, min: 7, max: 9, period: 'dia', herd: [4, 6] }, // Stantler
      { pokemonId: 190, weight: 4, min: 6, max: 9, period: 'dia', herd: [4, 6] }, // Aipom
      { pokemonId: 92, weight: 50, min: 7, max: 9, period: 'noite', herd: [4, 5] }, // Gastly
      { pokemonId: 41, weight: 50, min: 6, max: 8, period: 'noite', herd: [4, 6] }, // Zubat
    ],
  },
  {
    id: 'pallet_grove',
    place: 'Vila Pallet',
    area: 'bosques',
    zones: 1,
    entries: [
      { pokemonId: 16, weight: 70, min: 2, max: 3, period: 'dia', herd: [2, 3] }, // Pidgey
      { pokemonId: 187, weight: 10, min: 2, max: 5, period: 'dia', herd: [2, 3] }, // Hoppip
    ],
  },
  {
    id: 'pallet_town',
    place: 'Vila Pallet',
    area: 'campo do Professor Carvalho',
    zones: 1,
    entries: [
      { pokemonId: 16, weight: 33.33, min: 2, max: 3, period: 'dia', herd: [2, 3] }, // Pidgey
      { pokemonId: 19, weight: 33.33, min: 2, max: 3, period: 'dia', herd: [2, 2] }, // Rattata
      { pokemonId: 21, weight: 33.33, min: 2, max: 3, period: 'dia', herd: [2, 2] }, // Spearow
    ],
  },
  {
    id: 'pallet_woods',
    place: 'Bosque de Pallet',
    area: 'clareiras',
    zones: 3,
    entries: [
      { pokemonId: 16, weight: 20, min: 2, max: 4, period: 'dia', herd: [2, 3] }, // Pidgey
      { pokemonId: 19, weight: 20, min: 2, max: 4, period: 'dia', herd: [2, 2] }, // Rattata
      { pokemonId: 21, weight: 20, min: 2, max: 4, period: 'dia', herd: [2, 2] }, // Spearow
      { pokemonId: 29, weight: 10, min: 2, max: 4, period: 'dia', herd: [2, 2] }, // Nidoran F
      { pokemonId: 32, weight: 10, min: 2, max: 4, period: 'sempre', herd: [2, 2] }, // Nidoran M
      { pokemonId: 396, weight: 10, min: 2, max: 5, period: 'dia', herd: [2, 3] }, // Starly
      { pokemonId: 41, weight: 26.67, min: 2, max: 4, period: 'noite', herd: [2, 3] }, // Zubat
      { pokemonId: 29, weight: 26.67, min: 2, max: 4, period: 'noite', herd: [2, 2] }, // Nidoran F
    ],
  },
  {
    id: 'pewter_city',
    place: 'Cidade de Pewter',
    area: 'gramados da cidade',
    zones: 2,
    entries: [
      { pokemonId: 74, weight: 33.33, min: 8, max: 10, period: 'dia', herd: [2, 3] }, // Geodude
      { pokemonId: 16, weight: 33.33, min: 8, max: 10, period: 'dia', herd: [2, 3] }, // Pidgey
      { pokemonId: 52, weight: 50, min: 8, max: 10, period: 'noite', herd: [2, 3] }, // Meowth
      { pokemonId: 109, weight: 50, min: 8, max: 10, period: 'noite', herd: [2, 3] }, // Koffing
    ],
  },
  {
    id: 'pewter_pedreira_horda',
    place: 'Cidade de Pewter',
    area: 'Piso da Pedreira',
    zones: 1,
    entries: [
      { pokemonId: 74, weight: 30, min: 8, max: 10, period: 'sempre', herd: [4, 5] }, // Geodude
      { pokemonId: 27, weight: 30, min: 8, max: 10, period: 'sempre', herd: [4, 5] }, // Sandshrew
      { pokemonId: 66, weight: 30, min: 8, max: 10, period: 'sempre', herd: [4, 5] }, // Machop
      { pokemonId: 524, weight: 10, min: 8, max: 10, period: 'sempre', herd: [4, 4] }, // Roggenrola
    ],
  },
  {
    id: 'route_1',
    place: 'Rota 1',
    area: 'gramados da estrada',
    zones: 3,
    entries: [
      { pokemonId: 16, weight: 30, min: 2, max: 5, period: 'dia', herd: [2, 3] }, // Pidgey
      { pokemonId: 19, weight: 30, min: 2, max: 4, period: 'dia', herd: [2, 3] }, // Rattata
      { pokemonId: 161, weight: 10, min: 2, max: 5, period: 'dia', herd: [2, 2] }, // Sentret
      { pokemonId: 41, weight: 26.67, min: 2, max: 4, period: 'noite', herd: [2, 3] }, // Zubat
    ],
  },
  {
    id: 'route_13',
    place: 'Rota 13',
    area: 'gramado da estrada',
    zones: 1,
    entries: [
      { pokemonId: 16, weight: 16, min: 25, max: 27, period: 'dia', herd: [2, 3] }, // Pidgey
    ],
  },
  {
    id: 'route_13_grove',
    place: 'Rota 13',
    area: 'bosque',
    zones: 2,
    entries: [
      { pokemonId: 16, weight: 32, min: 25, max: 27, period: 'dia', herd: [2, 3] }, // Pidgey
      { pokemonId: 43, weight: 32, min: 22, max: 26, period: 'dia', herd: [2, 3] }, // Oddish
    ],
  },
  {
    id: 'route_14',
    place: 'Rota 14',
    area: 'gramados da estrada',
    zones: 1,
    entries: [
      { pokemonId: 69, weight: 28, min: 23, max: 26, period: 'dia', herd: [2, 3] }, // Bellsprout
      { pokemonId: 43, weight: 28, min: 23, max: 26, period: 'dia', herd: [2, 3] }, // Oddish
      { pokemonId: 69, weight: 27.5, min: 23, max: 26, period: 'noite', herd: [2, 3] }, // Bellsprout
    ],
  },
  {
    id: 'route_14_grove',
    place: 'Rota 14',
    area: 'bosque',
    zones: 3,
    entries: [
      { pokemonId: 43, weight: 28.57, min: 22, max: 26, period: 'dia', herd: [2, 3] }, // Oddish
      { pokemonId: 16, weight: 10, min: 27, max: 27, period: 'dia', herd: [2, 3] }, // Pidgey
    ],
  },
  {
    id: 'route_15',
    place: 'Rota 15',
    area: 'gramados da estrada',
    zones: 2,
    entries: [
      { pokemonId: 56, weight: 15.67, min: 27, max: 30, period: 'dia', herd: [2, 3] }, // Mankey
      { pokemonId: 19, weight: 15.67, min: 25, max: 27, period: 'dia', herd: [2, 3] }, // Rattata
    ],
  },
  {
    id: 'route_15_grove',
    place: 'Rota 15',
    area: 'bosque',
    zones: 1,
    entries: [
      { pokemonId: 16, weight: 30, min: 25, max: 27, period: 'dia', herd: [2, 3] }, // Pidgey
      { pokemonId: 43, weight: 30, min: 22, max: 26, period: 'dia', herd: [2, 3] }, // Oddish
    ],
  },
  {
    id: 'route_16',
    place: 'Rota 16',
    area: 'gramados da estrada',
    zones: 1,
    entries: [
      { pokemonId: 84, weight: 18.67, min: 18, max: 22, period: 'dia', herd: [2, 3] }, // Doduo
      { pokemonId: 21, weight: 18.67, min: 18, max: 22, period: 'dia', herd: [2, 3] }, // Spearow
    ],
  },
  {
    id: 'route_16_grove',
    place: 'Rota 16',
    area: 'bosque',
    zones: 2,
    entries: [
      { pokemonId: 84, weight: 29.67, min: 18, max: 22, period: 'dia', herd: [2, 3] }, // Doduo
      { pokemonId: 16, weight: 29.67, min: 18, max: 22, period: 'dia', herd: [2, 3] }, // Pidgey
    ],
  },
  {
    id: 'route_17',
    place: 'Rota 17',
    area: 'gramados da estrada',
    zones: 3,
    entries: [
      { pokemonId: 84, weight: 20, min: 24, max: 28, period: 'dia', herd: [2, 3] }, // Doduo
    ],
  },
  {
    id: 'route_17_grove',
    place: 'Rota 17',
    area: 'bosque',
    zones: 1,
    entries: [
      { pokemonId: 84, weight: 30, min: 24, max: 28, period: 'dia', herd: [2, 3] }, // Doduo
      { pokemonId: 21, weight: 30, min: 20, max: 22, period: 'dia', herd: [2, 3] }, // Spearow
    ],
  },
  {
    id: 'route_18',
    place: 'Rota 18',
    area: 'gramado da estrada',
    zones: 1,
    entries: [
      { pokemonId: 84, weight: 47, min: 24, max: 28, period: 'dia', herd: [2, 3] }, // Doduo
    ],
  },
  {
    id: 'route_18_grove',
    place: 'Rota 18',
    area: 'bosque',
    zones: 2,
    entries: [
      { pokemonId: 84, weight: 30, min: 24, max: 28, period: 'dia', herd: [2, 3] }, // Doduo
      { pokemonId: 21, weight: 30, min: 20, max: 22, period: 'dia', herd: [2, 3] }, // Spearow
    ],
  },
  {
    id: 'route_1_east',
    place: 'Rota 1',
    area: 'lado leste',
    zones: 1,
    entries: [
      { pokemonId: 16, weight: 18.67, min: 3, max: 5, period: 'dia', herd: [2, 3] }, // Pidgey
      { pokemonId: 19, weight: 18.67, min: 3, max: 5, period: 'dia', herd: [2, 3] }, // Rattata
      { pokemonId: 161, weight: 10, min: 3, max: 5, period: 'dia', herd: [2, 3] }, // Sentret
      { pokemonId: 396, weight: 10, min: 3, max: 5, period: 'dia', herd: [2, 3] }, // Starly
      { pokemonId: 41, weight: 30, min: 3, max: 5, period: 'noite', herd: [2, 3] }, // Zubat
      { pokemonId: 261, weight: 10, min: 3, max: 5, period: 'noite', herd: [2, 3] }, // Poochyena
    ],
  },
  {
    id: 'route_1_horda',
    place: 'Rota 1',
    area: 'Prado das Hordas',
    zones: 1,
    entries: [
      { pokemonId: 16, weight: 40, min: 3, max: 5, period: 'dia', herd: [4, 6] }, // Pidgey
      { pokemonId: 19, weight: 40, min: 3, max: 5, period: 'dia', herd: [4, 6] }, // Rattata
      { pokemonId: 161, weight: 10, min: 3, max: 5, period: 'dia', herd: [4, 6] }, // Sentret
      { pokemonId: 396, weight: 10, min: 3, max: 5, period: 'dia', herd: [4, 5] }, // Starly
      { pokemonId: 41, weight: 80, min: 3, max: 5, period: 'noite', herd: [4, 6] }, // Zubat
      { pokemonId: 163, weight: 10, min: 3, max: 5, period: 'noite', herd: [4, 5] }, // Hoothoot
      { pokemonId: 261, weight: 10, min: 3, max: 5, period: 'noite', herd: [4, 5] }, // Poochyena
    ],
  },
  {
    id: 'route_2',
    place: 'Rota 2',
    area: 'gramados da estrada',
    zones: 3,
    entries: [
      { pokemonId: 19, weight: 10, min: 2, max: 5, period: 'dia', herd: [2, 3] }, // Rattata
      { pokemonId: 43, weight: 33.33, min: 2, max: 5, period: 'noite', herd: [2, 3] }, // Oddish
    ],
  },
  {
    id: 'route_22',
    place: 'Rota 22',
    area: 'gramados da estrada',
    zones: 2,
    entries: [
      { pokemonId: 19, weight: 18.67, min: 2, max: 5, period: 'dia', herd: [2, 3] }, // Rattata
      { pokemonId: 56, weight: 18.67, min: 2, max: 5, period: 'dia', herd: [2, 3] }, // Mankey
      { pokemonId: 41, weight: 23.33, min: 2, max: 5, period: 'noite', herd: [2, 3] }, // Zubat
    ],
  },
  {
    id: 'route_23',
    place: 'Rota 23',
    area: 'gramados da estrada',
    zones: 4,
    entries: [
      { pokemonId: 56, weight: 16, min: 32, max: 34, period: 'dia', herd: [2, 3] }, // Mankey
      { pokemonId: 21, weight: 10, min: 32, max: 34, period: 'dia', herd: [2, 3] }, // Spearow
      { pokemonId: 56, weight: 22.67, min: 32, max: 34, period: 'noite', herd: [2, 3] }, // Mankey
      { pokemonId: 27, weight: 22.67, min: 32, max: 34, period: 'noite', herd: [2, 2] }, // Sandshrew
    ],
  },
  {
    id: 'route_24',
    place: 'Rota 24',
    area: 'gramados da estrada',
    zones: 2,
    entries: [
      { pokemonId: 19, weight: 25.33, min: 11, max: 13, period: 'dia', herd: [2, 3] }, // Rattata
      { pokemonId: 69, weight: 25.33, min: 12, max: 14, period: 'dia', herd: [2, 3] }, // Bellsprout
      { pokemonId: 69, weight: 50, min: 12, max: 14, period: 'noite', herd: [2, 3] }, // Bellsprout
      { pokemonId: 43, weight: 50, min: 12, max: 14, period: 'noite', herd: [2, 3] }, // Oddish
    ],
  },
  {
    id: 'route_25',
    place: 'Rota 25',
    area: 'gramados da estrada',
    zones: 2,
    entries: [
      { pokemonId: 19, weight: 27.33, min: 11, max: 13, period: 'dia', herd: [2, 3] }, // Rattata
      { pokemonId: 69, weight: 27.33, min: 12, max: 14, period: 'dia', herd: [2, 3] }, // Bellsprout
      { pokemonId: 69, weight: 50, min: 12, max: 14, period: 'noite', herd: [2, 3] }, // Bellsprout
      { pokemonId: 43, weight: 50, min: 12, max: 14, period: 'noite', herd: [2, 3] }, // Oddish
    ],
  },
  {
    id: 'route_25_promontorio',
    place: 'Rota 25',
    area: 'Promontório do Cabo',
    zones: 1,
    entries: [
      { pokemonId: 16, weight: 24, min: 13, max: 15, period: 'dia', herd: [2, 3] }, // Pidgey
      { pokemonId: 278, weight: 10, min: 13, max: 15, period: 'dia', herd: [2, 3] }, // Wingull
    ],
  },
  {
    id: 'route_25_promontorio_horda',
    place: 'Rota 25',
    area: 'Campo dos Ventos',
    zones: 1,
    entries: [
      { pokemonId: 16, weight: 80, min: 13, max: 15, period: 'dia', herd: [4, 6] }, // Pidgey
      { pokemonId: 278, weight: 10, min: 13, max: 15, period: 'dia', herd: [4, 6] }, // Wingull
      { pokemonId: 179, weight: 10, min: 13, max: 15, period: 'dia', herd: [4, 5] }, // Mareep
      { pokemonId: 43, weight: 90, min: 13, max: 15, period: 'noite', herd: [4, 5] }, // Oddish
      { pokemonId: 163, weight: 10, min: 13, max: 15, period: 'noite', herd: [4, 6] }, // Hoothoot
    ],
  },
  {
    id: 'route_2_grove',
    place: 'Rota 2',
    area: 'bosques',
    zones: 1,
    entries: [
      { pokemonId: 10, weight: 40, min: 3, max: 5, period: 'dia', herd: [2, 3] }, // Caterpie
      { pokemonId: 13, weight: 40, min: 3, max: 5, period: 'dia', herd: [2, 3] }, // Weedle
      { pokemonId: 10, weight: 30, min: 3, max: 5, period: 'noite', herd: [2, 3] }, // Caterpie
      { pokemonId: 13, weight: 30, min: 3, max: 5, period: 'noite', herd: [2, 3] }, // Weedle
    ],
  },
  {
    id: 'route_2_prado',
    place: 'Rota 2',
    area: 'Prado do Riacho',
    zones: 1,
    entries: [
      { pokemonId: 16, weight: 18.67, min: 5, max: 7, period: 'dia', herd: [2, 3] }, // Pidgey
      { pokemonId: 19, weight: 18.67, min: 5, max: 7, period: 'dia', herd: [2, 3] }, // Rattata
      { pokemonId: 41, weight: 45, min: 5, max: 7, period: 'noite', herd: [2, 3] }, // Zubat
    ],
  },
  {
    id: 'route_2_prado_horda',
    place: 'Rota 2',
    area: 'Rebanhos do Prado',
    zones: 1,
    entries: [
      { pokemonId: 29, weight: 30, min: 5, max: 7, period: 'dia', herd: [4, 5] }, // Nidoran F
      { pokemonId: 32, weight: 30, min: 5, max: 7, period: 'dia', herd: [4, 5] }, // Nidoran M
      { pokemonId: 21, weight: 30, min: 5, max: 7, period: 'dia', herd: [4, 6] }, // Spearow
      { pokemonId: 16, weight: 10, min: 5, max: 7, period: 'dia', herd: [4, 6] }, // Pidgey
      { pokemonId: 41, weight: 90, min: 5, max: 7, period: 'noite', herd: [4, 6] }, // Zubat
      { pokemonId: 163, weight: 10, min: 5, max: 7, period: 'noite', herd: [4, 5] }, // Hoothoot
    ],
  },
  {
    id: 'route_3_sope',
    place: 'Rota 3',
    area: 'Trilha do Sopé',
    zones: 1,
    entries: [
      { pokemonId: 21, weight: 17.33, min: 8, max: 10, period: 'dia', herd: [2, 3] }, // Spearow
      { pokemonId: 19, weight: 10, min: 8, max: 10, period: 'dia', herd: [2, 3] }, // Rattata
      { pokemonId: 41, weight: 30, min: 8, max: 10, period: 'noite', herd: [2, 3] }, // Zubat
    ],
  },
  {
    id: 'route_3_sope_horda',
    place: 'Rota 3',
    area: 'Campo do Sopé',
    zones: 1,
    entries: [
      { pokemonId: 21, weight: 30, min: 8, max: 10, period: 'dia', herd: [4, 6] }, // Spearow
      { pokemonId: 56, weight: 30, min: 8, max: 10, period: 'dia', herd: [4, 5] }, // Mankey
      { pokemonId: 27, weight: 30, min: 8, max: 10, period: 'dia', herd: [4, 5] }, // Sandshrew
      { pokemonId: 19, weight: 10, min: 8, max: 10, period: 'dia', herd: [4, 6] }, // Rattata
      { pokemonId: 41, weight: 50, min: 8, max: 10, period: 'noite', herd: [4, 6] }, // Zubat
      { pokemonId: 23, weight: 50, min: 8, max: 10, period: 'noite', herd: [4, 5] }, // Ekans
    ],
  },
  {
    id: 'route_4',
    place: 'Rota 4',
    area: 'gramados da estrada',
    zones: 3,
    entries: [
      { pokemonId: 19, weight: 33.33, min: 8, max: 12, period: 'dia', herd: [2, 3] }, // Rattata
      { pokemonId: 27, weight: 33.33, min: 6, max: 12, period: 'dia', herd: [2, 3] }, // Sandshrew
      { pokemonId: 109, weight: 50, min: 8, max: 12, period: 'noite', herd: [2, 3] }, // Koffing
    ],
  },
  {
    id: 'route_4_vale',
    place: 'Rota 4',
    area: 'Vale Inferior',
    zones: 1,
    entries: [
      { pokemonId: 19, weight: 20.67, min: 10, max: 12, period: 'dia', herd: [2, 3] }, // Rattata
      { pokemonId: 16, weight: 20.67, min: 10, max: 12, period: 'dia', herd: [2, 3] }, // Pidgey
      { pokemonId: 161, weight: 10, min: 10, max: 12, period: 'dia', herd: [2, 3] }, // Sentret
    ],
  },
  {
    id: 'route_4_vale_horda',
    place: 'Rota 4',
    area: 'Campo do Vale',
    zones: 1,
    entries: [
      { pokemonId: 19, weight: 40, min: 10, max: 12, period: 'dia', herd: [4, 6] }, // Rattata
      { pokemonId: 16, weight: 40, min: 10, max: 12, period: 'dia', herd: [4, 6] }, // Pidgey
      { pokemonId: 161, weight: 10, min: 10, max: 12, period: 'dia', herd: [4, 6] }, // Sentret
      { pokemonId: 263, weight: 10, min: 10, max: 12, period: 'dia', herd: [4, 5] }, // Zigzagoon
      { pokemonId: 23, weight: 90, min: 10, max: 12, period: 'noite', herd: [4, 5] }, // Ekans
      { pokemonId: 163, weight: 10, min: 10, max: 12, period: 'noite', herd: [4, 6] }, // Hoothoot
    ],
  },
  {
    id: 'route_5',
    place: 'Rota 5',
    area: 'gramados da estrada',
    zones: 2,
    entries: [
      { pokemonId: 16, weight: 30, min: 13, max: 16, period: 'dia', herd: [2, 3] }, // Pidgey
      { pokemonId: 52, weight: 30, min: 10, max: 16, period: 'dia', herd: [2, 3] }, // Meowth
      { pokemonId: 16, weight: 33.33, min: 13, max: 16, period: 'noite', herd: [2, 3] }, // Pidgey
      { pokemonId: 52, weight: 33.33, min: 10, max: 16, period: 'noite', herd: [2, 3] }, // Meowth
    ],
  },
  {
    id: 'route_5_pasto',
    place: 'Rota 5',
    area: 'Pastagens da Creche Pokémon',
    zones: 1,
    entries: [
      { pokemonId: 179, weight: 20.67, min: 14, max: 16, period: 'dia', herd: [2, 3] }, // Mareep
      { pokemonId: 84, weight: 20.67, min: 14, max: 16, period: 'dia', herd: [2, 3] }, // Doduo
      { pokemonId: 16, weight: 10, min: 14, max: 16, period: 'dia', herd: [2, 3] }, // Pidgey
    ],
  },
  {
    id: 'route_5_pasto_horda',
    place: 'Rota 5',
    area: 'Campo das Ovelhas',
    zones: 1,
    entries: [
      { pokemonId: 179, weight: 33.33, min: 14, max: 16, period: 'dia', herd: [4, 6] }, // Mareep
      { pokemonId: 84, weight: 33.33, min: 14, max: 16, period: 'dia', herd: [4, 5] }, // Doduo
      { pokemonId: 52, weight: 33.33, min: 14, max: 16, period: 'dia', herd: [4, 6] }, // Meowth
      { pokemonId: 43, weight: 90, min: 14, max: 16, period: 'noite', herd: [4, 6] }, // Oddish
      { pokemonId: 228, weight: 10, min: 15, max: 17, period: 'noite', herd: [4, 5] }, // Houndour
    ],
  },
  {
    id: 'safari_vale_manada',
    place: 'Zona Safari · Vale da Grande Travessia',
    area: 'manada',
    zones: 1,
    safari: true,
    entries: [
      { pokemonId: 84, weight: 80, min: 26, max: 28, period: 'sempre', herd: [3, 4] }, // Doduo
      { pokemonId: 128, weight: 10, min: 26, max: 30, period: 'sempre', herd: [3, 5] }, // Tauros
      { pokemonId: 111, weight: 10, min: 26, max: 28, period: 'sempre', herd: [2, 3] }, // Rhyhorn
    ],
  },
  {
    id: 'safari_vale_planicie',
    place: 'Zona Safari · Vale da Grande Travessia',
    area: 'planície',
    zones: 1,
    safari: true,
    entries: [
      { pokemonId: 128, weight: 4, min: 26, max: 30, period: 'sempre', herd: [2, 3] }, // Tauros
    ],
  },
  {
    id: 'viridian_city',
    place: 'Cidade de Viridian',
    area: 'gramados da cidade',
    zones: 2,
    entries: [
      { pokemonId: 19, weight: 40, min: 3, max: 5, period: 'dia', herd: [2, 3] }, // Rattata
      { pokemonId: 43, weight: 48, min: 3, max: 5, period: 'noite', herd: [2, 3] }, // Oddish
    ],
  },
  {
    id: 'viridian_forest_enxame',
    place: 'Floresta de Viridian',
    area: 'Clareira do Enxame',
    zones: 1,
    entries: [
      { pokemonId: 13, weight: 70, min: 4, max: 6, period: 'dia', herd: [4, 6] }, // Weedle
      { pokemonId: 415, weight: 10, min: 5, max: 7, period: 'dia', herd: [4, 6] }, // Combee
      { pokemonId: 265, weight: 10, min: 4, max: 6, period: 'dia', herd: [4, 6] }, // Wurmple
      { pokemonId: 165, weight: 10, min: 4, max: 6, period: 'dia', herd: [4, 5] }, // Ledyba
      { pokemonId: 48, weight: 50, min: 5, max: 7, period: 'noite', herd: [4, 6] }, // Venonat
      { pokemonId: 41, weight: 50, min: 5, max: 7, period: 'noite', herd: [4, 6] }, // Zubat
    ],
  },
];

const eligible = (entry, period) =>
  period === 'all' || entry.period === period || entry.period === 'sempre';

/** Registros elegíveis de uma tabela num horário, com participação e chance Alfa. */
export function alphaTableEntries(table, period = 'dia') {
  const entries = (table?.entries ?? []).filter((entry) => eligible(entry, period));
  const totalWeight = entries.reduce((sum, entry) => sum + entry.weight, 0);
  return entries
    .map((entry) => {
      const tableShare = totalWeight > 0 ? entry.weight / totalWeight : 0;
      return {
        ...entry,
        tableId: table.id,
        place: table.place,
        area: table.area,
        zones: table.zones ?? 1,
        safari: table.safari === true,
        huntPeriod: period,
        tableShare,
        alphaChance: tableShare * ALPHA_CHANCE,
        alphaLevelMin: Math.min(100, entry.min + ALPHA_LEVEL_BONUS[0]),
        alphaLevelMax: Math.min(100, entry.max + ALPHA_LEVEL_BONUS[1]),
      };
    })
    .sort((a, b) => b.alphaChance - a.alphaChance || a.pokemonId - b.pokemonId);
}

/** Todas as rotas conhecidas para uma espécie, da maior para a menor chance por manada. */
export function alphaRoutesForSpecies(pokemonId, period = 'all') {
  const periods = period === 'all' ? ['dia', 'noite'] : [period];
  const routes = [];
  for (const huntPeriod of periods) {
    for (const table of ALPHA_HORDE_TABLES) {
      const entry = alphaTableEntries(table, huntPeriod).find(
        (candidate) => candidate.pokemonId === Number(pokemonId),
      );
      if (entry) routes.push(entry);
    }
  }
  return routes.sort(
    (a, b) =>
      b.alphaChance - a.alphaChance ||
      b.zones - a.zones ||
      a.place.localeCompare(b.place, 'pt-BR') ||
      a.huntPeriod.localeCompare(b.huntPeriod, 'pt-BR'),
  );
}

/** IDs das espécies que aparecem nas tabelas de horda/manada conhecidas. */
export function alphaSpeciesIds() {
  return [
    ...new Set(ALPHA_HORDE_TABLES.flatMap((table) => table.entries.map((e) => e.pokemonId))),
  ].sort((a, b) => a - b);
}

/** Chance de pelo menos um Alfa em N manadas independentes. */
export function alphaCumulative(groups, perGroup = ALPHA_CHANCE) {
  const total = Math.max(0, Math.floor(Number(groups)) || 0);
  if (!total || !(perGroup > 0)) return 0;
  if (perGroup >= 1) return 1;
  return Math.min(1, Math.max(0, -Math.expm1(total * Math.log1p(-perGroup))));
}

/** Manadas necessárias para atingir uma chance acumulada alvo. */
export function alphaGroupsFor(target, perGroup = ALPHA_CHANCE) {
  if (!(target > 0 && target < 1) || !(perGroup > 0)) return null;
  if (perGroup >= 1) return 1;
  return Math.max(1, Math.ceil(Math.log1p(-target) / Math.log1p(-perGroup)));
}

/**
 * Tempo estimado de caça (minutos) para uma chance por manada, a partir do
 * ciclo médio de uma zona. `zones` multiplica as manadas por hora (patrulha).
 * Estimativa do ciclo do código, não garantia: deslocamento, batalhas e
 * manadas que falham no sorteio atrasam a caça real.
 */
export function alphaHuntMinutes(perGroup = ALPHA_CHANCE, { zones = 1, target = null } = {}) {
  if (!(perGroup > 0)) return null;
  const groupsPerHour = ALPHA_GROUPS_PER_HOUR * Math.max(1, zones);
  const groups = target == null ? 1 / perGroup : alphaGroupsFor(target, perGroup);
  if (groups == null) return null;
  return (groups / groupsPerHour) * 60;
}
