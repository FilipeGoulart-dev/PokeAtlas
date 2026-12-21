// Gera src/data/city-inner-maps.json (mapas internos do lote 11:
// Pallet Town, Viridian City, Pewter City e Cerulean City — um mapa
// inteiro por área da cidade) a partir dos arquivos do Pokémon
// Ultimate Evolved 1.0.11, somente leitura.
//
// Uso: PUE_DATA_DIR=/caminho/para/JogoExtraido/data node scripts/build-city-inner-maps.mjs
//
// Fontes (nada de posição inventada):
// - data/maps/pallet_town.json (146×40), viridian_city.json (148×90),
//   pewter_city.json (96×124) e cerulean_city.json (178×121):
//   construções com footprint/porta, NPCs, placas com o texto real,
//   itens (incl. escondidos), treinadores, chegadas nomeadas, ruas e
//   calçadas (paths/paving/courts), água, grama alta, planaltos,
//   cercas, pontes, árvores, props marcantes e spawn zones de cada
//   tabela. Pallet Woods fica fora, por decisão do Filipe: a cidade de
//   Pallet entra, o bosque não.
// - data/encounters/<tabela>.json por área/horário (gramados, bosques
//   urbanos, lagoas, lago, canal, juncos, jardim das marés e pedreira);
// - data/trainers.json: equipes dos treinadores de cada cidade.
// Coordenadas de mundo com y para o sul (norte = y menor): conversão
// direta, só subtrai a origem do recorte da área. Construções sem
// footprint nos dados (casas/lab de Pallet, ginásio/loja/centro de
// Pewter) entram no desenho com retângulo aproximado ao redor da
// posição real — o pino fica na coordenada dos arquivos. Interiores
// não têm coordenada neste dataset: o pino da construção marca a
// porta/posição real e o detalhe diz isso com honestidade, sem pino
// inventado dentro do prédio. NPCs sem falas nesses arquivos entram
// só com nome/posição; NPCs de rotina entram na posição inicial dos
// dados, com o acompanhante quando existe.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { readFileSync } from 'node:fs';

const dataDir = process.env.PUE_DATA_DIR;
if (!dataDir) {
  console.error('Defina PUE_DATA_DIR para a pasta data/ do jogo extraído.');
  process.exit(1);
}
const read = (rel) => JSON.parse(readFileSync(join(dataDir, rel), 'utf8'));
const trainers = read('trainers.json');
const r1 = (n) => Math.round(n * 10) / 10;
const rel = (pos, origin) => [r1(pos[0] - origin[0]), r1(pos[1] - origin[1])];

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

// Arte da cidade: só geometria real do arquivo do mapa, recortada ao
// retângulo da área (Modelo 1 pintado, adaptado a cidade: gramados,
// ruas e calçadas de pedra, telhados, fontes e postes).
function artOf(map, origin, width, height) {
  const grass = (map.tall_grass ?? []).map((g) => [
    g.pos[0] - g.size[0] / 2,
    g.pos[1] - g.size[1] / 2,
    g.size[0],
    g.size[1],
  ]);
  // Props marcantes posicionados — grama baixa, flores em lote e
  // arbustos de fruta em massa ficam fora (os canteiros entram como
  // flores); fontes, bancas, postes e marcos entram no desenho.
  const propKind = (model) =>
    /fountain/.test(model)
      ? 'fountain'
      : /market_stall|market_sign/.test(model)
        ? 'stall'
        : /lamp/.test(model)
          ? 'lamp'
          : /lighthouse|windmill|monument|pillar/.test(model)
            ? 'column'
            : /rock_large|rock_tall|rock-arch|boulder|roccia/.test(model)
              ? 'rock'
              : /tronco|stump|bench|barricade|crate|barrel|cone|planter|mailbox/.test(model)
                ? 'log'
                : null;
  return {
    // Ruas, calçadas e praças reais: paths + paving + courts. A
    // calçada fina gerada (urban_generated) entra junto: é a pedra
    // das ruas nos dados.
    paths: clipAll(
      [
        ...map.paths,
        ...(map.paving ?? []).map((p) => p.rect),
        ...(map.courts ?? []).map((c) => c.rect),
      ],
      origin,
      width,
      height,
    ),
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
    sand: [],
    buildings: map.buildings
      .map((b) => clip(b.footprint ?? [b.pos[0] - 3, b.pos[1] - 2.25, 6, 4.5], origin, width, height))
      .filter(Boolean),
    walls: clipAll(
      (map.walls ?? []).map((rect) => rect.slice(0, 4)),
      origin,
      width,
      height,
    ),
    trees: map.trees
      .filter((t) => inside(t.pos, origin, width, height))
      .map((t) => rel(t.pos, origin)),
    flowers: [
      ...(map.flower_beds ?? []).map((f) => f.center),
      ...(map.flower_patches ?? []).map((f) => f.center),
    ]
      .filter((center) => inside(center, origin, width, height))
      .map((center) => rel(center, origin)),
    fences: [
      ...(map.fences ?? []).map((f) => [f.from, f.to]),
      ...(map.garden_walls ?? []).flatMap((wall) => wall.segments ?? []),
    ]
      .filter(
        ([from, to]) => inside(from, origin, width, height) || inside(to, origin, width, height),
      )
      .map(([from, to]) => [rel(from, origin), rel(to, origin)]),
    props: map.props
      .filter((p) => p.model && inside(p.pos, origin, width, height))
      .map((p) => ({ kind: propKind(p.model), pos: rel(p.pos, origin) }))
      .filter((p) => p.kind),
  };
}

const habitatOf = (map, origin, width, height) =>
  map.spawn_zones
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

const ITEM_NAMES = {
  potion: 'Potion',
  super_potion: 'Super Potion',
  ether: 'Ether',
  poke_ball: 'Poké Ball',
  great_ball: 'Great Ball',
  rare_candy: 'Rare Candy',
  revive: 'Revive',
  hard_stone: 'Hard Stone',
  stardust: 'Stardust',
  big_pearl: 'Big Pearl',
  pearl: 'Pearl',
  net_ball: 'Net Ball',
  fresh_water: 'Fresh Water',
};
const itemPins = (map, origin) =>
  map.items.map((item) => ({
    id: item.uid,
    category: 'item',
    name: `${ITEM_NAMES[item.item] ?? item.item}${item.count > 1 ? ` ×${item.count}` : ''}`,
    pos: rel(item.pos, origin),
    world: item.pos,
    detail: item.hidden ? 'Item escondido no chão.' : 'Item visível no chão.',
  }));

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

// Placas das cidades trazem o texto em inglês nos dados: o pino cita o
// texto real da placa, sem tradução inventada.
const signPins = (map, origin) =>
  map.signs.map((sign) => {
    const lines = sign.lines.map((line) => (Array.isArray(line) ? line[0] : line));
    return {
      id: `sign-${sign.name}`,
      category: 'sign',
      name: `Placa: ${lines[0].replace(/\n/g, ' ')}`,
      pos: rel(sign.pos, origin),
      world: sign.pos,
      detail: `Texto da placa: “${lines.join(' — ').replace(/\n/g, ' ')}”.`,
    };
  });

const trainerPins = (map, origin, labels) =>
  map.trainers.map((trainer) => {
    const data = trainers[trainer.id];
    const party = data.party.map(([species, level]) => `${species} nv. ${level}`).join(', ');
    const label = labels[trainer.id] ?? {};
    return {
      id: trainer.id,
      category: 'trainer',
      name: label.name ?? data.name ?? trainer.id,
      ...(label.pt ? { pt: label.pt } : {}),
      pos: rel(trainer.pos, origin),
      world: trainer.pos,
      detail: `${label.where ?? 'Treinador nesta posição.'} Equipe: ${party}.`,
    };
  });

// Todas as construções dos dados entram como pino na posição real.
// O interior não tem coordenada neste dataset: o detalhe rotula isso
// e a porta é a posição do prédio nos arquivos.
const buildingPins = (map, origin, labels) =>
  map.buildings.map((building) => {
    const label = labels[building.id] ?? {};
    const locked = building.door?.locked_lines?.length
      ? ` Porta trancada em parte da história: “${building.door.locked_lines[0]}”`
      : '';
    return {
      id: building.id,
      category: 'building',
      name: label.name ?? 'House',
      pt: label.pt ?? 'Casa',
      ...(label.label ? { label: true } : {}),
      pos: rel(building.pos, origin),
      world: building.pos,
      detail:
        (label.detail ??
          'Casa da cidade nesta posição, com interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.') +
        locked,
    };
  });

const slug = (name) =>
  name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

// Todos os NPCs dos dados entram na posição inicial deles. Detalhe
// curado quando há; senão, só o que os dados dizem (loja, rotina com
// acompanhante, condição de história), sem fala inventada.
const npcPins = (map, origin, details) =>
  map.npcs.map((npc, index) => {
    const key = `${npc.name}@${npc.pos[0]},${npc.pos[1]}`;
    let detail = details[key] ?? details[npc.name];
    if (!detail) {
      if (npc.shop?.includes('berries')) detail = 'Banca de berries da cidade, nesta posição.';
      else if (npc.shop?.includes('ingredients'))
        detail = 'Banca de ingredientes da cidade, nesta posição.';
      else if (npc.follower)
        detail = `Circula por aqui com ${npc.follower.species} nv. ${npc.follower.level} ao lado (posição inicial da rotina nos dados).`;
      else if (npc.routine_stops)
        detail = 'Morador em rotina pela cidade (posição inicial da rotina nos dados).';
      else if (npc.lines?.length) detail = 'NPC da cidade nesta posição.';
      else detail = 'NPC da cidade nesta posição (sem falas nestes arquivos do jogo).';
    }
    if (npc.requires_flag || npc.hidden_by_flag) {
      detail += ' Aparece ou some conforme o progresso da história, segundo os dados.';
    }
    return {
      id: `npc-${slug(npc.name)}-${index}`,
      category: 'npc',
      name: npc.name,
      pos: rel(npc.pos, origin),
      world: npc.pos,
      detail,
    };
  });

const arrivalPin = (map, origin, arrivalName, name, pt, detail, category = 'entrance') => {
  const arrival = map.arrivals.find((entry) => entry.name === arrivalName);
  return {
    id: arrival.name,
    category,
    name,
    pt,
    ...(category === 'sublocal' ? { label: true } : {}),
    pos: rel(arrival.pos, origin),
    world: arrival.pos,
    detail,
  };
};

const sublocalPin = (origin, id, name, pt, world, detail, tableId) => ({
  id,
  category: 'sublocal',
  name,
  pt,
  pos: rel(world, origin),
  world,
  label: true,
  ...(tableId ? { table: tableId } : {}),
  detail,
});

function zone(mapFile, config) {
  const map = read(`maps/${mapFile}.json`);
  const origin = map.rect.slice(0, 2);
  const allPins = config.pins(map, origin);
  // Um mapa inteiro por área (abas), recortado do retângulo da
  // cidade: cada pino entra na primeira área cujo retângulo contém a
  // posição de mundo dele; arte e spawn zones são recortados por área.
  const floors = config.floors.map((floor) => {
    const floorOrigin = floor.rect.slice(0, 2);
    const [width, height] = floor.rect.slice(2);
    return {
      id: floor.id,
      label: floor.label,
      pt: floor.pt,
      origin: floorOrigin,
      width,
      height,
      art: artOf(map, floorOrigin, width, height),
      habitat: habitatOf(map, floorOrigin, width, height),
      pins: allPins
        .filter((pin) => inside(pin.world, floorOrigin, width, height))
        .map((pin) => ({ ...pin, pos: rel(pin.world, floorOrigin) })),
    };
  });
  const assigned = floors.flatMap((floor) => floor.pins.map((pin) => pin.id));
  const missing = allPins.filter((pin) => !assigned.includes(pin.id));
  if (missing.length) {
    throw new Error(`${config.id}: pinos fora das áreas: ${missing.map((p) => p.id).join(', ')}`);
  }
  const duplicated = assigned.filter((id, i) => assigned.indexOf(id) !== i);
  if (duplicated.length) {
    throw new Error(`${config.id}: pinos duplicados entre áreas: ${duplicated.join(', ')}`);
  }
  return {
    id: config.id,
    name: config.name,
    pt: config.pt,
    theme: 'city',
    unit: 'área',
    intro: config.intro,
    ...(config.note ? { note: config.note } : {}),
    defaultFloor: config.defaultFloor ?? config.floors[0].id,
    defaultPin: config.defaultPin,
    floors,
    tables: config.tables,
  };
}

// ---------- Pallet Town ----------
const pallet = zone('pallet_town', {
  id: 'pallet',
  name: 'Pallet Town',
  pt: 'Pallet Town',
  defaultPin: 'lab',
  floors: [
    { id: 'vila', label: 'Vila', pt: 'Vila de Pallet Town', rect: [-22, -19.5, 48, 40] },
    {
      id: 'vila-leste',
      label: 'Vila leste',
      pt: 'Vila leste, rancho e píer',
      rect: [26, -19.5, 54, 40],
    },
    {
      id: 'farol-e-horta',
      label: 'Farol e horta',
      pt: 'Farol e horta de berries',
      rect: [80, -19.5, 44, 40],
    },
  ],
  intro:
    'Pallet Town inteira, desenhada da geometria do jogo: a vila com a sua casa, a casa do rival e o Laboratório do Professor Oak, a lagoa ao sul e, a leste, a vila leste com o Rancho do Oak, o Píer de Pallet, o farol e a horta de berries. Toque num pino para ver o que há ali; os botões de encontro destacam as zonas de spawn de cada tabela.',
  note: 'Pallet Woods não tem mapa interno, por decisão do Filipe — aqui entra só a cidade. Os interiores (casas e laboratório) não têm coordenada neste mapa: os pinos marcam as construções e as portas delas nas posições reais.',
  pins: (map, origin) => [
    sublocalPin(
      origin,
      'pallet-pond',
      'Pallet Pond',
      'Lagoa de Pallet',
      [-13.5, 14],
      'Lagoa a sudoeste da vila (centro da zona de spawn): nadando aparecem Magikarp, Poliwag, Goldeen, Wooper, Tympole e Chewtle de nv. 2–6.',
      'pond_swim',
    ),
    sublocalPin(
      origin,
      'pallet-groves',
      'Pallet groves',
      'Bosquetes de Pallet',
      [-17, 0.5],
      'Prados e pomares nas bordas da vila (centro de uma das zonas de spawn): de dia Pidgey e Hoppip em bando, Sunkern e Budew; à noite Oddish, Paras e Venonat.',
      'pallet_grove',
    ),
    sublocalPin(
      origin,
      'pallet-lawns',
      'Pallet Town lawns',
      'Gramados de Pallet Town',
      [-7, -15],
      'Gramados da vila (centro de uma das zonas de spawn): de dia Pidgey, Rattata e Spearow em bando; à noite Oddish e Meowth.',
      'pallet_town',
    ),
    arrivalPin(
      map,
      origin,
      'pt_ranch',
      "Oak's Pokémon Ranch",
      'Rancho do Professor Oak',
      'Chegada nomeada do rancho, atrás do laboratório: pastagens largas onde os Pokémon dos treinadores andam soltos, segundo a placa. O Guardião Téo trabalha aqui.',
      'sublocal',
    ),
    arrivalPin(
      map,
      origin,
      'pt_pier',
      'Pallet Pier',
      'Píer de Pallet',
      'Chegada nomeada do píer: olhando para o sul, sobre a água, rumo à Ilha Cinnabar, segundo a placa. O Velho Finn fica por aqui.',
      'sublocal',
    ),
    arrivalPin(
      map,
      origin,
      'pt_farol',
      'Pallet Lighthouse',
      'Farol de Pallet',
      'Chegada nomeada do farol, no platô gramado: a luz guia os barcos vindos de Cinnabar há cinquenta anos, segundo a placa. A Guardiã Iris fica por aqui.',
      'sublocal',
    ),
    arrivalPin(
      map,
      origin,
      'pt_praca_farol',
      'Lighthouse square',
      'Praça do farol',
      'Chegada nomeada da praça pavimentada a oeste do platô do farol.',
      'sublocal',
    ),
    arrivalPin(
      map,
      origin,
      'pt_east_bridge',
      'East bridge',
      'Ponte leste',
      'Ponte de madeira sobre o rio, ligando a vila à vila leste: ao norte o Rancho do Oak, ao sul o Píer de Pallet, segundo a placa.',
    ),
    arrivalPin(
      map,
      origin,
      'pt_north_east',
      'Route 1 · East Trail',
      'Rota 1 · Trilha leste',
      'Saída nordeste da cidade para a trilha leste da Rota 1: ao norte, o Sítio Sol Nascente e o portão leste de Viridian City, segundo a placa.',
    ),
    arrivalPin(
      map,
      origin,
      'start',
      'Start',
      'Ponto de partida',
      'Chegada nomeada do início do jogo, em frente à sua casa.',
    ),
    ...buildingPins(map, origin, {
      player_house: {
        name: "Player's house",
        pt: 'Sua casa',
        label: true,
        detail:
          'A sua casa, a noroeste da vila, com a caixa de correio na frente. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      rival_house: {
        name: "Rival's house",
        pt: 'Casa do rival',
        label: true,
        detail:
          'A casa do rival, a nordeste da vila, com a caixa de correio na frente. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      lab: {
        name: 'Oak Pokémon Research Lab',
        pt: 'Laboratório do Professor Oak',
        label: true,
        detail:
          'O Laboratório de Pesquisa Pokémon do Professor Oak, ao sul da vila, onde os iniciais são escolhidos. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      pt_cottage_west: {
        name: 'East Village cottage (west)',
        pt: 'Chalé oeste da vila leste',
        detail:
          'Chalé da vila leste, entre a ponte e o rancho. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      pt_cottage_east: {
        name: 'East Village cottage (east)',
        pt: 'Chalé leste da vila leste',
        detail:
          'Chalé da vila leste, ao norte do caminho. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      pt_casa_farol: {
        name: 'Lighthouse keeper house',
        pt: 'Casa do farol',
        detail:
          'Casa a oeste do platô do farol. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      pt_casa_horta: {
        name: 'Berry garden house',
        pt: 'Casa da horta',
        detail:
          'Casa ao sul da horta de berries. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
    }),
    ...npcPins(map, origin, {
      Lily: 'Moradora da vila: conta que os Pokémon da cidade são calmos e que a Rota 1, ao norte, tem grama alta cheia de surpresas.',
      'Lab Aide':
        'Assistente do laboratório: estuda como os Pokémon se comportam na natureza — uns fogem, outros avançam — e ensina a soltar os parceiros com as teclas 1 a 6.',
      'Old Man':
        'Velho na saída norte da vila: avisa que quanto mais tempo na grama alta, maior a chance de algo pular em você — e que o caminho evita confusão.',
      'Ranch Keeper Téo': 'Guardião do Rancho do Oak, nesta posição.',
      'Villager Mara': 'Moradora da vila leste, nesta posição.',
      'Old Finn': 'Velho do píer, nesta posição.',
      'Villager Bento': 'Morador da vila leste, nesta posição.',
      'Keeper Iris': 'Guardiã do farol, nesta posição.',
      'Gardener Zeca': 'Jardineiro da horta de berries, nesta posição.',
      'Jogger Bel': 'Corredora da vila leste, nesta posição.',
    }),
    ...signPins(map, origin),
    ...itemPins(map, origin),
  ],
  tables: {
    pallet_town: table('pallet_town', 'Pallet Town (gramados)', 'vila'),
    pallet_grove: table('pallet_grove', 'Pallet Town (bosquetes)', 'vila'),
    pond_swim: table('pond_swim', 'Lagoa de Pallet (nadando)', 'vila'),
  },
});

// ---------- Viridian City ----------
const viridian = zone('viridian_city', {
  id: 'viridian',
  name: 'Viridian City',
  pt: 'Viridian City',
  defaultPin: 'gym',
  floors: [
    { id: 'norte', label: 'Norte', pt: 'Norte de Viridian City', rect: [-44, -195, 88, 49] },
    { id: 'sul', label: 'Sul', pt: 'Sul de Viridian City', rect: [-44, -146, 88, 41] },
    { id: 'leste', label: 'Leste', pt: 'Leste de Viridian City', rect: [44, -195, 60, 90] },
  ],
  intro:
    'Viridian City inteira, desenhada da geometria do jogo: o ginásio sempre fechado e a Escola de Treinadores ao norte, o Centro Pokémon, o Poké Mart, as bancas e o campo de treino ao sul e, a leste, o parque com a lagoa, a quadra de prática, a feira e o bosque. Toque num pino para ver o que há ali; os botões de encontro destacam as zonas de spawn de cada tabela.',
  note: 'Os interiores (ginásio, centro, loja, escola e casas) não têm coordenada neste mapa: os pinos marcam as construções e as portas delas nas posições reais. O velho e a neta na saída norte mudam de posição e de fala depois que você pega a Pokédex, segundo os dados.',
  pins: (map, origin) => [
    sublocalPin(
      origin,
      'viridian-lawns',
      'Viridian City lawns',
      'Gramados de Viridian City',
      [12, -175],
      'Gramados e jardins da cidade (centro de uma das zonas de spawn): de dia Pidgey, Rattata em bando, Pawmi e Lillipup; à noite Oddish em bando, Meowth e Tangela.',
      'viridian_city',
    ),
    sublocalPin(
      origin,
      'viridian-grove',
      'Viridian grove',
      'Bosque de Viridian',
      [-24, -165],
      'Bosque a noroeste e pomares da cidade (centro de uma das zonas de spawn): de dia Pidgey em bando, Ledyba, Pineco e Blipbug; à noite Oddish, Venipede e Tangela.',
      'viridian_grove',
    ),
    arrivalPin(
      map,
      origin,
      'vc_camp',
      'Viridian Training Camp',
      'Campo de treino de Viridian',
      'Chegada nomeada do campo de treino, a leste do centro: bater nos bonecos dá treino de EV de verdade — Rattata e Pidgey dão Velocidade, Nidoran M dá Ataque, segundo o coordenador.',
      'sublocal',
    ),
    arrivalPin(
      map,
      origin,
      'vc_pond',
      'Viridian pond',
      'Lagoa de Viridian',
      'Chegada nomeada da lagoa a sudoeste: nadando aparecem Poliwag, Magikarp, Goldeen, Marill e, à noite, Wooper.',
      'sublocal',
    ),
    arrivalPin(
      map,
      origin,
      'vc_east_park',
      'Viridian Park',
      'Parque de Viridian',
      'Chegada nomeada do parque do leste: não alimente os Psyduck, eles nunca param de pedir, segundo a placa.',
      'sublocal',
    ),
    arrivalPin(
      map,
      origin,
      'vc_east_market',
      'East market',
      'Feira do leste',
      'Chegada nomeada da feira do leste, com as bancas da vendedora de berries, do balconista Davi e da barraca do viajante.',
      'sublocal',
    ),
    arrivalPin(
      map,
      origin,
      'vc_north',
      'Route 2',
      'Rota 2',
      'Saída norte da cidade para a Rota 2, rumo a Pewter City.',
    ),
    arrivalPin(
      map,
      origin,
      'vc_south',
      'Route 1',
      'Rota 1',
      'Saída sul da cidade para a Rota 1, rumo a Pallet Town.',
    ),
    arrivalPin(
      map,
      origin,
      'vc_west',
      'Route 22',
      'Rota 22',
      'Saída oeste da cidade para a Rota 22, rumo à Liga Pokémon.',
    ),
    arrivalPin(
      map,
      origin,
      'vc_east_gate',
      'East gate',
      'Portão leste',
      'Chegada nomeada do portão leste, com o atendente do portão.',
    ),
    ...buildingPins(map, origin, {
      pokecenter: {
        name: 'Pokémon Center',
        pt: 'Centro Pokémon',
        label: true,
        detail:
          'Centro Pokémon ao sul da cidade: cura a equipe e enche o PP dos golpes. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      pokemart: {
        name: 'Poké Mart',
        pt: 'Poké Mart',
        label: true,
        detail:
          'Poké Mart no centro da cidade. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      gym: {
        name: 'Viridian Gym',
        pt: 'Ginásio de Viridian',
        label: true,
        detail:
          'Ginásio de Viridian, sempre fechado — ninguém sabe quem é o líder, segundo o velho na frente. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      trainer_school: {
        name: 'Trainer School',
        pt: 'Escola de Treinadores',
        label: true,
        detail:
          'Escola de Treinadores, onde os alunos estudam vantagens de tipo. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      house: { name: 'House', pt: 'Casa ao norte' },
      vcl_cafe: {
        name: 'East café',
        pt: 'Café do leste',
        label: true,
        detail:
          'Café do leste da cidade. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      vcl_casa_rosa: { name: 'Pink house', pt: 'Casa rosa do leste' },
      vcl_casa_sul: { name: 'South house (east)', pt: 'Casa sul do leste' },
      vcl_casa_norte_1: { name: 'North house 1 (east)', pt: 'Casa norte 1 do leste' },
      vcl_casa_norte_2: { name: 'North house 2 (east)', pt: 'Casa norte 2 do leste' },
      vcl_casa_norte_3: { name: 'North house 3 (east)', pt: 'Casa norte 3 do leste' },
    }),
    ...trainerPins(map, origin, {
      pue_vcl_trainee_duda: {
        name: 'Trainee Duda',
        pt: 'Aprendiz Duda',
        where:
          'Treinadora da quadra de prática do leste: a quadra é para praticar, então pratique com ela.',
      },
      pue_vcl_trainee_ravi: {
        name: 'Trainee Ravi',
        pt: 'Aprendiz Ravi',
        where:
          'Treinador da quadra de prática do leste: já venceu todo mundo na quadra, menos a treinadora.',
      },
    }),
    ...npcPins(map, origin, {
      'Old Man@0,-190.5':
        'Velho deitado na saída norte, antes do café: proíbe a passagem, dizendo que é propriedade privada.',
      'Girl@4.5,-189.5': 'Neta do velho da saída norte: pede desculpas, ele ainda não tomou café.',
      'Old Man@-5,-189':
        'O velho da saída norte, já com café: explica a Pokédex e se oferece para mostrar como capturar um Pokémon.',
      'Girl@-7,-189':
        'Neta do velho: faz compras em Pewter City de vez em quando, pela trilha sinuosa da Floresta de Viridian.',
      'Old Man@19.3,-159.4':
        'Velho na frente do ginásio: o ginásio está sempre fechado e ele se pergunta quem é o líder.',
      'Fat Man':
        'Homem cochilando ao sol a oeste: sonhou com um Drowzee comendo o sonho dele (evento do tutor de Dream Eater nos dados).',
      'Camp Coordinator':
        'Coordenador do campo de treino: explica os bonecos de EV — Rattata e Pidgey dão Velocidade, Nidoran M dá Ataque — e que o boneco acompanha o nível do seu Pokémon.',
      'Trainee Mia':
        'Aprendiz do campo de treino: explica o PP dos golpes e a recuperação ao andar e no Centro Pokémon.',
      'Camper Leo':
        'Acampante do campo de treino: conta como um Pidgey selvagem se comporta e o que machuca ele.',
      'Hiker Bo':
        'Montanhista do campo de treino: explica fôlego, corrida, salto e Pokémon cambaleante.',
      'Youngster Sam':
        'Jovem do campo de treino: explica lutar com dois Pokémon ao mesmo tempo na batalha selvagem.',
      'Student Vera':
        'Estudante do campo de treino: resume o ciclo Água–Fogo–Grama e manda conferir os tipos do oponente.',
      'Gate Attendant': 'Atendente do portão leste, nesta posição.',
      'Coach Maya': 'Treinadora Maya, da quadra de prática do leste.',
      'Little Bia': 'Pequena Bia, no parque do leste.',
      'Old Lady': 'Velha senhora do leste, nesta posição.',
      'Berry Seller': 'Vendedora de berries da feira do leste.',
      'Clerk Davi': 'Balconista Davi, da feira do leste.',
      "Traveler's Stall": 'Barraca do viajante, na feira do leste.',
      'Granny Rosa': 'Vó Rosa, do leste, nesta posição.',
      Backpacker: 'Mochileiro no Marco do Viajante, ao norte do leste.',
    }),
    ...signPins(map, origin),
    ...itemPins(map, origin),
  ],
  tables: {
    viridian_city: table('viridian_city', 'Viridian City (gramados)', 'norte'),
    viridian_grove: table('viridian_grove', 'Viridian City (bosque e pomares)', 'norte'),
    viridian_pond: table('viridian_pond', 'Lagoa de Viridian (nadando)', 'sul'),
    pond_swim: table('pond_swim', 'Lago do leste (nadando)', 'leste'),
  },
});

// ---------- Pewter City ----------
const pewter = zone('pewter_city', {
  id: 'pewter',
  name: 'Pewter City',
  pt: 'Pewter City',
  defaultFloor: 'centro',
  defaultPin: 'gym',
  floors: [
    { id: 'norte', label: 'Norte', pt: 'Norte de Pewter City', rect: [-48, -507, 96, 52] },
    { id: 'centro', label: 'Centro', pt: 'Centro de Pewter City', rect: [-48, -455, 96, 42] },
    { id: 'sul', label: 'Sul', pt: 'Sul de Pewter City', rect: [-48, -413, 96, 30] },
  ],
  intro:
    'Pewter City inteira, desenhada da geometria do jogo: ao norte a Pedreira Velha, o monumento aos cortadores de pedra, a horta de pedra e o observatório; no centro o Museu de Ciências, o ginásio do Brock, o Poké Mart e o Centro Pokémon; ao sul o campo de treino e os gramados da entrada. Toque num pino para ver o que há ali; os botões de encontro destacam as zonas de spawn de cada tabela.',
  note: 'Os interiores (museu, ginásio, centro, loja e casas) não têm coordenada neste mapa: os pinos marcam as construções e as portas delas nas posições reais. A saída leste para a Rota 3 só abre com a Insígnia da Rocha, segundo os dados.',
  pins: (map, origin) => [
    sublocalPin(
      origin,
      'pewter-lawns',
      'Pewter City lawns',
      'Gramados de Pewter City',
      [-15, -395],
      'Gramados da entrada e das bordas da cidade (centro de uma das zonas de spawn): de dia Geodude e Pidgey em bando e Sandshrew; à noite Meowth e Koffing em bando.',
      'pewter_city',
    ),
    sublocalPin(
      origin,
      'pewter-grove',
      'Pewter grove',
      'Bosque e jardim de Pewter',
      [20, -457],
      'Árvores e jardim de flores ao norte do centro (centro da zona de spawn): de dia Caterpie, Weedle, Pidgey e Nincada; à noite Oddish e Zubat — e um Ditto raro a qualquer hora.',
      'pewter_grove',
    ),
    arrivalPin(
      map,
      origin,
      'pw_quarry',
      'Old Quarry',
      'Pedreira Velha',
      'Chegada nomeada da pedreira, a noroeste: bata num veio para abri-lo — algumas pedras revidam, segundo a placa. O Mestre Baltazar fica por aqui.',
      'sublocal',
    ),
    arrivalPin(
      map,
      origin,
      'pw_observatory',
      'Pewter Observatory',
      'Observatório de Pewter',
      'Chegada nomeada do observatório, no platô a nordeste: aberto em noites limpas — não alimente as histórias de Clefairy do astrônomo, segundo a placa.',
      'sublocal',
    ),
    arrivalPin(
      map,
      origin,
      'pw_north_plaza',
      'North plaza',
      'Praça norte',
      'Chegada nomeada da praça norte, junto ao monumento aos cortadores de pedra: “cortaram a montanha até virar cidade e só pediram sombra”.',
      'sublocal',
    ),
    arrivalPin(
      map,
      origin,
      'pw_camp',
      'Pewter Training Camp',
      'Campo de treino de Pewter',
      'Chegada nomeada do campo de treino, a sudoeste: Geodude dá Defesa, Ekans Ataque e Zubat Velocidade nos bonecos de EV, segundo o Hank.',
      'sublocal',
    ),
    arrivalPin(
      map,
      origin,
      'pw_west_gate',
      'West Gate',
      'Portão oeste',
      'Portão oeste da cidade: a oeste ficam o Bosque Antigo e a Floresta de Viridian, segundo a placa.',
    ),
    arrivalPin(
      map,
      origin,
      'pw_east',
      'Route 3',
      'Rota 3',
      'Saída leste da cidade para a Rota 3 — só com a Insígnia da Rocha, segundo o Evan.',
    ),
    arrivalPin(
      map,
      origin,
      'pw_south',
      'Route 2',
      'Rota 2',
      'Saída sul da cidade para a Rota 2, rumo à Floresta de Viridian.',
    ),
    ...buildingPins(map, origin, {
      museum: {
        name: 'Pewter Museum of Science',
        pt: 'Museu de Ciências de Pewter',
        detail:
          'Museu de Ciências, com os fósseis em exibição — a entrada é paga, mas vale a pena, segundo o Edwin. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      gym: {
        name: 'Pewter Gym',
        pt: 'Ginásio de Pewter',
        label: true,
        detail:
          'Ginásio de Pewter, do líder Brock, o treinador sólido como pedra, de Pokémon do tipo Pedra. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      pokemart: {
        name: 'Poké Mart',
        pt: 'Poké Mart',
        label: true,
        detail:
          'Poké Mart ao lado do ginásio. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      pokecenter: {
        name: 'Pokémon Center',
        pt: 'Centro Pokémon',
        label: true,
        detail:
          'Centro Pokémon ao sul do centro: cura a equipe e os status. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      house1: { name: 'House', pt: 'Casa a oeste do centro' },
      house2: { name: 'House', pt: 'Casa ao lado do museu' },
      pwn_casa_canteiro: { name: 'Stone Garden house', pt: 'Casa da horta de pedra' },
      pwn_casa_serra: { name: 'Sierra house', pt: 'Casa da serra' },
      pwn_observatorio: {
        name: 'Observatory house',
        pt: 'Casa do observatório',
        label: true,
        detail:
          'Casa do observatório, no platô a nordeste. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
    }),
    ...trainerPins(map, origin, {
      pue_pwn_hiker_cid: {
        name: 'Hiker Cid',
        pt: 'Montanhista Cid',
        where:
          'Treinador da Pedreira Velha: toda pedra de Pewter saiu daquele buraco, e ele carregou metade.',
      },
    }),
    ...npcPins(map, origin, {
      Milo: 'Vendedor da banca de berries, a oeste do ginásio.',
      Otto: 'Vendedor da banca de ingredientes, a oeste do ginásio.',
      Evan: 'Guarda da saída leste: sem a Insígnia da Rocha não se vai para a Rota 3 — vença o Brock e volte.',
      Hank: 'Responsável pelo campo de treino: explica os bonecos de EV — Geodude Defesa, Ekans Ataque, Zubat Velocidade.',
      Ray: 'Treinador do campo de treino: explica como fugir de batalha selvagem pelo menu de pausa.',
      June: 'Treinadora do campo de treino: explica o disco no chão dos golpes de terra e o salto para escapar.',
      Gil: 'Treinador do campo de treino: explica queimadura, paralisia, sono e a cura no Centro Pokémon.',
      Ned: 'Treinador do campo de treino: explica golpes que baixam status, como Growl, e que eles acumulam.',
      'Stall Helper Nina': 'Ajudante da banca, a oeste do ginásio.',
      'Guide Rui': 'Guia Rui, perto do museu.',
      'Museum Porter': 'Porteiro do museu, na frente dele.',
      'Hiker Bruno': 'Montanhista Bruno, a leste do centro.',
      'Master Baltazar': 'Mestre Baltazar, na Pedreira Velha.',
      'Stargazer Dino': 'Observador de estrelas Dino, junto ao observatório.',
    }),
    ...signPins(map, origin),
    ...itemPins(map, origin),
  ],
  tables: {
    pewter_city: table('pewter_city', 'Pewter City (gramados)', 'sul'),
    pewter_grove: table('pewter_grove', 'Pewter City (bosque e jardim)', 'norte'),
    pewter_pedreira: table('pewter_pedreira', 'Pedreira Velha', 'norte'),
    pewter_pedreira_horda: table('pewter_pedreira_horda', 'Chão da pedreira (bandos)', 'norte'),
  },
});

// ---------- Cerulean City ----------
const cerulean = zone('cerulean_city', {
  id: 'cerulean',
  name: 'Cerulean City',
  pt: 'Cerulean City',
  defaultFloor: 'centro-norte',
  defaultPin: 'gym',
  floors: [
    {
      id: 'margem-oeste-norte',
      label: 'Lago e caverna',
      pt: 'Lago e Caverna de Cerulean',
      rect: [408, -466, 44, 61],
    },
    {
      id: 'margem-oeste-sul',
      label: 'Margem oeste sul',
      pt: 'Margem oeste sul de Cerulean',
      rect: [380, -405, 72, 60],
    },
    {
      id: 'centro-norte',
      label: 'Centro norte',
      pt: 'Centro norte de Cerulean City',
      rect: [452, -466, 62, 61],
    },
    {
      id: 'centro-sul',
      label: 'Centro sul',
      pt: 'Centro sul de Cerulean City',
      rect: [452, -405, 62, 60],
    },
    { id: 'leste', label: 'Leste', pt: 'Leste de Cerulean City', rect: [514, -466, 44, 121] },
  ],
  intro:
    'Cerulean City inteira, desenhada da geometria do jogo: a margem oeste com o canal dos barcos, o Largo do Cais, o clube de remo, a peixaria, o passeio ribeirinho e o Jardim das Marés; o centro com o ginásio da Misty, o Centro Pokémon, o Poké Mart, a loja de bicicletas e o campo de treino na água; e o leste com o bosque e o portão para a Rota 9. Toque num pino para ver o que há ali; os botões de encontro destacam as zonas de spawn de cada tabela.',
  note: 'Os interiores (ginásio, centro, loja, bicicletaria e casas) não têm coordenada neste mapa: os pinos marcam as construções e as portas delas nas posições reais. A Caverna de Cerulean, a noroeste, só abre depois da Liga e do encontro com o Blaine, segundo os dados; a saída leste para a Rota 9 pede a Insígnia da Cascata.',
  pins: (map, origin) => [
    sublocalPin(
      origin,
      'cerulean-lawns',
      'Cerulean City lawns',
      'Gramados de Cerulean City',
      [490, -409],
      'Gramados e jardins ribeirinhos ao sul do centro (centro de uma das zonas de spawn): de dia Pidgey que foge e Rattata; à noite Meowth, Oddish e Drowzee.',
      'cerulean_city',
    ),
    sublocalPin(
      origin,
      'cerulean-east-wood',
      'East Wood',
      'Bosque do leste',
      [519, -412],
      'Bosque e quintal do Slowbro a leste (centro de uma das zonas de spawn): de dia Bellsprout, Pidgey, Metapod e Kakuna; à noite Venonat e Oddish.',
      'cerulean_grove',
    ),
    sublocalPin(
      origin,
      'cerulean-lake',
      'Cerulean Lake',
      'Lago de Cerulean',
      [444, -450],
      'Lago a noroeste do centro (centro da zona de spawn): nadando aparecem Magikarp, Poliwag, Goldeen e Dewpider.',
      'cerulean_lake',
    ),
    arrivalPin(
      map,
      origin,
      'ce_west_bank_square',
      'Quay Square',
      'Largo do Cais',
      'Chegada nomeada do Largo do Cais, na margem oeste: ao norte a fileira dos galpões de barco, a leste a Ponte do Cais e ao sul o passeio ribeirinho, segundo a placa.',
      'sublocal',
    ),
    arrivalPin(
      map,
      origin,
      'ce_west_bank_canal',
      'Boat Canal',
      'Canal dos barcos',
      'Chegada nomeada do canal dos barcos: o concurso da margem oeste, com o Juiz Maré, premia a melhor captura de tipo Água em 3 minutos, segundo a placa.',
      'sublocal',
    ),
    arrivalPin(
      map,
      origin,
      'ce_west_bank_walk',
      'Riverside Walk',
      'Passeio ribeirinho',
      'Chegada nomeada do passeio ribeirinho: a melhor vista do rio em Cerulean, segundo a placa.',
      'sublocal',
    ),
    arrivalPin(
      map,
      origin,
      'ce_west_bank_garden',
      'Tide Garden',
      'Jardim das Marés',
      'Chegada nomeada do Jardim das Marés, clareira secreta ao sul da margem oeste: Bellsprout, Budew e Marill de dia, Azurill e um Eevee raro a qualquer hora, Oddish à noite.',
      'sublocal',
    ),
    arrivalPin(
      map,
      origin,
      'ce_camp',
      'Cerulean Training Camp',
      'Campo de treino de Cerulean',
      'Chegada nomeada do campo de treino na água, ao sul do centro: Psyduck e Horsea treinam Ataque Especial, Poliwag e Staryu Velocidade, Goldeen Ataque e Shellder Defesa, segundo a coordenadora.',
      'sublocal',
    ),
    arrivalPin(
      map,
      origin,
      'ce_north',
      'Route 24',
      'Rota 24',
      'Saída norte da cidade para a Rota 24 e a Ponte Nugget, rumo à Rota 25 e ao Cabo de Cerulean.',
    ),
    arrivalPin(
      map,
      origin,
      'ce_west',
      'Route 4',
      'Rota 4',
      'Saída oeste do centro para a Rota 4 e o Mt. Moon, pela ponte sobre o rio.',
    ),
    arrivalPin(
      map,
      origin,
      'ce_south',
      'Route 5',
      'Rota 5',
      'Saída sul da cidade para a Rota 5, rumo a Saffron City — fechada até o TM roubado aparecer, segundo o oficial.',
    ),
    arrivalPin(
      map,
      origin,
      'ce_pocket',
      'East pocket',
      'Bolsão do leste',
      'Chegada nomeada do bolsão a nordeste, atrás da crista: a Equipe Rocket se esconde por aqui, segundo os dados.',
    ),
    {
      id: 'cerulean_cave',
      category: 'entrance',
      name: 'Cerulean Cave',
      pt: 'Caverna de Cerulean',
      label: true,
      pos: rel([436, -445.9], origin),
      world: [436, -445.9],
      detail:
        'Porta da Caverna de Cerulean, no maciço a noroeste: fechada por desmoronamento — só abre depois da Liga e do encontro com o Blaine, segundo os dados. O mapa interno da caverna fica no destino dela.',
    },
    ...buildingPins(map, origin, {
      pokecenter: {
        name: 'Pokémon Center',
        pt: 'Centro Pokémon',
        label: true,
        detail:
          'Centro Pokémon no centro da cidade. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      gym: {
        name: 'Cerulean Gym',
        pt: 'Ginásio de Cerulean',
        label: true,
        detail:
          'Ginásio de Cerulean, da líder Misty, com o show na água e os anéis flutuantes que afundam sob mais de 90 kg, segundo a Lia. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      pokemart: {
        name: 'Poké Mart',
        pt: 'Poké Mart',
        detail:
          'Poké Mart a leste do centro. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      bike_shop: {
        name: 'Bike Shop',
        pt: 'Loja de bicicletas',
        detail:
          'Loja de bicicletas a sudoeste do centro — a bicicleta vermelha brilhante é cara, segundo a moradora. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      house2: {
        name: 'Robbed house (North Street)',
        pt: 'Casa roubada da Rua Norte',
        detail:
          'Casa da Rua Norte invadida pela Equipe Rocket, que fugiu com um TM; o policial guarda a porta. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      ceo_clube_remo: {
        name: 'West Bank Rowing Club',
        pt: 'Clube de Remo da Margem Oeste',
        label: true,
        detail:
          'Clube de remo da margem oeste: os sócios remam ao amanhecer e visitantes podem assistir, segundo a placa. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      ceo_peixaria: {
        name: 'Fish Market',
        pt: 'Peixaria',
        label: true,
        detail:
          'Peixaria do Largo do Cais: a sopa do dia é o que o rio quis dar, segundo a placa. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      ceo_atelie: {
        name: 'Pearl Workshop',
        pt: 'Ateliê de pérolas',
        label: true,
        detail:
          'Ateliê de pérolas do passeio ribeirinho: polimento, cordões e avaliações honestas, segundo a placa. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      ceo_mergulhador: { name: "Diver's house", pt: 'Casa do mergulhador' },
      ceo_casa_mares: { name: 'Tide house', pt: 'Casa das marés' },
    }),
    ...trainerPins(map, origin, {
      rocket_pocket_1: {
        name: 'Team Rocket Grunt',
        pt: 'Recruta da Equipe Rocket',
        where: 'Recruta da Equipe Rocket escondido no bolsão do leste.',
      },
      rocket_pocket_2: {
        name: 'Team Rocket Grunt',
        pt: 'Recruta da Equipe Rocket',
        where: 'Recruta da Equipe Rocket escondido no bolsão do leste.',
      },
      rocket_pocket_boss: {
        name: 'Proton',
        pt: 'Proton, executivo Rocket',
        where: 'Proton, executivo da Equipe Rocket, no fundo do bolsão do leste.',
      },
      pue_ceo_fisher_tales: {
        name: 'Fisherman Tales',
        pt: 'Pescador Tales',
        where: 'Pescador Tales, junto ao canal dos barcos da margem oeste.',
      },
      pue_ceo_swimmer_marina: {
        name: 'Swimmer Marina',
        pt: 'Nadadora Marina',
        where: 'Nadadora Marina, na margem sul do passeio ribeirinho.',
      },
    }),
    ...npcPins(map, origin, {
      BLAINE:
        'Blaine, junto à Caverna de Cerulean: só aparece depois de vencer a Liga, segundo os dados.',
      'Police Officer':
        'Oficial no portão leste: ninguém sai sem a Insígnia da Cascata da Misty, por causa do desmoronamento na Rota 9.',
      'Cave Guard':
        'Guarda da caverna: a Caverna de Cerulean desmoronou e não é lugar para criança.',
      Policeman:
        'Policial na frente da casa roubada: a Equipe Rocket fugiu com um TM enquanto a Misty estava no cabo por causa do Gyarados.',
      'Water Camp Coordinator':
        'Coordenadora do campo de treino na água: explica os bonecos de EV — Psyduck e Horsea Ataque Especial, Poliwag e Staryu Velocidade, Goldeen Ataque, Shellder Defesa.',
      Ondina:
        'Treinadora do campo na água: explica pular de pedra em pedra sem botão e sair da água andando.',
      'Coach Nerissa': 'Treinadora Nerissa, do campo na água: oferece uma aula de batalha na água.',
      Rocco:
        'Treinador do campo na água: avisa dos Pokémon de Água que nadam até a plataforma e pulam para atacar.',
      Lia: 'Treinadora do campo na água: os anéis da Misty afundam sob mais de 90 kg, mas as pedras do campo aguentam até um Onix.',
      'Stallkeeper Zeca': 'Barraqueiro Zeca, no Largo do Cais.',
      'Dona Graça': 'Dona Graça, no Largo do Cais.',
      'Old Boatman': 'Velho barqueiro do Largo do Cais.',
      'Painter Olívia': 'Pintora Olívia, no Largo do Cais.',
      'Judge Maré': 'Juiz Maré, do concurso do canal dos barcos.',
      'Coach Sol': 'Treinadora Sol, da margem oeste.',
      Bené: 'Bené, ao sul do centro.',
    }),
    ...signPins(map, origin),
    ...itemPins(map, origin),
  ],
  tables: {
    cerulean_city: table('cerulean_city', 'Cerulean City (gramados e jardins)', 'centro-sul'),
    cerulean_grove: table('cerulean_grove', 'Cerulean City (bosque do leste)', 'leste'),
    cerulean_lake: table('cerulean_lake', 'Lago de Cerulean (nadando)', 'margem-oeste-norte'),
    cerulean_canal: table('cerulean_canal', 'Canal dos barcos (nadando)', 'margem-oeste-sul'),
    cerulean_juncos: table('cerulean_juncos', 'Margem dos juncos', 'margem-oeste-sul'),
    cerulean_juncos_horda: table(
      'cerulean_juncos_horda',
      'Margem dos juncos (bandos)',
      'margem-oeste-sul',
    ),
    cerulean_jardim_mares: table('cerulean_jardim_mares', 'Jardim das Marés', 'margem-oeste-sul'),
  },
});

const dataset = {
  version: 'PUE 1.0.11',
  source:
    'data/maps/pallet_town.json, viridian_city.json, pewter_city.json e cerulean_city.json + data/encounters + data/trainers.json do Pokémon Ultimate Evolved 1.0.11 (somente leitura)',
  zones: {
    pallet,
    viridian,
    pewter,
    cerulean,
  },
};

writeFileSync(
  new URL('../src/data/city-inner-maps.json', import.meta.url),
  `${JSON.stringify(dataset)}\n`,
);
for (const zoneData of Object.values(dataset.zones)) {
  const pins = zoneData.floors.reduce((sum, floor) => sum + floor.pins.length, 0);
  console.log(
    `${zoneData.id}: ${zoneData.floors.map((f) => `${f.id} ${f.pins.length}`).join(' · ')} = ${pins} pinos`,
  );
}
