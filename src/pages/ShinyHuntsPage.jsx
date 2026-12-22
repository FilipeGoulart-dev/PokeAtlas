import { useState } from 'react';
import PokemonOptions from '../components/PokemonOptions.jsx';
import { pokemon, pokemonById } from '../pokedex.js';
import locations from '../data/pba-locations.js';
import { encounterMapHref } from '../kantoMap.js';
import { normalizeSearch } from '../lib.js';
import { Dices, MapPin } from 'lucide-react';
import { useSaved } from '../hooks/useSaved.js';
import { shinyChance, attemptsForChance } from '../shinyHunts.js';
import { ShinyPersonal } from '../components/SavePersonalPanel.jsx';
import PokemonSprite from '../components/PokemonSprite.jsx';

const PUE_DENOMINATOR = 4096;
const HORDE_SHORTCUTS = [2, 3, 4, 5, 6];
const MAX_ATTEMPTS = 1000000000;

function huntPokemon(value) {
  const input = String(value || '').trim();
  const id = input.match(/^#?(\d+)$/)?.[1];
  return id
    ? pokemonById[Number(id)]
    : pokemon.find((entry) => normalizeSearch(entry.name) === normalizeSearch(input));
}

function HuntLocations({ target }) {
  if (!target) return null;
  const places = new Map();
  for (const encounter of locations.species[target.id]?.encounters ?? []) {
    const href = encounterMapHref(target.id, encounter);
    if (href && !places.has(encounter.location)) places.set(encounter.location, href);
  }
  if (!places.size)
    return <p className="fine-print">Sem encontro com posição mapeada para este alvo.</p>;
  const entries = [...places];
  const locationLink = ([place, href]) => (
    <a href={href} key={place}>
      <MapPin size={13} aria-hidden="true" />
      {place}
    </a>
  );
  return (
    <nav className="hunt-location-links" aria-label={'Locais de ' + target.name}>
      {entries.slice(0, 3).map(locationLink)}
      {entries.length > 3 && (
        <details>
          <summary>Mais locais ({entries.length - 3})</summary>
          <div className="hunt-location-links">{entries.slice(3).map(locationLink)}</div>
        </details>
      )}
      <a href={'#map/search?q=' + encodeURIComponent(target.name)}>Buscar no mapa</a>
    </nav>
  );
}

export default function ShinyHuntsPage({
  saveResumo = null,
  navigate,
  onPokemon,
  embedded = false,
} = {}) {
  const [hunts, setHunts] = useSaved('pokeatlas-shiny-hunts', []);
  const [name, setName] = useState('');
  const [mode, setMode] = useState('pue');
  const [denominator, setDenominator] = useState('4096');
  const [custom, setCustom] = useState('4096');
  const isPue = mode === 'pue';
  const rate = isPue ? PUE_DENOMINATOR : Number(denominator === 'custom' ? custom : denominator);
  const valid = Number.isFinite(rate) && rate >= 1 && rate <= MAX_ATTEMPTS;
  function add(e) {
    e.preventDefault();
    if (!name.trim() || !valid) return;
    const target = huntPokemon(name);
    const title = target?.name || name.trim();
    setHunts((old) => [
      ...old,
      {
        id: crypto.randomUUID(),
        name: title.slice(0, 80),
        mode,
        denominator: rate,
        count: 0,
        pokemonId: target?.id,
      },
    ]);
    setName('');
  }
  const update = (id, fn) => setHunts((old) => old.map((h) => (h.id === id ? fn(h) : h)));
  const countAttempts = (id, amount) =>
    update(id, (hunt) => ({
      ...hunt,
      count: Math.max(0, Math.min(MAX_ATTEMPTS, Number(hunt.count) + amount)),
    }));
  return (
    <section className="shiny-page">
      {!embedded && (
        <div className="page-title">
          <div>
            <div className="eyebrow">CONTADOR E PROBABILIDADES</div>
            <h1>Caça Shiny</h1>
            <p>Acompanhe suas tentativas e estime suas chances acumuladas.</p>
          </div>
        </div>
      )}
      <a className="odds-link-card" href="#roteiro/odds">
        <Dices size={22} aria-hidden="true" />
        <span>
          <strong>Calculadora de odds</strong>
          Chance acumulada da caça, pesca com corrente e captura — fórmulas do PUE 1.0.11.
        </span>
      </a>
      <ShinyPersonal saveResumo={saveResumo} navigate={navigate} onPokemon={onPokemon} />
      <h2 className="save-personal-subtitle">Contador de tentativas</h2>
      <form className="shiny-form" onSubmit={add}>
        <label>
          Pokémon ou nome da caça
          <input
            aria-label="Nome da caça"
            list="shiny-pokemon"
            maxLength={80}
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nome, número ou apelido"
          />
          <datalist id="shiny-pokemon">
            <PokemonOptions names />
          </datalist>
        </label>
        <label>
          Modo da caça
          <select value={mode} onChange={(e) => setMode(e.target.value)}>
            <option value="pue">PUE · 1 em 4.096</option>
            <option value="manual">Outros jogos ou taxa personalizada</option>
          </select>
        </label>
        {!isPue && (
          <label>
            Chance por tentativa
            <select value={denominator} onChange={(e) => setDenominator(e.target.value)}>
              <option value="8192">1 em 8.192 · gerações II–V</option>
              <option value="4096">1 em 4.096 · geração VI em diante</option>
              <option value="custom">Informar chance personalizada</option>
            </select>
          </label>
        )}
        {!isPue && denominator === 'custom' && (
          <label>
            1 em{' '}
            <input
              aria-label="Denominador personalizado"
              type="number"
              min="1"
              max="1000000000"
              step="any"
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
              required
            />
          </label>
        )}
        <button className="primary-button" disabled={!valid}>
          Iniciar caça
        </button>
      </form>
      <HuntLocations target={huntPokemon(name)} />
      <p className="info-note">
        No PUE, conte cada Pokémon novo da espécie-alvo. Use o atalho correspondente à quantidade de
        alvos que apareceram na horda. Para iniciais, a primeira abertura de cada bola conta como
        uma tentativa.
      </p>
      <p className="fine-print">
        As chances base não incluem métodos, Shiny Charm, bloqueios ou regras especiais. A
        probabilidade acumulada pressupõe tentativas independentes e chance constante; informe uma
        taxa personalizada apenas se souber a taxa correta para seu jogo e método.
      </p>
      <div className="shiny-list">
        {hunts.length ? (
          hunts.map((h) => (
            <article className="shiny-hunt" key={h.id}>
              {(pokemonById[h.pokemonId] ?? huntPokemon(h.name)) && (
                <span className="shiny-hunt-sprite" aria-hidden="true">
                  <PokemonSprite id={(pokemonById[h.pokemonId] ?? huntPokemon(h.name)).id} alt="" />
                  <i className="shiny-sparkle sparkle-a">✦</i>
                  <i className="shiny-sparkle sparkle-b">✦</i>
                </span>
              )}
              <div>
                <h2>{h.name}</h2>
                <p>
                  {h.mode === 'pue' && 'PUE · '}1 em {Number(h.denominator).toLocaleString('pt-BR')}{' '}
                  por tentativa
                </p>
                <HuntLocations target={pokemonById[h.pokemonId] ?? huntPokemon(h.name)} />
              </div>
              <strong className="shiny-count" aria-live="polite">
                {Number(h.count).toLocaleString('pt-BR')}
              </strong>
              <div className="shiny-actions">
                <button
                  className="secondary-button"
                  aria-label={`Remover tentativa de ${h.name}`}
                  onClick={() => countAttempts(h.id, -1)}
                >
                  −
                </button>
                <button
                  className="primary-button"
                  aria-label={`Adicionar tentativa de ${h.name}`}
                  onClick={() => countAttempts(h.id, 1)}
                >
                  +1 tentativa
                </button>
                <button
                  className="text-button"
                  onClick={() => {
                    if (window.confirm(`Excluir a caça de ${h.name}?`))
                      setHunts((old) => old.filter((x) => x.id !== h.id));
                  }}
                >
                  Excluir
                </button>
              </div>
              {h.mode === 'pue' && (
                <fieldset className="shiny-horde">
                  <legend>Pokémon da horda</legend>
                  <div className="shiny-actions">
                    {HORDE_SHORTCUTS.map((size) => (
                      <button
                        key={size}
                        type="button"
                        className="secondary-button"
                        aria-label={`Adicionar ${size} Pokémon da horda de ${h.name}`}
                        onClick={() => countAttempts(h.id, size)}
                      >
                        +{size}
                      </button>
                    ))}
                  </div>
                </fieldset>
              )}
              {!h.mode && Number(h.denominator) === PUE_DENOMINATOR && (
                <button
                  type="button"
                  className="secondary-button shiny-enable-pue"
                  onClick={() => update(h.id, (hunt) => ({ ...hunt, mode: 'pue' }))}
                >
                  Ativar modo PUE
                </button>
              )}
              <span
                className="shiny-progress"
                role="progressbar"
                aria-label={`Progresso da caça de ${h.name} até 50% de chance acumulada`}
                aria-valuenow={Math.min(
                  100,
                  Math.round((h.count / (attemptsForChance(0.5, h.denominator) || 1)) * 100),
                )}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <i
                  style={{
                    width: `${Math.min(100, (h.count / (attemptsForChance(0.5, h.denominator) || 1)) * 100)}%`,
                  }}
                />
              </span>
              <p>
                Chance acumulada:{' '}
                <strong>
                  {((shinyChance(h.count, h.denominator) ?? 0) * 100).toLocaleString('pt-BR', {
                    maximumFractionDigits: 2,
                  })}
                  %
                </strong>{' '}
                · 50% após {attemptsForChance(0.5, h.denominator)?.toLocaleString('pt-BR')}{' '}
                tentativas
              </p>
            </article>
          ))
        ) : (
          <p>Nenhuma caça iniciada.</p>
        )}
      </div>
      <a href="https://pokestats.gg/shiny-hunting-hub" target="_blank" rel="noreferrer">
        Referência: Shiny Hunting Hub · PokeStats
      </a>
    </section>
  );
}
