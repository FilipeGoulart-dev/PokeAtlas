// Gera src/data/cave-inner-maps.json (mapas internos das cavernas clássicas)
// a partir dos arquivos do Pokémon Ultimate Evolved 1.0.9, somente leitura.
//
// Uso: PUE_DATA_DIR=/caminho/para/JogoExtraido/data node scripts/build-cave-inner-maps.mjs
//
// Fontes (nada de posição inventada):
// - data/maps/<zona>_floors.json  grade de tiles real de cada andar
//   ('#' pedra/parede, '.' chão andável; Rock Tunnel B1F já vem com as
//   ampliações do PUE a leste, Power Plant com a grade da usina);
// - data/maps/<zona>_events.json  warps, objetos (itens, treinadores, NPCs,
//   estáticos) e itens escondidos, com coordenada de tile;
// - data/maps/<zona>_zones.json   subzonas nomeadas nos dados (Mt. Moon e
//   Rock Tunnel; a Power Plant não tem arquivo de subzonas);
// - data/encounters/*.json        tabelas de encontro por andar/área;
// - data/trainers.json            nome, classe e equipe dos treinadores.
// Ressalva: parte da base (grade/eventos) vem do FRLG e é a base que o
// próprio PUE usa; cada pino abaixo foi conferido contra esses arquivos
// do PUE 1.0.9. O que não tem posição nesses arquivos (salas laterais do
// Mt. Moon, lago do Rock Tunnel) entra só como tabela, sem pino.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dataDir = process.env.PUE_DATA_DIR;
if (!dataDir) {
  console.error('Defina PUE_DATA_DIR para a pasta data/ do jogo extraído.');
  process.exit(1);
}
const read = (rel) => JSON.parse(readFileSync(join(dataDir, rel), 'utf8'));
const trainers = read('trainers.json');

const CLASS_PT = {
  lass: 'Garota',
  bug_catcher: 'Caçador de Insetos',
  super_nerd: 'Super Nerd',
  scientist: 'Cientista',
  hiker: 'Montanhista',
  youngster: 'Garoto',
  picnicker: 'Piqueniqueira',
  poke_maniac: 'Pokémaníaco',
  team_rocket: 'Equipe Rocket',
  elite_four: 'Elite Four',
};
const partyText = (trainer) =>
  `Equipe: ${trainer.party.map(([species, level]) => `${species} nv. ${level}`).join(', ')}.`;
const trainerPin = (id, pos, trainerId) => {
  const trainer = trainers[trainerId];
  if (!trainer) throw new Error(`treinador ${trainerId} não está em trainers.json`);
  const cls = CLASS_PT[trainer.class] ?? trainer.class;
  return {
    id,
    category: 'trainer',
    name: trainer.class === 'team_rocket' ? `${cls} — Grunt` : `${cls} ${trainer.name}`,
    pos,
    detail: partyText(trainer),
  };
};

// Item do script de evento / ITEM_* -> nome exibido (conferido no catálogo
// de itens da wiki, src/data/pba-game-catalogues.json).
const ITEM_NAMES = {
  MaxPotion: 'Max Potion',
  TM17: 'TM17 Protect',
  TM25: 'TM25 Thunder',
  ThunderStone: 'Thunder Stone',
  Elixir: 'Elixir',
  ParalyzeHeal: 'Paralyze Heal',
  TM09: 'TM09 Bullet Seed',
  Potion: 'Potion',
  RareCandy: 'Rare Candy',
  EscapeRope: 'Escape Rope',
  MoonStone: 'Moon Stone',
  StarPiece: 'Star Piece',
  TM46: 'TM46 Thief',
  Revive: 'Revive',
  Antidote: 'Antidote',
  Repel: 'Repel',
  Pearl: 'Pearl',
  MaxEther: 'Max Ether',
  MAX_ELIXIR: 'Max Elixir',
  THUNDER_STONE: 'Thunder Stone',
  TINY_MUSHROOM: 'Tiny Mushroom',
  BIG_MUSHROOM: 'Big Mushroom',
  MOON_STONE: 'Moon Stone',
  ETHER: 'Ether',
};

const table = (file, areaPt, note) => {
  const raw = read(`encounters/${file}.json`);
  return {
    area: raw.area,
    ...(areaPt ? { areaPt } : {}),
    ...(note ? { note } : {}),
    entries: raw.entries.map((entry) => ({
      species: entry.species,
      min: entry.level_range[0],
      max: entry.level_range[1],
      weight: entry.weight,
      time: entry.time ?? 'any',
      behaviour: entry.behaviour ?? 'passive',
    })),
  };
};

// Subzonas: o centro do retângulo dos dados vira o pino. O retângulo vem em
// coordenadas de mundo (tile de 0,9, origem no centro do andar); a conversão
// devolve o tile. Rótulo PT é tradução descritiva do id da subzona — nome de
// wiki, não nome próprio do jogo.
const SUBLOCAL_PT = {
  '1f_west_hall': 'Salão oeste',
  '1f_north_gallery_w': 'Galeria norte (oeste)',
  '1f_north_gallery_e': 'Galeria norte (leste)',
  '1f_centre_east': 'Centro-leste',
  '1f_south_east': 'Sudeste',
  '1f_entry_hall': 'Salão de entrada',
  '1f_south_west': 'Sudoeste',
  b1f_paras_garden: 'Jardim dos Paras',
  b1f_garden_south: 'Sul do jardim',
  b1f_twin_ladders: 'Escadas gêmeas',
  b1f_east_mouth: 'Boca leste',
  b1f_east_landing: 'Patamar leste',
  b1f_south_landing: 'Patamar sul',
  b2f_dig: 'Escavação dos fósseis',
  b2f_grunt_hall: 'Salão do Grunt (oeste)',
  b2f_north_east: 'Nordeste',
  b2f_east_hall: 'Salão leste',
  b2f_south_hall: 'Salão sul',
  '1f_north_hall': 'Salão norte',
  '1f_west_hall_rt': 'Salão oeste',
  '1f_west_low': 'Oeste baixo',
  '1f_works': 'Obras',
  '1f_exit_yard': 'Pátio da saída',
  '1f_south_hall': 'Salão sul',
  '1f_middle': 'Meio do túnel',
  '1f_east': 'Leste',
  '1f_adit': 'Galeria lateral',
  '1f_north_mouth': 'Boca norte',
  '1f_south_mouth': 'Boca sul',
  b1f_nw: 'Noroeste',
  b1f_west: 'Oeste',
  b1f_low_hall: 'Salão baixo',
  b1f_north_hall: 'Salão norte',
  b1f_ring: 'Anel de pedra',
  b1f_gallery_e: 'Galeria leste',
  b1f_gallery_w: 'Galeria oeste',
  b1f_south: 'Sul',
  b1f_cutting: 'The Cutting (corte)',
  b1f_foreman: 'Câmara do Capataz',
  b1f_bruno: 'Pedreira do Bruno',
};
const POI_PT = {
  stalagmite: 'estalagmite',
  mushroom: 'cogumelos',
  crystal: 'cristais',
  pool: 'poça',
  fossil: 'fósseis',
};
function sublocalPins(zoneFile, floors) {
  const zones = read(`maps/${zoneFile}_zones.json`);
  const byFloor = {};
  for (const [floorId, list] of Object.entries(zones)) {
    const cols = floors[floorId].cols;
    const rows = floors[floorId].rows.length;
    byFloor[floorId] = list.map((zone) => {
      const [x0, z0, x1, z1] = zone.rect;
      const pos = [
        Math.round(((x0 + x1) / 2 / 0.9 + cols / 2) * 10) / 10,
        Math.round(((z0 + z1) / 2 / 0.9 + rows / 2) * 10) / 10,
      ];
      const boss = zone.id === 'b1f_bruno' || zone.id === 'b2f_dig';
      const bits = [`Subzona dos dados do jogo (${zone.id}).`];
      if (zone.poi) bits.push(`Ponto de referência: ${POI_PT[zone.poi] ?? zone.poi}.`);
      if (zone.id === 'b1f_bruno') {
        bits.push(
          'Pedreira que o Bruno (Elite Four) cavou a leste da câmara do Capataz; encontro pós-Liga.',
          partyText(trainers.e4_bruno),
        );
      }
      if (zone.id === 'b1f_foreman') {
        bits.push('Câmara do Capataz (Foreman), ampliação do PUE no B1F.');
      }
      if (zone.id === 'b1f_cutting') bits.push('Onde o Onix do túnel se concentra.');
      if (zone.id === 'b2f_dig') bits.push('Onde ficam o Dome Fossil e o Helix Fossil.');
      return {
        id: `sub-${zone.id}`,
        category: 'sublocal',
        name: SUBLOCAL_PT[zone.id] ?? zone.id,
        pos,
        ...(boss ? { label: true } : {}),
        detail: bits.join(' '),
      };
    });
  }
  return byFloor;
}

const WARP_DEST = {
  MAP_ROUTE10: 'Rota 10',
  MAP_ROUTE4: 'Rota 4',
  MAP_MT_MOON_1F: 'Mt. Moon 1F',
  MAP_MT_MOON_B1F: 'Mt. Moon B1F',
  MAP_MT_MOON_B2F: 'Mt. Moon B2F',
  MAP_ROCK_TUNNEL_1F: 'Rock Tunnel 1F',
  MAP_ROCK_TUNNEL_B1F: 'Rock Tunnel B1F',
};
const warpPins = (events, floorId) =>
  events[floorId].warps.map((warp, i) => ({
    id: `warp-${floorId}-${i}`,
    category: 'entrance',
    name: `Passagem para ${WARP_DEST[warp.dest_map] ?? warp.dest_map}`,
    pos: [warp.x, warp.y],
    detail:
      warp.dest_map.includes('ROUTE') || warp.dest_map === 'MAP_ROUTE4'
        ? 'Saída da caverna (tile de warp dos dados do jogo).'
        : 'Escada/passagem entre andares (tile de warp dos dados do jogo).',
  }));

// Chave do script de evento / ITEM_* -> id do item no catálogo (snake_case),
// que é a chave da arte em src/data/pueItemArt*.js.
const itemIdOf = (key) =>
  key.includes('_')
    ? key.toLowerCase()
    : key
        .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
        .replace(/([A-Z]+)([A-Z][a-z])/g, '$1_$2')
        .toLowerCase();

const itemPins = (events, floorId, prefix) => {
  const pins = [];
  for (const obj of events[floorId].objects) {
    const match = obj.script.match(/Item([A-Za-z0-9]+)$/);
    if (obj.graphics_id === 'OBJ_EVENT_GFX_ITEM_BALL' && match) {
      const name = ITEM_NAMES[match[1]];
      if (!name) throw new Error(`item sem nome mapeado: ${obj.script}`);
      pins.push({
        id: `${prefix}-item-${match[1].toLowerCase()}-${obj.x}-${obj.y}`,
        category: 'item',
        item: itemIdOf(match[1]),
        hidden: false,
        name,
        pos: [obj.x, obj.y],
        detail: 'Item visível no chão.',
      });
    }
  }
  for (const bg of events[floorId].bg ?? []) {
    if (bg.type === 'hidden_item') {
      const key = bg.item.replace(/^ITEM_/, '');
      const name = ITEM_NAMES[key];
      if (!name) throw new Error(`item escondido sem nome mapeado: ${bg.item}`);
      pins.push({
        id: `${prefix}-hidden-${key.toLowerCase()}-${bg.x}-${bg.y}`,
        category: 'item',
        item: itemIdOf(key),
        hidden: true,
        name,
        pos: [bg.x, bg.y],
        detail: 'Item escondido.',
      });
    }
  }
  return pins;
};

const floor = (floors, id, label, pins) => ({
  id,
  label,
  cols: floors[id].cols,
  rows: floors[id].rows,
  pins,
});

// ---------- Power Plant (piloto: 1 andar) ----------
function powerPlant() {
  const floors = read('maps/power_plant_floors.json');
  const events = read('maps/power_plant_events.json');
  const pins = [
    ...itemPins(events, '1f', 'pp'),
    {
      id: 'zapdos',
      category: 'npc',
      name: 'Zapdos',
      pos: [5, 11],
      label: true,
      detail:
        'Encontro estático do lendário Zapdos, na sala oeste da usina (objeto dos dados do jogo).',
    },
    {
      id: 'electrode-1',
      category: 'npc',
      name: 'Electrode (disfarçado de item)',
      pos: [30, 38],
      detail: 'Pokébola no chão que é um Electrode: ao interagir, começa a batalha.',
    },
    {
      id: 'electrode-2',
      category: 'npc',
      name: 'Electrode (disfarçado de item)',
      pos: [36, 5],
      detail: 'Pokébola no chão que é um Electrode: ao interagir, começa a batalha.',
    },
    {
      id: 'pp-entrada-sul',
      category: 'entrance',
      name: 'Entrada sul (Rota 10)',
      pos: [5, 38],
      detail:
        'Porta principal da usina, com acesso pela Rota 10 (tiles de warp 4–6 na fileira sul).',
    },
    {
      id: 'pp-entrada-oeste',
      category: 'entrance',
      name: 'Saída oeste (Rota 10)',
      pos: [1, 11],
      detail: 'Saída lateral da sala do Zapdos para a Rota 10 (tile de warp dos dados do jogo).',
    },
  ];
  return {
    id: 'power',
    name: 'Power Plant',
    pt: 'Usina de Energia',
    theme: 'plant',
    intro:
      'A usina abandonada por dentro, desenhada da grade de tiles do jogo: o Zapdos na sala oeste, itens, Electrode disfarçados de Pokébola e as saídas para a Rota 10. Toque num pino para ver o que há ali.',
    note: 'A Power Plant não tem subzonas nomeadas nos dados do jogo, então não há camada de sublocais aqui. A tabela do pátio é da área externa cercada, fora deste desenho.',
    defaultFloor: '1f',
    defaultPin: 'zapdos',
    floors: [floor(floors, '1f', '1F', pins)],
    tables: {
      power_plant: table('power_plant', 'Interior da usina'),
      power_plant_lot: table(
        'power_plant_lot',
        'Pátio da usina (fora)',
        'Área externa cercada, fora do desenho do interior.',
      ),
    },
  };
}

// ---------- Mt. Moon ----------
const MT_MOON_TRAINERS = {
  Iris: 'lass_iris',
  Robby: 'bug_catcher_robby',
  Jovan: 'super_nerd_jovan',
  Miriam: 'lass_miriam',
  Kent: 'bug_catcher_kent',
  Josh: 'youngster_josh',
  Marcos: 'hiker_marcos',
  Miguel: 'super_nerd_miguel',
  Grunt1: 'rocket_1',
  Grunt2: 'rocket_2',
  Grunt3: 'rocket_3',
  Grunt4: 'rocket_4',
};
function mtMoon() {
  const floors = read('maps/mt_moon_floors.json');
  const events = read('maps/mt_moon_events.json');
  const sublocals = sublocalPins('mt_moon', floors);
  const makePins = (floorId) => {
    const pins = [
      ...(sublocals[floorId] ?? []),
      ...itemPins(events, floorId, 'mm'),
      ...warpPins(events, floorId),
    ];
    for (const obj of events[floorId].objects) {
      const who = obj.script.match(/EventScript_([A-Za-z0-9]+)$/)?.[1];
      if (who && MT_MOON_TRAINERS[who]) {
        pins.push(trainerPin(`mm-${who.toLowerCase()}`, [obj.x, obj.y], MT_MOON_TRAINERS[who]));
      } else if (who === 'BaldingMan') {
        pins.push({
          id: 'mm-balding-man',
          category: 'npc',
          name: 'Homem careca (NPC)',
          pos: [obj.x, obj.y],
          detail: 'NPC do 1F, no canto nordeste da caverna (sem nome próprio nos dados do jogo).',
        });
      } else if (who === 'DomeFossil' || who === 'HelixFossil') {
        pins.push({
          id: `mm-${who.toLowerCase()}`,
          category: 'npc',
          name: who === 'DomeFossil' ? 'Dome Fossil' : 'Helix Fossil',
          pos: [obj.x, obj.y],
          label: true,
          detail:
            'Um dos dois fósseis da escavação: escolha um, o outro fica para o Miguel. O laboratório de Cinnabar revive o fóssil.',
        });
      }
    }
    return pins;
  };
  return {
    id: 'moon',
    name: 'Mt. Moon',
    pt: 'Monte Lua',
    theme: 'cave',
    intro:
      'O Monte Lua por dentro, andar por andar, desenhado da grade de tiles do jogo: escavação dos fósseis, Equipe Rocket, itens (incl. escondidos) e as escadas entre 1F, B1F e B2F. Toque num pino para ver o que há ali.',
    note: 'As salas laterais do B2F (toca do Onix e clareira das Clefairy) e os poleiros de Zubat têm tabela de encontro, mas não têm posição na grade de andares dos dados — entram só como tabela, sem pino inventado. Na clareira, o encontro marcante é a Clefable Alfa de nv. 20; na toca, o Onix estático de nv. 20 (anotados nos dados da tabela).',
    defaultFloor: '1f',
    defaultPin: 'sub-1f_entry_hall',
    floors: [
      floor(floors, '1f', '1F', makePins('1f')),
      floor(floors, 'b1f', 'B1F', makePins('b1f')),
      floor(floors, 'b2f', 'B2F', makePins('b2f')),
    ],
    tables: {
      mt_moon_1f: table('mt_moon_1f', 'Mt. Moon 1F'),
      mt_moon_b1f: table('mt_moon_b1f', 'Mt. Moon B1F'),
      mt_moon_b2f: table('mt_moon_b2f', 'Mt. Moon B2F'),
      mt_moon_den: table('mt_moon_den', 'Toca do Onix (sala lateral do B2F)'),
      mt_moon_grove: table(
        'mt_moon_grove',
        'Clareira das Clefairy (sala lateral do B2F)',
        'Sem tabela de selvagens: Clefairy reunidas em volta da poça e a Clefable Alfa estática de nv. 20.',
      ),
      mt_moon_zubat: table('mt_moon_zubat', 'Poleiros de Zubat'),
    },
  };
}

// ---------- Rock Tunnel ----------
function rockTunnel() {
  const floors = read('maps/rock_tunnel_floors.json');
  const events = read('maps/rock_tunnel_events.json');
  const sublocals = sublocalPins('rock_tunnel', floors);
  const makePins = (floorId) => {
    const pins = [
      ...(sublocals[floorId] ?? []),
      ...itemPins(events, floorId, 'rt'),
      ...warpPins(events, floorId),
    ];
    for (const obj of events[floorId].objects) {
      const who = obj.script.match(/EventScript_([A-Za-z0-9]+)$/)?.[1];
      if (obj.graphics_id === 'OBJ_EVENT_GFX_ROCK_SMASH_ROCK') {
        pins.push({
          id: `rt-rock-${obj.x}-${obj.y}`,
          category: 'rock',
          name: 'Pedra quebrável (Rock Smash)',
          pos: [obj.x, obj.y],
          detail: 'Pedra que pode ser quebrada com Rock Smash (objeto dos dados do jogo).',
        });
      } else if (who === 'RockSlideTutor') {
        pins.push({
          id: 'rt-rock-slide-tutor',
          category: 'npc',
          name: 'Tutor de Rock Slide',
          pos: [obj.x, obj.y],
          detail: 'NPC que ensina Rock Slide, no canto sudoeste do B1F.',
        });
      } else if (who && obj.trainer_type === 'TRAINER_TYPE_NORMAL') {
        pins.push(
          trainerPin(`rt-${who.toLowerCase()}`, [obj.x, obj.y], `rock_tunnel_${who.toLowerCase()}`),
        );
      }
    }
    return pins;
  };
  return {
    id: 'rock',
    name: 'Rock Tunnel',
    pt: 'Túnel de Pedra',
    theme: 'cave',
    intro:
      'O Túnel de Pedra por dentro, andar por andar, desenhado da grade de tiles do jogo — já com as ampliações do PUE no B1F: câmara do Capataz, pedreira do Bruno e The Cutting. Toque num pino para ver o que há ali.',
    note: 'O lago subterrâneo do 1F tem tabela própria, mas a grade de tiles não separa a água do chão — entra só como tabela, sem pino inventado. Flash ajuda na exploração do túnel escuro.',
    defaultFloor: '1f',
    defaultPin: 'sub-1f_south_hall',
    floors: [
      floor(floors, '1f', '1F', makePins('1f')),
      floor(floors, 'b1f', 'B1F', makePins('b1f')),
    ],
    tables: {
      rock_tunnel: table('rock_tunnel', 'Rock Tunnel 1F'),
      rock_tunnel_b1f: table('rock_tunnel_b1f', 'Rock Tunnel B1F'),
      rock_tunnel_water: table('rock_tunnel_water', 'Lago subterrâneo (1F)'),
    },
  };
}

const dataset = {
  version: 'PUE 1.0.9',
  source:
    'Arquivos do jogo (somente leitura): data/maps/*_floors.json, *_events.json e *_zones.json, data/encounters/*.json e data/trainers.json. Gerado por scripts/build-cave-inner-maps.mjs.',
  zones: { power: powerPlant(), moon: mtMoon(), rock: rockTunnel() },
};
writeFileSync(
  new URL('../src/data/cave-inner-maps.json', import.meta.url),
  `${JSON.stringify(dataset, null, 1)}\n`,
);
for (const zone of Object.values(dataset.zones)) {
  const counts = {};
  for (const f of zone.floors)
    for (const pin of f.pins) counts[pin.category] = (counts[pin.category] ?? 0) + 1;
  console.log(
    zone.id,
    zone.floors.map((f) => `${f.label} ${f.cols}x${f.rows.length}`).join(', '),
    counts,
  );
}
