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

  const atlasPreview = await page.evaluate(async (url) => {
    const response = await fetch(url);
    const cached = await caches.match(url);
    return { text: await response.text(), cached: Boolean(cached) };
  }, `${preview}maps/hibrido/probe.webp`);
  expect(atlasPreview).toEqual({ text: 'preview atlas probe', cached: false });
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

test('atlas offline mantém artes visitadas, pontos e fallback com revalidação', async ({
  page,
  context,
}) => {
  await openProduction(page);
  const cacheName = 'pokeatlas-atlas-webp-v1';
  const map = production + '#map';
  const pallet = production + '#map/place/pallet?atlas=pallet_town';
  const localImage = page.locator(
    '.atlas-local-view img[draggable=false][src$="/pallet_town.webp"]',
  );
  const worldImage = page.locator('.pue-map-stage > img');
  const naturalWidth = (image) => image.evaluate((el) => el.naturalWidth);
  const zoom = page.getByRole('button', { name: 'Aproximar mapa local' });
  const palletImage = new URL('maps/hibrido/pallet_town.webp', page.url()).href;

  await context.setOffline(true);
  await page.goto(map);
  await expect(
    page.getByText('Imagem do mapa indisponível. Selecione um destino na lista.'),
  ).toBeVisible();
  await page.goto(pallet);
  await expect(
    page.getByText('Imagem indisponível. Consulte os encontros e pontos.'),
  ).toBeVisible();

  await context.setOffline(false);
  await expect.poll(() => naturalWidth(localImage)).toBeGreaterThan(0);
  await expect.poll(() => naturalWidth(worldImage)).toBeGreaterThan(0);
  const cached = () =>
    page.evaluate(
      async ({ cacheName, palletImage }) => {
        return Boolean(await (await caches.open(cacheName)).match(palletImage));
      },
      { cacheName, palletImage },
    );
  await expect.poll(cached).toBe(true);

  // A mesma URL pode receber nova arte. A resposta atualizada substitui a anterior em segundo plano.
  await page.evaluate(
    async ({ cacheName, palletImage }) => {
      const cache = await caches.open(cacheName);
      const response = await cache.match(palletImage);
      await cache.put(
        palletImage,
        new Response(await response.blob(), {
          headers: { 'Content-Type': 'image/webp', 'X-Atlas-Test': 'stale' },
        }),
      );
    },
    { cacheName, palletImage },
  );
  await page.reload();
  await expect
    .poll(() =>
      page.evaluate(
        async ({ cacheName, palletImage }) => {
          const response = await (await caches.open(cacheName)).match(palletImage);
          return Boolean(response && !response.headers.has('X-Atlas-Test'));
        },
        { cacheName, palletImage },
      ),
    )
    .toBe(true);

  await context.setOffline(true);
  expect((await page.reload()).fromServiceWorker()).toBe(true);
  await expect.poll(() => naturalWidth(worldImage)).toBeGreaterThan(0);
  await expect.poll(() => naturalWidth(localImage)).toBeGreaterThan(0);
  await expect(zoom).toBeEnabled();
  await zoom.click();
  const pin = page.locator('.atlas-local-pin').first();
  await expect(pin).toBeVisible();
  await pin.focus();
  await page.keyboard.press('Enter');
  await expect(pin).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Mapa-múndi', exact: true }).click();
  await expect(worldImage).toBeVisible();
});
