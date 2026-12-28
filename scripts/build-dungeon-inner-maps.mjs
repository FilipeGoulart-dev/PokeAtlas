// Gera os datasets dos mapas internos das masmorras restantes (lote 3) a
// partir dos arquivos do Pokémon Ultimate Evolved 1.0.9, somente leitura.
//
// Uso:
//   PUE_DATA_DIR=/caminho/para/JogoExtraido/data \
//     node scripts/build-dungeon-inner-maps.mjs a   (Rocket, Torre, Diglett)
//   PUE_DATA_DIR=... node scripts/build-dungeon-inner-maps.mjs b
//     (Victory Road, Cerulean Cave, Seafoam) — lote B, PR empilhada.
//
// Fontes (nada de posição inventada):
// - Rocket Hideout: data/maps/rocket_hideout_floors.json (grade, warps,
//   objetos, itens escondidos e os spin tiles com direção + tiles de
//   parada dos B2F/B3F);
// - Pokémon Tower: data/maps/pokemon_tower_floors.json (grade final
//   rows_built — no 6F/7F o PUE abriu a arena removendo os túmulos —,
//   túmulos, warps, objetos, itens escondidos, gatilhos) e
//   pokemon_tower_events.json (zona purificada do 5F, Marowak fantasma);
// - Diglett's Cave: digletts_cave_floors/events/zones.json (entradas
//   norte/sul e o B1F 85×80 com as subzonas do PUE, incl. as salas de
//   chefe Paras/Roost/Barrow e os bolsões de cogumelos);
// - data/encounters/*.json (tabelas por andar/área) e data/trainers.json
//   (nome, classe e equipe dos treinadores).
// Ressalva: parte da base (grade/eventos) vem do FRLG e é a base que o
// próprio PUE usa; cada pino foi conferido contra esses arquivos do
// PUE 1.0.9 (objeto/warp sobre tile andável ou de borda). O que não tem
// posição confirmada nesses arquivos entra só como nota/tabela, sem pino
// inventado. O centro de uma subzona que cai em pedra é ajustado para o
// tile andável mais próximo dentro do retângulo da própria subzona.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dataDir = process.env.PUE_DATA_DIR;
if (!dataDir) {
  console.error('Defina PUE_DATA_DIR para a pasta data/ do jogo extraído.');
  process.exit(1);
}
const group = process.argv[2] ?? 'a';
const read = (rel) => JSON.parse(readFileSync(join(dataDir, rel), 'utf8'));
const trainers = read('trainers.json');

const CLASS_PT = {
  team_rocket: 'Equipe Rocket',
  channeler: 'Médium',
  cooltrainer: 'Cooltrainer',
  juggler: 'Malabarista',
  black_belt: 'Faixa Preta',
  tamer: 'Domador',
  poke_maniac: 'Pokémaníaco',
  pokemaniac: 'Pokémaníaco',
  rival: 'Rival',
  gym_leader: 'Líder de Ginásio',
  hiker: 'Montanhista',
};
const partyText = (trainer) =>
  `Equipe: ${trainer.party.map(([species, level]) => `${species} nv. ${level}`).join(', ')}.`;
function trainerPin(id, pos, trainerId, extra = {}) {
  const trainer = trainers[trainerId];
  if (!trainer) throw new Error(`treinador ${trainerId} não está em trainers.json`);
  const cls = CLASS_PT[trainer.class] ?? trainer.class;
  return {
    id,
    category: 'trainer',
    name: trainer.class === 'team_rocket' ? `${cls} — Grunt` : `${cls} ${trainer.name}`,
    pos,
    detail: partyText(trainer),
    ...extra,
  };
}

// Item do script de evento / ITEM_* -> nome exibido (conferido no catálogo
// de itens da wiki, src/data/pba-game-catalogues.json).
const ITEM_NAMES = {
  EscapeRope: 'Escape Rope',
  HyperPotion: 'Hyper Potion',
  SuperPotion: 'Super Potion',
  XSpeed: 'X Speed',
  MoonStone: 'Moon Stone',
  TM12: 'TM12 Taunt',
  RareCandy: 'Rare Candy',
  TM21: 'TM21 Body Slam',
  BlackGlasses: 'BlackGlasses',
  TM49: 'TM49 Swords Dance',
  MaxEther: 'Max Ether',
  Calcium: 'Calcium',
  Awakening: 'Awakening',
  Elixir: 'Elixir',
  GreatBall: 'Great Ball',
  Nugget: 'Nugget',
  CleanseTag: 'Cleanse Tag',
  XAccuracy: 'X Accuracy',
  TM02: 'TM02 Dragon Claw',
  GuardSpec: 'Guard Spec.',
  FullHeal: 'Full Heal',
  TM07: 'TM07 Hail',
  TM37: 'TM37 Sandstorm',
  MaxRevive: 'Max Revive',
  TM50: 'TM50 Overheat',
  FullRestore: 'Full Restore',
  MaxElixir: 'Max Elixir',
  PPUp: 'PP Up',
  UltraBall: 'Ultra Ball',
  IceHeal: 'Ice Heal',
  WaterStone: 'Water Stone',
  Revive: 'Revive',
  BigPearl: 'Big Pearl',
  PP_UP: 'PP Up',
  NUGGET: 'Nugget',
  NEST_BALL: 'Nest Ball',
  NET_BALL: 'Net Ball',
  BIG_MUSHROOM: 'Big Mushroom',
  SOOTHE_BELL: 'Soothe Bell',
  ULTRA_BALL: 'Ultra Ball',
  FULL_RESTORE: 'Full Restore',
  WATER_STONE: 'Water Stone',
};
const itemName = (key) => {
  const name = ITEM_NAMES[key];
  if (!name) throw new Error(`item sem nome mapeado: ${key}`);
  return name;
};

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
    })),
  };
};
// Tabela vazia honesta: andar sem selvagens / tabela vazia nos dados.
const emptyTable = (area, areaPt, floor, note) => ({ area, areaPt, floor, note, entries: [] });

// Warps vizinhos para o mesmo destino viram um pino só (porta/elevador de
// vários tiles), na posição do primeiro tile e com os tiles no detalhe.
function warpPins(warps, destNames, prefix) {
  const groups = [];
  for (const warp of warps) {
    const [x, y, dest] = Array.isArray(warp) ? warp : [warp.x, warp.y, warp.dest_map];
    const group = groups.find(
      (g) =>
        g.dest === dest && g.tiles.some(([gx, gy]) => Math.abs(gx - x) + Math.abs(gy - y) <= 1),
    );
    if (group) group.tiles.push([x, y]);
    else groups.push({ dest, tiles: [[x, y]] });
  }
  return groups.map((g, i) => {
    const name = destNames[g.dest] ?? g.dest;
    const outside = /ROUTE|TOWN|CITY|GAME_CORNER/.test(g.dest);
    return {
      id: `${prefix}-warp-${i}`,
      category: 'entrance',
      name: `Passagem para ${name}`,
      pos: g.tiles[0],
      detail:
        (outside
          ? 'Saída da masmorra (tile de warp dos dados do jogo).'
          : 'Escada/passagem entre andares (tile de warp dos dados do jogo).') +
        (g.tiles.length > 1
          ? ` Ocupa ${g.tiles.length} tiles: ${g.tiles.map(([x, y]) => `(${x}, ${y})`).join(', ')}.`
          : ''),
    };
  });
}

// Chave do script de evento / ITEM_* -> id do item no catálogo (snake_case),
// que é a chave da arte em src/data/pueItemArt*.js.
const itemIdOf = (key) =>
  key.includes('_')
    ? key.toLowerCase()
    : key
        .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
        .replace(/([A-Z]+)([A-Z][a-z])/g, '$1_$2')
        .toLowerCase();

const itemPin = (prefix, key, pos, hidden = false) => ({
  id: `${prefix}-item-${key.toLowerCase()}-${pos[0]}-${pos[1]}`,
  category: 'item',
  item: itemIdOf(key),
  hidden,
  name: itemName(key),
  pos,
  detail: hidden ? 'Item escondido.' : 'Item visível no chão.',
});

// Subzonas nomeadas nos dados: centro do retângulo (mundo, tile de 0,9,
// origem no centro do andar) convertido para tile; se o centro cai em
// pedra, usa o tile andável mais próximo dentro do retângulo.
const POI_PT = {
  stalagmite: 'estalagmite',
  mushroom: 'cogumelos',
  crystal: 'cristais',
  pool: 'poça',
  fossil: 'fósseis',
};
function sublocalPins(zonesFile, floors, labels, extras = {}) {
  const zones = read(`maps/${zonesFile}_zones.json`);
  const byFloor = {};
  for (const [floorId, list] of Object.entries(zones)) {
    const floor = floors[floorId];
    if (!floor) continue; // sala própria sem grade (Den/Nest): sem pino aqui
    const rows = floor.rows;
    const cols = floor.cols;
    byFloor[floorId] = [];
    for (const zone of list) {
      const [x0, z0, x1, z1] = zone.rect;
      const tx0 = x0 / 0.9 + cols / 2;
      const tx1 = x1 / 0.9 + cols / 2;
      const ty0 = z0 / 0.9 + rows.length / 2;
      const ty1 = z1 / 0.9 + rows.length / 2;
      const cx = (tx0 + tx1) / 2;
      const cy = (ty0 + ty1) / 2;
      let best = null;
      for (
        let y = Math.max(0, Math.floor(ty0));
        y <= Math.min(rows.length - 1, Math.ceil(ty1));
        y += 1
      ) {
        for (
          let x = Math.max(0, Math.floor(tx0));
          x <= Math.min(cols - 1, Math.ceil(tx1));
          x += 1
        ) {
          if (rows[y][x] !== '.') continue;
          const dist = (x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2;
          if (!best || dist < best.dist) best = { pos: [x, y], dist };
        }
      }
      if (!best) continue; // retângulo sem tile andável: posição não confirmada
      const extra = extras[zone.id] ?? {};
      const bits = [`Subzona dos dados do jogo (${zone.id}).`];
      if (zone.poi) bits.push(`Ponto de referência: ${POI_PT[zone.poi] ?? zone.poi}.`);
      if (extra.detail) bits.push(extra.detail);
      byFloor[floorId].push({
        id: `sub-${zone.id}`,
        category: 'sublocal',
        name: labels[zone.id] ?? zone.id,
        pos: best.pos,
        ...(extra.label ? { label: true } : {}),
        detail: bits.join(' '),
      });
    }
  }
  return byFloor;
}

const floorOf = (floors, id, label, pins, extra = {}) => ({
  id,
  label,
  cols: floors[id].cols,
  rows: floors[id].rows,
  ...extra,
  pins,
});

// ---------- Rocket Hideout (sob o Game Corner de Celadon) ----------
function rocketHideout() {
  const floors = read('maps/rocket_hideout_floors.json');
  const destNames = {
    MAP_CELADON_CITY_GAME_CORNER: 'Game Corner (Celadon)',
    MAP_ROCKET_HIDEOUT_B1F: 'Rocket Hideout B1F',
    MAP_ROCKET_HIDEOUT_B2F: 'Rocket Hideout B2F',
    MAP_ROCKET_HIDEOUT_B3F: 'Rocket Hideout B3F',
    MAP_ROCKET_HIDEOUT_B4F: 'Rocket Hideout B4F',
    MAP_ROCKET_HIDEOUT_ELEVATOR: 'Elevador',
    MAP_DYNAMIC: 'Elevador (destino escolhido)',
  };
  const makePins = (floorId) => {
    const data = floors[floorId];
    const pins = [...warpPins(data.warps, destNames, `rh-${floorId}`)];
    for (const [x, y, gfx, script] of data.objects) {
      const who = script.match(/EventScript_([A-Za-z0-9]+)$/)?.[1];
      if (gfx === 'OBJ_EVENT_GFX_ITEM_BALL' && who?.startsWith('Item')) {
        pins.push(itemPin(`rh-${floorId}`, who.slice(4), [x, y]));
      } else if (who === 'Giovanni') {
        pins.push({
          id: 'giovanni',
          category: 'trainer',
          name: 'Giovanni',
          pos: [x, y],
          label: true,
          detail:
            'O chefe da Equipe Rocket, no escritório do B4F. Vença-o para ele deixar o Silph Scope no chão ao lado. A equipe dele neste encontro não está em trainers.json dos dados — sem inventar.',
        });
      } else if (who === 'SilphScope') {
        pins.push({
          id: 'silph-scope',
          category: 'item',
          item: 'silph_scope',
          hidden: false,
          name: 'Silph Scope',
          pos: [x, y],
          label: true,
          detail:
            'Item-chave deixado pelo Giovanni após a batalha: revela os fantasmas da Torre Pokémon (o Marowak do 6F).',
        });
      } else if (who === 'LiftKey') {
        pins.push({
          id: 'lift-key',
          category: 'item',
          item: 'lift_key',
          hidden: false,
          name: 'Lift Key',
          pos: [x, y],
          label: true,
          detail: 'Chave do elevador do esconderijo, guardada pelo Grunt do canto noroeste do B4F.',
        });
      } else if (who?.startsWith('Grunt')) {
        const suffix = who.slice(5);
        const trainerId =
          floorId === 'b2f'
            ? 'rh_b2f_grunt'
            : floorId === 'b1f'
              ? `rh_b1_grunt${suffix}`
              : `rh_${floorId}_grunt${suffix}`;
        pins.push(trainerPin(`rh-${floorId}-${who.toLowerCase()}`, [x, y], trainerId));
      } else {
        throw new Error(`objeto não mapeado no Rocket Hideout: ${script}`);
      }
    }
    for (const [x, y, item] of data.hidden) {
      pins.push(itemPin(`rh-${floorId}`, item.replace(/^ITEM_/, ''), [x, y], true));
    }
    return pins;
  };
  // Spin tiles e tiles de parada viram camada desenhada (setas), não pinos.
  const overlayOf = (floorId) => {
    const data = floors[floorId];
    if (!data.spin.length && !data.stop.length) return {};
    const grid = data.rows.map((row) => row.split('').map(() => ' '));
    for (const [x, y] of data.stop) grid[y][x] = 'x';
    for (const [x, y, dir] of data.spin) grid[y][x] = dir;
    return { overlay: grid.map((row) => row.join('')) };
  };
  return {
    id: 'rocket',
    name: 'Rocket Hideout',
    pt: 'Esconderijo Rocket',
    theme: 'rocket',
    intro:
      'O esconderijo da Equipe Rocket sob o Game Corner de Celadon, andar por andar, desenhado da grade de tiles do jogo: os painéis giratórios (spin tiles) do B2F e do B3F com a direção de cada seta, o elevador, a Lift Key e o Giovanni com o Silph Scope no B4F. Toque num pino para ver o que há ali.',
    note: 'As setas desenhadas no B2F/B3F são os spin tiles dos dados do jogo (a direção é para onde o painel empurra); os círculos são os tiles de parada. A camada “Painéis giratórios” liga e desliga esse desenho. Não há Pokémon selvagens no esconderijo.',
    defaultFloor: 'b1f',
    defaultPin: 'rh-b1f-warp-0',
    floors: [
      floorOf(floors, 'b1f', 'B1F', makePins('b1f')),
      floorOf(floors, 'b2f', 'B2F', makePins('b2f'), overlayOf('b2f')),
      floorOf(floors, 'b3f', 'B3F', makePins('b3f'), overlayOf('b3f')),
      floorOf(floors, 'b4f', 'B4F', makePins('b4f')),
      floorOf(floors, 'lift', 'Elevador', makePins('lift')),
    ],
    tables: {},
  };
}

// ---------- Pokémon Tower (Lavender) ----------
function pokemonTower() {
  const raw = read('maps/pokemon_tower_floors.json');
  const events = read('maps/pokemon_tower_events.json');
  const floors = {};
  for (const id of ['1f', '2f', '3f', '4f', '5f', '6f', '7f']) {
    floors[id] = { cols: raw.cols, rows: raw[id].rows_built ?? raw[id].rows };
  }
  const destNames = {
    MAP_LAVENDER_TOWN: 'Lavender Town',
    MAP_POKEMON_TOWER_1F: 'Pokémon Tower 1F',
    MAP_POKEMON_TOWER_2F: 'Pokémon Tower 2F',
    MAP_POKEMON_TOWER_3F: 'Pokémon Tower 3F',
    MAP_POKEMON_TOWER_4F: 'Pokémon Tower 4F',
    MAP_POKEMON_TOWER_5F: 'Pokémon Tower 5F',
    MAP_POKEMON_TOWER_6F: 'Pokémon Tower 6F',
    MAP_POKEMON_TOWER_7F: 'Pokémon Tower 7F',
  };
  const NPC_PT = {
    WorkerF: ['Funcionária (NPC)', 'NPC do saguão do 1F, perto do balcão.'],
    Channeler: ['Médium (NPC)', 'Médium do saguão, sem batalha neste andar.'],
    Woman1: ['Visitante (NPC)', 'Visitante de luto no 1F (sem nome próprio nos dados do jogo).'],
    Woman2: ['Visitante (NPC)', 'Visitante de luto no 1F (sem nome próprio nos dados do jogo).'],
    BaldingMan: ['Homem careca (NPC)', 'NPC do 1F (sem nome próprio nos dados do jogo).'],
  };
  const makePins = (floorId) => {
    const data = raw[floorId];
    const pins = [...warpPins(data.warps, destNames, `pt-${floorId}`)];
    for (const obj of data.objects) {
      const who = obj.script.match(/EventScript_([A-Za-z0-9]+)$/)?.[1];
      if (obj.graphics_id === 'OBJ_EVENT_GFX_ITEM_BALL' && who?.startsWith('Item')) {
        pins.push(itemPin(`pt-${floorId}`, who.slice(4), [obj.x, obj.y]));
      } else if (obj.graphics_id === 'OBJ_EVENT_GFX_BLUE') {
        pins.push(
          trainerPin('rival-blue', [obj.x, obj.y], 'rival_blue_tower', {
            label: true,
            detail: `O rival Blue espera no 2F para batalhar. ${partyText(trainers.rival_blue_tower)}`,
          }),
        );
      } else if (who === 'MrFuji') {
        pins.push({
          id: 'mr-fuji',
          category: 'npc',
          name: 'Sr. Fuji',
          pos: [obj.x, obj.y],
          label: true,
          detail:
            'O Sr. Fuji, no topo da torre (7F), guardado pelos Grunts da Equipe Rocket. Ao falar com ele, vocês voltam para a Casa dos Voluntários de Lavender.',
        });
      } else if (who?.startsWith('Grunt')) {
        pins.push(
          trainerPin(
            `pt-7f-${who.toLowerCase()}`,
            [obj.x, obj.y],
            `rocket_grunt_tower_${who.slice(5)}`,
          ),
        );
      } else if (obj.trainer_type === 'TRAINER_TYPE_NORMAL' && who) {
        // Médiums do 6F (Angelica/Jennifer/Emilia) não têm entrada própria
        // em trainers.json: a equipe vem dos eventos pret da torre.
        if (trainers[`channeler_${who.toLowerCase()}`]) {
          pins.push(
            trainerPin(
              `pt-${floorId}-${who.toLowerCase()}`,
              [obj.x, obj.y],
              `channeler_${who.toLowerCase()}`,
            ),
          );
        } else {
          const pret = Object.values(events.floors[floorId].trainers).find((t) =>
            t.script.endsWith(`_${who}`),
          );
          if (!pret) throw new Error(`treinadora da torre sem equipe: ${who}`);
          pins.push({
            id: `pt-${floorId}-${who.toLowerCase()}`,
            category: 'trainer',
            name: `Médium ${who}`,
            pos: [obj.x, obj.y],
            detail: `Equipe: ${pret.party.map((p) => `${p.species} nv. ${p.level}`).join(', ')}.`,
          });
        }
      } else if (who && NPC_PT[who]) {
        const [name, detail] = NPC_PT[who];
        pins.push({
          id: `pt-${floorId}-${who.toLowerCase()}`,
          category: 'npc',
          name,
          pos: [obj.x, obj.y],
          detail,
        });
      } else {
        throw new Error(`objeto não mapeado na Torre: ${obj.script}`);
      }
    }
    for (const bg of data.bg ?? []) {
      if (bg.type === 'hidden_item') {
        pins.push(itemPin(`pt-${floorId}`, bg.item.replace(/^ITEM_/, ''), [bg.x, bg.y], true));
      }
    }
    if (floorId === '5f') {
      const [x, y] = events.purified_zone.enter_tiles[4];
      pins.push({
        id: 'purified-zone',
        category: 'sublocal',
        name: 'Zona purificada',
        pos: [x, y],
        label: true,
        detail:
          'O círculo purificado do 5F (tiles de gatilho nos dados do jogo): entrar cura todo o time. A Médium no meio explica o ritual.',
      });
    }
    if (floorId === '6f') {
      const [x, y] = events.marowak_ghost.triggers[0];
      pins.push({
        id: 'marowak-ghost',
        category: 'npc',
        name: 'Marowak fantasma',
        pos: [x, y],
        label: true,
        detail: `O fantasma que bloqueia a escada para o 7F: Marowak de nv. ${events.marowak_ghost.wild_level}. Sem o Silph Scope (Esconderijo Rocket) ele não pode ser identificado nem atingido normalmente.`,
      });
    }
    return pins;
  };
  // Túmulos que continuam de pé na grade final viram desenho (lápides).
  const overlayOf = (floorId) => {
    const rows = floors[floorId].rows;
    const removed = new Set((raw[floorId].tombs_removed ?? []).map(([x, y]) => `${x},${y}`));
    const tombs = raw[floorId].tombs.filter(
      ([x, y]) => rows[y][x] === '#' && !removed.has(`${x},${y}`),
    );
    if (!tombs.length) return {};
    const grid = rows.map((row) => row.split('').map(() => ' '));
    for (const [x, y] of tombs) grid[y][x] = 'T';
    return { overlay: grid.map((row) => row.join('')) };
  };
  const noWild = (floorId, label) =>
    emptyTable(
      `Pokémon Tower ${label}`,
      `Torre Pokémon ${label}`,
      floorId,
      'Sem Pokémon selvagens neste andar nos dados do jogo.',
    );
  return {
    id: 'tower',
    name: 'Pokémon Tower',
    pt: 'Torre Pokémon',
    theme: 'tower',
    intro:
      'A Torre Pokémon de Lavender, andar por andar, desenhada da grade de tiles do jogo: as lápides, as Médiums, o rival Blue no 2F, a zona purificada que cura o time no 5F, o Marowak fantasma no 6F e o Sr. Fuji no topo. Toque num pino para ver o que há ali.',
    note: 'No 6F e no 7F o desenho usa a grade final do PUE (arena aberta, sem as lápides removidas). O 1F e o 2F não têm Pokémon selvagens; a tabela do 6F vem vazia nos dados — o encontro do andar é o Marowak fantasma.',
    defaultFloor: '1f',
    defaultPin: 'pt-1f-warp-0',
    floors: ['1f', '2f', '3f', '4f', '5f', '6f', '7f'].map((id) =>
      floorOf(floors, id, id.toUpperCase(), makePins(id), overlayOf(id)),
    ),
    tables: {
      pokemon_tower_1f: noWild('1f', '1F'),
      pokemon_tower_2f: noWild('2f', '2F'),
      pokemon_tower_3f: table('pokemon_tower_3f', 'Torre Pokémon 3F', '3f'),
      pokemon_tower_4f: table('pokemon_tower_4f', 'Torre Pokémon 4F', '4f'),
      pokemon_tower_5f: table('pokemon_tower_5f', 'Torre Pokémon 5F', '5f'),
      pokemon_tower_6f: emptyTable(
        'Pokémon Tower 6F',
        'Torre Pokémon 6F',
        '6f',
        'A tabela de selvagens do 6F vem vazia nos dados do jogo 1.0.9; o encontro marcante do andar é o Marowak fantasma de nv. 30.',
      ),
      pokemon_tower_7f: table('pokemon_tower_7f', 'Torre Pokémon 7F', '7f'),
    },
  };
}

// ---------- Diglett's Cave ----------
function diglettsCave() {
  const floors = read('maps/digletts_cave_floors.json');
  const events = read('maps/digletts_cave_events.json');
  const labels = {
    b1f_north: 'Trecho norte',
    b1f_west: 'Trecho oeste',
    b1f_bend: 'Curva do túnel',
    b1f_middle: 'Meio do túnel',
    b1f_east: 'Trecho leste',
    b1f_south: 'Trecho sul',
    b1f_paras: 'Jardim dos Paras',
    b1f_roost: 'Poleiro (Roost)',
    b1f_barrow: 'Toca funda (Barrow)',
    b1f_spore: 'Bolsão de esporos',
    b1f_blind: 'Bolsão cego',
    b1f_gallery: 'Galeria de cogumelos',
  };
  const extras = {
    b1f_paras: {
      label: true,
      detail: 'Sala lateral de chefe do PUE: o jardim de cogumelos dos Paras.',
    },
    b1f_roost: { label: true, detail: 'Sala lateral de chefe do PUE: poleiro no oeste do túnel.' },
    b1f_barrow: {
      label: true,
      detail: 'Sala lateral de chefe do PUE: toca funda no sudeste do túnel.',
    },
    b1f_spore: { detail: 'Bolsão lateral de cogumelos do PUE.' },
    b1f_blind: { detail: 'Bolsão lateral sem saída do PUE.' },
    b1f_gallery: { detail: 'Bolsão lateral de cogumelos do PUE.' },
  };
  const sublocals = sublocalPins('digletts_cave', floors, labels, extras);
  const destNames = {
    MAP_ROUTE2: 'Rota 2',
    MAP_ROUTE11: 'Rota 11',
    MAP_DIGLETTS_CAVE_B1F: "Diglett's Cave B1F",
    MAP_DIGLETTS_CAVE_NORTH_ENTRANCE: 'Entrada norte (Rota 2)',
    MAP_DIGLETTS_CAVE_SOUTH_ENTRANCE: 'Entrada sul (Rota 11)',
  };
  const makePins = (floorId) => {
    const pins = [
      ...(sublocals[floorId] ?? []),
      ...warpPins(events[floorId].warps, destNames, `dc-${floorId}`),
    ];
    for (const obj of events[floorId].objects) {
      if (obj.graphics_id === 'OBJ_EVENT_GFX_HIKER') {
        pins.push({
          id: 'dc-hiker',
          category: 'npc',
          name: 'Montanhista (NPC)',
          pos: [obj.x, obj.y],
          detail: 'NPC da entrada norte, do lado da Rota 2.',
        });
      } else if (obj.graphics_id === 'OBJ_EVENT_GFX_OLD_MAN_1') {
        pins.push({
          id: 'dc-old-man',
          category: 'npc',
          name: 'Senhor (NPC)',
          pos: [obj.x, obj.y],
          detail: 'NPC da entrada sul, do lado da Rota 11.',
        });
      } else {
        throw new Error(`objeto não mapeado na Diglett's Cave: ${obj.script}`);
      }
    }
    return pins;
  };
  return {
    id: 'diglett',
    name: "Diglett's Cave",
    pt: 'Caverna de Diglett',
    theme: 'cave',
    intro:
      'A Caverna de Diglett inteira: as entradas da Rota 2 (norte) e da Rota 11 (sul) e o túnel do B1F desenhado da grade de tiles do jogo, já com as salas laterais do PUE — jardim dos Paras, poleiro, toca funda e os bolsões de cogumelos. Toque num pino para ver o que há ali.',
    note: 'Os sublocais são as subzonas nomeadas nos dados do jogo; o pino fica no tile andável mais próximo do centro de cada subzona. Diglett e Dugtrio dominam os encontros do túnel.',
    defaultFloor: 'b1f',
    defaultPin: 'sub-b1f_paras',
    floors: [
      floorOf(floors, 'north', 'Entrada N', makePins('north')),
      floorOf(floors, 'b1f', 'B1F', makePins('b1f')),
      floorOf(floors, 'south', 'Entrada S', makePins('south')),
    ],
    tables: {
      digletts_cave: table('digletts_cave', 'Caverna de Diglett (B1F)', 'b1f'),
    },
  };
}

// Overlay de água/correntes/cachoeiras/plataformas a partir do behav e
// dos levels da grade pret (tiles reais, sem inventar).
function pretOverlay(floorData) {
  const grid = floorData.rows.map((row) => row.split('').map(() => ' '));
  let any = false;
  floorData.behav?.forEach((row, y) => {
    row.forEach((behav, x) => {
      const char =
        behav === 'MB_OCEAN_WATER' || behav === 'MB_SHALLOW_WATER' || behav === 'MB_FAST_WATER'
          ? '~'
          : behav === 'MB_NORTHWARD_CURRENT'
            ? '^'
            : behav === 'MB_SOUTHWARD_CURRENT'
              ? 'v'
              : behav === 'MB_EASTWARD_CURRENT'
                ? '>'
                : behav === 'MB_WESTWARD_CURRENT'
                  ? '<'
                  : behav === 'MB_WATERFALL'
                    ? 'W'
                    : null;
      if (char) {
        grid[y][x] = char;
        any = true;
      }
    });
  });
  floorData.levels?.forEach((row, y) => {
    [...row].forEach((level, x) => {
      if (level === '4' && floorData.rows[y][x] === '.' && grid[y][x] === ' ') {
        grid[y][x] = 'P';
        any = true;
      }
    });
  });
  return any ? { overlay: grid.map((row) => row.join('')) } : {};
}

// Objetos genéricos dos eventos pret: itens, pedras empurráveis/quebráveis
// e treinadores mapeados explicitamente por andar.
function pretObjectPins(events, floorId, prefix, trainerIds, specials = {}) {
  const pins = [];
  for (const obj of events[floorId].objects) {
    const who = obj.script.match(/EventScript_([A-Za-z0-9]+)$/)?.[1];
    if (specials[who]) {
      pins.push(specials[who](obj));
    } else if (obj.graphics_id === 'OBJ_EVENT_GFX_ITEM_BALL' && who?.startsWith('Item')) {
      pins.push(itemPin(`${prefix}-${floorId}`, who.slice(4), [obj.x, obj.y]));
    } else if (obj.graphics_id === 'OBJ_EVENT_GFX_PUSHABLE_BOULDER') {
      pins.push({
        id: `${prefix}-${floorId}-boulder-${obj.x}-${obj.y}`,
        category: 'boulder',
        name: 'Pedra empurrável (Strength)',
        pos: [obj.x, obj.y],
        detail: 'Pedra que pode ser empurrada com Strength (objeto dos dados do jogo).',
      });
    } else if (obj.graphics_id === 'OBJ_EVENT_GFX_ROCK_SMASH_ROCK') {
      pins.push({
        id: `${prefix}-${floorId}-rock-${obj.x}-${obj.y}`,
        category: 'rock',
        name: 'Pedra quebrável (Rock Smash)',
        pos: [obj.x, obj.y],
        detail: 'Pedra que pode ser quebrada com Rock Smash (objeto dos dados do jogo).',
      });
    } else if (who && trainerIds[who]) {
      pins.push(
        trainerPin(`${prefix}-${floorId}-${who.toLowerCase()}`, [obj.x, obj.y], trainerIds[who]),
      );
    } else {
      throw new Error(`objeto não mapeado em ${prefix} ${floorId}: ${obj.script}`);
    }
  }
  for (const bg of events[floorId].bg ?? []) {
    if (bg.type === 'hidden_item') {
      pins.push(itemPin(`${prefix}-${floorId}`, bg.item.replace(/^ITEM_/, ''), [bg.x, bg.y], true));
    }
  }
  return pins;
}

// ---------- Victory Road ----------
function victoryRoad() {
  const floors = read('maps/victory_road_floors.json');
  const events = read('maps/victory_road_events.json');
  const destNames = {
    MAP_ROUTE23: 'Rota 23',
    MAP_VICTORY_ROAD_1F: 'Victory Road 1F',
    MAP_VICTORY_ROAD_2F: 'Victory Road 2F',
    MAP_VICTORY_ROAD_3F: 'Victory Road 3F',
  };
  const trainerIds = {
    Rolando: 'cooltrainer_rolando',
    Naomi: 'cooltrainer_naomi',
    Dawson: 'pokemaniac_dawson',
    Daisuke: 'black_belt_daisuke',
    Nelson: 'juggler_nelson',
    Vincent: 'tamer_vincent',
    Gregory: 'juggler_gregory',
    George: 'cooltrainer_george',
    Alexa: 'cooltrainer_alexa',
    Colby: 'cooltrainer_colby',
    Caroline: 'cooltrainer_caroline',
    Ray: 'cooltrainer_ray_tyra',
    Tyra: 'cooltrainer_ray_tyra',
  };
  const makePins = (floorId) => {
    const pins = [
      ...warpPins(events[floorId].warps, destNames, `vr-${floorId}`),
      ...pretObjectPins(events, floorId, 'vr', trainerIds, {
        DoubleEdgeTutor: (obj) => ({
          id: 'vr-double-edge-tutor',
          category: 'npc',
          name: 'Tutor de Double-Edge',
          pos: [obj.x, obj.y],
          detail: 'NPC que ensina Double-Edge, no leste do 2F.',
        }),
      }),
    ];
    for (const coord of events[floorId].coord ?? []) {
      if (!coord.script.includes('FloorSwitch')) continue;
      pins.push({
        id: `vr-${floorId}-switch-${coord.x}-${coord.y}`,
        category: 'switch',
        name: 'Interruptor de chão',
        pos: [coord.x, coord.y],
        detail:
          'Interruptor que a pedra empurrável precisa pressionar para abrir o caminho (gatilho dos dados do jogo).',
      });
    }
    return pins;
  };
  return {
    id: 'victory',
    name: 'Victory Road',
    pt: 'Estrada da Vitória',
    theme: 'victory',
    intro:
      'A Estrada da Vitória, andar por andar, desenhada da grade de tiles do jogo: plataformas elevadas, pedras empurráveis e os interruptores de chão que elas precisam pressionar, treinadores de fim de jornada e a saída para a Rota 23 rumo ao Planalto Índigo. Toque num pino para ver o que há ali.',
    note: 'As subzonas nomeadas da Victory Road (victory_road_zones.json) não batem com a escala/origem da grade de andares — os centros caem em pedra ou fora do desenho — então não viraram pinos, para não inventar posição. Os pinos aqui são os warps, objetos e gatilhos conferidos tile a tile.',
    defaultFloor: '1f',
    defaultPin: 'vr-1f-warp-1',
    floors: ['1f', '2f', '3f'].map((id) =>
      floorOf(floors, id, id.toUpperCase(), makePins(id), pretOverlay(floors[id])),
    ),
    tables: {
      victory_road_1f: table('victory_road_1f', 'Estrada da Vitória 1F', '1f'),
      victory_road_2f: table('victory_road_2f', 'Estrada da Vitória 2F', '2f'),
      victory_road_3f: table('victory_road_3f', 'Estrada da Vitória 3F', '3f'),
    },
  };
}

// ---------- Cerulean Cave ----------
function ceruleanCave() {
  const floors = read('maps/cerulean_cave_pret_floors.json');
  const events = read('maps/cerulean_cave_pret_events.json');
  const labels = {
    '1f_west_hall': 'Salão oeste',
    '1f_south_hall': 'Salão sul',
    '1f_centre_plat': 'Plataforma central',
    '1f_south_plat': 'Plataforma sul',
    '1f_east_hall': 'Salão leste',
    '1f_lake_north': 'Lago (margem norte)',
    '1f_lake_east': 'Lago (margem leste)',
    b1f_nw_hall: 'Salão noroeste',
    b1f_ne_hall: 'Salão nordeste',
    b1f_band: 'Faixa central',
    b1f_mid_hall: 'Salão do meio',
    b1f_se_hall: 'Salão sudeste',
    b1f_east_plat: 'Plataforma leste',
    b1f_lake: 'Lago do B1F',
  };
  const sublocals = sublocalPins('cerulean_cave', floors, labels);
  const destNames = {
    MAP_CERULEAN_CITY: 'Cerulean City',
    MAP_CERULEAN_CAVE_1F: 'Cerulean Cave 1F',
    MAP_CERULEAN_CAVE_2F: 'Cerulean Cave 2F',
    MAP_CERULEAN_CAVE_B1F: 'Cerulean Cave B1F',
  };
  const makePins = (floorId) => [
    ...(sublocals[floorId] ?? []),
    ...warpPins(events[floorId].warps, destNames, `cc-${floorId}`),
    ...pretObjectPins(
      events,
      floorId,
      'cc',
      {},
      {
        Mewtwo: (obj) => ({
          id: 'mewtwo-den',
          category: 'npc',
          name: 'Covil do Mewtwo (Den)',
          pos: [obj.x, obj.y],
          label: true,
          detail:
            'O Mewtwo fica no covil (Den), uma sala própria do PUE sem grade nos arquivos de andares. Este pino marca a área oeste do B1F onde ficava o objeto do Mewtwo na base do jogo — referência da região do covil, não a posição exata dentro da sala.',
        }),
      },
    ),
  ];
  return {
    id: 'cerulean-cave',
    name: 'Cerulean Cave',
    pt: 'Caverna de Cerulean',
    theme: 'cerulean',
    intro:
      'A Caverna de Cerulean, andar por andar, desenhada da grade de tiles do jogo: o lago subterrâneo desenhado tile a tile, plataformas, pedras quebráveis, itens e o caminho até o covil do Mewtwo no B1F. Toque num pino para ver o que há ali.',
    note: 'Os dados desta caverna são “raw” (grade/eventos da base FRLG que o PUE usa): cada pino foi conferido contra a grade, e o que não confirmou ficou fora. O covil do Mewtwo (Den) é uma sala própria sem grade nos arquivos — o pino marca a região oeste do B1F, não a posição exata. A tabela de selvagens do 2F vem vazia nos dados 1.0.9.',
    defaultFloor: '1f',
    defaultPin: 'sub-1f_west_hall',
    floors: ['1f', '2f', 'b1f'].map((id) =>
      floorOf(floors, id, id.toUpperCase(), makePins(id), pretOverlay(floors[id])),
    ),
    tables: {
      cerulean_cave_1f: table('cerulean_cave_1f', 'Caverna de Cerulean 1F', '1f'),
      cerulean_cave_1f_water: table(
        'cerulean_cave_1f_water',
        'Caverna de Cerulean 1F (água)',
        '1f',
        'Encontros nadando no lago do 1F.',
      ),
      cerulean_cave_2f: emptyTable(
        'Cerulean Cave 2F',
        'Caverna de Cerulean 2F',
        '2f',
        'A tabela de selvagens do 2F vem vazia nos dados do jogo 1.0.9 — sem inventar entradas.',
      ),
      cerulean_cave_b1f: table('cerulean_cave_b1f', 'Caverna de Cerulean B1F', 'b1f'),
      cerulean_cave_b1f_water: table(
        'cerulean_cave_b1f_water',
        'Caverna de Cerulean B1F (água)',
        'b1f',
        'Encontros nadando no lago do B1F.',
      ),
    },
  };
}

// ---------- Seafoam Islands ----------
function seafoamIslands() {
  const floors = read('maps/seafoam_pret_floors.json');
  const events = read('maps/seafoam_pret_events.json');
  const labels = {
    '1f_nw_hall': 'Salão noroeste',
    '1f_south_hall': 'Salão sul',
    '1f_east_hall': 'Salão leste',
    b1f_plat_north: 'Plataforma norte',
    b1f_plat_south: 'Plataforma sul',
    b1f_west_floor: 'Chão oeste',
    b1f_east_hall: 'Salão leste',
    b1f_se_hall: 'Salão sudeste',
    b2f_nw_hall: 'Salão noroeste',
    b2f_north_strip: 'Faixa norte',
    b2f_plat: 'Plataforma',
    b2f_south_hall: 'Salão sul',
    b2f_ne_pocket: 'Bolsão nordeste',
    b2f_east_hall: 'Salão leste',
    b2f_se_plat: 'Plataforma sudeste',
    b3f_nw_plat: 'Plataforma noroeste',
    b3f_ne_hall: 'Salão nordeste',
    b3f_east_plat: 'Plataforma leste',
    b3f_river_upper: 'Rio (trecho alto)',
    b3f_river_mid: 'Rio (trecho do meio)',
    b4f_ne_hall: 'Salão nordeste',
    b4f_mid_hall: 'Salão do meio',
    b4f_south_hall: 'Salão sul',
    b4f_lake: 'Lago do B4F',
  };
  const sublocals = sublocalPins('seafoam', floors, labels);
  const destNames = {
    MAP_ROUTE20: 'Rota 20',
    MAP_SEAFOAM_ISLANDS_1F: 'Seafoam Islands 1F',
    MAP_SEAFOAM_ISLANDS_B1F: 'Seafoam Islands B1F',
    MAP_SEAFOAM_ISLANDS_B2F: 'Seafoam Islands B2F',
    MAP_SEAFOAM_ISLANDS_B3F: 'Seafoam Islands B3F',
    MAP_SEAFOAM_ISLANDS_B4F: 'Seafoam Islands B4F',
  };
  const SIGN_PT = {
    FastCurrentSign: [
      'Placa: correnteza forte',
      'Placa dos dados do jogo no lago do B4F, avisando da correnteza forte.',
    ],
    BoulderHintSign: [
      'Placa: dica das pedras',
      'Placa dos dados do jogo no B4F, com a dica das pedras empurráveis para parar a correnteza.',
    ],
  };
  const makePins = (floorId) => {
    const pins = [
      ...(sublocals[floorId] ?? []).filter((pin) => pin.id !== 'sub-b4f_nest_exit'),
      ...warpPins(events[floorId].warps, destNames, `sf-${floorId}`),
      ...pretObjectPins(
        events,
        floorId,
        'sf',
        {},
        {
          Articuno: (obj) => ({
            id: 'articuno-nest',
            category: 'npc',
            name: 'Ninho do Articuno',
            pos: [obj.x, obj.y],
            label: true,
            detail:
              'O Articuno fica no ninho subterrâneo (Nest), uma sala própria do PUE sem grade nos arquivos de andares, ligada a esta área noroeste do B4F (a subzona b4f_nest_exit dos dados). Este pino marca a região do ninho, não a posição exata dentro da sala.',
          }),
        },
      ),
    ];
    for (const bg of events[floorId].bg ?? []) {
      if (bg.type !== 'sign') continue;
      const who = bg.script.match(/EventScript_([A-Za-z0-9]+)$/)?.[1];
      const [name, detail] = SIGN_PT[who] ?? [`Placa (${who})`, 'Placa dos dados do jogo.'];
      pins.push({
        id: `sf-${floorId}-sign-${who.toLowerCase()}`,
        category: 'sign',
        name,
        pos: [bg.x, bg.y],
        detail,
      });
    }
    return pins;
  };
  return {
    id: 'seafoam',
    name: 'Seafoam Islands',
    pt: 'Ilhas Seafoam',
    theme: 'seafoam',
    intro:
      'As Ilhas Seafoam, andar por andar, desenhadas da grade de tiles do jogo: gelo e plataformas, o rio e o lago com as correntes desenhadas tile a tile (as setas mostram para onde a água empurra), cachoeiras, pedras empurráveis para parar a correnteza e o ninho do Articuno no B4F. Toque num pino para ver o que há ali.',
    note: 'O desenho usa os andares com a correnteza ativa; depois de empurrar as pedras, os dados têm grades “paradas” (b3f_stopped/b4f_stopped) que não viraram um segundo desenho. O ninho do Articuno (Nest) é sala própria sem grade — o pino marca a região noroeste do B4F. As entradas leste/oeste e o lago esculpido têm grade própria nos dados (seafoam_floors.json), sem eventos ligados a ela; por isso o mapa segue os 5 andares com warps e itens conferidos.',
    defaultFloor: '1f',
    defaultPin: 'sub-1f_nw_hall',
    floors: ['1f', 'b1f', 'b2f', 'b3f', 'b4f'].map((id) =>
      floorOf(floors, id, id.toUpperCase(), makePins(id), pretOverlay(floors[id])),
    ),
    tables: {
      seafoam_1f: table('seafoam_1f', 'Ilhas Seafoam 1F', '1f'),
      seafoam_b1f: table('seafoam_b1f', 'Ilhas Seafoam B1F', 'b1f'),
      seafoam_b2f: table('seafoam_b2f', 'Ilhas Seafoam B2F', 'b2f'),
      seafoam_b3f: table('seafoam_b3f', 'Ilhas Seafoam B3F', 'b3f'),
      seafoam_b3f_water: table(
        'seafoam_b3f_water',
        'Ilhas Seafoam B3F (rio)',
        'b3f',
        'Encontros nadando no rio do B3F.',
      ),
      seafoam_b4f: table('seafoam_b4f', 'Ilhas Seafoam B4F', 'b4f'),
      seafoam_b4f_water: table(
        'seafoam_b4f_water',
        'Ilhas Seafoam B4F (lago)',
        'b4f',
        'Encontros nadando no lago do B4F.',
      ),
    },
  };
}

const GROUPS = {
  a: () => ({ celadon: rocketHideout(), tower: pokemonTower(), diglett: diglettsCave() }),
  b: () => ({ victory: victoryRoad(), 'cerulean-cave': ceruleanCave(), seafoam: seafoamIslands() }),
};
if (!GROUPS[group]) {
  console.error(`grupo desconhecido: ${group} (use a ou b)`);
  process.exit(1);
}
const dataset = {
  version: 'PUE 1.0.9',
  source:
    'Arquivos do jogo (somente leitura): data/maps/*_floors.json, *_events.json e *_zones.json, data/encounters/*.json e data/trainers.json. Gerado por scripts/build-dungeon-inner-maps.mjs.',
  zones: GROUPS[group](),
};
writeFileSync(
  new URL(`../src/data/dungeon-inner-maps-${group}.json`, import.meta.url),
  `${JSON.stringify(dataset, null, 1)}\n`,
);
for (const zone of Object.values(dataset.zones)) {
  const counts = {};
  for (const f of zone.floors)
    for (const pin of f.pins) counts[pin.category] = (counts[pin.category] ?? 0) + 1;
  console.log(
    zone.id,
    zone.floors.map((f) => `${f.label} ${f.cols}x${f.rows.length} ${f.pins.length}p`).join(', '),
    counts,
  );
}
