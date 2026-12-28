import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CircleDot,
  DoorOpen,
  Footprints,
  Hammer,
  Home,
  MapPin,
  Package,
  RotateCw,
  Signpost,
  Sparkles,
  Swords,
  User,
  Zap,
} from 'lucide-react';
import './InnerMap.css';
import AtlasPointList from './AtlasPointList.jsx';
import PinItemArt, { isHiddenItemPin } from './PinItemArt.jsx';
import locations from '../data/pba-locations.js';
import { formatChance } from '../locations.js';
import { TerrainSymbols, terrainPath } from './InnerMapTerrain.jsx';
import { floorIdForTable } from './innerMapFloors.js';

// Mapa interno genérico por zona (lote 1: cavernas clássicas), no espírito
// do Modelo 1 aprovado para a Floresta de Viridian — ilustração pintada de
// fantasia — adaptado a caverna/usina: pedra e chão pintados, luz de
// cristais e lanternas, escuro aconchegante, nada de geométrico cru.
// Recebe um dataset por zona (src/data/cave-inner-maps.json, gerado dos
// arquivos do PUE 1.0.9 por scripts/build-cave-inner-maps.mjs): andares com
// grade de tiles real ('#' pedra, '.' chão), pinos com coordenada de tile e
// tabelas de encontro. É só estilo: cada forma nasce do tile/pino real do
// jogo. Os próximos lotes (Safári, masmorras, rotas, cidades) reusam este
// componente com outro dataset/tema, sem tocar no mapa da floresta.
// Lote 2 (Safári): andares externos por setor (dataset
// src/data/safari-inner-maps.json, de scripts/build-safari-inner-maps.mjs)
// com retângulos reais de caminho/água/grama alta/planaltos em vez de
// grade de tiles — mesma ilustração pintada, adaptada a savana e vale.
// Lote 4 (Bosque Antigo): mesmo desenho externo em tema de bosque, com
// paredes de mata e colunas do santuário. Ele entra embutido nas abas da
// Floresta de Viridian (embedded), sem cabeçalho próprio.

export const periodLabel = { day: 'Dia', night: 'Noite', any: 'Dia e noite' };

export { floorIdForTable } from './innerMapFloors.js';

// Lista de encontros compartilhada com o mapa da Floresta de Viridian.
export function EncounterList({ table, classPrefix = 'im' }) {
  if (!table) return null;
  return (
    <>
      {table.entries.length > 0 ? (
        <ul className={`${classPrefix}-encounters`}>
          {table.entries.map((entry, i) => (
            <li key={`${entry.species}-${entry.time}-${i}`}>
              <strong>{entry.species}</strong>
              <span>
                {entry.disguised ? 'Nível varia com o encontro' : `nv. ${entry.min}–${entry.max}`}
              </span>
              <span>{periodLabel[entry.time] ?? entry.time}</span>
              <span>
                {entry.disguised
                  ? 'Disfarçado · encontro especial'
                  : Number.isFinite(entry.chance)
                    ? formatChance(entry.chance)
                    : 'peso ' + entry.weight}
              </span>
              {entry.mode === 'swim' && <span>nadando</span>}
              {entry.method && <span>{entry.method}</span>}
              {entry.weather === 'rain' && <span>chuva</span>}
              {entry.herd && (
                <span>
                  bando de {entry.herd[0]}–{entry.herd[1]}
                </span>
              )}
              {entry.behaviour === 'aggressive' && <span>agressivo</span>}
              {entry.behaviour === 'flee' && <span>foge</span>}
            </li>
          ))}
        </ul>
      ) : null}
      {table.note ? <p className={`${classPrefix}-weight-note`}>{table.note}</p> : null}
      {table.entries.length > 0 ? (
        <p className={`${classPrefix}-weight-note`}>
          {locations.source.name}
          {
            '. As porcentagens seguem a mesma tabela de encontros do mapa principal. O peso aparece quando não há chance fixa.'
          }
        </p>
      ) : null}
    </>
  );
}

const LAYERS = [
  { id: 'sublocal', label: 'Sublocais', Icon: Sparkles },
  { id: 'building', label: 'Construções', Icon: Home },
  { id: 'sign', label: 'Placas', Icon: Signpost },
  { id: 'item', label: 'Itens', Icon: Package },
  { id: 'trainer', label: 'Treinadores', Icon: Swords },
  { id: 'npc', label: 'NPCs e estáticos', Icon: User },
  { id: 'entrance', label: 'Entradas e escadas', Icon: DoorOpen },
  { id: 'rock', label: 'Pedras quebráveis', Icon: Hammer },
  { id: 'boulder', label: 'Pedras empurráveis', Icon: CircleDot },
  { id: 'switch', label: 'Interruptores', Icon: Zap },
  { id: 'spin', label: 'Painéis giratórios', Icon: RotateCw },
  { id: 'habitat', label: 'Área de encontro', Icon: Footprints },
];
const pinIcon = Object.fromEntries(LAYERS.map(({ id, Icon }) => [id, Icon]));

// Pseudo-aleatório determinístico a partir das coordenadas do tile.
const hash = (a, b, c = 0) => {
  const h = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return h - Math.floor(h);
};

// Fileiras de tiles iguais viram faixas horizontais (menos nós, bordas
// arredondadas pintadas por cima da grade real).
function runs(rows, char) {
  const out = [];
  rows.forEach((row, y) => {
    let start = null;
    for (let x = 0; x <= row.length; x += 1) {
      if (row[x] === char && start === null) start = x;
      if (row[x] !== char && start !== null) {
        out.push([start, y, x - start]);
        start = null;
      }
    }
  });
  return out;
}

// Paleta pintada por tema: mesma ilustração de fantasia, adaptada a cada
// masmorra (usina, caverna, esconderijo Rocket, torre, gelo, covil).
const THEME_ART = {
  cave: {
    rock: ['#4a3b31', '#2e231c', '#17100c'],
    floor: ['#a98a63', '#7d6244', '#54402c'],
    glow: ['#ffe9b0', '#f2c96b'],
    plates: false,
    crystals: true,
  },
  plant: {
    rock: ['#3d4a52', '#27333b', '#141d23'],
    floor: ['#8fa3a8', '#5f747c', '#3c4e57'],
    glow: ['#cfe8ff', '#7fb6d9'],
    plates: true,
    crystals: false,
  },
  rocket: {
    rock: ['#33363f', '#22242b', '#121317'],
    floor: ['#7d838f', '#565b66', '#3a3e47'],
    glow: ['#ffb3a7', '#e0574a'],
    plates: true,
    crystals: false,
  },
  tower: {
    rock: ['#453b59', '#2e2740', '#191423'],
    floor: ['#9a8fb3', '#6f6390', '#4c4266'],
    glow: ['#e6d5ff', '#b18fe0'],
    plates: true,
    crystals: false,
  },
  victory: {
    rock: ['#54402c', '#382a1c', '#1d140c'],
    floor: ['#bfa071', '#93754e', '#634c30'],
    glow: ['#ffe9b0', '#f2c96b'],
    plates: false,
    crystals: true,
  },
  cerulean: {
    rock: ['#33475c', '#22303f', '#121c26'],
    floor: ['#93a9ba', '#68808f', '#46596a'],
    glow: ['#c9f2ff', '#6fc3e8'],
    plates: false,
    crystals: true,
  },
  seafoam: {
    rock: ['#7fa8c4', '#557d99', '#37586e'],
    floor: ['#eef8fc', '#c4e2f0', '#93bcd2'],
    glow: ['#ffffff', '#a8dcf2'],
    plates: false,
    crystals: true,
  },
  // Lote 13 (Vulcão de Cinnabar): basalto escuro, chão de pedra quente
  // e brilho de lava — a lava em si vem dos retângulos reais do arquivo.
  volcano: {
    rock: ['#4a2c22', '#2e1a14', '#170c09'],
    floor: ['#a97a5c', '#7d5540', '#54382a'],
    glow: ['#ffd9a0', '#f2762e'],
    plates: false,
    crystals: false,
  },
};

function FloorArt({ zone, floor, showHabitat, showSpin }) {
  const { cols, rows } = floor;
  const height = rows.length;
  const plant = zone.theme === 'plant';
  const art = THEME_ART[zone.theme] ?? THEME_ART.cave;
  const overlay = floor.overlay ?? null;
  const waterRuns = useMemo(() => (overlay ? runs(overlay, '~') : []), [overlay]);
  const overlayCells = useMemo(() => {
    const cells = { tomb: [], spin: [], stop: [], current: [], waterfall: [], platform: [] };
    overlay?.forEach((row, y) => {
      [...row].forEach((char, x) => {
        if (char === 'T') cells.tomb.push([x, y]);
        else if ('nsew'.includes(char)) cells.spin.push([x, y, char]);
        else if (char === 'x') cells.stop.push([x, y]);
        else if ('^v<>'.includes(char)) cells.current.push([x, y, char]);
        else if (char === 'W') cells.waterfall.push([x, y]);
        else if (char === 'P') cells.platform.push([x, y]);
      });
    });
    return cells;
  }, [overlay]);
  const uid = `${zone.id}-${floor.id}`;
  const floorRuns = useMemo(() => runs(rows, '.'), [rows]);
  const wallRuns = useMemo(() => runs(rows, '#'), [rows]);
  // Decoração determinística só onde o tile real permite: cristais e
  // estalagmites encostados na pedra junto ao chão; na usina, rebites e
  // faíscas discretas nos blocos de máquina.
  const decor = useMemo(() => {
    const crystals = [];
    const stalagmites = [];
    const speckles = [];
    const rivets = [];
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < cols; x += 1) {
        const cell = rows[y][x];
        const nearFloor =
          rows[y - 1]?.[x] === '.' ||
          rows[y + 1]?.[x] === '.' ||
          rows[y][x - 1] === '.' ||
          rows[y][x + 1] === '.';
        if (cell === '#' && nearFloor) {
          const roll = hash(x, y, zone.id.length);
          if (art.crystals && roll > 0.93) crystals.push([x, y, roll]);
          else if (art.crystals && roll > 0.86) stalagmites.push([x, y, roll]);
          else if (!art.crystals && roll > 0.9) rivets.push([x, y]);
        }
        if (cell === '.' && hash(x, y, 31) > 0.82) speckles.push([x, y, hash(y, x, 37)]);
      }
    }
    return { crystals, stalagmites, speckles, rivets };
  }, [rows, cols, height, art, zone.id]);
  const glows = floor.pins.filter((pin) => pin.category === 'sublocal' || pin.label);
  const sparks = plant ? floor.pins.filter((pin) => pin.category === 'npc') : [];

  return (
    <svg
      className="im-map"
      viewBox={`0 0 ${cols * 10} ${height * 10}`}
      preserveAspectRatio="none"
      role="img"
      aria-label={`Desenho interno de ${zone.name}, andar ${floor.label}`}
    >
      <defs>
        <radialGradient id={`${uid}-rock`} cx="42%" cy="36%" r="88%">
          <stop offset="0%" stopColor={art.rock[0]} />
          <stop offset="58%" stopColor={art.rock[1]} />
          <stop offset="100%" stopColor={art.rock[2]} />
        </radialGradient>
        <radialGradient id={`${uid}-floor`} cx="46%" cy="40%" r="85%">
          <stop offset="0%" stopColor={art.floor[0]} />
          <stop offset="58%" stopColor={art.floor[1]} />
          <stop offset="100%" stopColor={art.floor[2]} />
        </radialGradient>
        <radialGradient id={`${uid}-glow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={art.glow[0]} stopOpacity="0.85" />
          <stop offset="48%" stopColor={art.glow[1]} stopOpacity="0.34" />
          <stop offset="100%" stopColor={art.glow[1]} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}-vignette`} cx="50%" cy="46%" r="80%">
          <stop offset="60%" stopColor="#000000" stopOpacity="0" />
          <stop offset="100%" stopColor="#05080a" stopOpacity="0.6" />
        </radialGradient>
        <filter id={`${uid}-paper`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="11" />
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 0.12  0 0 0 0 0.09  0 0 0 0 0.05  0 0 0 0.55 0"
          />
        </filter>
        <pattern
          id={`${uid}-brush`}
          width="70"
          height="54"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-16)"
        >
          <ellipse cx="14" cy="11" rx="14" ry="3.8" fill="#ffffff" opacity="0.14" />
          <ellipse cx="46" cy="27" rx="17" ry="4.4" fill="#000000" opacity="0.16" />
          <ellipse cx="24" cy="44" rx="12" ry="3.4" fill="#ffe9b0" opacity="0.13" />
        </pattern>
        {art.plates && (
          <pattern id={`${uid}-plates`} width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 0 0 H 20 M 0 0 V 20" stroke="#1d2a31" strokeWidth="1.1" opacity="0.55" />
          </pattern>
        )}
      </defs>
      <rect x="0" y="0" width={cols * 10} height={height * 10} fill={`url(#${uid}-rock)`} />
      {/* Chão andável pintado sobre os tiles reais */}
      <g aria-hidden="true">
        <path
          className="im-floor-cell"
          d={terrainPath(floorRuns.map(([x, y, w]) => [x * 10, y * 10, w * 10, 10]))}
          fill={`url(#${uid}-floor)`}
        />
        {art.plates &&
          floorRuns.map(([x, y, w], i) => (
            <rect
              key={`p${i}`}
              x={x * 10}
              y={y * 10}
              width={w * 10}
              height="10"
              fill={`url(#${uid}-plates)`}
            />
          ))}
        {/* Sombra da pedra sobre a borda do chão */}
        <path
          className="im-wall-cell"
          d={terrainPath(wallRuns.map(([x, y, w]) => [x * 10, y * 10, w * 10, 10]))}
        />
        {decor.speckles.map(([x, y, r], i) => (
          <circle
            key={`s${i}`}
            className={r > 0.5 ? 'im-speckle-light' : 'im-speckle-dark'}
            cx={x * 10 + 2 + r * 6}
            cy={y * 10 + 3 + hash(x, y, 41) * 5}
            r={0.9 + r * 1.1}
          />
        ))}
        {decor.stalagmites.map(([x, y, r], i) => (
          <path
            key={`st${i}`}
            className="im-stalagmite"
            d={`M ${x * 10 + 1.5} ${y * 10 + 9.5} Q ${x * 10 + 5} ${y * 10 - 2 - r * 4} ${x * 10 + 8.5} ${y * 10 + 9.5} Z`}
          />
        ))}
        {decor.crystals.map(([x, y, r], i) => (
          <g key={`cr${i}`} className="im-crystal" style={{ animationDelay: `${(i % 7) * 0.8}s` }}>
            <polygon
              points={`${x * 10 + 5},${y * 10 - 3 - r * 3} ${x * 10 + 8},${y * 10 + 6} ${x * 10 + 5},${y * 10 + 9.5} ${x * 10 + 2},${y * 10 + 6}`}
            />
            <polygon
              className="im-crystal-small"
              points={`${x * 10 + 8.4},${y * 10 + 1} ${x * 10 + 10},${y * 10 + 6.5} ${x * 10 + 8.4},${y * 10 + 9} ${x * 10 + 6.8},${y * 10 + 6.5}`}
            />
          </g>
        ))}
        {decor.rivets.map(([x, y], i) => (
          <circle key={`rv${i}`} className="im-rivet" cx={x * 10 + 5} cy={y * 10 + 5} r="1.5" />
        ))}
      </g>
      {/* Camada de tiles reais do andar: água, correntes/cachoeiras,
          lápides, spin tiles com direção e tiles de parada. */}
      <g aria-hidden="true">
        {waterRuns.map(([x, y, w], i) => (
          <rect
            key={`water${i}`}
            className="im-tile-water"
            x={x * 10 - 1.5}
            y={y * 10 - 1.5}
            width={w * 10 + 3}
            height="13"
            rx="5.5"
          />
        ))}
        {/* Lagos/canais de lava: retângulos reais em coordenadas de
            tile (inclusivos) do arquivo do vulcão. */}
        {(floor.lava ?? []).map(([c0, r0, c1, r1], i) => (
          <g key={`lava${i}`} className="im-lava">
            <rect
              x={c0 * 10 - 1.5}
              y={r0 * 10 - 1.5}
              width={(c1 - c0 + 1) * 10 + 3}
              height={(r1 - r0 + 1) * 10 + 3}
              rx="16"
            />
            <ellipse
              className="im-lava-core"
              cx={((c0 + c1 + 1) / 2) * 10}
              cy={((r0 + r1 + 1) / 2) * 10}
              rx={Math.min((c1 - c0 + 1) * 3.2, 46)}
              ry={Math.min((r1 - r0 + 1) * 3.2, 46)}
            />
          </g>
        ))}
        {overlayCells.platform.map(([x, y], i) => (
          <rect
            key={`plat${i}`}
            className="im-platform"
            x={x * 10 - 1}
            y={y * 10 - 1}
            width="12"
            height="12"
            rx="4"
          />
        ))}
        {overlayCells.waterfall.map(([x, y], i) => (
          <path
            key={`fall${i}`}
            className="im-waterfall"
            d={`M ${x * 10 + 2} ${y * 10} v 10 M ${x * 10 + 5} ${y * 10} v 10 M ${x * 10 + 8} ${y * 10} v 10`}
          />
        ))}
        {overlayCells.current.map(([x, y, dir], i) => (
          <path
            key={`cur${i}`}
            className="im-current"
            transform={`rotate(${{ '^': 0, '>': 90, v: 180, '<': 270 }[dir]} ${x * 10 + 5} ${y * 10 + 5})`}
            d={`M ${x * 10 + 2} ${y * 10 + 7} L ${x * 10 + 5} ${y * 10 + 3} L ${x * 10 + 8} ${y * 10 + 7}`}
          />
        ))}
        {overlayCells.tomb.map(([x, y], i) => (
          <g key={`tomb${i}`} className="im-tomb">
            <rect x={x * 10 + 2} y={y * 10 + 1.5} width="6" height="7.5" rx="3" />
            <path
              d={`M ${x * 10 + 5} ${y * 10 + 3.4} v 3 M ${x * 10 + 3.8} ${y * 10 + 4.6} h 2.4`}
            />
          </g>
        ))}
        {showSpin &&
          overlayCells.spin.map(([x, y, dir], i) => (
            <g key={`spin${i}`} className="im-spin-tile">
              <rect x={x * 10 + 0.8} y={y * 10 + 0.8} width="8.4" height="8.4" rx="2" />
              <path
                transform={`rotate(${{ n: 0, e: 90, s: 180, w: 270 }[dir]} ${x * 10 + 5} ${y * 10 + 5})`}
                d={`M ${x * 10 + 5} ${y * 10 + 2.2} L ${x * 10 + 7.6} ${y * 10 + 6.4} L ${x * 10 + 5} ${y * 10 + 5.2} L ${x * 10 + 2.4} ${y * 10 + 6.4} Z`}
              />
            </g>
          ))}
        {showSpin &&
          overlayCells.stop.map(([x, y], i) => (
            <circle
              key={`stop${i}`}
              className="im-stop-tile"
              cx={x * 10 + 5}
              cy={y * 10 + 5}
              r="3.2"
            />
          ))}
      </g>
      {/* Luz de lanterna/cristal nos sublocais e pontos marcantes */}
      <g aria-hidden="true">
        {glows.map((pin, i) => (
          <ellipse
            key={pin.id}
            className="im-glow"
            cx={(pin.pos[0] + 0.5) * 10}
            cy={(pin.pos[1] + 0.5) * 10}
            rx="52"
            ry="40"
            fill={`url(#${uid}-glow)`}
            style={{ animationDelay: `${i * 0.7}s` }}
          />
        ))}
        {sparks.map((pin, i) => (
          <path
            key={`spark-${pin.id}`}
            className="im-spark"
            style={{ animationDelay: `${i * 1.3}s` }}
            d={`M ${(pin.pos[0] + 0.5) * 10} ${(pin.pos[1] + 0.5) * 10 - 13} l 3.4 6.4 l -4.6 0.6 l 4 6.8 l -7.6 -8.6 l 4.4 -0.8 Z`}
          />
        ))}
      </g>
      {showHabitat && (
        <g aria-hidden="true" className="im-habitat">
          {floorRuns.map(([x, y, w], i) => (
            <rect
              key={`h${i}`}
              x={x * 10 - 1.5}
              y={y * 10 - 1.5}
              width={w * 10 + 3}
              height="13"
              rx="5.5"
            />
          ))}
        </g>
      )}
      <rect
        className="im-brush-overlay"
        x="0"
        y="0"
        width={cols * 10}
        height={height * 10}
        fill={`url(#${uid}-brush)`}
        aria-hidden="true"
      />
      <rect
        className="im-paper-overlay"
        x="0"
        y="0"
        width={cols * 10}
        height={height * 10}
        filter={`url(#${uid}-paper)`}
        aria-hidden="true"
      />
      <rect
        x="0"
        y="0"
        width={cols * 10}
        height={height * 10}
        fill={`url(#${uid}-vignette)`}
        aria-hidden="true"
      />
    </svg>
  );
}

// Arte externa (Safári/Vale): aquarela de fantasia sobre os retângulos
// reais do mapa do jogo — savana pintada, lagoas, grama alta, caminhos de
// terra, planaltos de pedra, árvores e construções nas posições reais.
function OutdoorArt({ zone, floor, showHabitat, habitatTable }) {
  const { width, height, art } = floor;
  const uid = `${zone.id}-${floor.id}`;
  const vale = zone.theme === 'vale';
  // Esquema de interior (Silph Co./S.S. Anne, lote 12): chão de
  // prédio/navio em vez de gramado, salas sem telhado — os retângulos
  // são os tamanhos reais das salas, a disposição é esquemática.
  const interior = floor.interior === true;
  const groundStops = interior
    ? ['#8d99ae', '#5d6b82', '#39445a']
    : zone.theme === 'woods'
      ? ['#6a8556', '#425f3a', '#26381f']
      : zone.theme === 'city'
        ? ['#a9c46e', '#7fa653', '#55763a']
        : zone.theme === 'route'
          ? ['#9dbb63', '#71964a', '#49682f']
          : vale
            ? ['#a8c46a', '#7fa653', '#55763a']
            : ['#b5c46e', '#8cab57', '#5d7f3e'];
  const rects = (list, className, rx = 14) =>
    list.map(([x, y, w, h], i) => (
      <rect
        key={`${className}${i}`}
        className={className}
        x={x * 10 - 2}
        y={y * 10 - 2}
        width={w * 10 + 4}
        height={h * 10 + 4}
        rx={rx}
      />
    ));
  const habitat = (floor.habitat ?? []).filter(
    (entry) => showHabitat || (habitatTable && entry.table === habitatTable),
  );
  return (
    <svg
      className="im-map"
      viewBox={`0 0 ${width * 10} ${height * 10}`}
      preserveAspectRatio="none"
      role="img"
      aria-label={`Desenho interno de ${zone.name}, ${zone.unit ?? 'andar'} ${floor.label}`}
    >
      <defs>
        <TerrainSymbols id={uid} />
        <radialGradient id={`${uid}-ground`} cx="44%" cy="34%" r="90%">
          <stop offset="0%" stopColor={groundStops[0]} />
          <stop offset="55%" stopColor={groundStops[1]} />
          <stop offset="100%" stopColor={groundStops[2]} />
        </radialGradient>
        <radialGradient id={`${uid}-water`} cx="46%" cy="38%" r="85%">
          <stop offset="0%" stopColor="#a8dcec" />
          <stop offset="55%" stopColor="#5ea9c9" />
          <stop offset="100%" stopColor="#33708f" />
        </radialGradient>
        <radialGradient id={`${uid}-rock`} cx="42%" cy="30%" r="90%">
          <stop offset="0%" stopColor="#b09a7d" />
          <stop offset="55%" stopColor="#86704f" />
          <stop offset="100%" stopColor="#5d4a33" />
        </radialGradient>
        <filter id={`${uid}-paper`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" />
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 0.16  0 0 0 0 0.12  0 0 0 0 0.04  0 0 0 0.5 0"
          />
        </filter>
        <pattern
          id={`${uid}-brush`}
          width="90"
          height="64"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-14)"
        >
          <ellipse cx="18" cy="13" rx="18" ry="4.6" fill="#ffffff" opacity="0.13" />
          <ellipse cx="58" cy="33" rx="21" ry="5.2" fill="#2e4a1e" opacity="0.15" />
          <ellipse cx="30" cy="52" rx="15" ry="4" fill="#ffe9b0" opacity="0.12" />
        </pattern>
      </defs>
      <rect x="0" y="0" width={width * 10} height={height * 10} fill={`url(#${uid}-ground)`} />
      {!interior && (
        <g aria-hidden="true" className="im-meadow">
          {Array.from({ length: 140 }, (_, i) => {
            const x = hash(i, width, 13) * width * 10;
            const y = hash(height, i, 17) * height * 10;
            return (
              <path
                key={`tuft${i}`}
                d={`M ${x} ${y} q 2 -9 5 -12 M ${x + 4} ${y} q 0 -10 -3 -14 M ${x + 8} ${y} q 3 -8 7 -10`}
              />
            );
          })}
        </g>
      )}
      <g aria-hidden="true">
        {rects(art.walls ?? [], 'im-walls', 26)}
        {rects(art.raised, 'im-raised', 60)}
        {rects(art.rock, 'im-outdoor-rock', 42)}
        <path className="im-path" d={terrainPath(art.paths.map((r) => r.map((n) => n * 10)))} />
        {art.water.map(([x, y, w, h], i) => (
          <g key={`water${i}`}>
            <rect
              className="im-water"
              x={x * 10 - 3}
              y={y * 10 - 3}
              width={w * 10 + 6}
              height={h * 10 + 6}
              rx="70"
              fill={`url(#${uid}-water)`}
            />
            <ellipse
              className="im-ripple"
              cx={(x + w * (0.3 + hash(x, y, 3) * 0.4)) * 10}
              cy={(y + h * (0.3 + hash(y, x, 5) * 0.4)) * 10}
              rx={Math.min(w * 2.4, 34)}
              ry="5"
            />
          </g>
        ))}
        {/* Areia real (praia da Rota 19, ilhotas da Rota 20, calçada da
            Estrada da Bicicleta) por cima da água das bordas. */}
        {rects(art.sand ?? [], 'im-sand', 40)}
        {/* Pontes e passarelas por cima da água (a passarela da Rota 12
            só aparece assim; nos demais mapas a ponte cruza o rio). */}
        {rects(art.bridges, 'im-bridge', 6)}
        <path
          className="im-tall-grass"
          d={terrainPath(art.grass.map((r) => r.map((n) => n * 10)))}
          style={{ fill: `url(#${uid}-grass)` }}
        />
        {art.flowers.map(([x, y], i) => (
          <g key={`flower${i}`} className="im-flowers">
            <circle cx={x * 10} cy={y * 10} r="13" />
            <circle className="im-flower-dot" cx={x * 10 - 6} cy={y * 10 - 4} r="3" />
            <circle className="im-flower-dot" cx={x * 10 + 6} cy={y * 10 + 3} r="3" />
            <circle className="im-flower-dot" cx={x * 10 + 1} cy={y * 10 - 8} r="2.6" />
          </g>
        ))}
        {art.fences.map(([[x1, y1], [x2, y2]], i) => (
          <line
            key={`fence${i}`}
            className="im-fence"
            x1={x1 * 10}
            y1={y1 * 10}
            x2={x2 * 10}
            y2={y2 * 10}
          />
        ))}
        {art.props.map((prop, i) =>
          prop.kind === 'cave' ? (
            <path
              key={`prop${i}`}
              className="im-cave-mouth"
              d={`M ${prop.pos[0] * 10 - 26} ${prop.pos[1] * 10 + 16} Q ${prop.pos[0] * 10} ${prop.pos[1] * 10 - 34} ${prop.pos[0] * 10 + 26} ${prop.pos[1] * 10 + 16} Z`}
            />
          ) : prop.kind === 'column' ? (
            <g key={`prop${i}`} className="im-column">
              <rect
                x={prop.pos[0] * 10 - 5}
                y={prop.pos[1] * 10 - 20}
                width="10"
                height="34"
                rx="4"
              />
              <rect
                x={prop.pos[0] * 10 - 8}
                y={prop.pos[1] * 10 - 24}
                width="16"
                height="6"
                rx="3"
              />
            </g>
          ) : prop.kind === 'fountain' ? (
            <g key={`prop${i}`} className="im-fountain">
              <circle cx={prop.pos[0] * 10} cy={prop.pos[1] * 10} r="17" />
              <circle
                className="im-fountain-core"
                cx={prop.pos[0] * 10}
                cy={prop.pos[1] * 10}
                r="6"
              />
            </g>
          ) : prop.kind === 'stall' ? (
            <path
              key={`prop${i}`}
              className="im-stall"
              d={`M ${prop.pos[0] * 10 - 20} ${prop.pos[1] * 10 + 12} L ${prop.pos[0] * 10} ${prop.pos[1] * 10 - 16} L ${prop.pos[0] * 10 + 20} ${prop.pos[1] * 10 + 12} Z`}
            />
          ) : prop.kind === 'lamp' ? (
            <circle
              key={`prop${i}`}
              className="im-lamp"
              cx={prop.pos[0] * 10}
              cy={prop.pos[1] * 10}
              r="5"
            />
          ) : prop.kind === 'tent' ? (
            <path
              key={`prop${i}`}
              className="im-tent"
              d={`M ${prop.pos[0] * 10 - 24} ${prop.pos[1] * 10 + 14} L ${prop.pos[0] * 10} ${prop.pos[1] * 10 - 20} L ${prop.pos[0] * 10 + 24} ${prop.pos[1] * 10 + 14} Z`}
            />
          ) : (
            <ellipse
              key={`prop${i}`}
              className={
                prop.kind === 'berry'
                  ? 'im-berry'
                  : prop.kind === 'rock'
                    ? 'im-prop-rock'
                    : 'im-prop-log'
              }
              cx={prop.pos[0] * 10}
              cy={prop.pos[1] * 10}
              rx={prop.kind === 'log' ? 15 : 11}
              ry={prop.kind === 'log' ? 6 : 9}
            />
          ),
        )}
        {art.trees.map(([x, y], i) => (
          <use
            key={i}
            href={`#${uid}-tree`}
            transform={`translate(${x * 10} ${y * 10}) scale(1.5)`}
          />
        ))}
        {art.buildings.map(([x, y, w, h], i) => (
          <g key={`building${i}`} className="im-building">
            <rect x={x * 10 - 3} y={y * 10 - 3} width={w * 10 + 6} height={h * 10 + 6} rx="8" />
            {!interior && (
              <polygon
                points={`${x * 10 - 8},${y * 10 + h * 3.4} ${(x + w / 2) * 10},${y * 10 - 16} ${(x + w) * 10 + 8},${y * 10 + h * 3.4}`}
                className="im-roof"
              />
            )}
          </g>
        ))}
      </g>
      {habitat.length > 0 && (
        <g aria-hidden="true" className="im-habitat im-habitat-outdoor">
          {habitat.map((entry, i) => (
            <rect
              key={`hab${i}`}
              x={entry.rect[0] * 10}
              y={entry.rect[1] * 10}
              width={entry.rect[2] * 10}
              height={entry.rect[3] * 10}
              rx="18"
            />
          ))}
        </g>
      )}
      <rect
        className="im-brush-overlay"
        x="0"
        y="0"
        width={width * 10}
        height={height * 10}
        fill={`url(#${uid}-brush)`}
        aria-hidden="true"
      />
      <rect
        className="im-paper-overlay"
        x="0"
        y="0"
        width={width * 10}
        height={height * 10}
        filter={`url(#${uid}-paper)`}
        aria-hidden="true"
      />
    </svg>
  );
}

export default function InnerMap({
  zone,
  version,
  embedded = false,
  highlightTable = null,
  atlasArt = null,
}) {
  // Destaque vindo da Caça Alfa: se a tabela é desta zona, abre já no
  // andar/setor dela, com a área selecionada e a camada de habitat ligada.
  const highlighted = highlightTable && zone.tables[highlightTable] ? highlightTable : null;
  const [floorId, setFloorId] = useState(
    () =>
      (highlighted ? floorIdForTable(zone, highlighted) : null) ??
      zone.defaultFloor ??
      zone.floors[0].id,
  );
  const [layers, setLayers] = useState(
    () => new Set(LAYERS.map(({ id }) => id).filter((id) => highlighted || id !== 'habitat')),
  );
  const [selectedId, setSelectedId] = useState(zone.defaultPin ?? null);
  const [areaTable, setAreaTable] = useState(highlighted);
  const sectionRef = useRef(null);
  // Trocar de destino reusa o componente: volta ao andar/pino padrão da
  // nova zona em vez de manter o andar da zona anterior. Com destaque,
  // aplica a área destacada da nova zona (ou nenhuma, se não for dela).
  useEffect(() => {
    setFloorId(
      (highlighted ? floorIdForTable(zone, highlighted) : null) ??
        zone.defaultFloor ??
        zone.floors[0].id,
    );
    setSelectedId(zone.defaultPin ?? null);
    setAreaTable(highlighted);
    if (highlighted) {
      setLayers((prev) => new Set(prev).add('habitat'));
      const timer = setTimeout(
        () => sectionRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }),
        500,
      );
      return () => clearTimeout(timer);
    }
  }, [zone.id, highlighted]); // eslint-disable-line react-hooks/exhaustive-deps
  const floor = zone.floors.find((entry) => entry.id === floorId) ?? zone.floors[0];
  const unit = zone.unit ?? 'andar';
  const floorWidth = floor.width ?? floor.cols;
  const floorHeight = floor.height ?? floor.rows.length;
  const selected = floor.pins.find((pin) => pin.id === selectedId) ?? floor.pins[0] ?? null;
  const tableId = areaTable ?? selected?.table ?? null;
  const table = tableId ? zone.tables[tableId] : null;
  const counts = useMemo(() => {
    const map = {};
    for (const pin of floor.pins) map[pin.category] = (map[pin.category] ?? 0) + 1;
    const spin = (floor.overlay ?? []).join('').match(/[nsew]/g)?.length ?? 0;
    if (spin) map.spin = spin;
    return map;
  }, [floor]);
  const listOnly = Boolean(atlasArt);
  const showRouteDiagram = counts.spin > 0;
  const openArt = atlasArt?.(floor);
  function choosePin(id) {
    setSelectedId(id);
    setAreaTable(null);
  }
  const toggle = (id) =>
    setLayers((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const chooseFloor = (id) => {
    setFloorId(id);
    setAreaTable(null);
    const next = zone.floors.find((entry) => entry.id === id);
    setSelectedId(next?.pins[0]?.id ?? null);
  };
  const chooseArea = (id) => {
    setAreaTable(id);
    const targetFloorId = floorIdForTable(zone, id);
    if (targetFloorId && targetFloorId !== floor.id) {
      setFloorId(targetFloorId);
      const next = zone.floors.find((entry) => entry.id === targetFloorId);
      setSelectedId(next?.pins[0]?.id ?? null);
    }
  };

  function renderDiagram() {
    return (
      <div
        className={`im-map-wrap im-theme-${zone.theme ?? 'cave'}`}
        style={{ aspectRatio: `${floorWidth} / ${floorHeight}` }}
      >
        {/* key por andar: cada andar é um mapa inteiro próprio (grade,
            pinos e desenho daquele andar) e a troca anima para ficar
            claro que o desenho mudou. */}
        <div key={floor.id} className="im-floor-stage">
          {floor.art ? (
            <OutdoorArt
              zone={zone}
              floor={floor}
              showHabitat={layers.has('habitat')}
              habitatTable={areaTable}
            />
          ) : (
            <FloorArt
              zone={zone}
              floor={floor}
              showHabitat={layers.has('habitat')}
              showSpin={layers.has('spin')}
            />
          )}
        </div>
        <span className="im-floor-label" aria-hidden="true">
          <small>
            {zone.pt ?? zone.name} · {unit}
          </small>
          <strong>{floor.pt ?? floor.label}</strong>
        </span>
        {!floor.interior && (
          <span className="im-north" aria-hidden="true">
            N ↑
          </span>
        )}
        {floor.pins
          .filter((pin) => layers.has(pin.category))
          .map((pin, _pinIndex, visiblePins) => {
            // Pinos na mesma coordenada real (ex.: clareira e o estático
            // dela) se espalham só no desenho para os dois serem clicáveis;
            // a posição de mundo no detalhe continua a dos dados.
            const duplicates = visiblePins.filter(
              (other) => other.pos[0] === pin.pos[0] && other.pos[1] === pin.pos[1],
            );
            const duplicateIndex = duplicates.indexOf(pin);
            const offset =
              duplicates.length > 1
                ? [(duplicateIndex - (duplicates.length - 1) / 2) * 24, duplicateIndex * 10]
                : [0, 0];
            const Icon = pinIcon[pin.category] ?? MapPin;
            const active = selected && pin.id === selected.id && !areaTable;
            return (
              <button
                key={pin.id}
                type="button"
                className={`im-pin im-pin-${pin.category} ${active ? 'active' : ''} ${isHiddenItemPin(pin) ? 'im-pin-item-hidden' : ''}`}
                style={{
                  left: `${((pin.pos[0] + (floor.art ? 0 : 0.5)) / floorWidth) * 100}%`,
                  top: `${((pin.pos[1] + (floor.art ? 0 : 0.5)) / floorHeight) * 100}%`,
                  ...(offset[0] || offset[1]
                    ? {
                        transform: `translate(calc(-50% + ${offset[0]}px), calc(-50% + ${offset[1]}px))`,
                      }
                    : {}),
                }}
                title={pin.pt ? `${pin.name} · ${pin.pt}` : pin.name}
                aria-label={`Ver ${pin.name}${pin.pt ? ` (${pin.pt})` : ''}`}
                aria-pressed={active}
                onClick={() => {
                  setSelectedId(pin.id);
                  setAreaTable(null);
                }}
              >
                <PinItemArt
                  pin={pin}
                  size={18}
                  className="im-pin-art"
                  fallback={<Icon size={12} aria-hidden="true" />}
                />
                {pin.label && (
                  <span
                    className={`im-pin-label ${pin.pos[0] > floorWidth * 0.55 ? 'im-pin-label-left' : ''} ${pin.pos[1] < floorHeight * 0.16 ? 'im-pin-label-below' : ''}`}
                  >
                    {pin.pt ?? pin.name}
                  </span>
                )}
              </button>
            );
          })}
      </div>
    );
  }

  return (
    <section
      ref={sectionRef}
      className={`im-inner ${embedded ? 'im-embedded' : ''}`}
      aria-label={`Mapa interno de ${zone.pt ?? zone.name}`}
    >
      {!embedded && (
        <>
          <div className="im-inner-heading">
            <h4>
              <MapPin size={15} aria-hidden="true" />{' '}
              {listOnly ? 'Pontos e encontros' : 'Mapa interno'}
            </h4>
            <span>
              {listOnly ? 'Dados do PUE' : 'Mapa'} · {version}
            </span>
          </div>
          {listOnly && <strong className="im-inner-intro">{zone.pt ?? zone.name}</strong>}
          {zone.intro && <p className="im-inner-intro">{zone.intro}</p>}
        </>
      )}
      {highlighted && areaTable === highlighted && (
        <p className="im-inner-note" role="status">
          Área destacada da Caça Alfa:{' '}
          {zone.tables[highlighted].areaPt ?? zone.tables[highlighted].area}
        </p>
      )}
      {zone.floors.length > 1 && (
        <div className="im-floors" role="group" aria-label={`Mapa do ${unit}`}>
          <span>{listOnly ? 'Escolher área:' : `Mapa do ${unit}:`}</span>
          {zone.floors.map((entry) => (
            <button
              key={entry.id}
              type="button"
              aria-pressed={entry.id === floor.id}
              aria-label={`Ver o mapa do ${unit} ${entry.pt ?? entry.label}`}
              onClick={() => chooseFloor(entry.id)}
            >
              {entry.label}
              <small>{entry.pins.length} pinos</small>
            </button>
          ))}
        </div>
      )}
      <div className="im-layers" role="group" aria-label="Camadas do mapa interno">
        {LAYERS.filter(({ id }) =>
          listOnly ? counts[id] && id !== 'spin' : id === 'habitat' || counts[id],
        ).map(({ id, label, Icon }) => (
          <button key={id} type="button" aria-pressed={layers.has(id)} onClick={() => toggle(id)}>
            <Icon size={13} aria-hidden="true" /> {label}
            {counts[id] ? <small>{counts[id]}</small> : null}
          </button>
        ))}
      </div>
      {openArt && (
        <button type="button" className="atlas-open-art" onClick={openArt}>
          Ver no atlas
        </button>
      )}
      {listOnly && (
        <AtlasPointList
          pins={floor.pins}
          layers={layers}
          selectedId={areaTable ? null : selected?.id}
          onSelect={choosePin}
          icons={pinIcon}
        />
      )}
      {(!listOnly || showRouteDiagram) &&
        (listOnly ? (
          <details className="atlas-route-diagram">
            <summary>Esquema das setas do piso</summary>
            <button type="button" aria-pressed={layers.has('spin')} onClick={() => toggle('spin')}>
              Setas do piso
            </button>
            {renderDiagram()}
          </details>
        ) : (
          renderDiagram()
        ))}
      {Object.keys(zone.tables).length > 0 && (
        <div
          className="im-areas"
          role="group"
          aria-label={unit === 'andar' ? 'Encontros por andar e área' : `Encontros por ${unit}`}
        >
          <span>{unit === 'andar' ? 'Encontros por andar e área:' : `Encontros por ${unit}:`}</span>
          {Object.entries(zone.tables).map(([id, entry]) => (
            <button
              key={id}
              type="button"
              aria-pressed={tableId === id}
              onClick={() => chooseArea(id)}
            >
              {entry.areaPt ?? entry.area}
            </button>
          ))}
        </div>
      )}
      <article className="im-detail" aria-live="polite">
        <strong>
          {!areaTable && selected ? (
            <PinItemArt
              pin={selected}
              size={18}
              className={`im-detail-art ${selected.hidden ? 'im-detail-art-hidden' : ''}`}
            />
          ) : null}
          {areaTable && table ? (table.areaPt ?? table.area) : selected?.name}
          {!areaTable && selected?.pt ? <small> · {selected.pt}</small> : null}
        </strong>
        {!areaTable && selected && (
          <>
            <span className="im-detail-zone">
              {floor.pt ?? floor.label} ·{' '}
              {selected.coordLabel ??
                (selected.world
                  ? `posição no mundo X ${selected.world[0]} · Y ${selected.world[1]}`
                  : `tile X ${selected.pos[0]} · Y ${selected.pos[1]}`)}
            </span>
            <p>{selected.detail}</p>
          </>
        )}
        <EncounterList table={table} />
      </article>
      {zone.note ? <p className="im-inner-note">{zone.note}</p> : null}
    </section>
  );
}
