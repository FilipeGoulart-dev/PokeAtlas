import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  RESUMO_VERSION,
  describeResumo,
  extractSaveSummary,
  isSaveFileName,
  mapSpeciesNames,
  mergeJourneyEvents,
  parseResumoExport,
  resumoFileName,
  sanitizeSaveSummary,
  summaryBadgeChapterIds,
  summarySpeciesIds,
  validateGameSave,
} from '../src/saveImport.js';
import { createBackup, parseBackup } from '../src/backup.js';

const rawSave = readFileSync(new URL('./fixtures/save.json', import.meta.url), 'utf8');
const save = () => validateGameSave(rawSave);
const resumo = () => extractSaveSummary(save());

test('save real do PUE passa na validação e o resumo bate com os números do plano', () => {
  const summary = resumo();
  assert.equal(summary.versao_resumo, RESUMO_VERSION);
  assert.equal(summary.pue_version, '1.0.1d');
  assert.equal(summary.game_version, '0.8.1');
  assert.equal(summary.save_gravado_em, '2026-12-16T00:00:47.000Z');

  const view = describeResumo(summary);
  assert.equal(view.dex.capturados, 8);
  assert.equal(view.dex.vistos, 56);
  assert.deepEqual(view.dex.faltandoNaWiki, []);
  assert.equal(view.insignias.length, 1);
  assert.equal(view.insignias[0].name, 'Rocha');
  assert.equal(view.pedidos.concluidos, 2);
  assert.equal(view.pedidos.total, 38);
  assert.equal(view.lugares, 8);
  assert.equal(view.segredos, 8);
  assert.deepEqual(
    view.equipe.map((mon) => `${mon.species} ${mon.level}`),
    ['Grovyle 17', 'Pidgeotto 16', 'Primeape 15', 'Gastly 8'],
  );
  assert.equal(view.treinador.nome, 'TESTE');
  assert.equal(view.treinador.rival, 'RIVAL');
  assert.equal(view.treinador.inicial, 'Treecko');
  assert.equal(view.treinador.localizacao, 'ROUTE 3');
  assert.equal(view.treinador.tempo, '2h 04min');
  assert.equal(view.treinador.dinheiro, '$5.944');
  assert.equal(view.talentos, 3);
  assert.equal(view.mochila, 29);
  assert.equal(view.caixa, 3);
  assert.equal(view.creche, false);
});

test('validação recusa arquivos que o jogo também recusaria, com mensagem em PT-BR', () => {
  const cases = [
    ['nada', 'O arquivo não é um JSON válido.'],
    ['{}', 'o campo "state" está ausente'],
    [
      JSON.stringify({
        pue_build: 'demo',
        pue_version: '1.0.0',
        game_version: '0.8.0',
        state: { party: [] },
      }),
      'pue_build',
    ],
    [
      JSON.stringify({
        pue_build: 'full',
        pue_version: '0.9.9',
        game_version: '0.8.0',
        state: { party: [] },
      }),
      '1.0.0 ou maior',
    ],
    [
      JSON.stringify({
        pue_build: 'full',
        pue_version: '1.0.0',
        game_version: '0.3.9',
        state: { party: [] },
      }),
      '0.4.0 ou maior',
    ],
    [
      JSON.stringify({ pue_build: 'full', pue_version: '1.0.0', game_version: '0.8.0', state: {} }),
      'state.party',
    ],
    [JSON.stringify(['save']), 'não parece um save'],
  ];
  for (const [input, expected] of cases) {
    assert.throws(
      () => validateGameSave(input),
      (error) => error instanceof Error && error.message.includes(expected),
      `esperava erro contendo "${expected}" para ${input.slice(0, 40)}`,
    );
  }
  assert.ok(validateGameSave(rawSave));
});

test('só arquivos save.json/save1.json/save2.json são aceitos', () => {
  assert.ok(isSaveFileName('save.json'));
  assert.ok(isSaveFileName('SAVE1.JSON'));
  assert.ok(isSaveFileName('save2.json'));
  assert.ok(!isSaveFileName('notas.txt'));
  assert.ok(!isSaveFileName('backup-pokeatlas.json'));
  assert.ok(!isSaveFileName('save.json.bak'));
});

test('nomes de espécies do save viram ids da Pokédex, incluindo Nidoran F/M', () => {
  const { ids, missing } = mapSpeciesNames(resumo().dex.capturados);
  assert.equal(ids.length, 8);
  assert.deepEqual(missing, []);
  assert.deepEqual(
    [...ids].sort((a, b) => a - b),
    [10, 16, 17, 25, 57, 92, 252, 253],
  );
  const seen = mapSpeciesNames(['Nidoran F', 'Nidoran M', 'Não Existe']);
  assert.deepEqual(seen.ids, [29, 32]);
  assert.deepEqual(seen.missing, ['Não Existe']);
});

test('insígnias do save apontam para as etapas do Guia na ordem do PUE', () => {
  assert.deepEqual(summaryBadgeChapterIds(['boulder']), [3]);
  assert.deepEqual(
    summaryBadgeChapterIds(['boulder', 'volcano', 'marsh', 'inventada']),
    [3, 7, 12],
  );
  assert.deepEqual(summaryBadgeChapterIds(null), []);
});

test('mescla no Diário preserva anotações manuais e é idempotente na reimportação', () => {
  const manual = [
    { id: 'hatch:abc', kind: 'hatch', subject: 4, at: '2026-12-01T12:00:00.000Z' },
    { id: 'capture:25', kind: 'capture', subject: 25, at: '2026-12-10T09:00:00.000Z' },
  ];
  const merged = mergeJourneyEvents(manual, resumo());
  // 8 capturas + 1 insígnia, menos a captura manual já registrada = 8 novos.
  assert.equal(merged.length, manual.length + 8);
  const pikachu = merged.find((entry) => entry.id === 'capture:25');
  assert.equal(pikachu.at, '2026-12-10T09:00:00.000Z', 'data manual não pode ser sobrescrita');
  assert.ok(merged.some((entry) => entry.id === 'badge:3'));
  const again = mergeJourneyEvents(merged, resumo());
  assert.equal(again.length, merged.length, 'reimportar não duplica eventos');
  const dated = merged.filter((entry) => entry.kind === 'capture');
  assert.ok(
    dated.every((entry) => entry.at === '2026-12-16T00:00:47.000Z' || entry.id === 'capture:25'),
  );
});

test('resumo sobrevive ao ciclo do localStorage sem perder equipe, pedidos ou talentos', () => {
  const round = sanitizeSaveSummary(JSON.parse(JSON.stringify(resumo())));
  assert.ok(round);
  const before = describeResumo(resumo());
  const after = describeResumo(round);
  assert.equal(after.dex.capturados, before.dex.capturados);
  assert.equal(after.pedidos.concluidos, before.pedidos.concluidos);
  assert.equal(after.equipe.length, before.equipe.length);
  assert.equal(after.equipe[0].ivs.hp, before.equipe[0].ivs.hp);
  assert.equal(after.talentos, before.talentos);
  assert.equal(after.mochila, before.mochila);
  assert.deepEqual(after.insignias, before.insignias);

  for (const bad of [null, 'texto', 42, [], { versao_resumo: 99 }, { versao_resumo: 1 }])
    assert.equal(sanitizeSaveSummary(bad), null);
});

test('exportar e importar o resumo valida a versão e nunca envia o save inteiro', () => {
  const text = JSON.stringify(resumo());
  const back = parseResumoExport(text);
  assert.equal(back.versao_resumo, RESUMO_VERSION);
  assert.equal(back.treinador.nome, 'TESTE');
  assert.equal(
    resumoFileName(new Date('2026-12-19T12:00:00Z')),
    'pokeatlas-resumo-2026-12-19.json',
  );

  assert.throws(() => parseResumoExport('nada'), /JSON válido/);
  assert.throws(() => parseResumoExport('{"versao_resumo":2}'), /Versão de resumo/);
  assert.throws(() => parseResumoExport('{}'), /não parece um resumo/);
  // O resumo exportado não contém o save bruto (pos, clima, flags internas…).
  assert.ok(!text.includes('pue_rev_brock'));
  assert.ok(!text.includes('"pos"'));
});

test('o resumo fica coberto pelo Backup do progresso existente', () => {
  const storage = (() => {
    const map = new Map([
      ['pokeatlas-caught', '[25]'],
      ['pokeatlas-save-summary', JSON.stringify(resumo())],
      ['outro-app', '"não exportar"'],
    ]);
    return {
      get length() {
        return map.size;
      },
      key: (i) => [...map.keys()][i] ?? null,
      getItem: (k) => map.get(k) ?? null,
      setItem: (k, v) => map.set(k, String(v)),
      removeItem: (k) => map.delete(k),
    };
  })();
  const backup = parseBackup(JSON.stringify(createBackup(storage)));
  assert.equal(backup.data['pokeatlas-save-summary'].treinador.nome, 'TESTE');
  assert.ok(!('outro-app' in backup.data));
});

test('resumo vindo do save pré-0.4.0 nunca chega a ser extraído', () => {
  const old = JSON.parse(rawSave);
  old.game_version = '0.3.0';
  assert.throws(() => extractSaveSummary(validateGameSave(JSON.stringify(old))));
  const demo = JSON.parse(rawSave);
  demo.pue_build = 'demo';
  assert.throws(() => validateGameSave(JSON.stringify(demo)));
});

test('resumo de outro save menor também valida e descreve sem inventar dados', () => {
  const minimal = {
    pue_build: 'full',
    pue_version: '1.0.0',
    game_version: '0.4.0',
    location: null,
    state: { player_name: 'Novato', party: [], box: [], bag: {}, flags: {} },
  };
  const summary = extractSaveSummary(validateGameSave(JSON.stringify(minimal)));
  const view = describeResumo(summary);
  assert.equal(view.dex.capturados, 0);
  assert.equal(view.insignias.length, 0);
  assert.equal(view.treinador.nome, 'Novato');
  assert.equal(view.treinador.localizacao, null, 'campo ausente fica como está, não inventado');
  assert.equal(view.insignias.length, 0);
  assert.equal(summarySpeciesIds(summary).length, 0);
});

test('resumo guarda relógio do jogo e zonas visitadas para a Caça Alfa, com ida-e-volta', () => {
  const summary = resumo();
  assert.equal(summary.relogio_jogo_minutos, 4059.51);
  assert.deepEqual(summary.zonas_visitadas, [
    'pallet_town',
    'pallet_woods',
    'pewter_city',
    'route_1',
    'route_2',
    'route_22',
    'route_26',
    'route_3',
    'viridian_city',
    'viridian_forest',
    'viridian_old_woods',
  ]);
  // Ida-e-volta pelo localStorage/exportação preserva os campos novos.
  const restored = sanitizeSaveSummary(JSON.parse(JSON.stringify(summary)));
  assert.equal(restored.relogio_jogo_minutos, 4059.51);
  assert.deepEqual(restored.zonas_visitadas, summary.zonas_visitadas);
  const exported = parseResumoExport(JSON.stringify(summary));
  assert.equal(exported.relogio_jogo_minutos, 4059.51);
  assert.deepEqual(exported.zonas_visitadas, summary.zonas_visitadas);
  // Resumo antigo, sem os campos: relógio fica a informar (null), nunca 0.
  const legacy = JSON.parse(JSON.stringify(summary));
  delete legacy.relogio_jogo_minutos;
  delete legacy.zonas_visitadas;
  const restoredLegacy = sanitizeSaveSummary(legacy);
  assert.equal(restoredLegacy.relogio_jogo_minutos, null);
  assert.deepEqual(restoredLegacy.zonas_visitadas, []);
});

test('save summary tolerates absent and invalid timestamps without losing the trainer', () => {
  for (const saved_at of [undefined, null, '', '  ', 'invalid', false, 1e20, -1e20]) {
    const summary = extractSaveSummary({ saved_at, state: { player_name: 'Synthetic' } });
    assert.equal(summary.save_gravado_em, null);
    assert.equal(summary.treinador.nome, 'Synthetic');
  }
  for (const saved_at of [1767225600, '1767225600']) {
    assert.equal(
      extractSaveSummary({ saved_at, state: {} }).save_gravado_em,
      '2026-01-01T00:00:00.000Z',
    );
  }
});
