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
import locations from '../src/data/game-locations.json' with { type: 'json' };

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

test('tabelas de horda conhecidas fecham com o dataset de encontros da wiki', () => {
  assert.equal(ALPHA_TABLE_SOURCE.mechanismVersion, '1.0.9');
  assert.equal(ALPHA_TABLE_SOURCE.encounterVersion, '1.0.3');
  assert.equal(locations.source.name, 'Project Ultimate Evolved 1.0.3');
  assert.equal(ALPHA_HORDE_TABLES.length, 10);
  assert.equal(
    ALPHA_HORDE_TABLES.reduce((sum, table) => sum + table.entries.length, 0),
    52,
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

test('melhor rota conhecida: Oddish à noite na Rota 5', () => {
  const [best] = alphaRoutesForSpecies(43);
  assert.equal(best.tableId, 'route_5_pasto_horda');
  assert.equal(best.huntPeriod, 'noite');
  close(best.tableShare, 34 / 52);
  close(best.alphaChance, 34 / 52 / 25);
  assert.deepEqual([best.alphaLevelMin, best.alphaLevelMax], [19, 24]);
  assert.equal(alphaGroupsFor(0.5, best.alphaChance), 27);
});

test('horário muda a espécie líder e a chance por manada', () => {
  const zubatNight = alphaRoutesForSpecies(41, 'noite')[0];
  assert.equal(zubatNight.tableId, 'route_3_sope_horda');
  close(zubatNight.tableShare, 40 / 64);
  close(zubatNight.alphaChance, 0.025);
  assert.equal(alphaRoutesForSpecies(41, 'dia').length, 0);

  const tauros = alphaRoutesForSpecies(128)[0];
  assert.equal(tauros.tableId, 'safari_vale_manada');
  assert.equal(tauros.safari, true);
  close(tauros.tableShare, 0.6);
  close(tauros.alphaChance, 0.024);
});
