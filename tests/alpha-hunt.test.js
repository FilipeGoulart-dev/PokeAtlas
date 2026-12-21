import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import {
  ALPHA_TABLE_MAP,
  alphaCaptureChecklist,
  alphaCollection,
  alphaMapHref,
  alphaRouteVisited,
  alphaTablesWithoutMap,
  alphaVisitedKeys,
  formatGameTime,
  gameMinutesOfDay,
  gamePeriodAt,
  gameWindowAt,
  parseGameTimeInput,
  patrolGoalCrossed,
  patrolStats,
  projectGameClock,
  projectManualClock,
  sanitizePatrolState,
} from '../src/alphaHunt.js';
import { ALPHA_HORDE_TABLES } from '../src/alpha.js';

const close = (actual, expected, epsilon = 1e-9) =>
  assert.ok(Math.abs(actual - expected) < epsilon, `${actual} ≈ ${expected}`);

const resumoTeste = {
  equipe: [
    { species: 'Wooper', alfa: true },
    { species: 'Pidgey', alfa: false },
  ],
  caixa: [
    { species: 'Wooper', alfa: true },
    { species: 'Tauros', pue_alfa: true },
    { species: 'Pikachu', alfa: true }, // fora das 41: não conta
  ],
  zonas_visitadas: ['route_14', 'cerulean_city'],
  lugares_descobertos: ['route_1'],
  mochila: { poke_ball: 11, net_ball: 3, nest_ball: 2 },
  relogio_jogo_minutos: 4059.51,
  save_gravado_em: '2026-12-21T20:00:00.000Z',
};

test('coleção Alfa conta espécies únicas das 41 na equipe/caixa do resumo', () => {
  const collection = alphaCollection(resumoTeste);
  assert.equal(collection.total, 41);
  assert.deepEqual(collection.ownedIds, [128, 194]);
  assert.equal(collection.ownedCount, 2);
  assert.equal(collection.missing.length, 39);
  assert.ok(!collection.missing.some((entry) => entry.id === 194));
  // Faltantes ordenadas pela maior chance por manada no melhor ponto.
  const chances = collection.missing.map((entry) => entry.best.alphaChance);
  assert.deepEqual(
    chances,
    [...chances].sort((a, b) => b - a),
  );
  for (const entry of collection.missing) assert.ok(entry.best, `espécie ${entry.id}`);
  // Bellsprout: melhor ponto é a Rota 14 à noite, destino já visitado.
  const bellsprout = collection.missing.find((entry) => entry.id === 69);
  assert.equal(bellsprout.best.tableId, 'route_14');
  assert.equal(bellsprout.best.huntPeriod, 'noite');
  assert.equal(bellsprout.bestVisited, true);
});

test('coleção sem save/resumo vazio não inventa Alfa', () => {
  const collection = alphaCollection(null);
  assert.equal(collection.ownedCount, 0);
  assert.equal(collection.missing.length, 41);
});

test('destino visitado vem das flags do resumo, sem afirmar gate', () => {
  const keys = alphaVisitedKeys(resumoTeste);
  assert.equal(alphaRouteVisited('route_14', keys), true);
  assert.equal(alphaRouteVisited('cerulean_juncos_horda', keys), true);
  assert.equal(alphaRouteVisited('route_1_horda', keys), true); // place_discovered_route_1
  assert.equal(alphaRouteVisited('route_25', keys), false);
  assert.equal(alphaRouteVisited('route_14', null), false);
});

test('toda tabela de manada tem destino de mapa e link com destaque quando dá', () => {
  assert.deepEqual(alphaTablesWithoutMap(), []);
  for (const table of ALPHA_HORDE_TABLES) {
    const href = alphaMapHref(table.id);
    assert.ok(href?.startsWith('#map/place/'), table.id);
    if (ALPHA_TABLE_MAP[table.id].highlight) assert.ok(href.includes(`?alfa=${table.id}`));
  }
  // Bosque de Pallet: sem mapa interno (decisão do Filipe), abre o destino.
  assert.equal(alphaMapHref('pallet_woods'), '#map/place/pallet');
  assert.equal(alphaMapHref('tabela_inexistente'), null);
});

test('áreas destacadas existem nos datasets de mapa interno', () => {
  const datasets = [
    'route-inner-maps.json',
    'city-inner-maps.json',
    'safari-inner-maps.json',
    'woods-inner-maps.json',
    'cave-inner-maps.json',
  ].map((name) =>
    JSON.parse(readFileSync(new URL(`../src/data/${name}`, import.meta.url), 'utf8')),
  );
  const forest = JSON.parse(
    readFileSync(new URL('../src/data/viridian-forest-inner.json', import.meta.url), 'utf8'),
  );
  const tables = new Set(Object.keys(forest.tables ?? {}));
  for (const dataset of datasets)
    for (const zone of Object.values(dataset.zones ?? {}))
      for (const tableId of Object.keys(zone.tables ?? {})) tables.add(tableId);
  for (const [tableId, entry] of Object.entries(ALPHA_TABLE_MAP)) {
    if (entry.highlight) assert.ok(tables.has(tableId), `área ${tableId} no dataset`);
  }
});

test('relógio do jogo: hora do dia, período e janela em tempo real', () => {
  close(gameMinutesOfDay(4059.51), 1179.51); // 19:39
  assert.equal(formatGameTime(1179.51), '19:39');
  assert.equal(gamePeriodAt(6 * 60), 'dia');
  assert.equal(gamePeriodAt(17 * 60 + 29), 'dia');
  assert.equal(gamePeriodAt(17 * 60 + 30), 'noite');
  assert.equal(gamePeriodAt(5 * 60 + 59), 'noite');
  const night = gameWindowAt(17 * 60 + 30);
  assert.equal(night.period, 'noite');
  close(night.remainingRealMinutes, 37.5);
  close(night.windowRealMinutes, 37.5);
  const day = gameWindowAt(6 * 60);
  assert.equal(day.period, 'dia');
  close(day.remainingRealMinutes, 34.5);
  close(day.windowRealMinutes, 34.5);
  assert.equal(gameMinutesOfDay(null), null);
  assert.equal(gameMinutesOfDay(-5), null);
  assert.equal(parseGameTimeInput('17:30'), 1050);
  assert.equal(parseGameTimeInput('24:00'), null);
  assert.equal(parseGameTimeInput('abc'), null);
});

test('projeção do relógio é 20× desde a gravação, rotulada como projeção', () => {
  const savedAt = Date.parse(resumoTeste.save_gravado_em);
  const projection = projectGameClock({
    clockMinutes: resumoTeste.relogio_jogo_minutos,
    savedAt: resumoTeste.save_gravado_em,
    now: savedAt + 37.5 * 60000, // uma noite inteira em tempo real
  });
  close(projection.savedMinutes, 1179.51);
  close(projection.projectedMinutes, 489.51); // +750 min do jogo, módulo 1440
  assert.equal(formatGameTime(projection.projectedMinutes), '08:09');
  // Sem relógio no resumo antigo ou gravação no futuro: sem projeção.
  assert.equal(projectGameClock({ clockMinutes: null, savedAt, now: savedAt }), null);
  assert.equal(projectGameClock({ clockMinutes: 100, savedAt, now: savedAt - 1000 }), null);
  const manual = projectManualClock({
    minutesOfDay: 1050,
    anchorAt: savedAt,
    now: savedAt + 60000,
  });
  close(manual.projectedMinutes, 1070); // 1 min real = 20 min do jogo
});

test('patrulha ao vivo: acumulada 1-(24/25)^n, metas e ritmo por timestamp', () => {
  assert.deepEqual(sanitizePatrolState(null), { count: 0, startedAt: null, vibrate: false });
  assert.deepEqual(sanitizePatrolState({ count: -3, startedAt: 5, vibrate: 'sim' }), {
    count: 0,
    startedAt: null,
    vibrate: false,
  });
  const start = 1_700_000_000_000;
  const stats = patrolStats({ count: 17, startedAt: start, vibrate: true }, start + 17 * 35000);
  close(stats.cumulative, 1 - Math.pow(24 / 25, 17));
  assert.equal(stats.elapsedSeconds, 595);
  assert.equal(stats.secondsPerGroup, 35);
  assert.deepEqual(
    stats.goals.map((goal) => [goal.groups, goal.reached, goal.remaining]),
    [
      [17, true, 0],
      [57, false, 40],
      [113, false, 96],
    ],
  );
  assert.equal(stats.goals[1].etaSeconds, 40 * 35);
  // Sem ritmo medido, a estimativa usa o ciclo de referência de ~35s.
  const fresh = patrolStats({ count: 0, startedAt: null }, start);
  assert.equal(fresh.cumulative, 0);
  assert.equal(fresh.goals[0].etaSeconds, 17 * 35);
  assert.equal(patrolGoalCrossed(16, 17)?.goal, 0.5);
  assert.equal(patrolGoalCrossed(17, 18), null);
  assert.equal(patrolGoalCrossed(56, 57)?.goal, 0.9);
  assert.equal(patrolGoalCrossed(112, 113)?.goal, 0.99);
});

test('checklist de captura cruza mochila e chance real no Alfa', () => {
  // Wooper: taxa 255, Água/Terra, Alfa nível ~20 no melhor ponto.
  const rows = alphaCaptureChecklist({
    catchRate: 255,
    types: ['water', 'ground'],
    level: 20,
    bag: resumoTeste.mochila,
  });
  const byId = Object.fromEntries(rows.map((row) => [row.ballId, row]));
  assert.equal(byId.poke_ball.quantity, 11);
  assert.equal(byId.ultra_ball.quantity, 0);
  close(byId.poke_ball.fullHpChance, 0.2608, 0.001);
  close(byId.net_ball.fullHpChance, 0.5946, 0.001); // ×3 em Água
  assert.equal(byId.net_ball.ballMult, 3);
  // Nest Ball no nível 20: ×2, igual à Ultra Ball neste nível.
  assert.equal(byId.nest_ball.ballMult, 2);
  close(byId.nest_ball.fullHpChance, byId.ultra_ball.fullHpChance);
  // Estoque: gastar as 11 Poké Balls no cenário HP ~1% + sono.
  close(byId.poke_ball.stockChance, 1 - Math.pow(1 - byId.poke_ball.lowHpSleepChance, 11));
  assert.equal(byId.ultra_ball.stockChance, 0);
  assert.equal(byId.safari_ball.safariOnly, true);
  // Sem save: sem quantidades inventadas.
  const noBag = alphaCaptureChecklist({ catchRate: 255, types: ['water'], level: 20 });
  assert.ok(noBag.every((row) => row.quantity === null && row.stockChance === null));
  // Nest Ball forte em nível baixo: nível 7 -> ×3,3, acima da Ultra.
  const low = alphaCaptureChecklist({ catchRate: 45, types: ['normal'], level: 7, bag: {} });
  const lowById = Object.fromEntries(low.map((row) => [row.ballId, row]));
  close(lowById.nest_ball.ballMult, 3.3);
  assert.ok(lowById.nest_ball.fullHpChance > lowById.ultra_ball.fullHpChance);
});
