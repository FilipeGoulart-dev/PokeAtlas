import { useMemo, useState } from 'react';
import {
  Compass,
  MapPin,
  Search,
  X,
  AlertTriangle,
  Fish,
  Waves,
  Trees,
  Check,
  ListChecks,
  Sparkles,
} from 'lucide-react';
import PokemonSprite from './PokemonSprite.jsx';
import SaveStatusChip from './SaveStatusChip.jsx';
import {
  PROGRESS,
  questChecklist,
  placesAndSecrets,
  nextStepSuggestion,
  locationTip,
  formatPlaceId,
  normalizeSearchText,
  BEHAVIOR_LABELS,
  FAIXA_LABELS,
} from '../pueProgress.js';
import './SaveProgressPanel.css';
// Linhas/chips compartilhados com a página de água (water-rows etc.):
// importar aqui garante o estilo mesmo sem visitar Pesca antes.
import '../pages/WaterPage.css';

const formatPct = (value) =>
  value == null
    ? 'a informar'
    : `${Number(value).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`;

function NoSave({ navigate }) {
  return (
    <div className="save-progress-empty">
      <p>
        Esta tela cruza o resumo do seu save com os dados do jogo. Importe o save em{' '}
        <strong>Personalizar treinador</strong> (100% local, nada sai do navegador) e volte aqui.
      </p>
      {navigate && (
        <button className="secondary-button" onClick={() => navigate('trainer/personalizar')}>
          Ir para Personalizar treinador
        </button>
      )}
    </div>
  );
}

export function WhatsMissing({ saveResumo = null, navigate }) {
  const [search, setSearch] = useState('');
  const [tipo, setTipo] = useState('all');
  const [showDone, setShowDone] = useState(false);
  const checklist = useMemo(() => questChecklist(saveResumo), [saveResumo]);
  const places = useMemo(() => placesAndSecrets(saveResumo), [saveResumo]);
  const suggestion = useMemo(() => nextStepSuggestion(saveResumo), [saveResumo]);
  const tipos = useMemo(() => [...new Set(PROGRESS.pedidos.map((p) => p.tipo))].sort(), []);
  const q = normalizeSearchText(search);
  const visible = (showDone ? checklist.todos : checklist.pendentes).filter(
    (p) =>
      (tipo === 'all' || p.tipo === tipo) &&
      (!q || [p.titulo, p.local, p.resumo].some((field) => normalizeSearchText(field).includes(q))),
  );
  if (!saveResumo) return <NoSave navigate={navigate} />;
  return (
    <div className="save-progress">
      <section className="save-progress-card" aria-labelledby="next-step-title">
        <h3 id="next-step-title">
          <Compass size={17} /> Próxima etapa{' '}
          <small>(sugestão derivada do save, não é fato do jogo)</small>
        </h3>
        <p>
          Você salvou em <strong>{suggestion.localizacao ?? 'a informar'}</strong>, com{' '}
          {suggestion.insignias}/{suggestion.totalInsignias} insígnias.
          {suggestion.proximaInsignia ? (
            <>
              {' '}
              Pela ordem de insígnias do PUE, a próxima é a{' '}
              <strong>{suggestion.proximaInsignia.nome_pt}</strong> (
              {suggestion.proximaInsignia.lider}, {suggestion.proximaInsignia.cidade}) — sugestão a
              partir de localização + insígnias; confira no Guia da jornada.
            </>
          ) : (
            ' Todas as insígnias do dataset já estão no save.'
          )}
        </p>
      </section>

      <section aria-labelledby="quests-title">
        <h3 id="quests-title" className="save-progress-title">
          <ListChecks size={19} aria-hidden="true" /> Pedidos dos moradores — {checklist.concluidos}
          /{checklist.total} concluídos
        </h3>
        <span
          className="quest-progress"
          role="progressbar"
          aria-label="Pedidos concluídos"
          aria-valuenow={checklist.concluidos}
          aria-valuemin={0}
          aria-valuemax={checklist.total}
        >
          <i
            style={{
              width: `${checklist.total ? (checklist.concluidos / checklist.total) * 100 : 0}%`,
            }}
          />
        </span>
        <p className="save-progress-note">
          Os {checklist.total} pedidos com dados reais do PUE {PROGRESS._meta.versao_jogo} (título,
          local, tipo, requisito, recompensa e resumo). Requisito ausente nos dados aparece como “a
          informar”.
          {checklist.desconhecidos.length > 0 &&
            ` O save marca ${checklist.desconhecidos.length} pedido(s) concluído(s) fora deste dataset (${checklist.desconhecidos.join(', ')}): título a informar.`}
        </p>
        <div className="water-toolbar">
          <label className="search-box">
            <Search size={18} />
            <input
              aria-label="Buscar pedido"
              placeholder="Buscar por título, local ou resumo…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button aria-label="Limpar busca" onClick={() => setSearch('')}>
                <X size={14} />
              </button>
            )}
          </label>
          <label>
            Tipo
            <select
              aria-label="Filtrar pedidos por tipo"
              value={tipo}
              onChange={(e) => setTipo(e.target.value)}
            >
              <option value="all">Todos os tipos</option>
              {tipos.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>
          <label className="water-check">
            <input
              type="checkbox"
              checked={showDone}
              onChange={(e) => setShowDone(e.target.checked)}
            />
            Mostrar concluídos
          </label>
        </div>
        <ul className="quest-rows">
          {visible.map((p) => (
            <li key={p.id} className={p.concluido ? 'is-done' : ''}>
              <span
                className="quest-check"
                role="img"
                aria-label={p.concluido ? 'Pedido concluído' : 'Pedido pendente'}
              >
                {p.concluido && <Check size={15} aria-hidden="true" />}
              </span>
              <div>
                <strong>{p.titulo}</strong>
                <em className="water-badge">{p.tipo}</em>
                {p.concluido && <em className="water-badge">concluído</em>}
                <small>
                  {p.local} · requisito: {p.requisito ?? 'a informar'} · recompensa:{' '}
                  {p.recompensa ?? 'a informar'}
                </small>
                <p>{p.resumo}</p>
              </div>
            </li>
          ))}
        </ul>
        {!visible.length && <p className="water-empty">Nenhum pedido com esses filtros.</p>}
      </section>

      <section className="save-progress-grid">
        <article className="save-progress-card">
          <h3>
            <MapPin size={17} /> Lugares descobertos — {places.lugares.descobertos.length}/
            {places.lugares.total}
          </h3>
          <p className="save-progress-note">
            Total recalculado da regra de elegibilidade das zonas do jogo (PUE{' '}
            {PROGRESS._meta.lugares_versao_jogo}): 37 das {PROGRESS._meta.lugares_zonas_world} zonas
            do world.json — fora da lista ficam
            Indigo Plateau, Pallet Woods, Safari Zone, Viridian Forest, Old Woods e Safari Vale.
            Pode mudar entre versões.
          </p>
          <p>
            <strong>Descobertos:</strong>
          </p>
          {places.lugares.descobertos.length ? (
            <ul className="place-chips">
              {places.lugares.descobertos.map((place) => (
                <li key={place} className="is-found">
                  <Check size={12} aria-hidden="true" /> {formatPlaceId(place)}
                </li>
              ))}
              {places.lugares.foraDaLista.map((place) => (
                <li key={place} title="Fora da lista derivada do dataset">
                  {place} · fora da lista derivada
                </li>
              ))}
            </ul>
          ) : (
            <p>nenhum no resumo</p>
          )}
          <p>
            <strong>Ainda faltam:</strong>
          </p>
          <ul className="place-chips">
            {places.lugares.faltantes.map((place) => (
              <li key={place}>{formatPlaceId(place)}</li>
            ))}
          </ul>
        </article>
        <article className="save-progress-card">
          <h3>
            <Sparkles size={17} aria-hidden="true" /> Segredos descobertos —{' '}
            {places.segredos.descobertos.length}/{places.segredos.total}
          </h3>
          <p className="save-progress-note">
            Total derivado da soma das clareiras secretas dos mapas de zona (PUE{' '}
            {PROGRESS._meta.versao_jogo}); sem campo de segredos derivável nos dados da 1.0.11, segue
            rotulado pela base antiga.
          </p>
          <p>
            <strong>Descobertos:</strong>
          </p>
          {places.segredos.descobertos.length ? (
            <ul className="place-chips">
              {places.segredos.descobertos.map((secret) => (
                <li key={secret} className="is-found">
                  <Sparkles size={12} aria-hidden="true" /> {secret}
                </li>
              ))}
            </ul>
          ) : (
            <p>nenhum no resumo</p>
          )}
          <p>
            <strong>Ainda faltam:</strong> a informar — o dataset traz só o total derivado, não a
            lista dos segredos não descobertos.
          </p>
        </article>
      </section>
    </div>
  );
}

function TipRows({ rows, describe, onPokemon, hideCaught }) {
  const visible = hideCaught ? rows.filter((r) => r.status !== 'capturado') : rows;
  if (!visible.length)
    return (
      <p className="water-empty">
        Nada por aqui{hideCaught ? ' além do que você já capturou' : ''}.
      </p>
    );
  return (
    <ul className="water-rows">
      {visible.map((r, i) => (
        <li key={`${r.especie}-${i}`}>
          <button
            className="water-row-main"
            onClick={() => r.dex_id && onPokemon(r.dex_id)}
            aria-label={`Ver detalhes de ${r.especie}`}
          >
            {r.dex_id ? <PokemonSprite id={r.dex_id} loading="lazy" /> : null}
            <span>
              <strong>{r.especie}</strong>
              <small>{describe(r)}</small>
            </span>
          </button>
          <span className="water-chance">
            <strong>
              {formatPct(r.chance_na_faixa_pct ?? r.chance_tabela_pct ?? r.chance_na_tabela_pct)}
            </strong>
            <small>{r.chance_na_faixa_pct != null ? 'dentro da faixa' : 'na tabela'}</small>
          </span>
          <SaveStatusChip status={r.status} />
        </li>
      ))}
    </ul>
  );
}

export function LocationTip({ saveResumo = null, navigate, onPokemon }) {
  const [hideCaught, setHideCaught] = useState(true);
  const tip = useMemo(() => locationTip(saveResumo), [saveResumo]);
  if (!saveResumo) return <NoSave navigate={navigate} />;
  if (!tip)
    return (
      <p className="water-empty">
        O resumo importado não traz a localização do save (campo a informar). Reimporte o save em
        Personalizar treinador para atualizar.
      </p>
    );
  const nothing =
    !tip.pesca.length && !tip.pescaAdiante.length && !tip.nadadores.length && !tip.terra.length;
  return (
    <div className="save-progress tip-compact">
      <p className="save-progress-note">
        <MapPin size={15} /> Você salvou em <strong>{tip.localizacao}</strong>. Abaixo, o que os
        datasets registram para esse local, cruzado com o que você já capturou/vio. Chance é sempre
        peso dentro da tabela/faixa, não probabilidade por minuto.
      </p>
      <p className="water-warning" role="note">
        <AlertTriangle size={15} /> Cobertura parcial: encontros de terra só existem no dataset para{' '}
        {tip.coberturaTerra.areas.join(', ')} ({tip.coberturaTerra.registros.length} registros, PUE{' '}
        {PROGRESS._meta.versao_jogo}). Pesca e nadadores revalidados no PUE 1.4.0c por hashes idênticos. Sem casamento
        de local, a dica diz isso em vez de inventar proximidade.
      </p>
      <label className="water-check">
        <input
          type="checkbox"
          checked={hideCaught}
          onChange={(e) => setHideCaught(e.target.checked)}
        />
        Esconder já capturados
      </label>
      {nothing && (
        <p className="water-empty">
          Nenhuma zona de pesca, tabela de nadadores ou tabela de terra registrada para{' '}
          {tip.localizacao} nos datasets atuais. Veja a página Pesca e nadadores para procurar por
          Pokémon ou zona.
        </p>
      )}
      {tip.terra.length > 0 && (
        <section aria-labelledby="tip-land">
          <h3 id="tip-land" className="save-progress-title">
            <Trees size={17} /> Encontros de terra em {tip.localizacao}
          </h3>
          <TipRows
            rows={tip.terra}
            hideCaught={hideCaught}
            onPokemon={onPokemon}
            describe={(r) =>
              `${r.area} · nível ${r.nivel_min}–${r.nivel_max} · ${
                r.horario === 'day'
                  ? 'só de dia'
                  : r.horario === 'night'
                    ? 'só de noite'
                    : 'qualquer horário'
              }`
            }
          />
        </section>
      )}
      {tip.nadadores.length > 0 && (
        <section aria-labelledby="tip-swim">
          <h3 id="tip-swim" className="save-progress-title">
            <Waves size={17} /> Nadadores em {tip.localizacao} <small>(dados PUE 1.0.11)</small>
          </h3>
          <TipRows
            rows={tip.nadadores}
            hideCaught={hideCaught}
            onPokemon={onPokemon}
            describe={(r) =>
              `${r.local} · ${r.tipo_agua ?? 'água a informar'} · nível ${r.nivel_min}–${r.nivel_max} · ${
                BEHAVIOR_LABELS[r.comportamento] ?? r.comportamento
              }${r.exclusivo_da_agua ? ' · só na água' : ''}`
            }
          />
        </section>
      )}
      {tip.pesca.length > 0 && (
        <section aria-labelledby="tip-fishing">
          <h3 id="tip-fishing" className="save-progress-title">
            <Fish size={17} /> Pesca em {tip.localizacao} <small>(dados PUE 1.0.11)</small>
          </h3>
          <TipRows
            rows={tip.pesca}
            hideCaught={hideCaught}
            onPokemon={onPokemon}
            describe={(r) =>
              `${r.zona} · faixa ${FAIXA_LABELS[r.faixa]} · ${r.vara_minima} ou melhor · nível ${r.nivel_min}–${r.nivel_max}${r.exclusivo_da_pesca ? ' · só pescando' : ''}`
            }
          />
        </section>
      )}
      {tip.pescaAdiante.length > 0 && (
        <section aria-labelledby="tip-fishing-ahead">
          <h3 id="tip-fishing-ahead" className="save-progress-title">
            <Fish size={17} /> Pesca logo adiante — Rota 4 / Cerulean{' '}
            <small>(sugestão: não há zona de pesca registrada na Rota 3)</small>
          </h3>
          <TipRows
            rows={tip.pescaAdiante}
            hideCaught={hideCaught}
            onPokemon={onPokemon}
            describe={(r) =>
              `${r.zona} · faixa ${FAIXA_LABELS[r.faixa]} · ${r.vara_minima} ou melhor · nível ${r.nivel_min}–${r.nivel_max}${r.exclusivo_da_pesca ? ' · só pescando' : ''}`
            }
          />
        </section>
      )}
    </div>
  );
}
