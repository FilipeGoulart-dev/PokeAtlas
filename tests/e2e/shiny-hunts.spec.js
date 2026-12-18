import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
});

test('modo PUE conta os Pokémon da horda e salva o total', async ({ page }) => {
  await page.goto('/#shiny');
  await expect(page.getByLabel('Modo da caça')).toHaveValue('pue');
  await page.getByLabel('Nome da caça').fill('Pikachu');
  await page.getByRole('button', { name: 'Iniciar caça' }).click();
  const hunt = page.locator('.shiny-hunt');
  await expect(hunt).toContainText('PUE · 1 em 4.096');
  await hunt.getByRole('button', { name: 'Adicionar 6 Pokémon da horda de Pikachu' }).click();
  await hunt.getByRole('button', { name: 'Adicionar 3 Pokémon da horda de Pikachu' }).click();
  await hunt.getByRole('button', { name: 'Remover tentativa de Pikachu' }).click();
  await expect(hunt.locator('.shiny-count')).toHaveText('8');
  await expect(hunt).toContainText('0,2%');
  await page.reload();
  await expect(hunt.locator('.shiny-count')).toHaveText('8');
  await expect(hunt.getByRole('group', { name: 'Pokémon da horda' })).toBeVisible();
});

test('caças antigas preservam a contagem e a taxa e podem ativar o PUE quando compatíveis', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const key = 'pokeatlas-shiny-hunts';
    if (localStorage.getItem(key)) return;
    localStorage.setItem(
      key,
      JSON.stringify([
        { id: 'old-pue', name: 'Pikachu', pokemonId: 25, denominator: 4096, count: 12 },
        { id: 'old-other', name: 'Minha caça', denominator: 8192, count: 27 },
      ]),
    );
  });
  await page.goto('/#shiny');
  const compatible = page.locator('.shiny-hunt').filter({ hasText: 'Pikachu' });
  const oldManual = page.locator('.shiny-hunt').filter({ hasText: 'Minha caça' });
  await expect(compatible.locator('.shiny-count')).toHaveText('12');
  await compatible.getByRole('button', { name: 'Ativar modo PUE' }).click();
  await compatible.getByRole('button', { name: 'Adicionar 2 Pokémon da horda de Pikachu' }).click();
  await expect(oldManual).toContainText('1 em 8.192');
  await expect(oldManual.getByRole('button', { name: 'Ativar modo PUE' })).toHaveCount(0);
  await page.getByLabel('Modo da caça').selectOption('manual');
  await page.getByLabel('Chance por tentativa').selectOption('custom');
  await page.getByLabel('Denominador personalizado').fill('512');
  await page.getByLabel('Nome da caça').fill('Caça personalizada');
  await page.getByRole('button', { name: 'Iniciar caça' }).click();
  const newManual = page.locator('.shiny-hunt').filter({ hasText: 'Caça personalizada' });
  await expect(newManual).toContainText('1 em 512');
  await expect(newManual.getByRole('group', { name: 'Pokémon da horda' })).toHaveCount(0);
  await page.reload();
  await expect(compatible.locator('.shiny-count')).toHaveText('14');
  await expect(oldManual.locator('.shiny-count')).toHaveText('27');
});
