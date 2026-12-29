import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, MapPin, Minus, Package, Plus } from 'lucide-react';
import { BASE } from './assetPath.js';
import sizes from './data/atlas-map-sizes.json';
import projectedPins from './data/atlas-projected-pins.json';
import { useMapScrollZoom } from './useMapScrollZoom.js';
import PinItemArt, { isHiddenItemPin } from './components/PinItemArt.jsx';

const variants = {
  forest: [
    { id: 'viridian_forest', label: 'Floresta de Viridian' },
    { id: 'viridian_old_woods', label: 'Bosque Antigo' },
  ],
  safari: [
    { id: 'safari_zone', label: 'Zona Safari' },
    { id: 'safari_vale', label: 'Safari Vale' },
  ],
  pallet: [
    { id: 'pallet_town', label: 'Pallet Town' },
    { id: 'pallet_woods', label: 'Bosque de Pallet' },
  ],
};

const floor = (id, label, floorId = label.toLowerCase()) => ({ id, label, floorId });
const floors = (prefix, labels) => labels.map((label) => floor(prefix + label, label));

const interiors = {
  seafoam: [
    ...floors('Seafoam', ['1F', 'B1F', 'B2F', 'B3F', 'B4F']),
    floor('SeafoamNest', 'Ninho do Articuno', 'nest'),
  ],
  volcano: [
    floor('VolcanoEntry', 'Entrada', 'entrada'),
    floor('VolcanoGallery', 'Galeria', 'galeria'),
    floor('VolcanoNook', 'Toca', 'toca'),
    floor('VolcanoLava', 'Câmara de lava', 'lava'),
    floor('VolcanoMoltres', 'Câmara do Moltres', 'moltres'),
  ],
  tower: floors('PokemonTower', ['1F', '2F', '3F', '4F', '5F', '6F', '7F']),
  power: [floor('PowerPlant', '1F')],
  diglett: [
    floor('DiglettsCaveNorth', 'Entrada N', 'north'),
    floor('DiglettsCave', 'B1F'),
    floor('DiglettsCaveSouth', 'Entrada S', 'south'),
  ],
  victory: floors('VictoryRoad', ['1F', '2F', '3F']),
  'cerulean-cave': [
    ...floors('CeruleanCave', ['1F', '2F', 'B1F']),
    floor('CeruleanCaveDen', 'Covil', 'den'),
  ],
  moon: [
    ...floors('MtMoon', ['1F', 'B1F', 'B2F']),
    floor('MtMoonGrove', 'Bosque do Monte Lua', 'grove'),
    floor('MtMoonOnixDen', 'Toca do Onix', 'den'),
  ],
  rock: floors('RockTunnel', ['1F', 'B1F']),
};

export function localAtlasMaps(destination, point) {
  if (variants[destination]) return variants[destination];
  if (interiors[destination]) return interiors[destination].filter(({ id }) => sizes[id]);
  const id = destination.startsWith('route-') ? destination.replace('-', '_') : point?.id;
  return sizes[id] ? [{ id }] : [];
}

export const atlasMapImage = (id) => BASE + 'maps/hibrido/' + id + '.webp';

const categories = {
  item: 'Itens',
  trainer: 'Treinadores',
  npc: 'NPCs e estáticos',
  building: 'Construções',
  sublocal: 'Sublocais',
  entrance: 'Entradas',
  sign: 'Placas',
};

export default function AtlasLocalMap({
  maps,
  id,
  name,
  headingRef,
  onChange,
  onClose,
  onDetails,
  pins,
}) {
  const [zoom, setZoom] = useState(1);
  const [imageState, setImageState] = useState('loading');
  useEffect(() => {
    if (imageState !== 'failed') return undefined;
    const retry = () => setImageState('loading');
    window.addEventListener('online', retry);
    return () => window.removeEventListener('online', retry);
  }, [imageState]);
  const viewport = useRef(null);
  const scene = useRef(null);
  const anchor = useRef(null);
  const drag = useRef(null);

  function zoomAt(factor, x, y) {
    const next = Math.max(1, Math.min(4, zoom * factor));
    if (next === zoom) return;
    const box = scene.current.getBoundingClientRect();
    anchor.current = { x, y, u: (x - box.left) / box.width, v: (y - box.top) / box.height };
    setZoom(next);
  }
  useMapScrollZoom(viewport, zoomAt);
  useLayoutEffect(() => {
    if (!anchor.current) return;
    const { x, y, u, v } = anchor.current;
    const box = scene.current.getBoundingClientRect();
    viewport.current.scrollBy(box.left + box.width * u - x, box.top + box.height * v - y);
    anchor.current = null;
  }, [zoom]);

  const [selectedPin, setSelectedPin] = useState(null);
  const [category, setCategory] = useState('all');
  const pinIndex = new Map(pins.map((pin) => [pin.id, pin]));
  const markers = (projectedPins[id] ?? []).flatMap((source) => {
    const pin = pinIndex.get(source.id) ?? (source.name ? source : null);
    if (!pin) return [];
    pinIndex.set(pin.id, pin);
    return [{ pin, uv: source.uv }];
  });
  const visiblePins = Array.from(pinIndex.values()).filter(
    (pin) => category === 'all' || pin.category === category,
  );
  const mappedIds = new Set(markers.map(({ pin }) => pin.id));
  const filterCategories = new Set(Array.from(pinIndex.values(), ({ category }) => category));
  const [width, height] = sizes[id];
  return (
    <section
      className="atlas-local"
      aria-labelledby="atlas-local-heading"
      onPointerDown={(event) => event.stopPropagation()}
      onKeyDown={(event) => {
        if (event.key === 'Escape') onClose();
      }}
    >
      <div className="atlas-local-header">
        <button type="button" onClick={onClose}>
          <ArrowLeft size={16} /> Mapa-múndi
        </button>
        <h2 id="atlas-local-heading" ref={headingRef} tabIndex={-1}>
          {maps.find((map) => map.id === id)?.label ?? name}
        </h2>
        <button type="button" onClick={onDetails}>
          Encontros e pontos <ArrowRight size={16} />
        </button>
      </div>
      {maps.length > 1 && (
        <div className="atlas-local-variants" role="group" aria-label="Mapas desta região">
          {maps.map((map) => (
            <button
              key={map.id}
              type="button"
              aria-pressed={map.id === id}
              onClick={() => onChange(map.id)}
            >
              {map.label}
            </button>
          ))}
        </div>
      )}
      <div
        className={`atlas-local-view ${imageState === 'ready' ? '' : 'atlas-local-waiting'}`}
        ref={viewport}
        tabIndex={0}
        aria-label="Mapa local com zoom"
        onPointerDown={(event) => {
          if (event.pointerType !== 'mouse' || event.button !== 0 || event.target.closest('button'))
            return;
          const view = event.currentTarget;
          drag.current = {
            x: event.clientX,
            y: event.clientY,
            left: view.scrollLeft,
            top: view.scrollTop,
          };
          view.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          if (!drag.current) return;
          const { x, y, left, top } = drag.current;
          event.currentTarget.scrollTo(left + x - event.clientX, top + y - event.clientY);
        }}
        onLostPointerCapture={() => {
          drag.current = null;
        }}
      >
        <div
          className="atlas-local-scene"
          ref={scene}
          style={{ '--map-scale': zoom, '--map-ratio': width / height }}
        >
          {imageState !== 'failed' && (
            <img
              src={atlasMapImage(id)}
              width={width}
              height={height}
              alt={maps.find((map) => map.id === id)?.label ?? name}
              draggable="false"
              onLoad={() => setImageState('ready')}
              onError={() => setImageState('failed')}
            />
          )}
          {imageState !== 'ready' && (
            <p className="atlas-local-loading" role="status">
              {imageState === 'failed'
                ? 'Imagem indisponível. Consulte os encontros e pontos.'
                : 'Carregando mapa local…'}
            </p>
          )}
          {imageState === 'ready' &&
            markers
              .filter(({ pin }) => category === 'all' || pin.category === category)
              .map(({ pin, uv }) => {
                const Icon = pin.category === 'item' ? Package : MapPin;
                return (
                  <button
                    key={pin.id}
                    type="button"
                    className={`atlas-local-pin ${isHiddenItemPin(pin) ? 'atlas-local-pin-item-hidden' : ''}`}
                    data-poi={pin.id}
                    style={{ left: `${uv[0] * 100}%`, top: `${uv[1] * 100}%` }}
                    aria-label={pin.pt ?? pin.name}
                    title={pin.pt ?? pin.name}
                    aria-pressed={selectedPin?.id === pin.id}
                    onClick={() => setSelectedPin(selectedPin?.id === pin.id ? null : pin)}
                  >
                    <PinItemArt
                      pin={pin}
                      size={20}
                      className="atlas-local-pin-art"
                      fallback={<Icon size={15} aria-hidden="true" />}
                    />
                  </button>
                );
              })}
        </div>
      </div>
      <div className="atlas-local-controls">
        <button
          type="button"
          aria-label="Afastar mapa local"
          disabled={zoom === 1}
          onClick={() => setZoom(Math.max(1, zoom - 0.5))}
        >
          <Minus size={17} />
        </button>
        <button
          type="button"
          aria-label="Aproximar mapa local"
          disabled={zoom === 4}
          onClick={() => setZoom(Math.min(4, zoom + 0.5))}
        >
          <Plus size={17} />
        </button>
      </div>
      {pinIndex.size > 0 && (
        <details
          className="atlas-local-index"
          onToggle={(event) => {
            if (!event.currentTarget.open) setSelectedPin(null);
          }}
        >
          <summary>Itens e pontos de interesse</summary>
          <label className="atlas-local-filter">
            Filtrar pontos
            <select
              value={category}
              onChange={(event) => {
                setCategory(event.target.value);
                setSelectedPin(null);
              }}
            >
              <option value="all">Todos</option>
              {Object.entries(categories)
                .filter(([key]) => filterCategories.has(key))
                .map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
            </select>
          </label>
          <ul>
            {visiblePins.map((pin) => (
              <li key={pin.id}>
                <button
                  type="button"
                  className={isHiddenItemPin(pin) ? 'atlas-point-hidden' : undefined}
                  onClick={() => setSelectedPin(pin)}
                  aria-pressed={selectedPin === pin}
                >
                  <PinItemArt pin={pin} size={16} className="atlas-local-index-art" />
                  {pin.pt ?? pin.name}
                  {!mappedIds.has(pin.id) && <small> · Só na lista</small>}
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
      {selectedPin && (
        <div className="atlas-local-poi" role="status">
          <strong>
            <PinItemArt
              pin={selectedPin}
              size={18}
              className={`atlas-local-poi-art ${selectedPin.hidden ? 'atlas-local-poi-art-hidden' : ''}`}
            />
            {selectedPin.pt ?? selectedPin.name}
          </strong>
          <p>{selectedPin.detail}</p>
        </div>
      )}
    </section>
  );
}
