import { useMemo, useState } from 'react';
import { Dices, Fish, Waves, Search, X, AlertTriangle, Info, Plus } from 'lucide-react';
import PokemonSprite from '../components/PokemonSprite.jsx';
import SaveStatusChip from '../components/SaveStatusChip.jsx';
import SectionTabs from '../components/SectionTabs.jsx';
import {
  FISHING,
  SWIMMERS,
  SWIMMER_WATER_TYPES,
  filterFishing,
  filterSwimmers,
  saveStatusSets,
  statusOf,
  BEHAVIOR_LABELS,
  RARITY_LABELS,
  FAIXA_LABELS,
} from '../pueProgress.js';
import { bestSaveRod } from '../saveTools.js';
import './WaterPage.css';

const PAGE_SIZE = 60;
const formatPct = (value) =>
  value == null
    ? 'a informar'
    : `${Number(value).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`;

function FishingGuide({ vara, onVara }) {
  return (
    <div className="water-guide">
      <div className="water-rods" role="group" aria-label="Filtrar pela vara que você tem">
        {FISHING.varas.map((rod) => (
          <article key={rod.id} className={vara === rod.nome ? 'is-selected' : ''}>
            <h3>
              {rod.nome} <small>· {rod.nome_pt}</small>
            </h3>
            <p>
              <strong>Alcança:</strong> {rod.alcanca}
            </p>
            <p>
              <strong>Onde conseguir:</strong> {rod.onde}
            </p>
            <p>
              <strong>Requisito:</strong> {rod.requisito}
            </p>
            <button
              type="button"
              className="rod-pick"
              aria-pressed={vara === rod.nome}
              onClick={() => onVara(vara === rod.nome ? 'all' : rod.nome)}
            >
              {vara === rod.nome ? 'Mostrando até esta vara ✓' : 'Tenho esta vara'}
            </button>
          </article>
        ))}
      </div>
      <p className="water-mechanics">
        <Info size={15} /> Como funciona: de frente para a água, segure e solte para lançar — mais
        força, água mais funda (a vara limita o alcance: raso com Old Rod, médio com Good Rod ou
        melhor, fundo só com Super Rod). Espere a sombra, fisgue quando a boia afundar (a tremida é
        falsa) e vença o cabo de guerra. A nota decide como o Pokémon entra na luta: perfeita = PS
        50% e Exausto (comum/incomum pode ir direto para a Poké Ball), boa = PS 75%, suada = PS
        cheio e Irritado. <strong>7% das fisgadas trazem tesouro</strong> (Pearl, Stardust, Big
        Pearl, Star Piece, Mystic Water, Nugget) e raramente uma garrafa com mensagem que marca um
        mergulho. Pescas seguidas na mesma zona (corrente) aumentam o peso dos raros até 2× e, com
        corrente ≥ 20, dão uma segunda rolagem de shiny (regra base 1/4096). Há pesca assistida em
        Opções e não há diferença de dia/noite na pesca.
      </p>
      <p className="water-note">
        A chance exibida é o <strong>peso dentro da faixa</strong> (raso/médio/fundo) daquela zona —
        não é chance por minuto nem por fisgada: 7% viram tesouro e a corrente bonifica os raros.
        Dados do PUE {FISHING._meta.versao_jogo}: {FISHING._meta.contagens.registros} registros,{' '}
        {FISHING._meta.contagens.especies} espécies, {FISHING._meta.contagens.zonas} zonas,{' '}
        {FISHING._meta.contagens.exclusivas_da_pesca} exclusivas da pesca. Nomes de zona como nos
        dados do jogo; tipo de água é classificação derivada do nome da área.
      </p>
    </div>
  );
}

function FishingTab({ sets, onPokemon, saveResumo }) {
  const [search, setSearch] = useState('');
  const [faixa, setFaixa] = useState('all');
  const [manualVara, setManualVara] = useState(null);
  const saveRod = bestSaveRod(saveResumo);
  const vara = manualVara ?? saveRod ?? 'all';
  const [onlyExclusive, setOnlyExclusive] = useState(false);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const rows = useMemo(
    () => filterFishing({ search, faixa, vara, onlyExclusive }),
    [search, faixa, vara, onlyExclusive],
  );
  return (
    <>
      <FishingGuide vara={vara} onVara={setManualVara} />
      {saveRod && manualVara === null && (
        <p className="water-note">
          Vara do save: <strong>{saveRod}</strong>. Você pode mudar o filtro sem alterar o save.
        </p>
      )}
      <div className="depth-picker" role="group" aria-label="Escolher faixa de profundidade">
        {[
          ['all', 'Todas', 'qualquer profundidade'],
          ['raso', 'Raso', 'Old Rod já alcança'],
          ['medio', 'Médio', 'Good Rod ou melhor'],
          ['fundo', 'Fundo', 'só Super Rod'],
        ].map(([id, label, hint]) => (
          <button
            key={id}
            type="button"
            className={`depth-card depth-${id}${faixa === id ? ' is-selected' : ''}`}
            aria-pressed={faixa === id}
            onClick={() => {
              setFaixa(id);
              setLimit(PAGE_SIZE);
            }}
          >
            <strong>{label}</strong>
            <small>{hint}</small>
            <span className="depth-waves" aria-hidden="true" />
          </button>
        ))}
      </div>
      <div className="water-toolbar">
        <label className="search-box">
          <Search size={18} />
          <input
            aria-label="Buscar Pokémon ou zona de pesca"
            placeholder="Buscar por Pokémon ou zona…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setLimit(PAGE_SIZE);
            }}
          />
          {search && (
            <button aria-label="Limpar busca" onClick={() => setSearch('')}>
              <X size={14} />
            </button>
          )}
        </label>
        <label>
          Faixa
          <select
            aria-label="Filtrar por faixa"
            value={faixa}
            onChange={(e) => setFaixa(e.target.value)}
          >
            <option value="all">Todas as faixas</option>
            <option value="raso">Raso</option>
            <option value="medio">Médio</option>
            <option value="fundo">Fundo</option>
          </select>
        </label>
        <label>
          Minha melhor vara
          <select
            aria-label="Filtrar pela vara que tenho"
            value={vara}
            onChange={(e) => setManualVara(e.target.value)}
          >
            <option value="all">Qualquer vara</option>
            <option value="Old Rod">Só Old Rod (raso)</option>
            <option value="Good Rod">Até Good Rod (raso + médio)</option>
            <option value="Super Rod">Até Super Rod (tudo)</option>
          </select>
        </label>
        <label className="water-check">
          <input
            type="checkbox"
            checked={onlyExclusive}
            onChange={(e) => setOnlyExclusive(e.target.checked)}
          />
          Só exclusivas da pesca ({FISHING.exclusivas_da_pesca.length})
        </label>
      </div>
      <p className="water-count" role="status">
        {rows.length} registros de pesca
        {sets
          ? ' · status vindo do seu save importado'
          : ' · importe o save em Personalizar treinador para ver capturado/visto'}
      </p>
      <ul className="water-rows">
        {rows.slice(0, limit).map((r, i) => (
          <li key={`${r.zona_id}-${r.faixa}-${r.especie}-${i}`}>
            <button
              className="water-row-main"
              onClick={() => onPokemon(r.dex_id)}
              aria-label={`Ver detalhes de ${r.especie}`}
            >
              <PokemonSprite id={r.dex_id} loading="lazy" />
              <span>
                <strong>{r.especie}</strong>
                {r.exclusivo_da_pesca && (
                  <em className="water-badge">
                    <Fish size={11} /> só pescando
                  </em>
                )}
                <small>
                  {r.zona} · faixa {FAIXA_LABELS[r.faixa]} · {r.vara_minima} ou melhor · nível{' '}
                  {r.nivel_min}–{r.nivel_max} · {RARITY_LABELS[r.raridade] ?? r.raridade} ·{' '}
                  {BEHAVIOR_LABELS[r.comportamento] ?? r.comportamento}
                </small>
              </span>
            </button>
            <span className="water-chance">
              <strong>{formatPct(r.chance_na_faixa_pct)}</strong>
              <span className="chance-bar" aria-hidden="true">
                <i style={{ width: `${Math.min(100, r.chance_na_faixa_pct ?? 0)}%` }} />
              </span>
              <small>dentro da faixa</small>
            </span>
            <SaveStatusChip status={statusOf(sets, r.dex_id)} />
          </li>
        ))}
      </ul>
      {!rows.length && <p className="water-empty">Nenhum registro com esses filtros.</p>}
      {limit < rows.length && (
        <div className="load-more">
          <button className="secondary-button" onClick={() => setLimit((n) => n + PAGE_SIZE)}>
            Mostrar mais <Plus size={16} />
          </button>
          <span>
            {Math.min(limit, rows.length)} de {rows.length} registros à vista
          </span>
        </div>
      )}
    </>
  );
}

function SwimmersTab({ sets, onPokemon }) {
  const [search, setSearch] = useState('');
  const [tipoAgua, setTipoAgua] = useState('all');
  const [horario, setHorario] = useState('all');
  const [onlyExclusive, setOnlyExclusive] = useState(false);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const rows = useMemo(
    () => filterSwimmers({ search, tipoAgua, horario, onlyExclusive }),
    [search, tipoAgua, horario, onlyExclusive],
  );
  return (
    <>
      <p className="water-warning" role="note">
        <AlertTriangle size={15} /> Dados dos nadadores do{' '}
        <strong>PUE {SWIMMERS._meta.versao_jogo}</strong> ({SWIMMERS._meta.contagens.registros}{' '}
        registros, {SWIMMERS._meta.contagens.especies} espécies, {SWIMMERS._meta.contagens.locais}{' '}
        locais), sincronizados em 19 dez 2026. Os nadadores aparecem visíveis na água e são
        desafiados da margem; surfando, há emboscada sorteada da mesma tabela (Magikarp excluído da
        emboscada). A chance é o <strong>peso dentro da tabela de nadadores</strong> do local,
        recalculada só com as linhas do período quando você filtra por horário — não é chance por
        minuto. Tipo de água é classificação derivada do nome da área, não um campo do jogo.
      </p>
      <div className="water-toolbar">
        <label className="search-box">
          <Search size={18} />
          <input
            aria-label="Buscar Pokémon ou local de nadadores"
            placeholder="Buscar por Pokémon ou local…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setLimit(PAGE_SIZE);
            }}
          />
          {search && (
            <button aria-label="Limpar busca" onClick={() => setSearch('')}>
              <X size={14} />
            </button>
          )}
        </label>
        <label>
          Tipo de água
          <select
            aria-label="Filtrar por tipo de água"
            value={tipoAgua}
            onChange={(e) => setTipoAgua(e.target.value)}
          >
            <option value="all">Todos os tipos</option>
            {SWIMMER_WATER_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
        <label>
          Horário
          <select
            aria-label="Filtrar por horário"
            value={horario}
            onChange={(e) => setHorario(e.target.value)}
          >
            <option value="all">Qualquer horário</option>
            <option value="day">Só de dia</option>
            <option value="night">Só de noite</option>
          </select>
        </label>
        <label className="water-check">
          <input
            type="checkbox"
            checked={onlyExclusive}
            onChange={(e) => setOnlyExclusive(e.target.checked)}
          />
          Só exclusivas da água ({SWIMMERS._meta.contagens.exclusivas_da_agua})
        </label>
      </div>
      <p className="water-count" role="status">
        {rows.length} registros de nadadores
        {sets
          ? ' · status vindo do seu save importado'
          : ' · importe o save em Personalizar treinador para ver capturado/visto'}
      </p>
      <ul className="water-rows">
        {rows.slice(0, limit).map((r, i) => (
          <li key={`${r.arquivo}-${r.especie}-${i}`}>
            <button
              className="water-row-main"
              onClick={() => onPokemon(r.dex_id)}
              aria-label={`Ver detalhes de ${r.especie}`}
            >
              <PokemonSprite id={r.dex_id} loading="lazy" />
              <span>
                <strong>{r.especie}</strong>
                {r.exclusivo_da_agua && (
                  <em className="water-badge">
                    <Waves size={11} /> só na água
                  </em>
                )}
                <small>
                  {r.local} · {r.tipo_agua ?? 'água a informar'} · nível {r.nivel_min}–{r.nivel_max}{' '}
                  ·{' '}
                  {r.horario === 'day'
                    ? 'só de dia'
                    : r.horario === 'night'
                      ? 'só de noite'
                      : 'qualquer horário'}{' '}
                  · {BEHAVIOR_LABELS[r.comportamento] ?? r.comportamento}
                </small>
              </span>
            </button>
            <span className="water-chance">
              <strong>{formatPct(r.chance_exibida_pct)}</strong>
              <span className="chance-bar" aria-hidden="true">
                <i style={{ width: `${Math.min(100, r.chance_exibida_pct ?? 0)}%` }} />
              </span>
              <small>
                {horario === 'day'
                  ? 'na tabela, de dia'
                  : horario === 'night'
                    ? 'na tabela, de noite'
                    : 'na tabela'}
              </small>
            </span>
            <SaveStatusChip status={statusOf(sets, r.dex_id)} />
          </li>
        ))}
      </ul>
      {!rows.length && <p className="water-empty">Nenhum registro com esses filtros.</p>}
      {limit < rows.length && (
        <div className="load-more">
          <button className="secondary-button" onClick={() => setLimit((n) => n + PAGE_SIZE)}>
            Mostrar mais <Plus size={16} />
          </button>
          <span>
            {Math.min(limit, rows.length)} de {rows.length} registros à vista
          </span>
        </div>
      )}
    </>
  );
}

export default function WaterPage({ initialTab = 'pesca', saveResumo = null, onPokemon }) {
  const [tab, setTab] = useState(initialTab === 'nadadores' ? 'nadadores' : 'pesca');
  const sets = useMemo(() => saveStatusSets(saveResumo), [saveResumo]);
  return (
    <section className="water-page water-visual">
      <div className="eyebrow">ÁGUA DO PUE · PESCA 1.0.11 · NADADORES 1.0.11</div>
      <h1 className="water-title">Pesca e nadadores</h1>
      <p className="water-intro">
        Onde pescar cada Pokémon (faixa, vara e chance dentro da faixa) e onde encontrar os
        nadadores visíveis. Com o save importado no Diário, cada linha mostra se você já capturou ou
        viu a espécie.
      </p>
      <a className="odds-link-card" href="#roteiro/odds/pesca">
        <Dices size={22} aria-hidden="true" />
        <span>
          <strong>Calculadora de odds da pesca</strong>
          Chance por fisgada com tesouro, corrente e segunda rolagem shiny — fórmulas do PUE 1.0.11.
        </span>
      </a>
      <SectionTabs
        label="Pesca e nadadores"
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'pesca', label: 'Pesca', icon: Fish },
          { id: 'nadadores', label: 'Nadadores', icon: Waves },
        ]}
      >
        {tab === 'pesca' ? (
          <FishingTab sets={sets} onPokemon={onPokemon} saveResumo={saveResumo} />
        ) : (
          <SwimmersTab sets={sets} onPokemon={onPokemon} />
        )}
      </SectionTabs>
    </section>
  );
}
