import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
  await page.route('https://assets.pokestats.gg/**', (route) => route.abort());
});

test('Locais de treinamento por tipo: ranking de Terra, perigo e honestidade', async ({ page }) => {
  await page.goto('/#treinamento');
  await expect(page.getByRole('heading', { name: 'Locais de treinamento por tipo' })).toBeVisible();
  await expect(page.getByText(/Mostrando 30 de 316 locais para Terra/)).toBeVisible();
  // Terra é o tipo inicial: a Usina aparece com 100% de encontros fracos.
  const plant = page.locator('.training-card', { hasText: 'Usina de Energia' }).first();
  await expect(plant).toContainText('100%');
  await expect(plant).toContainText('Magnemite');
  // Troca para Pedra: rankings separados — a Usina NÃO é 100% fraca para Pedra.
  await page.getByRole('button', { name: 'Pedra', exact: true }).click();
  await expect(page.locator('.training-count')).toContainText('para Pedra');
  const plantRock = page.locator('.training-card', { hasText: 'Usina de Energia' });
  await expect(plantRock).toHaveCount(0);
  // Mill Hill (New Bark Town, colina) está no topo de Pedra, escalando com o
  // time e com o perigo em destaque (57,6%).
  const hill = page.locator('.training-card', { hasText: 'New Bark Town (colina)' }).first();
  await expect(hill).toContainText('Escala com o time');
  await expect(hill.locator('.training-danger.is-high')).toContainText('57,6%');
  // Pesca aparece identificada, com a vara, ao navegar pelos tipos.
  await page.getByRole('button', { name: 'Normal', exact: true }).click();
  await expect(page.locator('.training-badge.is-fishing').first()).toContainText('Pesca');
  // Método e exclusões declarados no rodapé.
  await expect(
    page.getByText(/Registros condicionados ao clima ficam fora das fatias/),
  ).toBeVisible();
});

test('busca global encontra a página de treinamento', async ({ page }) => {
  await page.goto('/#pokedex');
  await page.getByRole('button', { name: /Buscar no PokéAtlas/ }).click();
  const input = page.getByRole('combobox', { name: /Buscar Pokémon, golpe/ });
  await input.fill('treinamento por tipo');
  await page.getByRole('option', { name: /Locais de treinamento por tipo/ }).click();
  await expect(page).toHaveURL(/#treinamento/);
});
