import { mapNodes } from './data/kanto-map.js';
import mapPlaces from './data/pue-world-map.json' with { type: 'json' };
import locations from './data/pba-locations.js';
import staticEncounters from './data/pue-static-encounters.json' with { type: 'json' };
import { pokemon } from './pokedex.js';
import { buildMapIndex } from './kantoMap.js';

// Índice compartilhado: destinos do mapa com áreas e registros de encontro.
const mapKinds = new Map();
for (const { mapId, kind } of mapPlaces) {
  if (!mapKinds.has(mapId) || kind === 'route') mapKinds.set(mapId, kind);
}
const nodes = mapNodes.map((node) => ({ ...node, mapKind: mapKinds.get(node.id) }));
const species = { ...locations.species };
for (const [id, event] of Object.entries(staticEncounters)) {
  if (event.scripted) continue;
  const entry = species[id];
  species[id] = {
    ...entry,
    encounters: [...(entry?.encounters ?? []), {
      location: event.place, nodeId: event.nodeId, min: event.level, max: event.maxLevel ?? event.level,
      period: 'sempre', method: event.method ?? 'Encontro fixo', note: event.note, levelText: event.levelText,
    }],
  };
}
export const region = buildMapIndex({ ...locations, species }, pokemon, nodes);

export function resolveMapEncounter(route) {
  const prefix = 'map/encounter?';
  if (!route.startsWith(prefix)) return null;
  const params = new URLSearchParams(route.slice(prefix.length));
  const pokemonId = Number(params.get('pokemon'));
  const area = params.get('area');
  const period = params.get('period') || 'all';
  if (!['all', 'dia', 'noite'].includes(period)) return null;
  const group = region.groups.find(({ id, areas }) =>
    id !== 'unmapped' && areas.some(({ name }) => name === area),
  );
  const encounter = group?.records.find((record) =>
    record.location === area &&
    record.pokemonId === pokemonId &&
    (period === 'all' || record.period === period),
  );
  return encounter ? { destinationId: group.id, area, period, pokemonId, pokemonName: encounter.pokemonName } : null;
}
