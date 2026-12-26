import test from 'node:test';
import assert from 'node:assert/strict';
import training from '../src/data/pue-training-locations.json' with { type: 'json' };

// Locais de treinamento por tipo (PUE 1.0.15): score = Σ fatia (fração) ×
// eficácia × base_exp × nível médio, por tabela (arquivo + modo) e por
// faixa de pesca. Inclui a validação cruzada com o cálculo manual de
// 25 dez 2026 para Terra/Pedra (ver relatório da camada de dados).

const byId = new Map(training.locations.map((entry) => [entry.id, entry]));

test('fonte, tipos e cobertura do dataset de treinamento', () => {
  assert.equal(training.source.name, 'Project Ultimate Evolved 1.0.15');
  assert.equal(training.types.length, 18);
  assert.equal(training.coverage.locations, training.locations.length);
  assert.equal(
    training.coverage.wildLocations + training.coverage.fishingLocations,
    training.coverage.locations,
  );
  assert.ok(training.coverage.fishingLocations > 0, 'pesca entra como local próprio');
  for (const location of training.locations) {
    assert.deepEqual(Object.keys(location.byType).sort(), [...training.types].sort());
    for (const row of Object.values(location.byType)) {
      assert.ok(row.weakPct >= 0 && row.weakPct <= 100.01);
      assert.ok(row.dangerPct >= 0 && row.dangerPct <= 100.01);
      assert.ok(row.topSpecies.length <= 3);
    }
  }
});

test('validação cruzada — Usina (Power Plant): Terra 100% fraco, Magnemite ×4', () => {
  const plant = byId.get('power_plant:visible');
  assert.equal(plant.byType.ground.weakPct, 100);
  assert.equal(plant.byType.ground.dangerPct, 0);
  assert.equal(plant.byType.ground.avgLevel, 21.58);
  const magnemite = plant.byType.ground.topSpecies.find((row) => row.name === 'Magnemite');
  assert.equal(magnemite.effectiveness, 4);
  assert.equal(magnemite.sharePct, 34.65);
  // Pedra sozinha NÃO reproduz o manual: Pedra é ×1 contra Elétrico e ×0,5
  // contra Aço — o "100% fracos" do cálculo manual era Terra/Pedra juntos.
  assert.equal(plant.byType.rock.weakPct, 0);
});

test('validação cruzada — Vulcão de Cinnabar 1F: nível ~35 e Terra 100% fraco', () => {
  const volcano = byId.get('volcano_1f:visible');
  assert.equal(volcano.byType.ground.avgLevel, 34.92);
  assert.equal(volcano.byType.ground.weakPct, 100);
  assert.equal(volcano.byType.rock.avgLevel, 34.92);
});

test('validação cruzada — Mill Hill: rendimento alto de Pedra com perigo alto', () => {
  const hill = byId.get('galeford_hill:visible');
  // Tabela pue_scale: entra com fatia nominal e a marca explícita.
  assert.equal(hill.scaledWithParty, true);
  assert.equal(hill.byType.rock.score, 7520.86);
  assert.equal(hill.byType.rock.weakPct, 96.97);
  // Perigo: a família Hoppip soma 54,55% da tabela (~55% do manual) e o
  // dangerPct de Pedra é 57,58% (Hoppip c/ Grama ×2 contra Pedra sozinha —
  // ×4 contra um Pokémon Pedra/Terra — mais Skarmory c/ Aço ×2).
  assert.equal(hill.byType.ground.dangerPct, 54.55);
  assert.equal(hill.byType.rock.dangerPct, 57.58);
  // Entre os locais de nível médio ≤ 40, Mill Hill é o nº 1 para Pedra.
  const accessible = training.locations.filter((entry) => entry.byType.rock.avgLevel <= 40);
  const best = accessible.reduce((a, b) => (b.byType.rock.score > a.byType.rock.score ? b : a));
  assert.equal(best.id, 'galeford_hill:visible');
});
