import { expect, test } from '@playwright/test';
import { mockSprites } from './sprites.js';

const SAVE_FIXTURE = 'tests/fixtures/save.json';

test.beforeEach(async ({ page }) => {
  await mockSprites(page);
  await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

test('Meu Treinador abre na página inicial visual, sem save e sem abas', async ({ page }) => {
  await page.goto('/#trainer');
  // Sem barra de abas: a navegação é só pelos cartões de ferramentas.
  await expect(page.locator('.trainer-page').getByRole('tab')).toHaveCount(0);
  // Estado vazio convidativo, sem números inventados.
  await expect(page.locator('.trainer-hero')).toContainText('Importar meu save');
  await expect(page.locator('.trainer-badge.won')).toHaveCount(0);
  await expect(page.locator('.trainer-tool-card')).toHaveCount(15);
  await expect(page.locator('.trainer-tool-card.featured')).toHaveCount(3);
  // Cartões logo abaixo do cartão do treinador; progresso vem depois.
  const heroBox = await page.locator('.trainer-hero').boundingBox();
  const toolsBox = await page.locator('.trainer-tool-grid').boundingBox();
  const progressBox = await page
    .getByRole('heading', { name: 'Seu registro na wiki' })
    .boundingBox();
  expect(toolsBox.y).toBeGreaterThan(heroBox.y + heroBox.height - 1);
  expect(progressBox.y).toBeGreaterThan(toolsBox.y + toolsBox.height - 1);

  // Cartão da Pesca navega para a página da água.
  await page.locator('.trainer-tool-card', { hasText: 'Onde pescar cada Pokémon' }).click();
  await expect(page).toHaveURL(/#agua$/);

  // Cartão do Diário abre a ferramenta com botão de voltar ao Meu Treinador.
  await page.goto('/#trainer');
  await page.locator('.trainer-tool-card', { hasText: 'Diário da jornada' }).click();
  await expect(page.getByRole('region', { name: 'Diário da jornada' })).toBeVisible();
  await page.locator('.trainer-back').getByRole('button', { name: 'Meu treinador' }).click();
  await expect(page.locator('.trainer-tool-card')).toHaveCount(15);

  // Link direto continua abrindo a ferramenta certa, também com voltar.
  await page.goto('/#trainer/falta');
  await expect(page.locator('.trainer-current-tool')).toContainText('O que falta');
  await expect(page.locator('.trainer-back-button')).toBeVisible();
});

test('com save importado, o cartão mostra insígnias, progresso e equipe', async ({ page }) => {
  await page.goto('/#trainer/personalizar');
  await page.setInputFiles('[aria-label="Arquivo save do jogo PUE"]', SAVE_FIXTURE);
  await page
    .locator('.save-import')
    .getByRole('button', { name: 'Importar e preencher o Diário' })
    .click();
  await expect(page.locator('.save-import')).toContainText('Save importado');

  await page.goto('/#trainer');
  await expect(page.locator('.trainer-hero h1')).toHaveText('TESTE');
  await expect(page.locator('.trainer-badge.won')).toHaveCount(1);
  // A conquistada é a da Rocha, com o efeito temático de pedra.
  await expect(page.locator('.trainer-badge.won.badge-boulder')).toHaveCount(1);
  await expect(page.locator('.trainer-hero')).toContainText('1 de 8 insígnias');
  await expect(
    page.getByRole('heading', { name: 'Seu progresso no Ultimate Evolved' }),
  ).toBeVisible();
  await expect(page.locator('.trainer-progress-bars')).toContainText('8/964');
  await expect(page.locator('.trainer-progress-bars')).toContainText('2/38');
  await expect(page.locator('.trainer-team-slot')).toHaveCount(4);
  await expect(page.locator('.trainer-team-preview')).toContainText('Grovyle');
});

test('com save, a página inicial mostra progresso da jornada, selos e coleção enriquecidos', async ({ page }) => {
  await page.goto('/#trainer/personalizar');
  await page.setInputFiles('[aria-label="Arquivo save do jogo PUE"]', SAVE_FIXTURE);
  await page.locator('.save-import').getByRole('button', { name: 'Importar e preencher o Diário' }).click();
  await expect(page.locator('.save-import')).toContainText('Save importado');
  await page.goto('/#trainer');
  await expect(page.getByRole('heading', { name: 'Progresso da jornada' })).toBeVisible();
  await expect(page.getByRole('heading', { name: /Selos do save/ })).toBeVisible();
  await expect(page.locator('.enrichment-seals li')).toHaveCount(22);
  await expect(page.locator('.enrichment-seals li.is-unlocked').first()).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Sua coleção' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Coleção por tipo' })).toBeVisible();
  // O botão leva à ferramenta do cartão, que já baixa a imagem em PNG.
  await page.getByRole('button', { name: /Baixar\/compartilhar a imagem do cartão/ }).click();
  await expect(page.getByRole('button', { name: /Baixar como imagem \(PNG\)/ })).toBeVisible();
});
