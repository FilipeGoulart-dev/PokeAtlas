// Localizador Alfa do PokéAtlas.
//
// Mecanismo reverificado ao vivo em arena_advanced/alfa.gd do PUE 1.0.9
// (20/12/2026, PC do Filipe ligado):
// somente o primeiro corpo (líder) de uma manada/horda com 2+ Pokémon pode
// nascer Alfa, com UM_EM = 25. O Alfa fica 1,4× maior, ganha aura vermelha
// pulsante e etiqueta ALFA, recebe 3 IVs perfeitos e +5 a +8 níveis sobre o
// nível sorteado pela zona (teto 100). Solitário, surto, treinador, presente,
// inicial, ovo, encontro fixo e lendário nunca são Alfa; ovo não herda.
//
// As tabelas abaixo são as 10 tabelas de horda/manada lidas ao vivo dos
// arquivos do PUE 1.0.9 em 20/12/2026 (data/encounters/*_horda.json e
// safari_vale_manada.json): 50 registros e 31 espécies. Elas mudaram desde
// o dataset 1.0.3 da wiki (pesos normalizados; Cerulean perdeu Wingull e
// Oddish; no Safári, Doduo lidera com 80 e Tauros caiu para 10). O peso é
// relativo dentro da tabela e do horário elegível: a participação da espécie
// é peso / soma dos pesos daquele horário. Todas as tabelas têm rate 21,
// mas quem repõe manada é spawn_zone.gd: abaixo do teto de manadas do campo
// (max_herds da zona), uma nova manada nasce após 8 a 12 s. Como o teto e o
// tempo de visita variam por campo, o ranking segue por manada gerada.

export const ALPHA_ONE_IN = 25;
export const ALPHA_CHANCE = 1 / ALPHA_ONE_IN;
export const ALPHA_LEVEL_BONUS = [5, 8];
export const ALPHA_TABLE_SOURCE = {
  mechanismVersion: '1.0.9',
  encounterVersion: '1.0.9',
  extractedAt: '2026-12-20',
};

export const ALPHA_HORDE_TABLES = [
  {
    id: 'route_1_horda',
    place: 'Rota 1',
    area: 'Prado das Hordas',
    entries: [
      { pokemonId: 16, weight: 40, min: 3, max: 5, period: 'dia' }, // Pidgey
      { pokemonId: 19, weight: 40, min: 3, max: 5, period: 'dia' }, // Rattata
      { pokemonId: 161, weight: 10, min: 3, max: 5, period: 'dia' }, // Sentret
      { pokemonId: 396, weight: 10, min: 3, max: 5, period: 'dia' }, // Starly
      { pokemonId: 41, weight: 80, min: 3, max: 5, period: 'noite' }, // Zubat
      { pokemonId: 163, weight: 10, min: 3, max: 5, period: 'noite' }, // Hoothoot
      { pokemonId: 261, weight: 10, min: 3, max: 5, period: 'noite' }, // Poochyena
    ],
  },
  {
    id: 'route_2_prado_horda',
    place: 'Rota 2',
    area: 'Rebanhos do Prado',
    entries: [
      { pokemonId: 16, weight: 10, min: 5, max: 7, period: 'dia' }, // Pidgey
      { pokemonId: 21, weight: 30, min: 5, max: 7, period: 'dia' }, // Spearow
      { pokemonId: 29, weight: 30, min: 5, max: 7, period: 'dia' }, // Nidoran♀
      { pokemonId: 32, weight: 30, min: 5, max: 7, period: 'dia' }, // Nidoran♂
      { pokemonId: 41, weight: 90, min: 5, max: 7, period: 'noite' }, // Zubat
      { pokemonId: 163, weight: 10, min: 5, max: 7, period: 'noite' }, // Hoothoot
    ],
  },
  {
    id: 'old_woods_horda',
    place: 'Floresta de Viridian',
    area: 'Clareira dos Cervos',
    entries: [
      { pokemonId: 43, weight: 86, min: 6, max: 8, period: 'dia' }, // Oddish
      { pokemonId: 190, weight: 4, min: 6, max: 9, period: 'dia' }, // Aipom
      { pokemonId: 234, weight: 10, min: 7, max: 9, period: 'dia' }, // Stantler
      { pokemonId: 41, weight: 50, min: 6, max: 8, period: 'noite' }, // Zubat
      { pokemonId: 92, weight: 50, min: 7, max: 9, period: 'noite' }, // Gastly
    ],
  },
  {
    id: 'pewter_pedreira_horda',
    place: 'Cidade de Pewter',
    area: 'Piso da Pedreira',
    entries: [
      { pokemonId: 27, weight: 30, min: 8, max: 10, period: 'sempre' }, // Sandshrew
      { pokemonId: 66, weight: 30, min: 8, max: 10, period: 'sempre' }, // Machop
      { pokemonId: 74, weight: 30, min: 8, max: 10, period: 'sempre' }, // Geodude
      { pokemonId: 524, weight: 10, min: 8, max: 10, period: 'sempre' }, // Roggenrola
    ],
  },
  {
    id: 'route_3_sope_horda',
    place: 'Rota 3',
    area: 'Campo do Sopé',
    entries: [
      { pokemonId: 19, weight: 10, min: 8, max: 10, period: 'dia' }, // Rattata
      { pokemonId: 21, weight: 30, min: 8, max: 10, period: 'dia' }, // Spearow
      { pokemonId: 27, weight: 30, min: 8, max: 10, period: 'dia' }, // Sandshrew
      { pokemonId: 56, weight: 30, min: 8, max: 10, period: 'dia' }, // Mankey
      { pokemonId: 23, weight: 50, min: 8, max: 10, period: 'noite' }, // Ekans
      { pokemonId: 41, weight: 50, min: 8, max: 10, period: 'noite' }, // Zubat
    ],
  },
  {
    id: 'route_4_vale_horda',
    place: 'Rota 4',
    area: 'Campo do Vale',
    entries: [
      { pokemonId: 16, weight: 40, min: 10, max: 12, period: 'dia' }, // Pidgey
      { pokemonId: 19, weight: 40, min: 10, max: 12, period: 'dia' }, // Rattata
      { pokemonId: 161, weight: 10, min: 10, max: 12, period: 'dia' }, // Sentret
      { pokemonId: 263, weight: 10, min: 10, max: 12, period: 'dia' }, // Zigzagoon
      { pokemonId: 23, weight: 90, min: 10, max: 12, period: 'noite' }, // Ekans
      { pokemonId: 163, weight: 10, min: 10, max: 12, period: 'noite' }, // Hoothoot
    ],
  },
  {
    id: 'cerulean_juncos_horda',
    place: 'Cidade de Cerulean',
    area: 'Margem dos Juncos · hordas',
    entries: [
      { pokemonId: 54, weight: 90, min: 12, max: 14, period: 'dia' }, // Psyduck
      { pokemonId: 399, weight: 10, min: 12, max: 14, period: 'dia' }, // Bidoof
      { pokemonId: 194, weight: 100, min: 12, max: 14, period: 'noite' }, // Wooper
    ],
  },
  {
    id: 'route_5_pasto_horda',
    place: 'Rota 5',
    area: 'Campo das Ovelhas',
    entries: [
      { pokemonId: 52, weight: 33.33, min: 14, max: 16, period: 'dia' }, // Meowth
      { pokemonId: 84, weight: 33.33, min: 14, max: 16, period: 'dia' }, // Doduo
      { pokemonId: 179, weight: 33.33, min: 14, max: 16, period: 'dia' }, // Mareep
      { pokemonId: 43, weight: 90, min: 14, max: 16, period: 'noite' }, // Oddish
      { pokemonId: 228, weight: 10, min: 15, max: 17, period: 'noite' }, // Houndour
    ],
  },
  {
    id: 'route_25_promontorio_horda',
    place: 'Rota 25',
    area: 'Campo dos Ventos',
    entries: [
      { pokemonId: 16, weight: 80, min: 13, max: 15, period: 'dia' }, // Pidgey
      { pokemonId: 179, weight: 10, min: 13, max: 15, period: 'dia' }, // Mareep
      { pokemonId: 278, weight: 10, min: 13, max: 15, period: 'dia' }, // Wingull
      { pokemonId: 43, weight: 90, min: 13, max: 15, period: 'noite' }, // Oddish
      { pokemonId: 163, weight: 10, min: 13, max: 15, period: 'noite' }, // Hoothoot
    ],
  },
  {
    id: 'safari_vale_manada',
    place: 'Zona Safari · Vale da Grande Travessia',
    area: 'Manadas da planície',
    safari: true,
    entries: [
      { pokemonId: 84, weight: 80, min: 26, max: 28, period: 'sempre' }, // Doduo
      { pokemonId: 111, weight: 10, min: 26, max: 28, period: 'sempre' }, // Rhyhorn
      { pokemonId: 128, weight: 10, min: 26, max: 30, period: 'sempre' }, // Tauros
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
