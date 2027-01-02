import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { extractSaveSummary, validateGameSave } from '../src/saveImport.js';
import { filterPokemon } from '../src/lib.js';
import { pokemon } from '../src/pokedex.js';
import { PUE_DEX_BASE } from '../src/saveStatusSets.js';
import {
  FISHING,
  SWIMMERS,
  PROGRESS,
  FISHING_EXCLUSIVE_IDS,
  filterFishing,
  filterSwimmers,
  dexSyncSummary,
  questChecklist,
  placesAndSecrets,
  nextStepSuggestion,
  locationTip,
} from '../src/pueProgress.js';

const rawSave = readFileSync(new URL('./fixtures/save.json', import.meta.url), 'utf8');
const resumo = () => extractSaveSummary(validateGameSave(rawSave));

test('datasets versionados batem com as contagens extraídas e rotulam a versão', () => {
  assert.equal(FISHING._meta.versao_jogo, '1.4.0c');
  assert.equal(FISHING.registros.length, 658);
  assert.equal(FISHING.zonas.length, 42);
  assert.equal(FISHING.exclusivas_da_pesca.length, 16);
  assert.equal(FISHING.varas.length, 3);
  assert.match(FISHING.varas.find((r) => r.id === 'pue_vara_boa').requisito, /minijogo.*3 Pokémon.*tesouros não contam.*não exige capturá-los/);
  assert.equal(SWIMMERS._meta.versao_jogo, '1.4.0c');
  assert.equal(SWIMMERS.registros.length, 256);
  assert.equal(SWIMMERS.locais.length, 46);
  assert.equal(SWIMMERS._meta.contagens.especies, 52);
  assert.equal(PROGRESS.pedidos.length, 38);
  assert.equal(PROGRESS.lugares.total, 37);
  assert.equal(PROGRESS._meta.lugares_versao_jogo, '1.0.11');
  assert.equal(PROGRESS._meta.lugares_zonas_world, 43);
  assert.equal(PROGRESS.lugares.ids.length, 37);
  assert.equal(PROGRESS.dex_base.versao_jogo, '1.0.11');
  assert.equal(PROGRESS.segredos.total, 32);
  assert.equal(PROGRESS.encontros_terra.cobertura, 'parcial');
  // Módulos leves da Pokédex conferem com os datasets versionados.
  assert.deepEqual(
    [...FISHING_EXCLUSIVE_IDS].sort((a, b) => a - b),
    [...new Set(FISHING.registros.filter((r) => r.exclusivo_da_pesca).map((r) => r.dex_id))].sort(
      (a, b) => a - b,
    ),
  );
  assert.deepEqual(PUE_DEX_BASE, PROGRESS.dex_base);
});

test('pesca: busca, faixa/vara e exclusivas conferem com a validação do protótipo', () => {
  const feebas = filterFishing({ search: 'Feebas' });
  assert.equal(feebas.length, 2);
  assert.ok(
    feebas.every((r) => r.faixa === 'raso' && r.chance_na_faixa_pct === 4 && r.exclusivo_da_pesca),
  );
  assert.equal(filterFishing({ onlyExclusive: true }).length, 77);
  assert.equal(filterFishing({ search: 'Cerulean', vara: 'Old Rod' }).length, 8);
  assert.ok(filterFishing({ vara: 'Old Rod' }).every((r) => r.faixa === 'raso'));
  assert.ok(filterFishing({ vara: 'Good Rod' }).every((r) => r.faixa !== 'fundo'));
  assert.equal(FISHING_EXCLUSIVE_IDS.size, 16);
});

test('nadadores: horário recalcula a chance e exclusivas filtram', () => {
  const night = filterSwimmers({ horario: 'night' });
  assert.ok(night.length > 0 && night.every((r) => r.chance_noite_pct != null));
  assert.ok(night.every((r) => r.chance_exibida_pct === r.chance_noite_pct));
  const day = filterSwimmers({ horario: 'day' });
  assert.ok(day.every((r) => r.chance_exibida_pct === r.chance_dia_pct));
  const exclusive = filterSwimmers({ onlyExclusive: true });
  assert.ok(exclusive.length > 0 && exclusive.every((r) => r.exclusivo_da_agua));
  assert.equal(new Set(exclusive.map((r) => r.especie)).size, 16); // 1.0.9: uma exclusiva a menos que na 1.0.3
});

test('Pokédex sincronizada: percentuais sobre a base de 964 e filtros novos', () => {
  const summary = dexSyncSummary(resumo());
  assert.equal(summary.capturados, 8);
  assert.equal(summary.vistos, 56);
  assert.equal(summary.base, 964);
  assert.ok(Math.abs(summary.percentualCapturados - (8 / 964) * 100) < 1e-9);
  assert.equal(summary.exclusivasPescaTotal, 16);

  const fishing = filterPokemon(pokemon, {
    status: 'fishing',
    fishingExclusive: [...FISHING_EXCLUSIVE_IDS],
  });
  assert.equal(fishing.length, 16);
  const seen = filterPokemon(pokemon, { status: 'seen', caught: [252], seen: [252, 253] });
  assert.deepEqual(
    seen.map((p) => p.id),
    [253],
  );
});

test('o que falta: pedidos pendentes, lugares/segredos e sugestão rotulada', () => {
  const checklist = questChecklist(resumo());
  assert.equal(checklist.total, 38);
  assert.equal(checklist.concluidos, 2);
  assert.equal(checklist.pendentes.length, 36);
  assert.ok(checklist.pendentes.every((p) => p.titulo && p.local && p.recompensa));
  // Requisito ausente nos dados continua ausente (a UI mostra "a informar").
  assert.ok(checklist.todos.some((p) => p.requisito == null));

  const places = placesAndSecrets(resumo());
  assert.equal(places.lugares.total, 37);
  assert.equal(places.lugares.descobertos.length + places.lugares.faltantes.length, 37);
  assert.equal(places.segredos.total, 32);
  assert.equal(places.segredos.faltantesConhecidos, null);

  const suggestion = nextStepSuggestion(resumo());
  assert.equal(suggestion.localizacao, 'ROUTE 3');
  assert.equal(suggestion.proximaInsignia.id, 'cascade');
});

test('dica por localização: Rota 3 cruza terra e pesca adiante, sem inventar', () => {
  const tip = locationTip(resumo());
  assert.equal(tip.localizacao, 'ROUTE 3');
  assert.equal(tip.pesca.length, 0);
  assert.ok(tip.pescaAdiante.length > 0);
  assert.ok(
    tip.pescaAdiante.every(
      (r) => r.zona_id.startsWith('route_4_') || r.zona_id.startsWith('cerulean_'),
    ),
  );
  assert.ok(tip.terra.length > 0);
  assert.ok(tip.terra.every((r) => r.tabela.startsWith('route_3')));
  assert.ok(tip.terra.every((r) => ['capturado', 'visto', 'falta'].includes(r.status)));

  // Local sem cobertura: nada inventado.
  const nowhere = locationTip({ ...resumo(), treinador: { localizacao: 'NOWHERE CITY' } });
  assert.deepEqual(
    [
      nowhere.pesca.length,
      nowhere.pescaAdiante.length,
      nowhere.nadadores.length,
      nowhere.terra.length,
    ],
    [0, 0, 0, 0],
  );
  assert.equal(locationTip(null), null);
  assert.equal(dexSyncSummary(null), null);
});

test('Safari Central e Oeste incluem Blastoise da extração 1.4.0b', () => {
  const safari = filterSwimmers({ search: 'Blastoise', tipoAgua: 'Safari' });
  assert.deepEqual(
    safari.map(({ arquivo, nivel_min, nivel_max, peso }) => [arquivo, nivel_min, nivel_max, peso]),
    [
      ['safari_center.json', 38, 40, 0.17],
      ['safari_west.json', 38, 40, 0.17],
    ],
  );
  assert.equal(SWIMMERS.registros.find((r) => r.arquivo === 'safari_center.json' && r.dex_id === 118).peso, 29.61);
  assert.equal(SWIMMERS.registros.find((r) => r.arquivo === 'safari_west.json' && r.dex_id === 118).peso, 44.41);
});

test('pesos de nadadores normalizam por tabela e por período elegível', () => {
  for (const { arquivo } of SWIMMERS.locais) {
    const rows = SWIMMERS.registros.filter((row) => row.arquivo === arquivo);
    for (const [period, field] of [
      ['all', 'chance_tabela_pct'],
      ['day', 'chance_dia_pct'],
      ['night', 'chance_noite_pct'],
    ]) {
      const eligible = rows.filter((row) =>
        period === 'all' || row.horario === 'any' || row.horario === period,
      );
      const denom = eligible.reduce((sum, row) => sum + row.peso, 0);
      for (const row of rows) {
        const want = eligible.includes(row) ? Math.round((row.peso * 10000) / denom) / 100 : null;
        assert.equal(row[field], want, `${arquivo}/${row.especie}/${period}`);
      }
    }
  }
});
