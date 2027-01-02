import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Users,
  Plus,
  X,
  Search,
  ShieldAlert,
  ShieldCheck,
  Swords,
  Trophy,
  Sparkles,
  Info,
  MapPin,
  Dumbbell,
  Trash2,
  ArrowUpRight,
  ArrowLeftRight,
  ArrowRight,
  Lightbulb,
  Share2,
  Copy,
  Check,
  Download,
  ChevronDown,
} from 'lucide-react';
import { pokemon, pokemonById as byId, dexCount } from '../pokedex.js';
import PokemonSprite from '../components/PokemonSprite.jsx';
import { hasFemaleSprite } from '../pokemonSprites.js';
import SectionTabs from '../components/SectionTabs.jsx';
import { BASE } from '../assetPath.js';
import { battleScenarioHref } from '../battleScenario.js';
import locations from '../data/pba-locations.js';
import { teamBuilderTrainers, TEAM_BUILDER_TRAINERS_VERSION } from '../teamBuilderTrainers.js';
import { characterPortraitPath } from '../trainerProfile.js';
import { typeNames, typeColors, pad, matchesPokemon, normalizeSearch } from '../lib';
import { TYPES } from '../typeChart';
import TypeBadge from '../TypeBadge.jsx';
import BuildSummary from '../components/BuildSummary.jsx';
import {
  MAX_TEAM,
  NATURES,
  STAT_LABELS,
  analyzeTeam,
  evTrainingSpots,
  recommendBuild,
  suggestMoves,
  suggestMoveSets,
  teammateCandidates,
  teamVsTrainer,
  trainerReadiness,
} from '../teamBuilder.js';
import { TEAM_SHARE_ERRORS, discordTeamText, readTeamShare, teamShareHref } from '../teamShare.js';
import { getStoredLang } from '../i18n.js';
import { evYield } from '../learnsets.js';
import { hasPueLearnset, suggestionMoves } from '../pueLearnsets.js';
import { obtainRoute } from '../pueObtain.js';
import { moveCatalogue } from '../moveCatalogue.js';
import { encounterLevelLabel, formatChance, periodLabels } from '../locations.js';
import { teamBuilderMembers, titleCaseId } from '../savePersonal.js';
import { sameTeam, saveBoxIds, saveTeamIds, saveTeamUnknown } from '../saveTools.js';

const finalForms = pokemon.filter((p) => !p.evolution?.next?.length);
// Pool das sugestões: formas finais da Pokédex do jogo presentes no dataset
// do PUE. O portão de obtenção documentada é aplicado dentro de
// teammateCandidates (via obtainFor): "por enquanto", só é sugerido quem
// dá para obter no jogo hoje (decisão do Filipe, 24 dez 2026). Capturado
// pelo usuário ou não, não entra na conta.
const gameFinalForms = finalForms.filter((p) => hasPueLearnset(p.id));
const localTeamArt = new Set([3, 6, 9, 94, 144, 145, 146, 149, 150, 151]);
const teamTabs = [
  { id: 'assembly', label: 'Montagem', image: 'sprites/25.png' },
  { id: 'defense', label: 'Defesa', image: 'art/9.png' },
  { id: 'offense', label: 'Ataque', image: 'art/6.png' },
  {
    id: 'trainers',
    label: 'Contra líderes',
    image: 'trainers/pue/versus/pue_v1_brock_10_luta.png',
  },
  { id: 'builds', label: 'Melhor build', image: 'art/3.png' },
];

function MemberArt({ id, shiny = false, female = false }) {
  const [artFailed, setArtFailed] = useState(false);
  return localTeamArt.has(id) && !artFailed && !shiny && !(female && hasFemaleSprite(id)) ? (
    <img src={BASE + 'art/' + id + '.png'} alt="" onError={() => setArtFailed(true)} />
  ) : (
    <PokemonSprite id={id} shiny={shiny} female={female} />
  );
}
const multiplierLabel = (m) =>
  m === 0 ? '0' : m === 0.25 ? '¼' : m === 0.5 ? '½' : m === 1 ? '' : `${m}`;

// Rótulos EN dos papéis da build, só para o texto copiado para o Discord:
// a área de transferência fica fora do alcance do observador de idioma.
// Conferidos com o dicionário de i18n-en.js ('Imitador' não tem entrada lá).
const ROLE_LABELS_EN = {
  'fast-physical': 'Fast physical attacker',
  'fast-special': 'Fast special attacker',
  'fast-mixed': 'Fast mixed attacker',
  'bulky-physical': 'Physical brute force',
  'bulky-special': 'Special brute force',
  'bulky-mixed': 'Bulky mixed attacker',
  'wall-physical': 'Physical wall',
  'wall-special': 'Special wall',
  'wall-mixed': 'HP wall',
  transform: 'Imitator',
};

function useMemberData(team, saveMembers) {
  return useMemo(
    () =>
      team
        .map((id, index) => {
          const p = byId[id];
          if (!p) return null;
          const build = recommendBuild(p);
          const { primary, alternate } = suggestMoveSets(
            p,
            build,
            suggestionMoves(p.id, moveCatalogue).moves,
          );
          return {
            p,
            build,
            moves: primary,
            alternateMoves: alternate,
            save: saveMembers[index] ?? null,
          };
        })
        .filter(Boolean),
    [team, saveMembers],
  );
}

function Picker({
  team,
  onAdd,
  caught,
  favorites,
  boxIds = null,
  inputRef,
  replacement,
  onCancel,
}) {
  const [query, setQuery] = useState('');
  const [source, setSource] = useState('all');
  const [limit, setLimit] = useState(24);
  const q = normalizeSearch(query);
  const pool =
    source === 'caught'
      ? pokemon.filter((p) => caught.includes(p.id))
      : source === 'favorites'
        ? pokemon.filter((p) => favorites.includes(p.id))
        : source === 'box'
          ? pokemon.filter((p) => boxIds.includes(p.id))
          : source === 'final'
            ? finalForms
            : pokemon;
  const list = pool.filter(
    (p) =>
      !team.includes(p.id) &&
      (matchesPokemon(p, q) || p.types.some((t) => normalizeSearch(typeNames[t]).includes(q))),
  );
  const full = team.length >= MAX_TEAM && !replacement;
  return (
    <section className="team-picker" aria-label="Escolher Pokémon para a equipe">
      <header className="team-picker-heading">
        <h2>{replacement ? `Substituir ${replacement.name}` : 'Escolher Pokémon'}</h2>
        {replacement && (
          <button type="button" className="text-button" onClick={onCancel}>
            Cancelar troca
          </button>
        )}
      </header>
      <div className="team-picker-filters">
        <label className="search-box">
          <Search size={17} />
          <input
            ref={inputRef}
            type="search"
            aria-label="Buscar Pokémon para a equipe"
            placeholder="Nome, número ou tipo..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setLimit(24);
            }}
          />
          {query && (
            <button
              type="button"
              aria-label="Limpar busca da equipe"
              onClick={() => {
                setQuery('');
                setLimit(24);
                inputRef.current?.focus();
              }}
            >
              <X size={14} />
            </button>
          )}
        </label>
        <select
          aria-label="Origem dos Pokémon"
          value={source}
          onChange={(e) => {
            setSource(e.target.value);
            setLimit(24);
          }}
        >
          <option value="all">Todos os Pokémon ({dexCount})</option>
          <option value="final">Só formas finais</option>
          <option value="caught">Meus capturados ({caught.length})</option>
          <option value="favorites">Meus favoritos ({favorites.length})</option>
          {boxIds !== null && (
            <option value="box">Minha caixa (save) ({boxIds.length} espécies)</option>
          )}
        </select>
      </div>
      {full && (
        <p className="team-full-note">
          <Info size={14} /> Equipe completa. Abra a build de um membro para trocá-lo.
        </p>
      )}
      {list.length ? (
        <div className="team-picker-grid">
          {list.slice(0, limit).map((p) => (
            <button
              key={p.id}
              disabled={full}
              onClick={() => onAdd(p.id)}
              aria-label={
                replacement
                  ? `Trocar ${replacement.name} por ${p.name}`
                  : `Adicionar ${p.name} à equipe`
              }
              style={{ '--poke-color': typeColors[p.types[0]] }}
            >
              <PokemonSprite id={p.id} loading="lazy" />
              <strong>{p.name}</strong>
              <small>Nº {pad(p.id)}</small>
              <span className="type-row">
                {p.types.map((type) => (
                  <TypeBadge key={type} type={type} />
                ))}
              </span>
            </button>
          ))}
        </div>
      ) : (
        <p className="empty-inline">
          {source === 'box'
            ? 'Nenhum Pokémon da caixa disponível nesta lista.'
            : source === 'caught' || source === 'favorites'
              ? 'Nenhum Pokémon nesta lista ainda. Marque capturas e favoritos na Pokédex.'
              : 'Nenhum Pokémon encontrado.'}
        </p>
      )}
      {limit < list.length && (
        <button className="secondary-button team-more" onClick={() => setLimit((n) => n + 36)}>
          Mostrar mais <Plus size={15} />
        </button>
      )}
    </section>
  );
}

function DefenseMatrix({ members, analysis }) {
  return (
    <>
      <div className="team-defense-legend" aria-label="Multiplicadores de dano">
        <span>
          <b>×2 / ×4</b> Fraqueza
        </span>
        <span>
          <b>½ / ¼</b> Resistência
        </span>
        <span>
          <b>0</b> Imunidade
        </span>
      </div>
      <div className="matrix-wrap">
        <table className="type-matrix">
          <caption className="sr-only">Dano recebido por tipo de ataque</caption>
          <thead>
            <tr>
              <th scope="col">Ataque</th>
              {members.map(({ p, save }, index) => (
                <th scope="col" key={`${p.id}-${index}`}>
                  <PokemonSprite id={p.id} shiny={save?.shiny} female={save?.gender === 'female'} />
                  <span className="team-matrix-name" translate="no">
                    {save?.nickname || p.name}
                  </span>
                </th>
              ))}
              <th scope="col">Fracos</th>
              <th scope="col">Resistem</th>
            </tr>
          </thead>
          <tbody>
            {analysis.defense.map((row) => {
              const danger =
                row.weak.length >= 2 && row.weak.length > row.resist.length + row.immune.length;
              return (
                <tr key={row.type} className={danger ? 'danger-row' : ''}>
                  <th scope="row">
                    <TypeBadge type={row.type} />
                  </th>
                  {members.map(({ p }, index) => {
                    const m = row.multipliers[p.id];
                    return (
                      <td
                        key={`${p.id}-${index}`}
                        className={`mult mult-${String(m).replace('.', '_')}`}
                        title={`${p.name} recebe ×${m} de ${typeNames[row.type]}`}
                      >
                        {multiplierLabel(m)}
                      </td>
                    );
                  })}
                  <td className={row.weak.length >= 2 ? 'count-bad' : ''}>{row.weak.length}</td>
                  <td className={row.resist.length + row.immune.length ? 'count-good' : ''}>
                    {row.resist.length + row.immune.length}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

function TeamIndicator({ icon: Icon, title, types, empty, warn, onClick }) {
  return (
    <button type="button" className={warn ? 'warn' : 'ok'} onClick={onClick}>
      <span className="team-indicator-heading">
        <Icon size={17} aria-hidden="true" />
        <strong>{title}</strong>
        <ArrowRight size={14} aria-hidden="true" />
      </span>
      <small>{types.length ? types.map((type) => typeNames[type]).join(', ') : empty}</small>
    </button>
  );
}

function TrainerMatchups({
  members,
  attackTypes,
  onPokemon,
  trainerId,
  setTrainerId,
  mode,
  setMode,
}) {
  const trainers = teamBuilderTrainers(mode);
  const trainer = trainers.find((t) => t.id === trainerId) ?? trainers[0];
  const enemies = trainer.team.map(([id, level]) => ({ ...byId[id], level }));
  const uniqueMembers = [...new Map(members.map((member) => [member.p.id, member.p])).values()];
  const matchups = teamVsTrainer(uniqueMembers, enemies, attackTypes);
  const readiness = trainerReadiness(matchups);
  const simulation = battleScenarioHref(trainer.name, enemies, members[0]?.p.id);
  return (
    <div className="trainer-matchups">
      <div className="leader-mode-switch" role="group" aria-label="Versão das equipes">
        <button
          type="button"
          aria-pressed={mode === 'historia'}
          className={mode === 'historia' ? 'active' : ''}
          onClick={() => setMode('historia')}
        >
          PUE História
        </button>
        <button
          type="button"
          aria-pressed={mode === 'padrao'}
          className={mode === 'padrao' ? 'active' : ''}
          onClick={() => setMode('padrao')}
        >
          Equipes padrão
        </button>
        <small>Equipes conferidas com o PUE {TEAM_BUILDER_TRAINERS_VERSION}.</small>
      </div>
      <div className="trainer-picker" role="tablist" aria-label="Escolher adversário">
        {trainers.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={t.id === trainerId}
            className={t.id === trainerId ? 'active' : ''}
            onClick={() => setTrainerId(t.id)}
            title={t.name}
          >
            {t.portrait && <img src={characterPortraitPath(t.portrait)} alt="" />}
            <span>{t.name}</span>
          </button>
        ))}
      </div>
      <div className="readiness team-trainer-readiness">
        {trainer.portrait && <img src={characterPortraitPath(trainer.portrait)} alt="" />}
        <div>
          <strong>{readiness}%</strong>
          <span>
            dos Pokémon de {trainer.name} têm uma boa resposta na sua equipe (super efetivo sem ser
            fraco ao adversário).
          </span>
        </div>
        <span className="progress-track" aria-hidden="true">
          <i style={{ width: `${readiness}%` }} />
        </span>
      </div>
      {simulation && (
        <a className="secondary-button encounter-simulation" href={simulation}>
          Simular contra {trainer.name}
        </a>
      )}
      <div className="matchup-cards">
        {matchups.map(({ enemy, best, risky }, i) => (
          <article key={`${enemy.id}-${i}`} className="matchup-card">
            <button className="matchup-enemy" onClick={() => onPokemon(enemy.id)}>
              <PokemonSprite id={enemy.id} />
              <span>
                <strong>{enemy.name}</strong>
                <small>Nv. {enemy.level}</small>
                <span className="type-row">
                  {enemy.types.map((t) => (
                    <TypeBadge key={t} type={t} />
                  ))}
                </span>
              </span>
            </button>
            <div className="matchup-answers">
              <span className="answers-label good">
                <ShieldCheck size={13} /> Boas respostas
              </span>
              {best.length ? (
                <div className="mini-sprites">
                  {best.map((id) => (
                    <PokemonSprite key={id} id={id} alt={byId[id].name} title={byId[id].name} />
                  ))}
                </div>
              ) : (
                <small className="muted">Nenhuma vantagem clara.</small>
              )}
              {risky.length > 0 && (
                <>
                  <span className="answers-label bad">
                    <ShieldAlert size={13} /> Cuidado
                  </span>
                  <div className="mini-sprites">
                    {risky.map((id) => (
                      <PokemonSprite key={id} id={id} alt={byId[id].name} title={byId[id].name} />
                    ))}
                  </div>
                </>
              )}
            </div>
          </article>
        ))}
      </div>
      <p className="beginner-tip-inline">
        <Sparkles size={15} /> {trainer.tip}
      </p>
    </div>
  );
}

function EvSpots({ build }) {
  return (
    <div className="ev-spots">
      <h4 className="build-subtitle">
        <Dumbbell size={15} /> Onde treinar os EVs · PBA Wiki
      </h4>
      {build.focus.map((stat) => {
        const spots = evTrainingSpots(stat, {
          pokemon,
          evYieldFor: evYield,
          encountersFor: (id) => locations.species[id]?.encounters.filter((e) => !e.estimated),
        });
        return (
          <div key={stat} className="ev-spot-row">
            <span className="ev-stat">{STAT_LABELS[stat]}</span>
            <ul>
              {spots.map(({ pokemon: p, amount, encounter }) => (
                <li key={p.id}>
                  <PokemonSprite id={p.id} loading="lazy" />
                  <span>
                    <strong>
                      {p.name} <em>+{amount}</em>
                    </strong>
                    <small>
                      <MapPin size={10} /> {encounter.location} · {formatChance(encounter.chance)}
                    </small>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

const SAVE_STATS = [
  ['hp', 'HP'],
  ['atk', 'Attack'],
  ['def', 'Defense'],
  ['spa', 'Sp. Attack'],
  ['spd', 'Sp. Defense'],
  ['spe', 'Speed'],
];

function activeSaveMoves(member) {
  return member?.activeMoves ?? (member?.activeLoadout === 1 ? member.moves2 : member?.moves) ?? [];
}

function saveMoveTypes(member) {
  return [
    ...new Set(
      activeSaveMoves(member).flatMap((move) => {
        if (move.category === 'status' || !move.type) return [];
        const type = TYPES.find((entry) => entry.toLowerCase() === move.type.toLowerCase());
        return type ? [type] : [];
      }),
    ),
  ];
}

function SaveMoveList({ moves }) {
  return moves.length ? (
    <ul className="team-save-moves">
      {moves.map((move) => (
        <li key={move.id}>
          <strong>{move.name}</strong>
          {move.category === 'status' && <small>status</small>}
        </li>
      ))}
    </ul>
  ) : (
    <span>a informar</span>
  );
}

function SaveTeamDetails({ member }) {
  if (!member) return null;
  const facts = [
    ['Nível', member.level ?? 'a informar'],
    [
      'Natureza',
      member.nature ? (NATURES[member.nature]?.name ?? titleCaseId(member.nature)) : 'a informar',
    ],
    [
      'Habilidade',
      member.ability
        ? `${member.ability.name}${member.ability.hidden ? ' (oculta)' : ''}`
        : 'a informar',
    ],
    ['Item', member.held || (member.heldKnown ? 'nenhum' : 'a informar')],
    ['Bola', member.ball || 'a informar'],
    [
      'Sexo',
      member.gender === 'female'
        ? 'fêmea'
        : member.gender === 'male'
          ? 'macho'
          : member.gender || 'a informar',
    ],
    [
      'HP atual',
      member.hp != null
        ? `${member.hp}${member.stats ? ` / ${member.stats.hp}` : ''}`
        : 'a informar',
    ],
    ['Amizade', member.friend ?? 'a informar'],
    ['XP', member.xp ?? 'a informar'],
    [
      'PP',
      member.pp != null
        ? member.pp.toLocaleString('pt-BR', { maximumFractionDigits: 2 })
        : 'a informar',
    ],
    ['PP Ups', member.ppUps ?? 'a informar'],
    ['Condição', member.statusLabel || (member.statusKnown ? 'nenhuma' : 'a informar')],
  ];
  if (member.egg === true)
    facts.push([
      'Ovo',
      member.eggSteps != null ? `${member.eggSteps} passos` : 'passos a informar',
    ]);
  if (member.metZone)
    facts.push([
      'Encontro',
      `${member.metZone}${member.metLevel ? ` · Nv. ${member.metLevel}` : ''}`,
    ]);
  return (
    <section className="team-save-details" aria-label="Dados do save do Pokémon">
      <h4>
        <Download size={15} aria-hidden="true" /> Dados do save ·{' '}
        {member.origin === 'caixa' ? 'caixa' : 'equipe'}
      </h4>
      {member.nickname && (
        <p>
          <strong translate="no">{member.nickname}</strong> · {member.species}
        </p>
      )}
      <dl>
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <h5>{member.activeLoadout === 0 ? 'Kit 1 (ativo)' : 'Golpes / kit 1'}</h5>
      <SaveMoveList moves={member.moves} />
      {(member.moves2.length > 0 || member.activeLoadout === 1) && (
        <>
          <h5>{member.activeLoadout === 1 ? 'Kit 2 (ativo)' : 'Kit 2'}</h5>
          <SaveMoveList moves={member.moves2} />
        </>
      )}
      <div className="team-save-stat-scroll">
        <table className="team-save-stats">
          <caption>IVs, EVs e atributos no nível do save</caption>
          <thead>
            <tr>
              <th>Atributo</th>
              <th>IV</th>
              <th>EV</th>
              <th>Atual</th>
            </tr>
          </thead>
          <tbody>
            {SAVE_STATS.map(([key, label]) => (
              <tr key={key}>
                <th scope="row">{STAT_LABELS[label]}</th>
                <td>{member.ivs[key] ?? '—'}</td>
                <td>{member.evs[key] ?? '—'}</td>
                <td>{member.stats?.[key] ?? 'a informar'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {member.warnings.length > 0 && (
        <details className="team-save-warnings">
          <summary>Avisos dos dados do save ({member.warnings.length})</summary>
          <ul>
            {member.warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </details>
      )}
      {member.origin === 'equipe' && member.side && (
        <a className="secondary-button" href={`#tools/compare?equipe=${member.index}`}>
          Abrir no simulador <ArrowUpRight size={14} aria-hidden="true" />
        </a>
      )}
    </section>
  );
}

// Golpes sugeridos de cada candidato são determinísticos por espécie:
// o cache evita recalcular o pool inteiro a cada mudança da equipe.
const candidateMovesCache = new Map();
function candidateSuggestionMoves(p) {
  if (candidateMovesCache.has(p.id)) return candidateMovesCache.get(p.id);
  const source = suggestionMoves(p.id, moveCatalogue);
  const result = source.moves.length
    ? { moves: suggestMoves(p, recommendBuild(p), source.moves), source: source.source }
    : null;
  candidateMovesCache.set(p.id, result);
  return result;
}

// Learnset completo (dataset do jogo ou referência rotulada) para o cálculo
// de cobertura das sugestões — também determinístico por espécie.
const candidateLearnsetCache = new Map();
function candidateLearnset(p) {
  if (candidateLearnsetCache.has(p.id)) return candidateLearnsetCache.get(p.id);
  const source = suggestionMoves(p.id, moveCatalogue);
  const result = source.moves.length ? source : null;
  candidateLearnsetCache.set(p.id, result);
  return result;
}

const formatWeight = (value) =>
  new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 }).format(value);

const lowerFirst = (text) => (text ? text[0].toLowerCase() + text.slice(1) : text);

function statReasonText({ stat, teamAvg, value }) {
  return `Eleva ${STAT_LABELS[stat]} do time: média atual de ${teamAvg}, ele tem ${value}.`;
}

/** Motivo principal do cartão compacto: a primeira razão do balanço. */
function mainReasonText(suggestion, analysis) {
  const { fixes, walls, adds } = suggestion;
  if (fixes.length) {
    const type = fixes[0];
    const count = analysis.defense.find((row) => row.type === type)?.weak.length ?? 0;
    return `Resiste a ${typeNames[type]}, fraqueza de ${count} membros.`;
  }
  if (walls.length)
    return `Adiciona resistência a ${walls.map((type) => typeNames[type]).join(', ')}.`;
  if (adds.length) {
    const add = adds[0];
    return add.move
      ? `Cobre ${typeNames[add.type]} com ${add.move}.`
      : `Amplia a cobertura contra ${typeNames[add.type]}.`;
  }
  if (suggestion.statReasons.length) return statReasonText(suggestion.statReasons[0]);
  if (suggestion.roleReasons.length) return roleReasonText(suggestion.roleReasons[0]);
  return null;
}

function roleReasonText({ kind, roleLabel }) {
  const role = lowerFirst(roleLabel);
  if (kind === 'fast') return `O time não tem ninguém rápido; ele é ${role}.`;
  if (kind === 'tank') return `O time não tem um tanque; ele é ${role}.`;
  if (kind === 'special') return `O time está carregado no ataque físico; ele é ${role}.`;
  if (kind === 'physical') return `O time está carregado no ataque especial; ele é ${role}.`;
  return null;
}

function stepText(step) {
  if (step.method === 'level') return `${step.toName} no nível ${step.level}`;
  if (step.method === 'item') return `${step.toName} com ${step.item}`;
  if (step.text) return `${step.toName} (${step.text})`;
  return step.toName;
}

function baseRouteText(route) {
  if (route.kind === 'wild')
    return `em ${route.location} · ${route.chance != null ? formatChance(route.chance) : `Peso ${formatWeight(route.weight)}`} · ${encounterLevelLabel(route)}`;
  if (route.kind === 'static') return `no encontro especial em ${route.place}`;
  if (route.kind === 'fishing')
    return `pescando em ${route.zone}${route.chancePct != null ? ` · ${formatChance(route.chancePct)} na faixa` : ''}`;
  return '';
}

/** Linha "onde/como pegar" do cartão de sugestão, a partir da rota documentada. */
function obtainText(route, targetName) {
  if (!route) return null;
  if (route.kind === 'wild')
    return `Onde pegar: ${route.location} · ${route.disguised ? 'Disfarçado' : route.chance != null ? formatChance(route.chance) : `Peso ${formatWeight(route.weight)}${route.scalesWithParty ? ' (a tabela escala com o time, sem chance fixa)' : ''}`} · ${periodLabels[route.period] || 'Qualquer horário'} · ${encounterLevelLabel(route)}`;
  if (route.kind === 'static')
    return `Encontro especial: ${route.place} · ${route.method}${route.level ? ` · Nv. ${route.level}` : ''}`;
  if (route.kind === 'fishing')
    return `Pesca: ${route.zone}${route.chancePct != null ? ` · ${formatChance(route.chancePct)} na faixa` : ''}${route.rod ? ` · ${route.rod}` : ''}${route.min != null ? ` · Nv. ${route.min}–${route.max}` : ''}`;
  if (route.kind === 'evolution') {
    const baseName = route.steps[0]?.fromName ?? targetName;
    return `Onde pegar: capture ${baseName} ${baseRouteText(route.base)} e evolua: ${route.steps.map(stepText).join(' → ')}`;
  }
  if (route.kind === 'note') return `Como obter: ${route.text}`;
  return null;
}

export default function TeamBuilderPage({
  team,
  setTeam,
  saveResumo = null,
  teamSource = 'auto',
  applySaveTeam,
  applyManualTeam,
  manualTeam = [],
  hasManualTeam = false,
  caught,
  favorites,
  onPokemon,
  flash,
  route = 'team',
}) {
  const [tab, setTab] = useState('assembly');
  const [lang] = useState(() => getStoredLang());
  const [shareOpen, setShareOpen] = useState(false);
  const [copied, setCopied] = useState(null);
  const [dismissedShare, setDismissedShare] = useState(null);
  const [trainerId, setTrainerId] = useState('brock');
  const [trainerMode, setTrainerMode] = useState('historia');
  const [coverageMode, setCoverageMode] = useState(teamSource === 'save' ? 'save' : 'stab');
  const [openBuild, setOpenBuild] = useState(null);
  const [replacementIndex, setReplacementIndex] = useState(null);
  const pickerInput = useRef(null);
  const analysisPanel = useRef(null);
  const saveMembers = useMemo(
    () => teamBuilderMembers(team, saveResumo, teamSource),
    [team, saveResumo, teamSource],
  );
  const saveIds = useMemo(() => saveTeamIds(saveResumo), [saveResumo]);
  const unknown = useMemo(() => saveTeamUnknown(saveResumo), [saveResumo]);
  const boxIds = useMemo(() => (saveResumo ? saveBoxIds(saveResumo) : null), [saveResumo]);
  const usingSave = Boolean(saveResumo) && teamSource === 'save';
  useEffect(() => {
    setCoverageMode(teamSource === 'save' ? 'save' : 'stab');
  }, [teamSource]);
  const members = useMemberData(team, saveMembers);
  const attackTypes =
    coverageMode === 'stab'
      ? undefined
      : members.reduce((result, { p, moves, save }) => {
          const types =
            coverageMode === 'save'
              ? saveMoveTypes(save)
              : moves.filter((m) => m.category !== 'Status').map((m) => m.type);
          result[p.id] = [...new Set([...(result[p.id] ?? []), ...types])];
          return result;
        }, {});
  const analysis = analyzeTeam(
    members.map((m) => m.p),
    attackTypes,
  );
  const suggestionPool = gameFinalForms;
  const suggestionData = useMemo(() => {
    const uniqueSpecies = [...new Map(members.map((member) => [member.p.id, member.p])).values()];
    return teammateCandidates(uniqueSpecies, suggestionPool, {
      // obtainFor liga o portão de obtenção documentada e anota o cartão.
      learnsetFor: (p) => candidateLearnset(p),
      movesFor: (p) => candidateSuggestionMoves(p),
      obtainFor: (p) => obtainRoute(p.id),
    });
  }, [members, suggestionPool]);
  const suggestions = suggestionData.main.slice(0, 3);
  // Cartões de sugestão começam compactos; clicar expande um por um.
  const [expandedSuggestions, setExpandedSuggestions] = useState(() => new Set());
  const toggleSuggestion = (id) =>
    setExpandedSuggestions((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const add = (id) => {
    if (team.includes(id) || team.length >= MAX_TEAM) return;
    setTeam([...team, id]);
    flash?.(`${byId[id].name} entrou na equipe!`);
  };
  const remove = (index) => {
    setTeam(team.filter((_, i) => i !== index));
    if (index === replacementIndex) setReplacementIndex(null);
    if (team.length === 1) setTab('assembly');
  };
  const shown = openBuild !== null && members[openBuild] ? openBuild : 0;
  const detailed = members[shown];
  const replacement = replacementIndex !== null ? (members[replacementIndex]?.p ?? null) : null;

  // Equipe compartilhada por link (#team?equipe=v1-...): nunca sobrescreve a
  // equipe da pessoa sem ela confirmar no banner.
  const shared = readTeamShare(route);
  const showShared = shared && shared.code !== dismissedShare;
  const sharedIsCurrent =
    showShared &&
    shared.ok &&
    shared.team.length === team.length &&
    shared.team.every((id, i) => id === team[i]);
  const shareHref = teamShareHref(team);
  const shareUrl = shareHref
    ? `${window.location.origin}${window.location.pathname}${shareHref}`
    : '';
  const dismissShared = () => {
    setDismissedShare(shared.code);
    window.location.hash = 'team';
  };
  const useSharedTeam = () => {
    if (team.length && !window.confirm('Substituir a sua equipe atual pela equipe compartilhada?'))
      return;
    setTeam(shared.team);
    setTab('assembly');
    flash?.('Equipe compartilhada carregada no montador.');
    dismissShared();
  };
  const copyText = async (text, kind, message) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const area = document.createElement('textarea');
      area.value = text;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      area.remove();
    }
    setCopied(kind);
    flash?.(message);
    window.setTimeout(() => setCopied((current) => (current === kind ? null : current)), 2400);
  };
  const discordText = discordTeamText(
    [
      ...new Map(
        members.map(({ p, build }) => [
          p.id,
          lang === 'en'
            ? {
                name: p.name,
                // Os ids de tipo já são os nomes oficiais em inglês.
                typesLabel: p.types.join('/'),
                roleLabel: ROLE_LABELS_EN[build.role.id] ?? build.role.label,
              }
            : {
                name: p.name,
                typesLabel: p.types.map((type) => typeNames[type]).join('/'),
                roleLabel: build.role.label,
              },
        ]),
      ).values(),
    ],
    shareUrl,
    lang,
  );

  function openAnalysis(nextTab) {
    setTab(nextTab);
    requestAnimationFrame(() => {
      analysisPanel.current?.querySelector('[role="tab"][aria-selected="true"]')?.focus();
    });
  }
  function openPicker(index = null) {
    setReplacementIndex(index);
    setTab('assembly');
    requestAnimationFrame(() => pickerInput.current?.focus());
  }
  function pick(id) {
    if (!replacement) {
      add(id);
      pickerInput.current?.focus({ preventScroll: true });
      return;
    }
    if (team.includes(id)) return;
    setTeam(team.map((member, index) => (index === replacementIndex ? id : member)));
    setReplacementIndex(null);
    setOpenBuild(replacementIndex);
    flash?.(`${byId[id].name} entrou no lugar de ${replacement.name}.`);
    openAnalysis('builds');
  }

  return (
    <section className="team-page">
      <div className="page-title">
        <div>
          <h1>Montador de Equipe</h1>
          <p>Escolha até seis Pokémon e confira a cobertura do time.</p>
        </div>
        <span className="reference-chip">
          <Users size={14} /> {team.length} / {MAX_TEAM} na equipe
        </span>
      </div>

      {saveResumo && (
        <div className="team-share-banner team-save-banner" role="status">
          <Download size={18} aria-hidden="true" />
          <div>
            <strong>{usingSave ? 'Equipe do save' : 'Equipe do save disponível'}</strong>
            <p>
              {usingSave
                ? 'A equipe acompanha o último save importado. Alterações manuais passam a ser sua equipe própria.'
                : team.length
                  ? 'Sua equipe manual foi mantida. Você pode usar a equipe do save sem perder a anterior.'
                  : 'Use os Pokémon atuais do seu save no montador, com nível, golpes, natureza, IVs e EVs.'}
            </p>
            {unknown.length > 0 && (
              <p>Fora da Pokédex da wiki e não incluídos no montador: {unknown.join(', ')}.</p>
            )}
          </div>
          <div className="team-share-actions">
            {usingSave ? (
              <button
                type="button"
                className="secondary-button"
                onClick={() => {
                  applyManualTeam?.();
                  setCoverageMode('stab');
                }}
              >
                {hasManualTeam ? 'Voltar à equipe manual' : 'Montar manualmente'}
              </button>
            ) : (
              <button
                type="button"
                className="secondary-button"
                onClick={() => {
                  if (
                    team.length &&
                    !sameTeam(team, saveIds) &&
                    !window.confirm(
                      'Usar a equipe do save? Sua equipe manual será guardada para você voltar.',
                    )
                  )
                    return;
                  applySaveTeam?.();
                  setCoverageMode('save');
                }}
              >
                Usar equipe do save
              </button>
            )}
            {!usingSave && hasManualTeam && !sameTeam(team, manualTeam) && (
              <button type="button" className="text-button" onClick={() => applyManualTeam?.()}>
                Restaurar equipe manual anterior
              </button>
            )}
          </div>
        </div>
      )}

      {showShared && !shared.ok && (
        <div className="team-share-banner team-share-error" role="alert">
          <ShieldAlert size={18} aria-hidden="true" />
          <div>
            <strong>Link de equipe não carregado</strong>
            <p>{TEAM_SHARE_ERRORS[shared.reason] ?? TEAM_SHARE_ERRORS.invalid}</p>
          </div>
          <button type="button" className="secondary-button" onClick={dismissShared}>
            Entendi
          </button>
        </div>
      )}
      {showShared && shared.ok && (
        <div className="team-share-banner" role="status">
          <Share2 size={18} aria-hidden="true" />
          <div>
            <strong>
              {sharedIsCurrent
                ? 'Esta já é a sua equipe atual'
                : 'Você abriu uma equipe compartilhada'}
            </strong>
            <div className="team-share-members">
              {shared.team.map((id) => (
                <span key={id}>
                  <PokemonSprite id={id} />
                  {byId[id].name}
                </span>
              ))}
            </div>
            {!sharedIsCurrent && (
              <p>
                {team.length
                  ? 'Usar esta equipe substitui a sua equipe atual do montador.'
                  : 'Use esta equipe para começar a analisar no montador.'}
              </p>
            )}
          </div>
          <div className="team-share-actions">
            {!sharedIsCurrent && (
              <button type="button" className="secondary-button" onClick={useSharedTeam}>
                Usar esta equipe
              </button>
            )}
            <button type="button" className="text-button" onClick={dismissShared}>
              {sharedIsCurrent ? 'Entendi' : 'Manter a minha'}
            </button>
          </div>
        </div>
      )}

      <div className="team-slots" aria-label="Sua equipe">
        {Array.from({ length: MAX_TEAM }, (_, i) => {
          const member = members[i];
          if (!member)
            return (
              <button
                type="button"
                className="team-slot empty"
                key={`empty-${i}`}
                aria-label={`Adicionar Pokémon no espaço ${i + 1}`}
                onClick={() => openPicker()}
              >
                <Plus size={20} aria-hidden="true" />
                <span>Adicionar</span>
              </button>
            );
          const { p, build, save } = member;
          const duplicate = team.filter((id) => id === p.id).length > 1;
          const suffix = duplicate ? ` (espaço ${i + 1})` : '';
          return (
            <article
              className={`team-slot ${shown === i ? 'active' : ''}`}
              key={`${p.id}-${i}`}
              style={{ '--poke-color': typeColors[p.types[0]] }}
            >
              <button
                className="team-slot-main"
                onClick={() => {
                  setOpenBuild(i);
                  openAnalysis('builds');
                }}
                aria-label={`Ver build de ${p.name}${suffix}`}
              >
                <MemberArt id={p.id} shiny={save?.shiny} female={save?.gender === 'female'} />
                <strong translate="no">{save?.nickname || p.name}</strong>
                {save?.nickname && <small className="team-slot-role">{p.name}</small>}
                <span className="type-row">
                  {p.types.map((t) => (
                    <TypeBadge key={t} type={t} />
                  ))}
                </span>
                <small className="team-slot-role">
                  {save
                    ? `Nv. ${save.level ?? 'a informar'}${save.shiny ? ' · shiny' : ''}${save.alfa ? ' · Alfa' : ''}`
                    : build.role.label}
                </small>
              </button>
              <button
                className="team-slot-remove"
                onClick={() => remove(i)}
                aria-label={`Remover ${p.name} da equipe${suffix}`}
              >
                <X size={14} />
              </button>
            </article>
          );
        })}
      </div>
      {team.length > 0 && (
        <div className="team-toolbar">
          <button
            type="button"
            className="secondary-button"
            aria-expanded={shareOpen}
            onClick={() => setShareOpen((open) => !open)}
          >
            <Share2 size={14} aria-hidden="true" /> Compartilhar equipe
          </button>
          <button
            className="text-button"
            onClick={() => {
              if (window.confirm('Esvaziar a equipe atual?')) {
                setTeam([]);
                setShareOpen(false);
                openPicker();
              }
            }}
          >
            <Trash2 size={14} /> Esvaziar equipe
          </button>
        </div>
      )}
      {team.length > 0 && shareOpen && (
        <section className="team-share-panel" aria-label="Compartilhar equipe por link">
          <p>
            A equipe viaja no próprio link, sem servidor: quem abrir vê os mesmos{' '}
            {new Set(team).size === 1 ? 'Pokémon' : `${new Set(team).size} Pokémon`} no montador e
            escolhe se quer usar.
            {new Set(team).size !== team.length &&
              ' O link compartilha espécies únicas; repetições da equipe do save não entram nele.'}
          </p>
          <label className="team-share-link">
            <span>Link da equipe</span>
            <input
              type="text"
              readOnly
              value={shareUrl}
              aria-label="Link da equipe"
              onFocus={(event) => event.target.select()}
            />
          </label>
          <div className="team-share-buttons">
            <button
              type="button"
              className="secondary-button"
              onClick={() => copyText(shareUrl, 'link', 'Link da equipe copiado!')}
            >
              {copied === 'link' ? (
                <Check size={14} aria-hidden="true" />
              ) : (
                <Copy size={14} aria-hidden="true" />
              )}
              {copied === 'link' ? 'Link copiado' : 'Copiar link'}
            </button>
            <button
              type="button"
              className="secondary-button"
              onClick={() => copyText(discordText, 'discord', 'Texto para o Discord copiado!')}
            >
              {copied === 'discord' ? (
                <Check size={14} aria-hidden="true" />
              ) : (
                <Copy size={14} aria-hidden="true" />
              )}
              {copied === 'discord' ? 'Texto copiado' : 'Copiar texto para Discord'}
            </button>
            {typeof navigator !== 'undefined' && navigator.share && (
              <button
                type="button"
                className="secondary-button"
                onClick={() =>
                  navigator
                    .share({ title: 'Minha equipe no PokéAtlas', text: discordText, url: shareUrl })
                    .catch(() => {})
                }
              >
                <Share2 size={14} aria-hidden="true" /> Enviar…
              </button>
            )}
          </div>
        </section>
      )}

      <div className="team-layout" ref={analysisPanel}>
        {members.length > 0 && (
          <div className="team-summary-cards" aria-label="Resumo da equipe">
            <TeamIndicator
              icon={ShieldAlert}
              title="Fraquezas compartilhadas"
              types={analysis.sharedWeaknesses.map(({ type }) => type)}
              empty="Nenhuma em comum"
              warn={analysis.sharedWeaknesses.length > 0}
              onClick={() => openAnalysis('defense')}
            />
            <TeamIndicator
              icon={Swords}
              title={`Cobertura ofensiva ${analysis.coverage}/${TYPES.length}`}
              types={analysis.uncovered}
              empty="Cobre todos os tipos"
              warn={analysis.uncovered.length > 4}
              onClick={() => openAnalysis('offense')}
            />
            <TeamIndicator
              icon={ShieldCheck}
              title="Tipos sem resistência"
              types={analysis.unresisted}
              empty="Todos os tipos têm resposta"
              warn={analysis.unresisted.length > 4}
              onClick={() => openAnalysis('defense')}
            />
          </div>
        )}
        {analysis.repeatedTypes.length > 0 && (
          <p className="team-hint">
            <Info size={14} /> Três ou mais membros de tipo{' '}
            {analysis.repeatedTypes.map((type) => typeNames[type]).join(', ')}.
          </p>
        )}
        <SectionTabs
          label="Análise da equipe"
          className="atlas-feature-tabs"
          tabs={teamTabs}
          value={tab}
          onChange={setTab}
          keepMounted
          renderTab={({ label, image }) => (
            <span>
              <img src={BASE + image} alt="" />
              <strong>{label}</strong>
            </span>
          )}
          renderPanel={(panel) => {
            if (panel === 'assembly') {
              return (
                <>
                  <Picker
                    team={team}
                    onAdd={pick}
                    caught={caught}
                    favorites={favorites}
                    boxIds={boxIds}
                    inputRef={pickerInput}
                    replacement={replacement}
                    onCancel={() => openPicker()}
                  />
                  {!replacement && suggestions.length > 0 && (
                    <section className="teammate-suggestions">
                      <h3>
                        <Lightbulb size={17} /> Sugestões para completar
                        <small>Só Pokémon obteníveis no jogo</small>
                      </h3>
                      <div className="suggestion-grid">
                        {suggestions.map((suggestion) => {
                          const { pokemon: p, fixes, walls, adds } = suggestion;
                          const obtain = obtainText(suggestion.obtain, p.name);
                          const expanded = expandedSuggestions.has(p.id);
                          const mainReason = mainReasonText(suggestion, analysis);
                          return (
                            <article
                              key={p.id}
                              className={`suggestion-card${expanded ? ' is-expanded' : ''}`}
                              onClick={() => toggleSuggestion(p.id)}
                              aria-expanded={expanded}
                            >
                              <PokemonSprite id={p.id} />
                              <div className="suggestion-main">
                                <strong>{p.name}</strong>
                                <span className="suggestion-types">
                                  {p.types.map((type) => (
                                    <TypeBadge key={type} type={type} />
                                  ))}
                                </span>
                                {mainReason && (
                                  <small className="suggestion-main-reason">{mainReason}</small>
                                )}
                              </div>
                              <div className="suggestion-actions">
                                <button
                                  type="button"
                                  className="secondary-button"
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    add(p.id);
                                  }}
                                  aria-label={`Adicionar ${p.name} sugerido à equipe`}
                                >
                                  <Plus size={14} aria-hidden="true" />
                                </button>
                                <ChevronDown
                                  size={15}
                                  aria-hidden="true"
                                  className="suggestion-chevron"
                                />
                              </div>
                              {expanded && (
                                <div className="suggestion-details">
                                  {fixes.map((type) => {
                                    const count = analysis.defense.find(
                                      (row) => row.type === type,
                                    ).weak.length;
                                    return (
                                      <small key={type}>
                                        Resiste a {typeNames[type]}, fraqueza de {count} membros.
                                      </small>
                                    );
                                  })}
                                  {walls.length > 0 && (
                                    <small>
                                      Adiciona resistência a{' '}
                                      {walls.map((type) => typeNames[type]).join(', ')}.
                                    </small>
                                  )}
                                  {adds.map((add) => (
                                    <small key={add.type}>
                                      {add.move
                                        ? `Cobre ${typeNames[add.type]} com ${add.move}.`
                                        : `Amplia a cobertura contra ${typeNames[add.type]}.`}
                                    </small>
                                  ))}
                                  {suggestion.statReasons.map((reason) => (
                                    <small key={reason.stat}>{statReasonText(reason)}</small>
                                  ))}
                                  {suggestion.roleReasons.map((reason) => (
                                    <small key={reason.kind}>{roleReasonText(reason)}</small>
                                  ))}
                                  <small>
                                    <span>Natureza sugerida pelo perfil:</span>{' '}{suggestion.build.nature.name} ({suggestion.build.nature.effect})
                                  </small>
                                  <small>
                                    <span>Natureza histórica de espécime ideal (resgate/NPC):</span>{' '}{suggestion.nature.name} ({suggestion.nature.effect})
                                  </small>
                                  {suggestion.keyMoves.length > 0 && (
                                    <small>
                                      {`Golpes: ${suggestion.keyMoves.map((move) => move.name).join(', ')}${suggestion.movesSource === 'reference' ? ' (learnset de referência)' : ''}`}
                                    </small>
                                  )}
                                  {obtain && (
                                    <small className="suggestion-obtain">
                                      <MapPin size={10} /> {obtain}
                                    </small>
                                  )}
                                  <button
                                    type="button"
                                    className="text-button suggestion-detail-button"
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      onPokemon(p.id);
                                    }}
                                  >
                                    Ver ficha
                                  </button>
                                </div>
                              )}
                            </article>
                          );
                        })}
                      </div>
                    </section>
                  )}
                </>
              );
            }
            if (panel !== tab) return null;
            if (!members.length)
              return (
                <div className="empty-state team-empty">
                  <h3>Adicione um Pokémon para analisar a equipe.</h3>
                  <button type="button" className="secondary-button" onClick={() => openPicker()}>
                    Escolher Pokémon
                  </button>
                </div>
              );
            return (
              <>
                {(tab === 'offense' || tab === 'trainers') && (
                  <div className="coverage-mode" role="radiogroup" aria-label="Base da cobertura">
                    <span>Calcular ataque por:</span>
                    <label>
                      <input
                        type="radio"
                        name="coverage"
                        checked={coverageMode === 'stab'}
                        onChange={() => setCoverageMode('stab')}
                      />
                      Tipos dos Pokémon (STAB)
                    </label>
                    <label>
                      <input
                        type="radio"
                        name="coverage"
                        checked={coverageMode === 'moves'}
                        onChange={() => setCoverageMode('moves')}
                      />
                      Golpes sugeridos
                    </label>
                    {saveResumo && (
                      <label>
                        <input
                          type="radio"
                          name="coverage"
                          checked={coverageMode === 'save'}
                          onChange={() => setCoverageMode('save')}
                        />
                        Golpes do save
                      </label>
                    )}
                  </div>
                )}

                {tab === 'defense' && <DefenseMatrix members={members} analysis={analysis} />}
                {tab === 'offense' && (
                  <div className="offense-grid">
                    {analysis.offense.map((row) => (
                      <div
                        key={row.type}
                        className={`offense-cell ${row.hitters.length ? '' : 'uncovered'}`}
                        style={{ '--type-color': typeColors[row.type] }}
                      >
                        <TypeBadge type={row.type} />
                        <div className="mini-sprites">
                          {[...new Set(row.hitters)].map((id) => (
                            <PokemonSprite
                              key={id}
                              id={id}
                              alt={byId[id].name}
                              title={byId[id].name}
                            />
                          ))}
                          {!row.hitters.length && <small>Sem super efetivo</small>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                {tab === 'trainers' && (
                  <TrainerMatchups
                    members={members}
                    attackTypes={attackTypes}
                    onPokemon={onPokemon}
                    trainerId={trainerId}
                    setTrainerId={setTrainerId}
                    mode={trainerMode}
                    setMode={setTrainerMode}
                  />
                )}
                {tab === 'builds' && detailed && (
                  <div className="team-build-detail">
                    <div
                      className="build-member-switch"
                      role="tablist"
                      aria-label="Membro da equipe"
                    >
                      {members.map(({ p, save }, index) => (
                        <button
                          key={`${p.id}-${index}`}
                          role="tab"
                          aria-selected={index === shown}
                          className={index === shown ? 'active' : ''}
                          onClick={() => setOpenBuild(index)}
                        >
                          <PokemonSprite
                            id={p.id}
                            shiny={save?.shiny}
                            female={save?.gender === 'female'}
                          />
                          <span translate="no">{save?.nickname || p.name}</span>
                        </button>
                      ))}
                    </div>
                    <SaveTeamDetails member={detailed.save} />
                    <BuildSummary
                      p={detailed.p}
                      build={detailed.build}
                      moves={detailed.moves}
                      alternateMoves={detailed.alternateMoves}
                    >
                      <EvSpots build={detailed.build} />
                      <div className="team-build-actions">
                        <button
                          type="button"
                          className="secondary-button"
                          onClick={() => openPicker(shown)}
                        >
                          <ArrowLeftRight size={15} aria-hidden="true" /> Trocar {detailed.p.name}
                        </button>
                        <button
                          type="button"
                          className="text-button"
                          onClick={() => onPokemon(detailed.p.id)}
                        >
                          Abrir ficha de {detailed.p.name} <ArrowUpRight size={14} />
                        </button>
                      </div>
                    </BuildSummary>
                  </div>
                )}
              </>
            );
          }}
        />
        <p className="source-note">
          <Info size={14} />
<span>Fórmulas de FR/LG e tabela de tipos estendida com Fada.</span>{' '}
          <span>Os golpes sugeridos mantêm o conjunto histórico da ferramenta (PUE 1.0.14; níveis revalidados em 1.4.0c).</span>{' '}
          <span>A nova compatibilidade informativa não foi incluída nas recomendações; obtenção e legalidade dos golpes não estão confirmadas.</span>{' '}
          <span>Quando a espécie não está no dataset, o cartão indica o learnset de referência (FR/LG ou PokeAPI).</span>{' '}
          <span>As sugestões para completar o time consideram apenas os Pokémon com obtenção documentada e equilibram tipos, atributos e papéis.</span>{' '}
          <span>Os papéis citados nas sugestões são uma heurística de referência, não uma regra do jogo.</span>{' '}
        </p>
      </div>
    </section>
  );
}
