import { useState } from 'react';
import { Egg, RotateCcw, Search } from 'lucide-react';
import { pokemon, pokemonById } from './pokedex.js';
import PokemonSprite from './components/PokemonSprite.jsx';
import { normalizeSearch, pad } from './lib.js';
import { breederMaxLevel, daycareSpecies, daycareStats, daycareVersion, simulateDaycare } from './pueDaycare.js';
import './daycare.css';

const catalogue = pokemon.filter(({ id }) => daycareSpecies[id]);
const defaultIVs = () => Object.fromEntries(daycareStats.map(([key]) => [key, '20']));
const percent = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 2 });
const oddsLabel = (chance) => percent.format(chance);

function StatChances({ stat }) {
  return (
    <article className="daycare-stat">
      <div className="daycare-stat-title">
        <h3>{stat.label}</h3>
        <span>IV atual {stat.parentIV}</span>
      </div>
      <dl className="daycare-odds">
        <div><dt>IV 31</dt><dd>{oddsLabel(stat.perfectChance)}</dd></div>
        <div><dt>Mesmo IV</dt><dd>{oddsLabel(stat.sameChance)}</dd></div>
        <div><dt>Maior</dt><dd>{oddsLabel(stat.higherChance)}</dd></div>
        <div><dt>Menor</dt><dd>{oddsLabel(stat.lowerChance)}</dd></div>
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

export function BreedingSimulatorPage({ onPokemon }) {
  const [selected, setSelected] = useState(6);
  const [ivs, setIvs] = useState(defaultIVs);
  const [level, setLevel] = useState(1);
  const [query, setQuery] = useState('');
  const term = normalizeSearch(query);
  const choices = term
    ? catalogue.filter(({ id, name }) => id === selected ||
        normalizeSearch(name).includes(term) ||
        String(id) === term.replace(/^#?0*/, ''))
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

  return (
    <section className="breeding-page daycare-page">
      <div className="page-title">
        <div>
          <div className="eyebrow">CRECHE DA ROTA 5</div>
          <h1>Simulador de PokeCriação.</h1>
          <p>Escolha o Pokémon depositado e veja o filhote e as chances de herança dos IVs.</p>
        </div>
        <span className="reference-chip"><Egg size={14} /> PUE {daycareVersion}</span>
      </div>

      <details className="guide-exploration">
        <summary>Como funciona a Creche no PUE 1.0.2</summary>
        <p>Deposite um macho e uma fêmea com grupo de ovo em comum, ou use Ditto com um
          Pokémon compatível. O filhote pertence à família da mãe ou à do outro Pokémon com Ditto.</p>
        <p>O primeiro ovo fica pronto em 1 a 3 dias de jogo para casais da mesma espécie e em
          2 a 4 dias para espécies diferentes ou com Ditto. Ele nasce no nível 5 após 1.280 passos.</p>
        <p>Cada IV é sorteado entre os dois pais e recebe uma pequena variação. A estimativa
          abaixo usa os IVs de um dos pais e os bônus do nível de Criador escolhido.</p>
      </details>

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
                <input aria-label="Buscar Pokémon" placeholder="Nome ou número" value={query}
                  onChange={(event) => setQuery(event.target.value)} />
              </label>
              <select aria-label="Pokémon depositado" value={selected}
                onChange={(event) => {
                  setSelected(Number(event.target.value));
                  setQuery('');
                }}>
                {choices.map(({ id, name }) => (
                  <option key={id} value={id}>#{pad(id)} {name}</option>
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
                <option key={i + 1} value={i + 1}>{i + 1}</option>
              ))}
            </select>
          </label>

          <fieldset className="daycare-iv-inputs">
            <legend>IVs do Pokémon · 0 a 31</legend>
            {daycareStats.map(([key, label]) => (
              <label key={key}>
                {label}
                <input type="number" min={0} max={31} step={1} value={ivs[key]} required
                  aria-label={'IV de ' + label}
                  aria-invalid={ivs[key] === '' || !Number.isInteger(numericIVs[key]) || numericIVs[key] < 0 || numericIVs[key] > 31}
                  onChange={(event) => setIvs({ ...ivs, [key]: event.target.value })} />
              </label>
            ))}
          </fieldset>
        </section>

        <section className="daycare-panel" aria-labelledby="daycare-egg-title">
          <h2 id="daycare-egg-title">Espécie do ovo</h2>
          <button className="daycare-egg" type="button" disabled={!egg.id}
            onClick={() => onPokemon(egg.id)}>
            {egg.id && <PokemonSprite id={egg.id} alt="" />}
            <span><strong>{egg.name}</strong><small>Nasce no nível 5</small></span>
          </button>
          <p>A Creche gera um ovo da forma base da linha evolutiva. São 1 a 3 dias do jogo para gerar o ovo e 1.280 passos com ele na equipe para chocar.</p>
          <p>O catálogo inclui espécies com cadastro nos arquivos do jogo. A disponibilidade de cada uma varia conforme a versão e o progresso.</p>
        </section>
      </div>

      <section aria-labelledby="daycare-chances-title" className="daycare-results">
        <h2 id="daycare-chances-title">Chances de herança</h2>
        {result ? (
          <>
            <p className="daycare-rule" role="status">
              {result.plan.perfect > 0
                ? 'IVs garantidos em 31: ' + result.plan.perfect
                  + (result.plan.above ? ' · Outros IVs com mínimo ' + result.minimumBoost + ': ' + result.plan.above : '')
                : 'Este nível de Criador não garante IVs mínimos.'}
              {' '}Os melhores IVs têm prioridade. Em caso de empate, o jogo sorteia quais recebem o bônus.
            </p>
            <div className="daycare-stats-grid">
              {result.stats.map((stat) => <StatChances key={stat.key} stat={stat} />)}
            </div>
          </>
        ) : <p role="status">Preencha os seis IVs com números inteiros de 0 a 31 para calcular as chances.</p>}
        <p className="daycare-source">Cada cartão mostra as chances daquele atributo. Os bônus garantidos são distribuídos entre os seis atributos do ovo.</p>
      </section>
    </section>
  );
}
