import { pokemonById } from './pokedex.js';

export function battleScenarioHref(name, party, playerId) {
  const params = new URLSearchParams({ trainer: name });
  if (playerId) params.set('player', String(playerId));
  for (const { id, level } of party) {
    if (pokemonById[id] && Number.isInteger(level) && level >= 1 && level <= 100) {
      params.append('foe', id + ':' + level);
    }
  }
  return params.has('foe') ? '#tools/compare?' + params : null;
}

export function readBattleScenario(route) {
  if (!route.startsWith('tools/compare?')) return null;
  const params = new URLSearchParams(route.slice('tools/compare?'.length));
  const foes = params
    .getAll('foe')
    .slice(0, 6)
    .map((entry) => {
      const [id, level] = entry.split(':').map(Number);
      return { id, level };
    })
    .filter(
      ({ id, level }) => pokemonById[id] && Number.isInteger(level) && level >= 1 && level <= 100,
    );
  return foes.length
    ? { name: params.get('trainer')?.slice(0, 80), playerId: Number(params.get('player')), foes }
    : null;
}
