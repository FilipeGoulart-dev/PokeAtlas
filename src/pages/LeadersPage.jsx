import { useMemo, useState } from 'react';
import { pokemonById } from '../pokedex.js';
import PokemonSprite from '../components/PokemonSprite.jsx';
import SectionTabs from '../components/SectionTabs.jsx';
import { battleScenarioHref } from '../battleScenario.js';
import { BASE } from '../assetPath.js';
import { characterPortraitPath } from '../trainerProfile.js';
import { pbaLeaders as leaders } from '../data/pba-leaders.js';
import battles from '../data/pue-battle-rosters.json' with { type: 'json' };
import release from '../data/pue-release.json' with { type: 'json' };
import exploration from '../data/pue-exploration.json' with { type: 'json' };
import gymTeams from '../data/pue-gym-teams.json' with { type: 'json' };
import { characterPortrait } from '../characterPortraits.js';
import { typeColors, normalizeSearch } from '../lib';
import gameCatalogues from '../data/pba-game-catalogues.json' with { type: 'json' };
import TypeBadge from '../TypeBadge.jsx';
import { ChevronRight, Shield, Sparkles, Info, Search } from 'lucide-react';
import '../catalogues.css';
import './LeadersPage.css';

function TrainerPortrait({ portrait, name, illustrative, own, compact }) {
  const [failedPortrait, setFailedPortrait] = useState(null);
  if (!portrait || portrait === failedPortrait) return null;

  return (
    <div
      className={
        compact ? 'battle-participant-portrait' : 'trainer-portrait battle-versus-portrait'
      }
    >
      <img
        src={characterPortraitPath(portrait)}
        alt={
          (illustrative
            ? 'Retrato ilustrativo de '
            : own
              ? 'Retrato próprio do PokéAtlas de '
              : 'Retrato de confronto de ') + name
        }
        loading="lazy"
        onError={() => setFailedPortrait(portrait)}
      />
    </div>
  );
}

function BattlePoster({
  name,
  label,
  area,
  level,
  portrait,
  illustrative,
  own,
  accent,
  details,
  children,
}) {
  return (
    <div className="battle-poster" style={{ '--poster-accent': accent }}>
      <div className="trainer-overview">
        {portrait && (
          <TrainerPortrait portrait={portrait} name={name} illustrative={illustrative} own={own} />
        )}
        <div className="battle-poster-info">
          {label && <span className="eyebrow">{label}</span>}
          <h3>{name}</h3>
          {area && <p>{area}</p>}
          {illustrative && <small className="portrait-note">Retrato ilustrativo</small>}
          {own && <small className="portrait-note">Arte própria do PokéAtlas</small>}
          <div className="battle-poster-meta">
            {details}
            {level && <span className="trainer-level">Nv. {level}</span>}
          </div>
        </div>
      </div>
      {children}
    </div>
  );
}

function TrainerCard({ trainer, onPokemon, storyMode, playerId }) {
  const source =
    gymTeams[{ lt_surge: 'surge', giovanni: 'giovanni_gym' }[trainer.id] ?? trainer.id];
  const storyTeam = storyMode && source?.storyParty;
  const team = (storyTeam || source?.party)?.map(({ id, level }) => [id, level]) ?? trainer.team;
  const shownName = storyTeam ? source.storyName : trainer.name;
  const portrait = storyTeam ? source.storyPortrait || trainer.pueStoryPortrait : trainer.portrait;
  const shownStory =
    storyTeam && trainer.id === 'giovanni'
      ? 'Blue reabre o ginásio após a Silph Co. e entrega a Insígnia da Terra ao final do desafio.'
      : storyTeam && trainer.pueStoryStory
        ? trainer.pueStoryStory
        : trainer.story;
  const shownTip =
    storyTeam && trainer.id === 'giovanni'
      ? 'Blue usa seis Pokémon do tipo Terra. Confira as tipagens secundárias ao escolher seus golpes.'
      : storyTeam && trainer.pueStoryTip
        ? trainer.pueStoryTip
        : trainer.tip;
  const simulation = battleScenarioHref(
    shownName,
    team.map(([id, level]) => ({ id, level })),
    playerId,
  );
  const levels = team.map(([, level]) => level);
  const levelLabel = `${Math.min(...levels)}–${Math.max(...levels)}`;
  return (
    <article className="trainer-card battle-trainer-card">
      <BattlePoster
        name={shownName}
        label={`${storyTeam ? 'PUE História · ' : ''}Insígnia ${trainer.badge}`}
        area={trainer.city}
        level={levelLabel}
        portrait={portrait}
        accent={typeColors[trainer.type]}
        details={<TypeBadge type={trainer.type} />}
      >
        <div className="trainer-team">
          {team.map(([id, level], i) => (
            <button
              key={`${id}-${i}`}
              onClick={() => onPokemon(id)}
              title={`Ver ${pokemonById[id].name}`}
            >
              <PokemonSprite id={id} alt={pokemonById[id].name} />
              <strong>{pokemonById[id].name}</strong>
              <small>Nv. {level}</small>
            </button>
          ))}
        </div>
      </BattlePoster>
      <div className="trainer-tip">
        <Sparkles size={17} />
        <p>{shownTip}</p>
      </div>
      <div className="trainer-story">
        <strong>CONTEXTO NA HISTÓRIA</strong>
        <p>{shownStory}</p>
      </div>
      {trainer.variantNote && <p className="fine-print">{trainer.variantNote}</p>}
      {simulation && (
        <a className="secondary-button encounter-simulation" href={simulation}>
          Simular contra {shownName}
        </a>
      )}
    </article>
  );
}

const enemyLocations = (id) => {
  if (id === 'route24_rocket') return 'Rota 24';
  if (id.startsWith('rh_')) return 'Esconderijo Rocket · Celadon';
  if (id.startsWith('cgc_grunt')) return 'Game Corner · Celadon';
  if (id.startsWith('rocket_pocket_')) return 'Cerulean · evento Rocket';
  if (id.startsWith('rocket_grunt_tower_')) return 'Torre Pokémon · Lavender';
  if (id.startsWith('rocket_ship_')) return 'S.S. Anne · Vermilion';
  if (/^rocket_(\d+|proton)$/.test(id)) return 'Monte Lua';
  if (id.startsWith('silph_')) return 'Silph Co. · Saffron';
  if (id.startsWith('rb_')) return 'Celadon · área Rocket';
  if (id.startsWith('pue_dive_')) return 'Profundezas de Cerulean';
  if (id === 'pue_galactic_pewter') return 'Pewter · história alternativa';
  return 'Localização específica não mapeada';
};
const gameMoveById = new Map(gameCatalogues.moves.map((move) => [move.id, move]));
const factionAccent = {
  team_rocket: '#e98678',
  rocket_executive: '#e98678',
  galactic_grunt: '#ac9de4',
};

function BattleCard({ record, onPokemon }) {
  const [teamIndex, setTeamIndex] = useState(0);
  const [partyLevel, setPartyLevel] = useState(30);
  const [progress, setProgress] = useState('4');
  const ceilings = exploration.levelCeilings;
  const cap = ceilings
    ? progress === 'hall'
      ? ceilings.champion
      : ceilings.badges[progress]
    : 100;
  const scalingParty = record.scaling?.map(({ line, gap }) => {
    const level = Math.max(2, Math.min(cap, Number(partyLevel) || 2) - gap);
    const slot = line.findLast(({ at }) => at <= level) ?? line[0];
    return { species: slot.name, id: slot.id, level, moves: [], sprite: slot.sprite };
  });
  const party = scalingParty ?? record.teams?.[teamIndex]?.party ?? record.party ?? [];
  const image = characterPortrait(record.id);
  const levels = party.map(({ level }) => level);
  const minLevel = Math.min(...levels);
  const maxLevel = Math.max(...levels);
  const levelLabel = minLevel === maxLevel ? minLevel : `${minLevel}–${maxLevel}`;
  const hasMoves = party.some(({ moves }) => moves.length > 0);
  return (
    <article className="trainer-card battle-trainer-card">
      <BattlePoster
        name={record.name}
        label={battles.factionLabels[record.faction]}
        area={record.area || (record.faction ? enemyLocations(record.id) : undefined)}
        level={party.length > 0 ? (record.levelRange ?? levelLabel) : undefined}
        portrait={image?.file}
        illustrative={image?.illustrative}
        own={image?.own}
        accent={factionAccent[record.faction]}
      >
        {record.scaling && (
          <label>
            Nível mais alto da sua equipe{' '}
            <input
              type="number"
              min="2"
              max="100"
              value={partyLevel}
              onChange={(e) =>
                setPartyLevel(
                  e.target.value === ''
                    ? ''
                    : Math.max(2, Math.min(100, Math.trunc(Number(e.target.value)))),
                )
              }
            />
          </label>
        )}
        {record.scaling && ceilings && (
          <label>
            Progresso da campanha{' '}
            <select value={progress} onChange={(e) => setProgress(e.target.value)}>
              {[4, 5, 6, 7, 8].map((count) => (
                <option key={count} value={count}>
                  {count} insígnias
                </option>
              ))}
              <option value="hall">Hall da Fama</option>
            </select>
          </label>
        )}
        {record.participants && (
          <ul className="battle-participants" aria-label="Participantes do confronto">
            {record.participants.map(({ name }) => {
              const participant = characterPortrait('guide-' + name.toLowerCase());
              return (
                <li key={name}>
                  <TrainerPortrait
                    portrait={participant?.file}
                    name={name}
                    illustrative={participant?.illustrative}
                    own={participant?.own}
                    compact
                  />
                  <span>{name}</span>
                  {participant?.illustrative && (
                    <small className="portrait-note">Retrato ilustrativo</small>
                  )}
                  {participant?.own && (
                    <small className="portrait-note">Arte própria do PokéAtlas</small>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {record.teams && (
          <label className="battle-starter">
            Inicial do rival
            <select
              value={teamIndex}
              onChange={(event) => setTeamIndex(Number(event.target.value))}
            >
              {record.teams.map(({ label }, index) => (
                <option key={label} value={index}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        )}
        {party.length > 0 && (
          <div className="trainer-team">
            {party.map(({ species, level, id, sprite }, index) => (
              <button
                key={species + index}
                onClick={() => onPokemon(id)}
                disabled={!id}
                title={`Ver ${species}`}
              >
                {sprite ? (
                  <img
                    src={BASE + 'trainers/pue/battles/pokemon/' + sprite}
                    alt=""
                    loading="lazy"
                  />
                ) : id ? (
                  <PokemonSprite id={id} alt="" />
                ) : null}
                <strong>{species}</strong>
                <small>Nv. {record.levelRange ?? level}</small>
              </button>
            ))}
          </div>
        )}
      </BattlePoster>
      {hasMoves && (
        <details className="battle-move-details">
          <summary>Golpes registrados</summary>
          {party.map(
            ({ species, moves }, index) =>
              moves.length > 0 && (
                <div key={species + index}>
                  <strong>{species}</strong>
                  <div className="enemy-moves">
                    {moves.map((move) => (
                      <span key={move}>
                        {gameMoveById.get(move)?.name || move.replaceAll('_', ' ')}
                      </span>
                    ))}
                  </div>
                </div>
              ),
          )}
        </details>
      )}
      {record.note && <p className="fine-print">{record.note}</p>}
    </article>
  );
}

function BattleGrid({ records, onPokemon }) {
  return (
    <div className="trainers-grid">
      {records.map((record) => (
        <BattleCard key={record.id} record={record} onPokemon={onPokemon} />
      ))}
    </div>
  );
}

function EnemyRoster({ onPokemon, initialQuery = '' }) {
  const [query, setQuery] = useState(initialQuery);
  const [faction, setFaction] = useState('all');
  const trainers = useMemo(
    () =>
      battles.enemies.filter((trainer) => {
        if (faction !== 'all' && trainer.faction !== faction) return false;
        const haystack = normalizeSearch(
          [
            trainer.id,
            trainer.name,
            battles.factionLabels[trainer.faction],
            trainer.area || enemyLocations(trainer.id),
            ...(trainer.party ?? []).flatMap(({ species, moves }) => [
              species,
              ...moves.map((move) => gameMoveById.get(move)?.name || move),
            ]),
            ...(trainer.scaling ?? []).flatMap(({ line }) => line.map(({ name }) => name)),
          ].join(' '),
        );
        return haystack.includes(normalizeSearch(query));
      }),
    [query, faction],
  );
  const appearances =
    faction === 'all' || faction === 'galactic_grunt'
      ? battles.appearances.filter(({ name, area }) =>
          normalizeSearch(`${name} ${area} Equipe Galáctica`).includes(normalizeSearch(query)),
        )
      : [];
  return (
    <div className="enemy-roster">
      <div className="catalogue-filters">
        <label className="search-box">
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            aria-label="Buscar adversários"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar treinador, local, Pokémon ou golpe"
          />
        </label>
        <select
          value={faction}
          onChange={(event) => setFaction(event.target.value)}
          aria-label="Filtrar facção"
        >
          <option value="all">Todas as facções</option>
          {Object.entries(battles.factionLabels).map(([id, label]) => (
            <option key={id} value={id}>
              {label} · {battles.enemies.filter((trainer) => trainer.faction === id).length}
            </option>
          ))}
        </select>
      </div>
      <p className="catalogue-results" aria-live="polite">
        {trainers.length} de {battles.enemies.length} registros de batalha
      </p>
      <BattleGrid records={trainers} onPokemon={onPokemon} />
      {trainers.length === 0 && appearances.length === 0 && (
        <p className="empty-state">Nenhum treinador encontrado.</p>
      )}
      {appearances.length > 0 && (
        <section className="battle-section">
          <h2>Aparições da Equipe Galáctica</h2>
          <p className="info-note">
            Estes NPCs aparecem em cenas sem equipe de batalha registrada.
          </p>
          <BattleGrid
            records={appearances.map((record) => ({ ...record, id: record.name }))}
            onPokemon={onPokemon}
          />
        </section>
      )}
    </div>
  );
}

const leagueTabs = [
  { id: 'story', label: 'História PUE' },
  { id: 'classic', label: 'Roteiro clássico' },
  { id: 'elite', label: 'Elite dos Quatro' },
];

function LeagueRoster({ onPokemon }) {
  const [phase, setPhase] = useState('story');
  return (
    <SectionTabs
      label="Equipes da Liga"
      tabs={leagueTabs}
      value={phase}
      onChange={setPhase}
      className="league-tabs"
    >
      {phase === 'story' && (
        <>
          <p className="info-note">
            Na História PUE, quatro vitórias nos grupos classificam para a chave. Oitavas e grupos
            usam três Pokémon. A partir das quartas, use seis. Depois da final com Kai, as quatro
            provas liberam Lance.
          </p>
          <section className="battle-section">
            <h2>Inscritos da História PUE · Nv. 60</h2>
            <BattleGrid records={battles.league.story.entrants} onPokemon={onPokemon} />
          </section>
          <section className="battle-section">
            <h2>Provas e disputa do título · Nv. 60</h2>
            <BattleGrid
              records={[...battles.league.story.exams, battles.league.story.champion]}
              onPokemon={onPokemon}
            />
          </section>
        </>
      )}
      {phase === 'classic' && (
        <>
          {battles.league.rounds.map(({ title, level, entrants }) => (
            <section key={title} className="battle-section">
              <h2>
                {title} · Nv. {level}
              </h2>
              <BattleGrid records={entrants} onPokemon={onPokemon} />
            </section>
          ))}
          <section className="battle-section">
            <h2>Final</h2>
            <BattleGrid records={battles.league.final} onPokemon={onPokemon} />
          </section>
        </>
      )}
      {phase === 'elite' && (
        <section className="battle-section">
          <h2>Equipes da Elite dos Quatro</h2>
          <p className="info-note">
            Estas equipes estão nos dados de treinadores. Consulte o Roteiro clássico para ver as
            equipes usadas nas fases do torneio.
          </p>
          <BattleGrid records={battles.league.elite} onPokemon={onPokemon} />
        </section>
      )}
    </SectionTabs>
  );
}

function RivalRoster({ onPokemon }) {
  const [mode, setMode] = useState('story');
  const final = battles.league.story.entrants.find(({ id }) => id === 'liga-kai');
  const records =
    mode === 'story' && final
      ? [...battles.rivals.story, { ...final, area: 'Final da Liga Pokémon · Planalto Índigo' }]
      : battles.rivals[mode];
  return (
    <>
      <div className="leader-mode-control">
        <div>
          <strong>Encontros com o rival</strong>
          <small>O nome do rival pode ser escolhido no jogo.</small>
        </div>
        <div className="leader-mode-switch" role="group" aria-label="Roteiro do rival">
          <button
            aria-pressed={mode === 'story'}
            className={mode === 'story' ? 'active' : ''}
            onClick={() => setMode('story')}
          >
            História PUE
          </button>
          <button
            aria-pressed={mode === 'original'}
            className={mode === 'original' ? 'active' : ''}
            onClick={() => setMode('original')}
          >
            Roteiro original
          </button>
        </div>
      </div>
      <BattleGrid records={records} onPokemon={onPokemon} />
    </>
  );
}

const trainerTabs = [
  {
    id: 'gyms',
    label: 'Líderes de ginásio',
    description: leaders.length + ' insígnias de Kanto',
    portrait: leaders.find(({ id }) => id === 'misty').pueStoryPortrait,
  },
  {
    id: 'elite',
    label: 'Liga Pokémon',
    description: 'Torneio e Elite dos Quatro',
    portrait: characterPortrait(battles.league.story.champion.id)?.file,
  },
  {
    id: 'enemies',
    label: 'Adversários',
    description: battles.enemies.length + ' registros de batalha',
    portrait: 'pue_v1_giovanni_10_luta.png',
  },
  {
    id: 'rivals',
    label: 'Rival',
    description: 'Encontros da jornada',
    portrait: characterPortrait('liga-kai')?.file,
  },
];

function TrainerTabCard({ id, label, description, portrait }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className={'trainer-tab-card trainer-tab-' + id}>
      {portrait && !failed && (
        <img src={characterPortraitPath(portrait)} alt="" onError={() => setFailed(true)} />
      )}
      <span className="trainer-tab-caption">
        <strong>{label}</strong>
        <span>{description}</span>
      </span>
      <ChevronRight className="trainer-tab-arrow" size={19} aria-hidden="true" />
    </span>
  );
}

export default function LeadersPage({
  onPokemon,
  playerId,
  initialTab = 'gyms',
  initialQuery = '',
}) {
  const [trainerTab, setTrainerTab] = useState(
    ['gyms', 'enemies', 'rivals', 'elite'].includes(initialTab) ? initialTab : 'gyms',
  );
  const [storyMode, setStoryMode] = useState(true);
  return (
    <section className="leaders-page">
      <div className="page-title">
        <div>
          <h1>Líderes e adversários.</h1>
          <p>Consulte equipes, níveis e golpes dos confrontos de Kanto.</p>
        </div>
        <span className="reference-chip">
          <Shield size={14} /> Dados do jogo · PUE {release.leadersVersion}
        </span>
      </div>
      <SectionTabs
        label="Categorias de confrontos"
        className="trainer-category-tabs"
        tabs={trainerTabs}
        value={trainerTab}
        onChange={setTrainerTab}
        renderTab={(tab) => <TrainerTabCard {...tab} />}
      >
        {trainerTab === 'enemies' && (
          <EnemyRoster onPokemon={onPokemon} initialQuery={initialQuery} />
        )}
        {trainerTab === 'rivals' && <RivalRoster onPokemon={onPokemon} />}
        {trainerTab === 'elite' && <LeagueRoster onPokemon={onPokemon} />}
        {trainerTab === 'gyms' && (
          <>
            <div className="leader-mode-control">
              <div>
                <strong>Equipes dos líderes</strong>
                <small>
                  Use PUE História nos saves com a flag pue_historia. Em saves antigos, selecione
                  Equipe padrão.
                </small>
              </div>
              <div className="leader-mode-switch" role="group" aria-label="Versão das equipes">
                <button
                  type="button"
                  aria-pressed={!storyMode}
                  className={!storyMode ? 'active' : ''}
                  onClick={() => setStoryMode(false)}
                >
                  Equipe padrão
                </button>
                <button
                  type="button"
                  aria-pressed={storyMode}
                  className={storyMode ? 'active' : ''}
                  onClick={() => setStoryMode(true)}
                >
                  PUE História
                </button>
              </div>
            </div>
            <div className="trainers-grid">
              {leaders
                .filter(
                  (trainer) =>
                    !initialQuery ||
                    normalizeSearch(
                      `${trainer.name} ${trainer.pueStoryTrainerName ?? ''} ${gymTeams[{ lt_surge: 'surge', giovanni: 'giovanni_gym' }[trainer.id] ?? trainer.id]?.storyName ?? ''} ${trainer.city} ${trainer.badge}`,
                    ).includes(normalizeSearch(initialQuery)),
                )
                .map((trainer) => (
                  <TrainerCard
                    trainer={trainer}
                    key={trainer.id}
                    onPokemon={onPokemon}
                    storyMode={storyMode}
                    playerId={playerId}
                  />
                ))}
            </div>
          </>
        )}
      </SectionTabs>
      <p className="info-note">
        Equipes conferidas com {release.title} {release.leadersVersion} (auditoria de 19 dez 2026, revalidações de 22 e 25 dez 2026, a última já na 1.0.15);
        retratos conferidos com os arquivos do jogo (PUE 1.0.11); quem não tem arte no jogo (Equipe
        Galáctica, Liga História, regionais sem classe mapeada e NPCs do guia) usa retrato próprio
        do PokéAtlas, identificado no cartão.
      </p>
      <p className="source-note">
        <Info size={14} />
        {trainerTab === 'gyms'
          ? 'Equipes padrão e variantes do ramo pue_historia extraídas dos dados de treinadores do PUE. As revanches usam regras próprias.'
          : 'Fonte: dados de treinadores, torneio e cenas do Pokémon Ultimate Evolved.'}
      </p>
    </section>
  );
}
