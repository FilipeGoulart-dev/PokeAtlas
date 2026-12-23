import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
  await page.route('https://assets.pokestats.gg/**', (route) => route.abort());
});

test('guia de resgates selvagens: mecânica, jackpots e as 22 zonas', async ({ page }) => {
  await page.goto('/#resgates');
  await expect(page.getByRole('heading', { name: 'Resgates selvagens' })).toBeVisible();
  await expect(page.getByText('Companheira, não equipe')).toBeVisible();
  await expect(page.getByText('Os jackpots: peso 1')).toBeVisible();
  // 7 jackpots de peso 1, com zona e chance rotuladas.
  await expect(page.locator('.rescue-jackpot')).toHaveCount(7);
  await expect(page.locator('.rescue-jackpots')).toContainText('Bulbasaur');
  await expect(page.locator('.rescue-jackpots')).toContainText('Mr. Mime');
  // As 22 zonas da fonte, cada uma com vítimas e atacantes.
  await expect(page.getByText('Mostrando 22 de 22 zonas')).toBeVisible();
  await expect(page.locator('.rescue-zone')).toHaveCount(22);
  await expect(page.locator('.rescue-zone').first()).toContainText('Atacantes:');
  // Busca por vítima estreita para a zona dela.
  await page.getByLabel('Buscar por zona, vítima ou atacante').fill('chansey');
  await expect(page.locator('.rescue-zone')).toHaveCount(1);
  await expect(page.getByText('Mostrando 1 de 22 zonas')).toBeVisible();
  await expect(page.locator('.rescue-zone').first()).toContainText('Rota 14');
});

test('guia de resgates em inglês: título e mecânica traduzidos', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pokeatlas-lang', 'en'));
  await page.goto('/#resgates');
  await expect(page.getByRole('heading', { name: 'Wild Rescues' })).toBeVisible();
  await expect(page.getByText('A companion, not a team member')).toBeVisible();
  await expect(page.getByText('Showing 22 of 22 zones')).toBeVisible();
});
