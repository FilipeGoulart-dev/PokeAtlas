import { expect, test } from '@playwright/test';
import { mockSprites } from './sprites.js';

test.beforeEach(async ({ page }) => {
  await mockSprites(page);
  await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

test('os atalhos do guia e da ficha preservam os destinos e a espécie', async ({ page }) => {
  await page.goto('/#guide');
  await page.getByRole('link', { name: 'Pallet Town no mapa' }).click();
  await expect(
    page
      .getByRole('complementary', { name: 'Detalhes do destino' })
      .getByRole('heading', { name: 'Pallet Town' }),
  ).toBeVisible();
  await page.goto('/#pokedex');
  await page.getByRole('textbox', { name: 'Buscar Pokémon' }).fill('Pikachu');
  await page.getByRole('button', { name: 'Ver detalhes de Pikachu' }).click();
  await page.getByRole('tab', { name: 'Onde encontrar' }).click();
  await page.getByRole('button', { name: 'Simular Pikachu no PokeCriação' }).click();
  await expect(page.getByRole('combobox', { name: 'Pokémon depositado' })).toHaveValue('25');
  await expect(page.locator('.daycare-egg')).toContainText('Pichu');
});

test('os itens do menu lateral mostram só ícone temático e texto, sem imagem de Pokémon', async ({
  page,
}) => {
  await page.goto('/#pokedex');
  await page.getByRole('button', { name: 'Abrir menu', exact: true }).click();
  const nav = page.locator('#atlas-sidebar nav');
  await expect(nav.getByRole('button', { name: /Pokédex/ })).toBeVisible();
  // Nenhum item do menu carrega imagem de Pokémon.
  await expect(nav.locator('.nav-link img')).toHaveCount(0);
  // Cada item mantém o ícone temático (SVG) ao lado do texto.
  const links = nav.locator('.nav-link');
  const total = await links.count();
  expect(total).toBeGreaterThan(0);
  for (let i = 0; i < total; i += 1) {
    await expect(links.nth(i).locator('svg').first()).toBeAttached();
  }
});

test('o elenco do líder vai ao simulador e mantém a seleção entre as abas', async ({ page }) => {
  await page.goto('/#leaders');
  await page.getByRole('link', { name: 'Simular contra Brock' }).click();
  await expect(page.getByRole('tab', { name: /Comparar/ })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(page.getByLabel('Pokémon B', { exact: true })).toHaveValue('74');
  await page.getByRole('combobox', { name: /Equipe adversária/ }).selectOption('1');
  await expect(page.getByLabel('Pokémon B', { exact: true })).toHaveValue('111');
  await page.getByRole('tab', { name: 'Calculadora de tipos' }).click();
  await page.getByRole('tab', { name: /Comparar/ }).click();
  await expect(page.getByLabel('Pokémon B', { exact: true })).toHaveValue('111');
});

test('caça e diário guardam progresso ao reabrir a página', async ({ page }) => {
  await page.goto('/#shiny');
  await page.getByLabel('Nome da caça').fill('Pikachu');
  await expect(page.getByRole('navigation', { name: 'Locais de Pikachu' })).toContainText(
    'Usina de Energia',
  );
  await page.getByRole('button', { name: 'Iniciar caça' }).click();
  await page.getByRole('button', { name: 'Adicionar tentativa de Pikachu' }).click();
  await page.reload();
  await expect(page.locator('.shiny-count')).toHaveText('1');
  await page
    .getByRole('link', { name: /Usina de Energia/ })
    .first()
    .click();
  await expect(
    page
      .getByRole('complementary', { name: 'Detalhes do destino' })
      .getByRole('heading', { name: 'Power Plant' }),
  ).toBeVisible();
  await expect(page.getByRole('link', { name: /Pontos de Feebas/ })).toHaveCount(0);

  await page.goto('/#pokedex');
  // A barra lateral fica oculta atrás do menu: os grupos só existem no DOM
  // com o menu aberto.
  await page.getByRole('button', { name: 'Abrir menu', exact: true }).click();
  await expect(page.getByRole('group', { name: 'REFERÊNCIA' })).toBeAttached();
  await expect(page.getByRole('link', { name: /Pontos de Feebas/ })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.getByRole('textbox', { name: 'Buscar Pokémon' }).fill('Feebas');
  await page.getByRole('button', { name: 'Ver detalhes de Feebas' }).click();
  await page.getByRole('tab', { name: 'Onde encontrar' }).click();
  // Desde a PR #102 a ficha mostra os pontos de pesca do PUE (sem diário de
  // pontos dos jogos oficiais); o diário vive na página Pontos de Feebas.
  await expect(page.locator('.pokemon-locations')).toContainText('Pesca no PUE');
  await expect(page.locator('.pokemon-locations')).toContainText('Lago da Rota 22');
  await page.keyboard.press('Escape');
  await page.goto('/#feebas');
  await expect(page.locator('.feebas-point-current')).toContainText('Ponto 001');
  await page.getByRole('button', { name: 'Marcar como testado e avançar' }).click();
  await page.reload();
  await page.locator('.feebas-point-log').waitFor();
  await expect(page.locator('.feebas-point-log')).toContainText('Ponto 001');
  await expect(page.locator('.feebas-point-current')).toContainText('Ponto 002');
});

test('mapa e itens oferecem filtros diretos', async ({ page }) => {
  await page.goto('/#map');
  await page.getByRole('combobox', { name: 'Método de encontro' }).selectOption('fishing');
  await expect(page.getByRole('combobox', { name: 'Método de encontro' })).toHaveValue('fishing');
  await page.goto('/#items');
  const categories = page.getByRole('group', { name: 'Categorias de itens' });
  await categories.getByRole('button').nth(1).click();
  await expect(categories.getByRole('button').nth(1)).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('heading', { name: 'Efeito e como obter' }).first()).toBeVisible();
});
