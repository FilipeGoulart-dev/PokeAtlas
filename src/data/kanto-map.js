import { towns } from './guide.js';

export const MAP_WIDTH = 1509;
export const MAP_HEIGHT = 1042;

const plaqueByTown = {
  pallet: ['CIDADE', 'PALLET'],
  viridian: ['CIDADE', 'VIRIDIAN'],
  pewter: ['CIDADE', 'PEWTER'],
  cerulean: ['CIDADE', 'CERULEAN'],
  lavender: ['CIDADE', 'LAVENDER'],
  celadon: ['CIDADE', 'CELADON'],
  saffron: ['CIDADE', 'SAFFRON'],
  vermilion: ['CIDADE', 'VERMILION'],
  fuchsia: ['CIDADE', 'FUCHSIA'],
  cinnabar: ['ILHA', 'CINNABAR'],
  indigo: ['PLANALTO', 'ÍNDIGO'],
  moon: ['MONTE', 'LUA'],
  seafoam: ['ILHAS', 'SEAFOAM'],
  power: ['USINA DE', 'ENERGIA'],
  forest: ['FLORESTA', 'VIRIDIAN'],
  rock: ['TÚNEL DE', 'PEDRA'],
};

// Apenas locais cobertos pelo PDF recebem links para o novo roteiro.
const storyChapterByNode = {
  pallet: 1,
  viridian: 2,
  pewter: 3,
  moon: 4,
  cerulean: 5,
  fuchsia: 6,
  cinnabar: 7,
  saffron: 7,
  'route-1': 2,
  'route-5': 5,
  'route-25': 5,
};

// Curated positions over the illustrated 1509×1042 isometric Kanto artwork.
const routes = [
  [1, 246, 578],
  [2, 232, 352],
  [3, 512, 178],
  [4, 738, 178],
  [5, 795, 238],
  [6, 826, 376],
  [7, 752, 308],
  [8, 1085, 338],
  [9, 1042, 212],
  [10, 1384, 310],
  [11, 1172, 508],
  [12, 1290, 456],
  [13, 1295, 588],
  [14, 1225, 678],
  [15, 1075, 752],
  [16, 488, 345],
  [17, 492, 495],
  [18, 612, 688],
  [19, 792, 888],
  [20, 525, 925],
  [21, 265, 785],
  [22, 158, 392],
  [23, 145, 268],
  [24, 998, 122],
  [25, 1072, 68],
].map(([number, x, y]) => ({
  id: `route-${number}`,
  name: `Rota ${number}`,
  pt: 'Rota de Kanto',
  plaque: ['ROTA', String(number)],
  kind: 'route',
  number,
  x,
  y,
  chapter: storyChapterByNode[`route-${number}`],
  desc: 'Os encontros abaixo correspondem às áreas desta rota registradas no Markdown.',
}));

export const mapNodes = [
  ...towns.map(({ pokemon, pois = [], ...town }) => ({
    ...town,
    chapter: storyChapterByNode[town.id],
    plaque: plaqueByTown[town.id] || [town.pt.toUpperCase()],
    // Keep landmarks separate from reference-game gifts and legendary encounters.
    pois: pois
      .filter((poi) => !poi.startsWith('Encontro com '))
      .map((poi) => (poi === 'Eevee na mansão' ? 'Mansão de Celadon' : poi)),
  })),
  ...routes,
  {
    id: 'safari',
    name: 'Safari Zone',
    pt: 'Zona Safari',
    plaque: ['ZONA', 'SAFARI'],
    kind: 'forest',
    x: 935,
    y: 668,
    desc: 'Explore os registros das áreas Norte, Leste, Oeste e Centro da Zona Safari.',
  },
  {
    id: 'tower',
    name: 'Pokémon Tower',
    pt: 'Torre Pokémon',
    plaque: ['TORRE', 'POKÉMON'],
    kind: 'poi',
    x: 1240,
    y: 296,
    desc: 'Consulte os encontros dos diferentes andares da Torre Pokémon.',
  },
  {
    id: 'diglett',
    name: 'Diglett’s Cave',
    pt: 'Caverna de Diglett',
    plaque: ['CAVERNA', 'DIGLETT'],
    kind: 'cave',
    x: 1090,
    y: 434,
    desc: 'Consulte a caverna e suas áreas de cogumelos, conforme o Markdown.',
  },
  {
    id: 'victory',
    name: 'Victory Road',
    pt: 'Estrada da Vitória',
    plaque: ['ESTRADA DA', 'VITÓRIA'],
    kind: 'cave',
    x: 115,
    y: 178,
    desc: 'Encontros dos três andares da Estrada da Vitória registrados no documento.',
  },
  {
    id: 'volcano',
    name: 'Cinnabar Volcano',
    pt: 'Vulcão de Cinnabar',
    plaque: ['VULCÃO', 'CINNABAR'],
    kind: 'cave',
    x: 418,
    y: 814,
    desc: 'Os andares, as tocas e a câmara de lava do vulcão descritos no Markdown.',
  },
  {
    id: 'unmapped',
    name: 'Sem posição definida',
    pt: 'Locais do Markdown',
    kind: 'unmapped',
    desc: 'O documento informa os encontros destas áreas, mas não permite posicioná-las com segurança no mapa. Os registros continuam disponíveis aqui.',
  },
];
