import { pad } from './lib.js';

export const normalizeMapText = (value) =>
  String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

// These aliases group source names without rewriting them or asserting exact positions.
const namedAreas = {
  pallet: ['Cidade de paletes', 'Cidade de Pallet (bosques)', 'Madeiras para paletes'],
  viridian: [
    'Cidade Viridiana',
    'Lagoa da cidade de Viridian',
    'Viridian City (parque ao lado do lago e bosque noroeste)',
  ],
  pewter: ['Cidade de estanho', 'Pewter City (árvores e jardim de flores)'],
  cerulean: [
    'Cerulean City (gramados e jardins ribeirinhos)',
    'Cidade Cerulean (a Floresta Leste)',
    'Lago Cerúleo',
  ],
  celadon: ['Cidade de Celadon', 'Jardim da Erika', 'Lagoa da cidade de Celadon'],
  saffron: ['Cidade de Açafrão'],
  fuchsia: ['Anel da cidade fúcsia', 'Praia fúcsia', 'Lago fúcsia'],
  cinnabar: ['Cidade de Cinábrio', 'Praia de Cinábrio', 'Mar de cinábrio'],
  lavender: ['Velho bosque de lavanda'],
  tower: ['Pátio da torre lavanda'],
  power: ['Central Elétrica (interior)', 'Lote da usina'],
};
const aliases = new Map(
  Object.entries(namedAreas).flatMap(([id, names]) =>
    names.map((name) => [normalizeMapText(name), id]),
  ),
);

export function mapNodeForArea(name) {
  const normalized = normalizeMapText(name);
  const route = normalized.match(/\b(?:rota|route) (\d+)\b/);
  if (route && Number(route[1]) >= 1 && Number(route[1]) <= 26) return `route-${Number(route[1])}`;
  if (aliases.has(normalized)) return aliases.get(normalized);
  // Nomes atuais das tabelas Godot: só associar áreas que identificam o lugar
  // explicitamente. Clareiras e campos sem referência de região ficam sem posição.
  if (/^(?:vila pallet|bosque de pallet)(?:\b|$)/.test(normalized)) return 'pallet';
  if (/^(?:cidade de viridian|lago da cidade de viridian)(?:\b|$)/.test(normalized))
    return 'viridian';
  if (/^cidade de pewter(?:\b|$)/.test(normalized)) return 'pewter';
  if (/^cidade de vermilion(?:\b|$)/.test(normalized)) return 'vermilion';
  if (/^(?:new bark town|cidade de galeford) colina(?:\b|$)/.test(normalized)) return 'mill-hill';
  if (normalized.startsWith('cidade de galeford') || normalized.startsWith('new bark town')) return 'galeford';
  if (normalized.startsWith('caverna de cerulean')) return 'cerulean-cave';
  if (normalized.startsWith('cidade de celadon')) return 'celadon';
  if (normalized.startsWith('cidade de lavender')) return 'lavender';
  if (normalized.startsWith('cidade de saffron')) return 'saffron';
  if (normalized.startsWith('cidade de fuchsia')) return 'fuchsia';
  if (normalized.startsWith('ilha de cinnabar')) return 'cinnabar';
  if (normalized.startsWith('usina de energia')) return 'power';
  if (/^(?:cidade de cerulean|lago de cerulean|profundezas de cerulean)(?:\b|$)/.test(normalized))
    return 'cerulean';
  if (
    /^floresta (?:de )?viridian/.test(normalized) ||
    normalized === 'parte interna da floresta de viridian' ||
    normalized === 'arredores da floresta de viridian'
  )
    return 'forest';
  if (normalized.includes('safari')) return 'safari';
  if (normalized.startsWith('monte lua')) return 'moon';
  if (normalized.startsWith('torre pokemon')) return 'tower';
  if (normalized.startsWith('estrada da vitoria')) return 'victory';
  if (/^(tunel de (rocha|pedra)|rock tunnel)/.test(normalized))
    return 'rock';
  if (normalized.startsWith('ilhas seafoam')) return 'seafoam';
  if (normalized.startsWith('caverna de diglett')) return 'diglett';
  if (/^vulcao (?:de )?cinnabar/.test(normalized)) return 'volcano';
  // No invented coordinates for ambiguous translated place names.
  return 'unmapped';
}

export function encounterMapHref(pokemonId, { nodeId, location, period }) {
  if ((nodeId ?? mapNodeForArea(location)) === 'unmapped') return null;
  const params = new URLSearchParams({ pokemon: String(pokemonId), area: location });
  if (period === 'dia' || period === 'noite') params.set('period', period);
  return '#map/encounter?' + params;
}

export function buildMapIndex(data, catalogue, nodes) {
  const byPokemon = new Map(catalogue.map((p) => [p.id, p]));
  const groups = new Map(
    nodes.map((node) => [node.id, { ...node, areas: [], records: [], pokemonIds: [] }]),
  );
  const areas = new Map();
  for (const [id, entry] of Object.entries(data.species)) {
    const p = byPokemon.get(Number(id));
    if (!p) continue;
    for (const encounter of entry.encounters) {
      if (!areas.has(encounter.location)) {
        const nodeId = encounter.nodeId ?? mapNodeForArea(encounter.location);
        if (!groups.has(nodeId)) throw new Error(`Destino ausente no mapa: ${nodeId}`);
        const area = { name: encounter.location, nodeId, records: [] };
        areas.set(encounter.location, area);
        groups.get(nodeId).areas.push(area);
      }
      const record = { ...encounter, pokemonId: p.id, pokemonName: p.name };
      const area = areas.get(encounter.location);
      area.records.push(record);
      groups.get(area.nodeId).records.push(record);
    }
  }
  for (const group of groups.values())
    group.pokemonIds = [...new Set(group.records.map((record) => record.pokemonId))];
  return {
    groups: [...groups.values()],
    areaCount: areas.size,
    recordCount: [...areas.values()].reduce((sum, area) => sum + area.records.length, 0),
  };
}

export function matchesMapLayer(node, layer) {
  const kind = node.mapKind ?? node.kind;
  const isTown = kind === 'city' || kind === 'town';
  return (
    layer === 'all' ||
    (layer === 'cities'
      ? isTown
      : layer === 'routes'
        ? kind === 'route'
        : !isTown && kind !== 'route')
  );
}

export function matchesMapName(node, query) {
  return normalizeMapText([node.name, node.pt, ...(node.plaque ?? []), ...(node.aliases ?? [])].join(' '))
    .includes(normalizeMapText(query));
}

export function mapEncounterMethod({ method, location }) {
  const name = normalizeMapText(location);
  if (method) return 'event';
  if (/\bvara\b|\bpesca\b/.test(name)) return 'fishing';
  if (/\bnado\b|\bmergulho\b/.test(name)) return 'water';
  if (name.includes('manada')) return 'horde';
  return 'other';
}

export function filterMapRecords(records, { period = 'all', query = '', area = 'all', method = 'all' } = {}) {
  const search = normalizeMapText(query.replace(/^#/, ''));
  return records.filter(
    (record) =>
      (area === 'all' || record.location === area) &&
      (method === 'all' || mapEncounterMethod(record) === method) &&
      (period === 'all' || record.period === period || record.period === 'sempre') &&
      (!search ||
        normalizeMapText(
          `${record.pokemonName} ${pad(record.pokemonId)} ${record.location} ${record.method ?? ''}`,
        ).includes(search)),
  );
}

export function searchMapGroups(groups, { query = '', layer = 'all', period = 'all', method = 'all' } = {}) {
  const search = normalizeMapText(query.replace(/^#/, ''));
  return groups.filter((group) => {
    if (!matchesMapLayer(group, layer)) return false;
    const nameMatch = matchesMapName(group, search);
    if (!search && period === 'all' && method === 'all') return true;
    return (
      filterMapRecords(group.records, { period, method, query: nameMatch ? '' : query }).length > 0 ||
      (period === 'all' && method === 'all' && nameMatch)
    );
  });
}

/** Espécies ainda não capturadas em cada destino (respeitando o horário escolhido). */
export function missingByGroup(groups, caught = [], period = 'all') {
  const owned = new Set(caught);
  const result = {};
  for (const group of groups) {
    const missing = new Set(
      filterMapRecords(group.records, { period })
        .filter((record) => !owned.has(record.pokemonId))
        .map((record) => record.pokemonId),
    );
    result[group.id] = missing.size;
  }
  return result;
}

/**
 * Próximos alvos: Pokémon não capturados com o encontro de maior chance registrado.
 * Encontros com chance estimada (Coop) ficam depois dos confirmados pela Wiki.
 */
export function nextTargets(species, catalogue, caught = [], { limit = 3, period = 'all' } = {}) {
  const owned = new Set(caught);
  const targets = [];
  for (const p of catalogue) {
    if (owned.has(p.id)) continue;
    const encounters = (species[p.id]?.encounters || []).filter(
      (e) => period === 'all' || !e.period || e.period === period || e.period === 'sempre',
    );
    if (!encounters.length) continue;
    const best = [...encounters].sort(
      (a, b) => Number(!!a.estimated) - Number(!!b.estimated) || (b.chance || 0) - (a.chance || 0),
    )[0];
    targets.push({ pokemon: p, encounter: best });
  }
  return targets
    .sort(
      (a, b) =>
        Number(!!a.encounter.estimated) - Number(!!b.encounter.estimated) ||
        (b.encounter.chance || 0) - (a.encounter.chance || 0) ||
        a.pokemon.id - b.pokemon.id,
    )
    .slice(0, limit);
}
