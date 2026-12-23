import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronRight, Dna, Egg, RotateCcw, Search } from 'lucide-react';
import { pokemon, pokemonById } from './pokedex.js';
import PokemonSprite from './components/PokemonSprite.jsx';
import SectionTabs from './components/SectionTabs.jsx';
import { BASE } from './assetPath.js';
import release from './data/pue-release.json' with { type: 'json' };
import { normalizeSearch, pad } from './lib.js';
import {
  breederMaxLevel,
  daycareSpecies,
  daycareStats,
  daycareVersion,
  simulateDaycare,
} from './pueDaycare.js';
import './daycare.css';

const EggPlannerPage = lazy(() => import('./pages/EggPlannerPage.jsx'));

const catalogue = pokemon.filter(({ id }) => daycareSpecies[id]);
const defaultIVs = () => Object.fromEntries(daycareStats.map(([key]) => [key, '20']));
const percent = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 2 });
const oddsLabel = (chance) => percent.format(chance);
const invalidIVs = 'Preencha os seis IVs com números inteiros de 0 a 31 para calcular as chances.';

const daycareTabs = [
  {
    id: 'simulator',
    label: 'Simulador',
    description: 'Pokémon depositado e espécie do ovo',
    art: 'ditto.png',
    icon: Egg,
  },
  {
    id: 'inheritance',
    label: 'Herança de IVs',
    description: 'Chances por atributo e bônus de Criador',
    icon: Dna,
  },
  {
    id: 'planner',
    label: 'Planejador de ovos',
    description: 'Casal, filhote e Habilidade Oculta',
    art: 'egg.png',
  },
  {
    id: 'guide',
    label: 'Guia da Creche',
    description: 'Compatibilidade, ovos e eclosão',
    art: 'chansey.png',
  },
];

function DaycareTabCard({ id, label, description, art, icon: Icon }) {
  return (
    <span className={'daycare-tab-card daycare-tab-' + id}>
      <span className="daycare-tab-art" aria-hidden="true">
        {art && <img src={BASE + 'daycare/' + art} alt="" />}
        {Icon && (
          <span className="daycare-tab-symbol">
            <Icon aria-hidden="true" />
          </span>
        )}
      </span>
      <span className="daycare-tab-label">
        <strong>{label}</strong>
        <span>{description}</span>
      </span>
      <ChevronRight className="daycare-tab-arrow" size={18} aria-hidden="true" />
    </span>
  );
}

function DaycareGuide() {
  return (
    <>
      <h2 className="daycare-guide-title">Como funciona a Creche no PUE {release.guideVersion}</h2>
      <div className="daycare-guide-grid">
        <section className="daycare-panel">
          <h3>
            <img src={BASE + 'daycare/ditto.png'} alt="" />
            Pokémon compatíveis
          </h3>
          <p>
            Deposite um macho e uma fêmea com grupo de ovo em comum ou use Ditto com um Pokémon
            compatível. O filhote pertence à família da mãe ou à do outro Pokémon com Ditto.
          </p>
        </section>
        <section className="daycare-panel">
          <h3>
            <img src={BASE + 'daycare/egg.png'} alt="" />
            Do ovo à eclosão
          </h3>
          <dl className="daycare-timing">
            <div>
              <dt>Mesma espécie</dt>
              <dd>0,5 a 1 dia de jogo</dd>
            </div>
            <div>
              <dt>Espécies diferentes ou Ditto</dt>
              <dd>0,75 a 1,25 dia de jogo</dd>
            </div>
            <div>
              <dt>Para chocar na equipe</dt>
              <dd>1.280 passos</dd>
            </div>
          </dl>
          <p>O filhote nasce no nível 5.</p>
        </section>
        <section className="daycare-panel">
          <h3>
            <img src={BASE + 'daycare/potential.png'} alt="" />
            Herança e nível de Criador
          </h3>
          <p>
            Cada IV é sorteado entre os dois pais e recebe uma pequena variação. O simulador estima
            as chances com os IVs de um dos pais e os bônus do nível de Criador escolhido.
          </p>
        </section>
      </div>
    </>
  );
}

function DaycareRule({ result, detailed = false }) {
  return (
    <p className="daycare-rule" role="status">
      {!result ? (
        invalidIVs
      ) : (
        <>
          {result.plan.perfect > 0
            ? 'IVs garantidos em 31: ' +
              result.plan.perfect +
              (result.plan.above
                ? ' · Outros IVs com mínimo ' + result.minimumBoost + ': ' + result.plan.above
                : '')
            : 'Este nível de Criador não garante IVs mínimos.'}
          {detailed &&
            (result.plan.perfect > 0 || result.plan.above > 0) &&
            ' Os melhores IVs têm prioridade. Em caso de empate, o jogo sorteia quais recebem o bônus.'}
        </>
      )}
    </p>
  );
}

function StatChances({ stat }) {
  return (
    <article className="daycare-stat">
      <div className="daycare-stat-title">
        <h3>{stat.label}</h3>
        <span>IV atual {stat.parentIV}</span>
      </div>
      <dl className="daycare-odds">
        <div>
          <dt>IV 31</dt>
          <dd>{oddsLabel(stat.perfectChance)}</dd>
        </div>
        <div>
          <dt>Mesmo IV</dt>
          <dd>{oddsLabel(stat.sameChance)}</dd>
        </div>
        <div>
          <dt>Maior</dt>
          <dd>{oddsLabel(stat.higherChance)}</dd>
        </div>
        <div>
          <dt>Menor</dt>
          <dd>{oddsLabel(stat.lowerChance)}</dd>
        </div>
      </dl>
      <details>
        <summary>Distribuição dos IVs</summary>
        <ul className="daycare-dist">
          {stat.outcomes.map(({ iv, probability }) => (
            <li key={iv}>
              <span>IV {iv}</span>
              <meter min={0} max={1} value={probability} aria-label={'Chance de IV ' + iv} />
              <strong>{oddsLabel(probability)}</strong>
            </li>
          ))}
        </ul>
      </details>
    </article>
  );
}

export function BreedingSimulatorPage({
  onPokemon,
  initialPokemon,
  onRecordHatch,
  initialTab = 'simulator',
  initialSection = null,
  eggTarget = null,
  navigate,
}) {
  // A antiga aba 'groups' foi unificada ao Planejador: quem chega pela
  // rota #breeding/grupos cai no Planejador, na seção de referência.
  const normalizeTab = (value) => (value === 'groups' ? 'planner' : value);
  const [tab, setTab] = useState(() => normalizeTab(initialTab));
  const [plannerTarget, setPlannerTarget] = useState(eggTarget);
  useEffect(() => {
    setTab(normalizeTab(initialTab));
    if (eggTarget) setPlannerTarget(eggTarget);
  }, [initialTab, eggTarget]);
  const pageRef = useRef(null);
  const groupsScrolledRef = useRef(false);
  useEffect(() => {
    if (initialSection !== 'groups' || tab !== 'planner' || groupsScrolledRef.current)
      return undefined;
    const timer = setInterval(() => {
      const target = document.getElementById('grupos-de-ovo');
      if (target) {
        groupsScrolledRef.current = true;
        target.scrollIntoView({ block: 'start' });
        clearInterval(timer);
      }
    }, 150);
    const stop = setTimeout(() => clearInterval(timer), 5000);
    return () => {
      clearInterval(timer);
      clearTimeout(stop);
    };
  }, [initialSection, tab]);
  const [selected, setSelected] = useState(() =>
    daycareSpecies[initialPokemon] && pokemonById[initialPokemon] ? initialPokemon : 6,
  );
  const [ivs, setIvs] = useState(defaultIVs);
  const [level, setLevel] = useState(1);
  const [query, setQuery] = useState('');
  const term = normalizeSearch(query);
  const choices = term
    ? catalogue.filter(
        ({ id, name }) =>
          id === selected ||
          normalizeSearch(name).includes(term) ||
          String(id) === term.replace(/^#?0*/, ''),
      )
    : catalogue;
  const numericIVs = Object.fromEntries(
    Object.entries(ivs).map(([key, value]) => [key, value === '' ? NaN : Number(value)]),
  );
  const result = simulateDaycare(selected, numericIVs, level);
  const deposited = pokemonById[selected];
  const egg = daycareSpecies[selected];
  const reset = () => {
    setSelected(6);
    setIvs(defaultIVs());
    setLevel(1);
    setQuery('');
  };

  function openTab(next) {
    const { label } = daycareTabs.find(({ id }) => id === next);
    setTab(next);
    pageRef.current?.querySelector('[role="tab"][aria-label="' + label + '"]')?.focus();
  }

  return (
    <section className="breeding-page daycare-page" ref={pageRef}>
      <div className="page-title">
        <div>
          <div className="eyebrow">CRECHE DA ROTA 5</div>
          <h1>PokeCriação.</h1>
          <p>Simule a Creche, planeje o casal e a Habilidade Oculta e calcule a herança dos IVs.</p>
        </div>
        <span className="reference-chip">
          <Egg size={14} /> Modelo PUE {daycareVersion}
        </span>
      </div>

      <SectionTabs
        label="Funções do PokeCriação"
        tabs={daycareTabs}
        value={tab}
        onChange={setTab}
        className="daycare-tabs"
        renderTab={(item) => <DaycareTabCard {...item} />}
      >
        {tab === 'simulator' && (
          <div className="daycare-layout">
            <section className="daycare-panel" aria-labelledby="daycare-input-title">
              <div className="daycare-panel-heading">
                <h2 id="daycare-input-title">Pokémon depositado</h2>
                <button type="button" className="text-button" onClick={reset}>
                  <RotateCcw size={14} /> Restaurar exemplo
                </button>
              </div>
              <div className="daycare-parent">
                <PokemonSprite id={selected} alt={deposited.name} />
                <div>
                  <label className="daycare-search">
                    <Search size={16} aria-hidden="true" />
                    <input
                      aria-label="Buscar Pokémon"
                      placeholder="Nome ou número"
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                    />
                  </label>
                  <select
                    aria-label="Pokémon depositado"
                    value={selected}
                    onChange={(event) => {
                      setSelected(Number(event.target.value));
                      setQuery('');
                    }}
                  >
                    {choices.map(({ id, name }) => (
                      <option key={id} value={id}>
                        #{pad(id)} {name}
                      </option>
                    ))}
                  </select>
                  {term && !choices.some(({ id }) => id !== selected) && (
                    <small role="status">Nenhuma outra espécie encontrada.</small>
                  )}
                </div>
              </div>

              <label className="daycare-level">
                Nível de Criador
                <select value={level} onChange={(event) => setLevel(Number(event.target.value))}>
                  {Array.from({ length: breederMaxLevel }, (_, i) => (
                    <option key={i + 1} value={i + 1}>
                      {i + 1}
                    </option>
                  ))}
                </select>
              </label>

              <fieldset className="daycare-iv-inputs">
                <legend>IVs do Pokémon · 0 a 31</legend>
                {daycareStats.map(([key, label]) => (
                  <label key={key}>
                    {label}
                    <input
                      type="number"
                      min={0}
                      max={31}
                      step={1}
                      value={ivs[key]}
                      required
                      aria-label={'IV de ' + label}
                      aria-invalid={
                        ivs[key] === '' ||
                        !Number.isInteger(numericIVs[key]) ||
                        numericIVs[key] < 0 ||
                        numericIVs[key] > 31
                      }
                      onChange={(event) => setIvs({ ...ivs, [key]: event.target.value })}
                    />
                  </label>
                ))}
              </fieldset>
            </section>

            <section className="daycare-panel" aria-labelledby="daycare-egg-title">
              <h2 id="daycare-egg-title">Espécie do ovo</h2>
              <button
                className="daycare-egg"
                type="button"
                disabled={!egg.id}
                onClick={() => onPokemon(egg.id)}
              >
                {egg.id && <PokemonSprite id={egg.id} alt="" />}
                <span>
                  <strong>{egg.name}</strong>
                  <small>Nasce no nível 5</small>
                </span>
                <ChevronRight size={18} aria-hidden="true" />
              </button>
              <p>
                O catálogo inclui espécies com cadastro nos arquivos do jogo. A disponibilidade de
                cada uma varia conforme a versão e o progresso.
              </p>
              {egg.id && onRecordHatch && (
                <button
                  type="button"
                  className="daycare-action"
                  onClick={() => onRecordHatch(egg.id)}
                >
                  <Egg size={16} /> Registrar eclosão no diário
                </button>
              )}
              <DaycareRule result={result} />
              <button
                type="button"
                className="daycare-action"
                onClick={() => {
                  setPlannerTarget(selected);
                  openTab('planner');
                }}
              >
                Planejar casal e Habilidade Oculta <ArrowRight size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="daycare-action"
                onClick={() => openTab('inheritance')}
              >
                Ver chances de herança <ArrowRight size={16} aria-hidden="true" />
              </button>
            </section>
          </div>
        )}
        {tab === 'inheritance' && (
          <section aria-labelledby="daycare-chances-title" className="daycare-results">
            <div className="daycare-panel daycare-result-overview">
              <div>
                <h2 id="daycare-chances-title">Chances de herança</h2>
                <p>
                  {deposited.name} · Ovo de {egg.name} · Nível de Criador {level}
                </p>
                <DaycareRule result={result} detailed />
              </div>
              <button type="button" className="daycare-action" onClick={() => openTab('simulator')}>
                Editar simulação
              </button>
            </div>
            {result && (
              <>
                <div className="daycare-stats-grid">
                  {result.stats.map((stat) => (
                    <StatChances key={stat.key} stat={stat} />
                  ))}
                </div>
                <p className="daycare-source">
                  Cada cartão mostra as chances daquele atributo. Os bônus garantidos são
                  distribuídos entre os seis atributos do ovo.
                </p>
              </>
            )}
          </section>
        )}
        {tab === 'planner' && (
          <Suspense fallback={<p role="status">Carregando planejador de ovos…</p>}>
            <EggPlannerPage
              key={plannerTarget || 'planner'}
              embedded
              initialTarget={plannerTarget}
              navigate={navigate}
              onPokemon={onPokemon}
            />
          </Suspense>
        )}
        {tab === 'guide' && <DaycareGuide />}
      </SectionTabs>
    </section>
  );
}
