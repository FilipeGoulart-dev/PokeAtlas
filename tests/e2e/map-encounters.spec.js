import { test, expect } from '@playwright/test';
import { mockSprites } from './sprites.js';

test.beforeEach(async ({ page }) => {
  await mockSprites(page);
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
  await expect(preview).toContainText('16 espécies registradas');
  await preview.getByRole('button', { name: 'Ver lista completa' }).click();
  const details = page.getByRole('complementary', { name: 'Detalhes do destino' });
  await expect(details).toBeInViewport();
  const grid = details.locator('.destination-species-grid');
  await expect(
    grid.getByRole('button', { name: 'Ver captura de Pidgey', exact: true }),
  ).toHaveCount(1);
  await expect(grid.locator('button')).toHaveCount(16);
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
  await page.getByLabel('Área de encontro no destino').selectOption('Águas da Rota 24 (nado)');
  await expect(details.locator('.map-encounter').first()).toContainText('Águas da Rota 24 (nado)');
  await page.getByLabel('Horário dos encontros no mapa').selectOption('dia');
  await expect(details.locator('.map-encounter').first()).toContainText('Águas da Rota 24 (nado)');
  await page.getByLabel('Horário dos encontros no mapa').selectOption('all');
  await page.getByRole('button', { name: 'Abrir SAFFRON CITY' }).click();
  await expect(page.getByRole('region', { name: 'Pokémon em Saffron City' })).toContainText(
    '10 espécies registradas',
  );
  await expect(page.getByRole('button', { name: 'Abrir NEW BARK TOWN' })).toBeEnabled();
});

test('Casa do Mar e Mill Hill abrem detalhes com os dados da 1.0', async ({ page }) => {
  await page.goto('/#map');
  const markers = page.locator('.pue-map-marker');
  await expect(markers).toHaveCount(51);
  await expect(page.locator('.pue-map-marker:disabled')).toHaveCount(0);
  await expect(page.locator('.region-totals')).toContainText('26 rotas');
  await page.getByRole('button', { name: 'Abrir Casa do Mar', exact: true }).press('Enter');
  const cottage = page.getByRole('region', { name: 'Pokémon em Casa do Mar' });
  await expect(cottage).toContainText('Sem encontros registrados para este local.');
  await cottage.getByRole('button', { name: 'Ver lista completa' }).click();
  const details = page.getByRole('complementary', { name: 'Detalhes do destino' });
  await expect(details).toContainText('Casa de Bill no Cabo da Rota 25.');
  await expect(details.getByRole('button', { name: 'Ver esta etapa do guia' })).toBeEnabled();

  await page.getByRole('button', { name: 'Abrir Mill Hill', exact: true }).press('Enter');
  const hill = page.getByRole('region', { name: 'Pokémon em Mill Hill' });
  await expect(hill).toBeVisible();
  await expect(details.locator('.map-encounter').first()).toContainText('New Bark Town (colina)');
});

test('as cinco entradas têm plaquinhas próprias e mantêm o vínculo com os locais de referência', async ({ page }) => {
  await page.goto('/#map');
  const details = page.getByRole('complementary', { name: 'Detalhes do destino' });
  await page.getByRole('button', { name: 'Abrir CERULEAN CITY', exact: true }).press('Enter');
  await details.getByRole('button', { name: 'Caverna de Cerulean' }).click();
  await expect(details.locator('h2')).toHaveText('Cerulean Cave');
  const search = page.getByRole('textbox', { name: 'Buscar no mapa' });
  for (const [query, heading] of [
    ['Caverna de Cerulean', 'Cerulean Cave'],
    ['Torre Pokémon', 'Pokémon Tower'],
    ['Vulcão de Cinnabar', 'Cinnabar Volcano'],
    ['Usina de Energia', 'Power Plant'],
    ['Caverna de Diglett', 'Diglett’s Cave'],
  ]) {
    await search.fill(query);
    const plaque = page.getByRole('button', { name: 'Abrir ' + query, exact: true });
    await expect(plaque.locator('.pue-entry-plaque')).toHaveText(query);
    await plaque.press('Enter');
    const preview = page.getByRole('region', { name: 'Pokémon em ' + heading, exact: true });
    await expect(preview).toBeVisible();
    await expect(details.locator('h2')).toHaveText(heading);
    await preview.getByRole('button', { name: 'Fechar lista de Pokémon' }).click();
  }
  await search.clear();
  await expect(details).toContainText('A caverna também tem acesso pela Rota 2.');
  await page.getByLabel('Filtrar pontos do mapa').selectOption('points');
  await expect(page.locator('.pue-entry-plaque')).toHaveCount(5);
  await page.getByLabel('Filtrar pontos do mapa').selectOption('cities');
  await expect(page.getByRole('button', { name: 'Abrir Planalto Índigo' })).toBeEnabled();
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
