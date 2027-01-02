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
import { getStoredLang } from '../i18n.js';
import './WaterPage.css';

const PAGE_SIZE = 60;
const formatPct = (value) =>
  value == null
    ? 'a informar'
    : `${Number(value).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`;

function FishingGuide({ vara, onVara }) {
  const en = getStoredLang() === 'en';
  const counts = FISHING._meta.contagens;
  return (
    <div className="water-guide">
      <div className="water-rods" role="group" aria-label="Filtrar pela vara que você tem">
        {FISHING.varas.map((rod) => (
          <article key={rod.id} className={vara === rod.nome ? 'is-selected' : ''}>
            <h3>
              {rod.nome} {!en && <small>· {rod.nome_pt}</small>}
            </h3>
            <p>
              <strong>Alcança:</strong> {rod.alcanca}
            </p>
            <p>
              <strong>Onde conseguir:</strong> {rod.onde}
            </p>
            <p>
              <strong>Requisito:</strong> {en && rod.id === 'pue_vara_boa' ? 'Win the minigame with 3 Pokémon (treasures do not count; catching them is not required) and have the Old Rod' : rod.requisito}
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
        <Info size={15} /> {en
          ? 'Fish from the shore facing water or while surfing, not while flying. The game automatically uses your best rod; the filter above is informational. Hold and release to cast: Old Rod reaches shallow water, Good Rod reaches medium depth, Super Rod reaches deep water. If a band has no entries, the game tries a shallower band. Hook when the bobber sinks (a tremble is fake), then win the tug-of-war.'
          : 'Pesque da margem, de frente para a água, ou surfando, mas não voando. O jogo usa automaticamente a melhor vara em sua posse; o filtro acima é informativo. Segure e solte para lançar: Old Rod alcança o raso, Good Rod até o médio, Super Rod até o fundo. Se a faixa estiver vazia, o jogo tenta uma faixa mais rasa. Fisque quando a boia afundar (a tremida é falsa) e vença o cabo de guerra.'}
      </p>
      <p className="water-mechanics">
        {en
          ? 'A perfect grade gives 50% HP and Exhausted in battle, good gives 75% HP, hard-fought gives full HP and Irritated. With a perfect grade, common/uncommon Pokémon may be caught directly if you have a Poké Ball, are fishing manually and accept the offer; it consumes one ball. Assisted fishing is in Options (larger green zone, no jumps). Fishing does not filter encounters by time of day.'
          : 'Nota perfeita: PS 50% e Exausto na batalha; boa: PS 75%; suada: PS cheio e Irritado. Com nota perfeita, Pokémon comum/incomum pode ser capturado diretamente se você tiver uma Poké Ball, estiver pescando manualmente e aceitar a oferta; gasta uma bola. A pesca assistida fica em Opções (zona verde maior, sem saltos). A pesca não filtra encontros por horário.'}
      </p>
      <p className="water-mechanics">
        <strong>{en ? '7% of eligible draws yield treasure' : '7% das fisgadas trazem tesouro'}</strong>{' '}
        {en
          ? '(Pearl, Stardust, Big Pearl, Star Piece, Mystic Water, Nugget). A message bottle is 12% of treasure draws (0.84% overall) only when diving spots exist and no bottle is pending. It marks a dive spot.'
          : 'nos sorteios elegíveis (Pearl, Stardust, Big Pearl, Star Piece, Mystic Water, Nugget). A garrafa com mensagem é 12% dos sorteios de tesouro (0,84% no total), somente se houver manchas de mergulho e nenhuma garrafa pendente. Ela marca um ponto de mergulho.'}
      </p>
      <p className="water-mechanics">
        {en
          ? 'Winning the minigame increases the chain, including treasures and bottles; losing a fish, changing zone or ending the session resets it. Every five chain wins, the relative weight of rare, ultra-rare and legendary fish increases by 15%, up to 2× (at chain 35). This does not multiply their final probability by 2. At chain ≥ 20, an unsuccessful shiny roll gets a second local roll. The historical base is 1/4096; the ranking server may decide the first roll.'
          : 'Vencer o minijogo aumenta a corrente, inclusive com tesouros e garrafas; perder um peixe, trocar de zona ou encerrar a sessão zera a corrente. A cada cinco vitórias, o peso relativo de raros, ultra-raros e lendários aumenta 15%, até 2× (corrente 35). Isso não multiplica a probabilidade final por 2. Com corrente ≥ 20, se a primeira rolagem shiny falhar, há uma segunda rolagem local. A base histórica é 1/4096; o servidor do ranking pode decidir a primeira rolagem.'}
      </p>
      <p className="water-note">
        {en
          ? 'Displayed chance is the weight within the depth band (shallow/mid/deep), not probability per minute or per hook. The treasure draw and rare-weight bonus affect the final draw.'
          : 'A chance exibida é o peso dentro da faixa (raso/médio/fundo), não probabilidade por minuto ou por fisgada. O sorteio de tesouro e o bônus de peso dos raros afetam o sorteio final.'}{' '}
        {en
          ? `PUE ${FISHING._meta.versao_jogo}: ${counts.registros} records, ${counts.especies} species, ${counts.zonas} zones, ${counts.exclusivas_da_pesca} fishing exclusives. Zone names are based on the game data; water type is classified from the area name.`
          : `PUE ${FISHING._meta.versao_jogo}: ${counts.registros} registros, ${counts.especies} espécies, ${counts.zonas} zonas, ${counts.exclusivas_da_pesca} exclusivas da pesca. Nomes de zona como nos dados do jogo; tipo de água é classificação derivada do nome da área.`}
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
  const en = getStoredLang() === 'en';
  const counts = SWIMMERS._meta.contagens;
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
        <AlertTriangle size={15} /> {en
          ? `Swimmer data from PUE ${SWIMMERS._meta.versao_jogo} (${counts.registros} records, ${counts.especies} species, ${counts.locais} locations), revalidated Jan 1, 2027. Historically documented behavior: visible swimmers can be challenged from shore; surfing may trigger an encounter from the same table (Magikarp excluded). The displayed chance is weight within the swimmers table, recalculated for the selected time period, not probability per minute. Water type is classified from the area name, not a game field.`
          : `Dados dos nadadores do PUE ${SWIMMERS._meta.versao_jogo} (${counts.registros} registros, ${counts.especies} espécies, ${counts.locais} locais), revalidados em 1 jan 2027. Regra documentada anteriormente: nadadores visíveis podem ser desafiados da margem; surfando, pode haver encontro sorteado da mesma tabela (Magikarp excluído). A chance exibida é peso dentro da tabela de nadadores, recalculado no horário selecionado, não probabilidade por minuto. Tipo de água é classificação derivada do nome da área, não campo do jogo.`}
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
      <div className="eyebrow">ÁGUA DO PUE · PESCA 1.4.0c · NADADORES 1.4.0c</div>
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
