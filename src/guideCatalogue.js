import imageManifest from './data/item-images.json' with { type: 'json' };
import { PUE_ITEM_ART } from './data/pueItemArt.js';

export const normalizeGuideText = (value) =>
  String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
const contains = (query, values) =>
  !query ||
  normalizeGuideText(values.filter(Boolean).join(' ')).includes(normalizeGuideText(query));

export function filterMoves(
  moves,
  { query = '', type = 'all', category = 'all', tmOnly = false, sort = 'name' } = {},
) {
  return moves
    .filter(
      (move) =>
        (type === 'all' || (type === 'unknown' ? move.type === null : move.type === type)) &&
        (category === 'all' || move.category === category) &&
        (!tmOnly || move.tm) &&
        contains(query, [move.name, move.portugueseName, move.descriptionPt, move.description, move.tm]),
    )
    .sort((a, b) =>
      sort === 'power'
        ? b.power - a.power || a.name.localeCompare(b.name, 'en')
        : sort === 'pp'
          ? b.pp - a.pp || a.name.localeCompare(b.name, 'en')
          : a.name.localeCompare(b.name, 'en'),
    );
}
export function filterItems(items, { query = '', category = 'all', sort = 'name' } = {}) {
  return items
    .filter(
      (item) =>
        (category === 'all' || item.category === category) &&
        contains(query, [
          item.name,
          item.portugueseName,
          item.descriptionPt,
          item.description,
          item.obtain,
          item.move?.name,
          item.move?.portugueseName,
          item.effectText,
        ]),
    )
    .sort((a, b) =>
      sort === 'price-asc'
        ? a.price - b.price || a.name.localeCompare(b.name, 'en')
        : sort === 'price-desc'
          ? b.price - a.price || a.name.localeCompare(b.name, 'en')
          : a.name.localeCompare(b.name, 'en', { numeric: true }),
    );
}
const officialItemSpriteSlugs = new Set(['antidote', 'burn-heal', 'awakening', 'escape-rope', 'ether', 'dragon-scale', 'big-mushroom', 'dome-fossil', 'helix-fossil', 'elixir', 'bluk-berry', 'fire-stone', 'ice-heal', 'full-heal', 'cheri-berry', 'everstone', 'cleanse-tag', 'chesto-berry', 'iron', 'full-restore', 'hyper-potion', 'fresh-water', 'dire-hit', 'hp-up', 'calcium', 'carbos', 'air-balloon', 'honey', 'coin-case', 'bike-voucher', 'bicycle', 'focus-band', 'hard-stone', 'charcoal', 'dragon-fang', 'big-pearl', 'aspear-berry', 'auspicious-armor', 'black-augurite', 'chipped-pot', 'cracked-pot', 'dawn-stone', 'deep-sea-scale', 'deep-sea-tooth', 'dubious-disc', 'dusk-stone', 'electirizer', 'ice-stone', 'great-ball']);
const manifestByNormalizedName = new Map(
  Object.entries(imageManifest.images).map(([name, image]) => [normalizeGuideText(name), image]),
);
export function itemImage(item, moves) {
  if (item.move) {
    const move = moves.find((move) => move.name === item.move.name);
    return move?.type
      ? { file: `tm-${move.type.toLowerCase()}.png`, kind: 'sprite', sourcePath: `sprites/items/tm-${move.type.toLowerCase()}.png` }
      : null;
  }
  // Arte do PokéAtlas (mapa leve de pueItemArt.js: frutas, Pokébolas,
  // ingredientes e cogumelos) tem prioridade sobre os sprites externos:
  // é a arte que vale no catálogo e na Panela Interativa. A chave é o id
  // do catálogo do jogo; os itens do guia usam ids com hífen e não
  // colidem com este mapa.
  if (item.id && Object.hasOwn(PUE_ITEM_ART, item.id)) {
    return { url: PUE_ITEM_ART[item.id], kind: 'artwork' };
  }
  if (Object.hasOwn(imageManifest.images, item.name)) return imageManifest.images[item.name];
  const normalizedName = normalizeGuideText(item.name);
  const manifestImage = manifestByNormalizedName.get(normalizedName);
  if (manifestImage) return manifestImage;
  const slug = normalizedName.replaceAll(' ', '-');
  return officialItemSpriteSlugs.has(slug)
    ? { url: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/${slug}.png`, kind: 'sprite', sourcePath: `sprites/items/${slug}.png` }
    : null;
}
// Como `itemImage`, mas consultando ANTES um mapa de arte adicional —
// o mapa do catálogo (pueItemArtCatalogue.js: TMs, itens-chave, remédios,
// batalha e valiosos), que só a página de itens importa, para o chunk
// compartilhado não carregar os ~200 ícones a mais. A arte do mapa vence
// inclusive o sprite genérico de TM do ramo `item.move` acima: TM com
// arte própria mostra o estojo desenhado para a wiki.
export function itemImageWithArt(item, moves, artMap) {
  if (item.id && artMap && Object.hasOwn(artMap, item.id)) {
    return { url: artMap[item.id], kind: 'artwork' };
  }
  return itemImage(item, moves);
}
export function displayItemName(item) {
  return (
    {
      'Hp Up': 'HP Up',
      'Pp Up': 'PP Up',
      'Oaks Parcel': 'Oak’s Parcel',
      'Ss Ticket': 'S.S. Ticket',
      'Teachy Tv': 'Teachy TV',
      'Poke Ball': 'Poké Ball',
      'Poke Doll': 'Poké Doll',
      'Poke Flute': 'Poké Flute',
      Pokedex: 'Pokédex',
      'TM05 Roar': 'TM05 · Roar',
    }[item.name] || item.name
  );
}
// Translate English shop labels/type words that remain in the supplied Portuguese prose.
// Numbers, item identities, mechanics and original Markdown remain unchanged.
export function portugueseGuideText(value) {
  if (!value) return value;
  return value
    .replace(
      /tipo (Poison|Bug|Ground|GHOST)\b/g,
      (_, type) =>
        `tipo ${{ Poison: 'Veneno', Bug: 'Inseto', Ground: 'Terra', GHOST: 'Fantasma' }[type]}`,
    )
    .replace(/\bGHOST\b/g, 'Fantasma')
    .replace(/\bSkill Swap\b/g, 'Troca de Habilidades')
    .replace(/\bBike Shop\b/gi, 'Loja de Bicicletas')
    .replace(/\b(\d+)F\b/g, '$1º andar')
    .replace(
      /\b(X Items|Items|Vitamins|Ingredients|Berries|Gifts|Stones|Balls|TMs|Mart|Battle)\b/g,
      (word) =>
        ({
          'X Items': 'itens X',
          Items: 'itens',
          Vitamins: 'vitaminas',
          Ingredients: 'ingredientes',
          Berries: 'bagas',
          Gifts: 'presentes',
          Stones: 'pedras',
          Balls: 'Poké Bolas',
          TMs: 'MTs',
          Mart: 'loja',
          Battle: 'batalha',
        })[word],
    );
}
