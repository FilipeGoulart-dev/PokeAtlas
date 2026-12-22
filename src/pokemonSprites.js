import { BASE } from './assetPath.js';
import genderData from './data/pokemon-gender.json' with { type: 'json' };

const SPRITE_ROOT = 'https://assets.pokestats.gg/pokeapi/v1/pokemon';
const GAME_SPRITES = [
  ['generation-ix', 'scarlet-violet'],
  ['generation-ix', 'legends-za'],
  ['generation-ix', 'champions'],
  ['generation-viii', 'brilliant-diamond-shining-pearl'],
  ['generation-viii', 'sword-shield'],
];

const EXTRA_LOCAL_SPRITE_IDS = new Set([
  169, 178, 181, 182, 195, 196, 199, 207, 208, 219, 239, 251, 277, 280, 315, 447,
]);

export function hasFemaleSprite(id) {
  return genderData[id]?.[1] === 1;
}

// Só estes PNGs fazem parte do pacote local; os IDs nacionais não implicam
// que exista um arquivo correspondente em public/sprites.
export function localSprite(id) {
  return (id >= 1 && id <= 151) || EXTRA_LOCAL_SPRITE_IDS.has(id) || (id >= 443 && id <= 445)
    ? `${BASE}sprites/${id}.png`
    : null;
}

/** Fontes em ordem de preferência; nunca substitui Shiny/fêmea por outra variante. */
export function spriteCandidates(
  id,
  { still = false, shiny = false, female = false, local = false, game = 'scarlet-violet' } = {},
) {
  const variant = `${shiny ? 'shiny/' : ''}${female ? 'female/' : ''}`;
  const result = [];
  // Megas preservam a prioridade anterior de Legends: Z-A. Não tentamos
  // Scarlet/Violet depois de Z-A, pois esse jogo não tem Mega Evolução.
  const games = game === 'legends-za' ? GAME_SPRITES.slice(1) : GAME_SPRITES;
  for (const [generation, version] of games) {
    const gamePath = `pokemon/versions/${generation}/${version}/${variant}${id}.webp`;
    if (!still) result.push(`https://assets.pokestats.gg/pokeapi/v1/anim/${gamePath}`);
    result.push(`https://assets.pokestats.gg/pokeapi/v1/${gamePath}`);
  }
  // Espécies e formas ausentes no jogo escolhido podem usar outras imagens
  // do PokeStats, sem trocar a variante Shiny ou a aparência de gênero.
  if (!still) {
    result.push(`${SPRITE_ROOT}/other/showdown/${variant}${id}.gif`);
    result.push(`${SPRITE_ROOT}/versions/generation-v/black-white/animated/${variant}${id}.gif`);
  }
  result.push(`${SPRITE_ROOT}/${variant}${id}.webp`);
  if (local && !shiny && !female && localSprite(id)) result.push(localSprite(id));
  return result;
}

export function pokemonSprite(id, still = false) {
  return spriteCandidates(id, { still, local: true })[0];
}

export function fallbackSprite(id) {
  return spriteCandidates(id, { still: true, local: true })[0];
}

export function advanceSprite(event, candidates) {
  const image = event.currentTarget;
  const index = candidates.indexOf(image.getAttribute('src'));
  if (index >= 0 && index < candidates.length - 1) {
    image.src = candidates[index + 1];
    return true;
  }
  return false;
}

export function useSpriteFallback(event, id, still = false, options = {}) {
  if (advanceSprite(event, spriteCandidates(id, { still, local: true, ...options }))) return true;
  const image = event.currentTarget;
  const placeholder = `${BASE}favicon.svg`;
  if (image.getAttribute('src') !== placeholder) image.src = placeholder;
  return false;
}

/**
 * Fontes seguras para desenhar em <canvas> e exportar PNG: só origens com
 * CORS liberado. O CDN principal (assets.pokestats.gg) não envia
 * Access-Control-Allow-Origin, então com crossOrigin o navegador recusa a
 * imagem — era por isso que Pokémon sem PNG local (ex.: Grovyle) sumiam do
 * cartão do treinador. Os sprites do repositório PokeAPI no GitHub enviam
 * Access-Control-Allow-Origin: * e cobrem todas as espécies.
 */
export function canvasSpriteCandidates(id, { shiny = false } = {}) {
  const result = [];
  if (!shiny && localSprite(id)) result.push(localSprite(id));
  result.push(
    `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${shiny ? 'shiny/' : ''}${id}.png`,
  );
  return result;
}
