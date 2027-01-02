import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronRight, Dna, Egg, RotateCcw, Search } from 'lucide-react';
import { pokemon, pokemonById } from './pokedex.js';
import PokemonSprite from './components/PokemonSprite.jsx';
import SectionTabs from './components/SectionTabs.jsx';
import { BASE } from './assetPath.js';
import { normalizeSearch, pad } from './lib.js';
import {
  daycareSpecies,
  daycareStats,
  daycareVersion,
  simulateDaycare,
} from './pueDaycare.js';
import { canBreed, defaultGender, gendersFor, pairCompatibility, QUALITY_PLANS } from './puePair.js';
import './daycare.css';

const EggPlannerPage = lazy(() => import('./pages/EggPlannerPage.jsx'));

const catalogue = pokemon.filter(({ id }) => daycareSpecies[id] && canBreed(id));
const genderLabels={female:'Fêmea',male:'Macho',genderless:'Sem sexo'};
const defaultIVs = () => Object.fromEntries(daycareStats.map(([key]) => [key, '20']));
const percent = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 2 });
const oddsLabel = (chance) => percent.format(chance);
const invalidIVs = 'Preencha os doze IVs dos dois Pokémon com números inteiros de 0 a 31.';

const daycareTabs = [
  {
    id: 'simulator',
    label: 'Simulador',
    description: 'Casal e espécie do ovo',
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
      <h2 className="daycare-guide-title">Como funciona a Creche no PUE {daycareVersion}</h2>
      <div className="daycare-guide-grid">
        <section className="daycare-panel">
          <h3>
            <img src={BASE + 'daycare/ditto.png'} alt="" />
            Pokémon compatíveis
          </h3>
          <p>
            Deposite um macho e uma fêmea com grupo de ovo em comum ou use Ditto com um Pokémon
            compatível. O filhote pertence à família da fêmea ou à do outro Pokémon com Ditto.
            Lendários, míticos, bebês e espécies do grupo Sem ovos não geram ovos, nem com Ditto; dois Ditto também não.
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
              <dd>1.280 passos (referência histórica)</dd>
            </div>
          </dl>
          <p>Na referência anterior, o filhote nasce no nível 5. A fila guarda até cinco ovos e para de contar quando cheia; após recolher um, o casal volta a produzir. Um dia do jogo equivale a 72 minutos jogados.</p>
        </section>
        <section className="daycare-panel">
          <h3>
            <img src={BASE + 'daycare/potential.png'} alt="" />
            Herança e nível de Criador
          </h3>
          <p>
            Cada IV é sorteado independentemente entre os dois pais e recebe a variação do jogo. A simulação usa os doze IVs e os planos de talento. Com bônus, a distribuição por prioridade é uma hipótese histórica, não uma confirmação do código interno atual.
          </p>
        </section>
        <section className="daycare-panel">
          <h3>Natureza, habilidade e Pokébola</h3>
          <p>Natureza Herdada usa a natureza da fêmea (com Ditto, do outro Pokémon). Everstone prevalece; duas pedras sorteiam entre os portadores. Golpe de Herança escolhe o primeiro golpe conhecido elegível da mãe, depois do pai.</p>
          <p>A Habilidade Oculta da fêmea ou do parceiro de Ditto tem 60% de chance de passar, quando o filhote possui oculta. A bola vem da fêmea ou do parceiro de Ditto; com a mesma espécie, sorteia entre as duas. Master Ball vira Pokébola. A versão 1.4 registra a genealogia do casal.</p>
        </section>
      </div>
    </>
  );
}

function DaycareRule({ result, compatible = true, detailed = false }) {
  return (
    <p className="daycare-rule" role="status">
      {!result ? (
        compatible ? invalidIVs : 'Este casal não gera ovo. Confira espécies e sexos.'
      ) : (
        <>
          {result.plan.perfect > 0
            ? 'IVs garantidos em 31: ' +
              result.plan.perfect +
              (result.plan.above
                ? ' · Outros IVs com mínimo ' + result.minimumBoost + ': ' + result.plan.above
                : '')
            : 'Sem talento de qualidade, não há IVs mínimos garantidos.'}
          {result.conditionalRank && !detailed && ' Distribuição por atributo estimada.'}
          {detailed &&
            (result.plan.perfect > 0 || result.plan.above > 0) &&
            ' Estimativa condicional: o modelo histórico prioriza os IVs herdados mais altos e divide empates igualmente. A implementação interna atual não foi reconfirmada.'}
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
        <span>IV A {stat.parentIV} · IV B {stat.partnerIV}</span>
      </div>
      <dl className="daycare-odds">
        <div>
          <dt>IV 31</dt>
          <dd>{oddsLabel(stat.perfectChance)}</dd>
        </div>
        <div>
          <dt>Igual ao IV A</dt>
          <dd>{oddsLabel(stat.sameChance)}</dd>
        </div>
        <div>
          <dt>Maior que IV A</dt>
          <dd>{oddsLabel(stat.higherChance)}</dd>
        </div>
        <div>
          <dt>Menor que IV A</dt>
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
    canBreed(initialPokemon) && daycareSpecies[initialPokemon] && pokemonById[initialPokemon] ? initialPokemon : 6,
  );
  const [partner, setPartner] = useState(132);
  const [genderA, setGenderA] = useState(()=>defaultGender(selected,'female'));
  const [genderB, setGenderB] = useState('genderless');
  const [ivs, setIvs] = useState(defaultIVs);
  const [partnerIVs,setPartnerIVs] = useState(defaultIVs);
  const [quality,setQuality]=useState('none');
  const [query, setQuery] = useState('');
  const [partnerQuery,setPartnerQuery]=useState('');
  const filter=(q,id)=>{const term=normalizeSearch(q);return term?catalogue.filter(p=>p.id===id||normalizeSearch(p.name).includes(term)||String(p.id)===term.replace(/^#?0*/,'')):catalogue;};
  const choices=filter(query,selected),partnerChoices=filter(partnerQuery,partner);
  const numeric=(values)=>Object.fromEntries(Object.entries(values).map(([key,value])=>[key,value===''?NaN:Number(value)]));
  const numericIVs=numeric(ivs), numericPartnerIVs=numeric(partnerIVs);
  const pair=pairCompatibility(selected,partner,genderA,genderB);
  const result=simulateDaycare({parentAId:selected,parentBId:partner,parentAGender:genderA,parentBGender:genderB,parentAIVs:numericIVs,parentBIVs:numericPartnerIVs,quality});
  const deposited=pokemonById[selected], other=pokemonById[partner];
  const reset=()=>{
    setSelected(6);setPartner(132);setGenderA('female');setGenderB('genderless');
    setIvs(defaultIVs());setPartnerIVs(defaultIVs());setQuality('none');setQuery('');setPartnerQuery('');
  };
  const parentPanel=(label,id,gender,setGender,options,q,setQ,onChange,values,setValues,numbers)=>(
    <>
      <div className="daycare-parent">
        <PokemonSprite id={id} alt={pokemonById[id].name}/>
        <div>
          <label className="daycare-search"><Search size={16} aria-hidden="true"/><input aria-label={'Buscar Pokémon '+label} placeholder="Nome ou número" value={q} onChange={e=>setQ(e.target.value)}/></label>
          <select aria-label={'Pokémon '+label} value={id} onChange={e=>onChange(Number(e.target.value))}>
            {options.map(({id,name})=><option key={id} value={id}>#{pad(id)} {name}</option>)}
          </select>
          <label>Sexo <select aria-label={'Sexo '+label} value={gender} onChange={e=>setGender(e.target.value)}>
            {gendersFor(id).map(g=><option key={g} value={g}>{genderLabels[g]}</option>)}
          </select></label>
        </div>
      </div>
      <fieldset className="daycare-iv-inputs">
        <legend>{'IVs do Pokémon '+label+' · 0 a 31'}</legend>
        {daycareStats.map(([key,stat])=><label key={key}>{stat}<input type="number" min={0} max={31} step={1} value={values[key]} required aria-label={'IV '+label+' de '+stat}
          aria-invalid={!Number.isInteger(numbers[key])||numbers[key]<0||numbers[key]>31} onChange={e=>setValues({...values,[key]:e.target.value})}/></label>)}
      </fieldset>
    </>
  );

  function openTab(next) {
    setTab(next);
    pageRef.current?.querySelector(`[role="tab"][data-tab-id="${next}"]`)?.focus();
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
                <h2 id="daycare-input-title">Pokémon do casal</h2>
                <button type="button" className="text-button" onClick={reset}><RotateCcw size={14} /> Restaurar exemplo</button>
              </div>
              {parentPanel('A',selected,genderA,setGenderA,choices,query,setQuery,id=>{setSelected(id);setGenderA(defaultGender(id,'female'));setQuery('');},ivs,setIvs,numericIVs)}
              {parentPanel('B',partner,genderB,setGenderB,partnerChoices,partnerQuery,setPartnerQuery,id=>{setPartner(id);setGenderB(defaultGender(id,'male'));setPartnerQuery('');},partnerIVs,setPartnerIVs,numericPartnerIVs)}
              <label className="daycare-level">Talento de qualidade
                <select value={quality} onChange={e=>setQuality(e.target.value)}>{Object.entries(QUALITY_PLANS).map(([id,plan])=><option key={id} value={id}>{plan.label}</option>)}</select>
              </label>
            </section>

            <section className="daycare-panel" aria-labelledby="daycare-egg-title">
              <h2 id="daycare-egg-title">Espécie do ovo</h2>
              {result?.eggs.map(egg=>(
                <button key={egg.id} className="daycare-egg" type="button" onClick={()=>onPokemon?.(egg.id)}>
                  <PokemonSprite id={egg.id} alt=""/><span><strong>{egg.name}</strong><small>{result.eggs.length>1?'50% dos ovos · ':''}Nível 5 (referência histórica)</small></span><ChevronRight size={18} aria-hidden="true"/>
                </button>
              ))}
              {result?.eggs.length===1&&onRecordHatch&&<button type="button" className="daycare-action" onClick={()=>onRecordHatch(result.eggs[0].id)}><Egg size={16}/> Registrar eclosão no diário</button>}
              <DaycareRule result={result} compatible={pair.compatible===true}/>
              <button
                type="button"
                className="daycare-action"
                onClick={() => {
                  setPlannerTarget(pair.determinerId || selected);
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
                  {deposited.name} + {other.name} · {result?.eggs.map(egg=>egg.name).join(' / ')??'—'} · {QUALITY_PLANS[quality].label}
                </p>
                <DaycareRule result={result} compatible={pair.compatible===true} detailed />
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
                  distribuídos entre os seis atributos do ovo. Comparações de maior, menor e igual usam o IV do Pokémon A.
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
