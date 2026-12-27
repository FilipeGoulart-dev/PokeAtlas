import { useEffect, useMemo, useRef, useState } from 'react';
import AtlasPointList from './AtlasPointList.jsx';
import { DoorOpen, MapPin, Package, Sparkles, Swords, User } from 'lucide-react';
import data from '../data/viridian-forest-inner.json' with { type: 'json' };
import woodsData from '../data/woods-inner-maps.json' with { type: 'json' };
import './ViridianForestInnerMap.css';
import InnerMap, { EncounterList } from './InnerMap.jsx';

const LAYERS = [
  { id: 'sublocal', label: 'Sublocais e clareiras', Icon: Sparkles },
  { id: 'item', label: 'Itens', Icon: Package },
  { id: 'trainer', label: 'Treinadores', Icon: Swords },
  { id: 'npc', label: 'NPCs', Icon: User },
  { id: 'entrance', label: 'Entradas', Icon: DoorOpen },
];
const pinIcon = Object.fromEntries(LAYERS.map(({ id, Icon }) => [id, Icon]));

const AREAS = [
  {
    id: 'floresta',
    label: 'Floresta de Viridian',
    defaultPin: 'main-forest',
    tables: ['viridian_forest'],
  },
  {
    id: 'bosque-oeste',
    label: 'Bosque Oeste',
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

export default function ViridianForestInnerMap({ highlightTable = null, atlasArt = null }) {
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
  const openArt = atlasArt?.(area.id);

  return (
    <section
      ref={sectionRef}
      className="vf-inner"
      aria-label="Mapa interno da Floresta de Viridian"
    >
      <div className="vf-inner-heading">
        <h4>
          <MapPin size={15} aria-hidden="true" /> Pontos e encontros
        </h4>
        <span>Mapa · {data.version}</span>
      </div>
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
      {openArt && (
        <button type="button" className="atlas-open-art" onClick={openArt}>
          Ver no atlas
        </button>
      )}
      {area.id === 'bosque-antigo' ? (
        <InnerMap
          zone={oldWoodsZone}
          version={woodsData.version}
          embedded
          atlasArt={() => null}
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
          <AtlasPointList
            pins={areaPins}
            layers={layers}
            selectedId={areaTable ? null : selected?.id}
            icons={pinIcon}
            onSelect={(id) => {
              setSelectedId(id);
              setAreaTable(null);
            }}
          />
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
