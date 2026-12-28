// Gera src/data/route-inner-maps.json (mapas internos do lote 5: Rotas
// 1, 2, 3 e 4; lote 6: Rotas 5, 6, 7 e 8; lote 7: Rotas 9, 10, 11 e 12;
// lote 8: Rotas 13, 14, 15 e 16; lote 9: Rotas 17, 18, 19 e 20;
// lote 10: Rotas 21, 22, 23, 24, 25 e 26 + Casa do Mar (Sea Cottage)
// + Morro dos Moinhos (Mill Hill) — um mapa inteiro por trecho) a
// partir dos arquivos do Pokémon Ultimate Evolved 1.0.11, somente
// leitura.
// As zonas já publicadas (Rotas 1 a 20) são preservadas como estão, sem
// reler os arquivos delas: as tabelas publicadas são as efetivas curadas
// dos lotes anteriores, que os arquivos brutos de data/encounters não
// reproduzem sozinhos. Para regenerar tudo dos arquivos (ex.: versão
// nova do jogo), rode com PUE_REGEN_ALL=1 e confira o diff das zonas
// antigas antes de aceitar.
//
// Uso: PUE_DATA_DIR=/caminho/para/JogoExtraido/data node scripts/build-route-inner-maps.mjs
//
// Fontes (nada de posição inventada):
// - data/maps/route_1.json … route_26.json e galeford_city.json
//   retângulos 128×85,5 (Rota 1),
//   146×188 (Rota 2), 216×74 (Rota 3), 168×76 (Rota 4), 156×80 (Rota 5),
//   48×80 (Rota 6), 48×40 (Rota 7), 144×40 (Rota 8), 144×40 (Rota 9),
//   96×160 (Rota 10), 184×40 (Rota 11), 48×270 (Rota 12), 144×48
//   (Rota 13), 48×120 (Rota 14), 128×40 (Rota 15), 96×40 (Rota 16),
//   48×320 (Rota 17, Estrada da Bicicleta em faixa vertical longa),
//   120×40 (Rota 18), 90×120 (Rota 19, canal do mar recortado entre as
//   pedras nos trechos), 240×40 (Rota 20, mar com ilhotas de areia),
//   130×193,5 (Rota 21, canal das ilhotas recortado em 96 de largura),
//   92×60 (Rota 22), 80×220 (Rota 23, subida recortada em 64 de
//   largura), 48×80 (Rota 24, Ponte Nugget), 144×114 (Rota 25, cabo
//   de Cerulean com promontório ao norte) e 220×70 (Rota 26, vale
//   ventoso). Casa do Mar e Morro dos Moinhos não têm arquivo próprio:
//   são recortes honestos da Rota 25 e da faixa oeste de
//   galeford_city.json (New Bark Town), rotulados nas notas das zonas:
//   clareiras
//   secretas nomeadas, construções, portas, placas com o texto real,
//   itens (incl. escondidos), treinadores, NPCs, chegadas, estáticos,
//   caminhos, água, grama alta, planaltos, cercas, ponte, árvores e
//   spawn zones de cada tabela;
// - data/encounters/route_*.json, pond_swim.json e power_plant_lot.json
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
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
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
    // Areia real do arquivo (praia da Rota 19, ilhotas da Rota 20,
    // calçada da Estrada da Bicicleta na Rota 17).
    sand: clipAll(
      (map.floor ?? []).filter((f) => f.tex === 'sand').map((f) => f.rect),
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
  awakening: 'Awakening',
  burn_heal: 'Burn Heal',
  elixir: 'Elixir',
  nugget: 'Nugget',
  everstone: 'Everstone',
  honey: 'Honey',
  sitrus_berry: 'Sitrus Berry',
  rawst_berry: 'Rawst Berry',
  lum_berry: 'Lum Berry',
  leppa_berry: 'Leppa Berry',
  tm40: 'TM40 Aerial Ace',
  chesto_berry: 'Chesto Berry',
  cheri_berry: 'Cheri Berry',
  max_ether: 'Max Ether',
  nanab_berry: 'Nanab Berry',
  x_defense: 'X Defense',
  super_repel: 'Super Repel',
  tm48: 'TM48 Skill Swap',
  hyper_potion: 'Hyper Potion',
  leftovers: 'Leftovers',
  iron: 'Iron',
  pp_up: 'PP Up',
  zinc: 'Zinc',
  pinap_berry: 'Pinap Berry',
  tm18: 'TM18 Rain Dance',
  full_restore: 'Full Restore',
  max_revive: 'Max Revive',
  max_elixir: 'Max Elixir',
  ultra_ball: 'Ultra Ball',
  aspear_berry: 'Aspear Berry',
  big_pearl: 'Big Pearl',
  bluk_berry: 'Bluk Berry',
  net_ball: 'Net Ball',
  tm43: 'TM43 X-Scissor',
  tm45: 'TM45 Attract',
  sharp_beak: 'Sharp Beak',
  soothe_bell: 'Soothe Bell',
  max_repel: 'Max Repel',
};
const itemPin = (item, origin) => ({
  id: item.uid,
  category: 'item',
  item: item.item,
  hidden: Boolean(item.hidden),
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
// texto real da placa, sem tradução inventada. Placas bilíngues
// (Rota 26 e Morro dos Moinhos, linhas [EN, PT]) citam o texto real
// em português com langIndex 1.
const signPins = (map, origin, langIndex = 0) =>
  map.signs.map((sign) => {
    const lines = sign.lines.map((line) =>
      Array.isArray(line) ? (line[langIndex] ?? line[0]) : line,
    );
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

// Zona já publicada no dataset: preserva como está (ver cabeçalho).
let publishedZones = {};
try {
  publishedZones = JSON.parse(
    readFileSync(new URL('../src/data/route-inner-maps.json', import.meta.url), 'utf8'),
  ).zones;
} catch {
  // Sem dataset publicado: gera todas as zonas dos arquivos.
}
// Índice uid -> item de TODOS os arquivos data/maps/*.json, para enriquecer
// os pinos de item das zonas preservadas (que não passam por itemPin) com
// item/hidden sem alterar o conteúdo curado já publicado.
const itemByUid = {};
for (const file of readdirSync(join(dataDir, 'maps'))) {
  if (!file.endsWith('.json')) continue;
  const mapData = read(`maps/${file}`);
  for (const entry of mapData.items ?? []) itemByUid[entry.uid] = entry;
}
const enrichItemPins = (node) => {
  if (Array.isArray(node)) {
    node.forEach(enrichItemPins);
  } else if (node && typeof node === 'object') {
    if (node.category === 'item' && node.item === undefined) {
      const source = itemByUid[node.id];
      if (source) {
        node.item = source.item;
        node.hidden = Boolean(source.hidden);
      }
    }
    Object.values(node).forEach(enrichItemPins);
  }
  return node;
};
const preservedZone = (id) =>
  process.env.PUE_REGEN_ALL ? undefined : enrichItemPins(publishedZones[id]);

// ---------- Rota 1 ----------
const route1 = preservedZone('route-1') ?? zone('route_1', {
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
      'Clareira secreta no extremo sudeste da trilha leste, com tabela própria: Pichu, Abra e Vulpix, e os raros Eevee e Togepi de peso 1.',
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
      'Tabela própria da clareira secreta do sudeste: Eevee e Togepi têm peso 1.',
    ),
    pond_swim: table('pond_swim', 'Lago da trilha leste (nadando)', 'trilha-leste'),
  },
});

// ---------- Rota 2 ----------
const route2 = preservedZone('route-2') ?? zone('route_2', {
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
      'Clareira secreta no extremo noroeste do prado, com tabela própria: Psyduck, Slowpoke e o Marill de peso 10.',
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
      'Tabela própria da nascente do noroeste: o Marill tem peso 10.',
    ),
    pond_swim: table('pond_swim', 'Lagoa do prado (nadando)', 'sul'),
  },
});

// ---------- Rota 3 ----------
const route3 = preservedZone('route-3') ?? zone('route_3', {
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
const route4 = preservedZone('route-4') ?? zone('route_4', {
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
      'Clareira secreta do Vale Baixo, com tabela própria: Geodude de dia, Clefairy de dia e à noite, e os raros Solrock, Lunatone, Elgyem e Cleffa. A estaca prateada marca o local de pesquisa G-04.',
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
      'Geodude de dia, Clefairy de dia e à noite, e os raros Solrock, Lunatone, Elgyem e Cleffa.',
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

// ---------- Rota 5 ----------
const route5 = preservedZone('route-5') ?? zone('route_5', {
  id: 'route-5',
  name: 'Route 5',
  pt: 'Rota 5',
  defaultPin: 'r5_boss',
  defaultFloor: 'sul',
  floors: [
    {
      id: 'norte',
      label: 'Norte (canal)',
      pt: 'Trecho norte da Rota 5',
      rect: [432, -386, 96, 41],
    },
    {
      id: 'sul',
      label: 'Sul (creche e portão)',
      pt: 'Trecho sul da Rota 5',
      rect: [432, -345, 96, 39],
    },
    {
      id: 'pastos',
      label: 'Pastos da Creche',
      pt: 'Pastos da Creche da Rota 5',
      rect: [528, -386, 60, 80],
    },
  ],
  intro:
    'A Rota 5 inteira, desenhada da geometria do jogo: a estrada de Cerulean City ao portão sul de Saffron City, o canal e a lagoa a oeste, a Creche Pokémon com os hóspedes no cercado, o pomar, a casa do Caminho Subterrâneo e a Clareira do Ronrono do Persian — e, a leste, os Pastos da Creche, com a Pista dos Pastos, o Campo das Ovelhas, o Berçário e o Ninhal. Toque num pino para ver o que há ali; os botões de encontro destacam as zonas de spawn de cada tabela.',
  note: 'O portão de Saffron fica fechado enquanto a Equipe Rocket ocupa a cidade (fala do guia nos dados); o Caminho Subterrâneo liga Cerulean City a Vermilion City por baixo de Saffron. Entradas marcadas “nadando” são do canal e da lagoa.',
  pins: (map, origin) => [
    clearingPin(
      map,
      origin,
      'r5_boss',
      'Clareira do Ronrono',
      'Clareira secreta no bosque atrás da casa do Caminho Subterrâneo: o Persian estático de nv. 25 ronda por aqui — dá para ouvir o ronrono depois dos arbustos, como conta o montanhista da estrada.',
    ),
    clearingPin(
      map,
      origin,
      'r5l_ninhal',
      'O Ninhal',
      'Clareira secreta no canto sudeste dos Pastos, com tabela própria de bebês: Pichu, Cleffa e Igglybuff, e os raros Happiny e Togepi de peso 1. A placa pintada pede silêncio: alguém pequeno está dormindo.',
      'route_5_ninhal',
    ),
    sublocalPin(
      origin,
      'day-care-pastures',
      'Day Care Pastures',
      'Pastos da Creche',
      [554.4, -347.4],
      'Largo dos Pastos da Creche, a leste da estrada (chegada nomeada): ao norte a Pista dos Pastos, ao sul o Campo das Ovelhas, e o Berçário é a casa de telhado azul, como diz a placa.',
      'route_5_pasto',
    ),
    sublocalPin(
      origin,
      'pasture-run',
      'Pasture Run',
      'Pista dos Pastos',
      [545.6, -353.2],
      'Pista de corrida dos Pastos (posição da placa): seis anéis, uma volta, a pé, de bicicleta ou montado — ouro abaixo de 16 s, prata abaixo de 19 s, bronze abaixo de 26 s. Fale com a Fiscal Rosália.',
      'route_5_pasto',
    ),
    sublocalPin(
      origin,
      'sheep-field',
      'Sheep Field',
      'Campo das Ovelhas',
      [556.6, -335],
      'Campo dos bandos dos Pastos (posição da placa): de dia bandos de Mareep, Doduo e Meowth; à noite Oddish e Houndour. Os rebanhos são amigáveis; os Doduo, não — não confunda, avisa a placa.',
      'route_5_pasto_horda',
    ),
    sublocalPin(
      origin,
      'canal-pond',
      'Canal and pond',
      'Canal e lagoa',
      [443, -320.5],
      'Lagoa no fim do canal que desce de Cerulean (centro da zona de natação): boa pesca nas duas pontas, como conta o pescador do canal.',
      'route_5_water',
    ),
    sublocalPin(
      origin,
      'orchard',
      'Orchard',
      'Pomar',
      [506, -336],
      'Pomar a leste da estrada (posição do zelador): pegue o que cair no chão — os Meowth sempre pegam.',
      'route_5',
    ),
    buildingPin(
      map,
      origin,
      'saffron_gate',
      'Saffron City south gate',
      'Portão sul de Saffron City',
      'Guarita do portão sul de Saffron City, no fim da estrada: fica fechada enquanto a Equipe Rocket ocupa a cidade.',
    ),
    buildingPin(
      map,
      origin,
      'day_care',
      'Pokémon Day Care',
      'Creche Pokémon',
      'Creche Pokémon a oeste da estrada: para deixar um Pokémon, fale com a velhinha lá dentro. Os hóspedes ficam no cercado a oeste, junto ao canal e à lagoa.',
    ),
    buildingPin(
      map,
      origin,
      'underground_path_entrance',
      'Underground Path cottage',
      'Casa do Caminho Subterrâneo',
      'Casa do Caminho Subterrâneo, no ramal leste da estrada: o túnel passa por baixo de Saffron City até Vermilion City.',
    ),
    buildingPin(
      map,
      origin,
      'r5l_bercario',
      'Nursery',
      'Berçário',
      'Berçário dos Pastos da Creche, a casa de telhado azul ao norte do largo.',
    ),
    staticPin(
      map,
      origin,
      'r5_boss',
      'Persian (estático)',
      'Persian da Purring Glade',
      'Encontro estático de nv. 25 na Clareira do Ronrono, com arena marcada nos dados (natureza Jolly; Fury Swipes, Bite, Pay Day e Screech).',
    ),
    staticPin(
      map,
      origin,
      'r5_daycare_yard',
      'Pikachu (cercado da Creche)',
      'Pikachu do cercado',
      'Pikachu de nv. 5 no cercado da Creche (estático sem batalha nos dados).',
    ),
    staticPin(
      map,
      origin,
      'r5_boarder_psyduck',
      'Psyduck (hóspede da Creche)',
      'Psyduck hóspede',
      'Psyduck de um treinador, hospedado na Creche, nadando junto à cerca. Parece feliz.',
    ),
    staticPin(
      map,
      origin,
      'r5_boarder_clefairy',
      'Clefairy (hóspede da Creche)',
      'Clefairy hóspede',
      'Clefairy de um treinador, hospedada na Creche. Parece feliz.',
    ),
    staticPin(
      map,
      origin,
      'r5_boarder_growlithe',
      'Growlithe (hóspede da Creche)',
      'Growlithe hóspede',
      'Growlithe de um treinador, hospedado na Creche. Parece feliz.',
    ),
    staticPin(
      map,
      origin,
      'r5_boarder_doduo',
      'Doduo (hóspede da Creche)',
      'Doduo hóspede',
      'Doduo de um treinador, hospedado na Creche. Parece feliz.',
    ),
    staticPin(
      map,
      origin,
      'r5_boarder_eevee',
      'Eevee (hóspede da Creche)',
      'Eevee hóspede',
      'Eevee de um treinador, hospedado na Creche. Parece feliz.',
    ),
    ...map.npcs.map((npc) => {
      const key = `${npc.name}@${npc.pos[0]},${npc.pos[1]}`;
      const info = {
        'Hiker@490.6,-317.4': [
          'npc-hiker-glade',
          'Hiker',
          'Montanhista na estrada, perto do portão: algo grande ronda o bosque atrás da casa do Caminho Subterrâneo — dá para ouvir o ronrono depois dos arbustos (o Persian da Clareira do Ronrono).',
        ],
        'Fisher@442.4,-371.6': [
          'npc-fisher-canal',
          'Fisher',
          'Pescador na beira do canal: o canal desce até a lagoa, com boa pesca nas duas pontas.',
        ],
        'Orchard Keeper@506,-336': [
          'npc-orchard-keeper',
          'Orchard Keeper',
          'Zelador do pomar: pegue o que cair no chão — os Meowth sempre pegam.',
        ],
        'Picnicker@471.6,-353.2': [
          'npc-picnicker-daycare',
          'Picnicker',
          'Piqueniqueira junto à cerca da Creche: os hóspedes assistem a cada mordida do sanduíche.',
        ],
        'Caretaker@458,-350': [
          'npc-caretaker-water',
          'Caretaker',
          'Cuidadora da Creche, junto à água da cerca: os hóspedes adoram nadar a tarde toda.',
        ],
        'Caretaker@448.6,-338': [
          'npc-caretaker-walk',
          'Caretaker',
          'Cuidador da Creche: eles passeiam com os hóspedes ao longo do canal duas vezes por dia.',
        ],
        'Caretaker@463.4,-342.2': [
          'npc-caretaker-door',
          'Caretaker',
          'Cuidadora na porta da Creche: para deixar um Pokémon, fale com a velhinha lá dentro.',
        ],
        'Gate Guide@483.4,-315.6': [
          'npc-gate-guide-r5',
          'Gate Guide',
          'Guia do portão: o portão de Saffron está fechado porque a Equipe Rocket tomou a cidade — pegue o Caminho Subterrâneo, na casa a leste da estrada, que vai por baixo de Saffron até Vermilion City.',
        ],
        'Dairy Seller Zulmira@551.6,-350.4': [
          'npc-dairy-seller-zulmira',
          'Dairy Seller Zulmira',
          'Vendedora de laticínios Zulmira, no largo dos Pastos da Creche.',
        ],
        'Handler Joca@557.6,-348.6': [
          'npc-handler-joca',
          'Handler Joca',
          'Tratador Joca, no largo dos Pastos da Creche. Pedido “A entrega do leite”: leve o leite de hoje ao Entregador Rui, que espera ao lado da placa da Creche — recompensa de Milk ×2, Great Ball ×2 e 500 de dinheiro.',
        ],
        'Courier Rui@475.8,-336.2': [
          'npc-courier-rui',
          'Courier Rui',
          'Entregador Rui, ao lado da placa da Creche: é para ele a entrega do leite do pedido do Tratador Joca.',
        ],
        'Steward Rosália@543.6,-355.4': [
          'npc-steward-rosalia',
          'Steward Rosália',
          'Fiscal Rosália, junto à Pista dos Pastos: é com ela que se marca o tempo da volta dos seis anéis.',
        ],
        'Shepherd Lina@558.6,-338.6': [
          'npc-shepherd-lina',
          'Shepherd Lina',
          'Pastora Lina, no Campo das Ovelhas. Pedido “A décima segunda ovelha”: um Mareep dela sumiu — usa fita vermelha e gosta de pedra; encontre e avise — recompensa de Super Potion ×2, Cheri Berry ×3, Black Augurite e 450 de dinheiro.',
        ],
      }[key];
      if (!info) throw new Error(`NPC sem descrição na Rota 5: ${key}`);
      return npcPin(npc, origin, ...info);
    }),
    ...map.trainers.map((trainer) =>
      trainerPin(
        trainer,
        origin,
        ...{
          pue_r5l_tamer_inacio: [
            'Tamer Inácio',
            'No extremo leste dos Pastos: amansa os rápidos para a Creche.',
          ],
          pue_r5l_lass_olga: [
            'Lass Olga',
            'Na beira do Campo das Ovelhas, vendo os bebês brincarem — e vencendo.',
          ],
          pue_r5l_jogger_caio: [
            'Jogger Breno',
            'Na Pista dos Pastos, na décima nona volta do dia.',
          ],
        }[trainer.id],
      ),
    ),
    ...signPins(map, origin),
    ...map.items.map((item) => itemPin(item, origin)),
    arrivalPin(
      map,
      origin,
      'r5_north',
      'Saída norte (Cerulean City)',
      'Chegada nomeada no norte da estrada: sai para Cerulean City.',
    ),
    arrivalPin(
      map,
      origin,
      'r5_gate',
      'Saída sul (portão de Saffron City)',
      'Chegada nomeada diante do portão sul de Saffron City.',
    ),
    arrivalPin(
      map,
      origin,
      'r5_pastures_gate',
      'Entrada dos Pastos da Creche',
      'Chegada nomeada no portão dos Pastos da Creche, a leste da estrada.',
    ),
  ],
  tables: {
    route_5: table('route_5', 'Rota 5 (estrada e prado)', 'norte'),
    route_5_grove: table('route_5_grove', 'Bosques da estrada', 'norte'),
    route_5_water: table('route_5_water', 'Canal e lagoa (nadando)', 'sul'),
    route_5_pasto: table('route_5_pasto', 'Pastos da Creche', 'pastos'),
    route_5_pasto_horda: table(
      'route_5_pasto_horda',
      'Campo das Ovelhas (bandos)',
      'pastos',
      'Bandos de 4 a 6 no campo: de dia Mareep, Doduo e Meowth; à noite Oddish e Houndour.',
    ),
    route_5_ninhal: table(
      'route_5_ninhal',
      'O Ninhal (clareira secreta)',
      'pastos',
      'Tabela de bebês da clareira do sudeste: Happiny e Togepi têm peso 1.',
    ),
  },
});

// ---------- Rota 6 ----------
const route6 = preservedZone('route-6') ?? zone('route_6', {
  id: 'route-6',
  name: 'Route 6',
  pt: 'Rota 6',
  defaultPin: 'r6_boss',
  defaultFloor: 'sul',
  floors: [
    {
      id: 'norte',
      label: 'Norte (túnel)',
      pt: 'Trecho norte da Rota 6',
      rect: [456, -196, 48, 46],
    },
    {
      id: 'sul',
      label: 'Sul (lagoa e clareira)',
      pt: 'Trecho sul da Rota 6',
      rect: [456, -150, 48, 34],
    },
  ],
  intro:
    'A Rota 6 inteira, desenhada da geometria do jogo: a estrada do portão sul de Saffron City a Vermilion City, o cruzamento com a casa do Caminho Subterrâneo, o bosque dos insetos, a lagoa, a área de piquenique e a Clareira da Fúria do Primeape, no sudoeste. Toque num pino para ver o que há ali; os botões de encontro destacam as zonas de spawn de cada tabela.',
  note: 'O portão de Saffron fica fechado enquanto a Equipe Rocket ocupa a cidade (fala do guia nos dados); o Caminho Subterrâneo liga Vermilion City a Cerulean City. Entradas marcadas “nadando” são da lagoa. Ricky e Nancy estão numa conversa privada e dá para passar sem batalhar (marcados como evitáveis nos dados).',
  pins: (map, origin) => [
    clearingPin(
      map,
      origin,
      'r6_boss',
      'Clareira da Fúria',
      'Clareira secreta no sudoeste da rota: o Primeape estático de nv. 25 passou pelo acampamento à noite e foi para as árvores do sudoeste, como conta o campista.',
    ),
    sublocalPin(
      origin,
      'bug-grove',
      'Bug grove',
      'Bosque dos insetos',
      [466.5, -161],
      'Bosque a oeste do cruzamento (centro da zona de spawn): Caterpie, Weedle e Venipede de dia; Venonat e Paras à noite.',
      'route_6_bug',
    ),
    sublocalPin(
      origin,
      'pond',
      'Pond',
      'Lagoa',
      [466.5, -149],
      'Lagoa a oeste da estrada (centro da zona de natação): Magikarp, Poliwag, Goldeen e Tympole nadando.',
      'route_6_water',
    ),
    sublocalPin(
      origin,
      'picnic-ground',
      'Picnic Ground',
      'Área de piquenique',
      [495, -159],
      'Área de piquenique a leste da estrada (centro da zona de spawn), ao sul da casa do Caminho Subterrâneo.',
      'route_6',
    ),
    buildingPin(
      map,
      origin,
      'r6_saffron_gate',
      'Saffron City south gate',
      'Portão sul de Saffron City',
      'Guarita do portão sul de Saffron City, no início norte da estrada: fica fechada enquanto a Equipe Rocket ocupa a cidade.',
    ),
    buildingPin(
      map,
      origin,
      'underground_path',
      'Underground Path hut',
      'Casa do Caminho Subterrâneo',
      'Casa do Caminho Subterrâneo, a leste do cruzamento: o túnel passa por baixo de Saffron City até Cerulean City.',
    ),
    staticPin(
      map,
      origin,
      'r6_boss',
      'Primeape (estático)',
      'Primeape da Fury Hollow',
      'Encontro estático de nv. 25 na Clareira da Fúria, com arena marcada nos dados (natureza Adamant): chama um Mankey de nv. 15 para ajudar.',
    ),
    ...map.npcs.map((npc) => {
      const info = {
        'Gate Guide': [
          'npc-gate-guide-r6',
          'Gate Guide',
          'Guia do portão: o portão de Saffron está fechado porque a Equipe Rocket tomou a cidade — pegue o Caminho Subterrâneo, na casa a leste do cruzamento, que vai por baixo de Saffron até Cerulean City.',
        ],
        Camper: [
          'npc-camper-r6',
          'Camper',
          'Campista no sul da estrada: algo grande passou pelo acampamento à noite — um Primeape, talvez — e foi para as árvores do sudoeste (a Clareira da Fúria).',
        ],
        Traveller: [
          'npc-traveller-r6',
          'Traveller',
          'Viajante a oeste do cruzamento, esperando a corrente de ar do túnel: o Caminho Subterrâneo é escuro, mas seco.',
        ],
      }[npc.name];
      return npcPin(npc, origin, ...info);
    }),
    ...map.trainers.map((trainer) =>
      trainerPin(
        trainer,
        origin,
        ...{
          route6_keigo: [
            'Bug Catcher Keigo',
            'Na estrada, ao sul do cruzamento: diz que há poucos insetos por aqui.',
          ],
          route6_ricky: [
            'Camper Ricky',
            'Na estrada, numa conversa privada com a Nancy — dá para passar sem batalhar.',
          ],
          route6_nancy: [
            'Picnicker Nancy',
            'Na estrada, numa conversa privada com o Ricky — dá para passar sem batalhar.',
          ],
          route6_elijah: ['Bug Catcher Elijah', 'No leste da estrada, com a Butterfree dele.'],
          route6_isabelle: ['Picnicker Isabelle', 'No sul da estrada, com três Pidgey.'],
          route6_jeff: ['Camper Jeff', 'No sul da estrada, logo depois da Isabelle.'],
        }[trainer.id],
      ),
    ),
    ...signPins(map, origin),
    ...map.items.map((item) => itemPin(item, origin)),
    arrivalPin(
      map,
      origin,
      'r6_north',
      'Saída norte (portão de Saffron City)',
      'Chegada nomeada no norte da estrada, diante do portão sul de Saffron City.',
    ),
    arrivalPin(
      map,
      origin,
      'r6_south',
      'Saída sul (Vermilion City)',
      'Chegada nomeada no sul da estrada: sai para Vermilion City.',
    ),
  ],
  tables: {
    route_6: table('route_6', 'Rota 6 (estrada)', 'norte'),
    route_6_bug: table('route_6_bug', 'Bosques da estrada', 'norte'),
    route_6_water: table('route_6_water', 'Lagoa (nadando)', 'sul'),
  },
});

// ---------- Rota 7 ----------
const route7 = preservedZone('route-7') ?? zone('route_7', {
  id: 'route-7',
  name: 'Route 7',
  pt: 'Rota 7',
  defaultPin: 'r7_boss',
  floors: [
    { id: 'rota-inteira', label: 'Rota inteira', pt: 'Rota 7 inteira', rect: [384, -286, 48, 40] },
  ],
  intro:
    'A Rota 7 inteira num mapa só, desenhada da geometria do jogo: a estrada curta de Celadon City ao portão oeste de Saffron City, os gramados, a casa do Caminho Subterrâneo para a Rota 8 e Lavender Town, e a Clareira da Brasa do Growlithe, no sudoeste. Toque num pino para ver o que há ali; o botão de encontro destaca as zonas de spawn da tabela.',
  note: 'O portão oeste de Saffron está fechado (placa nos dados); o Caminho Subterrâneo é o desvio para a Rota 8. Não há treinadores nesta rota nos arquivos do jogo.',
  pins: (map, origin) => [
    clearingPin(
      map,
      origin,
      'r7_boss',
      'Clareira da Brasa',
      'Clareira secreta no sudoeste da rota: algo quente dorme aqui, e há uma trilha curta de entrada logo a oeste do gramado, como conta o montanhista.',
    ),
    sublocalPin(
      origin,
      'west-lawn',
      'West lawn',
      'Gramado oeste',
      [405.5, -279],
      'Gramado a oeste da casa do Caminho Subterrâneo (chegada nomeada do gramado), com zonas de spawn da tabela da rota.',
      'route_7',
    ),
    buildingPin(
      map,
      origin,
      'r7_saffron_gate',
      'Saffron City west gate',
      'Portão oeste de Saffron City',
      'Guarita do portão oeste de Saffron City, no fim leste da estrada: fechada, como diz a placa.',
    ),
    buildingPin(
      map,
      origin,
      'r7_ug_hut',
      'Underground Path hut',
      'Casa do Caminho Subterrâneo',
      'Casa do Caminho Subterrâneo: o túnel vai para leste, por baixo das colinas, até a Rota 8 — longo e silencioso, mas poupa passar por Saffron.',
    ),
    staticPin(
      map,
      origin,
      'r7_boss',
      'Growlithe (estático)',
      'Growlithe da Ember Hollow',
      'Encontro estático de nv. 26 na Clareira da Brasa, com arena marcada nos dados (natureza Naive): chama dois Growlithe, de nv. 22 e 20, para ajudar.',
    ),
    ...map.npcs.map((npc) => {
      const info = {
        Attendant: [
          'npc-attendant-r7',
          'Attendant',
          'Atendente junto à casa do Caminho Subterrâneo: o túnel vai para leste, por baixo das colinas, até a Rota 8.',
        ],
        Hiker: [
          'npc-hiker-r7',
          'Hiker',
          'Montanhista no gramado leste: algo quente dorme numa clareira no sudoeste, com uma trilha curta de entrada logo a oeste do gramado — é o Growlithe da Clareira da Brasa.',
        ],
      }[npc.name];
      return npcPin(npc, origin, ...info);
    }),
    ...signPins(map, origin),
    ...map.items.map((item) => itemPin(item, origin)),
    arrivalPin(
      map,
      origin,
      'r7_west',
      'Saída oeste (Celadon City)',
      'Chegada nomeada no oeste da estrada: sai para Celadon City.',
    ),
    arrivalPin(
      map,
      origin,
      'r7_east',
      'Saída leste (portão de Saffron City)',
      'Chegada nomeada no leste da estrada, diante do portão oeste de Saffron City.',
    ),
  ],
  tables: {
    route_7: table('route_7', 'Rota 7 (gramados)', 'rota-inteira'),
  },
});

// ---------- Rota 8 ----------
const route8 = preservedZone('route-8') ?? zone('route_8', {
  id: 'route-8',
  name: 'Route 8',
  pt: 'Rota 8',
  defaultPin: 'r8_boss',
  defaultFloor: 'leste',
  floors: [
    {
      id: 'oeste',
      label: 'Oeste (acampamento)',
      pt: 'Trecho oeste da Rota 8',
      rect: [568, -286, 72, 40],
    },
    {
      id: 'leste',
      label: 'Leste (lagoa e clareira)',
      pt: 'Trecho leste da Rota 8',
      rect: [640, -286, 72, 40],
    },
  ],
  intro:
    'A Rota 8 inteira, desenhada da geometria do jogo: a estrada do portão leste de Saffron City a Lavender Town, o acampamento dos motoqueiros, a casa do Caminho Subterrâneo para Celadon City, o bosque do piquenique, a lagoa do moinho e a Clareira da Serpente do Arbok, no canto nordeste — com a fileira de treinadores ao longo da estrada. Toque num pino para ver o que há ali; os botões de encontro destacam as zonas de spawn de cada tabela.',
  note: 'O portão de Saffron fica fechado enquanto a Equipe Rocket ocupa a cidade (fala do guia nos dados); o Caminho Subterrâneo liga a Rota 8 a Celadon City. Entradas marcadas “nadando” são da lagoa do moinho. A placa do ramo do túnel diz “East, to CELADON CITY” nos dados do jogo, embora Celadon fique a oeste; o texto da placa foi mantido como está.',
  pins: (map, origin) => [
    clearingPin(
      map,
      origin,
      'r8_boss',
      'Clareira da Serpente',
      'Clareira secreta no canto nordeste da rota: um Arbok enorme fica por aqui, com uma passagem estreita de entrada ao norte da estrada, como contam os montanhistas.',
    ),
    sublocalPin(
      origin,
      'camp-ground',
      'Camp Ground',
      'Acampamento dos motoqueiros',
      [575.2, -259.4],
      'Parada de descanso dos motoqueiros no oeste da rota (posição da placa): mantenha o lugar arrumado.',
      'route_8',
    ),
    sublocalPin(
      origin,
      'picnic-grove',
      'Picnic grove',
      'Bosque do piquenique',
      [635, -276.5],
      'Bosque ao norte da estrada (centro da zona de spawn), com tabela própria: Pikachu e Nincada raros, e Kadabra à noite. Um Pokémon curioso chega perto de quem senta um pouco, conta a piqueniqueira.',
      'route_8_grove',
    ),
    sublocalPin(
      origin,
      'mill-pond',
      'Mill pond',
      'Lagoa do moinho',
      [656, -266],
      'Lagoa comprida que cruza a estrada no trecho leste (centro da faixa de água): Magikarp, Poliwag e Dewpider nadando.',
      'route_8_water',
    ),
    buildingPin(
      map,
      origin,
      'r8_saffron_gate',
      'Saffron City east gate',
      'Portão leste de Saffron City',
      'Guarita do portão leste de Saffron City, no início oeste da estrada: fechada, como diz a placa.',
    ),
    buildingPin(
      map,
      origin,
      'r8_ug_hut',
      'Underground Path hut',
      'Casa do Caminho Subterrâneo',
      'Casa do Caminho Subterrâneo, logo a leste do portão: o túnel vai para oeste, por baixo das colinas, até a Rota 7 e Celadon City.',
    ),
    staticPin(
      map,
      origin,
      'r8_boss',
      'Arbok (estático)',
      'Arbok da Serpent Hollow',
      'Encontro estático de nv. 28 na Clareira da Serpente, com arena marcada nos dados (natureza Careful): chama dois Ekans, de nv. 20 e 18, para ajudar.',
    ),
    ...map.npcs.map((npc) => {
      const key = `${npc.name}@${npc.pos[0]},${npc.pos[1]}`;
      const info = {
        'Hiker@708.4,-262': [
          'npc-hiker-r8-east',
          'Hiker',
          'Montanhista no leste da estrada: algo grande fica na clareira do canto nordeste — um Arbok, ele jura — com uma passagem estreita ao norte da estrada.',
        ],
        'Picnicker@633,-281.6': [
          'npc-picnicker-r8',
          'Picnicker',
          'Piqueniqueira no gramado norte: um Pokémon curioso chega perto de quem senta um pouco; e algo grande vive na clareira do nordeste, talvez um Arbok.',
        ],
        'Camper@633,-253': [
          'npc-camper-r8',
          'Camper',
          'Campista no gramado sul: ontem um choro veio do gramado — um pequeno encurralado. Se ouvir, corra: só acontece uma vez por dia.',
        ],
        'Gate Guide@572.8,-267.4': [
          'npc-gate-guide-r8',
          'Gate Guide',
          'Guia do portão: o portão de Saffron está fechado porque a Equipe Rocket tomou a cidade — pegue o Caminho Subterrâneo, na casa logo a leste, que vai por baixo das colinas até Celadon City.',
        ],
        'Attendant@583.2,-264.8': [
          'npc-attendant-r8',
          'Attendant',
          'Atendente junto à casa do Caminho Subterrâneo: o túnel vai para oeste, por baixo das colinas, até a Rota 7.',
        ],
        'Hiker@576.6,-270.6': [
          'npc-hiker-r8-west',
          'Hiker',
          'Montanhista no oeste da estrada: algo grande vive na clareira do extremo nordeste — um Arbok enorme, ele jura — e a passagem estreita fica ao norte da estrada, depois do primeiro gramado.',
        ],
      }[key];
      if (!info) throw new Error(`NPC sem descrição na Rota 8: ${key}`);
      return npcPin(npc, origin, ...info);
    }),
    ...map.trainers.map((trainer) =>
      trainerPin(
        trainer,
        origin,
        ...{
          route8_julia: ['Lass Julia', 'No leste da estrada, com duas Clefairy.'],
          route8_rich: [
            'Gamer Rich',
            'No leste da estrada: jogos e Pokémon são como amendoim, não consegue parar.',
          ],
          route8_glenn: [
            'Super Nerd Glenn',
            'Na estrada, a oeste da lagoa do moinho, com a estratégia dos Grimer.',
          ],
          route8_eli_anne: [
            'Twins Eli & Anne',
            'Na estrada, com o poder das gêmeas: Clefairy e Jigglypuff.',
          ],
          route8_paige: ['Lass Paige', 'Na fileira de treinadores da estrada: coleciona Nidoran.'],
          route8_leslie: [
            'Super Nerd Leslie',
            'Na fileira de treinadores da estrada, presa aqui pelos portões de Saffron.',
          ],
          route8_andrea: ['Lass Andrea', 'Na fileira de treinadores da estrada, com três Meowth.'],
          route8_megan: ['Lass Megan', 'Na fileira de treinadores da estrada, com cinco Pokémon.'],
          route8_jaren: [
            'Biker Jaren',
            'Na fileira de treinadores da estrada: saia da frente ou ele passa por cima.',
          ],
          route8_stan: [
            'Gamer Stan',
            'Na estrada, a leste da casa do Caminho Subterrâneo: vamos jogar um jogo.',
          ],
          route8_ricardo: ['Biker Ricardo', 'Na estrada, com a bicicleta falhando.'],
          route8_aidan: [
            'Super Nerd Aidan',
            'Na estrada, logo a leste da casa do Caminho Subterrâneo: como vai sua nota de química?',
          ],
        }[trainer.id],
      ),
    ),
    ...signPins(map, origin),
    ...map.items.map((item) => itemPin(item, origin)),
    arrivalPin(
      map,
      origin,
      'r8_gate',
      'Saída oeste (portão de Saffron City)',
      'Chegada nomeada no oeste da estrada, diante do portão leste de Saffron City.',
    ),
    arrivalPin(
      map,
      origin,
      'r8_lavender',
      'Saída leste (Lavender Town)',
      'Chegada nomeada no leste da estrada: sai para Lavender Town.',
    ),
  ],
  tables: {
    route_8: table('route_8', 'Rota 8 (gramados)', 'oeste'),
    route_8_grove: table('route_8_grove', 'Bosque do piquenique', 'oeste'),
    route_8_water: table('route_8_water', 'Lagoa do moinho (nadando)', 'leste'),
  },
});

// ---------- Rota 9 ----------
const route9 = preservedZone('route-9') ?? zone('route_9', {
  id: 'route-9',
  name: 'Route 9',
  pt: 'Rota 9',
  defaultPin: 'r9_boss',
  defaultFloor: 'leste',
  floors: [
    {
      id: 'oeste',
      label: 'Oeste (prado)',
      pt: 'Trecho oeste da Rota 9',
      rect: [558, -446, 72, 40],
    },
    {
      id: 'leste',
      label: 'Leste (lagoa e clareira)',
      pt: 'Trecho leste da Rota 9',
      rect: [630, -446, 72, 40],
    },
  ],
  intro:
    'A Rota 9 inteira, desenhada da geometria do jogo: a estrada de Cerulean City ao Túnel de Pedra, o prado oeste, a crista de pedra, a moita fechada e a lagoa do pomar, e a Clareira da Poeira do Sandslash, ao sul da estrada no trecho leste. Toque num pino para ver o que há ali; os botões de encontro destacam as zonas de spawn de cada tabela.',
  note: 'Entradas marcadas “nadando” são da lagoa do pomar. O Ditto aparece nas tabelas com peso 0 nos dados do jogo.',
  pins: (map, origin) => [
    clearingPin(
      map,
      origin,
      'r9_boss',
      'Clareira da Poeira',
      'Clareira secreta ao sul da estrada, no trecho leste: um Sandslash grande cava aqui com uma ninhada de Sandshrew, e a entrada é o caminho estreito em frente ao montanhista da estrada.',
    ),
    sublocalPin(
      origin,
      'west-meadow',
      'Meadow',
      'Prado oeste',
      [572, -428],
      'Prado do início da rota (chegada nomeada): os treinadores só começam onde a estrada curva, conta a piqueniqueira.',
      'route_9',
    ),
    sublocalPin(
      origin,
      'ridge',
      'Ridge',
      'Crista de pedra',
      [665.5, -437.75],
      'Crista de pedra ao norte da estrada (centro da zona de spawn): Geodude, Sandshrew e Spearow, e o Rookidee de peso 10 de dia.',
      'route_9_ridge',
    ),
    sublocalPin(
      origin,
      'thicket',
      'Thicket',
      'Moita fechada',
      [636, -414.4],
      'Moita fechada ao sul da estrada (centro da zona de spawn): Caterpie e Weedle, Metapod e Kakuna, e o Pancham de peso 4 de dia.',
      'route_9_thicket',
    ),
    sublocalPin(
      origin,
      'orchard-pond',
      'Orchard pond',
      'Lagoa do pomar',
      [644.5, -414.5],
      'Lagoa ao lado da moita (centro da zona de natação): Magikarp e Poliwag nadando. O campista da beira diz que os arbustos de fruta são livres.',
      'route_9_water',
    ),
    staticPin(
      map,
      origin,
      'r9_boss',
      'Sandslash (estático)',
      'Sandslash da Dust Hollow',
      'Encontro estático de nv. 27 na Clareira da Poeira, com arena marcada nos dados (natureza Adamant): chama dois Sandshrew, de nv. 21 e 19, para ajudar.',
    ),
    ...map.npcs.map((npc) => {
      const key = `${npc.name}@${npc.pos[0]},${npc.pos[1]}`;
      const info = {
        'Picnicker@568.4,-421.6': [
          'npc-picnicker-r9',
          'Picnicker',
          'Piqueniqueira no prado oeste: um Pokémon chega perto de quem senta um pouco.',
        ],
        'Hiker@624.6,-417': [
          'npc-hiker-r9-ridge',
          'Hiker',
          'Montanhista na grama fechada do meio da rota: não há como contornar, pise com cuidado. Pedras como estas abrigam coisas maiores mais a leste.',
        ],
        'Camper@634.2,-414.4': [
          'npc-camper-r9',
          'Camper',
          'Campista na beira da lagoa do pomar: os arbustos de fruta são livres, pegue alguns para a caminhada longa.',
        ],
        'Hiker@668,-434.6': [
          'npc-hiker-r9-boss',
          'Hiker',
          'Montanhista na estrada, em frente à entrada da Clareira da Poeira: algo grande cava na clareira ao sul — um Sandslash com uma ninhada de Sandshrew. Ele bate forte e se enterra.',
        ],
      }[key];
      if (!info) throw new Error(`NPC sem descrição na Rota 9: ${key}`);
      return npcPin(npc, origin, ...info);
    }),
    ...map.trainers.map((trainer) =>
      trainerPin(
        trainer,
        origin,
        ...{
          route9_alicia: ['Picnicker Alicia', 'Na estrada, onde ela curva depois do prado.'],
          route9_jeremy: ['Hiker Jeremy', 'Na estrada, ao lado da Alicia.'],
          route9_brent: ['Bug Catcher Brent', 'Na grama ao sul da estrada, no meio da rota.'],
          route9_chris: ['Camper Chris', 'Na grama ao sul da estrada, ao lado do Brent.'],
          route9_drew: ['Camper Drew', 'Na estrada leste, depois da lagoa.'],
          route9_conner: ['Bug Catcher Conner', 'Na estrada leste, ao lado do Drew.'],
          route9_brice: ['Hiker Brice', 'Na fileira de treinadores do fim da estrada.'],
          route9_caitlin: ['Picnicker Caitlin', 'Na fileira de treinadores do fim da estrada.'],
          route9_alan: ['Hiker Alan', 'Na fileira de treinadores do fim da estrada, já perto da Rota 10.'],
        }[trainer.id],
      ),
    ),
    ...signPins(map, origin),
    ...map.items.map((item) => itemPin(item, origin)),
    arrivalPin(
      map,
      origin,
      'r9_west',
      'Saída oeste (Cerulean City)',
      'Chegada nomeada no oeste da estrada: sai para Cerulean City.',
    ),
    arrivalPin(
      map,
      origin,
      'r9_east',
      'Saída leste (Rota 10)',
      'Chegada nomeada no leste da estrada: segue para a Rota 10 e o Túnel de Pedra.',
    ),
  ],
  tables: {
    route_9: table('route_9', 'Rota 9 (prado e estrada)', 'oeste'),
    route_9_ridge: table('route_9_ridge', 'Crista de pedra', 'oeste'),
    route_9_thicket: table('route_9_thicket', 'Moita fechada', 'leste'),
    route_9_water: table('route_9_water', 'Lagoa do pomar (nadando)', 'leste'),
  },
});

// ---------- Rota 10 ----------
const route10 = preservedZone('route-10') ?? zone('route_10', {
  id: 'route-10',
  name: 'Route 10',
  pt: 'Rota 10',
  defaultPin: 'r10_onix',
  floors: [
    {
      id: 'norte',
      label: 'Norte (túnel e Usina)',
      pt: 'Trecho norte da Rota 10',
      rect: [702, -446, 96, 64],
    },
    {
      id: 'sul',
      label: 'Sul (Lavender)',
      pt: 'Trecho sul da Rota 10',
      rect: [702, -382, 96, 96],
    },
  ],
  intro:
    'A Rota 10 inteira, desenhada da geometria do jogo: do fim da Rota 9 ao Túnel de Pedra, com o Centro Pokémon, a Clareira do Cascalho do Onix no canto noroeste, o rio e a Usina do outro lado — onde o Zapdos espera no pátio norte — e o trecho sul, da saída do túnel até Lavender Town. Toque num pino para ver o que há ali; os botões de encontro destacam as zonas de spawn de cada tabela.',
  note: 'A ponte para a Usina está fechada (placa nos dados: o vão caiu no rio); o Zapdos do pátio norte só aparece depois do desfecho da Silph (flag nos dados). Entradas marcadas “nadando” são do rio, que corre ao longo dos dois trechos. O Ditto aparece nas tabelas com peso 0 nos dados do jogo.',
  pins: (map, origin) => [
    clearingPin(
      map,
      origin,
      'r10_onix',
      'Clareira do Cascalho',
      'Clareira secreta no canto noroeste da rota, atrás da placa: algo enorme anda cavando por aqui, contam a piqueniqueira do prado e o ajudante do Centro Pokémon.',
    ),
    sublocalPin(
      origin,
      'north-meadow',
      'Meadow',
      'Prado norte',
      [716.5, -423.5],
      'Prado do trecho norte (centro da zona de spawn), antes do Túnel de Pedra.',
      'route_10',
    ),
    sublocalPin(
      origin,
      'power-plant-lot',
      'Power Plant lot',
      'Pátio da Usina',
      [785, -395],
      'Pátio da Usina, do outro lado do rio (centro da zona de spawn): Magnemite e Voltorb, Pawmi e Electrike de dia, Grimer à noite, e o Elekid de peso 4.',
      'power_plant_lot',
    ),
    sublocalPin(
      origin,
      'river',
      'River',
      'Rio da Rota 10',
      [766, -365.5],
      'Rio que corre ao longo da rota (centro da zona de natação): Magikarp, Goldeen e Poliwag, e Psyduck, Slowpoke e Tadbulb de peso 10.',
      'route_10_water',
    ),
    sublocalPin(
      origin,
      'south-crags',
      'Crags',
      'Penhascos do sul',
      [728, -307.25],
      'Penhascos do trecho sul (centro da zona de spawn): Geodude e Sandshrew, e o Onix de peso 30.',
      'route_10_crag',
    ),
    buildingPin(
      map,
      origin,
      'route10_center',
      'Route 10 Pokémon Center',
      'Centro Pokémon da Rota 10',
      'Centro Pokémon junto à boca norte do Túnel de Pedra. O ajudante lá dentro guarda uma Everstone para quem capturou 20 espécies, conta o ajudante da praça.',
    ),
    doorPin(
      map,
      origin,
      'rock_tunnel_north',
      'Rock Tunnel north entrance',
      'Entrada norte do Túnel de Pedra',
      'Boca norte do Túnel de Pedra: o desvio para Lavender Town, como diz a placa.',
    ),
    doorPin(
      map,
      origin,
      'rock_tunnel_south',
      'Rock Tunnel south entrance',
      'Entrada sul do Túnel de Pedra',
      'Boca sul do Túnel de Pedra, no trecho sul da rota, a caminho de Lavender Town.',
    ),
    doorPin(
      map,
      origin,
      'power_plant',
      'Power Plant entrance',
      'Entrada da Usina',
      'Porta sul da Usina, do outro lado do rio.',
    ),
    doorPin(
      map,
      origin,
      'power_plant_north',
      'Power Plant north entrance',
      'Entrada norte da Usina',
      'Porta norte da Usina, junto ao pátio onde o Zapdos espera.',
    ),
    staticPin(
      map,
      origin,
      'r10_onix',
      'Onix (estático)',
      'Onix da Gravel Hollow',
      'Encontro estático de nv. 26 na Clareira do Cascalho, com arena marcada nos dados (natureza Adamant): chama dois Geodude, de nv. 22 e 20, para ajudar.',
    ),
    staticPin(
      map,
      origin,
      'r10_zapdos',
      'Zapdos (estático)',
      'Zapdos da Usina',
      'Encontro estático de nv. 65 no pátio norte da Usina, com arena marcada nos dados: só aparece depois do desfecho da Silph e chama dois Magneton, de nv. 58 e 56, quando a vida cai pela metade.',
    ),
    ...map.npcs.map((npc) => {
      const key = `${npc.name}@${npc.pos[0]},${npc.pos[1]}`;
      const info = {
        'Picnicker@723,-421.6': [
          'npc-picnicker-r10',
          'Picnicker',
          'Piqueniqueira no prado norte: algo grande dorme na clareira do canto noroeste.',
        ],
        'Hiker Aide@721.4,-392.6': [
          'npc-hiker-aide-r10',
          'Hiker Aide',
          'Ajudante na praça do Centro Pokémon: algo enorme anda cavando na clareira do canto noroeste, atrás da placa da rota — ele não chega perto. O ajudante dentro do Centro Pokémon guarda uma Everstone para quem capturou 20 espécies.',
        ],
      }[key];
      if (!info) throw new Error(`NPC sem descrição na Rota 10: ${key}`);
      return npcPin(npc, origin, ...info);
    }),
    ...map.trainers.map((trainer) =>
      trainerPin(
        trainer,
        origin,
        ...{
          route10_heidi: ['Picnicker Heidi', 'Na praça ao sul do Centro Pokémon.'],
          route10_mark: ['Poké Maniac Mark', 'Na praça ao sul do Centro Pokémon, ao lado da Heidi.'],
          route10_clark: ['Hiker Clark', 'No trecho sul, logo depois da saída do túnel.'],
          route10_carol: ['Picnicker Carol', 'No trecho sul, ao lado do Clark.'],
          route10_trent: ['Hiker Trent', 'No trecho sul, na descida para Lavender Town.'],
          route10_herman: ['Poké Maniac Herman', 'No trecho sul, ao lado do Trent.'],
        }[trainer.id],
      ),
    ),
    ...signPins(map, origin),
    ...map.items.map((item) => itemPin(item, origin)),
    arrivalPin(
      map,
      origin,
      'r10_west',
      'Entrada oeste (Rota 9)',
      'Chegada nomeada no oeste do prado norte: vem da Rota 9.',
    ),
    arrivalPin(
      map,
      origin,
      'r10_landing',
      'Margem do rio (ponte fechada)',
      'Chegada nomeada na margem oeste do rio, junto à ponte fechada para a Usina.',
    ),
    arrivalPin(
      map,
      origin,
      'r10_south',
      'Saída sul (Lavender Town)',
      'Chegada nomeada no sul da rota: Lavender Town e a Torre Pokémon ficam logo adiante, como diz a placa.',
    ),
  ],
  tables: {
    route_10: table('route_10', 'Rota 10 (prado e estrada)', 'norte'),
    route_10_crag: table('route_10_crag', 'Penhascos', 'norte'),
    power_plant_lot: table('power_plant_lot', 'Pátio da Usina', 'norte'),
    route_10_water: table(
      'route_10_water',
      'Rio (nadando)',
      'norte',
      'O rio corre ao longo dos dois trechos; a zona de natação é recortada em cada mapa.',
    ),
  },
});

// ---------- Rota 11 ----------
const route11 = preservedZone('route-11') ?? zone('route_11', {
  id: 'route-11',
  name: 'Route 11',
  pt: 'Rota 11',
  defaultPin: 'r11_boss',
  defaultFloor: 'leste',
  floors: [
    {
      id: 'oeste',
      label: 'Oeste (Caverna de Diglett)',
      pt: 'Trecho oeste da Rota 11',
      rect: [528, -96, 92, 40],
    },
    {
      id: 'leste',
      label: 'Leste (portão e clareira)',
      pt: 'Trecho leste da Rota 11',
      rect: [620, -96, 92, 40],
    },
  ],
  intro:
    'A Rota 11 inteira, desenhada da geometria do jogo: a estrada de Vermilion City à Rota 12, a boca sul da Caverna de Diglett e a lagoa no oeste, o portão da rota e a Clareira das Tocas do Dugtrio, ao norte do portão, depois da pedra solitária. Toque num pino para ver o que há ali; os botões de encontro destacam as zonas de spawn de cada tabela.',
  note: 'Entradas marcadas “nadando” são da lagoa do oeste, onde só Magikarp e Poliwag aparecem. O Ditto aparece na tabela com peso 0 nos dados do jogo.',
  pins: (map, origin) => [
    clearingPin(
      map,
      origin,
      'r11_boss',
      'Clareira das Tocas',
      'Clareira secreta ao norte do portão, depois da pedra solitária: uma clareira cheia de tocas frescas, e algo grande mora lá, conta o montanhista da Caverna de Diglett.',
    ),
    sublocalPin(
      origin,
      'pond',
      'Pond',
      'Lagoa',
      [541.5, -70.5],
      'Lagoa do trecho oeste (centro da zona de natação): só Magikarp e Poliwag nadando — os pescadores de verdade foram para os píeres da Rota 12, conta o pescador da beira.',
      'route_11_water',
    ),
    sublocalPin(
      origin,
      'east-field',
      'East field',
      'Campo leste',
      [691, -82.5],
      'Campo depois do portão (centro da zona de spawn), no caminho da Rota 12.',
      'route_11',
    ),
    buildingPin(
      map,
      origin,
      'r11_gate',
      'Route 11 gatehouse',
      'Portão da Rota 11',
      'Guarita do portão da Rota 11, entre o campo dos treinadores e o campo leste.',
    ),
    doorPin(
      map,
      origin,
      'digletts_cave',
      "Diglett's Cave south entrance",
      'Entrada sul da Caverna de Diglett',
      'Boca sul da Caverna de Diglett: os Diglett cavaram a caverna inteira e os túneis sobem por todo o campo, conta o montanhista.',
    ),
    staticPin(
      map,
      origin,
      'r11_boss',
      'Dugtrio (estático)',
      'Dugtrio da Burrow Hollow',
      'Encontro estático de nv. 24 na Clareira das Tocas, com arena marcada nos dados.',
    ),
    ...map.npcs.map((npc) => {
      const info = {
        Hiker: [
          'npc-hiker-r11',
          'Hiker',
          'Montanhista junto à boca sul da Caverna de Diglett: ao norte do portão, depois da pedra solitária, há uma clareira cheia de tocas frescas — algo grande mora lá (o Dugtrio da Clareira das Tocas).',
        ],
        Fisherman: [
          'npc-fisherman-r11',
          'Fisherman',
          'Pescador na beira da lagoa: só Magikarp morde aqui; os pescadores de verdade foram para os píeres da Rota 12.',
        ],
      }[npc.name];
      return npcPin(npc, origin, ...info);
    }),
    ...map.trainers.map((trainer) =>
      trainerPin(
        trainer,
        origin,
        ...{
          route11_eddie: ['Youngster Eddie', 'Na estrada, a leste da Caverna de Diglett.'],
          route11_hugo: ['Gamer Hugo', 'No campo ao sul da estrada, no trecho oeste.'],
          route11_dave: ['Youngster Dave', 'Na estrada, no meio do trecho oeste.'],
          route11_dillon: ['Youngster Dillon', 'Na estrada, ao lado do Dave.'],
          route11_bernie: ['Engineer Bernie', 'No campo ao sul da estrada, com dois Magnemite e um Magneton.'],
          route11_jasper: ['Gamer Jasper', 'No campo ao sul da estrada, no meio da rota.'],
          route11_braxton: ['Engineer Braxton', 'No norte do campo, com um Magnemite só.'],
          route11_yasu: ['Youngster Yasu', 'No campo ao sul da estrada, já no trecho leste.'],
          route11_darian: ['Gamer Darian', 'No norte do campo leste, perto das tocas.'],
          route11_dirk: ['Gamer Dirk', 'No campo ao sul da estrada, antes do portão.'],
        }[trainer.id],
      ),
    ),
    ...signPins(map, origin),
    ...map.items.map((item) => itemPin(item, origin)),
    arrivalPin(
      map,
      origin,
      'r11_west',
      'Saída oeste (Vermilion City)',
      'Chegada nomeada no oeste da estrada: sai para Vermilion City.',
    ),
    arrivalPin(
      map,
      origin,
      'r11_east',
      'Saída leste (Rota 12)',
      'Chegada nomeada no leste da estrada: segue para a Rota 12, entre Lavender Town e Fuchsia City, como diz a placa.',
    ),
  ],
  tables: {
    route_11: table('route_11', 'Rota 11 (campo e estrada)', 'oeste'),
    route_11_water: table('route_11_water', 'Lagoa (nadando)', 'oeste'),
  },
});

// ---------- Rota 12 ----------
const route12 = preservedZone('route-12') ?? zone('route_12', {
  id: 'route-12',
  name: 'Route 12',
  pt: 'Rota 12',
  defaultPin: 'static-r12_snorlax',
  defaultFloor: 'centro',
  floors: [
    {
      id: 'norte',
      label: 'Norte (portão)',
      pt: 'Trecho norte da Rota 12',
      rect: [712, -246, 48, 90],
    },
    {
      id: 'centro',
      label: 'Centro (píeres e Snorlax)',
      pt: 'Trecho central da Rota 12',
      rect: [712, -156, 48, 90],
    },
    {
      id: 'sul',
      label: 'Sul (casa de pesca)',
      pt: 'Trecho sul da Rota 12',
      rect: [712, -66, 48, 90],
    },
  ],
  intro:
    'A Rota 12 inteira, desenhada da geometria do jogo: a passarela de madeira de Lavender Town à Rota 13, o portão norte e a área de pesca esportiva, os píeres cheios de pescadores, o Snorlax dormindo atravessado nas tábuas no trecho central e a casa de pesca no sul. Toque num pino para ver o que há ali; os botões de encontro destacam as zonas de spawn de cada tabela.',
  note: 'Não há clareira secreta nesta rota nos arquivos do jogo. Fique nas tábuas: a água funda não é lugar de nadar, avisa o montanhista — as entradas marcadas “nadando” são dos píeres. O Ditto aparece na tabela com peso 0 nos dados do jogo. Gia & Jes e Justin estão marcados como evitáveis nos dados.',
  pins: (map, origin) => [
    sublocalPin(
      origin,
      'woodcutters-hollow',
      "A Woodcutter's Hollow",
      'Clareira do Lenhador',
      [730, -231.4],
      'Clareira do trecho norte (posição da placa): “deixe as frutas nas árvores”, pede a placa.',
      'route_12_grove',
    ),
    sublocalPin(
      origin,
      'sportfishing-area',
      'Sportfishing Area',
      'Área de pesca esportiva',
      [742.4, -81],
      'Área de pesca esportiva dos píeres (posição da placa): sem rede, sem dinamite.',
      'route_12_water',
    ),
    sublocalPin(
      origin,
      'piers',
      'Piers',
      'Píeres',
      [751, -146],
      'Píeres do trecho central (centro da zona de natação): Tentacool, Krabby e Magikarp, e Horsea, Shellder e Qwilfish de peso 10.',
      'route_12_water',
    ),
    sublocalPin(
      origin,
      'woods-and-shingle',
      'Woods and shingle',
      'Bosque e margem de pedras',
      [719.5, -117],
      'Bosque e margem de pedras a oeste da passarela (centro da zona de spawn): encontros visíveis de Pidgey e Oddish de dia, Bellsprout e Venonat à noite, e o Ledian agressivo de peso 4.',
      'route_12_grove',
    ),
    buildingPin(
      map,
      origin,
      'r12_north_gate',
      'Route 12 north gate',
      'Portão norte da Rota 12',
      'Guarita do portão norte, entre Lavender Town e a área de pesca esportiva, como diz a placa.',
    ),
    buildingPin(
      map,
      origin,
      'r12_fishing_house',
      'Fishing house',
      'Casa de pesca',
      'Casa de pesca no trecho sul da passarela.',
    ),
    staticPin(
      map,
      origin,
      'r12_snorlax',
      'Snorlax (estático)',
      'Snorlax da passarela',
      'Encontro estático de nv. 31 dormindo atravessado nas tábuas: ninguém passa por ele. Só uma Poké Flute acorda o Snorlax — a do velho voluntário de Lavender Town, o Sr. Fuji, da casa junto à Torre Pokémon, conta o remendador de redes.',
    ),
    ...map.npcs.map((npc) => {
      const info = {
        Hiker: [
          'npc-hiker-r12',
          'Hiker',
          'Montanhista no início norte da rota: a estrada velha para Lavender é um tédio, mas a passarela depois dela é uma maravilha. Fique nas tábuas — a água funda não é lugar de nadar.',
        ],
        Gatekeeper: [
          'npc-gatekeeper-r12',
          'Gatekeeper',
          'Porteiro do portão norte: bem-vindo à Rota 12, cuidado com os pescadores. Algo grande dorme estrada abaixo, e dorme lá há muito tempo.',
        ],
        'Net Mender': [
          'npc-net-mender-r12',
          'Net Mender',
          'Remendador de redes junto ao Snorlax: ele dorme atravessado nas tábuas há dias e ninguém passa. Só uma Poké Flute acorda o Snorlax — a do Sr. Fuji, em Lavender Town.',
        ],
      }[npc.name];
      return npcPin(npc, origin, ...info);
    }),
    ...map.trainers.map((trainer) =>
      trainerPin(
        trainer,
        origin,
        ...{
          route12_ned: ['Fisherman Ned', 'Nos píeres do trecho central.'],
          route12_chip: ['Fisherman Chip', 'Na passarela do trecho central.'],
          route12_hank: ['Fisherman Hank', 'Nos píeres, com um Goldeen só.'],
          route12_elliot: ['Fisherman Elliot', 'Na passarela, ao norte do Snorlax.'],
          route12_gia_jes: [
            'Young Couple Gia & Jes',
            'Nos píeres, ao sul do Snorlax — dá para passar sem batalhar.',
          ],
          route12_luca: ['Rocker Luca', 'Na passarela do trecho sul, com Voltorb e Electrode.'],
          route12_justin: [
            'Camper Justin',
            'Na passarela do trecho sul — dá para passar sem batalhar.',
          ],
          route12_andrew: ['Fisherman Andrew', 'Nos píeres do extremo sul, com dois Magikarp.'],
        }[trainer.id],
      ),
    ),
    ...signPins(map, origin),
    ...map.items.map((item) => itemPin(item, origin)),
    arrivalPin(
      map,
      origin,
      'r12_north',
      'Saída norte (Lavender Town)',
      'Chegada nomeada no norte da rota: Lavender Town fica ao norte, como diz a placa.',
    ),
    arrivalPin(
      map,
      origin,
      'r12_south',
      'Saída sul (Rota 13)',
      'Chegada nomeada no sul da passarela: segue para a Rota 13.',
    ),
  ],
  tables: {
    route_12: table('route_12', 'Rota 12 (grama da passarela)', 'centro'),
    route_12_grove: table(
      'route_12_grove',
      'Bosque e margem de pedras (visíveis)',
      'norte',
      'Encontros visíveis no bosque e na margem: o Ledian agressivo tem peso 4.',
    ),
    route_12_water: table('route_12_water', 'Píeres (nadando)', 'centro'),
  },
});

// ---------- Rota 13 ----------
const route13 = preservedZone('route-13') ?? zone('route_13', {
  id: 'route-13',
  name: 'Route 13',
  pt: 'Rota 13',
  defaultPin: 'grass-pocket',
  defaultFloor: 'leste',
  floors: [
    {
      id: 'oeste',
      label: 'Oeste (cercas e faixas)',
      pt: 'Trecho oeste da Rota 13',
      rect: [616, 24, 72, 48],
    },
    {
      id: 'leste',
      label: 'Leste (bolsão e ponte)',
      pt: 'Trecho leste da Rota 13',
      rect: [688, 24, 72, 48],
    },
  ],
  intro:
    'A Rota 13 inteira, desenhada da geometria do jogo: as faixas de grama cercadas entre a Rota 14, a oeste, e a Ponte do Silêncio, ao norte do trecho leste, com o bolsão de grama fechada no extremo leste e a costa ao sul. Toque num pino para ver o que há ali; os botões de encontro destacam as zonas de spawn de cada tabela.',
  note: 'Não há clareira secreta nem estático nesta rota nos arquivos do jogo. Entradas marcadas “nadando” são da costa leste e sul. Sheila & Lola batalham em dupla; Sheila, Lola, Gwen, Robert e Perry estão marcados como evitáveis nos dados.',
  pins: (map, origin) => [
    sublocalPin(
      origin,
      'grass-pocket',
      'Grass pocket',
      'Bolsão de grama',
      [714, 40.5],
      'Bolsão de grama fechada no extremo leste (centro da zona de spawn): “cheio de Pokémon selvagens, pise com cuidado”, avisa o remendador de cercas. De dia, Pidgey em manada e o Farfetch’d de peso 5; à noite, Venonat e o Noctowl agressivo.',
      'route_13',
    ),
    sublocalPin(
      origin,
      'shore-fields',
      'Shore fields',
      'Campos da costa',
      [679.5, 35.5],
      'Faixas de grama ao norte das cercas (centro da zona de spawn): encontros visíveis de Pidgey e Oddish em manada de dia, Bellsprout e Venonat à noite.',
      'route_13_grove',
    ),
    sublocalPin(
      origin,
      'south-shore',
      'South shore',
      'Costa sul (nadando)',
      [720, 67],
      'Costa ao sul da rota (centro da zona de natação): Magikarp, Krabby e Goldeen, e o Starmie de peso 4,55.',
      'route_13_water',
    ),
    ...map.npcs.map((npc) => {
      const info = {
        'Fence Mender': [
          'npc-fence-mender-r13',
          'Fence Mender',
          'Remendador de cercas no trecho oeste: as cercas apanham do vento que vem do mar, e o bolsão de grama do extremo leste é fechado de Pokémon selvagens.',
        ],
      }[npc.name];
      if (!info) throw new Error(`NPC sem descrição na Rota 13: ${npc.name}`);
      return npcPin(npc, origin, ...info);
    }),
    ...map.trainers.map((trainer) =>
      trainerPin(
        trainer,
        origin,
        ...{
          route13_alma: ['Picnicker Alma', 'Na tábua da Ponte do Silêncio, no extremo leste.'],
          route13_sebastian: ['Bird Keeper Sebastian', 'Na tábua da ponte, ao sul da Alma.'],
          route13_susie: ['Picnicker Susie', 'Na passarela do trecho leste.'],
          route13_sheila: [
            'Beauty Sheila',
            'Na faixa do meio do trecho leste, em dupla com a Lola — dá para passar sem batalhar.',
          ],
          route13_lola: [
            'Beauty Lola',
            'Na faixa do meio do trecho leste, em dupla com a Sheila — dá para passar sem batalhar.',
          ],
          route13_valerie: ['Picnicker Valerie', 'Na curva das cercas, no meio da rota.'],
          route13_gwen: [
            'Picnicker Gwen',
            'Na faixa sul do meio da rota — dá para passar sem batalhar.',
          ],
          route13_robert: [
            'Bird Keeper Robert',
            'Na faixa sul do trecho oeste — dá para passar sem batalhar.',
          ],
          route13_perry: [
            'Bird Keeper Perry',
            'Na faixa norte do trecho oeste — dá para passar sem batalhar.',
          ],
          route13_jared: ['Biker Jared', 'Na faixa do meio do trecho oeste.'],
        }[trainer.id],
      ),
    ),
    ...signPins(map, origin),
    ...map.items.map((item) => itemPin(item, origin)),
    arrivalPin(
      map,
      origin,
      'r13_east',
      'Saída norte (Ponte do Silêncio)',
      'Chegada nomeada no norte da tábua: a Ponte do Silêncio segue para a Rota 12, como diz a placa.',
    ),
    arrivalPin(
      map,
      origin,
      'r13_west',
      'Saída oeste (Rota 14)',
      'Chegada nomeada no oeste da rota: segue para a Rota 14.',
    ),
  ],
  tables: {
    route_13: table('route_13', 'Rota 13 (faixas e bolsão)', 'leste'),
    route_13_grove: table(
      'route_13_grove',
      'Campos da costa (visíveis)',
      'oeste',
      'Encontros visíveis nas faixas de grama cercadas.',
    ),
    route_13_water: table('route_13_water', 'Costa (nadando)', 'leste'),
  },
});

// ---------- Rota 14 ----------
const route14 = preservedZone('route-14') ?? zone('route_14', {
  id: 'route-14',
  name: 'Route 14',
  pt: 'Rota 14',
  defaultPin: 'r14_boss',
  defaultFloor: 'sul',
  floors: [
    {
      id: 'norte',
      label: 'Norte (faixas e curva)',
      pt: 'Trecho norte da Rota 14',
      rect: [568, 24, 48, 62],
    },
    {
      id: 'sul',
      label: 'Sul (beco e clareira)',
      pt: 'Trecho sul da Rota 14',
      rect: [568, 86, 48, 58],
    },
  ],
  intro:
    'A Rota 14 inteira, desenhada da geometria do jogo: as faixas de grama do norte, a curva e a lagoa, o beco dos motoqueiros a oeste e a Clareira da Mariposa do Venomoth, atrás das árvores a oeste do beco, com o gramado e a costa a leste e o prado do sul, na saída para a Rota 15. Toque num pino para ver o que há ali; os botões de encontro destacam as zonas de spawn de cada tabela.',
  note: 'Entradas marcadas “nadando” são da lagoa e da costa leste. Kiri & Jan batalham em dupla; quase todos os treinadores estão marcados como evitáveis nos dados (só o Marlon, não).',
  pins: (map, origin) => [
    clearingPin(
      map,
      origin,
      'r14_boss',
      'Clareira da Mariposa',
      'Clareira secreta atrás das árvores, a oeste do beco dos motoqueiros: “algo enorme adeja por lá e o pó dele põe você para dormir”, conta o observador de pássaros do gramado.',
    ),
    sublocalPin(
      origin,
      'hollow',
      'Hollow',
      'Baixada da curva',
      [586.5, 71.6],
      'Baixada de grama depois da curva (centro da zona de spawn): Oddish e Bellsprout em manada de dia, e a Chansey de peso 3 a qualquer hora.',
      'route_14',
    ),
    sublocalPin(
      origin,
      'bikers-alley',
      "Bikers' alley",
      'Beco dos motoqueiros',
      [586.5, 95],
      'Beco a oeste da estrada (centro da zona de spawn): encontros visíveis de Spearow e Pidgey de dia, e o Yanma agressivo de peso 5,38.',
      'route_14_grove',
    ),
    sublocalPin(
      origin,
      'pond',
      'Pond',
      'Lagoa (nadando)',
      [609, 78],
      'Lagoa a leste da estrada (centro da zona de natação): Magikarp, Goldeen e Poliwag, e o Quagsire de peso 8,62.',
      'route_14_water',
    ),
    staticPin(
      map,
      origin,
      'r14_boss',
      'Venomoth (estático)',
      'Venomoth da Mothwing Glade',
      'Encontro estático de nv. 33 na Clareira da Mariposa, com arena marcada nos dados.',
    ),
    ...map.npcs.map((npc) => {
      const info = {
        'Old Birder': [
          'npc-old-birder-r14',
          'Old Birder',
          'Observador de pássaros no gramado leste: os criadores de pássaros treinam ao longo da estrada, e algo enorme adeja atrás das árvores a oeste do beco dos motoqueiros — o pó dele põe você para dormir (o Venomoth da Clareira da Mariposa).',
        ],
      }[npc.name];
      if (!info) throw new Error(`NPC sem descrição na Rota 14: ${npc.name}`);
      return npcPin(npc, origin, ...info);
    }),
    ...map.trainers.map((trainer) =>
      trainerPin(
        trainer,
        origin,
        ...{
          route14_carter: [
            'Bird Keeper Carter',
            'Na faixa oeste do trecho norte — dá para passar sem batalhar.',
          ],
          route14_mitch: [
            'Bird Keeper Mitch',
            'Na faixa oeste do trecho norte, ao sul do Carter — dá para passar sem batalhar.',
          ],
          route14_beck: [
            'Bird Keeper Beck',
            'Na curva da estrada — dá para passar sem batalhar.',
          ],
          route14_marlon: ['Bird Keeper Marlon', 'Na estrada, ao sul da curva.'],
          route14_isaac: [
            'Biker Isaac',
            'No beco dos motoqueiros — dá para passar sem batalhar.',
          ],
          route14_malik: [
            'Biker Malik',
            'No beco dos motoqueiros, ao sul do Isaac — dá para passar sem batalhar.',
          ],
          route14_gerald: [
            'Biker Gerald',
            'No beco dos motoqueiros, ao sul do Malik — dá para passar sem batalhar.',
          ],
          route14_lukas: [
            'Biker Lukas',
            'No fim do beco, perto da entrada da clareira — dá para passar sem batalhar.',
          ],
          route14_donald: [
            'Bird Keeper Donald',
            'No gramado leste, com um Farfetch’d só — dá para passar sem batalhar.',
          ],
          route14_benny: [
            'Bird Keeper Benny',
            'No gramado leste, ao sul do Donald — dá para passar sem batalhar.',
          ],
          route14_kiri: [
            'Twins Kiri',
            'No prado do sul, em dupla com a Jan — dá para passar sem batalhar.',
          ],
          route14_jan: [
            'Twins Jan',
            'No prado do sul, em dupla com a Kiri — dá para passar sem batalhar.',
          ],
        }[trainer.id],
      ),
    ),
    ...signPins(map, origin),
    ...map.items.map((item) => itemPin(item, origin)),
    arrivalPin(
      map,
      origin,
      'r14_east',
      'Saída leste (Rota 13)',
      'Chegada nomeada no leste do trecho norte: segue para a Rota 13.',
    ),
    arrivalPin(
      map,
      origin,
      'r14_south',
      'Saída sul (Rota 15)',
      'Chegada nomeada no prado do sul: a brecha nas árvores leva à estrada da Rota 15, acima do barranco.',
    ),
  ],
  tables: {
    route_14: table('route_14', 'Rota 14 (faixas e prado)', 'norte'),
    route_14_grove: table(
      'route_14_grove',
      'Prados da estrada (visíveis)',
      'sul',
      'Encontros visíveis nas faixas, no beco e no gramado leste.',
    ),
    route_14_water: table('route_14_water', 'Lagoa e costa (nadando)', 'norte'),
  },
});

// ---------- Rota 15 ----------
const route15 = preservedZone('route-15') ?? zone('route_15', {
  id: 'route-15',
  name: 'Route 15',
  pt: 'Rota 15',
  defaultPin: 'r15_tm18',
  defaultFloor: 'oeste',
  floors: [
    {
      id: 'oeste',
      label: 'Oeste (portão e clareira)',
      pt: 'Trecho oeste da Rota 15',
      rect: [440, 104, 64, 40],
    },
    {
      id: 'leste',
      label: 'Leste (estrada e terraço)',
      pt: 'Trecho leste da Rota 15',
      rect: [504, 104, 64, 40],
    },
  ],
  intro:
    'A Rota 15 inteira, desenhada da geometria do jogo: a estrada do portão oeste, na saída de Fuchsia City, à Rota 14, com a faixa de grama ao longo da estrada, o terraço norte dos treinadores e a clareira do extremo oeste, acima do barranco, onde fica o TM18. Toque num pino para ver o que há ali; os botões de encontro destacam as zonas de spawn de cada tabela.',
  note: 'Não há clareira secreta, estático nem água nesta rota nos arquivos do jogo. Ron & Mya batalham em dupla; todos os treinadores estão marcados como evitáveis nos dados.',
  pins: (map, origin) => [
    sublocalPin(
      origin,
      'west-clearing',
      'West clearing',
      'Clareira oeste',
      [474.5, 118.4],
      'Clareira do extremo oeste, acima do barranco (chegada nomeada): o TM18 Rain Dance fica aqui, e só se chega pelo prado da Rota 14, pela brecha nas árvores, conta o observador de pássaros.',
      'route_15',
    ),
    sublocalPin(
      origin,
      'grass-strip',
      'Grass strip',
      'Faixa de grama',
      [516.5, 123.3],
      'Faixa de grama ao longo da estrada (centro da zona de spawn): Mankey em manada e o Tauros de peso 5 de dia, Drowzee e Meowth à noite.',
      'route_15',
    ),
    sublocalPin(
      origin,
      'north-terrace',
      'North terrace',
      'Terraço norte',
      [549, 116.5],
      'Terraço norte da estrada (centro da zona de spawn): encontros visíveis de Pidgey e Oddish em manada de dia, e o Ariados agressivo de peso 4,19 à noite.',
      'route_15_grove',
    ),
    buildingPin(
      map,
      origin,
      'r15_west_gate',
      'Route 15 west gate',
      'Portão oeste da Rota 15',
      'Guarita do portão oeste, entre Fuchsia City e a estrada da Rota 15.',
    ),
    ...map.npcs.map((npc) => {
      const info = {
        Birdwatcher: [
          'npc-birdwatcher-r15',
          'Birdwatcher',
          'Observador de pássaros no extremo leste da estrada: algo está jogado no extremo oeste, acima do barranco — chega-se lá pelo prado da Rota 14, pela brecha nas árvores (o TM18 da clareira oeste).',
        ],
      }[npc.name];
      if (!info) throw new Error(`NPC sem descrição na Rota 15: ${npc.name}`);
      return npcPin(npc, origin, ...info);
    }),
    ...map.trainers.map((trainer) =>
      trainerPin(
        trainer,
        origin,
        ...{
          route15_ernest: [
            'Biker Ernest',
            'Na estrada do trecho leste — dá para passar sem batalhar.',
          ],
          route15_alex: [
            'Biker Alex',
            'Na estrada do trecho leste, a oeste do Ernest — dá para passar sem batalhar.',
          ],
          route15_grace: [
            'Beauty Grace',
            'Na beira da faixa de grama — dá para passar sem batalhar.',
          ],
          route15_olivia: [
            'Beauty Olivia',
            'Na beira da faixa de grama, a oeste da Grace — dá para passar sem batalhar.',
          ],
          route15_kindra: [
            'Picnicker Kindra',
            'Na estrada, no meio da rota — dá para passar sem batalhar.',
          ],
          route15_chester: [
            'Bird Keeper Chester',
            'Na estrada do trecho oeste — dá para passar sem batalhar.',
          ],
          route15_edwin: [
            'Bird Keeper Edwin',
            'Na beira da faixa de grama do trecho oeste — dá para passar sem batalhar.',
          ],
          route15_yazmin: [
            'Picnicker Yazmin',
            'Na estrada, perto do portão oeste — dá para passar sem batalhar.',
          ],
          route15_becky: [
            'Picnicker Becky',
            'No terraço norte — dá para passar sem batalhar.',
          ],
          route15_ron: [
            'Black Belt Ron',
            'No terraço norte, em dupla com a Mya — dá para passar sem batalhar.',
          ],
          route15_mya: [
            'Crush Girl Mya',
            'No terraço norte, em dupla com o Ron — dá para passar sem batalhar.',
          ],
          route15_celia: [
            'Picnicker Celia',
            'No terraço norte do trecho oeste, com uma Clefairy só — dá para passar sem batalhar.',
          ],
        }[trainer.id],
      ),
    ),
    ...signPins(map, origin),
    ...map.items.map((item) => itemPin(item, origin)),
    arrivalPin(
      map,
      origin,
      'r15_east',
      'Saída leste (Rota 14)',
      'Chegada nomeada no leste da estrada: segue para o prado da Rota 14.',
    ),
    arrivalPin(
      map,
      origin,
      'r15_gate',
      'Saída oeste (Fuchsia City)',
      'Chegada nomeada junto ao portão oeste: Fuchsia City fica a oeste, como diz a placa.',
    ),
  ],
  tables: {
    route_15: table('route_15', 'Rota 15 (faixa de grama)', 'oeste'),
    route_15_grove: table(
      'route_15_grove',
      'Prados da estrada (visíveis)',
      'leste',
      'Encontros visíveis na faixa leste e no terraço norte.',
    ),
  },
});

// ---------- Rota 16 ----------
const route16 = preservedZone('route-16') ?? zone('route_16', {
  id: 'route-16',
  name: 'Route 16',
  pt: 'Rota 16',
  defaultPin: 'static-r16_snorlax',
  defaultFloor: 'leste',
  floors: [
    {
      id: 'oeste',
      label: 'Oeste (casa e gramados)',
      pt: 'Trecho oeste da Rota 16',
      rect: [168, -286, 44, 40],
    },
    {
      id: 'leste',
      label: 'Leste (portões e Snorlax)',
      pt: 'Trecho leste da Rota 16',
      rect: [212, -286, 52, 40],
    },
  ],
  intro:
    'A Rota 16 inteira, desenhada da geometria do jogo: de Celadon City, a leste, aos portões da Estrada da Bicicleta, com o Snorlax dormindo atravessado na estrada em frente ao portão, a casa do trecho oeste e os gramados e o lote ao sul, no caminho da Rota 17. Toque num pino para ver o que há ali; os botões de encontro destacam as zonas de spawn de cada tabela.',
  note: 'O Snorlax bloqueia a estrada do portão da Estrada da Bicicleta (paredes de flag nos dados): só uma Poké Flute acorda ele, e o Leftovers escondido está debaixo dele. Entradas marcadas “nadando” são da costa oeste, sem acesso pela margem, conta o pescador. Lea & Jed batalham em dupla; quase todos os treinadores estão marcados como evitáveis nos dados (só o Camron, não).',
  pins: (map, origin) => [
    sublocalPin(
      origin,
      'spur',
      'Spur',
      'Espora norte',
      [242, -272.6],
      'Espora de grama ao norte da estrada (centro da zona de spawn): Doduo e Spearow em manada de dia, Grimer e Koffing à noite.',
      'route_16',
    ),
    sublocalPin(
      origin,
      'top-lawn',
      'Top lawn',
      'Gramado de cima',
      [193.5, -266.5],
      'Gramado ao sul da casa (centro da zona de spawn): encontros visíveis de Doduo e Pidgey em manada de dia, e o Munchlax de peso 4,22 a qualquer hora.',
      'route_16_grove',
    ),
    sublocalPin(
      origin,
      'south-lot',
      'South lot',
      'Lote sul',
      [188.25, -250.9],
      'Lote ao sul da estrada (centro da zona de spawn), no caminho da Rota 17: encontros visíveis de Rattata e Doduo de dia, Bellsprout e Venonat à noite.',
      'route_16_grove',
    ),
    sublocalPin(
      origin,
      'west-shore',
      'West shore',
      'Costa oeste (nadando)',
      [170, -266.5],
      'Costa no extremo oeste (centro da zona de natação): Magikarp, Krabby e Goldeen nadando — sem acesso pela margem, as pedras vão até o fim, conta o pescador.',
      'route_16_water',
    ),
    buildingPin(
      map,
      origin,
      'r16_gate_north',
      'Route 16 north gate',
      'Portão norte da Rota 16',
      'Guarita do portão norte, entre Celadon City e a estrada da Rota 16.',
    ),
    buildingPin(
      map,
      origin,
      'r16_gate_south',
      'Cycling Road gate',
      'Portão da Estrada da Bicicleta',
      'Guarita do portão sul, a entrada da Estrada da Bicicleta — com o Snorlax dormindo atravessado na estrada em frente.',
    ),
    buildingPin(
      map,
      origin,
      'r16_fly_house',
      'Route 16 house',
      'Casa da Rota 16',
      'Casa no trecho oeste, ao norte do gramado de cima.',
    ),
    staticPin(
      map,
      origin,
      'r16_snorlax',
      'Snorlax (estático)',
      'Snorlax da estrada',
      'Encontro estático de nv. 30 dormindo atravessado na estrada, em frente ao portão da Estrada da Bicicleta: ninguém consegue mover ele — talvez uma Poké Flute acorde o Snorlax, conta o garoto de Celadon. O Leftovers escondido está debaixo dele.',
    ),
    ...map.npcs.map((npc) => {
      const info = {
        'Celadon Kid': [
          'npc-celadon-kid-r16',
          'Celadon Kid',
          'Garoto de Celadon na estrada do trecho leste: um Pokémon enorme dorme atravessado na estrada do portão da Estrada da Bicicleta e ninguém consegue mover ele — talvez uma flauta acorde o Snorlax.',
        ],
        Angler: [
          'npc-angler-r16',
          'Angler',
          'Pescador na margem oeste: a gangue da Estrada da Bicicleta espanta os peixes, por isso ele fica aqui em cima — e não dá para descer até a água desta margem, as pedras vão até o fim.',
        ],
      }[npc.name];
      if (!info) throw new Error(`NPC sem descrição na Rota 16: ${npc.name}`);
      return npcPin(npc, origin, ...info);
    }),
    ...map.trainers.map((trainer) =>
      trainerPin(
        trainer,
        origin,
        ...{
          route16_lea: [
            'Young Couple Lea',
            'Na espora norte, em dupla com o Jed — dá para passar sem batalhar.',
          ],
          route16_jed: [
            'Young Couple Jed',
            'Na espora norte, em dupla com a Lea — dá para passar sem batalhar.',
          ],
          route16_lao: [
            'Biker Lao',
            'Na estrada do trecho oeste — dá para passar sem batalhar.',
          ],
          route16_koji: [
            'Cue Ball Koji',
            'Na estrada, a oeste do Lao — dá para passar sem batalhar.',
          ],
          route16_luke: [
            'Cue Ball Luke',
            'Na estrada, a oeste do Koji — dá para passar sem batalhar.',
          ],
          route16_hideo: [
            'Biker Hideo',
            'Na descida para o lote sul, com um Weezing só — dá para passar sem batalhar.',
          ],
          route16_ruben: [
            'Biker Ruben',
            'No lote sul — dá para passar sem batalhar.',
          ],
          route16_camron: ['Cue Ball Camron', 'No lote sul, ao sul do Ruben.'],
        }[trainer.id],
      ),
    ),
    ...signPins(map, origin),
    ...map.items.map((item) => itemPin(item, origin)),
    arrivalPin(
      map,
      origin,
      'r16_east',
      'Saída leste (Celadon City)',
      'Chegada nomeada no leste da estrada: Celadon City fica a leste, como diz a placa.',
    ),
    arrivalPin(
      map,
      origin,
      'r16_leg',
      'Saída sul (Rota 17)',
      'Chegada nomeada na perna sul do lote: segue para a Estrada da Bicicleta e a Rota 17.',
    ),
  ],
  tables: {
    route_16: table('route_16', 'Rota 16 (espora e estrada)', 'leste'),
    route_16_grove: table(
      'route_16_grove',
      'Gramados (visíveis)',
      'oeste',
      'Encontros visíveis no gramado de cima e no lote sul.',
    ),
    route_16_water: table('route_16_water', 'Costa oeste (nadando)', 'oeste'),
  },
});

// ---------- Rota 17 ----------
const route17 = preservedZone('route-17') ?? zone('route_17', {
  id: 'route-17',
  name: 'Route 17',
  pt: 'Rota 17',
  defaultPin: 'static-r17_boss',
  defaultFloor: 'norte',
  floors: [
    {
      id: 'norte',
      label: 'Norte (clareira e campos)',
      pt: 'Trecho norte da Rota 17',
      rect: [168, -246, 48, 80],
    },
    {
      id: 'centro-norte',
      label: 'Centro-norte (faixas e canais)',
      pt: 'Trecho centro-norte da Rota 17',
      rect: [168, -166, 48, 80],
    },
    {
      id: 'centro-sul',
      label: 'Centro-sul (faixas e lagoa)',
      pt: 'Trecho centro-sul da Rota 17',
      rect: [168, -86, 48, 80],
    },
    {
      id: 'sul',
      label: 'Sul (descida)',
      pt: 'Trecho sul da Rota 17',
      rect: [168, -6, 48, 80],
    },
  ],
  intro:
    'A Rota 17 inteira, desenhada da geometria do jogo: a Estrada da Bicicleta em faixa vertical longa, da Rota 16, ao norte, à descida que termina na Rota 18, ao sul — a Clareira do Corredor do Dodrio atrás das árvores junto ao mar, os campos do norte, as faixas cercadas dos dois lados dos canais e a lagoa do centro-sul. Toque num pino para ver o que há ali; os botões de encontro destacam as zonas de spawn de cada tabela.',
  note: 'Entradas marcadas “nadando” são dos canais, da lagoa e das costas leste e oeste. Todos os treinadores estão marcados como evitáveis nos dados. A placa do centro-sul avisa para segurar o botão B para ficar parado na descida.',
  pins: (map, origin) => [
    clearingPin(
      map,
      origin,
      'r17_boss',
      'Clareira do Corredor',
      'Clareira secreta atrás das árvores, junto ao mar no trecho norte: “um Dodrio corre para cima e para baixo atrás daquelas árvores; há uma brecha onde a grama está pisada — ele odeia ser seguido”, conta a ciclista do campo.',
    ),
    sublocalPin(
      origin,
      'north-field',
      'North field',
      'Campo norte',
      [185, -235],
      'Campo aberto na entrada norte (centro da zona de spawn): Ponyta, Doduo em manada e Voltorb de dia, o Fearow agressivo, e à noite Grimer, Koffing e os raros Weezing e Muk de peso 1.',
      'route_17',
    ),
    sublocalPin(
      origin,
      'field',
      'Field',
      'Campo das faixas',
      [188.5, -188],
      'Campo ao sul da clareira (centro da zona de spawn): encontros visíveis de Doduo e Spearow em manada e Rattata de dia, Bellsprout e Venonat à noite.',
      'route_17_grove',
    ),
    sublocalPin(
      origin,
      'causeway',
      'Causeway',
      'Faixa central de areia',
      [191.2, -108],
      'Faixa central de areia entre os dois canais (centro das zonas de spawn): encontros visíveis de Doduo, Spearow e Rattata de dia, Bellsprout e Venonat à noite. As placas de dicas ficam nesta faixa.',
      'route_17_grove',
    ),
    sublocalPin(
      origin,
      'east-lane',
      'East lane',
      'Faixa leste',
      [206.9, -122],
      'Faixa cercada a leste dos canais (centro da zona de spawn): a mesma tabela dos campos — Ponyta e Doduo de dia, Grimer e Koffing à noite, e o Ditto furtivo de peso 0.',
      'route_17',
    ),
    sublocalPin(
      origin,
      'canals',
      'Canals and pool',
      'Canais e lagoa (nadando)',
      [192.9, -26],
      'Canais e lagoa do centro-sul (centro da zona de natação): Magikarp, Krabby e Horsea nadando, e o Starmie de peso 4.',
      'route_17_water',
    ),
    sublocalPin(
      origin,
      'slope',
      'Slope',
      'Descida sul',
      [193.6, 44],
      'Descida da Estrada da Bicicleta no trecho sul (centro da zona de spawn): encontros visíveis de Doduo, Spearow e Rattata de dia, Bellsprout e Venonat à noite. A placa no fim avisa que a descida acaba ali.',
      'route_17_grove',
    ),
    staticPin(
      map,
      origin,
      'r17_boss',
      'Dodrio (estático)',
      'Dodrio da Clareira do Corredor',
      'Encontro estático de nv. 34 na Clareira do Corredor, atrás das árvores junto ao mar, com arena marcada nos dados. A Great Ball escondida está na clareira.',
    ),
    ...map.npcs.map((npc) => {
      const info = {
        Cyclist: [
          'npc-cyclist-r17',
          'Cyclist',
          'Ciclista no campo do trecho norte: um Dodrio corre para cima e para baixo atrás das árvores junto ao mar, há uma brecha onde a grama está pisada e ele odeia ser seguido.',
        ],
      }[npc.name];
      if (!info) throw new Error(`NPC sem descrição na Rota 17: ${npc.name}`);
      return npcPin(npc, origin, ...info);
    }),
    ...map.trainers.map((trainer) =>
      trainerPin(
        trainer,
        origin,
        ...{
          route17_isaiah: [
            'Cue Ball Isaiah',
            'Na estrada do trecho norte — dá para passar sem batalhar.',
          ],
          route17_virgil: [
            'Biker Virgil',
            'Na faixa oeste do trecho norte — dá para passar sem batalhar.',
          ],
          route17_raul: [
            'Cue Ball Raul',
            'Na grama alta do leste do trecho norte — dá para passar sem batalhar.',
          ],
          route17_billy: [
            'Biker Billy',
            'Na estrada, ao sul do campo — dá para passar sem batalhar.',
          ],
          route17_nikolas: [
            'Biker Nikolas',
            'Na faixa leste, ao norte dos canais — dá para passar sem batalhar.',
          ],
          route17_jamal: [
            'Cue Ball Jamal',
            'Na faixa oeste do centro-norte — dá para passar sem batalhar.',
          ],
          route17_zeek: [
            'Cue Ball Zeek',
            'Na faixa leste do centro-norte — dá para passar sem batalhar.',
          ],
          route17_corey: [
            'Cue Ball Corey',
            'Na faixa leste do centro-sul — dá para passar sem batalhar.',
          ],
          route17_jaxon: [
            'Biker Jaxon',
            'Na faixa oeste, ao sul da lagoa — dá para passar sem batalhar.',
          ],
          route17_william: [
            'Biker William',
            'Na descida do trecho sul — dá para passar sem batalhar.',
          ],
        }[trainer.id],
      ),
    ),
    ...signPins(map, origin),
    ...map.items.map((item) => itemPin(item, origin)),
    arrivalPin(
      map,
      origin,
      'r17_north',
      'Entrada norte (Rota 16)',
      'Chegada nomeada no extremo norte da estrada: segue para a Rota 16 e Celadon City.',
    ),
    arrivalPin(
      map,
      origin,
      'r17_south',
      'Saída sul (Rota 18)',
      'Chegada nomeada no fim da descida: a Estrada da Bicicleta termina e a Rota 18 segue para Fuchsia City.',
    ),
  ],
  tables: {
    route_17: table('route_17', 'Rota 17 (campos e faixas)', 'norte'),
    route_17_grove: table(
      'route_17_grove',
      'Faixas da estrada (visíveis)',
      'centro-norte',
      'Encontros visíveis no campo, na faixa central de areia, nas faixas baixas e na descida.',
    ),
    route_17_water: table('route_17_water', 'Canais e costa (nadando)', 'centro-sul'),
  },
});

// ---------- Rota 18 ----------
const route18 = preservedZone('route-18') ?? zone('route_18', {
  id: 'route-18',
  name: 'Route 18',
  pt: 'Rota 18',
  defaultPin: 'static-r18_boss',
  defaultFloor: 'oeste',
  floors: [
    {
      id: 'oeste',
      label: 'Oeste (oco e gramados)',
      pt: 'Trecho oeste da Rota 18',
      rect: [168, 74, 60, 40],
    },
    {
      id: 'leste',
      label: 'Leste (portão e lote)',
      pt: 'Trecho leste da Rota 18',
      rect: [228, 74, 60, 40],
    },
  ],
  intro:
    'A Rota 18 inteira, desenhada da geometria do jogo: o fim da Estrada da Bicicleta, da descida da Rota 17, a oeste, a Fuchsia City, a leste — o Oco Sonolento do Lickitung atrás das árvores, os gramados da costa, o portão da Estrada da Bicicleta e o lote de grama alta ao sul dele. Toque num pino para ver o que há ali; os botões de encontro destacam as zonas de spawn de cada tabela.',
  note: 'Entradas marcadas “nadando” são da baía, da costa sul e da lagoa do lote. Os três treinadores estão marcados como evitáveis nos dados. O interior do portão não entra neste mapa.',
  pins: (map, origin) => [
    clearingPin(
      map,
      origin,
      'r18_boss',
      'Oco Sonolento',
      'Clareira secreta atrás das árvores no extremo oeste: “um Lickitung enorme dorme no oco atrás daquelas árvores; ele entra e sai onde a areia passa entre os troncos — não acorde ele”, conta o pescador da costa.',
    ),
    sublocalPin(
      origin,
      'shore-lawns',
      'Shore lawns',
      'Gramados da costa',
      [198.7, 81.7],
      'Gramado ao norte da estrada (centro da zona de spawn): encontros visíveis de Doduo e Spearow em manada e Rattata de dia, Bellsprout e Venonat à noite.',
      'route_18_grove',
    ),
    sublocalPin(
      origin,
      'bay',
      'Bay',
      'Baía (nadando)',
      [217.9, 81],
      'Baía ao norte da estrada (centro da zona de natação): Magikarp, Krabby e Horsea nadando, e o Starmie de peso 4.',
      'route_18_water',
    ),
    sublocalPin(
      origin,
      'lot',
      'Lot',
      'Lote de grama alta',
      [246.3, 105.5],
      'Lote de grama alta ao sul do portão (centro da zona de spawn): Doduo em manada, Lickitung e o Fearow agressivo de dia, o Pidgeot de peso 1, e à noite Drowzee, Venomoth e o Noctowl agressivo.',
      'route_18',
    ),
    buildingPin(
      map,
      origin,
      'r18_cycling_gate',
      'Cycling Road gate',
      'Portão da Estrada da Bicicleta',
      'Guarita do portão da Estrada da Bicicleta no trecho leste: “sem pedestres”, avisa a placa ao lado. O interior não entra neste mapa.',
    ),
    staticPin(
      map,
      origin,
      'r18_boss',
      'Lickitung (estático)',
      'Lickitung do Oco Sonolento',
      'Encontro estático de nv. 34 no Oco Sonolento, atrás das árvores no extremo oeste, com arena marcada nos dados. O Ether escondido está no oco.',
    ),
    ...map.npcs.map((npc) => {
      const info = {
        Fisherman: [
          'npc-fisherman-r18',
          'Fisherman',
          'Pescador na costa do trecho oeste: um Lickitung enorme dorme no oco atrás das árvores e entra e sai onde a areia passa entre os troncos — não acorde ele.',
        ],
      }[npc.name];
      if (!info) throw new Error(`NPC sem descrição na Rota 18: ${npc.name}`);
      return npcPin(npc, origin, ...info);
    }),
    ...map.trainers.map((trainer) =>
      trainerPin(
        trainer,
        origin,
        ...{
          route18_jacob: [
            'Bird Keeper Jacob',
            'No lote de grama alta, a leste — dá para passar sem batalhar.',
          ],
          route18_wilton: [
            'Bird Keeper Wilton',
            'Na entrada oeste do lote — dá para passar sem batalhar.',
          ],
          route18_ramiro: [
            'Bird Keeper Ramiro',
            'No sul do lote, com um Dodrio só — dá para passar sem batalhar.',
          ],
        }[trainer.id],
      ),
    ),
    ...signPins(map, origin),
    ...map.items.map((item) => itemPin(item, origin)),
    arrivalPin(
      map,
      origin,
      'r18_north',
      'Entrada norte (Rota 17)',
      'Chegada nomeada no norte do trecho oeste: a descida da Estrada da Bicicleta vem da Rota 17.',
    ),
    arrivalPin(
      map,
      origin,
      'r18_east',
      'Saída leste (Fuchsia City)',
      'Chegada nomeada no extremo leste da estrada: Fuchsia City fica a leste, como diz a placa.',
    ),
  ],
  tables: {
    route_18: table('route_18', 'Rota 18 (lote de grama alta)', 'leste'),
    route_18_grove: table(
      'route_18_grove',
      'Gramados da costa (visíveis)',
      'oeste',
      'Encontros visíveis nos gramados, na areia e nas beiras da estrada.',
    ),
    route_18_water: table('route_18_water', 'Baía e costa (nadando)', 'oeste'),
  },
});

// ---------- Rota 19 ----------
const route19 = preservedZone('route-19') ?? zone('route_19', {
  id: 'route-19',
  name: 'Route 19',
  pt: 'Rota 19',
  defaultPin: 'beach',
  defaultFloor: 'norte',
  floors: [
    {
      id: 'norte',
      label: 'Norte (praia de Fuchsia)',
      pt: 'Trecho norte da Rota 19',
      rect: [352, 134, 30, 40],
    },
    {
      id: 'centro',
      label: 'Centro (canal do mar)',
      pt: 'Trecho centro da Rota 19',
      rect: [352, 174, 30, 40],
    },
    {
      id: 'sul',
      label: 'Sul (Lapras)',
      pt: 'Trecho sul da Rota 19',
      rect: [352, 214, 30, 40],
    },
  ],
  intro:
    'A Rota 19 inteira, desenhada da geometria do jogo: a rota do mar da praia de Fuchsia City, ao norte, rumo às Ilhas Seafoam e à Rota 20, ao sul, recortada no canal entre as pedras — o retângulo da rota nos arquivos é bem mais largo que o canal navegável. Toque num pino para ver o que há ali; o botão de encontro destaca as zonas de spawn da tabela do mar.',
  note: 'Não há clareira secreta nesta rota nos arquivos do jogo; a única tabela é a do mar, nadando. “Fique entre as pedras: além delas as correntes são fortes demais, até para um Pokémon grande”, avisa o salva-vidas da praia. Ao sul, o canal segue para a Rota 20 sem chegada nomeada nos dados.',
  pins: (map, origin) => [
    sublocalPin(
      origin,
      'beach',
      'Fuchsia beach',
      'Praia de Fuchsia',
      [366, 155.3],
      'Faixa de areia ao sul de Fuchsia City (centro da areia nos dados): a banhista, a criança do castelo de areia e o salva-vidas ficam aqui, e o Max Elixir escondido está na areia.',
    ),
    sublocalPin(
      origin,
      'sea-channel',
      'Sea channel',
      'Canal do mar (nadando)',
      [367, 194],
      'Canal do mar entre as pedras (centro das zonas de natação): Staryu, Tentacool e Krabby nadando, Kingler, e à noite o Starmie e o Clamperl de peso 4.',
      'route_19_water',
    ),
    staticPin(
      map,
      origin,
      'r19_boss',
      'Lapras (estático)',
      'Lapras do sul do canal',
      'Encontro estático de nv. 36 na água, no sul do canal, com arena marcada nos dados — no caminho da Rota 20.',
    ),
    ...map.npcs.map((npc) => {
      const info = {
        Beauty: [
          'npc-beauty-r19',
          'Beauty',
          'Banhista na praia de Fuchsia: o sol da praia é o melhor de Kanto, e os nadadores vão até as Ilhas Seafoam — ela, não.',
        ],
        Tuber: [
          'npc-tuber-r19',
          'Tuber',
          'Criança na areia da praia: está fazendo um castelo de areia e, quando crescer, vai atravessar o mar num Lapras.',
        ],
        Lifeguard: [
          'npc-lifeguard-r19',
          'Lifeguard',
          'Salva-vidas na praia: fique entre as pedras, porque além delas as correntes são fortes demais até para um Pokémon grande; cansado, volte para a areia e descanse.',
        ],
      }[npc.name];
      if (!info) throw new Error(`NPC sem descrição na Rota 19: ${npc.name}`);
      return npcPin(npc, origin, ...info);
    }),
    ...map.trainers.map((trainer) =>
      trainerPin(
        trainer,
        origin,
        ...{
          route19_richard: ['Swimmer Richard', 'Na beira da praia, aquecendo antes de nadar.'],
          route19_reece: ['Swimmer Reece', 'Na beira da praia, a leste do Richard.'],
          route19_tony: ['Swimmer Tony', 'Nadando no começo do canal.'],
          route19_david: ['Swimmer David', 'Nadando no leste do canal.'],
          route19_douglas: ['Swimmer Douglas', 'Nadando no oeste do canal.'],
          route19_matthew: ['Swimmer Matthew', 'Nadando no leste do centro do canal.'],
          route19_lia: ['Swimmer Lia', 'Nadando no oeste do sul, cuidando do irmão Luc.'],
          route19_luc: ['Swimmer Luc', 'Nadando ao lado da irmã Lia.'],
          route19_axle: ['Swimmer Axle', 'Nadando no sul do canal: “estas águas são traiçoeiras”.'],
          route19_alice: ['Swimmer Alice', 'Nadando no leste do sul do canal.'],
          route19_anya: ['Swimmer Anya', 'Nadando no oeste do sul do canal.'],
          route19_connie: [
            'Swimmer Connie',
            'Nadando no sul do canal, cansada de nadar com os amigos.',
          ],
        }[trainer.id],
      ),
    ),
    ...signPins(map, origin),
    ...map.items.map((item) => itemPin(item, origin)),
    arrivalPin(
      map,
      origin,
      'r19_start',
      'Entrada norte (Fuchsia City)',
      'Chegada nomeada no caminho ao norte da praia: Fuchsia City fica ao norte, como diz a placa da rota do mar.',
    ),
  ],
  tables: {
    route_19_water: table('route_19_water', 'Mar da Rota 19 (nadando)', 'centro'),
  },
});

// ---------- Rota 20 ----------
const route20 = preservedZone('route-20') ?? zone('route_20', {
  id: 'route-20',
  name: 'Route 20',
  pt: 'Rota 20',
  defaultPin: 'seafoam_east',
  defaultFloor: 'centro',
  floors: [
    {
      id: 'oeste',
      label: 'Oeste (ilhotas)',
      pt: 'Trecho oeste da Rota 20',
      rect: [88, 214, 80, 40],
    },
    {
      id: 'centro',
      label: 'Centro (Ilhas Seafoam)',
      pt: 'Trecho centro da Rota 20',
      rect: [168, 214, 80, 40],
    },
    {
      id: 'leste',
      label: 'Leste (mar aberto)',
      pt: 'Trecho leste da Rota 20',
      rect: [248, 214, 80, 40],
    },
  ],
  intro:
    'A Rota 20 inteira, desenhada da geometria do jogo: a rota do mar em faixa horizontal longa, de Cinnabar Island, a oeste, à Rota 19, a leste — as ilhotas de areia do oeste e do centro e as duas entradas das Ilhas Seafoam no trecho centro. Toque num pino para ver o que há ali; os botões de encontro destacam as zonas de spawn de cada tabela.',
  note: 'Não há clareira secreta, estático nem NPC nesta rota nos arquivos do jogo. As entradas das Ilhas Seafoam levam ao mapa interno das ilhas, já na wiki. Nas pontas oeste e leste não há chegada nomeada nos dados: o mar segue para Cinnabar Island e para a Rota 19.',
  pins: (map, origin) => [
    sublocalPin(
      origin,
      'big-islet',
      'Big islet',
      'Ilhota grande',
      [137, 228.2],
      'Ilhota de areia do trecho oeste (centro da zona de spawn): Krabby, Seel e Slowpoke em terra, e de dia o Kingler e o Dewgong de peso 10. A Stardust escondida está na ilhota.',
      'route_20_grove',
    ),
    sublocalPin(
      origin,
      'roger-islet',
      'Roger islet',
      'Ilhota do Roger',
      [174, 233.2],
      'Ilhota de areia do trecho centro (centro da zona de spawn), onde o Bird Keeper Roger pousou com o Pokémon pássaro dele: Krabby, Seel e Slowpoke em terra.',
      'route_20_grove',
    ),
    sublocalPin(
      origin,
      'east-sea',
      'East sea',
      'Mar do leste (nadando)',
      [285, 236],
      'Mar aberto do trecho leste (centro das zonas de natação): Seel, Shellder e Tentacool nadando, o Mantine de peso 4, o Lapras de peso 1 e o Wartortle de peso 0,3.',
      'route_20_water',
    ),
    doorPin(
      map,
      origin,
      'seafoam_west',
      'Seafoam Islands west entrance',
      'Entrada oeste das Ilhas Seafoam',
      'Entrada oeste das Ilhas Seafoam, na ilha do trecho centro — o mapa interno das ilhas já está na wiki.',
    ),
    doorPin(
      map,
      origin,
      'seafoam_east',
      'Seafoam Islands east entrance',
      'Entrada leste das Ilhas Seafoam',
      'Entrada leste das Ilhas Seafoam, na ilha do trecho centro — o mapa interno das ilhas já está na wiki.',
    ),
    ...map.trainers.map((trainer) =>
      trainerPin(
        trainer,
        origin,
        ...{
          route20_barry: ['Swimmer Barry', 'Nadando no mar raso do leste.'],
          route20_darrin: ['Swimmer Darrin', 'Nadando no leste, a oeste do Barry.'],
          route20_shirley: [
            'Swimmer Shirley',
            'Nadando no leste, de férias perto das Ilhas Seafoam.',
          ],
          route20_tiffany: ['Swimmer Tiffany', 'Nadando a oeste das Ilhas Seafoam.'],
          route20_irene: ['Picnicker Irene', 'Na ilha das Ilhas Seafoam, perto da entrada leste.'],
          route20_roger: ['Bird Keeper Roger', 'Na ilhota do centro, aonde veio no Pokémon pássaro.'],
          route20_nora: ['Swimmer Nora', 'Nadando no oeste, a leste da ilhota grande.'],
          route20_dean: ['Swimmer Dean', 'Nadando ao sul da ilhota grande.'],
          route20_missy: ['Picnicker Missy', 'Na ilhotinha do sudoeste: nadou desde Cinnabar Island.'],
          route20_melissa: ['Swimmer Melissa', 'Nadando no extremo oeste, vinda de Cinnabar.'],
        }[trainer.id],
      ),
    ),
    ...signPins(map, origin),
    ...map.items.map((item) => itemPin(item, origin)),
  ],
  tables: {
    route_20_grove: table(
      'route_20_grove',
      'Ilhotas (em terra)',
      'oeste',
      'Encontros em terra na ilhota grande e na ilhota do Roger.',
    ),
    route_20_water: table('route_20_water', 'Mar da Rota 20 (nadando)', 'leste'),
  },
});

// ---------- Rota 21 ----------
const route21 = zone('route_21', {
  id: 'route-21',
  name: 'Route 21',
  pt: 'Rota 21',
  defaultPin: 'static-r21_boss',
  defaultFloor: 'centro',
  floors: [
    {
      id: 'norte',
      label: 'Norte (costa e ilhotas)',
      pt: 'Trecho norte da Rota 21',
      rect: [-16, 20.5, 96, 64],
    },
    {
      id: 'centro',
      label: 'Centro (ilhota e Gyarados)',
      pt: 'Trecho centro da Rota 21',
      rect: [-16, 84.5, 96, 64],
    },
    {
      id: 'sul',
      label: 'Sul (mar e ilhotas)',
      pt: 'Trecho sul da Rota 21',
      rect: [-16, 148.5, 96, 65.5],
    },
  ],
  intro:
    'A Rota 21 inteira, desenhada da geometria do jogo: a rota do mar de Pallet Town, ao norte, rumo a Cinnabar Island, ao sul, recortada no canal das ilhotas de areia — o retângulo da rota nos arquivos é bem mais largo que o canal navegável. Toque num pino para ver o que há ali; os botões de encontro destacam as zonas de spawn de cada tabela.',
  note: 'Não há clareira secreta, construção, placa nem NPC nesta rota nos arquivos do jogo; os pescadores e nadadores ficam nas ilhotas e na água. Ao sul, o mar segue para Cinnabar Island sem chegada nomeada nos dados.',
  pins: (map, origin) => [
    sublocalPin(
      origin,
      'shore-lawn',
      'Shore lawn',
      'Gramado da costa',
      [8, 24.5],
      'Gramado na costa norte (centro da zona de spawn): Pidgey e Rattata, o Tangela de peso 1 e o Ditto furtivo de peso 0.',
      'route_21_grass',
    ),
    sublocalPin(
      origin,
      'north-islets',
      'North islets',
      'Ilhotas do norte',
      [14, 68.5],
      'Ilhota de areia do trecho norte (centro da zona de spawn): Krabby, Spearow e Seel em terra de dia, Slowpoke, e o Kingler e o Dewgong de peso 10.',
      'route_21_grove',
    ),
    sublocalPin(
      origin,
      'central-islet',
      'Central islet',
      'Ilhota central',
      [29.5, 102.5],
      'Ilhota de areia do trecho centro (centro da zona de spawn), com a Pearl escondida: Krabby, Spearow e Seel em terra de dia e Slowpoke.',
      'route_21_grove',
    ),
    sublocalPin(
      origin,
      'south-islets',
      'South islets',
      'Ilhotas do sul',
      [51, 191],
      'Ilhota de areia do trecho sul (centro da zona de spawn): Krabby, Spearow e Seel em terra de dia, Slowpoke, e o Kingler e o Dewgong de peso 10.',
      'route_21_grove',
    ),
    sublocalPin(
      origin,
      'sea',
      'Sea',
      'Mar (nadando)',
      [17.2, 96],
      'Mar do canal entre as ilhotas (centro das zonas de natação): Magikarp, Tentacool e Slowpoke nadando, Golduck e Slowbro de peso 10, o Vaporeon de peso 1 de dia e, à noite, Chinchou e o Lanturn de peso 4.',
      'route_21_water',
    ),
    staticPin(
      map,
      origin,
      'r21_boss',
      'Gyarados (estático)',
      'Gyarados do canal',
      'Encontro estático de nv. 40 na água, ao sul da ilhota central, com arena marcada nos dados.',
    ),
    ...map.trainers.map((trainer) =>
      trainerPin(
        trainer,
        origin,
        ...{
          route21_wade: ['Fisherman Wade', 'Na ilhota do norte, com seis Magikarp.'],
          route21_ronald: ['Fisherman Ronald', 'Na ilhota do oeste do trecho norte.'],
          route21_lil: ['Swimmer Lil', 'Nadando em dupla com o Ian, no começo do trecho centro.'],
          route21_ian: ['Swimmer Ian', 'Nadando em dupla com a Lil, no começo do trecho centro.'],
          route21_spencer: ['Swimmer Spencer', 'Nadando ao sul da ilhota central.'],
          route21_claude: ['Fisherman Claude', 'Na ilhota do sul do trecho centro.'],
          route21_nolan: ['Fisherman Nolan', 'Na ilhota do começo do trecho sul.'],
          route21_jack: ['Swimmer Jack', 'Nadando no leste do trecho sul.'],
          route21_roland: ['Swimmer Roland', 'Nadando ao sul do Jack.'],
          route21_jerome: ['Swimmer Jerome', 'Nadando no extremo sul do canal.'],
        }[trainer.id],
      ),
    ),
    ...map.items.map((item) => itemPin(item, origin)),
    arrivalPin(
      map,
      origin,
      'r21_shore',
      'Entrada norte (Pallet Town)',
      'Chegada nomeada na costa norte: Pallet Town fica ao norte.',
    ),
  ],
  tables: {
    route_21_grass: table('route_21_grass', 'Gramado da costa', 'norte'),
    route_21_grove: table(
      'route_21_grove',
      'Ilhotas (em terra)',
      'centro',
      'Encontros visíveis nas ilhotas de areia dos três trechos.',
    ),
    route_21_water: table('route_21_water', 'Mar da Rota 21 (nadando)', 'centro'),
  },
});

// ---------- Rota 22 ----------
const route22 = zone('route_22', {
  id: 'route-22',
  name: 'Route 22',
  pt: 'Rota 22',
  defaultPin: 'static-r22_primeape',
  defaultFloor: 'oeste',
  floors: [
    {
      id: 'oeste',
      label: 'Oeste (portão e lago)',
      pt: 'Trecho oeste da Rota 22',
      rect: [-136, -152, 46, 60],
    },
    {
      id: 'leste',
      label: 'Leste (estrada e trilha)',
      pt: 'Trecho leste da Rota 22',
      rect: [-90, -152, 46, 60],
    },
  ],
  intro:
    'A Rota 22 inteira, desenhada da geometria do jogo: de Viridian City, a leste, ao portão da Pokémon League, a oeste — o lago do noroeste, a parada à beira do lago, a trilha do bosque ao sul da estrada e a Clareira dos Troncos Quebrados do Primeape. Toque num pino para ver o que há ali; os botões de encontro destacam as zonas de spawn de cada tabela.',
  note: 'Não há treinador de batalha nesta rota nos arquivos do jogo, só NPCs de conversa. O interior do portão da Liga não entra neste mapa; a placa do portão avisa que só passam treinadores com as oito insígnias.',
  pins: (map, origin) => [
    clearingPin(
      map,
      origin,
      'r22_primeape',
      'Clareira dos Troncos Quebrados',
      'Clareira secreta ao sul da estrada: “algo grande e bravo está escondido nas árvores ao sul da estrada; ouvi ele partir um tronco em dois com um soco”, conta o montanhista preocupado junto ao portão.',
    ),
    sublocalPin(
      origin,
      'lake',
      'Lake',
      'Lago (nadando)',
      [-111, -145],
      'Lago do noroeste (centro da zona de natação): Magikarp, Poliwag e Goldeen nadando, Psyduck, Slowpoke e Corphish de peso 10, e à noite o Wooper de peso 10.',
      'route_22_lake',
    ),
    sublocalPin(
      origin,
      'grove-trail',
      'Grove trail',
      'Trilha do bosque',
      [-89, -122.6],
      'Trilha estreita ao sul da estrada (centro da zona de spawn): Caterpie e Weedle de dia, Venonat e Oddish à noite, e Seedot e Hoothoot de peso 10.',
      'route_22_grove',
    ),
    sublocalPin(
      origin,
      'road-grass',
      'Road grass',
      'Gramados da estrada',
      [-75, -119],
      'Gramado ao sul da estrada (centro da zona de spawn): Rattata e Mankey em manada, Spearow, Nidoran, Sentret e Zigzagoon de dia, e à noite Zubat em manada, Oddish, Meowth, Hoothoot e Nickit.',
      'route_22',
    ),
    buildingPin(
      map,
      origin,
      'league_gate',
      'Pokémon League gate',
      'Portão da Pokémon League',
      'Guarita do portão da Pokémon League no extremo oeste: só passam treinadores com as oito insígnias, avisa a placa ao lado. O interior não entra neste mapa.',
    ),
    staticPin(
      map,
      origin,
      'r22_primeape',
      'Primeape (estático)',
      'Primeape da Clareira dos Troncos Quebrados',
      'Encontro estático de nv. 15 na Clareira dos Troncos Quebrados, ao sul da estrada, com arena marcada nos dados.',
    ),
    ...map.npcs.map((npc) => {
      const info = {
        'Camper (east)': [
          'npc-camper-r22',
          'Camper',
          'Acampante no leste da estrada: a Rota 22 sobe para a Pokémon League e o portão fica fechado até você ter as oito insígnias.',
        ],
        'Ranger (loop)': [
          'npc-ranger-r22',
          'Ranger',
          'Guarda-parque junto à trilha: uma trilha estreita sai para o sul um pouco a oeste daqui e atravessa as árvores — cuidado com os troncos quebrados.',
        ],
        'Hiker (hill)': [
          'npc-hiker-r22',
          'Hiker',
          'Montanhista na colina ao sul do lago: algo grande mexeu nas árvores ao sul da estrada e deixou pegadas maiores que as dele.',
        ],
        'Worried Hiker': [
          'npc-worried-hiker-r22',
          'Worried Hiker',
          'Montanhista preocupado junto ao portão: algo grande e bravo está escondido nas árvores ao sul da estrada e partiu um tronco em dois com um soco — ele não vai lá hoje.',
        ],
      }[npc.name];
      if (!info) throw new Error(`NPC sem descrição na Rota 22: ${npc.name}`);
      return npcPin(npc, origin, ...info);
    }),
    ...map.signs.map((sign) => signPins({ ...map, signs: [sign] }, origin)[0]),
    ...map.items.map((item) => itemPin(item, origin)),
    arrivalPin(
      map,
      origin,
      'r22_east',
      'Saída leste (Viridian City)',
      'Chegada nomeada no extremo leste da estrada: Viridian City fica a leste, como diz a placa.',
    ),
    arrivalPin(
      map,
      origin,
      'r22_clearing',
      'Saída oeste (Rota 26)',
      'Chegada nomeada no oeste, junto ao portão da Liga: a Rota 26 segue para oeste, rumo a New Bark Town.',
    ),
  ],
  tables: {
    route_22: table('route_22', 'Rota 22 (gramados da estrada)', 'leste'),
    route_22_grove: table('route_22_grove', 'Trilha do bosque', 'leste'),
    route_22_lake: table('route_22_lake', 'Lago (nadando)', 'oeste'),
  },
});

// ---------- Rota 23 ----------
const route23 = zone('route_23', {
  id: 'route-23',
  name: 'Route 23',
  pt: 'Rota 23',
  defaultPin: 'static-r23_fearow',
  defaultFloor: 'norte',
  floors: [
    {
      id: 'norte',
      label: 'Norte (Victory Road e Fearow)',
      pt: 'Trecho norte da Rota 23',
      rect: [-168, -372, 64, 40],
    },
    {
      id: 'centro-norte',
      label: 'Centro-norte (terraços)',
      pt: 'Trecho centro-norte da Rota 23',
      rect: [-168, -332, 64, 60],
    },
    {
      id: 'centro-sul',
      label: 'Centro-sul (subida)',
      pt: 'Trecho centro-sul da Rota 23',
      rect: [-168, -272, 64, 60],
    },
    {
      id: 'sul',
      label: 'Sul (portão e rio)',
      pt: 'Trecho sul da Rota 23',
      rect: [-168, -212, 64, 60],
    },
  ],
  intro:
    'A Rota 23 inteira, desenhada da geometria do jogo: do portão da Pokémon League, ao sul, à boca da Victory Road, ao norte — o rio que corta a subida, os terraços de grama alta e o Poleiro do Fearow nas pedras do leste. Toque num pino para ver o que há ali; os botões de encontro destacam as zonas de spawn de cada tabela.',
  note: 'Todos os treinadores estão marcados como evitáveis nos dados. A placa da saída da Victory Road avisa que o Indigo Plateau ainda não está aberto. O interior do portão não entra neste mapa.',
  pins: (map, origin) => [
    clearingPin(
      map,
      origin,
      'r23_fearow',
      'Poleiro do Fearow',
      'Clareira secreta nas pedras do leste, junto à boca da Victory Road: “um Fearow enorme faz ninho nas pedras a leste daqui; cuidado com a cabeça”, avisa o montanhista.',
    ),
    sublocalPin(
      origin,
      'river',
      'River',
      'Rio (nadando)',
      [-136, -193],
      'Rio que corta a subida no trecho sul (centro da zona de natação): Magikarp, Poliwag e Goldeen nadando, e o Poliwrath de peso 4.',
      'route_23_river',
    ),
    sublocalPin(
      origin,
      'terraces',
      'Terraces',
      'Terraços de grama alta',
      [-114, -222],
      'Terraço de grama alta do leste (centro da zona de spawn): Primeape, Mankey em manada, Ekans, Spearow em manada e Fearow de dia, Arbok e Natu, o Pidgeot, o Skarmory e o Tyrogue de peso 4, e à noite Sandshrew em manada e Sandslash.',
      'route_23',
    ),
    buildingPin(
      map,
      origin,
      'r23_league_gate',
      'Pokémon League gate',
      'Portão da Pokémon League',
      'Guarita do portão da Pokémon League no extremo sul, vindo da Rota 22. O interior não entra neste mapa.',
    ),
    doorPin(
      map,
      origin,
      'victory_road_1f',
      'Victory Road entrance',
      'Entrada da Victory Road',
      'Boca da Victory Road no trecho norte — o mapa interno da Victory Road já está na wiki.',
    ),
    doorPin(
      map,
      origin,
      'victory_road_2f',
      'Victory Road exit',
      'Saída da Victory Road',
      'Saída da Victory Road no trecho norte: a placa avisa que o Indigo Plateau ainda não está aberto.',
    ),
    staticPin(
      map,
      origin,
      'r23_fearow',
      'Fearow (estático)',
      'Fearow do Poleiro',
      'Encontro estático de nv. 52 no Poleiro do Fearow, nas pedras do leste, com arena marcada nos dados. O Max Elixir escondido está junto ao poleiro.',
    ),
    ...map.npcs.map((npc) => {
      const info = {
        'Hiker (mouth)': [
          'npc-hiker-r23',
          'Hiker',
          'Montanhista junto à boca da Victory Road: a caverna está cheia de pedras que só um Pokémon forte o bastante para aprender Strength consegue empurrar, e um Fearow enorme faz ninho nas pedras a leste.',
        ],
        'Cooltrainer (bank)': [
          'npc-cooltrainer-r23',
          'Cooltrainer',
          'Treinador na margem do rio: todo mundo aqui em cima tem as oito insígnias e os treinadores desta estrada não pegam leve.',
        ],
      }[npc.name];
      if (!info) throw new Error(`NPC sem descrição na Rota 23: ${npc.name}`);
      return npcPin(npc, origin, ...info);
    }),
    ...map.trainers.map((trainer) =>
      trainerPin(
        trainer,
        origin,
        ...{
          cooltrainer_naomi: [
            'Cooltrainer Naomi',
            'Na subida do trecho centro-sul — dá para passar sem batalhar.',
          ],
          black_belt_daisuke: [
            'Black Belt Daisuke',
            'Na subida do trecho centro-sul — dá para passar sem batalhar.',
          ],
          tamer_vincent: [
            'Tamer Vincent',
            'No fim do trecho centro-sul — dá para passar sem batalhar.',
          ],
          cooltrainer_caroline: [
            'Cooltrainer Caroline',
            'Nos terraços do trecho centro-norte — dá para passar sem batalhar.',
          ],
          cooltrainer_rolando: [
            'Cooltrainer Rolando',
            'Perto do topo da subida — dá para passar sem batalhar.',
          ],
        }[trainer.id],
      ),
    ),
    ...map.signs.map((sign) => signPins({ ...map, signs: [sign] }, origin)[0]),
    ...map.items.map((item) => itemPin(item, origin)),
  ],
  tables: {
    route_23: table('route_23', 'Rota 23 (terraços)', 'centro-sul'),
    route_23_river: table('route_23_river', 'Rio (nadando)', 'sul'),
  },
});

// ---------- Rota 24 ----------
const route24 = zone('route_24', {
  id: 'route-24',
  name: 'Route 24',
  pt: 'Rota 24',
  defaultPin: 'route24_cale',
  defaultFloor: 'sul',
  floors: [
    {
      id: 'norte',
      label: 'Norte (fim da ponte)',
      pt: 'Trecho norte da Rota 24',
      rect: [456, -546, 48, 40],
    },
    {
      id: 'sul',
      label: 'Sul (Ponte Nugget)',
      pt: 'Trecho sul da Rota 24',
      rect: [456, -506, 48, 40],
    },
  ],
  intro:
    'A Rota 24 inteira, desenhada da geometria do jogo: a Ponte Nugget ao norte de Cerulean City, com os cinco treinadores do desafio em fila, o lago a leste e os juncos a oeste, até a saída para a Rota 25 e a Casa do Mar. Toque num pino para ver o que há ali; os botões de encontro destacam as zonas de spawn de cada tabela.',
  note: 'Não há clareira secreta nem estático nesta rota nos arquivos do jogo. O fiscal da ponte avisa: vença os cinco da ponte antes do grande desafio.',
  pins: (map, origin) => [
    sublocalPin(
      origin,
      'nugget-bridge',
      'Nugget Bridge',
      'Ponte Nugget',
      [478, -492],
      'Ponte sobre o lago (centro da ponte nos dados): os cinco treinadores do desafio ficam em fila nela, do Cale, ao sul, ao Ethan, ao norte.',
    ),
    sublocalPin(
      origin,
      'reeds',
      'Reeds',
      'Juncos do oeste',
      [466.5, -521.5],
      'Juncos e grama alta a oeste da ponte (centro da zona de spawn): Rattata e Bellsprout em manada e Pidgey de dia, o Abra que foge, Sunkern e o Pidgeotto de peso 4, e à noite Bellsprout e Oddish em manada.',
      'route_24',
    ),
    sublocalPin(
      origin,
      'lake',
      'Lake',
      'Lago (nadando)',
      [493, -480.5],
      'Lago a leste da ponte (centro da zona de natação): Magikarp, Poliwag e Goldeen nadando, e o Squirtle de peso 0,3 de dia.',
      'route_24_water',
    ),
    ...map.npcs.map((npc) => {
      const info = {
        'Nugget steward': [
          'npc-steward-r24',
          'Nugget steward',
          'Fiscal da Ponte Nugget, no fim da ponte: vença os cinco da ponte antes do grande desafio.',
        ],
        Fisher: [
          'npc-fisher-r24',
          'Fisher',
          'Pescador na margem oeste do lago: os juncos estão cheios de Pokémon inseto e o lago vai até o mar.',
        ],
        Lass: [
          'npc-lass-r24',
          'Lass',
          'Garota na margem leste: vem ver o lago, e os Pokémon inseto adoram os juncos do outro lado.',
        ],
      }[npc.name];
      if (!info) throw new Error(`NPC sem descrição na Rota 24: ${npc.name}`);
      return npcPin(npc, origin, ...info);
    }),
    ...map.trainers.map((trainer) =>
      trainerPin(
        trainer,
        origin,
        ...{
          route24_cale: ['Bug Catcher Cale', 'Primeiro dos cinco da Ponte Nugget, no sul da ponte.'],
          route24_ali: ['Lass Ali', 'Segunda dos cinco da Ponte Nugget.'],
          route24_timmy: ['Youngster Timmy', 'Terceiro dos cinco da Ponte Nugget.'],
          route24_reli: ['Lass Reli', 'Quarta dos cinco da Ponte Nugget.'],
          route24_ethan: ['Camper Ethan', 'Quinto dos cinco da Ponte Nugget, no norte da ponte.'],
          route24_rocket: [
            'Team Rocket Grunt',
            'No fim da ponte, depois dos cinco do desafio: oferece entrar para a Equipe Rocket.',
          ],
          route24_shane: [
            'Camper Shane',
            'Nos juncos a oeste da ponte — dá para passar sem batalhar.',
          ],
        }[trainer.id],
      ),
    ),
    ...map.signs.map((sign) => signPins({ ...map, signs: [sign] }, origin)[0]),
    ...map.items.map((item) => itemPin(item, origin)),
    arrivalPin(
      map,
      origin,
      'r24_south',
      'Entrada sul (Cerulean City)',
      'Chegada nomeada no extremo sul da ponte: Cerulean City fica ao sul.',
    ),
    arrivalPin(
      map,
      origin,
      'r24_east',
      'Saída leste (Rota 25)',
      'Chegada nomeada no leste do trecho norte: a Rota 25 segue para a Casa do Mar, como diz a placa.',
    ),
  ],
  tables: {
    route_24: table('route_24', 'Rota 24 (juncos e gramados)', 'norte'),
    route_24_water: table('route_24_water', 'Lago (nadando)', 'sul'),
  },
});

// ---------- Rota 25 ----------
const route25 = zone('route_25', {
  id: 'route-25',
  name: 'Route 25',
  pt: 'Rota 25',
  defaultPin: 'sea_cottage',
  defaultFloor: 'leste',
  floors: [
    {
      id: 'oeste',
      label: 'Oeste (estrada do cabo)',
      pt: 'Trecho oeste da Rota 25',
      rect: [504, -546, 71, 44],
    },
    {
      id: 'leste',
      label: 'Leste (Casa do Mar e mirante)',
      pt: 'Trecho leste da Rota 25',
      rect: [575, -546, 73, 44],
    },
    {
      id: 'promontorio-oeste',
      label: 'Promontório oeste (enseada e acampamento)',
      pt: 'Promontório oeste da Rota 25',
      rect: [504, -580, 72, 34],
    },
    {
      id: 'promontorio-leste',
      label: 'Promontório leste (poças e farol)',
      pt: 'Promontório leste da Rota 25',
      rect: [576, -580, 72, 34],
    },
  ],
  intro:
    'A Rota 25 inteira, desenhada da geometria do jogo: a estrada do cabo de Cerulean, da Ponte Nugget, a oeste, à Casa do Mar e ao mirante do Gyarados, a leste, e o promontório ao norte — a Enseada Escondida, o Acampamento dos Observadores de Estrelas, as Poças da Maré e o Farol do Cabo. Toque num pino para ver o que há ali; os botões de encontro destacam as zonas de spawn de cada tabela.',
  note: 'Entradas marcadas “nadando” são da enseada sob a Casa do Mar, do mar a leste e das poças do promontório. Misty e Bill só aparecem no mirante durante o evento do Gyarados, segundo os dados.',
  pins: (map, origin) => [
    clearingPin(
      map,
      origin,
      'r25n_enseada',
      'Enseada Escondida',
      'Clareira secreta no extremo oeste do promontório: “ela vem nas marés calmas; não chame, espere”, diz a placa da enseada.',
      'route_25_enseada',
    ),
    sublocalPin(
      origin,
      'cape-grass',
      'Cape grass',
      'Gramados da estrada do cabo',
      [545.5, -521],
      'Gramado ao sul da estrada (centro da zona de spawn): Rattata e Bellsprout em manada e Pidgey de dia, o Abra que foge, o Pidgeotto e o Buneary de peso 4, e à noite Bellsprout e Oddish em manada.',
      'route_25',
    ),
    sublocalPin(
      origin,
      'cottage-cove',
      'Cottage cove',
      'Enseada da Casa do Mar (nadando)',
      [606, -509],
      'Enseada sob a Casa do Mar (centro da zona de natação): só Krabby nadando, e o Staryu estático escondido na água.',
      'route_25_cove',
    ),
    sublocalPin(
      origin,
      'east-sea',
      'East sea',
      'Mar do leste (nadando)',
      [634, -521],
      'Mar a leste do cabo (centro da zona de natação): Magikarp, Poliwag e Goldeen nadando, o Clauncher de peso 10 e o Squirtle de peso 0,3 de dia.',
      'route_25_water',
    ),
    sublocalPin(
      origin,
      'tide-pools',
      'Tide Pools',
      'Poças da Maré',
      [572, -566.3],
      'Poças da maré do promontório (centro da zona de spawn): Krabby e Shellder, e o Staryu e o Corphish de peso 10. “O que o mar esquece na maré baixa; olhe, não cutuque — parte disso cutuca de volta”, avisa a placa.',
      'route_25_pocas',
    ),
    sublocalPin(
      origin,
      'wind-field',
      'Wind Field',
      'Campo do Vento (manada)',
      [546.4, -562.4],
      'Campo aberto do promontório (centro da zona de manada): Pidgey em manada de 4 a 6 de dia, Wingull e Mareep em manada, e à noite Oddish em manada e Hoothoot em manada.',
      'route_25_promontorio_horda',
    ),
    sublocalPin(
      origin,
      'headland',
      'Cape Headland',
      'Promontório do Cabo',
      [608, -563],
      'Gramado do promontório junto ao farol (centro da zona de spawn): Mareep, Pidgey e Bellsprout em manada, Wingull em manada e Electrike de dia, o Abra e o Pidgeotto de peso 4, e à noite Oddish, Hoothoot e Murkrow.',
      'route_25_promontorio',
    ),
    buildingPin(
      map,
      origin,
      'sea_cottage',
      'Sea Cottage',
      'Casa do Mar',
      'Casa de Bill no cabo de Cerulean: “Bill mora aqui!”, diz a placa. O interior não entra neste mapa; a Casa do Mar também tem mapa próprio na wiki.',
    ),
    staticPin(
      map,
      origin,
      'r25_staryu',
      'Staryu (estático)',
      'Staryu da enseada',
      'Encontro estático escondido de nv. 16 na água da enseada sob a Casa do Mar, com arena marcada nos dados.',
    ),
    staticPin(
      map,
      origin,
      'r25_gyarados',
      'Gyarados (estático)',
      'Gyarados do mirante',
      'Encontro estático de nv. 27 na água junto ao mirante, no evento com Misty e Bill, com arena marcada nos dados.',
    ),
    ...map.npcs.map((npc) => {
      const info = {
        Fisherman: [
          'npc-fisherman-r25',
          'Fisherman',
          'Pescador na costa sul do cabo: o mar é calmo ao longo do cabo, mas depois da casa a água se agita.',
        ],
        Hiker: [
          'npc-hiker-r25',
          'Hiker',
          'Montanhista no oco da estrada: antes o pessoal se espremia junto à árvore velha; agora a passagem está aberta.',
        ],
        Misty: [
          'npc-misty-r25',
          'Misty',
          'Misty no mirante, durante o evento do Gyarados: “fique para trás, este Gyarados está fora de controle!”',
        ],
        Bill: [
          'npc-bill-r25',
          'Bill',
          'Bill no mirante, durante o evento do Gyarados: “aquele Gyarados está enlouquecendo!”',
        ],
        Beauty: [
          'npc-beauty-r25',
          'Beauty',
          'Moça no jardim da Casa do Mar: quem vem ao cabo de Cerulean deveria vir acompanhado, diz ela.',
        ],
        Man: [
          'npc-man-r25',
          'Man',
          'Homem no jardim da Casa do Mar: a casa de Bill fica logo ali no cabo, algo grande se mexeu junto ao penhasco e há uma brecha na cerca do jardim que desce para a enseada.',
        ],
        'Marine Biologist Coral': [
          'npc-coral-r25',
          'Marine Biologist Coral',
          'Bióloga marinha Coral junto às Poças da Maré do promontório.',
        ],
        'Astronomer Vega': [
          'npc-vega-r25',
          'Astronomer Vega',
          'Astrônoma Vega no Acampamento dos Observadores de Estrelas: “silêncio depois do anoitecer; as estrelas são tímidas, e a Vega também”, pede a placa.',
        ],
      }[npc.name];
      if (!info) throw new Error(`NPC sem descrição na Rota 25: ${npc.name}`);
      return npcPin(npc, origin, ...info);
    }),
    ...map.trainers.map((trainer) =>
      trainerPin(
        trainer,
        origin,
        ...{
          route25_franklin: ['Hiker Franklin', 'Na estrada do cabo, no começo do trecho oeste.'],
          route25_joey: ['Youngster Joey', 'Na estrada do cabo, a leste do Franklin.'],
          route25_dan: ['Youngster Dan', 'Na estrada do cabo, com um Slowpoke só.'],
          route25_flint: ['Camper Flint', 'Na estrada do cabo, a leste do Dan.'],
          route25_chad: ['Youngster Chad', 'Na estrada do cabo, perto do fim do trecho oeste.'],
          route25_haley: ['Lass Haley', 'Na estrada do cabo, já no trecho leste.'],
          route25_wayne: [
            'Hiker Wayne',
            'Nos gramados ao sul da estrada — dá para passar sem batalhar.',
          ],
          route25_kelsey: [
            'Picnicker Kelsey',
            'Nos gramados ao sul da estrada — dá para passar sem batalhar.',
          ],
          route25_nob: [
            'Hiker Nob',
            'Nos gramados ao sul da estrada — dá para passar sem batalhar.',
          ],
          pue_r25n_bird_alceu: [
            'Bird Keeper Alceu',
            'No promontório, perto do farol: o vento do cabo levanta qualquer coisa com penas.',
          ],
          pue_r25n_fisher_noronha: [
            'Fisherman Noronha',
            'Junto às Poças da Maré do promontório.',
          ],
          pue_r25n_ace_lumen: [
            'Cooltrainer Lúmen',
            'Na passagem do promontório, entre o acampamento e o farol.',
          ],
          pue_r25n_camper_tobias: [
            'Camper Tobias',
            'No Acampamento dos Observadores de Estrelas do promontório.',
          ],
        }[trainer.id],
      ),
    ),
    ...map.signs.map((sign) => signPins({ ...map, signs: [sign] }, origin)[0]),
    ...map.items.map((item) => itemPin(item, origin)),
    arrivalPin(
      map,
      origin,
      'r25_west',
      'Entrada oeste (Rota 24)',
      'Chegada nomeada no extremo oeste da estrada: a Rota 24 e a Ponte Nugget ficam a oeste.',
    ),
  ],
  tables: {
    route_25: table('route_25', 'Rota 25 (gramados da estrada)', 'oeste'),
    route_25_cove: table('route_25_cove', 'Enseada da Casa do Mar (nadando)', 'leste'),
    route_25_water: table('route_25_water', 'Mar da Rota 25 (nadando)', 'leste'),
    route_25_enseada: table('route_25_enseada', 'Enseada Escondida (nadando)', 'promontorio-oeste'),
    route_25_pocas: table('route_25_pocas', 'Poças da Maré', 'promontorio-oeste'),
    route_25_promontorio: table(
      'route_25_promontorio',
      'Promontório do Cabo',
      'promontorio-leste',
    ),
    route_25_promontorio_horda: table(
      'route_25_promontorio_horda',
      'Campo do Vento (manada)',
      'promontorio-oeste',
    ),
  },
});

// ---------- Casa do Mar (Sea Cottage) ----------
// Sem arquivo próprio nos dados: recorte da Rota 25 ao redor da casa,
// com as posições reais dela (ver nota da zona).
const seaCottage = zone('route_25', {
  id: 'sea-cottage',
  name: 'Sea Cottage',
  pt: 'Casa do Mar',
  defaultPin: 'sea_cottage',
  defaultFloor: 'casa-e-mirante',
  floors: [
    {
      id: 'casa-e-mirante',
      label: 'Casa, jardim e mirante',
      pt: 'Casa do Mar, jardim e mirante',
      rect: [592, -552, 56, 48],
    },
  ],
  intro:
    'A Casa do Mar desenhada da geometria da Rota 25: a casa de Bill no cabo de Cerulean, o jardim com a brecha na cerca que desce para a enseada e o mirante onde Misty e Bill enfrentam o Gyarados. Toque num pino para ver o que há ali; os botões de encontro destacam as zonas de spawn de cada tabela.',
  note: 'A Casa do Mar não tem arquivo de mapa próprio nos dados do jogo: este é um recorte da Rota 25 ao redor da casa, só com posições reais dela — nenhum pino inventado. O interior da casa não entra neste mapa. Misty e Bill só aparecem no mirante durante o evento do Gyarados, segundo os dados.',
  pins: (map, origin) => [
    sublocalPin(
      origin,
      'cottage-cove',
      'Cottage cove',
      'Enseada da Casa do Mar (nadando)',
      [606, -509],
      'Enseada sob a Casa do Mar (centro da zona de natação): só Krabby nadando, e o Staryu estático escondido na água.',
      'route_25_cove',
    ),
    sublocalPin(
      origin,
      'lookout',
      'Lookout',
      'Mirante do cabo',
      [625, -532],
      'Mirante no extremo leste do cabo (chegada nomeada nos dados): é daqui que Misty e Bill veem o Gyarados na água.',
    ),
    buildingPin(
      map,
      origin,
      'sea_cottage',
      'Sea Cottage',
      'Casa do Mar',
      'Casa de Bill no cabo de Cerulean: “Bill mora aqui!”, diz a placa. O interior não entra neste mapa.',
    ),
    staticPin(
      map,
      origin,
      'r25_staryu',
      'Staryu (estático)',
      'Staryu da enseada',
      'Encontro estático escondido de nv. 16 na água da enseada sob a Casa do Mar, com arena marcada nos dados.',
    ),
    staticPin(
      map,
      origin,
      'r25_gyarados',
      'Gyarados (estático)',
      'Gyarados do mirante',
      'Encontro estático de nv. 27 na água junto ao mirante, no evento com Misty e Bill, com arena marcada nos dados.',
    ),
    ...map.npcs
      .filter((npc) => ['Misty', 'Bill', 'Beauty', 'Man'].includes(npc.name))
      .map((npc) => {
        const info = {
          Misty: [
            'npc-misty-sea-cottage',
            'Misty',
            'Misty no mirante, durante o evento do Gyarados: “fique para trás, este Gyarados está fora de controle!”',
          ],
          Bill: [
            'npc-bill-sea-cottage',
            'Bill',
            'Bill no mirante, durante o evento do Gyarados: “aquele Gyarados está enlouquecendo!”',
          ],
          Beauty: [
            'npc-beauty-sea-cottage',
            'Beauty',
            'Moça no jardim da Casa do Mar: quem vem ao cabo de Cerulean deveria vir acompanhado, diz ela.',
          ],
          Man: [
            'npc-man-sea-cottage',
            'Man',
            'Homem no jardim da Casa do Mar: a casa de Bill fica logo ali no cabo, algo grande se mexeu junto ao penhasco e há uma brecha na cerca do jardim que desce para a enseada.',
          ],
        }[npc.name];
        return npcPin(npc, origin, ...info);
      }),
    ...signPins(
      { ...map, signs: map.signs.filter((sign) => sign.name === 'SeaCottageSign') },
      origin,
    ),
    ...map.items
      .filter((item) => item.uid === 'r25_hidden_ether')
      .map((item) => itemPin(item, origin)),
    arrivalPin(
      map,
      origin,
      'r25_cottage',
      'Porta da Casa do Mar',
      'Chegada nomeada em frente à casa, no jardim do cabo.',
    ),
  ],
  tables: {
    route_25_cove: table('route_25_cove', 'Enseada da Casa do Mar (nadando)', 'casa-e-mirante'),
    route_25_water: table('route_25_water', 'Mar da Rota 25 (nadando)', 'casa-e-mirante'),
  },
});

// ---------- Rota 26 ----------
const route26 = zone('route_26', {
  id: 'route-26',
  name: 'Route 26',
  pt: 'Rota 26',
  defaultPin: 'pond',
  defaultFloor: 'centro',
  floors: [
    {
      id: 'oeste',
      label: 'Oeste (chegada a New Bark)',
      pt: 'Trecho oeste da Rota 26',
      rect: [-356, -150, 72, 70],
    },
    {
      id: 'centro',
      label: 'Centro (lagoa e parada)',
      pt: 'Trecho centro da Rota 26',
      rect: [-284, -150, 74, 70],
    },
    {
      id: 'leste',
      label: 'Leste (posto do vale)',
      pt: 'Trecho leste da Rota 26',
      rect: [-210, -150, 74, 70],
    },
  ],
  intro:
    'A Rota 26 inteira, desenhada da geometria do jogo: do posto do Vale do Oeste, a leste, a New Bark Town, a oeste — a lagoa do centro, a Parada do Quebra-Vento e os gramados ventosos do vale. Toque num pino para ver o que há ali; os botões de encontro destacam as zonas de spawn de cada tabela.',
  note: 'Não há clareira secreta nem estático nesta rota nos arquivos do jogo. A placa do posto avisa, em inglês e português: só passam treinadores com quatro insígnias de ginásio.',
  pins: (map, origin) => [
    sublocalPin(
      origin,
      'pond',
      'Pond',
      'Lagoa (nadando)',
      [-257, -140.5],
      'Lagoa do trecho centro (centro da zona de natação): Wooper, Quagsire, Marill e Azumarill nadando.',
      'route_26_lake',
    ),
    sublocalPin(
      origin,
      'valley-grass',
      'Valley grass',
      'Gramados do vale',
      [-228, -138],
      'Gramado do vale (centro da zona de spawn): Sentret e Hoothoot em manada, Furret, Hoppip, Skiploom, Jumpluff, Mareep, Flaaffy e Ampharos de dia, e à noite Noctowl, Spinarak, Ariados, Murkrow, Natu, Xatu e o Misdreavus de peso 3.',
      'route_26',
    ),
    sublocalPin(
      origin,
      'windbreak-rest',
      'Windbreak Rest Stop',
      'Parada do Quebra-Vento',
      [-250, -106],
      'Parada ao norte da estrada (chegada nomeada nos dados): “recupere o fôlego antes da subida para New Bark”, diz a placa bilíngue.',
    ),
    ...map.npcs
      .filter((npc) => npc.node !== 'NPC_GateGuardOpen')
      .map((npc) => {
        const info = {
          NPC_GateGuardClosed: [
            'npc-valley-guard-r26',
            'Valley Guard',
            'Guarda do Vale no posto do trecho leste: só passam treinadores com quatro insígnias de ginásio, avisa a placa do posto.',
          ],
          NPC_PondHiker: [
            'npc-pond-hiker-r26',
            'Hiker',
            'Montanhista junto à lagoa do trecho centro.',
          ],
          NPC_RestRanger: [
            'npc-rest-ranger-r26',
            'Ranger',
            'Guarda-parque na Parada do Quebra-Vento.',
          ],
          NPC_KiteKid: [
            'npc-kite-kid-r26',
            'Kite Kid',
            'Menino da pipa na chegada a New Bark Town, no trecho oeste.',
          ],
        }[npc.node];
        if (!info) throw new Error(`NPC sem descrição na Rota 26: ${npc.node}`);
        return npcPin(npc, origin, ...info);
      }),
    ...map.trainers.map((trainer) =>
      trainerPin(
        trainer,
        origin,
        ...{
          pue_r26_camper_davi: [
            'Camper Davi',
            'Na estrada do trecho leste: o vento daqui faz os Pokémon dele correrem mais rápido.',
          ],
          pue_r26_lass_lia: ['Lass Lia', 'Nos gramados do norte do trecho leste.'],
          pue_r26_hiker_bento: ['Hiker Bento', 'Na estrada do trecho centro, a oeste da lagoa.'],
          pue_r26_bird_keeper_rafa: [
            'Bird Keeper Rafa',
            'Nos gramados do norte do trecho centro.',
          ],
          pue_r26_picnicker_mel: ['Picnicker Mel', 'Na estrada do trecho oeste.'],
          pue_r26_cooltrainer_iris: [
            'Cooltrainer Iris',
            'Nos gramados do norte do trecho oeste, perto de New Bark Town.',
          ],
        }[trainer.id],
      ),
    ),
    ...map.signs.map((sign) => signPins({ ...map, signs: [sign] }, origin, 1)[0]),
    ...map.items.map((item) => itemPin(item, origin)),
    arrivalPin(
      map,
      origin,
      'r26_east',
      'Entrada leste (Rota 22)',
      'Chegada nomeada no extremo leste da estrada: a Rota 22 segue para Viridian City, como diz a placa.',
    ),
    arrivalPin(
      map,
      origin,
      'r26_west',
      'Saída oeste (New Bark Town)',
      'Chegada nomeada no extremo oeste da estrada: New Bark Town, “onde o vento faz os moinhos girarem”, diz a placa.',
    ),
  ],
  tables: {
    route_26: table('route_26', 'Rota 26 (gramados do vale)', 'centro'),
    route_26_lake: table('route_26_lake', 'Lagoa (nadando)', 'centro'),
  },
});

// ---------- Mill Hill (Morro dos Moinhos) ----------
// Sem arquivo próprio nos dados: faixa oeste do mapa de Galeford
// (New Bark Town), com as posições reais dela (ver nota da zona).
const millHill = zone('galeford_city', {
  id: 'mill-hill',
  name: 'Mill Hill',
  pt: 'Morro dos Moinhos',
  defaultPin: 'mill-hill-top',
  defaultFloor: 'norte',
  floors: [
    {
      id: 'norte',
      label: 'Norte (topo e moinhos)',
      pt: 'Topo do Morro dos Moinhos',
      rect: [-490, -172, 40, 58],
    },
    {
      id: 'sul',
      label: 'Sul (fazenda e estrada oeste)',
      pt: 'Sul do Morro dos Moinhos',
      rect: [-490, -114, 40, 58],
    },
  ],
  intro:
    'O Morro dos Moinhos desenhado da geometria de New Bark Town: o topo ventoso a noroeste da cidade, a casa do zelador, a estrada oeste fechada por deslizamento e a Fazenda da Brisa ao sul. Toque num pino para ver o que há ali; os botões de encontro destacam as zonas de spawn de cada tabela.',
  note: 'O Morro dos Moinhos não tem arquivo de mapa próprio nos dados do jogo: este é um recorte da faixa oeste do mapa de Galeford (New Bark Town), só com posições reais dele — nenhum pino inventado. A cidade em si entra no lote das cidades. O rio da borda leste do recorte é o rio de New Bark Town.',
  pins: (map, origin) => [
    sublocalPin(
      origin,
      'mill-hill-top',
      'Mill Hill',
      'Topo do Morro dos Moinhos',
      [-475, -162],
      'Topo do morro (centro da zona de spawn): Hoppip, Skiploom e Jumpluff que fogem de dia, Natu, Xatu e Yanma, o Skarmory de peso 3 e, à noite, Murkrow. “Cuidado com as pás!”, avisa a placa do morro.',
      'galeford_hill',
    ),
    sublocalPin(
      origin,
      'river-edge',
      'River edge',
      'Rio de New Bark (nadando)',
      [-458, -136],
      'Rio na borda leste do recorte (centro da zona de natação): Marill, Azumarill, Wooper e Quagsire nadando, Remoraid, Octillery e o Qwilfish de peso 6.',
      'galeford_river',
    ),
    buildingPin(
      map,
      origin,
      'gf_keeper_house',
      "Keeper's house",
      'Casa do zelador',
      'Casa do zelador no topo do morro, junto à chegada nomeada do Morro dos Moinhos. O interior não entra neste mapa.',
    ),
    buildingPin(
      map,
      origin,
      'gf_farm_house',
      'Breeze Farm house',
      'Casa da Fazenda da Brisa',
      'Casa da Fazenda da Brisa, ao sul do morro: “leite Moomoo fresco e lã de Mareep”, diz a placa da fazenda. O interior não entra neste mapa.',
    ),
    ...map.npcs
      .filter((npc) =>
        ['NPC_HillKid', 'NPC_WestGuard', 'NPC_MillWorker', 'NPC_Farmer'].includes(npc.node),
      )
      .map((npc) => {
        const info = {
          NPC_HillKid: ['npc-hill-kid', 'Kid', 'Menino no topo do Morro dos Moinhos.'],
          NPC_WestGuard: [
            'npc-west-guard',
            'Road Guard',
            'Guarda da estrada oeste: a placa avisa que a estrada está fechada por deslizamento, com obras em andamento.',
          ],
          NPC_MillWorker: ['npc-miller', 'Miller', 'Moleiro ao sul do morro, junto aos moinhos.'],
          NPC_Farmer: [
            'npc-farmer-ilda',
            'Farmer Ilda',
            'Fazendeira Ilda na Fazenda da Brisa, ao sul do morro.',
          ],
        }[npc.node];
        return npcPin(npc, origin, ...info);
      }),
    ...map.signs
      .filter((sign) => ['HillSign', 'WestRoadSign', 'FarmSign'].includes(sign.name))
      .map((sign) => signPins({ ...map, signs: [sign] }, origin, 1)[0]),
    ...map.items
      .filter((item) =>
        ['pue_gf_hidden_nugget', 'pue_gf_hill_soothe_bell', 'pue_gf_hidden_max_repel'].includes(
          item.uid,
        ),
      )
      .map((item) => itemPin(item, origin)),
    arrivalPin(
      map,
      origin,
      'gf_mill_hill',
      'Chegada ao Morro dos Moinhos',
      'Chegada nomeada no topo do morro, junto à casa do zelador.',
    ),
  ],
  tables: {
    galeford_hill: table('galeford_hill', 'Morro dos Moinhos', 'norte'),
    galeford_river: table('galeford_river', 'Rio de New Bark (nadando)', 'norte'),
  },
});

const out = {
  version: 'PUE 1.0.11',
  source:
    'data/maps/route_1.json a route_26.json e galeford_city.json, data/encounters/route_*.json, pond_swim.json, power_plant_lot.json, galeford_hill.json, galeford_river.json e data/trainers.json do PUE 1.0.11',
  zones: {
    'route-1': route1,
    'route-2': route2,
    'route-3': route3,
    'route-4': route4,
    'route-5': route5,
    'route-6': route6,
    'route-7': route7,
    'route-8': route8,
    'route-9': route9,
    'route-10': route10,
    'route-11': route11,
    'route-12': route12,
    'route-13': route13,
    'route-14': route14,
    'route-15': route15,
    'route-16': route16,
    'route-17': route17,
    'route-18': route18,
    'route-19': route19,
    'route-20': route20,
    'route-21': route21,
    'route-22': route22,
    'route-23': route23,
    'route-24': route24,
    'route-25': route25,
    'sea-cottage': seaCottage,
    'route-26': route26,
    'mill-hill': millHill,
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
