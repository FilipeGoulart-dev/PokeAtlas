import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { extractSaveSummary, validateGameSave } from '../src/saveImport.js';
import {
  collectionStats,
  journeyProgress,
  saveSeals,
  saveSealsSummary,
} from '../src/trainerEnrichment.js';

// Meu Treinador enriquecido (camada de dados): só campos verificáveis do
// resumo do save (extractSaveSummary), calculados sobre o save de fixture.

const save = JSON.parse(readFileSync(new URL('./fixtures/save.json', import.meta.url), 'utf8'));
const resumo = extractSaveSummary(validateGameSave(save));

test('progresso da jornada confere com o save de fixture', () => {
  const progress = journeyProgress(resumo);
  assert.equal(progress.dex.caught, 8);
  assert.equal(progress.dex.seen, 56);
  assert.equal(progress.dex.total, 1025);
  assert.equal(progress.dex.caughtPct, 0.8);
  assert.equal(progress.dex.seenPct, 5.5);
  assert.deepEqual(progress.badges, { count: 1, total: 8, ids: ['boulder'] });
  assert.equal(progress.requests.done, 2);
  assert.equal(progress.placesDiscovered, 8);
  assert.equal(progress.secretsDiscovered, 8);
  assert.equal(progress.milestones.champion, false);
  assert.equal(progress.milestones.rematches, 26);
});

test('selos: estado em números, só com o que o save prova', () => {
  const seals = saveSeals(resumo);
  const byId = new Map(seals.map((entry) => [entry.id, entry]));
  assert.deepEqual(byId.get('primeira-insignia'), {
    id: 'primeira-insignia',
    title: 'Primeira insígnia',
    current: 1,
    goal: 1,
    unlocked: true,
    missing: 0,
  });
  assert.equal(byId.get('oito-insignias').missing, 7);
  assert.equal(byId.get('colecionador-25').current, 8);
  assert.equal(byId.get('colecionador-25').missing, 17);
  assert.equal(byId.get('observador-50').unlocked, true);
  assert.equal(byId.get('nivel-50').current, 17);
  assert.equal(byId.get('hall-da-fama').unlocked, false);
  for (const entry of seals) {
    assert.equal(entry.unlocked, entry.current >= entry.goal, entry.id);
    assert.equal(entry.missing, Math.max(0, entry.goal - entry.current), entry.id);
  }
  const summary = saveSealsSummary(resumo);
  assert.equal(summary.total, seals.length);
  assert.equal(summary.unlocked, seals.filter((entry) => entry.unlocked).length);
});

test('estatísticas da coleção: tipos, níveis e destaques do fixture', () => {
  const stats = collectionStats(resumo);
  assert.equal(stats.total, 7);
  assert.equal(stats.partySize, 4);
  assert.equal(stats.boxSize, 3);
  assert.equal(stats.distinctSpecies, 7);
  assert.equal(stats.levels.mean, 11.29);
  assert.equal(stats.levels.max, 17);
  assert.equal(stats.levels.highest.species, 'Grovyle');
  assert.equal(stats.party.meanLevel, 14);
  assert.equal(stats.party.highest.species, 'Grovyle');
  assert.equal(stats.shiny, 0);
  assert.equal(stats.alfa, 0);
  const flying = stats.byType.find((row) => row.type === 'Flying');
  assert.equal(flying.count, 2); // Pidgeotto + Pidgey
  // Nenhuma estatística carrega IV/EV/vontade: as chaves nem existem.
  const serialized = JSON.stringify(stats);
  assert.ok(!serialized.includes('"ivs"') && !serialized.includes('"evs"'));
  assert.ok(!serialized.includes('vontade'));
});

test('resumo vazio ou ausente não quebra nem inventa progresso', () => {
  const empty = journeyProgress(null);
  assert.equal(empty.dex.caught, 0);
  assert.equal(empty.badges.count, 0);
  assert.equal(empty.milestones.champion, false);
  assert.equal(collectionStats(null).total, 0);
  assert.equal(collectionStats(null).levels.max, null);
  assert.ok(saveSeals(null).every((entry) => !entry.unlocked));
});
