import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Check,
  Dices,
  Heart,
  MapPin,
  Plus,
  Target,
  Trash2,
} from 'lucide-react';
import SectionTabs from '../components/SectionTabs.jsx';
import PokemonOptions from '../components/PokemonOptions.jsx';
import PokemonSprite from '../components/PokemonSprite.jsx';
import { pokemonById } from '../pokedex.js';
import { captureDestinations } from '../captureRoute.js';
import { periodLabels } from '../locations.js';
import './CaptureRoutePage.css';

const filters = [
  ['all', 'Todos'],
  ['pending', 'A capturar'],
  ['caught', 'Capturados'],
];

export default function CaptureRoutePage({
  targets,
  caught,
  onAdd,
  onRemove,
  onPokemon,
  onToggleCaught,
  onPokedex,
  initialTab = 'roteiro',
  onTabChange,
  shinyContent,
  oddsContent,
}) {
  const [tab, setTab] = useState(initialTab);
  useEffect(() => setTab(initialTab), [initialTab]);
  const changeTab = (next) => {
    setTab(next);
    onTabChange?.(next);
  };
  const [species, setSpecies] = useState('');
  const [filter, setFilter] = useState('all');
  const captured = new Set(caught);
  const complete = targets.filter(({ id }) => captured.has(id)).length;
  const shown = targets.filter(
    ({ id }) => filter === 'all' || captured.has(id) === (filter === 'caught'),
  );
  const excluded = targets.map(({ id }) => id);
  return (
    <section className="capture-route-page">
      <div className="page-title">
        <div>
          <h1>Roteiro de captura.</h1>
          <p>Monte sua lista de alvos, acompanhe a Caça Shiny e calcule as odds da jornada.</p>
        </div>
        <span className="reference-chip">
          <Target size={14} /> {targets.length} {targets.length === 1 ? 'alvo' : 'alvos'}
        </span>
      </div>
      <SectionTabs
        label="Ferramentas de captura"
        value={tab}
        onChange={changeTab}
        tabs={[
          { id: 'roteiro', label: 'Roteiro', icon: Target },
          { id: 'shiny', label: 'Caça Shiny', icon: Heart },
          { id: 'odds', label: 'Calculadora de odds', icon: Dices },
        ]}
      >
        {tab === 'shiny' ? (
          shinyContent
        ) : tab === 'odds' ? (
          oddsContent
        ) : (
          <>
            <div className="capture-route-overview">
              <div>
                <h2>Meu progresso</h2>
                <output aria-live="polite">
                  {complete} de {targets.length} capturados
                </output>
                {targets.length > 0 && (
                  <progress
                    value={complete}
                    max={targets.length}
                    aria-label="Progresso de captura"
                  />
                )}
              </div>
              <form
                className="capture-route-add"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!species) return;
                  onAdd(Number(species));
                  setSpecies('');
                  setFilter('all');
                }}
              >
                <label className="tool-select">
                  Novo alvo
                  <select value={species} onChange={(event) => setSpecies(event.target.value)}>
                    <option value="">Escolha um Pokémon</option>
                    <PokemonOptions exclude={excluded} />
                  </select>
                </label>
                <button className="primary-button" type="submit" disabled={!species}>
                  <Plus size={15} /> Adicionar alvo
                </button>
              </form>
            </div>
            {targets.length > 0 && (
              <div className="capture-route-filters" role="group" aria-label="Filtrar alvos">
                {filters.map(([id, label]) => (
                  <button
                    className="secondary-button"
                    type="button"
                    key={id}
                    aria-pressed={filter === id}
                    onClick={() => setFilter(id)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
            {shown.length > 0 ? (
              <ul className="capture-route-list" aria-label="Meus alvos">
                {shown.map((target) => {
                  const { id, href } = target;
                  const { name } = pokemonById[id];
                  const destinations = captureDestinations(id);
                  const isCaught = captured.has(id);
                  return (
                    <li key={id} className="capture-target">
                      <div className="capture-target-pokemon">
                        <PokemonSprite id={id} />
                        <div>
                          <h2>{name}</h2>
                          <span>{isCaught ? 'Capturado' : 'A capturar'}</span>
                        </div>
                      </div>
                      <div className="capture-target-place">
                        {destinations.length > 0 ? (
                          <label className="tool-select">
                            Encontro planejado
                            <select
                              aria-label={'Encontro de ' + name}
                              value={href ?? ''}
                              onChange={(event) => onAdd(id, event.target.value || null)}
                            >
                              <option value="">Escolher depois</option>
                              {destinations.map((place) => (
                                <option key={place.href} value={place.href}>
                                  {place.location}
                                  {place.period && place.period !== 'sempre'
                                    ? ' · ' + periodLabels[place.period]
                                    : ''}
                                </option>
                              ))}
                            </select>
                          </label>
                        ) : (
                          <p>
                            Sem encontro mapeado. Consulte a ficha para ver as informações
                            disponíveis.
                          </p>
                        )}
                      </div>
                      <div className="capture-target-actions">
                        <button
                          className="secondary-button"
                          type="button"
                          onClick={() => onPokemon(id)}
                          aria-label={'Abrir ficha de ' + name}
                        >
                          <BookOpen size={15} /> Ficha
                        </button>
                        {href && (
                          <a
                            className="secondary-button"
                            href={href}
                            aria-label={'Ver ' + name + ' no mapa'}
                          >
                            <MapPin size={15} /> Mapa <ArrowUpRight size={13} />
                          </a>
                        )}
                        <button
                          type="button"
                          className="secondary-button"
                          aria-pressed={isCaught}
                          aria-label={'Marcar captura de ' + name}
                          onClick={() => onToggleCaught(id)}
                        >
                          <Check size={15} /> {isCaught ? 'Capturado' : 'Marcar captura'}
                        </button>
                        <button
                          type="button"
                          className="icon-button capture-target-remove"
                          aria-label={'Remover ' + name + ' do roteiro'}
                          onClick={() => onRemove(id)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="empty-state capture-route-empty">
                <Target size={32} />
                <h2>{targets.length ? 'Nenhum alvo neste filtro.' : 'Seu roteiro começa aqui.'}</h2>
                {!targets.length && (
                  <>
                    <p>Escolha um alvo acima ou adicione um Pokémon pela ficha da Pokédex.</p>
                    <button type="button" className="secondary-button" onClick={onPokedex}>
                      Abrir Pokédex <ArrowUpRight size={14} />
                    </button>
                  </>
                )}
              </div>
            )}
          </>
        )}
      </SectionTabs>
    </section>
  );
}
