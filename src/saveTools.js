import { getAtlasStorage } from './atlasStorage.js';
import { sanitizeTeam } from './teamBuilder.js';
import { mapSpeciesNames } from './saveImport.js';
import talents from './data/pue-talents.json' with { type: 'json' };

export const TEAM_KEY = 'pokeatlas-team';
export const TEAM_SOURCE_KEY = 'pokeatlas-team-source';
export const TEAM_MANUAL_KEY = 'pokeatlas-team-manual';
export const TALENT_RANKS_KEY = 'pokeatlas-pue-talents';
export const TALENT_SOURCE_KEY = 'pokeatlas-pue-talents-source';
export const TALENT_MANUAL_KEY = 'pokeatlas-pue-talents-manual';
export const TALENT_LEVEL_KEY = 'pokeatlas-pue-talents-level';
export const TALENT_LEVEL_SOURCE_KEY = 'pokeatlas-pue-talents-level-source';
export const TALENT_RESET_KEY = 'pokeatlas-pue-talents-reset';

const talentById = new Map(
  Object.values(talents)
    .flat()
    .map((talent) => [talent.id, talent]),
);
const sources = new Set(['auto', 'save', 'manual']);

export function readStored(storage, key) {
  try {
    return JSON.parse((storage ?? getAtlasStorage())?.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}

export const sanitizeSource = (value, fallback = 'auto') => (sources.has(value) ? value : fallback);
export const sanitizeStoredTeam = (value) => sanitizeTeam(value, undefined, true);
export const sanitizeTeamBackup = (value) =>
  Array.isArray(value) ? sanitizeStoredTeam(value) : null;

/** O estado antigo sem marcador é manual se já havia uma equipe escolhida. */
export function initialTeamSource(storage) {
  const source = readStored(storage, TEAM_SOURCE_KEY);
  if (sources.has(source)) return source;
  return sanitizeTeam(readStored(storage, TEAM_KEY)).length ? 'manual' : 'auto';
}

/** Preserva os ranks conhecidos do save, inclusive se a wiki mudou dependências. */
export function sanitizeKnownTalentRanks(value) {
  const ranks = {};
  if (!value || typeof value !== 'object' || Array.isArray(value)) return ranks;
  for (const [id, rank] of Object.entries(value)) {
    const talent = talentById.get(id);
    if (talent && Number.isInteger(rank) && rank >= 1 && rank <= talent.max) ranks[id] = rank;
  }
  return ranks;
}

export function initialTalentSource(storage) {
  const source = readStored(storage, TALENT_SOURCE_KEY);
  if (sources.has(source)) return source;
  return Object.keys(sanitizeKnownTalentRanks(readStored(storage, TALENT_RANKS_KEY))).length
    ? 'manual'
    : 'auto';
}

export function sanitizeTalentBackup(value) {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? sanitizeKnownTalentRanks(value)
    : null;
}

export function sanitizeTalentLevel(value) {
  if (value === '' || value === null || value === undefined) return '';
  const level = Number(value);
  return Number.isInteger(level) && level >= 1 && level <= 50 ? String(level) : '';
}

export function initialTalentLevelSource(storage) {
  const source = readStored(storage, TALENT_LEVEL_SOURCE_KEY);
  if (source === 'manual' || source === 'auto') return source;
  const level = sanitizeTalentLevel(readStored(storage, TALENT_LEVEL_KEY));
  // O valor 12 antigo era gravado automaticamente ao abrir o Guia; não é prova
  // de uma escolha manual. Os demais valores legados são preservados.
  return level && level !== '12' ? 'manual' : 'auto';
}

export function sanitizeNullableBoolean(value) {
  return typeof value === 'boolean' ? value : null;
}

export function sameTeam(a, b) {
  return (
    Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((id, i) => id === b[i])
  );
}

export function sameTalentRanks(a, b) {
  const left = Object.entries(a ?? {}).sort(([a], [b]) => a.localeCompare(b));
  const right = Object.entries(b ?? {}).sort(([a], [b]) => a.localeCompare(b));
  return JSON.stringify(left) === JSON.stringify(right);
}

/** Mantém a ordem e espécies repetidas; desconhecidas ficam fora da Pokédex. */
export function saveTeamIds(resumo) {
  if (!Array.isArray(resumo?.equipe)) return [];
  return resumo.equipe.slice(0, 6).flatMap((mon) => mapSpeciesNames([mon?.species]).ids);
}

export function saveTeamUnknown(resumo) {
  if (!Array.isArray(resumo?.equipe)) return [];
  return [
    ...new Set(resumo.equipe.slice(0, 6).flatMap((mon) => mapSpeciesNames([mon?.species]).missing)),
  ];
}

export function saveBoxIds(resumo) {
  if (!Array.isArray(resumo?.caixa)) return [];
  return mapSpeciesNames(resumo.caixa.map((mon) => mon?.species)).ids;
}

export function bestSaveRod(resumo) {
  const bag = resumo?.mochila;
  if (!bag || typeof bag !== 'object') return null;
  for (const [id, name] of [
    ['pue_vara_super', 'Super Rod'],
    ['pue_vara_boa', 'Good Rod'],
    ['pue_vara_velha', 'Old Rod'],
  ]) {
    if (Number(bag[id]) > 0) return name;
  }
  return null;
}
