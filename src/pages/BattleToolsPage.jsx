import { useState } from 'react';
import { Calculator, ChevronRight, Info } from 'lucide-react';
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
import { BASE } from '../assetPath.js';
import { readBattleScenario } from '../battleScenario.js';
import { simulatorPlayerTeam } from '../savePersonal.js';
import './BattleToolsPage.css';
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
    <div className="tool-panel type-calculator">
      <div className="tool-controls">
        <div className="segmented" role="group" aria-label="Defensor">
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
        <TypeSelect label="Tipo do golpe" value={attack} onChange={setAttack} />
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
  {
    id: 'types',
    label: 'Calculadora de tipos',
    description: 'Vantagens, resistências e imunidades',
    art: ['art/145.png'],
  },
  {
    id: 'compare',
    label: 'Comparar e calcular dano',
    description: 'Atributos, golpes e dano estimado',
    art: ['art/9.png', 'art/6.png'],
  },
  {
    id: 'mechanics',
    label: 'Mecânicas do PUE',
    description: 'Esquiva, captura, PP e co-op',
    art: ['art/94.png', 'items/ultra-ball.png'],
  },
];

function BattleToolCard({ id, label, description, art }) {
  return (
    <span className={'battle-tool-card battle-tool-card-' + id}>
      <span className="battle-tool-art" aria-hidden="true">
        {art.map((asset) => (
          <img key={asset} src={BASE + asset} alt="" />
        ))}
      </span>
      <span className="battle-tool-caption">
        <strong>{label}</strong>
        <span>{description}</span>
      </span>
      <ChevronRight className="battle-tool-arrow" size={19} aria-hidden="true" />
    </span>
  );
}

export default function BattleToolsPage({
  route = window.location.hash.slice(1),
  saveResumo = null,
}) {
  const scenario = readBattleScenario(route);
  // Cenário da equipe real do save: a URL guarda só o índice do membro; os
  // dados (natureza/IVs/EVs) vêm do resumo local, nunca da URL compartilhável.
  const teamParam = route.startsWith('tools/compare?')
    ? new URLSearchParams(route.slice('tools/compare?'.length)).get('equipe')
    : null;
  const playerTeam = teamParam !== null ? simulatorPlayerTeam(saveResumo) : null;
  const requestedMember = Number(teamParam);
  const rawIndex =
    playerTeam?.members.findIndex((member) => member.index === requestedMember) ?? -1;
  const initialMember = playerTeam
    ? rawIndex >= 0
      ? rawIndex
      : Math.min(Math.max(0, Number(teamParam) || 0), playerTeam.members.length - 1)
    : 0;
  const [tab, setTab] = useState(() =>
    route === 'tools/mechanics'
      ? 'mechanics'
      : scenario || teamParam !== null || route === 'tools/compare'
        ? 'compare'
        : 'types',
  );
  return (
    <section className="tools-page">
      <div className="page-title">
        <div>
          <h1>Ferramentas de batalha.</h1>
          <p>Calcule vantagens de tipo, compare Pokémon e estime o dano antes de atacar.</p>
        </div>
        <span className="reference-chip">
          <Calculator size={14} /> Dano do PUE {pueBattle.version}
        </span>
      </div>
      <SectionTabs
        label="Ferramentas"
        tabs={toolTabs}
        value={tab}
        onChange={setTab}
        className="battle-tool-tabs"
        renderTab={(item) => <BattleToolCard {...item} />}
        keepMounted
        renderPanel={(id) => {
          if (id === 'compare')
            return (
              <PueBattleSimulator
                scenario={scenario}
                playerTeam={playerTeam}
                initialMember={initialMember}
                teamRequested={teamParam !== null}
              />
            );
          if (id === 'mechanics') return <PueCombatMechanics />;
          return (
            <>
              <TypeCalculator />
              <p className="source-note">
                <Info size={14} />
                Tabela de referência FR/LG + Fada. O simulador de dano usa a tabela do PUE.
              </p>
            </>
          );
        }}
      />
    </section>
  );
}
