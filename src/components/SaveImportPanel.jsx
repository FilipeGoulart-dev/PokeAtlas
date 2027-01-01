import { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileJson,
  Info,
  Lock,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  SAVE_PATHS,
  describeResumo,
  detectSavePlatform,
  extractSaveSummary,
  isSaveFileName,
  parseResumoExport,
  resumoFileName,
  validateGameSave,
} from '../saveImport.js';
import PokemonSprite from './PokemonSprite.jsx';
import './SaveImportPanel.css';

const dateFormat = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium', timeStyle: 'short' });

function downloadResumo(resumo, flash) {
  const blob = new Blob([JSON.stringify(resumo, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = resumoFileName();
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  flash?.('Resumo exportado. Ele não contém o save — só o resumo do PokéAtlas.');
}

/**
 * Importação do save do PUE: lido só no navegador, validado como o jogo,
 * com prévia antes de preencher o Diário. Também exporta/importa o resumo
 * (backup entre aparelhos) — nunca escreve nem devolve um save modificado.
 */
export default function SaveImportPanel({ resumo, onImport, flash }) {
  const saveInput = useRef(null);
  const resumoInput = useRef(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(null);
  const [dragging, setDragging] = useState(false);
  const platform = detectSavePlatform();
  const view = describeResumo(pending ?? resumo);

  async function readSave(file) {
    setError('');
    setPending(null);
    if (!file) return;
    if (!isSaveFileName(file.name)) {
      setError(
        'Isso não parece um save do PUE: escolha um arquivo save.json, save1.json ou save2.json.',
      );
      return;
    }
    try {
      const text = await file.text();
      setPending(extractSaveSummary(validateGameSave(text)));
    } catch (e) {
      setError(e.message || 'Não foi possível ler o arquivo.');
    } finally {
      if (saveInput.current) saveInput.current.value = '';
    }
  }

  async function readResumo(file) {
    setError('');
    setPending(null);
    if (!file) return;
    try {
      setPending(parseResumoExport(await file.text()));
    } catch (e) {
      setError(e.message || 'Não foi possível ler o resumo.');
    } finally {
      if (resumoInput.current) resumoInput.current.value = '';
    }
  }

  function confirmImport() {
    if (!pending) return;
    onImport?.(pending);
    setPending(null);
  }

  return (
    <section className="save-import" aria-labelledby="save-import-title">
      <div className="save-import-head">
        <h3 id="save-import-title">
          <ShieldCheck size={18} aria-hidden="true" />{' '}
          {pending ? 'Prévia da importação' : resumo ? 'Save importado' : 'Importar save do jogo'}
        </h3>
        {resumo && !pending && (
          <span className="save-import-version">PUE {resumo.pue_version ?? '—'}</span>
        )}
      </div>

      <p className="save-import-privacy">
        <Lock size={13} aria-hidden="true" />O save é lido <strong>só neste navegador</strong> —
        nenhum byte vai para servidor, analytics ou log. Ele revela nome no jogo, equipe, IVs/EVs e
        hábitos de jogo, mas não contém credenciais, tokens ou conta.
      </p>

      <p className="save-import-privacy">
        <Info size={13} aria-hidden="true" />
        {
          'Só funciona com o save do modo offline: quem joga no Modo Online, novidade da 1.4.0, guarda os saves no servidor do jogo e não tem um arquivo save.json no computador para enviar.'
        }
      </p>

      {!pending && (
        <div
          className={`save-import-drop${dragging ? ' dragging' : ''}`}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            readSave(event.dataTransfer?.files?.[0]);
          }}
        >
          <MapPin size={16} aria-hidden="true" />
          <p className="save-import-path">
            <strong>Onde fica o save:</strong> <code>{SAVE_PATHS[platform]}</code>
          </p>
          <p className="subtle">
            Os três espaços do jogo são aceitos: <code>save.json</code>, <code>save1.json</code> e{' '}
            <code>save2.json</code>. Arraste e solte aqui ou escolha o arquivo.
          </p>
          <div className="save-import-actions">
            <button
              type="button"
              className="primary-button"
              onClick={() => saveInput.current?.click()}
            >
              <Upload size={15} aria-hidden="true" /> Escolher arquivo do jogo
            </button>
            <button
              type="button"
              className="secondary-button"
              onClick={() => resumoInput.current?.click()}
            >
              <FileJson size={15} aria-hidden="true" /> Tenho um resumo exportado
            </button>
          </div>
        </div>
      )}

      <input
        ref={saveInput}
        type="file"
        accept=".json,application/json"
        hidden
        aria-label="Arquivo save do jogo PUE"
        onChange={(event) => readSave(event.target.files?.[0])}
      />
      <input
        ref={resumoInput}
        type="file"
        accept=".json,application/json"
        hidden
        aria-label="Arquivo de resumo do PokéAtlas"
        onChange={(event) => readResumo(event.target.files?.[0])}
      />

      {error && (
        <p className="save-import-error" role="alert">
          <AlertTriangle size={15} aria-hidden="true" /> {error}
        </p>
      )}

      {pending && view && (
        <div className="save-preview" role="group" aria-label="Prévia da importação">
          <p className="save-preview-intro">
            O que este arquivo preenche no seu PokéAtlas — nada é apagado: capturas e insígnias são
            <strong> somadas</strong> às suas anotações manuais. Equipe e talentos preenchem o
            montador e o planejador automaticamente se você ainda não tiver escolhas manuais neles.
          </p>
          <ul className="save-preview-list">
            <li>
              <strong>Treinador</strong>
              <span>
                {view.treinador.nome}
                {view.treinador.rival ? ` · rival ${view.treinador.rival}` : ''}
                {view.treinador.inicial ? ` · inicial ${view.treinador.inicial}` : ''} ·{' '}
                {view.treinador.localizacao ?? 'local a informar'} · {view.treinador.tempo} de jogo
                · {view.treinador.dinheiro}
              </span>
            </li>
            <li>
              <strong>Insígnias</strong>
              <span>
                {view.insignias.length
                  ? `${view.insignias.length} — ${view.insignias
                      .map((badge) => badge.name + (badge.city ? ` (${badge.city})` : ''))
                      .join(', ')}`
                  : 'nenhuma'}
              </span>
            </li>
            <li>
              <strong>Pokédex</strong>
              <span>
                {view.dex.capturados} capturados · {view.dex.vistos} vistos
                {view.dex.faltandoNaWiki.length
                  ? ` · ${view.dex.faltandoNaWiki.length} fora da base do PokéAtlas (${view.dex.faltandoNaWiki.join(', ')})`
                  : ''}
              </span>
            </li>
            <li>
              <strong>Pedidos</strong>
              <span>
                {view.pedidos.concluidos} de {view.pedidos.total} concluídos (base do PokéAtlas) ·{' '}
                {view.lugares} lugares e {view.segredos} segredos descobertos
              </span>
            </li>
            <li>
              <strong>Equipe</strong>
              <span>
                {view.equipe.length
                  ? view.equipe
                      .map((mon) => `${mon.species} ${mon.level ?? 'nível a informar'}`)
                      .join(' · ')
                  : 'vazia'}
              </span>
            </li>
            <li>
              <strong>Extras</strong>
              <span>
                {view.caixa} na caixa · {view.mochila} itens na mochila · {view.talentos} pontos de
                talento · {view.creche ? 'creche ocupada' : 'creche vazia'}
                {view.talentosDesconhecidos.length
                  ? ` · talentos fora da base: ${view.talentosDesconhecidos.join(', ')} (pontos a informar)`
                  : ''}
                {view.talentosResets !== null
                  ? ` · ${view.talentosResets} redistribuições de talento`
                  : ''}
              </span>
            </li>
          </ul>
          <div className="save-import-actions">
            <button type="button" className="primary-button" onClick={confirmImport}>
              <CheckCircle2 size={15} aria-hidden="true" /> Importar e preencher o Diário
            </button>
            <button type="button" className="text-button" onClick={() => setPending(null)}>
              Cancelar
            </button>
          </div>
        </div>
      )}

      {!pending && resumo && view && (
        <div className="save-resumo">
          <p className="save-resumo-meta">
            <CheckCircle2 size={14} aria-hidden="true" />
            {view.importadoEm
              ? `Importado em ${dateFormat.format(new Date(view.importadoEm))}`
              : 'Importado'}
            {view.saveGravadoEm
              ? ` · save gravado em ${dateFormat.format(new Date(view.saveGravadoEm))}`
              : ''}
            {view.gameVersion ? ` · jogo ${view.gameVersion}` : ''}
          </p>
          <div className="save-resumo-grid">
            <div>
              <strong>{view.treinador.nome}</strong>
              <span>
                treinador{view.treinador.rival ? ` · rival ${view.treinador.rival}` : ''}
                {view.treinador.inicial ? ` · inicial ${view.treinador.inicial}` : ''}
              </span>
            </div>
            <div>
              <strong>{view.treinador.localizacao ?? '—'}</strong>
              <span>local atual · {view.treinador.tempo} de jogo</span>
            </div>
            <div>
              <strong>
                {view.dex.capturados}
                <small> / {view.dex.totalWiki}</small>
              </strong>
              <span>capturados · {view.dex.vistos} vistos</span>
            </div>
            <div>
              <strong>{view.insignias.length}</strong>
              <span>
                insígnias
                {view.insignias.length ? ` · ${view.insignias.map((b) => b.name).join(', ')}` : ''}
              </span>
            </div>
            <div>
              <strong>
                {view.pedidos.concluidos}
                <small> / {view.pedidos.total}</small>
              </strong>
              <span>
                pedidos · {view.lugares} lugares · {view.segredos} segredos
              </span>
            </div>
            <div>
              <strong>{view.treinador.dinheiro}</strong>
              <span>
                {view.talentos} pts de talento · {view.mochila} itens
              </span>
            </div>
          </div>
          {view.equipe.length > 0 && (
            <div className="save-resumo-team">
              <h4>Equipe do save</h4>
              <ul>
                {view.equipe.map((mon, index) => (
                  <li key={`${mon.species}-${index}`}>
                    {mon.id !== null ? (
                      <PokemonSprite
                        id={mon.id}
                        shiny={mon.shiny}
                        female={mon.gender === 'female'}
                      />
                    ) : (
                      <span className="save-resumo-team-empty" aria-hidden="true" />
                    )}
                    <span>
                      <strong translate="no">{mon.nickname || mon.species}</strong>
                      <small>
                        nv {mon.level ?? 'a informar'}
                        {mon.shiny ? ' · shiny' : ''}
                        {mon.nature ? ` · ${mon.nature}` : ''}
                      </small>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="save-import-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={() => saveInput.current?.click()}
            >
              <RefreshCw size={15} aria-hidden="true" /> Atualizar save
            </button>
            <button
              type="button"
              className="secondary-button"
              onClick={() => downloadResumo(resumo, flash)}
            >
              <Download size={15} aria-hidden="true" /> Exportar resumo
            </button>
            <button
              type="button"
              className="secondary-button"
              onClick={() => resumoInput.current?.click()}
            >
              <Upload size={15} aria-hidden="true" /> Importar resumo
            </button>
          </div>
          <p className="save-resumo-fineprint">
            <Sparkles size={12} aria-hidden="true" /> O resumo fica só neste navegador e entra no
            Backup do progresso (logo abaixo). Reimportar substitui o resumo e preserva suas
            anotações manuais do Diário, equipe e talentos.
          </p>
        </div>
      )}
    </section>
  );
}
