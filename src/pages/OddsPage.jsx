import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  Crown,
  Fish,
  Info,
  MapPin,
  Moon,
  RotateCcw,
  Sparkles,
  Sun,
  Target,
  Timer,
  Undo2,
  Vibrate,
} from 'lucide-react';
import { useSaved } from '../hooks/useSaved.js';
import { getStoredLang } from '../i18n.js';
import SectionTabs from '../components/SectionTabs.jsx';
import PokemonSprite from '../components/PokemonSprite.jsx';
import { pokemon, pokemonById } from '../pokedex.js';
import { matchesPokemon, normalizeSearch } from '../lib.js';
import { FISHING, FAIXA_LABELS, RARITY_LABELS } from '../pueProgress.js';
import catchRates from '../data/pue-catch-rates.json' with { type: 'json' };
import {
  BALLS,
  BOTTLE_CHANCE,
  PUE_VERSION,
  SECOND_ROLL_CHAIN,
  SHINY_BASE,
  TREASURE_CHANCE,
  attemptsFor,
  bandChances,
  captureChance,
  cumulativeChance,
  fishingCastsFor,
  fishingCumulative,
  fishingPerCast,
  rareWeightMultiplier,
  shinyChancePerEncounter,
} from '../odds.js';
import {
  ALPHA_BEST_SPOTS,
  ALPHA_CHANCE,
  ALPHA_GROUPS_PER_HOUR,
  ALPHA_HORDE_TABLES,
  ALPHA_PATROLS,
  ALPHA_PATROL_ZONES,
  ALPHA_TABLE_SOURCE,
  ALPHA_TAUROS_SAFARI_GROUPS_PER_HOUR,
  alphaCumulative,
  alphaGroupsFor,
  alphaHuntMinutes,
  alphaRoutesForSpecies,
  alphaSpeciesIds,
  alphaTableEntries,
} from '../alpha.js';
import {
  ALPHA_PATROL_KEY,
  ALPHA_TABLE_MAP,
  alphaCaptureChecklist,
  alphaCollection,
  alphaMapHref,
  alphaRouteVisited,
  alphaVisitedKeys,
  formatGameTime,
  gameWindowAt,
  parseGameTimeInput,
  patrolGoalCrossed,
  patrolStats,
  projectGameClock,
  projectManualClock,
  sanitizePatrolState,
} from '../alphaHunt.js';
import './OddsPage.css';

const int = (value) => (value == null ? '—' : Math.round(value).toLocaleString('pt-BR'));

/** Percentual em pt-BR com casas conforme o tamanho (chance minúscula não vira 0%). */
function pct(p) {
  if (p == null || !Number.isFinite(p)) return '—';
  const percent = p * 100;
  const decimals = percent >= 10 ? 1 : percent >= 1 ? 2 : percent >= 0.01 ? 3 : 4;
  return `${percent.toLocaleString('pt-BR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  })}%`;
}

/** "1 em 4.096" a partir de uma chance. */
function oneIn(p) {
  if (!(p > 0)) return '—';
  return `1 em ${int(1 / p)}`;
}

function ResultCard({ label, value, detail, highlight = false }) {
  return (
    <article className={`odds-result${highlight ? ' is-highlight' : ''}`}>
      <span className="odds-result-label">{label}</span>
      <strong className="odds-result-value">{value}</strong>
      {detail && <span className="odds-result-detail">{detail}</span>}
    </article>
  );
}

function Milestones({ rows, unit }) {
  return (
    <table className="odds-table">
      <caption>Quantas {unit} para chegar a cada chance acumulada</caption>
      <thead>
        <tr>
          <th scope="col">Chance acumulada</th>
          <th scope="col">{unit[0].toUpperCase() + unit.slice(1)}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([goal, amount]) => (
          <tr key={goal}>
            <th scope="row">{pct(goal)}</th>
            <td>{amount == null ? 'acima do teto calculado' : int(amount)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const SHINY_SHORTCUTS = [100, 500, 1000, 2839, 4096, 9431];

function ShinyTab() {
  const [attempts, setAttempts] = useState(1000);
  const total = Math.max(0, Math.min(1000000, Math.floor(Number(attempts)) || 0));
  const accumulated = cumulativeChance(SHINY_BASE, total);
  return (
    <div className="odds-panel">
      <p className="odds-explain">
        No PUE {PUE_VERSION}, cada Pokémon selvagem que aparece tem{' '}
        <strong>
          {oneIn(SHINY_BASE)} ({pct(SHINY_BASE)})
        </strong>{' '}
        de ser shiny — é a regra base do jogo, conferida nos arquivos dele. Cada encontro é um
        sorteio novo: a chance não “guarda” os encontros anteriores, mas a chance de{' '}
        <em>pelo menos um</em> shiny soma ao longo da caça.
      </p>
      <div className="odds-controls">
        <label className="odds-field" htmlFor="odds-shiny-attempts">
          <span>Encontros (tentativas)</span>
          <input
            id="odds-shiny-attempts"
            type="number"
            min="0"
            max="1000000"
            step="1"
            inputMode="numeric"
            value={attempts}
            onChange={(event) => setAttempts(event.target.value)}
          />
        </label>
        <div className="odds-chips" role="group" aria-label="Atalhos de tentativas">
          {SHINY_SHORTCUTS.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={total === value}
              onClick={() => setAttempts(value)}
            >
              {int(value)}
            </button>
          ))}
        </div>
      </div>
      <div className="odds-results" aria-live="polite">
        <ResultCard
          highlight
          label={`Chance de pelo menos 1 shiny em ${int(total)} encontros`}
          value={pct(accumulated)}
          detail={
            total === 0
              ? 'Informe quantos encontros você já fez ou pretende fazer.'
              : `Mesmo depois de ${int(total)} encontros sem shiny, o próximo continua ${oneIn(SHINY_BASE)}.`
          }
        />
        <ResultCard
          label="Chance por encontro"
          value={pct(SHINY_BASE)}
          detail={`${oneIn(SHINY_BASE)} — vale para selvagens do mapa, nadadores e peixes.`}
        />
        <ResultCard
          label="Média esperada"
          value={`${int(1 / SHINY_BASE)} encontros`}
          detail="Média de longo prazo: metade das caças termina antes de 2.839 encontros."
        />
      </div>
      <Milestones
        unit="encontros"
        rows={[0.5, 0.9, 0.99].map((goal) => [goal, attemptsFor(SHINY_BASE, goal)])}
      />
      <p className="odds-note">
        <Info size={15} aria-hidden="true" /> Nos arquivos do PUE {PUE_VERSION} não há amuleto, isca
        ou método que aumente a chance shiny dos encontros comuns. A única exceção é a{' '}
        <strong>pesca</strong>: com corrente de {SECOND_ROLL_CHAIN} ou mais, cada peixe ganha uma
        segunda rolagem shiny ({pct(shinyChancePerEncounter(2))} por peixe) — veja na aba Pesca. Com
        o ranking ativo, o servidor pode decidir o shiny por um “bilhete” de encontro; sem bilhete
        (offline ou sem perfil), vale exatamente esta rolagem.
      </p>
    </div>
  );
}

const FAIXAS = ['raso', 'medio', 'fundo'];
const VARA_DA_FAIXA = {
  raso: 'Old Rod (Vara Velha)',
  medio: 'Good Rod (Vara Boa)',
  fundo: 'Super Rod',
};

function FishingTab() {
  const en = getStoredLang() === 'en';
  const feebas = FISHING.registros.find((entry) => entry.especie === 'Feebas');
  const [zoneId, setZoneId] = useState(feebas?.zona_id ?? FISHING.zonas[0].id);
  const [faixa, setFaixa] = useState(feebas?.faixa ?? 'raso');
  const [species, setSpecies] = useState(feebas?.especie ?? '');
  const [chain, setChain] = useState(0);
  const [casts, setCasts] = useState(100);

  const zone = FISHING.zonas.find((entry) => entry.id === zoneId) ?? FISHING.zonas[0];
  const availableFaixas = FAIXAS.filter((id) =>
    FISHING.registros.some((entry) => entry.zona_id === zone.id && entry.faixa === id),
  );
  const activeFaixa = availableFaixas.includes(faixa) ? faixa : availableFaixas[0];
  const entries = useMemo(
    () =>
      FISHING.registros.filter((entry) => entry.zona_id === zone.id && entry.faixa === activeFaixa),
    [zone.id, activeFaixa],
  );
  const activeSpecies = entries.some((entry) => entry.especie === species)
    ? species
    : entries[0]?.especie;
  const corrente = Math.max(0, Math.min(999, Math.floor(Number(chain)) || 0));
  const fisgadas = Math.max(0, Math.min(100000, Math.floor(Number(casts)) || 0));
  const band = bandChances(entries, corrente);
  const target = band.find((entry) => entry.especie === activeSpecies);
  const perCast = fishingPerCast({ entries, species: activeSpecies, chain: corrente });
  const accumulated = fishingCumulative({
    entries,
    species: activeSpecies,
    chain: corrente,
    casts: fisgadas,
  });
  const shinyPerCast = fishingPerCast({ entries, chain: corrente, target: 'shiny' });
  const shinyAccumulated = fishingCumulative({
    entries,
    chain: corrente,
    casts: fisgadas,
    target: 'shiny',
  });
  const speciesShinyPerCast = fishingPerCast({
    entries,
    species: activeSpecies,
    chain: corrente,
    target: 'species-shiny',
  });
  const mult = rareWeightMultiplier(corrente);

  return (
    <div className="odds-panel">
      <p className="odds-explain">
        {en
          ? 'Each eligible draw has a 7% treasure chance instead of a Pokémon. The game otherwise draws a Pokémon from the available shallow/mid/deep band, weighted by species. Consecutive minigame wins in the same zone increase the chain; rare, ultra-rare and legendary weights rise by 15% per five wins up to 2×. At chain 20+, an unsuccessful shiny roll gets a second local roll.'
          : 'Cada sorteio elegível tem 7% de virar tesouro em vez de Pokémon. Nos demais, o jogo sorteia um Pokémon da faixa rasa/média/funda disponível, pelo peso da espécie. Vitórias seguidas no minijogo na mesma zona aumentam a corrente; o peso de raros, ultra-raros e lendários sobe 15% a cada cinco vitórias, até 2×. Com corrente 20+, se a primeira rolagem shiny falhar, há uma segunda rolagem local.'}
      </p>
      <div className="odds-controls odds-controls-grid">
        <label className="odds-field" htmlFor="odds-fishing-zone">
          <span>Zona de pesca</span>
          <select
            id="odds-fishing-zone"
            value={zone.id}
            onChange={(event) => setZoneId(event.target.value)}
          >
            {FISHING.zonas.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.nome}
              </option>
            ))}
          </select>
        </label>
        <label className="odds-field" htmlFor="odds-fishing-faixa">
          <span>Faixa (profundidade do lançamento)</span>
          <select
            id="odds-fishing-faixa"
            value={activeFaixa}
            onChange={(event) => setFaixa(event.target.value)}
          >
            {availableFaixas.map((id) => (
              <option key={id} value={id}>
                Água {FAIXA_LABELS[id]} · {VARA_DA_FAIXA[id]} ou melhor
              </option>
            ))}
          </select>
        </label>
        <label className="odds-field" htmlFor="odds-fishing-species">
          <span>Espécie alvo</span>
          <select
            id="odds-fishing-species"
            value={activeSpecies}
            onChange={(event) => setSpecies(event.target.value)}
          >
            {entries.map((entry) => (
              <option key={entry.especie} value={entry.especie}>
                {entry.especie} · {RARITY_LABELS[entry.raridade] ?? entry.raridade} · nível{' '}
                {entry.nivel_min}–{entry.nivel_max}
              </option>
            ))}
          </select>
        </label>
        <label className="odds-field" htmlFor="odds-fishing-chain">
          <span>Corrente atual (pescas seguidas na zona)</span>
          <input
            id="odds-fishing-chain"
            type="number"
            min="0"
            max="999"
            step="1"
            inputMode="numeric"
            value={chain}
            onChange={(event) => setChain(event.target.value)}
          />
        </label>
        <label className="odds-field" htmlFor="odds-fishing-casts">
          <span>Fisgadas que você pretende fazer</span>
          <input
            id="odds-fishing-casts"
            type="number"
            min="0"
            max="100000"
            step="1"
            inputMode="numeric"
            value={casts}
            onChange={(event) => setCasts(event.target.value)}
          />
        </label>
      </div>

      <div className="odds-results" aria-live="polite">
        <ResultCard
          highlight
          label={`${activeSpecies} por fisgada`}
          value={pct(perCast)}
          detail={`${oneIn(perCast)} por fisgada sorteada, já descontados os ${pct(TREASURE_CHANCE)} de tesouro.`}
        />
        <ResultCard
          label={`Pelo menos 1 ${activeSpecies} em ${int(fisgadas)} fisgadas`}
          value={pct(accumulated)}
          detail={en ? 'Assumes no fish escape: the chain rises after every winning minigame, including treasures and bottles.' : 'Supõe que nenhum peixe escape: a corrente sobe a cada minijogo vencido, inclusive tesouros e garrafas.'}
        />
        <ResultCard
          label="Chance dentro da faixa"
          value={pct(target?.chanceNaFaixa)}
          detail={
            mult > 1
              ? en
                ? `At chain ${int(corrente)}, rare weights are multiplied by ${mult.toLocaleString('en-US', { maximumFractionDigits: 2 })}×, not their final probabilities. The selected species without chain: ${pct(bandChances(entries, 0).find((entry) => entry.especie === activeSpecies)?.chanceNaFaixa)}.`
                : `Com corrente ${int(corrente)}, o peso dos raros é multiplicado por ${mult.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}×, não a probabilidade final. Espécie selecionada sem corrente: ${pct(bandChances(entries, 0).find((entry) => entry.especie === activeSpecies)?.chanceNaFaixa)}.`
              : 'É a chance da espécie entre os Pokémon da faixa, antes de descontar o tesouro.'
          }
        />
        <ResultCard
          label="Shiny (qualquer peixe) por fisgada"
          value={pct(shinyPerCast)}
          detail={
            corrente >= SECOND_ROLL_CHAIN
              ? `Corrente ≥ ${SECOND_ROLL_CHAIN}: segunda rolagem ativa (${pct(shinyChancePerEncounter(2))} por peixe).`
              : `Com corrente ${SECOND_ROLL_CHAIN}+, a segunda rolagem sobe para ${pct(fishingPerCast({ entries, chain: SECOND_ROLL_CHAIN, target: 'shiny' }))} por fisgada.`
          }
        />
        <ResultCard
          label={`Pelo menos 1 shiny em ${int(fisgadas)} fisgadas`}
          value={pct(shinyAccumulated)}
          detail={`Shiny justamente de ${activeSpecies}: ${pct(speciesShinyPerCast)} por fisgada (${oneIn(speciesShinyPerCast)}).`}
        />
        <ResultCard
          label="Tesouro por fisgada"
          value={pct(TREASURE_CHANCE)}
          detail={en
            ? 'Pearl, Stardust and others. A message bottle is 12% of treasure draws (0.84% overall) only if dive spots exist and no bottle is pending.'
            : 'Pearl, Stardust e afins. A garrafa com mensagem é 12% dos sorteios de tesouro (0,84% no total) somente se houver manchas de mergulho e nenhuma garrafa pendente.'}
        />
      </div>

      <Milestones
        unit="fisgadas"
        rows={[0.5, 0.9].map((goal) => [
          goal,
          fishingCastsFor({ entries, species: activeSpecies, chain: corrente }, goal),
        ])}
      />

      <table className="odds-table">
        <caption>
          {zone.nome} · água {FAIXA_LABELS[activeFaixa]} · corrente {int(corrente)} — chance de cada
          espécie por fisgada
        </caption>
        <thead>
          <tr>
            <th scope="col">Espécie</th>
            <th scope="col">Raridade</th>
            <th scope="col">Na faixa</th>
            <th scope="col">Por fisgada</th>
          </tr>
        </thead>
        <tbody>
          {[...band]
            .sort((a, b) => b.chanceNaFaixa - a.chanceNaFaixa)
            .map((entry) => (
              <tr
                key={entry.especie}
                className={entry.especie === activeSpecies ? 'is-target' : ''}
              >
                <th scope="row">
                  <PokemonSprite id={entry.dex_id} alt="" width="28" height="28" /> {entry.especie}
                </th>
                <td>{RARITY_LABELS[entry.raridade] ?? entry.raridade}</td>
                <td>{pct(entry.chanceNaFaixa)}</td>
                <td>{pct((1 - TREASURE_CHANCE) * entry.chanceNaFaixa)}</td>
              </tr>
            ))}
          <tr>
            <th scope="row">Tesouro (item)</th>
            <td>—</td>
            <td>—</td>
            <td>{pct(TREASURE_CHANCE)}</td>
          </tr>
        </tbody>
      </table>

      <p className="odds-note">
        <Info size={15} aria-hidden="true" /> {en
          ? `Assumptions: a cast means a draw, not a successful hook or catch. The calculation assumes every minigame is won, including treasures and bottles; a fish escaping, changing zone or ending the session resets the chain. An empty depth band falls back to a shallower one. Fishing rules were checked against pesca.gd in PUE ${FISHING._meta.versao_jogo}; ${FISHING._meta.contagens.registros} records, ${FISHING._meta.contagens.zonas} zones. The shiny base of 1/4096 is historical; the ranking server may decide the first roll. Other odds calculations retain their historical version.`
          : `Premissas: fisgada significa sorteio, não sucesso ao fisgar ou capturar. O cálculo supõe vencer cada minijogo, inclusive tesouros e garrafas; fuga do peixe, troca de zona ou fim da sessão zeram a corrente. Se a faixa estiver vazia, o sorteio tenta outra mais rasa. Regras da pesca conferidas em pesca.gd no PUE ${FISHING._meta.versao_jogo}; ${FISHING._meta.contagens.registros} registros, ${FISHING._meta.contagens.zonas} zonas. A base shiny de 1/4096 é histórica; o servidor do ranking pode decidir a primeira rolagem. As demais fórmulas da calculadora conservam sua versão histórica.`}
      </p>
    </div>
  );
}

const STATUS_OPTIONS = [
  ['nenhum', 'Sem status'],
  ['sleep', 'Dormindo (×2,5)'],
  ['freeze', 'Congelado (×2,5)'],
  ['paralysis', 'Paralisado (×1,5)'],
  ['poison', 'Envenenado (×1,5)'],
  ['burn', 'Queimado (×1,5)'],
];

function CaptureTab() {
  const [name, setName] = useState('Pikachu');
  const [hp, setHp] = useState(100);
  const [status, setStatus] = useState('nenhum');
  const [ballId, setBallId] = useState('poke_ball');
  const [level, setLevel] = useState(20);
  const [alpha, setAlpha] = useState(false);

  const target = useMemo(() => {
    const input = String(name || '').trim();
    const id = input.match(/^#?(\d+)$/)?.[1];
    return id
      ? pokemonById[Number(id)]
      : pokemon.find((entry) => normalizeSearch(entry.name) === normalizeSearch(input));
  }, [name]);
  const catchRate = target ? catchRates.taxas[String(target.id)] : undefined;
  const hpPercent = Math.min(100, Math.max(1, Number(hp) || 100));
  const lv = Math.min(100, Math.max(1, Math.floor(Number(level)) || 20));
  const result =
    catchRate != null
      ? captureChance({
          catchRate,
          hpPercent,
          ballId,
          status,
          level: lv,
          types: target.types,
          alpha,
        })
      : null;

  return (
    <div className="odds-panel">
      <p className="odds-explain">
        A captura do PUE {PUE_VERSION} usa a fórmula clássica dos arquivos do jogo: a taxa base da
        espécie é ajustada pelo HP restante, pela bola, pelo status e por um bônus para Pokémon
        abaixo do nível 20; depois a bola precisa “segurar” em 4 balanços seguidos. Aqui você vê a
        chance exata de <strong>uma</strong> bola — e quantas bolas, em média, até capturar.
      </p>
      <div className="odds-controls odds-controls-grid">
        <label className="odds-field" htmlFor="odds-capture-species">
          <span>Pokémon selvagem</span>
          <input
            id="odds-capture-species"
            type="text"
            list="odds-capture-list"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Ex.: Pikachu ou 25"
            autoComplete="off"
          />
          <datalist id="odds-capture-list">
            {pokemon
              .filter((entry) => catchRates.taxas[String(entry.id)] != null)
              .map((entry) => (
                <option key={entry.id} value={entry.name} />
              ))}
          </datalist>
        </label>
        <label className="odds-field" htmlFor="odds-capture-hp">
          <span>HP restante: {int(hpPercent)}%</span>
          <input
            id="odds-capture-hp"
            type="range"
            min="1"
            max="100"
            step="1"
            value={hpPercent}
            onChange={(event) => setHp(event.target.value)}
          />
        </label>
        <label className="odds-field" htmlFor="odds-capture-status">
          <span>Status</span>
          <select
            id="odds-capture-status"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            {STATUS_OPTIONS.map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="odds-field" htmlFor="odds-capture-ball">
          <span>Bola</span>
          <select
            id="odds-capture-ball"
            value={ballId}
            onChange={(event) => setBallId(event.target.value)}
          >
            {BALLS.map((ball) => (
              <option key={ball.id} value={ball.id}>
                {ball.nome}
                {ball.guaranteed
                  ? ' · captura certa'
                  : ball.netTypes
                    ? ' · ×3 em Água/Inseto'
                    : ball.nest
                      ? ' · melhor em nível baixo'
                      : ` · ×${ball.catchMult.toLocaleString('pt-BR')}`}
              </option>
            ))}
          </select>
        </label>
        <label className="odds-field odds-field-check" htmlFor="odds-capture-alpha">
          <span>Pokémon Alfa (taxa de captura pela metade)</span>
          <input
            id="odds-capture-alpha"
            type="checkbox"
            checked={alpha}
            onChange={(event) => setAlpha(event.target.checked)}
          />
        </label>
        <label className="odds-field" htmlFor="odds-capture-level">
          <span>Nível do selvagem</span>
          <input
            id="odds-capture-level"
            type="number"
            min="1"
            max="100"
            step="1"
            inputMode="numeric"
            value={level}
            onChange={(event) => setLevel(event.target.value)}
          />
        </label>
      </div>

      {!target && (
        <p className="odds-note" role="status">
          Escolha um Pokémon da lista para ver a chance de captura.
        </p>
      )}
      {target && catchRate == null && (
        <p className="odds-note" role="status">
          {target.name} não está nos dados de espécies do PUE {PUE_VERSION}, então não há taxa de
          captura dele nos arquivos do jogo — a calculadora não inventa um valor.
        </p>
      )}
      {target && result && (
        <>
          <div className="odds-results" aria-live="polite">
            <ResultCard
              highlight
              label={`Chance de capturar ${target.name} com 1 ${result.ball.nome}`}
              value={pct(result.chance)}
              detail={
                result.guaranteed
                  ? 'Captura garantida nestas condições.'
                  : `${oneIn(result.chance)} por bola, com HP em ${int(hpPercent)}% e nível ${int(lv)}.`
              }
            />
            <ResultCard
              label={alpha ? 'Taxa efetiva do Alfa' : 'Taxa base da espécie'}
              value={int(result.effectiveCatchRate)}
              detail={
                alpha
                  ? `Alfa entra com a taxa pela metade (piso 3): ${int(catchRate)} vira ${int(result.effectiveCatchRate)}, reverificado no PUE 1.0.11.`
                  : 'Catch rate do PUE: quanto maior, mais fácil (255 é o teto; lendários ficam em 3).'
              }
            />
            <ResultCard
              label="Multiplicadores aplicados"
              value={`bola ×${result.ballMult.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}`}
              detail={`Status ×${result.statusMult.toLocaleString('pt-BR')}${
                result.levelMult > 1
                  ? ` · bônus de nível baixo ×${result.levelMult.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} (abaixo do nível 20)`
                  : ' · sem bônus de nível (20 ou mais)'
              }.`}
            />
            <ResultCard
              label="Chance de cada balanço segurar"
              value={pct(result.shake)}
              detail="A bola precisa segurar 4 balanços seguidos; a chance final é esse valor elevado a 4."
            />
          </div>
          <Milestones
            unit="bolas"
            rows={[0.5, 0.9].map((goal) => [goal, attemptsFor(result.chance, goal)])}
          />
        </>
      )}
      <p className="odds-note">
        <Info size={15} aria-hidden="true" /> O HP entra em % porque a fórmula do jogo só usa a
        razão entre HP atual e HP máximo — o resultado é exato, não uma estimativa. Dormir e
        congelar são os status mais fortes (×2,5). A Net Ball vale ×3 contra Água/Inseto e a Nest
        Ball rende mais quanto menor o nível. Para um Alfa, marque a opção acima: a taxa entra pela
        metade (piso 3) — por exemplo, um Wooper Alfa de HP cheio e nível 20+ fica em cerca de 26%
        com Poké Ball, 44% com Ultra Ball e 59% com Net Ball; um Tauros Alfa de HP cheio fica em
        cerca de 12% com Ultra Ball, subindo para cerca de 51% com HP em 10% e sono. Taxas base de{' '}
        {catchRates._meta.contagens.dex_com_taxa} espécies sincronizadas dos arquivos do PUE{' '}
        {PUE_VERSION}; espécies fora dos dados do jogo ficam sem número, de propósito.
      </p>
    </div>
  );
}

const ALPHA_PERIOD_LABELS = { dia: 'Dia', noite: 'Noite', sempre: 'Qualquer horário' };

/** Minutos estimados em texto curto (estimativa do ciclo do código). */
function huntTime(minutes) {
  if (minutes == null || !Number.isFinite(minutes)) return '—';
  if (minutes < 20) return `~${minutes.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} min`;
  if (minutes < 90) return `~${int(minutes)} min`;
  return `~${(minutes / 60).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} h`;
}

/** Segundos em "12min 05s" / "45s" para cronômetro e contagem regressiva. */
function clockText(seconds) {
  if (seconds == null || !Number.isFinite(seconds)) return '—';
  const total = Math.max(0, Math.round(seconds));
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  if (minutes >= 60)
    return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}min`;
  return minutes > 0 ? `${minutes}min ${String(rest).padStart(2, '0')}s` : `${rest}s`;
}

/** Link para o mapa interno do destino, com a área destacada quando dá. */
function AlphaMapLink({ tableId }) {
  const href = alphaMapHref(tableId);
  if (!href) return null;
  const highlighted = ALPHA_TABLE_MAP[tableId]?.highlight;
  return (
    <a className="alpha-map-link" href={href}>
      <MapPin size={13} aria-hidden="true" />
      {highlighted ? 'Ver no mapa interno' : 'Ver destino no mapa (sem mapa interno desta área)'}
    </a>
  );
}

function AlphaVisitedBadge({ visited }) {
  if (!visited) return null;
  return <span className="alpha-visited-badge">destino já visitado</span>;
}

/**
 * Seção personalizada pelo save (molde da Caça Shiny): coleção X/41 e
 * faltantes com melhor ponto/horário. Sem save, convida a importar e a
 * aba segue útil abaixo.
 */
function AlphaPersonal({ saveResumo, navigate, onHunt }) {
  const [showAllMissing, setShowAllMissing] = useState(false);
  const collection = useMemo(() => (saveResumo ? alphaCollection(saveResumo) : null), [saveResumo]);
  if (!saveResumo || !collection) {
    return (
      <section className="alpha-card" aria-labelledby="alpha-personal-title">
        <h3 id="alpha-personal-title" className="alpha-card-title">
          <Crown size={17} aria-hidden="true" /> Caça Alfa personalizada
        </h3>
        <p className="odds-explain">
          Importe seu save para ver aqui sua coleção Alfa (quantas das 41 espécies você já tem), as
          faltantes com o melhor ponto e horário de cada uma, os destinos que você já visitou, a
          janela dia/noite pelo relógio do seu jogo e o checklist de captura com as bolas da sua
          mochila. A leitura é 100% local e somente leitura: nada sai do navegador e o save nunca é
          modificado.
        </p>
        {navigate && (
          <button
            type="button"
            className="alpha-action-button"
            onClick={() => navigate('trainer/personalizar')}
          >
            Importar save em Personalizar treinador
          </button>
        )}
      </section>
    );
  }
  const visibleMissing = showAllMissing ? collection.missing : collection.missing.slice(0, 8);
  return (
    <section className="alpha-card" aria-labelledby="alpha-personal-title">
      <h3 id="alpha-personal-title" className="alpha-card-title">
        <Crown size={17} aria-hidden="true" /> Caça Alfa personalizada
      </h3>
      <div className="odds-results" aria-live="polite">
        <ResultCard
          highlight
          label="Sua coleção Alfa"
          value={`${collection.ownedCount}/${collection.total}`}
          detail="Espécies com pelo menos um Alfa na equipe/caixa do resumo do seu save."
        />
        <ResultCard
          label="Faltam"
          value={int(collection.missing.length)}
          detail="Ordenadas pela maior chance por manada no melhor ponto de cada espécie."
        />
      </div>
      <div
        className="alpha-progress"
        role="progressbar"
        aria-label="Progresso da coleção Alfa"
        aria-valuemin={0}
        aria-valuemax={collection.total}
        aria-valuenow={collection.ownedCount}
      >
        <span style={{ width: `${(collection.ownedCount / collection.total) * 100}%` }} />
      </div>
      {collection.ownedIds.length > 0 && (
        <>
          <h4 className="alpha-subtitle">Você já tem</h4>
          <ul className="alpha-owned-list">
            {collection.ownedIds.map((id) => (
              <li key={id}>
                <PokemonSprite id={id} alt="" width="32" height="32" />
                {pokemonById[id]?.name ?? `#${id}`}
              </li>
            ))}
          </ul>
        </>
      )}
      <h4 className="alpha-subtitle">Faltantes e o melhor ponto de cada uma</h4>
      {collection.missing.length ? (
        <>
          <ul className="alpha-missing-list">
            {visibleMissing.map(({ id, best, bestVisited }) => (
              <li key={id}>
                <PokemonSprite id={id} alt="" width="36" height="36" />
                <div className="alpha-missing-main">
                  <strong>{pokemonById[id]?.name ?? `#${id}`}</strong>
                  {best && (
                    <small>
                      {best.place} · {best.area} · {ALPHA_PERIOD_LABELS[best.huntPeriod]} · lidera{' '}
                      {pct(best.tableShare)} · {pct(best.alphaChance)} por manada
                    </small>
                  )}
                  <span className="alpha-missing-links">
                    {best && <AlphaMapLink tableId={best.tableId} />}
                    <AlphaVisitedBadge visited={bestVisited} />
                  </span>
                </div>
                <button type="button" className="alpha-hunt-button" onClick={() => onHunt(id)}>
                  Caçar
                </button>
              </li>
            ))}
          </ul>
          {collection.missing.length > 8 && (
            <button
              type="button"
              className="alpha-action-button"
              aria-expanded={showAllMissing}
              onClick={() => setShowAllMissing((value) => !value)}
            >
              {showAllMissing
                ? 'Mostrar menos faltantes'
                : `Mostrar todas as ${collection.missing.length} faltantes`}
            </button>
          )}
        </>
      ) : (
        <p className="odds-explain">
          Coleção completa: as 41 espécies Alfa estão na equipe/caixa do resumo. Parabéns!
        </p>
      )}
      <p className="odds-note">
        <Info size={15} aria-hidden="true" /> A caixa inclui todos os Pokémon do arquivo importado;
        resumos antigos podem ter só 30. Um Alfa fora da equipe/caixa do resumo não aparece aqui. O
        selo de destino visitado vem das flags de visita/descoberta do save; a wiki não afirma gate
        de insígnia de nenhum ponto, porque isso não está tabelado nos dados.
      </p>
    </section>
  );
}

const MANUAL_CLOCK_KEY = 'pokeatlas-alpha-clock-manual';
const sanitizeManualClock = (value) =>
  value && Number.isFinite(Number(value.minutes)) && Number.isFinite(Number(value.anchorAt))
    ? { minutes: Number(value.minutes), anchorAt: Number(value.anchorAt) }
    : null;

/**
 * Janela dia/noite: com save, a hora gravada é fato e a hora atual é
 * projeção rotulada (relógio 20×, se estiver jogando desde então); sem
 * save, campo manual da hora do jogo com a mesma projeção.
 */
function AlphaClockWindow({ saveResumo }) {
  const [now, setNow] = useState(() => Date.now());
  const [manual, setManual] = useSaved(MANUAL_CLOCK_KEY, null, sanitizeManualClock);
  const [manualInput, setManualInput] = useState('');
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const fromSave = saveResumo
    ? projectGameClock({
        clockMinutes: saveResumo.relogio_jogo_minutos,
        savedAt: saveResumo.save_gravado_em,
        now,
      })
    : null;
  const projection =
    fromSave ??
    (manual
      ? projectManualClock({ minutesOfDay: manual.minutes, anchorAt: manual.anchorAt, now })
      : null);
  const windowInfo = projection ? gameWindowAt(projection.projectedMinutes) : null;
  const PeriodIcon = windowInfo?.period === 'noite' ? Moon : Sun;
  const applyManual = () => {
    const minutes = parseGameTimeInput(manualInput);
    if (minutes != null) setManual({ minutes, anchorAt: Date.now() });
  };
  return (
    <section className="alpha-card" aria-labelledby="alpha-clock-title">
      <h3 id="alpha-clock-title" className="alpha-card-title">
        <Timer size={17} aria-hidden="true" /> Janela dia/noite
      </h3>
      {windowInfo ? (
        <>
          <div className="odds-results" aria-live="polite">
            <ResultCard
              highlight
              label={
                fromSave
                  ? 'Se estiver jogando desde a gravação do save, agora no jogo ≈'
                  : 'Pela hora que você informou, agora no jogo ≈'
              }
              value={`${formatGameTime(projection.projectedMinutes)} · ${ALPHA_PERIOD_LABELS[windowInfo.period]}`}
              detail={
                fromSave
                  ? `Fato do save: o jogo foi gravado às ${formatGameTime(projection.savedMinutes)} do relógio do jogo. A projeção supõe jogo contínuo desde então, com o relógio 20×.`
                  : `Você informou ${formatGameTime(projection.savedMinutes)} e a projeção anda com o relógio 20× desde então.`
              }
            />
            <ResultCard
              label={`Tempo real até ${windowInfo.period === 'dia' ? 'anoitecer (17:30)' : 'amanhecer (06:00)'}`}
              value={clockText(windowInfo.remainingRealMinutes * 60)}
              detail={`A janela ${windowInfo.period === 'dia' ? 'do dia (06:00–17:30)' : 'da noite (17:30–06:00)'} dura cerca de ${windowInfo.windowRealMinutes.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} minutos reais.`}
            />
          </div>
          <p className="alpha-clock-period">
            <PeriodIcon size={16} aria-hidden="true" />
            {windowInfo.period === 'dia'
              ? 'Agora é dia para os encontros: caçe as espécies diurnas antes das 17:30 do jogo.'
              : 'Agora é noite para os encontros: caçe as espécies noturnas antes das 06:00 do jogo.'}
          </p>
        </>
      ) : (
        <p className="odds-explain">
          {saveResumo
            ? 'Seu resumo ainda não traz o relógio do jogo: reimporte o save para a janela vir dele, ou informe a hora atual do jogo abaixo.'
            : 'Sem save importado, informe a hora atual do relógio do seu jogo para ver a janela dia/noite e a contagem regressiva em tempo real.'}
        </p>
      )}
      {!fromSave && (
        <div className="odds-controls">
          <label className="odds-field" htmlFor="alpha-clock-manual">
            <span>Hora atual no jogo (HH:MM)</span>
            <input
              id="alpha-clock-manual"
              type="time"
              value={manualInput}
              onChange={(event) => setManualInput(event.target.value)}
            />
          </label>
          <button type="button" className="alpha-action-button" onClick={applyManual}>
            Usar esta hora
          </button>
        </div>
      )}
      <p className="odds-note">
        <Info size={15} aria-hidden="true" /> O relógio do jogo anda 20×: a noite dos encontros
        (17:30–06:00) dura cerca de 37,5 minutos reais e o dia (06:00–17:30), cerca de 34,5. Batalha
        congela o ciclo das manadas, mas o relógio continua andando; menu e diálogo pausam o relógio
        — por isso a projeção é um teto: se você pausou muito, o jogo está um pouco atrás dela.
      </p>
    </section>
  );
}

/**
 * Patrulha ao vivo: contador persistido de manadas vistas com toque
 * grande, probabilidade acumulada ao vivo, metas 50/90/99%, cronômetro
 * de ritmo por timestamps e vibração opcional ao bater a meta. Funciona
 * offline (localStorage) e sobrevive a aba em segundo plano.
 */
function AlphaPatrolLive() {
  const [state, setState] = useSaved(
    ALPHA_PATROL_KEY,
    { count: 0, startedAt: null, vibrate: false },
    sanitizePatrolState,
  );
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const stats = patrolStats(state, now);
  const nextGoal = stats.goals.find((goal) => !goal.reached) ?? null;
  const tap = () => {
    setState((previous) => {
      const current = sanitizePatrolState(previous);
      const next = {
        ...current,
        count: current.count + 1,
        startedAt: current.startedAt ?? Date.now(),
      };
      if (current.vibrate && patrolGoalCrossed(current.count, next.count)) {
        navigator.vibrate?.([120, 60, 120]);
      }
      return next;
    });
  };
  const undo = () =>
    setState((previous) => {
      const current = sanitizePatrolState(previous);
      const count = Math.max(0, current.count - 1);
      return { ...current, count, startedAt: count > 0 ? current.startedAt : null };
    });
  const reset = () =>
    setState((previous) => ({ ...sanitizePatrolState(previous), count: 0, startedAt: null }));
  return (
    <section className="alpha-card" aria-labelledby="alpha-patrol-live-title">
      <h3 id="alpha-patrol-live-title" className="alpha-card-title">
        <Target size={17} aria-hidden="true" /> Patrulha ao vivo
      </h3>
      <p className="odds-explain">
        Toque a cada manada nova que você vir no campo. O contador fica salvo neste aparelho
        (funciona offline) e mostra a chance acumulada de pelo menos um Alfa ter aparecido:{' '}
        <strong>1 − (24/25)^n</strong>. Nada aqui aumenta o 1/25 de cada manada — o ganho é ver mais
        líderes por hora e não perder o que aparecer.
      </p>
      <button type="button" className="alpha-tap-button" onClick={tap}>
        +1 manada vista
      </button>
      <div className="odds-results" aria-live="polite">
        <ResultCard
          highlight
          label="Manadas vistas nesta patrulha"
          value={int(stats.count)}
          detail={`Chance acumulada de pelo menos 1 Alfa: ${pct(stats.cumulative)}.`}
        />
        <ResultCard
          label="Cronômetro da patrulha"
          value={stats.elapsedSeconds == null ? '—' : clockText(stats.elapsedSeconds)}
          detail={
            stats.secondsPerGroup == null
              ? 'Começa no primeiro toque. O ciclo de referência é ~35s por manada numa zona.'
              : `Seu ritmo: ~${int(stats.secondsPerGroup)}s por manada (referência do ciclo: ~35s numa zona; patrulha de 3 zonas rende mais).`
          }
        />
        <ResultCard
          label={nextGoal ? `Próxima meta: ${pct(nextGoal.goal)}` : 'Metas batidas'}
          value={nextGoal ? `${int(nextGoal.remaining)} manadas` : '99% ✓'}
          detail={
            nextGoal
              ? `Faltam ${int(nextGoal.remaining)} manadas para ${int(nextGoal.groups)} no total — cerca de ${clockText(nextGoal.etaSeconds)} no seu ritmo atual.`
              : 'Você passou das 113 manadas da meta de 99%. Se o Alfa ainda não veio, é azar estatístico, não erro seu.'
          }
        />
      </div>
      <div
        className="alpha-progress"
        role="progressbar"
        aria-label="Chance acumulada de pelo menos um Alfa"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(stats.cumulative * 100)}
      >
        <span style={{ width: `${Math.min(100, stats.cumulative * 100)}%` }} />
      </div>
      <table className="odds-table">
        <caption>Metas da patrulha (qualquer Alfa)</caption>
        <thead>
          <tr>
            <th scope="col">Meta</th>
            <th scope="col">Manadas</th>
            <th scope="col">Faltam</th>
            <th scope="col">Tempo estimado</th>
          </tr>
        </thead>
        <tbody>
          {stats.goals.map((goal) => (
            <tr key={goal.goal} className={goal.reached ? 'is-target' : ''}>
              <th scope="row">
                {pct(goal.goal)}
                {goal.reached ? ' ✓' : ''}
              </th>
              <td>{int(goal.groups)}</td>
              <td>{goal.reached ? '—' : int(goal.remaining)}</td>
              <td>{goal.reached ? 'batida' : `~${clockText(goal.etaSeconds)}`}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="alpha-patrol-actions">
        <button
          type="button"
          className="alpha-action-button"
          onClick={undo}
          disabled={!stats.count}
        >
          <Undo2 size={15} aria-hidden="true" /> Desfazer toque
        </button>
        <button
          type="button"
          className="alpha-action-button"
          onClick={reset}
          disabled={!stats.count}
        >
          <RotateCcw size={15} aria-hidden="true" /> Zerar patrulha
        </button>
        <label className="alpha-vibrate-toggle" htmlFor="alpha-patrol-vibrate">
          <input
            id="alpha-patrol-vibrate"
            type="checkbox"
            checked={sanitizePatrolState(state).vibrate}
            onChange={(event) =>
              setState((previous) => ({
                ...sanitizePatrolState(previous),
                vibrate: event.target.checked,
              }))
            }
          />
          <Vibrate size={15} aria-hidden="true" /> Vibrar ao bater a meta
        </label>
      </div>
    </section>
  );
}

/**
 * Checklist de captura pela mochila para a espécie alvo no melhor ponto:
 * bolas que tem × chance real no Alfa (HP cheio e HP quase zerado + sono).
 */
function AlphaCaptureChecklist({ species, best, saveResumo }) {
  const catchRate = species ? catchRates.taxas[String(species.id)] : undefined;
  const level = best ? Math.round((best.alphaLevelMin + best.alphaLevelMax) / 2) : null;
  const rows = useMemo(
    () =>
      catchRate != null && level != null
        ? alphaCaptureChecklist({
            catchRate,
            types: species.types,
            level,
            bag: saveResumo?.mochila ?? null,
          })
        : [],
    [catchRate, level, species, saveResumo],
  );
  if (!species || !best) return null;
  return (
    <section className="alpha-card" aria-labelledby="alpha-checklist-title">
      <h3 id="alpha-checklist-title" className="alpha-card-title">
        <Target size={17} aria-hidden="true" /> Checklist de captura: {species.name} Alfa
      </h3>
      <p className="odds-explain">
        Chance real de cada bola no Alfa do melhor ponto ({best.place} ·{' '}
        {ALPHA_PERIOD_LABELS[best.huntPeriod]}), no nível ~{level} (meio da faixa{' '}
        {best.alphaLevelMin}–{best.alphaLevelMax} desse ponto), com a taxa de captura pela metade
        (piso 3). A Nest Ball rende mais quanto menor o nível: em Alfa de nível baixo ela pode
        passar da Ultra Ball.
      </p>
      {catchRate == null ? (
        <p className="odds-note" role="status">
          {species.name} não está nos dados de espécies do PUE, então não há taxa de captura dele
          nos arquivos do jogo — o checklist não inventa um valor.
        </p>
      ) : (
        <table className="odds-table">
          <caption>
            {saveResumo
              ? 'Bolas da sua mochila × chance no Alfa'
              : 'Chance de cada bola no Alfa (sem save, sem quantidades)'}
          </caption>
          <thead>
            <tr>
              <th scope="col">Bola</th>
              {saveResumo && <th scope="col">Você tem</th>}
              <th scope="col">HP cheio</th>
              <th scope="col">HP ~1% + sono</th>
              {saveResumo && <th scope="col">Com seu estoque*</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.ballId} className={row.quantity > 0 ? 'is-target' : ''}>
                <th scope="row">
                  {row.ballName}
                  {row.safariOnly ? <small> · só no Safári</small> : null}
                  {row.ballId === 'nest_ball' ? (
                    <small>
                      {' '}
                      · ×{row.ballMult.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} neste
                      nível
                    </small>
                  ) : null}
                </th>
                {saveResumo && <td>{int(row.quantity)}</td>}
                <td>{pct(row.fullHpChance)}</td>
                <td>{pct(row.lowHpSleepChance)}</td>
                {saveResumo && <td>{row.quantity > 0 ? pct(row.stockChance) : '—'}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="odds-note">
        <Info size={15} aria-hidden="true" />
        {saveResumo
          ? '*Chance acumulada gastando todo o estoque daquela bola no cenário de HP quase zerado (~1%, perto de 1 HP) + sono. Quantidades vêm da mochila do resumo do seu save.'
          : 'Sem save importado, o checklist mostra só as chances, sem quantidades — importe o save para cruzar com as bolas da sua mochila. HP ~1% é perto de 1 HP; sono multiplica a taxa por 2,5.'}
      </p>
    </section>
  );
}

/**
 * Seleção da espécie alvo Alfa: botão recolhido (sprite + nome) que expande
 * no fluxo da página um combobox com pesquisa por nome ou número da Dex,
 * no padrão de acessibilidade da busca global. A lista é só as 41 espécies
 * que podem liderar manada; escolher devolve o foco ao botão.
 */
function AlphaSpeciesPicker({ speciesIds, speciesId, onSelect }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const containerRef = useRef(null);
  const buttonRef = useRef(null);
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const target = pokemonById[speciesId];

  const filtered = useMemo(() => {
    const q = normalizeSearch(query);
    if (!q) return speciesIds;
    return speciesIds.filter((id) => {
      const entry = pokemonById[id];
      return entry ? matchesPokemon(entry, q) : String(id).includes(q.replace('#', ''));
    });
  }, [query, speciesIds]);

  const close = ({ focusButton = false } = {}) => {
    setOpen(false);
    setQuery('');
    if (focusButton) buttonRef.current?.focus();
  };

  const choose = (id) => {
    if (id == null) return;
    onSelect(id);
    close({ focusButton: true });
  };

  const openPicker = () => {
    setQuery('');
    setActive(Math.max(0, speciesIds.indexOf(speciesId)));
    setOpen(true);
  };

  // Ao abrir, o foco vai para a pesquisa e a espécie atual fica visível
  // dentro da lista (rolagem interna, sem mexer na página).
  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const list = listRef.current;
    const selected = list?.querySelector('[aria-selected="true"]');
    if (list && selected) {
      list.scrollTop = Math.max(
        0,
        selected.offsetTop - list.clientHeight / 2 + selected.offsetHeight / 2,
      );
    }
  }, [open]);

  // Clique fora fecha sem trocar a espécie (e sem roubar o foco do clique).
  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (!containerRef.current?.contains(event.target)) close();
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  // Mantém a linha ativa visível na rolagem interna da lista.
  useEffect(() => {
    if (!open) return;
    const list = listRef.current;
    const option = list?.querySelector('[data-active="true"]');
    if (!list || !option) return;
    if (option.offsetTop < list.scrollTop) list.scrollTop = option.offsetTop;
    else if (option.offsetTop + option.offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTop = option.offsetTop + option.offsetHeight - list.clientHeight;
    }
  }, [active, filtered, open]);

  const onInputKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      close({ focusButton: true });
    } else if (event.key === 'ArrowDown' && filtered.length) {
      event.preventDefault();
      setActive((value) => (value + 1) % filtered.length);
    } else if (event.key === 'ArrowUp' && filtered.length) {
      event.preventDefault();
      setActive((value) => (value - 1 + filtered.length) % filtered.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      choose(filtered[active]);
    }
  };

  return (
    <div className="odds-field alpha-species-picker" ref={containerRef}>
      <span id="odds-alpha-species-label">Espécie alvo</span>
      <button
        ref={buttonRef}
        type="button"
        id="odds-alpha-species"
        className="alpha-species-button"
        aria-labelledby="odds-alpha-species-label odds-alpha-species-name"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls="odds-alpha-species-listbox"
        onClick={() => (open ? close() : openPicker())}
      >
        <PokemonSprite id={speciesId} alt="" width="36" height="36" />
        <span className="alpha-species-button-name" id="odds-alpha-species-name">
          {target?.name ?? `#${speciesId}`}
        </span>
        <ChevronDown
          size={18}
          aria-hidden="true"
          className={open ? 'alpha-species-chevron is-open' : 'alpha-species-chevron'}
        />
      </button>
      {open && (
        <div className="alpha-species-panel">
          <input
            ref={inputRef}
            type="search"
            className="alpha-species-search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            onKeyDown={onInputKeyDown}
            placeholder="Nome ou número"
            aria-label="Buscar espécie alvo"
            role="combobox"
            aria-expanded="true"
            aria-controls="odds-alpha-species-listbox"
            aria-autocomplete="list"
            aria-activedescendant={
              filtered[active] != null ? `odds-alpha-species-option-${filtered[active]}` : undefined
            }
            autoComplete="off"
          />
          <div
            id="odds-alpha-species-listbox"
            ref={listRef}
            className="alpha-species-list"
            role="listbox"
            aria-label="Espécie alvo"
          >
            {filtered.length === 0 ? (
              <p className="alpha-species-empty" role="status">
                Nenhuma espécie Alfa encontrada.
              </p>
            ) : (
              filtered.map((id, index) => (
                <button
                  key={id}
                  type="button"
                  id={`odds-alpha-species-option-${id}`}
                  role="option"
                  tabIndex={-1}
                  aria-selected={id === speciesId}
                  data-active={index === active}
                  className={`alpha-species-option${index === active ? ' is-active' : ''}${
                    id === speciesId ? ' is-selected' : ''
                  }`}
                  onMouseEnter={() => setActive(index)}
                  onClick={() => choose(id)}
                >
                  <PokemonSprite id={id} alt="" width="36" height="36" loading="lazy" />
                  <span className="alpha-species-option-number">#{id}</span>
                  <span className="alpha-species-option-name">
                    {pokemonById[id]?.name ?? `#${id}`}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function AlphaTab({ saveResumo = null, navigate } = {}) {
  const speciesIds = useMemo(() => alphaSpeciesIds(), []);
  const [speciesId, setSpeciesId] = useState(194); // Wooper: liderança total à noite em Cerulean.
  const [period, setPeriod] = useState('all');
  const [groups, setGroups] = useState(25);
  const target = pokemonById[speciesId];
  const routes = useMemo(() => alphaRoutesForSpecies(speciesId, period), [speciesId, period]);
  // Local único vale para a espécie inteira (todos os horários), não para o
  // recorte do filtro de horário: a nota nunca afirma menos locais do que há.
  const allRoutes = useMemo(() => alphaRoutesForSpecies(speciesId, 'all'), [speciesId]);
  const controlsRef = useRef(null);
  const best = routes[0];
  const visitedKeys = useMemo(() => alphaVisitedKeys(saveResumo), [saveResumo]);
  const totalGroups = Math.max(0, Math.min(100000, Math.floor(Number(groups)) || 0));
  const anyAlpha = alphaCumulative(totalGroups);
  const targetAlpha = best ? alphaCumulative(totalGroups, best.alphaChance) : 0;
  const bestSpots = useMemo(
    () =>
      ALPHA_BEST_SPOTS.map((spot) => ({
        ...spot,
        route: alphaRoutesForSpecies(spot.pokemonId, spot.period).find(
          (route) => route.tableId === spot.tableId,
        ),
      })).filter((spot) => spot.route),
    [],
  );
  const patrolPerHour = ALPHA_GROUPS_PER_HOUR * ALPHA_PATROL_ZONES;

  return (
    <div className="odds-panel">
      <AlphaPersonal
        saveResumo={saveResumo}
        navigate={navigate}
        onHunt={(id) => {
          setSpeciesId(id);
          setPeriod('all');
          const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          controlsRef.current?.scrollIntoView({
            behavior: reduced ? 'auto' : 'smooth',
            block: 'start',
          });
        }}
      />
      <p className="odds-explain">
        Pokémon Alfa não aparece em encontro solitário: só o{' '}
        <strong>líder de uma manada ou horda</strong> pode nascer Alfa, com{' '}
        <strong>1 em 25 manadas ({pct(ALPHA_CHANCE)} por manada)</strong>. Ele é{' '}
        <strong>1,4× maior</strong>, tem <strong>aura vermelha pulsante</strong>, etiqueta{' '}
        <strong>ALFA</strong>, <strong>3 IVs perfeitos</strong> e nasce{' '}
        <strong>5 a 8 níveis acima</strong> do nível sorteado pela zona (teto 100). Surto,
        treinador, presente, inicial, ovo, encontro fixo e lendário nunca geram Alfa, e o ovo não
        herda a marca. Não há amuleto, isca, corrente, talento, som ou ícone que mude o sorteio, e
        Repel não afeta a manada visível. Shiny e Alfa podem vir juntos, e um Ditto disfarçado nunca
        é o líder. A varredura completa do PUE {ALPHA_TABLE_SOURCE.encounterVersion} encontrou{' '}
        <strong>41 espécies</strong> que podem liderar manadas em <strong>70 zonas</strong> de 45
        tabelas efetivas — o que muda a caça é o <strong>campo</strong> e o <strong>horário</strong>
        , porque eles mudam a espécie que lidera.
      </p>

      <AlphaClockWindow saveResumo={saveResumo} />

      <div className="odds-controls odds-controls-grid alpha-controls" ref={controlsRef}>
        <AlphaSpeciesPicker speciesIds={speciesIds} speciesId={speciesId} onSelect={setSpeciesId} />
        <label className="odds-field" htmlFor="odds-alpha-period">
          <span>Horário da caça</span>
          <select
            id="odds-alpha-period"
            value={period}
            onChange={(event) => setPeriod(event.target.value)}
          >
            <option value="all">Melhor horário</option>
            <option value="dia">Dia</option>
            <option value="noite">Noite</option>
          </select>
        </label>
        <label className="odds-field" htmlFor="odds-alpha-groups">
          <span>Manadas que você pretende ver</span>
          <input
            id="odds-alpha-groups"
            type="number"
            min="0"
            max="100000"
            step="1"
            inputMode="numeric"
            value={groups}
            onChange={(event) => setGroups(event.target.value)}
          />
        </label>
      </div>

      {allRoutes.length === 1 && (
        <p className="odds-note alpha-unique-note">
          <Info size={15} aria-hidden="true" />
          {`Único local onde ${target?.name ?? 'essa espécie'} pode aparecer Alfa.`}
        </p>
      )}

      {best ? (
        <>
          <div className="odds-results" aria-live="polite">
            <ResultCard
              highlight
              label={`Melhor ponto para ${target?.name ?? 'a espécie'} Alfa`}
              value={`${best.place} · ${ALPHA_PERIOD_LABELS[best.huntPeriod]}`}
              detail={`${best.area} (${best.zones} ${best.zones === 1 ? 'zona' : 'zonas'} de manada). ${target?.name} lidera ${pct(best.tableShare)} das manadas desse horário; com o sorteio Alfa, são ${pct(best.alphaChance)} por manada (${oneIn(best.alphaChance)}).`}
            />
            <ResultCard
              label={`Pelo menos 1 ${target?.name} Alfa em ${int(totalGroups)} manadas`}
              value={pct(targetAlpha)}
              detail={`Conta só manadas geradas nesse ponto e horário. Média esperada: ${int(1 / best.alphaChance)} manadas.`}
            />
            <ResultCard
              label={`Pelo menos 1 Alfa qualquer em ${int(totalGroups)} manadas`}
              value={pct(anyAlpha)}
              detail="Vale em qualquer campo de manada: 17 manadas passam de 50%, 25 chegam a 64% e 57 passam de 90%."
            />
            <ResultCard
              label="Nível do Alfa nesse ponto"
              value={`Nv. ${best.alphaLevelMin}–${best.alphaLevelMax}`}
              detail={`A tabela sorteia Nv. ${best.min}–${best.max}; o Alfa soma +5 a +8 níveis (teto 100). Bando de ${best.herd[0]}–${best.herd[1]}.`}
            />
            <ResultCard
              label="Tempo estimado nesse ponto"
              value={huntTime(alphaHuntMinutes(best.alphaChance))}
              detail={`Média numa zona, pela estimativa do ciclo do código (~${int(ALPHA_GROUPS_PER_HOUR)} manadas/hora). Para 90% de chance: ${huntTime(alphaHuntMinutes(best.alphaChance, { target: 0.9 }))}; para 99%: ${huntTime(alphaHuntMinutes(best.alphaChance, { target: 0.99 }))}.`}
            />
          </div>

          <Milestones
            unit="manadas"
            rows={[0.5, 0.9, 0.99].map((goal) => [goal, alphaGroupsFor(goal, best.alphaChance)])}
          />

          <table className="odds-table">
            <caption>Onde caçar {target?.name} Alfa — ranking por manada gerada</caption>
            <colgroup>
              <col style={{ width: '30%' }} />
              <col style={{ width: '13%' }} />
              <col style={{ width: '10%' }} />
              <col style={{ width: '15%' }} />
              <col style={{ width: '17%' }} />
              <col style={{ width: '15%' }} />
            </colgroup>
            <thead>
              <tr>
                <th scope="col">Campo de manada</th>
                <th scope="col">Horário</th>
                <th scope="col">Zonas</th>
                <th scope="col">Liderança</th>
                <th scope="col">Alfa por manada</th>
                <th scope="col">Nível Alfa</th>
              </tr>
            </thead>
            <tbody>
              {routes.map((route) => (
                <tr
                  key={`${route.tableId}-${route.huntPeriod}`}
                  className={route === best ? 'is-target' : ''}
                >
                  <th scope="row">
                    {route.place} <small>· {route.area}</small>
                    {route.safari ? <small> · sessão do Safári</small> : null}
                    <span className="alpha-missing-links">
                      <AlphaMapLink tableId={route.tableId} />
                      <AlphaVisitedBadge
                        visited={saveResumo ? alphaRouteVisited(route.tableId, visitedKeys) : false}
                      />
                    </span>
                  </th>
                  <td>{ALPHA_PERIOD_LABELS[route.huntPeriod]}</td>
                  <td>{int(route.zones)}</td>
                  <td>{pct(route.tableShare)}</td>
                  <td>
                    {pct(route.alphaChance)} <small>({oneIn(route.alphaChance)})</small>
                  </td>
                  <td>
                    {route.alphaLevelMin}–{route.alphaLevelMax}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <AlphaCaptureChecklist species={target} best={best} saveResumo={saveResumo} />
        </>
      ) : (
        <p className="odds-note" role="status">
          {target?.name ?? 'Essa espécie'} não lidera nenhuma tabela de manada nesse horário. Troque
          o horário ou escolha outra espécie.
        </p>
      )}

      <AlphaPatrolLive />

      <table className="odds-table">
        <caption>Melhores pontos: liderança total ou quase total da manada</caption>
        <colgroup>
          <col style={{ width: '24%' }} />
          <col style={{ width: '34%' }} />
          <col style={{ width: '13%' }} />
          <col style={{ width: '14%' }} />
          <col style={{ width: '15%' }} />
        </colgroup>
        <thead>
          <tr>
            <th scope="col">Espécie</th>
            <th scope="col">Ponto</th>
            <th scope="col">Horário</th>
            <th scope="col">Liderança</th>
            <th scope="col">Alfa por manada</th>
          </tr>
        </thead>
        <tbody>
          {bestSpots.map((spot) => (
            <tr key={`${spot.tableId}-${spot.pokemonId}-${spot.period}`}>
              <th scope="row">
                <PokemonSprite id={spot.pokemonId} alt="" width="28" height="28" />{' '}
                {pokemonById[spot.pokemonId]?.name ?? `#${spot.pokemonId}`}
              </th>
              <td>
                {spot.route.place} <small>· {spot.route.area}</small>
                <span className="alpha-missing-links">
                  <AlphaMapLink tableId={spot.tableId} />
                  <AlphaVisitedBadge
                    visited={saveResumo ? alphaRouteVisited(spot.tableId, visitedKeys) : false}
                  />
                </span>
              </td>
              <td>{ALPHA_PERIOD_LABELS[spot.period]}</td>
              <td>{pct(spot.route.tableShare)}</td>
              <td>
                {pct(spot.route.alphaChance)} <small>({oneIn(spot.route.alphaChance)})</small>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="odds-explain">
        <strong>Patrulha e ritmo da caça.</strong> Cada zona mantém uma manada por vez: ela fica
        20–30 segundos no campo e, abaixo do teto, uma nova nasce após 8–12 segundos — ciclo médio
        de ~35 segundos, ou ~{int(ALPHA_GROUPS_PER_HOUR)} manadas por hora numa zona. Nesse ritmo,
        um Alfa qualquer sai em média a cada {huntTime(alphaHuntMinutes())} numa zona boa (90% em{' '}
        {huntTime(alphaHuntMinutes(ALPHA_CHANCE, { target: 0.9 }))}, 99% em{' '}
        {huntTime(alphaHuntMinutes(ALPHA_CHANCE, { target: 0.99 }))}). Circular por{' '}
        <strong>3 zonas próximas</strong> é o ritmo realista de patrulha (4 zonas sem perder manada
        não se sustenta no deslocamento): ~{int(patrolPerHour)} manadas por hora, cerca de{' '}
        {(patrolPerHour / 25).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} Alfas esperados
        por hora, espera média de{' '}
        {huntTime(alphaHuntMinutes(ALPHA_CHANCE, { zones: ALPHA_PATROL_ZONES }))}, 90% em{' '}
        {huntTime(alphaHuntMinutes(ALPHA_CHANCE, { zones: ALPHA_PATROL_ZONES, target: 0.9 }))} e 99%
        em {huntTime(alphaHuntMinutes(ALPHA_CHANCE, { zones: ALPHA_PATROL_ZONES, target: 0.99 }))}.
        São estimativas do ciclo do código: deslocamento e batalhas atrasam a caça real. Batalha
        congela o ciclo das manadas, mas o relógio do jogo continua andando; menu e diálogo pausam o
        relógio. Não lute com manada comum: além de congelar o ciclo, você gasta a janela do
        horário.
      </p>

      <table className="odds-table">
        <caption>Patrulhas reais de 3 zonas (estimativa do ciclo do código)</caption>
        <colgroup>
          <col style={{ width: '34%' }} />
          <col style={{ width: '13%' }} />
          <col style={{ width: '16%' }} />
          <col style={{ width: '12%' }} />
          <col style={{ width: '12%' }} />
          <col style={{ width: '13%' }} />
        </colgroup>
        <thead>
          <tr>
            <th scope="col">Patrulha</th>
            <th scope="col">Horário</th>
            <th scope="col">Manadas/hora</th>
            <th scope="col">Média</th>
            <th scope="col">90%</th>
            <th scope="col">99%</th>
          </tr>
        </thead>
        <tbody>
          {ALPHA_PATROLS.map((patrol) => (
            <tr key={patrol.id}>
              <th scope="row">{patrol.label}</th>
              <td>{ALPHA_PERIOD_LABELS[patrol.period]}</td>
              <td>~{int(ALPHA_GROUPS_PER_HOUR * patrol.zones)}</td>
              <td>{huntTime(alphaHuntMinutes(ALPHA_CHANCE, { zones: patrol.zones }))}</td>
              <td>
                {huntTime(alphaHuntMinutes(ALPHA_CHANCE, { zones: patrol.zones, target: 0.9 }))}
              </td>
              <td>
                {huntTime(alphaHuntMinutes(ALPHA_CHANCE, { zones: patrol.zones, target: 0.99 }))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <section className="alpha-card" aria-labelledby="alpha-honesty-title">
        <h3 id="alpha-honesty-title" className="alpha-card-title">
          <Info size={17} aria-hidden="true" /> Armadilhas e limites honestos da caça
        </h3>
        <ul className="alpha-honesty-list">
          <li>
            <strong>Sono noturno:</strong> espécies diurnas dormem das 19h às 6h do jogo e a visita
            congela dormindo — a manada para de renovar. Nos pontos de liderança total à noite
            (Wooper em Cerulean e Bellsprout na Rota 14), passe a menos de 3,5 m da manada a cada
            ciclo para acordá-la, senão você espera à toa.
          </li>
          <li>
            <strong>Observar segura o Alfa:</strong> abrir o cartão de observação pausa a visita e o
            Alfa fica no campo enquanto você decide — use para preparar a captura sem perder o
            líder.
          </li>
          <li>
            <strong>Tauros no Vale do Safári é mais lento:</strong> o ciclo da planície é de ~45
            segundos (~{int(ALPHA_TAUROS_SAFARI_GROUPS_PER_HOUR)} manadas/hora), abaixo das ~103 de
            uma zona comum. A liderança de 100% continua valendo; o ritmo é que é menor.
          </li>
          <li>
            <strong>Nest Ball em Alfa de nível baixo:</strong> o multiplicador dela cresce quanto
            menor o nível, e Alfa de campo inicial nasce baixo — confira no checklist acima antes de
            gastar Ultra Ball.
          </li>
          <li>
            <strong>Alfa não foge em batalha:</strong> uma vez na luta, ele fica até o fim. O risco
            é derrubar sem querer ou ficar sem bola, não ele escapar.
          </li>
          <li>
            <strong>Nada aumenta o 1/25:</strong> sem amuleto, isca ou método que mude o sorteio, o
            ganho real é ver mais líderes por hora (patrulha de 3 zonas) e não perder o que aparecer
            (observar, sono noturno, checklist de bolas).
          </li>
        </ul>
      </section>

      <p className="odds-explain">
        <strong>Como reconhecer e capturar.</strong> O Alfa selvagem é sempre agressivo: a menos de
        6 metros ele encara você e grita, a etiqueta ALFA aparece até cerca de 22 metros e ele não
        foge — nem no campo, nem em batalha. Procure o corpo maior com aura vermelha antes de entrar
        na luta e, se precisar de tempo, abra o cartão de observação: ele pausa a visita e segura o
        Alfa. Na captura, a taxa base dele entra <strong>pela metade</strong> (piso 3): confira o
        checklist da espécie alvo acima ou a opção Pokémon Alfa na aba Captura. Exemplos de HP
        cheio: Wooper Alfa fica em cerca de 26% com Poké Ball, 44% com Ultra Ball e 59% com Net
        Ball; Tauros Alfa fica em cerca de 12% com Ultra Ball, subindo para cerca de 51% com HP em
        10% e sono.
      </p>

      <details className="odds-details">
        <summary>Todos os campos de manada e espécies que podem liderar (45 tabelas)</summary>
        <table className="odds-table">
          <caption>Campos de manada efetivos do PUE {ALPHA_TABLE_SOURCE.encounterVersion}</caption>
          <colgroup>
            <col style={{ width: '34%' }} />
            <col style={{ width: '10%' }} />
            <col style={{ width: '28%' }} />
            <col style={{ width: '28%' }} />
          </colgroup>
          <thead>
            <tr>
              <th scope="col">Campo</th>
              <th scope="col">Zonas</th>
              <th scope="col">De dia</th>
              <th scope="col">À noite</th>
            </tr>
          </thead>
          <tbody>
            {ALPHA_HORDE_TABLES.map((table) => {
              const names = (huntPeriod) =>
                alphaTableEntries(table, huntPeriod)
                  .map((entry) => pokemonById[entry.pokemonId]?.name ?? `#${entry.pokemonId}`)
                  .join(', ');
              return (
                <tr key={table.id}>
                  <th scope="row">
                    {table.place} <small>· {table.area}</small>
                    <span className="alpha-missing-links">
                      <AlphaMapLink tableId={table.id} />
                    </span>
                  </th>
                  <td>{int(table.zones)}</td>
                  <td>{names('dia') || '—'}</td>
                  <td>{names('noite') || '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </details>

      <p className="odds-note">
        <Info size={15} aria-hidden="true" /> Curiosidade rotulada: o Santuário Lunar, dungeon sob o
        Mt. Moon liberada com a Insígnia da Rocha e os Rockets do Mt. Moon resolvidos, tem um{' '}
        <strong>Geodude Alfa fixo de nível 28</strong> na última onda do Ninho — é encenação, com a
        captura desligada lá dentro, e não entra no ranking capturável acima.
      </p>

      <p className="odds-note">
        <Info size={15} aria-hidden="true" /> Como caçar: fique nos campos acima e conte{' '}
        <strong>manadas</strong>, não Pokémon individuais — só o líder rola o 1/25. O mecanismo, as
        tabelas e as zonas foram reverificados nos arquivos do PUE{' '}
        {ALPHA_TABLE_SOURCE.encounterVersion} em 20/12/2026: são {ALPHA_TABLE_SOURCE.herdZones}{' '}
        zonas com teto de manada em {ALPHA_TABLE_SOURCE.herdTables} tabelas, mas só{' '}
        {ALPHA_TABLE_SOURCE.effectiveTables} tabelas ({ALPHA_TABLE_SOURCE.effectiveZones} zonas) têm
        espécies de bando — nas demais nenhuma manada nasce. A liderança é o peso da espécie entre
        as entradas de manada do horário. No Safári, a sessão e a captura seguem as regras próprias
        do Safári.
      </p>
    </div>
  );
}

export default function OddsPage({
  initialTab = 'shiny',
  embedded = false,
  saveResumo = null,
  navigate,
} = {}) {
  const [tab, setTab] = useState(
    ['shiny', 'pesca', 'captura', 'alfa'].includes(initialTab) ? initialTab : 'shiny',
  );
  return (
    <section className="odds-page">
      {!embedded && (
        <div className="page-title">
          <div>
            <div className="eyebrow">FERRAMENTAS · PUE {PUE_VERSION}</div>
            <h1>Calculadora de odds</h1>
            <p>
              As chances reais do Project Ultimate Evolved {PUE_VERSION} — shiny, pesca, captura e
              Pokémon Alfa — com as fórmulas conferidas nos arquivos do jogo, sem chute.
            </p>
          </div>
        </div>
      )}
      <SectionTabs
        label="Calculadora de odds"
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'shiny', label: 'Shiny', icon: Sparkles },
          { id: 'pesca', label: 'Pesca', icon: Fish },
          { id: 'captura', label: 'Captura', icon: Target },
          { id: 'alfa', label: 'Alfa', icon: Crown },
        ]}
      >
        {tab === 'shiny' ? (
          <ShinyTab />
        ) : tab === 'pesca' ? (
          <FishingTab />
        ) : tab === 'alfa' ? (
          <AlphaTab saveResumo={saveResumo} navigate={navigate} />
        ) : (
          <CaptureTab />
        )}
      </SectionTabs>
    </section>
  );
}
