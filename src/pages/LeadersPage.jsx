import { useMemo, useState } from 'react';
import { pokemonById } from '../pokedex.js';
import PokemonSprite from '../components/PokemonSprite.jsx';
import { BASE } from '../assetPath.js';
import { pbaLeaders as leaders } from '../data/pba-leaders.js';
import { elite } from '../data/guide';
import { typeColors, normalizeSearch } from '../lib';
import gameCatalogues from '../data/pba-game-catalogues.json' with { type: 'json' };
import TypeBadge from '../TypeBadge.jsx';
import { ArrowRight, Shield, Sparkles, Info, Trophy, Search } from 'lucide-react';

const pueTrainerSprites = { brock: 'brock.png', misty: 'misty.png', lt_surge: 'lt_surge.png', erika: 'erika.png', koga: 'koga.png', sabrina: 'sabrina.png', blaine: 'blaine.png', giovanni: 'giovanni.png' };
const enemySpriteFile = (trainer) => trainer.faction === 'rocket_executive'
  ? ({ ariana: 'ariana.png', archer: 'archer.png', proton: 'proton.png' }[normalizeSearch(trainer.name)] || 'rocket_m.png')
  : trainer.faction === 'team_rocket' ? 'rocket_m.png' : null;
function SpriteSheet({ file, alt, className = '' }) {
  return <span className={'pue-sprite-sheet ' + className} role="img" aria-label={alt}
    style={{ '--npc-sheet': 'url("' + BASE + 'trainers/pue/' + file + '")' }} />;
}
function TrainerCard({ trainer, onPokemon, storyMode }) {
  const storyTeam = storyMode && trainer.pueStoryTeam;
  const team = storyTeam || trainer.team;
  const shownName = storyTeam ? trainer.pueStoryTrainerName || trainer.name : trainer.name;
  const sprite = storyTeam ? trainer.pueStorySprite || pueTrainerSprites[trainer.id] : pueTrainerSprites[trainer.id];
  const shownStory = storyTeam && trainer.pueStoryStory ? trainer.pueStoryStory : trainer.story;
  const shownTip = storyTeam && trainer.pueStoryTip ? trainer.pueStoryTip : trainer.tip;
  const levels = team.map(([, level]) => level);
  const levelLabel = `${Math.min(...levels)}–${Math.max(...levels)}`;
  return (
    <article className="trainer-card">
      <div className="trainer-overview">
        <div className={'trainer-portrait ' + (sprite ? 'trainer-portrait-pue' : '')} style={{ '--poke-color': typeColors[trainer.type] }}>
          {sprite ? <SpriteSheet file={sprite} alt={shownName} /> : <img src={`${BASE}trainers/${trainer.id}.png`} alt={shownName} />}
        </div>
        <div>
          <span className="eyebrow">
            {storyTeam ? `PUE HISTÓRIA · INSÍGNIA ${trainer.badge.toUpperCase()}` : trainer.badge ? `INSÍGNIA ${trainer.badge.toUpperCase()}` : trainer.city.toUpperCase()}
          </span>
          <h3>{shownName}</h3>
          <p>{trainer.badge ? trainer.city : 'Liga Pokémon'}</p>
          <TypeBadge type={trainer.type} />
        </div>
        <span className="trainer-level">Nv. {storyTeam ? levelLabel : trainer.level}</span>
      </div>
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
      <div className="trainer-tip">
        <Sparkles size={17} />
        <p>{shownTip}</p>
      </div>
      <div className="trainer-story">
        <strong>CONTEXTO NA HISTÓRIA</strong>
        <p>{shownStory}</p>
      </div>
      {trainer.variantNote && <p className="fine-print">{trainer.variantNote}</p>}
      {storyTeam && trainer.pueStorySpriteNote && <p className="fine-print">{trainer.pueStorySpriteNote}</p>}
      {trainer.id === 'champion_rival' && (
        <p className="fine-print">
          Acima: três membros fixos. A equipe completa depende da escolha do inicial.
        </p>
      )}
    </article>
  );
}


const enemyLocations = (id) => {
  if (id.startsWith('rocket_') || id.startsWith('rocket_proton')) return 'Monte Lua';
  if (id.startsWith('rh_')) return 'Esconderijo Rocket · Celadon';
  if (id.startsWith('cgc_grunt')) return 'Game Corner · Celadon';
  if (id.startsWith('rocket_pocket_')) return 'Cerulean · evento Rocket';
  if (id.startsWith('rocket_grunt_tower_')) return 'Torre Pokémon · Lavender';
  if (id.startsWith('rocket_ship_')) return 'S.S. Anne · Vermilion';
  if (id.startsWith('silph_')) return 'Silph Co. · Saffron';
  if (id.startsWith('rb_')) return 'Celadon · área Rocket';
  if (id.startsWith('pue_dive_')) return 'Profundezas de Cerulean';
  if (id === 'pue_galactic_pewter') return 'Pewter · história alternativa';
  return 'Localização específica não mapeada';
};
const pokemonIdByName = new Map(Object.values(pokemonById).map((p) => [normalizeSearch(p.name), p.id]));
const gameMoveById = new Map(gameCatalogues.moves.map((move) => [move.id, move]));
function EnemyRoster({ onPokemon }) {
  const [query, setQuery] = useState('');
  const [faction, setFaction] = useState('all');
  const trainers = useMemo(() => gameCatalogues.adversaries.filter((trainer) => {
    if (faction !== 'all' && trainer.faction !== faction) return false;
    const haystack = normalizeSearch([trainer.id, trainer.name, trainer.faction, enemyLocations(trainer.id),
      ...trainer.party.flatMap((member) => [member.species, ...member.moves.map((id) => gameMoveById.get(id)?.name || id)])].join(' '));
    return haystack.includes(normalizeSearch(query));
  }), [query, faction]);
  return <div className="enemy-roster">
    <div className="catalogue-filters">
      <label className="search-box"><Search size={16}/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar treinador, local, Pokémon ou golpe"/></label>
      <select value={faction} onChange={(e) => setFaction(e.target.value)} aria-label="Filtrar facção">
        <option value="all">Todas as facções</option><option value="team_rocket">Equipe Rocket · 72</option>
        <option value="rocket_executive">Executivos Rocket · 6</option><option value="galactic_grunt">Equipe Galáctica · 1</option>
      </select>
    </div>
    <p className="catalogue-results">{trainers.length} de {gameCatalogues.adversaryCount} registros de batalha</p>
    <div className="enemy-roster-grid">{trainers.map((trainer) => <article className="enemy-roster-card" key={trainer.id}>
      <div className="enemy-roster-heading">{enemySpriteFile(trainer) && <SpriteSheet file={enemySpriteFile(trainer)} alt={trainer.name} className="enemy-npc-sprite" />}<div><span className="eyebrow">{trainer.faction === 'team_rocket' ? 'EQUIPE ROCKET' : trainer.faction === 'rocket_executive' ? 'EXECUTIVO ROCKET' : 'EQUIPE GALÁCTICA'}</span>
      <h3>{trainer.name}</h3></div><small>{trainer.id}</small></div>
      <p className="enemy-location">{enemyLocations(trainer.id)}</p>
      <div className="enemy-party">{trainer.party.map((member, i) => { const id = pokemonIdByName.get(normalizeSearch(member.species)); return <div className="enemy-pokemon-row" key={trainer.id + member.species + i}>
        {id ? <button onClick={() => onPokemon(id)}><PokemonSprite id={id} alt={member.species}/></button> : <span className="enemy-sprite-fallback">{member.species.slice(0,1)}</span>}
        <div><strong>{member.species}</strong><small>Nv. {member.level}</small><div className="enemy-moves">{member.moves.filter(Boolean).map((moveId) => <span key={moveId}>{gameMoveById.get(moveId)?.name || moveId}</span>)}</div></div>
      </div>;})}</div>
    </article>)}</div>
    {trainers.length === 0 && <p className="empty-state">Nenhum treinador encontrado.</p>}
    <p className="info-note">A base contém 72 membros Rocket, 6 registros de executivos e 1 batalha Galáctica. A Galáctica aparece no ramo opcional pue_historia; nomes em artes ou diálogos não foram contados como batalhas. Os locais são agrupados pelos prefixos dos IDs; entradas sem correspondência ficam marcadas como não mapeadas.</p>
  </div>;
}

export default function LeadersPage({ onPokemon, onGuideChapter }) {
  const [trainerTab, setTrainerTab] = useState('gyms');
  const [storyMode, setStoryMode] = useState(true);
  return (
    <section>
      <div className="page-title">
        <div>
          <div className="eyebrow">CONHEÇA O PRÓXIMO DESAFIO</div>
          <h1>Prepare-se para a batalha.</h1>
          <p>{trainerTab === 'gyms' ? 'Equipes do jogo, insígnias e o papel de cada líder na história.' : trainerTab === 'enemies' ? 'Treinadores Rocket e Galácticos registrados no projeto Godot.' : 'Confrontos da Liga e rivais como referência de FireRed/LeafGreen.'}</p>
        </div>
        <span className="reference-chip">
          <Shield size={14} /> {trainerTab === 'gyms' || trainerTab === 'enemies' ? 'Dados do jogo · PUE' : 'Referência · FR/LG'}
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
          Liga Pokémon · FR/LG <span>5</span>
        </button>
        <button
          className={trainerTab === 'enemies' ? 'active' : ''}
          onClick={() => setTrainerTab('enemies')}
        >
          Rocket / Galáctica <span>79</span>
        </button>
        <button
          className={trainerTab === 'rivals' ? 'active' : ''}
          onClick={() => setTrainerTab('rivals')}
        >
          Rival e Equipe Rocket (FR/LG)
        </button>
      </div>
      {trainerTab === 'enemies' ? <EnemyRoster onPokemon={onPokemon} /> : trainerTab === 'rivals' ? (
        <div className="rival-grid">
          <article className="story-card">
            <SpriteSheet file="blue.png" alt="Blue, seu rival" className="story-npc-sprite" />
            <h2>Blue, seu rival</h2>
            <p>
              Escolhe o inicial com vantagem sobre o seu. Os encontros importantes acontecem no
              laboratório, na Rota 22, em Cerulean, no S.S. Anne, na Pokémon Tower, na Silph Co. e
              antes da Liga.
            </p>
            <h4>Seu inicial → inicial do rival</h4>
            <div className="rival-starters">
              {[
                [1, 4],
                [4, 7],
                [7, 1],
              ].map(([a, b]) => (
                <div key={a}>
                  <button onClick={() => onPokemon(a)}>
                    <PokemonSprite id={a} alt={pokemonById[a].name} />
                    {pokemonById[a].name}
                  </button>
                  <ArrowRight size={15} />
                  <button onClick={() => onPokemon(b)}>
                    <PokemonSprite id={b} alt={pokemonById[b].name} />
                    {pokemonById[b].name}
                  </button>
                </div>
              ))}
            </div>
            <p className="info-note">
              A equipe muda durante a história. As imagens mostram os iniciais; nas fases seguintes
              eles evoluem.
            </p>
          </article>
          <article className="story-card">
            <SpriteSheet file="giovanni.png" alt="Giovanni" className="story-npc-sprite" />
            <h2>Giovanni e a Equipe Rocket</h2>
            <p>
              Os confrontos principais com Giovanni acontecem no Rocket Hideout de Celadon, na Silph
              Co. e no ginásio de Viridian.
            </p>
            <div className="story-pokemon">
              {[95, 111, 31, 34].map((id) => (
                <button onClick={() => onPokemon(id)} key={id}>
                  <PokemonSprite id={id} alt={pokemonById[id].name} />
                  <span>{pokemonById[id].name}</span>
                </button>
              ))}
            </div>
            <div className="beginner-tip">
              <span>
                <Sparkles size={16} /> PLANEJE SUA EQUIPE
              </span>
              <p>
                Água e Planta ajudam contra a base de Pedra e Terra de Giovanni. Na Silph Co.,
                cuidado também com Kangaskhan. Veja o último ginásio na aba de líderes.
              </p>
            </div>
            <button className="secondary-button" onClick={() => onGuideChapter(7)}>
              Ver o caminho para a Silph Co.
              <ArrowRight size={16} />
            </button>
          </article>
        </div>
      ) : (
        <>
          {trainerTab === 'gyms' && <div className="leader-mode-control">
            <div><strong>Equipes dos líderes</strong><small>PUE História corresponde a saves com a flag pue_historia; em saves antigos, selecione Equipe padrão.</small></div>
            <div className="leader-mode-switch" role="group" aria-label="Versão das equipes">
              <button className={!storyMode ? 'active' : ''} onClick={() => setStoryMode(false)}>Equipe padrão</button>
              <button className={storyMode ? 'active' : ''} onClick={() => setStoryMode(true)}>PUE História</button>
            </div>
          </div>}
          <div className="trainers-grid">
            {(trainerTab === 'gyms' ? leaders : elite).map((t) => (
              <TrainerCard trainer={t} key={t.id} onPokemon={onPokemon} storyMode={trainerTab === 'gyms' && storyMode} />
            ))}
          </div>
        </>
      )}
      <p className="source-note">
        <Info size={14} />
        {trainerTab === 'gyms'
          ? 'Equipes padrão e variantes do ramo pue_historia extraídas dos dados de treinadores do PUE. As revanches usam regras próprias.'
          : 'Referência da Liga: equipes de FireRed/LeafGreen. Battle Advanced tem combate e balanceamento próprios.'}
      </p>
    </section>
  );
}
