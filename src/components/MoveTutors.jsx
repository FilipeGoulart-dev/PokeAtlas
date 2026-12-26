import { useState } from 'react';
import { normalizeGuideText } from '../guideCatalogue.js';
import tutors from '../data/pue-move-tutors.json' with { type: 'json' };
import moves from '../data/pba-game-catalogues.json' with { type: 'json' };
import { pokemon } from '../pokedex.js';

const moveNames = new Map(moves.moves.map(({ id, name }) => [id, name]));
const idsByName = new Map(pokemon.map(({ id, name }) => [normalizeGuideText(name), id]));

function EligiblePokemon({ names, onPokemon, en }) {
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(24);
  const term = normalizeGuideText(query);
  const filtered = names.filter((name) =>
    /^\d+$/.test(term)
      ? idsByName.get(normalizeGuideText(name)) === Number(term)
      : normalizeGuideText(name).includes(term),
  );
  return (
    <>
      <input
        type="search"
        aria-label={en ? 'Find a compatible Pokémon' : 'Buscar Pokémon compatível'}
        placeholder={en ? 'Name or Pokédex number' : 'Nome ou número da Pokédex'}
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setLimit(24);
        }}
      />
      {filtered.length ? (
        <ul className="move-tutor-species">
          {filtered.slice(0, limit).map((name) => {
            const id = idsByName.get(normalizeGuideText(name));
            return (
              <li key={name}>
                {id ? (
                  <button type="button" className="text-button" onClick={() => onPokemon(id)}>
                    {name}
                  </button>
                ) : (
                  name
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p>{en ? 'No compatible Pokémon found.' : 'Nenhum Pokémon compatível encontrado.'}</p>
      )}
      {filtered.length > limit && (
        <button type="button" className="secondary-button" onClick={() => setLimit(limit + 24)}>
          {en ? 'Show more' : 'Mostrar mais'}
        </button>
      )}
    </>
  );
}

export default function MoveTutors({ en, onPokemon }) {
  const [expanded, setExpanded] = useState({});
  return (
    <>
      <h2>{en ? 'Move tutors' : 'Tutores de golpes'}</h2>
      <p>
        {en
          ? 'Locations verified in the game files. Unverified locations are marked as such.'
          : 'Locais conferidos nos arquivos do jogo. Os demais aparecem como “a confirmar”.'}
      </p>
      <div className="reference-grid moves-grid">
        {tutors.map((tutor) => {
          const npc = en ? tutor.npcEn : tutor.npcPt;
          const place = en ? tutor.placeEn : tutor.placePt;
          const dialogue = en ? tutor.dialogueEn : tutor.dialoguePt;
          return (
            <article key={tutor.id} className="reference-card move-tutor">
              <h3>{moveNames.get(tutor.id) ?? tutor.id}</h3>
              <p>{npc ?? (en ? 'Tutor unidentified' : 'Tutor não identificado')}</p>
              <p>{place ?? (en ? 'Location unverified' : 'Local a confirmar')}</p>
              {tutor.destination && (
                <a href={'#map/place/' + tutor.destination}>
                  {en ? 'Open on map' : 'Abrir no mapa'}
                </a>
              )}
              {tutor.cost && (
                <p>
                  {en ? 'Cost' : 'Custo'} · {tutor.cost} Poké Doll
                </p>
              )}
              {dialogue && <p>{dialogue}</p>}
              <details
                onToggle={(event) => {
                  const open = event.currentTarget.open;
                  setExpanded((old) => ({ ...old, [tutor.id]: open }));
                }}
              >
                <summary>
                  {en ? 'Who can learn' : 'Quem pode aprender'} · {tutor.eligible.length}
                </summary>
                {expanded[tutor.id] && (
                  <EligiblePokemon
                    key={tutor.id}
                    names={tutor.eligible}
                    en={en}
                    onPokemon={onPokemon}
                  />
                )}
              </details>
            </article>
          );
        })}
      </div>
    </>
  );
}
