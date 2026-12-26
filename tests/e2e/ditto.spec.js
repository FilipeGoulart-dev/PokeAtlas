import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
  await page.route('https://assets.pokestats.gg/**', (route) => route.abort());
});

test('guia do Ditto disfarçado: mecânica, 46 áreas furtivas, 5 diretas e 429 disfarces', async ({
  page,
}) => {
  await page.goto('/#ditto');
  await expect(page.getByRole('heading', { name: 'Ditto disfarçado' })).toBeVisible();
  await expect(page.getByText('Era um Ditto!')).toBeVisible();
  await expect(page.getByText('O Ditto furtivo — 46 áreas')).toBeVisible();
  // Tabelas: 46 linhas furtivas e 5 linhas diretas.
  const tables = page.locator('.ditto-table');
  await expect(tables).toHaveCount(2);
  await expect(tables.nth(0).locator('tbody tr')).toHaveCount(46);
  await expect(tables.nth(1).locator('tbody tr')).toHaveCount(5);
  await expect(tables.nth(1)).toContainText('Caverna de Cerulean (1º andar)');
  // Diretas mostram a chance real do slot; furtivas não têm coluna de chance.
  await expect(tables.nth(1).locator('thead')).toContainText('Chance');
  await expect(tables.nth(1)).toContainText('11,46%');
  await expect(tables.nth(0).locator('thead')).not.toContainText('Chance');
  // Disfarces inéditos: grade completa e busca.
  await expect(page.getByText('Mostrando 429 de 429 disfarces')).toBeVisible();
  await expect(page.locator('.ditto-chips li')).toHaveCount(429);
  await page.getByLabel('Buscar disfarce inédito pelo nome').fill('zoroark');
  await expect(page.locator('.ditto-chips li')).toHaveCount(1);
  await expect(page.getByText('Mostrando 1 de 429 disfarces')).toBeVisible();
});

test('ficha do Ditto liga para o guia a partir da aba de locais', async ({ page }) => {
  await page.goto('/#pokedex');
  await page.getByRole('textbox', { name: 'Buscar Pokémon' }).fill('Ditto');
  await page.getByRole('button', { name: 'Ver detalhes de Ditto' }).click();
  await page.getByRole('tab', { name: 'Onde encontrar' }).click();
  await expect(page.getByRole('heading', { name: 'Ditto disfarçado' })).toBeVisible();
  await page.getByRole('link', { name: 'Abrir o guia do Ditto disfarçado' }).click();
  await expect(page).toHaveURL(/#ditto/);
  await expect(page.getByRole('heading', { name: 'Ditto disfarçado' })).toBeVisible();
});
