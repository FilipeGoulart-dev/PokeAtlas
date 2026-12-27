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
  const parent = page.getByRole('combobox', { name: 'Pokémon depositado', exact: true });
  for (const id of [1, 151, 152, 208, 443]) {
    await parent.selectOption(String(id));
    const img = page.locator('.daycare-parent img');
    await expect(img).toHaveAttribute('src', new RegExp('/' + id + '\\.((webp)|(png))$'));
  }
  await page.goto('/#map-pba');
  await page.getByRole('button', { name: 'Abrir PALLET TOWN' }).click();
  await page.getByRole('button', { name: 'Encontros e pontos' }).click();
  await expect(
    page
      .getByRole('complementary', { name: 'Detalhes do destino' })
      .getByRole('button', { name: 'Ver captura de Pidgey', exact: true })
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
  await page.getByRole('combobox', { name: 'Pokémon depositado', exact: true }).selectOption('152');
  const sprite = page.locator('.daycare-parent img');
  await expect(sprite).toHaveAttribute('src', '/favicon.svg');
  await expect
    .poll(() => sprite.evaluate((img) => img.complete && img.naturalWidth > 0))
    .toBe(true);
});
