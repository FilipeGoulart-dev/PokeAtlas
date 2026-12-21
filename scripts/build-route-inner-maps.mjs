// Gera src/data/route-inner-maps.json (mapas internos do lote 5: Rotas
// 1, 2, 3 e 4, um mapa inteiro por rota) a partir dos arquivos do
// Pokémon Ultimate Evolved 1.0.9, somente leitura.
//
// Uso: PUE_DATA_DIR=/caminho/para/JogoExtraido/data node scripts/build-route-inner-maps.mjs
//
// Fontes (nada de posição inventada):
// - data/maps/route_1.json … route_4.json  retângulos 128×85,5 (Rota 1),
//   146×188 (Rota 2), 216×74 (Rota 3) e 168×76 (Rota 4): clareiras
//   secretas nomeadas, construções, portas, placas com o texto real,
//   itens (incl. escondidos), treinadores, NPCs, chegadas, estáticos,
//   caminhos, água, grama alta, planaltos, cercas, ponte, árvores e
//   spawn zones de cada tabela;
// - data/encounters/route_*.json e pond_swim.json  tabelas de encontro
//   por área/horário (incl. manadas e natação);
// - data/trainers.json  equipes dos treinadores de cada rota.
// Os pedidos (requests) citados nos pinos de NPC vêm dos dados de pedidos
// do jogo já publicados no PokéAtlas (src/data/pue-exploration.json).
// Coordenadas de mundo com y para o sul (norte = y menor): conversão
// direta, só subtrai a origem do retângulo da rota. Construções sem
// footprint nos dados (portões, Centro Pokémon, casa da Rota 2) entram
// no desenho com retângulo aproximado ao redor da posição real — o pino
// fica na coordenada dos arquivos. NPCs novos sem falas nesses arquivos
// entram só com nome/posição e o pedido quando existe.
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

// Arte da rota: só geometria real do arquivo do mapa, recortada ao
// retângulo da rota (Modelo 1 pintado, adaptado a estrada de campo).
function artOf(map, origin, width, height) {
  const grass = map.tall_grass.map((g) => [
    g.pos[0] - g.size[0] / 2,
    g.pos[1] - g.size[1] / 2,
    g.size[0],
    g.size[1],
  ]);
  const propKind = (model) =>
    /berry|crops|crop_/.test(model)
      ? 'berry'
      : /rock_large|rock_tall|rock-arch|boulder/.test(model)
        ? 'rock'
        : /tronco|stump|log|bench|barricade|crate|barrel|cart|canoe/.test(model)
          ? 'log'
          : null;
  return {
    paths: clipAll(
      [...map.paths, ...(map.paving ?? []).map((p) => p.rect)],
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
    buildings: map.buildings
      .map((b) =>
        clip(
          b.footprint ?? [b.pos[0] - 4, b.pos[1] - 3, 8, 6],
          origin,
          width,
          height,
        ),
      )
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
    flowers: (map.flower_beds ?? [])
      .filter((f) => inside(f.center, origin, width, height))
      .map((f) => rel(f.center, origin)),
    fences: (map.fences ?? [])
      .filter((f) => inside(f.from, origin, width, height) || inside(f.to, origin, width, height))
      .map((f) => [rel(f.from, origin), rel(f.to, origin)]),
    // Props marcantes posicionados — grama baixa, flores em lote e os
    // grupos de pedra decorativos ficam fora.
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
  antidote: 'Antidote',
  paralyze_heal: 'Paralyze Heal',
  ether: 'Ether',
  repel: 'Repel',
  rare_candy: 'Rare Candy',
  great_ball: 'Great Ball',
  poke_ball: 'Poké Ball',
  oran_berry: 'Oran Berry',
  pecha_berry: 'Pecha Berry',
  persim_berry: 'Persim Berry',
  razz_berry: 'Razz Berry',
  pearl: 'Pearl',
  tiny_mushroom: 'Tiny Mushroom',
  guard_spec: 'Guard Spec.',
  escape_rope: 'Escape Rope',
  star_piece: 'Star Piece',
  stardust: 'Stardust',
  revive: 'Revive',
  tm05_roar: 'TM05 Roar',
};
const itemPin = (item, origin) => ({
  id: item.uid,
  category: 'item',
  name: `${ITEM_NAMES[item.item] ?? item.item}${item.count > 1 ? ` ×${item.count}` : ''}`,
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

// Placas das rotas trazem o texto em inglês nos dados: o pino cita o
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

const trainerPin = (trainer, origin, name, where) => {
  const party = trainers[trainer.id].party
    .map(([species, level]) => `${species} nv. ${level}`)
    .join(', ');
  return {
    id: trainer.id,
    category: 'trainer',
    name,
    pos: rel(trainer.pos, origin),
    world: trainer.pos,
    detail: `${where} Equipe: ${party}.`,
  };
};

const npcPin = (npc, origin, id, name, detail) => ({
  id,
  category: 'npc',
  name,
  pos: rel(npc.pos, origin),
  world: npc.pos,
  detail,
});

const arrivalPin = (map, origin, arrivalName, name, detail) => {
  const arrival = map.arrivals.find((entry) => entry.name === arrivalName);
  return {
    id: arrival.name,
    category: 'entrance',
    name,
    pos: rel(arrival.pos, origin),
    world: arrival.pos,
    detail,
  };
};

const clearingPin = (map, origin, clearingId, pt, detail, tableId) => {
  const clearing = map.secret_clearings.find((entry) => entry.id === clearingId);
  const world = [r1(clearing.center[0]), r1(clearing.center[2])];
  return {
    id: clearing.id,
    category: 'sublocal',
    name: clearing.name,
    pt,
    pos: rel(world, origin),
    world,
    label: true,
    ...(tableId ? { table: tableId } : {}),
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

const buildingPin = (map, origin, buildingId, name, pt, detail) => {
  const building = map.buildings.find((entry) => entry.id === buildingId);
  return {
    id: building.id,
    category: 'building',
    name,
    pt,
    pos: rel(building.pos, origin),
    world: building.pos,
    detail,
  };
};

const doorPin = (map, origin, doorId, name, pt, detail) => {
  const door = map.doors.find((entry) => entry.id === doorId);
  return {
    id: door.id,
    category: 'entrance',
    name,
    pt,
    pos: rel(door.pos, origin),
    world: door.pos,
    detail,
  };
};

const staticPin = (map, origin, uid, name, pt, detail) => {
  const entry = map.statics.find((item) => item.uid === uid);
  return {
    id: `static-${entry.uid}`,
    category: 'npc',
    name,
    pt,
    pos: rel(entry.pos, origin),
    world: entry.pos,
    detail,
  };
};

function zone(mapFile, config) {
  const map = read(`maps/${mapFile}.json`);
  const origin = map.rect.slice(0, 2);
  const allPins = config.pins(map, origin);
  // Um mapa inteiro por trecho (abas), recortado do retângulo da rota:
  // cada pino entra no primeiro trecho cujo retângulo contém a posição
  // de mundo dele; arte e spawn zones são recortados por trecho.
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
    throw new Error(`${config.id}: pinos fora dos trechos: ${missing.map((p) => p.id).join(', ')}`);
  }
  return {
    id: config.id,
    name: config.name,
    pt: config.pt,
    theme: 'route',
    unit: 'trecho',
    intro: config.intro,
    ...(config.note ? { note: config.note } : {}),
    defaultFloor: config.defaultFloor ?? config.floors[0].id,
    defaultPin: config.defaultPin,
    floors,
    tables: config.tables,
  };
}

// ---------- Rota 1 ----------
const route1 = zone('route_1', {
  id: 'route-1',
  name: 'Route 1',
  pt: 'Rota 1',
  defaultPin: 'r1_raticate',
  floors: [
    { id: 'estrada', label: 'Estrada', pt: 'Estrada da Rota 1', rect: [-33, -105, 66, 85.5] },
    { id: 'trilha-leste', label: 'Trilha leste', pt: 'Trilha leste da Rota 1', rect: [33, -105, 62, 85.5] },
  ],
  intro:
    'A Rota 1 inteira, desenhada da geometria do jogo: a estrada de Pallet Town a Viridian City, a colina oeste com o Raticate da Old Stump Glade e a trilha leste — Mirante da Brisa do Mar, Bosque de Frutas, Sítio Sol Nascente, Campo da Manada e a clareira secreta Shimmer Glade. Toque num pino para ver o que há ali; os botões de encontro destacam as zonas de spawn de cada tabela.',
  note: 'Entradas marcadas “nadando” são do lago da trilha leste. A fazenda (casa e celeiro do Sítio Sol Nascente) tem interior próprio no jogo; aqui entram as construções e os NPCs da área externa.',
  pins: (map, origin) => [
    clearingPin(
      map,
      origin,
      'r1_raticate',
      'Clareira do Toco Velho',
      'Clareira secreta no topo da colina oeste: o Raticate estático de nv. 11 guarda o toco velho. O Camper Ray, na estrada, avisa do “algo grande” na colina.',
    ),
    clearingPin(
      map,
      origin,
      'r1l_gruta',
      'Clareira Cintilante',
      'Clareira secreta no extremo sudeste da trilha leste, com tabela própria: Pichu, Abra, Clefairy, Vulpix, Eevee e o Togepi de peso 8.',
      'route_1_gruta',
    ),
    sublocalPin(
      origin,
      'sea-breeze-lookout',
      'Sea Breeze Lookout',
      'Mirante da Brisa do Mar',
      [41, -40.2],
      'Mirante da trilha leste (posição da placa): “Em dia claro dá para ver Pallet Town e o mar”.',
      'route_1_east',
    ),
    sublocalPin(
      origin,
      'berry-grove',
      'Berry Grove',
      'Bosque de Frutas',
      [49.6, -57.6],
      'Bosque de arbustos de fruta da trilha leste (posição da placa): o arbusto volta a dar fruta pouco depois de colhido. A Colhedora Nara trabalha aqui.',
      'route_1_east',
    ),
    sublocalPin(
      origin,
      'sunrise-farm',
      'Sunrise Farm',
      'Sítio Sol Nascente',
      [70, -61],
      'Sítio da trilha leste (chegada nomeada da fazenda): casa, celeiro, plantação e o Fazendeiro Olavo. A placa promete leite Moomoo fresco quando a Miltank está de bom humor.',
      'route_1_east',
    ),
    sublocalPin(
      origin,
      'horde-meadow',
      'Horde Meadow',
      'Campo da Manada',
      [66, -88],
      'Campo dos bandos da trilha leste (chegada nomeada): bandos de 4 a 6 — de dia Pidgey, Rattata e Sentret; à noite Zubat, Hoothoot e Poochyena. Lute com um e os amigos entram, como diz a placa.',
      'route_1_horda',
    ),
    sublocalPin(
      origin,
      'rest-stop',
      'Rest Stop',
      'Ponto de Descanso',
      [9, -73.4],
      'Ponto de descanso da estrada (posição da placa de direções): descanse antes de seguir — o PP dos Pokémon se recupera aos poucos enquanto você anda.',
    ),
    buildingPin(
      map,
      origin,
      'r1l_farmhouse',
      'Sunrise Farm house',
      'Casa do Sítio Sol Nascente',
      'Casa da fazenda do Sítio Sol Nascente, com porta para o interior próprio da rota.',
    ),
    buildingPin(
      map,
      origin,
      'r1l_barn',
      'Sunrise Farm barn',
      'Celeiro do Sítio Sol Nascente',
      'Celeiro do Sítio Sol Nascente, com porta para o interior próprio da rota.',
    ),
    staticPin(
      map,
      origin,
      'r1_raticate',
      'Raticate (estático)',
      'Raticate da Old Stump Glade',
      'Encontro estático de nv. 11 no topo da colina oeste, com arena marcada nos dados (natureza Adamant).',
    ),
    ...map.npcs.map((npc) => {
      const info = {
        'Youngster Tom': [
          'npc-youngster-tom',
          'Youngster Tom',
          'Na estrada, perto das beiradas: ensina a pular as beiradas para voltar a Pallet mais rápido e a fugir com Esc. Pedido “Ladrões de lanche”: derrote 6 Pidgey/Rattata selvagens — recompensa de 3 Potion.',
        ],
        'Camper Ray': [
          'npc-camper-ray',
          'Camper Ray',
          'Na estrada, ao pé da colina oeste: algo grande de cauda comprida e dentes feios se mexeu na colina — é o Raticate da Old Stump Glade.',
        ],
        'Mart Clerk': [
          'npc-mart-clerk',
          'Mart Clerk',
          'Funcionário do Poké Mart na entrada sul da rota: entrega uma Potion de amostra e convida para a loja de Viridian City.',
        ],
        Boy: [
          'npc-boy-lookout',
          'Boy',
          'Garoto no Mirante da Brisa do Mar, na trilha leste.',
        ],
        'Picker Nara': [
          'npc-picker-nara',
          'Picker Nara',
          'Colhedora Nara, no Bosque de Frutas. Pedido “Cesta cheia”: colha 10 frutas de qualquer arbusto — recompensa de Sitrus Berry ×2, Pecha Berry ×2, Leaf Stone e 500 de dinheiro.',
        ],
        'Farmer Olavo': [
          'npc-farmer-olavo',
          'Farmer Olavo',
          'Fazendeiro Olavo, do Sítio Sol Nascente. Pedido “Serviço de espantalho”: derrote 4 Spearow que atacam a plantação — recompensa de Miracle Seed, Oran Berry ×5 e Sun Stone.',
        ],
        'Angler Beto': [
          'npc-angler-beto',
          'Angler Beto',
          'Pescador Beto, na beira do lago da trilha leste.',
        ],
      }[npc.name];
      return npcPin(npc, origin, ...info);
    }),
    ...map.trainers.map((trainer) =>
      trainerPin(
        trainer,
        origin,
        ...{
          pue_r1l_youngster_gil: ['Youngster Gil', 'Na trilha leste, guardando o caminho para Viridian.'],
          pue_r1l_lass_ana: ['Lass Ana', 'Na beira do Campo da Manada, observando o bando.'],
          pue_r1l_youngster_leo: ['Youngster Leo', 'Na trilha leste sul, a caminho da escola.'],
        }[trainer.id],
      ),
    ),
    ...signPins(map, origin),
    ...map.items.map((item) => itemPin(item, origin)),
    arrivalPin(
      map,
      origin,
      'r1_south',
      'Saída sul (Pallet Town)',
      'Chegada nomeada no sul da estrada: sai para Pallet Town.',
    ),
    arrivalPin(
      map,
      origin,
      'r1_east_south',
      'Entrada da trilha leste (sul)',
      'Chegada nomeada no sul da trilha leste: oeste volta para a estrada da Rota 1, norte sobe para o Sítio Sol Nascente.',
    ),
    arrivalPin(
      map,
      origin,
      'r1_east_north',
      'Saída norte (Viridian, portão leste)',
      'Chegada nomeada no norte da trilha leste: sai no portão leste de Viridian City.',
    ),
  ],
  tables: {
    route_1: table('route_1', 'Rota 1 (estrada)', 'estrada'),
    route_1_east: table('route_1_east', 'Trilha leste', 'trilha-leste'),
    route_1_grove: table('route_1_grove', 'Bosques da estrada', 'estrada'),
    route_1_horda: table(
      'route_1_horda',
      'Campo da Manada (bandos)',
      'trilha-leste',
      'Bandos de 4 a 6 no campo ao sul do sítio: lute com um e os amigos entram.',
    ),
    route_1_gruta: table(
      'route_1_gruta',
      'Shimmer Glade (clareira secreta)',
      'trilha-leste',
      'Tabela própria da clareira secreta do sudeste: Eevee, Clefairy e o Togepi de peso 8.',
    ),
    pond_swim: table('pond_swim', 'Lago da trilha leste (nadando)', 'trilha-leste'),
  },
});

// ---------- Rota 2 ----------
const route2 = zone('route_2', {
  id: 'route-2',
  name: 'Route 2',
  pt: 'Rota 2',
  defaultPin: 'r2_pidgeotto',
  floors: [
    { id: 'sul', label: 'Sul', pt: 'Trecho sul da Rota 2', rect: [-30, -253, 96, 58] },
    { id: 'prado', label: 'Prado do Riacho', pt: 'Prado do Riacho da Rota 2', rect: [-80, -253, 50, 58] },
    { id: 'leste', label: 'Leste (Diglett)', pt: 'Lado leste da Rota 2', rect: [30, -383, 36, 130] },
    { id: 'norte', label: 'Norte', pt: 'Trecho norte da Rota 2', rect: [-30, -383, 60, 30] },
  ],
  intro:
    'A Rota 2 inteira, desenhada da geometria do jogo: de Viridian City ao portão sul da Floresta de Viridian, o Prado do Riacho a oeste com o Acampamento do Riacho e o Campo dos Bandos, o lado leste das obras do túnel para a Caverna de Diglett — fechado até a insígnia do Trovão — e o trecho norte, da saída da floresta até Pewter City. Toque num pino para ver o que há ali; os botões de encontro destacam as zonas de spawn de cada tabela.',
  note: 'O caminho leste para a Caverna de Diglett fica fechado pelas obras até a insígnia do Trovão (parede de flag nos dados); os pinos do lado leste são o que existe lá dentro. Entradas marcadas “nadando” são do Riacho do Viajante e da lagoa do prado.',
  pins: (map, origin) => [
    clearingPin(
      map,
      origin,
      'r2_pidgeotto',
      'Poleiro das Folhagens',
      'Clareira secreta no alto do lado leste: o Pidgeotto estático de nv. 15 faz ninho aqui — as penas do prado leste vêm dele, como conta a observadora de aves.',
    ),
    clearingPin(
      map,
      origin,
      'r2o_nascente',
      'Nascente Escondida',
      'Clareira secreta no extremo noroeste do prado, com tabela própria: Marill, Psyduck, Slowpoke e o Dratini de peso 2,48.',
      'route_2_nascente',
    ),
    sublocalPin(
      origin,
      'creek-meadow',
      'Creek Meadow',
      'Prado do Riacho',
      [-33, -212.2],
      'Prado a oeste da estrada (chegada nomeada do portão oeste): oeste para o Acampamento do Riacho, norte subindo o riacho para a mata oeste da Floresta de Viridian.',
      'route_2_prado',
    ),
    sublocalPin(
      origin,
      'creek-camp',
      'Creek Camp',
      'Acampamento do Riacho',
      [-39.8, -231.6],
      'Acampamento dos escoteiros de Viridian (chegada nomeada): visitantes são bem-vindos, mas os vigias batalham — a Chefe Cora e o lobinho ficam aqui.',
      'route_2_prado',
    ),
    sublocalPin(
      origin,
      'travelers-creek',
      "Traveler's Creek",
      'Riacho do Viajante',
      [-57.6, -210.6],
      'Riacho que desce da floresta (posição da placa): ninguém achou onde ele termina. A ponte de madeira cruza o riacho no caminho do acampamento.',
      'route_2_riacho',
    ),
    sublocalPin(
      origin,
      'herd-field',
      'Herd Field',
      'Campo dos Bandos',
      [-67.7, -226],
      'Campo dos bandos do prado oeste (chegada nomeada): bandos inteiros pastam aqui — desafie um e os outros entram, dois de cada vez.',
      'route_2_prado_horda',
    ),
    sublocalPin(
      origin,
      'berry-thicket',
      'Berry Thicket',
      'Moita de Frutas',
      [-64.6, -227.2],
      'Moita de arbustos de fruta plantada pelos escoteiros (posição da placa): colha, mas deixe o arbusto de pé.',
      'route_2_prado',
    ),
    sublocalPin(
      origin,
      'tunnel-works',
      'Tunnel Works',
      'Obras do Túnel',
      [15.5, -212],
      'Obras do túnel para a Caverna de Diglett (chegada nomeada): operários e Machop cavando na argila, cones e barricadas. O caminho leste fica fechado até a insígnia do Trovão.',
    ),
    buildingPin(
      map,
      origin,
      'forest_gate',
      'Viridian Forest south gate',
      'Portão sul da Floresta de Viridian',
      'Guarita do portão sul da Floresta de Viridian, com porta para o interior do portão.',
    ),
    buildingPin(
      map,
      origin,
      'east_gate',
      'Route 2 east gate',
      'Portão do lado leste',
      'Guarita do caminho leste, depois das obras do túnel (fechado até a insígnia do Trovão).',
    ),
    buildingPin(
      map,
      origin,
      'route2_house',
      'Route 2 house',
      'Casa da Rota 2',
      'Casa no lado leste da rota, no caminho para a Caverna de Diglett (fechado até a insígnia do Trovão).',
    ),
    buildingPin(
      map,
      origin,
      'r2n_gate',
      'Viridian Forest north gate',
      'Portão norte da Floresta de Viridian',
      'Guarita do portão norte da Floresta de Viridian, no trecho norte da rota, a caminho de Pewter City.',
    ),
    doorPin(
      map,
      origin,
      'digletts_cave',
      "Diglett's Cave entrance",
      'Entrada da Caverna de Diglett',
      'Boca norte da Caverna de Diglett, no fim do caminho leste (fechado até a insígnia do Trovão).',
    ),
    staticPin(
      map,
      origin,
      'r2_pidgeotto',
      'Pidgeotto (estático)',
      'Pidgeotto do Frond Roost',
      'Encontro estático de nv. 15 no poleiro do lado leste, com arena marcada nos dados (natureza Jolly; Tackle, Gust, Quick Attack e Air Slash).',
    ),
    ...map.npcs.map((npc, index) => {
      const key = `${npc.name}@${npc.pos[0]},${npc.pos[1]}`;
      const info = {
        'Bug Catcher@0,-203.5': [
          'npc-bug-catcher-square',
          'Bug Catcher',
          'Na praça onde a estrada se divide ao redor do jardim: oeste para o portão da floresta; o caminho leste está fechado pelas obras.',
        ],
        'Bird Watcher@5.8,-209': [
          'npc-bird-watcher',
          'Bird Watcher',
          'Observadora de aves na praça: vive achando penas no prado leste — o pássaro que as soltou faz ninho em algum lugar alto (o Pidgeotto do Frond Roost).',
        ],
        'Worker@16.8,-214.3': [
          'npc-worker-works',
          'Worker',
          'Operário das obras do túnel: o túnel para a Caverna de Diglett está pela metade e o lado leste inteiro está interditado.',
        ],
        'Worker@23.1,-218.2': [
          'npc-worker-clay',
          'Worker',
          'Operário das obras: dois metros de argila, depois mais argila — e um Geodude ou outro. Os Machop cavam, eles gritam.',
        ],
        'Machop@24.3,-219.1': [
          'npc-machop-shovel',
          'Machop',
          'Machop das obras, cavando um monte de argila.',
        ],
        'Machop@26.1,-218.3': [
          'npc-machop-flex',
          'Machop',
          'Machop das obras: flexiona os músculos e volta a cavar.',
        ],
        'Machop@21.5,-216.4': [
          'npc-machop-crate',
          'Machop',
          'Machop das obras, carregando uma caixa do dobro do tamanho dele.',
        ],
        'Rock Climber@3,-363.5': [
          'npc-rock-climber',
          'Rock Climber',
          'Escalador no trecho norte: as pedras claras ficam mais comuns perto de Pewter, e os bosques ao lado da estrada têm muitos Pokémon selvagens.',
        ],
        'Scout Leader Cora@-38.6,-238.6': [
          'npc-scout-leader-cora',
          'Scout Leader Cora',
          'Chefe Cora, do Acampamento do Riacho. Pedido “O distintivo do pássaro”: leve um Pokémon do tipo Voador no time para os lobinhos verem de perto — recompensa de Great Ball ×2, Potion ×2 e 350 de dinheiro.',
        ],
        'Cub Scout@-44.6,-233.6': [
          'npc-cub-scout',
          'Cub Scout',
          'Lobinho do Acampamento do Riacho.',
        ],
        'Grandpa Lino@-42.6,-202': [
          'npc-grandpa-lino',
          'Grandpa Lino',
          'Vovô Lino, na beira sul do Prado do Riacho.',
        ],
        'Angler Noel@-51.6,-205.6': [
          'npc-angler-noel',
          'Angler Noel',
          'Pescador Noel, na beira do Riacho do Viajante. Pedido “O que nada no riacho”: capture 2 Pokémon do riacho (Poliwag, Magikarp, Goldeen, Psyduck ou Wooper) — recompensa de Net Ball ×4 e Dragon Scale.',
        ],
      }[key];
      if (!info) throw new Error(`NPC sem descrição na Rota 2: ${key} (${index})`);
      return npcPin(npc, origin, ...info);
    }),
    ...map.trainers.map((trainer) =>
      trainerPin(
        trainer,
        origin,
        ...{
          bug_catcher_drew: ['Bug Catcher Drew', 'Na estrada sul, treinando o Caterpie.'],
          youngster_ryan: ['Youngster Ryan', 'Na estrada, aquecendo para uma partida perto do portão da floresta.'],
          youngster_dane: ['Youngster Dane', 'No trecho norte, guardando a estrada para Pewter.'],
          lass_faye: ['Lass Faye', 'No trecho norte, na grama alta a caminho de Pewter.'],
          pue_r2o_camper_enzo: ['Camper Enzo', 'Vigia do Acampamento do Riacho: quem entra no acampamento batalha com o vigia.'],
          pue_r2o_picnicker_iara: ['Picnicker Iara', 'No Prado do Riacho, defendendo o piquenique.'],
          pue_r2o_bird_saulo: ['Bird Keeper Saulo', 'No Campo dos Bandos, esperando os Spearow se juntarem.'],
        }[trainer.id],
      ),
    ),
    ...signPins(map, origin),
    ...map.items.map((item) => itemPin(item, origin)),
    arrivalPin(
      map,
      origin,
      'r2_south',
      'Saída sul (Viridian City)',
      'Chegada nomeada no sul da estrada: sai para Viridian City.',
    ),
    arrivalPin(
      map,
      origin,
      'r2_forest',
      'Entrada da Floresta de Viridian (portão sul)',
      'Chegada nomeada diante do portão sul da Floresta de Viridian.',
    ),
    arrivalPin(
      map,
      origin,
      'r2_west_north',
      'Saída norte do prado (mata oeste da floresta)',
      'Chegada nomeada no norte do prado: a pousada e os guardas da mata oeste da Floresta de Viridian ficam depois da linha das árvores.',
    ),
    arrivalPin(
      map,
      origin,
      'r2n_road',
      'Saída norte (Pewter City)',
      'Chegada nomeada no norte do trecho norte: Pewter City fica logo adiante.',
    ),
  ],
  tables: {
    route_2: table('route_2', 'Rota 2 (estrada)', 'sul'),
    route_2_grove: table('route_2_grove', 'Bosques da estrada', 'sul'),
    route_2_prado: table('route_2_prado', 'Prado do Riacho', 'prado'),
    route_2_prado_horda: table(
      'route_2_prado_horda',
      'Campo dos Bandos (bandos)',
      'prado',
      'Bandos de 4 a 6 no campo oeste do prado: desafie um e os outros entram, dois de cada vez.',
    ),
    route_2_riacho: table('route_2_riacho', 'Riacho do Viajante (nadando)', 'prado'),
    route_2_nascente: table(
      'route_2_nascente',
      'Nascente Escondida (clareira secreta)',
      'prado',
      'Tabela própria da nascente do noroeste: o Dratini tem peso 2,48.',
    ),
    pond_swim: table('pond_swim', 'Lagoa do prado (nadando)', 'sul'),
  },
});

// ---------- Rota 3 ----------
const route3 = zone('route_3', {
  id: 'route-3',
  name: 'Route 3',
  pt: 'Rota 3',
  defaultPin: 'r3_boss_graveler',
  defaultFloor: 'estrada-leste',
  floors: [
    { id: 'estrada-oeste', label: 'Estrada oeste', pt: 'Estrada oeste da Rota 3', rect: [48, -447, 108, 40] },
    { id: 'estrada-leste', label: 'Estrada leste', pt: 'Estrada leste da Rota 3', rect: [156, -447, 108, 40] },
    { id: 'sope-oeste', label: 'Sopé oeste', pt: 'Trilha do Sopé oeste da Rota 3', rect: [48, -407, 108, 34] },
    { id: 'sope-leste', label: 'Sopé leste', pt: 'Trilha do Sopé leste da Rota 3', rect: [156, -407, 108, 34] },
  ],
  intro:
    'A Rota 3 inteira, desenhada da geometria do jogo: a estrada de Pewter City ao pé do Mt. Moon, com o Centro Pokémon e a boca oeste do túnel, a Boulder Rise do Graveler, e a Trilha do Sopé ao sul — Termas do Sopé, Campo do Sopé, Pouso dos Mineiros, veios livres e o Prado da Lua. Toque num pino para ver o que há ali; os botões de encontro destacam as zonas de spawn de cada tabela.',
  note: 'O trecho leste da estrada (do Centro Pokémon em diante) já usa a tabela da Rota 4 nos dados do jogo. Geodude, Rhyhorn e Charmander das formações de pedra são encontros visíveis no mapa, não de grama alta.',
  pins: (map, origin) => [
    clearingPin(
      map,
      origin,
      'r3_boss_graveler',
      'Subida dos Pedregulhos',
      'Clareira secreta no alto da encosta leste: o Graveler estático de nv. 20 rola por aqui e a encosta inteira treme, como conta o campista.',
    ),
    clearingPin(
      map,
      origin,
      'r3s_grota',
      'Gruta dos Pedregulhos',
      'Clareira secreta no extremo leste da Trilha do Sopé, atrás do Prado da Lua.',
      'route_3_prado_lua',
    ),
    clearingPin(
      map,
      origin,
      'r3s_prado_lua',
      'Prado da Lua',
      'Clareira secreta da Trilha do Sopé, com tabela própria: de dia Jigglypuff e Hoppip; à noite Clefairy e a Cleffa de peso 4. A pedra antiga ao lado avisa: “Quando a montanha cantar, não responda. Escute.”',
      'route_3_prado_lua',
    ),
    sublocalPin(
      origin,
      'foothill-hot-spring',
      'Foothill Hot Spring',
      'Termas do Sopé',
      [63.8, -397.4],
      'Termas da Trilha do Sopé (chegada nomeada): a montanha esquenta a água — deixe o time de molho e ele sai descansado. A Dona Zuza cuida das termas.',
      'route_3_sope',
    ),
    sublocalPin(
      origin,
      'foothill-field',
      'Foothill Field',
      'Campo do Sopé',
      [88.6, -388.4],
      'Campo da Trilha do Sopé (posição da placa): bandos e tropas se juntam na grama alta e não lutam sozinhos.',
      'route_3_sope_horda',
    ),
    sublocalPin(
      origin,
      'miners-rest',
      "Miners' Rest",
      'Pouso dos Mineiros',
      [140, -396],
      'Pouso da equipe das escavações do Mt. Moon (chegada nomeada): o Chefe Ramiro e o Mineiro Sonolento ficam aqui, e os veios da encosta são livres para trabalhar.',
      'route_3_sope',
    ),
    sublocalPin(
      origin,
      'free-veins',
      'Free Veins',
      'Veios Livres',
      [158.6, -387.6],
      'Veios da encosta (posição da placa): bata para abrir um veio; um veio quebrado se refaz em meia hora.',
      'route_3_sope',
    ),
    buildingPin(
      map,
      origin,
      'pokecenter',
      'Mt. Moon Pokémon Center',
      'Centro Pokémon do Mt. Moon',
      'Centro Pokémon ao pé do Mt. Moon, antes da boca oeste do túnel.',
    ),
    doorPin(
      map,
      origin,
      'mtmoon_west',
      'Mt. Moon west entrance',
      'Entrada oeste do Mt. Moon',
      'Boca oeste do túnel do Mt. Moon, no fim leste da estrada.',
    ),
    staticPin(
      map,
      origin,
      'r3_boss_graveler',
      'Graveler (estático)',
      'Graveler da Boulder Rise',
      'Encontro estático de nv. 20 na Boulder Rise, com arena marcada nos dados: chama Geodude de nv. 10 para ajudar e usa Defense Curl, Rock Throw, Magnitude e Earthquake.',
    ),
    ...map.npcs.map((npc) => {
      const info = {
        'Tired Youngster': [
          'npc-tired-youngster',
          'Tired Youngster',
          'Garoto cansado no trecho leste: o túnel vindo de Cerulean acaba com qualquer um.',
        ],
        'Badge Woman': [
          'npc-badge-woman',
          'Badge Woman',
          'Mulher no trecho leste, de olho na Boulder Badge: quer virar Líder de Ginásio como o Brock.',
        ],
        'Tripped Kid': [
          'npc-tripped-kid',
          'Tripped Kid',
          'Garoto que tropeçou num Pokémon de pedra, um Geodude, no trecho leste.',
        ],
        'Route 4 Boy': [
          'npc-route-4-boy',
          'Route 4 Boy',
          'Garoto no trecho leste, já no caminho da Rota 4.',
        ],
        'Rise Camper': [
          'npc-rise-camper',
          'Rise Camper',
          'Campista ao pé da Boulder Rise: algo grande vive rolando lá em cima e a encosta inteira treme — é o Graveler estático.',
        ],
        'Spring Keeper Zuza': [
          'npc-spring-keeper-zuza',
          'Spring Keeper Zuza',
          'Dona Zuza, das Termas do Sopé. Pedido “Sais de banho”: leve 3 Tiny Mushroom para ela — recompensa de Super Potion ×2, Sitrus Berry ×2, Oval Stone e 350 de dinheiro.',
        ],
        'Foreman Ramiro': [
          'npc-foreman-ramiro',
          'Foreman Ramiro',
          'Chefe Ramiro, do Pouso dos Mineiros. Pedido “Farnel do turno da noite”: leve um farnel ao Mineiro Tonho, de vigia na boca do Mt. Moon — recompensa de Escape Rope, Repel ×2, Dawn Stone e 450 de dinheiro.',
        ],
        'Sleepy Miner': [
          'npc-sleepy-miner',
          'Sleepy Miner',
          'Mineiro Sonolento, no Pouso dos Mineiros.',
        ],
        'Miner Tonho': [
          'npc-miner-tonho',
          'Miner Tonho',
          'Mineiro Tonho, de vigia na boca oeste do Mt. Moon — é para ele o farnel do pedido do Chefe Ramiro.',
        ],
      }[npc.name];
      return npcPin(npc, origin, ...info);
    }),
    ...map.trainers.map((trainer) =>
      trainerPin(
        trainer,
        origin,
        ...{
          lass_janice: ['Lass Janice', 'Na estrada oeste, saindo de Pewter.'],
          bug_catcher_colton: ['Bug Catcher Colton', 'Na estrada oeste: diz que viu você na Floresta de Viridian.'],
          youngster_ben: ['Youngster Ben', 'Na estrada, fã de shorts.'],
          bug_catcher_greg: ['Bug Catcher Greg', 'Na estrada, com a coleção de insetos.'],
          youngster_calvin: ['Youngster Calvin', 'Na estrada: reclama que você não está de shorts.'],
          lass_sally: ['Lass Sally', 'Na estrada, no caminho do Mt. Moon.'],
          bug_catcher_james: ['Bug Catcher James', 'Na estrada, com os Pokémon que acabou de pegar.'],
          lass_robin: ['Lass Robin', 'Na estrada leste, perto das formações de pedra.'],
          pue_r3s_hiker_otoniel: ['Hiker Otoniel', 'Na Trilha do Sopé: a estrada de cima é para quem tem pressa.'],
          pue_r3s_camper_ivan: ['Camper Ivan', 'Na Trilha do Sopé: uma tropa de Mankey roubou o almoço dele.'],
          pue_r3s_picnicker_lola: ['Picnicker Lola', 'Na Trilha do Sopé leste, seguindo uma canção.'],
          pue_r3s_youngster_caue: ['Youngster Cauê', 'Na Trilha do Sopé, guardando os veios para os mineiros.'],
        }[trainer.id],
      ),
    ),
    ...signPins(map, origin),
    ...map.items.map((item) => itemPin(item, origin)),
    arrivalPin(
      map,
      origin,
      'r3_south',
      'Saída oeste (Pewter City)',
      'Chegada nomeada no oeste da estrada: sai para Pewter City.',
    ),
    arrivalPin(
      map,
      origin,
      'r3_foothill_west',
      'Entrada oeste da Trilha do Sopé',
      'Chegada nomeada no oeste da Trilha do Sopé: oeste para as Termas, leste para o Pouso dos Mineiros.',
    ),
    arrivalPin(
      map,
      origin,
      'r3_moon_meadow',
      'Chegada do Prado da Lua',
      'Chegada nomeada junto ao Prado da Lua, no leste da Trilha do Sopé.',
    ),
  ],
  tables: {
    route_3: table('route_3', 'Rota 3 (estrada)', 'estrada-oeste'),
    route_4: table(
      'route_4',
      'Trecho leste (tabela da Rota 4)',
      'estrada-leste',
      'Nos dados do jogo, as zonas do trecho leste da estrada já usam a tabela da Rota 4.',
    ),
    route_3_sope: table('route_3_sope', 'Trilha do Sopé', 'sope-oeste'),
    route_3_sope_horda: table(
      'route_3_sope_horda',
      'Campo do Sopé (bandos)',
      'sope-oeste',
      'Bandos de 4 a 6 na grama alta do campo: eles não lutam sozinhos.',
    ),
    route_3_prado_lua: table(
      'route_3_prado_lua',
      'Prado da Lua (clareira secreta)',
      'sope-leste',
      'De dia Jigglypuff e Hoppip; à noite Clefairy e a Cleffa de peso 4.',
    ),
    route_3_rocks: table(
      'route_3_rocks',
      'Formações de pedra (visíveis)',
      'estrada-leste',
      'Encontros visíveis nas formações de pedra: Geodude, e os raros Rhyhorn e Charmander.',
    ),
    route_3_entrance: table('route_3_entrance', 'Boca do Mt. Moon (visível)', 'estrada-leste'),
  },
});

// ---------- Rota 4 ----------
const route4 = zone('route_4', {
  id: 'route-4',
  name: 'Route 4',
  pt: 'Rota 4',
  defaultPin: 'r4_boss_goldeen',
  defaultFloor: 'estrada-leste',
  floors: [
    { id: 'estrada-oeste', label: 'Estrada oeste', pt: 'Estrada oeste da Rota 4', rect: [264, -447, 84, 40] },
    { id: 'estrada-leste', label: 'Estrada leste', pt: 'Estrada leste da Rota 4', rect: [348, -447, 84, 40] },
    { id: 'vale-oeste', label: 'Vale oeste', pt: 'Vale Baixo oeste da Rota 4', rect: [264, -407, 84, 36] },
    { id: 'vale-leste', label: 'Vale leste', pt: 'Vale Baixo leste da Rota 4', rect: [348, -407, 84, 36] },
  ],
  intro:
    'A Rota 4 inteira, desenhada da geometria do jogo: a estrada da boca leste do Mt. Moon a Cerulean City, o lago do Glimmer Mere com o Goldeen gigante, e o Vale Baixo ao sul — Sítio dos Fósseis, Lagoa do Vale, Campo do Vale, Parada do Vale e a clareira secreta Little Crater. Toque num pino para ver o que há ali; os botões de encontro destacam as zonas de spawn de cada tabela.',
  note: 'Entradas marcadas “nadando” são do lago da estrada e da Lagoa do Vale. Geodude e Rhyhorn das formações de pedra são encontros visíveis no mapa, não de grama alta.',
  pins: (map, origin) => [
    clearingPin(
      map,
      origin,
      'r4_boss_goldeen',
      'Lago Cintilante',
      'Clareira secreta do lago leste, atrás da cerca do pomar: o Goldeen estático de nv. 25 nada aqui, dia e noite — os respingos que o operário da estrada ouve são dele.',
    ),
    clearingPin(
      map,
      origin,
      'r4s_cratera',
      'Cratera Pequena',
      'Clareira secreta do Vale Baixo, com tabela própria: Geodude de dia, Clefairy à noite, Solrock, Lunatone e Elgyem. A estaca prateada marca o local de pesquisa G-04.',
      'route_4_cratera',
    ),
    sublocalPin(
      origin,
      'fossil-dig',
      'Fossil Dig',
      'Sítio dos Fósseis',
      [283.6, -394.2],
      'Sítio de escavação do Vale Baixo (chegada nomeada): os veios da encosta são livres para trabalhar e um veio quebrado se refaz em meia hora. O Abel, Caçador de Fósseis, fica aqui.',
      'route_4_vale',
    ),
    sublocalPin(
      origin,
      'valley-pond',
      'Valley Pond',
      'Lagoa do Vale',
      [331.6, -396.6],
      'Lagoa do Vale Baixo (chegada nomeada): água de degelo da montanha, fria, limpa e cheia de caudas.',
      'route_4_lagoa',
    ),
    sublocalPin(
      origin,
      'valley-field',
      'Valley Field',
      'Campo do Vale',
      [309.6, -386.6],
      'Campo do Vale Baixo (posição da placa): bandos pastam do amanhecer ao anoitecer; depois do anoitecer, outros bandos.',
      'route_4_vale_horda',
    ),
    sublocalPin(
      origin,
      'valley-rest',
      'Valley Rest',
      'Parada do Vale',
      [346, -394.2],
      'Parada do Vale Baixo (chegada nomeada): oeste para o Sítio dos Fósseis, leste para Cerulean City pela Margem Oeste. A Dona Íris, o barraqueiro Jonas e o viajante cansado ficam aqui.',
      'route_4_vale',
    ),
    doorPin(
      map,
      origin,
      'mtmoon_east',
      'Mt. Moon east entrance',
      'Entrada leste do Mt. Moon',
      'Boca leste do túnel do Mt. Moon, no início oeste da estrada.',
    ),
    staticPin(
      map,
      origin,
      'r4_boss_goldeen',
      'Goldeen (estático)',
      'Goldeen do Glimmer Mere',
      'Encontro estático de nv. 25 no lago do Glimmer Mere, com arena de água marcada nos dados (Bubble Beam, Supersonic, Aqua Jet e Aqua Tail).',
    ),
    ...map.npcs.map((npc) => {
      const key = `${npc.name}@${npc.pos[0]},${npc.pos[1]}`;
      const info = {
        'Fisher@418,-438.9': [
          'npc-fisher-pond',
          'Fisher',
          'Pescador no lago leste da estrada: Cerulean fica logo depois da ponte.',
        ],
        'Road Worker@426,-432.3': [
          'npc-road-worker',
          'Road Worker',
          'Operário da estrada no leste: a ponte leva a Cerulean City, e atrás da cerca do pomar há respingos dia e noite — algo grande nada ali.',
        ],
        'Black Belt@310,-440.4': [
          'npc-black-belt-punch',
          'Black Belt',
          'Faixa Preta do soco na estrada: vença o parceiro dele e ele ensina Mega Punch ao seu Pokémon.',
        ],
        'Black Belt@315,-440.4': [
          'npc-black-belt-kick',
          'Black Belt',
          'Faixa Preta do chute na estrada: vença o parceiro dele e ele ensina Mega Kick ao seu Pokémon.',
        ],
        'Fossil Hunter Abel@283.4,-397.8': [
          'npc-fossil-hunter-abel',
          'Fossil Hunter Abel',
          'Abel, Caçador de Fósseis, no Sítio dos Fósseis. Pedido “O que caiu em cima dos ossos”: leve 2 Stardust para ele — recompensa de Super Potion ×2, Everstone, Peat Block e 700 de dinheiro.',
        ],
        'Angler Quim@331.6,-401.6': [
          'npc-angler-quim',
          'Angler Quim',
          'Pescador Quim, na beira da Lagoa do Vale.',
        ],
        'Stallkeeper Jonas@346,-400.6': [
          'npc-stallkeeper-jonas',
          'Stallkeeper Jonas',
          'Barraqueiro Jonas, na Parada do Vale.',
        ],
        'Dona Íris@357.4,-397.6': [
          'npc-dona-iris',
          'Dona Íris',
          'Dona Íris, da Parada do Vale. Pedido “Os ladrões de alface”: derrote 6 Rattata, Sentret, Pidgey ou Zigzagoon selvagens dos bandos do Campo do Vale (ou Ekans e Hoothoot à noite) — recompensa de Great Ball ×3, Sitrus Berry ×2, Razor Claw e 600 de dinheiro.',
        ],
        'Tired Traveler@341.6,-396': [
          'npc-tired-traveler',
          'Tired Traveler',
          'Viajante cansado, na Parada do Vale.',
        ],
      }[key];
      if (!info) throw new Error(`NPC sem descrição na Rota 4: ${key}`);
      return npcPin(npc, origin, ...info);
    }),
    ...map.trainers.map((trainer) =>
      trainerPin(
        trainer,
        origin,
        ...{
          hiker_narrows: ['Hiker Narrows', 'No estreito da estrada: ninguém passa sem passar por ele.'],
          lass_crissy: ['Lass Crissy', 'Na estrada leste, procurando Pokémon cogumelo.'],
          pue_r4s_hiker_bento: ['Hiker Bento', 'No Vale Baixo, perto do Sítio dos Fósseis.'],
          pue_r4s_lass_nanda: ['Lass Nanda', 'Na Lagoa do Vale: a lagoa é dela até o meio-dia, a menos que você vença.'],
          pue_r4s_youngster_davi: ['Youngster Davi', 'No Campo do Vale, guardando a horta da Dona Íris.'],
          pue_r4s_maniac_ulisses: ['Poké Maniac Ulisses', 'No Vale Baixo, rastreando luzes que pousam atrás das árvores.'],
        }[trainer.id],
      ),
    ),
    ...signPins(map, origin),
    ...map.items.map((item) => itemPin(item, origin)),
    arrivalPin(
      map,
      origin,
      'r4_pond',
      'Saída leste (Cerulean City)',
      'Chegada nomeada no leste da estrada: a ponte leva a Cerulean City.',
    ),
    arrivalPin(
      map,
      origin,
      'r4_valley_west',
      'Entrada oeste do Vale Baixo',
      'Chegada nomeada no oeste do Vale Baixo: oeste para o Sítio dos Fósseis, leste para a Parada do Vale e Cerulean.',
    ),
    arrivalPin(
      map,
      origin,
      'r4_valley_crater',
      'Chegada da Little Crater',
      'Chegada nomeada junto à Cratera Pequena, no leste do Vale Baixo.',
    ),
  ],
  tables: {
    route_4: table('route_4', 'Rota 4 (estrada)', 'estrada-oeste'),
    route_4_vale: table('route_4_vale', 'Vale Baixo', 'vale-oeste'),
    route_4_vale_horda: table(
      'route_4_vale_horda',
      'Campo do Vale (bandos)',
      'vale-oeste',
      'Bandos de 4 a 6 no campo: de dia os da horta da Dona Íris; à noite Ekans e Hoothoot.',
    ),
    route_4_cratera: table(
      'route_4_cratera',
      'Little Crater (clareira secreta)',
      'vale-leste',
      'Geodude de dia, Clefairy à noite, e os raros Solrock, Lunatone e Elgyem.',
    ),
    route_4_lagoa: table('route_4_lagoa', 'Lagoa do Vale (nadando)', 'vale-oeste'),
    route_4_water: table('route_4_water', 'Lago da estrada (nadando)', 'estrada-leste'),
    route_4_rocks: table(
      'route_4_rocks',
      'Formações de pedra (visíveis)',
      'estrada-oeste',
      'Encontros visíveis nas formações de pedra: Geodude e o raro Rhyhorn.',
    ),
    route_4_entrance: table('route_4_entrance', 'Boca do Mt. Moon (visível)', 'estrada-oeste'),
  },
});

const out = {
  version: 'PUE 1.0.9',
  source:
    'data/maps/route_1.json, route_2.json, route_3.json e route_4.json, data/encounters/route_*.json, pond_swim.json e data/trainers.json do PUE 1.0.9',
  zones: {
    'route-1': route1,
    'route-2': route2,
    'route-3': route3,
    'route-4': route4,
  },
};
writeFileSync(
  new URL('../src/data/route-inner-maps.json', import.meta.url),
  `${JSON.stringify(out, null, 1)}\n`,
);
for (const entry of Object.values(out.zones)) {
  console.log(
    entry.id,
    entry.floors
      .map(
        (f) =>
          `${f.label} ${f.width}x${f.height} ${f.pins.length} pinos ${f.habitat.length} spawns ${f.art.trees.length} árvores ${f.art.props.length} props`,
      )
      .join(' · '),
    Object.keys(entry.tables).join(','),
  );
}
