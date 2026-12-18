import { pokemonById } from './pokedex.js';
import locations from './data/pba-locations.js';
import events from './data/pue-static-encounters.json' with { type: 'json' };
import { encounterMapHref } from './kantoMap.js';

export function captureDestinations(id) {
  const encounters = [...(locations.species[id]?.encounters ?? [])];
  const event = events[id];
  if (event && !event.scripted) {
    encounters.push({ location: event.place, nodeId: event.nodeId, period: 'sempre' });
  }
  const options = new Map();
  for (const encounter of encounters) {
    const href = encounterMapHref(id, encounter);
    if (href) options.set(href, { href, location: encounter.location, period: encounter.period });
  }
  return [...options.values()];
}

export function sanitizeCaptureTargets(value) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  return value.flatMap((entry) => {
    const id = entry?.id;
    if (!Number.isInteger(id) || !pokemonById[id] || seen.has(id)) return [];
    seen.add(id);
    const href = captureDestinations(id).some((option) => option.href === entry.href)
      ? entry.href
      : null;
    return [{ id, href }];
  });
}

export function saveCaptureTarget(targets, id, href) {
  if (!Number.isInteger(id) || !pokemonById[id]) return targets;
  if (href && !captureDestinations(id).some((option) => option.href === href)) return targets;
  const previous = targets.find((entry) => entry.id === id);
  if (!previous) return [...targets, { id, href: href ?? null }];
  if (href === undefined || href === previous.href) return targets;
  return targets.map((entry) => (entry.id === id ? { id, href } : entry));
}
