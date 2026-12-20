import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { characterPortrait } from '../src/characterPortraits.js';
import { pokeatlasPortraits } from '../src/data/pokeatlasPortraits.js';
import { chapters } from '../src/data/guide.js';
import battles from '../src/data/pue-battle-rosters.json' with { type: 'json' };

function checkImage(portrait, context) {
  assert.ok(portrait, context);
  if (portrait.file.startsWith('data:image/')) return; // arte embutida (Galáctica)
  const file = new URL('../public/trainers/pue/versus/' + portrait.file, import.meta.url);
  assert.equal(readFileSync(file).subarray(1, 4).toString(), 'PNG', context);
}

test('personagens sem arte canônica usam retrato próprio do PokéAtlas', () => {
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
    own: false,
  });
  // Treinadores regionais têm arte oficial da classe no jogo
  // (data/trainer_portraits.json do PUE 1.0.9): não são ilustrativos.
  assert.equal(characterPortrait('pue_r26_camper_davi').illustrative, false);
  assert.equal(characterPortrait('pue_ceo_swimmer_marina').illustrative, false);
  assert.equal(characterPortrait('pue_dockhand_vermilion').illustrative, false);
  // Sem arte no jogo (NPC do guia, Liga História, regional sem classe
  // mapeada): arte própria do PokéAtlas, embutida, nunca ilustrativa.
  for (const id of [
    'guide-bill',
    'guide-daisy',
    'liga-celso',
    'liga-elisa',
    'pue_r26_cooltrainer_iris',
    'pue_vg_cora',
    'pue_r5l_tamer_inacio',
  ]) {
    const portrait = characterPortrait(id);
    assert.equal(portrait.illustrative, false, id);
    assert.equal(portrait.own, true, id);
    assert.ok(portrait.file.startsWith('data:image/webp;base64,'), id);
  }
  // Equipe Galáctica: arte própria aprovada, não ilustrativa.
  for (const id of ['pue_galactic_pewter', 'Recruta Galáctico', 'Saturn']) {
    const portrait = characterPortrait(id);
    assert.equal(portrait.illustrative, false, id);
    assert.equal(portrait.own, true, id);
    assert.ok(portrait.file.startsWith('data:image/webp;base64,'), id);
  }
});

test('são 30 retratos próprios embutidos, todos WebP válidos', () => {
  const entries = Object.entries(pokeatlasPortraits);
  assert.equal(entries.length, 30);
  for (const [id, file] of entries) {
    const bytes = Buffer.from(file.split(',')[1], 'base64');
    assert.equal(bytes.subarray(0, 4).toString(), 'RIFF', id);
    assert.equal(bytes.subarray(8, 12).toString(), 'WEBP', id);
  }
});
