import { expect, test } from '@playwright/test';
import { mockSprites } from './sprites.js';

test.beforeEach(async ({ page }) => {
  await mockSprites(page);
  await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

test('um encontro escolhido na Pokédex abre no mapa e conserva a captura', async ({ page }) => {
  await page.goto('/#pokedex');
  await page.getByRole('textbox', { name: 'Buscar Pokémon' }).fill('Squirtle');
  await page.getByRole('button', { name: 'Ver detalhes de Squirtle' }).click();
  const detail = page.getByRole('dialog');
  await detail.getByRole('tab', { name: 'Onde encontrar' }).click();
  const plan = detail.getByRole('button', { name: 'Planejar captura em Águas da Rota 24 (nado)' });
  await plan.click();
  await expect(plan).toBeDisabled();
  await detail.getByRole('button', { name: 'Abrir roteiro de captura' }).click();
  await expect(page).toHaveURL(/#roteiro$/);
  const list = page.getByRole('list', { name: 'Meus alvos' });
  await expect(list.getByRole('listitem')).toHaveCount(1);
  await page.reload();
  await list.getByRole('link', { name: 'Ver Squirtle no mapa' }).click();
  await expect(page.getByRole('heading', { name: 'Rota 24', exact: true })).toBeVisible();
  await expect(page.getByLabel('Área de encontro no destino')).toHaveValue(
    'Águas da Rota 24 (nado)',
  );
  await expect(page.getByLabel('Horário dos encontros no mapa')).toHaveValue('dia');
  await page.getByRole('button', { name: 'Abrir menu', exact: true }).click();
  await page.locator('.sidebar').getByRole('button', { name: 'Roteiro de captura' }).click();
  await list.getByRole('button', { name: 'Marcar captura de Squirtle' }).click();
  await expect(page.locator('.capture-route-overview output')).toHaveText('1 de 1 capturados');
  await list.getByRole('button', { name: 'Abrir ficha de Squirtle' }).click();
  await expect(detail.getByRole('button', { name: 'Capturado', exact: true })).toBeVisible();
  await detail.getByRole('button', { name: 'Fechar janela' }).click();
  await list.getByRole('button', { name: 'Remover Squirtle do roteiro' }).click();
  await expect(page.getByRole('heading', { name: 'Seu roteiro começa aqui.' })).toBeVisible();
});

test('salva pelo mapa, troca o encontro e aceita um alvo sem local conhecido', async ({ page }) => {
  await page.goto('/#map/encounter?pokemon=7&area=%C3%81guas+da+Rota+24+%28nado%29&period=dia');
  await page.getByRole('button', { name: 'Salvar no roteiro' }).click();
  await expect(page.getByRole('button', { name: 'No roteiro' })).toBeDisabled();
  await page.getByRole('button', { name: 'Abrir menu', exact: true }).click();
  await page.locator('.sidebar').getByRole('button', { name: 'Roteiro de captura' }).click();
  await page
    .getByRole('combobox', { name: 'Encontro de Squirtle' })
    .selectOption({ label: 'Águas da Rota 25 (nado) · Dia' });
  await page.getByRole('link', { name: 'Ver Squirtle no mapa' }).click();
  await expect(page.getByRole('heading', { name: 'Rota 25', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Abrir menu', exact: true }).click();
  await page.locator('.sidebar').getByRole('button', { name: 'Roteiro de captura' }).click();
  await page.getByRole('combobox', { name: 'Novo alvo' }).selectOption('1025');
  await page.getByRole('button', { name: 'Adicionar alvo' }).click();
  const target = page
    .getByRole('listitem')
    .filter({ has: page.getByRole('heading', { name: 'Pecharunt', exact: true }) });
  await expect(target).toContainText('Sem encontro mapeado');
  await expect(target.getByRole('link')).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});
