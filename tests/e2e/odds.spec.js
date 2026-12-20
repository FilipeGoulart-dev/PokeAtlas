import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
});

test('aba shiny calcula a chance acumulada e os marcos 50/90/99', async ({ page }) => {
  await page.goto('/#odds');
  await expect(page.getByRole('heading', { name: 'Roteiro de captura.' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Calculadora de odds' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await page.getByLabel('Encontros (tentativas)').fill('4096');
  await expect(page.locator('.odds-results')).toContainText('63,2%');
  await expect(page.locator('.odds-table')).toContainText('2.839');
  await expect(page.locator('.odds-table')).toContainText('9.431');
  await expect(page.locator('.odds-table')).toContainText('18.861');
});

test('aba pesca mostra tesouro, corrente e chance por fisgada', async ({ page }) => {
  await page.goto('/#odds/pesca');
  await expect(page.getByLabel('Zona de pesca')).toBeVisible();
  await expect(page.locator('.odds-results')).toContainText('Tesouro por fisgada');
  await expect(page.locator('.odds-results')).toContainText('7%');
  await page.getByLabel('Corrente atual (pescas seguidas na zona)').fill('20');
  await expect(page.locator('.odds-results')).toContainText('segunda rolagem ativa');
});

test('aba captura calcula a chance de uma bola e respeita espécie fora do PUE', async ({
  page,
}) => {
  await page.goto('/#odds/captura');
  await expect(page.getByLabel('Pokémon selvagem')).toHaveValue('Pikachu');
  // Taxa 190, HP cheio, Poké Ball, nível 20 → 35,2% por bola (35,18%).
  await expect(page.locator('.odds-results')).toContainText('35,2%');
  await page.getByLabel('Bola').selectOption('master_ball');
  await expect(page.locator('.odds-results')).toContainText('100%');
});

test('aba Alfa localiza o melhor campo de horda e calcula por manada', async ({ page }) => {
  await page.goto('/#odds/alfa');
  await expect(page.getByRole('tab', { name: 'Alfa' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByLabel('Espécie alvo')).toHaveValue('43');
  await expect(page.locator('.odds-results')).toContainText('Rota 25 · Noite');
  await expect(page.locator('.odds-results')).toContainText('3,6%');
  await expect(page.locator('.odds-results')).toContainText('64%');
  await page.getByLabel('Espécie alvo').selectOption('41');
  await page.getByLabel('Horário da caça').selectOption('noite');
  await expect(page.locator('.odds-results')).toContainText('Rota 2 · Noite');
  await expect(page.locator('.odds-results')).toContainText('3,6%');
  await expect(page.getByText('Campos de horda conhecidos')).toBeVisible();
});
