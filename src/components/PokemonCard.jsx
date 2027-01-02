import { pokedexSpriteScaleStyle } from '../pokedexSpriteScale.js';
import { pokemonSprite, useSpriteFallback } from '../pokemonSprites.js';
import TypeBadge from '../TypeBadge.jsx';
import { typeColors, pad } from '../lib';
import { Heart, ArrowUpRight, Check, Eye, Fish } from 'lucide-react';

export default function PokemonCard({
  p,
  favorite,
  caught,
  seen,
  fishingExclusive,
  onFavorite,
  onOpen,
  list,
  still,
}) {
  return (
    <article
      className={`pokemon-card ${list ? 'list-card' : ''} card-${p.types[0].toLowerCase()}`}
      style={{ '--poke-color': typeColors[p.types[0]] }}
    >
      <button className="card-open" aria-label={`Ver detalhes de ${p.name}`} onClick={onOpen}>
        <div className="card-top">
          <span className="dex-number">Nº {pad(p.id)}</span>
          {caught ? (
            <span className="caught-indicator">
              <Check size={12} /> Capturado
            </span>
          ) : seen ? (
            <span className="caught-indicator seen-indicator">
              <Eye size={12} /> Visto no save
            </span>
          ) : null}
          {fishingExclusive && (
            <span className="caught-indicator fishing-indicator" title="Exclusivo da pesca no PUE">
              <Fish size={12} /> Só pescando
            </span>
          )}
        </div>
        <div className="pokemon-stage">
          <div className="stage-orbit" />
          <img
            src={pokemonSprite(p.id, still)}
            style={pokedexSpriteScaleStyle(p.id)}
            onError={(event) => useSpriteFallback(event, p.id, still)}
            alt={p.name}
            loading="lazy"
          />
        </div>
        <div className="card-bottom">
          <div>
            <h3>{p.name}</h3>
            <div className="type-row">
              {p.types.map((t) => (
                <TypeBadge key={t} type={t} />
              ))}
            </div>
          </div>
          <span className="card-arrow">
            <ArrowUpRight size={16} />
          </span>
        </div>
      </button>
      <button
        className={`favorite-button ${favorite ? 'is-favorite' : ''}`}
        onClick={onFavorite}
        aria-label={`${favorite ? 'Remover' : 'Adicionar'} ${p.name} ${favorite ? 'dos' : 'aos'} favoritos`}
        aria-pressed={favorite}
      >
        <Heart size={17} fill={favorite ? 'currentColor' : 'none'} />
      </button>
    </article>
  );
}
