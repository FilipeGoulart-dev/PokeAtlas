// Status do save por espécie e resumo da Pokédex sincronizada (Fase 3).
// Módulo leve (sem os datasets de pesca/nadadores) para a Pokédex inicial.
import { mapSpeciesNames } from './saveImport.js';
import { FISHING_EXCLUSIVE_IDS } from './fishingExclusive.js';

// Base da Pokédex do PUE (968 espécies; conferida no PUE 1.0.9 e confirmada no species.json da 1.0.11 em 22 dez 2026, src/data/pue-progress.json):
// 968 entradas = 964 números de Dex + 4 formas extras.
export const PUE_DEX_BASE = { entradas: 968, numeros: 964, versao_jogo: '1.0.11' };

/** Status do save por espécie: conjuntos de ids capturados/vistos. */
export function saveStatusSets(resumo) {
  if (!resumo) return null;
  return {
    capturados: new Set(mapSpeciesNames(resumo.dex?.capturados).ids),
    vistos: new Set(mapSpeciesNames(resumo.dex?.vistos).ids),
  };
}

export function statusOf(sets, dexId) {
  if (!sets || dexId == null) return null;
  if (sets.capturados.has(dexId)) return 'capturado';
  if (sets.vistos.has(dexId)) return 'visto';
  return 'falta';
}

/** Resumo da Pokédex sincronizada a partir do resumo do save. */
export function dexSyncSummary(resumo) {
  const sets = saveStatusSets(resumo);
  if (!sets) return null;
  const base = PUE_DEX_BASE.numeros;
  const capturados = sets.capturados.size;
  const vistos = sets.vistos.size;
  return {
    capturados,
    vistos,
    base,
    baseVersao: PUE_DEX_BASE.versao_jogo,
    percentualCapturados: base ? (capturados / base) * 100 : 0,
    percentualVistos: base ? (vistos / base) * 100 : 0,
    exclusivasPescaCapturadas: [...FISHING_EXCLUSIVE_IDS].filter((id) => sets.capturados.has(id))
      .length,
    exclusivasPescaTotal: FISHING_EXCLUSIVE_IDS.size,
  };
}
