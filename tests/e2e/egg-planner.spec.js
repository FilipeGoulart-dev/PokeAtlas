import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
});

test('planejador mostra Pichu e 60% de oculta com mãe Pikachu + Ditto', async ({ page }) => {
  await page.goto('/#ovos');
  await expect(page.getByRole('heading', { name: 'PokeCriação.' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Planejador de ovos' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(page.getByLabel('Pokémon A', { exact: true })).toHaveValue('25');
  await expect(page.getByLabel('Pokémon B', { exact: true })).toHaveValue('132');
  await expect(page.locator('.egg-result')).toContainText('Casal compatível');
  await expect(page.locator('.egg-result')).toContainText('Pichu');
  await expect(page.locator('.egg-result')).toContainText('Lightning Rod (oculta)');
  await expect(page.locator('.egg-result')).toContainText('60%');
});

test('busca inversa abre pelo alvo e explica a rota da oculta', async ({ page }) => {
  await page.goto('/#ovos/25');
  await expect(page.getByRole('heading', { name: 'Caminho para Pikachu' })).toBeVisible();
  await expect(page.locator('.egg-result')).toContainText('Ovo de Pichu');
  await expect(page.locator('.egg-result')).toContainText('60% por ovo');
  await page.getByRole('button', { name: /Testar Pikachu com oculta \+ Ditto/ }).click();
  await expect(page.locator('.egg-result')).toContainText('Casal compatível');
});

test('casal incompatível explica o motivo', async ({ page }) => {
  await page.goto('/#ovos');
  await page.getByLabel('Pokémon B', { exact: true }).selectOption('4');
  await expect(page.locator('.egg-result')).toContainText('Este casal não gera ovo.');
  await expect(page.locator('.egg-result')).toContainText('não têm grupo de ovo em comum');
});

test('sexo real invertido usa fêmea B e gera Igglybuff',async({page})=>{
  await page.goto('/#ovos');
  await page.getByLabel('Pokémon B',{exact:true}).selectOption('39');
  await page.getByLabel('Sexo — Pokémon A',{exact:true}).selectOption('male');
  await page.getByLabel('Sexo — Pokémon B',{exact:true}).selectOption('female');
  await expect(page.locator('.egg-result')).toContainText('Igglybuff');
  await expect(page.locator('.egg-result')).not.toContainText('Pichu');
});
