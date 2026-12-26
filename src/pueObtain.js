import locations from './data/pba-locations.js';
import staticEncounters from './data/pue-static-encounters.json' with { type: 'json' };
import fishing from './data/pue-fishing.json' with { type: 'json' };
import guideReference from './data/pue-guide-reference.json' with { type: 'json' };
import pueBattle from './data/pue-battle.json' with { type: 'json' };
import catalogues from './data/pba-game-catalogues.json' with { type: 'json' };
import { pokemonById } from './pokedex.js';

// ---------------------------------------------------------------------------
// Obtenção no PUE 1.0.11 — onde/como conseguir cada espécie, só com o que a
// wiki já documenta (avaliação de 24 dez 2026, §2.4):
//   1. encontro selvagem (game-locations.json, arquivos do jogo);
//   2. encontro fixo/evento documentado (pue-static-encounters.json);
//   3. pesca (pue-fishing.json, dados do jogo);
//   4. evolução de uma forma obtível (cadeia da Pokédex + método do dataset
//      do jogo, pue-battle.json);
//   5. nota documentada do guia (inicial, presente etc.).
// Sem nenhuma dessas fontes, a espécie NÃO é obtível documentada: a função
// devolve null e a interface marca "obtenção a informar" — nunca estima.
// ---------------------------------------------------------------------------

const itemNames = new Map(catalogues.items.map((item) => [item.id, item.name]));

const bestFishingRecord = (pokemonId) => {
  let best = null;
  for (const record of fishing.registros ?? []) {
    if (record.dex_id !== pokemonId) continue;
    if (!best || (record.chance_na_faixa_pct ?? 0) > (best.chance_na_faixa_pct ?? 0)) best = record;
  }
  return best;
};

/** Rota direta (sem evolução) da espécie, ou null. */
function directRoute(pokemonId) {
  const encounters = locations.species[pokemonId]?.encounters ?? [];
  if (encounters.length) {
    const best = [...encounters].sort(
      (a, b) => (b.weight ?? 0) - (a.weight ?? 0) || a.location.localeCompare(b.location),
    )[0];
    return {
      kind: 'wild',
      speciesId: pokemonId,
      location: best.location,
      weight: best.weight,
      // Chance real da PR #126 (peso ÷ soma da mesma tabela/modo, em %):
      // presente só onde a tabela define chance fixa — ausente (null) em
      // tabelas que escalam com a equipe, registros de chuva e linhas do
      // Ditto furtivo, onde o consumidor deve manter o Peso.
      chance: best.chance ?? null,
      scalesWithParty: Boolean(best.scalesWithParty),
      period: best.period,
      min: best.min,
      max: best.max,
      disguised: Boolean(best.disguised),
    };
  }
  const fixed = staticEncounters[pokemonId];
  if (fixed) {
    return {
      kind: 'static',
      speciesId: pokemonId,
      place: fixed.place,
      method: fixed.method ?? 'Encontro fixo',
      level: fixed.level ?? null,
      levelText: fixed.levelText ?? null,
      note: fixed.note ?? null,
    };
  }
  const record = bestFishingRecord(pokemonId);
  if (record) {
    return {
      kind: 'fishing',
      speciesId: pokemonId,
      zone: record.zona,
      chancePct: record.chance_na_faixa_pct ?? null,
      rod: record.vara_minima ?? null,
      min: record.nivel_min ?? null,
      max: record.nivel_max ?? null,
    };
  }
  return null;
}

const METHOD_LABELS = {
  trade: 'por troca',
  moonlight: 'sob o luar (método do jogo)',
  shed: 'método especial do jogo (descamação)',
};

/** Condição de um passo de evolução, do dataset do jogo (com reserva da Pokédex). */
function stepCondition(fromId, toId, pokedexText) {
  const entry = (pueBattle.species[fromId]?.evolution ?? []).find((e) => e.id === toId);
  if (entry?.method === 'level' && entry.level != null)
    return { method: 'level', level: entry.level };
  if (entry?.method === 'item' && entry.item)
    return { method: 'item', item: itemNames.get(entry.item) ?? entry.item };
  if (pokedexText && pokedexText !== 'Condições variadas')
    return { method: entry?.method ?? 'other', text: pokedexText };
  if (entry?.method && METHOD_LABELS[entry.method])
    return { method: entry.method, text: METHOD_LABELS[entry.method] };
  return { method: entry?.method ?? 'other', text: null };
}

/**
 * Melhor rota documentada para obter a espécie no PUE 1.0.11, ou null quando
 * a wiki não documenta obtenção nenhuma ("obtenção a informar").
 * Rotas: { kind: 'wild' | 'static' | 'fishing', ... } diretas;
 * { kind: 'evolution', base, steps } via forma básica obtível;
 * { kind: 'note', text } pela nota do guia.
 */
export function obtainRoute(pokemonId) {
  const direct = directRoute(pokemonId);
  if (direct) return { ...direct, targetId: pokemonId };

  // Sobe a cadeia de pré-evoluções até achar uma forma com rota direta.
  const steps = [];
  const seen = new Set([pokemonId]);
  let current = pokemonById[pokemonId];
  while (current?.evolution?.prev) {
    const [prevRaw, conditionText] = current.evolution.prev;
    const prevId = Number(prevRaw);
    if (!Number.isFinite(prevId) || seen.has(prevId)) break;
    seen.add(prevId);
    steps.unshift({
      fromId: prevId,
      fromName: pokemonById[prevId]?.name ?? `#${prevId}`,
      toId: current.id,
      toName: current.name,
      ...stepCondition(prevId, current.id, conditionText),
    });
    const base = directRoute(prevId);
    if (base) return { kind: 'evolution', targetId: pokemonId, base, steps };
    current = pokemonById[prevId];
  }

  const note = guideReference.specialEncounters?.[pokemonId];
  if (note) return { kind: 'note', targetId: pokemonId, text: note };
  return null;
}

/** A espécie tem obtenção documentada no PUE 1.0.11? */
export function isObtainable(pokemonId) {
  return obtainRoute(pokemonId) !== null;
}
