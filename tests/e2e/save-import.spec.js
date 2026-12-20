import { expect, test } from '@playwright/test';
import { mockSprites } from './sprites.js';

const SAVE_FIXTURE = 'tests/fixtures/save.json';

// O Diário agrupa por data local; fixamos o fuso para o teste ser determinístico.
test.use({ timezoneId: 'UTC' });

test.beforeEach(async ({ page }) => {
  await mockSprites(page);
  await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

test('importa o save do PUE na personalização, preenche o Diário e exporta o resumo', async ({
  page,
}) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/#trainer/personalizar');
  const panel = page.locator('.save-import');
  await expect(panel.getByRole('heading', { name: 'Importar save do jogo' })).toBeVisible();
  await expect(panel).toContainText('save.json, save1.json e save2.json');

  // Prévia antes de confirmar — nada é preenchido ainda.
  await page.setInputFiles('[aria-label="Arquivo save do jogo PUE"]', SAVE_FIXTURE);
  await expect(panel.getByRole('heading', { name: 'Prévia da importação' })).toBeVisible();
  await expect(panel).toContainText('TESTE · rival RIVAL · inicial Treecko');
  await expect(panel).toContainText('8 capturados · 56 vistos');
  await expect(panel).toContainText('2 de 38 concluídos');
  await expect(panel).toContainText('Grovyle 17 · Pidgeotto 16 · Primeape 15 · Gastly 8');
  await expect(panel).toContainText('1 — Rocha');

  await panel.getByRole('button', { name: 'Importar e preencher o Diário' }).click();
  await expect(panel.getByRole('heading', { name: 'Save importado' })).toBeVisible();
  await expect(panel).toContainText('PUE 1.0.1d');

  // Sem nome personalizado, o nome do treinador vem do save automaticamente.
  await expect(
    page.getByRole('button', { name: 'Meu treinador: TESTE', exact: true }),
  ).toBeVisible();

  // Diário automático: 8 capturas + 1 insígnia, datadas pela gravação do save.
  await page.goto('/#trainer/diario');
  const diary = page.getByRole('region', { name: 'Diário da jornada' });
  await expect(diary.locator('.diary-entry-info strong')).toHaveCount(9);
  await expect(diary.getByRole('heading', { name: '16 de dezembro de 2026' })).toBeVisible();

  // Pokédex sincronizada (mescla) e persistência após recarregar.
  await page.goto('/#pokedex');
  await expect(page.locator('.collection-label strong')).toContainText('8');
  await page.reload();
  await page.goto('/#trainer/personalizar');
  await expect(panel.getByRole('heading', { name: 'Save importado' })).toBeVisible();

  // Backup do resumo: exporta arquivo só com o resumo.
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    panel.getByRole('button', { name: 'Exportar resumo' }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^pokeatlas-resumo-\d{4}-\d{2}-\d{2}\.json$/);
  expect(errors).toEqual([]);
});

test('recusa arquivos que não são save do PUE sem quebrar a página', async ({ page }) => {
  await page.goto('/#trainer/personalizar');
  const panel = page.locator('.save-import');

  await page.setInputFiles('[aria-label="Arquivo save do jogo PUE"]', {
    name: 'notas.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('lista de compras'),
  });
  await expect(panel.getByRole('alert')).toContainText('Isso não parece um save do PUE');

  await page.setInputFiles('[aria-label="Arquivo save do jogo PUE"]', {
    name: 'save.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"algo":1}'),
  });
  await expect(panel.getByRole('alert')).toContainText('o campo "state" está ausente');

  await page.setInputFiles('[aria-label="Arquivo save do jogo PUE"]', {
    name: 'save.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{quebrado'),
  });
  await expect(panel.getByRole('alert')).toContainText('JSON válido');

  // A página segue funcionando depois dos erros.
  await expect(panel.getByRole('button', { name: 'Escolher arquivo do jogo' })).toBeEnabled();
  // O Diário fica só com a informação já puxada, sem a importação.
  await page.goto('/#trainer/diario');
  await expect(page.getByRole('region', { name: 'Diário da jornada' })).toBeVisible();
  await expect(page.locator('.save-import')).toHaveCount(0);
});

test('nome personalizado é mantido ao importar e pode adotar o nome do save no editor', async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem('pokeatlas-trainer-name', JSON.stringify('Marina')),
  );
  await page.goto('/#trainer/personalizar');
  const panel = page.locator('.save-import');
  await page.setInputFiles('[aria-label="Arquivo save do jogo PUE"]', SAVE_FIXTURE);
  await panel.getByRole('button', { name: 'Importar e preencher o Diário' }).click();
  await expect(panel.getByRole('heading', { name: 'Save importado' })).toBeVisible();

  // Nome manual não é sobrescrito pela importação.
  const dialog = page.locator('.trainer-customize');
  await expect(dialog).toContainText('Seu nome personalizado é mantido');
  // Grade única: clássicos e PUE juntos, com selo de origem.
  await expect(dialog.getByRole('radio')).toHaveCount(36);
  await expect(dialog.getByRole('radio', { name: 'Brock Clássico', exact: true })).toBeVisible();
  await expect(dialog.getByRole('radio', { name: 'Brock PUE', exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: 'Usar nome do save (TESTE)', exact: true }).click();
  await expect(dialog.getByLabel('Nome do treinador')).toHaveValue('TESTE');
  await dialog.getByRole('button', { name: 'Salvar perfil' }).click();
  await expect(
    page.getByRole('button', { name: 'Meu treinador: TESTE', exact: true }),
  ).toBeVisible();
});
