import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
});

test('alternador EN traduz menu e ferramenta, persiste e mantém a rota', async ({ page }) => {
  await page.goto('/#odds');
  // Página sob demanda: em ambiente frio o chunk pode passar dos 5s padrão.
  await expect(page.getByRole('heading', { name: 'Roteiro de captura.' })).toBeVisible({
    timeout: 20000,
  });
  await expect(page.getByRole('tab', { name: 'Calculadora de odds' })).toHaveAttribute(
    'aria-selected',
    'true',
  );

  await page.getByRole('button', { name: 'EN', exact: true }).click();
  await expect(page).toHaveURL(/#odds$/);
  await expect(page.getByRole('heading', { name: 'Capture Route.' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Odds Calculator' })).toBeVisible();
  await expect(page.getByText('English version in progress')).toHaveCount(0);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');

  // Persiste após recarregar e a rota continua a mesma.
  await page.reload();
  await expect(page).toHaveURL(/#odds$/);
  await expect(page.getByRole('heading', { name: 'Capture Route.' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Odds Calculator' })).toBeVisible();

  // Menu em inglês.
  await page.getByRole('button', { name: 'Open menu' }).click();
  await expect(page.getByRole('button', { name: /Encounter Map/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'My Trainer', exact: true })).toBeVisible();

  // Voltar para PT restaura o português.
  await page.getByRole('button', { name: 'Close menu' }).first().click();
  await page.getByRole('button', { name: 'PT', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Roteiro de captura.' })).toBeVisible({
    timeout: 20000,
  });
  await expect(page.getByRole('tab', { name: 'Calculadora de odds' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
});

test('PT-BR continua padrão sem preferência salva', async ({ page }) => {
  await page.goto('/#pokedex');
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await expect(page.getByText('English version in progress')).toHaveCount(0);
});

test('EN traduz missões, condições e contagens no mapa', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pokeatlas-lang', 'en'));
  await page.goto('/#map/place/pallet');
  await expect(page.getByText('Berries for the Stand', { exact: true })).toBeVisible();
  await expect(page.getByText(/Bring five Oran Berries to Mara/)).toBeVisible();
  await expect(page.getByText('Frutas para a barraca', { exact: true })).toHaveCount(0);
  await page.goto('/#map/place/viridian');
  await expect(page.getByText(/Fishing: \d+ species across/)).toBeVisible();
  await expect(page.getByText(/\d+ espécies em \d+ zona/)).toHaveCount(0);
});
