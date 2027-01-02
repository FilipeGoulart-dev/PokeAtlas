import { expect, test } from '@playwright/test';
import { mockSprites } from './sprites.js';

const SAVE_FIXTURE = 'tests/fixtures/save.json';

test.beforeEach(async ({ page }) => {
  await mockSprites(page);
  await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

async function importSave(page) {
  await page.goto('/#trainer/personalizar');
  await page.setInputFiles('[aria-label="Arquivo save do jogo PUE"]', SAVE_FIXTURE);
  await page
    .locator('.save-import')
    .getByRole('button', { name: 'Importar e preencher o Diário' })
    .click();
  await expect(page.locator('.save-import')).toContainText('Save importado');
}

test('pesca e nadadores: guia, filtros, aviso de versão e status do save', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await importSave(page);

  await page.goto('/#agua');
  await expect(page.getByRole('heading', { name: 'Pesca e nadadores' })).toBeVisible();
  await expect(page.getByRole('heading', { name: /Old Rod/ })).toBeVisible();
  await expect(page.getByText('7% das fisgadas trazem tesouro')).toBeVisible();
  await expect(page.locator('.water-guide')).toContainText('não exige capturá-los');
  await expect(page.locator('.water-guide')).toContainText('nenhuma garrafa pendente');
  await expect(page.locator('.water-guide')).toContainText('não multiplica a probabilidade final');
  await expect(page.getByText(/658 registros de pesca/)).toBeVisible();

  await page.getByLabel('Buscar Pokémon ou zona de pesca').fill('Feebas');
  await expect(page.getByText(/2 registros de pesca/)).toBeVisible();
  await expect(page.locator('.water-rows li')).toHaveCount(2);
  await expect(page.locator('.water-rows')).toContainText('só pescando');
  await expect(page.locator('.water-rows')).toContainText('dentro da faixa');

  await page.getByRole('tab', { name: 'Nadadores' }).click();
  await expect(page.getByText(/Dados dos nadadores do/)).toContainText('PUE 1.4.0c');
  await expect(page.getByText(/256 registros, 52 espécies/)).toBeVisible();
  await page.getByLabel('Buscar Pokémon ou local de nadadores').fill('Blastoise');
  await page.getByLabel('Filtrar por tipo de água').selectOption('Safari');
  await expect(page.locator('.water-rows li')).toHaveCount(2);
  await expect(page.locator('.water-rows')).toContainText('Safari Zone Center');
  await expect(page.locator('.water-rows')).toContainText('Safari Zone West');
  await page.getByLabel('Filtrar por horário').selectOption('night');
  await expect(page.locator('.water-rows')).toContainText('na tabela, de noite');
  expect(errors).toEqual([]);
});

test('Pokédex sincronizada, o que falta e dica por localização', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await importSave(page);

  await page.goto('/#pokedex');
  const banner = page.locator('.dex-sync-banner');
  await expect(banner).toContainText('8 capturados');
  await expect(banner).toContainText('56 vistos');
  await expect(banner).toContainText('base de 964 números');
  await banner.getByRole('button', { name: 'Exclusivas da pesca' }).click();
  await expect(page.getByText(/de 16 Pokémon/)).toBeVisible();

  await page.goto('/#trainer/falta');
  await expect(page.getByText(/Pedidos dos moradores — 2\/38 concluídos/)).toBeVisible();
  await expect(page.getByText(/sugestão derivada do save/)).toBeVisible();
  await expect(page.getByText(/Insígnia da Cascata/)).toBeVisible();
  await expect(page.locator('.quest-rows li')).toHaveCount(36);

  await page.goto('/#trainer/dica');
  await expect(page.getByText(/Você salvou em/)).toContainText('ROUTE 3');
  await expect(page.getByText(/Cobertura parcial/)).toBeVisible();
  await expect(page.getByText(/Pesca logo adiante — Rota 4 \/ Cerulean/)).toBeVisible();
  expect(errors).toEqual([]);
});
