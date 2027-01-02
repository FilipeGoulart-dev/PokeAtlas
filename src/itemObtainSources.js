import shopData from './data/pue-shops.json' with { type: 'json' };

const towns = {
  cerulean: 'Cerulean', celadon: 'Celadon', cinnabar: 'Cinnabar', fuchsia: 'Fuchsia',
  galeford: 'New Bark Town', indigo: 'Planalto Índigo', lavender: 'Lavender',
  pewter: 'Pewter', saffron: 'Saffron', vermilion: 'Vermilion', viridian: 'Viridian',
};
const departments = {
  items: ['itens', 'items'], tms: ['TMs', 'TMs'], gifts: ['presentes', 'gifts'],
  x_items: ['itens de batalha', 'battle items'], vitamins: ['vitaminas', 'vitamins'],
  balls: ['Poké Bolas', 'Poké Balls'], mart: ['Poké Mart', 'Poké Mart'],
  battle: ['batalha', 'battle'], stones: ['pedras', 'stones'], berries: ['frutas', 'berries'],
  ingredients: ['ingredientes', 'ingredients'], trinkets: ['acessórios', 'accessories'],
  cafe: ['café', 'café'], leste_feira: ['feira leste', 'east market'],
  oeste_banca: ['banca oeste', 'west stall'],
};
const named = {
  floresta_pousada: ['Pousada da floresta', 'Forest Inn'],
  rota4_parada: ['Parada da Rota 4', 'Route 4 Stop'],
  rota5_laticinio: ['Laticínio da Rota 5', 'Route 5 Dairy'],
  pue_caixeiro_1: ['Caixeiro itinerante 1', 'Traveling merchant 1'],
  pue_caixeiro_2: ['Caixeiro itinerante 2', 'Traveling merchant 2'],
  bike_shop: ['Loja de bicicletas', 'Bike Shop'],
};
const biomes = {
  agua: ['águas', 'waters'], caverna: ['cavernas', 'caves'],
  floresta: ['floresta', 'forest'], campo: ['campo', 'field'],
  cidade: ['cidade', 'city'], fim: ['fim da jornada', 'late game'],
};
function shopLabel(id, en = false) {
  if (named[id]) return named[id][Number(en)];
  const merchant = id.match(/^pue_caixeiro_(agua|caverna|floresta|campo|cidade|fim)_(\d)$/);
  if (merchant)
    return `${en ? 'Traveling merchant' : 'Caixeiro itinerante'} ${merchant[2]} (${biomes[merchant[1]][Number(en)]})`;
  const [town, ...parts] = id.split('_');
  const floor = parts[0]?.match(/^(\d+)f$/)?.[1];
  const area = departments[parts.slice(floor ? 1 : 0).join('_')]?.[Number(en)];
  const townName = en && town === 'indigo' ? 'Indigo Plateau' : towns[town] ?? town;
  // Keep every shop identifier distinct; unknown suffixes must not silently collapse.
  const fallback = parts.slice(floor ? 1 : 0).join(' ');
  const ordinal = floor === '2' ? '2nd' : floor === '3' ? '3rd' : floor + 'th';
  const basicMart = !parts.length && Object.hasOwn(towns, town) ? 'Poké Mart' : null;
  return [townName, floor && (en ? ordinal + ' floor' : floor + 'º andar'), area || fallback || basicMart]
    .filter(Boolean).join(' · ');
}
const purchase = (id, en = false) => (en ? 'Buy: ' : 'Compra: ') + shopLabel(id, en);
export const SHOP_SOURCE_TRANSLATIONS = Object.fromEntries(
  [...new Set(Object.values(shopData).flat())].map((id) => [purchase(id), purchase(id, true)]),
);
/** Current shop stock is authoritative for purchases; retain independent guide sources. */
export function itemObtainSources(item, shops = shopData) {
  const purchases = [...new Set(shops[item.id] ?? [])].map((id) => purchase(id));
  const other = (item.guideObtain ?? []).filter((text) => !/^Compra\s*:/i.test(text.trim()));
  return [...new Set([...purchases, ...other])];
}
