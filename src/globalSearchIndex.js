// Índice da busca global, montado sob demanda (import dinâmico) para não
// pesar o carregamento inicial: catálogos de golpes/itens e adversários só
// entram no pacote quando a pessoa abre a busca pela primeira vez.
import { pokemon } from './pokedex.js';
import { typeNames } from './lib.js';
import { normalizeGuideText } from './guideCatalogue.js';
import { movesGuide, itemsGuide } from './data/pba-guides.js';
import { pbaLeaders } from './data/pba-leaders.js';
import { mapNodes } from './data/kanto-map.js';
import gameCatalogues from './data/pba-game-catalogues.json' with { type: 'json' };
import battles from './data/pue-battle-rosters.json' with { type: 'json' };
import gymTeams from './data/pue-gym-teams.json' with { type: 'json' };
import { ballEnglishName } from './ballNames.js';

const pad = (id) => String(id).padStart(3, '0');
const movePtNames = new Map(
  movesGuide.entries.map((move) => [normalizeGuideText(move.name), move.portugueseName]),
);
const itemPtNames = new Map(
  itemsGuide.entries.map((item) => [normalizeGuideText(item.name), item.portugueseName]),
);
const moveById = new Map(gameCatalogues.moves.map((move) => [move.id, move]));
const typeLabel = (type) =>
  type && type !== 'none' ? (typeNames[type[0].toUpperCase() + type.slice(1)] ?? type) : null;
const categoryLabel = { physical: 'Físico', special: 'Especial', status: 'Status' };

const pokemonEntries = pokemon.map((entry) => ({
  id: `pokemon-${entry.id}`,
  kind: 'pokemon',
  title: entry.name,
  subtitle: `#${pad(entry.id)} · ${entry.types.map((type) => typeNames[type] ?? type).join(' / ')}`,
  keywords: `${pad(entry.id)} ${entry.id} ${entry.types.map((type) => typeNames[type] ?? type).join(' ')} pokemon pokedex`,
  pokemonId: entry.id,
}));

const moveEntries = gameCatalogues.moves.map((move) => {
  const portugueseName = movePtNames.get(normalizeGuideText(move.name)) || '';
  return {
    id: `move-${move.id}`,
    kind: 'move',
    title: portugueseName && portugueseName !== move.name ? portugueseName : move.name,
    subtitle: [
      typeLabel(move.type),
      categoryLabel[move.category],
      portugueseName && portugueseName !== move.name ? move.name : null,
    ]
      .filter(Boolean)
      .join(' · '),
    keywords: `${move.name} ${portugueseName} golpe ataque`,
    route: `moves?q=${encodeURIComponent(move.name)}`,
  };
});

const itemEntries = gameCatalogues.items.map((item) => {
  const taught = item.effect?.teach ? moveById.get(item.effect.teach) : null;
  // Bolas: nome EN nos dois idiomas (ballNames.js), como no catálogo;
  // o subtítulo PT some (nome igual ao título) e sobra "Item". O nome
  // PT antigo fica só nas keywords, como apelido oculto da busca.
  const ptAlias = item.guideNamePt || itemPtNames.get(normalizeGuideText(item.name)) || '';
  const portugueseName = ballEnglishName(item.id) || ptAlias;
  const tmNumber = item.id.match(/^tm(\d+)$/)?.[1];
  return {
    id: `item-${item.id}`,
    kind: 'item',
    title: item.name,
    subtitle: taught
      ? `TM · ensina ${movePtNames.get(normalizeGuideText(taught.name)) || taught.name}`
      : portugueseName && portugueseName !== item.name
        ? portugueseName
        : 'Item',
    keywords: [
      item.name,
      portugueseName,
      ptAlias,
      taught?.name,
      taught ? movePtNames.get(normalizeGuideText(taught.name)) : null,
      tmNumber ? `tm${tmNumber} tm ${tmNumber} maquina tecnica` : 'item',
    ]
      .filter(Boolean)
      .join(' '),
    route: `items?q=${encodeURIComponent(item.name)}`,
  };
});

const placeKindLabels = {
  city: 'Cidade',
  town: 'Cidade',
  route: 'Rota',
  cave: 'Caverna',
  forest: 'Floresta',
  poi: 'Ponto de interesse',
};
const placeEntries = mapNodes.map((node) => ({
  id: `place-${node.id}`,
  kind: 'place',
  title: node.name,
  subtitle: [placeKindLabels[node.kind] ?? 'Lugar', node.pt !== node.name ? node.pt : null]
    .filter(Boolean)
    .join(' · '),
  keywords: `${node.name} ${node.pt ?? ''} ${(node.aliases ?? []).join(' ')} lugar mapa zona`,
  route: `map/place/${node.id}`,
}));

function trainerEntries() {
  const entries = [];
  const seen = new Set();
  const add = (entry) => {
    const key = `${entry.route}|${entry.title.toLowerCase()}`;
    if (seen.has(key)) return;
    seen.add(key);
    entries.push(entry);
  };
  // Líderes de ginásio: nome clássico e nome da História PUE (Lia, Janine…).
  for (const leader of pbaLeaders) {
    const source =
      gymTeams[{ lt_surge: 'surge', giovanni: 'giovanni_gym' }[leader.id] ?? leader.id];
    const storyName = source?.storyName || leader.pueStoryTrainerName;
    add({
      id: `trainer-gym-${leader.id}`,
      kind: 'trainer',
      title: storyName && storyName !== leader.name ? storyName : leader.name,
      subtitle: `Líder de ginásio · Insígnia ${leader.badge} · ${leader.city}`,
      keywords: `${leader.name} ${storyName ?? ''} lider ginasio insignia ${leader.badge} ${leader.city}`,
      route: `leaders?tab=gyms&q=${encodeURIComponent(storyName || leader.name)}`,
    });
  }
  // Adversários das facções e áreas expandidas, agrupando registros iguais
  // (ex.: dezenas de "Grunt" da Equipe Rocket viram um resultado só).
  const enemyGroups = new Map();
  for (const enemy of battles.enemies) {
    const key = `${enemy.name}|${enemy.faction}`;
    const group = enemyGroups.get(key) ?? { ...enemy, count: 0, areas: new Set() };
    group.count += 1;
    if (enemy.area) group.areas.add(enemy.area);
    enemyGroups.set(key, group);
  }
  for (const group of enemyGroups.values()) {
    const faction = battles.factionLabels[group.faction] ?? 'Adversário';
    add({
      id: `trainer-enemy-${group.id}`,
      kind: 'trainer',
      title: group.name,
      subtitle: `${faction}${group.count > 1 ? ` · ${group.count} registros` : ''}`,
      keywords: `${group.name} ${faction} ${[...group.areas].join(' ')} treinador adversario`,
      route: `leaders?tab=enemies&q=${encodeURIComponent(group.name)}`,
    });
  }
  for (const rival of [...battles.rivals.story, ...battles.rivals.original]) {
    add({
      id: `trainer-rival-${rival.id}`,
      kind: 'trainer',
      title: rival.name,
      subtitle: 'Rival',
      keywords: `${rival.name} rival treinador`,
      route: `leaders?tab=rivals&q=${encodeURIComponent(rival.name)}`,
    });
  }
  const leaguePeople = [
    ...battles.league.story.entrants,
    ...battles.league.story.exams,
    battles.league.story.champion,
    ...battles.league.elite,
  ];
  for (const person of leaguePeople) {
    if (!person?.name) continue;
    add({
      id: `trainer-league-${person.id ?? person.name}`,
      kind: 'trainer',
      title: person.name,
      subtitle: 'Liga Pokémon',
      keywords: `${person.name} liga elite campeao treinador`,
      route: `leaders?tab=elite&q=${encodeURIComponent(person.name)}`,
    });
  }
  for (const appearance of battles.appearances) {
    add({
      id: `trainer-appearance-${appearance.name}`,
      kind: 'trainer',
      title: appearance.name,
      subtitle: `Equipe Galáctica · ${appearance.area}`,
      keywords: `${appearance.name} equipe galactica ${appearance.area} treinador`,
      route: `leaders?tab=enemies&q=${encodeURIComponent(appearance.name)}`,
    });
  }
  return entries;
}

const toolEntries = [
  ['pokedex', 'Pokédex', 'Pokémon capturados e vistos', 'pokedex pokemon lista nacional'],
  ['map', 'Mapa de encontros', 'Onde encontrar cada Pokémon', 'mapa encontros lugares rotas'],
  ['roteiro', 'Roteiro de captura', 'Alvos e ordem de captura', 'roteiro captura alvo'],
  [
    'agua',
    'Pesca e nadadores',
    'Varas, faixas e Pokémon da água',
    'pesca nadadores vara agua feebas',
  ],
  [
    'guide',
    'Guia da jornada',
    'História, capítulos e segredos',
    'guia jornada historia capitulos segredos pedidos',
  ],
  [
    'leaders',
    'Líderes e adversários',
    'Ginásios, Elite e facções',
    'lideres adversarios ginasio elite rocket galactica',
  ],
  [
    'team',
    'Montador de equipe',
    'Monte e compartilhe sua equipe',
    'montador equipe time compartilhar',
  ],
  [
    'tools',
    'Ferramentas de batalha',
    'Simulador de dano e cenários',
    'simulador batalha dano ferramentas cenario',
  ],
  ['moves', 'Golpes', 'Catálogo de golpes do PUE', 'golpes ataques catalogo'],
  [
    'items',
    'Itens',
    'Itens e TMs, com onde encontrar',
    'itens tms maquinas tecnicas onde encontrar',
  ],
  ['breeding', 'PokeCriação', 'Creche, ovos e herança', 'pokecriacao creche ovos breeding filhote'],
  [
    'breeding/ovos',
    'Grupos de ovo',
    'Os 15 Egg Groups, compatibilidade e quem não gera ovo',
    'grupos de ovo egg groups criacao compatibilidade ditto monstro campo fada amorfo nao poe ovos lendario bebe',
  ],
  ['shiny', 'Caça Shiny', 'Alvos e contadores de shiny', 'caca shiny brilhante contador'],
  [
    'odds',
    'Calculadora de odds',
    'Chance de shiny, pesca e captura',
    'odds probabilidade chance calculadora shiny pesca captura',
  ],
  ['feebas', 'Pontos de Feebas', 'Onde pescar Feebas', 'feebas milotic pontos'],
  ['quiz', 'Quem é esse Pokémon?', 'Quiz de silhuetas', 'quiz quem e esse pokemon jogo'],
  [
    'trainer',
    'Meu treinador',
    'Cartão, insígnias e progresso',
    'meu treinador cartao insignias progresso save',
  ],
  [
    'pos-liga',
    'Depois da Liga',
    'Pós-jogo: Mewtwo, revanches, chefes e Santuário Lunar',
    'depois da liga pos jogo posgame mewtwo santuario lunar revanche bruno lance ovos aves campeao hall da fama',
  ],
  [
    'montarias',
    'Guia de Montarias',
    'As 75 montarias: velocidade, terreno e desbloqueio por insígnia',
    'montarias montaria montar guia velocidade terra agua voo arcanine dragonite gyarados insignia alma vulcao fuchsia cinnabar',
  ],
  [
    'ditto',
    'Ditto disfarçado',
    'Onde o Ditto aparece disfarçado, quais disfarces ele usa e como revelar',
    'ditto disfarcado disfarce furtivo inedito entei raikou suicune shiny falso caverna cerulean rota 13 rota 14',
  ],
  [
    'treinamento',
    'Locais de treinamento por tipo',
    'Onde treinar cada tipo: locais ordenados por rendimento, encontros fracos e perigo',
    'treinamento treinar tipo locais xp nivel usina energia terra pedra mill hill galeford pesca vara',
  ],
  [
    'profissoes',
    'Profissões',
    'As 8 profissões e a Mesa de Profissões: receitas, materiais, Fornecedor e XP',
    'profissoes profissao mesa fabricar receita materiais mineracao botanica tecnico boticario artesao geneticista culinaria pesca fornecedor encomendas xp',
  ],
  [
    'trainer/diario',
    'Diário da jornada',
    'Registros da sua jornada',
    'diario jornada registros progresso',
  ],
  [
    'trainer/personalizar',
    'Personalizar treinador',
    'Nome, avatar, importar save e backup',
    'personalizar treinador avatar nome importar save backup progresso',
  ],
  [
    'trainer/creche',
    'Creche e Talentos',
    'Casal da creche e talentos',
    'creche talentos casal ovo',
  ],
  ['favorites', 'Meus favoritos', 'Pokémon favoritados', 'favoritos preferidos'],
].map(([route, title, subtitle, keywords]) => ({
  id: `tool-${route}`,
  kind: 'tool',
  title,
  subtitle,
  keywords: `${title} ${keywords} ferramenta pagina`,
  route,
}));

let cached = null;
export function globalSearchEntries() {
  cached ??= [
    ...pokemonEntries,
    ...moveEntries,
    ...itemEntries,
    ...placeEntries,
    ...trainerEntries(),
    ...toolEntries,
  ];
  return cached;
}
