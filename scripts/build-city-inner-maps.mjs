// Gera src/data/city-inner-maps.json (mapas internos dos lotes 11, 12 e 13:
// Pallet Town, Viridian City, Pewter City, Cerulean City, Lavender Town,
// Celadon City, Saffron City — incl. Silph Co. —, Vermilion City —
// incl. S.S. Anne —, Fuchsia City, Cinnabar Island, Cinnabar Volcano,
// Indigo Plateau e New Bark Town/Galeford — um mapa inteiro por
// área/câmara) a partir dos arquivos do Pokémon Ultimate Evolved 1.0.11,
// somente leitura.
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
// - data/maps/lavender_town.json (128×40), celadon_city.json (120×160),
//   saffron_city.json (136×110) e vermilion_city.json (96×80), idem;
// - data/interiors/silph_co.json e ss_anne.json: só retângulos de sala,
//   spawns nomeados e ligações entre salas — sem grade de tiles e sem
//   posição de NPC/item/treinador dentro da sala. Silph Co. e S.S. Anne
//   entram como esquema de andares/decks: tamanhos de sala e ligações
//   dos dados, disposição do desenho esquemática e rotulada assim, pino
//   no centro da sala do esquema. Os treinadores da Silph têm o andar
//   no id (silph_3f_e1 etc.), então cada andar lista os dele, sem
//   posição dentro do andar; os do S.S. Anne não têm cabine nos dados,
//   então ficam só na nota, sem pino inventado;
// - data/maps/fuchsia_city.json (152×80), cinnabar_island.json (48×40),
//   indigo_plateau.json (68×76) e galeford_city.json (134×116, New Bark
//   Town), idem — incluindo os estáticos do zoo de Fuchsia nas posições
//   reais e as portas nomeadas (vulcão, Liga, Estrada da Vitória);
// - data/maps/volcano_floors.json: grade de tiles real das cinco
//   câmaras do Vulcão de Cinnabar (entrada, galeria, toca, câmara de
//   lava e câmara do Moltres) + retângulos de lava em coordenadas de
//   tile. O arquivo NÃO traz posição de NPC/item/treinador nem do
//   Moltres: cada câmara entra com um pino rotulado no centro do
//   desenho, sem posição inventada de entidade nenhuma;
// - data/encounters/<tabela>.json por área/horário (gramados, bosques
//   urbanos, lagoas, lago, canal, juncos, jardim das marés e pedreira);
//   as tabelas fuchsia_beach/fuchsia_ring vêm vazias nos arquivos e
//   galeford_reeds não tem zona de spawn neste mapa — rotulado;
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
          : /cave_mouth/.test(model)
            ? 'cave'
            : /lighthouse|windmill|monument|pillar|indigo_kit\/(colosseum|arch)|watermill/.test(model)
              ? 'column'
            : /rock_large|rock_tall|rock-arch|boulder|roccia/.test(model)
              ? 'rock'
              : /tronco|stump|bench|barricade|crate|barrel|cone|planter|mailbox|locomotive|carriage|canopy|turnstile/.test(
                    model,
                  )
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
    sand: clipAll(
      (map.floor ?? []).filter((f) => f.tex === 'sand').map((f) => f.rect),
      origin,
      width,
      height,
    ),
    buildings: map.buildings
      .map((b) =>
        clip(b.footprint ?? [b.pos[0] - 3, b.pos[1] - 2.25, 6, 4.5], origin, width, height),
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
  antidote: 'Antidote',
  tiny_mushroom: 'Tiny Mushroom',
  max_ether: 'Max Ether',
  max_revive: 'Max Revive',
  max_repel: 'Max Repel',
  nugget: 'Nugget',
  soothe_bell: 'Soothe Bell',
  ultra_ball: 'Ultra Ball',
};
const itemPins = (map, origin) =>
  map.items.map((item) => ({
    id: item.uid,
    category: 'item',
    item: item.item,
    hidden: Boolean(item.hidden),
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
    const locked =
      building.door?.locked_lines?.length && label.locked !== false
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
    // Galeford traz o nome como [EN, PT] nos dados; as outras cidades,
    // só o nome em inglês.
    const nameEn = Array.isArray(npc.name) ? npc.name[0] : npc.name;
    const namePt = Array.isArray(npc.name) ? npc.name[1] : null;
    const key = `${nameEn}@${npc.pos[0]},${npc.pos[1]}`;
    let detail = details[key] ?? details[nameEn];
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
      id: `npc-${slug(nameEn)}-${index}`,
      category: 'npc',
      name: nameEn,
      ...(namePt && namePt !== nameEn ? { pt: namePt } : {}),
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

// Porta nomeada dos dados (map.doors): posição real da porta, interior
// sem coordenada neste dataset.
const doorPin = (map, origin, doorId, name, pt, detail) => {
  const door = map.doors.find((entry) => entry.id === doorId);
  return {
    id: `door-${door.id}`,
    category: 'entrance',
    name,
    pt,
    label: true,
    pos: rel(door.pos, origin),
    world: door.pos,
    detail,
  };
};

// Estáticos do zoo de Fuchsia: espécie, nível e posição reais dos
// dados, com a fala de observação citada em inglês.
const staticPins = (map, origin) =>
  (map.statics ?? []).map((entry) => ({
    id: entry.uid,
    category: 'npc',
    name: `${entry.species} (zoo)`,
    pt: `${entry.species} do zoo`,
    pos: rel(entry.pos, origin),
    world: entry.pos,
    detail: `${entry.species} nv. ${entry.level} no cercado do zoo${entry.zoo ? ` (grupo de ${entry.zoo.count} nos dados)` : ''}. Placa/fala: “${entry.talk_message}”`,
  }));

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
  floors.push(...(config.extraFloors ?? []));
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
    theme: config.theme ?? 'city',
    unit: config.unit ?? 'área',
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

// ---------- Esquema de interior (Silph Co. e S.S. Anne) ----------
// data/interiors/silph_co.json e ss_anne.json só trazem retângulos de
// sala, spawns nomeados e ligações (next) — sem grade de tiles e sem
// posição de NPC/item dentro da sala. O esquema usa os tamanhos reais
// das salas e as ligações dos dados, com disposição esquemática
// rotulada: o pino fica no centro da sala do esquema, nunca como se
// fosse coordenada de mundo.
function interiorFloor({ id, label, pt, rows }) {
  const gap = 3;
  const pad = 2;
  const rowWidths = rows.map(
    (row) => row.reduce((sum, room) => sum + room.rect[2], 0) + gap * (row.length - 1),
  );
  const width = Math.max(...rowWidths) + pad * 2;
  const height =
    rows.reduce((sum, row) => sum + Math.max(...row.map((room) => room.rect[3])), 0) +
    gap * (rows.length - 1) +
    pad * 2;
  const buildings = [];
  const pins = [];
  let y = pad;
  rows.forEach((row, rowIndex) => {
    const rowHeight = Math.max(...row.map((room) => room.rect[3]));
    let x = pad + (width - pad * 2 - rowWidths[rowIndex]) / 2;
    for (const room of row) {
      const [, , w, h] = room.rect;
      const top = y + (rowHeight - h) / 2;
      buildings.push([r1(x), r1(top), w, h]);
      pins.push({
        id: room.id,
        category: room.category ?? 'building',
        name: room.name,
        pt: room.pt,
        ...(room.label ? { label: true } : {}),
        pos: [r1(x + w / 2), r1(top + h / 2)],
        coordLabel: `esquema do interior · sala de ${w}×${h} nos dados`,
        detail: room.detail,
      });
      x += w + gap;
    }
    y += rowHeight + gap;
  });
  return {
    id,
    label,
    pt,
    origin: [0, 0],
    width: r1(width),
    height: r1(height),
    interior: true,
    art: {
      paths: [],
      water: [],
      grass: [],
      rock: [],
      raised: [],
      bridges: [],
      sand: [],
      buildings,
      walls: [],
      trees: [],
      flowers: [],
      fences: [],
      props: [],
    },
    habitat: [],
    pins,
  };
}

const partyOf = (trainer) =>
  trainer.party.map(([species, level]) => `${species} nv. ${level}`).join(', ');

// Treinadores da Silph por andar: o id codifica o andar
// (silph_3f_r1, silph_3f_e1) — lista honesta, sem posição no andar.
function silphTrainerText(floorNumber) {
  const ids = Object.keys(trainers).filter((id) => id.startsWith(`silph_${floorNumber}f_`));
  if (!ids.length) return 'Sem treinadores registrados para este andar nos dados.';
  const executives = ids.filter((id) => trainers[id].class === 'rocket_executive');
  const grunts = ids.filter((id) => trainers[id].class !== 'rocket_executive');
  const parts = [];
  if (grunts.length) {
    const teams = [...new Set(grunts.map((id) => partyOf(trainers[id])))];
    parts.push(
      `${grunts.length} recruta${grunts.length > 1 ? 's' : ''} Rocket (${teams.join('; ')})`,
    );
  }
  for (const id of executives) {
    parts.push(`executivo ${trainers[id].name} (${partyOf(trainers[id])})`);
  }
  return `Treinadores registrados para este andar, sem posição dentro dele: ${parts.join('; ')}.`;
}

function silphFloors() {
  const data = read('interiors/silph_co.json');
  const roomOf = (node) => {
    const room = data.rooms.find((entry) => entry.node === node);
    const number = node.match(/Silph(\d+)F/)?.[1];
    const isTerrace = node === 'SilphTerraco';
    const name = isTerrace ? 'Silph Co. rooftop' : `Silph Co. ${number}F`;
    const pt = isTerrace ? 'Terraço da Silph Co.' : `Silph Co. · ${number}F`;
    const links = room.next
      .map((next) => (next === 'SilphTerraco' ? 'terraço' : `${next.replace('Silph', '')}`))
      .join(' e ');
    const spawns = room.spawns
      .map((spawn) =>
        spawn.includes('lift')
          ? 'elevador'
          : spawn.includes('stairs')
            ? 'escadas'
            : spawn.includes('exec')
              ? 'sala do executivo'
              : spawn.includes('norte')
                ? 'saída norte'
                : spawn.includes('sul')
                  ? 'entrada sul'
                  : 'entrada do andar',
      )
      .join(', ');
    return {
      id: `silph-${node.toLowerCase()}`,
      name,
      pt,
      label: true,
      rect: room.rect,
      detail:
        `${pt} no esquema do interior: sala de ${room.rect[2]}×${room.rect[3]} nos dados, ` +
        `com ${spawns} nos spawns registrados${links ? ` e ligação com ${links}` : ''}. ` +
        (isTerrace
          ? 'Sem treinadores registrados para o terraço nos dados. '
          : `${silphTrainerText(number)} `) +
        'O arquivo do interior não traz grade nem posição de NPC/item dentro do andar — o pino marca a sala no esquema, não um ponto do mundo.',
    };
  };
  // Grade 2×2: no celular, 4 salas em fila viram uma faixa baixa demais
  // e o selo da área cobre o desenho.
  const group = (id, label, pt, nodes) =>
    interiorFloor({
      id,
      label,
      pt,
      rows: [nodes.slice(0, 2).map(roomOf), nodes.slice(2).map(roomOf)],
    });
  return [
    group('silph-1f-4f', 'Silph 1F–4F', 'Silph Co. · andares 1F a 4F (esquema)', [
      'Silph1F',
      'Silph2F',
      'Silph3F',
      'Silph4F',
    ]),
    group('silph-5f-8f', 'Silph 5F–8F', 'Silph Co. · andares 5F a 8F (esquema)', [
      'Silph5F',
      'Silph6F',
      'Silph7F',
      'Silph8F',
    ]),
    group('silph-9f-terraco', 'Silph 9F–terraço', 'Silph Co. · 9F ao terraço (esquema)', [
      'Silph9F',
      'Silph10F',
      'Silph11F',
      'SilphTerraco',
    ]),
  ];
}

function ssAnneFloors() {
  const data = read('interiors/ss_anne.json');
  const labels = {
    SSAnne1F: ['S.S. Anne 1F', 'Convés do 1F'],
    SSAnne2F: ['S.S. Anne 2F', 'Convés do 2F'],
    SSAnne3F: ['S.S. Anne 3F deck', 'Convés do 3F'],
    SSAnneB1F: ['S.S. Anne B1F', 'Corredor do B1F'],
    SSAnneKitchen: ['S.S. Anne kitchen', 'Cozinha do S.S. Anne'],
    SSAnneCaptain: ["Captain's cabin", 'Cabine do capitão'],
    SSAnneCargoHold: ['Cargo hold', 'Porão de carga'],
  };
  const roomOf = (node) => {
    const room = data.rooms.find((entry) => entry.node === node);
    const cabin = node.match(/SSAnne(1F|2F|B1F)Cabin(\d)/);
    const [name, pt] = cabin
      ? [`S.S. Anne ${cabin[1]} cabin ${cabin[2]}`, `Cabine ${cabin[2]} do ${cabin[1]}`]
      : labels[node];
    const links = room.next
      .map((next) => {
        const nextCabin = next.match(/SSAnne(1F|2F|B1F)Cabin(\d)/);
        return nextCabin
          ? `cabine ${nextCabin[2]} do ${nextCabin[1]}`
          : (labels[next]?.[1] ?? next);
      })
      .join(', ');
    return {
      id: `ss-anne-${node.toLowerCase()}`,
      name,
      pt,
      label: !cabin,
      rect: room.rect,
      detail:
        `${pt} no esquema do navio: sala de ${room.rect[2]}×${room.rect[3]} nos dados, ` +
        `ligada a ${links}. ` +
        'O arquivo do interior não traz grade nem posição de NPC/item dentro da sala — o pino marca a sala no esquema, não um ponto do mundo.',
    };
  };
  return [
    interiorFloor({
      id: 'ss-anne-1f',
      label: 'S.S. Anne 1F',
      pt: 'S.S. Anne · 1F e cabines (esquema)',
      rows: [
        [roomOf('SSAnne1F'), roomOf('SSAnneKitchen')],
        [1, 2, 3, 4].map((n) => roomOf(`SSAnne1FCabin${n}`)),
        [5, 6, 7].map((n) => roomOf(`SSAnne1FCabin${n}`)),
      ],
    }),
    interiorFloor({
      id: 'ss-anne-2f',
      label: 'S.S. Anne 2F',
      pt: 'S.S. Anne · 2F, cabines e capitão (esquema)',
      rows: [
        [roomOf('SSAnne2F')],
        [roomOf('SSAnne3F'), roomOf('SSAnneCaptain'), roomOf('SSAnne2FCabin1')],
        [2, 3, 4, 5].map((n) => roomOf(`SSAnne2FCabin${n}`)),
        [roomOf('SSAnne2FCabin6')],
      ],
    }),
    interiorFloor({
      id: 'ss-anne-b1f',
      label: 'S.S. Anne B1F',
      pt: 'S.S. Anne · B1F e porão (esquema)',
      rows: [
        [roomOf('SSAnneB1F'), roomOf('SSAnneCargoHold')],
        [1, 2, 3, 4].map((n) => roomOf(`SSAnneB1FCabin${n}`)),
        [roomOf('SSAnneB1FCabin5')],
      ],
    }),
  ];
}

// ---------- Lavender Town ----------
const lavender = zone('lavender_town', {
  id: 'lavender',
  name: 'Lavender Town',
  pt: 'Lavender Town',
  defaultPin: 'poke_tower',
  floors: [
    { id: 'vila', label: 'Vila', pt: 'Vila de Lavender Town', rect: [712, -286, 60, 40] },
    {
      id: 'leste-e-morro',
      label: 'Leste e morro',
      pt: 'Leste e Morro de Lavender',
      rect: [772, -286, 68, 40],
    },
  ],
  intro:
    'Lavender Town inteira, desenhada da geometria do jogo: a vila com a Torre Pokémon, o Centro Pokémon, a Casa dos Voluntários, o Poké Mart e o jardim memorial; a leste, cruzando o rio, a Oficina dos Sinos, a vila leste com o abrigo de voluntários e o Morro de Lavender. Toque num pino para ver o que há ali; os botões de encontro destacam as zonas de spawn de cada tabela.',
  note: 'Os interiores (torre, centro, loja e casas) não têm coordenada neste mapa: os pinos marcam as construções e as portas delas nas posições reais. O mapa interno da Torre Pokémon fica no destino dela.',
  pins: (map, origin) => [
    sublocalPin(
      origin,
      'lavender-grove',
      'Lavender old grove',
      'Bosque velho de Lavender',
      [717.4, -281],
      'Bosque velho e campo de lavanda nas bordas da vila (centro de uma das zonas de spawn): de dia Pidgey e Caterpie; à noite Zubat.',
      'lavender_grove',
    ),
    sublocalPin(
      origin,
      'lavender-memorial-garden',
      'Memorial garden',
      'Jardim memorial',
      [749, -268],
      'Jardim memorial e pátio da torre, a leste da vila (centro das zonas de spawn): de dia Pidgey e Spearow; à noite Cubone, Zubat e Misdreavus.',
      'lavender_tower_yard',
    ),
    arrivalPin(
      map,
      origin,
      'lv_east_bridge',
      'East bridge',
      'Ponte leste',
      'Ponte sobre o rio, ligando a vila à vila leste e ao Morro de Lavender.',
    ),
    arrivalPin(
      map,
      origin,
      'lv_morro',
      'Lavender Hill',
      'Morro de Lavender',
      'Chegada nomeada do morro, no platô gramado a leste: olhando para oeste, a torre, os telhados velhos e a ponte, segundo a placa.',
      'sublocal',
    ),
    arrivalPin(
      map,
      origin,
      'lv_north',
      'Route 10',
      'Rota 10',
      'Saída norte da cidade para a Rota 10 e o Túnel de Pedra, segundo a placa do cruzamento.',
    ),
    arrivalPin(
      map,
      origin,
      'lv_west',
      'Route 8',
      'Rota 8',
      'Saída oeste da cidade para a Rota 8, rumo a Saffron City e ao caminho subterrâneo para Celadon, segundo a placa do cruzamento.',
    ),
    arrivalPin(
      map,
      origin,
      'lv_south',
      'Route 12',
      'Rota 12',
      'Saída sul da cidade para a Rota 12, segundo a placa do cruzamento.',
    ),
    ...buildingPins(map, origin, {
      pokecenter: {
        name: 'Pokémon Center',
        pt: 'Centro Pokémon',
        label: true,
        detail:
          'Centro Pokémon a noroeste da vila. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      poke_tower: {
        name: 'Pokémon Tower',
        pt: 'Torre Pokémon',
        label: true,
        detail:
          'Torre Pokémon, o cemitério da cidade: “acalme os espíritos dos Pokémon”, diz a placa. Interior próprio no jogo, com mapa interno no destino da torre — aqui o pino marca a construção e a porta dela.',
      },
      volunteer_house: {
        name: 'Lavender Volunteer Pokémon House',
        pt: 'Casa dos Voluntários',
        label: true,
        detail:
          'Casa dos Voluntários de Lavender, ao sul da torre. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      pokemart: {
        name: 'Poké Mart',
        pt: 'Poké Mart',
        label: true,
        detail:
          'Poké Mart ao sul da vila — a placa anuncia o novo Silph Scope da Silph Co. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      house1: { name: 'House', pt: 'Casa a sudoeste' },
      house2: { name: 'House', pt: 'Casa ao sul' },
      lv_oficina: {
        name: 'Bell Workshop',
        pt: 'Oficina dos Sinos',
        label: true,
        detail:
          'Oficina dos Sinos da vila leste: sinos afinados, sinos rachados consertados e coleiras costuradas, segundo a placa. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      lv_casa_lima: {
        name: 'Lima family house',
        pt: 'Casa da família Lima',
        detail:
          'Casa da família Lima, na vila leste: “limpe os pés. O gato vai julgar você”, diz a placa. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      lv_cen_1: { name: 'East village house', pt: 'Casa 1 da vila leste' },
      lv_cen_2: { name: 'East village house', pt: 'Casa 2 da vila leste' },
      lv_cen_3: { name: 'East village house', pt: 'Casa 3 da vila leste' },
      lv_cen_4: { name: 'East village house', pt: 'Casa 4 da vila leste' },
      lv_cen_5: { name: 'East village house', pt: 'Casa 5 da vila leste' },
    }),
    ...npcPins(map, origin, {
      Medium:
        'Médium na frente da torre: ninguém sobe além do quinto andar da Torre Pokémon; só um Silph Scope mostra o invisível, e dizem que a Equipe Rocket tem um em Celadon City.',
      'Little Girl': 'Menina na vila: pergunta se você acredita em fantasmas.',
      Worker: 'Trabalhador a oeste: a cidade é conhecida como o cemitério dos Pokémon.',
      Camper:
        'Acampante na saída oeste: os portões de Saffron estão fechados — para Celadon City, pegue o caminho subterrâneo da Rota 8, que sai na Rota 7.',
      'Caretaker Helena': 'Cuidadora Helena, junto à Casa dos Voluntários.',
      'Volunteer Teresa': 'Voluntária Teresa, junto ao abrigo da vila leste.',
      'Postman Davi': 'Carteiro Davi, na ponte leste.',
      'Grandpa Ciro': 'Vovô Ciro, na vila leste.',
    }),
    ...signPins(map, origin),
    ...itemPins(map, origin),
  ],
  tables: {
    lavender_grove: table('lavender_grove', 'Lavender Town (bosque e campo)', 'vila'),
    lavender_tower_yard: table('lavender_tower_yard', 'Pátio da Torre Pokémon', 'vila'),
  },
});

// ---------- Celadon City ----------
const celadonShopLabels = {
  shop_1_toys: ['Toy shop', 'Loja de brinquedos'],
  shop_2_café: ['Café', 'Café'],
  shop_3_flowers: ['Flower shop', 'Floricultura'],
  shop_4_boutique: ['Boutique', 'Boutique'],
  shop_5_coffee: ['Coffee shop', 'Cafeteria'],
  shop_6_games: ['Game shop', 'Loja de jogos'],
  shop_7_bakery: ['Bakery', 'Padaria'],
  shop_8_books: ['Bookshop', 'Livraria'],
  shop_9_sports: ['Sports shop', 'Loja de esportes'],
  shop_10_teas: ['Tea shop', 'Casa de chás'],
  shop_11_photo: ['Photo shop', 'Loja de fotografia'],
  shop_12_music: ['Music shop', 'Loja de música'],
  shop_13_sweets: ['Sweet shop', 'Doceria'],
  shop_14_gifts: ['Gift shop', 'Loja de presentes'],
  shop_15_candy: ['Candy shop', 'Loja de doces'],
  shop_16_crafts: ['Craft shop', 'Loja de artesanato'],
  shop_17_pizza: ['Pizzeria', 'Pizzaria'],
  shop_18_linen: ['Linen shop', 'Loja de enxoval'],
};
const celadon = zone('celadon_city', {
  id: 'celadon',
  name: 'Celadon City',
  pt: 'Celadon City',
  defaultFloor: 'centro-oeste-norte',
  defaultPin: 'dept_store',
  floors: [
    { id: 'norte', label: 'Norte', pt: 'Bairro norte de Celadon City', rect: [264, -338, 120, 46] },
    {
      id: 'centro-oeste-norte',
      label: 'Centro oeste norte',
      pt: 'Centro oeste norte de Celadon City',
      rect: [264, -292, 64, 23.5],
    },
    {
      id: 'centro-leste-norte',
      label: 'Centro leste norte',
      pt: 'Centro leste norte de Celadon City',
      rect: [328, -292, 56, 23.5],
    },
    {
      id: 'centro-oeste-sul',
      label: 'Centro oeste sul',
      pt: 'Centro oeste sul e jardim de Celadon City',
      rect: [264, -268.5, 64, 30.5],
    },
    {
      id: 'centro-leste-sul',
      label: 'Centro leste sul',
      pt: 'Centro leste sul de Celadon City',
      rect: [328, -268.5, 56, 30.5],
    },
    {
      id: 'sul',
      label: 'Sul',
      pt: 'Parque sul, lago novo e estufas de Celadon City',
      rect: [264, -238, 120, 60],
    },
  ],
  intro:
    'Celadon City inteira, desenhada da geometria do jogo: o bairro norte com mercado e casas; o centro com a Loja de Departamentos, a Mansão Celadon, o Centro Pokémon, as lojas da avenida, o ginásio da Erika no jardim, o Game Corner Rocket, a troca de prêmios e o hotel; e ao sul o parque, o lago novo, o anfiteatro e as estufas do ginásio. Toque num pino para ver o que há ali; os botões de encontro destacam as zonas de spawn de cada tabela.',
  note: 'Os interiores (loja de departamentos, mansão, ginásio, Game Corner e lojas) não têm coordenada neste mapa: os pinos marcam as construções e as portas delas nas posições reais. A casa ao sul do Game Corner e o prédio Rocket a leste ficam trancados em parte da história, segundo os dados.',
  pins: (map, origin) => [
    sublocalPin(
      origin,
      'celadon-garden',
      "Erika's Garden",
      'Jardim da Erika',
      [293, -250.5],
      'Jardim do ginásio, a oeste do centro (centro de uma das zonas de spawn): de dia Oddish, Bellsprout, Exeggcute, Budew e Flabébé; à noite Paras e Gloom — e um Ditto raro a qualquer hora.',
      'celadon_garden',
    ),
    sublocalPin(
      origin,
      'celadon-city-lawns',
      'Celadon City lawns',
      'Gramados de Celadon City',
      [333, -273.6],
      'Gramados do parque e das avenidas do centro (centro de uma das zonas de spawn): de dia Pidgey, Rattata, Meowth e Skitty; à noite Grimer, Purrloin e, bem raro, Muk.',
      'celadon_city',
    ),
    arrivalPin(
      map,
      origin,
      'cc_norte',
      'North side',
      'Bairro norte',
      'Chegada nomeada do bairro norte: mercado, quintais e casas, pela passagem coberta — cuidado com os carrinhos de entrega, segundo a placa.',
      'sublocal',
    ),
    arrivalPin(
      map,
      origin,
      'cc_garden',
      'Garden gate',
      'Portão do jardim',
      'Chegada nomeada do portão do jardim: a oeste o ginásio da Erika, a leste o Game Corner e o hotel, segundo a placa.',
      'sublocal',
    ),
    arrivalPin(
      map,
      origin,
      'cc_east_park',
      'East park',
      'Parque do leste',
      'Chegada nomeada do parque do leste, com gramados e a fonte.',
      'sublocal',
    ),
    arrivalPin(
      map,
      origin,
      'cc_park',
      'South park',
      'Parque sul do centro',
      'Chegada nomeada do parque ao sul do centro, com gramados largos.',
      'sublocal',
    ),
    arrivalPin(
      map,
      origin,
      'cc_parque_sul',
      'South park and new pond',
      'Parque sul e lago novo',
      'Chegada nomeada do parque sul: o lago novo pede para não alimentar os Magikarp — “eles têm opiniões”, diz a placa.',
      'sublocal',
    ),
    arrivalPin(
      map,
      origin,
      'cc_estufa_door',
      'Greenhouses',
      'Estufas do ginásio',
      'Chegada nomeada das estufas: mudas para o jardim da Erika e para a floricultura da avenida, segundo a placa.',
      'sublocal',
    ),
    arrivalPin(
      map,
      origin,
      'cc_west',
      'Route 16',
      'Rota 16',
      'Saída oeste da cidade para a Rota 16, rumo a Fuchsia City, segundo a placa.',
    ),
    arrivalPin(
      map,
      origin,
      'cc_east',
      'Route 7',
      'Rota 7',
      'Saída leste da cidade para a Rota 7, rumo a Saffron City, segundo a placa.',
    ),
    ...buildingPins(map, origin, {
      dept_store: {
        name: 'Celadon Department Store',
        pt: 'Loja de Departamentos de Celadon',
        label: true,
        detail:
          'Loja de Departamentos de Celadon, com cinco andares de lojas — uma compradora na frente diz que sempre se perde no quarto. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      mansion: {
        name: 'Celadon Mansion',
        pt: 'Mansão Celadon',
        label: true,
        detail:
          'Mansão Celadon, no centro da avenida. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      pokecenter: {
        name: 'Pokémon Center',
        pt: 'Centro Pokémon',
        label: true,
        detail:
          'Centro Pokémon a leste da avenida. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      game_corner: {
        name: 'Rocket Game Corner',
        pt: 'Game Corner Rocket',
        label: true,
        detail:
          'Game Corner Rocket: “o parque de diversões dos adultos”, diz a placa. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      prize_room: {
        name: 'Prize Exchange',
        pt: 'Troca de prêmios',
        label: true,
        detail:
          'Troca de prêmios do Game Corner: moedas viram prêmios, segundo a placa. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      restaurant: {
        name: 'Restaurant',
        pt: 'Restaurante',
        detail:
          'Restaurante ao sul do centro. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      house: {
        name: 'House (Rocket boss)',
        pt: 'Casa do chefe Rocket',
        detail:
          'Casa ao sul do Game Corner, guardada por recrutas Rocket na porta. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      hotel: {
        name: 'Celadon Hotel',
        pt: 'Hotel de Celadon',
        label: true,
        detail:
          'Hotel de Celadon, cheio de treinadores na cidade para o ginásio, segundo um turista. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      gym: {
        name: 'Celadon Gym',
        pt: 'Ginásio de Celadon',
        label: true,
        detail:
          'Ginásio de Celadon, da líder Erika, a princesa que ama a natureza, no meio do jardim. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      trainers_club: {
        name: "Trainers' Club",
        pt: 'Clube de Treinadores',
        label: true,
        detail:
          'Clube de Treinadores, na avenida do centro. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      rocket_block: {
        name: 'Rocket block',
        pt: 'Prédio Rocket',
        label: true,
        detail:
          'Prédio a leste, guardado por dois recrutas Rocket na porta. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      cc_res_1: { name: 'North side house', pt: 'Casa 1 do bairro norte' },
      cc_res_2: { name: 'North side house', pt: 'Casa 2 do bairro norte' },
      ...Object.fromEntries(
        Object.entries(celadonShopLabels).map(([id, [name, pt]]) => [
          id,
          {
            name,
            pt,
            detail:
              'Loja da avenida de Celadon nesta posição, com interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
          },
        ]),
      ),
    }),
    ...trainerPins(map, origin, {
      rb_guard_m: {
        name: 'Team Rocket Grunt',
        pt: 'Recruta da Equipe Rocket',
        where: 'Recruta Rocket guardando a porta do prédio a leste, em dupla com a parceira.',
      },
      rb_guard_f: {
        name: 'Team Rocket Grunt',
        pt: 'Recruta da Equipe Rocket',
        where: 'Recruta Rocket guardando a porta do prédio a leste, em dupla com o parceiro.',
      },
    }),
    ...npcPins(map, origin, {
      'Old Man@316,-276':
        'Velho a oeste do parque: tutor de Soft-Boiled nos dados — ele se oferece para ensinar o golpe.',
      'Bookseller Sônia': 'Livreiro Sônia, na frente da livraria da avenida.',
      'Florist Clara': 'Florista Clara, na frente da floricultura da avenida.',
      'Photographer Nico': 'Fotógrafo Nico, na frente da loja de fotografia.',
      'Pizza maker Beto': 'Pizzaiolo Beto, na frente da pizzaria.',
      'Market porter Juca': 'Carregador Juca, no mercado do bairro norte.',
      'Musician Lu': 'Musicista Lu, junto ao anfiteatro do parque sul.',
    }),
    ...signPins(map, origin),
    ...itemPins(map, origin),
  ],
  tables: {
    celadon_city: table('celadon_city', 'Celadon City (gramados e parques)', 'centro-leste-norte'),
    celadon_garden: table('celadon_garden', 'Jardim da Erika', 'centro-oeste-sul'),
    celadon_pond: table('celadon_pond', 'Lagoas de Celadon (nadando)', 'sul'),
  },
});

// ---------- Saffron City (incl. Silph Co.) ----------
const saffronShopDetail =
  'Prédio comercial de Saffron nesta posição, com interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela. Em parte da história as portas ficam acorrentadas, com um recruta Rocket de guarda, segundo os dados.';
const saffron = zone('saffron_city', {
  id: 'saffron',
  name: 'Saffron City',
  pt: 'Saffron City',
  defaultFloor: 'sudoeste',
  defaultPin: 'silph_co',
  floors: [
    {
      id: 'noroeste',
      label: 'Noroeste',
      pt: 'Noroeste de Saffron City',
      rect: [432, -306, 68, 55],
    },
    {
      id: 'nordeste',
      label: 'Nordeste',
      pt: 'Nordeste de Saffron City',
      rect: [500, -306, 68, 55],
    },
    {
      id: 'sudoeste',
      label: 'Sudoeste',
      pt: 'Sudoeste e Silph Co. de Saffron City',
      rect: [432, -251, 68, 55],
    },
    { id: 'sudeste', label: 'Sudeste', pt: 'Sudeste de Saffron City', rect: [500, -251, 68, 55] },
  ],
  extraFloors: silphFloors(),
  intro:
    'Saffron City inteira, desenhada da geometria do jogo: ao norte a casa da Copycat, o Dojo de Luta e o ginásio da Sabrina; no centro a Silph Co., a praça e as bancas; as lojas e prédios comerciais das avenidas; e os quatro portões para as Rotas 5, 6, 7 e 8. As abas Silph mostram o esquema dos andares 1F ao terraço. Toque num pino para ver o que há ali; os botões de encontro destacam as zonas de spawn da tabela da cidade.',
  note: 'Os interiores das lojas e prédios não têm coordenada neste mapa: os pinos marcam as construções e as portas delas nas posições reais. A Silph Co. entra como esquema de andares (tamanhos de sala e ligações de data/interiors/silph_co.json, disposição esquemática): o arquivo não traz grade nem posição de NPC/item dentro dos andares, então cada andar lista os treinadores registrados para ele, sem pino dentro do andar. As portas da Silph ficam seladas por uma trava psíquica em parte da história, segundo os dados.',
  pins: (map, origin) => [
    sublocalPin(
      origin,
      'saffron-lawns',
      'Saffron City lawns',
      'Gramados de Saffron City',
      [498, -256],
      'Gramados das avenidas e da praça (centro de uma das zonas de spawn): de dia Pidgey, Rattata, Meowth e Mr. Mime; à noite Drowzee, Abra, Kadabra e Hypno.',
      'saffron_city',
    ),
    arrivalPin(
      map,
      origin,
      'sf_plaza',
      'Saffron plaza',
      'Praça de Saffron',
      'Chegada nomeada da praça em frente à Silph Co., com as bancas de berries e ingredientes.',
      'sublocal',
    ),
    ...buildingPins(map, origin, {
      copycat_house: {
        name: 'Copycat house',
        pt: 'Casa da Copycat',
        label: true,
        detail:
          'Casa da Copycat, a noroeste da cidade. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      fighting_dojo: {
        name: 'Fighting Dojo',
        pt: 'Dojo de Luta',
        label: true,
        detail:
          'Dojo de Luta, ao lado do ginásio. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      saffron_gym: {
        name: 'Saffron Gym',
        pt: 'Ginásio de Saffron',
        label: true,
        detail:
          'Ginásio de Saffron, da líder Sabrina, a mestra dos Pokémon Psíquicos, segundo a placa. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      house: { name: 'House', pt: 'Casa ao norte do centro' },
      pokemart: {
        name: 'Poké Mart',
        pt: 'Poké Mart',
        label: true,
        detail:
          'Poké Mart a leste do centro. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      fan_club: {
        name: 'Pokémon Trainer Fan Club',
        pt: 'Fã-clube de Treinadores',
        label: true,
        detail:
          'Fã-clube de Treinadores Pokémon — muitos treinadores rabiscaram o nome na placa. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      silph_co: {
        name: 'Silph Co.',
        pt: 'Silph Co.',
        label: true,
        locked: false,
        detail:
          'Prédio de escritórios da Silph Co., no centro da cidade. O esquema dos andares 1F ao terraço está nas abas Silph deste mapa; aqui o pino marca a construção e a porta dela na posição real. Em parte da história as portas ficam seladas por uma trava psíquica ligada ao ginásio, segundo os dados.',
      },
      pokecenter: {
        name: 'Pokémon Center',
        pt: 'Centro Pokémon',
        label: true,
        detail:
          'Centro Pokémon ao sul da cidade. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      mr_psychic_house: {
        name: "Mr. Psychic's house",
        pt: 'Casa do Sr. Psíquico',
        label: true,
        detail:
          'Casa do Sr. Psíquico, a sudeste da cidade, segundo a placa. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      sf_north_gate: {
        name: 'North gate',
        pt: 'Portão norte · Rota 5',
        detail:
          'Portão norte da cidade, para a Rota 5 e Cerulean City, segundo a placa. O pino marca a construção do portão nesta posição.',
      },
      sf_south_gate: {
        name: 'South gate',
        pt: 'Portão sul · Rota 6',
        detail:
          'Portão sul da cidade, para a Rota 6 e Vermilion City, segundo a placa. O pino marca a construção do portão nesta posição.',
      },
      sf_west_gate: {
        name: 'West gate',
        pt: 'Portão oeste · Rota 7',
        detail:
          'Portão oeste da cidade, para a Rota 7 e Celadon City, segundo a placa. O pino marca a construção do portão nesta posição.',
      },
      sf_east_gate: {
        name: 'East gate',
        pt: 'Portão leste · Rota 8',
        detail:
          'Portão leste da cidade, para a Rota 8 e Lavender Town, segundo a placa. O pino marca a construção do portão nesta posição.',
      },
      ...Object.fromEntries(
        map.buildings
          .filter((building) => building.id.startsWith('shop_'))
          .map((building) => {
            const rawName = building.door?.locked_lines?.[0] ?? building.id;
            const name = rawName
              .toLowerCase()
              .replace(/\b\w/g, (letter) => letter.toUpperCase())
              .replace('Apts', 'Apartments');
            return [building.id, { name, pt: name, locked: false, detail: saffronShopDetail }];
          }),
      ),
    }),
    ...npcPins(map, origin, {
      'Rocket Guard': 'Guarda Rocket na frente da Silph Co.: diz que é só um guarda de segurança.',
      'Scientist@468,-241.5':
        'Cientista da Silph a oeste do prédio: o crachá dele não funciona mais e a trava estaria ligada à líder do ginásio.',
      'Woman@530,-279':
        'Mulher a leste do centro: o marido está preso no prédio da Silph e ela não tem notícias dele.',
    }),
    ...signPins(map, origin),
    ...itemPins(map, origin),
  ],
  tables: {
    saffron_city: table('saffron_city', 'Saffron City (gramados das avenidas)', 'sudoeste'),
  },
});

// ---------- Vermilion City (incl. S.S. Anne) ----------
const vermilion = zone('vermilion_city', {
  id: 'vermilion',
  name: 'Vermilion City',
  pt: 'Vermilion City',
  defaultFloor: 'sul-e-porto',
  defaultPin: 'gym',
  floors: [
    { id: 'norte', label: 'Norte', pt: 'Norte de Vermilion City', rect: [432, -116, 96, 40.5] },
    {
      id: 'sul-e-porto',
      label: 'Sul e porto',
      pt: 'Sul e porto de Vermilion City',
      rect: [432, -75.5, 96, 39.5],
    },
  ],
  extraFloors: ssAnneFloors(),
  intro:
    'Vermilion City inteira, desenhada da geometria do jogo: ao norte as casas, o Centro Pokémon, o campo de treino e o bosque do leste; ao sul o ginásio do Lt. Surge, o mercado, o passeio com a âncora, o farol e o porto com o S.S. Anne atracado. As abas S.S. Anne mostram o esquema dos decks e cabines. Toque num pino para ver o que há ali; os botões de encontro destacam as zonas de spawn de cada tabela.',
  note: 'Os interiores das casas e prédios não têm coordenada neste mapa: os pinos marcam as construções e as portas delas nas posições reais. O S.S. Anne entra como esquema de decks (tamanhos de sala e ligações de data/interiors/ss_anne.json, disposição esquemática): o arquivo não traz grade nem posição de NPC/item dentro das cabines, e os 17 treinadores do navio em trainers.json (incl. o rival Blue) não têm cabine registrada — por isso não viraram pinos. Embarcar pede o S.S. Ticket, segundo os dados.',
  pins: (map, origin) => [
    sublocalPin(
      origin,
      'vermilion-shore',
      'Vermilion shore',
      'Praia de Vermilion',
      [455, -104.6],
      'Praia ao norte da cidade (centro da zona de spawn): de dia Krabby, Wingull, Slowpoke e Crabrawler; à noite Wimpod — e um Ditto raro a qualquer hora.',
      'vermilion_shore',
    ),
    sublocalPin(
      origin,
      'vermilion-east-wood',
      'East wood',
      'Bosque do leste',
      [492, -105.5],
      'Bosque a nordeste, junto ao campo de treino (centro da zona de spawn): de dia Bellsprout, Pidgey, Caterpie, Metapod e Slakoth; à noite Oddish e Zubat — e um Ditto raro a qualquer hora.',
      'vermilion_wood',
    ),
    sublocalPin(
      origin,
      'vermilion-bay',
      'West bay',
      'Baía oeste',
      [435, -86],
      'Baía a oeste da cidade (centro de uma das zonas de spawn): nadando aparecem Magikarp e Carvanha, e à noite Chinchou.',
      'vermilion_bay_water',
    ),
    sublocalPin(
      origin,
      'vermilion-harbor-water',
      'Harbour water',
      'Águas do porto',
      [445, -47],
      'Águas do porto ao sul (centro da zona de spawn): nadando aparecem Magikarp, Wingull e Clauncher.',
      'vermilion_harbor_water',
    ),
    arrivalPin(
      map,
      origin,
      'vm_harbor',
      'Vermilion Harbor',
      'Porto de Vermilion',
      'Chegada nomeada do porto, com o S.S. Anne atracado e os turistas na passarela.',
      'sublocal',
    ),
    arrivalPin(
      map,
      origin,
      'vm_ss_anne',
      'S.S. Anne gangway',
      'Passarela do S.S. Anne',
      'Passarela do S.S. Anne: ninguém embarca sem o S.S. Ticket — o Bill, em Cerulean, distribui os ingressos, segundo o marinheiro nos dados. O esquema dos decks e cabines está nas abas S.S. Anne deste mapa.',
    ),
    arrivalPin(
      map,
      origin,
      'vm_promenade',
      'Promenade',
      'Passeio do porto',
      'Chegada nomeada do passeio ao sul do centro, com o monumento da âncora de um velho cargueiro.',
      'sublocal',
    ),
    arrivalPin(
      map,
      origin,
      'vm_north',
      'Route 6',
      'Rota 6',
      'Saída norte da cidade para a Rota 6, rumo a Saffron City.',
    ),
    arrivalPin(
      map,
      origin,
      'vm_east',
      'Route 11',
      'Rota 11',
      'Saída leste da cidade para a Rota 11 e a Caverna de Diglett, segundo a placa — a Rota 12 pode estar bloqueada por um Pokémon dormindo, avisa a polícia.',
    ),
    ...buildingPins(map, origin, {
      pokecenter: {
        name: 'Pokémon Center',
        pt: 'Centro Pokémon',
        label: true,
        detail:
          'Centro Pokémon ao norte da cidade. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      fan_club: {
        name: 'Pokémon Fan Club',
        pt: 'Fã-clube Pokémon',
        label: true,
        detail:
          'Fã-clube Pokémon: todos os fãs são bem-vindos, diz a placa. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      pokemart: {
        name: 'Poké Mart',
        pt: 'Poké Mart',
        label: true,
        detail:
          'Poké Mart no centro da cidade, cheio de turistas comprando lembranças, segundo uma compradora. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      battle_tower: {
        name: 'Battle Tower',
        pt: 'Torre de Batalha',
        label: true,
        detail:
          'Torre de Batalha a leste do centro. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      gym: {
        name: 'Vermilion Gym',
        pt: 'Ginásio de Vermilion',
        label: true,
        detail:
          'Ginásio de Vermilion, do líder Lt. Surge, o americano do raio, segundo a placa. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      lighthouse: {
        name: 'Lighthouse',
        pt: 'Farol de Vermilion',
        label: true,
        detail:
          'Farol ao sul da cidade, junto ao porto — fechado hoje, segundo uma menina com o Psyduck dela. O pino marca a construção nesta posição.',
      },
      house1: { name: 'House', pt: 'Casa 1 ao norte' },
      house2: { name: 'House', pt: 'Casa 2 ao norte' },
      house3: { name: 'House', pt: 'Casa 3 ao norte' },
      house4: { name: 'House', pt: 'Casa 4 do centro' },
      house5: { name: 'House', pt: 'Casa 5 ao sul' },
      east_row_1: { name: 'East row house', pt: 'Casa 1 da fileira leste' },
      east_row_2: { name: 'East row house', pt: 'Casa 2 da fileira leste' },
      east_row_3: { name: 'East row house', pt: 'Casa 3 da fileira leste' },
      east_row_4: { name: 'East row house', pt: 'Casa 4 da fileira leste' },
      east_row_5: { name: 'East row house', pt: 'Casa 5 da fileira leste' },
      quay_row_1: { name: 'Quay row house', pt: 'Casa 1 da fileira do cais' },
      quay_row_2: { name: 'Quay row house', pt: 'Casa 2 da fileira do cais' },
      quay_row_3: { name: 'Quay row house', pt: 'Casa 3 da fileira do cais' },
      square_east: { name: 'Square east house', pt: 'Casa leste da praça' },
    }),
    ...npcPins(map, origin, {
      'Ferry Sailor': 'Marinheiro da passarela do S.S. Anne, dando as boas-vindas a bordo.',
      'Oaks Aide': 'Assistente do Professor Oak, ao norte da cidade.',
      'Harbor Guard': 'Guarda do porto na saída leste: a estrada a leste é a Rota 11.',
      'Field Coordinator':
        'Coordenador do campo de treino de Vermilion: um boneco para cada atributo — Slowpoke treina HP, Krabby Ataque, Sandshrew Defesa, Oddish Ataque Especial, Drowzee Defesa Especial e Diglett Velocidade.',
      Sailor: 'Marinheiro no porto: o S.S. Anne é um famoso navio de cruzeiro de luxo.',
    }),
    ...signPins(map, origin),
    ...itemPins(map, origin),
  ],
  tables: {
    vermilion_shore: table('vermilion_shore', 'Praia de Vermilion', 'norte'),
    vermilion_wood: table('vermilion_wood', 'Bosque do leste de Vermilion', 'norte'),
    vermilion_bay_water: table('vermilion_bay_water', 'Baía oeste (nadando)', 'norte'),
    vermilion_harbor_water: table(
      'vermilion_harbor_water',
      'Porto de Vermilion (nadando)',
      'sul-e-porto',
    ),
  },
});

// ---------- Fuchsia City ----------
const fuchsia = zone('fuchsia_city', {
  id: 'fuchsia',
  name: 'Fuchsia City',
  pt: 'Fuchsia City',
  defaultPin: 'fc_safari_gate',
  floors: [
    {
      id: 'zoo-oeste',
      label: 'Zoo oeste',
      pt: 'Zoo oeste e entrada da Zona Safari',
      rect: [288, 54, 74, 48.2],
    },
    {
      id: 'zoo-leste',
      label: 'Zoo leste',
      pt: 'Zoo leste e escritório da Zona Safari',
      rect: [362, 54, 78, 48.2],
    },
    {
      id: 'rua-sul-oeste',
      label: 'Rua sul oeste',
      pt: 'Rua sul oeste e ginásio',
      rect: [288, 102.2, 74, 31.8],
    },
    {
      id: 'rua-sul-leste',
      label: 'Rua sul leste',
      pt: 'Rua sul leste, praia e saída para a Rota 15',
      rect: [362, 102.2, 78, 31.8],
    },
  ],
  intro:
    'Fuchsia City inteira, desenhada da geometria do jogo: ao norte o zoo com os cercados de Kabuto, Kangaskhan, Lapras, Voltorb, Chansey e Slowpoke e o portão da Zona Safari; ao sul a rua do ginásio do Koga, o Centro Pokémon, a casa do guarda da Zona Safari e a praia da Rota Marítima 19. Toque num pino para ver o que há ali; o botão de encontro destaca as zonas de spawn da tabela.',
  note: 'Os interiores (ginásio, centro, loja, escritório e casas) não têm coordenada neste mapa: os pinos marcam as construções e as portas delas nas posições reais. O mapa interno da Zona Safari fica no destino dela. As tabelas de encontro da praia e do anel da cidade vêm vazias nos arquivos do jogo, então só a tabela da água entra aqui.',
  pins: (map, origin) => [
    sublocalPin(
      origin,
      'fuchsia-shore-water',
      'Fuchsia lake',
      'Água da praia de Fuchsia',
      [340, 131.8],
      'Água da praia ao sul da cidade (centro de uma das zonas de spawn): nadando aparecem Magikarp, Goldeen e Poliwag de nv. 19–25.',
      'fuchsia_water',
    ),
    arrivalPin(
      map,
      origin,
      'fc_pens',
      'Fuchsia Zoo pens',
      'Cercados do zoo',
      'Chegada nomeada dos cercados do zoo, em frente à entrada da Zona Safari: “não alimente os Pokémon”, diz a placa do zoo.',
      'sublocal',
    ),
    arrivalPin(
      map,
      origin,
      'fc_shore',
      'Fuchsia beach',
      'Praia de Fuchsia',
      'Chegada nomeada da praia ao sul: pela Rota Marítima 19, nadando, chega-se às Ilhas Seafoam e à Ilha Cinnabar, segundo a placa.',
      'sublocal',
    ),
    arrivalPin(
      map,
      origin,
      'fc_west',
      'Route 18 · Cycling Road',
      'Rota 18 · Estrada da Bicicleta',
      'Saída oeste da cidade para a Rota 18, a Estrada da Bicicleta, segundo a placa.',
    ),
    arrivalPin(
      map,
      origin,
      'fc_east',
      'Route 15',
      'Rota 15',
      'Saída leste da cidade para a Rota 15, segundo a placa.',
    ),
    arrivalPin(
      map,
      origin,
      'fc_south',
      'South street to the beach',
      'Rua sul para a praia',
      'Chegada nomeada da rua sul, descendo para a praia e a Rota Marítima 19.',
    ),
    ...buildingPins(map, origin, {
      fc_gym: {
        name: 'Fuchsia Gym',
        pt: 'Ginásio de Fuchsia',
        label: true,
        detail:
          'Ginásio de Fuchsia, do líder Koga, o mestre ninja venenoso, segundo a placa. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      fc_center: {
        name: 'Pokémon Center',
        pt: 'Centro Pokémon',
        label: true,
        detail:
          'Centro Pokémon da rua sul. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      fc_mart: {
        name: 'Poké Mart',
        pt: 'Poké Mart',
        label: true,
        detail:
          'Poké Mart a oeste do zoo. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      fc_safari_gate: {
        name: 'Safari Zone gate',
        pt: 'Portão da Zona Safari',
        label: true,
        detail:
          'Portão da Zona Safari, o “paraíso dos Pokémon” da placa: o balcão do Safari Game fica dentro do portão, segundo o atendente. O mapa interno da Zona Safari fica no destino dela — aqui o pino marca a construção e a porta dela.',
      },
      fc_office: {
        name: 'Safari Zone Office',
        pt: 'Escritório da Zona Safari',
        label: true,
        detail:
          'Escritório da Zona Safari, a leste do zoo. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      fc_warden: {
        name: "Safari Zone Warden's House",
        pt: 'Casa do guarda da Zona Safari',
        label: true,
        detail:
          'Casa do guarda da Zona Safari, na rua sul, segundo a placa. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      fc_house1: {
        name: 'House',
        pt: 'Casa da rua sul (oeste)',
        detail:
          'Casa da rua sul, com a Oficina de Esteiras como sala interna nos dados. O interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      fc_house3: {
        name: 'House',
        pt: 'Casa da rua sul (centro)',
        detail:
          'Casa da rua sul, com a Estufa de Recuperação como sala interna nos dados. O interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      fc_house2: {
        name: 'House',
        pt: 'Casa da rua sul (leste)',
        detail:
          'Casa da rua sul, com um restaurante como sala interna nos dados. O interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
    }),
    ...staticPins(map, origin),
    ...npcPins(map, origin, {
      'Ticket Clerk': 'Atendente dos ingressos junto ao portão: o balcão do Safari Game fica dentro do portão.',
      Sailor:
        'Marinheiro na praia: para a Ilha Cinnabar, desça a Rota Marítima 19 e depois siga para oeste.',
      'Gym Guide':
        'Guia do ginásio no cruzamento: para o ginásio, siga para oeste pela rua principal e desça a passagem oeste até a rua sul.',
      'Old Man': 'Senhor no cruzamento: a Zona Safari tem um zoo em frente à entrada.',
      'Bug Catcher':
        'Caça-insetos junto ao cercado do Kangaskhan, ligado ao evento do tutor de Substitute nos dados.',
    }),
    ...signPins(map, origin),
    ...itemPins(map, origin),
  ],
  tables: {
    fuchsia_water: table('fuchsia_water', 'Água da praia de Fuchsia (nadando)', 'rua-sul-oeste'),
  },
});

// ---------- Cinnabar Island ----------
const cinnabar = zone('cinnabar_island', {
  id: 'cinnabar',
  name: 'Cinnabar Island',
  pt: 'Ilha Cinnabar',
  defaultPin: 'cn_lab',
  floors: [
    {
      id: 'ilha',
      label: 'Ilha inteira',
      pt: 'Ilha de Cinnabar inteira',
      rect: [40, 214, 48, 40],
    },
  ],
  intro:
    'A Ilha Cinnabar inteira num mapa só, desenhada da geometria do jogo: a mansão vazia e as casas ao norte, o ginásio do Blaine a nordeste, o Laboratório Pokémon a oeste, o Centro Pokémon e o Poké Mart no meio, a praia ao sul e a boca do vulcão a sudoeste. Toque num pino para ver o que há ali; os botões de encontro destacam as zonas de spawn de cada tabela.',
  note: 'Os interiores (ginásio, laboratório, centro, loja e casas) não têm coordenada neste mapa: os pinos marcam as construções e as portas delas nas posições reais. O mapa interno do Vulcão de Cinnabar fica no destino dele.',
  pins: (map, origin) => [
    sublocalPin(
      origin,
      'cinnabar-beach',
      'Cinnabar beach',
      'Praia de Cinnabar',
      [66, 245.5],
      'Praia de areia ao sul da ilha (centro da zona de spawn): Krabby, Pidgey, Rattata e Crabrawler de nv. 25–31.',
      'cinnabar_beach',
    ),
    sublocalPin(
      origin,
      'cinnabar-ring',
      'Cinnabar town ring',
      'Anel da vila de Cinnabar',
      [66, 228],
      'Gramados do anel da vila, nas ruas norte e sul (centro de uma das zonas de spawn): Pidgey e Rattata de nv. 25–29.',
      'cinnabar_ring',
    ),
    sublocalPin(
      origin,
      'cinnabar-sea',
      'Cinnabar sea',
      'Mar de Cinnabar',
      [86, 232],
      'Mar a leste da ilha (centro da zona de spawn): nadando aparecem Tentacool, Magikarp, Horsea, Shellder e Slowpoke, entre outros.',
      'cinnabar_water',
    ),
    arrivalPin(
      map,
      origin,
      'cn_dock',
      'Cinnabar dock',
      'Píer norte de Cinnabar',
      'Chegada nomeada do píer norte: pela Rota Marítima 21, Pallet Town fica ao norte pelo mar, segundo a placa.',
      'sublocal',
    ),
    arrivalPin(
      map,
      origin,
      'cn_landing',
      'East landing',
      'Desembarque leste',
      'Chegada nomeada do desembarque na areia a leste da ilha.',
      'sublocal',
    ),
    doorPin(
      map,
      origin,
      'volcano',
      'Cinnabar Volcano entrance',
      'Entrada do Vulcão de Cinnabar',
      'Boca do vulcão a sudoeste da ilha, na posição real da porta nos dados. O mapa interno do vulcão, com a grade e a lava das câmaras, fica no destino dele.',
    ),
    ...buildingPins(map, origin, {
      cn_gym: {
        name: 'Cinnabar Gym',
        pt: 'Ginásio de Cinnabar',
        label: true,
        detail:
          'Ginásio de Cinnabar, do líder Blaine, o mestre dos testes de cabeça quente, segundo a placa. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      cn_lab: {
        name: 'Pokémon Lab',
        pt: 'Laboratório Pokémon',
        label: true,
        detail:
          'Laboratório Pokémon a oeste da ilha, onde os cientistas fazem experimentos e trazem fósseis de volta à vida, segundo os moradores. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      cn_center: {
        name: 'Pokémon Center',
        pt: 'Centro Pokémon',
        label: true,
        detail:
          'Centro Pokémon no meio da ilha. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      cn_mart: {
        name: 'Poké Mart',
        pt: 'Poké Mart',
        label: true,
        detail:
          'Poké Mart a leste do centro. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      cn_villa: {
        name: 'Empty villa',
        pt: 'Mansão vazia',
        label: true,
        detail:
          'A casa grande ao norte está vazia desde o incêndio e ninguém entra, segundo a placa. Sem porta nos dados — o pino marca a construção na posição real.',
      },
      cn_house_a: {
        name: 'House',
        pt: 'Casa norte (oeste)',
        detail:
          'Casa ao norte da ilha, com uma padaria como sala interna nos dados. O interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      cn_house_b: {
        name: 'House',
        pt: 'Casa norte (leste)',
        detail:
          'Casa ao norte da ilha, com banhos como sala interna nos dados. O interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
    }),
    ...npcPins(map, origin, {
      Woman: 'Moradora na rua norte: o Blaine, do ginásio de Cinnabar, é um sujeito bem peculiar.',
      'Old Man': 'Senhor na rua sul: os cientistas fazem experimentos no laboratório.',
    }),
    ...signPins(map, origin),
    ...itemPins(map, origin),
  ],
  tables: {
    cinnabar_beach: table('cinnabar_beach', 'Praia de Cinnabar', 'ilha'),
    cinnabar_ring: table('cinnabar_ring', 'Anel da vila de Cinnabar', 'ilha'),
    cinnabar_water: table('cinnabar_water', 'Mar de Cinnabar (nadando)', 'ilha'),
  },
});

// ---------- Cinnabar Volcano ----------
// Grade de tiles e lava reais de data/maps/volcano_floors.json. O
// arquivo não traz posição de NPC/item/treinador nem do Moltres:
// um pino rotulado por câmara, no centro do desenho, e o limite
// dito no detalhe e na nota — nenhum pino de entidade inventado.
function volcanoZone() {
  const floorsData = read('maps/volcano_floors.json');
  const chambers = [
    {
      key: 'entry',
      id: 'entrada',
      label: 'Entrada',
      pt: 'Câmara de entrada',
      name: 'Volcano Entry',
      detail:
        'Câmara de entrada do vulcão, desenhada da grade real de tiles do arquivo do jogo. O arquivo não traz posição de NPC, item ou treinador nesta câmara — o pino fica no centro do desenho, sem posição inventada.',
    },
    {
      key: 'gallery',
      id: 'galeria',
      label: 'Galeria',
      pt: 'Galeria do vulcão',
      name: 'Volcano Gallery',
      detail:
        'Galeria do vulcão, desenhada da grade real de tiles do arquivo do jogo, ligando a entrada, a toca e a câmara de lava. O arquivo não traz posição de NPC, item ou treinador nesta câmara — o pino fica no centro do desenho, sem posição inventada.',
    },
    {
      key: 'nook',
      id: 'toca',
      label: 'Toca',
      pt: 'Toca do vulcão',
      name: 'Volcano Nook',
      detail:
        'Toca lateral do vulcão, desenhada da grade real de tiles do arquivo do jogo. O arquivo não traz posição de NPC, item ou treinador nesta câmara — o pino fica no centro do desenho, sem posição inventada.',
    },
    {
      key: 'lava',
      id: 'lava',
      label: 'Câmara de lava',
      pt: 'Câmara de lava',
      name: 'Volcano Lava Chamber',
      detail:
        'Câmara de lava do vulcão: a grade de tiles e os dois lagos de lava são os retângulos reais do arquivo do jogo, com a ponte de pedra no meio. O arquivo não traz posição de NPC, item ou treinador nesta câmara — o pino fica no centro do desenho, sem posição inventada.',
    },
    {
      key: 'moltres',
      id: 'moltres',
      label: 'Câmara do Moltres',
      pt: 'Câmara do Moltres',
      name: 'Moltres Chamber',
      detail:
        'Câmara do Moltres, desenhada da grade real de tiles do arquivo do jogo, com os canais de lava dos lados. O arquivo não traz a posição do Moltres nem de NPC, item ou treinador — o pino fica no centro do desenho, sem posição inventada do lendário.',
    },
  ];
  const floors = chambers.map((chamber) => {
    const data = floorsData[chamber.key];
    return {
      id: chamber.id,
      label: chamber.label,
      pt: chamber.pt,
      cols: data.cols,
      rows: data.rows,
      ...(data.lava ? { lava: data.lava } : {}),
      pins: [
        {
          id: `volcano-${chamber.id}`,
          category: 'sublocal',
          name: chamber.name,
          pt: chamber.pt,
          label: true,
          pos: [Math.floor(data.cols / 2), Math.floor(data.rows.length / 2)],
          coordLabel:
            'grade e lava reais do arquivo do jogo; sem posição de NPC/item/treinador nos arquivos',
          detail: chamber.detail,
        },
      ],
    };
  });
  return {
    id: 'volcano',
    name: 'Cinnabar Volcano',
    pt: 'Vulcão de Cinnabar',
    theme: 'volcano',
    unit: 'câmara',
    intro:
      'O Vulcão de Cinnabar câmara por câmara, desenhado da grade real de tiles do jogo: entrada, galeria, toca lateral, câmara de lava com a ponte de pedra e câmara do Moltres, com os lagos e canais de lava nas posições dos arquivos. Toque num pino para ver o limite dos dados; os botões de encontro trocam a câmara e a tabela juntos.',
    note: 'Limite honesto: volcano_floors.json traz a grade e a lava reais, mas nenhuma posição de NPC, item, treinador ou do Moltres — por isso cada câmara tem um único pino rotulado no centro do desenho, sem posição inventada. As tabelas volcano_1f/volcano_2f são associadas à entrada e à galeria neste mapa; os arquivos de encontro não amarram a tabela à câmara.',
    defaultFloor: 'entrada',
    defaultPin: 'volcano-entrada',
    floors,
    tables: {
      volcano_1f: table(
        'volcano_1f',
        'Vulcão de Cinnabar — 1F',
        'entrada',
        'Tabela associada à câmara de entrada neste mapa; o arquivo de encontros não amarra a tabela à câmara.',
      ),
      volcano_2f: table(
        'volcano_2f',
        'Vulcão de Cinnabar — 2F',
        'galeria',
        'Tabela associada à galeria neste mapa; o arquivo de encontros não amarra a tabela à câmara.',
      ),
      volcano_den: table('volcano_den', 'Vulcão de Cinnabar — as tocas', 'toca'),
      volcano_lava: table('volcano_lava', 'Vulcão de Cinnabar — câmara de lava', 'lava'),
    },
  };
}
const volcano = volcanoZone();

// ---------- Indigo Plateau ----------
const indigo = zone('indigo_plateau', {
  id: 'indigo',
  name: 'Indigo Plateau',
  pt: 'Planalto Índigo',
  defaultPin: 'door-league_hall',
  floors: [
    {
      id: 'liga-e-lojas',
      label: 'Liga e lojas',
      pt: 'Liga Pokémon e lojas do planalto',
      rect: [-170, -470, 68, 52.5],
    },
    {
      id: 'praca-e-estacao',
      label: 'Praça e estação',
      pt: 'Praça, estação do expresso e saída da Estrada da Vitória',
      rect: [-170, -417.5, 68, 23.5],
    },
  ],
  intro:
    'O Planalto Índigo inteiro, desenhado da geometria do jogo: ao norte, depois da mata da montanha, o salão da Liga Pokémon e as lojas de preparo — Poké Mart, Centro Pokémon, equipamentos de batalha, TMs, Poké Balls, berries, pedras e ingredientes; ao sul a praça, o arco, a estação do expresso para Viridian City e a saída da Estrada da Vitória. Toque num pino para ver o que há ali.',
  note: 'Os interiores (salão e arena da Liga, centro e lojas) não têm coordenada neste mapa: os pinos marcam as construções e as portas delas nas posições reais, sem pino inventado para a Elite Four ou o campeão dentro da arena. Não há tabela de encontros selvagens do planalto nos arquivos do jogo.',
  pins: (map, origin) => [
    doorPin(
      map,
      origin,
      'league_hall',
      'Pokémon League hall',
      'Salão da Liga Pokémon',
      'Porta do salão da Liga Pokémon, na posição real nos dados, ao norte do planalto. O interior — salão e arena — não tem coordenada neste mapa; nenhum pino de Elite Four ou campeão foi inventado aqui dentro.',
    ),
    doorPin(
      map,
      origin,
      'victory_road_2f',
      'Victory Road exit',
      'Saída da Estrada da Vitória',
      'Porta da saída da Estrada da Vitória (2F) ao sul do planalto, na posição real nos dados. O mapa interno da Estrada da Vitória fica no destino dela.',
    ),
    arrivalPin(
      map,
      origin,
      'ip_colosseum',
      'League colosseum',
      'Coliseu da Liga',
      'Chegada nomeada do coliseu da Liga, em frente ao salão.',
      'sublocal',
    ),
    arrivalPin(
      map,
      origin,
      'ip_plaza',
      'Indigo plaza',
      'Praça do Planalto Índigo',
      'Chegada nomeada da praça no meio do planalto, entre as lojas e a estação.',
      'sublocal',
    ),
    arrivalPin(
      map,
      origin,
      'ip_arch',
      'Indigo arch',
      'Arco do Planalto Índigo',
      'Chegada nomeada do arco ao sul da praça, a caminho da estação e da saída da Estrada da Vitória.',
      'sublocal',
    ),
    arrivalPin(
      map,
      origin,
      'ip_platform',
      'Express platform',
      'Plataforma do expresso',
      'Chegada nomeada da plataforma do expresso para Viridian City, a leste da praça: mostre o Indigo Ticket ao guarda, segundo a guia da Liga.',
      'sublocal',
    ),
    arrivalPin(
      map,
      origin,
      'ip_west',
      'West lane',
      'Via oeste',
      'Chegada nomeada da via oeste do planalto, junto às lojas.',
    ),
    arrivalPin(
      map,
      origin,
      'ip_east',
      'East lane',
      'Via leste',
      'Chegada nomeada da via leste do planalto, junto às lojas e à catraca da estação.',
    ),
    ...buildingPins(map, origin, {
      pokecenter: {
        name: 'Pokémon Center',
        pt: 'Centro Pokémon',
        label: true,
        detail:
          'Centro Pokémon do planalto, para curar o time antes da Liga. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      pokemart: {
        name: 'Poké Mart',
        pt: 'Poké Mart',
        label: true,
        detail:
          'Poké Mart do planalto. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      battle_gear: {
        name: 'Battle Gear shop',
        pt: 'Loja de equipamentos de batalha',
        label: true,
        detail:
          'Loja de equipamentos de batalha do planalto. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      tm_house: {
        name: 'TM House',
        pt: 'Casa de TMs',
        label: true,
        detail:
          'Casa de TMs do planalto — “vim até aqui só pela Casa de TMs”, diz o roqueiro na rua. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      balls: {
        name: 'Ball shop',
        pt: 'Loja de Poké Balls',
        label: true,
        detail:
          'Loja de Poké Balls do planalto. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      berries: {
        name: 'Berry shop',
        pt: 'Loja de berries',
        label: true,
        detail:
          'Loja de berries do planalto. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      stones: {
        name: 'Stone shop',
        pt: 'Loja de pedras',
        label: true,
        detail:
          'Loja de pedras de evolução do planalto. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      ingredients: {
        name: 'Ingredient shop',
        pt: 'Loja de ingredientes',
        label: true,
        detail:
          'Loja de ingredientes do planalto. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
    }),
    ...npcPins(map, origin, {
      'League Guide':
        'Guia da Liga na chegada ao planalto: entrega o Indigo Ticket e indica o estádio à frente e o expresso para Viridian City na via leste.',
      'Station Guard':
        'Guarda da estação junto à catraca: o expresso corre entre o Planalto Índigo e Viridian City.',
      Conductor:
        'Condutor na plataforma: todos a bordo para Viridian City — o expresso parte assim que você se sentar.',
    }),
    ...signPins(map, origin),
    ...itemPins(map, origin),
  ],
  tables: {},
});

// ---------- New Bark Town / Galeford ----------
const galeford = zone('galeford_city', {
  id: 'galeford',
  name: 'New Bark Town',
  pt: 'New Bark Town (Galeford)',
  defaultFloor: 'nordeste',
  defaultPin: 'gf_center',
  floors: [
    {
      id: 'noroeste',
      label: 'Noroeste e morro',
      pt: 'Noroeste, rio e Morro dos Moinhos',
      rect: [-490, -172, 70.5, 58.5],
    },
    {
      id: 'nordeste',
      label: 'Nordeste',
      pt: 'Nordeste, museu do vento e oficina de pipas',
      rect: [-419.5, -172, 63.5, 58.5],
    },
    {
      id: 'sudoeste',
      label: 'Sudoeste e fazenda',
      pt: 'Sudoeste, Fazenda da Brisa e horta comunitária',
      rect: [-490, -113.5, 70.5, 57.5],
    },
    {
      id: 'sudeste',
      label: 'Sudeste e lago',
      pt: 'Sudeste, praça, quadra de treino e lago',
      rect: [-419.5, -113.5, 63.5, 57.5],
    },
  ],
  intro:
    'New Bark Town (Galeford nos arquivos do jogo) inteira, desenhada da geometria do jogo: o Morro dos Moinhos e o rio a oeste, o Museu do Vento e a Oficina de Pipas da Olga ao norte, o ginásio em obras, o Centro Pokémon e o Poké Mart no meio, a Fazenda da Brisa e a horta comunitária ao sul e o lago a sudeste. Toque num pino para ver o que há ali; os botões de encontro destacam as zonas de spawn de cada tabela.',
  note: 'Os interiores (centro, loja, oficina e casas com porta nos dados) não têm coordenada neste mapa: os pinos marcam as construções e as portas delas nas posições reais; casas sem porta nos dados entram só como construção. A tabela dos juncos não tem zona de spawn neste arquivo de mapa — o pino dela fica no item dos juncos, rotulado assim. O Morro dos Moinhos também tem destino próprio no mapa.',
  pins: (map, origin) => [
    sublocalPin(
      origin,
      'galeford-gardens',
      'Galeford City gardens',
      'Jardins de New Bark Town',
      [-420, -138],
      'Jardins da cidade ao norte do rio (centro da zona de spawn): Hoppip, Skiploom, Jumpluff, Sunkern e Sunflora, entre outros, de nv. 30–33.',
      'galeford_gardens',
    ),
    sublocalPin(
      origin,
      'galeford-hill',
      'Mill Hill',
      'Morro dos Moinhos',
      [-475, -162],
      'Platô do Morro dos Moinhos a noroeste (centro da zona de spawn): Hoppip, Skiploom, Jumpluff, Natu e Xatu, entre outros. “Cuidado com as pás!”, diz a placa; o morro também tem destino próprio no mapa.',
      'galeford_hill',
    ),
    sublocalPin(
      origin,
      'galeford-river',
      'Galeford river',
      'Rio de New Bark Town',
      [-458, -136],
      'Rio que corta a cidade de norte a sul (centro de uma das zonas de spawn): Marill, Azumarill, Wooper, Quagsire e Remoraid, entre outros.',
      'galeford_river',
    ),
    sublocalPin(
      origin,
      'galeford-reeds',
      'Galeford reeds',
      'Juncos de New Bark Town',
      [-440, -62],
      'Juncos ao sul da cidade, no item escondido dos dados: a tabela dos juncos (Wooper, Quagsire, Yanma, Sunkern e Sunflora, entre outros) não tem zona de spawn neste arquivo de mapa, então o pino fica neste ponto real e rotulado.',
      'galeford_reeds',
    ),
    arrivalPin(
      map,
      origin,
      'gf_plaza',
      'New Bark plaza',
      'Praça de New Bark Town',
      'Chegada nomeada da praça no meio da cidade, junto à quadra de treino.',
      'sublocal',
    ),
    arrivalPin(
      map,
      origin,
      'gf_pond',
      'New Bark pond',
      'Lago de New Bark Town',
      'Chegada nomeada do lago a sudeste da cidade.',
      'sublocal',
    ),
    arrivalPin(
      map,
      origin,
      'gf_farm',
      'Breeze Farm',
      'Fazenda da Brisa',
      'Chegada nomeada da Fazenda da Brisa a sudoeste: leite Moomoo fresco e lã de Mareep, segundo a placa.',
      'sublocal',
    ),
    arrivalPin(
      map,
      origin,
      'gf_barca',
      'River boat',
      'Barca do rio',
      'Chegada nomeada da barca no rio, a oeste da cidade.',
      'sublocal',
    ),
    arrivalPin(
      map,
      origin,
      'gf_east',
      'East exit',
      'Saída leste',
      'Saída leste da cidade, na borda do mapa nos dados.',
    ),
    ...buildingPins(map, origin, {
      gf_center: {
        name: 'Pokémon Center',
        pt: 'Centro Pokémon',
        label: true,
        detail:
          'Centro Pokémon de New Bark Town. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      gf_mart: {
        name: 'Poké Mart',
        pt: 'Poké Mart',
        label: true,
        detail:
          'Poké Mart de New Bark Town. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      gf_gym: {
        name: 'New Bark Town Gym',
        pt: 'Ginásio de New Bark Town',
        label: true,
        detail:
          'Ginásio de New Bark Town em obras — “inauguração em breve!”, diz a placa, e o pedreiro trabalha na frente. Sem porta nos dados: o pino marca a construção na posição real.',
      },
      gf_museum: {
        name: 'New Bark Wind Museum',
        pt: 'Museu do Vento de New Bark',
        label: true,
        detail:
          'Museu do Vento de New Bark, fechado para reforma segundo a placa, com o curador na frente. Sem porta nos dados: o pino marca a construção na posição real.',
      },
      gf_kite_workshop: {
        name: "Olga's Kite Workshop",
        pt: 'Oficina de Pipas da Olga',
        label: true,
        detail:
          'Oficina de Pipas da Olga: pipas, linha e consertos, segundo a placa. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      gf_keeper_house: {
        name: 'Windmill Keeper House',
        pt: 'Casa do guardião do moinho',
        detail:
          'Casa do guardião do moinho, junto ao Morro dos Moinhos. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      gf_farm_house: {
        name: 'Breeze Farm House',
        pt: 'Casa da Fazenda da Brisa',
        detail:
          'Casa da Fazenda da Brisa, a sudoeste. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      gf_family_house: {
        name: 'Family House',
        pt: 'Casa da família',
        detail:
          'Casa da família ao sul da cidade. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      gf_trainer_house: {
        name: 'Trainer House',
        pt: 'Casa do treinador',
        detail:
          'Casa do treinador ao sul da cidade. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      gf_elder_house: {
        name: 'Elder House',
        pt: 'Casa do ancião',
        detail:
          'Casa do ancião ao sul da cidade. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      gf_weather_house: {
        name: 'Weather House',
        pt: 'Casa do tempo',
        detail:
          'Casa do tempo ao sul da cidade. Interior próprio no jogo — o interior não tem coordenada neste mapa; o pino marca a construção e a porta dela.',
      },
      gf_house_n1: { name: 'House', pt: 'Casa norte 1' },
      gf_house_n2: { name: 'House', pt: 'Casa norte 2' },
      gf_house_n3: { name: 'House', pt: 'Casa norte 3' },
      gf_house_n4: { name: 'House', pt: 'Casa norte 4' },
      gf_house_n5: { name: 'House', pt: 'Casa norte 5' },
      gf_house_a1: { name: 'House', pt: 'Casa da avenida 1' },
      gf_house_a2: { name: 'House', pt: 'Casa da avenida 2' },
      gf_house_a3: { name: 'House', pt: 'Casa da avenida 3' },
      gf_house_a4: { name: 'House', pt: 'Casa da avenida 4' },
      gf_house_s1: { name: 'House', pt: 'Casa sul 1' },
      gf_house_s2: { name: 'House', pt: 'Casa sul 2' },
    }),
    ...npcPins(map, origin, {
      'Berry Seller': 'Vendedora de frutas no mercado da cidade, nesta posição.',
      Grocer: 'Merceeiro no mercado da cidade, nesta posição.',
      'Trinket Seller': 'Vendedor de bugigangas no mercado da cidade, nesta posição.',
      Builder: 'Pedreiro na frente do ginásio em obras.',
      'Road Guard': 'Guarda da estrada oeste, fechada por deslizamento segundo a placa.',
      Fisherman: 'Pescador na margem do rio.',
      Curator: 'Curador na frente do Museu do Vento, fechado para reforma.',
      'Farmer Ilda': 'Fazendeira Ilda, na Fazenda da Brisa.',
      Miller: 'Moleiro junto ao morro e à fazenda.',
      Gardener: 'Jardineiro junto à horta comunitária.',
    }),
    ...signPins(map, origin),
    ...itemPins(map, origin),
  ],
  tables: {
    galeford_gardens: table('galeford_gardens', 'Jardins de New Bark Town', 'noroeste'),
    galeford_hill: table('galeford_hill', 'Morro dos Moinhos', 'noroeste'),
    galeford_river: table('galeford_river', 'Rio de New Bark Town', 'noroeste'),
    galeford_reeds: table(
      'galeford_reeds',
      'Juncos de New Bark Town',
      'sudoeste',
      'Esta tabela não tem zona de spawn neste arquivo de mapa; o pino dos juncos fica no item dos dados, ao sul da cidade.',
    ),
  },
});

const dataset = {
  version: 'PUE 1.0.11',
  source:
    'data/maps/pallet_town.json, viridian_city.json, pewter_city.json, cerulean_city.json, lavender_town.json, celadon_city.json, saffron_city.json, vermilion_city.json, fuchsia_city.json, cinnabar_island.json, indigo_plateau.json e galeford_city.json + data/maps/volcano_floors.json (grade e lava das câmaras, sem pinos nos arquivos) + data/interiors/silph_co.json e ss_anne.json (esquema de andares/decks) + data/encounters + data/trainers.json do Pokémon Ultimate Evolved 1.0.11 (somente leitura)',
  zones: {
    pallet,
    viridian,
    pewter,
    cerulean,
    lavender,
    celadon,
    saffron,
    vermilion,
    fuchsia,
    cinnabar,
    volcano,
    indigo,
    galeford,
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
