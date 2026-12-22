import test from 'node:test';
import assert from 'node:assert/strict';
import fishing from '../src/data/pue-fishing.json' with { type: 'json' };
import { destinationForZone } from '../src/mapPins.js';
import {
  FEEBAS_GAMES,
  initialFeebasProgress,
  sanitizeFeebasProgress,
  missedFeebasChance,
} from '../src/feebas.js';

test('todos os jogos suportados têm limites e progresso independente', () => {
  assert.equal(FEEBAS_GAMES.length, 8);
  assert.equal(new Set(FEEBAS_GAMES.map((game) => game.id)).size, 8);
  assert.equal(FEEBAS_GAMES.find((game) => game.id === 'emerald').limit, 437);
  assert.equal(FEEBAS_GAMES.find((game) => game.id === 'platinum').limit, 528);
  assert.equal(FEEBAS_GAMES.find((game) => game.id === 'shining-pearl').limit, 531);
  assert.deepEqual(sanitizeFeebasProgress(null, 437), initialFeebasProgress());
});

test('progresso salvo é limitado e preserva zeros dos números anotados', () => {
  const p = sanitizeFeebasProgress(
    { tile: 999, hooked: -2, checked: 9999, today: '06538', yesterday: '00a12', finished: true },
    437,
  );
  assert.equal(p.tile, 437);
  assert.equal(p.hooked, 0);
  assert.equal(p.checked, 437);
  assert.equal(p.today, '06538');
  assert.equal(p.yesterday, '0012');
  assert.equal(p.finished, true);
  assert.equal(sanitizeFeebasProgress({ tile: 1, finished: true }, 437).finished, false);
});

test('chance condicional de não encontrar Feebas por peixe fisgado', () => {
  assert.equal(missedFeebasChance(0), 1);
  assert.equal(missedFeebasChance(1), 0.5);
  assert.equal(missedFeebasChance(5), 1 / 32);
  assert.equal(missedFeebasChance(-1), null);
});

test('PUE registra Feebas na pesca rasa de duas zonas, sem inventar a posição genérica', () => {
  const records = fishing.registros.filter(({ dex_id }) => dex_id === 349);
  assert.deepEqual(
    records.map(({ zona_id, nivel_min, nivel_max, faixa, vara_minima, chance_na_faixa_pct }) => [
      zona_id,
      nivel_min,
      nivel_max,
      faixa,
      vara_minima,
      chance_na_faixa_pct,
    ]),
    [
      ['pond_swim', 2, 5, 'raso', 'Old Rod', 4],
      ['route_22_lake', 4, 8, 'raso', 'Old Rod', 4],
    ],
  );
  assert.ok(records.every(({ exclusivo_da_pesca }) => exclusivo_da_pesca));
  assert.equal(fishing._meta.versao_jogo, '1.0.11');
  assert.equal(destinationForZone('route_22_lake'), 'route-22');
  assert.equal(destinationForZone('pond_swim'), null);
});
