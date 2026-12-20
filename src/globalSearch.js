// Busca global do PokéAtlas: lógica pura, sem dados nem DOM.
// O índice (Pokémon, golpes, itens/TMs, lugares, treinadores e ferramentas)
// é montado sob demanda em globalSearchIndex.js e passado para searchEntries.

export const SEARCH_GROUPS = [
  ['pokemon', 'Pokémon'],
  ['move', 'Golpes'],
  ['item', 'Itens e TMs'],
  ['place', 'Lugares'],
  ['trainer', 'Treinadores'],
  ['tool', 'Ferramentas e páginas'],
];

// Sem acento, minúsculas e só letras/números separados por espaço:
// "Pokédex" e "pokedex" viram a mesma coisa, "TM51" continua "tm51".
export function normalizeGlobalSearch(text) {
  return String(text ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function tokenScore(token, title, haystack) {
  if (title === token) return 100;
  if (title.startsWith(token)) return 80;
  if (title.split(' ').some((word) => word.startsWith(token))) return 60;
  if (title.includes(token)) return 40;
  if (haystack.split(' ').some((word) => word.startsWith(token))) return 25;
  if (haystack.includes(token)) return 15;
  return 0;
}

// Pontua uma entrada contra a consulta; 0 = não corresponde.
// Todos os termos precisam aparecer (título ou palavras-chave).
export function scoreEntry(entry, query) {
  const normalized = normalizeGlobalSearch(query);
  if (!normalized) return 0;
  const title = normalizeGlobalSearch(entry.title);
  const haystack = normalizeGlobalSearch(
    `${entry.title} ${entry.subtitle ?? ''} ${entry.keywords ?? ''}`,
  );
  // Número da Dex: "25", "#25" e "025" acham o Pikachu na frente de tudo.
  const dexQuery = normalized.replace(/^#/, '');
  if (entry.kind === 'pokemon' && /^\d+$/.test(dexQuery) && entry.pokemonId === Number(dexQuery)) {
    return 1000;
  }
  let score = 0;
  for (const token of normalized.split(' ')) {
    const value = tokenScore(token, title, haystack);
    if (!value) return 0;
    score += value;
  }
  // Título inteiro igual à consulta (ex.: "pikachu", "tm51 submission") primeiro.
  if (title === normalized) score += 50;
  return score;
}

// Retorna [{ kind, label, results }] na ordem dos grupos, sem grupo vazio.
export function searchEntries(entries, query, { perGroup = 6 } = {}) {
  if (!normalizeGlobalSearch(query)) return [];
  const byKind = new Map(SEARCH_GROUPS.map(([kind]) => [kind, []]));
  for (const entry of entries) {
    const score = scoreEntry(entry, query);
    if (score > 0 && byKind.has(entry.kind)) byKind.get(entry.kind).push({ entry, score });
  }
  return SEARCH_GROUPS.flatMap(([kind, label]) => {
    const results = byKind
      .get(kind)
      .sort(
        (a, b) =>
          b.score - a.score ||
          a.entry.title.localeCompare(b.entry.title, 'pt-BR', { numeric: true }),
      )
      .slice(0, perGroup)
      .map(({ entry }) => entry);
    return results.length ? [{ kind, label, results }] : [];
  });
}
