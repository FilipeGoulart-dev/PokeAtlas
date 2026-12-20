// Pinos do mapa interativo (#map): agregação por destino dos dados que já
// existem na wiki — pesca, nadadores, TMs, encontros únicos (segredos),
// pedidos e treinadores regionais. Os encontros terrestres continuam vindo
// do índice do mapa (src/mapRegion.js); aqui só entram as outras camadas.
//
// Honestidade de posição: nenhum dado ganha coordenada nova. Cada registro é
// associado ao destino (cidade/rota/ponto) que o próprio dado nomeia — pelo
// id da zona, pelo prefixo do pedido ou pelo texto de obtenção/área. O que
// não nomeia um destino conhecido cai em `unmapped` e aparece na lista
// "sem posição no mapa", nunca num pino inventado.
//
// O resultado é gravado em src/data/map-pins.json por
// scripts/build-map-pins.mjs para a página do mapa não carregar os datasets
// completos (catálogo de itens, elencos, pesca e nadadores somam ~1 MB).
// tests/map-pins.test.js regenera a agregação e confere o arquivo gravado.

export const PIN_TYPES = [
  { id: 'encounters', label: 'Encontros' },
  { id: 'fishing', label: 'Pesca' },
  { id: 'swimmers', label: 'Nadadores' },
  { id: 'tms', label: 'TMs' },
  { id: 'secrets', label: 'Segredos' },
  { id: 'quests', label: 'Pedidos e treinadores' },
];

const normalize = (value) =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const routeDestination = (text) => {
  const match = normalize(text).match(/\brota (\d+)\b/);
  const number = match ? Number(match[1]) : 0;
  return number >= 1 && number <= 26 ? `route-${number}` : null;
};

/**
 * Destino de uma zona de pesca/nadadores a partir do id da tabela do jogo
 * (ex.: route_25_cove, cerulean_canal, safari_vale_brejo). `pond_swim` não
 * nomeia lugar nenhum nos dados, então fica sem posição.
 */
export function destinationForZone(zoneId) {
  const route = String(zoneId).match(/^route_(\d+)(?:_|$)/);
  if (route) return `route-${Number(route[1])}`;
  const prefixes = [
    ['cerulean_cave', 'cerulean-cave'],
    ['cerulean_', 'cerulean'],
    ['viridian_', 'viridian'],
    ['vermilion_', 'vermilion'],
    ['celadon_', 'celadon'],
    ['fuchsia_', 'fuchsia'],
    ['safari_', 'safari'],
    ['seafoam_', 'seafoam'],
    ['cinnabar_', 'cinnabar'],
    ['rock_tunnel', 'rock'],
    ['galeford_', 'galeford'],
  ];
  return prefixes.find(([prefix]) => String(zoneId).startsWith(prefix))?.[1] ?? null;
}

/**
 * Destino de um pedido: o id já carrega a área (pallet_*, rota1_*,
 * floresta_*); o texto da área confirma os demais.
 */
export function destinationForRequest(request) {
  const idRoute = String(request.id).match(/^rota(\d+)_/);
  if (idRoute) return `route-${Number(idRoute[1])}`;
  if (String(request.id).startsWith('pallet_')) return 'pallet';
  if (String(request.id).startsWith('floresta_')) return 'forest';
  const area = normalize(request.area);
  if (area.includes('safari')) return 'safari';
  if (area.includes('floresta de viridian')) return 'forest';
  if (area.includes('margem oeste')) return 'cerulean';
  return (
    routeDestination(request.area) ??
    ['pallet', 'viridian', 'pewter', 'cerulean', 'lavender', 'celadon'].find((city) =>
      area.includes(city),
    ) ??
    null
  );
}

/** Destino de um treinador regional a partir da área registrada. */
export function destinationForTrainerArea(area) {
  if (!area) return null;
  const text = normalize(area);
  if (text.includes('floresta de viridian')) return 'forest';
  if (text.includes('new bark')) return 'galeford';
  return (
    routeDestination(area) ??
    ['viridian', 'pewter', 'cerulean', 'vermilion'].find((city) => text.includes(city)) ??
    null
  );
}

/**
 * Destino de uma forma de obtenção de TM ("Rota 12, item no chão",
 * "Compra: Loja de Celadon…"). Texto sem lugar conhecido (ex.: o terraço do
 * CLUB) fica sem posição em vez de chutar uma cidade.
 */
export function destinationForTmObtain(obtain) {
  const text = normalize(obtain);
  if (text.includes('mt. moon') || text.includes('monte lua')) return 'moon';
  if (text.includes('zona safari')) return 'safari';
  if (text.includes('plato indigo')) return 'indigo';
  return (
    routeDestination(obtain) ??
    [
      'cerulean',
      'celadon',
      'vermilion',
      'pewter',
      'saffron',
      'viridian',
      'cinnabar',
      'fuchsia',
    ].find((city) => text.includes(city)) ??
    null
  );
}

const emptyDestination = () => ({
  fishing: [],
  swimmers: [],
  tms: [],
  secrets: [],
  requests: [],
  trainers: [],
});

/**
 * Agrega os datasets por destino. Registros de pesca/nadadores viram tuplas
 * compactas; os nomes das espécies vêm da Pokédex na interface.
 * - pesca: [dexId, faixa, varaMínima, nívelMín, nívelMáx, pesoNaFaixa%, raridade, sóPescando]
 * - nadadores: [dexId, nívelMín, nívelMáx, pesoNaTabela%, horário, sóNaÁgua]
 */
export function buildMapPins({
  fishing,
  swimmers,
  catalogues,
  exploration,
  rosters,
  staticEncounters,
}) {
  const destinations = {};
  const unmapped = emptyDestination();
  const bucket = (destinationId) => {
    if (!destinationId) return unmapped;
    destinations[destinationId] ??= emptyDestination();
    return destinations[destinationId];
  };

  for (const zone of fishing.zonas) {
    bucket(destinationForZone(zone.id)).fishing.push({
      zone: zone.id,
      name: zone.nome,
      water: zone.tipo_agua,
      levels: zone.faixa_nivel,
      records: fishing.registros
        .filter((record) => record.zona_id === zone.id)
        .map((record) => [
          record.dex_id,
          record.faixa,
          record.vara_minima,
          record.nivel_min,
          record.nivel_max,
          record.chance_na_faixa_pct,
          record.raridade,
          record.exclusivo_da_pesca ? 1 : 0,
        ]),
    });
  }

  for (const place of swimmers.locais) {
    const zoneId = place.arquivo.replace(/\.json$/, '');
    bucket(destinationForZone(zoneId)).swimmers.push({
      zone: zoneId,
      name: place.local,
      water: place.tipo_agua,
      records: swimmers.registros
        .filter((record) => record.arquivo === place.arquivo)
        .map((record) => [
          record.dex_id,
          record.nivel_min,
          record.nivel_max,
          record.chance_tabela_pct,
          record.horario,
          record.exclusivo_da_agua ? 1 : 0,
        ]),
    });
  }

  for (const item of catalogues.items.filter((entry) => entry.category === 'tm')) {
    const obtains = item.guideObtain ?? [];
    if (!obtains.length) {
      unmapped.tms.push({ id: item.id, name: item.name, obtain: null });
      continue;
    }
    for (const obtain of obtains) {
      bucket(destinationForTmObtain(obtain)).tms.push({ id: item.id, name: item.name, obtain });
    }
  }

  for (const [dexId, event] of Object.entries(staticEncounters)) {
    bucket(event.nodeId ?? null).secrets.push({
      dexId: Number(dexId),
      place: event.place,
      level: event.levelText ?? `Nv. ${event.level}`,
      method: event.method ?? 'Encontro fixo',
      note: event.note ?? null,
    });
  }

  for (const request of exploration.requests) {
    bucket(destinationForRequest(request)).requests.push({
      id: request.id,
      title: request.title,
      npc: request.npc,
      area: request.area,
      summary: request.summary,
    });
  }

  for (const trainer of rosters.enemies.filter((entry) => entry.faction === 'regional_trainer')) {
    bucket(destinationForTrainerArea(trainer.area)).trainers.push({
      name: trainer.name,
      area: trainer.area,
      party: (trainer.party ?? []).map((member) => [
        member.id ?? null,
        member.species,
        member.level,
      ]),
    });
  }

  const count = (pick) =>
    Object.values(destinations).reduce((sum, entry) => sum + pick(entry), 0) + pick(unmapped);
  return {
    meta: {
      descricao:
        'Camadas dos pinos do mapa (#map) agregadas por destino a partir dos datasets da wiki. Gerado por scripts/build-map-pins.mjs; não editar à mão.',
      fontes: [
        'pue-fishing.json',
        'pue-swimmers.json',
        'pba-game-catalogues.json (TMs)',
        'pue-static-encounters.json (segredos)',
        'pue-exploration.json (pedidos)',
        'pue-battle-rosters.json (treinadores regionais)',
      ],
      contagens: {
        destinosComCamadas: Object.keys(destinations).length,
        zonasPesca: count((entry) => entry.fishing.length),
        registrosPesca: count((entry) =>
          entry.fishing.reduce((sum, zone) => sum + zone.records.length, 0),
        ),
        locaisNadadores: count((entry) => entry.swimmers.length),
        registrosNadadores: count((entry) =>
          entry.swimmers.reduce((sum, zone) => sum + zone.records.length, 0),
        ),
        obtencoesTm: count((entry) => entry.tms.filter((tm) => tm.obtain).length),
        tmsSemObtencao: count((entry) => entry.tms.filter((tm) => !tm.obtain).length),
        segredos: count((entry) => entry.secrets.length),
        pedidos: count((entry) => entry.requests.length),
        treinadoresRegionais: count((entry) => entry.trainers.length),
      },
    },
    destinations,
    unmapped,
  };
}

/** Tipos de pino presentes num destino, na ordem dos filtros. */
export function pinTypesFor(entry, encounterCount = 0) {
  if (!entry) return encounterCount > 0 ? ['encounters'] : [];
  return PIN_TYPES.map(({ id }) => id).filter((id) => {
    if (id === 'encounters') return encounterCount > 0;
    if (id === 'quests') return entry.requests.length + entry.trainers.length > 0;
    return entry[id].length > 0;
  });
}

/** Resumo curto das camadas de um destino, para o painel do pino. */
export function pinSummary(entry) {
  if (!entry) return [];
  const records = (zones) => zones.reduce((sum, zone) => sum + zone.records.length, 0);
  const species = (zones) =>
    new Set(zones.flatMap((zone) => zone.records.map(([dexId]) => dexId))).size;
  return [
    entry.fishing.length && {
      id: 'fishing',
      label: `Pesca: ${species(entry.fishing)} espécies em ${entry.fishing.length} ${entry.fishing.length === 1 ? 'zona' : 'zonas'} (${records(entry.fishing)} registros)`,
    },
    entry.swimmers.length && {
      id: 'swimmers',
      label: `Nadadores: ${species(entry.swimmers)} espécies (${records(entry.swimmers)} registros)`,
    },
    entry.tms.length && {
      id: 'tms',
      label: `TMs: ${entry.tms.map((tm) => tm.name.split(' ')[0]).join(', ')}`,
    },
    entry.secrets.length && {
      id: 'secrets',
      label: `Segredos: ${entry.secrets.length} ${entry.secrets.length === 1 ? 'encontro único' : 'encontros únicos'}`,
    },
    entry.requests.length && {
      id: 'requests',
      label: `Pedidos: ${entry.requests.length}`,
    },
    entry.trainers.length && {
      id: 'trainers',
      label: `Treinadores regionais: ${entry.trainers.length}`,
    },
  ].filter(Boolean);
}
