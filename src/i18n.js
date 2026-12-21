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
// padrão abaixo; o que ainda não tiver tradução permanece em PT-BR, com o
// aviso exibido no topo da versão em inglês.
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
    const store = storage ?? globalThis.localStorage;
    return normalizeLang(store?.getItem(LANG_KEY));
  } catch {
    return 'pt-BR';
  }
}

export function setStoredLang(lang, storage) {
  try {
    const store = storage ?? globalThis.localStorage;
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
const PATTERNS = [
  [/^Página atual: (.+)$/, (_, title) => `Current page: ${translateText(title)}`],
  [/^Personalizar treinador: (.+)$/, (_, name) => `Customize trainer: ${name}`],
  [/^Meu treinador: (.+)$/, (_, name) => `My Trainer: ${name}`],
  [/^Avatar: (.+)$/, (_, name) => `Avatar: ${name}`],
  [/^Olá, (.+)!$/, (_, name) => `Hi, ${name}!`],
  [/^Nv\.?\s*(\d+)$/, (_, level) => `Lv. ${level}`],
  [/^Nível (\d+)$/, (_, level) => `Level ${level}`],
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
    (_, prefix, badge) =>
      `${prefix}${{ Rocha: 'Boulder', Cascata: 'Cascade', Trovão: 'Thunder', 'Arco-íris': 'Rainbow', Alma: 'Soul', Pântano: 'Marsh', Vulcão: 'Volcano', Terra: 'Earth' }[badge]} Badge`,
  ],
  [/^Rota (\d+)(.*)$/, (_, n, rest) => `Route ${n}${translateText(rest)}`],
  [/^Feito por fãs, para treinadores\.$/, () => 'Made by fans, for trainers.'],
  [/^Ver o mapa do andar (.+)$/, (_, floor) => `View the floor map ${translateText(floor)}`],
  [/^Ver o mapa da área (.+)$/, (_, area) => `View the area map ${translateText(area)}`],
  [/^Ver (.+)$/, (_, name) => `View ${translateText(name)}`],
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
    (_, prefix, party) => `${translateText(prefix)} Team: ${party.replace(/ nv\. /g, ' Lv. ')}.`,
  ],
  [/^Passagem para (.+)$/, (_, dest) => `Passage to ${translateText(dest)}`],
  // Mapas internos das rotas (lote 5): placas citam o texto real em
  // inglês dos dados do jogo; só o rótulo traduz.
  [/^Placa: (.+)$/, (_, text) => `Sign: ${text}`],
  [/^Texto da placa: (.+)$/, (_, text) => `Sign text: ${text}`],
  [/^(.+) \(estático\)$/, (_, species) => `${species} (static)`],
  [
    /^(Escada\/passagem entre andares|Saída da masmorra) \(tile de warp dos dados do jogo\)\.( Ocupa (\d+) tiles: (.+)\.)?$/,
    (_, kind, _all, count, tiles) =>
      `${kind.startsWith('Escada') ? 'Ladder/passage between floors' : 'Dungeon exit'} (warp tile from the game data).${count ? ` It spans ${count} tiles: ${tiles}.` : ''}`,
  ],
  [
    /^Subzona dos dados do jogo \(([^)]+)\)\.(?: Ponto de referência: ([^.]+)\.)?(?: (.+))?$/,
    (_, id, poi, rest) =>
      `Sub-area from the game data (${id}).${poi ? ` Landmark: ${translateText(poi)}.` : ''}${rest ? ` ${translateText(rest)}` : ''}`,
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
  [/^Ilhas Seafoam (.+)$/, (_, rest) => `Seafoam Islands ${translateText(rest)}`],
  [/^Estrada da Vitória (.+)$/, (_, rest) => `Victory Road ${rest}`],
  [/^Caverna de Cerulean (.+)$/, (_, rest) => `Cerulean Cave ${translateText(rest)}`],
  [/^\(água\)$/, () => '(water)'],
  [/^\(rio\)$/, () => '(river)'],
  [/^\(lago\)$/, () => '(lake)'],
  [
    /^(Malabarista|Faixa Preta|Domador|Pokémaníaco) (.+)$/,
    (_, cls, name) =>
      `${{ Malabarista: 'Juggler', 'Faixa Preta': 'Black Belt', Domador: 'Tamer', Pokémaníaco: 'Poké Maniac' }[cls]} ${name}`,
  ],
];

export function translateText(text, dictionary = EN_DICTIONARY) {
  if (typeof text !== 'string' || !text.trim()) return text;
  const leading = text.match(/^\s*/)[0];
  const trailing = text.match(/\s*$/)[0];
  const core = text.trim().replace(/\s+/g, ' ');
  const exact = CORE_OVERRIDES[core] ?? dictionary[core] ?? TYPE_NAMES[core];
  if (exact) return `${leading}${exact}${trailing}`;
  for (const [pattern, replace] of PATTERNS) {
    const match = core.match(pattern);
    if (match) return `${leading}${convertPtNumbers(replace(...match))}${trailing}`;
  }
  return convertPtNumbers(text);
}

const TRANSLATABLE_ATTRIBUTES = ['placeholder', 'title', 'aria-label', 'alt'];
const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE', 'PRE']);

function translateNode(root, dictionary) {
  if (!root) return;
  const doc = root.ownerDocument ?? globalThis.document;
  if (!doc) return;
  const walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  const textNodes = [];
  const elements = [];
  let node = walker.nextNode();
  while (node) {
    if (node.nodeType === 3) {
      if (!SKIP_TAGS.has(node.parentElement?.tagName)) textNodes.push(node);
    } else if (node.nodeType === 1 && !SKIP_TAGS.has(node.tagName)) {
      elements.push(node);
    }
    node = walker.nextNode();
  }
  for (const textNode of textNodes) {
    const translated = translateText(textNode.nodeValue, dictionary);
    if (translated !== textNode.nodeValue) textNode.nodeValue = translated;
  }
  for (const element of elements) {
    for (const attribute of TRANSLATABLE_ATTRIBUTES) {
      const value = element.getAttribute?.(attribute);
      if (value) {
        const translated = translateText(value, dictionary);
        if (translated !== value) element.setAttribute(attribute, translated);
      }
    }
  }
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
  let applying = false;
  const apply = (target) => {
    if (applying) return;
    applying = true;
    observer.disconnect();
    try {
      translateNode(target, EN_DICTIONARY);
    } finally {
      applying = false;
      observer.observe(root, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: TRANSLATABLE_ATTRIBUTES,
      });
    }
  };
  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type === 'characterData') apply(mutation.target.parentNode ?? root);
      else if (mutation.type === 'attributes') apply(mutation.target);
      else
        for (const added of mutation.addedNodes)
          apply(added.nodeType === 3 ? (added.parentNode ?? root) : added);
    }
  });
  apply(root);
  return () => observer.disconnect();
}
