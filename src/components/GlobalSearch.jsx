import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X, Swords, Backpack, MapPin, Shield, Compass, CornerDownLeft } from 'lucide-react';
import { searchEntries } from '../globalSearch.js';
import { localSprite, pokemonSprite } from '../pokemonSprites.js';
import Pokeball from './Pokeball.jsx';
import './GlobalSearch.css';

const groupIcons = {
  move: Swords,
  item: Backpack,
  place: MapPin,
  trainer: Shield,
  tool: Compass,
};

// Busca global: botão no topo (e Ctrl/Cmd+K) abre um painel com resultados
// agrupados. O índice pesado só carrega na primeira abertura.
export default function GlobalSearch({ onNavigate, onPokemon }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [entries, setEntries] = useState(null);
  const [active, setActive] = useState(0);
  const inputRef = useRef(null);
  const buttonRef = useRef(null);
  const listRef = useRef(null);

  const loadIndex = () => {
    if (entries) return;
    import('../globalSearchIndex.js')
      .then((module) => setEntries(module.globalSearchEntries()))
      .catch(() => setEntries([]));
  };

  const openSearch = () => {
    loadIndex();
    setOpen(true);
  };
  const closeSearch = () => {
    setOpen(false);
    setQuery('');
    setActive(0);
    buttonRef.current?.focus();
  };

  useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        loadIndex();
        setOpen((value) => !value);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [entries]);

  useEffect(() => {
    if (!open) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    inputRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  const groups = useMemo(() => (entries ? searchEntries(entries, query) : []), [entries, query]);
  const flat = useMemo(() => groups.flatMap((group) => group.results), [groups]);

  useEffect(() => {
    setActive(0);
  }, [query]);

  useEffect(() => {
    listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [active, flat.length]);

  const choose = (entry) => {
    if (!entry) return;
    setOpen(false);
    setQuery('');
    setActive(0);
    if (entry.kind === 'pokemon') onPokemon(entry.pokemonId);
    else onNavigate(entry.route);
  };

  const onInputKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeSearch();
    } else if (event.key === 'ArrowDown' && flat.length) {
      event.preventDefault();
      setActive((value) => (value + 1) % flat.length);
    } else if (event.key === 'ArrowUp' && flat.length) {
      event.preventDefault();
      setActive((value) => (value - 1 + flat.length) % flat.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      choose(flat[active]);
    }
  };

  let flatIndex = -1;
  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className="global-search-button"
        onClick={openSearch}
        aria-label="Buscar no PokéAtlas (Ctrl+K)"
        aria-haspopup="dialog"
      >
        <Search size={16} aria-hidden="true" />
        <span>Buscar</span>
        <kbd>Ctrl K</kbd>
      </button>
      {open && (
        <div
          className="global-search-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeSearch();
          }}
        >
          <div
            className="global-search-panel"
            role="dialog"
            aria-modal="true"
            aria-label="Busca global do PokéAtlas"
          >
            <div className="global-search-field">
              <Search size={19} aria-hidden="true" />
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={onInputKeyDown}
                placeholder="Buscar Pokémon, golpe, TM, lugar, treinador…"
                aria-label="Buscar Pokémon, golpe, item, lugar, treinador ou ferramenta"
                aria-expanded={flat.length > 0}
                aria-controls="global-search-results"
                aria-activedescendant={
                  flat[active] ? `global-search-${flat[active].id}` : undefined
                }
                role="combobox"
                aria-autocomplete="list"
                autoComplete="off"
              />
              <button
                type="button"
                className="icon-button"
                aria-label="Fechar busca"
                onClick={closeSearch}
              >
                <X size={18} />
              </button>
            </div>
            <div
              id="global-search-results"
              ref={listRef}
              className="global-search-results"
              role="listbox"
              aria-label="Resultados da busca"
            >
              {!query.trim() && (
                <p className="global-search-hint">
                  Digite um nome, número da Dex ou TM — por exemplo: <strong>Pikachu</strong>,{' '}
                  <strong>TM51</strong>, <strong>Cerulean</strong> ou <strong>pesca</strong>.
                </p>
              )}
              {query.trim() && !entries && (
                <p className="global-search-hint" role="status">
                  Carregando o índice de busca…
                </p>
              )}
              {query.trim() && entries && flat.length === 0 && (
                <p className="global-search-hint" role="status">
                  Nada encontrado para “{query.trim()}”. Confira a grafia ou tente um termo mais
                  curto.
                </p>
              )}
              {groups.map((group) => (
                <div className="global-search-group" key={group.kind}>
                  <h3>{group.label}</h3>
                  {group.results.map((entry) => {
                    flatIndex += 1;
                    const index = flatIndex;
                    const Icon = groupIcons[entry.kind];
                    return (
                      <button
                        key={entry.id}
                        id={`global-search-${entry.id}`}
                        type="button"
                        role="option"
                        aria-selected={index === active}
                        data-active={index === active}
                        className={`global-search-result${index === active ? ' active' : ''}`}
                        onMouseEnter={() => setActive(index)}
                        onClick={() => choose(entry)}
                      >
                        <span className="global-search-thumb" aria-hidden="true">
                          {entry.kind === 'pokemon' ? (
                            <img
                              src={
                                localSprite(entry.pokemonId) ?? pokemonSprite(entry.pokemonId, true)
                              }
                              alt=""
                              loading="lazy"
                              onError={(event) => {
                                event.currentTarget.style.display = 'none';
                              }}
                            />
                          ) : Icon ? (
                            <Icon size={17} />
                          ) : (
                            <Pokeball size={17} />
                          )}
                        </span>
                        <span className="global-search-text">
                          <strong>{entry.title}</strong>
                          {entry.subtitle && <small>{entry.subtitle}</small>}
                        </span>
                        {index === active && (
                          <CornerDownLeft
                            size={14}
                            aria-hidden="true"
                            className="global-search-enter"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
            <p className="global-search-footer" aria-hidden="true">
              ↑↓ navegar · Enter abrir · Esc fechar
            </p>
          </div>
        </div>
      )}
    </>
  );
}
