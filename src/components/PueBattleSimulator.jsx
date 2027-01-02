import { useState } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import { pokemonById } from '../pokedex.js';
import PokemonOptions from './PokemonOptions.jsx';
import PokemonSprite from './PokemonSprite.jsx';
import TypeBadge from '../TypeBadge.jsx';
import SavedBattleScenarios from './SavedBattleScenarios.jsx';
import { aimModes, fields, flags, statuses } from '../savedBattleScenarios.js';
import { typeColors, typeNames } from '../lib';
import { effectivenessLabel } from '../battleTools.js';
import {
  estimatePueDamage,
  estimatePueHitChance,
  estimatePueMoveResources,
  estimatePueMoveTiming,
  pueBattle,
  pueBattleMoves,
  pueHeldItems,
  pueNatures,
  puePpCapacity,
  pueStatKeys,
  pueStats,
} from '../pueBattle.js';

const statLabels = {
  hp: 'HP',
  atk: 'Ataque',
  def: 'Defesa',
  spa: 'Atq. Especial',
  spd: 'Def. Especial',
  spe: 'Velocidade',
};
const nationalKeys = ['HP', 'Attack', 'Defense', 'Sp. Attack', 'Sp. Defense', 'Speed'];
const initialSide = (id) => ({ id, level: 50, hpPercent: 100 });
const titleCase = (text) => text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
const multiplier = (value) => '×' + value.toLocaleString('pt-BR');
const number = (value) => value.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
const stageOptions = Array.from({ length: 13 }, (_, i) => i - 6);

function NumberField({ label, value, max, min = 0, step = 1, onChange }) {
  return (
    <label className="tool-select">
      <span>{label}</span>
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => {
          const value = e.target.value;
          const amount = step === 'any' ? Number(value) : Math.trunc(Number(value));
          onChange(value === '' ? '' : Math.min(max, Math.max(0, amount)));
        }}
        onBlur={() => {
          if (value === '' || value < min) onChange(min);
        }}
      />
    </label>
  );
}

function ScenarioSide({ side, species, onChange, label, move }) {
  const forms = pueBattle.forms[side.id];
  const set = (key) => (value) => onChange({ ...side, [key]: value });
  const select = (key) => (e) => set(key)(e.target.value);
  const setStat = (group, stat, value) =>
    onChange({ ...side, [group]: { ...side[group], [stat]: value } });
  const maxPp = species ? puePpCapacity({ ...side, species }) : 0;
  const currentPp = side.currentPp === '' ? '' : Math.min(maxPp, side.currentPp ?? maxPp);
  const staminaCap = Number(currentPp);
  const currentStamina =
    side.currentStamina === '' ? '' : Math.min(staminaCap, side.currentStamina ?? staminaCap);
  return (
    <article className="pue-battle-side" aria-label={'Configuração do Pokémon ' + label}>
      <div className="pue-battle-inputs">
        <label className="tool-select">
          <span>Pokémon {label}</span>
          <select
            aria-label={'Pokémon ' + label}
            value={side.id}
            onChange={(e) => onChange(initialSide(Number(e.target.value)))}
          >
            <PokemonOptions />
          </select>
        </label>
        {forms?.length > 0 && (
          <label className="tool-select">
            <span>Forma {label}</span>
            <select
              value={side.form ?? ''}
              onChange={(e) => onChange({ ...side, form: e.target.value, ability: undefined })}
            >
              <option value="">{pueBattle.species[side.id].name}</option>
              {forms.map(({ name }) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        )}
        <NumberField
          label={'Nível ' + label}
          min={1}
          max={100}
          value={side.level}
          onChange={set('level')}
        />
        <NumberField
          label={'HP atual (%) ' + label}
          min={1}
          max={100}
          value={side.hpPercent}
          onChange={set('hpPercent')}
        />
      </div>
      {species && (
        <details className="pue-battle-settings">
          <summary>Ajustes de {pokemonById[side.id].name}</summary>
          <fieldset className="pue-resource-settings">
            <legend>PP e fôlego</legend>
            <div className="pue-battle-inputs">
              <label className="tool-select">
                <span>PP Ups usados</span>
                <select
                  aria-label="PP Ups usados"
                  value={side.ppUps ?? 0}
                  onChange={(e) => {
                    const next = { ...side, ppUps: Number(e.target.value) };
                    if (side.currentPp !== undefined && side.currentPp !== '') {
                      next.currentPp = Math.min(
                        side.currentPp,
                        puePpCapacity({ ...next, species }),
                      );
                      if (side.currentStamina !== undefined && side.currentStamina !== '') {
                        next.currentStamina = Math.min(side.currentStamina, next.currentPp);
                      }
                    }
                    onChange(next);
                  }}
                >
                  {[0, 1, 2, 3].map((count) => (
                    <option key={count} value={count}>
                      {count}
                    </option>
                  ))}
                </select>
              </label>
              <NumberField
                label="PP atual"
                value={currentPp}
                max={maxPp}
                step="any"
                onChange={(value) => {
                  const next = { ...side, currentPp: value };
                  if (
                    value !== '' &&
                    side.currentStamina !== undefined &&
                    side.currentStamina !== ''
                  ) {
                    next.currentStamina = Math.min(side.currentStamina, value);
                  }
                  onChange(next);
                }}
              />
              <NumberField
                label="Fôlego atual"
                value={currentStamina}
                max={staminaCap}
                step="any"
                onChange={set('currentStamina')}
              />
            </div>
          </fieldset>
          <div className="pue-battle-inputs">
            <label className="tool-select">
              <span>Habilidade</span>
              <select
                value={side.ability ?? species.abilities[0] ?? ''}
                onChange={select('ability')}
              >
                <option value="">Sem habilidade</option>
                {side.ability && !species.abilities.includes(side.ability) && (
                  <option value={side.ability}>
                    {pueBattle.abilities[side.ability] ??
                      side.ability.split('_').map(titleCase).join(' ')}
                  </option>
                )}
                {species.abilities.map((ability) => (
                  <option key={ability} value={ability}>
                    {pueBattle.abilities[ability] ?? ability}
                  </option>
                ))}
              </select>
            </label>
            <label className="tool-select">
              <span>Item segurado</span>
              <select value={side.item ?? ''} onChange={select('item')}>
                <option value="">Sem item</option>
                <option value="other">Outro item (efeito fora do cálculo)</option>
                {pueHeldItems.map(({ id, name }) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <label className="tool-select">
              <span>Condição</span>
              <select value={side.status ?? ''} onChange={select('status')}>
                {Object.entries(statuses).map(([id, text]) => (
                  <option key={id} value={id}>
                    {text}
                  </option>
                ))}
              </select>
            </label>
            <label className="tool-select">
              <span>Natureza</span>
              <select value={side.nature ?? 'hardy'} onChange={select('nature')}>
                {pueNatures.map((nature) => (
                  <option key={nature} value={nature}>
                    {titleCase(nature)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="pue-battle-flags">
            {Object.entries(flags).map(([key, text]) => (
              <label key={key}>
                <input
                  type="checkbox"
                  checked={side[key] ?? false}
                  onChange={(e) => set(key)(e.target.checked)}
                />{' '}
                {text}
              </label>
            ))}
            {(side.ability ?? species.abilities[0]) === 'flash_fire' && (
              <label>
                <input
                  type="checkbox"
                  checked={side.flashFire ?? false}
                  onChange={(e) => set('flashFire')(e.target.checked)}
                />{' '}
                Flash Fire ativado
              </label>
            )}
            {move?.id === 'revenge' && (
              <label>
                <input
                  type="checkbox"
                  checked={side.revenge ?? false}
                  onChange={(e) => set('revenge')(e.target.checked)}
                />{' '}
                Atingido durante a preparação de Revenge
              </label>
            )}
          </div>
          <div className="pue-battle-inputs">
            {[
              ['accuracyStage', 'Estágio de precisão'],
              ['evasionStage', 'Estágio de esquiva'],
            ].map(([key, text]) => (
              <label key={key} className="tool-select">
                <span>{text}</span>
                <select
                  aria-label={text}
                  value={side[key] ?? 0}
                  onChange={(e) => set(key)(Number(e.target.value))}
                >
                  {stageOptions.map((stage) => (
                    <option key={stage} value={stage}>
                      {stage > 0 ? '+' : ''}
                      {stage}
                    </option>
                  ))}
                </select>
              </label>
            ))}
            <label className="tool-select">
              <span>Modo de mira</span>
              <select
                aria-label="Modo de mira"
                value={side.aim ?? 'target'}
                onChange={select('aim')}
              >
                {Object.entries(aimModes).map(([key, text]) => (
                  <option key={key} value={key}>
                    {text}
                  </option>
                ))}
              </select>
            </label>
            <label className="tool-select">
              <span>Cópias de Double Team</span>
              <select
                aria-label="Cópias de Double Team"
                value={side.decoys ?? 0}
                onChange={(e) => set('decoys')(Number(e.target.value))}
              >
                {[0, 1, 2, 3].map((count) => (
                  <option key={count} value={count}>
                    {count}
                  </option>
                ))}
              </select>
            </label>
            {['return', 'frustration'].includes(move?.id) && (
              <NumberField
                label="Amizade"
                max={255}
                value={side.friendship ?? 70}
                onChange={set('friendship')}
              />
            )}
            {move?.rage_fist && (
              <NumberField
                label="Golpes recebidos (até o teto)"
                max={10}
                value={side.hitsTaken ?? 0}
                onChange={set('hitsTaken')}
              />
            )}
            {move?.id === 'fury_cutter' && (
              <NumberField
                label="Acertos consecutivos (janela de 6 s)"
                max={4}
                value={side.furyStreak ?? 0}
                onChange={set('furyStreak')}
              />
            )}
            {move?.spit_up && (
              <NumberField
                label="Cargas de Stockpile"
                max={3}
                value={side.stockpile ?? 0}
                onChange={set('stockpile')}
              />
            )}
            <label className="tool-select">
              <span>Bônus de crítico</span>
              <select
                value={side.critStage ?? 0}
                onChange={(e) => set('critStage')(Number(e.target.value))}
              >
                {[0, 1, 2, 3].map((stage) => (
                  <option key={stage} value={stage}>
                    +{stage}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="matrix-wrap">
            <table className="pue-battle-stats">
              <caption className="sr-only">
                IVs, EVs e estágios de {pokemonById[side.id].name}
              </caption>
              <thead>
                <tr>
                  <th scope="col">Atributo</th>
                  <th scope="col">IV</th>
                  <th scope="col">EV</th>
                  <th scope="col">Estágio</th>
                </tr>
              </thead>
              <tbody>
                {pueStatKeys.map((key) => (
                  <tr key={key}>
                    <th scope="row">{statLabels[key]}</th>
                    <td>
                      <NumberField
                        label={'IV de ' + statLabels[key]}
                        max={31}
                        value={side.ivs?.[key] ?? 31}
                        onChange={(value) => setStat('ivs', key, value)}
                      />
                    </td>
                    <td>
                      <NumberField
                        label={'EV de ' + statLabels[key]}
                        max={Math.min(
                          252,
                          510 -
                            pueStatKeys.reduce(
                              (sum, k) => sum + (k === key ? 0 : Number(side.evs?.[k] ?? 0)),
                              0,
                            ),
                        )}
                        value={side.evs?.[key] ?? 0}
                        onChange={(value) => setStat('evs', key, value)}
                      />
                    </td>
                    <td>
                      {key !== 'hp' && (
                        <select
                          aria-label={'Estágio de ' + statLabels[key]}
                          value={side.stages?.[key] ?? 0}
                          onChange={(e) => setStat('stages', key, Number(e.target.value))}
                        >
                          {stageOptions.map((stage) => (
                            <option key={stage} value={stage}>
                              {stage > 0 ? '+' : ''}
                              {stage}
                            </option>
                          ))}
                        </select>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </article>
  );
}

function HitChance({ chance }) {
  const details = [
    chance.usesAccuracy
      ? 'Precisão base ' + number(chance.baseAccuracy) + '%'
      : 'Sem rolagem de precisão',
    chance.decoys > 0 && 'Double Team',
    chance.minimize > 0 && 'Minimize',
    chance.sandVeil > 0 && 'Sand Veil',
  ].filter(Boolean);
  return (
    <div className="pue-hit-chance" role="status">
      <strong>Chance de acerto {number(chance.chance * 100)}%</strong>
      <span>{chance.tooLowLevel ? 'O alvo está em um nível maior.' : details.join(' · ')}</span>
      {chance.manualAim && <span>Na mira manual, ainda é preciso alcançar o alvo.</span>}
    </div>
  );
}

function MoveTiming({ timing }) {
  const seconds = (value) => number(value) + ' s';
  const area = timing.areaWarning;
  return (
    <div className="pue-move-timing" aria-live="polite">
      <dl>
        <div>
          <dt>{area ? 'Aviso de área' : 'Preparo'}</dt>
          <dd>{area ? area.map(number).join('–') + ' s' : seconds(timing.prepare)}</dd>
        </div>
        <div>
          <dt>Recarga estimada do golpe</dt>
          <dd>{seconds(timing.cooldown)}</dd>
        </div>
        <div>
          <dt>Recarga global</dt>
          <dd>{seconds(timing.globalCooldown)}</dd>
        </div>
      </dl>
      <span>
        Velocidade efetiva {number(timing.attackerSpeed)} × {number(timing.defenderSpeed)}
        {!area &&
          timing.prepare > 0 &&
          timing.speedBonus !== 0 &&
          ' · Velocidade de preparo ' + (timing.speedBonus > 0 ? '+' : '') + number(timing.speedBonus * 100) + '%'}
        {timing.precisionDelay > 1 &&
          ' · Tempo ' + multiplier(timing.precisionDelay) + ' pela precisão'}
      </span>
      {timing.postMoveLock > 0 && (
        <span>Trava de ação após a emissão {seconds(timing.postMoveLock)}</span>
      )}
      {timing.truantLock > 0 && (
        <span>
          Truant impõe uma pausa de {seconds(timing.truantLock)} ao usar um golpe na arena.
        </span>
      )}
      {timing.rainBlocked && <span>A chuva impede o uso deste golpe.</span>}
    </div>
  );
}

function MoveResources({ resources, blocked }) {
  const {
    pp,
    stamina,
    hasPressure,
    maxPp,
    ppAfter,
    staminaAfter,
    canPay,
    exhausted,
    regenPerSecond,
    recoverySeconds,
  } = resources;
  return (
    <div className="pue-move-resources" aria-live="polite">
      <dl>
        <div>
          <dt>PP estimado por uso</dt>
          <dd>{number(pp)}</dd>
        </div>
        <div>
          <dt>Fôlego estimado por uso</dt>
          <dd>{number(stamina)}</dd>
        </div>
        <div>
          <dt>Reserva máxima de PP</dt>
          <dd>{number(maxPp)}</dd>
        </div>
      </dl>
      <span>Estimativa do primeiro uso. Golpes de dano seguidos podem aumentar o gasto de fôlego em 25% por golpe, até 2×, dentro de 1 s após a trava global.</span>
      {hasPressure && <span>Pressure do adversário aumenta o custo em PP em 50%.</span>}
      {!blocked &&
        (canPay ? (
          <>
            <span>
              Após um uso, restam {number(ppAfter)} PP e {number(staminaAfter)} de fôlego.
            </span>
            {ppAfter > 0 ? (
              <span>
                O fôlego recupera {number(regenPerSecond)}/s até {number(ppAfter)}.
                {recoverySeconds > 0 &&
                  ' São ' + number(recoverySeconds) + ' s de regeneração até o limite.'}
              </span>
            ) : (
              <span>Sem PP restante, o fôlego fica em zero até recuperar PP.</span>
            )}
            {exhausted && (
              <em>Fôlego insuficiente. O golpe pode sair, mas provoca 2 s de exaustão.</em>
            )}
          </>
        ) : (
          <em>PP insuficiente para usar este golpe.</em>
        ))}
    </div>
  );
}

function DamageBlock({
  attacker,
  defender,
  moves,
  move,
  onMove,
  sun,
  rain,
  field,
  sandstorm,
  critical,
  setCritical,
}) {
  const a = attacker.species?.name ?? pokemonById[attacker.id].name;
  const b = defender.species?.name ?? pokemonById[defender.id].name;
  const missing = [attacker, defender]
    .filter((side) => !side.species)
    .map((side) => pokemonById[side.id].name);
  const hasMove = !missing.length && Boolean(move);
  const result =
    hasMove &&
    move.category !== 'status' &&
    estimatePueDamage({
      attacker,
      defender,
      move,
      sun,
      field,
      crit: critical,
    });
  const label = result && effectivenessLabel(result.effectiveness);
  const type = result?.type ?? move?.type;
  const timing = result && estimatePueMoveTiming({ attacker, defender, move, sun, rain });
  const resources = hasMove && estimatePueMoveResources({ attacker, defender, move });
  const chances =
    hasMove &&
    new Map(
      moves
        .filter((entry) => entry.category !== 'status')
        .map((entry) => [
          entry.id,
          estimatePueHitChance({ attacker, defender, move: entry, sandstorm, rain }),
        ]),
    );
  return (
    <article className="damage-block">
      <h4>
        {a} ataca {b}
      </h4>
      {missing.length > 0 ? (
        <p className="muted">
          Dano indisponível. O PUE não tem dados de batalha para {[...new Set(missing)].join(' e ')}
          .
        </p>
      ) : !move ? (
        <p className="muted">
          Nenhum golpe de {a} causa dano e está cadastrado para esta seleção no PUE.
        </p>
      ) : (
        <>
          <label className="tool-select">
            <span>Golpe de {a}</span>
            <select
              aria-label={'Golpe de ' + a}
              value={move.id}
              onChange={(e) => onMove(e.target.value)}
            >
              {moves.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {entry.name} ·{' '}
                  {entry.category === 'status'
                    ? 'Status'
                    : number(chances.get(entry.id).chance * 100) + '%'}
                </option>
              ))}
            </select>
          </label>
          {move?.first_turn === 5 && <p className="fine-print">Só pode ser usado nos primeiros 5 s após entrar em batalha; o simulador não mede esse intervalo.</p>}
          {timing && !timing.rainBlocked && <HitChance chance={chances.get(move.id)} />}
          <MoveResources resources={resources} blocked={rain && move.no_rain} />
          {timing && (
            <>
              <MoveTiming timing={timing} />
              <div className="pue-battle-flags">
                <label>
                  <input
                    type="checkbox"
                    checked={Boolean(result?.crit)}
                    disabled={timing.rainBlocked || !result?.critChance || result.critChance === 1}
                    onChange={(e) => setCritical(e.target.checked)}
                  />{' '}
                  Simular acerto crítico
                </label>
              </div>
              {timing.rainBlocked ? null : result.unavailable ? (
                <p className="muted">{result.unavailable}</p>
              ) : (
                <div
                  className={'damage-result tone-' + (result.max === 0 ? 'immune' : label.tone)}
                  aria-live="polite"
                >
                  <strong>
                    {number(result.minPercent)}%–{number(result.maxPercent)}%
                  </strong>
                  <span>
                    {result.min}–{result.max} de {result.hp} HP atual
                    {result.hp !== result.maxHp ? ' (' + result.maxHp + ' máx.)' : ''}
                    {' · '}
                    {typeNames[titleCase(type)] ?? type}
                    {' · '}
                    {result.category === 'physical' ? 'Físico' : 'Especial'}
                  </span>
                  <span className="damage-bar" aria-hidden="true">
                    <i style={{ width: Math.min(100, result.maxPercent) + '%' }} />
                    <b style={{ width: Math.min(100, result.minPercent) + '%' }} />
                  </span>
                  {result.reason ? (
                    <em>{result.reason}</em>
                  ) : (
                    <>
                      <span>
                        Tipo {multiplier(result.effectiveness)}
                        {result.fixed
                          ? ' · Dano fixo no cenário'
                          : ' · STAB ' + multiplier(result.stab)}
                        {result.attack !== undefined &&
                          !result.fixed &&
                          ' · Poder ' +
                            number(result.power) +
                            (result.power !== result.maxPower ? '–' + number(result.maxPower) : '')}
                      </span>
                      <span>
                        {result.perHit
                          ? 'Dano por contato'
                          : result.split
                            ? 'Dano total com todos os contatos'
                            : 'Dano se acertar'}
                        {result.hitCounts &&
                          ' (' +
                            Math.min(...result.hitCounts) +
                            '–' +
                            Math.max(...result.hitCounts) +
                            ' contatos por uso)'}
                        {result.critChance > 0 &&
                          ' · Chance de crítico ' + number(result.critChance * 100) + '%'}
                      </span>
                      {result.sturdy && (
                        <span>Sturdy protege contra um acerto fatal com HP cheio.</span>
                      )}
                      {result.max >= result.hp && !result.sturdy && (
                        <em>
                          {result.min >= result.hp
                            ? 'Nocaute ao acertar'
                            : 'Pode nocautear ao acertar'}
                        </em>
                      )}
                    </>
                  )}
                </div>
              )}
            </>
          )}
        </>
      )}
    </article>
  );
}

export default function PueBattleSimulator({
  scenario,
  playerTeam = null,
  initialMember = 0,
  teamRequested = false,
}) {
  const [roster, setRoster] = useState(scenario);
  const [foeIndex, setFoeIndex] = useState(0);
  const [memberIndex, setMemberIndex] = useState(initialMember);
  const [sides, setSides] = useState(() => [
    playerTeam
      ? { ...playerTeam.members[initialMember].side }
      : initialSide(pokemonById[scenario?.playerId] ? scenario.playerId : 6),
    scenario
      ? { ...initialSide(scenario.foes[0].id), level: scenario.foes[0].level }
      : initialSide(9),
  ]);
  const [picks, setPicks] = useState(() => [
    playerTeam ? playerTeam.members[initialMember].pick : null,
    null,
  ]);
  const [criticals, setCriticals] = useState([false, false]);
  const [sun, setSun] = useState(false);
  const [rain, setRain] = useState(false);
  const [field, setField] = useState('');
  const [sandstorm, setSandstorm] = useState(false);
  const [includeStatus, setIncludeStatus] = useState(false);
  const combatants = sides.map((side) => {
    const species =
      pueBattle.forms[side.id]?.find(({ name }) => name === side.form) ??
      pueBattle.species[side.id];
    return {
      ...side,
      level: Math.max(1, side.level),
      hpPercent: Math.max(1, side.hpPercent),
      species,
      ability: side.ability ?? species?.abilities[0],
    };
  });
  const moves = combatants.map(({ species, level }) =>
    species ? pueBattleMoves(species, level, { includeStatus }) : [],
  );
  const selected = moves.map(
    (list, i) =>
      list.find(({ id }) => id === picks[i]) ??
      list.find(({ id }) => id === ['flamethrower', 'water_pulse'][i]) ??
      list[0],
  );
  const snapshot = {
    sides,
    picks: selected.map((move) => move?.id ?? null),
    criticals,
    sun,
    rain,
    field,
    sandstorm,
    includeStatus,
    roster,
    foeIndex,
  };

  function loadSnapshot(saved) {
    setSides(saved.sides);
    setPicks(saved.picks);
    setCriticals(saved.criticals);
    setSun(saved.sun);
    setRain(saved.rain);
    setField(saved.field);
    setSandstorm(saved.sandstorm);
    setIncludeStatus(saved.includeStatus);
    setRoster(saved.roster);
    setFoeIndex(saved.foeIndex);
  }

  function changeCritical(index, value) {
    setCriticals((previous) => previous.map((setting, i) => (i === index ? value : setting)));
  }

  const values = combatants.map((side) => {
    if (side.species) return pueStats(side.species, side);
    const { stats } = pokemonById[side.id];
    return Object.fromEntries(pueStatKeys.map((key, i) => [key, stats[nationalKeys[i]]]));
  });

  return (
    <div className="tool-panel pue-battle">
      <SavedBattleScenarios snapshot={snapshot} onLoad={loadSnapshot} />
      {teamRequested && !playerTeam && (
        <p className="fine-print" role="status">
          Equipe do save não encontrada neste navegador: importe o save em Personalizar treinador
          (Meu treinador) e abra o cenário de novo pela aba Minha equipe.
        </p>
      )}
      {playerTeam && (
        <label className="tool-select scenario-roster">
          <span>Minha equipe (save){playerTeam.name ? ' · ' + playerTeam.name : ''}</span>
          <select
            aria-label="Minha equipe (save)"
            value={memberIndex}
            onChange={(event) => {
              const index = Number(event.target.value);
              const member = playerTeam.members[index];
              if (sides[0].id !== member.side.id) changeCritical(0, false);
              setMemberIndex(index);
              setSides(([, foe]) => [{ ...member.side }, foe]);
              setPicks(([, foe]) => [member.pick, foe]);
            }}
          >
            {playerTeam.members.map(({ label }, index) => (
              <option key={index} value={index}>
                {label}
              </option>
            ))}
          </select>
        </label>
      )}
      {playerTeam?.members[memberIndex]?.warnings?.map((warning) => (
        <p className="fine-print" key={warning}>
          {warning}
        </p>
      ))}
      {roster && (
        <label className="tool-select scenario-roster">
          <span>Equipe adversária{roster.name ? ' · ' + roster.name : ''}</span>
          <select
            value={foeIndex}
            onChange={(event) => {
              const index = Number(event.target.value);
              const foe = roster.foes[index];
              if (sides[1].id !== foe.id) changeCritical(1, false);
              setFoeIndex(index);
              setSides(([player]) => [player, { ...initialSide(foe.id), level: foe.level }]);
              setPicks(([player]) => [player, null]);
            }}
          >
            {roster.foes.map(({ id, level }, index) => (
              <option key={index} value={index}>
                {pokemonById[id].name} · Nv. {level}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="pue-battle-grid">
        {sides.map((side, index) => (
          <ScenarioSide
            key={index}
            side={side}
            species={combatants[index].species}
            move={selected[index]}
            label={index === 0 ? 'A' : 'B'}
            onChange={(next) => {
              setSides((previous) => previous.map((value, i) => (i === index ? next : value)));
              if (side.id !== next.id) {
                setPicks((previous) => previous.map((pick, i) => (i === index ? null : pick)));
                changeCritical(index, false);
              }
            }}
          />
        ))}
      </div>
      <div className="tool-controls pue-battle-field">
        <button
          className="icon-button swap-button"
          aria-label="Trocar Pokémon A e B"
          onClick={() => {
            setSides(([a, b]) => [b, a]);
            setPicks([selected[1]?.id, selected[0]?.id]);
            if (sides[0].id !== sides[1].id) setCriticals([false, false]);
          }}
        >
          <ArrowLeftRight size={17} />
        </button>
        <label className="tool-select">
          <span>Terreno do atacante</span>
          <select value={field} onChange={(e) => setField(e.target.value)}>
            {Object.entries(fields).map(([id, text]) => (
              <option key={id} value={id}>
                {text}
              </option>
            ))}
          </select>
        </label>
        <div className="pue-battle-flags">
          <label>
            <input
              type="checkbox"
              checked={sun}
              onChange={(e) => {
                setSun(e.target.checked);
                if (e.target.checked) setRain(false);
              }}
            />{' '}
            Sol ativo
          </label>
          <label>
            <input
              type="checkbox"
              checked={rain}
              onChange={(e) => {
                setRain(e.target.checked);
                if (e.target.checked) setSun(false);
              }}
            />{' '}
            Chuva ativa
          </label>
          <label>
            <input
              type="checkbox"
              checked={sandstorm}
              onChange={(e) => setSandstorm(e.target.checked)}
            />{' '}
            Tempestade de areia
          </label>
          <label>
            <input
              type="checkbox"
              checked={includeStatus}
              onChange={(e) => setIncludeStatus(e.target.checked)}
            />{' '}
            Incluir golpes de status
          </label>
        </div>
      </div>
      <div className="compare-heads">
        {combatants.map(({ id, species }, index) => {
          const pokemon = pokemonById[id];
          const types = species ? species.types.map(titleCase) : pokemon.types;
          return (
            <article key={index} style={{ '--poke-color': typeColors[types[0]] }}>
              <PokemonSprite id={id} alt={pokemon.name} />
              <div>
                <strong>{species?.name ?? pokemon.name}</strong>
                <span className="type-row">
                  {types.map((type) => (
                    <TypeBadge key={type} type={type} />
                  ))}
                </span>
                <small>{species ? 'Atributos do PUE' : 'Atributos base da Pokédex nacional'}</small>
              </div>
            </article>
          );
        })}
      </div>
      <table className="compare-table">
        <caption className="sr-only">
          Atributos calculados, antes dos modificadores temporários de batalha
        </caption>
        <thead>
          <tr>
            <th>{pokemonById[sides[0].id].name}</th>
            <th>Atributo</th>
            <th>{pokemonById[sides[1].id].name}</th>
          </tr>
        </thead>
        <tbody>
          {pueStatKeys.map((key) => (
            <tr key={key}>
              <td>
                <b>{values[0][key]}</b>
              </td>
              <th scope="row">{statLabels[key]}</th>
              <td>
                <b>{values[1][key]}</b>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="damage-grid">
        {combatants.map((attacker, i) => (
          <DamageBlock
            key={i + '-' + attacker.id}
            attacker={attacker}
            defender={combatants[1 - i]}
            moves={moves[i]}
            move={selected[i]}
            field={field}
            critical={criticals[i]}
            setCritical={(value) => changeCritical(i, value)}
            sandstorm={sandstorm}
            sun={sun}
            rain={rain}
            onMove={(id) =>
              setPicks((previous) => previous.map((pick, index) => (i === index ? id : pick)))
            }
          />
        ))}
      </div>
      <details className="pue-resource-guide">
        <summary>Como PP e fôlego se recuperam no PUE</summary>
        <ul>
          <li>
            O fôlego recupera 10% do PP restante por segundo, ou 8% sob paralisia. A esquiva pausa
            essa recuperação por 0,5 s e a exaustão por 2 s.
          </li>
          <li>
            Em batalhas de treinador, o jogo devolve 25% do PP máximo após 10 s sem PP para o golpe
            mais barato do conjunto equipado.
          </li>
          <li>
            Fora da luta, o PP recupera 0,5% do máximo por segundo. Ao descansar no piquenique, essa
            taxa sobe para 2% por segundo.
          </li>
          <li>
            Ether restaura 25 PP, Elixir restaura 50 PP e Leppa Berry restaura 10 PP. Max Ether, Max
            Elixir e o Centro Pokémon completam a reserva.
          </li>
          <li>Cada PP Up acrescenta 20% do PP base da espécie, até três usos.</li>
        </ul>
      </details>
      <p className="fine-print">
        PUE {pueBattle.version}. A faixa usa a variação de 85% a 100% do jogo e toma como referência
        o HP atual do alvo. O cálculo considera os golpes cadastrados por nível, evolução, TM e
        tutor. A chance de acerto considera as rolagens até o primeiro contato. Alcance, esquiva
        ativa e interrupções dependem da luta em tempo real.
      </p>
      <p className="fine-print">
        A Velocidade relativa ao nível acelera ou desacelera o preparo comum em até 15%. Recargas e custos são estimativas; a fórmula completa da engine não está disponível. O aviso de área indica o tempo
        programado antes do impacto, que pode incluir outras animações. A recarga do golpe corre
        após a execução e a recarga global limita o uso de outro golpe. Paralisia e Quick Claw
        alteram a recarga.
      </p>
    </div>
  );
}
