import pueBattle from './data/pue-battle.json' with { type: 'json' };
import catalogues from './data/pba-game-catalogues.json' with { type: 'json' };
import guideReference from './data/pue-guide-reference.json' with { type: 'json' };
import { learnableMoves, levelLabel, moveKey, referenceGame } from './learnsets.js';
import { TYPES } from './typeChart.js';

// ---------------------------------------------------------------------------
// Learnsets do próprio PUE (dataset do jogo) para as sugestões de golpes.
//
// Fonte primária (avaliação de 24 dez 2026, §2.3): `pue-battle.json` +
// catálogo de golpes do jogo (`pba-game-catalogues.json`, extraído do projeto
// Godot do PUE 1.0.11) — os mesmos dados da aba "Golpes" da ficha
// (PokemonMoves.jsx) e do simulador de batalha. A referência externa
// (FR/LG + PokeAPI, em learnsets.js) só entra como reserva ROTULADA quando a
// espécie não está no dataset do jogo.
// ---------------------------------------------------------------------------

const CATEGORY_LABELS = { physical: 'Físico', special: 'Especial', status: 'Status' };

const pueMovesById = new Map(catalogues.moves.map((move) => [move.id, move]));

const typeLabel = (type) =>
  TYPES.find((entry) => entry.toLowerCase() === String(type).toLowerCase()) ??
  (type ? type[0].toUpperCase() + type.slice(1) : '');

/** Golpe do dataset do PUE no mesmo formato devolvido por learnsets.js. */
export function pueMoveInfo(moveId, catalogue = null, source = null) {
  const move = pueMovesById.get(moveId);
  if (!move) return null;
  const key = moveKey(moveId);
  const guide = catalogue?.get(key);
  return {
    key,
    name: move.name,
    portugueseName: guide?.portugueseName || null,
    type: typeLabel(move.type),
    category: CATEGORY_LABELS[move.category] ?? 'Status',
    power: move.power ?? 0,
    accuracy: move.accuracy ?? 0,
    pp: move.uses ?? null,
    inCatalogue: Boolean(guide),
    catalogueId: guide?.id || null,
    source,
    pue: true,
  };
}

/** A espécie está no dataset de golpes do PUE? */
export function hasPueLearnset(pokemonId) {
  return Boolean(pueBattle.species[pokemonId]);
}

/**
 * Todos os golpes distintos que a espécie aprende NO PUE (por nível, depois
 * os extras de TM/tutor/evolução), no formato de learnableMoves().
 * Devolve null quando a espécie não está no dataset do jogo.
 */
export function pueLearnableMoves(pokemonId, catalogue = null) {
  const species = pueBattle.species[pokemonId];
  if (!species) return null;
  const methods = guideReference.learnMethods?.[pokemonId] ?? {};
  const byKey = new Map();
  for (const [level, moveId] of species.learnset ?? []) {
    const info = pueMoveInfo(moveId, catalogue, levelLabel(level));
    if (info && !byKey.has(info.key)) byKey.set(info.key, info);
  }
  for (const moveId of species.extraMoves ?? []) {
    const info = pueMoveInfo(moveId, catalogue, methods[moveId] ?? 'TM/tutor');
    if (info && !byKey.has(info.key)) byKey.set(info.key, info);
  }
  return [...byKey.values()];
}

/**
 * Fonte unificada das sugestões de golpes (Montador e ficha):
 * dataset do PUE quando a espécie está nele; referência externa rotulada
 * caso contrário. `reference` traz o nome do jogo de referência (ou null).
 */
export function suggestionMoves(pokemonId, catalogue = null) {
  const pue = pueLearnableMoves(pokemonId, catalogue);
  if (pue) return { moves: pue, source: 'pue', reference: null };
  return {
    moves: learnableMoves(pokemonId, catalogue ?? undefined),
    source: 'reference',
    reference: referenceGame(pokemonId),
  };
}
