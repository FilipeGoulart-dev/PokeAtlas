import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
  await page.route('https://assets.pokestats.gg/**', (route) => route.abort());
});

test('plaquinhas das nove regiões selecionam encontros ou indicam dados indisponíveis', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Abrir menu', exact: true }).click();
  await page.getByRole('button', { name: 'Mapa de encontros' }).first().click();
  const select = page.getByLabel('Região do mapa');
  await expect(
    page.getByRole('group', { name: 'Mapa isométrico interativo de Kanto' }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Pewter City', exact: true })).toBeVisible();
  for (const [region, label, city] of [
    ['2', 'Johto', 'New Bark Town'],
    ['3', 'Hoenn', 'Littleroot Town'],
    ['4', 'Sinnoh', 'Twinleaf Town'],
    ['5', 'Unova', 'Nuvema Town'],
    ['6', 'Kalos', 'Aquacorde Town'],
    ['7', 'Alola', 'Iki Town'],
    ['8', 'Galar', 'Wedgehurst'],
    ['10', 'Paldea', 'Mesagoza'],
  ]) {
    await select.selectOption(region);
    const map = page.getByRole('group', { name: `Mapa isométrico interativo de ${label}` });
    await expect(map).toBeVisible();
    const plaque = map.getByRole('button', { name: city, exact: true });
    await plaque.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.official-destination h2')).toContainText(city);
    await expect(plaque).toHaveAttribute('aria-pressed', 'true');
  }
  await expect(page.locator('.official-destination')).toContainText(
    'não fornece dados de encontros de Scarlet/Violet',
  );
  await select.selectOption('4');
  await page.getByLabel('Jogo dos encontros').selectOption('1');
  const plaque = page.getByRole('button', { name: 'Twinleaf Town', exact: true });
  await plaque.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.official-destination')).toContainText(
    'Não há dados de encontros disponíveis',
  );
});
