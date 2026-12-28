// Gera src/data/safari-inner-maps.json (mapas internos do lote 2: Zona
// Safari por setor + Vale da Grande Travessia) a partir dos arquivos do
// Pokémon Ultimate Evolved 1.0.9, somente leitura.
//
// Uso: PUE_DATA_DIR=/caminho/para/JogoExtraido/data node scripts/build-safari-inner-maps.mjs
//
// Fontes (nada de posição inventada):
// - data/maps/safari_zone.json  retângulo 242×112, 5 regiões (Center,
//   North, East, West e a faixa de entrada), construções, placas com o
//   texto real, itens, chegadas, Lance, grama alta, água, caminhos,
//   planaltos de pedra, árvores e 76 spawn zones das 4 tabelas;
// - data/maps/safari_vale.json  retângulo 176×112, placas bilíngues,
//   Pesquisadora Lina, itens, 6 chegadas nomeadas e as spawn zones das
//   tabelas planície/brejo/manada;
// - data/encounters/safari_*.json  tabelas de encontro (incl. natação nos
//   lagos e tamanhos de bando da manada);
// - data/trainers.json  equipe do Lance (pós-Liga).
// Coordenadas de mundo com y para o sul: conversão direta, só subtrai a
// origem do setor. Iscas/alavancas dos Canais de Pedra e interiores das
// Rest Houses não têm posição nesses arquivos — ficam só no texto da
// placa/nota, sem pino inventado.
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

// Recorta um retângulo de mundo [x,y,w,h] para dentro do setor e devolve
// coordenadas relativas à origem do setor (null se não intersecta).
function clip(rect, origin, width, height) {
  const x0 = Math.max(rect[0], origin[0]);
  const y0 = Math.max(rect[1], origin[1]);
  const x1 = Math.min(rect[0] + rect[2], origin[0] + width);
  const y1 = Math.min(rect[1] + rect[3], origin[1] + height);
  if (x1 <= x0 || y1 <= y0) return null;
  return [r1(x0 - origin[0]), r1(y0 - origin[1]), r1(x1 - x0), r1(y1 - y0)];
}
const clipAll = (rects, origin, width, height) =>
  rects.map((rect) => clip(rect, origin, width, height)).filter(Boolean);
const inside = (pos, origin, width, height) =>
  pos[0] >= origin[0] &&
  pos[0] <= origin[0] + width &&
  pos[1] >= origin[1] &&
  pos[1] <= origin[1] + height;
const rel = (pos, origin) => [r1(pos[0] - origin[0]), r1(pos[1] - origin[1])];

// Arte do setor: só geometria real do arquivo do mapa, recortada.
function artOf(map, origin, width, height) {
  const grass = map.tall_grass.map((g) => [
    g.pos[0] - g.size[0] / 2,
    g.pos[1] - g.size[1] / 2,
    g.size[0],
    g.size[1],
  ]);
  return {
    paths: clipAll([...map.paths, ...(map.paving ?? []).map((p) => p.rect)], origin, width, height),
    water: clipAll(
      map.water.map((w) => w.rect),
      origin,
      width,
      height,
    ),
    grass: clipAll(grass, origin, width, height),
    rock: clipAll(
      map.plateaus.filter((p) => p.top !== 'grass').map((p) => p.rect),
      origin,
      width,
      height,
    ),
    raised: clipAll(
      map.plateaus.filter((p) => p.top === 'grass').map((p) => p.rect),
      origin,
      width,
      height,
    ),
    bridges: clipAll(
      (map.bridges ?? []).map((b) => b.rect),
      origin,
      width,
      height,
    ),
    buildings: map.buildings.map((b) => clip(b.footprint, origin, width, height)).filter(Boolean),
    trees: map.trees
      .filter((t) => inside(t.pos, origin, width, height))
      .map((t) => rel(t.pos, origin)),
    flowers: (map.flower_beds ?? [])
      .filter((f) => inside(f.center, origin, width, height))
      .map((f) => rel(f.center, origin)),
    fences: (map.fences ?? [])
      .filter((f) => inside(f.from, origin, width, height) || inside(f.to, origin, width, height))
      .map((f) => [rel(f.from, origin), rel(f.to, origin)]),
    // Props marcantes posicionados (troncos, pedras, tocos, barracas, boca
    // do túnel, arbustos de berry) — o resto é vegetação decorativa gerada.
    props: map.props
      .filter((p) => !/grass|flowers/.test(p.model) && inside(p.pos, origin, width, height))
      .map((p) => ({
        kind: /cave_mouth/.test(p.model)
          ? 'cave'
          : /tent/.test(p.model)
            ? 'tent'
            : /berry/.test(p.model)
              ? 'berry'
              : /rock|boulder/.test(p.model)
                ? 'rock'
                : 'log',
        pos: rel(p.pos, origin),
      })),
  };
}

function habitatOf(map, origin, width, height) {
  return map.spawn_zones
    .filter((zone) => inside(zone.pos, origin, width, height))
    .map((zone) => {
      const rect = clip(
        [
          zone.pos[0] - zone.size[0] / 2,
          zone.pos[1] - zone.size[1] / 2,
          zone.size[0],
          zone.size[1],
        ],
        origin,
        width,
        height,
      );
      return rect ? { rect, table: zone.table, ...(zone.mode ? { mode: zone.mode } : {}) } : null;
    })
    .filter(Boolean);
}

const ITEM_NAMES = {
  nugget: 'Nugget',
  leaf_stone: 'Leaf Stone',
  max_potion: 'Max Potion',
  full_restore: 'Full Restore',
  tm11: 'TM11 Sunny Day',
  tm32: 'TM32 Double Team',
  tm47: 'TM47 Steel Wing',
  protein: 'Protein',
  quick_claw: 'Quick Claw',
  max_revive: 'Max Revive',
  revive: 'Revive',
  max_ether: 'Max Ether',
  ultra_ball: 'Ultra Ball',
  stardust: 'Stardust',
};
const itemPin = (item, origin) => ({
  id: item.uid,
  category: 'item',
  item: item.item,
  hidden: Boolean(item.hidden),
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
    })),
  };
};

// ---------- Zona Safari ----------
const zoneMap = read('maps/safari_zone.json');
// regions[] na ordem do arquivo: Center, North, East, West, faixa de entrada.
const SECTORS = [
  { id: 'center', label: 'Center', pt: 'Setor Central', rect: zoneMap.regions[0] },
  { id: 'north', label: 'North', pt: 'Setor Norte', rect: zoneMap.regions[1] },
  { id: 'east', label: 'East', pt: 'Setor Leste', rect: zoneMap.regions[2] },
  { id: 'west', label: 'West', pt: 'Setor Oeste', rect: zoneMap.regions[3] },
  { id: 'entry', label: 'Entrada', pt: 'Faixa de entrada', rect: zoneMap.regions[4] },
];
const BUILDING_PT = {
  sz_rest_center: [
    'Rest House (Center)',
    'Casa de descanso do setor Central. O interior não tem posição detalhada nos dados do mapa — só a construção e a placa ao lado.',
  ],
  sz_rest_east: [
    'Rest House (East)',
    'Casa de descanso do setor Leste. O interior não tem posição detalhada nos dados do mapa — só a construção e a placa ao lado.',
  ],
  sz_rest_north: [
    'Rest House (North)',
    'Casa de descanso do setor Norte (o Abrigo Norte do túnel para o Vale). O interior não tem posição detalhada nos dados do mapa — só a construção e a placa ao lado.',
  ],
  sz_rest_west: [
    'Rest House (West)',
    'Casa de descanso do setor Oeste. O interior não tem posição detalhada nos dados do mapa — só a construção e a placa ao lado.',
  ],
  sz_secret: [
    'Secret House',
    'A Casa Secreta, objetivo da campanha de exploração da Zona Safari: encontrar rende um prêmio. Fica no extremo oeste, além dos Canais de Pedra.',
  ],
};
// Nome PT + tradução do texto real da placa (o original em inglês vai junto).
const SIGN_PT = {
  SzCenterRest: ['Placa: Rest House', '“REST HOUSE” — casa de descanso.'],
  SzCenterTips: [
    'Placa: dica do treinador',
    '“TRAINER TIPS — Press START to check remaining time.” Dica: aperte START para ver o tempo restante.',
  ],
  SzCenterArea: ['Placa: Center Area', '“CENTER AREA” — setor Central.'],
  SzEastArea: [
    'Placa: Area 1',
    '“AREA 1 — WEST: CENTER AREA”. Área 1 (setor Leste); a oeste fica o setor Central.',
  ],
  SzEastRest: ['Placa: Rest House', '“REST HOUSE” — casa de descanso.'],
  SzEastTips: [
    'Placa: dica do treinador',
    '“TRAINER TIPS — The remaining time declines only while you walk.” Dica: o tempo restante só diminui enquanto você anda.',
  ],
  SzNorthTips1: [
    'Placa: dica do treinador',
    '“TRAINER TIPS — The SECRET HOUSE is still ahead.” Dica: a Casa Secreta ainda está adiante.',
  ],
  SzNorthArea: ['Placa: Area 2', '“AREA 2” — Área 2 (setor Norte).'],
  SzNorthTips2: [
    'Placa: dica do treinador',
    '“TRAINER TIPS — POKéMON hide in tall grass. Zigzag through grassy areas to flush them out.” Dica: Pokémon se escondem na grama alta; ande em zigue-zague para fazê-los sair.',
  ],
  SzNorthTips3: [
    'Placa: dica do treinador',
    '“TRAINER TIPS — Win a free prize for finding the SECRET HOUSE.” Dica: ganhe um prêmio grátis ao encontrar a Casa Secreta.',
  ],
  SzNorthRest: ['Placa: Rest House', '“REST HOUSE” — casa de descanso.'],
  SzWestNotice: [
    'Placa: aviso de procura',
    '“REQUEST NOTICE — Please find the SAFARI WARDEN’s lost GOLD TEETH. They’re around here somewhere. Reward offered! Contact: WARDEN”. Aviso: encontre os Dentes de Ouro perdidos do guarda do Safári, por aqui por perto; há recompensa.',
  ],
  SzWestTips: [
    'Placa: dica do treinador',
    '“TRAINER TIPS — Zone Exploration Campaign! The Search for the SECRET HOUSE!” Dica: campanha de exploração da zona — a busca pela Casa Secreta.',
  ],
  SzWestArea: [
    'Placa: Area 3',
    '“AREA 3 — EAST: CENTER AREA”. Área 3 (setor Oeste); a leste fica o setor Central.',
  ],
  SzWestRest: ['Placa: Rest House', '“REST HOUSE” — casa de descanso.'],
  SZ_TunelSign: [
    'Placa: túnel para o Vale',
    '“TUNNEL · GREAT CROSSING VALLEY — The SAFARI GAME goes on in the valley. Same steps, same balls.” O jogo do Safári continua no Vale da Grande Travessia, com os mesmos passos e bolas.',
  ],
  SZ_IlhasSign: [
    'Placa: Ilhas de Lama',
    '“MUD ISLANDS — Tracks cross here every day. The mud keeps them for a while.” Ilhas de Lama: pegadas cruzam aqui todo dia e a lama as guarda por um tempo.',
  ],
  SZ_CanaisSign: [
    'Placa: Canais de Pedra',
    '“STONE CHANNELS — Three channels, three gates. Each lever swaps the channels written on it.” Canais de Pedra: três canais, três portões; cada alavanca troca os canais escritos nela. As alavancas e iscas não têm posição nos dados do mapa — só este texto da placa.',
  ],
};
const ARRIVAL_PT = {
  sz_west: ['Chegada do setor Oeste', 'Ponto de chegada nomeado nos dados do jogo (sz_west).'],
  sz_north: ['Chegada do setor Norte', 'Ponto de chegada nomeado nos dados do jogo (sz_north).'],
  sz_east: ['Chegada do setor Leste', 'Ponto de chegada nomeado nos dados do jogo (sz_east).'],
};
const lance = trainers.e4_lance;
const lanceParty = lance.party.map(([species, level]) => `${species} nv. ${level}`).join(', ');

function safariPins(sector) {
  const origin = sector.rect.slice(0, 2);
  const [width, height] = sector.rect.slice(2);
  const pins = [];
  for (const building of zoneMap.buildings) {
    if (!inside(building.pos, origin, width, height)) continue;
    const [name, detail] = BUILDING_PT[building.id];
    pins.push({
      id: building.id,
      category: 'building',
      name,
      pos: rel(building.pos, origin),
      world: building.pos,
      label: building.id === 'sz_secret',
      ...(building.id === 'sz_secret' ? { pt: 'Casa Secreta' } : {}),
      detail,
    });
  }
  for (const sign of zoneMap.signs) {
    // A placa de dica na fronteira Center/North pertence ao North (nome dela).
    const owner = sign.name.startsWith('SzNorth') ? 'north' : null;
    if (owner && owner !== sector.id) continue;
    if (!owner && !inside(sign.pos, origin, width, height)) continue;
    if (owner && !inside(sign.pos, origin, width, height)) continue;
    const [name, detail] = SIGN_PT[sign.name];
    pins.push({
      id: `sign-${sign.name}`,
      category: 'sign',
      name,
      pos: rel(sign.pos, origin),
      world: sign.pos,
      label:
        sign.name === 'SZ_IlhasSign' ||
        sign.name === 'SZ_CanaisSign' ||
        sign.name === 'SZ_TunelSign',
      detail,
    });
  }
  for (const item of zoneMap.items) {
    if (inside(item.pos, origin, width, height)) pins.push(itemPin(item, origin));
  }
  for (const arrival of zoneMap.arrivals) {
    if (!inside(arrival.pos, origin, width, height)) continue;
    const [name, detail] = ARRIVAL_PT[arrival.name];
    pins.push({
      id: arrival.name,
      category: 'entrance',
      name,
      pos: rel(arrival.pos, origin),
      world: arrival.pos,
      detail,
    });
  }
  for (const trainer of zoneMap.trainers) {
    if (!inside(trainer.pos, origin, width, height)) continue;
    pins.push({
      id: 'lance',
      category: 'trainer',
      name: 'Elite Four Lance',
      pos: rel(trainer.pos, origin),
      world: trainer.pos,
      label: true,
      detail: `Encontro pós-Liga (exige ser Campeão) na margem norte do lago do setor Central, com arena marcada nos dados. Equipe: ${lanceParty}.`,
    });
  }
  if (sector.id === 'entry') {
    // Centro do retângulo da região de entrada dos dados do jogo.
    const center = [origin[0] + width / 2, origin[1] + height / 2];
    pins.push({
      id: 'entry-strip',
      category: 'sublocal',
      name: 'Faixa de entrada',
      pos: rel(center, origin),
      world: center,
      label: true,
      detail:
        'Corredor de entrada entre os setores Oeste e Central, delimitado como região própria nos dados do jogo. Não tem itens, placas nem tabela própria — os encontros daqui são os do setor Central.',
    });
  }
  if (sector.id === 'north') {
    const mouth = zoneMap.props.find((p) => /cave_mouth/.test(p.model));
    pins.push({
      id: 'vale-tunnel',
      category: 'entrance',
      name: 'Túnel para o Vale da Grande Travessia',
      pos: rel(mouth.pos, origin),
      world: mouth.pos,
      label: true,
      pt: 'Túnel p/ o Vale',
      detail:
        'Boca do túnel no extremo norte, ao lado da Rest House: leva ao Vale da Grande Travessia, onde o jogo do Safári continua.',
    });
  }
  return pins;
}

const safariZone = {
  id: 'safari',
  name: 'Safari Zone',
  pt: 'Zona Safari',
  theme: 'safari',
  unit: 'setor',
  intro:
    'A Zona Safari setor por setor, desenhada da geometria do jogo: lagoas e grama alta, as 4 Rest Houses e a Casa Secreta, placas com o texto real, itens e o Lance pós-Liga. Toque num pino para ver o que há ali; a camada de área de encontro mostra as zonas de spawn de cada setor.',
  note: 'As alavancas/iscas dos Canais de Pedra e os interiores das Rest Houses não têm posição nos dados do mapa — aparecem só no texto das placas, sem pino inventado. Entradas marcadas “nadando” são dos lagos de cada setor.',
  defaultFloor: 'center',
  defaultPin: 'lance',
  floors: SECTORS.map((sector) => {
    const origin = sector.rect.slice(0, 2);
    const [width, height] = sector.rect.slice(2);
    return {
      id: sector.id,
      label: sector.label,
      pt: sector.pt,
      origin,
      width,
      height,
      art: artOf(zoneMap, origin, width, height),
      habitat: habitatOf(zoneMap, origin, width, height),
      pins: safariPins(sector),
    };
  }),
  tables: {
    safari_center: table('safari_center', 'Setor Central (Center)', 'center'),
    safari_north: table('safari_north', 'Setor Norte (North)', 'north'),
    safari_east: table('safari_east', 'Setor Leste (East)', 'east'),
    safari_west: table('safari_west', 'Setor Oeste (West)', 'west'),
  },
};

// ---------- Vale da Grande Travessia ----------
const valeMap = read('maps/safari_vale.json');
const valeOrigin = valeMap.rect.slice(0, 2);
const [valeWidth, valeHeight] = valeMap.rect.slice(2);
const VALE_ARRIVALS = {
  sv_tunel: [
    'Túnel (volta ao Abrigo Norte)',
    'Chegada pelo túnel, no sudeste do Vale: volta para a Rest House do setor Norte da Zona Safari.',
  ],
  sv_lagoa: [
    'Lagoa do norte',
    'Chegada nomeada na lagoa do norte, onde o Dragonair nada (tabela do brejo).',
  ],
  sv_estacao: [
    'Estação de Pesquisa',
    'Chegada nomeada na Estação de Pesquisa, no sul do Vale, onde fica a Pesquisadora Lina.',
  ],
  sv_mirante: [
    'Mirante Alto',
    'Chegada nomeada no Mirante Alto, o platô elevado do leste do Vale.',
  ],
  sv_planicie: [
    'Planície da Grande Travessia',
    'Chegada nomeada no meio da planície, perto da placa da manada.',
  ],
  sv_cachoeira: ['Cachoeira', 'Chegada nomeada junto ao curso de água do brejo, no oeste do Vale.'],
};
const valePins = [];
for (const arrival of valeMap.arrivals) {
  const [name, detail] = VALE_ARRIVALS[arrival.name];
  valePins.push({
    id: arrival.name,
    category: 'entrance',
    name,
    pos: rel(arrival.pos, valeOrigin),
    world: arrival.pos,
    label: arrival.name === 'sv_mirante',
    detail,
  });
}
for (const npc of valeMap.npcs) {
  valePins.push({
    id: 'lina',
    category: 'npc',
    name: 'Pesquisadora Lina',
    pos: rel(npc.pos, valeOrigin),
    world: npc.pos,
    label: true,
    detail:
      'Pesquisadora da Estação de Pesquisa, no sul do Vale (nome bilíngue nos dados: Researcher Lina / Pesquisadora Lina).',
  });
}
for (const sign of valeMap.signs) {
  // Placas bilíngues nos dados: [inglês, português] por linha.
  const ptLines = sign.lines.map((line) => (Array.isArray(line) ? line[1] : line));
  const enLines = sign.lines.map((line) => (Array.isArray(line) ? line[0] : line));
  valePins.push({
    id: `sign-${sign.name}`,
    category: 'sign',
    name: `Placa: ${ptLines[0].replace(/\n/g, ' ')}`,
    pos: rel(sign.pos, valeOrigin),
    world: sign.pos,
    detail: `${ptLines.join(' — ')} (original: “${enLines.join(' — ')}”).`,
  });
}
for (const item of valeMap.items) valePins.push(itemPin(item, valeOrigin));

const safariVale = {
  id: 'safari-vale',
  name: 'Safari Vale',
  pt: 'Vale da Grande Travessia',
  theme: 'vale',
  unit: 'área',
  intro:
    'O Vale da Grande Travessia inteiro, desenhado da geometria do jogo: Estação de Pesquisa e Pesquisadora Lina ao sul, Mirante Alto a leste, o leito seco da manada ao norte e o brejo a oeste, com a lagoa do Dragonair. Os botões de encontro destacam no desenho as zonas de spawn da planície, do brejo e da manada.',
  note: 'A manada cruza o leito seco do norte em bandos (Doduo, Tauros e Rhyhorn, com o tamanho do bando na tabela). Entradas marcadas “nadando” são das águas do brejo e da lagoa.',
  defaultFloor: 'vale',
  defaultPin: 'lina',
  floors: [
    {
      id: 'vale',
      label: 'Vale',
      pt: 'Vale inteiro',
      origin: valeOrigin,
      width: valeWidth,
      height: valeHeight,
      art: artOf(valeMap, valeOrigin, valeWidth, valeHeight),
      habitat: habitatOf(valeMap, valeOrigin, valeWidth, valeHeight),
      pins: valePins,
    },
  ],
  tables: {
    safari_vale_planicie: table('safari_vale_planicie', 'Planície da Grande Travessia', 'vale'),
    safari_vale_brejo: table('safari_vale_brejo', 'Brejo baixo (e lagoa)', 'vale'),
    safari_vale_manada: table(
      'safari_vale_manada',
      'Manada do leito seco',
      'vale',
      'Bandos que cruzam o leito seco do norte: o tamanho do bando vem na tabela do jogo.',
    ),
  },
};

const out = {
  version: 'PUE 1.0.9',
  source:
    'data/maps/safari_zone.json, data/maps/safari_vale.json, data/encounters/safari_*.json e data/trainers.json do PUE 1.0.9',
  zones: { safari: safariZone, 'safari-vale': safariVale },
};
writeFileSync(
  new URL('../src/data/safari-inner-maps.json', import.meta.url),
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
