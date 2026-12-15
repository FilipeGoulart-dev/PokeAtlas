import { mapNodes } from './data/kanto-map.js';
import mapPlaces from './data/pue-world-map.json' with { type: 'json' };
import locations from './data/pba-locations.js';
import staticEncounters from './data/pue-static-encounters.json' with { type: 'json' };
import { pokemon } from './pokedex.js';
import { buildMapIndex } from './kantoMap.js';

// Índice compartilhado: destinos do mapa com áreas e registros de encontro.
const mapKinds = new Map(mapPlaces.map(({ mapId, kind }) => [mapId, kind]));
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
