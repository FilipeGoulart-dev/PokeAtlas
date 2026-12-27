// Gera src/data/pueProfessionsData.js a partir da extração do PUE.
//
// Uso:
//   node scripts/build-pue-professions.mjs <pasta data/ da extração>
//
// A pasta precisa conter pue_profissoes.json (fonte única das profissões) e
// items.json (nomes EN oficiais dos itens do jogo, para os produtos que o
// catálogo do site ainda não cobre). Os nomes PT/EN seguem esta ordem:
//   1. catálogo de itens do próprio site (src/data/pba-game-catalogues.json,
//      campo guideNamePt; lacunas preenchidas pelo guia em
//      src/data/pba_itens_pokemon.md, coluna em negrito);
//   2. para os 19 materiais (novos, fora do catálogo), o guia oficial das
//      profissões (tabela MATERIAL_NAMES abaixo);
//   3. nome EN de items.json da extração; sem fonte PT, o PT cai para o EN
//      e o item é listado no relatório do script (nada é traduzido por conta
//      própria).
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [dataDir] = process.argv.slice(2);
if (!dataDir) {
  process.exitCode = 1;
  throw new Error('Informe a pasta data/ da extração (a que contém pue_profissoes.json).');
}

const read = (path) => JSON.parse(readFileSync(path, 'utf8'));
const src = read(join(dataDir, 'pue_profissoes.json'));
const gameItems = read(join(dataDir, 'items.json'));
const catalogue = read(new URL('../src/data/pba-game-catalogues.json', import.meta.url).pathname);
const guideMd = readFileSync(
  new URL('../src/data/pba_itens_pokemon.md', import.meta.url).pathname,
  'utf8',
);

// Nomes dos 19 materiais pelo guia oficial (PT/EN). O catálogo do site não
// tem nenhum deles (são itens novos das profissões).
const MATERIAL_NAMES = {
  copper_ore: { pt: 'Minério de Cobre', en: 'Copper Ore' },
  iron_ore: { pt: 'Minério de Ferro', en: 'Iron Ore' },
  silver_ore: { pt: 'Minério de Prata', en: 'Silver Ore' },
  gold_ore: { pt: 'Minério de Ouro', en: 'Gold Ore' },
  meteor_shard: { pt: 'Fragmento de Meteoro', en: 'Meteor Shard' },
  gem_dust: { pt: 'Pó de Gema', en: 'Gem Dust' },
  apricorn: { pt: 'Apricorn', en: 'Apricorn' },
  blue_apricorn: { pt: 'Apricorn Azul', en: 'Blue Apricorn' },
  black_apricorn: { pt: 'Apricorn Preto', en: 'Black Apricorn' },
  medicinal_herb: { pt: 'Erva Medicinal', en: 'Medicinal Herb' },
  vigor_root: { pt: 'Raiz de Vigor', en: 'Vigor Root' },
  revival_herb: { pt: 'Erva da Vida', en: 'Revival Herb' },
  moon_flower: { pt: 'Flor da Lua', en: 'Moon Flower' },
  kelp: { pt: 'Alga Marinha', en: 'Kelp' },
  dna_sample: { pt: 'Amostra de DNA', en: 'DNA Sample' },
  rare_dna: { pt: 'DNA Raro', en: 'Rare DNA' },
  alloy_plate: { pt: 'Liga Metálica', en: 'Metal Alloy' },
  herbal_extract: { pt: 'Extrato de Ervas', en: 'Herbal Extract' },
  cut_gem: { pt: 'Gema Lapidada', en: 'Cut Gem' },
};

const catalogueById = new Map(catalogue.items.map((item) => [item.id, item]));
// Guia em Markdown: linhas "| Nome EN | **Nome PT** | ...". A chave é
// normalizada (sem acento, minúsculas) porque o guia grafa "Poke Ball" e o
// catálogo "Poké Ball" para o mesmo item.
const normalizeName = (value) =>
  String(value).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const guidePtByEn = new Map();
for (const line of guideMd.split('\n')) {
  const match = line.match(/^\|\s*([^|]+?)\s*\|\s*\*\*([^*]+)\*\*\s*\|/);
  if (match) guidePtByEn.set(normalizeName(match[1]), match[2].trim());
}
const gameNameById = new Map();
for (const group of ['items', 'balls']) {
  for (const item of gameItems[group] ?? []) gameNameById.set(item.id, item.name);
}

const divergences = new Set();
const ptFallback = new Set();
function resolveName(id) {
  const fromCatalogue = catalogueById.get(id);
  if (fromCatalogue) {
    const pt =
      fromCatalogue.guideNamePt ?? guidePtByEn.get(normalizeName(fromCatalogue.name)) ?? null;
    if (!pt) ptFallback.add(`${id} (catálogo sem nome PT)`);
    return { en: fromCatalogue.name, pt: pt ?? fromCatalogue.name };
  }
  if (MATERIAL_NAMES[id]) {
    const gameEn = gameNameById.get(id);
    if (gameEn && gameEn !== MATERIAL_NAMES[id].en) {
      divergences.add(
        `${id}: guia oficial "${MATERIAL_NAMES[id].en}" × items.json do jogo "${gameEn}" (vale o guia)`,
      );
    }
    return { ...MATERIAL_NAMES[id] };
  }
  const gameEn = gameNameById.get(id);
  if (gameEn) {
    ptFallback.add(`${id} (EN do jogo "${gameEn}", sem fonte PT)`);
    return { en: gameEn, pt: gameEn };
  }
  ptFallback.add(`${id} (sem nenhuma fonte de nome)`);
  return { en: id, pt: id };
}

const materials = {};
for (const [id, material] of Object.entries(src.materiais)) {
  materials[id] = { id, ...material, nome: resolveName(id) };
}

const recipes = src.receitas.map((recipe) => ({
  ...recipe,
  saiNome: resolveName(recipe.sai),
}));

// Ingredientes citados nas receitas que NÃO são materiais de profissão:
// vêm de lojas/forrageio (arroz e as frutas comuns). Nomes do catálogo.
const externalIds = new Set();
for (const recipe of src.receitas) {
  for (const id of Object.keys(recipe.mats)) {
    if (!src.materiais[id]) externalIds.add(id);
  }
}
const externalMaterials = [...externalIds].sort().map((id) => ({ id, nome: resolveName(id) }));

const meta = {
  xpBase: src.xp_base,
  xpMult: src.xp_mult,
  xpExp: src.xp_exp,
  nivelMax: src.nivel_max,
  maxPrincipais: src.max_principais,
  inicialMax: src.inicial_max,
  troca: { preco: src.troca_preco, esperaS: src.troca_espera_s },
  fornecedor: {
    mult: src.fornecedor.mult,
    porDia: src.fornecedor.por_dia,
    grauMax: src.fornecedor.grau_max,
  },
  encomenda: { mult: src.encomenda.mult, xpMult: src.encomenda.xp_mult },
  nodo: { recargaMin: src.nodo.recarga_min, porLugar: src.nodo.por_lugar, pular: src.nodo.pular },
  nodos: src.nodos,
  ranks: src.ranks,
  veio: src.veio,
  fruteira: src.fruteira,
};

const header = `// Mesa de Profissões: dados do PUE 1.1.0, gerados de data/pue_profissoes.json
// da extração do jogo por scripts/build-pue-professions.mjs. NÃO editar à mão:
// rode o script de novo sobre a extração para atualizar.
//
// Nomes de itens: catálogo de itens do próprio site
// (src/data/pba-game-catalogues.json + guia src/data/pba_itens_pokemon.md)
// quando o item já existe lá; os 19 materiais seguem o guia oficial das
// profissões. Produtos novos sem fonte PT no catálogo ficam com o PT igual
// ao EN oficial do jogo (items.json da extração) até ganharem tradução no
// catálogo (PT = EN até lá): ${[...ptFallback].map((entry) => entry.split(' (')[0]).join(', ') || 'nenhum'}.
`;

const body = [
  `export const PROFESSIONS = ${JSON.stringify(src.profissoes, null, 2)};`,
  `export const MATERIALS = ${JSON.stringify(materials, null, 2)};`,
  `export const RECIPES = ${JSON.stringify(recipes, null, 2)};`,
  `export const EXTERNAL_MATERIALS = ${JSON.stringify(externalMaterials, null, 2)};`,
  `export const PROFESSION_META = ${JSON.stringify(meta, null, 2)};`,
].join('\n\n');

const outPath = new URL('../src/data/pueProfessionsData.js', import.meta.url).pathname;
writeFileSync(outPath, `${header}\n${body}\n`);
console.log(`Gerado: ${outPath}`);
console.log(
  `Profissões: ${src.profissoes.length}; materiais: ${Object.keys(materials).length}; receitas: ${recipes.length}; externos: ${externalMaterials.length}.`,
);
if (divergences.size) console.log(`Divergências de nome:\n- ${[...divergences].join('\n- ')}`);
if (ptFallback.size) console.log(`Sem fonte PT (PT = EN):\n- ${[...ptFallback].join('\n- ')}`);
