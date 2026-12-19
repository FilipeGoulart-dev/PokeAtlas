// Fases 2 e 3 do plano do save (protótipo unificado de 18 dez 2026):
// pesca (PUE 1.0.8), nadadores (PUE 1.0.3, rotulado), Pokédex sincronizada,
// "O que falta" e dica por localização. Lógica pura, sem React, para testar.
//
// Honestidade de dados: chance é sempre peso dentro da tabela/faixa, nunca
// probabilidade por minuto; campo ausente vira "a informar" na interface.
import fishingData from './data/pue-fishing.json' with { type: 'json' };
import swimmersData from './data/pue-swimmers.json' with { type: 'json' };
import progressData from './data/pue-progress.json' with { type: 'json' };
import { mapSpeciesNames } from './saveImport.js';
import { FISHING_EXCLUSIVE_IDS } from './fishingExclusive.js';
import { saveStatusSets, statusOf, dexSyncSummary } from './saveStatusSets.js';

export { saveStatusSets, statusOf, dexSyncSummary };

export { FISHING_EXCLUSIVE_IDS };

export const FISHING = fishingData;
export const SWIMMERS = swimmersData;
export const PROGRESS = progressData;

export const SWIMMER_EXCLUSIVE_IDS = new Set(
  SWIMMERS.registros.filter((r) => r.exclusivo_da_agua).map((r) => r.dex_id),
);

export function normalizeSearchText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

const matches = (query, ...fields) =>
  !query || fields.some((field) => normalizeSearchText(field).includes(query));

const FAIXA_ORDER = { raso: 0, medio: 1, fundo: 2 };
const ROD_REACH = { 'Old Rod': 0, 'Good Rod': 1, 'Super Rod': 2 };

/**
 * Filtra os registros de pesca. `vara` é a melhor vara que o jogador tem
 * ('Old Rod' só alcança o raso; 'Good Rod' até o médio; 'Super Rod' tudo).
 */
export function filterFishing({
  search = '',
  faixa = 'all',
  vara = 'all',
  onlyExclusive = false,
} = {}) {
  const q = normalizeSearchText(search);
  return FISHING.registros
    .filter(
      (r) =>
        matches(q, r.especie, r.zona, r.zona_id) &&
        (faixa === 'all' || r.faixa === faixa) &&
        (vara === 'all' || FAIXA_ORDER[r.faixa] <= ROD_REACH[vara]) &&
        (!onlyExclusive || r.exclusivo_da_pesca),
    )
    .sort(
      (a, b) =>
        a.zona.localeCompare(b.zona) ||
        FAIXA_ORDER[a.faixa] - FAIXA_ORDER[b.faixa] ||
        b.chance_na_faixa_pct - a.chance_na_faixa_pct ||
        a.especie.localeCompare(b.especie),
    );
}

/**
 * Filtra os nadadores. `horario`: 'all' | 'day' | 'night' — no período, só
 * entram as linhas elegíveis e a chance exibida é a recalculada do período
 * (chance_dia_pct/chance_noite_pct do dataset).
 */
export function filterSwimmers({
  search = '',
  tipoAgua = 'all',
  horario = 'all',
  onlyExclusive = false,
} = {}) {
  const q = normalizeSearchText(search);
  return SWIMMERS.registros
    .filter((r) => {
      if (!matches(q, r.especie, r.local)) return false;
      if (tipoAgua !== 'all' && (r.tipo_agua ?? 'a informar') !== tipoAgua) return false;
      if (onlyExclusive && !r.exclusivo_da_agua) return false;
      if (horario === 'day' && r.chance_dia_pct == null) return false;
      if (horario === 'night' && r.chance_noite_pct == null) return false;
      return true;
    })
    .map((r) => ({
      ...r,
      chance_exibida_pct:
        horario === 'day'
          ? r.chance_dia_pct
          : horario === 'night'
            ? r.chance_noite_pct
            : r.chance_tabela_pct,
    }))
    .sort(
      (a, b) =>
        a.local.localeCompare(b.local) ||
        b.chance_exibida_pct - a.chance_exibida_pct ||
        a.especie.localeCompare(b.especie),
    );
}

export const SWIMMER_WATER_TYPES = [
  ...new Set(SWIMMERS.registros.map((r) => r.tipo_agua ?? 'a informar')),
].sort((a, b) => a.localeCompare(b, 'pt-BR'));

/** Pedidos pendentes/concluídos cruzando o dataset (38) com o resumo. */
export function questChecklist(resumo) {
  const done = new Set(resumo?.pedidos_concluidos ?? []);
  const pedidos = PROGRESS.pedidos.map((p) => ({ ...p, concluido: done.has(p.id) }));
  return {
    total: pedidos.length,
    concluidos: pedidos.filter((p) => p.concluido).length,
    pendentes: pedidos.filter((p) => !p.concluido),
    todos: pedidos,
    // Ids concluídos no save que não existem no dataset: não inventar título.
    desconhecidos: [...done].filter((id) => !PROGRESS.pedidos.some((p) => p.id === id)),
  };
}

export function formatPlaceId(id) {
  return String(id)
    .split('_')
    .map((part) => (part === 'route' ? 'Rota' : part.charAt(0).toUpperCase() + part.slice(1)))
    .join(' ');
}

/** Lugares e segredos: descobertos do save × totais derivados rotulados. */
export function placesAndSecrets(resumo) {
  const discoveredPlaces = new Set(resumo?.lugares_descobertos ?? []);
  const discoveredSecrets = resumo?.segredos_descobertos ?? [];
  return {
    lugares: {
      total: PROGRESS.lugares.total,
      descobertos: PROGRESS.lugares.ids.filter((id) => discoveredPlaces.has(id)),
      faltantes: PROGRESS.lugares.ids.filter((id) => !discoveredPlaces.has(id)),
      // Descobertos no save fora da lista derivada: mostrar como estão.
      foraDaLista: [...discoveredPlaces].filter((id) => !PROGRESS.lugares.ids.includes(id)),
    },
    segredos: {
      total: PROGRESS.segredos.total,
      descobertos: discoveredSecrets,
      // O dataset só traz o total derivado; os ids não descobertos são
      // "a informar", não uma lista inventada.
      faltantesConhecidos: null,
    },
  };
}

/**
 * Próxima etapa como SUGESTÃO derivada (localização + insígnias), nunca como
 * fato do jogo: próxima insígnia na ordem do PUE que o save ainda não tem.
 */
export function nextStepSuggestion(resumo) {
  if (!resumo) return null;
  const owned = new Set(resumo.insignias ?? []);
  const next = PROGRESS.insignias.find((badge) => !owned.has(badge.id)) ?? null;
  return {
    localizacao: resumo.treinador?.localizacao ?? null,
    proximaInsignia: next,
    insignias: owned.size,
    totalInsignias: PROGRESS.insignias.length,
  };
}

const LOCATION_PREFIX = (location) =>
  normalizeSearchText(location)
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');

/**
 * Dica por localização: cruza a localização do resumo com pesca, nadadores e
 * encontros de terra (cobertura parcial: Rota 3, Rota 4 e Cerulean).
 * Sem inventar proximidade: só casa por prefixo de id; o único caso
 * "logo adiante" é o documentado no protótipo (Rota 3 → Rota 4/Cerulean),
 * rotulado como sugestão.
 */
export function locationTip(resumo) {
  const location = resumo?.treinador?.localizacao ?? null;
  if (!location) return null;
  const prefix = LOCATION_PREFIX(location);
  const sets = saveStatusSets(resumo);
  const bySpeciesBest = (rows, chanceOf) => {
    const best = new Map();
    for (const row of rows) {
      const current = best.get(row.especie);
      if (!current || chanceOf(row) > chanceOf(current)) best.set(row.especie, row);
    }
    return [...best.values()].sort((a, b) => chanceOf(b) - chanceOf(a));
  };

  const fishingHere = FISHING.registros.filter(
    (r) => r.zona_id === prefix || r.zona_id.startsWith(prefix + '_'),
  );
  let fishingAhead = [];
  if (!fishingHere.length && prefix === 'route_3') {
    fishingAhead = FISHING.registros.filter(
      (r) => r.zona_id.startsWith('route_4_') || r.zona_id.startsWith('cerulean_'),
    );
  }
  const swimmersHere = SWIMMERS.registros.filter((r) =>
    r.arquivo.replace(/\.json$/, '').startsWith(prefix),
  );
  const landHere = PROGRESS.encontros_terra.registros.filter(
    (r) => r.tabela === prefix || r.tabela.startsWith(prefix + '_'),
  );
  // Chance de terra = peso dentro da própria tabela de encontro.
  const tableTotals = new Map();
  for (const row of PROGRESS.encontros_terra.registros)
    tableTotals.set(row.tabela, (tableTotals.get(row.tabela) ?? 0) + row.peso);
  const landWithChance = landHere.map((r) => ({
    ...r,
    chance_na_tabela_pct: tableTotals.get(r.tabela)
      ? Math.round((r.peso / tableTotals.get(r.tabela)) * 1000) / 10
      : null,
  }));

  const annotate = (rows) => rows.map((r) => ({ ...r, status: statusOf(sets, r.dex_id ?? null) }));
  return {
    localizacao: location,
    pesca: annotate(bySpeciesBest(fishingHere, (r) => r.chance_na_faixa_pct)),
    pescaAdiante: annotate(bySpeciesBest(fishingAhead, (r) => r.chance_na_faixa_pct)),
    nadadores: annotate(bySpeciesBest(swimmersHere, (r) => r.chance_tabela_pct)),
    terra: annotate(
      bySpeciesBest(
        landWithChance.map((r) => ({ ...r, dex_id: mapSpeciesNames([r.especie]).ids[0] ?? null })),
        (r) => r.chance_na_tabela_pct ?? 0,
      ),
    ),
    coberturaTerra: PROGRESS.encontros_terra,
  };
}

export const BEHAVIOR_LABELS = {
  passive: 'passivo',
  flee: 'foge',
  aggressive: 'agressivo',
};

export const RARITY_LABELS = {
  comum: 'comum',
  incomum: 'incomum',
  raro: 'raro',
  ultra_raro: 'ultra raro',
};

export const FAIXA_LABELS = { raso: 'raso', medio: 'médio', fundo: 'fundo' };
