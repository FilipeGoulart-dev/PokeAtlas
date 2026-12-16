import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  trainerAvatars,
  trainerAvatarPath,
  cleanTrainerName,
  resolveTrainerProfile,
  TRAINER_NAME_LIMIT,
  ONBOARDING_STORAGE_KEY,
  hasCompletedOnboarding,
  markOnboardingCompleted,
} from '../src/trainerProfile.js';

test('trainer avatars use only local portraits and keep classic selection IDs', () => {
  assert.equal(trainerAvatars.filter(({ id }) => !id.startsWith('pue_')).length, 17);
  assert.equal(trainerAvatars.filter(({ id }) => id.startsWith('pue_')).length, 19);
  assert.equal(resolveTrainerProfile('Kai', 'pue_kai_historia').avatar.portrait, 'pue_v1_kai.png');
  assert.equal(resolveTrainerProfile('Lia', 'pue_lia_historia').avatar.portrait, 'pue_v1_lia.png');
  assert.equal(new Set(trainerAvatars.map((a) => a.id)).size, trainerAvatars.length);
  assert.ok(trainerAvatars.some((a) => a.name === 'Red'));
  assert.ok(trainerAvatars.some((a) => a.name === 'Leaf'));
  for (const avatar of trainerAvatars) {
    const path = trainerAvatarPath(avatar);
    assert.match(path, /^\/trainers\/pue\/versus\/[a-z0-9_]+\.png$/);
    const image = readFileSync(new URL(`../public${path}`, import.meta.url));
    assert.equal(image.subarray(1, 4).toString(), 'PNG');
    assert.ok(image.readUInt32BE(16) > 96);
  }
});

test('names keep accents, remove extra spaces and have a bounded display length', () => {
  assert.equal(cleanTrainerName('  João   da Silva  '), 'João da Silva');
  assert.equal(cleanTrainerName('Ágata'), 'Ágata');
  assert.equal(cleanTrainerName('  '), '');
  assert.equal(cleanTrainerName(null), '');
  assert.equal(cleanTrainerName({}), '');
  assert.equal(cleanTrainerName('a'.repeat(100)).length, TRAINER_NAME_LIMIT);
  assert.equal(cleanTrainerName('\u0000Ana\u007f'), 'Ana');
});

test('invalid stored names and avatar IDs fall back to safe defaults', () => {
  for (const value of [null, undefined, {}, [], 42, '   '])
    assert.equal(resolveTrainerProfile(value, 'invalid').name, 'Treinador');
  for (const value of [null, undefined, {}, '../../file', 'https://example.com/avatar.png'])
    assert.equal(resolveTrainerProfile('João', value).avatar.id, 'rival_early');
  assert.deepEqual(resolveTrainerProfile('  Filipe  ', 'leaf'), {
    name: 'Filipe',
    avatar: { id: 'leaf', name: 'Leaf', portrait: 'green_battle.png' },
  });
});

test('first-time onboarding state starts false and persists true once completed', () => {
  const store = new Map();
  const mockStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
  };
  assert.equal(hasCompletedOnboarding(mockStorage), false);
  store.set(ONBOARDING_STORAGE_KEY, 'false');
  assert.equal(hasCompletedOnboarding(mockStorage), false);
  store.set(ONBOARDING_STORAGE_KEY, '{malformed');
  assert.equal(hasCompletedOnboarding(mockStorage), false);

  markOnboardingCompleted(mockStorage);
  assert.equal(hasCompletedOnboarding(mockStorage), true);
});
