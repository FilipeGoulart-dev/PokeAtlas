import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
  await page.route('https://assets.pokestats.gg/**', (route) => route.abort());
});

test('diário é salvo por jogo e não promete cálculo automático de pontos', async ({ page }) => {
  await page.goto('/#feebas');
  await expect(page.getByRole('heading', { name: /Uma busca/ })).toBeVisible();
  await expect(page.getByText('Rota 119 · Hoenn')).toBeVisible();
  await page.getByLabel('Frase atual em Dewford').fill('OVERWHELMING NAME');
  await page.getByLabel('Adicionar peixe fisgado').click();
  await page.getByLabel('Adicionar peixe fisgado').click();
  await expect(page.locator('.feebas-probability')).toContainText('25%');
  await page.getByRole('button', { name: 'Marcar como testado e avançar' }).click();
  await expect(page.locator('.feebas-number strong')).toHaveText('002');
  await page.getByLabel('Jogo para encontrar Feebas').selectOption('platinum');
  await expect(page.getByText('Monte Coronet · Sinnoh')).toBeVisible();
  await page.getByLabel('Número de ontem').fill('06538');
  await page.getByLabel('Número de hoje').fill('05147');
  await expect(
    page.getByText(/O cálculo de coordenadas ainda não está implementado aqui/),
  ).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('Número de ontem')).toHaveValue('06538');
  await expect(page.getByLabel('Número de hoje')).toHaveValue('05147');
  await page.getByLabel('Jogo para encontrar Feebas').selectOption('emerald');
  await expect(page.locator('.feebas-number strong')).toHaveText('002');
  await expect(page.getByLabel('Frase atual em Dewford')).toHaveValue('OVERWHELMING NAME');
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Reiniciar diário' }).click();
  await expect(page.locator('.feebas-number strong')).toHaveText('001');
  await expect(page.getByLabel('Frase atual em Dewford')).toHaveValue('');
});

test('remakes exibem alerta da versão e calculadora externa é identificada', async ({ page }) => {
  await page.goto('/#feebas');
  await page.getByLabel('Jogo para encontrar Feebas').selectOption('brilliant-diamond');
  await expect(page.getByText(/versão 1.1.3 ou posterior/)).toBeVisible();
  await expect(page.getByRole('link', { name: /Abrir calculadora PokeStats/ })).toHaveAttribute(
    'href',
    'https://pokestats.gg/feebas-tile-calculator',
  );
});

test('a ficha mostra os spawns de pesca do PUE sem confundi-los com os jogos oficiais', async ({
  page,
}) => {
  await page.goto('/#pokedex');
  await page.getByRole('textbox', { name: 'Buscar Pokémon' }).fill('Feebas');
  await page.getByRole('button', { name: 'Ver detalhes de Feebas' }).click();
  await page.getByRole('tab', { name: 'Onde encontrar' }).click();

  const fishing = page.getByRole('region', { name: 'Pesca no PUE' });
  await expect(fishing).toBeVisible();
  await expect(fishing).toContainText('PUE 1.0.11');
  await expect(fishing).toContainText('só pescando');
  const pond = fishing.getByRole('listitem').filter({ hasText: 'Pond swimmers' });
  await expect(pond).toContainText('Nv. 2–5');
  await expect(pond).toContainText('4%');
  await expect(pond).toContainText('Sem posição única no mapa');
  const route = fishing.getByRole('listitem').filter({ hasText: 'Lago da Rota 22' });
  await expect(route).toContainText('Nv. 4–8');
  await expect(route).toContainText('4%');
  await expect(route).toContainText('Old Rod');
  await expect(route.getByRole('link', { name: 'Ver Rota 22 no mapa' })).toHaveAttribute(
    'href',
    '#map/place/route-22',
  );
  await expect(fishing).toContainText('7%');
  await expect(
    page.getByText('Sem registro de encontro selvagem nas tabelas do projeto.'),
  ).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Jogos oficiais' })).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Abrir diário dos Pontos de Feebas' }),
  ).toHaveAttribute('href', '#feebas');

  await route.getByRole('link', { name: 'Ver Rota 22 no mapa' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  const details = page.getByRole('complementary', { name: 'Detalhes do destino' });
  await expect(details.getByRole('heading', { name: 'Rota 22' })).toBeVisible();
  const layer = details.getByRole('region', { name: 'Pesca' });
  await layer.locator('summary').filter({ hasText: 'Route 22 lake' }).click();
  await expect(layer.getByRole('button', { name: 'Ver captura de Feebas' })).toBeVisible();
});
