import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
  await page.route('https://assets.pokestats.gg/**', (route) => route.abort());
});

test('página Guia de Montarias: comparador, 75 cartões e filtros', async ({ page }) => {
  await page.goto('/#montarias');
  await expect(page.getByRole('heading', { name: 'Guia de Montarias' })).toBeVisible();
  await expect(page.getByText(/Insígnia do Vulcão \(Cinnabar\)/).first()).toBeVisible();
  // Comparador com os melhores de cada situação (só dados validados).
  await expect(page.getByRole('heading', { name: 'Melhor montaria para cada situação' })).toBeVisible();
  await expect(page.getByText('Entei', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Sharpedo', { exact: true }).first()).toBeVisible();
  // Grade completa.
  await expect(page.locator('.mounts-card')).toHaveCount(75);
  await expect(page.getByText('Mostrando 75 de 75 montarias')).toBeVisible();
  // Filtro por terreno: água tem 15.
  await page.getByRole('button', { name: 'Água', exact: true }).click();
  await expect(page.locator('.mounts-card')).toHaveCount(15);
  await expect(page.getByText('Mostrando 15 de 75 montarias')).toBeVisible();
  // Busca por nome dentro do filtro.
  await page.getByLabel('Buscar montaria pelo nome').fill('gyarados');
  await expect(page.locator('.mounts-card')).toHaveCount(1);
  await expect(page.getByText('Gyarados', { exact: true }).first()).toBeVisible();
  // Limpa a busca e volta para todas.
  await page.getByLabel('Buscar montaria pelo nome').fill('');
  await page.getByRole('button', { name: 'Todas', exact: true }).click();
  await expect(page.locator('.mounts-card')).toHaveCount(75);
});

test('nav lateral leva ao Guia de Montarias', async ({ page }) => {
  await page.goto('/#pokedex');
  await page.getByRole('button', { name: 'Abrir menu', exact: true }).click();
  await page.getByRole('button', { name: /Guia de Montarias/ }).click();
  await expect(page).toHaveURL(/#montarias/);
  await expect(page.getByRole('heading', { name: 'Guia de Montarias' })).toBeVisible();
});
