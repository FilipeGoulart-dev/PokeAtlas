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

test('minha equipe abre cenário no simulador com natureza, IVs e seletor do time', async ({
  page,
}) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await importSave(page);

  await page.goto('/#trainer/equipe');
  await expect(page.getByRole('heading', { name: 'Minha equipe no simulador' })).toBeVisible();
  await expect(page.locator('.save-member')).toHaveCount(4);
  await expect(page.locator('.save-member').first()).toContainText('Grovyle');
  await expect(page.locator('.save-member').first()).toContainText('Habilidade: Overgrow');
  await expect(page.locator('.save-member').first()).toContainText('IV 12');

  await page.getByRole('button', { name: 'Abrir Grovyle no simulador' }).click();
  await expect(page).toHaveURL(/#tools\/compare\?equipe=0/);
  await expect(page.getByLabel('Minha equipe (save)')).toBeVisible();
  await expect(page.getByLabel('Pokémon A', { exact: true })).toHaveValue('253');
  await expect(page.getByLabel('Nível A', { exact: true })).toHaveValue('17');

  await page.getByLabel('Minha equipe (save)').selectOption('1');
  await expect(page.getByLabel('Pokémon A', { exact: true })).toHaveValue('17');
  await expect(page.getByLabel('Nível A', { exact: true })).toHaveValue('16');
  expect(errors).toEqual([]);
});

test('caça shiny personalizada, creche/talentos e cartão do treinador', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await importSave(page);

  await page.goto('/#trainer/shiny');
  await expect(page.getByRole('heading', { name: 'Caça Shiny personalizada' })).toBeVisible();
  await expect(page.getByText('1 / 4.096')).toBeVisible();
  await expect(page.getByText(/Exclusivas da pesca restantes \(16\)/)).toBeVisible();
  await expect(page.locator('.save-shiny-rows').first()).toContainText('Feebas');
  await expect(page.locator('.save-shiny-rows').first()).toContainText('dentro da faixa');
  await page.getByLabel('Buscar alvo shiny').fill('Feebas');
  await expect(page.getByText(/Alvos restantes \(1\)/)).toBeVisible();

  await page.goto('/#shiny');
  await expect(page.getByRole('heading', { name: 'Caça Shiny personalizada' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Contador de tentativas' })).toBeVisible();

  await page.goto('/#trainer/creche');
  await expect(page.getByRole('heading', { name: 'Creche', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Como usar esta tela' })).toBeVisible();
  await expect(page.getByText(/nada é alterado no seu save/)).toBeVisible();
  await expect(page.getByText(/Creche vazia no resumo importado/)).toBeVisible();
  await expect(page.locator('.daycare-empty-egg')).toHaveCSS('animation-name', 'none');
  await expect(page.getByText(/O que fazer:/)).toBeVisible();
  await expect(page.getByText(/3 pontos gastos/)).toBeVisible();
  await expect(page.getByText(/Leitura de IV/)).toBeVisible();
  await page.getByRole('button', { name: 'Adicionar nível de Leitura de IV' }).click();
  await expect(page.getByLabel('Nível de Leitura de IV', { exact: true })).toHaveText('2/3');
  await page.getByRole('button', { name: 'Recomeçar do save' }).click();
  await expect(page.getByLabel('Nível de Leitura de IV', { exact: true })).toHaveText('1/3');

  await page.goto('/#trainer/cartao');
  await expect(page.getByRole('heading', { name: 'Cartão do treinador' })).toBeVisible();
  await expect(page.locator('canvas.trainer-card-canvas')).toBeVisible();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Baixar como imagem (PNG)' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('cartao-treinador.png');
  await page.getByRole('button', { name: 'Ver texto' }).click();
  await expect(page.getByLabel('Texto do cartão para o Discord')).toHaveValue(/Insígnias: 1\/8/);
  expect(errors).toEqual([]);
});

test('sem save importado, áreas pessoais pedem a importação na personalização', async ({
  page,
}) => {
  await page.goto('/#trainer/equipe');
  await expect(page.getByText(/Importe o save em/)).toBeVisible();
  await page.goto('/#tools/compare?equipe=0');
  await expect(page.getByText(/Equipe do save não encontrada neste navegador/)).toBeVisible();
});
