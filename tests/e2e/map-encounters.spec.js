import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
});

test('selecionar uma cidade revela Pokémon e conserva os dados detalhados de encontro', async ({
  page,
}) => {
  await page.goto('/#map-pba');
  await page.getByRole('button', { name: 'Abrir PALLET TOWN' }).click();
  const preview = page.getByRole('region', { name: 'Pokémon em Pallet Town' });
  await expect(preview).toBeVisible();
  await expect(preview).toContainText('Pidgey');
  await expect(preview).toContainText('40 espécies registradas');
  await preview.getByRole('button', { name: 'Ver lista completa' }).click();
  const details = page.getByRole('complementary', { name: 'Detalhes do destino' });
  await expect(details).toBeInViewport();
  const grid = details.locator('.destination-species-grid');
  await expect(
    grid.getByRole('button', { name: 'Ver captura de Pidgey', exact: true }),
  ).toHaveCount(1);
  await expect(grid.locator('button')).toHaveCount(24);
  await details.getByRole('button', { name: /Mostrar todos os 40 Pokémon/ }).click();
  await expect(grid.locator('button')).toHaveCount(40);
  await expect(details.locator('.map-encounter').first()).toContainText('Vila Pallet');
  await expect(details.locator('.map-encounter').first()).toContainText('Peso 20');
  await expect(details).toContainText('não uma porcentagem de chance');
  await grid.getByRole('button', { name: 'Ver captura de Pidgey', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByRole('dialog')).toContainText('Pidgey');
  await expect(page.getByRole('tab', { name: 'Onde encontrar' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
});

test('cidade, floresta e rota exibem encontros próprios; filtros e local sem dados funcionam', async ({
  page,
}) => {
  await page.goto('/#map-pba');
  await page.getByRole('button', { name: 'Abrir PEWTER CITY' }).click();
  let preview = page.getByRole('region', { name: 'Pokémon em Pewter City' });
  await expect(preview).toContainText('Caterpie');
  await preview.getByRole('button', { name: 'Fechar lista de Pokémon' }).click();
  await page.getByRole('button', { name: 'Abrir Floresta de Viridian' }).click();
  preview = page.getByRole('region', { name: 'Pokémon em Viridian Forest' });
  await expect(preview).toContainText('Bulbasaur');
  await preview.getByRole('button', { name: 'Fechar lista de Pokémon' }).click();
  await page.getByRole('button', { name: 'Abrir Rota 24' }).click();
  preview = page.getByRole('region', { name: 'Pokémon em Rota 24' });
  await expect(preview).toContainText('Squirtle');
  await preview.getByRole('button', { name: 'Ver lista completa' }).click();
  const details = page.getByRole('complementary', { name: 'Detalhes do destino' });
  await page.getByLabel('Área de encontro no destino').selectOption('Rota 24 (água)');
  await expect(details.locator('.map-encounter').first()).toContainText('Rota 24 (água)');
  await page.getByLabel('Horário dos encontros no mapa').selectOption('dia');
  await expect(details.locator('.map-encounter').first()).toContainText('Rota 24 (água)');
  await page.getByLabel('Horário dos encontros no mapa').selectOption('all');
  await page.getByRole('button', { name: 'Abrir SAFFRON CITY' }).click();
  await expect(page.getByRole('region', { name: 'Pokémon em Saffron City' })).toContainText(
    'Sem encontros registrados',
  );
  await expect(page.getByRole('button', { name: 'Abrir GaleFord' })).toBeDisabled();
});

test('prévia da lista funciona no celular e pode ser fechada', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#map-pba');
  const city = page.getByRole('button', { name: 'Abrir CERULEAN CITY' });
  await city.focus();
  await page.keyboard.press('Enter');
  const preview = page.getByRole('region', { name: 'Pokémon em Cerulean City' });
  await expect(preview).toBeVisible();
  await expect(preview).toContainText('Pidgey');
  await preview.getByRole('button', { name: 'Fechar lista de Pokémon' }).click();
  await expect(preview).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});
