import { useMemo, useState } from 'react';
import {
  DoorOpen,
  Footprints,
  Hammer,
  MapPin,
  Package,
  Sparkles,
  Swords,
  User,
} from 'lucide-react';
import './InnerMap.css';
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
                nv. {entry.min}–{entry.max}
              </span>
              <span>{periodLabel[entry.time] ?? entry.time}</span>
              <span>peso {entry.weight}</span>
              {entry.behaviour === 'aggressive' && <span>agressivo</span>}
              {entry.behaviour === 'flee' && <span>foge</span>}
            </li>
          ))}
        </ul>
      ) : null}
      {table.note ? <p className={`${classPrefix}-weight-note`}>{table.note}</p> : null}
      {table.entries.length > 0 ? (
        <p className={`${classPrefix}-weight-note`}>
          Peso é o valor do slot na tabela do jogo, dentro da faixa do horário — não é porcentagem
          direta.
        </p>
      ) : null}
    </>
  );
}

const LAYERS = [
  { id: 'sublocal', label: 'Sublocais', Icon: Sparkles },
  { id: 'item', label: 'Itens', Icon: Package },
  { id: 'trainer', label: 'Treinadores', Icon: Swords },
  { id: 'npc', label: 'NPCs e estáticos', Icon: User },
  { id: 'entrance', label: 'Entradas e escadas', Icon: DoorOpen },
  { id: 'rock', label: 'Pedras quebráveis', Icon: Hammer },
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

function FloorArt({ zone, floor, showHabitat }) {
  const { cols, rows } = floor;
  const height = rows.length;
  const plant = zone.theme === 'plant';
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
          if (!plant && roll > 0.93) crystals.push([x, y, roll]);
          else if (!plant && roll > 0.86) stalagmites.push([x, y, roll]);
          else if (plant && roll > 0.9) rivets.push([x, y]);
        }
        if (cell === '.' && hash(x, y, 31) > 0.82) speckles.push([x, y, hash(y, x, 37)]);
      }
    }
    return { crystals, stalagmites, speckles, rivets };
  }, [rows, cols, height, plant, zone.id]);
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
          <stop offset="0%" stopColor={plant ? '#3d4a52' : '#4a3b31'} />
          <stop offset="58%" stopColor={plant ? '#27333b' : '#2e231c'} />
          <stop offset="100%" stopColor={plant ? '#141d23' : '#17100c'} />
        </radialGradient>
        <radialGradient id={`${uid}-floor`} cx="46%" cy="40%" r="85%">
          <stop offset="0%" stopColor={plant ? '#8fa3a8' : '#a98a63'} />
          <stop offset="58%" stopColor={plant ? '#5f747c' : '#7d6244'} />
          <stop offset="100%" stopColor={plant ? '#3c4e57' : '#54402c'} />
        </radialGradient>
        <radialGradient id={`${uid}-glow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={plant ? '#cfe8ff' : '#ffe9b0'} stopOpacity="0.85" />
          <stop offset="48%" stopColor={plant ? '#7fb6d9' : '#f2c96b'} stopOpacity="0.34" />
          <stop offset="100%" stopColor={plant ? '#7fb6d9' : '#f2c96b'} stopOpacity="0" />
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
        {plant && (
          <pattern id={`${uid}-plates`} width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 0 0 H 20 M 0 0 V 20" stroke="#1d2a31" strokeWidth="1.1" opacity="0.55" />
          </pattern>
        )}
      </defs>
      <rect x="0" y="0" width={cols * 10} height={height * 10} fill={`url(#${uid}-rock)`} />
      {/* Chão andável pintado sobre os tiles reais */}
      <g aria-hidden="true">
        {floorRuns.map(([x, y, w], i) => (
          <rect
            key={`f${i}`}
            className="im-floor-cell"
            x={x * 10 - 1.5}
            y={y * 10 - 1.5}
            width={w * 10 + 3}
            height="13"
            rx="5.5"
            fill={`url(#${uid}-floor)`}
          />
        ))}
        {plant &&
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
        {wallRuns.map(([x, y, w], i) => (
          <rect
            key={`w${i}`}
            className="im-wall-cell"
            x={x * 10 - 1}
            y={y * 10 - 1}
            width={w * 10 + 2}
            height="12"
            rx="5"
          />
        ))}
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

export default function InnerMap({ zone, version }) {
  const [floorId, setFloorId] = useState(zone.defaultFloor ?? zone.floors[0].id);
  const [layers, setLayers] = useState(() => new Set(LAYERS.map(({ id }) => id).filter((id) => id !== 'habitat')));
  const [selectedId, setSelectedId] = useState(zone.defaultPin ?? null);
  const [areaTable, setAreaTable] = useState(null);
  const floor = zone.floors.find((entry) => entry.id === floorId) ?? zone.floors[0];
  const selected = floor.pins.find((pin) => pin.id === selectedId) ?? floor.pins[0] ?? null;
  const tableId = areaTable ?? selected?.table ?? null;
  const table = tableId ? zone.tables[tableId] : null;
  const counts = useMemo(() => {
    const map = {};
    for (const pin of floor.pins) map[pin.category] = (map[pin.category] ?? 0) + 1;
    return map;
  }, [floor]);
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

  return (
    <section className="im-inner" aria-label={`Mapa interno de ${zone.name}`}>
      <div className="im-inner-heading">
        <h4>
          <MapPin size={15} aria-hidden="true" /> Mapa interno
        </h4>
        <span>Dados do jogo · {version}</span>
      </div>
      <p className="im-inner-intro">{zone.intro}</p>
      {zone.floors.length > 1 && (
        <div className="im-floors" role="group" aria-label="Mapa do andar">
          <span>Mapa do andar:</span>
          {zone.floors.map((entry) => (
            <button
              key={entry.id}
              type="button"
              aria-pressed={entry.id === floor.id}
              aria-label={`Ver o mapa do andar ${entry.label}`}
              onClick={() => chooseFloor(entry.id)}
            >
              {entry.label}
              <small>{entry.pins.length} pinos</small>
            </button>
          ))}
        </div>
      )}
      <div className="im-layers" role="group" aria-label="Camadas do mapa interno">
        {LAYERS.filter(({ id }) => id === 'habitat' || counts[id]).map(({ id, label, Icon }) => (
          <button key={id} type="button" aria-pressed={layers.has(id)} onClick={() => toggle(id)}>
            <Icon size={13} aria-hidden="true" /> {label}
            {counts[id] ? <small>{counts[id]}</small> : null}
          </button>
        ))}
      </div>
      <div
        className={`im-map-wrap im-theme-${zone.theme ?? 'cave'}`}
        style={{ aspectRatio: `${floor.cols} / ${floor.rows.length}` }}
      >
        {/* key por andar: cada andar é um mapa inteiro próprio (grade,
            pinos e desenho daquele andar) e a troca anima para ficar
            claro que o desenho mudou. */}
        <div key={floor.id} className="im-floor-stage">
          <FloorArt zone={zone} floor={floor} showHabitat={layers.has('habitat')} />
        </div>
        <span className="im-floor-label" aria-hidden="true">
          <small>
            {zone.name} · Andar
          </small>
          <strong>{floor.label}</strong>
        </span>
        <span className="im-north" aria-hidden="true">
          N ↑
        </span>
        {floor.pins
          .filter((pin) => layers.has(pin.category))
          .map((pin) => {
            const Icon = pinIcon[pin.category] ?? MapPin;
            const active = selected && pin.id === selected.id && !areaTable;
            return (
              <button
                key={pin.id}
                type="button"
                className={`im-pin im-pin-${pin.category} ${active ? 'active' : ''}`}
                style={{
                  left: `${((pin.pos[0] + 0.5) / floor.cols) * 100}%`,
                  top: `${((pin.pos[1] + 0.5) / floor.rows.length) * 100}%`,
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
                {pin.label && (
                  <span
                    className={`im-pin-label ${pin.pos[0] > floor.cols * 0.62 ? 'im-pin-label-left' : ''}`}
                  >
                    {pin.pt ?? pin.name}
                  </span>
                )}
              </button>
            );
          })}
      </div>
      <div className="im-areas" role="group" aria-label="Encontros por andar e área">
        <span>Encontros por andar e área:</span>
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
      <article className="im-detail" aria-live="polite">
        <strong>
          {areaTable && table ? (table.areaPt ?? table.area) : selected?.name}
          {!areaTable && selected?.pt ? <small> · {selected.pt}</small> : null}
        </strong>
        {!areaTable && selected && (
          <>
            <span className="im-detail-zone">
              {floor.label} · tile X {selected.pos[0]} · Y {selected.pos[1]}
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
