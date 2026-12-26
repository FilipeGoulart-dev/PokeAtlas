import test from 'node:test';
import assert from 'node:assert/strict';
import locations from '../src/data/game-locations.json' with { type: 'json' };
import {
  CAES,
  DITTO_DATA,
  DITTO_MECANICA,
  INEDITAS,
  ZONAS_DIRETAS,
  ZONAS_FURTIVAS,
  levelLabel,
  searchIneditas,
} from '../src/ditto.js';

// Ditto disfarçado: dataset minerado do PUE 1.0.11 e revalidado no
// 1.0.15 (data/pue_ditto.json, data/encounters/*.json e
// arena_advanced/ditto.gd).

test('dataset do Ditto: versão e contagens da fonte (1.0.11, revalidada na 1.0.15)', () => {
  assert.equal(DITTO_DATA.versao, '1.0.15');
  assert.equal(ZONAS_FURTIVAS.length, 46);
  assert.equal(ZONAS_DIRETAS.length, 5);
  assert.equal(INEDITAS.length, 429);
  assert.equal(new Set(INEDITAS).size, 429, 'disfarce inédito duplicado');
  assert.deepEqual(CAES, ['Entei', 'Raikou', 'Suicune']);
  assert.equal(new Set(ZONAS_FURTIVAS.map((zona) => zona.rotulo)).size, 46);
});

test('mecânica confere com arena_advanced/ditto.gd', () => {
  // FURTIVO = 0,4% por spawn; faixas 82/16/2; shiny falso = 5%.
  assert.equal(DITTO_MECANICA.chanceFurtiva, 0.004);
  assert.equal(DITTO_MECANICA.faixaLocal, 82);
  assert.equal(DITTO_MECANICA.faixaInedita, 16);
  assert.equal(DITTO_MECANICA.faixaCao, 2);
  assert.equal(
    DITTO_MECANICA.faixaLocal + DITTO_MECANICA.faixaInedita + DITTO_MECANICA.faixaCao,
    100,
  );
  assert.equal(DITTO_MECANICA.shinyFalso, 0.05);
});

const stripModeSuffix = (label) =>
  label.replace(/ \(todos os modos de encontro\)$/, '').replace(/ \(encontros visíveis\)$/, '');

test('zonas furtivas conferem com os encontros "disguised" da ficha do Ditto', () => {
  const disguised = locations.species[132].encounters.filter((e) => e.disguised);
  assert.equal(disguised.length, 46);
  const byLabel = new Map(ZONAS_FURTIVAS.map((zona) => [zona.rotulo, zona]));
  for (const entry of disguised) {
    const zona = byLabel.get(stripModeSuffix(entry.location));
    assert.ok(zona, `zona furtiva fora do dataset: ${entry.location}`);
    assert.equal(zona.min, entry.min, `${entry.location}: mínimo diverge`);
    assert.equal(zona.max, entry.max, `${entry.location}: máximo diverge`);
    assert.equal(zona.periodo, entry.period, `${entry.location}: período diverge`);
    assert.equal(Boolean(zona.escalaEquipe), Boolean(entry.scalesWithParty));
  }
});

test('zonas diretas conferem com os encontros normais da ficha do Ditto', () => {
  const normal = locations.species[132].encounters.filter((e) => !e.disguised);
  assert.equal(normal.length, 5);
  const key = (rotulo, periodo) => `${rotulo}|${periodo}`;
  const byKey = new Map(ZONAS_DIRETAS.map((zona) => [key(zona.rotulo, zona.periodo), zona]));
  for (const entry of normal) {
    const zona = byKey.get(key(stripModeSuffix(entry.location), entry.period));
    assert.ok(zona, `zona direta fora do dataset: ${entry.location} (${entry.period})`);
    assert.equal(zona.min, entry.min);
    assert.equal(zona.max, entry.max);
    assert.equal(zona.peso, entry.weight);
  }
});

test('busca de inéditas é insensível a acento e caixa', () => {
  assert.equal(searchIneditas('').length, 429);
  assert.deepEqual(searchIneditas('zoroark'), ['Zoroark']);
  assert.deepEqual(searchIneditas('MIMIKYU'), ['Mimikyu']);
  assert.equal(searchIneditas('espécie-que-não-existe').length, 0);
});

test('levelLabel formata faixa e nível único', () => {
  assert.equal(levelLabel({ min: 5, max: 8 }), 'Nv. 5–8');
  assert.equal(levelLabel({ min: 7, max: 7 }), 'Nv. 7');
});
