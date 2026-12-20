import { useMemo, useState } from 'react';
import { DoorOpen, Leaf, MapPin, Package, Sparkles, Swords, User } from 'lucide-react';
import data from '../data/viridian-forest-inner.json' with { type: 'json' };
import './ViridianForestInnerMap.css';

// Mapa interno da Floresta de Viridian (+ faixa do Bosque Antigo com a
// Deer Glade), desenhado das coordenadas reais do PUE 1.0.9
// (data/minimap.json e data/maps/*.json do jogo). Nada aqui é posição
// inventada: caminhos, grama alta, árvores, paredes e pinos vêm dos arquivos.
const { bounds } = data;
const W = bounds.maxX - bounds.minX;
const H = bounds.maxZ - bounds.minZ;
const sx = (x) => ((x - bounds.minX) / W) * 1000;
const sy = (z) => ((z - bounds.minZ) / H) * 1000;
const rect = ([x, z, w, h], key, className) => (
  <rect
    key={key}
    className={className}
    x={sx(x)}
    y={sy(z)}
    width={(w / W) * 1000}
    height={(h / H) * 1000}
    rx="4"
  />
);

const LAYERS = [
  { id: 'sublocal', label: 'Sublocais e clareiras', Icon: Sparkles },
  { id: 'item', label: 'Itens', Icon: Package },
  { id: 'trainer', label: 'Treinadores', Icon: Swords },
  { id: 'npc', label: 'NPCs', Icon: User },
  { id: 'entrance', label: 'Entradas', Icon: DoorOpen },
  { id: 'grass', label: 'Grama alta', Icon: Leaf },
];
const pinIcon = Object.fromEntries(LAYERS.map(({ id, Icon }) => [id, Icon]));
const periodLabel = { day: 'Dia', night: 'Noite', any: 'Dia e noite' };

function Geometry({ zone, showGrass }) {
  return (
    <g>
      {zone.ground.map((r, i) => rect(r, `g${i}`, 'vf-ground'))}
      {zone.water.map((r, i) => rect(r, `w${i}`, 'vf-water'))}
      {zone.paths.map((r, i) => rect(r, `p${i}`, 'vf-path'))}
      {showGrass && zone.grass.map((r, i) => rect(r, `gr${i}`, 'vf-grass'))}
      {zone.walls.map((r, i) => rect(r, `wa${i}`, 'vf-wall'))}
      {zone.buildings.map((r, i) => rect(r, `b${i}`, 'vf-building'))}
      {zone.trees.map(([x, z], i) => (
        <circle key={`t${i}`} className="vf-tree" cx={sx(x)} cy={sy(z)} r="7" />
      ))}
      {zone.flowers.map(([x, z], i) => (
        <circle key={`f${i}`} className="vf-flower" cx={sx(x)} cy={sy(z)} r="3" />
      ))}
    </g>
  );
}

export default function ViridianForestInnerMap() {
  const [layers, setLayers] = useState(() => new Set(LAYERS.map(({ id }) => id)));
  const [selectedId, setSelectedId] = useState('deer-glade');
  const [areaTable, setAreaTable] = useState(null);
  const selected = data.pins.find((pin) => pin.id === selectedId) ?? data.pins[0];
  const tableId = areaTable ?? selected.table;
  const table = tableId ? data.tables[tableId] : null;
  const counts = useMemo(() => {
    const map = {};
    for (const pin of data.pins) map[pin.category] = (map[pin.category] ?? 0) + 1;
    return map;
  }, []);
  const toggle = (id) =>
    setLayers((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const strip = data.oldWoodsStrip;

  return (
    <section className="vf-inner" aria-label="Mapa interno da Floresta de Viridian">
      <div className="vf-inner-heading">
        <h4>
          <MapPin size={15} aria-hidden="true" /> Mapa interno
        </h4>
        <span>Dados do jogo · {data.version}</span>
      </div>
      <p className="vf-inner-intro">
        A floresta por dentro, desenhada das coordenadas do jogo: clareiras secretas, itens,
        treinadores e a faixa do Bosque Antigo ao norte, com a Deer Glade (Clareira dos Cervos).
        Toque num pino para ver o que há ali.
      </p>
      <div className="vf-layers" role="group" aria-label="Camadas do mapa interno">
        {LAYERS.map(({ id, label, Icon }) => (
          <button key={id} type="button" aria-pressed={layers.has(id)} onClick={() => toggle(id)}>
            <Icon size={13} aria-hidden="true" /> {label}
            {counts[id] ? <small>{counts[id]}</small> : null}
          </button>
        ))}
      </div>
      <div className="vf-map-wrap">
        <svg
          className="vf-map"
          viewBox="0 0 1000 1000"
          preserveAspectRatio="none"
          role="img"
          aria-label="Desenho interno da Floresta de Viridian e da faixa do Bosque Antigo"
        >
          <Geometry zone={data.forest} showGrass={layers.has('grass')} />
          <Geometry zone={data.oldWoods} showGrass={layers.has('grass')} />
          <rect
            className="vf-strip"
            x={sx(strip.minX)}
            y={sy(strip.minZ)}
            width={((strip.maxX - strip.minX) / W) * 1000}
            height={((strip.maxZ - strip.minZ) / H) * 1000}
          />
          <line
            className="vf-boundary"
            x1={sx(strip.minX)}
            x2={sx(strip.maxX)}
            y1={sy(strip.maxZ)}
            y2={sy(strip.maxZ)}
          />
        </svg>
        <span className="vf-zone-label vf-zone-old" aria-hidden="true">
          Bosque Antigo
        </span>
        <span className="vf-zone-label vf-zone-west" aria-hidden="true">
          West Woods
        </span>
        <span className="vf-north" aria-hidden="true">
          N ↑
        </span>
        {data.pins
          .filter((pin) => layers.has(pin.category))
          .map((pin) => {
            const Icon = pinIcon[pin.category];
            const active = pin.id === selected.id && !areaTable;
            return (
              <button
                key={pin.id}
                type="button"
                className={`vf-pin vf-pin-${pin.category} ${active ? 'active' : ''}`}
                style={{
                  left: `${((pin.pos[0] - bounds.minX) / W) * 100}%`,
                  top: `${((pin.pos[1] - bounds.minZ) / H) * 100}%`,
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
                  <span className={`vf-pin-label ${pin.pos[0] > -30 ? 'vf-pin-label-left' : ''}`}>
                    {pin.pt ?? pin.name}
                  </span>
                )}
              </button>
            );
          })}
      </div>
      <div className="vf-areas" role="group" aria-label="Encontros por subárea">
        <span>Encontros por subárea:</span>
        {Object.entries(data.tables).map(([id, entry]) => (
          <button
            key={id}
            type="button"
            aria-pressed={tableId === id}
            onClick={() => setAreaTable(id)}
          >
            {entry.area}
          </button>
        ))}
      </div>
      <article className="vf-detail" aria-live="polite">
        <strong>
          {areaTable && table ? table.area : selected.name}
          {!areaTable && selected.pt ? <small> · {selected.pt}</small> : null}
        </strong>
        {!areaTable && (
          <>
            <span className="vf-detail-zone">
              {selected.zone} · X {selected.pos[0]} · Z {selected.pos[1]}
            </span>
            <p>{selected.detail}</p>
          </>
        )}
        {table && (
          <ul className="vf-encounters">
            {table.entries.map((entry, i) => (
              <li key={`${entry.species}-${entry.time}-${i}`}>
                <strong>{entry.species}</strong>
                <span>
                  nv. {entry.min}–{entry.max}
                </span>
                <span>{periodLabel[entry.time] ?? entry.time}</span>
                <span>peso {entry.weight}</span>
                {entry.behaviour === 'aggressive' && <span>agressivo</span>}
              </li>
            ))}
          </ul>
        )}
        {table && (
          <p className="vf-weight-note">
            Peso é o valor do slot na tabela do jogo, dentro da faixa do horário — não é porcentagem
            direta.
          </p>
        )}
      </article>
      <p className="vf-inner-note">
        A faixa do Bosque Antigo mostra só a parte sul, até a Deer Glade; Shrine of Years e Fallen
        Giant ficam mais ao norte e entram quando o Bosque Antigo ganhar o mapa interno dele.
      </p>
    </section>
  );
}
