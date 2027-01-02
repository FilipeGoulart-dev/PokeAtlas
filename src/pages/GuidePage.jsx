import { useState } from 'react';
import { pokemonById } from '../pokedex.js';
import PokemonSprite from '../components/PokemonSprite.jsx';
import { characterPortraitPath } from '../trainerProfile.js';
import { chapters } from '../data/guide';
import { pbaLeaders } from '../data/pba-leaders.js';
import release from '../data/pue-release.json' with { type: 'json' };
import gymTeams from '../data/pue-gym-teams.json' with { type: 'json' };
import exploration from '../data/pue-exploration.json' with { type: 'json' };
import { encounterCeilingNote } from '../locations.js';
import battles from '../data/pue-battle-rosters.json' with { type: 'json' };
import { characterPortrait } from '../characterPortraits.js';
import { pad } from '../lib';
import Pokeball from '../components/Pokeball.jsx';
import SectionTabs from '../components/SectionTabs.jsx';
import { mapNodes } from '../data/kanto-map.js';
import { encounterMapHref } from '../kantoMap.js';
import staticEncounters from '../data/pue-static-encounters.json' with { type: 'json' };
import JourneySection from '../components/JourneySection.jsx';
import { getStoredLang } from '../i18n.js';
import './GuidePage.css';
import {
  ExplorationTopics,
  ProgressionTopics,
  ReleaseHighlights,
  SecretsTopics,
} from './PueJourneyTopics.jsx';
import {
  BookOpen,
  ChevronRight,
  ChevronLeft,
  ArrowUpRight,
  ArrowRight,
  Check,
  CheckCircle2,
  Sparkles,
  Info,
  Flag,
  MapPin,
  Search,
} from 'lucide-react';

const storyBattles = new Map(
  [
    ...battles.enemies,
    ...battles.rivals.story,
    ...battles.league.story.entrants,
    ...battles.league.story.exams,
    battles.league.story.champion,
  ].map((trainer) => [trainer.id, trainer]),
);

function GuideTrainerArt({ portrait, name, className, loading }) {
  const [failedPortrait, setFailedPortrait] = useState(null);
  if (!portrait || portrait === failedPortrait) return null;
  return (
    <img
      className={className}
      src={characterPortraitPath(portrait)}
      alt={name}
      onError={() => setFailedPortrait(portrait)}
      loading={loading}
    />
  );
}

function GuideStepArt({ figures }) {
  const portraits = figures.flatMap(({ id, name, portrait }) => {
    const image = characterPortrait(id, portrait);
    if (!image) return [];
    const label = name ?? storyBattles.get(id)?.name;
    const prefix = image.illustrative
      ? 'Retrato ilustrativo de '
      : image.own
        ? 'Retrato próprio do PokéAtlas de '
        : portrait
          ? 'Retrato de '
          : 'Retrato de confronto de ';
    return [{ key: id ?? label, label, ...image, alt: prefix + label }];
  });
  if (portraits.length === 0) return null;

  return (
    <div className="chapter-step-art">
      {portraits.map(({ key, label, file, alt, illustrative, own }) => (
        <figure key={key}>
          <GuideTrainerArt
            portrait={file}
            name={alt}
            className="chapter-step-image"
            loading="lazy"
          />
          <figcaption>
            {label}
            {illustrative && <small className="portrait-note">Retrato ilustrativo</small>}
            {own && <small className="portrait-note">Arte própria do PokéAtlas</small>}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

const requestPageSize = 6;
const normalizeSearch = (value) =>
  value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
const itemLabel = (id) =>
  id.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());

function RequestsGuide({ saveResumo }) {
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const done = new Set(saveResumo?.pedidos_concluidos ?? []);
  const completed = exploration.requests.filter(({ id }) => done.has(id)).length;
  const search = normalizeSearch(query);
  const results = exploration.requests.filter(({ area, npc, title }) =>
    normalizeSearch([area, title, npc].join(' ')).includes(search),
  );
  const pageCount = Math.ceil(results.length / requestPageSize);
  const start = page * requestPageSize;
  const end = Math.min(start + requestPageSize, results.length);

  return (
    <JourneySection
      id="journey-pedidos"
      title={'Pedidos por local · ' + exploration.requests.length}
      image="items/oaks-parcel.png"
    >
      <label className="journey-search">
        Buscar pedidos por local, título ou personagem
        <span>
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            value={query}
            placeholder="Ex.: Lavender ou Artesã Íris"
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(0);
            }}
          />
        </span>
      </label>
      <p className="journey-search-count" aria-live="polite">
        {results.length
          ? start + 1 + '–' + end + ' de ' + results.length + ' pedidos'
          : 'Nenhum pedido encontrado.'}
        {saveResumo ? ` · ${completed} concluídos no save` : ''}
      </p>
      <div className="journey-requests">
        {results.slice(start, end).map(({ id, area, title, npc, summary, prize }) => (
          <article key={id} className={done.has(id) ? 'journey-request-done' : ''}>
            <p className="journey-request-location">
              <MapPin size={14} aria-hidden="true" />
              {area}
              {done.has(id) && (
                <span className="journey-request-status">
                  <CheckCircle2 size={13} aria-hidden="true" /> Concluído no save
                </span>
              )}
            </p>
            <h4>
              {title} · {npc}
            </h4>
            <p>{summary}</p>
            <p className="journey-request-prize">
              <strong>Recompensa</strong>{' '}
              {[
                prize.dinheiro && '₽ ' + prize.dinheiro.toLocaleString('pt-BR'),
                ...(prize.itens ?? []).map(([item, count]) => count + ' × ' + itemLabel(item)),
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </article>
        ))}
      </div>
      {pageCount > 1 && (
        <div className="journey-pagination">
          <button
            type="button"
            className="secondary-button"
            disabled={page === 0}
            onClick={() => setPage(page - 1)}
          >
            <ChevronLeft size={16} aria-hidden="true" /> Anterior
          </button>
          <button
            type="button"
            className="secondary-button"
            disabled={page + 1 === pageCount}
            onClick={() => setPage(page + 1)}
          >
            Próxima <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      )}
    </JourneySection>
  );
}

function ExplorationGuide({ saveResumo }) {
  const en = getStoredLang() === 'en';
  return (
    <>
      <RequestsGuide saveResumo={saveResumo} />
      <JourneySection id="journey-montarias" title="Montarias e mergulho" image="sprites/121.png">
        <p>
          {en
            ? 'Diving requires the Marsh Badge and the Gyarados cape event. There are three dive spots near Cerulean, on Routes 24 and 25. Use a compatible mount while surfing, not flying. Underwater speed is 75% of surface speed.'
            : 'Desbloqueie o mergulho com a Insígnia do Pântano e após o evento do Gyarados do cabo. São três pontos de mergulho perto de Cerulean, nas Rotas 24 e 25. Use uma montaria compatível surfando, não voando. A velocidade subaquática é 75% da velocidade de superfície.'}
        </p>
        <p>
          {en
            ? 'Starmie is a 7 m/s surface-water mount. Water and flight unlocks (Fuchsia and Cinnabar badges) are historically documented; speeds and modes were revalidated in 1.4.0c, but core unlock scripts were unavailable.'
            : 'Starmie é uma montaria aquática de 7 m/s na superfície. Os desbloqueios de água e voo (insígnias de Fuchsia e Cinnabar) foram documentados anteriormente; velocidades e modos foram revalidados em 1.4.0c, mas os scripts centrais de desbloqueio não estavam disponíveis.'}
        </p>
        <p>Pokémon que mergulham: {exploration.diving.join(', ')}.</p>
        <div
          className="guide-table-scroll"
          role="region"
          aria-label="Montarias cadastradas"
          tabIndex={0}
        >
          <table className="guide-reference-table">
            <caption>Montarias cadastradas</caption>
            <thead>
              <tr>
                <th scope="col">Pokémon</th>
                <th scope="col">Tipo</th>
                <th scope="col">Velocidade</th>
              </tr>
            </thead>
            <tbody>
              {exploration.mounts.map(({ name, type, speed }) => (
                <tr key={name}>
                  <th scope="row">{name}</th>
                  <td>{type}</td>
                  <td>{speed != null ? speed.toLocaleString('pt-BR') + ' m/s' : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </JourneySection>
      <JourneySection id="journey-areas" title="Novas áreas e Safári" image="items/safari-ball.png">
        <h4>Áreas ampliadas na versão {release.guideVersion}</h4>
        <ul>
          {Object.entries(exploration.expansions).map(([area, note]) => (
            <li key={area}>{note}</li>
          ))}
        </ul>
        <p>
          A Rota 26 e New Bark Town abrem com {exploration.westernBadges} insígnias. Nessas áreas, o
          nível selvagem vai de até três níveis abaixo do Pokémon mais forte da sua equipe ao nível
          dele, com piso no nível 2 e teto conforme o progresso.
        </p>
        <p>{encounterCeilingNote}</p>
        <h4>Safári de Fuchsia</h4>
        <p>
          A entrada custa ₽500 e dá direito a 30 Safari Balls e 500 passos. O Vale da Grande
          Travessia compartilha o limite da sessão. Não há combate de golpes no Safári.
        </p>
      </JourneySection>
    </>
  );
}

function Campaign({ progress, onToggleChapter, chapter, setChapter, onPokemon, onLeaders }) {
  const currentIndex = Math.max(
    0,
    chapters.findIndex((c) => c.id === chapter),
  );
  const current = chapters[currentIndex];
  const places = mapNodes.filter((node) => node.chapter === current.id);
  const event = staticEncounters[current.pokemon];
  const eventHref =
    event && !event.scripted && places.some(({ id }) => id === event.nodeId)
      ? encounterMapHref(current.pokemon, { nodeId: event.nodeId, location: event.place })
      : null;
  const gymLeader = pbaLeaders.find(({ id }) => id === current.gymLeaderId);
  const gym =
    gymTeams[{ lt_surge: 'surge', giovanni: 'giovanni_gym' }[gymLeader?.id] ?? gymLeader?.id];
  const battle = storyBattles.get(current.battleTrainerId);
  const image = characterPortrait(
    current.portraitId ?? current.battleTrainerId,
    gym?.storyPortrait ?? gymLeader?.pueStoryPortrait ?? current.portrait,
  );
  const portraitName =
    gym?.storyName ??
    gymLeader?.pueStoryTrainerName ??
    gymLeader?.name ??
    current.trainerName ??
    battle?.name ??
    current.trainer.replaceAll('_', ' ');
  const previous = chapters[currentIndex - 1];
  const next = chapters[currentIndex + 1];
  return (
    <>
      <div className="guide-intro">
        <div>
          <span className="round-icon">
            <Flag size={20} />
          </span>
          <div>
            <strong>Cada conquista conta.</strong>
            <p>
              Marque as etapas concluídas e continue de onde parou. O progresso do roteiro antigo
              permanece salvo separadamente.
            </p>
          </div>
        </div>
        <span>
          {progress.length} de {chapters.length} etapas
        </span>
        <div className="progress-track">
          <i style={{ width: `${(progress.length / chapters.length) * 100}%` }} />
        </div>
      </div>
      <div className="guide-layout">
        <aside className="chapter-list">
          {chapters.map((c, index) => (
            <button
              className={`${chapter === c.id ? 'active' : ''} ${progress.includes(c.id) ? 'completed' : ''}`}
              key={c.id}
              onClick={() => setChapter(c.id)}
            >
              <span className="chapter-number">
                {progress.includes(c.id) ? <Check size={15} /> : pad(index + 1)}
              </span>
              <span>
                <strong>{c.title}</strong>
                <small>{c.tag}</small>
              </span>
              <ChevronRight size={14} />
            </button>
          ))}
        </aside>
        <article className="chapter-content">
          <div className="chapter-art">
            <div>
              <span className="eyebrow">
                ETAPA {pad(currentIndex + 1)} · {current.tag.toUpperCase()}
              </span>
              <h2>{current.title}</h2>
              <p>
                <MapPin size={14} />
                {current.area}
              </p>
              {image?.illustrative && <small className="portrait-note">Retrato ilustrativo</small>}
              {image?.own && <small className="portrait-note">Arte própria do PokéAtlas</small>}
            </div>
            <GuideTrainerArt
              key={current.id}
              portrait={image?.file}
              name={
                (image?.illustrative
                  ? 'Retrato ilustrativo de '
                  : image?.own
                    ? 'Retrato próprio do PokéAtlas de '
                    : current.portrait
                      ? 'Retrato de '
                      : 'Retrato de confronto de ') + portraitName
              }
              className="chapter-trainer"
            />
            <PokemonSprite
              className="chapter-pokemon"
              id={current.pokemon}
              alt={pokemonById[current.pokemon].name}
            />
          </div>
          <div className="chapter-body">
            <h3>O que fazer nesta etapa</h3>
            <ol className="step-list">
              {current.steps.map((s, i) => (
                <li key={s}>
                  <span>{i + 1}</span>
                  <div className="chapter-step">
                    <p>{s}</p>
                    {current.stepArt?.[i + 1] && <GuideStepArt figures={current.stepArt[i + 1]} />}
                  </div>
                </li>
              ))}
            </ol>
            {current.scenePortrait && (
              <figure className="chapter-scene">
                <GuideTrainerArt
                  portrait={current.scenePortrait.file}
                  name={'Retrato de ' + current.scenePortrait.name}
                  loading="lazy"
                />
                <figcaption>
                  {current.scenePortrait.name} · {current.scenePortrait.location}
                </figcaption>
              </figure>
            )}
            <div className="beginner-tip">
              <span>
                <Sparkles size={18} /> DICA DE TREINADOR
              </span>
              <p>{current.tip}</p>
            </div>
            <div className="chapter-related">
              {eventHref && (
                <a className="secondary-button" href={eventHref}>
                  <MapPin size={15} /> Ver encontro de {pokemonById[current.pokemon].name} no mapa
                </a>
              )}
              {places.map((place) => (
                <a className="text-button" key={place.id} href={'#map/place/' + place.id}>
                  <MapPin size={14} /> {place.name} no mapa
                </a>
              ))}
              <button className="secondary-button" onClick={() => onPokemon(current.pokemon)}>
                <Pokeball size={18} /> Conhecer {pokemonById[current.pokemon].name}
                <ArrowUpRight size={15} />
              </button>
              <button className="text-button" onClick={onLeaders}>
                Ver adversários <ArrowRight size={15} />
              </button>
            </div>
            <button
              className={`complete-chapter ${progress.includes(chapter) ? 'done' : ''}`}
              onClick={() => onToggleChapter(chapter)}
            >
              <CheckCircle2 size={18} />
              {progress.includes(chapter)
                ? 'Etapa concluída · clique para desfazer'
                : 'Marcar etapa como concluída'}
            </button>
            <div className="chapter-navigation">
              <button disabled={!previous} onClick={() => previous && setChapter(previous.id)}>
                <ChevronLeft size={16} /> Etapa anterior
              </button>
              <button disabled={!next} onClick={() => next && setChapter(next.id)}>
                Próxima etapa <ChevronRight size={16} />
              </button>
            </div>
            <p className="source-note">
              <Info size={14} />
              Baseado nos eventos e dados de batalha da versão atual do PUE. As etapas seguem a
              História PUE, disponível em jogos novos.
            </p>
          </div>
        </article>
      </div>
    </>
  );
}

const journeyTabs = [
  {
    id: 'campaign',
    label: 'Campanha',
    description: 'Capítulos e checklist',
    image: 'trainers/pue/versus/oak.png',
  },
  {
    id: 'exploration',
    label: 'Exploração',
    description: 'Pedidos e atividades',
    image: 'maps/pue_world_pokeatlas_3d.jpg',
  },
  {
    id: 'progression',
    label: 'Progressão',
    description: 'Talentos e evolução',
    image: 'trainers/pue/versus/pue_v1_kai.png',
  },
  {
    id: 'secrets',
    label: 'Segredos',
    description: 'Eventos e encontros raros',
    image: 'art/144.png',
  },
];

const explorationLinks = [
  ['pedidos', 'Pedidos'],
  ['montarias', 'Montarias'],
  ['areas', 'Áreas e Safári'],
  ['mineracao', 'Mineração'],
  ['planejador-mineracao', 'Planejador de mineração'],
  ['piquenique', 'Piquenique'],
  ['concursos', 'Concursos'],
  ['calculadora-captura', 'Calculadora de captura'],
  ['eventos', 'Eventos do mapa'],
  ['alfa', 'Alfa e Habilidade Oculta'],
  ['moradores', 'Moradores e prêmios'],
];

const progressionLinks = [
  ['experiencia', 'Experiência'],
  ['nivel', 'Nível e obediência'],
  ['planejador-talentos', 'Planejador de talentos'],
  ['plaquinha', 'Plaquinha de nome'],
  ['amizade', 'Amizade'],
  ['evolucao', 'Evolução'],
  ['naturezas', 'Naturezas'],
  ['rankings', 'Rankings e PvP'],
];

function JourneyTopicsNav({ links }) {
  return (
    <nav className="journey-topics-nav" aria-label="Ir para um assunto desta aba">
      {links.map(([id, title]) => (
        <button
          type="button"
          key={id}
          onClick={() => {
            const section = document.getElementById('journey-' + id);
            section.focus({ preventScroll: true });
            section.scrollIntoView({ block: 'start' });
          }}
        >
          {title} <ArrowUpRight size={14} aria-hidden="true" />
        </button>
      ))}
    </nav>
  );
}

function JourneyTabCard({ id, label, description, image }) {
  return (
    <span className={'journey-tab-card journey-tab-' + id}>
      <img src={import.meta.env.BASE_URL + image} alt="" />
      <span className="journey-tab-caption">
        <strong>{label}</strong>
        <span>{description}</span>
      </span>
      <ChevronRight className="journey-tab-arrow" size={19} aria-hidden="true" />
    </span>
  );
}

export default function GuidePage(props) {
  const [tab, setTab] = useState('campaign');

  function openJourneyTab(nextTab) {
    setTab(nextTab);
    document.querySelector(`.journey-tabs [data-tab-id="${nextTab}"]`)?.focus();
  }

  return (
    <section className="journey-guide">
      <div className="page-title">
        <div>
          <div className="eyebrow">GUIA DA JORNADA</div>
          <h1>Jornada por Kanto.</h1>
          <p>Acompanhe a campanha, consulte os pedidos e planeje a evolução do seu time.</p>
        </div>
        <span className="reference-chip">
          <BookOpen size={14} /> Guia do Jogador · PUE {release.guideVersion} · dados conferidos com
          o PUE {release.currentVersion}
        </span>
      </div>
      <SectionTabs
        label="Guia da Jornada"
        className="journey-tabs"
        tabs={journeyTabs}
        value={tab}
        onChange={setTab}
        renderTab={(item) => <JourneyTabCard {...item} />}
      >
        {tab === 'campaign' && (
          <>
            <p className="info-note">
              Roteiro da Vila Pallet até a Liga e o epílogo de New Bark Town. As últimas etapas
              revelam detalhes da história.
            </p>
            <Campaign {...props} />
            <ReleaseHighlights
              onExploration={() => openJourneyTab('exploration')}
              onProgression={() => openJourneyTab('progression')}
            />
          </>
        )}
        {tab === 'exploration' && (
          <>
            <h2>Atividades e pedidos de Kanto</h2>
            <JourneyTopicsNav links={explorationLinks} />
            <ExplorationGuide saveResumo={props.saveResumo} />
            <ExplorationTopics mealsPerDay={exploration.mealsPerDay} />
          </>
        )}
        {tab === 'progression' && (
          <>
            <h2>Experiência, talentos e amizade</h2>
            <JourneyTopicsNav links={progressionLinks} />
            <ProgressionTopics talentPlan={props.talentPlan} saveResumo={props.saveResumo} />
          </>
        )}
        {tab === 'secrets' && (
          <>
            <h2>Segredos de Kanto</h2>
            <SecretsTopics onPokemon={props.onPokemon} />
          </>
        )}
      </SectionTabs>
    </section>
  );
}
