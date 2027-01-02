import { getStoredLang } from '../i18n.js';
import { EVENT_NOTES, EVENT_TYPES, eventAreaMapHref, groupEventLocations, PUE_EVENT_DATA } from '../pueEventEncounters.js';

export default function PokemonEventLocations({ pokemonId, onMapLink }) {
  const groups = groupEventLocations(pokemonId);
  if (!groups.length) return null;
  const en = getStoredLang() === 'en';
  const lang = en ? 1 : 0;
  const heading = en ? 'Encounters and special events' : 'Encontros e eventos especiais';
  return (
    <section className="pokemon-event-locations" aria-label={heading}>
      <h4>{heading}</h4>
      <p className="subtle">
        {en
          ? 'These encounters are separate from wild and fishing tables. Some are quests, observations or rewards, not captures.'
          : 'Estes encontros são separados das tabelas de selvagens e pesca. Alguns são missões, observações ou recompensas, não capturas.'}
      </p>
      {groups.map(({ type, entries }) => (
        <details className="pokemon-event-group" key={type} open={entries.length <= 3}>
          <summary>{EVENT_TYPES[type][lang]} ({entries.length})</summary>
          {EVENT_NOTES[type] && <p className="subtle">{EVENT_NOTES[type][lang]}</p>}
          <ul>
            {entries.map((event, i) => (
              <li key={`${event.area}-${i}`}>
                <strong>{event.place[lang]}</strong>
                {event.level != null && ['reward', 'fixed', 'wounded_tutorial', 'rescue_tutorial', 'island_daily_traveler', 'island_boss'].includes(type) && (
                  <span> · {en ? 'Lv.' : 'Nv.'} {event.level}</span>
                )}
                {event.note && <p>{event.note[lang]}</p>}
                {!eventAreaMapHref(event.area) && type.startsWith('island_') && (
                  <p className="fine-print">{en ? 'Island map not available in PokéAtlas yet.' : 'Mapa da ilha ainda não disponível no PokéAtlas.'}</p>
                )}
                {eventAreaMapHref(event.area) && (
                  <a className="capture-map-link" href={eventAreaMapHref(event.area)} onClick={onMapLink}>
                    {en ? 'View area on map' : 'Ver região no mapa'}
                  </a>
                )}
              </li>
            ))}
          </ul>
        </details>
      ))}
      <p className="fine-print">
        {en ? 'Game files checked: PUE' : 'Arquivos do jogo conferidos: PUE'} {PUE_EVENT_DATA.source.version}.
        {' '}
        {en ? 'Events do not assign a new capture pin or spawn probability.' : 'Eventos não geram um novo pino de captura nem uma probabilidade de spawn.'}
      </p>
    </section>
  );
}
