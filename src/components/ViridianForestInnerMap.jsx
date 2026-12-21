import { useEffect, useMemo, useRef, useState } from 'react';
import { DoorOpen, Leaf, MapPin, Package, Sparkles, Swords, User } from 'lucide-react';
import data from '../data/viridian-forest-inner.json' with { type: 'json' };
import woodsData from '../data/woods-inner-maps.json' with { type: 'json' };
import './ViridianForestInnerMap.css';
import InnerMap, { EncounterList } from './InnerMap.jsx';

// Mapa interno unificado da Floresta de Viridian: Floresta, Bosque Oeste
// e Bosque Antigo completo são áreas do mesmo lugar principal, trocadas
// por abas (um mapa inteiro por área), desenhado das coordenadas reais
// do PUE 1.0.9
// (data/minimap.json e data/maps/*.json do jogo). Nada aqui é posição
// inventada: caminhos, grama alta, árvores, paredes e pinos vêm dos arquivos.
// O visual é ilustração pintada de fantasia (aquarela/gouache, mapa de
// RPG — Modelo 1 aprovado pelo Filipe): copas pintadas com pincelada,
// caminhos de areia clara, luz dourada nas clareiras e névoa fria no
// Bosque Antigo. É só estilo: cada forma nasce do retângulo/ponto real
// do jogo, sem elemento inventado da imagem de referência.
const { bounds } = data;
const W = bounds.maxX - bounds.minX;
const H = bounds.maxZ - bounds.minZ;
const sx = (x) => ((x - bounds.minX) / W) * 1000;
const sy = (z) => ((z - bounds.minZ) / H) * 1000;

// Pseudo-aleatório determinístico a partir das coordenadas: o desenho é
// orgânico, mas idêntico a cada carregamento.
const hash = (a, b, c = 0) => {
  const h = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return h - Math.floor(h);
};

// Curva fechada suave (Catmull-Rom → Bézier) passando pelos pontos.
const smoothClosed = (points) => {
  const n = points.length;
  let d = `M ${points[0][0].toFixed(1)} ${points[0][1].toFixed(1)}`;
  for (let i = 0; i < n; i += 1) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return `${d} Z`;
};

// Transforma o retângulo real do jogo numa forma orgânica de bordas suaves,
// sem sair da área dele: os pontos do perímetro tremem só um pouquinho.
const blobPath = ([gx, gz, gw, gh], seed, wobble = 5) => {
  const x = sx(gx);
  const y = sy(gz);
  const w = (gw / W) * 1000;
  const h = (gh / H) * 1000;
  const amp = Math.min(wobble, Math.min(w, h) * 0.22 + 1.2);
  const stepsX = Math.max(2, Math.min(9, Math.round(w / 26)));
  const stepsY = Math.max(2, Math.min(9, Math.round(h / 26)));
  const points = [];
  const push = (px, py, i) => {
    const jx = (hash(gx, gz, seed + i * 3) - 0.5) * 2 * amp;
    const jy = (hash(gz, gx, seed + i * 5) - 0.5) * 2 * amp;
    points.push([px + jx, py + jy]);
  };
  let i = 0;
  for (let s = 0; s <= stepsX; s += 1) push(x + (w * s) / stepsX, y, i++);
  for (let s = 1; s <= stepsY; s += 1) push(x + w, y + (h * s) / stepsY, i++);
  for (let s = 1; s <= stepsX; s += 1) push(x + w - (w * s) / stepsX, y + h, i++);
  for (let s = 1; s < stepsY; s += 1) push(x, y + h - (h * s) / stepsY, i++);
  return smoothClosed(points);
};

const rect = ([x, z, w, h], key, className) => (
  <rect
    key={key}
    className={className}
    x={sx(x)}
    y={sy(z)}
    width={(w / W) * 1000}
    height={(h / H) * 1000}
    rx="6"
  />
);

// Manchas naturais do chão e pedrinhas, espalhadas de forma determinística.
const groundMottle = Array.from({ length: 110 }, (_, i) => ({
  cx: hash(i, 11) * 1000,
  cy: hash(i, 23) * 1000,
  rx: 26 + hash(i, 37) * 74,
  ry: 16 + hash(i, 41) * 44,
  tone: i % 3,
  opacity: 0.05 + hash(i, 53) * 0.09,
}));
const groundSpeckles = Array.from({ length: 170 }, (_, i) => ({
  cx: hash(i, 61) * 1000,
  cy: hash(i, 71) * 1000,
  r: 1 + hash(i, 83) * 1.8,
  light: hash(i, 97) > 0.5,
}));

const LAYERS = [
  { id: 'sublocal', label: 'Sublocais e clareiras', Icon: Sparkles },
  { id: 'item', label: 'Itens', Icon: Package },
  { id: 'trainer', label: 'Treinadores', Icon: Swords },
  { id: 'npc', label: 'NPCs', Icon: User },
  { id: 'entrance', label: 'Entradas', Icon: DoorOpen },
  { id: 'grass', label: 'Grama alta', Icon: Leaf },
];
const pinIcon = Object.fromEntries(LAYERS.map(({ id, Icon }) => [id, Icon]));

// Clareiras que ganham luz quente filtrada entre as copas.
const GLOW_CLEARINGS = new Set([
  'vf_butterfree',
  'vf_beedrill',
  'vfo_cogumelos',
  'vfo_carvalho',
  'vfo_clareira_ralts',
  'swarm-glade',
]);

// Áreas do mesmo lugar principal, uma aba/mapa inteiro para cada uma.
// A fronteira Floresta × Bosque Oeste é a parede real em X -60 dos dados;
// o Bosque Antigo usa o dataset completo dele (woods-inner-maps.json),
// então a Deer Glade aparece uma vez só, na aba do Bosque Antigo.
const AREAS = [
  {
    id: 'floresta',
    label: 'Floresta de Viridian',
    bounds: { minX: -62, maxX: 31, minZ: -355, maxZ: -252 },
    defaultPin: 'main-forest',
    tables: ['viridian_forest'],
  },
  {
    id: 'bosque-oeste',
    label: 'Bosque Oeste',
    bounds: { minX: -97, maxX: -58, minZ: -355, maxZ: -252 },
    defaultPin: 'west-woods',
    tables: [
      'viridian_forest_west',
      'viridian_forest_enxame',
      'viridian_forest_cogumelos',
      'viridian_forest_carvalho',
    ],
  },
  { id: 'bosque-antigo', label: 'Bosque Antigo' },
];
const areaOfPin = (pin) => (pin.pos[0] < -60 ? 'bosque-oeste' : 'floresta');
const forestPins = data.pins.filter((pin) => pin.zone === 'Floresta de Viridian');
const oldWoodsZone = woodsData.zones['old-woods'];
const areaPinCount = (areaId) =>
  areaId === 'bosque-antigo'
    ? oldWoodsZone.floors.reduce((sum, floor) => sum + floor.pins.length, 0)
    : forestPins.filter((pin) => areaOfPin(pin) === areaId).length;
// Rótulos em português dos botões de encontro (o nome do jogo fica no
// detalhe do pino/tabela quando é nome próprio).
const TABLE_LABELS = {
  viridian_forest: 'Floresta de Viridian',
  viridian_forest_west: 'Bosque Oeste',
  viridian_forest_enxame: 'Clareira do Enxame',
  viridian_forest_cogumelos: 'Roda dos Cogumelos',
  viridian_forest_carvalho: 'Old Oak Den',
};

function MapDefs() {
  return (
    <defs>
      <radialGradient id="vf-ground-grad" cx="42%" cy="38%" r="85%">
        <stop offset="0%" stopColor="#8fbc67" />
        <stop offset="55%" stopColor="#5d8f52" />
        <stop offset="100%" stopColor="#33573c" />
      </radialGradient>
      <linearGradient id="vf-path-grad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#f2e2b2" />
        <stop offset="55%" stopColor="#e3c88d" />
        <stop offset="100%" stopColor="#c8a468" />
      </linearGradient>
      <radialGradient id="vf-grass-grad" cx="50%" cy="42%" r="75%">
        <stop offset="0%" stopColor="#a8cf6d" />
        <stop offset="70%" stopColor="#6fa855" />
        <stop offset="100%" stopColor="#4c7f45" />
      </radialGradient>
      <radialGradient id="vf-canopy-a" cx="36%" cy="30%" r="80%">
        <stop offset="0%" stopColor="#8fbf6a" />
        <stop offset="55%" stopColor="#477c4c" />
        <stop offset="100%" stopColor="#234a30" />
      </radialGradient>
      <radialGradient id="vf-canopy-b" cx="38%" cy="28%" r="80%">
        <stop offset="0%" stopColor="#a5c96e" />
        <stop offset="55%" stopColor="#568c52" />
        <stop offset="100%" stopColor="#2b5436" />
      </radialGradient>
      <radialGradient id="vf-canopy-c" cx="34%" cy="32%" r="80%">
        <stop offset="0%" stopColor="#79b273" />
        <stop offset="55%" stopColor="#3c6e49" />
        <stop offset="100%" stopColor="#1d4230" />
      </radialGradient>
      <radialGradient id="vf-glow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#fff0b0" stopOpacity="0.95" />
        <stop offset="45%" stopColor="#f7cf72" stopOpacity="0.5" />
        <stop offset="100%" stopColor="#f7cf72" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="vf-beam" x1="0" y1="0" x2="0.35" y2="1">
        <stop offset="0%" stopColor="#fff3c4" stopOpacity="0.55" />
        <stop offset="100%" stopColor="#fff3c4" stopOpacity="0" />
      </linearGradient>
      <radialGradient id="vf-vignette" cx="50%" cy="46%" r="78%">
        <stop offset="62%" stopColor="#000000" stopOpacity="0" />
        <stop offset="100%" stopColor="#06130b" stopOpacity="0.55" />
      </radialGradient>
      {/* Grão de papel de aquarela e pinceladas: textura pintada sobre o
          desenho, sem mover nenhuma forma real. */}
      <filter id="vf-paper" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" />
        <feColorMatrix
          type="matrix"
          values="0 0 0 0 0.23  0 0 0 0 0.18  0 0 0 0 0.08  0 0 0 0.55 0"
        />
      </filter>
      <pattern
        id="vf-brush"
        width="90"
        height="70"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(-18)"
      >
        <ellipse cx="18" cy="14" rx="17" ry="4.6" fill="#ffffff" opacity="0.16" />
        <ellipse cx="58" cy="34" rx="21" ry="5.2" fill="#1d4230" opacity="0.14" />
        <ellipse cx="30" cy="56" rx="15" ry="4" fill="#ffeeb2" opacity="0.15" />
        <ellipse cx="76" cy="62" rx="13" ry="3.6" fill="#ffffff" opacity="0.12" />
      </pattern>
      <clipPath id="vf-ground-clip">
        {data.forest.ground.map(([x, z, w, h], i) => (
          <rect
            key={i}
            x={sx(x)}
            y={sy(z)}
            width={(w / W) * 1000}
            height={(h / H) * 1000}
            rx="10"
          />
        ))}
      </clipPath>
      <linearGradient id="vf-roof" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#cf7f47" />
        <stop offset="55%" stopColor="#b05f33" />
        <stop offset="100%" stopColor="#8a4526" />
      </linearGradient>
      {/* Copas em camadas: sombra no chão, três massas de folhas e um
          brilho no canto onde a luz bate. Seis variantes reaproveitadas. */}
      {[
        ['vf-tree-0', 'vf-canopy-a', -6, -3, 6, 2, 0, -7],
        ['vf-tree-1', 'vf-canopy-b', 6, -4, -6, 3, -1, -8],
        ['vf-tree-2', 'vf-canopy-c', -5, 3, 7, -2, 1, -6],
        ['vf-tree-3', 'vf-canopy-b', 5, 4, -7, -3, 0, -7],
        ['vf-tree-4', 'vf-canopy-a', -7, 0, 5, -5, 2, -8],
        ['vf-tree-5', 'vf-canopy-c', 7, 1, -5, -5, -2, -6],
      ].map(([id, grad, ax, ay, bx, by, cx, cy]) => (
        <g key={id} id={id}>
          <ellipse cx="3" cy="8" rx="13" ry="4.6" fill="#1d4230" opacity="0.34" />
          <circle cx={ax} cy={ay} r="9.5" fill={`url(#${grad})`} />
          <circle cx={bx} cy={by} r="8.5" fill={`url(#${grad})`} />
          <circle cx={cx} cy={cy} r="8" fill={`url(#${grad})`} />
          <circle cx={cx - 3} cy={cy - 3.4} r="3.1" fill="#eaf3b2" opacity="0.65" />
          <circle cx={ax + 2.4} cy={ay - 3} r="2.2" fill="#f4f6c4" opacity="0.55" />
          {/* Pinceladas visíveis: dabs claros e escuros sobre a copa */}
          <ellipse
            cx={ax - 2}
            cy={ay + 2.6}
            rx="4.6"
            ry="1.7"
            fill="#173322"
            opacity="0.35"
            transform={`rotate(-24 ${ax - 2} ${ay + 2.6})`}
          />
          <ellipse
            cx={bx + 1.6}
            cy={by - 2.8}
            rx="4.2"
            ry="1.6"
            fill="#cfe89a"
            opacity="0.5"
            transform={`rotate(-18 ${bx + 1.6} ${by - 2.8})`}
          />
          <ellipse
            cx={cx + 2.8}
            cy={cy + 2.2}
            rx="3.8"
            ry="1.5"
            fill="#2b5436"
            opacity="0.4"
            transform={`rotate(14 ${cx + 2.8} ${cy + 2.2})`}
          />
          <ellipse
            cx={bx - 3}
            cy={by + 3.4}
            rx="3.4"
            ry="1.4"
            fill="#9cc96e"
            opacity="0.45"
            transform={`rotate(-30 ${bx - 3} ${by + 3.4})`}
          />
        </g>
      ))}
      {[
        ['vf-flower-0', '#f2d06b'],
        ['vf-flower-1', '#e58bb1'],
        ['vf-flower-2', '#f4efe2'],
      ].map(([id, petal]) => (
        <g key={id} id={id}>
          {[0, 72, 144, 216, 288].map((deg) => (
            <circle
              key={deg}
              cx={3.4 * Math.cos((deg * Math.PI) / 180)}
              cy={3.4 * Math.sin((deg * Math.PI) / 180)}
              r="2.7"
              fill={petal}
              opacity="0.95"
            />
          ))}
          <circle r="1.9" fill="#e8a33d" />
        </g>
      ))}
    </defs>
  );
}

function GrassTufts({ zone }) {
  const tufts = [];
  zone.grass.forEach(([gx, gz, gw, gh], gi) => {
    const count = Math.max(2, Math.min(13, Math.round((gw * gh) / 7)));
    for (let i = 0; i < count; i += 1) {
      const x = sx(gx + hash(gx, gz, gi * 31 + i) * gw);
      const y = sy(gz + hash(gz, gx, gi * 37 + i) * gh);
      tufts.push(
        <path
          key={`tuft-${gi}-${i}`}
          className="vf-tuft"
          d={`M ${x.toFixed(1)} ${y.toFixed(1)} q -2.4 -7 -4.6 -9.4 M ${x.toFixed(1)} ${y.toFixed(1)} q -0.4 -8.4 0.8 -11.6 M ${x.toFixed(1)} ${y.toFixed(1)} q 2.2 -7 5 -9.2`}
        />,
      );
    }
  });
  return <g aria-hidden="true">{tufts}</g>;
}

function Lodge({ building }) {
  const [gx, gz, gw, gh] = building;
  const x = sx(gx);
  const y = sy(gz);
  const w = (gw / W) * 1000;
  const h = (gh / H) * 1000;
  return (
    <g aria-hidden="true">
      <ellipse
        cx={x + w / 2 + 3}
        cy={y + h + 3}
        rx={w / 2 + 4}
        ry="6"
        fill="#0a1d11"
        opacity="0.4"
      />
      <rect className="vf-building" x={x} y={y + h * 0.22} width={w} height={h * 0.78} rx="4" />
      <polygon
        className="vf-roof"
        points={`${x - 4},${y + h * 0.34} ${x + w / 2},${y - h * 0.16} ${x + w + 4},${y + h * 0.34} ${x + w - 3},${y + h * 0.46} ${x + 3},${y + h * 0.46}`}
      />
      <rect
        className="vf-chimney"
        x={x + w * 0.68}
        y={y - h * 0.1}
        width={w * 0.13}
        height={h * 0.3}
        rx="2"
      />
      {[0.3, 0.52, 0.74].map((fy) => (
        <line
          key={fy}
          className="vf-roof-tile"
          x1={x + w * (0.5 - fy * 0.62)}
          x2={x + w * (0.5 + fy * 0.62)}
          y1={y + h * (-0.16 + fy * 0.62)}
          y2={y + h * (-0.16 + fy * 0.62)}
        />
      ))}
      <path
        className="vf-smoke"
        d={`M ${x + w * 0.745} ${y - h * 0.12} q ${w * 0.1} ${-h * 0.22} ${w * 0.02} ${-h * 0.4} q ${-w * 0.06} ${-h * 0.16} ${w * 0.08} ${-h * 0.3}`}
      />
      {[0.18, 0.44, 0.7].map((fx) => (
        <rect
          key={fx}
          className="vf-window"
          x={x + w * fx}
          y={y + h * 0.58}
          width={w * 0.14}
          height={h * 0.2}
          rx="2"
        />
      ))}
    </g>
  );
}

function Geometry({ zone, showGrass }) {
  return (
    <g>
      {zone.ground.map((r, i) => rect(r, `g${i}`, 'vf-ground'))}
      {zone.water.map((r, i) => (
        <path key={`w${i}`} className="vf-water" d={blobPath(r, 7)} />
      ))}
      {zone.paths.map((r, i) => (
        <g key={`p${i}`}>
          <path className="vf-path" d={blobPath(r, 11 + i)} />
          {Array.from({ length: 3 }, (_, s) => (
            <circle
              key={s}
              className="vf-path-stone"
              cx={sx(r[0] + hash(r[0], r[1], i * 13 + s) * r[2])}
              cy={sy(r[1] + hash(r[1], r[0], i * 17 + s) * r[3])}
              r={1 + hash(i, s, 3) * 1.7}
            />
          ))}
        </g>
      ))}
      {showGrass &&
        zone.grass.map((r, i) => (
          <path key={`gr${i}`} className="vf-grass" d={blobPath(r, 101 + i, 10)} />
        ))}
      {showGrass && <GrassTufts zone={zone} />}
      {zone.walls.map((r, i) => (
        <path key={`wa${i}`} className="vf-wall" d={blobPath(r, 211 + i, 3.4)} />
      ))}
      {zone.buildings.map((r, i) => (
        <Lodge key={`b${i}`} building={r} />
      ))}
      {zone.trees.map(([x, z], i) => {
        const variant = Math.floor(hash(x, z, 5) * 6);
        const scale = 1.22 + hash(x, z, 9) * 0.78;
        const rotate = Math.floor(hash(z, x, 13) * 360);
        return (
          <use
            key={`t${i}`}
            href={`#vf-tree-${variant}`}
            transform={`translate(${sx(x).toFixed(1)} ${sy(z).toFixed(1)}) rotate(${rotate}) scale(${scale.toFixed(2)})`}
          />
        );
      })}
      {zone.flowers.map(([x, z], i) => (
        <use
          key={`f${i}`}
          href={`#vf-flower-${i % 3}`}
          transform={`translate(${sx(x).toFixed(1)} ${sy(z).toFixed(1)}) rotate(${Math.floor(hash(x, z, 21) * 360)}) scale(${(0.75 + hash(z, x, 27) * 0.5).toFixed(2)})`}
        />
      ))}
    </g>
  );
}

export default function ViridianForestInnerMap({ highlightTable = null }) {
  // Destaque vindo da Caça Alfa: Clareira do Enxame abre no Bosque Oeste
  // com a área selecionada; tabelas do Bosque Antigo abrem na aba dele.
  const highlightArea =
    highlightTable && oldWoodsZone.tables[highlightTable]
      ? 'bosque-antigo'
      : AREAS.find((entry) => entry.tables?.includes(highlightTable))?.id;
  const [areaId, setAreaId] = useState(highlightArea ?? 'floresta');
  const [layers, setLayers] = useState(() => new Set(LAYERS.map(({ id }) => id)));
  const [selectedId, setSelectedId] = useState('main-forest');
  const [areaTable, setAreaTable] = useState(
    highlightArea && highlightArea !== 'bosque-antigo' ? highlightTable : null,
  );
  const sectionRef = useRef(null);
  useEffect(() => {
    if (!highlightArea) return;
    setAreaId(highlightArea);
    setAreaTable(highlightArea !== 'bosque-antigo' ? highlightTable : null);
    const timer = setTimeout(
      () => sectionRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }),
      500,
    );
    return () => clearTimeout(timer);
  }, [highlightArea, highlightTable]);
  const area = AREAS.find((entry) => entry.id === areaId) ?? AREAS[0];
  const areaPins = useMemo(() => forestPins.filter((pin) => areaOfPin(pin) === area.id), [area.id]);
  const selected = areaPins.find((pin) => pin.id === selectedId) ?? areaPins[0];
  const tableId = areaTable ?? selected?.table ?? null;
  const table = tableId ? data.tables[tableId] : null;
  const counts = useMemo(() => {
    const map = {};
    for (const pin of areaPins) map[pin.category] = (map[pin.category] ?? 0) + 1;
    return map;
  }, [areaPins]);
  const toggle = (id) =>
    setLayers((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const chooseArea = (next) => {
    setAreaId(next.id);
    setAreaTable(null);
    if (next.defaultPin) setSelectedId(next.defaultPin);
  };
  const glows = areaPins.filter((pin) => GLOW_CLEARINGS.has(pin.id));
  const ab = area.bounds;
  const viewBox = ab
    ? `${sx(ab.minX)} ${sy(ab.minZ)} ${((ab.maxX - ab.minX) / W) * 1000} ${((ab.maxZ - ab.minZ) / H) * 1000}`
    : '0 0 1000 1000';

  return (
    <section
      ref={sectionRef}
      className="vf-inner"
      aria-label="Mapa interno da Floresta de Viridian"
    >
      <div className="vf-inner-heading">
        <h4>
          <MapPin size={15} aria-hidden="true" /> Mapa interno
        </h4>
        <span>Dados do jogo · {data.version}</span>
      </div>
      <p className="vf-inner-intro">
        A floresta por dentro, desenhada das coordenadas do jogo, num mapa só com três áreas:
        Floresta de Viridian, Bosque Oeste e Bosque Antigo completo, com a Deer Glade (Clareira dos
        Cervos), o Shrine of Years e o Fallen Giant. Troque de área nas abas e toque num pino para
        ver o que há ali.
      </p>
      <div className="vf-areas vf-area-tabs" role="group" aria-label="Mapa da área">
        <span>Mapa da área:</span>
        {AREAS.map((entry) => (
          <button
            key={entry.id}
            type="button"
            aria-pressed={entry.id === area.id}
            aria-label={`Ver o mapa da área ${entry.label}`}
            onClick={() => chooseArea(entry)}
          >
            {entry.label}
            <small>{areaPinCount(entry.id)} pinos</small>
          </button>
        ))}
      </div>
      {highlightTable && areaTable === highlightTable && (
        <p className="vf-inner-intro" role="status">
          Área destacada da Caça Alfa: {TABLE_LABELS[highlightTable] ?? highlightTable}
        </p>
      )}
      {area.id === 'bosque-antigo' ? (
        <InnerMap
          zone={oldWoodsZone}
          version={woodsData.version}
          embedded
          highlightTable={highlightTable}
        />
      ) : (
        <>
          <div className="vf-layers" role="group" aria-label="Camadas do mapa interno">
            {LAYERS.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                aria-pressed={layers.has(id)}
                onClick={() => toggle(id)}
              >
                <Icon size={13} aria-hidden="true" /> {label}
                {counts[id] ? <small>{counts[id]}</small> : null}
              </button>
            ))}
          </div>
          <div
            className="vf-map-wrap"
            style={{ aspectRatio: `${ab.maxX - ab.minX} / ${ab.maxZ - ab.minZ}` }}
          >
            {/* key por área: cada área é um mapa inteiro próprio e a troca
                anima para ficar claro que o desenho mudou. */}
            <div key={area.id} className="vf-area-stage">
              <svg
                className="vf-map"
                viewBox={viewBox}
                preserveAspectRatio="none"
                role="img"
                aria-label={`Desenho interno da área ${area.label}`}
              >
                <MapDefs />
                <rect
                  className="vf-backdrop"
                  x={sx(ab.minX)}
                  y={sy(ab.minZ)}
                  width={((ab.maxX - ab.minX) / W) * 1000}
                  height={((ab.maxZ - ab.minZ) / H) * 1000}
                />
                <Geometry zone={data.forest} showGrass={layers.has('grass')} />
                <g aria-hidden="true" clipPath="url(#vf-ground-clip)">
                  {groundMottle.map((m, i) => (
                    <ellipse
                      key={`m${i}`}
                      className={`vf-mottle vf-mottle-${m.tone}`}
                      cx={m.cx}
                      cy={m.cy}
                      rx={m.rx}
                      ry={m.ry}
                      opacity={m.opacity}
                    />
                  ))}
                  {groundSpeckles.map((s, i) => (
                    <circle
                      key={`s${i}`}
                      className={s.light ? 'vf-speckle-light' : 'vf-speckle-dark'}
                      cx={s.cx}
                      cy={s.cy}
                      r={s.r}
                    />
                  ))}
                </g>
                {/* Luz quente filtrada nas clareiras + vaga-lumes discretos */}
                <g aria-hidden="true">
                  {glows.map((pin, gi) => (
                    <g key={pin.id}>
                      <ellipse
                        className="vf-clearing-pool"
                        cx={sx(pin.pos[0])}
                        cy={sy(pin.pos[1])}
                        rx="46"
                        ry="36"
                      />
                      <ellipse
                        className="vf-clearing-glow"
                        cx={sx(pin.pos[0])}
                        cy={sy(pin.pos[1])}
                        rx="60"
                        ry="48"
                        style={{ animationDelay: `${gi * 0.9}s` }}
                      />
                      {Array.from({ length: 4 }, (_, fi) => (
                        <circle
                          key={fi}
                          className="vf-firefly"
                          cx={sx(pin.pos[0]) + (hash(gi, fi, 31) - 0.5) * 74}
                          cy={sy(pin.pos[1]) + (hash(fi, gi, 37) - 0.5) * 58}
                          r="2.1"
                          style={{
                            animationDelay: `${hash(gi, fi, 41) * 6}s`,
                            '--vf-dx': `${(hash(gi, fi, 43) - 0.5) * 26}px`,
                            '--vf-dy': `${-6 - hash(fi, gi, 47) * 14}px`,
                          }}
                        />
                      ))}
                    </g>
                  ))}
                </g>
                {/* Feixes de luz atravessando as copas */}
                <g className="vf-beams" aria-hidden="true">
                  <polygon points="120,0 300,0 520,1000 300,1000" />
                  <polygon points="520,0 640,0 860,1000 720,1000" />
                  <polygon points="820,0 920,0 1000,620 1000,1000 940,1000" />
                </g>
                {/* Cogumelos pintados na Roda dos Cogumelos (sublocal real) */}
                <g aria-hidden="true">
                  {areaPins
                    .filter((pin) => pin.id === 'vfo_cogumelos')
                    .flatMap((pin) =>
                      Array.from({ length: 7 }, (_, mi) => {
                        const mx = sx(pin.pos[0]) + (hash(mi, 3, 61) - 0.5) * 64;
                        const my = sy(pin.pos[1]) + (hash(3, mi, 67) - 0.5) * 48;
                        const ms = 0.7 + hash(mi, 9, 71) * 0.7;
                        return (
                          <g
                            key={mi}
                            transform={`translate(${mx.toFixed(1)} ${my.toFixed(1)}) scale(${ms.toFixed(2)})`}
                          >
                            <rect x="-1.6" y="0" width="3.2" height="6" rx="1.4" fill="#f2e4c4" />
                            <path d="M -6 1 Q 0 -8 6 1 Z" fill="#c94f38" />
                            <circle cx="-2.2" cy="-2.6" r="1.1" fill="#f7ead0" />
                            <circle cx="2" cy="-3.4" r="0.9" fill="#f7ead0" />
                          </g>
                        );
                      }),
                    )}
                </g>
                {/* Pincelada e grão de papel sobre a pintura inteira */}
                <rect
                  className="vf-brush-overlay"
                  x={sx(ab.minX)}
                  y={sy(ab.minZ)}
                  width={((ab.maxX - ab.minX) / W) * 1000}
                  height={((ab.maxZ - ab.minZ) / H) * 1000}
                  aria-hidden="true"
                />
                <rect
                  className="vf-paper-overlay"
                  x={sx(ab.minX)}
                  y={sy(ab.minZ)}
                  width={((ab.maxX - ab.minX) / W) * 1000}
                  height={((ab.maxZ - ab.minZ) / H) * 1000}
                  filter="url(#vf-paper)"
                  aria-hidden="true"
                />
                <rect
                  className="vf-vignette"
                  x={sx(ab.minX)}
                  y={sy(ab.minZ)}
                  width={((ab.maxX - ab.minX) / W) * 1000}
                  height={((ab.maxZ - ab.minZ) / H) * 1000}
                  aria-hidden="true"
                />
              </svg>
            </div>
            <span className="vf-area-label" aria-hidden="true">
              <small>Floresta de Viridian · área</small>
              <strong>{area.label}</strong>
            </span>
            <span className="vf-north" aria-hidden="true">
              N ↑
            </span>
            {areaPins
              .filter((pin) => layers.has(pin.category))
              .map((pin) => {
                const Icon = pinIcon[pin.category];
                const active = pin.id === selected.id && !areaTable;
                const left = ((pin.pos[0] - ab.minX) / (ab.maxX - ab.minX)) * 100;
                return (
                  <button
                    key={pin.id}
                    type="button"
                    className={`vf-pin vf-pin-${pin.category} ${active ? 'active' : ''}`}
                    style={{
                      left: `${left}%`,
                      top: `${((pin.pos[1] - ab.minZ) / (ab.maxZ - ab.minZ)) * 100}%`,
                    }}
                    title={pin.pt ? `${pin.name} · ${pin.pt}` : pin.name}
                    aria-label={`Ver ${pin.name}${pin.pt ? ` (${pin.pt})` : ''}`}
                    aria-pressed={active}
                    onClick={() => {
                      setSelectedId(pin.id);
                      setAreaTable(null);
                    }}
                  >
                    <Icon size={12} aria-hidden="true" />
                    {pin.category === 'sublocal' && (
                      <span className={`vf-pin-label ${left > 62 ? 'vf-pin-label-left' : ''}`}>
                        {pin.pt ?? pin.name}
                      </span>
                    )}
                  </button>
                );
              })}
          </div>
          <div className="vf-areas" role="group" aria-label="Encontros por subárea">
            <span>Encontros por subárea:</span>
            {area.tables.map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={tableId === id}
                onClick={() => setAreaTable(id)}
              >
                {TABLE_LABELS[id] ?? data.tables[id].area}
              </button>
            ))}
          </div>
          <article className="vf-detail" aria-live="polite">
            <strong>
              {areaTable && table ? (TABLE_LABELS[tableId] ?? table.area) : selected.name}
              {!areaTable && selected.pt ? <small> · {selected.pt}</small> : null}
            </strong>
            {!areaTable && (
              <>
                <span className="vf-detail-zone">
                  {area.label} · X {selected.pos[0]} · Z {selected.pos[1]}
                </span>
                <p>{selected.detail}</p>
              </>
            )}
            <EncounterList table={table} classPrefix="vf" />
          </article>
        </>
      )}
    </section>
  );
}
