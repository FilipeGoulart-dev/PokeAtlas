import { useMemo, useState } from 'react';
import { AlertTriangle, Dumbbell, Fish, Info, ShieldAlert } from 'lucide-react';
import training from '../data/pue-training-locations.json' with { type: 'json' };
import { pokemonSprite, useSpriteFallback } from '../pokemonSprites.js';
import './TrainingLocationsPage.css';

// Locais de treinamento por tipo (#treinamento): ranking dos 316 locais do
// PUE 1.0.15 pelo score do tipo de ataque escolhido — fatia da espécie na
// tabela × eficácia × XP base × nível médio (método no rodapé da página e
// em training.method). Pedra e Terra são rankings separados: um local bom
// para Terra não é, por isso, bom para Pedra (ver Usina de Energia).
// Locais que escalam com o time (scaledWithParty) entram com a fatia
// nominal e a marca visível; registros de clima ficam fora das fatias.

export const TRAINING_TYPE_NAMES = {
  normal: 'Normal',
  fire: 'Fogo',
  water: 'Água',
  grass: 'Planta',
  electric: 'Elétrico',
  flying: 'Voador',
  ground: 'Terra',
  dark: 'Sombrio',
  poison: 'Veneno',
  bug: 'Inseto',
  psychic: 'Psíquico',
  fighting: 'Lutador',
  rock: 'Pedra',
  ghost: 'Fantasma',
  dragon: 'Dragão',
  steel: 'Aço',
  ice: 'Gelo',
  fairy: 'Fada',
};

const BAND_LABEL = { raso: 'água rasa', medio: 'água média', fundo: 'água funda' };
const PAGE_SIZE = 30;

const pct = (value) => `${Number(value).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`;
const level = (value) => Number(value).toLocaleString('pt-BR', { maximumFractionDigits: 1 });

export default function TrainingLocationsPage({ onPokemon }) {
  const [type, setType] = useState('ground');
  const [limit, setLimit] = useState(PAGE_SIZE);
  const ranked = useMemo(
    () =>
      [...training.locations].sort(
        (a, b) => b.byType[type].score - a.byType[type].score || a.name.localeCompare(b.name),
      ),
    [type],
  );
  const typeName = TRAINING_TYPE_NAMES[type];

  return (
    <section className="training-page">
      <header className="training-hero">
        <span className="training-kicker">
          <Dumbbell size={15} /> TREINAMENTO · {training.source.name}
        </span>
        <h1>Locais de treinamento por tipo</h1>
        <p>
          Onde treinar um Pokémon de cada tipo: os locais são ordenados pelo rendimento esperado de
          um ataque do tipo escolhido — quanto da tabela é fraco contra ele, o nível médio e o XP
          das espécies mais comuns.
        </p>
        <p className="training-note">
          Cada tipo tem o seu ranking. Um local excelente para <strong>Terra</strong> pode ser fraco
          para <strong>Pedra</strong>: confira sempre o tipo que você vai usar.
        </p>
      </header>

      <div className="training-types" role="group" aria-label="Escolher o tipo de ataque">
        {training.types.map((id) => (
          <button
            key={id}
            type="button"
            className={id === type ? 'is-active' : ''}
            aria-pressed={id === type}
            onClick={() => {
              setType(id);
              setLimit(PAGE_SIZE);
            }}
          >
            {TRAINING_TYPE_NAMES[id]}
          </button>
        ))}
      </div>

      <p className="training-count" role="status">
        {`Mostrando ${Math.min(limit, ranked.length)} de ${ranked.length} locais para ${typeName}`}
      </p>

      <ol className="training-list">
        {ranked.slice(0, limit).map((location, index) => {
          const row = location.byType[type];
          const dangerHigh = row.dangerPct >= 50;
          return (
            <li key={location.id} className="training-card">
              <div className="training-card-head">
                <span className="training-rank">#{index + 1}</span>
                <h2>{location.name}</h2>
                {location.kind === 'fishing' ? (
                  <span className="training-badge is-fishing">
                    <Fish size={13} aria-hidden="true" /> Pesca · {location.rod}
                    {location.band ? ` · ${BAND_LABEL[location.band] ?? location.band}` : ''}
                  </span>
                ) : (
                  <span className="training-badge">Selvagem</span>
                )}
                {location.scaledWithParty && (
                  <span className="training-badge is-scaled">
                    Escala com o time — composição nominal
                  </span>
                )}
              </div>
              <div className="training-stats">
                <span>
                  <strong>{pct(row.weakPct)}</strong> de encontros fracos contra {typeName}
                </span>
                <span>
                  Nível médio <strong>{level(row.avgLevel)}</strong>
                </span>
                <span className={dangerHigh ? 'training-danger is-high' : 'training-danger'}>
                  {dangerHigh ? (
                    <AlertTriangle size={14} aria-hidden="true" />
                  ) : (
                    <ShieldAlert size={14} aria-hidden="true" />
                  )}
                  Perigo: <strong>{pct(row.dangerPct)}</strong> batem super-efetivo em {typeName}
                </span>
              </div>
              <ul className="training-species">
                {row.topSpecies.map((species) => (
                  <li key={`${species.id}-${species.name}`}>
                    <button
                      type="button"
                      className="training-species-button"
                      onClick={() => onPokemon?.(species.id)}
                      aria-label={`Abrir ficha de ${species.name} na Pokédex`}
                    >
                      <img
                        src={pokemonSprite(species.id)}
                        onError={(event) => useSpriteFallback(event, species.id)}
                        alt=""
                        loading="lazy"
                        width="36"
                        height="36"
                      />
                      <span>
                        <strong>{species.name}</strong>
                        <small>
                          {pct(species.sharePct)} dos encontros · eficácia ×{species.effectiveness}{' '}
                          · Nv. médio {level(species.meanLevel)}
                        </small>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ol>

      {limit < ranked.length && (
        <button
          type="button"
          className="training-more"
          onClick={() => setLimit((value) => value + PAGE_SIZE)}
        >
          Mostrar mais locais ({Math.min(limit, ranked.length)} de {ranked.length})
        </button>
      )}

      <p className="training-method">
        <Info size={15} aria-hidden="true" /> Como o ranking é calculado: para cada espécie da
        tabela, fatia do encontro × melhor eficácia do tipo escolhido contra ela × XP base × nível
        médio, somado no local. “Perigo” é a fatia dos encontros cuja espécie tem um tipo
        super-efetivo contra o tipo escolhido sozinho. Locais marcados como “escala com o time” usam
        a fatia nominal da tabela — na prática, a composição varia com o nível da sua equipe.
        Registros condicionados ao clima ficam fora das fatias, porque não têm chance fixa. Dados:{' '}
        {training.source.name} ({training.coverage.locations} locais;{' '}
        {training.coverage.wildLocations} selvagens e {training.coverage.fishingLocations} de pesca,
        cada faixa de pesca como um local próprio).
      </p>
    </section>
  );
}
