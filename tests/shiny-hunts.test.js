import test from 'node:test';
import assert from 'node:assert/strict';
import { shinyChance, attemptsForChance } from '../src/shinyHunts.js';

test('chance shiny acumulada e marcos seguem tentativas independentes', () => {
  assert.equal(shinyChance(0, 8192), 0);
  assert.equal(shinyChance(1, 1), 1);
  assert.equal(shinyChance(2, 2), 0.75);
  assert.equal(attemptsForChance(0.5, 8192), 5678);
  assert.equal(attemptsForChance(0.9, 8192), 18862);
  assert.equal(shinyChance(1, 0), null);
});
