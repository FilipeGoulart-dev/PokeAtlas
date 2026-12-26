// Usage: node scripts/sync-pue-demo.mjs "<Godot project directory>" YYYY-MM-DD [--encounters-only]
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [root, extractedAt, mode] = process.argv.slice(2);
const encountersOnly = mode === '--encounters-only';
if (mode && !encountersOnly) throw new Error('Opção desconhecida: ' + mode);
if (!root || !/^\d{4}-\d{2}-\d{2}$/.test(extractedAt || '')) {
  process.exitCode = 1;
  throw new Error('Informe a pasta do projeto Godot e a data da extração (AAAA-MM-DD).');
}

const out = new URL('../src/data/', import.meta.url);
const read = (path) => JSON.parse(readFileSync(path, 'utf8'));
const project = readFileSync(join(root, 'project.godot'), 'utf8');
const version = project.match(/^config\/version="([^"]+)"/m)?.[1];
const title = project.match(/^config\/name="([^"]+)"/m)?.[1];
const isDemo = /PUE.*Demo|Pokémon Ultimate Evolved Demo/i.test(title ?? '');
if (!version || (!isDemo && title !== 'Project Ultimate Evolved')) {
  throw new Error('A extração precisa ser identificada como Project Ultimate Evolved.');
}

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
  cerulean_cave: 'Caverna de Cerulean', pokemon_tower: 'Torre Pokémon',
  seafoam: 'Ilhas Seafoam', victory_road: 'Estrada da Vitória', volcano: 'Vulcão de Cinnabar',
};
const routeAreas = {
  crag: 'rochedos', grass: 'gramado', grove: 'bosque', lake: 'lago',
  ridge: 'crista', river: 'rio', thicket: 'matagal', water: 'águas',
};
function encounterPlace(id) {
  if (labels[id]) return labels[id];
  const route = id.match(/^route_(\d+)(?:_([a-z]+))?$/);
  if (route && (!route[2] || routeAreas[route[2]])) {
    return 'Rota ' + route[1] + (route[2] ? ' (' + routeAreas[route[2]] + ')' : '');
  }
  const floor = id.match(/^(.+?)_(b?)(\d+)f(_water)?$/);
  if (floor && floorAreas[floor[1]]) {
    return floorAreas[floor[1]] + ' (' + floor[3] + 'º ' + (floor[2] ? 'subsolo' : 'andar') +
      (floor[4] ? ' · águas' : '') + ')';
  }
}
const normalize = (name) => name.toLowerCase().replaceAll('♀', 'f').replaceAll('♂', 'm').replace(/[^a-z0-9]/g, '');
const pokemon = read(new URL('pokemon.json', out));
const nationalId = new Map(pokemon.map(({ id, name }) => [normalize(name), id]));
const gameSpecies = read(join(root, 'data', 'species.json'));
const species = Object.fromEntries(pokemon.map(({ id }) => [id, { status: 'game', encounters: [] }]));
const timeLabels = { day: 'dia', night: 'noite', any: 'sempre' };
const modeLabels = { both: 'todos os modos de encontro', visible: 'encontros visíveis', water: 'água', swim: 'nado', grass: 'grama alta' };
const methods = { Surf: 'Surfe', 'Fish Old': 'Vara Velha', 'Fish Good': 'Vara Boa', 'Fish Super': 'Super Vara' };
const weatherLabels = { rain: 'chuva' };
const directory = join(root, 'data', 'encounters');
const tables = readdirSync(directory).filter((name) => name.endsWith('.json')).sort();
let encounterRecords = 0;
const encounterTables = new Map();
const encounterChances = new WeakMap();
for (const file of tables) {
  const tableId = file.slice(0, -5);
  const table = read(join(directory, file));
  encounterTables.set(tableId, table);
  const name = encounterPlace(tableId);
  if (!name) throw new Error('Local sem tradução: ' + file);
  // Chance real de encontro: peso do slot sobre o total da mesma tabela
  // (mesmo arquivo e modo), no período do registro. Tabelas que escalam com a
  // equipe (pue_scale) e linhas condicionadas ao clima não têm chance fixa:
  // nesses registros a chance é omitida e a ficha continua mostrando o peso.
  const poolSums = new Map();
  if (!table.pue_scale) {
    for (const entry of table.entries) {
      if (entry.weather) continue;
      const sums = poolSums.get(entry.mode) ?? { dia: 0, noite: 0 };
      const entryWeight = entry.pue_weight ?? entry.weight;
      if (entry.time === 'day' || entry.time === 'any') sums.dia += entryWeight;
      if (entry.time === 'night' || entry.time === 'any') sums.noite += entryWeight;
      poolSums.set(entry.mode, sums);
    }
  }
  for (const entry of table.entries) {
    const id = nationalId.get(normalize(entry.species)) ?? gameSpecies[entry.species]?.dex_no;
    const mode = modeLabels[entry.mode];
    const period = timeLabels[entry.time];
    const method = entry.mode !== 'swim' && entry.method && methods[entry.method];
    const weather = entry.weather && weatherLabels[entry.weather];
    if (!id || !mode || !period || (entry.mode !== 'swim' && entry.method && !method) || (entry.weather && !weather)) {
      throw new Error('Encontro sem correspondência: ' + file + ' ' + JSON.stringify(entry));
    }
    const [min, max] = entry.level_range;
    const conditions = [mode, method, weather].filter(Boolean);
    const sums = poolSums.get(entry.mode);
    const denominator = !sums || entry.weather ? 0 : entry.time === 'night' ? sums.noite : sums.dia;
    // Linhas do Ditto furtivo têm peso 0: a chance delas é a mecânica do
    // disfarce (0,4% por spawn), não a fatia do slot — sem chance aqui.
    const chance = denominator > 0 && entry.pue_ditto !== 'furtivo'
      ? Math.round(((entry.pue_weight ?? entry.weight) / denominator) * 10000) / 100
      : null;
    if (chance != null) encounterChances.set(entry, chance);
    species[id].encounters.push({
      location: name + ' (' + conditions.join('; ') + ')',
      min, max, weight: entry.pue_weight ?? entry.weight, period,
      ...(chance != null ? { chance } : {}),
      behaviour: entry.behaviour,
      ...(entry.pue_tier ? { tier: entry.pue_tier } : {}),
      ...(entry.pue_ditto === 'furtivo' ? { disguised: true } : {}),
      ...(!nationalId.has(normalize(entry.species)) ? { form: entry.species } : {}),
      ...(table.pue_scale ? { scalesWithParty: true, ...(entry.pue_band ? { partyLevelRange: entry.pue_band } : {}) } : {}),
    });
    encounterRecords++;
  }
}
// Pesca (data/pue_pesca.json): faixas raso/médio/fundo por zona, alcançadas
// pela Vara Velha/Boa/Super Vara. A chance é o peso sobre o total da faixa.
const rodLabels = { raso: 'Vara Velha', medio: 'Vara Boa', fundo: 'Super Vara' };
const fishingTable = read(join(root, 'data', 'pue_pesca.json'));
const fishingSpecies = {};
let fishingRecords = 0;
for (const [zoneId, zone] of Object.entries(fishingTable)) {
  if (zoneId.startsWith('_')) continue;
  const place = encounterPlace(zoneId);
  if (!place) throw new Error('Zona de pesca sem tradução: ' + zoneId);
  for (const band of ['raso', 'medio', 'fundo']) {
    const entries = zone[band] ?? [];
    const total = entries.reduce((sum, entry) => sum + entry.weight, 0);
    for (const entry of entries) {
      const id = nationalId.get(normalize(entry.species)) ?? gameSpecies[entry.species]?.dex_no;
      if (!id || total <= 0) {
        throw new Error('Pesca sem correspondência: ' + zoneId + ' ' + JSON.stringify(entry));
      }
      const [min, max] = entry.level_range;
      (fishingSpecies[id] ??= []).push({
        location: place + ' (Pesca; ' + rodLabels[band] + ')',
        min, max,
        chance: Math.round((entry.weight / total) * 10000) / 100,
        period: 'sempre',
        behaviour: entry.behaviour,
        ...(entry.pue_tier ? { tier: entry.pue_tier } : {}),
        fishing: true,
        ...(!nationalId.has(normalize(entry.species)) ? { form: entry.species } : {}),
      });
      fishingRecords++;
    }
  }
}
const fishingLocations = {
  source: { name: title + ' ' + version, format: 'json', fileName: 'pue-fishing-encounters.json', extractedAt },
  coverage: { speciesWithFishing: Object.keys(fishingSpecies).length, fishingRecords },
  species: fishingSpecies,
};
writeFileSync(new URL('pue-fishing-encounters.json', out), JSON.stringify(fishingLocations) + '\n');
// ---------------------------------------------------------------------------
// Locais de treinamento por tipo (pue-training-locations.json):
// para cada tabela de encontros (arquivo + modo) e cada faixa de pesca
// (zona + faixa da vara), e para cada um dos 18 tipos de ataque:
//   score = Σ (fatia da espécie na tabela) × (melhor eficácia do tipo contra
//           a espécie) × base_exp da espécie × nível médio da faixa dela,
// com a fatia como fração (peso ÷ soma dos pesos da mesma tabela, todos os
// horários — é a fatia nominal da tabela, distinta da chance por período da
// ficha). Registros condicionados ao clima (weather) ficam fora das fatias:
// sem chance fixa, como na regra da ficha. Tabelas pue_scale entram com a
// fatia nominal dos pesos e a marca scaledWithParty: a composição real
// varia com a faixa de nível da equipe (pue_band), então o score delas é
// nominal, nunca uma chance. Pesca entra como local próprio por faixa:
// a vara define a tabela, com pool e níveis disjointos dos encontros de
// terra/água do mesmo lugar.
// weakPct = % dos encontros com eficácia ≥ 2× do tipo escolhido (ataque);
// dangerPct = % dos encontros cuja espécie tem algum tipo ≥ 2× contra o
// tipo escolhido sozinho (defesa de tipo único).
// ---------------------------------------------------------------------------
const typeChartData = read(join(root, 'data', 'types.json'));
const TYPE_IDS = Object.keys(typeChartData.colors ?? typeChartData.chart ?? {});
const typeEff = (attack, defTypes) =>
  defTypes.reduce((mult, def) => mult * (typeChartData.chart[attack]?.[def] ?? 1), 1);
const round2 = (value) => Math.round(value * 100) / 100;
function trainingByType(rows) {
  const byType = {};
  for (const type of TYPE_IDS) {
    let score = 0;
    let weakPct = 0;
    let dangerPct = 0;
    let avgLevel = 0;
    const contributions = [];
    for (const row of rows) {
      const eff = typeEff(type, row.types);
      const contribution = (row.sharePct / 100) * eff * row.baseExp * row.meanLevel;
      score += contribution;
      avgLevel += (row.sharePct / 100) * row.meanLevel;
      if (eff >= 2) weakPct += row.sharePct;
      if (row.types.some((wild) => (typeChartData.chart[wild]?.[type] ?? 1) >= 2))
        dangerPct += row.sharePct;
      contributions.push({ ...row, eff, contribution });
    }
    contributions.sort((a, b) => b.contribution - a.contribution || a.id - b.id);
    byType[type] = {
      score: round2(score),
      weakPct: round2(weakPct),
      dangerPct: round2(dangerPct),
      avgLevel: round2(avgLevel),
      topSpecies: contributions.slice(0, 3).map((row) => ({
        id: row.id,
        name: row.name,
        sharePct: round2(row.sharePct),
        effectiveness: row.eff,
        baseExp: row.baseExp,
        meanLevel: row.meanLevel,
        contribution: round2(row.contribution),
      })),
    };
  }
  return byType;
}
function trainingRows(entries) {
  const total = entries.reduce((sum, entry) => sum + (entry.pue_weight ?? entry.weight), 0);
  if (total <= 0) return [];
  return entries.flatMap((entry) => {
    const data = gameSpecies[entry.species];
    const id = nationalId.get(normalize(entry.species)) ?? data?.dex_no;
    if (!id || !data?.types?.length || data.base_exp == null) return [];
    return [{
      id,
      name: entry.species,
      types: data.types,
      baseExp: data.base_exp,
      sharePct: ((entry.pue_weight ?? entry.weight) / total) * 100,
      meanLevel: (entry.level_range[0] + entry.level_range[1]) / 2,
    }];
  });
}
const trainingLocationsList = [];
for (const [tableId, table] of encounterTables) {
  const byMode = new Map();
  for (const entry of table.entries) {
    if (entry.weather) continue;
    if (!byMode.has(entry.mode)) byMode.set(entry.mode, []);
    byMode.get(entry.mode).push(entry);
  }
  for (const [encounterMode, entries] of byMode) {
    const rows = trainingRows(entries);
    if (!rows.length) continue;
    trainingLocationsList.push({
      id: `${tableId}:${encounterMode}`,
      name: encounterPlace(tableId),
      tableId,
      kind: 'wild',
      mode: encounterMode,
      scaledWithParty: Boolean(table.pue_scale),
      species: [...new Set(rows.map((row) => row.id))].sort((a, b) => a - b),
      byType: trainingByType(rows),
    });
  }
}
for (const [zoneId, zone] of Object.entries(fishingTable)) {
  if (zoneId.startsWith('_')) continue;
  for (const band of ['raso', 'medio', 'fundo']) {
    const rows = trainingRows(zone[band] ?? []);
    if (!rows.length) continue;
    trainingLocationsList.push({
      id: `pesca:${zoneId}:${band}`,
      name: encounterPlace(zoneId),
      tableId: zoneId,
      kind: 'fishing',
      band,
      rod: rodLabels[band],
      scaledWithParty: false,
      species: [...new Set(rows.map((row) => row.id))].sort((a, b) => a - b),
      byType: trainingByType(rows),
    });
  }
}
const trainingLocations = {
  source: { name: title + ' ' + version, format: 'json', fileName: 'pue-training-locations.json', extractedAt },
  method: {
    score: 'Σ (fatia da espécie na tabela, como fração) × melhor eficácia do tipo de ataque contra a espécie × base_exp × nível médio da faixa',
    share: 'peso do slot ÷ soma dos pesos da mesma tabela (mesmo arquivo + mesmo modo; pesca: mesma zona + mesma faixa), todos os horários — fatia nominal da tabela, não a chance por período da ficha',
    excluded: 'registros condicionados ao clima (weather) ficam fora das fatias, sem chance fixa',
    scaledWithParty: 'tabelas que escalam com o nível da equipe entram com a fatia nominal dos pesos e a marca scaledWithParty: true',
    weakPct: '% dos encontros com eficácia de ataque do tipo escolhido ≥ 2× contra a espécie selvagem',
    dangerPct: '% dos encontros cuja espécie tem algum tipo com eficácia ≥ 2× contra o tipo escolhido sozinho (defesa de tipo único; contra um Pokémon de tipo duplo o multiplicador pode ser maior)',
  },
  types: TYPE_IDS,
  coverage: {
    locations: trainingLocationsList.length,
    wildLocations: trainingLocationsList.filter((entry) => entry.kind === 'wild').length,
    fishingLocations: trainingLocationsList.filter((entry) => entry.kind === 'fishing').length,
    scaledLocations: trainingLocationsList.filter((entry) => entry.scaledWithParty).length,
  },
  locations: trainingLocationsList,
};
writeFileSync(new URL('pue-training-locations.json', out), JSON.stringify(trainingLocations) + '\n');
const locations = {
  source: { name: title + ' ' + version, format: 'json', fileName: 'game-locations.json', extractedAt },
  coverage: { catalogueSpecies: pokemon.length, speciesWithEncounters: Object.values(species).filter((entry) => entry.encounters.length).length, encounterRecords, encounterTables: tables.length },
  species,
};
function syncInnerEncounters() {
  const files = readdirSync(out).filter((name) =>
    name.endsWith('-inner-maps.json') || /^dungeon-inner-maps-[ab]\.json$/.test(name) ||
    name === 'viridian-forest-inner.json',
  );
  let updated = 0;
  for (const name of files) {
    const url = new URL(name, out);
    const original = readFileSync(url, 'utf8');
    const data = JSON.parse(original);
    const zones = data.zones ? Object.values(data.zones) : [data];
    let changed = false;
    for (const zone of zones) {
      for (const [id, displayed] of Object.entries(zone.tables ?? {})) {
        const table = encounterTables.get(id);
        if (!table && !displayed.entries.length) continue;
        const entries = (table?.entries ?? []).map((entry) => ({
          species: entry.species,
          min: entry.level_range[0],
          max: entry.level_range[1],
          weight: entry.pue_weight ?? entry.weight,
          ...(encounterChances.has(entry) ? { chance: encounterChances.get(entry) } : {}),
          time: entry.time ?? 'any',
          behaviour: entry.behaviour ?? 'passive',
          ...(entry.mode === 'swim' ? { mode: 'swim' } : {}),
          ...(entry.herd ? { herd: entry.herd } : {}),
          ...(entry.weather ? { weather: entry.weather } : {}),
          ...(entry.mode !== 'swim' && entry.method ? { method: methods[entry.method] } : {}),
          ...(entry.pue_ditto === 'furtivo' ? { disguised: true } : {}),
        }));
        if (JSON.stringify(displayed.entries) === JSON.stringify(entries)) continue;
        displayed.entries = entries;
        changed = true;
        updated++;
      }
    }
    if (!changed) continue;
    const indent = original.match(/^\{\r?\n( +)"/)?.[1];
    const serialized = JSON.stringify(data, null, indent) + '\n';
    writeFileSync(url, original.includes('\r\n') ? serialized.replaceAll('\n', '\r\n') : serialized);
  }
  return updated;
}
if (encountersOnly) {
  writeFileSync(new URL('game-locations.json', out), JSON.stringify(locations) + '\n');
  console.log(locations.coverage);
  console.log('Tabelas dos mapas internos atualizadas:', syncInnerEncounters());
  process.exit(0);
}
const catalogue = read(new URL('pba-game-catalogues.json', out));
for (const name of ['moves', 'items']) {
  const file = read(join(root, 'data', name + '.json'));
  const next = name === 'items'
    ? [...new Map([...file.items, ...file.balls].map((entry) => [entry.id, entry])).values()]
    : file.moves;
  const previous = new Map(catalogue[name].map((entry) => [entry.id, entry]));
  const synced = name === 'items' ? next.map((entry) => {
    const old = previous.get(entry.id);
    return {
      ...entry,
      ...Object.fromEntries(['guideNamePt', 'guideDescriptionPt', 'guideObtain']
        .filter((field) => old && Object.hasOwn(old, field))
        .map((field) => [field, old[field]])),
    };
  }) : next;
  console.log(name + ': ' + next.length + ' registros, ' + synced.filter((entry) => JSON.stringify(previous.get(entry.id)) !== JSON.stringify(entry)).length + ' novos ou alterados');
  catalogue[name] = synced;
}
catalogue.moveCount = catalogue.moves.length;
catalogue.itemCount = catalogue.items.length;
const releasePath = new URL('pue-release.json', out);
const info = {
  ...read(releasePath), title, version, isDemo, extractedAt,
  movesItemsVersion: version, movesItemsExtractedAt: extractedAt,
};
const moveIds = new Set(catalogue.moves.map(({ id }) => id));
const tmMoves = new Set(catalogue.items.map(({ effect }) => effect?.teach).filter(Boolean));
const tutorMoves = new Map();
for (const tutor of Object.values(read(join(root, 'data', 'move_tutors.json')))) {
  for (const name of tutor.eligible ?? []) {
    if (!tutorMoves.has(name)) tutorMoves.set(name, []);
    tutorMoves.get(name).push(tutor.move);
  }
}
const battleSpecies = {};
const battleForms = {};
for (const [name, data] of Object.entries(gameSpecies)) {
  const id = nationalId.get(normalize(name));
  if (!data.dex_no || !data.base || !data.types?.length) continue;
  const entry = {
    name, types: data.types, base: data.base, pp: data.pp ?? 100, abilities: data.abilities ?? [],
    ...(!isDemo ? { evolution: (data.evolutions ?? (data.evolution ? [data.evolution] : []))
      .filter((entry) => entry.into).map((entry) => ({ ...entry, id: gameSpecies[entry.into]?.dex_no ?? null })) } : {}),
    learnset: (data.learnset ?? []).filter(([, move]) => moveIds.has(move)),
    defaults: (data.moves ?? []).filter((move) => moveIds.has(move)),
    extraMoves: [...new Set([
      ...(data.evo_moves ?? []), ...(data.tm ?? []).filter((move) => tmMoves.has(move)),
      ...(tutorMoves.get(name) ?? []),
    ])].filter((move) => moveIds.has(move)),
  };
  if (id) battleSpecies[id] = entry;
  else (battleForms[data.dex_no] ??= []).push(entry);
}
const battleFields = read(join(root, 'data', 'fields.json'));
const battle = {
  version, species: battleSpecies, forms: battleForms, chart: read(join(root, 'data', 'types.json')).chart,
  fields: Object.fromEntries(Object.entries(battleFields)
    .filter(([, field]) => field.buffs).map(([id, field]) => [id, field.buffs])),
  wet: battleFields.wet_body, mud: battleFields.mud_body.in,
  abilities: Object.fromEntries(Object.entries(read(join(root, 'data', 'abilities.json')))
    .filter(([, ability]) => ability.name).map(([id, ability]) => [id, ability.name])),
};
const effects = read(join(root, 'data', 'pue_habilidades.json'));
const abilityBySpecies = {};
for (const [name, data] of Object.entries(gameSpecies)) {
  const id = nationalId.get(normalize(name));
  if (id && Array.isArray(data.abilities) && data.abilities.length) abilityBySpecies[id] = data.abilities;
}
const abilities = { effects: Object.fromEntries(Object.entries(effects).filter(([, value]) => value?.pt).map(([id, value]) => [id, value.pt])), species: abilityBySpecies };
// Daycare.base_form uses the first predecessor in Dex order and follows at most four links.
const predecessor = new Map();
for (const [name, data] of Object.entries(gameSpecies)) {
  if (name === '_doc') continue;
  const evolutions = data.evolutions ?? (data.evolution ? [data.evolution] : []);
  for (const { into } of evolutions) {
    if (into && !predecessor.has(into)) predecessor.set(into, name);
  }
}
const eggSpecies = {};
for (const name of Object.keys(gameSpecies)) {
  const id = nationalId.get(normalize(name));
  if (!id) continue;
  let base = name;
  for (let step = 0; step < 4 && predecessor.has(base); step++) base = predecessor.get(base);
  const eggId = nationalId.get(normalize(base));
  eggSpecies[id] = { id: eggId ?? null, name: base };
}
const breeder = read(join(root, 'data', 'breeder_level.json'));
const daycare = { version, eggSpecies, plans: breeder.egg_ivs, inheritance: breeder.egg_inherit, aboveAverageMin: breeder.above_avg_min };
const pokedex = { version, species: Object.fromEntries(Object.entries(battleSpecies)
  .map(([id, { types, base, evolution }]) => [id, { types, base, evolution }])) };
for (const [name, data] of Object.entries({ 'game-locations': locations, 'pba-game-catalogues': catalogue, 'pue-release': info, 'pue-abilities': abilities, 'pue-daycare': daycare, 'pue-battle': battle, 'pue-pokedex': pokedex, 'pue-type-chart': battle.chart })) {
  const path = new URL(name + '.json', out);
  const pretty = name === 'pue-release' && readFileSync(path, 'utf8').startsWith('{\n');
  writeFileSync(path, JSON.stringify(data, null, pretty ? 2 : 0) + '\n');
}
console.log(locations.coverage);
