import { getAtlasStorage } from './atlasStorage.js';
import { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Flame,
  Droplets,
  Leaf,
  Sparkles,
  Zap,
} from 'lucide-react';
import { pad } from './lib.js';
import { spriteCandidates, advanceSprite } from './pokemonSprites.js';
import { pokemon as nationalPokemon } from './pokedex.js';

// Lista inicial; a pessoa pode montar sua própria rotação com qualquer seleção daqui.
export const heroPokemon = [
  { id: 6, name: 'Charizard', caption: 'O céu é só o começo.', icon: Flame },
  { id: 9, name: 'Blastoise', caption: 'Força em cada onda.', icon: Droplets },
  { id: 3, name: 'Venusaur', caption: 'A natureza em sua força.', icon: Leaf },
  { id: 94, name: 'Gengar', caption: 'Um mistério nas sombras.', icon: Sparkles },
  { id: 149, name: 'Dragonite', caption: 'Um gigante de coração gentil.', icon: Sparkles },
  { id: 144, name: 'Articuno', caption: 'A beleza das asas de gelo.', icon: Sparkles },
  { id: 145, name: 'Zapdos', caption: 'A energia dos céus.', icon: Zap },
  { id: 146, name: 'Moltres', caption: 'Asas que brilham em chamas.', icon: Flame },
  { id: 151, name: 'Mew', caption: 'Uma descoberta extraordinária.', icon: Sparkles },
  { id: 150, name: 'Mewtwo', caption: 'Poder além do imaginável.', icon: Sparkles },
];
const STORAGE_KEY = 'pokeatlas-hero-pokemon';
const loadSelection = () => {
  try {
    const saved = JSON.parse(getAtlasStorage().getItem(STORAGE_KEY));
    if (Array.isArray(saved)) {
      const valid = saved
        .filter((id) => heroPokemon.some((pokemon) => pokemon.id === id))
        .slice(0, 6);
      if (valid.length) return valid;
    }
  } catch {
    /* Preferências inválidas usam a seleção padrão. */
  }
  return heroPokemon.slice(0, 6).map((pokemon) => pokemon.id);
};

export default function HeroPokemon({ reduced, suspended }) {
  const [selectedIds, setSelectedIds] = useState(loadSelection);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [systemReduced, setSystemReduced] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const selection = useMemo(
    () =>
      selectedIds
        .map((id) => {
          const featured = heroPokemon.find((entry) => entry.id === id);
          const species = nationalPokemon.find((entry) => entry.id === id);
          return (
            featured ||
            (species ? { ...species, caption: 'Pokémon em destaque.', icon: Sparkles } : null)
          );
        })
        .filter(Boolean),
    [selectedIds],
  );
  useEffect(() => {
    const syncSelection = (event) => {
      const ids = event.detail;
      if (Array.isArray(ids) && ids.length) {
        setSelectedIds(ids.slice(0, 6));
        setIndex(0);
      }
    };
    window.addEventListener('pokeatlas-hero-selection', syncSelection);
    return () => window.removeEventListener('pokeatlas-hero-selection', syncSelection);
  }, []);
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setSystemReduced(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  useEffect(() => {
    if (paused || reduced || systemReduced || suspended) return undefined;
    const timer = window.setInterval(() => {
      if (!document.hidden) setIndex((current) => (current + 1) % selection.length);
    }, 8000);
    return () => window.clearInterval(timer);
  }, [paused, reduced, systemReduced, suspended, selection.length]);

  const current = selection[index % selection.length];
  const Icon = current.icon;
  const change = (delta) => {
    setPaused(true);
    setIndex((value) => (value + delta + selection.length) % selection.length);
  };
  return (
    <div className={`hero-art${reduced || systemReduced ? ' hero-art-reduced' : ''}`}>
      <span className="hero-ring ring-one" />
      <span className="hero-ring ring-two" />
      <span className="hero-ring ring-three" />
      <span className="hero-spark spark-one">✦</span>
      <span className="hero-spark spark-two">✧</span>
      <span className="hero-spark spark-three">+</span>
      <div className="hero-number" aria-hidden="true">
        #{pad(current.id)}
      </div>
      {selection.map((pokemon, i) => {
        const candidates = spriteCandidates(pokemon.id, { local: true });
        return (
          <img
            key={pokemon.id}
            className={`hero-pokemon-image${i === index % selection.length ? ' is-active' : ''}`}
            src={candidates[0]}
            onError={(event) => advanceSprite(event, candidates)}
            alt={i === index % selection.length ? `Sprite de ${pokemon.name}` : ''}
            aria-hidden={i !== index % selection.length}
          />
        );
      })}
      <div className="hero-pokemon-tag">
        <span className="fire-medallion">
          <Icon size={17} />
        </span>
        <div>
          <strong>{current.name}</strong>
          <span>{current.caption}</span>
        </div>
        <span className="tag-number">Nº {pad(current.id)}</span>
      </div>
      <div className="hero-carousel-controls" role="group" aria-label="Pokémon em destaque">
        <button type="button" onClick={() => change(-1)} aria-label="Pokémon em destaque anterior">
          <ChevronLeft size={14} />
        </button>
        {!reduced && !systemReduced && (
          <button
            type="button"
            onClick={() => setPaused((value) => !value)}
            aria-label={paused ? 'Retomar rotação dos Pokémon' : 'Pausar rotação dos Pokémon'}
          >
            {paused ? <Play size={12} /> : <Pause size={12} />}
          </button>
        )}
        <button type="button" onClick={() => change(1)} aria-label="Próximo Pokémon em destaque">
          <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
}
