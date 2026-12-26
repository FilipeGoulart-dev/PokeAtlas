import { useMemo } from 'react';
import { Award, Download, Lock } from 'lucide-react';
import {
  collectionStats,
  journeyProgress,
  saveSeals,
  saveSealsSummary,
} from '../trainerEnrichment.js';
import { typeNames } from '../lib.js';
import './SaveEnrichment.css';

// Meu Treinador enriquecido: progresso da jornada, selos locais do save e
// estatísticas da coleção, tudo calculado por src/trainerEnrichment.js só
// do resumo do save importado — 100% local, nada sai do navegador. Sem
// save, não renderiza nada (nenhum número inventado). IVs/EVs e
// vontade/aversão não aparecem aqui: o módulo nem os lê.

const pctText = (value) =>
  `${Number(value).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`;

function Bar({ label, value, total, detail, percent }) {
  const shown = percent ?? (total > 0 ? (value / total) * 100 : 0);
  return (
    <li>
      <div className="enrichment-bar-head">
        <strong>{label}</strong>
        <span>
          {value}/{total} · {pctText(shown)}
        </span>
      </div>
      <span
        className="progress-track"
        role="progressbar"
        aria-label={label}
        aria-valuenow={Math.round(shown)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <i style={{ width: `${Math.min(100, Math.max(0, shown))}%` }} />
      </span>
      {detail && <small>{detail}</small>}
    </li>
  );
}

export default function SaveEnrichment({ saveResumo, onOpenCard }) {
  const data = useMemo(() => {
    if (!saveResumo) return null;
    return {
      progress: journeyProgress(saveResumo),
      seals: saveSeals(saveResumo),
      sealsSummary: saveSealsSummary(saveResumo),
      collection: collectionStats(saveResumo),
    };
  }, [saveResumo]);
  if (!data) return null;
  const { progress, seals, sealsSummary, collection } = data;
  const milestones = [
    progress.milestones.champion && 'Campeão (Hall da Fama)',
    progress.milestones.mewtwoDone && 'Evento do Mewtwo concluído',
    progress.milestones.sanctuaryVictories != null &&
      progress.milestones.sanctuaryVictories > 0 &&
      `Santuário Lunar: ${progress.milestones.sanctuaryVictories} vitória(s)`,
    progress.milestones.bossBirdEggs > 0 &&
      `Ovos das aves chefes: ${progress.milestones.bossBirdEggs}`,
    progress.milestones.rematches > 0 && `Revanches registradas: ${progress.milestones.rematches}`,
  ].filter(Boolean);

  return (
    <div className="enrichment">
      <section className="enrichment-section" aria-labelledby="enrichment-journey">
        <h2 id="enrichment-journey">Progresso da jornada</h2>
        <ul className="enrichment-bars">
          <Bar
            label="Pokédex — capturados"
            value={progress.dex.caught}
            total={progress.dex.total}
            percent={progress.dex.caughtPct}
          />
          <Bar
            label="Pokédex — vistos"
            value={progress.dex.seen}
            total={progress.dex.total}
            percent={progress.dex.seenPct}
          />
          <Bar label="Insígnias" value={progress.badges.count} total={progress.badges.total} />
          <Bar
            label="Pedidos concluídos"
            value={progress.requests.done}
            total={progress.requests.total}
          />
        </ul>
        {milestones.length > 0 && <p className="enrichment-milestones">{milestones.join(' · ')}</p>}
      </section>

      <section className="enrichment-section" aria-labelledby="enrichment-seals">
        <h2 id="enrichment-seals">
          Selos do save — {sealsSummary.unlocked}/{sealsSummary.total} conquistados
        </h2>
        <ul className="enrichment-seals">
          {seals.map((seal) => (
            <li key={seal.id} className={seal.unlocked ? 'is-unlocked' : ''}>
              <span className="enrichment-seal-icon" aria-hidden="true">
                {seal.unlocked ? <Award size={18} /> : <Lock size={15} />}
              </span>
              <div>
                <strong>{seal.title}</strong>
                <small>
                  {seal.unlocked
                    ? 'Conquistado'
                    : `Faltam ${seal.missing} — você tem ${seal.current} de ${seal.goal}`}
                </small>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="enrichment-section" aria-labelledby="enrichment-collection">
        <h2 id="enrichment-collection">Sua coleção</h2>
        <div className="enrichment-stat-cards">
          <article>
            <strong>{collection.total}</strong>
            <span>Pokémon (equipe + caixa)</span>
          </article>
          <article>
            <strong>{collection.distinctSpecies}</strong>
            <span>espécies distintas</span>
          </article>
          <article>
            <strong>{collection.levels.max ?? '—'}</strong>
            <span>
              maior nível
              {collection.levels.highest ? ` (${collection.levels.highest.species})` : ''}
            </span>
          </article>
          <article>
            <strong>{collection.shiny}</strong>
            <span>shinies</span>
          </article>
          <article>
            <strong>{collection.alfa}</strong>
            <span>Alfas</span>
          </article>
          <article>
            <strong>{collection.eggs}</strong>
            <span>ovos</span>
          </article>
        </div>
        {collection.byType.length > 0 && (
          <>
            <h3 className="enrichment-subtitle">Coleção por tipo</h3>
            <ul className="enrichment-by-type">
              {collection.byType.map((row) => (
                <li key={row.type}>
                  <span>{typeNames[row.type] ?? row.type}</span>
                  <strong>{row.count}</strong>
                </li>
              ))}
            </ul>
          </>
        )}
        <p className="enrichment-note">
          Tudo calculado no seu navegador a partir do save importado — nada é enviado nem publicado.
        </p>
        {onOpenCard && (
          <button type="button" className="primary-button" onClick={onOpenCard}>
            <Download size={15} aria-hidden="true" /> Baixar/compartilhar a imagem do cartão
          </button>
        )}
      </section>
    </div>
  );
}
