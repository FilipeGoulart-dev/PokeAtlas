import { useState } from 'react';
import { BookOpen, Calculator, Scale, Info, Swords } from 'lucide-react';
import { pokemonById as byId } from '../pokedex.js';
import PokemonOptions from '../components/PokemonOptions.jsx';
import PokemonSprite from '../components/PokemonSprite.jsx';
import PueBattleSimulator from '../components/PueBattleSimulator.jsx';
import SectionTabs from '../components/SectionTabs.jsx';
import PueCombatMechanics from './PueCombatMechanics.jsx';
import { typeNames, typeColors } from '../lib';
import { TYPES, attackMultiplier } from '../typeChart';
import TypeBadge from '../TypeBadge.jsx';
import { attackProfile, effectivenessLabel } from '../battleTools.js';
import { pueBattle } from '../pueBattle.js';
const multiplierText = (m) => `×${String(m).replace('.', ',')}`;

function PokemonSelect({ value, onChange, label }) {
  return (
    <label className="tool-select">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(Number(e.target.value))} aria-label={label}>
        <PokemonOptions />
      </select>
    </label>
  );
}

function TypeSelect({ value, onChange, label, allowNone = false }) {
  return (
    <label className="tool-select">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}>
        {allowNone && <option value="">Nenhum</option>}
        {TYPES.map((t) => (
          <option key={t} value={t}>
            {typeNames[t]}
          </option>
        ))}
      </select>
    </label>
  );
}

function TypeCalculator() {
  const [attack, setAttack] = useState('Electric');
  const [mode, setMode] = useState('pokemon');
  const [defenderId, setDefenderId] = useState(130);
  const [typeA, setTypeA] = useState('Water');
  const [typeB, setTypeB] = useState('Flying');
  const defenderTypes =
    mode === 'pokemon'
      ? byId[defenderId].types
      : [typeA, typeB].filter(Boolean).filter((t, i, a) => a.indexOf(t) === i);
  const m = attackMultiplier(attack, defenderTypes);
  const label = effectivenessLabel(m);
  const profile = attackProfile(attack);
  return (
    <div className="tool-panel">
      <div className="tool-controls">
        <TypeSelect label="Tipo do golpe" value={attack} onChange={setAttack} />
        <div className="segmented" role="radiogroup" aria-label="Defensor">
          <button
            className={mode === 'pokemon' ? 'active' : ''}
            aria-pressed={mode === 'pokemon'}
            onClick={() => setMode('pokemon')}
          >
            Pokémon
          </button>
          <button
            className={mode === 'types' ? 'active' : ''}
            aria-pressed={mode === 'types'}
            onClick={() => setMode('types')}
          >
            Tipos
          </button>
        </div>
        {mode === 'pokemon' ? (
          <PokemonSelect label="Pokémon defensor" value={defenderId} onChange={setDefenderId} />
        ) : (
          <>
            <TypeSelect label="Tipo 1" value={typeA} onChange={setTypeA} />
            <TypeSelect label="Tipo 2" value={typeB} onChange={setTypeB} allowNone />
          </>
        )}
      </div>
      <div className={`type-result tone-${label.tone}`} role="status" aria-live="polite">
        <div className="type-result-side">
          <TypeBadge type={attack} />
          <small>golpe</small>
        </div>
        <div className="type-result-center">
          <strong>{multiplierText(m)}</strong>
          <span>{label.text}</span>
        </div>
        <div className="type-result-side">
          {mode === 'pokemon' && <PokemonSprite id={defenderId} alt={byId[defenderId].name} />}
          <span className="type-row">
            {defenderTypes.map((t) => (
              <TypeBadge key={t} type={t} />
            ))}
          </span>
        </div>
      </div>
      <div className="attack-profile">
        <h3>Golpes de {typeNames[attack]} contra cada tipo</h3>
        <div className="profile-row">
          <span className="profile-label super">Super efetivo ×2</span>
          <div className="type-row wrap">
            {profile.super.length ? profile.super.map((t) => <TypeBadge key={t} type={t} />) : '—'}
          </div>
        </div>
        <div className="profile-row">
          <span className="profile-label weak">Pouco efetivo ×½</span>
          <div className="type-row wrap">
            {profile.weak.length ? profile.weak.map((t) => <TypeBadge key={t} type={t} />) : '—'}
          </div>
        </div>
        <div className="profile-row">
          <span className="profile-label immune">Não afeta ×0</span>
          <div className="type-row wrap">
            {profile.immune.length
              ? profile.immune.map((t) => <TypeBadge key={t} type={t} />)
              : '—'}
          </div>
        </div>
      </div>
      <details className="full-type-chart">
        <summary>Ver tabela completa de tipos (FR/LG + Fada)</summary>
        <div className="matrix-wrap">
          <table className="type-matrix chart">
            <caption className="sr-only">Linhas: tipo do golpe. Colunas: tipo do defensor.</caption>
            <thead>
              <tr>
                <th scope="col">Atq. \ Def.</th>
                {TYPES.map((t) => (
                  <th scope="col" key={t} title={typeNames[t]}>
                    <span className="chart-type" style={{ background: typeColors[t] }}>
                      {typeNames[t].slice(0, 3)}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {TYPES.map((atk) => (
                <tr key={atk}>
                  <th scope="row">
                    <span className="chart-type" style={{ background: typeColors[atk] }}>
                      {typeNames[atk].slice(0, 3)}
                    </span>
                  </th>
                  {TYPES.map((def) => {
                    const value = attackMultiplier(atk, [def]);
                    return (
                      <td
                        key={def}
                        className={`mult mult-${String(value).replace('.', '_')}`}
                        title={`${typeNames[atk]} → ${typeNames[def]}: ×${value}`}
                      >
                        {value === 1 ? '' : value === 0.5 ? '½' : value}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

const toolTabs = [
  { id: 'types', label: 'Calculadora de tipos', icon: Swords },
  { id: 'compare', label: 'Comparar e calcular dano', icon: Scale },
  { id: 'mechanics', label: 'Mecânicas do PUE', icon: BookOpen },
];

export default function BattleToolsPage() {
  const [tab, setTab] = useState(() =>
    window.location.hash === '#tools/mechanics' ? 'mechanics' : 'types',
  );
  return (
    <section className="tools-page">
      <div className="page-title">
        <div>
          <div className="eyebrow">DECIDA NO CALOR DA BATALHA</div>
          <h1>Ferramentas de batalha.</h1>
          <p>Calcule vantagens de tipo, compare Pokémon e estime o dano antes de atacar.</p>
        </div>
        <span className="reference-chip">
          <Calculator size={14} /> Dano do PUE {pueBattle.version}
        </span>
      </div>
      <SectionTabs label="Ferramentas" tabs={toolTabs} value={tab} onChange={setTab}>
        {tab === 'types' && (
          <>
            <TypeCalculator />
            <p className="source-note">
              <Info size={14} />
              Tabela de referência FR/LG + Fada. O simulador de dano usa a tabela do PUE.
            </p>
          </>
        )}
        {tab === 'compare' && <PueBattleSimulator />}
        {tab === 'mechanics' && <PueCombatMechanics />}
      </SectionTabs>
    </section>
  );
}
