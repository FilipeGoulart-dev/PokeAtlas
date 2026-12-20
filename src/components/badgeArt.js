// Arte das 8 insígnias de ginásio desenhada para o PokéAtlas (SVG vetorial,
// gradientes de esmalte com brilho — visual "3D" sem pixel art e sem imagem
// externa). Formatos e cores fiéis às insígnias originais do anime/jogos:
// Rocha octogonal cinza, gota azul da Cascata, sol laranja do Trovão, flor
// Arco-Íris, coração da Alma, chama do Vulcão, disco dourado do Pântano e
// folha da Terra. Cada parte é um caminho num viewBox 0 0 100 100. Desde
// 20 dez 2026 a insígnia conquistada usa a pedra preciosa semi-realista de
// badgeGemArt.js; este desenho vetorial segue como o contorno apagado da
// insígnia faltante no selo da página (BadgeSeal) e no cartão exportável
// (canvas/Path2D), e como reserva colorida se a arte da pedra não carregar.
//
// Parte: { d, g?: [claro, médio, escuro] (gradiente), fill?: cor sólida,
//          stroke?: cor do contorno, w?: largura do contorno,
//          o?: opacidade, r?: rotação em graus em volta do centro (50,50),
//          line?: true = só traço, sem preenchimento }

const circle = (cx, cy, r) =>
  `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;
const ellipse = (cx, cy, rx, ry) =>
  `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`;
// Brilho de esmalte no canto superior esquerdo, igual em todas.
const shine = { d: ellipse(35, 27, 15, 8), fill: '#ffffff', o: 0.38, r: -28, noOutline: true };

const thunderStar = (() => {
  const points = [];
  for (let i = 0; i < 16; i += 1) {
    const angle = (Math.PI / 8) * i - Math.PI / 2;
    const radius = i % 2 ? 31 : 47;
    points.push(
      `${(50 + radius * Math.cos(angle)).toFixed(1)} ${(50 + radius * Math.sin(angle)).toFixed(1)}`,
    );
  }
  return `M${points.join('L')}Z`;
})();

const rainbowPetals = [
  ['#e8452c', '#c22e1c'],
  ['#f28c28', '#d96f0e'],
  ['#f7c948', '#e0a81c'],
  ['#3fae5a', '#2c8443'],
  ['#2f7fd0', '#1f5fa3'],
  ['#7b4bb7', '#5d3491'],
].map(([light, dark], index) => ({
  d: ellipse(50, 25, 13.5, 22),
  g: [light, light, dark],
  stroke: dark,
  w: 2.5,
  r: index * 60,
}));

export const BADGE_ART = {
  // Rocha: pedra octogonal cinza facetada.
  boulder: [
    {
      d: 'M50 5L79 17L93 43L85 74L59 93L30 89L9 67L11 33L27 13Z',
      g: ['#e2e8f0', '#9aa5b5', '#5f6a7a'],
      stroke: '#454f5e',
      w: 3,
    },
    { d: 'M50 5L79 17L62 42L38 34L27 13Z', fill: '#c3ccd9', o: 0.85, noOutline: true },
    { d: 'M11 33L38 34L34 62L9 67Z', fill: '#7e8a9c', o: 0.8, noOutline: true },
    { d: 'M62 42L93 43L85 74L58 66Z', fill: '#6d798c', o: 0.85, noOutline: true },
    { d: 'M38 34L62 42L58 66L34 62Z', fill: '#aeb9c9', o: 0.9, noOutline: true },
    { d: 'M34 62L58 66L59 93L30 89Z', fill: '#8793a6', o: 0.85, noOutline: true },
    shine,
  ],
  // Cascata: gota azul com gota interna clara.
  cascade: [
    {
      d: 'M50 3C57 21 83 43 83 64a33 31 0 1 1-66 0C17 43 43 21 50 3Z',
      g: ['#c9efff', '#3fb7ec', '#146da9'],
      stroke: '#0d4f7d',
      w: 3,
    },
    {
      d: 'M50 30C55 41 68 52 68 64a18 17 0 1 1-36 0C32 52 45 41 50 30Z',
      g: ['#e8f8ff', '#8fdcff', '#2f9fd8'],
      o: 0.9,
      noOutline: true,
    },
    shine,
  ],
  // Trovão: sol de 8 pontas laranja com núcleo amarelo.
  thunder: [
    { d: thunderStar, g: ['#ffd23f', '#f59e0b', '#d96f0e'], stroke: '#a34d08', w: 3 },
    { d: circle(50, 50, 17), g: ['#fff3b0', '#ffd23f', '#f0a202'], stroke: '#b96a06', w: 2.5 },
    shine,
  ],
  // Arco-Íris: flor de 6 pétalas coloridas.
  rainbow: [
    ...rainbowPetals,
    { d: circle(50, 50, 12), g: ['#fff8e1', '#ffe9a8', '#e8c766'], stroke: '#b98a2e', w: 2.5 },
    shine,
  ],
  // Alma: coração rosa/roxo.
  soul: [
    {
      d: 'M50 90C20 66 8 48 8 33 8 18 19 8 32 8c8 0 15 4 18 11 3-7 10-11 18-11 13 0 24 10 24 25 0 15-12 33-42 57Z',
      g: ['#ffb3d9', '#ec5fa8', '#a4136e'],
      stroke: '#7c0d53',
      w: 3,
    },
    {
      d: 'M50 76C30 58 21 45 21 34c0-8 6-13 12-13 6 0 12 4 17 12 5-8 11-12 17-12 6 0 12 5 12 13 0 11-9 24-29 42Z',
      fill: '#ff8fc4',
      o: 0.55,
      noOutline: true,
    },
    shine,
  ],
  // Vulcão: chama vermelha com chama interna amarela.
  volcano: [
    {
      d: 'M50 3c4 14 12 20 19 28 8 9 13 17 13 29a32 32 0 1 1-64 0c0-9 3-15 8-22 3 5 6 7 9 8-2-14 3-30 15-43Z',
      g: ['#ffb03a', '#f2621f', '#b91c1c'],
      stroke: '#7f1d1d',
      w: 3,
    },
    {
      d: 'M50 42c3 8 14 13 14 24a14 15 0 1 1-28 0c0-8 6-12 8-19 2 3 4 4 6 5-1-4 0-7 0-10Z',
      g: ['#fff3b0', '#ffd23f', '#f59e0b'],
      o: 0.95,
      noOutline: true,
    },
    shine,
  ],
  // Pântano: disco dourado com anel interno (Sabrina).
  marsh: [
    { d: circle(50, 50, 44), g: ['#ffeeb0', '#f2c94c', '#b8860b'], stroke: '#8a5f06', w: 3 },
    { d: circle(50, 50, 30), g: ['#fff7d6', '#ffd968', '#d9a51f'], stroke: '#a97a0d', w: 2.5 },
    { d: circle(50, 50, 13), g: ['#fffbe8', '#ffe27a', '#c9930a'], stroke: '#8a5f06', w: 2 },
    shine,
  ],
  // Terra: folha verde com nervura.
  earth: [
    {
      d: 'M52 4C80 18 92 44 82 68 72 91 44 98 27 84 10 70 14 36 30 18 37 10 44 6 52 4Z',
      g: ['#b7f0a8', '#4caf50', '#1e6b2e'],
      stroke: '#14532d',
      w: 3,
    },
    {
      d: 'M28 82C38 58 52 34 74 16',
      stroke: '#14532d',
      w: 3.5,
      line: true,
      o: 0.55,
    },
    {
      d: 'M28 82C24 88 20 92 14 95',
      stroke: '#14532d',
      w: 4,
      line: true,
      o: 0.7,
    },
    shine,
  ],
};

export const BADGE_IDS = Object.keys(BADGE_ART);
