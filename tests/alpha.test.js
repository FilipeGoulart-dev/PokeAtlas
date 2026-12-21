import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ALPHA_BEST_SPOTS,
  ALPHA_CHANCE,
  ALPHA_GROUPS_PER_HOUR,
  ALPHA_HORDE_TABLES,
  ALPHA_PATROLS,
  ALPHA_TABLE_SOURCE,
  alphaCumulative,
  alphaGroupsFor,
  alphaHuntMinutes,
  alphaRoutesForSpecies,
  alphaSpeciesIds,
  alphaTableEntries,
} from '../src/alpha.js';

const close = (actual, expected, epsilon = 1e-12) =>
  assert.ok(Math.abs(actual - expected) < epsilon, `${actual} ≈ ${expected}`);

test('Alfa é 1 em 25 manadas e a acumulada conta manadas, não indivíduos', () => {
  assert.equal(ALPHA_CHANCE, 1 / 25);
  close(alphaCumulative(1), 0.04);
  close(alphaCumulative(17), 0.5004131923201866);
  close(alphaCumulative(25), 0.639603283141982);
  assert.equal(alphaGroupsFor(0.5), 17);
  assert.equal(alphaGroupsFor(0.9), 57);
  assert.equal(alphaGroupsFor(0.99), 113);
});

test('varredura completa do PUE 1.0.11: 45 tabelas efetivas, 70 zonas, 41 espécies', () => {
  assert.equal(ALPHA_TABLE_SOURCE.mechanismVersion, '1.0.11');
  assert.equal(ALPHA_TABLE_SOURCE.encounterVersion, '1.0.11');
  assert.equal(ALPHA_TABLE_SOURCE.extractedAt, '2026-12-20');
  assert.equal(ALPHA_TABLE_SOURCE.herdZones, 92);
  assert.equal(ALPHA_TABLE_SOURCE.herdTables, 57);
  assert.equal(ALPHA_HORDE_TABLES.length, 45);
  assert.equal(
    ALPHA_HORDE_TABLES.reduce((sum, table) => sum + table.zones, 0),
    70,
  );
  assert.equal(alphaSpeciesIds().length, 41);
  // Espécies que a wiki não tinha antes da varredura.
  for (const id of [69, 10, 415, 187, 109, 165, 46, 48, 13, 265]) {
    assert.ok(alphaSpeciesIds().includes(id), `espécie ${id}`);
  }
  for (const table of ALPHA_HORDE_TABLES) {
    for (const period of ['dia', 'noite']) {
      const entries = alphaTableEntries(table, period);
      if (!entries.length) continue;
      close(
        entries.reduce((sum, entry) => sum + entry.tableShare, 0),
        1,
      );
    }
  }
});

test('melhores pontos da varredura lideram 100% (ou 90%) da manada', () => {
  for (const spot of ALPHA_BEST_SPOTS) {
    const route = alphaRoutesForSpecies(spot.pokemonId, spot.period).find(
      (candidate) => candidate.tableId === spot.tableId,
    );
    assert.ok(route, `${spot.tableId} ${spot.pokemonId}`);
    assert.ok(route.tableShare >= 0.9, `${spot.tableId} ${route.tableShare}`);
  }
  const [wooper] = alphaRoutesForSpecies(194);
  assert.equal(wooper.tableId, 'cerulean_juncos_horda');
  assert.equal(wooper.huntPeriod, 'noite');
  close(wooper.tableShare, 1);
  close(wooper.alphaChance, 1 / 25);
  assert.deepEqual([wooper.alphaLevelMin, wooper.alphaLevelMax], [17, 22]);

  // Tauros: a planície do Vale lidera 100% (4% por manada), dez vezes a
  // manada do Safári, onde ele é 10% da tabela.
  const tauros = alphaRoutesForSpecies(128);
  assert.equal(tauros[0].tableId, 'safari_vale_planicie');
  close(tauros[0].alphaChance, 0.04);
  const safariHerd = tauros.find((route) => route.tableId === 'safari_vale_manada');
  close(safariHerd.tableShare, 0.1);
  close(safariHerd.alphaChance, 0.004);

  const [psyduck] = alphaRoutesForSpecies(54, 'dia');
  close(psyduck.tableShare, 0.9);
  const [ekans] = alphaRoutesForSpecies(23, 'noite');
  assert.equal(ekans.tableId, 'route_4_vale_horda');
  close(ekans.tableShare, 0.9);
});

test('horário muda a espécie líder e a chance por manada', () => {
  const zubatNight = alphaRoutesForSpecies(41, 'noite')[0];
  close(zubatNight.tableShare, 1);
  assert.equal(alphaRoutesForSpecies(41, 'dia').length, 0);
  const oddish = alphaRoutesForSpecies(43);
  assert.equal(oddish[0].huntPeriod, 'noite');
  close(oddish[0].tableShare, 1);
});

test('ciclo e patrulha são estimativas das constantes do código', () => {
  close(ALPHA_GROUPS_PER_HOUR, 3600 / 35);
  // Uma zona boa: média ~15 min, 90% ~33 min, 99% ~66 min.
  close(alphaHuntMinutes(), (25 / (3600 / 35)) * 60);
  assert.ok(Math.abs(alphaHuntMinutes() - 15) < 1);
  assert.ok(Math.abs(alphaHuntMinutes(ALPHA_CHANCE, { target: 0.9 }) - 33) < 1);
  assert.ok(Math.abs(alphaHuntMinutes(ALPHA_CHANCE, { target: 0.99 }) - 66) < 1);
  // Patrulha realista de 3 zonas (21/12/2026): ~309 manadas/hora,
  // ~12,4 Alfas esperados/hora, média ~5 min, 90% ~11 min.
  assert.equal(ALPHA_PATROLS.length, 5);
  for (const patrol of ALPHA_PATROLS) assert.equal(patrol.zones, 3);
  assert.deepEqual(
    ALPHA_PATROLS.map((patrol) => patrol.id),
    ['rota-13-dia', 'rota-14-dia', 'rotas-16-17-dia', 'rotas-24-25-dia', 'rotas-24-25-noite'],
  );
  const patrolPerHour = ALPHA_GROUPS_PER_HOUR * 3;
  assert.ok(Math.abs(patrolPerHour - 309) < 1);
  assert.ok(Math.abs(patrolPerHour / 25 - 12.4) < 0.1);
  assert.ok(Math.abs(alphaHuntMinutes(ALPHA_CHANCE, { zones: 3 }) - 5) < 0.5);
  assert.ok(Math.abs(alphaHuntMinutes(ALPHA_CHANCE, { zones: 3, target: 0.9 }) - 11) < 0.5);
  assert.ok(Math.abs(alphaHuntMinutes(ALPHA_CHANCE, { zones: 3, target: 0.99 }) - 22) < 0.5);
});
