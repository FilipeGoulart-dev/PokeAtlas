import { useEffect, useMemo, useRef, useState } from 'react';
import {
  MapPin,
  Plus,
  Minus,
  Maximize2,
  RotateCcw,
  ArrowUpRight,
  Mountain,
  Layers,
  Compass,
  Search,
  X,
  Sun,
  Moon,
  Clock,
  Leaf,
  Route,
  MapPinOff,
  ArrowRight,
  CircleDashed,
  Fish,
  Waves,
  Disc3,
  Sparkles,
  ScrollText,
} from 'lucide-react';
import mapPlaces from './data/pue-world-map.json';
import mapPins from './data/map-pins.json' with { type: 'json' };
import { PIN_TYPES, pinTypesFor, pinSummary } from './mapPins.js';
import MapPinLayers from './components/MapPinLayers.jsx';
import ViridianForestInnerMap from './components/ViridianForestInnerMap.jsx';
import InnerMap from './components/InnerMap.jsx';
import caveInnerMaps from './data/cave-inner-maps.json' with { type: 'json' };
import safariInnerMaps from './data/safari-inner-maps.json' with { type: 'json' };
import dungeonInnerMapsA from './data/dungeon-inner-maps-a.json' with { type: 'json' };
import dungeonInnerMapsB from './data/dungeon-inner-maps-b.json' with { type: 'json' };
import routeInnerMaps from './data/route-inner-maps.json' with { type: 'json' };
import cityInnerMaps from './data/city-inner-maps.json' with { type: 'json' };
import viridianInnerMap from './data/viridian-forest-inner.json' with { type: 'json' };
import woodsInnerMaps from './data/woods-inner-maps.json' with { type: 'json' };
import closingInnerMaps from './data/closing-inner-maps.json' with { type: 'json' };
import exploration from './data/pue-exploration.json' with { type: 'json' };
import PokemonSprite from './components/PokemonSprite.jsx';
import Pokeball from './components/Pokeball.jsx';
import locations from './data/pba-locations.js';
import {
  matchesMapName,
  searchMapGroups,
  filterMapRecords,
  missingByGroup,
  encounterMapHref,
} from './kantoMap.js';
import {
  encounterCeilingNote,
  encounterLevelLabel,
  formatChance,
  periodLabels,
} from './locations.js';
import { region, resolveMapEncounter } from './mapRegion.js';
import './captureMap.css';
import './atlasLocal.css';
import './continuousMap.css';
import { continuousAspect, continuousAnchors, layoutContinentalLabels } from './continuousMap.js';
import { useMapScrollZoom } from './useMapScrollZoom.js';
import AtlasLocalMap, { atlasMapImage, localAtlasMaps } from './AtlasLocalMap.jsx';
import './mapPins.css';

// Espaço mínimo do mapa para manter as placas legíveis e separadas em telas menores.
const MIN_MAP_WIDTH = 1000;
const GPS_APPROACH_MS = 520;
const GPS_RETURN_MS = 400;
const coordinateFormat = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 3 });
const formatWorldPosition = ([x, z]) =>
  'X ' + coordinateFormat.format(x) + ' · Z ' + coordinateFormat.format(z);
const routeCount = mapPlaces.filter((place) => place.kind === 'route').length;
const groupsById = new Map(region.groups.map((group) => [group.id, group]));
const destinationsWithMarkers = new Set(mapPlaces.map(({ mapId }) => mapId));
// A Creche pode compartilhar a âncora da Rota 5; mantenha os dois botões acessíveis.
const markerPosition = (place) => {
  if (place.marker) return place.marker;
  if (
    place.id === 'route_5' &&
    mapPlaces.some(
      (other) =>
        other.id !== place.id &&
        other.mapId === place.mapId &&
        other.x === place.x &&
        other.y === place.y,
    )
  )
    return { x: place.x + 0.08, y: place.y };
  return place;
};
const referencesByDestination = new Map();
for (const place of mapPlaces) {
  for (const id of place.nearby ?? []) {
    const references = referencesByDestination.get(id) ?? [];
    references.push(place);
    referencesByDestination.set(id, references);
  }
}

const categoryNames = {
  city: 'Cidade',
  route: 'Rota',
  cave: 'Caverna',
  forest: 'Área natural',
  poi: 'Ponto de interesse',
  league: 'Liga Pokémon',
  unmapped: 'Posição não definida',
};
const iconFor = (node) =>
  node.kind === 'route'
    ? Route
    : node.kind === 'unmapped'
      ? MapPinOff
      : node.kind === 'forest'
        ? Leaf
        : node.kind === 'city'
          ? MapPin
          : Mountain;

// Selos das camadas de cada pino (além dos encontros, que são a base do mapa).
const pinBadgeIcons = {
  fishing: Fish,
  swimmers: Waves,
  tms: Disc3,
  secrets: Sparkles,
  quests: ScrollText,
};
const pinTypeLabel = Object.fromEntries(PIN_TYPES.map(({ id, label }) => [id, label]));

// Selos das camadas dentro da própria plaquinha/pino (faixa inferior da
// peça), para nenhum selo flutuar sobre a plaquinha ou o ponto vizinho.
function MissingBadge({ count }) {
  if (!count) return null;
  return (
    <span className="map-missing-badge" aria-hidden="true">
      {count > 99 ? '99+' : count}
    </span>
  );
}

function PinBadges({ badges, activeType }) {
  if (!badges.length) return null;
  return (
    <span className="map-pin-badges" aria-hidden="true">
      {badges.map((type) => {
        const Icon = pinBadgeIcons[type];
        return (
          <Icon
            key={type}
            size={8}
            className={activeType === type ? 'pin-badge-active' : undefined}
          />
        );
      })}
    </span>
  );
}
const positionedDestinationIds = [...new Set(mapPlaces.map(({ mapId }) => mapId))];
const pinTypesByDestination = new Map(
  positionedDestinationIds.map((id) => [
    id,
    pinTypesFor(mapPins.destinations[id], groupsById.get(id)?.records.length ?? 0),
  ]),
);

// Cobertura do mapeamento interno (lote 14, fechamento): todo destino
// do mapa interativo tem mapa interno, esquema rotulado de interiores
// ou registro rotulado sem posição — nenhum fica silenciosamente sem
// mapa. Pallet Woods segue fora do escopo, por decisão do Filipe.
const innerMapDatasets = [
  caveInnerMaps,
  safariInnerMaps,
  dungeonInnerMapsA,
  dungeonInnerMapsB,
  routeInnerMaps,
  cityInnerMaps,
];
export function innerMapCoverage(id) {
  if (id === 'unmapped') return 'sem posição definida nos dados, rotulado na lista';
  const hasInner = id === 'forest' || innerMapDatasets.some((dataset) => dataset.zones[id]);
  const hasClosing = Boolean(closingInnerMaps.zones[id]);
  if (hasInner && hasClosing) return 'mapa interno + esquema de interiores';
  if (hasInner) return 'mapa interno';
  if (hasClosing) return 'esquema de interiores rotulado';
  return 'sem mapa interno nos dados, rotulado aqui';
}

const pinTypeCounts = Object.fromEntries(
  PIN_TYPES.map(({ id }) => [
    id,
    positionedDestinationIds.filter((destinationId) =>
      pinTypesByDestination.get(destinationId).includes(id),
    ).length,
  ]),
);
// Registros cujos dados não nomeiam um destino posicionado: ficam listados
// como "sem posição no mapa", nunca num pino inventado.
const unmappedEncounterAreas = groupsById.get('unmapped')?.areas ?? [];

export default function WorldMap({
  onGuide,
  onPokemon,
  caught = [],
  captureRoute = '',
  captureTargets = [],
  onAddCaptureTarget,
}) {
  const [initialEncounter] = useState(() => resolveMapEncounter(captureRoute));
  const placeRoute = captureRoute.startsWith('map/place/')
    ? captureRoute.slice('map/place/'.length)
    : '';
  const placeId = placeRoute.split('?')[0];
  const linkedPlace = groupsById.has(placeId) ? placeId : null;
  // Caça Alfa: #map/place/<destino>?alfa=<tabela> destaca a área do campo
  // de manada no mapa interno do destino (quando o dataset tem a área).
  const placeParams = new URLSearchParams(placeRoute.split('?')[1] ?? '');
  const alfaHighlightTable = placeParams.get('alfa');
  const initialMaps = linkedPlace
    ? localAtlasMaps(
        linkedPlace,
        mapPlaces.find((place) => place.mapId === linkedPlace),
      )
    : [];
  const [atlasView, setAtlasView] = useState(() => {
    const id = placeParams.get('atlas');
    if (!id || !initialMaps.some((map) => map.id === id)) return null;
    return { destination: linkedPlace, id };
  });
  const [traveling, setTraveling] = useState(false);
  const atlasHeadingRef = useRef(null);
  const atlasTrip = useRef(null);
  const atlasTimer = useRef(null);
  const atlasOpening = useRef(null);
  const [gpsCue, setGpsCue] = useState(null);
  const initialQuery = captureRoute.startsWith('map/search?')
    ? (new URLSearchParams(captureRoute.slice('map/search?'.length)).get('q') ?? '')
    : '';
  const [focusedEncounter, setFocusedEncounter] = useState(initialEncounter);
  const [selected, setSelected] = useState(
    initialEncounter?.destinationId ?? linkedPlace ?? 'pallet',
  );
  const [selectedMarker, setSelectedMarker] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [continental, setContinental] = useState(true);
  const worldImage = atlasMapImage(continental ? 'world-continuous' : 'world');
  const [failedWorldImage, setFailedWorldImage] = useState(null);
  const worldImageFailed = failedWorldImage === worldImage;
  useEffect(() => {
    if (!worldImageFailed) return undefined;
    const retry = () => setFailedWorldImage(null);
    window.addEventListener('online', retry);
    return () => window.removeEventListener('online', retry);
  }, [worldImageFailed]);
  const worldRatio = continental ? continuousAspect : 16 / 9;
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [drag, setDrag] = useState(null);
  const dragMoved = useRef(false);
  const canvasRef = useRef(null);
  const [stageWidth, setStageWidth] = useState(MIN_MAP_WIDTH);
  const continentalLabels = useMemo(
    () => layoutContinentalLabels(mapPlaces, stageWidth),
    [stageWidth],
  );
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const observer = new ResizeObserver(() =>
      setStageWidth(Math.max(canvas.clientWidth, MIN_MAP_WIDTH)),
    );
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);
  const destinationRef = useRef(null);
  const activeMarkerRef = useRef(null);
  const [query, setQuery] = useState(initialQuery);
  const [layer, setLayer] = useState('all');
  const [period, setPeriod] = useState(initialEncounter?.period ?? 'all');
  const [method, setMethod] = useState('all');
  const [area, setArea] = useState(initialEncounter?.area ?? 'all');
  const [limit, setLimit] = useState(6);
  const [speciesLimit, setSpeciesLimit] = useState(24);
  const [missingOnly, setMissingOnly] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [pinType, setPinType] = useState('all');
  const missing = missingByGroup(region.groups, caught, period);
  const owned = new Set(caught);
  const results = searchMapGroups(region.groups, { query, layer, period, method }).filter(
    (group) => !missingOnly || missing[group.id] > 0,
  );
  const matchingDestinations = new Set(results.map(({ id }) => id));
  const town =
    (atlasView && groupsById.get(atlasView.destination)) ||
    (matchingDestinations.has(selected) && groupsById.get(selected)) ||
    results[0] ||
    groupsById.get(selected);
  const visiblePlaces = mapPlaces.flatMap((entry) => {
    const position = continental && continentalLabels.get(entry.id);
    if (continental && !position) return [];
    const place = continental ? { ...entry, ...position } : entry;
    const matchingNearby =
      place.nearby?.filter(
        (id) => !destinationsWithMarkers.has(id) && matchingDestinations.has(id),
      ) ?? [];
    const target = matchingDestinations.has(place.mapId)
      ? place.mapId
      : matchingNearby.includes(town.id)
        ? town.id
        : matchingNearby[0];
    return target ? [{ ...place, target }] : [];
  });
  const point =
    mapPlaces.find(({ id, mapId }) => id === selectedMarker && mapId === town.id) ??
    mapPlaces.find(({ mapId }) => mapId === town.id);
  const references = referencesByDestination.get(town.id) ?? (point ? [point] : []);
  const related = [
    ...new Set(references.flatMap(({ mapId, nearby }) => [mapId, ...(nearby ?? [])])),
  ]
    .filter((id) => id !== town.id && matchingDestinations.has(id))
    .map((id) => groupsById.get(id));
  const records = filterMapRecords(town.records, {
    period,
    area,
    method,
    query: matchesMapName(town, query) ? '' : query,
  }).filter(
    (record) =>
      (!missingOnly || !owned.has(record.pokemonId)) &&
      (!focusedEncounter || record.pokemonId === focusedEncounter.pokemonId),
  );
  const captureHref =
    focusedEncounter && records.length
      ? encounterMapHref(focusedEncounter.pokemonId, records[0])
      : null;
  const capturePlanned =
    captureHref &&
    captureTargets.some(
      ({ id, href }) => id === focusedEncounter.pokemonId && href === captureHref,
    );
  const previewSpecies = [...new Map(records.map((record) => [record.pokemonId, record])).values()];
  const speciesCount = previewSpecies.length;
  const townSpecies = new Set(filterMapRecords(town.records, { period }).map((e) => e.pokemonId));
  const townMissing = missing[town.id] || 0;
  const townPins = mapPins.destinations[town.id];
  const townPinSummary = pinSummary(townPins);
  const atlasMaps = localAtlasMaps(town.id, point);
  const atlasFloorId = atlasMaps.find(({ id }) => id === atlasView?.id)?.floorId;
  const interiorZone =
    caveInnerMaps.zones[town.id] ??
    dungeonInnerMapsA.zones[town.id] ??
    dungeonInnerMapsB.zones[town.id] ??
    cityInnerMaps.zones[town.id];
  const localAtlasZone = atlasFloorId
    ? interiorZone
    : atlasView?.id === 'viridian_old_woods'
      ? woodsInnerMaps.zones['old-woods']
      : atlasView?.id === 'pallet_woods'
        ? null
        : (safariInnerMaps.zones[atlasView?.id === 'safari_vale' ? 'safari-vale' : town.id] ??
          cityInnerMaps.zones[town.id] ??
          routeInnerMaps.zones[town.id]);
  const atlasPins =
    atlasView?.id === 'viridian_forest'
      ? viridianInnerMap.pins.filter(({ zone }) => zone !== 'Bosque Antigo')
      : (localAtlasZone?.floors
          .filter(({ id }) => !atlasFloorId || id === atlasFloorId)
          .flatMap(({ pins }) => pins ?? []) ?? []);

  function clampPan(x, y, scale = zoom) {
    const canvas = canvasRef.current;
    if (!canvas) return { x, y };
    const width = Math.max(canvas.clientWidth, MIN_MAP_WIDTH) * scale;
    const height = width / worldRatio;
    const maxX = Math.max(0, (width - canvas.clientWidth) / 2);
    const maxY = Math.max(0, (height - canvas.clientHeight) / 2);
    return { x: Math.max(-maxX, Math.min(maxX, x)), y: Math.max(-maxY, Math.min(maxY, y)) };
  }

  const worldPinch = useMapScrollZoom(
    canvasRef,
    (factor, x, y) => {
      const view = canvasRef.current.getBoundingClientRect();
      const next = Math.max(Math.min(0.3, zoom), Math.min(2.2, zoom * factor));
      const ratio = next / zoom;
      const offsetX = x - view.left - view.width / 2;
      const offsetY = y - view.top - view.height / 2;
      setPan(
        clampPan(offsetX - (offsetX - pan.x) * ratio, offsetY - (offsetY - pan.y) * ratio, next),
      );
      setZoom(next);
    },
    !atlasView && !traveling,
  );

  function selectDestination(id, { preview = false, markerId = null } = {}) {
    if (dragMoved.current) {
      dragMoved.current = false;
      return;
    }
    if (atlasView || atlasOpening.current) {
      clearTimeout(atlasTimer.current);
      atlasOpening.current = null;
      if (atlasView) window.history.replaceState(window.history.state, '', `#map/place/${id}`);
      returnToWorld({ restoreFocus: false });
    }
    setSelected(id);
    setFocusedEncounter(null);
    setSelectedMarker(markerId);
    setPreviewOpen(preview);
    setArea('all');
    setLimit(6);
    setSpeciesLimit(24);
  }
  function atlasHref(destination, id) {
    const params = new URLSearchParams({ atlas: id });
    if (destination === linkedPlace && alfaHighlightTable) params.set('alfa', alfaHighlightTable);
    return `#map/place/${destination}?${params}`;
  }

  function openAtlas(place, { requestedId, returnTo } = {}) {
    if (dragMoved.current) return;
    clearTimeout(atlasTimer.current);
    const interruptedTrip = traveling ? atlasTrip.current : null;
    atlasOpening.current = null;
    const maps = localAtlasMaps(place.target, place);
    if (!maps.length) {
      if (traveling) returnToWorld({ restoreFocus: false });
      selectDestination(place.target, { preview: true, markerId: place.id });
      return;
    }
    if (!returnTo) selectDestination(place.target, { markerId: place.id });
    const baseZoom = interruptedTrip?.zoom ?? zoom;
    atlasTrip.current = {
      zoom: baseZoom,
      pan: interruptedTrip?.pan ?? pan,
      markerId: place.id,
      returnTo,
    };
    const canvas = canvasRef.current;
    const stageWidth = Math.max(canvas.clientWidth, MIN_MAP_WIDTH);
    const anchor = continuousAnchors[place.id];
    const marker = continental ? (anchor ?? { x: 0.5, y: 0.5 }) : markerPosition(place);
    const scale = Math.max(baseZoom * (continental ? 1.52 : 1.28), 1.45);
    const id = requestedId ?? (place.id === 'entrance-diglett' ? maps.at(-1).id : maps[0].id);
    const request = { approached: false, imageSettled: false };
    atlasOpening.current = request;
    const opening = () => {
      if (atlasOpening.current !== request) return;
      clearTimeout(atlasTimer.current);
      atlasOpening.current = null;
      setGpsCue(null);
      window.history.pushState({ atlasLocal: true }, '', atlasHref(place.target, id));
      setAtlasView({ destination: place.target, id });
      setTraveling(false);
    };
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      opening();
      return;
    }
    const image = new Image();
    image.src = atlasMapImage(id);
    if (continental) {
      const imageSettled = () => {
        request.imageSettled = true;
        if (request.approached) opening();
      };
      image.decode().then(imageSettled, imageSettled);
      if (anchor) setGpsCue({ anchor, markerId: place.id, name: place.display ?? place.name });
    }
    setTraveling(true);
    setZoom(scale);
    const x = (0.5 - marker.x) * stageWidth * scale;
    const y = ((0.5 - marker.y) * stageWidth * scale) / worldRatio;
    setPan(continental ? { x, y } : clampPan(x, y, scale));
    atlasTimer.current = setTimeout(
      () => {
        request.approached = true;
        if (!continental || request.imageSettled) opening();
        else atlasTimer.current = setTimeout(opening, 135);
      },
      continental ? GPS_APPROACH_MS : 440,
    );
  }

  function returnToWorld({ restoreFocus = true } = {}) {
    clearTimeout(atlasTimer.current);
    atlasOpening.current = null;
    setGpsCue(null);
    const trip = atlasTrip.current;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const overlay =
      continental &&
      restoreFocus &&
      trip &&
      !still &&
      canvasRef.current?.querySelector('.atlas-local');
    if (overlay) {
      const snapshot = overlay.cloneNode(true);
      snapshot.className = 'atlas-local-exit';
      snapshot.setAttribute('aria-hidden', 'true');
      snapshot.removeAttribute('aria-labelledby');
      snapshot.inert = true;
      snapshot.querySelectorAll('[id]').forEach((node) => node.removeAttribute('id'));
      overlay.parentElement.append(snapshot);
      const scrolled = overlay.querySelector('.atlas-local-view');
      snapshot.querySelector('.atlas-local-view').scrollTo(scrolled.scrollLeft, scrolled.scrollTop);
      snapshot
        .animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' })
        .finished.then(
          () => snapshot.remove(),
          () => snapshot.remove(),
        );
    }
    setAtlasView(null);
    setTraveling(Boolean(trip && !still));
    setZoom(trip?.zoom ?? 1);
    setPan(trip?.pan ?? { x: 0, y: 0 });
    atlasTimer.current = setTimeout(
      () => {
        setTraveling(false);
        if (!restoreFocus) return;
        const marker = trip && canvasRef.current?.querySelector(`[data-place="${trip.markerId}"]`);
        if (trip?.returnTo?.isConnected) {
          trip.returnTo.scrollIntoView({ block: 'nearest' });
          trip.returnTo.focus({ preventScroll: true });
        } else {
          (marker ?? activeMarkerRef.current)?.focus({ preventScroll: true });
        }
      },
      trip && !still ? (continental ? GPS_RETURN_MS : 460) : 0,
    );
  }

  function closeAtlas() {
    if (window.history.state?.atlasLocal) {
      window.history.back();
      return;
    }
    window.history.replaceState(null, '', '#map');
    returnToWorld();
  }

  useEffect(() => {
    function onBack() {
      if (!window.history.state?.atlasLocal && (atlasView || atlasOpening.current)) returnToWorld();
    }
    function onEscape(event) {
      if (event.key === 'Escape' && atlasOpening.current) {
        event.preventDefault();
        returnToWorld();
      }
    }
    window.addEventListener('popstate', onBack);
    window.addEventListener('keydown', onEscape);
    return () => {
      window.removeEventListener('popstate', onBack);
      window.removeEventListener('keydown', onEscape);
    };
  }, [atlasView, continental]);

  useEffect(() => {
    if (atlasView) atlasHeadingRef.current?.focus({ preventScroll: true });
  }, [atlasView]);
  useEffect(
    () => () => {
      clearTimeout(atlasTimer.current);
      atlasOpening.current = null;
    },
    [],
  );

  function selectAtlasVariant(id) {
    window.history.replaceState(window.history.state, '', atlasHref(atlasView.destination, id));
    setAtlasView({ ...atlasView, id });
  }

  function openFromDetails(id, event) {
    if (!point || !atlasMaps.some((map) => map.id === id)) return;
    canvasRef.current?.scrollIntoView({ block: 'start' });
    if (atlasView?.destination === town.id) {
      selectAtlasVariant(id);
      atlasHeadingRef.current?.focus({ preventScroll: true });
      return;
    }
    openAtlas({ ...point, target: town.id }, { requestedId: id, returnTo: event.currentTarget });
  }

  function artForFloor(zone, floor) {
    if (zone.id === 'safari-vale') return (event) => openFromDetails('safari_vale', event);
    if (zone.id !== town.id || floor.interior) return null;
    const map =
      atlasMaps.find(({ floorId }) => floorId === floor.id) ??
      atlasMaps.find(({ floorId }) => !floorId);
    return map ? (event) => openFromDetails(map.id, event) : null;
  }

  function closePreview() {
    setPreviewOpen(false);
    activeMarkerRef.current?.focus({ preventScroll: true });
  }
  // Esc fecha o painel do pino e devolve o foco ao marcador.
  useEffect(() => {
    if (!previewOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') closePreview();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewOpen]);
  // Keep keyboard-focused markers visible inside the clipped, pannable viewport.
  function revealFocusedMarker(event) {
    const button = event.currentTarget;
    const stage = button.offsetParent;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;
    const margin = 12;
    const extent = [
      {
        view: canvas.clientWidth,
        stage: stage.clientWidth,
        anchor: parseFloat(button.style.left) / 100,
        size: button.offsetWidth,
      },
      {
        view: canvas.clientHeight,
        stage: stage.clientHeight,
        anchor: parseFloat(button.style.top) / 100,
        size: button.offsetHeight,
      },
    ];
    setPan((current) => {
      const [x, y] = extent.map(({ view, stage: length, anchor, size }, index) => {
        const panOffset = index === 0 ? current.x : current.y;
        const center = view / 2 + (anchor - 0.5) * length * zoom + panOffset;
        const half = (size * zoom) / 2;
        return panOffset + Math.max(margin + half, Math.min(view - margin - half, center)) - center;
      });
      return clampPan(x, y);
    });
  }
  useEffect(() => {
    if (results.length && !results.some((t) => t.id === selected)) selectDestination(results[0].id);
  }, [query, layer, period, method, selected, missingOnly]);
  useEffect(() => {
    setLimit(6);
    setSpeciesLimit(24);
  }, [query, period, area, method, missingOnly]);
  useEffect(() => {
    const keepMapInBounds = () => {
      if (!traveling) setPan(({ x, y }) => clampPan(x, y));
    };
    keepMapInBounds();
    window.addEventListener('resize', keepMapInBounds);
    return () => window.removeEventListener('resize', keepMapInBounds);
  }, [zoom, worldRatio, traveling]);
  useEffect(() => {
    if (!initialEncounter && !linkedPlace) return;
    const frame = requestAnimationFrame(() => {
      const marker = activeMarkerRef.current?.getBoundingClientRect();
      const canvas = canvasRef.current?.getBoundingClientRect();
      if (marker && canvas) {
        setPan(
          clampPan(
            canvas.left + canvas.width / 2 - marker.left - marker.width / 2,
            canvas.top + canvas.height / 2 - marker.top - marker.height / 2,
          ),
        );
      }
      if (atlasView) {
        canvasRef.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
        return;
      }
      destinationRef.current?.focus({ preventScroll: true });
      destinationRef.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
    });
    return () => cancelAnimationFrame(frame);
  }, [initialEncounter, linkedPlace]);

  function showFocusedMarker() {
    activeMarkerRef.current?.focus({ preventScroll: true });
    canvasRef.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
  }

  function clearFilters() {
    setFocusedEncounter(null);
    setQuery('');
    setLayer('all');
    setPeriod('all');
    setMethod('all');
    setArea('all');
    setMissingOnly(false);
    setPinType('all');
  }
  function resetView() {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }
  function fitView() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const width = Math.max(canvas.clientWidth, MIN_MAP_WIDTH);
    const height = width / worldRatio;
    setZoom(Math.min(1, canvas.clientWidth / width, canvas.clientHeight / height));
    setPan({ x: 0, y: 0 });
  }

  const worldControls = (
    <div
      className={`map-zoom ${continental ? 'atlas-world-controls' : ''}`}
      hidden={Boolean(atlasView)}
    >
      <button
        aria-label="Aproximar mapa"
        disabled={zoom >= 2.2}
        onClick={() => setZoom((z) => Math.min(2.2, +(z + 0.15).toFixed(2)))}
      >
        <Plus size={17} />
      </button>
      <button
        aria-label="Afastar mapa"
        disabled={zoom <= 0.3}
        onClick={() => setZoom((z) => Math.max(0.3, +(z - 0.15).toFixed(2)))}
      >
        <Minus size={17} />
      </button>
      <button aria-label="Ver mapa inteiro" title="Ver mapa inteiro" onClick={fitView}>
        <Maximize2 size={15} />
      </button>
      <button aria-label="Restaurar visão" onClick={resetView}>
        <RotateCcw size={15} />
      </button>
    </div>
  );

  return (
    <section className="map-page">
      <div className="page-title">
        <div>
          <div className="eyebrow">EXPLORE CADA CAMINHO</div>
          <h1>Seu próximo destino.</h1>
          <p>Consulte os encontros e eventos do mapa do PUE.</p>
        </div>
        <span className="reference-chip">
          <Compass size={14} /> Encontros · dados do jogo
        </span>
      </div>
      <div className="region-overview">
        <div>
          <span className="region-mark">
            <MapPin size={21} />
          </span>
          <div>
            <strong>Um mapa. Muitas descobertas.</strong>
            <p>Selecione uma cidade, rota ou ponto de interesse.</p>
          </div>
        </div>
        <div className="region-totals">
          <span>
            <strong>{region.areaCount}</strong> áreas
          </span>
          <span>
            <strong>{routeCount}</strong> rotas
          </span>
          <span>
            <strong>{region.recordCount.toLocaleString('pt-BR')}</strong> registros
          </span>
        </div>
      </div>
      <div className="region-filters" role="group" aria-label="Filtros de destino e encontros">
        <label className="search-box">
          <Search size={17} />
          <input
            aria-label="Buscar no mapa"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Pokémon, local, método ou número…"
          />
          {query && (
            <button aria-label="Limpar busca do mapa" onClick={() => setQuery('')}>
              <X size={14} />
            </button>
          )}
        </label>
        <select
          aria-label="Filtrar pontos do mapa"
          value={layer}
          onChange={(e) => setLayer(e.target.value)}
        >
          <option value="all">Todos os destinos</option>
          <option value="cities">Cidades e vilas</option>
          <option value="routes">Rotas</option>
          <option value="points">Pontos de interesse</option>
        </select>
        <select
          aria-label="Horário dos encontros no mapa"
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
        >
          <option value="all">Todos os horários</option>
          <option value="dia">Dia</option>
          <option value="noite">Noite</option>
        </select>
        <select
          aria-label="Método de encontro"
          value={method}
          onChange={(event) => setMethod(event.target.value)}
        >
          <option value="all">Todos os métodos</option>
          <option value="fishing">Pesca</option>
          <option value="water">Nado ou mergulho</option>
          <option value="horde">Manada</option>
          <option value="event">Eventos e encontros fixos</option>
          <option value="other">Outros ou múltiplos métodos</option>
        </select>
        <label className={`missing-toggle ${missingOnly ? 'active' : ''}`}>
          <input
            type="checkbox"
            checked={missingOnly}
            onChange={(e) => setMissingOnly(e.target.checked)}
          />
          <CircleDashed size={15} />
          Só o que falta capturar
        </label>
      </div>
      <div className="pin-type-filters" role="group" aria-label="Filtrar pinos do mapa por tipo">
        <button type="button" aria-pressed={pinType === 'all'} onClick={() => setPinType('all')}>
          Todos os pinos <small>{positionedDestinationIds.length} lugares</small>
        </button>
        {PIN_TYPES.map(({ id, label }) => {
          const Icon = pinBadgeIcons[id];
          return (
            <button
              key={id}
              type="button"
              aria-pressed={pinType === id}
              onClick={() => setPinType(pinType === id ? 'all' : id)}
            >
              {Icon && <Icon size={13} aria-hidden="true" />}
              {label} <small>{pinTypeCounts[id]} lugares</small>
            </button>
          );
        })}
      </div>
      <div className="map-workspace">
        <div className="map-main">
          <div className="map-toolbar">
            <span className="map-drag-hint">
              <Layers size={14} /> Mapa 3D de Kanto · arraste para explorar os destinos
            </span>
            <button
              type="button"
              className="atlas-map-compare"
              aria-pressed={!continental}
              onClick={() => {
                if (atlasOpening.current) returnToWorld({ restoreFocus: false });
                setContinental(!continental);
                resetView();
              }}
            >
              Mapa publicado
            </button>
          </div>
          <div
            className={`map-canvas atlas-world ${continental ? 'atlas-continental' : ''} ${gpsCue ? 'atlas-gps-approach' : 'atlas-gps-return'} ${drag?.captured ? 'dragging' : ''} ${traveling ? 'atlas-travel' : ''} ${atlasView ? 'atlas-local-open' : ''}`}
            ref={canvasRef}
            style={{ '--atlas-world-ratio': worldRatio }}
            onPointerDown={(e) => {
              if (
                atlasView ||
                traveling ||
                !e.isPrimary ||
                e.button !== 0 ||
                e.target.closest('button')
              )
                return;
              dragMoved.current = false;
              setDrag({ x: e.clientX, y: e.clientY, pan, captured: false });
            }}
            onPointerMove={(e) => {
              if (!drag || !e.isPrimary || worldPinch.current) return;
              const dx = e.clientX - drag.x;
              const dy = e.clientY - drag.y;
              if (!drag.captured && Math.hypot(dx, dy) > 4) {
                dragMoved.current = true;
                e.currentTarget.setPointerCapture(e.pointerId);
                setDrag((d) => (d ? { ...d, captured: true } : null));
              }
              if (drag.captured || Math.hypot(dx, dy) > 4) {
                setPan(clampPan(drag.pan.x + dx, drag.pan.y + dy));
              }
            }}
            onPointerUp={() => {
              setDrag(null);
              setTimeout(() => {
                dragMoved.current = false;
              }, 0);
            }}
            onPointerCancel={() => {
              setDrag(null);
              dragMoved.current = false;
            }}
          >
            <div
              className="map-transform"
              inert={Boolean(atlasView)}
              style={{
                '--zoom': zoom,
                '--pan-x': `${pan.x}px`,
                '--pan-y': `${pan.y}px`,
              }}
            >
              <div className="pue-map-stage">
                {!worldImageFailed && (
                  <img
                    src={worldImage}
                    alt="Mapa 3D de Kanto do Pokémon Ultimate Evolved"
                    draggable="false"
                    onError={() => setFailedWorldImage(worldImage)}
                  />
                )}
                {gpsCue && (
                  <div key={gpsCue.markerId} className="atlas-gps-grid" aria-hidden="true" />
                )}
                <svg
                  className="pue-map-leaders"
                  viewBox="0 0 1000 1000"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  {visiblePlaces
                    .filter(
                      (place) =>
                        place.marker &&
                        (!continental ||
                          Math.hypot(place.x - place.marker.x, place.y - place.marker.y) > 0.001),
                    )
                    .map((place) => (
                      <g key={place.id}>
                        <line
                          x1={place.x * 1000}
                          y1={place.y * 1000}
                          x2={place.marker.x * 1000}
                          y2={place.marker.y * 1000}
                        />
                        <circle cx={place.x * 1000} cy={place.y * 1000} r="3" />
                      </g>
                    ))}
                </svg>
                {gpsCue && (
                  <div
                    key={gpsCue.markerId}
                    className="atlas-gps-anchor"
                    aria-hidden="true"
                    style={{ left: `${gpsCue.anchor.x * 100}%`, top: `${gpsCue.anchor.y * 100}%` }}
                  >
                    <span className="atlas-gps-ring" />
                    <span className="atlas-gps-ring atlas-gps-ring-secondary" />
                    <span className="atlas-gps-pin">
                      <MapPin size={19} />
                    </span>
                    <span className="atlas-gps-name">{gpsCue.name}</span>
                  </div>
                )}
                {visiblePlaces.map((place) => {
                  const city = place.kind === 'city' || place.kind === 'town';
                  const route = place.kind === 'route';
                  const marker = markerPosition(place);
                  const active = point ? point.id === place.id : place.target === town.id;
                  const title =
                    place.target === place.mapId
                      ? place.display
                      : `${groupsById.get(place.target).pt} · ${place.display}`;
                  const types = pinTypesByDestination.get(place.target) ?? [];
                  const badges = types.filter((type) => type !== 'encounters');
                  // O selo de faltantes vive no modo "só o que falta capturar":
                  // fora dele, some da plaquinha para não poluir o mapa nem
                  // quebrar o layout sem sobreposições dos marcadores.
                  const missingCount = missingOnly ? (missing[place.target] ?? 0) : 0;
                  const filteredOut = pinType !== 'all' && !types.includes(pinType);
                  return (
                    <button
                      key={place.id}
                      type="button"
                      data-place={place.id}
                      className={`pue-map-marker ${city ? 'city' : route ? 'route' : 'poi'} ${active ? 'selected' : ''} ${filteredOut ? 'pin-filtered-out' : ''} ${gpsCue?.markerId === place.id ? 'atlas-gps-source' : ''}`}
                      style={{ left: `${marker.x * 100}%`, top: `${marker.y * 100}%` }}
                      title={
                        types.length
                          ? `${title} · ${types.map((type) => pinTypeLabel[type]).join(' · ')}`
                          : title
                      }
                      aria-label={`Abrir ${title}`}
                      aria-pressed={active}
                      ref={active ? activeMarkerRef : undefined}
                      onFocus={revealFocusedMarker}
                      onClick={() => openAtlas(place)}
                    >
                      {city ? (
                        <span className="pue-map-plaque">
                          <span className="pue-plaque-emblem">
                            <Pokeball size={15} />
                          </span>
                          <span className="pue-plaque-label">
                            <small>
                              {place.mapId === 'cinnabar'
                                ? 'ILHA'
                                : place.mapId === 'indigo'
                                  ? 'LIGA POKÉMON'
                                  : place.kind === 'town'
                                    ? 'VILA'
                                    : 'CIDADE'}
                            </small>
                            <strong>{place.plaque}</strong>
                            <PinBadges badges={badges} activeType={pinType} />
                            <MissingBadge count={missingCount} />
                          </span>
                        </span>
                      ) : route ? (
                        <span className="pue-route-pin">
                          <span className="pue-route-number">{place.plaque}</span>
                          <PinBadges badges={badges} activeType={pinType} />
                          <MissingBadge count={missingCount} />
                        </span>
                      ) : place.entrance ? (
                        <span className="pue-entry-plaque">
                          <span className="pue-entry-label">
                            <MapPin size={11} aria-hidden="true" />
                            {place.plaque}
                          </span>
                          <PinBadges badges={badges} activeType={pinType} />
                          <MissingBadge count={missingCount} />
                        </span>
                      ) : (
                        <span className="pue-poi-pin">
                          <MapPin size={12} />
                          <PinBadges badges={badges} activeType={pinType} />
                          <MissingBadge count={missingCount} />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>{' '}
            </div>
            {!results.length && (
              <div className="map-no-results">
                <Search size={22} />
                <strong>Nenhum destino encontrado</strong>
                <button onClick={clearFilters}>Limpar filtros</button>
              </div>
            )}
            {previewOpen && (
              <section
                className="map-encounter-preview"
                aria-label={`Pokémon em ${town.name}`}
                onPointerDown={(event) => event.stopPropagation()}
              >
                <div className="map-preview-heading">
                  <div>
                    <span>POKÉMON NO LOCAL</span>
                    <strong>{town.name}</strong>
                  </div>
                  <button aria-label="Fechar lista de Pokémon" onClick={closePreview}>
                    <X size={16} />
                  </button>
                </div>
                {previewSpecies.length ? (
                  <>
                    <p>
                      {speciesCount}{' '}
                      {speciesCount === 1 ? 'espécie registrada' : 'espécies registradas'}
                    </p>
                    <div className="map-preview-species">
                      {previewSpecies.slice(0, 6).map((entry) => (
                        <button
                          key={entry.pokemonId}
                          onClick={() => onPokemon?.(entry.pokemonId)}
                          aria-label={`Ver captura de ${entry.pokemonName}`}
                        >
                          <PokemonSprite id={entry.pokemonId} alt="" />
                          <span>{entry.pokemonName}</span>
                        </button>
                      ))}
                    </div>
                  </>
                ) : (
                  <p>
                    {town.records.length
                      ? 'Nenhum encontro corresponde aos filtros.'
                      : 'Sem encontros registrados para este local.'}
                  </p>
                )}
                {townPinSummary.length > 0 && (
                  <ul className="map-preview-layers" aria-label="Também neste lugar">
                    {townPinSummary.map((item) => (
                      <li key={item.id}>{item.label}</li>
                    ))}
                  </ul>
                )}
                <button
                  className="map-preview-more"
                  onClick={() => {
                    setPreviewOpen(false);
                    destinationRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                >
                  Ver lista completa <ArrowRight size={14} />
                </button>
              </section>
            )}
            {atlasView && (
              <AtlasLocalMap
                key={atlasView.id}
                maps={atlasMaps}
                id={atlasView.id}
                name={town.name}
                headingRef={atlasHeadingRef}
                onChange={selectAtlasVariant}
                onClose={closeAtlas}
                onDetails={() => {
                  destinationRef.current?.focus({ preventScroll: true });
                  destinationRef.current?.scrollIntoView({ block: 'start' });
                }}
                pins={[...new Map(atlasPins.map((pin) => [pin.id, pin])).values()]}
              />
            )}
            <span className="map-corner" hidden={Boolean(atlasView)}>
              <span className="live-dot" /> KANTO · MAPA 3D · PUE
            </span>
            {!continental && worldControls}
          </div>
          {worldImageFailed && !atlasView && (
            <p className="map-drag-hint" role="status">
              Imagem do mapa indisponível. Selecione um destino na lista.
            </p>
          )}
          {continental && !atlasView && worldControls}
          <div className="map-legend">
            <span>
              <i className="legend-city" /> Cidades
            </span>
            <span>
              <i className="legend-route-number">1</i> Rotas
            </span>
            <span>
              <i className="legend-poi" /> Pontos de interesse
            </span>
            {PIN_TYPES.filter(({ id }) => pinBadgeIcons[id]).map(({ id, label }) => {
              const Icon = pinBadgeIcons[id];
              return (
                <span key={id}>
                  <i className="legend-pin-badge">
                    <Icon size={10} aria-hidden="true" />
                  </i>{' '}
                  {label}
                </span>
              );
            })}
          </div>
          <div className="map-selected-destination">
            <div>
              <span>DESTINO SELECIONADO</span>
              <strong>{town.name}</strong>
              <small>
                {speciesCount} {speciesCount === 1 ? 'espécie registrada' : 'espécies registradas'}{' '}
                · {records.length} {records.length === 1 ? 'encontro' : 'encontros'}
              </small>
            </div>
            <button
              onClick={() =>
                destinationRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
            >
              Ver Pokémon e detalhes <ArrowRight size={15} />
            </button>
          </div>
          <p className="map-disclaimer">
            Mapa 3D sem escala. Arraste para explorar. Toque num pino para ver tudo do lugar:
            encontros, pesca, nadadores, TMs, segredos, pedidos e treinadores. As linhas indicam a
            posição aproximada das entradas e dos pontos com plaquinhas deslocadas; lugares sem
            posição conhecida ficam na lista, sem pino inventado.
          </p>
        </div>
        <aside
          className="destination-panel"
          aria-label="Detalhes do destino"
          ref={destinationRef}
          tabIndex={-1}
        >
          {focusedEncounter && (
            <div className="map-capture-context">
              <span className="map-capture-icon">
                <MapPin size={20} aria-hidden="true" />
              </span>
              <div className="map-capture-copy">
                <span>Encontro da Pokédex</span>
                <strong>
                  {focusedEncounter.pokemonName} · {area === 'all' ? town.pt : area}
                </strong>
                {period !== 'all' && <small>{periodLabels[period]}</small>}
              </div>
              <div className="map-capture-actions">
                {captureHref && onAddCaptureTarget && (
                  <button
                    type="button"
                    className="text-button"
                    disabled={capturePlanned}
                    onClick={() => onAddCaptureTarget(focusedEncounter.pokemonId, captureHref)}
                  >
                    {capturePlanned ? 'No roteiro' : 'Salvar no roteiro'}
                  </button>
                )}
                <button type="button" className="text-button" onClick={showFocusedMarker}>
                  Ver ponto no mapa <ArrowUpRight size={14} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="text-button"
                  onClick={() => {
                    setFocusedEncounter(null);
                    destinationRef.current?.focus({ preventScroll: true });
                  }}
                >
                  Mostrar outras espécies
                </button>
              </div>
            </div>
          )}
          <div className="destination-summary">
            <div className="destination-heading">
              <MapPin size={17} />
              <span>{categoryNames[town.kind].toUpperCase()}</span>
            </div>
            <h2>{town.name}</h2>
            <span className="subtle">{town.pt}</span>
            <p className="destination-description">
              {town.kind === 'unmapped' || !town.areas.length
                ? town.desc
                : `${town.areas.length} ${town.areas.length === 1 ? 'área de encontro' : 'áreas de encontro'} neste destino.`}
            </p>
            <p className="destination-coverage">
              <Layers size={14} aria-hidden="true" /> Cobertura do mapeamento:{' '}
              {innerMapCoverage(town.id)}
              {town.id === 'pallet' && ' · Pallet Woods fora do escopo, por decisão do Filipe'}
            </p>
            {exploration.expansions[town.id] && (
              <p className="destination-description">{exploration.expansions[town.id]}</p>
            )}
            {point?.entrance && <p className="destination-description">{point.entrance.hint}</p>}
            {(point?.entrance || point?.landmarks?.length > 0) && (
              <details className="map-reference-pois">
                <summary>Coordenadas no jogo</summary>
                <p>Posições X e Z da extração do PUE.</p>
                <ul>
                  {point.entrance && (
                    <li>
                      {point.display} · {formatWorldPosition(point.entrance.world)}
                    </li>
                  )}
                  {point.landmarks?.map(({ id, name, world }) => (
                    <li key={id}>
                      {name} · {formatWorldPosition(world)}
                    </li>
                  ))}
                </ul>
              </details>
            )}
            {related.length > 0 && (
              <nav className="map-related-destinations" aria-label="Locais vinculados neste ponto">
                {related.map((group) => (
                  <button
                    className="text-button"
                    key={group.id}
                    onClick={() => selectDestination(group.id)}
                  >
                    {group.kind === 'route' ? group.name : group.pt} <ArrowRight size={13} />
                  </button>
                ))}
              </nav>
            )}
            {town.areas.length > 1 && (
              <label className="destination-area-select">
                Área de encontro
                <select
                  aria-label="Área de encontro no destino"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                >
                  <option value="all">Todas as áreas deste destino</option>
                  {town.areas.map((a) => (
                    <option key={a.name} value={a.name}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {townSpecies.size > 0 && (
              <div className={`destination-missing ${townMissing ? '' : 'complete'}`}>
                <span>
                  {townMissing
                    ? `Faltam ${townMissing} de ${townSpecies.size} espécies aqui`
                    : `Você já capturou todas as ${townSpecies.size} espécies daqui!`}
                </span>
                <span className="progress-track" aria-hidden="true">
                  <i
                    style={{
                      width: `${((townSpecies.size - townMissing) / townSpecies.size) * 100}%`,
                    }}
                  />
                </span>
              </div>
            )}
            {town.pois?.length > 0 && (
              <details className="map-reference-pois">
                <summary>Pontos de interesse · guia de referência</summary>
                <ul>
                  {town.pois.map((poi) => (
                    <li key={poi}>{poi}</li>
                  ))}
                </ul>
              </details>
            )}
            {town.chapter && (
              <button
                className="primary-button map-guide-button"
                title="Etapa no guia da jornada"
                onClick={() => onGuide(town.chapter)}
              >
                Ver esta etapa do guia <ArrowUpRight size={15} />
              </button>
            )}
            {locations.source.url ? (
              <a
                className="map-source-link"
                href={locations.source.url}
                target="_blank"
                rel="noreferrer"
              >
                Fonte dos encontros <ArrowUpRight size={11} />
              </a>
            ) : (
              <p className="map-source-link">{locations.source.name}</p>
            )}
          </div>
          <div className="destination-results">
            <div className="destination-encounter-heading">
              <h4>{missingOnly ? 'Ainda não capturados' : 'Pokémon do local'}</h4>
              <span>
                {speciesCount} {speciesCount === 1 ? 'espécie' : 'espécies'}
              </span>
            </div>
            {records.length ? (
              <>
                <div
                  className="destination-species-grid"
                  aria-label={`Pokémon registrados em ${town.name}`}
                >
                  {previewSpecies.slice(0, speciesLimit).map((entry) => (
                    <button
                      key={entry.pokemonId}
                      onClick={() => onPokemon?.(entry.pokemonId)}
                      aria-label={`Ver captura de ${entry.pokemonName}`}
                    >
                      <PokemonSprite id={entry.pokemonId} alt="" />
                      <span>{entry.pokemonName}</span>
                      {owned.has(entry.pokemonId) && <small>Capturado</small>}
                    </button>
                  ))}
                </div>
                {speciesLimit < speciesCount && (
                  <button
                    className="map-more-records"
                    onClick={() => setSpeciesLimit(speciesCount)}
                  >
                    Mostrar todos os {speciesCount} Pokémon <Plus size={13} />
                  </button>
                )}
                <div className="destination-encounter-heading map-records-heading">
                  <h4>Registros de encontro</h4>
                  <span>
                    {records.length} {records.length === 1 ? 'registro' : 'registros'}
                  </span>
                </div>
                <div className="destination-encounters">
                  {records.slice(0, limit).map((e, i) => {
                    const PeriodIcon =
                      e.period === 'dia' ? Sun : e.period === 'noite' ? Moon : Clock;
                    return (
                      <button
                        className="map-encounter"
                        key={`${e.pokemonId}-${e.location}-${e.period}-${i}`}
                        onClick={() => onPokemon?.(e.pokemonId)}
                        aria-label={`Ver captura de ${e.pokemonName} em ${e.location}`}
                      >
                        <PokemonSprite id={e.pokemonId} alt={e.pokemonName} />
                        <span className="map-encounter-copy">
                          <strong>
                            {e.pokemonName}
                            {owned.has(e.pokemonId) && (
                              <span className="map-caught-tag">Capturado</span>
                            )}
                            <ArrowUpRight size={12} />
                          </strong>
                          <small>{e.location}</small>
                          {e.note && <small>{e.note}</small>}
                          <span className="map-encounter-values">
                            <span>{encounterLevelLabel(e)}</span>
                            <b>
                              {e.note
                                ? e.method
                                : e.disguised
                                  ? 'Disfarçado'
                                  : Number.isFinite(e.chance)
                                    ? `${formatChance(e.chance)}${e.estimated ? ' estimada · Coop' : ''}`
                                    : Number.isFinite(e.weight)
                                      ? `Peso ${new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 }).format(e.weight)}`
                                      : ''}
                            </b>
                            {!e.note && (
                              <span title={periodLabels[e.period]}>
                                <PeriodIcon size={10} />
                                {e.period === 'sempre'
                                  ? 'Sempre'
                                  : periodLabels[e.period] || 'Horário não informado'}
                              </span>
                            )}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
                {limit < records.length && (
                  <button className="map-more-records" onClick={() => setLimit((n) => n + 8)}>
                    Mostrar mais encontros ({Math.min(limit, records.length)} de {records.length}){' '}
                    <Plus size={13} />
                  </button>
                )}
              </>
            ) : (
              <div className="map-encounter-empty">
                <Leaf size={20} />
                <p>
                  {missingOnly && town.records.length
                    ? 'Tudo capturado por aqui com estes filtros. Parabéns!'
                    : town.records.length
                      ? 'Nenhum registro corresponde aos filtros.'
                      : 'Nenhum encontro registrado para este destino nas fontes.'}
                </p>
              </div>
            )}
            {records.some(
              (record) => !Number.isFinite(record.chance) && Number.isFinite(record.weight),
            ) && (
              <p className="map-weight-note">
                Nas linhas sem chance fixa (a tabela escala com o time ou depende do clima), Peso é
                o valor do slot de encontro, não uma porcentagem de chance.
              </p>
            )}
            {records.some(({ scalesWithParty }) => scalesWithParty) && (
              <p className="map-weight-note">{encounterCeilingNote}</p>
            )}
            <MapPinLayers entry={townPins} onPokemon={onPokemon} />
            {town.id === 'forest' && (
              <ViridianForestInnerMap
                highlightTable={alfaHighlightTable}
                atlasArt={(area) => (event) =>
                  openFromDetails(
                    area === 'bosque-antigo' ? 'viridian_old_woods' : 'viridian_forest',
                    event,
                  )
                }
              />
            )}
            {caveInnerMaps.zones[town.id] && (
              <InnerMap
                zone={caveInnerMaps.zones[town.id]}
                version={caveInnerMaps.version}
                atlasArt={(floor) => artForFloor(caveInnerMaps.zones[town.id], floor)}
                highlightTable={alfaHighlightTable}
              />
            )}
            {dungeonInnerMapsA.zones[town.id] && (
              <InnerMap
                zone={dungeonInnerMapsA.zones[town.id]}
                version={dungeonInnerMapsA.version}
                atlasArt={(floor) => artForFloor(dungeonInnerMapsA.zones[town.id], floor)}
                highlightTable={alfaHighlightTable}
              />
            )}
            {dungeonInnerMapsB.zones[town.id] && (
              <InnerMap
                zone={dungeonInnerMapsB.zones[town.id]}
                version={dungeonInnerMapsB.version}
                atlasArt={(floor) => artForFloor(dungeonInnerMapsB.zones[town.id], floor)}
                highlightTable={alfaHighlightTable}
              />
            )}
            {routeInnerMaps.zones[town.id] && (
              <InnerMap
                zone={routeInnerMaps.zones[town.id]}
                version={routeInnerMaps.version}
                atlasArt={(floor) => artForFloor(routeInnerMaps.zones[town.id], floor)}
                highlightTable={alfaHighlightTable}
              />
            )}
            {cityInnerMaps.zones[town.id] && (
              <InnerMap
                zone={cityInnerMaps.zones[town.id]}
                version={cityInnerMaps.version}
                atlasArt={(floor) => artForFloor(cityInnerMaps.zones[town.id], floor)}
                highlightTable={alfaHighlightTable}
              />
            )}
            {town.id === 'safari' && (
              <>
                <InnerMap
                  zone={safariInnerMaps.zones.safari}
                  version={safariInnerMaps.version}
                  atlasArt={(floor) => artForFloor(safariInnerMaps.zones['safari'], floor)}
                  highlightTable={alfaHighlightTable}
                />
                <InnerMap
                  zone={safariInnerMaps.zones['safari-vale']}
                  version={safariInnerMaps.version}
                  atlasArt={(floor) => artForFloor(safariInnerMaps.zones['safari-vale'], floor)}
                  highlightTable={alfaHighlightTable}
                />
              </>
            )}
            {closingInnerMaps.zones[town.id] && (
              <InnerMap
                zone={closingInnerMaps.zones[town.id]}
                version={closingInnerMaps.version}
                atlasArt={(floor) => artForFloor(closingInnerMaps.zones[town.id], floor)}
                highlightTable={alfaHighlightTable}
              />
            )}
          </div>
        </aside>
      </div>
      <div className="destinations-list">
        <div className="section-heading">
          <div>
            <div className="eyebrow">CIDADES, ROTAS E ÁREAS NATURAIS</div>
            <h2>
              Encontre seu caminho <span>{results.length} destinos</span>
            </h2>
          </div>
          {(query || layer !== 'all' || period !== 'all' || missingOnly || pinType !== 'all') && (
            <button className="text-button" onClick={clearFilters}>
              Limpar filtros <X size={13} />
            </button>
          )}
        </div>
        <div className="destination-grid">
          {results.map((t) => {
            const Icon = iconFor(t);
            return (
              <button
                className={`destination-item ${town.id === t.id ? 'active' : ''}`}
                key={t.id}
                onClick={() => {
                  selectDestination(t.id);
                  destinationRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
              >
                <Icon size={18} />
                <span>
                  <strong>{t.name}</strong>
                  <small>
                    {t.areas.length} áreas · {t.pokemonIds.length} Pokémon
                    {t.id === 'unmapped' && ' · sem posição no mapa'}
                    {missing[t.id] > 0 && caught.length > 0 && (
                      <b className="destination-missing-count"> · {missing[t.id]} faltando</b>
                    )}
                  </small>
                  {(pinTypesByDestination.get(t.id) ?? []).length > 1 && (
                    <span className="destination-pin-types">
                      {pinTypesByDestination
                        .get(t.id)
                        .map((type) => pinTypeLabel[type])
                        .join(' · ')}
                    </span>
                  )}
                </span>
                <ArrowRight size={14} />
              </button>
            );
          })}
        </div>
        {!results.length && (
          <p className="empty-inline">
            Nenhum destino encontrado nos dados do PUE. Tente outro nome ou limpe os filtros.
          </p>
        )}
      </div>
      <section className="map-unmapped" aria-label="Registros sem posição no mapa">
        <h3>
          <MapPinOff size={16} aria-hidden="true" /> Sem posição no mapa
        </h3>
        <p>
          Estes registros existem nos dados, mas não nomeiam um lugar posicionado com segurança —
          por isso ficam nesta lista, sem pino inventado. Os encontros terrestres dessas áreas
          continuam no destino “Sem posição definida” da lista acima.
        </p>
        <ul>
          {unmappedEncounterAreas.length > 0 && (
            <li>
              Encontros: {unmappedEncounterAreas.length} áreas sem posição (
              {unmappedEncounterAreas
                .slice(0, 4)
                .map((area) => area.name)
                .join(', ')}
              {unmappedEncounterAreas.length > 4 ? '…' : ''})
            </li>
          )}
          {mapPins.unmapped.fishing.map((zone) => (
            <li key={`fishing-${zone.zone}`}>
              Pesca: {zone.name} · {zone.records.length} registros — a zona não nomeia o lugar
            </li>
          ))}
          {mapPins.unmapped.swimmers.map((zone) => (
            <li key={`swimmers-${zone.zone}`}>
              Nadadores: {zone.name} · {zone.records.length} registros — a tabela não nomeia o lugar
            </li>
          ))}
          {mapPins.unmapped.tms.map((tm, index) => (
            <li key={`tm-${tm.id}-${index}`}>
              {tm.name}: {tm.obtain ?? 'a informar — sem forma de obtenção nos arquivos do jogo'}
            </li>
          ))}
          {mapPins.unmapped.trainers.map((trainer, index) => (
            <li key={`trainer-${trainer.name}-${index}`}>
              Treinador regional {trainer.name} · {trainer.area}
            </li>
          ))}
        </ul>
      </section>
    </section>
  );
}
