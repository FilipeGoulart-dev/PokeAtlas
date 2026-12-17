import { useState } from 'react';
import JourneySection from '../components/JourneySection.jsx';
import { useSaved } from '../hooks/useSaved.js';
import {
  captureContests,
  contestResult,
  eligibleContestSpecies,
  miningItems,
  miningResult,
  removeTalentRank,
  sanitizeTalentRanks,
  talentBlock,
  talentEffect,
  talentPoints,
  talentTrees,
  treePoints,
} from '../pueJourneyTools.js';

const pointsFormat = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });
const percent = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 2 });
const estimatedChance = (value) => (value >= 0.99995 ? 'mais de 99,99%' : percent.format(value));
const money = new Intl.NumberFormat('pt-BR');

function NumberField({ label, value, setValue, min, max }) {
  return (
    <label className="tool-select">
      <span>{label}</span>
      <input
        type="number"
        min={min}
        max={max}
        step="1"
        inputMode="numeric"
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
    </label>
  );
}

function sanitizeLevel(value) {
  const level = Number(value);
  return Number.isInteger(level) && level >= 1 && level <= 50 ? String(level) : '12';
}

export function TalentPlanner() {
  const [ranks, setRanks] = useSaved('pokeatlas-pue-talents', {}, sanitizeTalentRanks);
  const [savedLevel, setSavedLevel] = useSaved('pokeatlas-pue-talents-level', '12', sanitizeLevel);
  const [level, setLevel] = useState(savedLevel);
  const [treeName, setTree] = useState('Desafiante');
  const [alreadyReset, setAlreadyReset] = useState(false);
  const tree = talentTrees[treeName];
  const spent = talentPoints(ranks);
  const trainerLevel = Number(level);
  const validLevel = Number.isInteger(trainerLevel) && trainerLevel >= 1 && trainerLevel <= 50;
  const remaining = validLevel ? trainerLevel - spent : 0;

  function changeLevel(value) {
    setLevel(value);
    const next = Number(value);
    if (Number.isInteger(next) && next >= 1 && next <= 50) setSavedLevel(String(next));
  }

  return (
    <JourneySection id="journey-planejador-talentos" title="Planejador de talentos">
      <p>
        Distribua um ponto por nível entre as três árvores. A distribuição fica salva neste
        navegador.
      </p>
      <div className="guide-tool-inputs">
        <NumberField
          label="Nível de Treinador"
          value={level}
          setValue={changeLevel}
          min={1}
          max={50}
        />
        <label className="tool-select">
          <span>Árvore de talentos</span>
          <select value={treeName} onChange={(event) => setTree(event.target.value)}>
            {Object.entries(talentTrees).map(([name, entries]) => (
              <option key={name} value={name}>
                {name} · {treePoints(entries, ranks)}/25
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="guide-tool-result" aria-live="polite">
        <strong>{spent} pontos gastos</strong>
        {' · '}
        {validLevel
          ? remaining >= 0
            ? remaining + ' pontos disponíveis'
            : 'Excede o orçamento em ' + -remaining + ' pontos'
          : 'Informe um nível de 1 a 50.'}
      </p>
      <ul className="talent-planner-list">
        {tree.map((talent) => {
          const rank = ranks[talent.id] || 0;
          const block = validLevel
            ? talentBlock(talent, tree, ranks, remaining)
            : 'Informe um nível válido.';
          const reduced = removeTalentRank(talent, tree, ranks);
          return (
            <li key={talent.id} className="talent-planner-row">
              <div>
                <strong>{talent.name}</strong>
                <span>
                  Faixa {talent.tier} · {talent.cost} {talent.cost === 1 ? 'ponto' : 'pontos'} por
                  nível
                </span>
                <p>{talentEffect(talent, rank)}</p>
                {block && <small>{block}</small>}
              </div>
              <div className="talent-planner-stepper">
                <button
                  type="button"
                  className="secondary-button"
                  aria-label={'Remover nível de ' + talent.name}
                  disabled={!reduced}
                  onClick={() => setRanks(reduced)}
                >
                  −
                </button>
                <span aria-label={'Nível de ' + talent.name}>
                  {rank}/{talent.max}
                </span>
                <button
                  type="button"
                  className="secondary-button"
                  aria-label={'Adicionar nível de ' + talent.name}
                  disabled={Boolean(block)}
                  onClick={() => setRanks({ ...ranks, [talent.id]: rank + 1 })}
                >
                  +
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      <p>
        Para retirar pontos que sustentam uma faixa ou requisito, remova primeiro os talentos que
        dependem deles.
      </p>
      <label className="guide-tool-check">
        <input
          type="checkbox"
          checked={alreadyReset}
          onChange={(event) => setAlreadyReset(event.target.checked)}
        />
        Já usei a redistribuição gratuita no jogo
      </label>
      <p>
        Custo de redistribuição no jogo:{' '}
        <strong>
          {alreadyReset ? '₽' + money.format(spent * 1000) : 'grátis na primeira vez'}
        </strong>
        .
      </p>
      <button
        type="button"
        className="secondary-button"
        disabled={spent === 0}
        onClick={() => setRanks({})}
      >
        Zerar distribuição
      </button>
    </JourneySection>
  );
}

export function CaptureContestCalculator() {
  const [type, setType] = useState('bug');
  const [species, setSpecies] = useState('');
  const [level, setLevel] = useState('10');
  const [shiny, setShiny] = useState(false);
  const result = contestResult(type, species, Number(level), shiny);

  return (
    <JourneySection id="journey-calculadora-captura" title="Calculadora do Concurso de Captura">
      <p>
        Escolha o Pokémon capturado entre as espécies do tipo registradas no guia. A pontuação usa a
        taxa de captura do PUE, o nível e um bônus de 50 pontos para Shiny.
      </p>
      <div className="guide-tool-inputs">
        <label className="tool-select">
          <span>Concurso</span>
          <select
            value={type}
            onChange={(event) => {
              setType(event.target.value);
              setSpecies('');
            }}
          >
            {Object.entries(captureContests).map(([key, { name }]) => (
              <option key={key} value={key}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label className="tool-select">
          <span>Espécie no concurso</span>
          <select value={species} onChange={(event) => setSpecies(event.target.value)}>
            <option value="">Selecione um Pokémon</option>
            {eligibleContestSpecies[type].map(({ name, slug }) => (
              <option key={slug} value={slug}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <NumberField label="Nível do Pokémon" value={level} setValue={setLevel} min={1} max={100} />
      </div>
      <label className="guide-tool-check">
        <input
          type="checkbox"
          checked={shiny}
          onChange={(event) => setShiny(event.target.checked)}
        />
        Pokémon Shiny
      </label>
      <div className="guide-tool-result" aria-live="polite">
        {result ? (
          <>
            <p>
              <strong>{pointsFormat.format(result.points)} pontos</strong> · taxa de captura da
              espécie {result.catchRate}/255
            </p>
            <p>
              Prêmio a partir de {result.minimum} ponto{result.minimum === 1 ? '' : 's'}:{' '}
              {result.prize}.
            </p>
            {result.firstPrize && <p>Recompensa única da faixa mais alta: {result.firstPrize}.</p>}
          </>
        ) : (
          <p>Escolha uma espécie e informe um nível de 1 a 100.</p>
        )}
      </div>
    </JourneySection>
  );
}

export function MiningPlanner() {
  const [item, setItem] = useState('Fire Stone');
  const [quarry, setQuarry] = useState('5');
  const [cave, setCave] = useState('8');
  const result =
    quarry !== '' && cave !== '' ? miningResult(item, Number(quarry), Number(cave)) : null;

  return (
    <JourneySection id="journey-planejador-mineracao" title="Planejador de mineração">
      <p>
        Compare a Pedreira Velha de Pewter com os veios de caverna das Rotas 3 e 4. As estimativas
        tratam cada veio como uma tentativa independente.
      </p>
      <div className="guide-tool-inputs">
        <label className="tool-select">
          <span>Item desejado</span>
          <select value={item} onChange={(event) => setItem(event.target.value)}>
            {miningItems.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
        <NumberField
          label="Veios da Pedreira Velha"
          value={quarry}
          setValue={setQuarry}
          min={0}
          max={999}
        />
        <NumberField label="Veios de caverna" value={cave} setValue={setCave} min={0} max={999} />
      </div>
      <div className="guide-tool-result" aria-live="polite">
        {result ? (
          <>
            <p>
              <strong>{estimatedChance(result.total)}</strong> de chance de encontrar pelo menos um{' '}
              {item} no plano.
            </p>
            <p>
              {result.quarry === result.cave
                ? 'As duas áreas têm a mesma chance por veio.'
                : 'Maior chance por veio: ' +
                  (result.quarry > result.cave ? 'Pedreira Velha.' : 'veios de caverna.')}
            </p>
            <ul>
              <li>
                Pedreira Velha ·{' '}
                {result.quarry
                  ? percent.format(result.quarry / 100) +
                    ' por veio, ' +
                    estimatedChance(result.quarryChance) +
                    ' no plano'
                  : 'item fora da tabela'}
              </li>
              <li>
                Caverna ·{' '}
                {result.cave
                  ? percent.format(result.cave / 100) +
                    ' por veio, ' +
                    estimatedChance(result.caveChance) +
                    ' no plano'
                  : 'item fora da tabela'}
              </li>
            </ul>
          </>
        ) : (
          <p>Informe uma quantidade inteira de 0 a 999 para cada local.</p>
        )}
      </div>
    </JourneySection>
  );
}
