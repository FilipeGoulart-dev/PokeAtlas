import { useMemo, useState } from 'react';
import {
  Search,
  X,
  Swords,
  Backpack,
  ArrowUpRight,
  Plus,
  Info,
  Crosshair,
  Sparkles,
  Shield,
  Package,
  ShoppingBag,
  Disc3,
} from 'lucide-react';
import TypeBadge from './TypeBadge.jsx';
import { BASE } from './assetPath.js';
import { typeNames, typeColors, matchesPokemon, normalizeSearch } from './lib.js';
import { movesGuide, itemsGuide } from './data/pba-guides.js';
import {
  filterMoves,
  filterItems,
  itemImage,
  displayItemName,
  portugueseGuideText,
  normalizeGuideText,
} from './guideCatalogue.js';
import { generationOneSources } from './generationOne.js';
import { formatSourceDate } from './locations.js';
import { learnersOf, levelLabel, referenceGame } from './learnsets.js';
import { pokemonById } from './pokedex.js';
import gameCatalogues from './data/pba-game-catalogues.json' with { type: 'json' };
import pueShops from './data/pue-shops.json' with { type: 'json' };
import release from './data/pue-release.json' with { type: 'json' };
import guideReference from './data/pue-guide-reference.json' with { type: 'json' };
import { pueMoveCost } from './pueBattle.js';
import pueMoveDescriptionsPt from './data/pue-move-descriptions-ptbr.json' with { type: 'json' };
import gameMoveDescriptionsPt1 from './data/pba-game-move-descriptions-ptbr-1.json' with { type: 'json' };
import gameMoveDescriptionsPt2 from './data/pba-game-move-descriptions-ptbr-2.json' with { type: 'json' };
import gameMoveDescriptionsPt3 from './data/pba-game-move-descriptions-ptbr-3.json' with { type: 'json' };
import gameMoveDescriptionsPt4 from './data/pba-game-move-descriptions-ptbr-4.json' with { type: 'json' };
import gameItemDescriptionsPt from './data/pba-game-item-descriptions-ptbr.json' with { type: 'json' };
import PokemonSprite from './components/PokemonSprite.jsx';
import './catalogues.css';

const categories = { Físico: Crosshair, Especial: Sparkles, Status: Shield };
const gameMoveNames = new Map(movesGuide.entries.map((move) => [normalizeGuideText(move.name), move.portugueseName]));
const gameItemNames = new Map(itemsGuide.entries.map((item) => [normalizeGuideText(item.name), item.portugueseName]));
const moveByGameId = new Map(gameCatalogues.moves.map((move) => [move.id, move]));
const townNames = {
  cerulean: 'Cerulean', celadon: 'Celadon', cinnabar: 'Cinnabar', fuchsia: 'Fuchsia',
  galeford: 'New Bark Town', indigo: 'Planalto Índigo', lavender: 'Lavender',
  pewter: 'Pewter', saffron: 'Saffron', vermilion: 'Vermilion', viridian: 'Viridian',
};
const shopDepartments = {
  items: 'itens', tms: 'TMs', gifts: 'presentes', x_items: 'itens de batalha',
  vitamins: 'vitaminas', balls: 'Poké Bolas', mart: 'Poké Mart', battle: 'batalha',
  stones: 'pedras', berries: 'frutas', ingredients: 'ingredientes',
  trinkets: 'acessórios', cafe: 'café', leste_feira: 'feira leste', oeste_banca: 'banca oeste',
};
const namedShops = {
  floresta_pousada: 'Pousada da floresta', rota4_parada: 'Parada da Rota 4',
  rota5_laticinio: 'Laticínio da Rota 5', pue_caixeiro_1: 'Caixeiro itinerante 1',
  pue_caixeiro_2: 'Caixeiro itinerante 2', bike_shop: 'Loja de bicicletas',
};
function shopLabel(id) {
  if (namedShops[id]) return namedShops[id];
  const [town, ...parts] = id.split('_');
  const floor = parts[0]?.match(/^(\d+)f$/)?.[1];
  const area = shopDepartments[parts.slice(floor ? 1 : 0).join('_')];
  return [townNames[town] ?? town, floor && floor + 'º andar', area].filter(Boolean).join(' · ');
}
const manualMoveDescriptionsPt = {
  ...gameMoveDescriptionsPt1,
  ...gameMoveDescriptionsPt2,
  ...gameMoveDescriptionsPt3,
  ...gameMoveDescriptionsPt4,
};
const guideMoveDescriptionsPt = new Map(movesGuide.entries
  .filter((move) => move.description)
  .map((move) => [normalizeGuideText(move.name), move.description]));
const guideItemDescriptionsPt = new Map(itemsGuide.entries
  .filter((item) => item.description)
  .map((item) => [normalizeGuideText(item.name), item.description]));
const gameMoveDescriptionPt = (move) => pueMoveDescriptionsPt[move.id] || manualMoveDescriptionsPt[move.id]
  || guideMoveDescriptionsPt.get(normalizeGuideText(move.name)) || '';
const gameItemDescriptionPt = (item, taught) => {
  if (item.guideDescriptionPt) return item.guideDescriptionPt;
  if (item.effect?.teach) {
    const moveName = taught
      ? gameMoveNames.get(normalizeGuideText(taught.name)) || taught.name
      : item.effect.teach;
    return `Uma Máquina Técnica que ensina o golpe ${moveName} a um Pokémon.`;
  }
  return gameItemDescriptionsPt[item.id]
    || guideItemDescriptionsPt.get(normalizeGuideText(item.name)) || '';
};
const typeForBadge = (type) => type && type !== 'none' ? type[0].toUpperCase() + type.slice(1) : null;
const gameMoves = gameCatalogues.moves.map((move) => ({
  ...move,
  type: typeForBadge(move.type),
  description: move.desc,
  descriptionPt: gameMoveDescriptionPt(move),
  portugueseName: gameMoveNames.get(normalizeGuideText(move.name)) || '',
  category: { physical: 'Físico', special: 'Especial', status: 'Status' }[move.category] || 'Status',
  accuracy: move.accuracy ?? -1,
  ...pueMoveCost(move),
  tm: guideReference.machines[move.id] ?? null,
  gameSource: true,
}));
const gameItems = gameCatalogues.items.map((item) => {
  const taught = item.effect?.teach ? moveByGameId.get(item.effect.teach) : null;
  return {
    ...item,
    portugueseName: item.guideNamePt || gameItemNames.get(normalizeGuideText(item.name)) || '',
    obtain: item.guideObtain?.join(' · '),
    description: item.description || '',
    descriptionPt: gameItemDescriptionPt(item, taught),
    move: taught ? {
      id: taught.id,
      name: taught.name,
      portugueseName: gameMoveNames.get(normalizeGuideText(taught.name)) || '',
    } : null,
    effectText: gameEffectText(item),
    gameSource: true,
  };
});
const moveKindNames = {
  dash: 'Investida', arc: 'Arco', multi_arc: 'Arco múltiplo', projectile: 'Projétil',
  homing: 'Perseguidor', stream: 'Jato', beam: 'Raio', aoe_self: 'Área ao redor do usuário',
  aoe_target: 'Área no alvo', zone: 'Zona', self_buff: 'Efeito no usuário',
  debuff_aoe: 'Redução em área', clones: 'Cópias',
};
function gameEffectText(item) {
  if (item.category === 'balls') {
    if (item.guaranteed) return 'Captura garantida, conforme o registro do jogo.';
    const bits = ['Multiplicador base: ×' + (item.catch_mult ?? 1)];
    if (item.net_mult) bits.push('Multiplicador adicional contra Água/Inseto: ×' + item.net_mult);
    if (item.nest) bits.push('Efeito especial para Pokémon selvagens de nível baixo.');
    return bits.join(' · ');
  }
  const effect = item.effect || {};
  const labels = { teach: 'Ensina', hp: 'Restaura HP', cure: 'Cura', level: 'Níveis', pp: 'Restaura PP',
    pp_up: 'Aumenta PP', repel: 'Passos de repelente', evolve: 'Evolução', stat: 'Atributo',
    stages: 'Estágios', ev: 'EVs', escape: 'Fuga', flee: 'Fuga', field: 'Uso de campo',
    revive: 'Reviver', restore: 'Restauração', guard: 'Proteção', reusable: 'Reutilizável' };
  const entries = Object.entries(effect).map(([key, value]) => {
    if (key === 'teach') {
      const move = moveByGameId.get(value);
      value = move ? gameMoveNames.get(normalizeGuideText(move.name)) || move.name : value;
    }
    if (key === 'cure') value = ({
      all: 'todos os estados', burn: 'queimadura', confusion: 'confusão',
      freeze: 'congelamento', paralysis: 'paralisia', poison: 'envenenamento', sleep: 'sono',
    })[value] || value;
    if (value && typeof value === 'object') value = JSON.stringify(value);
    return (labels[key] || key) + ': ' + String(value);
  });
  return entries.join(' · ') || 'Nenhum efeito estruturado registrado.';
}
function GameSourceNote({ items = false }) {
  return <footer className="catalogue-source"><Info size={15} /><div>
    <p>Dados extraídos de <code>{items ? 'data/items.json' : 'data/moves.json'}</code> de Pokémon Ultimate Evolved.</p>
    <small>{items ? 'O registro contém categoria, preço e efeito, mas não informa em quais lojas ou mapas cada item é obtido. Preço zero não confirma gratuidade.'
      : 'Os valores descrevem o sistema de combate do jogo; usos, poder e precisão não são balanceamento oficial de outros títulos.'}</small>
    <small>As descrições foram adaptadas para PT-BR sem alterar as mecânicas do jogo. Nomes próprios e termos sem equivalente natural permanecem em inglês.</small>
    <small>Se uma nova descrição ainda não tiver tradução cadastrada, o texto original será mantido.</small>
    {items && <small>As imagens disponíveis usam sprites do projeto PokeAPI/sprites; itens sem arte confirmada exibem um ícone genérico.</small>}
  </div></footer>;
}
function MoveLearners({ move, onPokemon }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const learners = useMemo(() => (open ? learnersOf(move.name) : []), [open, move.name]);
  const search = normalizeSearch(query);
  const filtered = learners.filter(({ id }) => matchesPokemon(pokemonById[id], search));
  return (
    <details className="move-learners" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>Quem aprende · Pokédex nacional</summary>
      {open &&
        (learners.length ? (
          <>
            <p>Por nível ou máquina no jogo indicado. A numeração das máquinas varia por jogo.</p>
            <label className="search-box">
              <Search size={14} />
              <input
                type="search"
                aria-label={`Buscar Pokémon que aprende ${move.name}`}
                placeholder="Nome ou número..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            {!filtered.length && <p>Nenhum Pokémon encontrado.</p>}
            <ul>
              {filtered.map(({ id, level, machine }) => {
                const { name } = pokemonById[id];
                const source = [
                  level != null && levelLabel(level),
                  machine,
                  referenceGame(id) || 'FR/LG',
                ]
                  .filter(Boolean)
                  .join(' · ');
                return (
                  <li key={id}>
                    <button onClick={() => onPokemon?.(id)} title={`${name} · ${source}`}>
                      <PokemonSprite id={id} loading="lazy" />
                      <span>{name}</span>
                      <small>{source}</small>
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        ) : (
          <p>Sem registro de aprendizado por nível ou máquina nos jogos de referência.</p>
        ))}
    </details>
  );
}
const categoryShort = (name) =>
  ({
    'Frutas (Bagas)': 'Bagas',
    'MTs (Máquinas Técnicas)': 'Máquinas Técnicas',
    'Itens de Batalha': 'Batalha',
    medicine: 'Remédios',
    berries: 'Bagas',
    battle: 'Batalha',
    tm: 'MTs',
    key: 'Itens-chave',
    balls: 'Poké Bolas',
    valuable: 'Valiosos',
    ingredients: 'Ingredientes',
  })[name] || name;
function Heading({ items = false }) {
  const Icon = items ? Backpack : Swords;
  const count = items ? gameItems.length : gameMoves.length;
  return <div className="page-title"><div><div className="eyebrow">{items ? 'TUDO PRONTO PARA A AVENTURA' : 'CONHEÇA CADA MOVIMENTO'}</div>
    <h1>{items ? 'Sua mochila, bem preparada.' : 'O próximo golpe faz a diferença.'}</h1>
    <p>{items ? 'Itens, preços e efeitos cadastrados em Pokémon Ultimate Evolved.' : 'Golpes classificados por tipo elemental e categoria em Pokémon Ultimate Evolved.'}</p></div>
    <span className="reference-chip"><Icon size={14} /> {count} {items ? 'itens' : 'golpes'} · Pokémon Ultimate Evolved</span></div>;
}
function SearchField({ query, onChange, items = false }) {
  return (
    <label className="search-box">
      <Search size={17} />
      <input
        aria-label={items ? 'Buscar itens' : 'Buscar golpes'}
        value={query}
        onChange={(e) => onChange(e.target.value)}
        placeholder={
          items
            ? 'Nome em inglês, português ou efeito...'
            : 'Nome em inglês, português, efeito ou TM...'
        }
      />
      {query && (
        <button aria-label="Limpar busca" onClick={() => onChange('')}>
          <X size={14} />
        </button>
      )}
    </label>
  );
}
const initialMoveFilters = { query: '', type: 'all', category: 'all', tmOnly: false, sort: 'name' };
function Empty({ onClear }) {
  return <div className="empty-state catalogue-empty"><Search size={25} /><h3>Nenhum resultado encontrado.</h3>
    <p>Tente outro nome, efeito ou combinação de filtros.</p>
    <button className="secondary-button" onClick={onClear}>Limpar filtros</button></div>;
}
function LoadMore({ items = false, count, total, onClick }) {
  return <div className="catalogue-more"><p>Mostrando {Math.min(count, total)} de {total} {items ? 'itens' : 'golpes'}</p>
    {count < total && <button className="secondary-button" onClick={onClick}><Plus size={15} />Mostrar mais {items ? 'itens' : 'golpes'}</button>}</div>;
}
export function MovesPage() {
  const [filters, setFilters] = useState(initialMoveFilters);
  const [limit, setLimit] = useState(24);
  const update = (key, value) => { setFilters((old) => ({ ...old, [key]: value })); setLimit(24); };
  const reset = () => { setFilters(initialMoveFilters); setLimit(24); };
  const groups = [...new Set(gameMoves.map((move) => move.type))].sort((a, b) =>
    (typeNames[a] || 'Não informado').localeCompare(typeNames[b] || 'Não informado', 'pt-BR')
  ).map((type) => ({ type, name: typeNames[type] || 'Não informado', count: gameMoves.filter((m) => m.type === type).length }));
  const results = filterMoves(gameMoves, filters);
  const visible = results.slice(0, limit);
  const visibleGroups = groups.map((g) => ({ ...g, entries: visible.filter((m) => m.type === g.type) })).filter((g) => g.entries.length);
  return <section className="catalogue-page moves-page"><Heading />
    <div className="catalogue-intro"><span className="catalogue-intro-icon"><Swords size={23} /></span>
      <div><strong>Golpes registrados em Pokémon Ultimate Evolved.</strong><p>Filtre por tipo elemental — Fogo, Água, Grama e os demais — ou pela categoria do ataque.</p></div>
      <span className="catalogue-intro-total"><strong>{groups.length}</strong><small>tipos elementais</small></span></div>
    <div className="catalogue-filters"><SearchField query={filters.query} onChange={(v) => update('query', v)} />
      <select aria-label="Tipo elemental do golpe" value={filters.type} onChange={(e) => update('type', e.target.value)}>
        <option value="all">Todos os tipos</option>{groups.map((g) => <option key={g.type} value={g.type}>{g.name} ({g.count})</option>)}</select>
      <select aria-label="Ordenar golpes" value={filters.sort} onChange={(e) => update('sort', e.target.value)}><option value="name">Nome: A–Z</option><option value="power">Maior poder</option></select></div>
    <div className="catalogue-secondary-filters"><div className="catalogue-category-tabs" aria-label="Filtrar tipo elemental">
      <button className={filters.type === 'all' ? 'active' : ''} aria-pressed={filters.type === 'all'} onClick={() => update('type', 'all')}>Todos os tipos</button>
      {groups.map((g) => <button key={g.type} className={filters.type === g.type ? 'active' : ''} aria-pressed={filters.type === g.type}
        style={{ '--catalogue-accent': typeColors[g.type] || 'var(--green)' }} onClick={() => update('type', g.type)}><TypeBadge type={g.type} /> {g.name} <small>{g.count}</small></button>)}</div></div>
    <div className="catalogue-secondary-filters"><div className="catalogue-category-tabs" aria-label="Categoria do golpe">
      {['all', 'Físico', 'Especial', 'Status'].map((cat) => { const Icon = categories[cat] || Swords; return <button key={cat} aria-pressed={filters.category === cat}
        className={filters.category === cat ? 'active' : ''} onClick={() => update('category', cat)}><Icon size={13} />{cat === 'all' ? 'Todas as categorias' : cat}</button>; })}</div></div>
    <div className="catalogue-results"><span role="status">{results.length} {results.length === 1 ? 'golpe encontrado' : 'golpes encontrados'}</span><button className="text-button" onClick={reset}>Limpar filtros <X size={12} /></button></div>
    {visibleGroups.length ? <>{visibleGroups.map((g) => <section className="move-type-group" key={g.type}>
      <h3><TypeBadge type={g.type} /> {g.name} <span>{results.filter((m) => m.type === g.type).length} golpes</span></h3>
      <div className="reference-grid moves-grid">{g.entries.map((move) => { const CategoryIcon = categories[move.category] || Swords; return <article className="move-card reference-card" key={move.id} style={{ '--move-color': typeColors[move.type] || '#8b9490' }}>
        <div className="move-card-type"><span className="move-category"><CategoryIcon size={12} />{move.category}</span><TypeBadge type={move.type} /></div>
        <h2>{move.name}</h2><span className="reference-portuguese-name">{portugueseGuideText(move.portugueseName) || 'Tradução não cadastrada'}</span>
        <p className="reference-description">{portugueseGuideText(move.descriptionPt || move.description) || 'Descrição não informada no arquivo.'}</p>
        <div className="move-game-mechanics"><span>Execução: {moveKindNames[move.kind] || 'não informada'}</span>{move.tm && <span>{move.tm}</span>}{move.range != null && <span>Alcance: {move.range} m</span>}{move.windup != null && <span>Preparação: {move.windup} s</span>}{Number.isFinite(move.cooldown) && <span>Recarga cadastrada: {move.cooldown.toLocaleString('pt-BR')} s</span>}</div>
        <dl className="move-attributes"><div><dt>Poder</dt><dd>{move.power === 0 ? '—' : move.power}</dd></div><div><dt>Precisão</dt><dd>{move.accuracy === -1 ? '—' : `${move.accuracy}%`}</dd></div><div><dt>PP base</dt><dd>{move.pp.toLocaleString('pt-BR')}</dd></div><div><dt>Fôlego</dt><dd>{move.stamina}</dd></div></dl>
      </article>;})}</div></section>)}<LoadMore count={limit} total={results.length} onClick={() => setLimit((n) => n + 24)} /></> : <Empty onClear={reset} />}
    <p className="fine-print">Descrições e TMs atualizados com o Guia do Jogador · PUE {release.guideVersion}.</p>
    <GameSourceNote /></section>;
}
const initialItemFilters = { query: '', category: 'all', sort: 'name' };
export function ItemsPage() {
  const [filters, setFilters] = useState(initialItemFilters);
  const [limit, setLimit] = useState(24);
  const update = (key, value) => { setFilters((old) => ({ ...old, [key]: value })); setLimit(24); };
  const reset = () => { setFilters(initialItemFilters); setLimit(24); };
  const groups = [...new Set(gameItems.map((item) => item.category))].sort().map((name) => ({ name, count: gameItems.filter((item) => item.category === name).length }));
  const results = filterItems(gameItems, filters);
  return <section className="catalogue-page items-page"><Heading items />
    <div className="catalogue-intro"><span className="catalogue-intro-icon"><Backpack size={23} /></span>
      <div><strong>Itens cadastrados em Pokémon Ultimate Evolved.</strong><p>Pesquise por nome, categoria, efeito ou preço; sprites da comunidade quando disponíveis.</p></div>
      <span className="catalogue-intro-total"><strong>{groups.length}</strong><small>categorias</small></span></div>
    <div className="catalogue-filters"><SearchField items query={filters.query} onChange={(v) => update('query', v)} />
      <select aria-label="Categoria do item" value={filters.category} onChange={(e) => update('category', e.target.value)}><option value="all">Todas as categorias</option>{groups.map((g) => <option key={g.name} value={g.name}>{categoryShort(g.name)} ({g.count})</option>)}</select>
      <select aria-label="Ordenar itens" value={filters.sort} onChange={(e) => update('sort', e.target.value)}><option value="name">Nome: A–Z</option><option value="price-asc">Menor preço</option><option value="price-desc">Maior preço</option></select></div>
    <div className="catalogue-category-tabs" role="group" aria-label="Categorias de itens">
      <button type="button" className={filters.category === 'all' ? 'active' : ''} aria-pressed={filters.category === 'all'} onClick={() => update('category', 'all')}>Todas</button>
      {groups.map(({ name, count }) => <button type="button" key={name} className={filters.category === name ? 'active' : ''} aria-pressed={filters.category === name} onClick={() => update('category', name)}>{categoryShort(name)} · {count}</button>)}
    </div>
    <div className="catalogue-results"><span role="status">{results.length} {results.length === 1 ? 'item encontrado'  : 'itens encontrados'}</span><button className="text-button" onClick={reset}>Limpar filtros <X size={12} /></button></div>
    {results.length ? <><div className="reference-grid items-grid">{results.slice(0, limit).map((item) => <ItemCard item={item} key={item.id} gameSource />)}</div><LoadMore items count={limit} total={results.length} onClick={() => setLimit((n) => n + 24)} /></> : <Empty onClear={reset} />}
    <GameSourceNote items /></section>;
}

function ItemCard({ item, gameSource = false }) {
  const moves = gameSource ? gameMoves : movesGuide.entries;
  const image = itemImage(item, moves);
  const [failed, setFailed] = useState(false);
  const move = item.move && moves.find((entry) =>
    gameSource ? entry.id === item.move.id : entry.name === item.move.name
  );
  const Icon = item.move ? Disc3 : Package;
  return (
    <article className="item-card reference-card">
      <div className="item-card-top">
        <span className="item-category-chip">{categoryShort(item.category)}</span>
        <span className={`item-art ${image?.kind === 'sprite' ? 'pixel-art' : ''}`}>
          {image && !failed ? (
            <img src={image.url || `${BASE}items/${image.file}`} alt={displayItemName(item)} loading="lazy"
              onError={() => setFailed(true)} />
          ) : (
            <span className="item-art-missing">
              <Icon size={30} /><small>Sem imagem<br />confirmada</small>
            </span>
          )}
        </span>
      </div>
      <h2>{displayItemName(item)}</h2>
      <span className="reference-portuguese-name">
        {portugueseGuideText(item.portugueseName) || (gameSource ? 'Tradução não cadastrada' : '')}
      </span>
      {item.move ? (
        <>
          <div className="item-taught-move">
            <span>Golpe ensinado</span>
            <strong>{move?.portugueseName || item.move.name}</strong>
            {move && <TypeBadge type={move.type} />}
          </div>
          {item.descriptionPt && <p className="reference-description">{portugueseGuideText(item.descriptionPt)}</p>}
        </>
      ) : (
        <p className="reference-description">
          {portugueseGuideText(item.descriptionPt || item.description) || 'Descrição não informada no guia.'}
        </p>
      )}
      <div className="item-price">
        <span>{gameSource ? 'Preço no arquivo' : 'Preço informado'}</span>
        <strong><span aria-hidden="true">₽</span> {new Intl.NumberFormat('pt-BR').format(item.price)}</strong>
      </div>
      <section className="item-obtain item-obtain-visible">
        <h3><ShoppingBag size={13} />{gameSource ? 'Efeito e como obter' : 'Como obter'}</h3>
        <p>{gameSource
          ? gameEffectText(item)
          : portugueseGuideText(item.obtain) || 'Obtenção não informada no guia.'}</p>
        {gameSource && item.guideObtain?.length > 0 && (
          <>
            <ul>{item.guideObtain.map((place) => <li key={place}>{place}</li>)}</ul>
            <p className="fine-print">Guia do Jogador · PUE {release.guideVersion}</p>
          </>
        )}
        {gameSource && !item.guideObtain?.length && pueShops[item.id]?.length > 0 && (
          <ul>{pueShops[item.id].map((place) => <li key={place}>{shopLabel(place)}</li>)}</ul>
        )}
      </section>
    </article>
  );
}
