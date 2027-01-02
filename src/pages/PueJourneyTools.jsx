import { useState } from 'react';
import { getStoredLang } from '../i18n.js';
import JourneySection from '../components/JourneySection.jsx';
import {
  captureContests,
  contestResult,
  eligibleContestSpecies,
  miningItems,
  miningResult,
  removeTalentRank,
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

function NumberField({ label, value, setValue, min, max, placeholder }) {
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
        placeholder={placeholder}
        onChange={(event) => setValue(event.target.value)}
      />
    </label>
  );
}

export function TalentPlanner({ plan, saveResumo = null }) {
  const {
    ranks = {},
    setRanks = () => {},
    source = 'auto',
    current = { ranks: {}, spentTotal: 0, spentByTree: {}, unknown: [] },
    applySaveRanks,
    applyManualRanks,
    manualRanks = null,
    level = '12',
    setLevel = () => {},
    alreadyReset = false,
    saveReset = null,
    resetFromSave = false,
    setAlreadyReset = () => {},
    applySaveReset,
  } = plan ?? {};
  const [selectedTree, setTree] = useState(null);
  const preferredTree = Object.entries(talentTrees)
    .map(([name, tree]) => [name, treePoints(tree, ranks)])
    .sort((a, b) => b[1] - a[1])
    .find(([, points]) => points > 0)?.[0];
  const treeName = selectedTree ?? preferredTree ?? 'Desafiante';
  const tree = talentTrees[treeName];
  const spent = talentPoints(ranks);
  const trainerLevel = Number(level);
  const validLevel = Number.isInteger(trainerLevel) && trainerLevel >= 1 && trainerLevel <= 50;
  const remaining = validLevel ? trainerLevel - spent : saveResumo ? Infinity : 0;

  return (
    <JourneySection id="journey-planejador-talentos" title="Planejador de talentos">
      <p>
        Distribua um ponto por nível entre as três árvores. A distribuição fica salva neste
        navegador.
      </p>
      {saveResumo && (
        <div className="guide-tool-save" role="status">
          <p>
            {source === 'manual'
              ? `Plano manual preservado. O save tem ${current.spentTotal} pontos ${current.unknown.length ? 'conhecidos' : 'aplicados'}.`
              : `Distribuição do save: ${current.spentTotal} pontos ${current.unknown.length ? 'conhecidos' : 'aplicados'}. Reimportar atualiza os pontos automaticamente.`}
          </p>
          {source === 'manual' ? (
            <button
              type="button"
              className="secondary-button"
              onClick={() => {
                setTree(null);
                applySaveRanks?.();
              }}
            >
              Usar distribuição do save
            </button>
          ) : manualRanks !== null ? (
            <button
              type="button"
              className="secondary-button"
              onClick={() => {
                setTree(null);
                applyManualRanks?.();
              }}
            >
              Voltar ao plano manual
            </button>
          ) : null}
          {current.unknown.length > 0 && (
            <p>Talentos fora da base da wiki: {current.unknown.join(', ')}.</p>
          )}
        </div>
      )}
      <div className="guide-tool-inputs">
        <NumberField
          label="Nível de Treinador"
          value={level}
          setValue={setLevel}
          min={1}
          max={50}
          placeholder={saveResumo ? 'a informar' : undefined}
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
          : saveResumo
            ? 'Pontos disponíveis: a informar (nível não informado).'
            : 'Informe um nível de 1 a 50.'}
      </p>
      {saveResumo && (
        <p className="fine-print">
          O save guarda XP de treinador ({saveResumo.treinador?.trainer_exp ?? 'a informar'}), não o
          nível. Informe seu nível para conferir o orçamento.
        </p>
      )}
      <ul className="talent-planner-list">
        {tree.map((talent) => {
          const rank = ranks[talent.id] || 0;
          const block =
            validLevel || saveResumo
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
                  {saveResumo
                    ? ` · hoje no save: ${current.ranks[talent.id] ?? 0}/${talent.max}`
                    : ''}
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
        {resetFromSave &&
          ' Redistribuições registradas no save: ' + (saveReset ? 'sim' : 'não') + '.'}
      </p>
      {saveReset !== null && !resetFromSave && (
        <button type="button" className="text-button" onClick={applySaveReset}>
          Usar redistribuição do save
        </button>
      )}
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
  const en = getStoredLang() === 'en';
  const tr = (pt, english) => (en ? english : pt);
  const chanceFormat = new Intl.NumberFormat(en ? 'en-US' : 'pt-BR', {
    style: 'percent',
    maximumFractionDigits: 2,
  });
  const planChance = (v) =>
    v >= 0.99995 ? tr('mais de 99,99%', 'over 99.99%') : chanceFormat.format(v);
  const [item, setItem] = useState('Fire Stone');
  const [quarry, setQuarry] = useState('5');
  const [cave, setCave] = useState('8');
  const [level, setLevel] = useState('0');
  const [ambush, setAmbush] = useState(true);
  const result =
    quarry !== '' && cave !== '' && level !== ''
      ? miningResult(item, Number(quarry), Number(cave), Number(level), ambush)
      : null;

  return (
    <JourneySection id="journey-planejador-mineracao" title="Planejador de mineração">
      <p>
        Compare os veios da Pedreira Velha e os de caverna. A chance por veio depende do nível de
        Mineração e dos itens elegíveis; a emboscada padrão reduz a chance de achado em 15% quando
        uma batalha é possível. O plano é uma estimativa de tentativas independentes.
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
          label="Nível de Mineração (0 = sem profissão)"
          value={level}
          setValue={setLevel}
          min={0}
          max={50}
        />
        <label className="tool-select">
          <span>Emboscada padrão possível (equipe saudável)</span>
          <input type="checkbox" checked={ambush} onChange={(e) => setAmbush(e.target.checked)} />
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
      <div className="guide-tool-result" aria-live="polite" translate="no">
        {result ? (
          <>
            <p>
              <strong>{planChance(result.total)}</strong>{' '}
              {tr('de chance de encontrar pelo menos um', 'chance of finding at least one')} {item}{' '}
              {tr('no plano.', 'in this plan.')}
            </p>
            <p>
              {result.quarry === result.cave
                ? tr(
                    'As duas áreas têm a mesma chance por veio.',
                    'Both areas have the same chance per vein.',
                  )
                : tr('Maior chance por veio: ', 'Higher chance per vein: ') +
                  (result.quarry > result.cave
                    ? tr('Pedreira Velha.', 'Old Quarry.')
                    : tr('veios de caverna.', 'cave veins.'))}
            </p>
            <ul>
              {[
                ['quarry', tr('Pedreira Velha', 'Old Quarry')],
                ['cave', tr('Caverna', 'Cave')],
              ].map(([k, name]) => (
                <li key={k}>
                  {name} ·{' '}
                  {result[k]
                    ? chanceFormat.format(result[k] / 100) +
                      tr(' por veio, ', ' per vein, ') +
                      planChance(result[k + 'Chance']) +
                      tr(' no plano', ' in this plan')
                    : result[k + 'MinLevel'] === null
                      ? tr('Item fora da tabela', 'Item not in this table')
                      : tr('Nível insuficiente para este item', 'Level too low for this item')}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p>
            {tr(
              'Informe o nível de Mineração de 0 a 50 e a quantidade inteira de 0 a 999 de cada local.',
              'Enter a Mining level from 0 to 50 and a whole number from 0 to 999 for each area.',
            )}
          </p>
        )}
      </div>
    </JourneySection>
  );
}
