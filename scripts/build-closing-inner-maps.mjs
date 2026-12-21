// Gera src/data/closing-inner-maps.json (lote 14, fechamento do
// mapeamento interno): esquemas rotulados dos interiores que os lotes
// 1–13 deixaram sem desenho — ginásios por dentro, Loja de
// Departamentos e Mansão Celadon, Dojo de Luta, laboratório e mansão
// vazia de Cinnabar, Liga Pokémon por dentro, Pousada da Floresta e
// portões, Rest Houses e Casa Secreta do Safári, Santuário Lunar sob o
// Mt. Moon, Caminho Subterrâneo (ramo norte–sul e leste–oeste) e
// portões interiores das rotas — a partir dos arquivos do Pokémon
// Ultimate Evolved 1.0.11, somente leitura.
//
// Uso: PUE_DATA_DIR=/caminho/para/JogoExtraido/data node scripts/build-closing-inner-maps.mjs
//
// Fontes (nada de posição inventada):
// - data/interiors/*.json: só retângulos de sala (largura×altura),
//   spawns nomeados e ligações entre salas — sem grade de tiles e sem
//   posição de NPC/item/treinador dentro da sala. Cada interior entra
//   como esquema: tamanhos de sala e ligações dos dados, disposição do
//   desenho esquemática e rotulada assim, pino no centro da sala do
//   esquema (mesmo formato da Silph Co./S.S. Anne do lote 12).
// - data/shops.json: balcões da Loja de Departamentos de Celadon.
// - data/trainers.json: líderes e treinadores de ginásio (equipes).
// - data/league.json: torneio da Liga (16 participantes, Blue como
//   chefe final na primeira vez, campeão Ace depois) — não há Elite
//   Four clássica nem posição de ninguém dentro da arena nos dados.
// - data/interiors/pue_dungeon1.json: sala única do Santuário Lunar
//   (111,6×32,4) sob o Mt. Moon; o Geodude Alfa fixo nv. 28 não
//   capturável já está rotulado na calculadora de odds da wiki.
// - A mansão vazia de Cinnabar não tem sala em data/interiors/
//   cinnabar.json nem porta nos dados da ilha: entra só como registro
//   rotulado sem sala/posição, sem retângulo inventado.
// Pallet Woods segue fora do escopo, por decisão do Filipe.
import { writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const dataDir = process.env.PUE_DATA_DIR;
if (!dataDir) {
  console.error('Defina PUE_DATA_DIR para a pasta data/ do jogo extraído.');
  process.exit(1);
}
const read = (rel) => JSON.parse(readFileSync(join(dataDir, rel), 'utf8'));
const interiors = (name) => read(`interiors/${name}.json`).rooms;
const roomOf = (name, node) => {
  const room = interiors(name).find((entry) => entry.node === node);
  if (!room) throw new Error(`sala ${node} não encontrada em interiors/${name}.json`);
  return room;
};
const trainers = read('trainers.json');
const shops = read('shops.json');
const league = read('league.json');

const partyText = (id) => {
  const trainer = trainers[id];
  if (!trainer?.party?.length) return null;
  return trainer.party
    .map(([species, level]) => `${species} nv. ${level}`)
    .join(', ');
};
const sizeText = (room) =>
  `${String(Math.round(room.rect[2] * 100) / 100).replace('.', ',')}×${String(Math.round(room.rect[3] * 100) / 100).replace('.', ',')}`;

// Um andar de esquema: salas em grade (disposição esquemática), cada
// retângulo com a largura×altura real dos dados e um pino rotulado no
// centro da sala do esquema.
function schemeFloor(id, label, rooms, columns = 2) {
  const gap = 3;
  const margin = 2;
  const placed = [];
  let x = margin;
  let y = margin;
  let rowHeight = 0;
  let maxX = 0;
  rooms.forEach((room, index) => {
    const [w, h] = [room.rect[2], room.rect[3]];
    if (index % columns === 0 && index > 0) {
      x = margin;
      y += rowHeight + gap;
      rowHeight = 0;
    }
    placed.push({ room, rect: [x, y, w, h] });
    x += w + gap;
    maxX = Math.max(maxX, x - gap);
    rowHeight = Math.max(rowHeight, h);
  });
  const width = Math.ceil(maxX + margin);
  const height = Math.ceil(y + rowHeight + margin);
  return {
    id,
    label,
    pt: label,
    origin: [0, 0],
    width,
    height,
    interior: true,
    art: {
      paths: [],
      water: [],
      grass: [],
      rock: [],
      raised: [],
      bridges: [],
      sand: [],
      buildings: placed.map(({ rect }) => rect),
      walls: [],
      trees: [],
      flowers: [],
      fences: [],
      props: [],
    },
    habitat: [],
    pins: placed.map(({ room, rect }) => ({
      id: room.pinId,
      category: room.category ?? 'building',
      name: room.name,
      pt: room.pt,
      label: true,
      pos: [rect[0] + rect[2] / 2, rect[1] + rect[3] / 2],
      coordLabel: room.coordLabel ?? `esquema do interior · sala de ${sizeText(room)} nos dados`,
      detail: room.detail,
    })),
  };
}

const SCHEME_NOTE =
  'O arquivo do interior não traz grade nem posição de NPC/item dentro da sala — o pino marca a sala no esquema, não um ponto do mundo.';
const roomDetail = (pt, extra) =>
  `${pt} no esquema do interior: ${extra} ${SCHEME_NOTE}`;

function gymZone({ id, name, pt, file, node, leaderId, leaderPt, extra }) {
  const room = roomOf(file, node);
  const party = partyText(leaderId);
  return {
    id,
    name,
    pt,
    theme: 'city',
    unit: 'interior',
    intro: `${pt}, como esquema rotulado: a sala do ginásio desenhada do tamanho real dos dados do jogo, sem posição inventada de líder, treinador ou item dentro dela. Toque num pino para ver o que há ali.`,
    note: `Esquema de interior do lote 14 (fechamento): data/interiors/${file}.json só traz o retângulo da sala, spawns nomeados e ligações — sem grade de tiles. ${extra ?? ''}`.trim(),
    defaultFloor: 'ginasio',
    defaultPin: `${id}-ginasio`,
    floors: [
      schemeFloor('ginasio', 'Ginásio por dentro', [
        {
          ...room,
          pinId: `${id}-ginasio`,
          name,
          pt,
          detail: roomDetail(
            pt,
            `sala de ${sizeText(room)} nos dados. Líder: ${leaderPt}${party ? ` — equipe registrada nos dados: ${party}` : ''}.`,
          ),
        },
      ], 1),
    ],
    tables: {},
  };
}

const zones = {};

// Ginásios por dentro (um por cidade de ginásio).
zones.pewter = gymZone({
  id: 'pewter-gym', name: 'Pewter Gym', pt: 'Ginásio de Pewter (Brock)',
  file: 'pewter', node: 'PewterGym', leaderId: 'brock', leaderPt: 'Brock',
});
zones.pewter.floors.push(
  schemeFloor('museu', 'Museu de Ciências', [
    {
      ...roomOf('pewter', 'Museum1F'),
      pinId: 'pewter-museu',
      name: 'Pewter Museum 1F',
      pt: 'Museu de Ciências · 1F',
      detail: roomDetail('Museu de Ciências · 1F', `sala de ${sizeText(roomOf('pewter', 'Museum1F'))} nos dados; o arquivo só registra o térreo.`),
    },
  ], 1),
);
zones.cerulean = gymZone({
  id: 'cerulean-gym', name: 'Cerulean Gym', pt: 'Ginásio de Cerulean (Misty)',
  file: 'cerulean', node: 'CeruleanGym', leaderId: 'misty', leaderPt: 'Misty',
});
zones.vermilion = gymZone({
  id: 'vermilion-gym', name: 'Vermilion Gym', pt: 'Ginásio de Vermilion (Lt. Surge)',
  file: 'vermilion', node: 'VermilionGym', leaderId: 'surge', leaderPt: 'Lt. Surge',
  extra: 'Treinadores do ginásio registrados nos dados, sem posição dentro da sala: Dwayne, Baily e Tucker.',
});
zones.fuchsia = gymZone({
  id: 'fuchsia-gym', name: 'Fuchsia Gym', pt: 'Ginásio de Fuchsia (Koga)',
  file: 'fuchsia', node: 'FuchsiaGym', leaderId: 'koga', leaderPt: 'Koga',
});
zones.viridian = gymZone({
  id: 'viridian-gym', name: 'Viridian Gym', pt: 'Ginásio de Viridian (Giovanni)',
  file: 'viridian', node: 'ViridianGym', leaderId: 'giovanni_gym', leaderPt: 'Giovanni',
});
zones.viridian.floors.push(
  schemeFloor('ginasio-blue', 'Ginásio do Blue', [
    ['GinasioBlueSaguao', 'viridian-blue-saguao', 'Blue Gym hall', 'Ginásio do Blue · saguão'],
    ['GinasioBlueSala', 'viridian-blue-sala', 'Blue Gym room', 'Ginásio do Blue · sala'],
    ['GinasioBlueArena', 'viridian-blue-arena', 'Blue Gym arena', 'Ginásio do Blue · arena'],
  ].map(([node, pinId, name, pt]) => ({
    ...roomOf('viridian', node),
    pinId,
    name,
    pt,
    detail: roomDetail(pt, `sala de ${sizeText(roomOf('viridian', node))} nos dados, do ginásio do Blue registrado em data/interiors/viridian.json.`),
  })), 2),
);

// Celadon: Loja de Departamentos, Mansão Celadon e ginásio da Erika.
const deptCounters = {
  CeladonDept1F: 'térreo de atendimento, com entrada, escadas e elevador nos spawns registrados',
  CeladonDept2F: `balcões de itens (${shops.celadon_2f_items.length} produtos) e de TMs (${shops.celadon_2f_tms.length} TMs à venda) registrados em data/shops.json`,
  CeladonDept3F: 'andar sem balcão registrado em data/shops.json',
  CeladonDept4F: `balcão de presentes e pedras (${shops.celadon_4f_gifts.length} produtos) registrado em data/shops.json`,
  CeladonDept5F: `balcões de itens X (${shops.celadon_5f_x_items.length} produtos) e vitaminas (${shops.celadon_5f_vitamins.length} produtos) registrados em data/shops.json`,
  CeladonDeptRoof: 'terraço da loja, com ligação para o 5F nos dados',
  CeladonDeptElevator: 'elevador ligando os andares, nos spawns registrados',
};
const deptLabels = {
  CeladonDept1F: 'Loja de Departamentos · 1F',
  CeladonDept2F: 'Loja de Departamentos · 2F',
  CeladonDept3F: 'Loja de Departamentos · 3F',
  CeladonDept4F: 'Loja de Departamentos · 4F',
  CeladonDept5F: 'Loja de Departamentos · 5F',
  CeladonDeptRoof: 'Loja de Departamentos · terraço',
  CeladonDeptElevator: 'Loja de Departamentos · elevador',
};
zones.celadon = {
  id: 'celadon-interiores',
  name: 'Celadon interiors',
  pt: 'Celadon por dentro',
  theme: 'city',
  unit: 'interior',
  intro:
    'Celadon por dentro, como esquema rotulado: a Loja de Departamentos andar por andar, a Mansão Celadon e o ginásio da Erika, desenhados dos tamanhos reais de sala dos dados do jogo, sem posição inventada de NPC ou item dentro deles. Toque num pino para ver o que há ali.',
  note: 'Esquema de interiores do lote 14 (fechamento): data/interiors/celadon_dept.json, celadon_mansion.json e celadon_gym.json só trazem retângulos de sala, spawns nomeados e ligações — sem grade de tiles. Os balcões da loja vêm de data/shops.json.',
  defaultFloor: 'loja-departamentos',
  defaultPin: 'celadon-dept-1f',
  floors: [
    schemeFloor(
      'loja-departamentos',
      'Loja de Departamentos',
      interiors('celadon_dept').map((room) => ({
        ...room,
        pinId: `celadon-dept-${room.node.replace('CeladonDept', '').toLowerCase()}`,
        name: room.node.replace('CeladonDept', 'Celadon Dept. Store '),
        pt: deptLabels[room.node],
        detail: roomDetail(deptLabels[room.node], `sala de ${sizeText(room)} nos dados — ${deptCounters[room.node]}.`),
      })),
      3,
    ),
    schemeFloor(
      'mansao-celadon',
      'Mansão Celadon',
      interiors('celadon_mansion').map((room, index) => ({
        ...room,
        pinId: `celadon-mansao-${index + 1}f`,
        name: `Celadon Mansion ${index + 1}F`,
        pt: `Mansão Celadon · ${index + 1}F`,
        detail: roomDetail(
          `Mansão Celadon · ${index + 1}F`,
          `sala de ${sizeText(room)} nos dados, com ligação para ${room.next.map((n) => n.replace('CeladonMansion', '')).join(' e ')}.`,
        ),
      })),
      3,
    ),
    schemeFloor('ginasio-erika', 'Ginásio da Erika', [
      {
        ...roomOf('celadon_gym', 'CeladonGym'),
        pinId: 'celadon-ginasio',
        name: 'Celadon Gym',
        pt: 'Ginásio de Celadon (Erika)',
        detail: roomDetail(
          'Ginásio de Celadon (Erika)',
          `sala de ${sizeText(roomOf('celadon_gym', 'CeladonGym'))} nos dados. Líder: Erika${partyText('erika') ? ` — equipe registrada nos dados: ${partyText('erika')}` : ''}.`,
        ),
      },
    ], 1),
  ],
  tables: {},
};

// Saffron: ginásio da Sabrina e Dojo de Luta (Silph Co. já tem esquema).
zones.saffron = {
  id: 'saffron-interiores',
  name: 'Saffron interiors',
  pt: 'Saffron por dentro',
  theme: 'city',
  unit: 'interior',
  intro:
    'Saffron por dentro, como esquema rotulado: o ginásio da Sabrina e o Dojo de Luta desenhados dos tamanhos reais de sala dos dados do jogo (a Silph Co. já tem o esquema dela no mapa da cidade), sem posição inventada de ninguém dentro deles. Toque num pino para ver o que há ali.',
  note: 'Esquema de interiores do lote 14 (fechamento): data/interiors/saffron.json só traz retângulos de sala, spawns nomeados e ligações — sem grade de tiles.',
  defaultFloor: 'ginasio-sabrina',
  defaultPin: 'saffron-ginasio',
  floors: [
    schemeFloor('ginasio-sabrina', 'Ginásio da Sabrina', [
      {
        ...roomOf('saffron', 'SaffronGym'),
        pinId: 'saffron-ginasio',
        name: 'Saffron Gym',
        pt: 'Ginásio de Saffron (Sabrina)',
        detail: roomDetail(
          'Ginásio de Saffron (Sabrina)',
          `sala de ${sizeText(roomOf('saffron', 'SaffronGym'))} nos dados. Líder: Sabrina — equipe registrada nos dados: ${partyText('sabrina')}.`,
        ),
      },
    ], 1),
    schemeFloor('dojo', 'Dojo de Luta', [
      {
        ...roomOf('saffron', 'SaffronDojo'),
        pinId: 'saffron-dojo',
        name: 'Fighting Dojo',
        pt: 'Dojo de Luta',
        detail: roomDetail('Dojo de Luta', `sala de ${sizeText(roomOf('saffron', 'SaffronDojo'))} nos dados, ao lado do ginásio da Sabrina.`),
      },
    ], 1),
  ],
  tables: {},
};

// Cinnabar: ginásio do Blaine, laboratório e mansão vazia rotulada.
zones.cinnabar = {
  id: 'cinnabar-interiores',
  name: 'Cinnabar interiors',
  pt: 'Cinnabar por dentro',
  theme: 'city',
  unit: 'interior',
  intro:
    'Cinnabar por dentro, como esquema rotulado: o ginásio do Blaine e o Laboratório Pokémon desenhados dos tamanhos reais de sala dos dados do jogo, e a mansão vazia registrada sem sala nem posição inventada. Toque num pino para ver o que há ali.',
  note: 'Esquema de interiores do lote 14 (fechamento): data/interiors/cinnabar.json só traz retângulos de sala, spawns nomeados e ligações — sem grade de tiles. A mansão vazia não tem sala nesse arquivo nem porta nos dados da ilha, então entra só rotulada, sem retângulo inventado.',
  defaultFloor: 'ginasio-blaine',
  defaultPin: 'cinnabar-ginasio',
  floors: [
    schemeFloor('ginasio-blaine', 'Ginásio do Blaine', [
      {
        ...roomOf('cinnabar', 'CinnabarGym'),
        pinId: 'cinnabar-ginasio',
        name: 'Cinnabar Gym',
        pt: 'Ginásio de Cinnabar (Blaine)',
        detail: roomDetail(
          'Ginásio de Cinnabar (Blaine)',
          `sala de ${sizeText(roomOf('cinnabar', 'CinnabarGym'))} nos dados. Líder: Blaine — equipe registrada nos dados: ${partyText('blaine')}.`,
        ),
      },
    ], 1),
    schemeFloor('laboratorio', 'Laboratório Pokémon', [
      {
        ...roomOf('cinnabar', 'CinnabarLab'),
        pinId: 'cinnabar-lab',
        name: 'Pokémon Lab',
        pt: 'Laboratório Pokémon',
        detail: roomDetail('Laboratório Pokémon', `sala de ${sizeText(roomOf('cinnabar', 'CinnabarLab'))} nos dados.`),
      },
      {
        ...roomOf('cinnabar', 'GaleriaLab'),
        pinId: 'cinnabar-galeria-lab',
        name: 'Lab gallery',
        pt: 'Laboratório · galeria',
        detail: roomDetail('Laboratório · galeria', `sala de ${sizeText(roomOf('cinnabar', 'GaleriaLab'))} nos dados.`),
      },
    ], 1),
    {
      id: 'mansao-vazia',
      label: 'Mansão vazia (sem sala nos dados)',
      pt: 'Mansão vazia (sem sala nos dados)',
      origin: [0, 0],
      width: 30,
      height: 18,
      interior: true,
      art: {
        paths: [], water: [], grass: [], rock: [], raised: [], bridges: [],
        sand: [], buildings: [], walls: [], trees: [], flowers: [], fences: [], props: [],
      },
      habitat: [],
      pins: [
        {
          id: 'cinnabar-mansao-vazia',
          category: 'building',
          name: 'Empty mansion',
          pt: 'Mansão vazia de Cinnabar',
          label: true,
          pos: [15, 9],
          coordLabel: 'sem sala nem posição nos arquivos do jogo',
          detail:
            'Mansão vazia de Cinnabar: a construção aparece no mapa da ilha, mas data/interiors/cinnabar.json não registra sala nenhuma para ela e os dados da ilha não trazem porta — por isso ela entra só neste registro rotulado, sem retângulo nem posição inventada. O pino fica no centro deste quadro vazio, que é o limite honesto dos arquivos.',
        },
      ],
    },
  ],
  tables: {},
};

// Planalto Índigo: Liga Pokémon por dentro.
const leagueRooms = [
  ['LeagueHall', 'indigo-liga-salao', 'League hall', 'Salão da Liga'],
  ['LeagueArena', 'indigo-liga-arena', 'League arena', 'Arena da Liga'],
  ['LigaPreparo', 'indigo-liga-preparo', 'League preparation room', 'Liga · sala de preparo'],
  ['LigaCampo', 'indigo-liga-campo', 'League field', 'Liga · campo'],
  ['LigaProva', 'indigo-liga-prova', 'League trial room', 'Liga · sala de prova'],
];
zones.indigo = {
  id: 'indigo-liga',
  name: 'Pokémon League interiors',
  pt: 'Liga Pokémon por dentro',
  theme: 'city',
  unit: 'interior',
  intro:
    'A Liga Pokémon por dentro, como esquema rotulado: salão, arena e salas de apoio desenhados dos tamanhos reais de sala dos dados do jogo, sem posição inventada de Elite Four, campeão ou qualquer treinador dentro da arena. Toque num pino para ver o que há ali.',
  note: `Esquema de interiores do lote 14 (fechamento): data/interiors/indigo_plateau.json só traz retângulos de sala, spawns nomeados e ligações — sem grade de tiles. Nos dados do jogo a Liga é um torneio de eliminação simples com 16 participantes (você, 14 treinadores Ace e o chefe final: Blue na primeira vez, depois o campeão Ace ${league.champion_ace.name}), com níveis ${league.levels.join('/')} por rodada — não há Elite Four clássica nem posição de ninguém dentro da arena nos arquivos.`,
  defaultFloor: 'liga',
  defaultPin: 'indigo-liga-arena',
  floors: [
    schemeFloor(
      'liga',
      'Salão e arena da Liga',
      leagueRooms.map(([node, pinId, name, pt]) => ({
        ...roomOf('indigo_plateau', node),
        pinId,
        name,
        pt,
        detail: roomDetail(
          pt,
          node === 'LeagueArena'
            ? `sala de ${sizeText(roomOf('indigo_plateau', node))} nos dados. É onde o torneio da Liga acontece: 16 participantes em eliminação simples, Blue como chefe final na primeira vez e o campeão Ace ${league.champion_ace.name} depois — sem posição de ninguém dentro da arena nos arquivos.`
            : `sala de ${sizeText(roomOf('indigo_plateau', node))} nos dados.`,
        ),
      })),
      2,
    ),
  ],
  tables: {},
};

// Floresta de Viridian: Pousada da Floresta e portões.
const forestRooms = [
  ['Pousada', 'forest-pousada', 'Forest Lodge', 'Pousada da Floresta'],
  ['ForestSouthGate', 'forest-portao-sul', 'Forest south gate', 'Portão sul da Floresta'],
  ['ForestNorthGate', 'forest-portao-norte', 'Forest north gate', 'Portão norte da Floresta'],
  ['Route2EastGate', 'forest-portao-leste', 'Route 2 east gate', 'Portão leste da Rota 2'],
  ['Route2House', 'forest-casa-rota-2', 'Route 2 house', 'Casa da Rota 2'],
];
zones.forest = {
  id: 'forest-interiores',
  name: 'Viridian Forest interiors',
  pt: 'Floresta de Viridian por dentro',
  theme: 'woods',
  unit: 'interior',
  intro:
    'A Floresta de Viridian por dentro, como esquema rotulado: a Pousada da Floresta e os portões desenhados dos tamanhos reais de sala dos dados do jogo, sem posição inventada de NPC ou item dentro deles. Toque num pino para ver o que há ali.',
  note: 'Esquema de interiores do lote 14 (fechamento): data/interiors/viridian_forest.json só traz retângulos de sala, spawns nomeados e ligações — sem grade de tiles.',
  defaultFloor: 'pousada-e-portoes',
  defaultPin: 'forest-pousada',
  floors: [
    schemeFloor(
      'pousada-e-portoes',
      'Pousada e portões',
      forestRooms.map(([node, pinId, name, pt]) => ({
        ...roomOf('viridian_forest', node),
        pinId,
        name,
        pt,
        detail: roomDetail(pt, `sala de ${sizeText(roomOf('viridian_forest', node))} nos dados.`),
      })),
      2,
    ),
  ],
  tables: {},
};

// Safári: Rest Houses e Casa Secreta; alavancas/iscas rotuladas.
const safariRooms = interiors('safari').map((room) => {
  const pt = {
    SafariRestCenter: 'Rest House do Centro',
    SafariRestEast: 'Rest House do Leste',
    SafariRestNorth: 'Rest House do Norte',
    SafariRestWest: 'Rest House do Oeste',
    SafariSecretHouse: 'Casa Secreta',
  }[room.node] ?? room.node;
  return {
    ...room,
    pinId: `safari-${room.node.replace('Safari', '').toLowerCase()}`,
    name: room.node.replace('Safari', 'Safari '),
    pt,
    detail: roomDetail(pt, `sala de ${sizeText(room)} nos dados.`),
  };
});
zones.safari = {
  id: 'safari-interiores',
  name: 'Safari Zone interiors',
  pt: 'Zona Safari por dentro',
  theme: 'savanna',
  unit: 'interior',
  intro:
    'A Zona Safari por dentro, como esquema rotulado: as 4 Rest Houses e a Casa Secreta desenhadas dos tamanhos reais de sala dos dados do jogo, sem posição inventada de NPC ou item dentro delas. Toque num pino para ver o que há ali.',
  note: 'Esquema de interiores do lote 14 (fechamento): data/interiors/safari.json só traz retângulos de sala, spawns nomeados e ligações — sem grade de tiles. As alavancas/iscas dos Canais de Pedra seguem sem posição nos dados do mapa: aparecem só no texto das placas do mapa dos setores, sem pino inventado.',
  defaultFloor: 'rest-houses',
  defaultPin: 'safari-restcenter',
  floors: [schemeFloor('rest-houses', 'Rest Houses e Casa Secreta', safariRooms, 2)],
  tables: {},
};

// Mt. Moon: Santuário Lunar.
zones.moon = {
  id: 'moon-santuario',
  name: 'Lunar Sanctuary',
  pt: 'Santuário Lunar',
  theme: 'cave',
  unit: 'interior',
  intro:
    'O Santuário Lunar, a dungeon sob o Mt. Moon, como esquema rotulado: a sala única desenhada do tamanho real dos dados do jogo, sem posição inventada de encontro, item ou treinador dentro dela. Toque no pino para ver o que há ali.',
  note: 'Esquema de interior do lote 14 (fechamento): data/interiors/pue_dungeon1.json registra uma sala única para o Santuário, sem grade de tiles nem posição de entidade. O Geodude Alfa fixo de nível 28 da última onda do Ninho é encenação com a captura desligada, como já rotulado na calculadora de odds.',
  defaultFloor: 'santuario',
  defaultPin: 'moon-santuario',
  floors: [
    schemeFloor('santuario', 'Santuário Lunar', [
      {
        ...roomOf('pue_dungeon1', 'Santuario'),
        pinId: 'moon-santuario',
        name: 'Lunar Sanctuary',
        pt: 'Santuário Lunar',
        detail: roomDetail(
          'Santuário Lunar',
          `sala única de ${sizeText(roomOf('pue_dungeon1', 'Santuario'))} nos dados, sob o Mt. Moon. Na última onda do Ninho há um Geodude Alfa fixo de nível 28, não capturável (encenação com a captura desligada).`,
        ),
      },
    ], 1),
  ],
  tables: {},
};

// Caminho Subterrâneo e portões interiores das rotas.
function routeInteriorsZone({ id, name, pt, floors, note }) {
  return {
    id, name, pt, theme: 'route', unit: 'interior',
    intro: `${pt}, como esquema rotulado: as salas desenhadas dos tamanhos reais dos dados do jogo, sem posição inventada de NPC ou item dentro delas. Toque num pino para ver o que há ali.`,
    note,
    defaultFloor: floors[0].id,
    defaultPin: floors[0].pins[0].id,
    floors,
    tables: {},
  };
}
const undergroundNote =
  'Esquema de interior do lote 14 (fechamento): data/interiors/underground_path.json só traz o retângulo do túnel e os spawns das duas pontas — sem grade de tiles nem posição de NPC/item dentro do caminho.';
const undergroundFloor = (node, pinId, name, pt, extra) =>
  schemeFloor('caminho-subterraneo', 'Caminho Subterrâneo', [
    {
      ...roomOf('underground_path', node),
      pinId, name, pt,
      detail: roomDetail(pt, `túnel de ${sizeText(roomOf('underground_path', node))} nos dados. ${extra}`),
    },
  ], 1);
const gateFloor = (file, rooms, label = 'Portão por dentro') =>
  schemeFloor(
    'portao',
    label,
    rooms.map(([node, pinId, name, pt]) => ({
      ...roomOf(file, node),
      pinId, name, pt,
      detail: roomDetail(pt, `sala de ${sizeText(roomOf(file, node))} nos dados.`),
    })),
    2,
  );

zones['route-5'] = routeInteriorsZone({
  id: 'route-5-interiores', name: 'Route 5 interiors', pt: 'Rota 5 por dentro',
  note: undergroundNote,
  floors: [
    undergroundFloor('UndergroundPath', 'route-5-subterraneo', 'Underground Path (north–south)', 'Caminho Subterrâneo (norte–sul)', 'Liga a Rota 5 à Rota 6 por baixo de Saffron City, com spawns registrados nas duas pontas.'),
    gateFloor('route_5', [
      ['Route5SaffronGate', 'route-5-portao', 'Route 5 gate', 'Portão da Rota 5'],
      ['Route5UndergroundPath', 'route-5-casa-subterraneo', 'Underground Path house', 'Casa do Caminho Subterrâneo'],
      ['Route5DayCare', 'route-5-creche', 'Pokémon Day Care', 'Creche Pokémon'],
    ], 'Portão, casa do túnel e creche'),
  ],
});
zones['route-6'] = routeInteriorsZone({
  id: 'route-6-interiores', name: 'Route 6 interiors', pt: 'Rota 6 por dentro',
  note: undergroundNote,
  floors: [
    undergroundFloor('UndergroundPath', 'route-6-subterraneo', 'Underground Path (north–south)', 'Caminho Subterrâneo (norte–sul)', 'Liga a Rota 6 à Rota 5 por baixo de Saffron City, com spawns registrados nas duas pontas.'),
    gateFloor('route_6', [
      ['Route6SaffronGate', 'route-6-portao', 'Route 6 gate', 'Portão da Rota 6'],
      ['Route6UndergroundPath', 'route-6-casa-subterraneo', 'Underground Path house', 'Casa do Caminho Subterrâneo'],
    ], 'Portão e casa do túnel'),
  ],
});
zones['route-7'] = routeInteriorsZone({
  id: 'route-7-interiores', name: 'Route 7 interiors', pt: 'Rota 7 por dentro',
  note: undergroundNote,
  floors: [
    undergroundFloor('UndergroundPathEW', 'route-7-subterraneo', 'Underground Path (east–west)', 'Caminho Subterrâneo (leste–oeste)', 'Liga a Rota 7 à Rota 8 por baixo de Saffron City, com spawns registrados nas duas pontas.'),
    gateFloor('route_7', [
      ['Route7SaffronGate', 'route-7-portao', 'Route 7 gate', 'Portão da Rota 7'],
      ['Route7UndergroundPath', 'route-7-casa-subterraneo', 'Underground Path house', 'Casa do Caminho Subterrâneo'],
    ], 'Portão e casa do túnel'),
  ],
});
zones['route-8'] = routeInteriorsZone({
  id: 'route-8-interiores', name: 'Route 8 interiors', pt: 'Rota 8 por dentro',
  note: undergroundNote,
  floors: [
    undergroundFloor('UndergroundPathEW', 'route-8-subterraneo', 'Underground Path (east–west)', 'Caminho Subterrâneo (leste–oeste)', 'Liga a Rota 8 à Rota 7 por baixo de Saffron City, com spawns registrados nas duas pontas.'),
    gateFloor('route_8', [
      ['Route8SaffronGate', 'route-8-portao', 'Route 8 gate', 'Portão da Rota 8'],
      ['Route8UndergroundPath', 'route-8-casa-subterraneo', 'Underground Path house', 'Casa do Caminho Subterrâneo'],
    ], 'Portão e casa do túnel'),
  ],
});
zones['route-11'] = routeInteriorsZone({
  id: 'route-11-interiores', name: 'Route 11 interiors', pt: 'Rota 11 por dentro',
  note: 'Esquema de interior do lote 14 (fechamento): data/interiors/route_11.json só traz retângulos de sala, spawns nomeados e ligações — sem grade de tiles.',
  floors: [gateFloor('route_11', [
    ['Route11EastGate', 'route-11-portao', 'Route 11 gate', 'Portão da Rota 11'],
    ['Route11Lookout2F', 'route-11-mirante', 'Route 11 lookout 2F', 'Mirante da Rota 11 · 2F'],
  ], 'Portão e mirante')],
});
zones['route-12'] = routeInteriorsZone({
  id: 'route-12-interiores', name: 'Route 12 interiors', pt: 'Rota 12 por dentro',
  note: 'Esquema de interior do lote 14 (fechamento): data/interiors/route_12.json só traz retângulos de sala, spawns nomeados e ligações — sem grade de tiles.',
  floors: [gateFloor('route_12', [
    ['Route12NorthGate', 'route-12-portao', 'Route 12 gate', 'Portão da Rota 12'],
    ['Route12Lookout2F', 'route-12-mirante', 'Route 12 lookout 2F', 'Mirante da Rota 12 · 2F'],
    ['CasaPesca', 'route-12-casa-pesca', 'Fishing house', 'Casa de pesca'],
  ], 'Portão, mirante e casa de pesca')],
});
zones['route-15'] = routeInteriorsZone({
  id: 'route-15-interiores', name: 'Route 15 interiors', pt: 'Rota 15 por dentro',
  note: 'Esquema de interior do lote 14 (fechamento): data/interiors/route_15.json só traz retângulos de sala, spawns nomeados e ligações — sem grade de tiles.',
  floors: [gateFloor('route_15', [
    ['Route15WestGate', 'route-15-portao', 'Route 15 gate', 'Portão da Rota 15'],
    ['Route15Lookout2F', 'route-15-mirante', 'Route 15 lookout 2F', 'Mirante da Rota 15 · 2F'],
  ], 'Portão e mirante')],
});
zones['route-18'] = routeInteriorsZone({
  id: 'route-18-interiores', name: 'Route 18 interiors', pt: 'Rota 18 por dentro',
  note: 'Esquema de interior do lote 14 (fechamento): data/interiors/route_18.json só traz retângulos de sala, spawns nomeados e ligações — sem grade de tiles. É o interior do portão que o mapa da rota dizia não entrar.',
  floors: [gateFloor('route_18', [
    ['Route18CyclingGate', 'route-18-portao', 'Cycling Road gate', 'Portão da Estrada da Bicicleta'],
    ['Route18Lookout2F', 'route-18-mirante', 'Route 18 lookout 2F', 'Mirante da Rota 18 · 2F'],
  ], 'Portão e mirante')],
});
const leagueGateFloor = () =>
  gateFloor('route_22', [
    ['LeagueGate', 'league-gate', 'Pokémon League gate', 'Portão da Liga Pokémon'],
  ]);
zones['route-22'] = routeInteriorsZone({
  id: 'route-22-interiores', name: 'Route 22 interiors', pt: 'Rota 22 por dentro',
  note: 'Esquema de interior do lote 14 (fechamento): data/interiors/route_22.json só traz o retângulo da sala e spawns nomeados — sem grade de tiles. É o interior do portão da Liga que o mapa da rota dizia não entrar.',
  floors: [leagueGateFloor()],
});
zones['route-23'] = routeInteriorsZone({
  id: 'route-23-interiores', name: 'Route 23 interiors', pt: 'Rota 23 por dentro',
  note: 'Esquema de interior do lote 14 (fechamento): o portão da Liga fica entre as Rotas 22 e 23 e a sala dele está em data/interiors/route_22.json, só com retângulo e spawns nomeados — sem grade de tiles. É o interior do portão que o mapa da rota dizia não entrar.',
  floors: [leagueGateFloor()],
});

const dataset = { version: 'PUE 1.0.11', zones };
writeFileSync(
  new URL('../src/data/closing-inner-maps.json', import.meta.url),
  JSON.stringify(dataset),
);
const pins = Object.values(zones).reduce(
  (sum, zone) => sum + zone.floors.reduce((s, floor) => s + floor.pins.length, 0),
  0,
);
console.log(`closing-inner-maps.json: ${Object.keys(zones).length} destinos, ${pins} pinos de esquema`);
