// Enriquece os pinos de item dos mapas com `item` (id do item no catálogo,
// chave da arte em src/data/pueItemArt*.js) e `hidden`, e gera o módulo leve
// de arte dos pickups, src/data/pueItemArtPickups.js.
//
// Por que enriquecimento, e não só rodar os builders build-*-inner-maps.mjs?
// Os builders estão fixados nas versões em que foram escritos (cave/dungeon/
// safari gravam "PUE 1.0.9"; city/route não emitem o campo `chance` das
// tabelas). Os JSONs publicados foram curados depois disso (versão 1.0.11,
// `chance` auditado), então uma regeneração completa apagaria essa curadoria.
// Este script aplica SOMENTE o acréscimo item/hidden sobre os datasets
// publicados, com as mesmas fontes e a mesma lógica dos builders:
//
// - city/route/safari/woods: junção pelo uid em data/maps/*.json da extração
//   (PUE_DATA_DIR), igual ao itemPin/itemPins desses builders;
// - cave/dungeon: a chave do item vem do próprio id do pino (gerado pelos
//   builders a partir da chave do script de evento / ITEM_*), convertida para
//   snake_case com a mesma regra do itemIdOf dos builders; as chaves válidas
//   são as dos ITEM_NAMES dos dois builders. Em dungeon, `hidden` vem do
//   detalhe publicado ("Item escondido."), como no itemPin(..., true);
// - atlas (src/data/atlas-projected-pins.json, sem gerador em scripts/):
//   junção uid -> data/maps/*.json; o que não casa por uid é procurado pelo
//   id nos pinos internos já enriquecidos; o que não casa em nenhuma fonte é
//   listado ao final e fica sem item/hidden (nada é inventado).
//
// Uso: PUE_DATA_DIR=/caminho/para/JogoExtraido/data node scripts/build-item-pickup-data.mjs
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dataDir = process.env.PUE_DATA_DIR;
if (!dataDir) {
  console.error('Defina PUE_DATA_DIR para a pasta data/ do jogo extraído.');
  process.exit(1);
}

// ---------- fontes ----------
const itemByUid = new Map();
for (const file of readdirSync(join(dataDir, 'maps'))) {
  if (!file.endsWith('.json')) continue;
  const mapData = JSON.parse(readFileSync(join(dataDir, 'maps', file), 'utf8'));
  for (const entry of mapData.items ?? []) itemByUid.set(entry.uid, entry);
}

const itemIdOf = (key) =>
  key.includes('_')
    ? key.toLowerCase()
    : key
        .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
        .replace(/([A-Z]+)([A-Z][a-z])/g, '$1_$2')
        .toLowerCase();

// Chaves válidas de cave/dungeon: as dos ITEM_NAMES dos builders, indexadas
// pela forma minúscula que aparece no id do pino.
const keyByLower = new Map();
for (const builder of ['build-cave-inner-maps.mjs', 'build-dungeon-inner-maps.mjs']) {
  const source = readFileSync(new URL(builder, import.meta.url), 'utf8');
  const block = source.match(/const ITEM_NAMES = \{([\s\S]*?)\};/)[1];
  for (const match of block.matchAll(/^\s*([A-Za-z0-9_]+):/gm)) {
    keyByLower.set(match[1].toLowerCase(), itemIdOf(match[1]));
  }
}
const DUNGEON_SPECIAL = { 'silph-scope': 'silph_scope', 'lift-key': 'lift_key' };

// Insere item/hidden logo após `category`, na mesma ordem que os builders
// emitem, sem tocar nos demais campos.
const withItem = (pin, item, hidden) => {
  const out = {};
  for (const [key, value] of Object.entries(pin)) {
    if (key === 'item' || key === 'hidden') continue;
    out[key] = value;
    if (key === 'category') {
      out.item = item;
      out.hidden = hidden;
    }
  }
  return out;
};

// walkPins não substitui objetos; para reescrever pinos preservando a ordem
// das chaves, percorremos de novo trocando as referências nos pais.
const mapPins = (node, fn) => {
  if (Array.isArray(node)) return node.map((value) => mapPins(value, fn));
  if (node && typeof node === 'object') {
    if (node.category === 'item' && node.id) return fn(node);
    const out = {};
    for (const [key, value] of Object.entries(node)) out[key] = mapPins(value, fn);
    return out;
  }
  return node;
};

const readData = (rel) =>
  JSON.parse(readFileSync(new URL(`../src/data/${rel}`, import.meta.url), 'utf8'));
// Formatação de cada arquivo como está publicado (safari saiu com indent 2
// na curadoria posterior; os demais seguem o JSON.stringify dos builders).
const writeData = (rel, dataset, indent) => {
  const text =
    indent === 0 ? `${JSON.stringify(dataset)}\n` : `${JSON.stringify(dataset, null, indent)}\n`;
  writeFileSync(new URL(`../src/data/${rel}`, import.meta.url), text);
};

const stats = { inner: 0, atlas: 0, atlasHidden: 0, innerHidden: 0 };
const distinctItems = new Set();
const innerById = new Map();

// ---------- mapas internos: junção por uid ----------
for (const file of ['city-inner-maps.json', 'route-inner-maps.json', 'safari-inner-maps.json', 'woods-inner-maps.json']) {
  const dataset = readData(file);
  const out = mapPins(dataset, (pin) => {
    const source = itemByUid.get(pin.id);
    if (!source) throw new Error(`${file}: pino de item sem uid nos dados do jogo: ${pin.id}`);
    stats.inner += 1;
    if (source.hidden) stats.innerHidden += 1;
    distinctItems.add(source.item);
    const enriched = withItem(pin, source.item, Boolean(source.hidden));
    innerById.set(pin.id, enriched);
    return enriched;
  });
  writeData(file, out, file === 'city-inner-maps.json' ? 0 : file === 'safari-inner-maps.json' ? 2 : 1);
}

// ---------- mapas internos: cave/dungeon pela chave do id ----------
for (const file of ['cave-inner-maps.json', 'dungeon-inner-maps-a.json', 'dungeon-inner-maps-b.json']) {
  const dataset = readData(file);
  const out = mapPins(dataset, (pin) => {
    let item;
    let hidden;
    if (DUNGEON_SPECIAL[pin.id]) {
      item = DUNGEON_SPECIAL[pin.id];
      hidden = false;
    } else {
      const hiddenMatch = pin.id.match(/-hidden-(.+)-\d+-\d+$/);
      const itemMatch = pin.id.match(/-item-(.+)-\d+-\d+$/);
      const segment = hiddenMatch?.[1] ?? itemMatch?.[1];
      if (!segment || !keyByLower.has(segment)) {
        throw new Error(`${file}: chave de item desconhecida no pino ${pin.id}`);
      }
      item = keyByLower.get(segment);
      hidden =
        file === 'cave-inner-maps.json'
          ? Boolean(hiddenMatch)
          : (pin.detail ?? '').startsWith('Item escondido');
    }
    stats.inner += 1;
    if (hidden) stats.innerHidden += 1;
    distinctItems.add(item);
    const enriched = withItem(pin, item, hidden);
    innerById.set(pin.id, enriched);
    return enriched;
  });
  writeData(file, out, 1);
}

// ---------- atlas: uid, depois id nos mapas internos ----------
const atlas = readData('atlas-projected-pins.json');
const unmatched = [];
for (const [map, pins] of Object.entries(atlas)) {
  atlas[map] = pins.map((pin) => {
    if (pin.category !== 'item') return pin;
    const byUid = itemByUid.get(pin.id);
    if (byUid) {
      stats.atlas += 1;
      if (byUid.hidden) stats.atlasHidden += 1;
      distinctItems.add(byUid.item);
      return withItem(pin, byUid.item, Boolean(byUid.hidden));
    }
    const byInner = innerById.get(pin.id);
    if (byInner) {
      stats.atlas += 1;
      if (byInner.hidden) stats.atlasHidden += 1;
      distinctItems.add(byInner.item);
      return withItem(pin, byInner.item, byInner.hidden);
    }
    unmatched.push(`${map}:${pin.id}`);
    return pin;
  });
}
writeData('atlas-projected-pins.json', atlas, 0);

// ---------- módulo leve de arte dos pickups ----------
const artSources = {};
for (const [module, exported] of [
  ['pueItemArt.js', 'PUE_ITEM_ART'],
  ['pueItemArtCatalogue.js', 'PUE_ITEM_ART_CATALOGUE'],
]) {
  const imported = await import(new URL(`../src/data/${module}`, import.meta.url));
  Object.assign(artSources, imported[exported]);
}
const missingArt = [...distinctItems].filter((item) => !artSources[item]);
if (missingArt.length) {
  throw new Error(`itens de pickup sem arte em pueItemArt*.js: ${missingArt.join(', ')}`);
}
const entries = [...distinctItems]
  .sort()
  .map((item) => `  ${JSON.stringify(item)}: ${JSON.stringify(artSources[item])},`)
  .join('\n');
const moduleText = `// Arte dos itens que aparecem como pickup nos mapas (mapas internos e
// atlas projetado): subconjunto leve de pueItemArt.js + pueItemArtCatalogue.js,
// gerado por scripts/build-item-pickup-data.mjs. NÃO importar o catálogo
// pesado (pueItemArtCatalogue.js, ~744 KB) nos mapas; a chave é o id do item,
// o mesmo valor do campo \`item\` dos pinos de item.
export const PUE_ITEM_ART_PICKUPS = {
${entries}
};
`;
writeFileSync(new URL('../src/data/pueItemArtPickups.js', import.meta.url), moduleText);

console.log(
  `internos: ${stats.inner} pinos de item (${stats.innerHidden} escondidos) · atlas: ${stats.atlas} pinos (${stats.atlasHidden} escondidos) · itens distintos: ${distinctItems.size}`,
);
if (unmatched.length) {
  console.log(`atlas sem casamento em nenhuma fonte (${unmatched.length}):`);
  for (const id of unmatched) console.log(`  ${id}`);
}
