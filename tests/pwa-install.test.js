import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INSTALL_REOFFER_AFTER_MS,
  isStandaloneDisplay,
  parseDismissedAt,
  shouldOfferInstall,
} from '../src/pwa.js';

const now = 1_800_000_000_000;

test('convite de instalação só com prompt do navegador e fora do app instalado', () => {
  assert.equal(
    shouldOfferInstall({ hasPrompt: true, standalone: false, dismissedAt: null, now }),
    true,
  );
  assert.equal(
    shouldOfferInstall({ hasPrompt: false, standalone: false, dismissedAt: null, now }),
    false,
  );
  assert.equal(
    shouldOfferInstall({ hasPrompt: true, standalone: true, dismissedAt: null, now }),
    false,
  );
});

test('dispensa do convite vale por 30 dias, depois pode oferecer de novo', () => {
  const dismissedAt = now - INSTALL_REOFFER_AFTER_MS + 1000;
  assert.equal(shouldOfferInstall({ hasPrompt: true, standalone: false, dismissedAt, now }), false);
  assert.equal(
    shouldOfferInstall({
      hasPrompt: true,
      standalone: false,
      dismissedAt: now - INSTALL_REOFFER_AFTER_MS,
      now,
    }),
    true,
  );
});

test('parseDismissedAt ignora valores inválidos do localStorage', () => {
  assert.equal(parseDismissedAt(String(now)), now);
  assert.equal(parseDismissedAt(null), null);
  assert.equal(parseDismissedAt('ontem'), null);
  assert.equal(parseDismissedAt('-5'), null);
  assert.equal(parseDismissedAt('0'), null);
});

test('isStandaloneDisplay reconhece display-mode e o sinal do Safari', () => {
  assert.equal(
    isStandaloneDisplay(() => ({ matches: true })),
    true,
  );
  assert.equal(
    isStandaloneDisplay(() => ({ matches: false })),
    false,
  );
  assert.equal(
    isStandaloneDisplay(() => ({ matches: false }), true),
    true,
  );
  assert.equal(isStandaloneDisplay(undefined), false);
});
