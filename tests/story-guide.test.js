import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { chapters } from '../src/data/guide.js';
import { mapNodes } from '../src/data/kanto-map.js';
import { localSprite } from '../src/pokemonSprites.js';
import { createBackup, describeBackup, parseBackup } from '../src/backup.js';

test('o roteiro acompanha os arcos documentados e mantém retratos e Pokémon locais', () => {
  assert.deepEqual(
    chapters.map((c) => c.id),
    [1, 2, 21, 3, 20, 4, 5, 8, 9, 6, 7, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19],
  );
  for (const chapter of chapters) {
    assert.ok(chapter.steps.length >= 3);
    const portraits = [
      chapter.portrait,
      chapter.scenePortrait?.file,
      ...Object.values(chapter.stepArt ?? {}).flat().map(({ portrait }) => portrait),
    ].filter(Boolean);
    for (const file of portraits) assert.ok(existsSync('public/trainers/pue/versus/' + file), file);
    assert.ok(localSprite(chapter.pokemon));
    assert.ok(existsSync(`public/sprites/${chapter.pokemon}.png`));
  }
  assert.equal(readFileSync('public/sprites/208.png').subarray(1, 4).toString(), 'PNG');
  const text = chapters.flatMap((c) => [...c.steps, c.tip]).join(' ');
  for (const clue of [
    'pue_historia',
    'Daisy',
    'Galáctica',
    'Looker',
    'Gyarados',
    'TM28',
    'Rhyhorn',
    'Lia',
    'Janine',
    'Nádia',
    'Sabrina',
    'Catálogo do Leilão',
    'Calibrador Portátil',
    'Articuno, Zapdos e Moltres',
    'Silph',
  ]) {
    assert.ok(text.includes(clue), clue);
  }
  assert.match(chapters.find(({ id }) => id === 12).tip, /carona.*opcional/);
  assert.match(chapters.at(-1).steps.at(-1), /créditos/);
});

test('links do mapa apontam somente para etapas relacionadas disponíveis', () => {
  const chapter = (id) => mapNodes.find((node) => node.id === id).chapter;
  assert.equal(chapter('pewter'), 3);
  assert.equal(chapter('moon'), 4);
  assert.equal(chapter('cerulean'), 5);
  assert.equal(chapter('fuchsia'), 6);
  assert.equal(chapter('vermilion'), 8);
  assert.equal(chapter('celadon'), 9);
  assert.equal(chapter('saffron'), 10);
  assert.equal(chapter('indigo'), 14);
  assert.equal(chapter('tower'), undefined);
  assert.ok(mapNodes.every((node) => !node.chapter || chapters.some((c) => c.id === node.chapter)));
});

test('backup preserva o progresso antigo sem confundi-lo com a nova história', () => {
  const storage = {
    length: 2,
    key: (i) => ['pokeatlas-progress', 'pokeatlas-story-progress'][i],
    getItem: (key) => (key === 'pokeatlas-progress' ? '[1,2,12]' : '[1,3]'),
  };
  const backup = parseBackup(createBackup(storage));
  assert.deepEqual(backup.data['pokeatlas-progress'], [1, 2, 12]);
  assert.deepEqual(backup.data['pokeatlas-story-progress'], [1, 3]);
  assert.equal(describeBackup(backup).progress, 2);
  delete backup.data['pokeatlas-story-progress'];
  assert.equal(describeBackup(backup).progress, 0);
});
