import { useMemo, useState } from 'react';
import { pokemonById } from '../pokedex.js';
import PokemonSprite from '../components/PokemonSprite.jsx';
import { BASE } from '../assetPath.js';
import { pbaLeaders as leaders } from '../data/pba-leaders.js';
import battles from '../data/pue-battle-rosters.json' with { type: 'json' };
import release from '../data/pue-release.json' with { type: 'json' };
import exploration from '../data/pue-exploration.json' with { type: 'json' };
import gymTeams from '../data/pue-gym-teams.json' with { type: 'json' };
import versusPortraits from '../data/pue-versus-portraits.json' with { type: 'json' };
import { typeColors, normalizeSearch } from '../lib';
import gameCatalogues from '../data/pba-game-catalogues.json' with { type: 'json' };
import TypeBadge from '../TypeBadge.jsx';
import { Shield, Sparkles, Info, Trophy, Search } from 'lucide-react';
import '../catalogues.css';

const pueTrainerSprites = { brock: 'brock.png', misty: 'misty.png', lt_surge: 'lt_surge.png', erika: 'erika.png', koga: 'koga.png', sabrina: 'sabrina.png', blaine: 'blaine.png', giovanni: 'giovanni.png' };
function SpriteSheet({ file, alt, className = '' }) {
  return <span className={'pue-sprite-sheet ' + className} role="img" aria-label={alt}
    style={{ '--npc-sheet': 'url("' + BASE + 'trainers/pue/' + file + '")' }} />;
}

function TrainerPortrait({ portrait, sprite, name }) {
  const [failedPortrait, setFailedPortrait] = useState(null);
  const showPortrait = Boolean(portrait && portrait !== failedPortrait);
  const style = showPortrait ? 'battle-versus-portrait' : sprite ? 'trainer-portrait-pue' : '';
  return (
    <div className={`trainer-portrait ${style}`}>
      {showPortrait ? (
        <img
          src={BASE + 'trainers/pue/versus/' + portrait}
          alt={`Retrato de confronto de ${name}`}
          loading="lazy"
          onError={() => setFailedPortrait(portrait)}
        />
      ) : sprite ? <SpriteSheet file={sprite} alt={name} /> : null}
    </div>
  );
}

function BattlePoster({ name, label, area, level, portrait, sprite, accent, details, children }) {
  return (
    <div className="battle-poster" style={{ '--poster-accent': accent }}>
      <div className="trainer-overview">
        {(portrait || sprite) && <TrainerPortrait portrait={portrait} sprite={sprite} name={name} />}
        <div className="battle-poster-info">
          {label && <span className="eyebrow">{label}</span>}
          <h3>{name}</h3>
          {area && <p>{area}</p>}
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

function TrainerCard({ trainer, onPokemon, storyMode }) {
  const source = gymTeams[{ lt_surge: 'surge', giovanni: 'giovanni_gym' }[trainer.id] ?? trainer.id];
  const storyTeam = storyMode && source?.storyParty;
  const team = (storyTeam || source?.party)?.map(({ id, level }) => [id, level]) ?? trainer.team;
  const shownName = storyTeam ? source.storyName : trainer.name;
  const sprite = storyTeam
    ? source.storySprite ?? trainer.pueStorySprite ?? pueTrainerSprites[trainer.id]
    : pueTrainerSprites[trainer.id];
  const portrait = storyTeam ? source.storyPortrait || trainer.pueStoryPortrait : trainer.portrait;
  const shownStory = storyTeam && trainer.id === 'giovanni'
    ? 'Blue reabre o ginásio após a Silph Co. e entrega a Insígnia da Terra ao final do desafio.'
    : storyTeam && trainer.pueStoryStory ? trainer.pueStoryStory : trainer.story;
  const shownTip = storyTeam && trainer.id === 'giovanni'
    ? 'Blue usa seis Pokémon do tipo Terra. Confira as tipagens secundárias ao escolher seus golpes.'
    : storyTeam && trainer.pueStoryTip ? trainer.pueStoryTip : trainer.tip;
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
        sprite={sprite}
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
  const cap = ceilings ? (progress === 'hall' ? ceilings.champion : ceilings.badges[progress]) : 100;
  const scalingParty = record.scaling?.map(({ line, gap }) => {
    const level = Math.max(2, Math.min(cap, Number(partyLevel) || 2) - gap);
    const slot = line.findLast(({ at }) => at <= level) ?? line[0];
    return { species: slot.name, id: slot.id, level, moves: [], sprite: slot.sprite };
  });
  const party = scalingParty ?? record.teams?.[teamIndex]?.party ?? record.party ?? [];
  const portrait = versusPortraits[record.id];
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
        level={party.length > 0 ? record.levelRange ?? levelLabel : undefined}
        portrait={portrait}
        sprite={record.sprite}
        accent={factionAccent[record.faction]}
      >
        {record.scaling && <label>
          Nível mais alto da sua equipe{' '}
          <input type="number" min="2" max="100" value={partyLevel}
            onChange={(e) => setPartyLevel(e.target.value === '' ? '' : Math.max(2, Math.min(100, Math.trunc(Number(e.target.value)))))} />
        </label>}
        {record.scaling && ceilings && <label>
          Progresso da campanha{' '}
          <select value={progress} onChange={(e) => setProgress(e.target.value)}>
            {[4, 5, 6, 7, 8].map((count) => <option key={count} value={count}>{count} insígnias</option>)}
            <option value="hall">Hall da Fama</option>
          </select>
        </label>}
        {record.participants && (
          <div className="battle-participants" aria-label="Participantes do confronto">
            {record.participants.map(({ name, sprite }) => <figure key={name}>
              <SpriteSheet file={sprite} alt={name} />
              <figcaption>{name}</figcaption>
            </figure>)}
          </div>
        )}
        {record.teams && (
          <label className="battle-starter">
            Inicial do rival
            <select value={teamIndex} onChange={(event) => setTeamIndex(Number(event.target.value))}>
              {record.teams.map(({ label }, index) => <option key={label} value={index}>{label}</option>)}
            </select>
          </label>
        )}
        {party.length > 0 && (
          <div className="trainer-team">
            {party.map(({ species, level, id, sprite }, index) => (
              <button key={species + index} onClick={() => onPokemon(id)} disabled={!id} title={`Ver ${species}`}>
                {sprite
                  ? <img src={BASE + 'trainers/pue/battles/pokemon/' + sprite} alt="" loading="lazy" />
                  : id ? <PokemonSprite id={id} alt="" /> : null}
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
          {party.map(({ species, moves }, index) => moves.length > 0 && (
            <div key={species + index}>
              <strong>{species}</strong>
              <div className="enemy-moves">
                {moves.map((move) => <span key={move}>{gameMoveById.get(move)?.name || move.replaceAll('_', ' ')}</span>)}
              </div>
            </div>
          ))}
        </details>
      )}
      {record.note && <p className="fine-print">{record.note}</p>}
    </article>
  );
}

function BattleGrid({ records, onPokemon }) {
  return <div className="trainers-grid">
    {records.map((record) => <BattleCard key={record.id} record={record} onPokemon={onPokemon} />)}
  </div>;
}

function EnemyRoster({ onPokemon }) {
  const [query, setQuery] = useState('');
  const [faction, setFaction] = useState('all');
  const trainers = useMemo(() => battles.enemies.filter((trainer) => {
    if (faction !== 'all' && trainer.faction !== faction) return false;
    const haystack = normalizeSearch([trainer.id, trainer.name, battles.factionLabels[trainer.faction],
      trainer.area || enemyLocations(trainer.id),
      ...(trainer.party ?? []).flatMap(({species, moves}) => [species, ...moves.map((move) => gameMoveById.get(move)?.name || move)]),
      ...(trainer.scaling ?? []).flatMap(({ line }) => line.map(({ name }) => name)),
    ].join(' '));
    return haystack.includes(normalizeSearch(query));
  }), [query, faction]);
  const appearances = faction === 'all' || faction === 'galactic_grunt'
    ? battles.appearances.filter(({ name, area }) =>
      normalizeSearch(`${name} ${area} Equipe Galáctica`).includes(normalizeSearch(query)))
    : [];
  return <div className="enemy-roster">
    <div className="catalogue-filters">
      <label className="search-box"><Search size={16}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar treinador, local, Pokémon ou golpe" /></label>
      <select value={faction} onChange={(event) => setFaction(event.target.value)} aria-label="Filtrar facção">
        <option value="all">Todas as facções</option>
        {Object.entries(battles.factionLabels).map(([id, label]) => (
          <option key={id} value={id}>{label} · {battles.enemies.filter((trainer) => trainer.faction === id).length}</option>
        ))}
      </select>
    </div>
    <p className="catalogue-results">{trainers.length} de {battles.enemies.length} registros de batalha</p>
    <BattleGrid records={trainers} onPokemon={onPokemon} />
    {trainers.length === 0 && appearances.length === 0 && <p className="empty-state">Nenhum treinador encontrado.</p>}
    {appearances.length > 0 && <section className="battle-section">
      <h2>Aparições da Equipe Galáctica</h2>
      <p className="info-note">Estes NPCs aparecem em cenas sem equipe de batalha registrada.</p>
      <BattleGrid records={appearances.map((record) => ({ ...record, id: record.name }))} onPokemon={onPokemon} />
    </section>}
  </div>;
}

function LeagueRoster({ onPokemon }) {
  return <>
    <p className="info-note">
      Na História PUE, quatro vitórias nos grupos classificam para a chave. Oitavas e grupos usam
      três Pokémon. A partir das quartas, use seis. Depois da final com Kai, as quatro provas liberam Lance.
    </p>
    <section className="battle-section">
      <h2>Inscritos da História PUE · Nv. 60</h2>
      <BattleGrid records={battles.league.story.entrants} onPokemon={onPokemon} />
    </section>
    <section className="battle-section">
      <h2>Provas e disputa do título · Nv. 60</h2>
      <BattleGrid records={[...battles.league.story.exams, battles.league.story.champion]} onPokemon={onPokemon} />
    </section>
    <details className="battle-section">
      <summary>Liga do roteiro clássico</summary>
    {battles.league.rounds.map(({ title, level, entrants }) => (
      <section key={title} className="battle-section">
        <h2>{title} · Nv. {level}</h2>
        <BattleGrid records={entrants} onPokemon={onPokemon} />
      </section>
    ))}
    <section className="battle-section">
      <h2>Final</h2>
      <BattleGrid records={battles.league.final} onPokemon={onPokemon} />
    </section>
    <details className="battle-section">
      <summary>Elite dos Quatro · equipes registradas no PUE</summary>
      <p className="info-note">Estas equipes estão nos dados de treinadores. As fases do torneio usam as equipes acima.</p>
      <BattleGrid records={battles.league.elite} onPokemon={onPokemon} />
    </details>
    </details>
  </>;
}

function RivalRoster({ onPokemon }) {
  const [mode, setMode] = useState('story');
  const final = battles.league.story.entrants.find(({ id }) => id === 'liga-kai');
  const records = mode === 'story' && final
    ? [...battles.rivals.story, { ...final, area: 'Final da Liga Pokémon · Planalto Índigo' }]
    : battles.rivals[mode];
  return <>
    <div className="leader-mode-control">
      <div><strong>Encontros com o rival</strong><small>O nome do rival pode ser escolhido no jogo.</small></div>
      <div className="leader-mode-switch" role="group" aria-label="Roteiro do rival">
        <button aria-pressed={mode === 'story'} className={mode === 'story' ? 'active' : ''} onClick={() => setMode('story')}>História PUE</button>
        <button aria-pressed={mode === 'original'} className={mode === 'original' ? 'active' : ''} onClick={() => setMode('original')}>Roteiro original</button>
      </div>
    </div>
    <BattleGrid records={records} onPokemon={onPokemon} />
  </>;
}

export default function LeadersPage({ onPokemon }) {
  const [trainerTab, setTrainerTab] = useState('gyms');
  const [storyMode, setStoryMode] = useState(true);
  return (
    <section>
      <div className="page-title">
        <div>
          <div className="eyebrow">CONHEÇA O PRÓXIMO DESAFIO</div>
          <h1>Prepare-se para a batalha.</h1>
          <p>{trainerTab === 'gyms' ? 'Equipes do jogo, insígnias e o papel de cada líder na história.' : trainerTab === 'enemies' ? 'Batalhas da história e treinadores das novas áreas.' : trainerTab === 'elite' ? 'Fases do torneio da Liga Pokémon e equipes da Elite dos Quatro.' : 'Equipes do rival ao longo da jornada.'}</p>
        </div>
        <span className="reference-chip">
          <Shield size={14} /> Dados do jogo · PUE
        </span>
      </div>
      <div className="leaders-banner">
        <Trophy size={29} />
        <div>
          <h3>Não é só sobre força. É sobre estratégia.</h3>
          <p>Explore os tipos do adversário, equilibre sua equipe e leve itens de cura.</p>
        </div>
        <PokemonSprite id={25} alt={pokemonById[25].name} />
      </div>
      <div className="leader-tabs">
        <button
          className={trainerTab === 'gyms' ? 'active' : ''}
          onClick={() => setTrainerTab('gyms')}
        >
          Líderes de ginásio <span>8</span>
        </button>
        <button
          className={trainerTab === 'elite' ? 'active' : ''}
          onClick={() => setTrainerTab('elite')}
        >
          Liga Pokémon
        </button>
        <button
          className={trainerTab === 'enemies' ? 'active' : ''}
          onClick={() => setTrainerTab('enemies')}
        >
          Adversários <span>{battles.enemies.length}</span>
        </button>
        <button
          className={trainerTab === 'rivals' ? 'active' : ''}
          onClick={() => setTrainerTab('rivals')}
        >
          Rival
        </button>
      </div>
      {trainerTab === 'enemies' ? <EnemyRoster onPokemon={onPokemon} />
        : trainerTab === 'rivals' ? <RivalRoster onPokemon={onPokemon} />
        : trainerTab === 'elite' ? <LeagueRoster onPokemon={onPokemon} /> : (
        <>
          {trainerTab === 'gyms' && <div className="leader-mode-control">
            <div><strong>Equipes dos líderes</strong><small>PUE História corresponde a saves com a flag pue_historia; em saves antigos, selecione Equipe padrão.</small></div>
            <div className="leader-mode-switch" role="group" aria-label="Versão das equipes">
              <button className={!storyMode ? 'active' : ''} onClick={() => setStoryMode(false)}>Equipe padrão</button>
              <button className={storyMode ? 'active' : ''} onClick={() => setStoryMode(true)}>PUE História</button>
            </div>
          </div>}
          <div className="trainers-grid">
            {leaders.map((t) => (
              <TrainerCard trainer={t} key={t.id} onPokemon={onPokemon} storyMode={trainerTab === 'gyms' && storyMode} />
            ))}
          </div>
        </>
      )}
      <p className="info-note">
        Equipes e retratos extraídos de {release.title} {release.version}.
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
