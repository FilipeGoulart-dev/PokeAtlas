import { useState } from 'react';
import { Bookmark, FolderOpen, Save, Trash2 } from 'lucide-react';
import { pokemonById } from '../pokedex.js';
import { useSaved } from '../hooks/useSaved.js';
import { sanitizeBattleSnapshot, sanitizeSavedBattleScenarios } from '../savedBattleScenarios.js';
import './SavedBattleScenarios.css';

export default function SavedBattleScenarios({ snapshot, onLoad }) {
  const [saved, setSaved] = useSaved(
    'pokeatlas-battle-scenarios',
    [],
    sanitizeSavedBattleScenarios,
  );
  const [name, setName] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [message, setMessage] = useState('');
  const selected = saved.find(({ id }) => id === selectedId) ?? saved[0];
  const suggestedName = snapshot.sides.map(({ id }) => pokemonById[id].name).join(' × ');

  function save(event) {
    event.preventDefault();
    const configuration = sanitizeBattleSnapshot(snapshot);
    if (!configuration) return;
    const label = name.trim() || suggestedName;
    const entry = { id: crypto.randomUUID(), name: label, snapshot: configuration };
    setSaved((previous) => [entry, ...previous]);
    setSelectedId(entry.id);
    setName('');
    setMessage('Cenário salvo: ' + label);
  }

  function load() {
    if (!selected) return;
    onLoad(selected.snapshot);
    setName(selected.name);
    setMessage('Cenário carregado: ' + selected.name);
  }

  function remove() {
    if (!selected || !window.confirm('Excluir o cenário salvo “' + selected.name + '”?')) return;
    setSaved((previous) => previous.filter(({ id }) => id !== selected.id));
    setSelectedId('');
    setMessage('Cenário excluído: ' + selected.name);
  }

  return (
    <section className="saved-battle" aria-labelledby="saved-battle-title">
      <div className="saved-battle-heading">
        <span>
          <Bookmark size={18} aria-hidden="true" />
        </span>
        <div>
          <h2 id="saved-battle-title">Cenários de batalha salvos</h2>
          <p>Guarde a configuração atual neste navegador para reabrir seus testes depois.</p>
        </div>
      </div>
      <div className="saved-battle-grid">
        <form className="saved-battle-row" onSubmit={save}>
          <label className="tool-select">
            Nome do cenário
            <input
              type="text"
              value={name}
              maxLength={80}
              placeholder={suggestedName}
              onChange={(event) => setName(event.target.value)}
            />
          </label>
          <button className="primary-button" type="submit">
            <Save size={15} aria-hidden="true" /> Salvar cenário
          </button>
        </form>
        {selected ? (
          <div className="saved-battle-row">
            <label className="tool-select">
              Meus cenários
              <select value={selected.id} onChange={(event) => setSelectedId(event.target.value)}>
                {saved.map(({ id, name: label, snapshot: configuration }) => (
                  <option key={id} value={id}>
                    {label} ·{' '}
                    {configuration.sides.map((side) => pokemonById[side.id].name).join(' × ')}
                  </option>
                ))}
              </select>
            </label>
            <button className="secondary-button" type="button" onClick={load}>
              <FolderOpen size={15} aria-hidden="true" /> Carregar
            </button>
            <button
              className="icon-button saved-battle-delete"
              type="button"
              onClick={remove}
              aria-label={'Excluir cenário ' + selected.name}
            >
              <Trash2 size={16} aria-hidden="true" />
            </button>
          </div>
        ) : (
          <p className="saved-battle-empty">Seus cenários vão aparecer aqui.</p>
        )}
      </div>
      <p className="saved-battle-status" role="status">
        {message}
      </p>
    </section>
  );
}
