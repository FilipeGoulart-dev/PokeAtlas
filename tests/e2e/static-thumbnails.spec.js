import { test, expect } from '@playwright/test';
import { mockSprites } from './sprites.js';

const root = 'https://assets.pokestats.gg/pokeapi/v1/';
const games = [
  'generation-ix/scarlet-violet',
  'generation-ix/legends-za',
  'generation-ix/champions',
  'generation-viii/brilliant-diamond-shining-pearl',
  'generation-viii/sword-shield',
];
const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=',
  'base64',
);

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
});

test('miniaturas de Kanto e das outras gerações usam a mesma fonte estática nas ferramentas', async ({
  page,
}) => {
  await mockSprites(page);
  await page.goto('/#breeding');
  await page.getByRole('button', { name: 'Selecionar Parceiro A' }).click();
  const search = page.getByLabel('Buscar Pokémon para Parceiro A');
  const option = page.locator('[data-testid="parent-card-A"] .parent-picker-option');
  for (const [name, id] of [
    ['Bulbasaur', 1],
    ['Mew', 151],
    ['Chikorita', 152],
    ['Steelix', 208],
    ['Gible', 443],
    ['Pecharunt', 1025],
  ]) {
    await search.fill(name);
    const exact = option
      .filter({ hasText: `#${String(id).padStart(id > 151 ? 4 : 3, '0')} ${name}` })
      .first();
    await expect(exact.locator('img')).toHaveAttribute(
      'src',
      `${root}pokemon/versions/generation-ix/scarlet-violet/${id}.webp`,
    );
  }
  await page.goto('/#map-pba');
  await page.getByRole('button', { name: 'Abrir PALLET TOWN' }).click();
  await expect(
    page
      .getByRole('region', { name: 'Pokémon em Pallet Town' })
      .getByRole('button', { name: 'Ver captura de Pidgey' })
      .locator('img'),
  ).toHaveAttribute('src', `${root}pokemon/versions/generation-ix/scarlet-violet/16.webp`);
  await page.goto('/#guide');
  await expect(page.locator('.chapter-pokemon')).toHaveAttribute(
    'src',
    `${root}pokemon/versions/generation-ix/scarlet-violet/1.webp`,
  );
});

test('miniatura de Kanto segue a ordem das fontes antes de chegar à reserva local', async ({
  page,
}) => {
  const requested = [];
  await page.route('https://assets.pokestats.gg/**', (route) => {
    const url = route.request().url();
    if (url.endsWith('/25.webp')) {
      requested.push(url);
      return route.abort();
    }
    return route.fulfill({ status: 200, contentType: 'image/png', body: png });
  });
  await page.goto('/#guide');
  await page.getByRole('button', { name: /A encomenda e a Pokédex/ }).click();
  const sprite = page.locator('.chapter-pokemon');
  await expect(sprite).toHaveAttribute('src', '/sprites/25.png');
  await expect
    .poll(() => sprite.evaluate((img) => img.complete && img.naturalWidth > 0))
    .toBe(true);
  expect(requested).toEqual([
    ...games.map((game) => `${root}pokemon/versions/${game}/25.webp`),
    `${root}pokemon/25.webp`,
  ]);
  expect(requested.every((url) => !url.includes('/anim/'))).toBe(true);
});

test('sem reservas locais, miniaturas modernas mostram o ícone de reserva após falhas', async ({
  page,
}) => {
  await page.route('https://assets.pokestats.gg/**', (route) => route.abort());
  await page.goto('/#breeding');
  await page.getByRole('button', { name: 'Selecionar Parceiro A' }).click();
  const search = page.getByLabel('Buscar Pokémon para Parceiro A');
  await search.fill('Chikorita');
  const sprite = page.locator('[data-testid="parent-card-A"] .parent-picker-option img').first();
  await expect(sprite).toHaveAttribute('src', '/favicon.svg');
  await expect
    .poll(() => sprite.evaluate((img) => img.complete && img.naturalWidth > 0))
    .toBe(true);
});
