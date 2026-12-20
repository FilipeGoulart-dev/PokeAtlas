import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
});

test('busca global acha Pokémon e abre a ficha com Enter', async ({ page }) => {
  await page.goto('/#pokedex');
  await page.getByRole('button', { name: /Buscar no PokéAtlas/ }).click();
  const input = page.getByRole('combobox', { name: /Buscar Pokémon, golpe/ });
  await input.fill('pikachu');
  await expect(page.getByRole('option', { name: /Pikachu/ }).first()).toBeVisible();
  await input.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.locator('body')).toContainText('Pikachu');
});

test('busca global acha TM e navega para Itens filtrado', async ({ page }) => {
  await page.goto('/#guide');
  await expect(page.getByRole('button', { name: /Buscar no PokéAtlas/ })).toBeVisible();
  await page.keyboard.press('Control+k');
  const input = page.getByRole('combobox', { name: /Buscar Pokémon, golpe/ });
  await input.fill('tm51');
  await page.getByRole('option', { name: /TM51 Submission/ }).click();
  await expect(page).toHaveURL(/#items\?q=/);
  await expect(page.locator('body')).toContainText('TM51');
});

test('busca global acha lugar e treinador sem acento, e Esc fecha', async ({ page }) => {
  await page.goto('/#pokedex');
  await page.getByRole('button', { name: /Buscar no PokéAtlas/ }).click();
  const input = page.getByRole('combobox', { name: /Buscar Pokémon, golpe/ });
  await input.fill('indigo');
  await expect(page.getByRole('option', { name: /Planalto Índigo/ })).toBeVisible();
  await input.fill('galactica');
  await expect(page.getByRole('option', { name: /Saturn/ })).toBeVisible();
  await input.fill('xyzzy');
  await expect(page.locator('.global-search-hint')).toContainText('Nada encontrado');
  await input.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Busca global do PokéAtlas' })).toHaveCount(0);
});
