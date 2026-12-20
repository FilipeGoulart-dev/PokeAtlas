import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ALPHA_CHANCE,
  ALPHA_HORDE_TABLES,
  ALPHA_TABLE_SOURCE,
  alphaCumulative,
  alphaGroupsFor,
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

test('tabelas de horda conferidas ao vivo nos arquivos do PUE 1.0.9', () => {
  assert.equal(ALPHA_TABLE_SOURCE.mechanismVersion, '1.0.9');
  assert.equal(ALPHA_TABLE_SOURCE.encounterVersion, '1.0.9');
  assert.equal(ALPHA_TABLE_SOURCE.extractedAt, '2026-12-20');
  assert.equal(ALPHA_HORDE_TABLES.length, 10);
  assert.equal(
    ALPHA_HORDE_TABLES.reduce((sum, table) => sum + table.entries.length, 0),
    50,
  );
  assert.equal(alphaSpeciesIds().length, 31);
  for (const table of ALPHA_HORDE_TABLES) {
    for (const period of ['dia', 'noite']) {
      const entries = alphaTableEntries(table, period);
      assert.ok(entries.length > 0, `${table.id} ${period}`);
      close(
        entries.reduce((sum, entry) => sum + entry.tableShare, 0),
        1,
      );
    }
  }
});

test('melhor rota conhecida: Wooper à noite em Cerulean lidera sozinho', () => {
  const [best] = alphaRoutesForSpecies(194);
  assert.equal(best.tableId, 'cerulean_juncos_horda');
  assert.equal(best.huntPeriod, 'noite');
  close(best.tableShare, 1);
  close(best.alphaChance, 1 / 25);
  assert.deepEqual([best.alphaLevelMin, best.alphaLevelMax], [17, 22]);

  const [oddish] = alphaRoutesForSpecies(43);
  assert.equal(oddish.huntPeriod, 'noite');
  close(oddish.tableShare, 0.9);
  close(oddish.alphaChance, 0.036);
  assert.equal(alphaGroupsFor(0.5, oddish.alphaChance), 19);
});

test('horário muda a espécie líder e a chance por manada', () => {
  const zubatNight = alphaRoutesForSpecies(41, 'noite')[0];
  assert.equal(zubatNight.tableId, 'route_2_prado_horda');
  close(zubatNight.tableShare, 0.9);
  close(zubatNight.alphaChance, 0.036);
  assert.equal(alphaRoutesForSpecies(41, 'dia').length, 0);

  const tauros = alphaRoutesForSpecies(128)[0];
  assert.equal(tauros.tableId, 'safari_vale_manada');
  assert.equal(tauros.safari, true);
  close(tauros.tableShare, 0.1);
  close(tauros.alphaChance, 0.004);
});
