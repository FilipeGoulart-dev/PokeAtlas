import React, { Suspense, lazy, useState, useEffect, useCallback, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import {
  BookOpen,
  Map,
  Compass,
  Dumbbell,
  Heart,
  ChevronRight,
  ChevronDown,
  ArrowUpRight,
  ArrowRight,
  CheckCircle2,
  X,
  Menu,
  Sun,
  Moon,
  Shield,
  Settings,
  Info,
  Swords,
  Backpack,
  Egg,
  Users,
  Calculator,
  HelpCircle,
  Award,
  WifiOff,
  Target,
  Fish,
  Hammer,
  Languages,
  Trophy,
} from 'lucide-react';
import { getStoredLang, setStoredLang, startEnglishTranslation } from './i18n.js';
import { pokemon, pokemonById, sanitizePokemonIds } from './pokedex.js';
import { chapters } from './data/guide';
import { filterPokemon } from './lib';
import WelcomeOnboarding from './WelcomeOnboarding.jsx';
import {
  resolveTrainerProfile,
  trainerAvatarPath,
  DEFAULT_TRAINER_NAME,
  DEFAULT_TRAINER_AVATAR,
  TRAINER_NAME_SOURCE_KEY,
  decideSaveTrainerName,
  sanitizeTrainerNameSource,
  trainerNameSourceOnSave,
  hasCompletedOnboarding,
  markOnboardingCompleted,
} from './trainerProfile.js';
import { useSaved } from './hooks/useSaved.js';
import { useSaveTools } from './hooks/useSaveTools.js';
import { sanitizeCaptureTargets, saveCaptureTarget } from './captureRoute.js';
import { recordJourneyEvent, sanitizeJourneyEvents } from './journeyDiary.js';
import {
  SAVE_RESUMO_KEY,
  mapSpeciesNames,
  mergeJourneyEvents,
  sanitizeSaveSummary,
  summaryBadgeChapterIds,
} from './saveImport.js';
import { MAX_TEAM } from './teamBuilder.js';
import { FISHING_EXCLUSIVE_IDS } from './fishingExclusive.js';
import { saveStatusSets } from './saveStatusSets.js';
import Pokeball from './components/Pokeball.jsx';
import Modal from './components/Modal.jsx';
import PokemonDetail from './components/PokemonDetail.jsx';
import SettingsModal from './components/SettingsModal.jsx';
import AboutModal from './components/AboutModal.jsx';
import PwaPrompts from './components/PwaPrompts.jsx';
import UpdateCheckButton from './components/UpdateCheckButton.jsx';
import { PWA_OFFLINE_READY_EVENT, PWA_UPDATE_EVENT } from './pwa.js';
import PokedexPage from './pages/PokedexPage.jsx';
import GlobalSearch from './components/GlobalSearch.jsx';
import './styles.css';
import './dark-theme.css';
import './features.css';
import './atlasNavigation.css';
import './polish.css';
import './i18n.css';
import './pwa.css';
import { prepareSpaCallback } from './community/spa-bridge.mjs';

const TierRankingPage = lazy(() => import('./pages/TierRankingPage.jsx'));
const CommunityPage = lazy(() => import('./community/CommunityPage.jsx'));

// Páginas pesadas carregam sob demanda (code splitting) para abrir a Pokédex mais rápido.
const CaptureRoutePage = lazy(() => import('./pages/CaptureRoutePage.jsx'));
const WorldMap = lazy(() => import('./WorldMap.jsx'));
const ShinyHuntsPage = lazy(() => import('./pages/ShinyHuntsPage.jsx'));
const FeebasPage = lazy(() => import('./pages/FeebasPage.jsx'));
const BreedingSimulatorPage = lazy(() =>
  import('./BreedingSimulator.jsx').then((m) => ({ default: m.BreedingSimulatorPage })),
);
const MovesPage = lazy(() =>
  import('./ReferenceCatalogues.jsx').then((m) => ({ default: m.MovesPage })),
);
const ItemsPage = lazy(() =>
  import('./ReferenceCatalogues.jsx').then((m) => ({ default: m.ItemsPage })),
);
const TeamBuilderPage = lazy(() => import('./pages/TeamBuilderPage.jsx'));
// Pré-carrega as páginas sob demanda quando o navegador estiver ocioso (navegação instantânea).
const preloadPages = () =>
  Promise.all([
    import('./BreedingSimulator.jsx'),
    import('./ReferenceCatalogues.jsx'),
    import('./pages/TeamBuilderPage.jsx'),
    import('./pages/BattleToolsPage.jsx'),
    import('./pages/QuizPage.jsx'),
    import('./pages/TrainerPage.jsx'),
  ]).catch(() => {});
const BattleToolsPage = lazy(() => import('./pages/BattleToolsPage.jsx'));
const QuizPage = lazy(() => import('./pages/QuizPage.jsx'));
const TrainerPage = lazy(() => import('./pages/TrainerPage.jsx'));
const WaterPage = lazy(() => import('./pages/WaterPage.jsx'));
const OddsPage = lazy(() => import('./pages/OddsPage.jsx'));
// Guia e Líderes também sob demanda: carregam os retratos próprios embutidos
// (arte do PokéAtlas), que não devem pesar a abertura da Pokédex.
const GuidePage = lazy(() => import('./pages/GuidePage.jsx'));
const LeadersPage = lazy(() => import('./pages/LeadersPage.jsx'));
// Depois da Liga (pós-jogo): página sob demanda, fora do pacote inicial.
const PostGamePage = lazy(() => import('./pages/PostGamePage.jsx'));
// Guia de Montarias: página sob demanda, fora do pacote inicial.
const MountsPage = lazy(() => import('./pages/MountsPage.jsx'));
// Ditto disfarçado: guia curto sob demanda, fora do pacote inicial.
const DittoPage = lazy(() => import('./pages/DittoPage.jsx'));
const TrainingLocationsPage = lazy(() => import('./pages/TrainingLocationsPage.jsx'));
// Profissões e Mesa de Profissões: página sob demanda, fora do pacote inicial.
const ProfessionsPage = lazy(() => import('./pages/ProfessionsPage.jsx'));

const PAGES = [
  'pokedex',
  'map',
  'roteiro',
  'guide',
  'leaders',
  'team',
  'tools',
  'community',
  'tiers',
  'moves',
  'items',
  'breeding',
  'ovos',
  'shiny',
  'odds',
  'feebas',
  'agua',
  'quiz',
  'trainer',
  'pos-liga',
  'montarias',
  'ditto',
  'treinamento',
  'profissoes',
  'favorites',
];

const sanitizeStoryProgress = (value) =>
  Array.isArray(value)
    ? [...new Set(value.filter((id) => chapters.some((chapter) => chapter.id === id)))]
    : [];

function PageLoading() {
  return (
    <div className="page-loading" role="status">
      <Pokeball size={34} className="spin" />
      <span>Carregando…</span>
    </div>
  );
}

function App() {
  const [route, setRoute] = useState(() => window.location.hash.slice(1));
  const [captureNavigation, setCaptureNavigation] = useState(0);
  const routePage = route.split(/[/?]/)[0];
  const page =
    routePage === 'map-pba'
      ? 'map'
      : routePage === 'ovos' || routePage === 'grupos'
        ? 'breeding'
        : routePage === 'shiny' || routePage === 'odds'
          ? 'roteiro'
          : PAGES.includes(routePage)
            ? routePage
            : 'pokedex';
  const [communityVisited, setCommunityVisited] = useState(() => page === 'community');
  useEffect(() => {
    if (page === 'community') setCommunityVisited(true);
  }, [page]);
  const captureRoute = routePage === 'map' && route !== 'map' ? route : '';
  const routeQuery = new URLSearchParams(route.split('?')[1] ?? '');
  const [menuOpen, setMenuOpen] = useState(false),
    [search, setSearch] = useState(''),
    [type, setType] = useState('all'),
    [status, setStatus] = useState('all'),
    [generation, setGeneration] = useState('all'),
    [sort, setSort] = useState('number'),
    [limit, setLimit] = useState(12),
    [layout, setLayout] = useState('grid'),
    [showFilters, setShowFilters] = useState(false),
    [selected, setSelected] = useState(null),
    [detailInitialTab, setDetailInitialTab] = useState('about'),
    [settings, setSettings] = useState(false),
    [about, setAbout] = useState(false),
    [toast, setToast] = useState(''),
    [chapter, setChapter] = useState(1),
    [lang] = useState(() => getStoredLang()),
    [offline, setOffline] = useState(() => !navigator.onLine);
  // Versão em inglês: traduz a interface renderizada sem mudar rotas.
  // Trocar de idioma recarrega preservando o hash (links intactos).
  useEffect(() => {
    if (lang !== 'en') return undefined;
    let stop;
    let cancelled = false;
    startEnglishTranslation(document.body).then((cleanup) => {
      if (cancelled) cleanup();
      else stop = cleanup;
    });
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [lang]);
  const changeLang = (next) => {
    if (next === lang) return;
    setStoredLang(next);
    window.location.reload();
  };
  const [trainerName, setTrainerName] = useSaved('pokeatlas-trainer-name', DEFAULT_TRAINER_NAME);
  // Origem do nome: 'manual' nunca é sobrescrito pelo save; 'save' acompanha
  // o save importado; null = ainda sem personalização (nome padrão/legado).
  const [trainerNameSource, setTrainerNameSource] = useSaved(
    TRAINER_NAME_SOURCE_KEY,
    null,
    sanitizeTrainerNameSource,
  );
  const [trainerAvatar, setTrainerAvatar] = useSaved(
    'pokeatlas-trainer-avatar',
    DEFAULT_TRAINER_AVATAR,
  );
  const [showOnboarding, setShowOnboarding] = useState(() => !hasCompletedOnboarding());
  const profile = resolveTrainerProfile(trainerName, trainerAvatar);
  const [caught, setCaught] = useSaved('pokeatlas-caught', [], sanitizePokemonIds),
    [favorites, setFavorites] = useSaved('pokeatlas-favorites', [], sanitizePokemonIds),
    [progress, setProgress] = useSaved('pokeatlas-story-progress', [], sanitizeStoryProgress),
    [dark, setDark] = useSaved(
      'pokeatlas-dark',
      window.matchMedia('(prefers-color-scheme: dark)').matches,
    ),
    [reduced, setReduced] = useSaved(
      'pokeatlas-still',
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    ),
    [quizBest, setQuizBest] = useSaved('pokeatlas-quiz-best', 0),
    [nuzlocke, setNuzlocke] = useSaved('pokeatlas-nuzlocke', { startedAt: null, encounters: {} });
  const [journeyEvents, setJourneyEvents] = useSaved(
    'pokeatlas-journey-diary',
    [],
    sanitizeJourneyEvents,
  );
  const [saveResumo, setSaveResumo] = useSaved(SAVE_RESUMO_KEY, null, sanitizeSaveSummary);
  const {
    team,
    setTeam,
    teamSource,
    applySaveTeam,
    applyManualTeam,
    manualTeam,
    hasManualTeam,
    talentPlan,
  } = useSaveTools(saveResumo);
  // Nome automático do save: adota/atualiza quando não há nome personalizado
  // manualmente (inclusive para quem já tinha importado antes desta função).
  useEffect(() => {
    const adopted = decideSaveTrainerName(
      trainerName,
      trainerNameSource,
      saveResumo?.treinador?.nome,
    );
    if (adopted) {
      setTrainerName(adopted.name);
      setTrainerNameSource(adopted.source);
    }
  }, [saveResumo, trainerName, trainerNameSource]);
  const [captureTargets, setCaptureTargets] = useSaved(
    'pokeatlas-capture-targets',
    [],
    sanitizeCaptureTargets,
  );
  const menuButtonRef = useRef(null);
  const menuCloseRef = useRef(null);
  const closePokemonDetail = useCallback(() => {
    setSelected(null);
    setDetailInitialTab('about');
  }, []);
  const addCaptureTarget = (id, href) => {
    setCaptureTargets((previous) => saveCaptureTarget(previous, id, href));
    flash(
      href
        ? 'Encontro salvo no roteiro.'
        : href === null
          ? 'Encontro removido do alvo.'
          : 'Alvo adicionado ao roteiro.',
    );
  };
  const removeCaptureTarget = (id) => {
    setCaptureTargets((previous) => previous.filter((target) => target.id !== id));
    flash('Alvo removido do roteiro.');
  };
  const toggleTeam = (id) => {
    if (team.includes(id)) {
      const index = team.indexOf(id);
      setTeam(team.filter((_, i) => i !== index));
      flash(`${pokemonById[id].name} saiu da equipe.`);
    } else if (team.length < MAX_TEAM) {
      setTeam([...team, id]);
      flash(`${pokemonById[id].name} entrou na equipe!`);
    }
  };
  const flash = (message) => setToast(message);
  const navigate = (p) => {
    setRoute(p);
    window.location.hash = p;
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  useEffect(() => {
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 1500));
    idle(preloadPages, { timeout: 4000 });
  }, []);
  useEffect(() => {
    const on = () => setOffline(false);
    const off = () => setOffline(true);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  useEffect(() => {
    const update = () => setRoute(window.location.hash.slice(1));
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);
  useEffect(() => {
    if (!menuOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    menuCloseRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      // Um diálogo aberto pelo menu assume o foco e o bloqueio de rolagem.
      if (!document.activeElement?.closest('.modal')) menuButtonRef.current?.focus();
    };
  }, [menuOpen]);

  function handleMenuKeys(event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      setMenuOpen(false);
      return;
    }
    if (event.key !== 'Tab') return;
    const controls = Array.from(
      event.currentTarget.querySelectorAll('button:not(:disabled), a[href]'),
    ).filter((control) => control.tabIndex >= 0 && control.getClientRects().length);
    const edge = event.shiftKey ? controls[0] : controls.at(-1);
    if (document.activeElement === edge) {
      event.preventDefault();
      (event.shiftKey ? controls.at(-1) : controls[0])?.focus();
    }
  }
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', dark ? '#14201E' : '#E3EAF1');
    document.documentElement.classList.toggle('still-pokemon', reduced);
  }, [dark, reduced]);
  useEffect(() => {
    setLimit(12);
  }, [search, type, status, generation, sort, page]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 2800);
    return () => clearTimeout(t);
  }, [toast]);
  const toggleFavorite = (id) =>
    setFavorites((old) => (old.includes(id) ? old.filter((x) => x !== id) : [...old, id]));
  const addJourneyEvent = (kind, subject, hatchId) => {
    const at = new Date().toISOString();
    setJourneyEvents((old) => recordJourneyEvent(old, kind, subject, at, hatchId));
  };
  const recordHatch = (id) => {
    addJourneyEvent('hatch', id, 'hatch:' + crypto.randomUUID());
    flash('Eclosão registrada no diário.');
  };
  // Importação do save do PUE: mescla capturas/insígnias e guarda só o resumo.
  // O hook de ferramentas sincroniza equipe e talentos quando não há escolha manual.
  const applySaveImport = (resumo) => {
    const { ids, missing } = mapSpeciesNames(resumo?.dex?.capturados);
    const badgeChapters = summaryBadgeChapterIds(resumo?.insignias);
    setCaught((old) => [...new Set([...old, ...ids])]);
    setProgress((old) => [...new Set([...old, ...badgeChapters])]);
    setJourneyEvents((old) => mergeJourneyEvents(old, resumo));
    setSaveResumo(resumo);
    const adoptedName = decideSaveTrainerName(
      trainerName,
      trainerNameSource,
      resumo?.treinador?.nome,
    );
    const saveTrainerName = resumo?.treinador?.nome?.trim();
    flash(
      `Save importado: ${ids.length} capturas e ${badgeChapters.length} insígnias somadas ao Diário` +
        `${missing.length ? ` · ${missing.length} espécies fora da base do PokéAtlas` : ''}.` +
        (adoptedName
          ? ` Nome do treinador: ${adoptedName.name} (do save).`
          : saveTrainerName && saveTrainerName !== trainerName
            ? ` Seu nome personalizado foi mantido; para usar “${saveTrainerName}”, abra Personalizar treinador.`
            : ''),
    );
  };
  const toggleChapter = (id) => {
    if (!progress.includes(id)) addJourneyEvent('badge', id);
    setProgress((old) => (old.includes(id) ? old.filter((x) => x !== id) : [...old, id]));
  };
  const toggleCaught = (id) => {
    if (!caught.includes(id)) addJourneyEvent('capture', id);
    setCaught((old) => (old.includes(id) ? old.filter((x) => x !== id) : [...old, id]));
    flash(
      caught.includes(id)
        ? 'Captura removida do seu registro.'
        : `${pokemonById[id].name} registrado. Mais um para a coleção!`,
    );
  };
  const saveSets = saveStatusSets(saveResumo);
  const list = filterPokemon(pokemon, {
    search,
    type,
    generation,
    status: page === 'favorites' ? 'favorites' : status,
    caught,
    favorites,
    sort,
    seen: saveSets ? [...saveSets.vistos] : [],
    fishingExclusive: [...FISHING_EXCLUSIVE_IDS],
  });
  const activeChapter =
    chapters.find((c) => !progress.includes(c.id)) || chapters[chapters.length - 1];
  const navGroups = [
    [
      'EXPLORAR',
      [
        ['pokedex', 'Pokédex', BookOpen],
        ['map', 'Mapa de encontros', Map],
        ['roteiro', 'Roteiro de captura', Target],
        ['agua', 'Pesca e nadadores', Fish],
        ['montarias', 'Guia de Montarias', Compass],
        ['treinamento', 'Locais de treinamento por tipo', Dumbbell],
        ['profissoes', 'Profissões', Hammer],
        ['guide', 'Guia da jornada', Compass],
      ],
    ],
    [
      'BATALHA',
      [
        ['leaders', 'Líderes e adversários', Shield],
        ['team', 'Montador de equipe', Users],
        ['tools', 'Ferramentas de batalha', Calculator],
        ['community', 'Comunidade de Builds', Users],
        ['tiers', 'Tier List', Trophy],
      ],
    ],
    [
      'REFERÊNCIA',
      [
        ['moves', 'Golpes', Swords],
        ['items', 'Itens', Backpack],
        ['breeding', 'PokeCriação', Egg],
      ],
    ],
    [
      'VOCÊ',
      [
        ['quiz', 'Quem é esse Pokémon?', HelpCircle],
        ['trainer', 'Meu treinador', Award],
        ['pos-liga', 'Depois da Liga', Trophy],
        ['favorites', 'Meus favoritos', Heart],
      ],
    ],
  ];
  const navPage = page;
  const title = {
    pokedex: 'Pokédex',
    map: 'Mapa de encontros',
    roteiro: 'Roteiro de captura',
    guide: 'Guia da jornada',
    leaders: 'Líderes e adversários',
    team: 'Montador de equipe',
    tools: 'Ferramentas de batalha',
    tiers: 'Tier List',
    community: 'Comunidade de Builds',
    favorites: 'Meus favoritos',
    moves: 'Golpes',
    items: 'Itens',
    breeding: 'PokeCriação',
    feebas: 'Pontos de Feebas',
    agua: 'Pesca e nadadores',
    quiz: 'Quem é esse Pokémon?',
    trainer: 'Meu treinador',
    'pos-liga': 'Depois da Liga',
    montarias: 'Guia de Montarias',
    ditto: 'Ditto disfarçado',
    treinamento: 'Locais de treinamento por tipo',
    profissoes: 'Profissões',
  }[navPage];
  const openLocations = (id) => {
    setDetailInitialTab('locations');
    setSelected(id);
  };
  const completeOnboarding = (targetPage) => {
    markOnboardingCompleted();
    setShowOnboarding(false);
    if (targetPage) {
      navigate(routePage === targetPage && route.includes('/') ? route : targetPage);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };
  if (showOnboarding) {
    return (
      <WelcomeOnboarding
        profile={profile}
        dark={dark}
        onToggleDark={() => setDark(!dark)}
        onSaveProfile={(nextName, nextAvatar) => {
          setTrainerName(nextName);
          setTrainerNameSource(trainerNameSourceOnSave(nextName, saveResumo?.treinador?.nome));
          setTrainerAvatar(nextAvatar);
        }}
        onComplete={completeOnboarding}
      />
    );
  }
  return (
    <div className="app">
      <aside
        id="atlas-sidebar"
        className={`sidebar ${menuOpen ? 'menu-open' : ''}`}
        role="dialog"
        aria-label="Menu principal"
        aria-modal={menuOpen || undefined}
        aria-hidden={!menuOpen}
        inert={!menuOpen}
        onKeyDown={handleMenuKeys}
      >
        <div className="sidebar-heading">
          <a
            className="brand"
            href="#pokedex"
            onClick={(e) => {
              e.preventDefault();
              navigate('pokedex');
            }}
          >
            <span className="brand-mark">
              <Pokeball size={30} />
            </span>
            <span>
              Poké<span className="brand-light">Atlas</span>
              <small>ULTIMATE EVOLVED</small>
            </span>
          </a>
          <button
            ref={menuCloseRef}
            type="button"
            className="icon-button sidebar-close"
            aria-label="Fechar menu"
            onClick={() => setMenuOpen(false)}
          >
            <X size={21} />
          </button>
        </div>
        <div className="sidebar-caption">SEU COMPANHEIRO DE JORNADA</div>
        <nav aria-label="Menu principal">
          {navGroups.map(([group, items]) => (
            <div className="nav-group" key={group} role="group" aria-label={group}>
              <span className="nav-group-label">{group}</span>
              {items.map(([id, label, Icon]) => (
                <button
                  key={id}
                  className={navPage === id ? 'nav-link nav-card active' : 'nav-link nav-card'}
                  onClick={() => navigate(id)}
                  aria-current={navPage === id ? 'page' : undefined}
                >
                  <Icon size={19} />
                  <span className="nav-card-label">{label}</span>
                  {id === 'pokedex' ? (
                    <span className="nav-count">{pokemon.length}</span>
                  ) : id === 'favorites' && favorites.length > 0 ? (
                    <span className="nav-count">{favorites.length}</span>
                  ) : null}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-progress">
          <div className="collection-icon">
            <Pokeball size={23} />
            <span className="tiny-stars">✦</span>
          </div>
          <h3>Sua coleção, sua história.</h3>
          <p>Cada Pokémon é uma nova descoberta.</p>
          <div className="collection-label">
            <span>Pokémon capturados</span>
            <strong>
              {caught.length}
              <small> / {pokemon.length}</small>
            </strong>
          </div>
          <div className="progress-track">
            <i style={{ width: `${(caught.length / pokemon.length) * 100}%` }} />
          </div>
          <button
            onClick={() => {
              setStatus('caught');
              navigate('pokedex');
              setTimeout(
                () =>
                  document.querySelector('#pokemon-list')?.scrollIntoView({ behavior: 'smooth' }),
                80,
              );
            }}
          >
            Ver minha coleção <ArrowRight size={14} />
          </button>
        </div>
        <div className="sidebar-bottom">
          <button
            onClick={() => {
              setMenuOpen(false);
              setSettings(true);
            }}
          >
            <Settings size={17} />
            Preferências
          </button>
          <button
            onClick={() => {
              setMenuOpen(false);
              setAbout(true);
            }}
          >
            <Info size={17} />
            Sobre o projeto <ArrowUpRight size={14} />
          </button>
          <UpdateCheckButton />
          <div className="sidebar-footer">
            <span className="live-dot" /> Criado por{' '}
            <a href="https://github.com/FilipeGoulart-dev" target="_blank" rel="noreferrer">
              Filipe Goulart
            </a>
            <small>Projeto de fã · Não oficial</small>
          </div>
        </div>
      </aside>
      {menuOpen && (
        <button
          type="button"
          className="menu-scrim"
          aria-hidden="true"
          tabIndex={-1}
          onClick={() => setMenuOpen(false)}
        />
      )}
      <div className="app-body" inert={menuOpen}>
        <header className="topbar">
          <div className="topbar-leading">
            <button
              ref={menuButtonRef}
              type="button"
              className="icon-button menu-toggle"
              onClick={() => setMenuOpen((open) => !open)}
              aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
              aria-expanded={menuOpen}
              aria-controls="atlas-sidebar"
            >
              {menuOpen ? <X size={21} /> : <Menu size={21} />}
            </button>
            <a
              className="topbar-brand"
              href="#pokedex"
              aria-label="PokéAtlas Ultimate Evolved — ir para a Pokédex"
              onClick={(e) => {
                e.preventDefault();
                navigate('pokedex');
              }}
            >
              <span className="brand-mark">
                <Pokeball size={24} />
              </span>
              <span className="topbar-brand-name">
                Poké<span className="brand-light">Atlas</span>
                <small>ULTIMATE EVOLVED</small>
              </span>
            </a>
            <div className="breadcrumb" aria-label={`Página atual: ${title}`}>
              <ChevronRight size={13} />
              <strong>{title}</strong>
            </div>
          </div>
          <div className="topbar-right">
            <GlobalSearch onNavigate={navigate} onPokemon={setSelected} />
            {offline ? (
              <span className="edition-label offline-label" role="status">
                <WifiOff size={13} /> Modo offline
              </span>
            ) : (
              <span className="edition-label">
                <span className="live-dot" /> Pokédex nacional
              </span>
            )}
            <div
              className="lang-toggle"
              role="group"
              aria-label={lang === 'en' ? 'Language' : 'Idioma'}
            >
              <Languages size={14} aria-hidden="true" />
              <button
                type="button"
                className={lang === 'pt-BR' ? 'active' : ''}
                aria-pressed={lang === 'pt-BR'}
                onClick={() => changeLang('pt-BR')}
              >
                PT
              </button>
              <button
                type="button"
                className={lang === 'en' ? 'active' : ''}
                aria-pressed={lang === 'en'}
                onClick={() => changeLang('en')}
              >
                EN
              </button>
            </div>
            <button
              className="icon-button theme-toggle"
              onClick={() => setDark(!dark)}
              aria-label={dark ? 'Ativar tema claro' : 'Ativar tema escuro'}
            >
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button
              className="trainer-profile-button"
              onClick={() => navigate('trainer')}
              aria-label={`Meu treinador: ${profile.name}`}
              title="Meu treinador"
            >
              <span className="profile-avatar">
                <img
                  src={trainerAvatarPath(profile.avatar)}
                  alt={`Avatar: ${profile.avatar.name}`}
                />
              </span>
              <span className="profile-text">
                <strong>
                  Olá, <span translate="no">{profile.name}</span>!
                </strong>
                <small>
                  Meu treinador <ChevronDown size={10} />
                </small>
              </span>
            </button>
          </div>
        </header>
        <main className="main-content">
          {(page === 'pokedex' || page === 'favorites') && (
            <PokedexPage
              page={page}
              favorites={favorites}
              caught={caught}
              progress={progress}
              layout={layout}
              setLayout={setLayout}
              search={search}
              setSearch={setSearch}
              type={type}
              setType={setType}
              generation={generation}
              setGeneration={setGeneration}
              showFilters={showFilters}
              setShowFilters={setShowFilters}
              status={status}
              setStatus={setStatus}
              sort={sort}
              setSort={setSort}
              list={list}
              limit={limit}
              setLimit={setLimit}
              reduced={reduced}
              activeChapter={activeChapter}
              navigate={navigate}
              setSelected={setSelected}
              toggleFavorite={toggleFavorite}
              setChapter={setChapter}
              setAbout={setAbout}
              onPokemonLocations={openLocations}
              heroSuspended={!!selected || settings || about}
              saveResumo={saveResumo}
            />
          )}
          <Suspense fallback={<PageLoading />}>
            {page === 'tiers' && <TierRankingPage lang={lang} onPokemon={setSelected} />}
            {(communityVisited || page === 'community') && (
              <div hidden={page !== 'community'} inert={page !== 'community'}>
                <CommunityPage lang={lang} active={page === 'community'} initialDetail={page === 'community' ? routeQuery.get('build') : null} />
              </div>
            )}
            {page === 'moves' && (
              <MovesPage
                key={route}
                initialQuery={routeQuery.get('q') ?? ''}
                view={routeQuery.get('view') === 'tutors' ? 'tutors' : 'moves'}
                en={lang === 'en'}
                onPokemon={setSelected}
              />
            )}
            {page === 'items' && <ItemsPage key={route} initialQuery={routeQuery.get('q') ?? ''} />}
            {page === 'breeding' && (
              <BreedingSimulatorPage
                key={route}
                initialPokemon={
                  route.startsWith('breeding/pokemon/') ? Number(route.split('/')[2]) : null
                }
                initialTab={
                  routePage === 'grupos' ||
                  route.startsWith('breeding/grupos') ||
                  routePage === 'ovos' ||
                  route.startsWith('breeding/ovos')
                    ? 'planner'
                    : 'simulator'
                }
                initialSection={
                  routePage === 'grupos' || route.startsWith('breeding/grupos') ? 'groups' : null
                }
                eggTarget={
                  routePage === 'ovos'
                    ? Number(route.split('/')[1]) || null
                    : route.startsWith('breeding/ovos/')
                      ? Number(route.split('/')[2]) || null
                      : null
                }
                navigate={navigate}
                onPokemon={setSelected}
                onRecordHatch={(id) => {
                  recordHatch(id);
                  navigate('trainer/diario');
                }}
              />
            )}
            {page === 'roteiro' && (
              <CaptureRoutePage
                targets={captureTargets}
                caught={caught}
                onAdd={addCaptureTarget}
                onRemove={removeCaptureTarget}
                onPokemon={openLocations}
                onToggleCaught={toggleCaught}
                onPokedex={() => navigate('pokedex')}
                initialTab={
                  routePage === 'shiny' || route === 'roteiro/shiny'
                    ? 'shiny'
                    : routePage === 'odds' || route.startsWith('roteiro/odds')
                      ? 'odds'
                      : 'roteiro'
                }
                onTabChange={(next) => navigate(next === 'roteiro' ? 'roteiro' : 'roteiro/' + next)}
                shinyContent={
                  <ShinyHuntsPage
                    embedded
                    saveResumo={saveResumo}
                    navigate={navigate}
                    onPokemon={setSelected}
                  />
                }
                oddsContent={
                  <OddsPage
                    key={route}
                    embedded
                    saveResumo={saveResumo}
                    navigate={navigate}
                    initialTab={
                      route.endsWith('/pesca')
                        ? 'pesca'
                        : route.endsWith('/captura')
                          ? 'captura'
                          : route.endsWith('/alfa')
                            ? 'alfa'
                            : 'shiny'
                    }
                  />
                }
              />
            )}
            {navPage === 'map' && (
              <WorldMap
                key={captureRoute ? captureRoute + ':' + captureNavigation : 'map'}
                captureRoute={captureRoute}
                captureTargets={captureTargets}
                onAddCaptureTarget={addCaptureTarget}
                caught={caught}
                onPokemon={openLocations}
                onGuide={(id) => {
                  setChapter(id);
                  navigate('guide');
                }}
              />
            )}
            {page === 'feebas' && <FeebasPage />}
            {page === 'agua' && (
              <WaterPage
                key={route}
                initialTab={route === 'agua/nadadores' ? 'nadadores' : 'pesca'}
                saveResumo={saveResumo}
                onPokemon={setSelected}
              />
            )}
            {page === 'guide' && (
              <GuidePage
                progress={progress}
                onToggleChapter={toggleChapter}
                chapter={chapter}
                setChapter={setChapter}
                onPokemon={setSelected}
                onLeaders={() => navigate('leaders')}
                saveResumo={saveResumo}
                talentPlan={talentPlan}
              />
            )}
            {page === 'leaders' && (
              <LeadersPage
                key={route}
                initialTab={routeQuery.get('tab') ?? 'gyms'}
                initialQuery={routeQuery.get('q') ?? ''}
                playerId={team[0]}
                onPokemon={setSelected}
                onGuideChapter={(id) => {
                  setChapter(id);
                  navigate('guide');
                }}
              />
            )}
            {page === 'team' && (
              <TeamBuilderPage
                route={route}
                team={team}
                setTeam={setTeam}
                saveResumo={saveResumo}
                teamSource={teamSource}
                applySaveTeam={applySaveTeam}
                applyManualTeam={applyManualTeam}
                manualTeam={manualTeam}
                hasManualTeam={hasManualTeam}
                caught={caught}
                favorites={favorites}
                onPokemon={setSelected}
                flash={flash}
              />
            )}
            {page === 'tools' && (
              <BattleToolsPage
                key={route}
                route={route}
                playerId={team[0]}
                saveResumo={saveResumo}
              />
            )}
            {page === 'quiz' && (
              <QuizPage
                caught={caught}
                quizBest={quizBest}
                setQuizBest={setQuizBest}
                onPokemon={setSelected}
              />
            )}
            {page === 'pos-liga' && <PostGamePage saveResumo={saveResumo} navigate={navigate} />}
            {page === 'montarias' && <MountsPage onPokemon={setSelected} />}
            {page === 'ditto' && <DittoPage onPokemon={setSelected} />}
            {page === 'treinamento' && <TrainingLocationsPage onPokemon={setSelected} />}
            {page === 'profissoes' && <ProfessionsPage section={route.split(/[/?]/)[1]} />}
            {page === 'trainer' && (
              <TrainerPage
                key={route}
                initialTab={
                  route === 'trainer/personalizar'
                    ? 'customize'
                    : route === 'trainer/diario'
                      ? 'diary'
                      : route === 'trainer/falta'
                        ? 'missing'
                        : route === 'trainer/dica'
                          ? 'tip'
                          : route === 'trainer/equipe'
                            ? 'team'
                            : route === 'trainer/shiny'
                              ? 'shiny'
                              : route === 'trainer/creche'
                                ? 'daycare'
                                : route === 'trainer/cartao'
                                  ? 'card'
                                  : 'home'
                }
                journeyEvents={journeyEvents}
                onHatch={recordHatch}
                onRemoveHatch={(id) =>
                  setJourneyEvents((old) =>
                    old.filter((entry) => entry.kind !== 'hatch' || entry.id !== id),
                  )
                }
                onGuide={(id) => {
                  setChapter(id);
                  navigate('guide');
                }}
                saveResumo={saveResumo}
                talentPlan={talentPlan}
                onImportSave={applySaveImport}
                flash={flash}
                profile={profile}
                caught={caught}
                favorites={favorites}
                progress={progress}
                team={team}
                quizBest={quizBest}
                nuzlocke={nuzlocke}
                setNuzlocke={setNuzlocke}
                onPokemon={setSelected}
                onSaveProfile={(name, avatar) => {
                  setTrainerName(name);
                  setTrainerNameSource(trainerNameSourceOnSave(name, saveResumo?.treinador?.nome));
                  setTrainerAvatar(avatar);
                  flash('Perfil do treinador atualizado!');
                }}
                navigate={navigate}
              />
            )}
          </Suspense>
          <footer className="main-footer">
            <span>
              <Pokeball size={15} /> Criado por{' '}
              <a href="https://github.com/FilipeGoulart-dev" target="_blank" rel="noreferrer">
                Filipe Goulart
              </a>{' '}
              ·{' '}
              <a href="https://discord.gg/NAy8W3H33W" target="_blank" rel="noreferrer">
                Discord de Pokémon Ultimate Evolved <ArrowUpRight size={12} />
              </a>
            </span>
            <span>
              Feito por fãs, para treinadores.{' '}
              <span className="build-stamp" title="Versão carregada no seu navegador">
                build {__BUILD_STAMP__}
              </span>
              <button
                onClick={() => {
                  setMenuOpen(false);
                  setAbout(true);
                }}
              >
                Sobre & créditos <ArrowUpRight size={12} />
              </button>
            </span>
          </footer>
        </main>
      </div>
      {selected && (
        <PokemonDetail
          key={selected}
          still={reduced}
          p={pokemonById[selected]}
          initialTab={detailInitialTab}
          captureTarget={captureTargets.find(({ id }) => id === selected)}
          onAddCaptureTarget={(href) => addCaptureTarget(selected, href)}
          onOpenCaptureRoute={() => {
            closePokemonDetail();
            navigate('roteiro');
          }}
          onOpenBreeding={() => {
            setSelected(null);
            setDetailInitialTab('about');
            navigate('breeding/pokemon/' + selected);
          }}
          onOpenEggPlanner={() => {
            setSelected(null);
            setDetailInitialTab('about');
            navigate('breeding/ovos/' + selected);
          }}
          onMapLink={(event) => {
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            const next = event.currentTarget.hash.slice(1);
            setSelected(null);
            setDetailInitialTab('about');
            setCaptureNavigation((revision) => revision + 1);
            setRoute(next);
            window.location.hash = next;
          }}
          onClose={closePokemonDetail}
          caught={caught.includes(selected)}
          favorite={favorites.includes(selected)}
          toggleCaught={() => toggleCaught(selected)}
          toggleFavorite={() => toggleFavorite(selected)}
          onSelect={setSelected}
          inTeam={team.includes(selected)}
          teamFull={team.length >= MAX_TEAM}
          onToggleTeam={() => toggleTeam(selected)}
          onOpenTeam={() => {
            setSelected(null);
            setDetailInitialTab('about');
            navigate('team');
          }}
        />
      )}
      {settings && (
        <SettingsModal
          onClose={() => setSettings(false)}
          profile={profile}
          dark={dark}
          setDark={setDark}
          reduced={reduced}
          setReduced={setReduced}
          caught={caught}
          favorites={favorites}
          progress={progress}
          onEditProfile={() => {
            setSettings(false);
            navigate('trainer/personalizar');
          }}
          onReplayOnboarding={() => {
            setSettings(false);
            setShowOnboarding(true);
          }}
          onReset={() => {
            setCaught([]);
            setFavorites([]);
            setProgress([]);
            setJourneyEvents((old) => old.filter(({ kind }) => kind === 'hatch'));
            setSaveResumo(null);
            flash('Seu progresso foi reiniciado. Uma nova aventura começa!');
          }}
        />
      )}
      {about && <AboutModal onClose={() => setAbout(false)} />}
      <div inert={menuOpen}>
        <PwaPrompts />
        {toast && (
          <div className="toast" role="status">
            <CheckCircle2 size={19} />
            {toast}
            <button aria-label="Fechar aviso" onClick={() => setToast('')}>
              <X size={15} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
// Fail closed if an obsolete SPA fallback serves the dedicated callback path.
// Only the dedicated callback document may exchange the one-use code.
if (location.pathname === '/PokeAtlas/community-callback.html') {
  history.replaceState(null, '', '/PokeAtlas/#community');
  try { void prepareSpaCallback(null); } catch {}
}
document.getElementById('root')?.removeAttribute('role');
createRoot(document.getElementById('root')).render(<App />);

// Service worker (apenas no build de produção): app instalável e offline.
//
// `registerType: 'autoUpdate'` + skipWaiting/clientsClaim no vite.config.js
// fazem o SW novo assumir na hora — sem isso ele ficava em "waiting" e o
// navegador seguia servindo o index.html e os chunks antigos do precache, e
// o site publicado parecia "não carregar" as mudanças. Em vez de recarregar
// a página no meio da leitura, o `onNeedReload` avisa com um cartão discreto
// ("Nova versão disponível · Recarregar"); quem deixar para depois já abre
// na versão nova na próxima visita, porque o SW novo já está no controle.
//
// Além do check automático do navegador (a cada navegação), verificamos se há
// versão nova de hora em hora, para quem deixa a aba aberta não ficar preso.
// Previews de PR não registram um SW próprio, mesmo que o da produção os controle.
if (
  import.meta.env.PROD &&
  import.meta.env.BASE_URL === '/PokeAtlas/' &&
  'serviceWorker' in navigator
) {
  // Se uma página sob demanda tentar carregar um chunk da versão anterior
  // (apagado do cache na atualização), recarrega uma vez para a versão nova
  // em vez de mostrar erro.
  window.addEventListener('vite:preloadError', () => {
    try {
      if (sessionStorage.getItem('pokeatlas-preload-reload')) return;
      sessionStorage.setItem('pokeatlas-preload-reload', '1');
    } catch {
      // Sem sessionStorage, recarrega mesmo assim: é melhor que a tela quebrada.
    }
    window.location.reload();
  });
  import('virtual:pwa-register').then(({ registerSW }) =>
    registerSW({
      immediate: true,
      onNeedReload() {
        window.dispatchEvent(new Event(PWA_UPDATE_EVENT));
      },
      onOfflineReady() {
        window.dispatchEvent(new Event(PWA_OFFLINE_READY_EVENT));
      },
      onRegisteredSW(_swUrl, registration) {
        if (!registration) return;
        setInterval(() => registration.update().catch(() => {}), 60 * 60 * 1000);
      },
    }),
  );
}
