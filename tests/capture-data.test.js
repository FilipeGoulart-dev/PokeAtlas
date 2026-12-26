import test from 'node:test';
import assert from 'node:assert/strict';
import locations from '../src/data/game-locations.json' with { type: 'json' };
import fishing from '../src/data/pue-fishing-encounters.json' with { type: 'json' };

// Dados completos de captura (PUE 1.0.15): a ficha mostra a chance real de
// encontro — peso do slot sobre o total da mesma tabela do jogo —, o
// comportamento e o tier de raridade, e inclui as linhas de pesca por vara.

test('fonte dos encontros e da pesca é o PUE 1.0.15', () => {
  assert.equal(locations.source.name, 'Project Ultimate Evolved 1.0.15');
  assert.equal(fishing.source.name, 'Project Ultimate Evolved 1.0.15');
  assert.equal(fishing.coverage.fishingRecords, 658);
  assert.equal(fishing.coverage.speciesWithFishing, 40);
});

test('chance só existe onde a tabela define uma chance fixa', () => {
  let withChance = 0;
  let withoutChance = 0;
  for (const entry of Object.values(locations.species)) {
    for (const encounter of entry.encounters) {
      assert.ok(['passive', 'flee', 'aggressive'].includes(encounter.behaviour));
      if (encounter.chance == null) {
        withoutChance++;
        // Sem chance fixa: tabela que escala com a equipe, encontro de chuva
        // ou a linha do Ditto furtivo (a chance é a mecânica do disfarce).
        assert.ok(
          encounter.scalesWithParty || encounter.location.includes('chuva') || encounter.disguised,
          `sem chance fora de escala/chuva/disfarce: ${encounter.location}`,
        );
      } else {
        withChance++;
        assert.ok(encounter.chance > 0 && encounter.chance <= 100);
      }
    }
  }
  assert.equal(withChance, 1277);
  assert.equal(withoutChance, 163);
});

test('Dratini: nado a 1% no Safari e pesca de fundo a 1% em todos os setores', () => {
  const swim = locations.species[147].encounters;
  assert.equal(swim.length, 2);
  for (const row of swim) {
    assert.equal(row.chance, 1);
    assert.equal(row.tier, 'ultra_raro');
  }
  const rows = fishing.species[147];
  assert.equal(rows.length, 5);
  for (const row of rows) {
    assert.match(row.location, /\(Pesca; Super Vara\)$/);
    assert.deepEqual([row.min, row.max], [39, 43]);
    assert.equal(row.chance, 1);
    assert.equal(row.behaviour, 'flee');
    assert.equal(row.tier, 'ultra_raro');
    assert.equal(row.period, 'sempre');
  }
});

test('pesca cobre os exclusivos e soma 100% por faixa em cada zona', () => {
  // Lotad só aparece por pesca: sem as linhas de pesca a ficha ficaria vazia.
  assert.ok((fishing.species[270] ?? []).length > 0);
  assert.equal(locations.species[270].encounters.length, 0);
  for (const rows of Object.values(fishing.species)) {
    for (const row of rows) {
      assert.ok(row.chance > 0 && row.chance <= 100);
      assert.equal(row.fishing, true);
    }
  }
});
