import { useState } from 'react';
import { Info } from 'lucide-react';
import TypeBadge from '../TypeBadge.jsx';
import { learnsetFor, learnsetSource, referenceGame } from '../learnsets.js';
import { moveCatalogue } from '../moveCatalogue.js';
import { evidenceVersion, gameMoveForms, gameMoveRecord, moveMethodRows } from '../pueMoveMethods.js';
import catalogues from '../data/pba-game-catalogues.json' with { type: 'json' };

const pueMoves = new Map(
  catalogues.moves.map((move) => [
    move.id,
    {
      ...move,
      key: move.id,
      type: move.type ? move.type[0].toUpperCase() + move.type.slice(1) : '',
      category: { physical: 'Físico', special: 'Especial', status: 'Status' }[move.category],
    },
  ]),
);

function MoveRow({ move, prefix }) {
  return (
    <tr>
      <td className="learnset-prefix">{prefix}</td>
      <td>
        <strong>{move.name}</strong>
        {move.portugueseName && <small>{move.portugueseName}</small>}
      </td>
      <td>
        <TypeBadge type={move.type} />
      </td>
      <td>{move.category}</td>
      <td>{move.power > 1 ? move.power : '—'}</td>
      <td>{move.accuracy > 0 ? `${move.accuracy}%` : '—'}</td>
    </tr>
  );
}

/** Aba "Golpes" da ficha: golpes por nível e por máquina do jogo de referência. */
export default function PokemonMoves({ p }) {
  const [view, setView] = useState('level');
  const [selection, setSelection] = useState({ id: p.id, form: '' });
  const forms = gameMoveForms(p.id);
  const form = selection.id === p.id ? selection.form : '';
  const source = gameMoveRecord(p.id, form);
  const game = source ? 'PUE ' + evidenceVersion : referenceGame(p.id);
  const learnset = source
    ? {
        levelUp: source.learnset.map(([level, id]) => ({ ...pueMoves.get(id), level })),
        machines: moveMethodRows(source).filter(({ id }) => pueMoves.has(id)).map(({ id, labels }) => ({
          ...pueMoves.get(id),
          machine: labels.join(' · '),
        })),
      }
    : learnsetFor(p.id, moveCatalogue);
  if (!learnset)
    return (
      <div className="info-note">
        <Info size={17} />
        <p>Ainda não há uma lista de golpes de referência para {p.name}.</p>
      </div>
    );
  const rows = view === 'level' ? learnset.levelUp : learnset.machines;
  return (
    <div className="pokemon-moves">
      {forms.length > 0 && (
        <label>
          Forma dos golpes
          <select aria-label="Forma dos golpes" value={form} onChange={(e) => setSelection({ id: p.id, form: e.target.value })}>
            <option value="">Forma original</option>
            {forms.map((entry) => <option key={entry.name} value={entry.name}>{entry.name}</option>)}
          </select>
        </label>
      )}
      <div className="segmented learnset-switch" role="tablist" aria-label="Forma de aprender">
        <button
          role="tab"
          aria-selected={view === 'level'}
          className={view === 'level' ? 'active' : ''}
          onClick={() => setView('level')}
        >
          Por nível <span>{learnset.levelUp.length}</span>
        </button>
        <button
          role="tab"
          aria-selected={view === 'machines'}
          className={view === 'machines' ? 'active' : ''}
          onClick={() => setView('machines')}
        >
          {source ? 'TM, tutor e evolução' : game ? 'Máquinas' : 'MT / MO'}{' '}
          <span>{learnset.machines.length}</span>
        </button>
      </div>
      {source ? (
        <p className="fine-print">
          Fonte: {game} · {source.name}.{' '}
          Compatibilidade cadastrada não confirma obtenção, combinação ou legalidade no jogo. Métodos sem comprovação estão sinalizados.
        </p>
      ) : (
        game && (
          <p className="fine-print">
            Referência: {game} · PokeAPI. Não confirma os golpes em Pokémon Ultimate Evolved.
          </p>
        )
      )}
      <div className="learnset-table-wrap">
        <table className="learnset-table">
          <thead>
            <tr>
              <th>{view === 'level' ? 'Nv.' : source ? 'Via' : 'Máquina'}</th>
              <th>Golpe</th>
              <th>Tipo</th>
              <th>Cat.</th>
              <th>Poder</th>
              <th>Prec.</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((move, i) => (
              <MoveRow
                key={`${move.key}-${i}`}
                move={move}
                prefix={
                  view === 'level'
                    ? move.level === 0
                      ? 'Evolução'
                      : move.level === 1
                        ? 'Início'
                        : move.level
                    : move.machine
                }
              />
            ))}
          </tbody>
        </table>
      </div>
      {!rows.length && <p className="fine-print">Nenhum golpe registrado por este método.</p>}
      {!game && (
        <p className="fine-print">
          Fonte: {learnsetSource.repository.replace('https://github.com/', '')} (FireRed/LeafGreen).
          Golpes da 1ª geração usam nome em português, categoria e poder do catálogo da PBA Wiki;
          Pokémon Ultimate Evolved pode ter alterações.
        </p>
      )}
    </div>
  );
}
