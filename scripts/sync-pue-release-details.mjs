// Usage: node scripts/sync-pue-release-details.mjs "<Godot project directory>" [--world-and-rosters-only]
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';

const [root, mode] = process.argv.slice(2);
const worldAndRostersOnly = mode === '--world-and-rosters-only';
if (mode && !worldAndRostersOnly) throw new Error('Opção desconhecida: ' + mode);
if (!root) throw new Error('Informe a pasta do jogo extraído.');
const out = new URL('../src/data/', import.meta.url);
const publicDir = new URL('../public/', import.meta.url);
const read = (path) => JSON.parse(readFileSync(path, 'utf8'));
const game = (path) => read(join(root, path + '.json'));
const atlas = (name) => read(new URL(name + '.json', out));
const save = (name, value) =>
  writeFileSync(new URL(name + '.json', out), JSON.stringify(value, null, 2) + '\n');
const release = atlas('pue-release');
if (release.isDemo) throw new Error('Os dados desta etapa exigem a versão completa do PUE.');
const project = readFileSync(join(root, 'project.godot'), 'utf8');
const version = project.match(/^config\/version="([^"]+)"/m)?.[1];
const title = project.match(/^config\/name="([^"]+)"/m)?.[1];
const encounterSource = atlas('game-locations').source;
if (worldAndRostersOnly && (!version || title !== release.title ||
    encounterSource.name !== title + ' ' + version)) {
  throw new Error('Sincronize primeiro os encontros desta extração com --encounters-only.');
}
const trainers = game('data/trainers');
const species = game('data/species');
const league = game('arena_advanced/liga');
const portraits = game('data/trainer_portraits').named;
const regions = game('arena_advanced/regioes');
const rosters = atlas('pue-battle-rosters');
const images = atlas('pue-versus-portraits');
const slug = (name) =>
  name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/_+$/, '');
const party = (rows) =>
  rows.map(([name, level, moves = []]) => {
    const id = species[name]?.dex_no;
    if (!id) throw new Error('Espécie sem número nacional na equipe: ' + name);
    const icon = new URL('trainers/pue/battles/pokemon/' + id + '.png', publicDir);
    const sprite = existsSync(icon)
      ? id + '.png'
      : asset(
          'assets/pokemon/' + slug(name) + '/icon.png',
          'trainers/pue/battles/pokemon',
          id + '.png',
        );
    return { species: name, level, moves, id, ...(sprite && { sprite }) };
  });
function asset(path, folder, name = basename(path)) {
  const from = join(root, path.replace(/^res:\/\//, ''));
  if (!existsSync(from)) return null;
  const dir = new URL(folder + '/', publicDir);
  mkdirSync(dir, { recursive: true });
  copyFileSync(from, new URL(name, dir));
  return name;
}
function portrait(path) {
  return path && asset(path, 'trainers/pue/versus');
}
function namedPortraitPath(entry) {
  return entry?.path ?? (entry?.file && 'assets/ui/portraits/trainers/' + entry.file + '.png');
}
function refreshBattle(record) {
  const entry = trainers[record.id];
  if (!entry) return record;
  let teams =
    entry.parties &&
    Object.entries(entry.parties)
      .filter(([, rows]) => Array.isArray(rows))
      .map(([label, rows]) => ({ label, party: party(rows) }));
  const dynamicStarter = entry.party?.some(([name]) => name === '@rival_starter');
  if (dynamicStarter) {
    teams = Object.keys(league.inicial_kai).map((label) => ({
      label,
      party: party(
        entry.party.map(([name, ...rest]) => [name === '@rival_starter' ? label : name, ...rest]),
      ),
    }));
  }
  return {
    ...record,
    ...(entry.name && { name: entry.name }),
    ...(entry.party && { party: dynamicStarter ? teams[0].party : party(entry.party) }),
    ...(teams?.length && { teams }),
  };
}
const extraEnemies = [
  ['pue_encarregado_celadon', 'Depósito de Celadon', 'story_adversary'],
  ['pue_tecnico_magma', 'Ilha de Cinnabar · câmara do calibrador', 'team_magma'],
  ['pue_vg_cora', 'Ginásio de Viridian · arena de Blue', 'story_adversary'],
  ['pue_vg_bento', 'Ginásio de Viridian · arena de Blue', 'story_adversary'],
];
rosters.factionLabels.team_magma = 'Equipe Magma';
rosters.factionLabels.story_adversary = 'Adversários da história';
rosters.factionLabels.regional_trainer = 'Treinadores de New Bark e Rota 26';
for (const [id, area, faction] of extraEnemies) {
  const existing = rosters.enemies.find((entry) => entry.id === id);
  if (existing) Object.assign(existing, { area, faction });
  else if (trainers[id]) rosters.enemies.push({ id, area, faction, name: trainers[id].name });
}
rosters.enemies = rosters.enemies.map((entry) =>
  Object.hasOwn(regions.trainers, entry.id) ? entry : refreshBattle(entry),
);
const rioluPath = join(root, 'arena_advanced/grota_riolu.gd');
if (existsSync(rioluPath)) {
  const script = readFileSync(rioluPath, 'utf8');
  const attackers = JSON.parse(script.match(/const ATACANTES := (\[[^\]]+\])/)?.[1] ?? '[]');
  const sprites = [...script.matchAll(/\["(VADO|TUCA|BIEL)", "(res:\/\/assets\/sprites\/[^"]+)"\]/g)]
    .map(([, name, path]) => ({
      name: name[0] + name.slice(1).toLowerCase(),
      sprite: 'battles/' + asset(path, 'trainers/pue/battles'),
    }));
  if (attackers.length !== 3 || sprites.length !== 3 || sprites.some(({ sprite }) => sprite === 'battles/null')) {
    throw new Error('Não foi possível confirmar os adversários da Grota do Rochedo.');
  }
  const encounter = {
    id: 'pue_grota_riolu', name: 'Vado, Tuca e Biel', faction: 'story_adversary',
    area: 'Rota 3 Sul · Grota do Rochedo', party: party(attackers.map((name) => [name, 9])),
    levelRange: '9–16', participants: sprites, sprite: sprites[0].sprite,
    note: 'Os três Pokémon entram juntos. O nível é o do mais forte da sua equipe menos dois, entre 9 e 16.',
  };
  rosters.enemies = [...rosters.enemies.filter(({ id }) => id !== encounter.id), encounter];
  asset('assets/sprites/hd2d/NPC_084_Poke_Maniac.png', 'trainers/pue/battles');
  asset('assets/sprites/hd2d/NPC_058_School_Kid_F.png', 'trainers/pue/battles');
}
for (const [id, slots] of Object.entries(regions.trainers)) {
  const trainer = trainers[id];
  const record = {
    id, name: trainer.name, faction: 'regional_trainer',
    area: id.startsWith('pue_r26_') ? 'Rota 26' : 'New Bark Town',
    note: 'Os níveis e as evoluções acompanham o Pokémon de maior nível da sua equipe.',
    scaling: slots.map(({ line, gap }) => ({
      gap,
      line: party(line).map(({ species: name, level: at, id, sprite }) => ({
        name, at, id, ...(sprite && { sprite }),
      })),
    })),
  };
  const index = rosters.enemies.findIndex((entry) => entry.id === id);
  if (index < 0) rosters.enemies.push(record);
  else rosters.enemies[index] = record;
}
for (const [id, rec] of Object.entries(rosters.rivals)) rosters.rivals[id] = rec.map(refreshBattle);
rosters.league.elite = rosters.league.elite.map(refreshBattle);
const classicLeague = game('data/league');
const baseTotal = (name) => Object.values(species[name]?.base ?? {}).reduce((sum, value) => sum + value, 0);
function classicTeam(entrant, round) {
  const level = classicLeague.levels[round];
  const ranked = entrant.party.map((name, index) => ({ name, index, total: baseTotal(name) }));
  return party(ranked
    .sort((a, b) => b.total - a.total || a.index - b.index)
    .slice(0, classicLeague.team_size[round])
    .sort((a, b) => a.index - b.index)
    .map(({ name }) => [name, level]));
}
// League.mons picks by base-stat total, then restores the original party order.
rosters.league.rounds = Object.values(classicLeague.tiers).map((ids, round) => ({
  title: rosters.league.rounds[round].title,
  level: classicLeague.levels[round],
  entrants: ids.map((id) => {
    const entrant = classicLeague.aces[id];
    const previous = rosters.league.rounds[round].entrants.find((value) => value.id === id);
    const sprite = asset('assets/sprites/' + entrant.sprite, 'trainers/pue/battles');
    return { ...previous, id, name: entrant.name,
      ...(sprite && { sprite: 'battles/' + sprite }), party: classicTeam(entrant, round) };
  }),
}));
rosters.league.final = rosters.league.final.map((record) => {
  if (record.id === classicLeague.blue.id) {
    return { ...record, name: classicLeague.blue.name, teams: Object.entries(classicLeague.blue.parties)
      .map(([label, rows]) => ({ label, party: party(rows) })) };
  }
  const entrant = classicLeague.champion_ace;
  return { ...record, id: entrant.id, name: entrant.name, party: classicTeam(entrant, 3) };
});
const gymIds = ['brock', 'misty', 'surge', 'erika', 'koga', 'sabrina', 'blaine', 'giovanni_gym'];
const gyms = Object.fromEntries(
  gymIds.map((id) => {
    const trainer = trainers[id];
    const variant = trainer.variants?.find(({ if: flags }) => flags?.includes('pue_historia'));
    const path =
      id === 'giovanni_gym'
        ? 'res://assets/ui/portraits/trainers/pue_v1_blue_10_luta.png'
        : namedPortraitPath(portraits[id]);
    const storySheet = id === 'misty' ? 'pue_v1/misty_10.png' : variant?.sprite;
    const fallback = storySheet && asset('assets/sprites/' + storySheet, 'trainers/pue');
    return [
      id,
      {
        party: party(trainer.party),
        storyParty: party(variant?.party ?? trainer.party),
        storyName: variant?.name ?? trainer.name,
        storyPortrait: portrait(path) ?? null,
        storySprite: fallback ?? null,
      },
    ];
  }),
);
const leagueVersus = readFileSync(join(root, 'arena_advanced/trecho8b.gd'), 'utf8');
// These Godot constants are JSON literals and govern the League's versus screen.
const classPortraitLiteral = leagueVersus.match(/const RETRATOS\s*:?=\s*(\{[^}]*\})/);
const spriteOnlyLiteral = leagueVersus.match(/const SEM_RETRATO\s*:?=\s*(\[[^\]]*\])/);
if (!classPortraitLiteral || !spriteOnlyLiteral) {
  throw new Error('As tabelas de retratos da Liga não foram encontradas em trecho8b.gd.');
}
const classPortraits = JSON.parse(classPortraitLiteral[1]);
const spriteOnlyEntrants = new Set(JSON.parse(spriteOnlyLiteral[1]));
const leaguePortraits = {
  ...Object.fromEntries(Object.entries(classPortraits)
    .filter(([id]) => !spriteOnlyEntrants.has(id))
    .map(([id, file]) => [id, file + '.png'])),
  kai: existsSync(join(root, 'assets/ui/portraits/trainers/pue_v1_kai_liga_luta.png'))
    ? 'pue_v1_kai_liga_luta.png'
    : basename(namedPortraitPath(portraits.pue_rival_route22) ?? ''),
  lorelei: 'pue_v1_lorelei_10_luta.png',
  bruno: 'pue_v1_bruno_10_luta.png',
  agatha: 'pue_v1_agatha_10_luta.png',
  will: 'pue_v1_will_10_luta.png',
  lance: 'pue_v1_lance_10_luta.png',
};
const leagueRecord = (id, entry, rows = entry.luta, suffix = '') => {
  const key = 'liga-' + id + suffix;
  const image =
    leaguePortraits[id] && portrait('assets/ui/portraits/trainers/' + leaguePortraits[id]);
  const sheet = entry.folha && asset('assets/sprites/' + entry.folha, 'trainers/pue/battles');
  if (image) images[key] = image;
  else delete images[key];
  return {
    id: key,
    name: entry.nome,
    area: entry.classe_pt,
    party: party(rows ?? []),
    ...(sheet && { sprite: 'battles/' + sheet }),
  };
};
rosters.league.story = {
  entrants: Object.entries(league.inscritos).map(([id, entry]) => ({
    ...leagueRecord(id, entry),
    ...(id === 'kai' && {
      teams: Object.entries(league.inicial_kai).map(([label, final]) => ({
        label,
        party: party([...entry.luta.slice(0, -1), final]),
      })),
    }),
  })),
  exams: Object.entries(league.provas).map(([id, rows]) =>
    leagueRecord(id, league.inscritos[id], rows, '-prova'),
  ),
  champion: leagueRecord('lance', league.campeao),
};
for (const name of ['lorelei', 'bruno', 'agatha', 'lance']) {
  const file = leaguePortraits[name] && portrait('assets/ui/portraits/trainers/' + leaguePortraits[name]);
  if (file) images['e4_' + name] = file;
}
for (const file of new Set(Object.values(atlas('pue-illustrative-portraits')))) {
  portrait('assets/ui/portraits/trainers/' + file);
}
for (const [id, value] of Object.entries(portraits)) {
  const file = portrait(namedPortraitPath(value));
  if (file) images[id] = file;
}
const rocketStorySheets = {
  rocket_proton: 'pue_v1/proton_10.png',
  pue_giovanni_silph: trainers.pue_giovanni_silph?.sprite,
};
for (const records of [rosters.enemies, ...Object.values(rosters.rivals)]) {
  for (const value of records) {
    const storySheet = rocketStorySheets[value.id];
    if (storySheet) {
      const file = asset('assets/sprites/' + storySheet, 'trainers/pue/battles');
      if (file) value.sprite = 'battles/' + file;
    }
    if (!value.sprite && trainers[value.id]?.sprite) {
      const file = asset('assets/sprites/' + trainers[value.id].sprite, 'trainers/pue/battles');
      if (file) value.sprite = 'battles/' + file;
    }
  }
}
if (gyms.giovanni_gym.storyPortrait) images.giovanni_gym = gyms.giovanni_gym.storyPortrait;
const redPage = portrait('assets/ui/portraits/trainers/pue_v1_pagina_red_imagem.png');
if (redPage) images['pagina-red'] = redPage;
portrait('assets/ui/portraits/trainers/pue_v1_surge_10.png');
portrait('assets/ui/portraits/trainers/rocket_boss.png');
for (const name of ['pue_v1_kai.png', 'pue_v1_lia.png']) {
  portrait('assets/ui/portraits/trainers/' + name);
}
asset('assets/sprites/pue_v1/dario.png', 'trainers/pue');
asset('assets/sprites/pue_v1/ariana_10.png', 'trainers/pue');
for (const name of ['oak.png', 'red_battle.png', 'green_battle.png', 'blue.png']) {
  portrait('assets/ui/portraits/' + name);
}
for (const name of ['Gligar', 'Swellow', 'Celebi', 'Riolu', 'Ralts']) {
  asset('assets/pokemon/' + slug(name) + '/icon.png', 'sprites', species[name].dex_no + '.png');
}
const chart = game('data/town_map');
const previousMap = new Map(atlas('pue-world-map').map((place) => [place.id, place]));
const landmarkIds = { sea_cottage: 'sea-cottage', mill_hill: 'mill-hill', route_5: 'route-5' };
const translatedPlaces = {
  'INDIGO PLATEAU': 'Planalto Índigo',
  'VICTORY ROAD': 'Estrada da Vitória',
  'VIRIDIAN FOREST': 'Floresta de Viridian',
  'MT. MOON': 'Monte Lua',
  'SEA COTTAGE': 'Casa do Mar',
  'ROCK TUNNEL': 'Túnel de Pedra',
  'SAFARI ZONE': 'Zona Safari',
  'SEAFOAM ISLANDS': 'Ilhas Seafoam',
  'MILL HILL': 'Mill Hill',
  'ROUTE 5 DAY CARE': 'Creche da Rota 5',
};
const places = chart.places.map(({ id, name, kind, x, y, badge }) => {
  const previous = previousMap.get(id);
  const route = /^ROUTE (\d+)$/.exec(name)?.[1];
  const display = route ? `Rota ${route}` : translatedPlaces[name] ?? name;
  const shifted = previous?.marker ?? (previous?.anchorX != null ? { x: previous.x, y: previous.y } : undefined);
  return {
    id,
    name,
    display,
    kind: route ? 'route' : kind === 'landmark' ? 'poi' : kind,
    mapId: route ? `route-${route}` : landmarkIds[id] ?? previous?.mapId ?? id,
    x,
    y,
    badge: badge ?? null,
    plaque: route ? `R${route}` : display.toUpperCase(),
    ...(shifted && { marker: shifted }),
  };
});
const placeById = new Map(places.map((place) => [place.id, place]));
// World coordinates identify each entrance. The 3D illustration uses a separate, approximate layout.
const mapEntrances = [
  {
    area: 'cerulean_cave', mapId: 'cerulean-cave', display: 'Caverna de Cerulean',
    zone: 'cerulean_city', object: 'cerulean_cave',
    position: [.571, .201], label: [.54, .13],
    hint: 'Entrada na margem noroeste de Cerulean.',
  },
  {
    area: 'power_plant', mapId: 'power', display: 'Usina de Energia',
    zone: 'route_10', object: 'power_plant',
    position: [.810, .279], label: [.872, .275],
    hint: 'Entrada na margem leste do rio da Rota 10, a leste do Túnel de Pedra.',
  },
  {
    // The tower is a building in Lavender rather than an independent anchor in town_map.json.
    area: 'lavender', mapId: 'tower', display: 'Torre Pokémon',
    zone: 'lavender_town', object: 'poke_tower',
    position: [.789, .364], label: [.899, .405],
    hint: 'A torre fica na parte nordeste de Lavender.',
  },
  {
    area: 'digletts_cave', mapId: 'diglett', display: 'Caverna de Diglett · Rota 11',
    zone: 'route_11', object: 'digletts_cave',
    position: [.620, .550], label: [.670, .622],
    hint: 'Entrada sul, a leste de Vermilion na Rota 11. A entrada norte fica na Rota 2.',
  },
  {
    id: 'entrance-diglett-north', reference: 'rt_2',
    area: 'digletts_cave', mapId: 'diglett', display: 'Caverna de Diglett · Rota 2',
    zone: 'route_2', object: 'digletts_cave',
    position: [.345, .303], label: [.205, .321],
    hint: 'Entrada norte, no lado leste da Rota 2, perto de Pewter. A entrada sul fica na Rota 11.',
  },
  {
    area: 'volcano', mapId: 'volcano', display: 'Vulcão de Cinnabar',
    zone: 'cinnabar_island', object: 'volcano',
    position: [.282, .922], label: [.181, .927],
    hint: 'Entrada a sudoeste do centro da Ilha de Cinnabar.',
  },
];
for (const { id, reference, area, mapId, display, zone, object, position, label, hint } of mapEntrances) {
  const parent = placeById.get(reference ?? chart.anchors[area]);
  if (!parent) throw new Error('Ponto de referência ausente no mapa do PUE: ' + area);
  (parent.nearby ??= []).push(mapId);

  const scenePath = 'data/maps/' + zone;
  if (!existsSync(join(root, scenePath + '.json'))) continue;
  const scene = game(scenePath);
  const entrance = [...(scene.doors ?? []), ...(scene.buildings ?? [])]
    .find((entry) => entry.id === object);
  const target = entrance?.target_scene ?? entrance?.door?.target_scene;
  const world = entrance?.pos;
  if (target !== `res://scenes/interiors/${area}_interiors.tscn` ||
      !Array.isArray(world) || world.length !== 2 || !world.every(Number.isFinite)) {
    throw new Error('Entrada sem coordenadas confirmadas: ' + zone + '/' + object);
  }
  const [x, y] = position;
  places.push({
    id: id ?? 'entrance-' + mapId, display, kind: 'poi', mapId, x, y,
    plaque: display, marker: { x: label[0], y: label[1] },
    entrance: { zone, object, world, hint },
  });
}
// These are world positions in the Godot zone files. The illustration has its own layout.
const mapLandmarks = [
  ['lavender_town', 'lavender_town', 'arrivals', 'lv_east_bridge', 'Ponte para a Vila do Riacho'],
  ['lavender_town', 'lavender_town', 'arrivals', 'lv_oficina_door', 'Porta da Oficina dos Sinos'],
  ['lavender_town', 'lavender_town', 'buildings', 'volunteer_house', 'Casa dos Voluntários'],
  ['lavender_town', 'lavender_town', 'arrivals', 'lv_morro', 'Morro de Lavender'],
  ['celadon_city', 'celadon_city', 'arrivals', 'cc_norte', 'Acesso ao bairro norte'],
  ['celadon_city', 'celadon_city', 'arrivals', 'cc_parque_sul', 'Parque sul'],
  ['celadon_city', 'celadon_city', 'arrivals', 'cc_estufa_door', 'Porta da estufa'],
  ['celadon_city', 'celadon_city', 'buildings', 'shop_17_pizza', 'Pizzaria'],
  ['safari_zone', 'safari_vale', 'arrivals', 'sv_tunel', 'Saída do túnel no Vale da Grande Travessia'],
  ['safari_zone', 'safari_vale', 'arrivals', 'sv_estacao', 'Estação de pesquisa'],
  ['safari_zone', 'safari_vale', 'arrivals', 'sv_mirante', 'Mirante'],
  ['safari_zone', 'safari_vale', 'arrivals', 'sv_cachoeira', 'Cachoeira'],
  ['safari_zone', 'safari_vale', 'spawn_zones', 'SVSpawnBrejo', 'Encontros no Brejo Baixo'],
  ['safari_zone', 'safari_vale', 'spawn_zones', 'SVManada', 'Manadas da planície'],
  ['safari_zone', 'safari_vale', 'spawn_zones', 'SVSpawnPlanO', 'Encontros na planície oeste'],
  ['safari_zone', 'safari_vale', 'spawn_zones', 'SVSpawnPlanL', 'Encontros na planície leste'],
];
for (const [anchorId, zone, section, id, name] of mapLandmarks) {
  const scenePath = 'data/maps/' + zone;
  if (!existsSync(join(root, scenePath + '.json'))) continue;
  const entry = game(scenePath)[section]?.find((item) => (item.id ?? item.name) === id);
  if (!entry) continue;
  if (!Array.isArray(entry.pos) || entry.pos.length !== 2 || !entry.pos.every(Number.isFinite)) {
    throw new Error('Marco sem coordenadas confirmadas: ' + zone + '/' + id);
  }
  const parent = placeById.get(anchorId);
  (parent.landmarks ??= []).push({ id, name, zone, world: entry.pos, ...(entry.table && { table: entry.table }) });
}

const staticMonScript = readFileSync(join(root, 'scripts/world/static_mon.gd'), 'utf8');
const encounterLevels = JSON.parse(staticMonScript.match(/PUE_NIVEL_UID\s*:?\s*=\s*(\{[^}]+\})/)?.[1] ?? '{}');
const hasBossEggs = existsSync(join(root, 'arena_advanced/ovo_chefe.gd'));
const statics = [
  ['scenes/interiors/seafoam/SeafoamNest.tscn', 'Articuno', 'Ilhas Seafoam · ninho subterrâneo', 'seafoam', 'sf_articuno'],
  ['scenes/world/zones/route_10.tscn', 'Zapdos', 'Rota 10 · arena da Usina de Energia', 'power', 'r10_zapdos'],
  [
    'scenes/interiors/volcano/VolcanoMoltres.tscn',
    'Moltres',
    'Vulcão de Cinnabar · câmara de Moltres',
    'volcano',
    'vc_moltres',
  ],
  ['scenes/interiors/cerulean_cave/CeruleanCaveDen.tscn', 'Mewtwo', 'Caverna de Cerulean · covil', 'cerulean-cave'],
].map(([path, name, place, nodeId, uid]) => {
  const lines = readFileSync(join(root, path), 'utf8');
  const match = lines.match(
    new RegExp('^species = "' + name + '"[\\r\\n]+level = (\\d+)([\\s\\S]*?)^terrain = ', 'm'),
  );
  if (!match) throw new Error('Encontro fixo sem confirmação na cena: ' + path);
  const flag = match[2].match(/^requires_flag = "([^"]+)"/m)?.[1];
  return [
    species[name].dex_no,
    {
      place, level: encounterLevels[uid] ?? Number(match[1]), flag, nodeId, scripted: name === 'Mewtwo',
      ...(name === 'Mewtwo' && {
        method: 'Evento da História',
        note: 'Evento único pós-Liga: como campeão, fale com Blaine na entrada da Caverna de Cerulean para liberar a passagem ao covil. Lá, você e Blaine enfrentam o Mewtwo Nv. 90 juntos — durante a luta, ele rebate qualquer Poké Bola. No fim, após a aparição de Mew, você tem 6 segundos para jogar uma bola: vencendo a luta, a captura é garantida com qualquer bola; perdendo, a chance é de 25% (Poké), 33% (Great), 50% (Ultra) ou 100% (Master). Sem nenhuma dessas bolas, Blaine entrega uma Ultra Ball. Se ele escapar, não volta: é uma única chance.',
      }),
      ...(uid && hasBossEggs && {
        method: 'Ovo de chefe',
        note: 'Libere a ave no terraço da Silph Co. e vença-a no habitat. Com espaço no time ou no PC, o primeiro ovo é garantido. Depois, a chance é de 20% por vitória. A ave reaparece em três dias do jogo. O ovo leva 1.280 passos para chocar no nível 5.',
      }),
    },
  ];
});
if (existsSync(join(root, 'arena_advanced/grota_riolu.gd')) &&
    existsSync(join(root, 'arena_advanced/clareira_ralts.gd'))) {
  statics.push(
    [species.Riolu.dex_no, {
      place: 'Rota 3 Sul · Grota do Rochedo', nodeId: 'route-3', level: 9, maxLevel: 16,
      levelText: 'Nv. 9–16 · mais forte da equipe menos 2',
      method: 'Resgate', note: 'Atrás do Prado da Lua, ajude Riolu contra Mankey, Spearow e Ekans. Após vencer, aceite levá-lo.',
    }],
    [species.Ralts.dex_no, {
      place: 'Floresta de Viridian · Clareira dos Risos', nodeId: 'forest', level: 8,
      method: 'Evento da Pousada', note: 'Siga as pistas da Pousada até a Roda dos Cogumelos, conclua as três rodadas de esconde-esconde e aceite levar Ralts.',
    }],
  );
}
const shops = {};
for (const [place, itemIds] of Object.entries(game('data/shops'))) {
  if (!Array.isArray(itemIds)) continue;
  for (const id of itemIds) (shops[id] ??= []).push(place);
}
if (!worldAndRostersOnly) save('pue-shops', shops);
save('pue-gym-teams', gyms);
save('pue-world-map', places);
save('pue-battle-rosters', rosters);
save('pue-versus-portraits', images);
save('pue-static-encounters', Object.fromEntries(statics));
if (worldAndRostersOnly) {
  const info = { ...release, version, extractedAt: encounterSource.extractedAt };
  writeFileSync(new URL('pue-release.json', out), JSON.stringify(info) + '\n');
  process.exit(0);
}
const requests = game('arena_advanced/pedidos').pedidos.map((entry) => ({
  id: entry.id, title: entry.titulo.pt, npc: entry.quem.pt, area: entry.onde.pt,
  summary: entry.resumo.pt, prize: entry.premio,
}));
const diving = game('arena_advanced/mergulho');
const cooking = game('data/recipes');
const previousExploration = atlas('pue-exploration');
const mounts = Object.entries(game('data/mounts'))
  .filter(([name, value]) => !name.startsWith('_') && value && typeof value === 'object')
  .map(([name, value]) => ({
    name,
    type: value.air ? 'aérea' : value.mode === 'water' ? 'aquática' : value.mode === 'both' ? 'terrestre e aquática' : 'terrestre',
    ...(typeof value.speed === 'number' && { speed: value.speed }),
  }));
const regionScript = readFileSync(join(root, 'arena_advanced/regioes.gd'), 'utf8');
const badges = regionScript.match(/TETO_INSIGNIAS\s*:=\s*(\[[^\]]+\])/);
const champion = regionScript.match(/TETO_CAMPEAO\s*:=\s*(\d+)/);
save('pue-exploration', {
  requests, diving: diving.divers, mealsPerDay: cooking.meals_per_day, mounts, westernBadges: regions.gate_badges,
  ...(badges && champion && { levelCeilings: { badges: JSON.parse(badges[1]), champion: Number(champion[1]) } }),
  ...(previousExploration.expansions && { expansions: previousExploration.expansions }),
});
