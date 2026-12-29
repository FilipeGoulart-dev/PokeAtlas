import { useRef, useState } from 'react';
import {
  AlertTriangle,
  ClipboardPaste,
  Copy,
  DatabaseBackup,
  Download,
  Upload,
} from 'lucide-react';
import {
  applyBackup,
  BackupRestoreError,
  backupFileName,
  createBackup,
  decodeTransferCode,
  describeBackup,
  encodeTransferCode,
  parseBackup,
} from '../backup.js';
import { getStoredLang } from '../i18n.js';

/**
 * Backup do progresso do PokéAtlas (exportar/importar arquivo ou código de
 * transferência). Vive na personalização do Meu Treinador, junto da
 * importação do save.
 */
export default function BackupPanel({ flash }) {
  const fileInput = useRef(null);
  // TEXTAREA é tag pulada pelo observador de idioma (nem o placeholder é
  // traduzido): o texto da dica é escolhido aqui conforme o idioma.
  const [lang] = useState(() => getStoredLang());
  const [pending, setPending] = useState(null);
  const [error, setError] = useState('');
  const [code, setCode] = useState('');
  const [showCode, setShowCode] = useState(false);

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
    setError('');
    try {
      applyBackup(pending);
    } catch (cause) {
      const recovered = cause instanceof BackupRestoreError && cause.recovered;
      setError(
        recovered
          ? 'Não foi possível restaurar o backup. O progresso anterior foi preservado.'
          : 'Não foi possível restaurar o backup. Confira o progresso salvo antes de tentar de novo.',
      );
      return;
    }
    flash('Progresso restaurado! Recarregando…');
    setTimeout(() => window.location.reload(), 400);
  }

  const summary = pending && describeBackup(pending);

  return (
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
              placeholder={
                lang === 'en'
                  ? 'Paste a code starting with PKA1 here.'
                  : 'Cole aqui um código que começa com PKA1.'
              }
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
            <strong>Restaurar este backup?</strong> Ele substitui o progresso atual deste navegador.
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
  );
}
