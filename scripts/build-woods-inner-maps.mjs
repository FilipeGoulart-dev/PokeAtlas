// Gera src/data/woods-inner-maps.json (mapas internos do lote 4: Bosque
// Antigo completo + Pallet Woods) a partir dos arquivos do Pokémon
// Ultimate Evolved 1.0.9, somente leitura.
//
// Uso: PUE_DATA_DIR=/caminho/para/JogoExtraido/data node scripts/build-woods-inner-maps.mjs
//
// Fontes (nada de posição inventada):
// - data/maps/viridian_old_woods.json  retângulo 48×92 (vizinhos:
//   viridian_forest e pewter_city), clareiras secretas Shrine of Years e
//   Fallen Giant, placa da Deer Glade, 4 placas bilíngues, 5 itens,
//   treinadores Tobias/Lis/Ivo, 5 chegadas, lago, grama alta, caminhos,
//   colunas do santuário, árvores e 6 spawn zones;
// - data/maps/pallet_woods.json  retângulo 60×40 (vizinho: pallet_town),
//   Veiled Glade com o Nidorino estático nv. 15, os 2 gatilhos do Mew
//   (segredo/spoiler, com a coordenada real dos triggers), 3 chegadas,
//   grama alta, caminhos, lampiões e 3 spawn zones;
// - data/encounters/old_woods*.json, pond_swim.json, pallet_woods.json;
// - data/trainers.json  equipes de Tobias, Lis e Ivo.
// Coordenadas de mundo com y para o sul (norte = y menor): conversão
// direta, só subtrai a origem do retângulo do mapa. A Soothe Bell/pedra
// do eco citadas em exploração anterior não aparecem como item/objeto
// nesses arquivos — o Shrine entra pelo centro da clareira secreta, a
// laje de musgo e as colunas, sem pino de item inventado.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dataDir = process.env.PUE_DATA_DIR;
if (!dataDir) {
  console.error('Defina PUE_DATA_DIR para a pasta data/ do jogo extraído.');
  process.exit(1);
}
const read = (rel) => JSON.parse(readFileSync(join(dataDir, rel), 'utf8'));
const trainers = read('trainers.json');
const r1 = (n) => Math.round(n * 10) / 10;
const rel = (pos, origin) => [r1(pos[0] - origin[0]), r1(pos[1] - origin[1])];
const rectRel = (rect, origin) => [
  r1(rect[0] - origin[0]),
  r1(rect[1] - origin[1]),
  r1(rect[2]),
  r1(rect[3]),
];
const centeredRect = (pos, size, origin) =>
  rectRel([pos[0] - size[0] / 2, pos[1] - size[1] / 2, size[0], size[1]], origin);

function artOf(map, origin) {
  const propKind = (model) =>
    /statue_column/.test(model)
      ? 'column'
      : /lamp/.test(model)
        ? 'lamp'
        : /berry/.test(model)
          ? 'berry'
          : /roccia|rock|boulder/.test(model)
            ? 'rock'
            : /log|stump|bench|tronco/.test(model)
              ? 'log'
              : null;
  const gardenCenters = (map.garden_beds ?? []).map((bed) => {
    const pts = bed.polygon;
    return [
      pts.reduce((sum, p) => sum + p[0], 0) / pts.length,
      pts.reduce((sum, p) => sum + p[1], 0) / pts.length,
    ];
  });
  return {
    paths: [...map.paths, ...(map.paving ?? []).map((p) => p.rect)].map((rect) =>
      rectRel(rect, origin),
    ),
    water: map.water.map((w) => rectRel(w.rect, origin)),
    grass: map.tall_grass.map((g) => centeredRect(g.pos, g.size, origin)),
    rock: [],
    raised: [],
    bridges: [],
    buildings: [],
    walls: (map.walls ?? []).map((rect) => rectRel(rect, origin)),
    trees: map.trees.map((t) => rel(t.pos, origin)),
    flowers: [...(map.flower_beds ?? []).map((f) => f.center), ...gardenCenters].map((pos) =>
      rel(pos, origin),
    ),
    fences: [],
    // Props marcantes posicionados — o resto é vegetação decorativa gerada
    // (grama baixa/flores em lote do Pallet Woods ficam fora).
    props: map.props
      .map((p) => ({ kind: propKind(p.model), pos: rel(p.pos, origin) }))
      .filter((p) => p.kind),
  };
}

const habitatOf = (map, origin) =>
  map.spawn_zones.map((zone) => ({
    rect: centeredRect(zone.pos, zone.size, origin),
    table: zone.table,
    ...(zone.mode ? { mode: zone.mode } : {}),
  }));

const ITEM_NAMES = {
  spell_tag: 'Spell Tag',
  super_potion: 'Super Potion',
  antidote: 'Antidote',
  great_ball: 'Great Ball',
  ether: 'Ether',
};
const itemPin = (item, origin) => ({
  id: item.uid,
  category: 'item',
  name: ITEM_NAMES[item.item] ?? item.item,
  pos: rel(item.pos, origin),
  world: item.pos,
  detail: item.hidden ? 'Item escondido no chão.' : 'Item visível no chão.',
});

const table = (file, areaPt, floor, note) => {
  const raw = read(`encounters/${file}.json`);
  return {
    area: raw.area,
    areaPt,
    floor,
    ...(note ? { note } : {}),
    entries: raw.entries.map((entry) => ({
      species: entry.species,
      min: entry.level_range[0],
      max: entry.level_range[1],
      weight: entry.weight,
      time: entry.time ?? 'any',
      behaviour: entry.behaviour ?? 'passive',
      ...(entry.mode === 'swim' ? { mode: 'swim' } : {}),
      ...(entry.herd ? { herd: entry.herd } : {}),
      ...(entry.weather ? { weather: entry.weather } : {}),
    })),
  };
};

// Placas bilíngues nos dados: [inglês, português] por linha.
const signPins = (map, origin) =>
  map.signs.map((sign) => {
    const ptLines = sign.lines.map((line) => (Array.isArray(line) ? line[1] : line));
    const enLines = sign.lines.map((line) => (Array.isArray(line) ? line[0] : line));
    const titlePt = Array.isArray(sign.title) ? sign.title[1] : null;
    return {
      id: `sign-${sign.name}`,
      category: 'sign',
      name: `Placa: ${titlePt ?? ptLines[0].replace(/\n/g, ' ')}`,
      pos: rel(sign.pos, origin),
      world: sign.pos,
      detail: `${ptLines.join(' — ')} (original: “${enLines.join(' — ')}”).`,
    };
  });

// ---------- Bosque Antigo (Old Woods) ----------
const woodsMap = read('maps/viridian_old_woods.json');
const woodsOrigin = woodsMap.rect.slice(0, 2);
const [woodsWidth, woodsHeight] = woodsMap.rect.slice(2);
const clearing = (id) => woodsMap.secret_clearings.find((entry) => entry.id === id);
const shrine = clearing('ba_santuario');
const fallen = clearing('ba_tronco');
const herdZone = woodsMap.spawn_zones.find((zone) => zone.table === 'old_woods_horda');
const TRAINER_PT = {
  pue_ba_hiker_tobias: ['Hiker Tobias', 'Na trilha sul do Bosque.'],
  pue_ba_picnicker_lis: ['Picnicker Lis', 'No caminho leste, perto da manada da Deer Glade.'],
  pue_ba_ruin_ivo: [
    'Ruin Maniac Ivo',
    'Na trilha norte, a caminho do santuário: ele mede a pedra antiga todo dia.',
  ],
};
const WOODS_ARRIVALS = {
  ba_south: [
    'Entrada sul (Floresta de Viridian)',
    'Chegada nomeada no sul do Bosque, vindo da Floresta de Viridian.',
  ],
  ba_cross: [
    'Cruzamento leste–sul',
    'Chegada nomeada no cruzamento: leste para Pewter, sul para a Floresta de Viridian.',
  ],
  ba_east: [
    'Saída leste (Pewter, portão oeste)',
    'Chegada nomeada no extremo leste: sai no portão oeste de Pewter City.',
  ],
  ba_shrine: ['Chegada do santuário', 'Chegada nomeada junto ao Shrine of Years, no norte.'],
  ba_glade: ['Chegada da Deer Glade', 'Chegada nomeada junto à Clareira das Corças.'],
};
const woodsPins = [
  {
    id: 'shrine-of-years',
    category: 'sublocal',
    name: 'Shrine of Years',
    pt: 'Santuário dos Anos',
    pos: rel([shrine.center[0], shrine.center[2]], woodsOrigin),
    world: [shrine.center[0], shrine.center[2]],
    label: true,
    detail:
      'Clareira secreta no extremo norte do Bosque: círculo de colunas antigas (algumas quebradas) ao redor da pedra antiga, com a laje coberta de musgo — “O que a floresta guarda, ela guarda para alguém”. Centro e tamanho vêm da clareira secreta dos dados do jogo.',
  },
  {
    id: 'fallen-giant',
    category: 'sublocal',
    name: 'Fallen Giant',
    pt: 'Gigante Caído',
    pos: rel([fallen.center[0], fallen.center[2]], woodsOrigin),
    world: [fallen.center[0], fallen.center[2]],
    label: true,
    table: 'old_woods_tronco',
    detail:
      'Clareira secreta do tronco gigante caído, a sudeste do santuário. Um visitante raro por vez: Phantump, Teddiursa ou Heracross — e o Sudowoodo de peso 1, o ultra-raro da tabela.',
  },
  {
    id: 'deer-glade',
    category: 'sublocal',
    name: 'Deer Glade',
    pt: 'Clareira das Corças',
    pos: rel(herdZone.pos, woodsOrigin),
    world: herdZone.pos,
    label: true,
    table: 'old_woods_horda',
    detail:
      'A clareira da manada: de dia o Oddish lidera o bando (peso 86) e o Stantler é agressivo; à noite a manada vira Gastly e Zubat. Bandos de 4 a 6 — mexa com um e a manada inteira se vira, como diz a placa.',
  },
  ...signPins(woodsMap, woodsOrigin),
  ...woodsMap.items.map((item) => itemPin(item, woodsOrigin)),
  ...woodsMap.trainers.map((trainer) => {
    const [name, where] = TRAINER_PT[trainer.id];
    const party = trainers[trainer.id].party
      .map(([species, level]) => `${species} nv. ${level}`)
      .join(', ');
    return {
      id: trainer.id,
      category: 'trainer',
      name,
      pos: rel(trainer.pos, woodsOrigin),
      world: trainer.pos,
      detail: `${where} Equipe: ${party}.`,
    };
  }),
  ...woodsMap.arrivals.map((arrival) => {
    const [name, detail] = WOODS_ARRIVALS[arrival.name];
    return {
      id: arrival.name,
      category: 'entrance',
      name,
      pos: rel(arrival.pos, woodsOrigin),
      world: arrival.pos,
      detail,
    };
  }),
];

const oldWoods = {
  id: 'old-woods',
  name: 'Old Woods',
  pt: 'Bosque Antigo',
  theme: 'woods',
  unit: 'área',
  intro:
    'O Bosque Antigo inteiro, desenhado da geometria do jogo: a entrada sul vindo da Floresta de Viridian, a Clareira das Corças com a manada, o cruzamento para o portão oeste de Pewter e, no norte, o Fallen Giant e o Shrine of Years. Toque num pino para ver o que há ali; os botões de encontro destacam as zonas de spawn de cada tabela.',
  note: 'A faixa do Bosque no mapa da Floresta de Viridian (acima) mostra só a parte sul; este é o mapa completo 48×92. Entradas marcadas “nadando” são do lago junto ao santuário.',
  defaultFloor: 'bosque',
  defaultPin: 'shrine-of-years',
  floors: [
    {
      id: 'bosque',
      label: 'Bosque inteiro',
      pt: 'Bosque Antigo inteiro',
      origin: woodsOrigin,
      width: woodsWidth,
      height: woodsHeight,
      art: artOf(woodsMap, woodsOrigin),
      habitat: habitatOf(woodsMap, woodsOrigin),
      pins: woodsPins,
    },
  ],
  tables: {
    old_woods: table('old_woods', 'Bosque Antigo (grama alta)', 'bosque'),
    old_woods_horda: table(
      'old_woods_horda',
      'Deer Glade (manada)',
      'bosque',
      'Bandos de 4 a 6 na clareira: de dia o Oddish lidera e o Stantler é agressivo; à noite, Gastly e Zubat.',
    ),
    old_woods_tronco: table(
      'old_woods_tronco',
      'Fallen Giant (tronco)',
      'bosque',
      'Um visitante raro por vez no tronco gigante; o Sudowoodo tem peso 1.',
    ),
    pond_swim: table('pond_swim', 'Lago do santuário (nadando)', 'bosque'),
  },
};

// ---------- Pallet Woods ----------
const palletMap = read('maps/pallet_woods.json');
const palletOrigin = palletMap.rect.slice(0, 2);
const [palletWidth, palletHeight] = palletMap.rect.slice(2);
const veiled = palletMap.secret_clearings.find((entry) => entry.id === 'pw_nidorino');
const nidorino = palletMap.statics.find((entry) => entry.uid === 'pw_nidorino');
const PALLET_ARRIVALS = {
  woods_east: [
    'Entrada leste (Pallet Town)',
    'Chegada nomeada no leste do bosque, vindo de Pallet Town.',
  ],
  woods_clearing: [
    'Clareira central',
    'Chegada nomeada na clareira central, junto aos canteiros e ao banco.',
  ],
  woods_secret_entry: [
    'Entrada secreta (Veiled Glade)',
    'Chegada nomeada da passagem secreta que leva à Veiled Glade, no oeste.',
  ],
};
const TRIGGER_PT = {
  MewMusicTrigger: [
    'Segredo: gatilho da música do Mew (spoiler)',
    'Spoiler: gatilho nomeado nos dados do jogo (MewMusicTrigger, evento mew_music) na trilha leste–oeste. Só dispara antes do prólogo noturno ser concluído (blocks: night_prologue_done).',
  ],
  MewNightTrigger: [
    'Segredo: gatilho noturno do Mew (spoiler)',
    'Spoiler: gatilho nomeado nos dados do jogo (MewNightTrigger, evento mew_night) na trilha, a oeste do gatilho da música. Só dispara antes do prólogo noturno ser concluído (blocks: night_prologue_done).',
  ],
};
const palletPins = [
  {
    id: 'veiled-glade',
    category: 'sublocal',
    name: 'Veiled Glade',
    pt: 'Clareira Velada',
    pos: rel([veiled.center[0], veiled.center[2]], palletOrigin),
    world: [veiled.center[0], veiled.center[2]],
    label: true,
    detail:
      'Clareira secreta no extremo oeste do Pallet Woods, alcançada pela passagem secreta. É a arena do Nidorino estático.',
  },
  {
    id: 'pw-nidorino',
    category: 'npc',
    name: `Nidorino nv. ${nidorino.level}`,
    pos: rel(nidorino.pos, palletOrigin),
    world: nidorino.pos,
    detail: `Encontro estático na Veiled Glade: Nidorino nível ${nidorino.level}, natureza ${nidorino.specimen.nature}, com Leer, Peck, Double Kick e Poison Jab.`,
  },
  ...palletMap.triggers.map((trigger) => {
    const [name, detail] = TRIGGER_PT[trigger.node];
    return {
      id: `trigger-${trigger.node}`,
      category: 'secret',
      name,
      pos: rel(trigger.pos, palletOrigin),
      world: trigger.pos,
      // Um rótulo curto só, para não cobrir a trilha no celular.
      ...(trigger.node === 'MewNightTrigger' ? { label: true, pt: 'Mew (spoiler)' } : {}),
      detail,
    };
  }),
  ...palletMap.arrivals.map((arrival) => {
    const [name, detail] = PALLET_ARRIVALS[arrival.name];
    return {
      id: arrival.name,
      category: 'entrance',
      name,
      pos: rel(arrival.pos, palletOrigin),
      world: arrival.pos,
      detail,
    };
  }),
];

const palletWoods = {
  id: 'pallet-woods',
  name: 'Pallet Woods',
  pt: 'Bosque de Pallet',
  theme: 'pallet-woods',
  unit: 'área',
  intro:
    'O Pallet Woods inteiro, desenhado da geometria do jogo: a entrada leste vindo de Pallet Town, a clareira central com canteiros e lampiões, as três clareiras de grama alta e, no oeste, a Veiled Glade com o Nidorino nv. 15. Os pinos de segredo marcam os gatilhos do Mew — spoiler, com a coordenada real dos triggers.',
  note: 'Os gatilhos do Mew só disparam antes do prólogo noturno ser concluído. O Poliwag da tabela só aparece com chuva.',
  defaultFloor: 'bosque',
  defaultPin: 'veiled-glade',
  floors: [
    {
      id: 'bosque',
      label: 'Bosque inteiro',
      pt: 'Pallet Woods inteiro',
      origin: palletOrigin,
      width: palletWidth,
      height: palletHeight,
      art: artOf(palletMap, palletOrigin),
      habitat: habitatOf(palletMap, palletOrigin),
      pins: palletPins,
    },
  ],
  tables: {
    pallet_woods: table('pallet_woods', 'Pallet Woods (clareiras)', 'bosque'),
  },
};

const out = {
  version: 'PUE 1.0.9',
  source:
    'data/maps/viridian_old_woods.json, data/maps/pallet_woods.json, data/encounters/old_woods*.json, pond_swim.json, pallet_woods.json e data/trainers.json do PUE 1.0.9',
  zones: { 'old-woods': oldWoods, 'pallet-woods': palletWoods },
};
writeFileSync(
  new URL('../src/data/woods-inner-maps.json', import.meta.url),
  `${JSON.stringify(out, null, 1)}\n`,
);
for (const zone of Object.values(out.zones)) {
  console.log(
    zone.id,
    zone.floors
      .map(
        (f) =>
          `${f.label} ${f.width}x${f.height} ${f.pins.length} pinos ${f.habitat.length} spawns`,
      )
      .join(' · '),
  );
}
