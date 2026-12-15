import { mapNodes } from './data/kanto-map.js';
import mapPlaces from './data/pue-world-map.json' with { type: 'json' };
import locations from './data/pba-locations.js';
import { pokemon } from './pokedex.js';
import { buildMapIndex } from './kantoMap.js';

// Índice compartilhado: destinos do mapa com áreas e registros de encontro.
const mapKinds = new Map(mapPlaces.map(({ mapId, kind }) => [mapId, kind]));
const nodes = mapNodes.map((node) => ({ ...node, mapKind: mapKinds.get(node.id) }));
export const region = buildMapIndex(locations, pokemon, nodes);
