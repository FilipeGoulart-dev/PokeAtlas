import { useRef, useState } from 'react';
import {
  ArrowUpRight,
  Moon,
  VolumeX,
  Sparkles,
  RotateCcw,
  Download,
  Upload,
  Copy,
  ClipboardPaste,
  DatabaseBackup,
  AlertTriangle,
} from 'lucide-react';
import Modal from './Modal.jsx';
import { trainerAvatarPath } from '../trainerProfile.js';
import { pokemon } from '../pokedex.js';
import { Search, Star } from 'lucide-react';
import {
  applyBackup,
  backupFileName,
  createBackup,
  decodeTransferCode,
  describeBackup,
  encodeTransferCode,
  parseBackup,
} from '../backup.js';

export default function SettingsModal({
  onClose,
  profile,
  dark,
  setDark,
  reduced,
  setReduced,
  caught,
  favorites,
  progress,
  onEditProfile,
  onReplayOnboarding,
  onReset,
  flash,
}) {
  const fileInput = useRef(null);
  const [pending, setPending] = useState(null);
  const [error, setError] = useState('');
  const [code, setCode] = useState('');
  const [showCode, setShowCode] = useState(false);
  const [heroQuery, setHeroQuery] = useState('');
  const [heroIds, setHeroIds] = useState(() => {
    try {
      const ids = JSON.parse(localStorage.getItem('pokeatlas-hero-pokemon'));
      return Array.isArray(ids) && ids.length ? ids.slice(0, 6) : [6, 9, 3, 94, 149, 144];
    } catch {
      return [6, 9, 3, 94, 149, 144];
    }
  });

  function toggleHeroPokemon(id) {
    setHeroIds((current) => {
      let next;
      if (current.includes(id)) next = current.filter((item) => item !== id);
      else if (current.length < 6) next = [...current, id];
      else return current;
      localStorage.setItem('pokeatlas-hero-pokemon', JSON.stringify(next));
      window.dispatchEvent(new CustomEvent('pokeatlas-hero-selection', { detail: next }));
      return next;
    });
  }

  function exportFile() {
    const blob = new Blob([JSON.stringify(createBackup(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = backupFileName();
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    flash('Backup baixado. Guarde o arquivo em um lugar seguro!');
  }

  async function copyCode() {
    const transfer = encodeTransferCode(createBackup());
    setCode(transfer);
    setShowCode(true);
    try {
      await navigator.clipboard.writeText(transfer);
      flash('Código de transferência copiado.');
    } catch {
      flash('Selecione e copie o código exibido abaixo.');
    }
  }

  function prepare(loader) {
    setError('');
    try {
      setPending(loader());
    } catch (e) {
      setPending(null);
      setError(e.message);
    }
  }

  async function readFile(file) {
    if (!file) return;
    const text = await file.text();
    prepare(() => parseBackup(text));
    if (fileInput.current) fileInput.current.value = '';
  }

  function confirmImport() {
    applyBackup(pending);
    flash('Progresso restaurado! Recarregando…');
    setTimeout(() => window.location.reload(), 400);
  }

  const summary = pending && describeBackup(pending);

  return (
    <Modal onClose={onClose} label="Preferências" className="settings-modal">
      <div className="eyebrow">DO SEU JEITO</div>
      <h2>Preferências</h2>
      <p className="subtle">Suas escolhas e conquistas ficam salvas neste navegador.</p>
      <button className="settings-profile-button" onClick={onEditProfile}>
        <img src={trainerAvatarPath(profile.avatar)} alt="" />
        <span>
          <strong>{profile.name}</strong>
          <small>Personalizar nome e avatar</small>
        </span>
        <ArrowUpRight size={17} />
      </button>
      <label className="setting-row">
        <span>
          <Moon size={19} />
          <span>
            <strong>Tema escuro</strong>
            <small>Uma luz mais suave para explorar.</small>
          </span>
        </span>
        <input type="checkbox" checked={dark} onChange={(e) => setDark(e.target.checked)} />
      </label>
      <label className="setting-row">
        <span>
          <VolumeX size={19} />
          <span>
            <strong>Usar sprites estáticos</strong>
            <small>Desativa os Pokémon animados nos cards.</small>
          </span>
        </span>
        <input type="checkbox" checked={reduced} onChange={(e) => setReduced(e.target.checked)} />
      </label>
      <section className="hero-pokemon-settings" aria-labelledby="hero-pokemon-settings-title">
        <div className="hero-pokemon-settings-heading">
          <span>
            <Star size={17} />
            <strong id="hero-pokemon-settings-title">Pokémon no topo</strong>
          </span>
          <small>{heroIds.length}/6 selecionados</small>
        </div>
        <p className="subtle">Escolha até 6 Pokémon para a rotação da Pokédex.</p>
        <label className="hero-pokemon-search">
          <Search size={15} />
          <input
            value={heroQuery}
            onChange={(event) => setHeroQuery(event.target.value)}
            placeholder="Buscar por nome ou número"
            aria-label="Buscar Pokémon para o topo"
          />
        </label>
        <div
          className="hero-pokemon-picker"
          role="group"
          aria-label="Selecionar Pokémon para o topo"
        >
          {pokemon
            .filter((entry) =>
              `${entry.name} ${entry.id}`
                .toLocaleLowerCase('pt-BR')
                .includes(heroQuery.toLocaleLowerCase('pt-BR')),
            )
            .slice(0, 80)
            .map((entry) => (
              <label key={entry.id} title={entry.name}>
                <input
                  type="checkbox"
                  checked={heroIds.includes(entry.id)}
                  disabled={!heroIds.includes(entry.id) && heroIds.length >= 6}
                  onChange={() => toggleHeroPokemon(entry.id)}
                />
                <span>
                  #{String(entry.id).padStart(3, '0')} {entry.name}
                </span>
              </label>
            ))}
          {!pokemon.some((entry) =>
            `${entry.name} ${entry.id}`
              .toLocaleLowerCase('pt-BR')
              .includes(heroQuery.toLocaleLowerCase('pt-BR')),
          ) && <small>Nenhum Pokémon encontrado.</small>}
        </div>
      </section>
      <div className="settings-stats">
        <span>
          <strong>{caught.length}</strong>capturas
        </span>
        <span>
          <strong>{favorites.length}</strong>favoritos
        </span>
        <span>
          <strong>{progress.length}</strong>etapas
        </span>
      </div>

      <section className="backup-panel" aria-labelledby="backup-title">
        <h3 id="backup-title">
          <DatabaseBackup size={17} /> Backup do progresso
        </h3>
        <p className="subtle">
          Leve capturas, favoritos, etapas, equipe e perfil para outro navegador ou aparelho.
        </p>
        <div className="backup-actions">
          <button className="secondary-button" onClick={exportFile}>
            <Download size={15} /> Exportar arquivo
          </button>
          <button className="secondary-button" onClick={() => fileInput.current?.click()}>
            <Upload size={15} /> Importar arquivo
          </button>
          <button className="secondary-button" onClick={copyCode}>
            <Copy size={15} /> Copiar código
          </button>
          <button
            className="secondary-button"
            onClick={() => {
              setShowCode(true);
              setCode('');
            }}
          >
            <ClipboardPaste size={15} /> Colar código
          </button>
        </div>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          hidden
          aria-label="Arquivo de backup do PokéAtlas"
          onChange={(e) => readFile(e.target.files?.[0])}
        />
        {showCode && (
          <div className="transfer-code">
            <label>
              Código de transferência
              <textarea
                value={code}
                onChange={(e) => setCode(e.target.value)}
                rows={3}
                placeholder="Cole aqui um código que começa com PKA1."
                spellCheck={false}
              />
            </label>
            <button
              className="primary-button"
              disabled={!code.trim()}
              onClick={() => prepare(() => decodeTransferCode(code))}
            >
              Ler código
            </button>
          </div>
        )}
        {error && (
          <p className="backup-error" role="alert">
            <AlertTriangle size={15} /> {error}
          </p>
        )}
        {summary && (
          <div className="backup-confirm" role="group" aria-label="Confirmar restauração">
            <p>
              <strong>Restaurar este backup?</strong> Ele substitui o progresso atual deste
              navegador.
            </p>
            <ul>
              {summary.trainer && <li>Treinador: {summary.trainer}</li>}
              <li>{summary.caught} capturas</li>
              <li>{summary.favorites} favoritos</li>
              <li>{summary.progress} etapas do guia</li>
              <li>{summary.team} Pokémon na equipe</li>
            </ul>
            <div className="backup-actions">
              <button className="primary-button" onClick={confirmImport}>
                Restaurar agora
              </button>
              <button className="text-button" onClick={() => setPending(null)}>
                Cancelar
              </button>
            </div>
          </div>
        )}
      </section>

      <button
        className="secondary-button"
        style={{ width: '100%', justifyContent: 'center', marginBottom: 10 }}
        onClick={onReplayOnboarding}
      >
        <Sparkles size={15} />
        Rever tela de boas-vindas
      </button>
      <button
        className="danger-button"
        onClick={() => {
          if (
            window.confirm(
              'Apagar capturas, favoritos e etapas concluídas deste navegador? Esta ação não pode ser desfeita.',
            )
          )
            onReset();
        }}
      >
        <RotateCcw size={16} />
        Reiniciar meu progresso
      </button>
    </Modal>
  );
}
