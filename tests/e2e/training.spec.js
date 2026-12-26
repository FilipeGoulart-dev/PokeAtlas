import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
  await page.route('https://assets.pokestats.gg/**', (route) => route.abort());
});

test('locais de treinamento: padrão Pedra+Terra mostra Usina e Mill Hill sinalizada', async ({
  page,
}) => {
  await page.goto('/#treino');
  await expect(page.getByRole('heading', { name: 'Locais de treinamento' })).toBeVisible();
  await expect(page.getByText('Mostrando 20 de 316 locais')).toBeVisible();
  // O exemplo do Rhyhorn: Usina de Energia entre os primeiros, 100% fracos.
  const powerPlant = page.locator('.treino-row', { hasText: 'Usina de Energia' }).first();
  await expect(powerPlant).toBeVisible();
  await expect(powerPlant).toContainText('Fracos contra o tipo 100%');
  // Mill Hill (New Bark Town, colina): rende bem, mas o perigo passa de 50%.
  const millHill = page.locator('.treino-row', { hasText: 'New Bark Town (colina)' }).first();
  await expect(millHill).toBeVisible();
  await expect(millHill).toContainText('Perigo 58% (Alto)');
  await expect(millHill).toContainText('Nível acompanha a equipe');
  // Mostrar mais amplia a lista.
  await page.getByRole('button', { name: 'Mostrar mais locais' }).click();
  await expect(page.getByText('Mostrando 40 de 316 locais')).toBeVisible();
});

test('locais de treinamento: tirar o segundo tipo recalcula o ranking', async ({ page }) => {
  await page.goto('/#treino');
  const combo = page.locator('.treino-combo');
  await expect(combo).toContainText('Pedra');
  await expect(combo).toContainText('Terra');
  await page
    .locator('.treino-picker', { hasText: 'Segundo tipo (opcional)' })
    .getByRole('button', { name: 'Nenhum' })
    .click();
  await expect(combo).toContainText('Pedra');
  await expect(combo).not.toContainText('Terra');
  await expect(page.getByText('Mostrando 20 de 316 locais')).toBeVisible();
});
