import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
});

test('menu não duplica ferramentas encaixadas e rotas canônicas abrem na aba certa', async ({
  page,
}) => {
  await page.goto('/#roteiro');
  await page.getByRole('button', { name: 'Abrir menu', exact: true }).click();
  const nav = page.locator('.sidebar nav');
  await expect(nav.getByRole('button', { name: 'Roteiro de captura', exact: true })).toBeVisible();
  await expect(nav.getByRole('button', { name: 'PokeCriação', exact: true })).toBeVisible();
  await expect(nav.getByRole('button', { name: 'Planejador de ovos', exact: true })).toHaveCount(0);
  await expect(nav.getByRole('button', { name: 'Caça Shiny', exact: true })).toHaveCount(0);
  await expect(nav.getByRole('button', { name: 'Calculadora de odds', exact: true })).toHaveCount(
    0,
  );
  await page.keyboard.press('Escape');

  await page.goto('/#breeding/ovos/25');
  await expect(page.getByRole('tab', { name: 'Planejador de ovos' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(page.getByRole('heading', { name: 'Caminho para Pikachu' })).toBeVisible();

  await page.goto('/#roteiro/shiny');
  await expect(page.getByRole('tab', { name: 'Caça Shiny' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(page.getByLabel('Nome da caça')).toBeVisible();

  await page.goto('/#roteiro/odds/pesca');
  await expect(page.getByRole('tab', { name: 'Calculadora de odds' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(page.getByLabel('Zona de pesca')).toBeVisible();
});

test('links antigos continuam abrindo na seção certa', async ({ page }) => {
  await page.goto('/#ovos/25');
  await expect(page.getByRole('heading', { name: 'PokeCriação.' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Caminho para Pikachu' })).toBeVisible();

  await page.goto('/#shiny');
  await expect(page.getByRole('heading', { name: 'Roteiro de captura.' })).toBeVisible();
  await expect(page.getByLabel('Nome da caça')).toBeVisible();

  await page.goto('/#odds/captura');
  await expect(page.getByRole('heading', { name: 'Roteiro de captura.' })).toBeVisible();
  await expect(page.getByLabel('Pokémon selvagem')).toHaveValue('Pikachu');

  await page.goto('/#trainer/shiny');
  await expect(page.getByText('Esta tela usa o resumo do seu save importado.')).toBeVisible();
});
