// Caça Alfa personalizada + patrulha ao vivo (21/12/2026).
//
// Lógica pura da melhoria da aba Alfa: coleção a partir do resumo do save
// (somente leitura, 100% local), janela dia/noite pelo relógio do jogo,
// contador de patrulha ao vivo, checklist de captura pela mochila e o
// destino de mapa interno de cada campo de manada. Nada aqui escreve no
// save, prevê seed ou muda o sorteio: o Alfa continua 1 em 25 manadas —
// o ganho é ver mais líderes por hora e não perder o que aparecer.

import {
  ALPHA_CHANCE,
  ALPHA_CYCLE_SECONDS,
  ALPHA_HORDE_TABLES,
  alphaCumulative,
  alphaGroupsFor,
  alphaRoutesForSpecies,
  alphaSpeciesIds,
} from './alpha.js';
import { BALLS, captureChance } from './odds.js';
import { mapSpeciesNames } from './saveImport.js';

/**
 * Destino do mapa interativo de cada tabela de manada, para o link "ver
 * no mapa interno". `highlight` diz se o dataset do mapa interno tem a
 * área da tabela para destacar (conferido nos datasets route/city/
 * safari/woods/viridian-forest); sem destaque, o link abre o destino e a
 * tela rotula o limite. `visitedKeys` são as chaves de destino comparadas
 * com as flags visited_<zona>/place_discovered_<zona> do resumo para o
 * selo "destino já visitado" — comparação no nível do destino, sem
 * afirmar gate de insígnia (não tabelado).
 */
export const ALPHA_TABLE_MAP = {
  cerulean_juncos_horda: {
    destination: 'cerulean',
    highlight: true,
    visitedKeys: ['cerulean_city', 'cerulean'],
  },
  old_woods: {
    destination: 'forest',
    highlight: true,
    visitedKeys: ['viridian_forest', 'viridian_old_woods'],
  },
  old_woods_horda: {
    destination: 'forest',
    highlight: true,
    visitedKeys: ['viridian_forest', 'viridian_old_woods'],
  },
  pallet_grove: { destination: 'pallet', highlight: true, visitedKeys: ['pallet_town'] },
  pallet_town: { destination: 'pallet', highlight: true, visitedKeys: ['pallet_town'] },
  // Bosque de Pallet ficou fora do mapeamento interno por decisão do
  // Filipe: abre Vila Pallet sem destacar área, com o limite rotulado.
  pallet_woods: {
    destination: 'pallet',
    highlight: false,
    visitedKeys: ['pallet_woods', 'pallet_town'],
  },
  pewter_city: { destination: 'pewter', highlight: true, visitedKeys: ['pewter_city'] },
  pewter_pedreira_horda: { destination: 'pewter', highlight: true, visitedKeys: ['pewter_city'] },
  route_1: { destination: 'route-1', highlight: true, visitedKeys: ['route_1'] },
  route_1_east: { destination: 'route-1', highlight: true, visitedKeys: ['route_1'] },
  route_1_horda: { destination: 'route-1', highlight: true, visitedKeys: ['route_1'] },
  route_2: { destination: 'route-2', highlight: true, visitedKeys: ['route_2'] },
  route_2_grove: { destination: 'route-2', highlight: true, visitedKeys: ['route_2'] },
  route_2_prado: { destination: 'route-2', highlight: true, visitedKeys: ['route_2'] },
  route_2_prado_horda: { destination: 'route-2', highlight: true, visitedKeys: ['route_2'] },
  route_3_sope: { destination: 'route-3', highlight: true, visitedKeys: ['route_3'] },
  route_3_sope_horda: { destination: 'route-3', highlight: true, visitedKeys: ['route_3'] },
  route_4: { destination: 'route-4', highlight: true, visitedKeys: ['route_4'] },
  route_4_vale: { destination: 'route-4', highlight: true, visitedKeys: ['route_4'] },
  route_4_vale_horda: { destination: 'route-4', highlight: true, visitedKeys: ['route_4'] },
  route_5: { destination: 'route-5', highlight: true, visitedKeys: ['route_5'] },
  route_5_pasto: { destination: 'route-5', highlight: true, visitedKeys: ['route_5'] },
  route_5_pasto_horda: { destination: 'route-5', highlight: true, visitedKeys: ['route_5'] },
  route_13: { destination: 'route-13', highlight: true, visitedKeys: ['route_13'] },
  route_13_grove: { destination: 'route-13', highlight: true, visitedKeys: ['route_13'] },
  route_14: { destination: 'route-14', highlight: true, visitedKeys: ['route_14'] },
  route_14_grove: { destination: 'route-14', highlight: true, visitedKeys: ['route_14'] },
  route_15: { destination: 'route-15', highlight: true, visitedKeys: ['route_15'] },
  route_15_grove: { destination: 'route-15', highlight: true, visitedKeys: ['route_15'] },
  route_16: { destination: 'route-16', highlight: true, visitedKeys: ['route_16'] },
  route_16_grove: { destination: 'route-16', highlight: true, visitedKeys: ['route_16'] },
  route_17: { destination: 'route-17', highlight: true, visitedKeys: ['route_17'] },
  route_17_grove: { destination: 'route-17', highlight: true, visitedKeys: ['route_17'] },
  route_18: { destination: 'route-18', highlight: true, visitedKeys: ['route-18'] },
  route_18_grove: { destination: 'route-18', highlight: true, visitedKeys: ['route_18'] },
  route_22: { destination: 'route-22', highlight: true, visitedKeys: ['route_22'] },
  route_23: { destination: 'route-23', highlight: true, visitedKeys: ['route_23'] },
  route_24: { destination: 'route-24', highlight: true, visitedKeys: ['route_24'] },
  route_25: { destination: 'route-25', highlight: true, visitedKeys: ['route_25'] },
  route_25_promontorio: { destination: 'route-25', highlight: true, visitedKeys: ['route_25'] },
  route_25_promontorio_horda: {
    destination: 'route-25',
    highlight: true,
    visitedKeys: ['route_25'],
  },
  safari_vale_manada: {
    destination: 'safari',
    highlight: true,
    visitedKeys: ['safari_zone', 'safari'],
  },
  safari_vale_planicie: {
    destination: 'safari',
    highlight: true,
    visitedKeys: ['safari_zone', 'safari'],
  },
  viridian_city: { destination: 'viridian', highlight: true, visitedKeys: ['viridian_city'] },
  viridian_forest_enxame: {
    destination: 'forest',
    highlight: true,
    visitedKeys: ['viridian_forest'],
  },
};

/** Link para o destino do mapa interativo, com a área Alfa destacada quando dá. */
export function alphaMapHref(tableId) {
  const entry = ALPHA_TABLE_MAP[tableId];
  if (!entry) return null;
  return entry.highlight
    ? `#map/place/${entry.destination}?alfa=${encodeURIComponent(tableId)}`
    : `#map/place/${entry.destination}`;
}

/** Chaves de destino que o resumo marca como visitadas/descobertas. */
export function alphaVisitedKeys(resumo) {
  const keys = new Set();
  for (const list of [resumo?.zonas_visitadas, resumo?.lugares_descobertos]) {
    if (Array.isArray(list)) for (const key of list) if (typeof key === 'string') keys.add(key);
  }
  return keys;
}

/** O destino deste campo já aparece como visitado/descoberto no resumo? */
export function alphaRouteVisited(tableId, visitedKeys) {
  const entry = ALPHA_TABLE_MAP[tableId];
  if (!entry || !visitedKeys) return false;
  return entry.visitedKeys.some((key) => visitedKeys.has(key));
}

/**
 * Coleção Alfa do resumo: espécies das 41 com pelo menos um Alfa na
 * equipe/caixa (marca pue_alfa/alfa do resumo) e as faltantes com o
 * melhor ponto/horário de cada uma, da maior para a menor chance por
 * manada. A caixa inclui todos os Pokémon do arquivo importado; resumos
 * antigos podem ter só 30. Alfa fora da equipe/caixa não aparece aqui.
 */
export function alphaCollection(resumo) {
  const speciesIds = alphaSpeciesIds();
  const ownedNames = [...(resumo?.equipe ?? []), ...(resumo?.caixa ?? [])]
    .filter((mon) => mon?.alfa === true || mon?.pue_alfa === true)
    .map((mon) => mon.species);
  const ownedIds = new Set(mapSpeciesNames(ownedNames).ids.filter((id) => speciesIds.includes(id)));
  const visitedKeys = alphaVisitedKeys(resumo);
  const missing = speciesIds
    .filter((id) => !ownedIds.has(id))
    .map((id) => {
      const best = alphaRoutesForSpecies(id)[0] ?? null;
      return {
        id,
        best,
        bestVisited: best ? alphaRouteVisited(best.tableId, visitedKeys) : false,
      };
    })
    .sort((a, b) => (b.best?.alphaChance ?? 0) - (a.best?.alphaChance ?? 0) || a.id - b.id);
  return {
    total: speciesIds.length,
    ownedIds: [...ownedIds].sort((a, b) => a - b),
    ownedCount: ownedIds.size,
    missing,
    visitedKeys,
  };
}

// --- Relógio do jogo e janela dia/noite ---------------------------------
// Relógio 20× (data/time.json): dia dos encontros 06:00–17:30
// (≈34,5 min reais) e noite 17:30–06:00 (≈37,5 min reais).

export const GAME_CLOCK_SCALE = 20;
export const DAY_START_MINUTES = 6 * 60;
export const NIGHT_START_MINUTES = 17 * 60 + 30;
export const DAY_WINDOW_REAL_MINUTES = (NIGHT_START_MINUTES - DAY_START_MINUTES) / GAME_CLOCK_SCALE;
export const NIGHT_WINDOW_REAL_MINUTES =
  (24 * 60 - (NIGHT_START_MINUTES - DAY_START_MINUTES)) / GAME_CLOCK_SCALE;

/** Minutos do dia [0, 1440) a partir do clock_minutes acumulado do save. */
export function gameMinutesOfDay(clockMinutes) {
  if (clockMinutes == null || clockMinutes === '') return null;
  const value = Number(clockMinutes);
  if (!Number.isFinite(value) || value < 0) return null;
  return ((value % 1440) + 1440) % 1440;
}

export function gamePeriodAt(minutesOfDay) {
  const minutes = gameMinutesOfDay(minutesOfDay);
  if (minutes == null) return null;
  return minutes >= DAY_START_MINUTES && minutes < NIGHT_START_MINUTES ? 'dia' : 'noite';
}

/** Janela atual: período, fim, restante em minutos do jogo e reais. */
export function gameWindowAt(minutesOfDay) {
  const minutes = gameMinutesOfDay(minutesOfDay);
  if (minutes == null) return null;
  const period = gamePeriodAt(minutes);
  const endsAt = period === 'dia' ? NIGHT_START_MINUTES : DAY_START_MINUTES;
  const remainingGameMinutes = (endsAt - minutes + 1440) % 1440 || 1440;
  return {
    period,
    minutes,
    endsAt,
    remainingGameMinutes,
    remainingRealMinutes: remainingGameMinutes / GAME_CLOCK_SCALE,
    windowRealMinutes: period === 'dia' ? DAY_WINDOW_REAL_MINUTES : NIGHT_WINDOW_REAL_MINUTES,
  };
}

/**
 * Projeção rotulada da hora do jogo: se o jogador estiver jogando desde a
 * gravação do save (saved_at), o relógio 20× andou junto. Menu/diálogo
 * pausam o relógio do jogo, então a projeção é teto, não fato — a tela
 * rotula como "se estiver jogando desde então".
 */
export function projectGameClock({ clockMinutes, savedAt, now = Date.now() } = {}) {
  const savedMinutes = gameMinutesOfDay(clockMinutes);
  const savedMs = typeof savedAt === 'string' ? Date.parse(savedAt) : Number(savedAt);
  if (savedMinutes == null || !Number.isFinite(savedMs)) return null;
  const elapsedRealMinutes = (now - savedMs) / 60000;
  if (elapsedRealMinutes < 0) return null;
  return {
    savedMinutes,
    projectedMinutes: gameMinutesOfDay(savedMinutes + elapsedRealMinutes * GAME_CLOCK_SCALE),
    elapsedRealMinutes,
  };
}

/** Projeção a partir de uma hora informada manualmente e do instante dela. */
export function projectManualClock({ minutesOfDay, anchorAt, now = Date.now() } = {}) {
  const anchorMinutes = gameMinutesOfDay(minutesOfDay);
  const anchorMs = Number(anchorAt);
  if (anchorMinutes == null || !Number.isFinite(anchorMs)) return null;
  const elapsedRealMinutes = (now - anchorMs) / 60000;
  if (elapsedRealMinutes < 0) return null;
  return {
    savedMinutes: anchorMinutes,
    projectedMinutes: gameMinutesOfDay(anchorMinutes + elapsedRealMinutes * GAME_CLOCK_SCALE),
    elapsedRealMinutes,
  };
}

/** "HH:MM" a partir de minutos do dia. */
export function formatGameTime(minutesOfDay) {
  const minutes = gameMinutesOfDay(minutesOfDay);
  if (minutes == null) return '—';
  const total = Math.floor(minutes);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

/** "HH:MM" digitado -> minutos do dia (null se inválido). */
export function parseGameTimeInput(value) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(String(value ?? '').trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
}

// --- Patrulha ao vivo -----------------------------------------------------
// Contador persistido de manadas vistas: probabilidade acumulada ao vivo
// 1 − (24/25)^n, metas 50/90/99% (17/57/113 manadas) e cronômetro de
// ritmo por timestamps (sobrevive a aba em segundo plano, sem depender
// de interval rodando).

export const ALPHA_PATROL_KEY = 'pokeatlas-alpha-patrol';
export const ALPHA_PATROL_GOALS = [0.5, 0.9, 0.99].map((goal) => ({
  goal,
  groups: alphaGroupsFor(goal, ALPHA_CHANCE),
}));

export function sanitizePatrolState(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    return { count: 0, startedAt: null, vibrate: false };
  const count = Math.max(0, Math.min(100000, Math.floor(Number(value.count)) || 0));
  const startedAt =
    Number.isFinite(Number(value.startedAt)) && Number(value.startedAt) > 0
      ? Number(value.startedAt)
      : null;
  return { count, startedAt: count > 0 ? startedAt : null, vibrate: value.vibrate === true };
}

/** Meta recém-cruzada ao passar de `before` para `after` manadas (ou null). */
export function patrolGoalCrossed(before, after) {
  return ALPHA_PATROL_GOALS.find(({ groups }) => before < groups && after >= groups) ?? null;
}

export function patrolStats(state, now = Date.now()) {
  const { count, startedAt } = sanitizePatrolState(state);
  const elapsedSeconds = startedAt != null ? Math.max(0, (now - startedAt) / 1000) : null;
  const secondsPerGroup = elapsedSeconds != null && count > 0 ? elapsedSeconds / count : null;
  const pace = secondsPerGroup ?? ALPHA_CYCLE_SECONDS;
  return {
    count,
    cumulative: alphaCumulative(count),
    elapsedSeconds,
    secondsPerGroup,
    referenceCycleSeconds: ALPHA_CYCLE_SECONDS,
    goals: ALPHA_PATROL_GOALS.map(({ goal, groups }) => ({
      goal,
      groups,
      reached: count >= groups,
      remaining: Math.max(0, groups - count),
      etaSeconds: count >= groups ? 0 : (groups - count) * pace,
    })),
  };
}

// --- Checklist de captura pela mochila ------------------------------------

/**
 * Bolas para o Alfa do melhor ponto da espécie alvo: chance real com HP
 * cheio e com HP quase zerado (~1%, perto de 1 HP) + sono, com a taxa
 * Alfa max(3, taxa/2) da fórmula do jogo. Com mochila do resumo, entra a
 * quantidade que o jogador tem e a chance acumulada gastando o estoque
 * no cenário de HP baixo + sono; sem save, quantidade é null (a tela não
 * inventa mochila). Nível usado: meio da faixa do Alfa nesse ponto —
 * importa para a Nest Ball, forte em Alfa de nível baixo.
 */
export function alphaCaptureChecklist({ catchRate, types = [], level, bag = null } = {}) {
  const lv = Math.min(100, Math.max(1, Math.floor(Number(level)) || 20));
  const rows = BALLS.map((ball) => {
    const full = captureChance({
      catchRate,
      hpPercent: 100,
      ballId: ball.id,
      status: 'nenhum',
      level: lv,
      types,
      alpha: true,
    });
    const lowSleep = captureChance({
      catchRate,
      hpPercent: 1,
      ballId: ball.id,
      status: 'sleep',
      level: lv,
      types,
      alpha: true,
    });
    if (!full || !lowSleep) return null;
    const quantity =
      bag && typeof bag === 'object' ? Math.max(0, Math.floor(Number(bag[ball.id])) || 0) : null;
    return {
      ballId: ball.id,
      ballName: ball.nome,
      guaranteed: ball.guaranteed === true,
      safariOnly: ball.id === 'safari_ball',
      quantity,
      fullHpChance: full.chance,
      lowHpSleepChance: lowSleep.chance,
      ballMult: lowSleep.ballMult,
      stockChance:
        quantity != null && quantity > 0
          ? 1 - Math.pow(1 - lowSleep.chance, quantity)
          : quantity === 0
            ? 0
            : null,
    };
  }).filter(Boolean);
  return rows.sort(
    (a, b) =>
      Number(b.guaranteed) - Number(a.guaranteed) || b.lowHpSleepChance - a.lowHpSleepChance,
  );
}

/** Todas as tabelas de manada têm destino de mapa definido? (trava de dados) */
export function alphaTablesWithoutMap() {
  return ALPHA_HORDE_TABLES.filter((table) => !ALPHA_TABLE_MAP[table.id]).map((table) => table.id);
}
