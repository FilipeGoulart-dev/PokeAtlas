import { test, expect } from '@playwright/test';
import { mockSprites } from '../e2e/sprites.js';

const production = '/PokeAtlas/';
const preview = '/PokeAtlas/preview/pr-999/';

async function openProduction(page) {
  await mockSprites(page);
  await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
  await page.goto(production);
  await expect(page.getByRole('heading', { name: /Nove gerações/ })).toBeVisible();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) {
      await new Promise((resolve) =>
        navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true }),
      );
    }
  });
  expect(await page.evaluate(() => navigator.serviceWorker.controller?.scriptURL)).toContain(
    '/PokeAtlas/sw.js',
  );
}

test('o service worker da produção não substitui o HTML de um preview de PR', async ({ page }) => {
  await openProduction(page);
  const response = await page.goto(preview);
  expect(response.status()).toBe(200);
  expect(response.fromServiceWorker()).toBe(false);
  await expect(page.getByRole('heading', { name: 'Preview da PR 999' })).toBeVisible();
});

test('o cache de artes da produção não congela arquivos de um preview', async ({ page }) => {
  await openProduction(page);
  const readArtwork = () =>
    page.evaluate(async (url) => (await fetch(url)).text(), `${preview}art/probe.svg`);
  const first = await readArtwork();
  const second = await readArtwork();
  expect(first).toMatch(/versao-\d+/);
  expect(second).toMatch(/versao-\d+/);
  expect(second).not.toBe(first);
});

test('manifest instalável preso ao escopo de produção', async ({ page }) => {
  await openProduction(page);
  const manifest = await page.evaluate(async () => {
    const link = document.querySelector('link[rel="manifest"]');
    return { href: link?.getAttribute('href'), body: await (await fetch(link.href)).json() };
  });
  expect(manifest.href).toContain('/PokeAtlas/manifest.webmanifest');
  expect(manifest.body.id).toBe('/PokeAtlas/');
  expect(manifest.body.start_url).toBe('/PokeAtlas/');
  expect(manifest.body.scope).toBe('/PokeAtlas/');
  expect(manifest.body.display).toBe('standalone');
  expect(manifest.body.icons.map((icon) => icon.purpose)).toContain('maskable');
  expect(manifest.body.shortcuts.map((shortcut) => shortcut.url)).toContain('/PokeAtlas/#map');
});

test('sprite externo já visto continua disponível offline pelo cache', async ({
  page,
  context,
}) => {
  // O fetch passa pelo service worker: intercepta no contexto, não na página.
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=',
    'base64',
  );
  await context.route('https://assets.pokestats.gg/**', (route) =>
    route.fulfill({ status: 200, contentType: 'image/png', body: png }),
  );
  await openProduction(page);
  const sprite = 'https://assets.pokestats.gg/pokeapi/v1/pokemon/25.webp';
  await page.evaluate(async (url) => {
    await fetch(url, { mode: 'no-cors' });
  }, sprite);
  await expect
    .poll(() =>
      page.evaluate(async (url) => {
        const cache = await caches.open('pokeatlas-sprites-externos');
        return Boolean(await cache.match(url));
      }, sprite),
    )
    .toBe(true);
  await context.setOffline(true);
  const servedOffline = await page.evaluate(async (url) => {
    try {
      const response = await fetch(url, { mode: 'no-cors' });
      return response.type === 'opaque' || response.ok;
    } catch {
      return false;
    }
  }, sprite);
  expect(servedOffline).toBe(true);
});

test('a produção continua abrindo offline com o service worker', async ({ page, context }) => {
  await openProduction(page);
  await context.setOffline(true);
  const response = await page.goto(production);
  expect(response.fromServiceWorker()).toBe(true);
  const avatar = page.locator('.trainer-profile-button img');
  await expect(avatar).toHaveAttribute('src', '/PokeAtlas/trainers/pue/versus/blue.png');
  await expect.poll(() => avatar.evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);
  await expect(page.getByRole('heading', { name: /Nove gerações/ })).toBeVisible();
});
