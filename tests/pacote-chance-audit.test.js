import test from 'node:test';
import assert from 'node:assert/strict';
import dittoData from '../src/data/pue-ditto.json' with { type: 'json' };
import locations from '../src/data/game-locations.json' with { type: 'json' };
import { obtainRoute } from '../src/pueObtain.js';
import { DITTO_DISGUISE_CHANCE_PCT } from '../src/ditto.js';

// Auditoria de chance do pacote (camada de dados), superfície a superfície:
// (a) WorldMap e (b) Montador consomem `chance` de game-locations.json —
// a mesma fonte da ficha (PR #126); (c) Ditto separa fatia de slot de
// mecânica do disfarce; (d/e/f) pesca já guarda % dentro da faixa.

test('(a/b) encontros selvagens: chance presente só onde há chance fixa', () => {
  let withChance = 0;
  for (const entry of Object.values(locations.species)) {
    for (const encounter of entry.encounters) {
      if (encounter.chance != null) {
        withChance++;
        assert.ok(encounter.chance > 0 && encounter.chance <= 100);
      } else {
        assert.ok(
          encounter.scalesWithParty || encounter.location.includes('chuva') || encounter.disguised,
        );
      }
      assert.ok(Number.isFinite(encounter.weight), 'weight continua nos dados');
    }
  }
  assert.ok(withChance > 1000);
});

test('(b) rota selvagem do Montador expõe chance/scalesWithParty/disguised', () => {
  const route = obtainRoute(25); // Pikachu: encontro selvagem documentado
  assert.equal(route.kind, 'wild');
  assert.ok(route.chance != null && route.chance > 0 && route.chance <= 100);
  assert.equal(route.scalesWithParty, false);
  assert.equal(route.disguised, false);
  assert.ok(Number.isFinite(route.weight), 'weight continua disponível para o front');
});

test('(c) Ditto: furtivas expressam a mecânica de 0,4% e NÃO têm % de slot', () => {
  assert.equal(DITTO_DISGUISE_CHANCE_PCT, 0.4);
  assert.equal(dittoData.mecanica.chanceFurtivaPct, 0.4);
  for (const zona of dittoData.zonasFurtivas) {
    assert.equal(zona.chanceMecanicaPct, 0.4, zona.rotulo);
    assert.equal(zona.slotChance, null, zona.rotulo);
    assert.ok(!('chance' in zona), `furtiva com % de slot: ${zona.rotulo}`);
    assert.ok(!('peso' in zona), `furtiva com peso: ${zona.rotulo}`);
  }
});

test('(c) Ditto: diretas ganham a chance real do slot do próprio Ditto', () => {
  const normal = locations.species[132].encounters.filter((entry) => !entry.disguised);
  assert.equal(dittoData.zonasDiretas.length, normal.length);
  for (const zona of dittoData.zonasDiretas) {
    assert.equal(zona.pesoTipo, 'peso-do-slot');
    assert.ok(zona.chance > 0 && zona.chance <= 100, zona.rotulo);
  }
  const cerulean1f = dittoData.zonasDiretas.find((zona) => zona.rotulo.includes('1º andar'));
  assert.equal(cerulean1f.peso, 11);
  assert.equal(cerulean1f.chance, 11.46);
});
