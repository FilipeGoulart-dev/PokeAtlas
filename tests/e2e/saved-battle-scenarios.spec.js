import { expect, test } from '@playwright/test';
import { mockSprites } from './sprites.js';

test.beforeEach(async ({ page }) => {
  await mockSprites(page);
  await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

test('reabre um teste guardado e restaura os ajustes do simulador', async ({ page }) => {
  await page.goto('/#tools/compare');
  const side = page.getByRole('article', { name: 'Configuração do Pokémon A' });
  const library = page.getByRole('region', { name: 'Cenários de batalha salvos' });
  await side.getByLabel('Nível A').fill('58');
  await page.getByLabel('HP atual (%) B').fill('72');
  await side.getByText('Ajustes de Charizard').click();
  await side.getByLabel('IV de HP').fill('20');
  await side.getByLabel('Item segurado').selectOption('quick_claw');
  await page.getByLabel('Terreno do atacante').selectOption('tall_grass');
  await page.getByLabel('Sol ativo').check();
  await page.getByLabel('Incluir golpes de status').check();
  await page.getByLabel('Golpe de Charizard').selectOption('fire_blast');
  await page.getByLabel('Simular acerto crítico').first().check();
  const damage = await page.locator('.damage-result').first().innerText();
  await library.getByLabel('Nome do cenário').fill('Contra Blastoise no sol');
  await library.getByRole('button', { name: 'Salvar cenário' }).click();
  await expect(library.getByRole('status')).toContainText('Contra Blastoise no sol');

  await page.reload();
  await expect(page.getByLabel('Sol ativo')).not.toBeChecked();
  await library.getByRole('button', { name: 'Carregar' }).click();
  await expect(side.getByLabel('Nível A')).toHaveValue('58');
  await expect(page.getByLabel('HP atual (%) B')).toHaveValue('72');
  await side.getByText('Ajustes de Charizard').click();
  await expect(side.getByLabel('IV de HP')).toHaveValue('20');
  await expect(side.getByLabel('Item segurado')).toHaveValue('quick_claw');
  await expect(page.getByLabel('Terreno do atacante')).toHaveValue('tall_grass');
  await expect(page.getByLabel('Sol ativo')).toBeChecked();
  await expect(page.getByLabel('Incluir golpes de status')).toBeChecked();
  await expect(page.getByLabel('Golpe de Charizard')).toHaveValue('fire_blast');
  await expect(page.getByLabel('Simular acerto crítico').first()).toBeChecked();
  await expect(page.locator('.damage-result').first()).toHaveText(damage, { useInnerText: true });
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test('cenários independentes preservam o adversário e podem ser excluídos', async ({ page }) => {
  await page.goto('/#tools/compare?trainer=Brock&foe=74%3A17&foe=95%3A19');
  const library = page.getByRole('region', { name: 'Cenários de batalha salvos' });
  await page.getByRole('combobox', { name: /Equipe adversária/ }).selectOption('1');
  await library.getByLabel('Nome do cenário').fill('Onix do Brock');
  await library.getByRole('button', { name: 'Salvar cenário' }).click();
  await page.goto('/#tools/compare');
  await library.getByLabel('Nome do cenário').fill('Teste livre');
  await library.getByRole('button', { name: 'Salvar cenário' }).click();
  await library
    .getByLabel('Meus cenários')
    .selectOption({ label: 'Onix do Brock · Charizard × Onix' });
  await library.getByRole('button', { name: 'Carregar' }).click();
  await expect(page.getByRole('combobox', { name: 'Equipe adversária · Brock' })).toHaveValue('1');
  await expect(page.getByLabel('Pokémon B', { exact: true })).toHaveValue('95');
  await expect(page.getByLabel('Nível B')).toHaveValue('19');
  page.once('dialog', (dialog) => dialog.accept());
  await library.getByRole('button', { name: 'Excluir cenário Onix do Brock' }).click();
  await expect(library.getByRole('status')).toContainText('Cenário excluído');
  await expect(library.getByLabel('Meus cenários').locator('option')).toHaveCount(1);
});
