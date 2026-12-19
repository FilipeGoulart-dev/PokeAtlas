import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { characterPortrait } from '../src/characterPortraits.js';
import { chapters } from '../src/data/guide.js';
import battles from '../src/data/pue-battle-rosters.json' with { type: 'json' };

function checkImage(portrait, context) {
  assert.ok(portrait, context);
  if (portrait.file.startsWith('data:image/')) return; // arte embutida (Galáctica)
  const file = new URL('../public/trainers/pue/versus/' + portrait.file, import.meta.url);
  assert.equal(readFileSync(file).subarray(1, 4).toString(), 'PNG', context);
}

test('personagens sem arte canônica usam retratos identificados como ilustrativos', () => {
  const records = [
    ...battles.enemies,
    ...battles.appearances,
    ...Object.values(battles.rivals).flat(),
    ...battles.league.rounds.flatMap(({ entrants }) => entrants),
    ...battles.league.final,
    ...battles.league.elite,
    ...battles.league.story.entrants,
    ...battles.league.story.exams,
    battles.league.story.champion,
  ];
  for (const record of records) {
    if (record.participants) {
      for (const { name } of record.participants)
        checkImage(characterPortrait('guide-' + name.toLowerCase()), name);
    } else {
      checkImage(characterPortrait(record.id ?? record.name), record.name);
    }
  }
  for (const chapter of chapters) {
    if (chapter.portraitId) checkImage(characterPortrait(chapter.portraitId), chapter.title);
    for (const { id, portrait } of Object.values(chapter.stepArt ?? {}).flat()) {
      checkImage(characterPortrait(id, portrait), chapter.title);
    }
  }
  assert.deepEqual(characterPortrait('e4_lorelei'), {
    file: 'pue_v1_lorelei_10_luta.png',
    illustrative: false,
  });
  // Treinadores regionais têm arte oficial da classe no jogo
  // (data/trainer_portraits.json do PUE 1.0.9): não são ilustrativos.
  assert.equal(characterPortrait('pue_r26_camper_davi').illustrative, false);
  assert.equal(characterPortrait('pue_ceo_swimmer_marina').illustrative, false);
  assert.equal(characterPortrait('pue_dockhand_vermilion').illustrative, false);
  // Sem arte no jogo (NPC do guia, Liga História, classe sem retrato): ilustrativo.
  assert.deepEqual(characterPortrait('guide-bill'), {
    file: 'super_nerd_2.png',
    illustrative: true,
  });
  assert.equal(characterPortrait('guide-bill', 'oak.png').illustrative, false);
  // Equipe Galáctica: arte própria aprovada, não ilustrativa.
  for (const id of ['pue_galactic_pewter', 'Recruta Galáctico', 'Saturn']) {
    const portrait = characterPortrait(id);
    assert.equal(portrait.illustrative, false, id);
    assert.ok(portrait.file.startsWith('data:image/webp;base64,'), id);
  }
});
