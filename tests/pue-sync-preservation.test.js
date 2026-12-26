import test from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { spawnSync } from 'node:child_process';

function write(path, content) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
}

function json(path, data, pretty = false) {
  write(path, JSON.stringify(data, null, pretty ? 2 : 0) + '\n');
}

function fixture(t, script) {
  const root = mkdtempSync(join(tmpdir(), 'pokeatlas-sync-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const wiki = join(root, 'wiki');
  const game = join(root, 'game');
  mkdirSync(join(wiki, 'src/data'), { recursive: true });
  mkdirSync(join(wiki, 'scripts'), { recursive: true });
  mkdirSync(game, { recursive: true });
  copyFileSync(new URL(`../scripts/${script}`, import.meta.url), join(wiki, 'scripts', script));
  const atlas = (name, value, pretty = false) =>
    json(join(wiki, 'src/data', name + '.json'), value, pretty);
  const source = (name, value) => json(join(game, name + '.json'), value);
  const gameText = (name, value) => write(join(game, name), value);
  const run = (...args) => {
    const result = spawnSync(process.execPath, [join(wiki, 'scripts', script), game, ...args], {
      cwd: wiki,
      encoding: 'utf8',
    });
    assert.equal(result.status, 0, result.stderr || result.stdout);
  };
  const read = (name) => JSON.parse(readFileSync(join(wiki, 'src/data', name + '.json'), 'utf8'));
  return { wiki, game, atlas, source, gameText, run, read };
}

const project = 'config/name="Project Ultimate Evolved"\nconfig/version="1.0.11"\n';

test('sync completo preserva os campos PT dos itens e os rótulos de release sem perder dados do jogo', (t) => {
  const { wiki, game, atlas, source, gameText, run, read } = fixture(t, 'sync-pue-demo.mjs');
  gameText('project.godot', project);
  mkdirSync(join(game, 'data/encounters'), { recursive: true });
  atlas('pokemon', [{ id: 1, name: 'Bulbasaur' }]);
  atlas('pba-game-catalogues', {
    source: 'PUE',
    itemCount: 2,
    moveCount: 1,
    adversaryCount: 79,
    adversaries: [{ id: 'trainer' }],
    items: [
      {
        id: 'potion',
        name: 'Potion',
        description: 'Velha',
        guideNamePt: 'Poção',
        guideDescriptionPt: 'Texto curado',
        guideObtain: ['Loja'],
      },
      { id: 'empty', name: 'Empty', guideObtain: [] },
    ],
    moves: [{ id: 'u_turn', name: 'U-turn', desc: 'Descrição antiga' }],
  });
  const previousRelease = {
    title: 'Project Ultimate Evolved',
    version: '1.0.9',
    isDemo: false,
    extractedAt: '2026-12-19',
    guideVersion: '1.0.2',
    guideDate: '2026-12-16',
    movesItemsVersion: '1.0.9',
    movesItemsExtractedAt: '2026-12-19',
    currentVersion: '1.0.9',
    leadersVersion: '1.0.9',
    auditedAt: '2026-12-19',
    extra: 'curado',
  };
  atlas('pue-release', previousRelease, true);
  source('data/species', {
    Bulbasaur: {
      dex_no: 1,
      base: { hp: 45, atk: 49, def: 49, spa: 65, spd: 65, spe: 45 },
      types: ['Grass', 'Poison'],
      abilities: ['overgrow'],
      learnset: [[1, 'u_turn']],
      moves: ['u_turn'],
    },
  });
  source('data/items', {
    balls: [],
    items: [
      { id: 'potion', name: 'Potion', description: 'Nova', category: 'medicine' },
      { id: 'empty', name: 'Empty' },
      { id: 'new', name: 'New' },
    ],
  });
  source('data/moves', { moves: [{ id: 'u_turn', name: 'U-turn', desc: 'Nova descrição' }] });
  source('data/move_tutors', {});
  source('data/fields', { wet_body: [], mud_body: { in: [] } });
  source('data/types', { chart: {} });
  source('data/abilities', {});
  source('data/pue_habilidades', {});
  source('data/breeder_level', { egg_ivs: [], egg_inherit: {}, above_avg_min: 25 });
  source('data/pue_pesca', {});

  run('2026-12-21');
  const catalogue = read('pba-game-catalogues');
  assert.deepEqual(catalogue.items[0], {
    id: 'potion',
    name: 'Potion',
    description: 'Nova',
    category: 'medicine',
    guideNamePt: 'Poção',
    guideDescriptionPt: 'Texto curado',
    guideObtain: ['Loja'],
  });
  assert.deepEqual(catalogue.items[1].guideObtain, []);
  assert.equal(Object.hasOwn(catalogue.items[2], 'guideObtain'), false);
  assert.equal(catalogue.items.length, 3);
  assert.equal(catalogue.itemCount, 3);
  assert.equal(catalogue.moveCount, 1);
  assert.equal(catalogue.adversaryCount, 79);
  assert.equal(catalogue.moves[0].desc, 'Nova descrição');
  assert.deepEqual(read('pue-release'), {
    ...previousRelease,
    version: '1.0.11',
    extractedAt: '2026-12-21',
    movesItemsVersion: '1.0.11',
    movesItemsExtractedAt: '2026-12-21',
  });
  assert.match(readFileSync(join(wiki, 'src/data/pue-release.json'), 'utf8'), /^\{\n  "/);
  const snapshot = readFileSync(join(wiki, 'src/data/pba-game-catalogues.json'), 'utf8');
  run('2026-12-21');
  assert.equal(readFileSync(join(wiki, 'src/data/pba-game-catalogues.json'), 'utf8'), snapshot);
});

test('sync de detalhes preserva expansões e velocidades e mapeia a Creche da Rota 5', (t) => {
  const { wiki, atlas, source, gameText, run, read } = fixture(t, 'sync-pue-release-details.mjs');
  gameText('project.godot', project);
  atlas('pue-release', { title: 'Project Ultimate Evolved', version: '1.0.9', isDemo: false });
  atlas('game-locations', {
    source: { name: 'Project Ultimate Evolved 1.0.11', extractedAt: '2026-12-21' },
  });
  atlas('pue-battle-rosters', {
    factionLabels: {},
    enemies: [],
    rivals: {},
    league: { elite: [], rounds: [], final: [] },
  });
  atlas('pue-versus-portraits', {});
  atlas('pue-illustrative-portraits', {});
  atlas('pue-world-map', [
    {
      id: 'rt_5',
      name: 'ROUTE 5',
      display: 'Rota 5',
      kind: 'route',
      mapId: 'route-5',
      x: 0.613,
      y: 0.306,
    },
  ]);
  const expansions = { lavender: 'Texto curado', safari: 'Vale', celadon: 'Mercado' };
  atlas('pue-exploration', { expansions });
  const gyms = ['brock', 'misty', 'surge', 'erika', 'koga', 'sabrina', 'blaine', 'giovanni_gym'];
  source(
    'data/trainers',
    Object.fromEntries(gyms.map((id) => [id, { name: id, party: [], variants: [] }])),
  );
  source(
    'data/species',
    Object.fromEntries(
      Object.entries({
        Articuno: 144,
        Zapdos: 145,
        Moltres: 146,
        Mewtwo: 150,
        Gligar: 207,
        Swellow: 277,
        Celebi: 251,
        Riolu: 447,
        Ralts: 280,
      }).map(([name, dex_no]) => [name, { dex_no }]),
    ),
  );
  source('data/trainer_portraits', { named: {} });
  source('data/league', {
    tiers: {},
    levels: [],
    team_size: [],
    aces: {},
    blue: { id: 'blue', parties: {} },
    champion_ace: { id: 'champion', party: [] },
  });
  source('arena_advanced/liga', {
    inicial_kai: {},
    inscritos: {},
    provas: {},
    campeao: { nome: 'Lance', classe_pt: 'Campeão', luta: [] },
  });
  source('arena_advanced/regioes', { trainers: {}, gate_badges: 4 });
  source('data/town_map', {
    places: [
      { id: 'rt_5', name: 'ROUTE 5', kind: 'route', x: 0.613, y: 0.306 },
      { id: 'route_5', name: 'ROUTE 5 DAY CARE', kind: 'landmark', x: 0.6, y: 0.3 },
      { id: 'rt_2', name: 'ROUTE 2', kind: 'route', x: 0.3, y: 0.3 },
    ],
    anchors: {
      cerulean_cave: 'rt_5',
      power_plant: 'rt_5',
      lavender: 'rt_5',
      digletts_cave: 'rt_5',
      volcano: 'rt_5',
    },
  });
  source('data/shops', {});
  source('arena_advanced/pedidos', { pedidos: [] });
  source('arena_advanced/mergulho', { divers: [] });
  source('data/recipes', { meals_per_day: 3 });
  source('data/mounts', {
    _doc: 'ignorado',
    Mewtwo: { air: true, speed: 9 },
    Entei: { speed: 9 },
    Wyrdeer: { speed: 0 },
    Ursaluna: {},
    Lapras: { mode: 'water', speed: 7 },
    Blastoise: { mode: 'both', speed: 6.5 },
  });
  gameText('arena_advanced/trecho8b.gd', 'const RETRATOS := {}\nconst SEM_RETRATO := []\n');
  gameText(
    'arena_advanced/regioes.gd',
    'const TETO_INSIGNIAS := [40,45]\nconst TETO_CAMPEAO := 60\n',
  );
  gameText('scripts/world/static_mon.gd', 'const PUE_NIVEL_UID := {"dummy":1}\n');
  for (const [path, name] of [
    ['scenes/interiors/seafoam/SeafoamNest.tscn', 'Articuno'],
    ['scenes/world/zones/route_10.tscn', 'Zapdos'],
    ['scenes/interiors/volcano/VolcanoMoltres.tscn', 'Moltres'],
    ['scenes/interiors/cerulean_cave/CeruleanCaveDen.tscn', 'Mewtwo'],
  ])
    gameText(path, `species = "${name}"\nlevel = 50\nterrain = "ground"\n`);

  run();
  const daycare = read('pue-world-map').find(({ id }) => id === 'route_5');
  assert.deepEqual(daycare, {
    id: 'route_5',
    name: 'ROUTE 5 DAY CARE',
    display: 'Creche da Rota 5',
    kind: 'poi',
    mapId: 'route-5',
    x: 0.6,
    y: 0.3,
    badge: null,
    plaque: 'CRECHE DA ROTA 5',
  });
  const exploration = read('pue-exploration');
  assert.deepEqual(exploration.expansions, expansions);
  assert.deepEqual(exploration.mounts, [
    { name: 'Mewtwo', type: 'aérea', speed: 9 },
    { name: 'Entei', type: 'terrestre', speed: 9 },
    { name: 'Wyrdeer', type: 'terrestre', speed: 0 },
    { name: 'Ursaluna', type: 'terrestre' },
    { name: 'Lapras', type: 'aquática', speed: 7 },
    { name: 'Blastoise', type: 'terrestre e aquática', speed: 6.5 },
  ]);
  const snapshot = readFileSync(join(wiki, 'src/data/pue-exploration.json'), 'utf8');
  run();
  assert.equal(readFileSync(join(wiki, 'src/data/pue-exploration.json'), 'utf8'), snapshot);
});
