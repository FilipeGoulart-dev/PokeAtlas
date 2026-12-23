import test from 'node:test';
import assert from 'node:assert/strict';
import { extractSaveSummary, sanitizeSaveSummary } from '../src/saveImport.js';
import {
  CHECKLIST_ITEMS,
  POSTGAME_DATA,
  buildChecklist,
  postGameSaveInfo,
  sanitizeManualMarks,
} from '../src/postGame.js';

const saveWithFlags = (flags) => ({
  state: {
    flags,
    badges: [],
    dex_caught: [],
    dex_seen: [],
    party: [],
    box: [],
    player_name: 'TESTE',
    play_time: 0,
    money: 0,
  },
  pue_version: '1.0.11',
  game_version: '1.0.11',
});

test('dataset do pós-jogo: 8 itens, versão 1.0.11 e guia do Santuário completo', () => {
  assert.equal(POSTGAME_DATA.versao, '1.0.11');
  assert.equal(POSTGAME_DATA.itens.length, 8);
  const ids = POSTGAME_DATA.itens.map((item) => item.id);
  assert.deepEqual(ids, [
    'mewtwo',
    'lia',
    'bruno',
    'lance',
    'revanches',
    'liga-torneio',
    'ovos-aves',
    'santuario',
  ]);
  assert.equal(POSTGAME_DATA.santuario.salas.length, 9);
  assert.equal(POSTGAME_DATA.santuario.chefe.nivel, 27);
  // Rótulos honestos: aves e Santuário NÃO são pós-Liga.
  const aves = POSTGAME_DATA.itens.find((item) => item.id === 'ovos-aves');
  const santuario = POSTGAME_DATA.itens.find((item) => item.id === 'santuario');
  assert.match(aves.requisito, /NÃO é pós-Liga/);
  assert.match(santuario.requisito, /NÃO é pós-Liga/);
});

test('checklist tem 9 itens: 7 automáticos e 2 manuais (Bruno/Lance)', () => {
  assert.equal(CHECKLIST_ITEMS.length, 9);
  assert.deepEqual(
    CHECKLIST_ITEMS.filter((item) => item.tipo === 'manual').map((item) => item.id),
    ['bruno', 'lance'],
  );
});

test('extensão do save: os 7 grupos do pós-jogo saem das flags', () => {
  const resumo = extractSaveSummary(
    saveWithFlags({
      pue_hall_fama: true,
      league_champion: true,
      mewtwo_event_done: true,
      mewtwo_caught: true,
      pue_ovo_sf_articuno: true,
      pue_ovos_sf_articuno: 2,
      pue_ovo_vc_moltres: true,
      pue_dg1_vitorias: 3,
      pue_dg1_primeira: true,
      pue_dg1_s1: true,
      pue_dg1_s3: true,
      pue_rev_trainer_a: { s: 1 },
      pue_rev_pue_lia_revanche: { s: 2 },
      pue_liga_edicoes: 4,
    }),
  );
  const pos = resumo.pos_jogo;
  assert.equal(pos.campeao.hall_fama, true);
  assert.equal(pos.campeao.league_champion, true);
  assert.equal(pos.mewtwo.capturado, true);
  assert.equal(pos.ovos.articuno.ovo, true);
  assert.equal(pos.ovos.articuno.total, 2);
  assert.equal(pos.ovos.zapdos.ovo, false);
  assert.equal(pos.ovos.moltres.ovo, true);
  assert.equal(pos.santuario.vitorias, 3);
  assert.deepEqual(pos.santuario.salas_secretas, ['s1', 's3']);
  assert.equal(pos.revanches.treinadores.length, 2);
  assert.equal(pos.revanches.lia_especial, true);
  assert.equal(pos.liga_edicoes, 4);
});

test('round-trip: resumo guardado e reimportado mantém o pós-jogo', () => {
  const resumo = extractSaveSummary(
    saveWithFlags({
      pue_hall_fama: true,
      mewtwo_caught: true,
      pue_ovo_r10_zapdos: true,
      pue_ovos_r10_zapdos: 1,
      pue_dg1_vitorias: 1,
      pue_dg1_s2: true,
      pue_rev_trainer_b: { s: 1 },
      pue_liga_edicoes: 2,
    }),
  );
  const guardado = sanitizeSaveSummary(JSON.parse(JSON.stringify(resumo)));
  assert.ok(guardado, 'resumo deve sobreviver ao sanitize');
  assert.equal(guardado.pos_jogo.campeao.hall_fama, true);
  assert.equal(guardado.pos_jogo.mewtwo.capturado, true);
  assert.equal(guardado.pos_jogo.ovos.zapdos.ovo, true);
  assert.equal(guardado.pos_jogo.santuario.vitorias, 1);
  assert.deepEqual(guardado.pos_jogo.santuario.salas_secretas, ['s2']);
  assert.deepEqual(guardado.pos_jogo.revanches.treinadores, ['trainer_b']);
  assert.equal(guardado.pos_jogo.liga_edicoes, 2);
});

test('checklist sem save: automáticos viram sem-save e manuais aceitam marcação', () => {
  const { items, feitos } = buildChecklist(null, { bruno: true });
  assert.equal(feitos, 1);
  const campeao = items.find((item) => item.id === 'campeao');
  assert.equal(campeao.estado, 'sem-save');
  const bruno = items.find((item) => item.id === 'bruno');
  assert.equal(bruno.estado, 'feito');
  const lance = items.find((item) => item.id === 'lance');
  assert.equal(lance.estado, 'manual');
});

test('checklist com save: estados refletem as marcas, com parcial no Santuário', () => {
  const resumo = extractSaveSummary(
    saveWithFlags({
      pue_hall_fama: true,
      mewtwo_gone: true,
      mewtwo_event_done: true,
      pue_dg1_s1: true,
    }),
  );
  const { items, feitos } = buildChecklist(resumo, {});
  const byId = new Map(items.map((item) => [item.id, item.estado]));
  assert.equal(byId.get('campeao'), 'feito');
  assert.equal(byId.get('mewtwo'), 'feito');
  assert.equal(byId.get('ovo-articuno'), 'pendente');
  assert.equal(byId.get('santuario-chefe'), 'pendente');
  assert.equal(byId.get('santuario-segredos'), 'parcial');
  assert.equal(feitos, 2);
  const info = postGameSaveInfo(resumo);
  assert.equal(info.ligaEdicoes, null);
  assert.equal(info.revanchesTreinadores, 0);
});

test('resumo antigo (sem pos_jogo) é tratado como sem-save, sem quebrar', () => {
  const { items } = buildChecklist({ versao_resumo: 1 }, {});
  assert.equal(items.find((item) => item.id === 'campeao').estado, 'sem-save');
  assert.equal(postGameSaveInfo({ versao_resumo: 1 }), null);
});

test('marcações manuais: só ids manuais conhecidos e só true sobrevivem', () => {
  assert.deepEqual(sanitizeManualMarks({ bruno: true, lance: false, campeao: true, x: true }), {
    bruno: true,
  });
  assert.deepEqual(sanitizeManualMarks(null), {});
  assert.deepEqual(sanitizeManualMarks(['bruno']), {});
});
