import { useState } from 'react';
import { Award, BookOpen, Check, Egg, Footprints, Trash2 } from 'lucide-react';
import { pokemon, pokemonById } from '../pokedex.js';
import { badgeByChapter, hatchSpecies, journeyTimeline } from '../journeyDiary.js';
import PokemonSprite from './PokemonSprite.jsx';
import BadgeSeal, { BADGE_ID_BY_NAME } from './BadgeSeal.jsx';
import './JourneyDiary.css';

const filters = [
  ['all', 'Todos', Footprints],
  ['capture', 'Capturas', Check],
  ['badge', 'Insígnias', Award],
  ['hatch', 'Eclosões', Egg],
];
const dateFormat = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' });
const timeFormat = new Intl.DateTimeFormat('pt-BR', { timeStyle: 'short' });
const hatchOptions = pokemon.filter(({ id }) => hatchSpecies.has(id));

export default function JourneyDiary({
  events,
  caught,
  progress,
  onPokemon,
  onGuide,
  onHatch,
  onRemoveHatch,
}) {
  const [filter, setFilter] = useState('all');
  const [hatch, setHatch] = useState('');
  const timeline = journeyTimeline(events, caught, progress);
  const visible = timeline.filter(({ kind }) => filter === 'all' || filter === kind);
  const groups = new Map();
  for (const entry of visible) {
    const day = entry.at ? dateFormat.format(new Date(entry.at)) : 'Sem data registrada';
    if (!groups.has(day)) groups.set(day, []);
    groups.get(day).push(entry);
  }

  return (
    <section className="journey-diary" aria-labelledby="journey-diary-title">
      <div className="diary-intro">
        <div>
          <h2 id="journey-diary-title">Diário da jornada</h2>
          <p>
            Capturas e insígnias acompanham seus registros da Pokédex e do Guia. Registre eclosões
            quando acontecerem no jogo.
          </p>
          <ul className="diary-counts" aria-label="Resumo do diário">
            <li>
              <Check size={14} aria-hidden="true" />{' '}
              {timeline.filter((e) => e.kind === 'capture').length} capturas
            </li>
            <li>
              <Award size={14} aria-hidden="true" />{' '}
              {timeline.filter((e) => e.kind === 'badge').length} insígnias
            </li>
            <li>
              <Egg size={14} aria-hidden="true" />{' '}
              {timeline.filter((e) => e.kind === 'hatch').length} eclosões
            </li>
          </ul>
        </div>
        <form
          className="diary-hatch-form"
          onSubmit={(event) => {
            event.preventDefault();
            if (!hatch) return;
            onHatch(Number(hatch));
            setHatch('');
            setFilter('hatch');
          }}
        >
          <label className="tool-select">
            Pokémon eclodido
            <select value={hatch} onChange={(event) => setHatch(event.target.value)}>
              <option value="">Escolha o filhote</option>
              {hatchOptions.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className="primary-button" disabled={!hatch}>
            <Egg size={15} /> Registrar eclosão
          </button>
        </form>
      </div>
      <div className="diary-filters" role="group" aria-label="Filtrar diário">
        {filters.map(([id, name, Icon]) => (
          <button
            type="button"
            className="secondary-button"
            aria-pressed={filter === id}
            key={id}
            onClick={() => setFilter(id)}
          >
            <Icon size={15} aria-hidden="true" /> {name}
          </button>
        ))}
      </div>
      {visible.length ? (
        [...groups].map(([day, entries]) => (
          <section key={day} className="diary-day">
            <h3>{day}</h3>
            <ol className="diary-entries">
              {entries.map(({ id, kind, subject, at }) => {
                const badge = badgeByChapter.get(subject);
                const name = pokemonById[subject]?.name;
                const title =
                  kind === 'badge'
                    ? 'Insígnia · ' + badge.name
                    : kind === 'hatch'
                      ? 'Eclosão · ' + name
                      : 'Captura · ' + name;
                return (
                  <li key={id} className={'diary-entry diary-entry-kind-' + kind}>
                    {kind === 'badge' ? (
                      <BadgeSeal
                        id={BADGE_ID_BY_NAME[badge.name] ?? 'boulder'}
                        won
                        iconSize={20}
                        label={'Insígnia ' + badge.name + ' conquistada'}
                      />
                    ) : (
                      <span className={'diary-entry-icon diary-entry-' + kind}>
                        <PokemonSprite id={subject} />
                      </span>
                    )}
                    <div className="diary-entry-info">
                      <strong>{title}</strong>
                      <small>
                        {kind === 'badge'
                          ? badge.city
                          : kind === 'hatch'
                            ? 'Creche · registro manual'
                            : 'Pokédex'}
                      </small>
                    </div>
                    {at && <time dateTime={at}>{timeFormat.format(new Date(at))}</time>}
                    <div className="diary-entry-actions">
                      <button
                        type="button"
                        className="text-button"
                        onClick={() => (kind === 'badge' ? onGuide(subject) : onPokemon(subject))}
                      >
                        <BookOpen size={14} aria-hidden="true" />{' '}
                        {kind === 'badge' ? 'Etapa do Guia' : 'Abrir ficha'}
                      </button>
                      {kind === 'hatch' && (
                        <button
                          type="button"
                          className="icon-button"
                          aria-label={'Remover eclosão de ' + name}
                          onClick={() => {
                            if (window.confirm('Remover este registro de eclosão?'))
                              onRemoveHatch(id);
                          }}
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        ))
      ) : (
        <div className="empty-state diary-empty">
          <Footprints size={28} />
          <h3>
            {timeline.length
              ? 'Nenhum registro neste filtro.'
              : 'Sua jornada ainda está sem registros.'}
          </h3>
        </div>
      )}
    </section>
  );
}
