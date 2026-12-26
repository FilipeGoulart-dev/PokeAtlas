// Gera src/data/pue-training.json — tabelas de encontros do PUE já resolvidas
// por local/método, para a página "Locais de treinamento" (src/training.js).
//
// Usage: node scripts/sync-pue-training.mjs "<pasta da extração do vigia>" YYYY-MM-DD
// A pasta da extração contém data/encounters/*.json, data/pue_pesca.json,
// data/species.json e data/credits.json (versão do jogo).
//
// Regras de honestidade (as mesmas da PR #126):
// - A fatia de cada espécie é o peso (pue_weight ?? weight) sobre o total da
//   MESMA tabela (mesmo arquivo + mesmo modo; na pesca, a mesma faixa de vara).
// - Linhas condicionadas ao clima (weather) e o Ditto furtivo (peso 0, a chance
//   é a mecânica do disfarce) ficam FORA das tabelas e das somas.
// - Tabelas pue_scale (o nível acompanha a equipe) entram com a faixa de
//   referência do arquivo e a marca scalesWithParty — a página avisa o leitor.
// - Dia e noite dividem a mesma tabela aqui: o ranking é um guia de treino;
//   a chance exata por período está na ficha de cada Pokémon.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [root, extractedAt] = process.argv.slice(2);
if (!root || !/^\d{4}-\d{2}-\d{2}$/.test(extractedAt || '')) {
  process.exitCode = 1;
  throw new Error('Informe a pasta da extração e a data da extração (AAAA-MM-DD).');
}

const out = new URL('../src/data/', import.meta.url);
const read = (path) => JSON.parse(readFileSync(path, 'utf8'));
const dataDir = join(root, 'data');

const credits = read(join(dataDir, 'credits.json'));
const versionLine = (credits.sections ?? [])
  .flatMap((section) => section.lines ?? [])
  .find((line) => /^Version \d/.test(line));
const version = versionLine?.match(/(\d+\.\d+\.\d+)/)?.[1];
if (!version) throw new Error('Versão do jogo não encontrada em credits.json.');

const gameSpecies = read(join(dataDir, 'species.json'));
const wikiPokemon = read(new URL('pokemon.json', out));
const wikiNameById = new Map(wikiPokemon.map(({ id, name }) => [id, name]));
const capitalize = (name) => name.charAt(0).toUpperCase() + name.slice(1);
function speciesEntry(name) {
  const data = gameSpecies[name];
  if (!data?.dex_no || !data?.types?.length || typeof data?.base_exp !== 'number') {
    throw new Error('Espécie sem dex/tipos/base_exp na extração: ' + name);
  }
  // O nome exibido é o da Pokédex da wiki (ex.: "Nidoran F", não "Nidoran♀").
  const wikiName = wikiNameById.get(data.dex_no);
  if (!wikiName) throw new Error('Espécie fora da Pokédex da wiki: ' + name);
  return {
    id: data.dex_no,
    name: wikiName,
    types: data.types.map(capitalize),
    baseExp: data.base_exp,
  };
}

// Rótulos PT dos locais — os mesmos de scripts/sync-pue-demo.mjs (fonte única
// de tradução dos arquivos de encontro; manter os dois em sincronia).
const labels = {
  celadon_city: 'Cidade de Celadon',
  celadon_garden: 'Cidade de Celadon (Jardim de Erika)',
  celadon_pond: 'Cidade de Celadon (lagoa)',
  cinnabar_beach: 'Ilha de Cinnabar (praia)',
  cinnabar_ring: 'Ilha de Cinnabar (arredores)',
  cinnabar_water: 'Ilha de Cinnabar (águas)',
  dc_paras: 'Caverna de Diglett (covil dos Paras)',
  digletts_cave: 'Caverna de Diglett',
  fuchsia_beach: 'Cidade de Fuchsia (praia)',
  fuchsia_ring: 'Cidade de Fuchsia (arredores)',
  fuchsia_water: 'Cidade de Fuchsia (águas)',
  galeford_gardens: 'New Bark Town (jardins)',
  galeford_hill: 'New Bark Town (colina)',
  galeford_reeds: 'New Bark Town (juncos)',
  galeford_river: 'New Bark Town (rio)',
  lavender_grove: 'Cidade de Lavender (bosque)',
  lavender_tower_yard: 'Torre Pokémon (pátio)',
  mt_moon_grove: 'Monte Lua (bosque)',
  power_plant: 'Usina de Energia',
  power_plant_lot: 'Usina de Energia (pátio)',
  rock_tunnel: 'Túnel de Pedra (1º andar)',
  rock_tunnel_b1f: 'Túnel de Pedra (1º subsolo)',
  rock_tunnel_water: 'Túnel de Pedra (águas)',
  rt_cutting: 'Túnel de Pedra (Corte)',
  rt_hearth: 'Túnel de Pedra (Lareira)',
  rt_roost: 'Túnel de Pedra (Poleiro)',
  safari_center: 'Zona Safari (centro)',
  safari_east: 'Zona Safari (leste)',
  safari_north: 'Zona Safari (norte)',
  safari_vale_brejo: 'Zona Safari · Vale da Grande Travessia (Brejo Baixo)',
  safari_vale_manada: 'Zona Safari · Vale da Grande Travessia (manada)',
  safari_vale_planicie: 'Zona Safari · Vale da Grande Travessia (planície)',
  safari_west: 'Zona Safari (oeste)',
  saffron_city: 'Cidade de Saffron',
  seafoam_water: 'Ilhas Seafoam (águas externas)',
  vermilion_power: 'Cidade de Vermilion (zona de energia)',
  volcano_den: 'Vulcão de Cinnabar (covil)',
  volcano_lava: 'Vulcão de Cinnabar (lava)',
  cerulean_canal: 'Cidade de Cerulean (Canal dos Barcos)',
  cerulean_city: 'Cidade de Cerulean (gramados e jardins à beira-rio)',
  cerulean_grove: 'Cidade de Cerulean (Bosque do Leste)',
  cerulean_jardim_mares: 'Cidade de Cerulean (Jardim das Marés)',
  cerulean_juncos: 'Cidade de Cerulean (Margem dos Juncos)',
  cerulean_juncos_horda: 'Cidade de Cerulean (Margem dos Juncos · hordas)',
  cerulean_lake: 'Lago de Cerulean',
  mt_moon_1f: 'Monte Lua (1º andar)',
  mt_moon_b1f: 'Monte Lua (1º subsolo)',
  mt_moon_b2f: 'Monte Lua (2º subsolo)',
  mt_moon_den: 'Monte Lua (Covil de Onix)',
  mt_moon_zubat: 'Monte Lua (abrigo dos Zubat)',
  old_woods: 'Floresta de Viridian (Bosque Antigo)',
  old_woods_horda: 'Floresta de Viridian (Clareira dos Cervos)',
  old_woods_tronco: 'Floresta de Viridian (Gigante Caído)',
  pallet_grove: 'Vila Pallet (bosques)',
  pallet_town: 'Vila Pallet',
  pallet_woods: 'Bosque de Pallet',
  pewter_city: 'Cidade de Pewter',
  pewter_grove: 'Cidade de Pewter (arvoredo e jardim de flores)',
  pewter_pedreira: 'Cidade de Pewter (Pedreira Antiga)',
  pewter_pedreira_horda: 'Cidade de Pewter (Piso da Pedreira)',
  pond_swim: 'Pokémon aquáticos dos lagos',
  pue_dive_deposito: 'Profundezas de Cerulean (Depósito da Rocket)',
  pue_dive_fossa: 'Profundezas de Cerulean (A Fossa)',
  pue_dive_jardim: 'Profundezas de Cerulean (Jardim de Algas)',
  pue_dive_vale: 'Profundezas de Cerulean (Vale Rochoso)',
  route_1_east: 'Rota 1 (lado leste)',
  route_1_grove: 'Rota 1 (bosques)',
  route_1_gruta: 'Rota 1 (Clareira Secreta)',
  route_1_horda: 'Rota 1 (Prado das Hordas)',
  route_2_grove: 'Rota 2 (bosques)',
  route_2_nascente: 'Rota 2 (Nascente Secreta)',
  route_2_prado: 'Rota 2 (Prado do Riacho)',
  route_2_prado_horda: 'Rota 2 (Rebanhos do Prado)',
  route_2_riacho: 'Rota 2 (Riacho do Viajante)',
  route_22_grove: 'Rota 22 (bosque)',
  route_22_lake: 'Lago da Rota 22',
  route_24_water: 'Águas da Rota 24',
  route_25_cove: 'Enseada da Rota 25',
  route_25_enseada: 'Rota 25 (Enseada Secreta)',
  route_25_pocas: 'Rota 25 (Poças de Maré)',
  route_25_promontorio: 'Rota 25 (Promontório do Cabo)',
  route_25_promontorio_horda: 'Rota 25 (Campo dos Ventos)',
  route_25_water: 'Águas da Rota 25',
  route_3_entrance: 'Rota 3 (entrada do Monte Lua)',
  route_3_prado_lua: 'Rota 3 (Prado da Lua)',
  route_3_rocks: 'Rota 3 (formações rochosas)',
  route_3_sope: 'Rota 3 (Trilha do Sopé)',
  route_3_sope_horda: 'Rota 3 (Campo do Sopé)',
  route_4_cratera: 'Rota 4 (Pequena Cratera)',
  route_4_entrance: 'Rota 4 (entrada do Monte Lua)',
  route_4_lagoa: 'Rota 4 (Lagoa do Vale)',
  route_4_rocks: 'Rota 4 (formações rochosas)',
  route_4_vale: 'Rota 4 (Vale Inferior)',
  route_4_vale_horda: 'Rota 4 (Campo do Vale)',
  route_4_water: 'Lagoa da Rota 4',
  route_5_grove: 'Bosques da Rota 5',
  route_5_ninhal: 'Rota 5 (O Ninho)',
  route_5_pasto: 'Rota 5 (Pastagens da Creche Pokémon)',
  route_5_pasto_horda: 'Rota 5 (Campo das Ovelhas)',
  route_5_water: 'Canal e lagoa da Rota 5',
  route_6_bug: 'Rota 6 (bosques)',
  route_6_water: 'Águas da Rota 6',
  vermilion_bay_water: 'Cidade de Vermilion (Baía Oeste)',
  vermilion_harbor_water: 'Cidade de Vermilion (porto)',
  vermilion_shore: 'Cidade de Vermilion (orla)',
  vermilion_wood: 'Cidade de Vermilion (bosque leste)',
  vf_beedrill_inner: 'Floresta de Viridian (interior do enxame de Beedrill)',
  vf_beedrill_outer: 'Floresta de Viridian (exterior do enxame de Beedrill)',
  vf_butterfree_inner: 'Floresta de Viridian (interior do enxame de Butterfree)',
  vf_butterfree_outer: 'Floresta de Viridian (exterior do enxame de Butterfree)',
  viridian_city: 'Cidade de Viridian',
  viridian_forest: 'Floresta de Viridian',
  viridian_forest_carvalho: 'Floresta de Viridian (Covil do Carvalho Antigo)',
  viridian_forest_cogumelos: 'Floresta de Viridian (Anel dos Cogumelos)',
  viridian_forest_enxame: 'Floresta de Viridian (Clareira do Enxame)',
  viridian_forest_west: 'Floresta de Viridian (Bosque Oeste)',
  viridian_grove: 'Cidade de Viridian (parque do lago e bosque noroeste)',
  viridian_pond: 'Lago da Cidade de Viridian',
};
const floorAreas = {
  cerulean_cave: 'Caverna de Cerulean',
  pokemon_tower: 'Torre Pokémon',
  seafoam: 'Ilhas Seafoam',
  victory_road: 'Estrada da Vitória',
  volcano: 'Vulcão de Cinnabar',
};
const routeAreas = {
  crag: 'rochedos',
  grass: 'gramado',
  grove: 'bosque',
  lake: 'lago',
  ridge: 'crista',
  river: 'rio',
  thicket: 'matagal',
  water: 'águas',
};
function encounterPlace(id) {
  if (labels[id]) return labels[id];
  const route = id.match(/^route_(\d+)(?:_([a-z]+))?$/);
  if (route && (!route[2] || routeAreas[route[2]])) {
    return 'Rota ' + route[1] + (route[2] ? ' (' + routeAreas[route[2]] + ')' : '');
  }
  const floor = id.match(/^(.+?)_(b?)(\d+)f(_water)?$/);
  if (floor && floorAreas[floor[1]]) {
    return (
      floorAreas[floor[1]] +
      ' (' +
      floor[3] +
      'º ' +
      (floor[2] ? 'subsolo' : 'andar') +
      (floor[4] ? ' · águas' : '') +
      ')'
    );
  }
}

const round6 = (value) => Math.round(value * 1e6) / 1e6;
const tables = [];
let excludedWeather = 0;
let excludedDitto = 0;

const directory = join(dataDir, 'encounters');
for (const file of readdirSync(directory)
  .filter((name) => name.endsWith('.json'))
  .sort()) {
  const tableId = file.slice(0, -5);
  const table = read(join(directory, file));
  const place = encounterPlace(tableId);
  if (!place) throw new Error('Local sem tradução: ' + file);
  const byMode = new Map();
  for (const entry of table.entries ?? []) {
    if (entry.weather) {
      excludedWeather++;
      continue;
    }
    if (entry.pue_ditto === 'furtivo') {
      excludedDitto++;
      continue;
    }
    if (!byMode.has(entry.mode)) byMode.set(entry.mode, []);
    byMode.get(entry.mode).push(entry);
  }
  for (const [mode, entries] of byMode) {
    const total = entries.reduce((sum, entry) => sum + (entry.pue_weight ?? entry.weight), 0);
    if (total <= 0) continue;
    tables.push({
      id: tableId,
      place,
      mode,
      ...(table.pue_scale ? { scalesWithParty: true } : {}),
      entries: entries
        .map((entry) => ({
          ...speciesEntry(entry.species),
          min: entry.level_range[0],
          max: entry.level_range[1],
          share: round6((entry.pue_weight ?? entry.weight) / total),
        }))
        .sort((a, b) => b.share - a.share || a.id - b.id),
    });
  }
}

// Pesca (data/pue_pesca.json): cada faixa de vara é uma tabela própria —
// quem treina pescando enfrenta exatamente a tabela da vara que está usando.
const rodLabels = { raso: 'Vara Velha', medio: 'Vara Boa', fundo: 'Super Vara' };
const fishingTable = read(join(dataDir, 'pue_pesca.json'));
let fishingTables = 0;
for (const [zoneId, zone] of Object.entries(fishingTable)) {
  if (zoneId.startsWith('_')) continue;
  const place = encounterPlace(zoneId);
  if (!place) throw new Error('Zona de pesca sem tradução: ' + zoneId);
  for (const band of ['raso', 'medio', 'fundo']) {
    const entries = zone[band] ?? [];
    if (!entries.length) continue;
    const total = entries.reduce((sum, entry) => sum + entry.weight, 0);
    if (total <= 0) continue;
    tables.push({
      id: zoneId,
      place,
      mode: 'pesca',
      rod: rodLabels[band],
      entries: entries
        .map((entry) => ({
          ...speciesEntry(entry.species),
          min: entry.level_range[0],
          max: entry.level_range[1],
          share: round6(entry.weight / total),
        }))
        .sort((a, b) => b.share - a.share || a.id - b.id),
    });
    fishingTables++;
  }
}

tables.sort(
  (a, b) =>
    a.place.localeCompare(b.place, 'pt-BR') ||
    a.mode.localeCompare(b.mode) ||
    (a.rod ?? '').localeCompare(b.rod ?? ''),
);
const dataset = {
  source: {
    name: 'Project Ultimate Evolved ' + version,
    format: 'json',
    fileName: 'pue-training.json',
    extractedAt,
  },
  coverage: {
    tables: tables.length,
    fishingTables,
    scaleTables: tables.filter((table) => table.scalesWithParty).length,
    excludedWeather,
    excludedDitto,
    species: new Set(tables.flatMap((table) => table.entries.map((entry) => entry.id))).size,
  },
  tables,
};
writeFileSync(new URL('pue-training.json', out), JSON.stringify(dataset) + '\n');
console.log(dataset.coverage);
