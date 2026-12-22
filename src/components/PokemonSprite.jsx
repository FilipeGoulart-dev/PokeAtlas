import { useState } from 'react';
import {
  hasFemaleSprite,
  pokemonSprite,
  spriteCandidates,
  useSpriteFallback,
} from '../pokemonSprites.js';

// Todas as miniaturas usam a mesma ordem de imagens estáticas da Pokédex.
// PNGs locais, quando disponíveis, continuam como última reserva offline.
export default function PokemonSprite({
  id,
  alt = '',
  fallback,
  shiny = false,
  female = false,
  ...props
}) {
  const [unavailable, setUnavailable] = useState(null);
  const femaleVariant = female && hasFemaleSprite(id);
  const variant = `${id}:${shiny}:${femaleVariant}`;
  if (fallback && unavailable === variant) return fallback;
  return (
    <img
      key={variant}
      src={
        shiny || femaleVariant
          ? spriteCandidates(id, { still: true, shiny, female: femaleVariant, local: true })[0]
          : pokemonSprite(id, true)
      }
      alt={alt}
      onError={(event) => {
        if (!useSpriteFallback(event, id, true, { shiny, female: femaleVariant }) && fallback)
          setUnavailable(variant);
      }}
      {...props}
    />
  );
}
