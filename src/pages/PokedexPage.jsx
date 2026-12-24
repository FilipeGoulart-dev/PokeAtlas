import { pokemon, dexCount } from '../pokedex.js';
import { chapters } from '../data/guide';
import { typeNames, typeColors, generationRegions } from '../lib';
import KantoDrawing from '../KantoDrawing.jsx';
import HeroPokemon from '../HeroPokemon.jsx';
import Pokeball from '../components/Pokeball.jsx';
import PokemonCard from '../components/PokemonCard.jsx';
import locations from '../data/pba-locations.js';
import { nextTargets } from '../kantoMap.js';
import { formatChance } from '../locations.js';
import PokemonSprite from '../components/PokemonSprite.jsx';
import { dexSyncSummary, saveStatusSets } from '../saveStatusSets.js';
import { FISHING_EXCLUSIVE_IDS } from '../fishingExclusive.js';
import {
  Target,
  Map,
  Compass,
  ArrowUpRight,
  ArrowRight,
  Search,
  SlidersHorizontal,
  X,
  Shield,
  Sparkles,
  RotateCcw,
  Flag,
  MapPin,
  Plus,
  LayoutGrid,
  List,
} from 'lucide-react';

function NextTargets({ caught, onOpen, navigate }) {
  const targets = nextTargets(locations.species, pokemon, caught, { limit: 3 });
  if (!targets.length) return null;
  return (
    <section className="next-targets-card" aria-labelledby="next-targets-title">
      <div className="rail-eyebrow">
        <span>
          <Target size={16} /> PRÓXIMOS ALVOS
        </span>
        <span className="mini-tag">MAIS FÁCEIS</span>
      </div>
      <h3 id="next-targets-title">O que capturar agora?</h3>
      <p>Os Pokémon que faltam com a maior chance de encontro registrada.</p>
      <ul>
        {targets.map(({ pokemon: p, encounter }) => {
          const encounterInfo = [
            encounter.location,
            Number.isFinite(encounter.chance) ? formatChance(encounter.chance) : null,
            encounter.estimated ? 'estimada · Coop' : null,
          ]
            .filter(Boolean)
            .join(' · ');
          return (
            <li key={p.id}>
              <button onClick={() => onOpen(p.id)} aria-label={`Onde encontrar ${p.name}`}>
                <PokemonSprite id={p.id} loading="lazy" />
                <span>
                  <strong>{p.name}</strong>
                  <small title={encounterInfo}>{encounterInfo}</small>
                </span>
                <ArrowUpRight size={14} />
              </button>
            </li>
          );
        })}
      </ul>
      <button className="map-open-link" onClick={() => navigate('map-pba')}>
        Ver o que falta no mapa <ArrowRight size={15} />
      </button>
    </section>
  );
}

export default function PokedexPage({
  page,
  favorites,
  caught,
  progress,
  layout,
  setLayout,
  search,
  setSearch,
  type,
  setType,
  generation,
  setGeneration,
  showFilters,
  setShowFilters,
  status,
  setStatus,
  sort,
  setSort,
  list,
  limit,
  setLimit,
  reduced,
  heroSuspended,
  activeChapter,
  navigate,
  setSelected,
  toggleFavorite,
  setChapter,
  setAbout,
  onPokemonLocations,
  saveResumo = null,
}) {
  const dexSync = dexSyncSummary(saveResumo);
  const saveSets = saveStatusSets(saveResumo);
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <div className="hero-kicker">
            <span /> O SEU GUIA PARA POKÉMON ULTIMATE EVOLVED
          </div>
          <h1>
            Nove gerações.
            <br />
            <span>Infinitas aventuras.</span>
          </h1>
          <p>
            Explore a Pokédex nacional, monte sua equipe
            <br className="desktop-break" /> e escreva a sua história em Kanto.
          </p>
          <div className="hero-actions">
            <button className="dark-button" onClick={() => navigate('guide')}>
              Começar minha jornada <ArrowUpRight size={16} />
            </button>
            <button className="hero-map-link" onClick={() => navigate('map')}>
              <Map size={16} />
              Explorar o mapa <ArrowRight size={15} />
            </button>
          </div>
          <div className="hero-meta">
            <span>
              <Pokeball size={15} />
              <strong>{dexCount}</strong> Pokémon
            </span>
            <i />
            <span>
              <Flag size={14} />
              <strong>8</strong> ginásios
            </span>
            <i />
            <span>
              <Compass size={14} />
              <strong>Uma</strong> grande jornada
            </span>
          </div>
        </div>
        <HeroPokemon reduced={reduced} suspended={heroSuspended} />
      </section>
      <div className="dex-layout">
        <section className="dex-section" id="pokemon-list">
          <div className="section-heading dex-heading">
            <div>
              <div className="eyebrow">
                {page === 'favorites'
                  ? 'SEUS PARCEIROS PREFERIDOS'
                  : 'ENCONTRE O SEU PRÓXIMO PARCEIRO'}
              </div>
              <h2>
                {page === 'favorites' ? 'Meus favoritos' : 'Pokédex nacional'}{' '}
                <span>{page === 'favorites' ? favorites.length : pokemon.length} Pokémon</span>
              </h2>
            </div>
            <div className="view-switch">
              <button
                aria-label="Visualizar em grade"
                className={layout === 'grid' ? 'active' : ''}
                onClick={() => setLayout('grid')}
              >
                <LayoutGrid size={16} />
              </button>
              <button
                aria-label="Visualizar em lista"
                className={layout === 'list' ? 'active' : ''}
                onClick={() => setLayout('list')}
              >
                <List size={17} />
              </button>
            </div>
          </div>
          <p className="fine-print">
            A Pokédex nacional inclui espécies de referência; a disponibilidade fora de Kanto e Coop
            no jogo não foi confirmada.
          </p>
          <p className="fine-print">
            Sprites:{' '}
            <a href="https://pokestats.gg/" target="_blank" rel="noreferrer">
              PokeStats
            </a>
            , com imagens alternativas quando essa versão não está disponível.
          </p>
          {dexSync && page !== 'favorites' && (
            <div className="dex-sync-banner" role="status">
              <strong>Pokédex sincronizada com o seu save:</strong> {dexSync.capturados} capturados
              ({dexSync.percentualCapturados.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%
              da base do PUE) · {dexSync.vistos} vistos (
              {dexSync.percentualVistos.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%) ·
              exclusivas da pesca {dexSync.exclusivasPescaCapturadas}/{dexSync.exclusivasPescaTotal}
              . Percentuais sobre a base de {dexSync.base} números de Dex do jogo (dados PUE{' '}
              {dexSync.baseVersao}); a lista abaixo é a Pokédex nacional de referência.
              <span className="dex-sync-actions">
                <button
                  className="text-button"
                  onClick={() => {
                    setStatus('missing');
                    setShowFilters(true);
                  }}
                >
                  Ver faltantes
                </button>
                <button
                  className="text-button"
                  onClick={() => {
                    setStatus('seen');
                    setShowFilters(true);
                  }}
                >
                  Vistos e não capturados
                </button>
                <button
                  className="text-button"
                  onClick={() => {
                    setStatus('fishing');
                    setShowFilters(true);
                  }}
                >
                  Exclusivas da pesca
                </button>
              </span>
            </div>
          )}
          <div className="dex-toolbar">
            <label className="search-box">
              <Search size={18} />
              <input
                aria-label="Buscar Pokémon"
                placeholder="Buscar por nome ou número..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <button aria-label="Limpar busca" onClick={() => setSearch('')}>
                  <X size={14} />
                </button>
              )}
            </label>
            <div className="type-select">
              <span
                className="select-type-dot"
                style={{ background: type === 'all' ? '#8e938a' : typeColors[type] }}
              />
              <select
                aria-label="Filtrar por tipo"
                value={type}
                onChange={(e) => setType(e.target.value)}
              >
                <option value="all">Todos os tipos</option>
                {Object.keys(typeColors)
                  .filter((t) => pokemon.some((p) => p.types.includes(t)))
                  .map((t) => (
                    <option value={t} key={t}>
                      {typeNames[t]}
                    </option>
                  ))}
              </select>
            </div>
            <button
              className={`filter-button ${showFilters || status !== 'all' || generation !== 'all' ? 'active' : ''}`}
              onClick={() => setShowFilters(!showFilters)}
              aria-expanded={showFilters}
            >
              <SlidersHorizontal size={16} />
              <span>Filtros</span>
              {(status !== 'all' || generation !== 'all') && <i />}
            </button>
          </div>
          {showFilters && (
            <div className="expanded-filters">
              <label>
                Geração
                <select
                  aria-label="Filtrar por geração"
                  value={generation}
                  onChange={(e) => setGeneration(e.target.value)}
                >
                  <option value="all">Todas as gerações</option>
                  {generationRegions.map((region, i) => (
                    <option key={region} value={String(i + 1)}>
                      {i + 1}ª geração · {region}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Status da coleção
                <select value={status} onChange={(e) => setStatus(e.target.value)}>
                  <option value="all">Todos os Pokémon</option>
                  <option value="caught">Capturados</option>
                  <option value="missing">Não capturados (faltantes)</option>
                  <option value="seen">Vistos no save e não capturados</option>
                  <option value="fishing">Exclusivas da pesca (16)</option>
                  <option value="favorites">Favoritos</option>
                </select>
              </label>
              <button
                className="text-button"
                onClick={() => {
                  setSearch('');
                  setType('all');
                  setStatus('all');
                  setGeneration('all');
                  setSort('number');
                }}
              >
                <RotateCcw size={14} />
                Limpar filtros
              </button>
            </div>
          )}
          <div className="results-line">
            <span>
              Mostrando <strong>{Math.min(limit, list.length)}</strong> de {list.length} Pokémon{' '}
              {status === 'caught' && 'capturados'}
            </span>
            <label>
              Ordenar por:{' '}
              <select
                aria-label="Ordenar Pokémon"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
              >
                <option value="number">Nº da Pokédex</option>
                <option value="name">Nome (A–Z)</option>
                <option value="total">Total de atributos</option>
              </select>
            </label>
          </div>
          {list.length ? (
            <div className={`pokemon-grid ${layout === 'list' ? 'is-list' : ''}`}>
              {list.slice(0, limit).map((p) => (
                <PokemonCard
                  key={p.id}
                  still={reduced}
                  p={p}
                  list={layout === 'list'}
                  favorite={favorites.includes(p.id)}
                  caught={caught.includes(p.id)}
                  seen={Boolean(saveSets?.vistos.has(p.id))}
                  fishingExclusive={FISHING_EXCLUSIVE_IDS.has(p.id)}
                  onOpen={() => setSelected(p.id)}
                  onFavorite={() => toggleFavorite(p.id)}
                />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <Pokeball size={45} />
              <h3>
                {page === 'favorites' ? 'Seus favoritos moram aqui.' : 'Nenhum Pokémon por aqui.'}
              </h3>
              <p>
                {page === 'favorites'
                  ? 'Toque no coração de um Pokémon para guardá-lo nesta lista.'
                  : 'Tente outro nome, número ou combinação de filtros.'}
              </p>
              <button
                className="secondary-button"
                onClick={() => {
                  setSearch('');
                  setType('all');
                  setStatus('all');
                  setGeneration('all');
                  if (page === 'favorites') navigate('pokedex');
                }}
              >
                {page === 'favorites' ? 'Explorar a Pokédex' : 'Limpar filtros'}
                <ArrowRight size={15} />
              </button>
            </div>
          )}
          {limit < list.length && (
            <div className="load-more">
              <button className="secondary-button" onClick={() => setLimit((n) => n + 12)}>
                Descobrir mais Pokémon <Plus size={16} />
              </button>
              <span>
                {Math.min(limit, list.length)} de {list.length} descobertas à vista
              </span>
            </div>
          )}
        </section>
        <aside className="right-rail">
          <NextTargets caught={caught} onOpen={onPokemonLocations} navigate={navigate} />
          <section className="journey-card">
            <div className="rail-eyebrow">
              <span>
                <Compass size={16} /> SUA JORNADA
              </span>
              <span className="mini-tag">PASSO A PASSO</span>
            </div>
            <h3>
              {progress.length === chapters.length
                ? 'Você chegou longe!'
                : 'Todo mestre começa\nem algum lugar.'}
            </h3>
            <p>
              {progress.length
                ? `Continue sua aventura: ${activeChapter.title.toLowerCase()}.`
                : 'Do primeiro Pokémon ao caminho para a Silph. Acompanhe as cenas disponíveis da nova história.'}
            </p>
            <div className="journey-progress-label">
              <span>Seu progresso</span>
              <strong>{Math.round((progress.length / chapters.length) * 100)}%</strong>
            </div>
            <div className="progress-track">
              <i style={{ width: `${(progress.length / chapters.length) * 100}%` }} />
            </div>
            <div className="journey-next">
              <span className="chapter-number">{String(activeChapter.id).padStart(2, '0')}</span>
              <span>
                <strong>{activeChapter.title}</strong>
                <small>{activeChapter.area.split(' → ')[0]}</small>
              </span>
            </div>
            <button
              className="rail-button"
              onClick={() => {
                setChapter(activeChapter.id);
                navigate('guide');
              }}
            >
              {progress.length ? 'Continuar jornada' : 'Abrir guia da jornada'}
              <ArrowRight size={16} />
            </button>
          </section>
          <section className="map-preview-card">
            <div className="rail-eyebrow">
              <span>
                <Map size={16} /> CADA CAMINHO, UMA HISTÓRIA
              </span>
            </div>
            <h3>Sua jornada em Kanto.</h3>
            <p>Encontre cidades, rotas e o seu próximo destino.</p>
            <button
              className="mini-map"
              aria-label="Abrir mapa interativo de Kanto"
              onClick={() => navigate('map-pba')}
            >
              <KantoDrawing />
              <span>
                <MapPin size={11} /> KANTO
              </span>
            </button>
            <button className="map-open-link" onClick={() => navigate('map-pba')}>
              Explorar mapa interativo <ArrowUpRight size={16} />
            </button>
          </section>
          <section className="tip-card">
            <span className="tip-icon">
              <Sparkles size={18} />
            </span>
            <div>
              <h4>Uma ajudinha no começo</h4>
              <p>
                A vantagem de tipo pode mudar uma batalha. Conheça seu adversário antes do desafio.
              </p>
              <button onClick={() => navigate('leaders')}>
                Conhecer os líderes <ArrowRight size={14} />
              </button>
            </div>
          </section>
          <div className="data-note">
            <Shield size={17} />
            <p>
              Fontes separadas, dados mais claros.
              <br />
              <strong>PBA Wiki e Coop · FR/LG e PokeAPI.</strong>
              <button onClick={() => setAbout(true)}>
                Entenda as referências <ArrowUpRight size={12} />
              </button>
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}
