import eggGroupsData from './data/pue-egg-groups.json' with { type: 'json' };
import { pokemonById } from './pokedex.js';
import { normalizeSearch } from './lib.js';

// Grupos de ovo (referência na página do Planejador, #breeding/ovos): os
// 15 Egg Groups das 964 espécies do
// PUE 1.0.11. Os grupos vêm de data/pue_creche.json do jogo — o arquivo que
// a própria Creche consulta (arena_advanced/creche.gd) e que o jogo baixou
// da PokeAPI, por isso os slugs e os grupos são idênticos aos oficiais.
// Quem não gera ovo segue a função da_ovo() do jogo: lendário, bebê ou
// grupo no-eggs. Nada de hatch_counter oficial por espécie nem de listas
// de egg moves: o PUE choca todo ovo em 1.280 passos e herda o golpe dos
// pais, sem tabela por espécie.

export const EGG_GROUPS_DATA = eggGroupsData;
export const EGG_GROUPS_VERSION = eggGroupsData._meta.versao_jogo;
export const EGG_HATCH_STEPS = 1280;
export const EGG_LEVEL = 5;

/** Os 15 grupos na ordem da PokeAPI, com nome PT-BR, nome oficial EN e cor. */
export const EGG_GROUP_INFO = [
  { id: 'monster', pt: 'Monstro', en: 'Monster', cor: '#b85d43' },
  { id: 'water1', pt: 'Água 1', en: 'Water 1', cor: '#3b82c4' },
  { id: 'plant', pt: 'Planta', en: 'Plant', cor: '#4f9a56' },
  { id: 'bug', pt: 'Inseto', en: 'Bug', cor: '#7a9e2f' },
  { id: 'flying', pt: 'Voador', en: 'Flying', cor: '#6d83c7' },
  { id: 'ground', pt: 'Campo', en: 'Field', cor: '#b8873d' },
  { id: 'fairy', pt: 'Fada', en: 'Fairy', cor: '#d46b9e' },
  { id: 'water2', pt: 'Água 2', en: 'Water 2', cor: '#2d6da8' },
  { id: 'water3', pt: 'Água 3', en: 'Water 3', cor: '#265c8f' },
  { id: 'dragon', pt: 'Dragão', en: 'Dragon', cor: '#5b54c4' },
  { id: 'humanshape', pt: 'Humanoide', en: 'Human-Like', cor: '#a86454' },
  { id: 'mineral', pt: 'Mineral', en: 'Mineral', cor: '#7a828c' },
  { id: 'indeterminate', pt: 'Amorfo', en: 'Amorphous', cor: '#795da8' },
  { id: 'ditto', pt: 'Ditto', en: 'Ditto', cor: '#9d68b8' },
  { id: 'no-eggs', pt: 'Não põe ovos', en: 'No Eggs', cor: '#6e7673' },
];

const INFO_BY_ID = new Map(EGG_GROUP_INFO.map((group) => [group.id, group]));
const LEGENDARY = new Set(eggGroupsData.lendarios);
const BABIES = new Set(eggGroupsData.bebes);

export const eggGroupInfo = (id) => INFO_BY_ID.get(id) ?? null;
export const eggGroupLabel = (id) => INFO_BY_ID.get(id)?.pt ?? id;

function blockReasons(entry) {
  const reasons = [];
  if (entry.legendary) reasons.push('lendário ou mítico não gera ovo na Creche');
  if (entry.baby) reasons.push('bebê não gera ovo; ele precisa evoluir primeiro');
  if (entry.groups.includes('no-eggs')) reasons.push('grupo “Não põe ovos”');
  return reasons;
}

function toEntry(id, data) {
  const entry = {
    id,
    name: pokemonById[id]?.name ?? `#${id}`,
    groups: data.grupos,
    groupLabels: data.grupos.map((group) => eggGroupLabel(group)),
    legendary: LEGENDARY.has(id),
    baby: BABIES.has(id),
  };
  entry.blockReasons = blockReasons(entry);
  entry.canBreed = entry.blockReasons.length === 0;
  entry.isDitto = entry.groups.includes('ditto');
  return entry;
}

/** Catálogo completo: uma entrada por espécie do jogo, em ordem da Pokédex. */
export const EGG_GROUP_CATALOGUE = Object.entries(eggGroupsData.species)
  .map(([id, data]) => toEntry(Number(id), data))
  .sort((a, b) => a.id - b.id);

export const eggGroupById = new Map(EGG_GROUP_CATALOGUE.map((entry) => [entry.id, entry]));

/** Ficha de grupos de uma espécie (ou null se ela não está no jogo). */
export function speciesEggInfo(id) {
  return eggGroupById.get(Number(id)) ?? null;
}

/** Espécies de um grupo, em ordem da Pokédex. */
export function speciesInGroup(groupId) {
  return EGG_GROUP_CATALOGUE.filter((entry) => entry.groups.includes(groupId));
}

/** Quantidade de espécies do jogo em cada grupo. */
export function groupCounts() {
  return new Map(EGG_GROUP_INFO.map((group) => [group.id, speciesInGroup(group.id).length]));
}

/**
 * Grupos com os quais a espécie pode cruzar na Creche do PUE:
 * - quem não gera ovo (lendário, bebê, no-eggs) não cruza com ninguém;
 * - o Ditto cruza com qualquer espécie que possa gerar ovo, então é
 *   compatível com todos os grupos que têm espécies assim (menos o
 *   próprio grupo Ditto e o “Não põe ovos”);
 * - as demais espécies cruzam com parceiros que compartilhem ao menos
 *   um dos seus grupos.
 */
export function compatibleGroupIds(entry) {
  if (!entry || !entry.canBreed) return [];
  if (entry.isDitto) {
    return EGG_GROUP_INFO.map((group) => group.id).filter(
      (id) => id !== 'ditto' && id !== 'no-eggs',
    );
  }
  return [...entry.groups];
}

/** Busca de espécies por nome (com ou sem acento) ou número da Pokédex. */
export function searchEggSpecies(query) {
  const term = normalizeSearch(query ?? '').trim();
  if (!term) return [];
  const dex = term.replace(/^#/, '');
  return EGG_GROUP_CATALOGUE.filter(
    (entry) =>
      normalizeSearch(entry.name).includes(term) || String(entry.id) === dex.replace(/^0+/, ''),
  );
}
