import { useState } from 'react';
import { pokemonSprite, useSpriteFallback } from '../pokemonSprites.js';

// Todas as miniaturas usam a mesma ordem de imagens estáticas da Pokédex.
// PNGs locais, quando disponíveis, continuam como última reserva offline.
export default function PokemonSprite({ id, alt = '', fallback, ...props }) {
  const [unavailable, setUnavailable] = useState(null);
  if (fallback && unavailable === id) return fallback;
  return (
    <img
      key={id}
      src={pokemonSprite(id, true)}
      alt={alt}
      onError={(event) => {
        if (!useSpriteFallback(event, id, true) && fallback) setUnavailable(id);
      }}
      {...props}
    />
  );
}
