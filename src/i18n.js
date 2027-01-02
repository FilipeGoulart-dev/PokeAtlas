import { getAtlasStorage } from './atlasStorage.js';
// Internacionalização do PokéAtlas (PT-BR padrão, EN opcional).
//
// Arquitetura: o português continua sendo a língua-fonte da interface e dos
// datasets. O dicionário em `i18n-en.js` mapeia cada texto PT-BR exibido para
// a tradução em inglês; quando o idioma é EN, um observador traduz os nós de
// texto e atributos acessíveis conforme o React renderiza (inclusive páginas
// sob demanda e modais). Trocar de idioma recarrega a página preservando a
// rota (hash), então nenhum link existente muda e o PT-BR volta intacto.
//
// Para traduzir textos novos: adicione a entrada PT→EN em `i18n-en.js`.
// Textos dinâmicos (com números/nomes no meio) são cobertos pelas regras de
// padrão abaixo. Textos futuros sem tradução usam a língua-fonte.
// O dicionário completo é carregado sob demanda, só na versão em inglês,
// para não pesar o carregamento de quem usa PT-BR.
let EN_DICTIONARY = {};

export const LANG_KEY = 'pokeatlas-lang';
export const SUPPORTED_LANGS = ['pt-BR', 'en'];

export function normalizeLang(value) {
  return value === 'en' ? 'en' : 'pt-BR';
}

export function getStoredLang(storage) {
  try {
    const store = storage ?? getAtlasStorage();
    return normalizeLang(store?.getItem(LANG_KEY));
  } catch {
    return 'pt-BR';
  }
}

export function setStoredLang(lang, storage) {
  try {
    const store = storage ?? getAtlasStorage();
    store?.setItem(LANG_KEY, normalizeLang(lang));
  } catch {
    // Sem armazenamento (modo privado etc.) o idioma vale só para a sessão.
  }
  return normalizeLang(lang);
}

export function localeFor(lang) {
  return normalizeLang(lang) === 'en' ? 'en-US' : 'pt-BR';
}

export function formatNumber(value, lang, options) {
  return new Intl.NumberFormat(localeFor(lang), options).format(value);
}

export function formatDate(value, lang, options = { dateStyle: 'medium' }) {
  return new Intl.DateTimeFormat(localeFor(lang), options).format(value);
}

// Converte números já formatados em PT-BR (1.025 / 63,2%) para EN
// (1,025 / 63.2%), sem tocar em versões como 1.0.9.
export function convertPtNumbers(text) {
  return text
    .replace(/\b(\d{1,3}(?:\.\d{3})+)(,\d+)?\b/g, (_, int, frac) =>
      frac ? `${int.replace(/\./g, ',')}.${frac.slice(1)}` : int.replace(/\./g, ','),
    )
    .replace(/\b(\d+),(\d{1,2}|\d{4,})(?=%|\s|$|[).,;:!?])/g, '$1.$2')
    .replace(/\b(\d+),(\d{3})(?=%)/g, '$1.$2');
}

// Termos centrais garantidos mesmo se a extração automática não os capturar.
const CORE_OVERRIDES = {
  EXPLORAR: 'EXPLORE',
  BATALHA: 'BATTLE',
  Itens: 'Items',
  'Criado por': 'Created by',
  Idioma: 'Language',
  'Mapa de encontros': 'Encounter Map',
  'Roteiro de captura': 'Capture Route',
  PokeCriação: 'PokéBreeding',
  'Caça Shiny': 'Shiny Hunt',
  'Calculadora de odds': 'Odds Calculator',
  'Meu treinador': 'My Trainer',
  'Guia da jornada': 'Journey Guide',
  'Pesca e nadadores': 'Fishing & Swimmers',
  'Líderes e adversários': 'Leaders & Opponents',
  'Montador de equipe': 'Team Builder',
  'Ferramentas de batalha': 'Battle Tools',
  'Comunidade de Builds': 'Build Community',
  'Comunidade de Builds (abre em nova aba)': 'Build Community (opens in a new tab)',
  Golpes: 'Moves',
  'Meus favoritos': 'My Favorites',
  'Quem é esse Pokémon?': "Who's that Pokémon?",
  'Fechar menu': 'Close menu',
  'Abrir menu': 'Open menu',
  'Carregando…': 'Loading…',
  'PLANALTO ÍNDIGO': 'INDIGO PLATEAU',
  'Planalto Índigo': 'Indigo Plateau',
  'FLORESTA DE VIRIDIAN': 'VIRIDIAN FOREST',
  'Floresta de Viridian': 'Viridian Forest',
  'ABERTURA E PRIMEIRO POKÉMON': 'OPENING AND FIRST POKÉMON',
  'Ordenar por:': 'Sort by:',
  'Todo mestre começa em algum lugar.': 'Every master starts somewhere.',
  'Zona Safari': 'Safari Zone',
  'descobertas à vista': 'discoveries in sight',
  de: 'of',
  'Wiki de Pokémon Ultimate Evolved': 'Pokémon Ultimate Evolved Wiki',
  'PokéAtlas · Wiki de Pokémon Ultimate Evolved': 'PokéAtlas · Pokémon Ultimate Evolved Wiki',
  'Wiki comunitária de Pokémon Ultimate Evolved com Pokédex nacional, mapas de encontros, guia da jornada e ferramentas de batalha.':
    'Community wiki for Pokémon Ultimate Evolved with a national Pokédex, encounter maps, a journey guide and battle tools.',
};

const TYPE_NAMES = {
  Normal: 'Normal',
  Fogo: 'Fire',
  Água: 'Water',
  Elétrico: 'Electric',
  Planta: 'Grass',
  Gelo: 'Ice',
  Lutador: 'Fighting',
  Veneno: 'Poison',
  Terra: 'Ground',
  Voador: 'Flying',
  Psíquico: 'Psychic',
  Inseto: 'Bug',
  Pedra: 'Rock',
  Fantasma: 'Ghost',
  Dragão: 'Dragon',
  Sombrio: 'Dark',
  Aço: 'Steel',
  Fada: 'Fairy',
};

// Regras para textos dinâmicos que o dicionário exato não alcança.
// Passos de evolução do cartão de sugestões ("Corvisquire no nível 18 →
// Corviknight com Thunder Stone") para as regras de padrão abaixo.
function translateEvoSteps(steps) {
  return steps
    .split(' → ')
    .map((step) => {
      const level = step.match(/^(.+) no nível (\d+)$/);
      if (level) return `${level[1]} at level ${level[2]}`;
      const item = step.match(/^(.+) com (.+)$/);
      if (item) return `${item[1]} with a ${item[2]}`;
      return step;
    })
    .join(' → ');
}

const PROFESSION_NAMES_EN = {
  Técnico: 'Technician',
  Boticário: 'Apothecary',
  Artesão: 'Artisan',
  Geneticista: 'Geneticist',
  Culinária: 'Cooking',
  Mineração: 'Mining',
  Botânica: 'Botany',
  Pesca: 'Fishing',
};

const PATTERNS = [
  // Específicos ANTES dos genéricos ^Ver (.+)$ / ^Abrir (.+)$: os genéricos
  // disparavam primeiro sobre as formas-fonte e geravam formas mistas
  // ("View detalhes de…", "Open ficha de…"). Correção da frente de tradução.
  [/^Ver detalhes de (.+)$/, (_, name) => `View details for ${name}`],
  [/^Abrir ficha de (.+) na Pokédex$/, (_, name) => `Open ${name}'s entry in the Pokédex`],
  [
    /^Ver o mapa do área (.+)$/,
    (_, area, dictionary) => `View the area map ${translateText(area, dictionary)}`,
  ],
  [
    /^PUE História · (.+)$/,
    (_, rest, dictionary) => `PUE Story · ${translateText(rest, dictionary)}`,
  ],
  [/^Opção (\d+): (.+)$/, (_, n, name) => `Option ${n}: ${name}`],
  [
    /^Pokédex nacional \(registro manual\): (\d+) de ([\d.,]+) \(([\d.,]+%)\)$/,
    (_, count, total, pct) => `National Pokédex (manual record): ${count} of ${total} (${pct})`,
  ],
  [
    /^Chance de pelo menos 1 shiny em ([\d.,]+) encontros$/,
    (_, n) => `Chance of at least 1 shiny in ${n} encounters`,
  ],
  [
    /^Mesmo depois de ([\d.,]+) encontros sem shiny, o próximo continua 1 em ([\d.,]+)\.$/,
    (_, n, oneIn) =>
      `Even after ${n} encounters without a shiny, the next one is still 1 in ${oneIn}.`,
  ],
  [
    /^1 em ([\d.,]+) — vale para selvagens do mapa, nadadores e peixes\.$/,
    (_, n) => `1 in ${n} — applies to wild Pokémon on the map, swimmers and fish.`,
  ],
  [/^([\d.,]+) encontros$/, (_, n) => `${n} encounters`],
  [
    /^São ([\d.,]+) s de regeneração até o limite\.$/,
    (_, seconds) => `That is ${seconds} s of regeneration up to the limit.`,
  ],
  [/^· Velocidade de preparo ([+-][\d.,]+)%$/, (_, pct) => `· Cast speed ${pct}%`],
  [/^· Chance de crítico ([\d.,]+)%$/, (_, pct) => `· Critical hit chance ${pct}%`],
  [/^\/s até$/, () => '/s until'],
  [/^Evolução: (true|false)$/, (_, value) => `Evolution: ${value}`],
  [
    /^\)\. Para comparar: andar a pé faz ([\d.,]+) m\/s e correr, ([\d.,]+) m\/s\.$/,
    (_, walk, run) => `). For comparison: walking is ${walk} m/s and running is ${run} m/s.`,
  ],
  [
    /^Compra: Loja de Celadon, (\d+)º andar$/,
    (_, floor) => `Buy: Celadon Department Store, ${floor}F`,
  ],
  [/^(\d+) lugares?$/, (_, places) => `${places} ${places === '1' ? 'place' : 'places'}`],
  [
    /^Segredos: (\d+) encontros? únicos?$/,
    (_, count) => `Secrets: ${count} unique ${count === '1' ? 'encounter' : 'encounters'}`,
  ],
  [
    /^(?:Ver |View )captura de (.+?)(?: em (.+))?$/,
    (_, name, place, dictionary) =>
      `View encounter for ${name}${place ? ` at ${translateText(place, dictionary)}` : ''}`,
  ],
  [
    /^Cobertura do mapeamento: (.+)$/,
    (_, detail, dictionary) => `Mapping coverage: ${translateText(detail, dictionary)}`,
  ],
  [
    /^Mapa interno de (.+)$/,
    (_, place, dictionary) => `Inner map of ${translateText(place, dictionary)}`,
  ],
  [
    /^Desenho interno de (.+), (andar|setor|área|câmara|trecho) (.+)$/,
    (_, place, unit, floor, dictionary) => {
      const units = {
        andar: 'floor',
        setor: 'sector',
        área: 'area',
        câmara: 'chamber',
        trecho: 'section',
      };
      return `Inner map layout for ${translateText(place, dictionary)}, ${units[unit]} ${translateText(floor, dictionary)}`;
    },
  ],
  [
    /^(?:Pesca|Fishing): (\d+) espécies em (\d+) zonas? \((\d+) registros\)$/,
    (_, species, zones, records) =>
      `Fishing: ${species} species across ${zones} ${zones === '1' ? 'zone' : 'zones'} (${records} ${records === '1' ? 'entry' : 'entries'})`,
  ],
  [
    /^Nadadores: (\d+) espécies \((\d+) registros\)$/,
    (_, species, records) =>
      `Swimming Pokémon: ${species} species (${records} ${records === '1' ? 'entry' : 'entries'})`,
  ],
  [/^(\d+) registros$/, (_, records) => `${records} ${records === '1' ? 'entry' : 'entries'}`],
  [
    /^(\d+) áreas? de encontro neste destino\.$/,
    (_, areas) => `${areas} encounter ${areas === '1' ? 'area' : 'areas'} at this destination.`,
  ],
  [/^Faixa de escala da equipe: (\d+–\d+)$/, (_, range) => `Party scaling range: ${range}`],
  [
    /^(Encontros(?: · (?:Pedidos e treinadores|TMs|Segredos|Pesca|Nadadores))+)$/,
    (_, labels, dictionary) =>
      labels
        .split(' · ')
        .map((label) => translateText(label, dictionary))
        .join(' · '),
  ],
  [
    /^Compra: Loja de Celadon, (\d+)º andar \((.+)\)$/,
    (_, floor, section, dictionary) =>
      `Buy: Celadon Department Store, ${floor}F (${translateText(section, dictionary)})`,
  ],
  [
    /^Recompensa da missão "(.+)" \((.+)\)$/,
    (_, quest, area, dictionary) =>
      `Reward for “${translateText(quest, dictionary)}” (${translateText(area, dictionary)})`,
  ],
  [
    /^Fabricação: profissão (.+), nível (\d+)$/,
    (_, profession, level) =>
      `Crafting: ${PROFESSION_NAMES_EN[profession] ?? profession} profession, level ${level}`,
  ],
  [
    /^Coleta: profissão (.+), nível (\d+)$/,
    (_, profession, level) =>
      `Gathering: ${PROFESSION_NAMES_EN[profession] ?? profession} profession, level ${level}`,
  ],
  [
    /^Coleta: bônus da (.+) a partir do nível (\d+) \(chance ao coletar\)$/,
    (_, profession, level) =>
      `Gathering: ${PROFESSION_NAMES_EN[profession] ?? profession} bonus from level ${level} (chance when gathering)`,
  ],
  [
    /^Coleta: profissão (.+), em toda fisgada$/,
    (_, profession) =>
      `Gathering: ${PROFESSION_NAMES_EN[profession] ?? profession} profession, with every catch`,
  ],
  [
    /^Coleta: profissão (.+), ao capturar ou soltar Pokémon$/,
    (_, profession) =>
      `Gathering: ${PROFESSION_NAMES_EN[profession] ?? profession} profession, when catching or releasing Pokémon`,
  ],
  [
    /^Coleta: profissão (.+), de Pokémon Alfa; com sorte, de capturas fortes a partir do nível (\d+)$/,
    (_, profession, level) =>
      `Gathering: ${PROFESSION_NAMES_EN[profession] ?? profession} profession, from Alpha Pokémon; with luck, from strong catches from level ${level}`,
  ],
  [
    /^(.+ \((?:todos os modos de encontro|encontros visíveis|nado|água|grama alta)(?:; [^)]+)?\)) · ([\d.,]+%)$/,
    (_, location, percent, dictionary) => `${translateText(location, dictionary)} · ${percent}`,
  ],
  [
    /^(.+) \(((?:todos os modos de encontro|encontros visíveis|nado|água|grama alta)(?:; [^)]+)?)\)$/,
    (_, place, conditions, dictionary) =>
      `${translateText(place, dictionary)} (${conditions
        .split('; ')
        .map((value) => translateText(value, dictionary))
        .join('; ')})`,
  ],
  [/^Página atual: (.+)$/, (_, title) => `Current page: ${translateText(title)}`],
  [/^Personalizar treinador: (.+)$/, (_, name) => `Customize trainer: ${name}`],
  [/^Meu treinador: (.+)$/, (_, name) => `My Trainer: ${name}`],
  [/^Avatar: (.+)$/, (_, name) => `Avatar: ${name}`],
  [/^Olá, (.+)!$/, (_, name) => `Hi, ${name}!`],
  [/^Nv\.?\s*(\d+)$/, (_, level) => `Lv. ${level}`],
  [/^Nv\. (\d+)–(\d+)$/, (_, min, max) => `Lv. ${min}–${max}`],
  [/^\(1 em ([\d.]+)\)$/, (_, n) => `(1 in ${n})`],
  [/^1 em ([\d.,]+)$/, (_, n) => `1 in ${n}`],
  [/^Nível (\d+)$/, (_, level) => `Level ${level}`],
  [/^(\d+) minutos$/, (_, n) => `${n} minutes`],
  [
    /^A (.+) não cobre nenhum status; ela só entra nas vagas de sabor\.$/,
    (_, name, dictionary) =>
      `The ${translateText(name, dictionary)} covers no status; it only fits the flavor slots.`,
  ],
  [
    /^Remover (.+) da panela$/,
    (_, name, dictionary) => `Remove ${translateText(name, dictionary)} from the pot`,
  ],
  [
    /^Remover (.+) da vaga de (sabor|status)$/,
    (_, name, slot, dictionary) =>
      `Remove ${translateText(name, dictionary)} from the ${slot === 'sabor' ? 'flavor' : 'status'} slot`,
  ],
  [
    /^Escolher fruta para a vaga de (sabor|status)$/,
    (_, slot) => `Choose a berry for the ${slot === 'sabor' ? 'flavor' : 'status'} slot`,
  ],
  [
    /^Ver build de (.+?)(?: \(espaço (\d+)\))?$/,
    (_, species, slot) => `View build for ${species}${slot ? ` (slot ${slot})` : ''}`,
  ],
  [/^Voltar à natureza ideal \((.+)\)$/, (_, name) => `Back to the ideal nature (${name})`],
  [
    /^Natureza personalizada\. A ideal do PUE para (.+) é (.+) \(regra do jogo\)\.$/,
    (_, species, name) => `Custom nature. PUE's ideal for ${species} is ${name} (game rule).`,
  ],
  [/^Total de EVs: (\d+)\/510$/, (_, total) => `EV total: ${total}/510`],
  [
    /^(\w+) \(\+(.+?), −(.+?)\)( ★)?$/,
    (_, name, up, down, star) =>
      `${name} (+${translateText(up)}, −${translateText(down)})${star ? ' ★' : ''}`,
  ],
  [/^(\w+) \(neutra\)( ★)?$/, (_, name, star) => `${name} (neutral)${star ? ' ★' : ''}`],
  [
    /^Remover (.+) da equipe(?: \(espaço (\d+)\))?$/,
    (_, species, slot) => `Remove ${species} from team${slot ? ` (slot ${slot})` : ''}`,
  ],
  [/^Trocar (.+) por (.+)$/, (_, previous, next) => `Replace ${previous} with ${next}`],
  [/^Abrir (.+) no simulador$/, (_, species) => `Open ${species} in simulator`],
  [/^Ver (.+) na Pokédex$/, (_, species) => `View ${species} in the Pokédex`],
  [/^Caixa do save \((\d+) Pokémon\)$/, (_, count) => `Save box (${count} Pokémon)`],
  [/^Minha caixa \(save\) \((\d+) espécies\)$/, (_, count) => `My box (save) (${count} species)`],
  [/^Avisos dos dados do save \((\d+)\)$/, (_, count) => `Save data warnings (${count})`],
  [
    /^Fora da Pokédex da wiki e não incluídos no montador: (.+)\.$/,
    (_, names) => `Outside the wiki Pokédex and not included in the builder: ${names}.`,
  ],
  [
    /^Talentos fora da base da wiki: (.+)\.$/,
    (_, ids) => `Talents outside the wiki database: ${ids}.`,
  ],
  [
    /^Plano manual preservado\. O save tem (\d+) pontos (aplicados|conhecidos)\.$/,
    (_, count, kind) =>
      `Manual plan kept. The save has ${count} ${kind === 'conhecidos' ? 'known' : 'applied'} points.`,
  ],
  [
    /^Distribuição do save: (\d+) pontos (aplicados|conhecidos)\. Reimportar atualiza os pontos automaticamente\.$/,
    (_, count, kind) =>
      `Save distribution: ${count} ${kind === 'conhecidos' ? 'known' : 'applied'} points. Re-importing updates the points automatically.`,
  ],
  [
    /^O save guarda XP de treinador \((.+)\), não o nível\. Informe seu nível para conferir o orçamento\.$/,
    (_, xp) =>
      `The save stores trainer XP (${xp === 'a informar' ? 'to be provided' : xp}), not the level. Enter your level to check the budget.`,
  ],
  [/^· (\d+) concluídos no save$/, (_, count) => `· ${count} completed in save`],
  [
    /^(\d+)–(\d+) de (\d+) pedidos$/,
    (_, start, end, total) => `${start}–${end} of ${total} requests`,
  ],
  [/^· (\d+) redistribuições de talento$/, (_, count) => `· ${count} talent redistributions`],
  [
    /^Redistribuições registradas no save: (sim|não)\.$/,
    (_, value) => `Redistributions recorded in the save: ${value === 'sim' ? 'yes' : 'no'}.`,
  ],
  [
    /^· talentos fora da base: (.+) \(pontos a informar\)$/,
    (_, ids) => `· talents outside the database: ${ids} (points to be provided)`,
  ],
  [/^· hoje no save: (\d+)\/(\d+)$/, (_, rank, max) => `· currently in save: ${rank}/${max}`],
  [
    /^(\d+) pontos (gastos|aplicados|conhecidos|disponíveis)$/,
    (_, count, kind) =>
      `${count} ${{ gastos: 'points spent', aplicados: 'points applied', conhecidos: 'known points', disponíveis: 'points available' }[kind]}`,
  ],
  [
    /^Dados do save · (equipe|caixa)$/,
    (_, origin) => `Save data · ${origin === 'equipe' ? 'team' : 'box'}`,
  ],
  [/^Nv\. a informar$/, () => 'Lv. to be provided'],
  [/^nv a informar$/, () => 'Lv. to be provided'],
  [/^(\d+) passos$/, (_, steps) => `${steps} steps`],
  [
    /^IVs ausentes no resumo \((.+)\): o simulador assume 31 nesses atributos\.$/,
    // A lista é um vocabulário fechado de atributos: traduz item a item,
    // repassando o dicionário (sem ele, a recursão usava o dicionário vazio).
    (_, stats, dictionary) =>
      `IVs missing from the summary (${stats
        .split(', ')
        .map((stat) => translateText(stat, dictionary))
        .join(', ')}): the simulator assumes 31 for these stats.`,
  ],
  [
    /^EVs ausentes no resumo \((.+)\): o simulador assume 0 nesses atributos\.$/,
    (_, stats, dictionary) =>
      `EVs missing from the summary (${stats
        .split(', ')
        .map((stat) => translateText(stat, dictionary))
        .join(', ')}): the simulator assumes 0 for these stats.`,
  ],
  [
    /^Natureza "(.+)" fora da lista do simulador\.$/,
    (_, nature) => `Nature "${nature}" is outside the simulator list.`,
  ],
  [
    /^Condição "(.+)" não é modelada no simulador\.$/,
    (_, status) => `Condition "${status}" is not modeled in the simulator.`,
  ],
  [
    /^Espécie "(.+)" não foi encontrada na Pokédex da wiki\.$/,
    (_, species) => `Species "${species}" was not found in the wiki Pokédex.`,
  ],
  [
    /^(.+) não está na base de batalha do PUE ([\d.]+) da wiki; stats e golpes do simulador ficam a informar\.$/,
    (_, species, version) =>
      `${species} is not in the wiki PUE ${version} battle database; simulator stats and moves are to be provided.`,
  ],
  [
    /^Item segurado "(.+)" não tem efeito modelado no simulador; entra como "outro item"\.$/,
    (_, item) =>
      `Held item "${item}" has no modeled effect in the simulator; it is treated as "other item".`,
  ],
  [/^(\d+) de (\d+)$/, (_, a, b) => `${a} of ${b}`],
  [/^(\d+) Pokémon$/, (_, n) => `${n} Pokémon`],
  [/^Tipo (.+)$/, (_, type) => `${TYPE_NAMES[type] ?? translateText(type)} type`],
  [/^Olá,$/, () => 'Hi,'],
  [
    /^(\d+) áreas de encontro neste destino\.$/,
    (_, n) => `${n} encounter areas in this destination.`,
  ],
  [/^Faltam (\d+) de (\d+) espécies aqui$/, (_, a, b) => `${a} of ${b} species still missing here`],
  [/^(\d+) insígnias de Kanto$/, (_, n) => `${n} Kanto badges`],
  [
    /^(.*)Insígnia (Rocha|Cascata|Trovão|Arco-íris|Alma|Pântano|Vulcão|Terra)$/,
    // O prefixo é texto descritivo antes do nome da insígnia: passa por
    // translateText com o dicionário (nomes próprios sem chave voltam iguais).
    (_, prefix, badge, dictionary) =>
      `${translateText(prefix, dictionary)}${{ Rocha: 'Boulder', Cascata: 'Cascade', Trovão: 'Thunder', 'Arco-íris': 'Rainbow', Alma: 'Soul', Pântano: 'Marsh', Vulcão: 'Volcano', Terra: 'Earth' }[badge]} Badge`,
  ],
  [/^Águas da Rota (\d+)$/, (_, route) => `Route ${route} Waters`],
  [
    /^(Pokémon do tipo|espécies:) (.+?)(?: \(qtd (\d+)\))?; requer: (starter_chosen|has_pokedex)$/,
    (_, kind, target, quantity, flag) => {
      const name =
        kind === 'espécies:' ? target : `${target[0].toUpperCase()}${target.slice(1)}-type Pokémon`;
      const requirement = flag === 'starter_chosen' ? 'choose a starter' : 'obtain the Pokédex';
      return `${name}${quantity ? ` ×${quantity}` : ''} · Requires: ${requirement}`;
    },
  ],
  [/^(\d+)º (andar|subsolo)$/, (_, n, kind) => (kind === 'subsolo' ? `B${n}F` : `${n}F`)],
  [
    /^(.+) \(([^()]+)\)$/,
    (_, place, area, dictionary) => {
      const segments = area.split(' · ');
      const translated = segments.map((part) => translateText(part, dictionary));
      if (translated.some((part, i) => part !== segments[i])) {
        return `${translateText(place, dictionary)} (${translated.join(' · ')})`;
      }
      const translatedPlace = translateText(place, dictionary);
      return translatedPlace !== place ? `${translatedPlace} (${area})` : undefined;
    },
  ],
  [/^Rota (\d+), item no chão$/, (_, n) => `Route ${n}, item on the ground`],
  [/^Rota (\d+)(.*)$/, (_, n, rest, dictionary) => `Route ${n}${translateText(rest, dictionary)}`],
  [/^Feito por fãs, para treinadores\.$/, () => 'Made by fans, for trainers.'],
  [
    /^Ver o mapa do andar (.+)$/,
    (_, floor, dictionary) => `View the floor map ${translateText(floor, dictionary)}`,
  ],
  // Genéricos por último entre os ^Ver/^Abrir: só alcançam o que os
  // específicos acima não cobriram.
  [/^Abrir no Montador de Equipe: (.+)$/, (_, name) => `Open in Team Builder: ${name}`],
  [/^Ver o mapa da área (.+)$/, (_, area, d) => `View the area map ${translateText(area, d)}`],
  [
    /^Ver o mapa do (interior|setor) (.+)$/,
    (_, unit, label, d) =>
      `View the ${unit === 'setor' ? 'sector' : 'interior'} map ${translateText(label, d)}`,
  ],
  [
    /^Buscar Pokémon que aprende (.+)$/,
    (_, move, d) => `Search Pokémon that learn ${translateText(move, d)}`,
  ],
  [/^Abrir (.+)$/, (_, target, dictionary) => `Open ${translateText(target, dictionary)}`],
  [/^Ver (.+)$/, (_, name, dictionary) => `View ${translateText(name, dictionary)}`],
  [/^(\S+) · tile X ([\d.]+) · Y ([\d.]+)$/, (_, floor, x, y) => `${floor} · tile X ${x} · Y ${y}`],
  [
    /^(.+) · posição no mundo X ([\d.-]+) · Y ([\d.-]+)$/,
    (_, floor, x, y) => `${translateText(floor)} · world position X ${x} · Y ${y}`,
  ],
  [/^bando de (\d+)–(\d+)$/, (_, a, b) => `herd of ${a}–${b}`],
  // Mapas internos das masmorras (lote 3): detalhes-modelo dos pinos.
  [/^Equipe: (.+)\.$/, (_, party) => `Team: ${party.replace(/ nv\. /g, ' Lv. ')}.`],
  [
    /^(.+) Equipe: (.+)\.$/,
    // O cabeçalho em prosa é delegado a translateText COM o dicionário do
    // chamador; sem repassá-lo, a recursão caía no dicionário interno vazio
    // fora do runtime do navegador e o cabeçalho saía em PT.
    (_, prefix, party, dictionary) =>
      `${translateText(prefix, dictionary)} Team: ${party.replace(/ nv\. /g, ' Lv. ')}.`,
  ],
  [/^Passagem para (.+)$/, (_, dest) => `Passage to ${translateText(dest)}`],
  // Mapas internos das rotas (lote 5): o pressuposto antigo (placas sempre
  // em EN nos dados) é falso para os mapas internos atuais, cujas placas
  // estão em PT. O texto capturado agora passa por translateText com o
  // dicionário: placas já em EN não casam chave nem padrão PT e voltam
  // intactas; placas em PT ganham tradução pelas chaves de i18n-loc-en.js.
  [/^Placa: (.+)$/, (_, text, dictionary) => `Sign: ${translateText(text, dictionary)}`],
  [
    /^Texto da placa: (.+)$/,
    (_, text, dictionary) => `Sign text: ${translateText(text, dictionary)}`,
  ],
  [/^(.+) \(estático\)$/, (_, species) => `${species} (static)`],
  [
    /^(Escada\/passagem entre andares|Saída da masmorra) \(tile de warp dos dados do jogo\)\.( Ocupa (\d+) tiles: (.+)\.)?$/,
    (_, kind, _all, count, tiles) =>
      `${kind.startsWith('Escada') ? 'Ladder/passage between floors' : 'Dungeon exit'} (warp tile from the game data).${count ? ` It spans ${count} tiles: ${tiles}.` : ''}`,
  ],
  [
    /^Subzona dos dados do jogo \(([^)]+)\)\.(?: Ponto de referência: ([^.]+)\.)?(?: (.+))?$/,
    (_, id, poi, rest, dictionary) =>
      `Sub-area from the game data (${id}).${poi ? ` Landmark: ${translateText(poi, dictionary)}.` : ''}${rest ? ` ${translateText(rest, dictionary)}` : ''}`,
  ],
  [/^Médium (.+)$/, (_, name) => `Channeler ${name}`],
  [/^Torre Pokémon (\dF)$/, (_, floor) => `Pokémon Tower ${floor}`],
  [
    /^Trecho (norte|sul|leste|oeste)$/,
    (_, dir) => `${{ norte: 'North', sul: 'South', leste: 'East', oeste: 'West' }[dir]} stretch`,
  ],
  [
    /^(Salão|Plataforma) (norte|sul|leste|oeste|nordeste|noroeste|sudeste|sudoeste|central|do meio)$/,
    (_, kind, dir) =>
      `${{ norte: 'North', sul: 'South', leste: 'East', oeste: 'West', nordeste: 'North-east', noroeste: 'North-west', sudeste: 'South-east', sudoeste: 'South-west', central: 'Central', 'do meio': 'Middle' }[dir]} ${kind === 'Salão' ? 'hall' : 'platform'}`,
  ],
  [
    /^Ilhas Seafoam (.+)$/,
    (_, rest, dictionary) => `Seafoam Islands ${translateText(rest, dictionary)}`,
  ],
  [
    /^Estrada da Vitória (.+)$/,
    (_, rest, dictionary) => `Victory Road ${translateText(rest, dictionary)}`,
  ],
  [/^Caverna de Cerulean (.+)$/, (_, rest) => `Cerulean Cave ${translateText(rest)}`],
  [/^\(água\)$/, () => '(water)'],
  [/^\(rio\)$/, () => '(river)'],
  [/^\(lago\)$/, () => '(lake)'],
  [
    /^(Malabarista|Faixa Preta|Domador|Pokémaníaco) (.+)$/,
    (_, cls, name) =>
      `${{ Malabarista: 'Juggler', 'Faixa Preta': 'Black Belt', Domador: 'Tamer', Pokémaníaco: 'Poké Maniac' }[cls]} ${name}`,
  ],
  // Localizador Alfa (PUE 1.0.11): cartões, tabelas e captura do Alfa.
  [
    /^(.+) · (.+) · (Dia|Noite|Qualquer horário) · lidera ([\d.,]+%) · ([\d.,]+%) por manada$/,
    (_, place, area, period, share, chance, dictionary) =>
      `${translateText(place, dictionary)} · ${translateText(area, dictionary)} · ${{ Dia: 'Day', Noite: 'Night', 'Qualquer horário': 'Any time' }[period]} · leads ${share} · ${chance} per herd`,
  ],
  [/^Melhor ponto para (.+) Alfa$/, (_, species) => `Best spot for Alpha ${species}`],
  [
    /^(.+) · (Dia|Noite|Qualquer horário)$/,
    (_, place, period, dictionary) =>
      `${translateText(place, dictionary)} · ${{ Dia: 'Day', Noite: 'Night', 'Qualquer horário': 'Any time' }[period]}`,
  ],
  [
    /^(.+) \((\d+) zonas? de manada\)\. (.+) lidera ([\d.,]+%) das manadas desse horário; com o sorteio Alfa, são ([\d.,]+%) por manada \(1 em ([\d.]+)\)\.$/,
    (_, area, zones, species, share, chance, oneIn, dictionary) =>
      `${translateText(area, dictionary)} (${zones} herd ${zones === '1' ? 'zone' : 'zones'}). ${species} leads ${share} of the herds at that time; with the Alpha roll, that is ${chance} per herd (1 in ${oneIn}).`,
  ],
  [
    /^Pelo menos 1 (.+) Alfa em ([\d.]+) manadas$/,
    (_, species, groups) => `At least 1 Alpha ${species} in ${groups} herds`,
  ],
  [
    /^Pelo menos 1 Alfa qualquer em ([\d.]+) manadas$/,
    (_, groups) => `At least 1 Alpha of any species in ${groups} herds`,
  ],
  [
    /^Conta só manadas geradas nesse ponto e horário\. Média esperada: ([\d.]+) manadas\.$/,
    (_, groups) =>
      `Counts only herds spawned at this spot and time. Expected average: ${groups} herds.`,
  ],
  [
    /^A tabela sorteia Nv\. (\d+)–(\d+); o Alfa soma \+5 a \+8 níveis \(teto 100\)\. Bando de (\d+)–(\d+)\.$/,
    (_, min, max, herdMin, herdMax) =>
      `The table rolls Lv. ${min}–${max}; the Alpha adds +5 to +8 levels (cap 100). Herd of ${herdMin}–${herdMax}.`,
  ],
  [
    /^Média numa zona, pela estimativa do ciclo do código \(~([\d.]+) manadas\/hora\)\. Para 90% de chance: (.+); para 99%: (.+)\.$/,
    (_, perHour, ninety, ninetyNine) =>
      `Average in one zone, by the code-cycle estimate (~${perHour} herds/hour). For a 90% chance: ${ninety}; for 99%: ${ninetyNine}.`,
  ],
  [
    /^Onde caçar (.+) Alfa — ranking por manada gerada$/,
    (_, species) => `Where to hunt Alpha ${species} — ranked per spawned herd`,
  ],
  [
    /^Quantas manadas para chegar a cada chance acumulada$/,
    () => 'How many herds to reach each cumulative chance',
  ],
  [
    /^Campos de manada efetivos do PUE ([\d.]+)$/,
    (_, version) => `Effective herd fields in PUE ${version}`,
  ],
  [
    /^Alfa entra com a taxa pela metade \(piso 3\): ([\d.]+) vira ([\d.,]+), reverificado no PUE ([\d.]+)\.$/,
    (_, base, effective, version) =>
      `An Alpha uses half the rate (floor 3): ${base} becomes ${effective}, re-verified in PUE ${version}.`,
  ],
  [
    /^(.+) não lidera nenhuma tabela de manada nesse horário\. Troque o horário ou escolha outra espécie\.$/,
    (_, species) =>
      `${species} does not lead any herd table at that time. Change the time or pick another species.`,
  ],
  // Caça Alfa personalizada + patrulha ao vivo (21/12/2026).
  [/^Mostrar todas as (\d+) faltantes$/, (_, count) => `Show all ${count} missing species`],
  [
    /^Fato do save: o jogo foi gravado às (\d{2}:\d{2}) do relógio do jogo\. A projeção supõe jogo contínuo desde então, com o relógio 20×\.$/,
    (_, time) =>
      `Save fact: the game was written at ${time} on the game clock. The projection assumes continuous play since then, with the 20× clock.`,
  ],
  [
    /^Você informou (\d{2}:\d{2}) e a projeção anda com o relógio 20× desde então\.$/,
    (_, time) => `You entered ${time} and the projection runs with the 20× clock from then on.`,
  ],
  [
    /^Tempo real até (anoitecer \(17:30\)|amanhecer \(06:00\))$/,
    (_, end) =>
      `Real time until ${end.startsWith('anoitecer') ? 'nightfall (17:30)' : 'dawn (06:00)'}`,
  ],
  [
    /^A janela (do dia \(06:00–17:30\)|da noite \(17:30–06:00\)) dura cerca de ([\d.,]+) minutos reais\.$/,
    (_, window, minutes) =>
      `The ${window.startsWith('do dia') ? 'day window (06:00–17:30)' : 'night window (17:30–06:00)'} lasts about ${minutes} real minutes.`,
  ],
  [
    /^Chance acumulada de pelo menos 1 Alfa: ([\d.,]+%)\.$/,
    (_, chance) => `Cumulative chance of at least 1 Alpha: ${chance}.`,
  ],
  [
    /^Seu ritmo: ~([\d.]+)s por manada \(referência do ciclo: ~35s numa zona; patrulha de 3 zonas rende mais\)\.$/,
    (_, pace) =>
      `Your pace: ~${pace}s per herd (cycle reference: ~35s in one zone; a 3-zone patrol yields more).`,
  ],
  [/^Próxima meta: ([\d.,]+%)$/, (_, goal) => `Next goal: ${goal}`],
  [/^([\d.]+) manadas$/, (_, count) => `${count} herds`],
  [
    /^Faltam ([\d.]+) manadas para ([\d.]+) no total — cerca de (.+) no seu ritmo atual\.$/,
    (_, remaining, total, eta) =>
      `${remaining} herds to go to reach ${total} in total — about ${eta} at your current pace.`,
  ],
  [/^Checklist de captura: (.+) Alfa$/, (_, species) => `Capture checklist: Alpha ${species}`],
  [
    /^Único local onde (.+) pode aparecer Alfa\.$/,
    (_, species) => `The only place where ${species} can appear as an Alpha.`,
  ],
  [
    /^Chance real de cada bola no Alfa do melhor ponto \((.+) · (Dia|Noite|Qualquer horário)\), no nível ~(\d+) \(meio da faixa (\d+)–(\d+) desse ponto\), com a taxa de captura pela metade \(piso 3\)\. A Nest Ball rende mais quanto menor o nível: em Alfa de nível baixo ela pode passar da Ultra Ball\.$/,
    (_, place, period, level, min, max, dictionary) =>
      `Real chance of each ball on the Alpha at the best spot (${translateText(place, dictionary)} · ${{ Dia: 'Day', Noite: 'Night', 'Qualquer horário': 'Any time' }[period]}), at level ~${level} (middle of that spot's ${min}–${max} range), with the capture rate halved (floor 3). The Nest Ball yields more the lower the level: on a low-level Alpha it can beat the Ultra Ball.`,
  ],
  [
    /^(.+) não está nos dados de espécies do PUE, então não há taxa de captura dele nos arquivos do jogo — o checklist não inventa um valor\.$/,
    (_, species) =>
      `${species} is not in the PUE species data, so there is no capture rate for it in the game files — the checklist does not invent a value.`,
  ],
  [/^· ×([\d.,]+) neste nível$/, (_, mult) => `· ×${mult} at this level`],
  [
    /^Área destacada da Caça Alfa: (.+)$/,
    (_, area, dictionary) => `Alpha Hunt highlighted area: ${translateText(area, dictionary)}`,
  ],
  [
    /^Rotas (\d+) e (\d+) (de dia|à noite)$/,
    (_, a, b, period) => `Routes ${a} and ${b} ${period === 'de dia' ? 'by day' : 'at night'}`,
  ],
  // Depois da Liga (#pos-liga): detalhes dinâmicos da checklist.
  [
    /^Seu save registra (\d+) ovos desta ave\.$/,
    (_, n) => `Your save records ${n} eggs from this bird.`,
  ],
  [
    /^Seu save registra (\d+) vitória\(s\) sobre a Guardiã\.$/,
    (_, n) => `Your save records ${n} win(s) over the Guardian.`,
  ],
  [
    /^Seu save registra (\d+) de 3 baús secretos abertos\.$/,
    (_, n) => `Your save records ${n} of 3 secret chests opened.`,
  ],
  // Guia de Montarias (#montarias): textos dinâmicos.
  [
    /^Mostrando (\d+) de (\d+) montarias$/,
    (_, shown, total) => `Showing ${shown} of ${total} mounts`,
  ],
  [
    /^tenha um (.+) na equipe\. (.+)$/,
    (_, name, rest, dictionary) =>
      `have a ${name} on your team. ${translateText(rest, dictionary)}`,
  ],
  // (^Abrir ficha de (.+) na Pokédex$ está no bloco específico no topo.)
  // Profissões (#profissoes): textos dinâmicos da Mesa e dos cartões.
  [
    /^(\d+) receitas · (\d+) materiais$/,
    (_, recipes, materials) => `${recipes} recipes · ${materials} materials`,
  ],
  [/^Falta subir para o nível (\d+)$/, (_, level) => `Reach level ${level} first`],
  [
    /^≈ ([\d.,]+) fabricações · ([\d.,]+) XP no total$/,
    (_, crafts, xp) => `≈ ${crafts} crafts · ${xp} XP in total`,
  ],
  // Grupos de ovo (#breeding/grupos): textos dinâmicos.
  [
    /^Egg Groups — dados do PUE ([\d.]+) \(pue_creche\.json\), idênticos aos oficiais \(PokeAPI\)\.$/,
    (_, version) =>
      `Egg Groups — data from PUE ${version} (pue_creche.json), identical to the official ones (PokeAPI).`,
  ],
  [
    /^Mostrando (\d+) espécies? do grupo (.+) \((.+)\)$/,
    (_, shown, _pt, en) => `Showing ${shown} species in the ${en} group`,
  ],
  [/^(\d+) espécies$/, (_, shown) => `${shown} species`],
  [/^1 espécie$/, () => '1 species'],
  [
    /^Contagem do jogo: (\d+) das (\d+) espécies podem gerar ovo; as demais esbarram em algum bloqueio \(lendário ou mítico, bebê ou grupo Não põe ovos — os bloqueios se sobrepõem\)\. Grupos e bloqueios conferidos no arquivo pue_creche\.json do PUE ([\d.]+), o mesmo que a Creche consulta\.$/,
    (_, breedable, total, version) =>
      `Game count: ${breedable} of the ${total} species can produce an egg; the rest hit a block (legendary or mythical, baby or the No Eggs group — the blocks overlap). Groups and blocks checked against the pue_creche.json file from PUE ${version}, the same one the Daycare reads.`,
  ],
  // Ditto disfarçado (#ditto): textos dinâmicos.
  [
    /^Mostrando (\d+) de (\d+) disfarces$/,
    (_, shown, total) => `Showing ${shown} of ${total} disguises`,
  ],
  [/^O Ditto furtivo — (\d+) áreas$/, (_, n) => `The stealth Ditto — ${n} areas`],
  [/^Os (\d+) disfarces inéditos$/, (_, n) => `The ${n} unseen disguises`],
  [
    /^Uma das (\d+) espécies que não aparecem de nenhum outro jeito no jogo \(lista completa abaixo\)\. Se você encontrar um Pokémon que não deveria existir neste mundo, já sabe: é um Ditto\.$/,
    (_, n) =>
      `One of the ${n} species that appear in no other way in the game (full list below). If you meet a Pokémon that should not exist in this world, you know: it is a Ditto.`,
  ],
  [
    /^Dados conferidos nos arquivos do jogo \(PUE ([\d.]+)\): a lista de disfarces, as tabelas de encontros e o script da mecânica\.$/,
    (_, version) =>
      `Data checked against the game files (PUE ${version}): the disguise list, the encounter tables and the mechanic's script.`,
  ],
  // Completar o time 2.0: cartão de sugestões do Montador e ficha.
  [
    /^Natureza ideal no PUE: (.+?) \(\+(.+?), −(.+?)\)$/,
    (_, name, up, down) =>
      `PUE ideal nature: ${name} (+${translateText(up)}, −${translateText(down)})`,
  ],
  [
    /^Natureza ideal no PUE: (.+?) \(Neutra \(sem bônus\)\)$/,
    (_, name) => `PUE ideal nature: ${name} (Neutral, no bonus)`,
  ],
  [
    /^Golpes: (.+?)( \(learnset de referência\))?$/,
    (_, list, ref) => `Moves: ${list}${ref ? ' (reference learnset)' : ''}`,
  ],
  [
    /^O time não tem ninguém rápido; ele é (.+)\.$/,
    (_, role) =>
      `The team has no fast member; this one is a ${translateText(role[0].toUpperCase() + role.slice(1))}.`,
  ],
  [
    /^O time não tem um tanque; ele é (.+)\.$/,
    (_, role) =>
      `The team has no tank; this one is a ${translateText(role[0].toUpperCase() + role.slice(1))}.`,
  ],
  [
    /^O time está carregado no ataque físico; ele é (.+)\.$/,
    (_, role) =>
      `The team leans physical; this one is a ${translateText(role[0].toUpperCase() + role.slice(1))}.`,
  ],
  [
    /^O time está carregado no ataque especial; ele é (.+)\.$/,
    (_, role) =>
      `The team leans special; this one is a ${translateText(role[0].toUpperCase() + role.slice(1))}.`,
  ],
  [
    /^Cobre (.+?) com (.+)\.$/,
    // Os dois grupos são prosa: ambos passam por translateText com o
    // dicionário (antes o 2º grupo saía cru e o 1º sem dicionário).
    (_, type, move, dictionary) =>
      `Covers ${translateText(type, dictionary)} with ${translateText(move, dictionary)}.`,
  ],
  [
    /^Eleva (.+?) do time: média atual de (\d+), ele tem (\d+)\.$/,
    (_, label, avg, value) =>
      `Raises the team's ${translateText(label)}: current average ${avg}, this one has ${value}.`,
  ],
  [
    /^Onde pegar: capture (.+?) em (.+) · Peso ([\d.,]+) · (.+?) e evolua: (.+)$/,
    (_, base, location, weight, level, steps, d) =>
      `Where to get it: catch ${base} at ${translateText(location, d)} · Weight ${weight} · ${translateText(level, d)} and evolve: ${translateEvoSteps(steps)}`,
  ],
  [
    /^Onde pegar: capture (.+?) no encontro especial em (.+?) e evolua: (.+)$/,
    (_, base, place, steps, d) =>
      `Where to get it: get ${base} at the special encounter in ${translateText(place, d)} and evolve: ${translateEvoSteps(steps)}`,
  ],
  [
    /^Onde pegar: capture (.+?) pescando em (.+?) · ([\d.,]+)% na faixa e evolua: (.+)$/,
    (_, base, zone, pct, steps, d) =>
      `Where to get it: fish ${base} at ${translateText(zone, d)} · ${pct}% in the band and evolve: ${translateEvoSteps(steps)}`,
  ],
  [
    /^Onde pegar: (.+) · Peso ([\d.,]+) · (.+) · (.+)$/,
    (_, location, weight, period, level, d) =>
      `Where to get it: ${translateText(location, d)} · Weight ${weight} · ${translateText(period, d)} · ${translateText(level, d)}`,
  ],
  [
    /^Encontro especial: (.+) · (.+?)(?: · Nv\. (\d+))?$/,
    (_, place, method, level, d) =>
      `Special encounter: ${translateText(place, d)} · ${translateText(method, d)}${level ? ` · Lv. ${level}` : ''}`,
  ],
  [
    /^Pesca: (.+?)(?: · ([\d.,]+)% na faixa)?(?: · (.+?))?(?: · Nv\. (\d+)–(\d+))?$/,
    (_, zone, pct, rod, min, max, d) =>
      `Fishing: ${translateText(zone, d)}${pct ? ` · ${pct}% in the band` : ''}${rod ? ` · ${translateText(rod, d)}` : ''}${min ? ` · Lv. ${min}–${max}` : ''}`,
  ],
  [
    /^As duas abas usam o learnset de referência \((.+?)\), porque (.+?) não está no dataset de golpes do PUE 1\.0\.11\. Elas acompanham o perfil da natureza escolhida \(físico ou especial\)\.$/,
    (_, ref, name) =>
      `Both tabs use the reference learnset (${ref}) because ${name} is not in the PUE 1.0.11 move dataset. They follow the chosen nature's profile (physical or special).`,
  ],
  [
    /^100% (.+) \((Bola Mestre não é herdável|Bola Mestre reverte para Pokébola|herdada do parceiro não-Ditto)\)\.$/,
    (_, ball, reason, d) => {
      const notes = {
        'Bola Mestre não é herdável': 'Master Ball cannot be inherited',
        'Bola Mestre reverte para Pokébola': 'Master Ball reverts to Poké Ball',
        'herdada do parceiro não-Ditto': 'inherited from the non-Ditto partner',
      };
      return `100% ${translateText(ball, d)} (${notes[reason]}).`;
    },
  ],
  [
    /^100% (.+\b(?:Bola|Ball)|Pokébola|Bola .+)\.$/,
    (_, ball, d) => {
      const translated = translateText(ball, d);
      return translated !== ball ? `100% ${translated}.` : undefined;
    },
  ],
  [
    /^50% (.+) · 50% (.+) \(sorteada entre as habilidades naturais\)\.$/,
    (_, a, b, d) =>
      `50% ${translateText(a, d)} · 50% ${translateText(b, d)} (drawn from the natural Abilities).`,
  ],
  [
    /^80% (.+) \(habilidade de (.+)\) · 20% (.+)\.$/,
    (_, a, species, b, d) =>
      `80% ${translateText(a, d)} (${species}'s Ability) · 20% ${translateText(b, d)}.`,
  ],
  [
    /^80% habilidade da mãe · 20% outra habilidade regular \((.+)\)\.$/,
    (_, options, d) =>
      `80% mother's Ability · 20% another regular Ability (${options
        .split(' / ')
        .map((value) => translateText(value, d))
        .join(' / ')}).`,
  ],
  [
    /^100% (.+) \((a única habilidade natural da espécie|herdada da mãe|herdada da fêmea|pais da mesma espécie)\)\.$/,
    (_, ability, note, d) => {
      const notes = {
        'a única habilidade natural da espécie': "the species' only natural Ability",
        'herdada da mãe': 'inherited from the mother',
        'herdada da fêmea': 'inherited from the female',
        'pais da mesma espécie': 'both parents of the same species',
      };
      return `100% ${translateText(ability, d)} (${notes[note]}).`;
    },
  ],
  [
    /^(.+) por fisgada sorteada, já descontados os ([\d.,]+%) de tesouro\.$/,
    (_, odds, treasure, d) =>
      `${translateText(odds, d)} per bite, excluding the ${treasure} treasure chance.`,
  ],
  [
    /^Pelo menos 1 (.+) em ([\d.,]+) fisgadas$/,
    (_, species, n) => `At least 1 ${species} in ${n} bites`,
  ],
  [/^(.+) por fisgada$/, (_, label, d) => `${translateText(label, d)} per bite`],
  [
    /^(.+) por bola, com HP em (\d+)% e nível (\d+)\.$/,
    (_, odds, hp, level, d) =>
      `${translateText(odds, d)} per ball at ${hp}% HP and level ${level}.`,
  ],
  [/^Cura: (.+)$/, (_, value, d) => `Cures: ${translateText(value, d)}`],
  [/^Ensina: (.+)$/, (_, value, d) => `Teaches: ${translateText(value, d)}`],
  [/^Horário: (.+)$/, (_, value, d) => `Time: ${translateText(value, d)}`],
  [/^Pokémon em (.+)$/, (_, value, d) => `Pokémon in ${translateText(value, d)}`],
  [
    /^Encontros por (.+?)(:)?$/,
    (_, value, colon, d) => `Encounters by ${translateText(value, d)}${colon ?? ''}`,
  ],
  [
    /^Mapa do (.+?)(:)?$/,
    (_, value, colon, d) => `Map of ${translateText(value, d)}${colon ?? ''}`,
  ],
  [
    /^(\d+) de (\d+) (capturados|alvos|etapas)$/,
    (_, a, b, kind, d) => `${a} of ${b} ${translateText(kind, d)}`,
  ],
  [
    /^Onde pegar: (.+)$/,
    (_, detail, d) =>
      `Where to get it: ${detail
        .split(' · ')
        .map((part) => translateText(part, d))
        .join(' · ')}`,
  ],
  // Tradução completa (lote interface/dinâmico): formatos compostos que o
  // dicionário exato não alcança.
  [
    /^(.+?) → (.+?): ×([\d.,]+)$/,
    (_, attacker, defender, mult) => {
      const a = TYPE_NAMES[attacker];
      const d = TYPE_NAMES[defender];
      return a && d ? `${a} → ${d}: ×${mult}` : undefined;
    },
  ],
  [
    /^· (.+)$/,
    (_, place, dictionary) => {
      const translated = translateText(place, dictionary);
      return translated !== place ? `· ${translated}` : undefined;
    },
  ],
  [
    /^(.+ · (?:Encontros|Pesca|Nadadores|TMs|Segredos|Pedidos e treinadores)(?: · (?:Encontros|Pesca|Nadadores|TMs|Segredos|Pedidos e treinadores))*)$/,
    (_, whole, dictionary) => {
      const segments = whole.split(' · ');
      const translated = segments.map((segment) => translateText(segment, dictionary));
      return translated.some((segment, i) => segment !== segments[i])
        ? translated.join(' · ')
        : undefined;
    },
  ],
  [
    /^Compra: Poké Mart de (.+)$/,
    (_, place, dictionary) => `Buy: Poké Mart in ${translateText(place, dictionary)}`,
  ],
  [
    /^Compra: (.+?): (.+)$/,
    (_, place, section, dictionary) =>
      `Buy: ${translateText(place, dictionary)}: ${translateText(section, dictionary)}`,
  ],
  [/^Compra: (.+)$/, (_, place, dictionary) => `Buy: ${translateText(place, dictionary)}`],
  [/^Adicionar (.+) aos favoritos$/, (_, name) => `Add ${name} to favorites`],
  [/^Adicionar (.+) à equipe$/, (_, name) => `Add ${name} to the team`],
  [/^Adicionar Pokémon no espaço (\d+)$/, (_, slot) => `Add a Pokémon in slot ${slot}`],
  [/^Detalhes de (.+)$/, (_, name) => `Details for ${name}`],
  [/^Onde encontrar (.+)$/, (_, name) => `Where to find ${name}`],
  [/^Sprite de (.+)$/, (_, name) => `Sprite of ${name}`],
  [/^Golpe de (.+)$/, (_, name) => `${name}'s move`],
  [
    /^Retrato de confronto de (.+)$/,
    (_, name, dictionary) => `Versus portrait of ${translateText(name, dictionary)}`,
  ],
  [/^Retrato de (.+)$/, (_, name, dictionary) => `Portrait of ${translateText(name, dictionary)}`],
  [
    /^Mostrando (\d+) de (\d+) locais para (.+)$/,
    (_, shown, total, type, dictionary) =>
      `Showing ${shown} of ${total} locations for ${translateText(type, dictionary)}`,
  ],
  [/^(\d+) registros de batalha$/, (_, count) => `${count} battle records`],
  [/^Pedidos: (\d+)$/, (_, count) => `Requests: ${count}`],
  [
    /^Ajusta suas Poké Bolas: \+(\d+)% de chance de captura nos próximos (\d+) lançamentos\.$/,
    (_, bonus, throws) =>
      `Tunes your Poké Balls: +${bonus}% catch rate for your next ${throws} throws.`,
  ],
  [
    /^1 em ([\d.,]+) — (.+)$/,
    (_, n, rest, dictionary) => `1 in ${n} — ${translateText(rest, dictionary)}`,
  ],
  [/^posição no mundo X ([\d.-]+) · Y ([\d.-]+)$/, (_, x, y) => `world position X ${x} · Y ${y}`],
  [/^Caçador de [Ii]nsetos (.+)$/, (_, name) => `Bug Catcher ${name}`],
];

export function translateText(text, dictionary = EN_DICTIONARY) {
  if (typeof text !== 'string' || !text.trim()) return text;
  const leading = text.match(/^\s*/)[0];
  const trailing = text.match(/\s*$/)[0];
  const core = text.trim().replace(/\s+/g, ' ');
  const exact = [CORE_OVERRIDES, dictionary, TYPE_NAMES].find((entries) =>
    Object.hasOwn(entries, core),
  )?.[core];
  if (exact) return `${leading}${exact}${trailing}`;
  for (const [pattern, replace] of PATTERNS) {
    const match = core.match(pattern);
    if (!match) continue;
    const value = replace(...match, dictionary);
    if (value !== undefined) return `${leading}${convertPtNumbers(value)}${trailing}`;
  }
  return convertPtNumbers(text);
}

const TRANSLATABLE_ATTRIBUTES = ['placeholder', 'title', 'aria-label', 'alt'];
const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE', 'PRE']);

function translateNode(root, translate) {
  if (
    !root ||
    root.nodeType !== 1 ||
    root.closest('[translate="no"]') ||
    (SKIP_TAGS.has(root.tagName) && !root.hasAttribute('data-i18n-text'))
  )
    return;
  const walker = root.ownerDocument.createTreeWalker(
    root,
    NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT,
    (node) =>
      node.nodeType === 1 &&
      (node.getAttribute('translate') === 'no' ||
        (SKIP_TAGS.has(node.tagName) && !node.hasAttribute('data-i18n-text')))
        ? NodeFilter.FILTER_REJECT
        : NodeFilter.FILTER_ACCEPT,
  );
  let node = root;
  do {
    if (node.nodeType === 3) {
      translateTextNode(node, translate);
    } else if (!SKIP_TAGS.has(node.tagName)) {
      for (const attribute of TRANSLATABLE_ATTRIBUTES)
        translateAttribute(node, attribute, translate);
    }
    node = walker.nextNode();
  } while (node);
}

function translateTextNode(node, translate) {
  const value = node.nodeValue;
  if (!value?.trim()) return;
  const translated = translate(value);
  if (translated !== value) node.nodeValue = translated;
}

function translateAttribute(element, attribute, translate) {
  const value = element.getAttribute(attribute);
  if (!value) return;
  const translated = translate(value);
  if (translated !== value) element.setAttribute(attribute, translated);
}

// Ativa a tradução EN no documento. Retorna função para desligar o observador.
export async function startEnglishTranslation(root = globalThis.document?.body) {
  if (!root || typeof MutationObserver === 'undefined') return () => {};
  if (!Object.keys(EN_DICTIONARY).length) {
    EN_DICTIONARY = (await import('./i18n-en.js')).EN_DICTIONARY;
  }
  const doc = root.ownerDocument ?? globalThis.document;
  if (doc?.documentElement) doc.documentElement.lang = 'en';
  if (doc?.title) doc.title = translateText(doc.title);
  // O <title> também é corrigido pelo script inline de index.html; as meta
  // tags de descrição (description/OG/Twitter) só são traduzidas aqui.
  for (const selector of [
    'meta[name="description"]',
    'meta[property="og:description"]',
    'meta[name="twitter:description"]',
  ]) {
    const meta = doc?.querySelector?.(selector);
    const content = meta?.getAttribute?.('content');
    if (content) {
      const translated = translateText(content);
      if (translated !== content) meta.setAttribute('content', translated);
    }
  }
  // Bounded to one language session. Repeated labels and misses are common
  // on map pins, Pokédex cards and tables.
  const cache = new Map();
  const translate = (value) => {
    if (cache.has(value)) return cache.get(value);
    const result = translateText(value, EN_DICTIONARY);
    if (cache.size >= 4096) cache.delete(cache.keys().next().value);
    cache.set(value, result);
    return result;
  };
  const options = {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: TRANSLATABLE_ATTRIBUTES,
  };
  const observer = new MutationObserver((mutations) => {
    observer.disconnect();
    try {
      const elements = new Set();
      const text = new Set();
      const attributes = new Map();
      for (const mutation of mutations) {
        if (mutation.type === 'characterData') text.add(mutation.target);
        else if (mutation.type === 'attributes') {
          if (!attributes.has(mutation.target)) attributes.set(mutation.target, new Set());
          attributes.get(mutation.target).add(mutation.attributeName);
        } else {
          for (const node of mutation.addedNodes) {
            if (node.nodeType === 1) elements.add(node);
            else if (node.nodeType === 3) text.add(node);
          }
        }
      }
      function coveredByAddedElement(node) {
        for (let parent = node; parent && parent !== root; parent = parent.parentElement) {
          if (elements.has(parent)) return true;
        }
        return false;
      }
      for (const element of elements) {
        if (root.contains(element) && !coveredByAddedElement(element.parentElement)) {
          translateNode(element, translate);
        }
      }
      for (const node of text) {
        const parent = node.parentElement;
        if (
          !parent ||
          !root.contains(node) ||
          coveredByAddedElement(parent) ||
          parent.closest('[translate="no"]') ||
          (SKIP_TAGS.has(parent.tagName) && !parent.hasAttribute('data-i18n-text'))
        )
          continue;
        translateTextNode(node, translate);
      }
      for (const [element, names] of attributes) {
        if (
          !root.contains(element) ||
          coveredByAddedElement(element) ||
          element.closest('[translate="no"]') ||
          SKIP_TAGS.has(element.tagName)
        )
          continue;
        for (const name of names) translateAttribute(element, name, translate);
      }
    } finally {
      observer.observe(root, options);
    }
  });
  translateNode(root, translate);
  observer.observe(root, options);
  return () => observer.disconnect();
}
