import { expect, test } from '@playwright/test';
import { mockSprites } from './sprites.js';

const SAVE_FIXTURE = 'tests/fixtures/save.json';

test.beforeEach(async ({ page }) => {
  await mockSprites(page);
  await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

test('Meu Treinador abre na página inicial visual, sem save', async ({ page }) => {
  await page.goto('/#trainer');
  await expect(page.getByRole('tab', { name: 'Início' })).toHaveAttribute('aria-selected', 'true');
  // Estado vazio convidativo, sem números inventados.
  await expect(page.locator('.trainer-hero')).toContainText('Importar meu save');
  await expect(page.locator('.trainer-badge.won')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Seu registro na wiki' })).toBeVisible();
  await expect(page.locator('.trainer-tool-card')).toHaveCount(12);
  await expect(page.locator('.trainer-tool-card.featured')).toHaveCount(2);

  // Cartão da Pesca navega para a página da água.
  await page.locator('.trainer-tool-card', { hasText: 'Onde pescar cada Pokémon' }).click();
  await expect(page).toHaveURL(/#agua$/);

  // Cartão do Diário troca a aba dentro do Meu Treinador.
  await page.goto('/#trainer');
  await page.locator('.trainer-tool-card', { hasText: 'Diário da jornada' }).click();
  await expect(page.getByRole('tab', { name: 'Diário da jornada' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
});

test('com save importado, o cartão mostra insígnias, progresso e equipe', async ({ page }) => {
  await page.goto('/#trainer/diario');
  await page.setInputFiles('[aria-label="Arquivo save do jogo PUE"]', SAVE_FIXTURE);
  await page
    .locator('.save-import')
    .getByRole('button', { name: 'Importar e preencher o Diário' })
    .click();
  await expect(page.locator('.save-import')).toContainText('Save importado');

  await page.goto('/#trainer');
  await expect(page.locator('.trainer-hero h1')).toHaveText('TESTE');
  await expect(page.locator('.trainer-badge.won')).toHaveCount(1);
  await expect(page.locator('.trainer-hero')).toContainText('1 de 8 insígnias');
  await expect(
    page.getByRole('heading', { name: 'Seu progresso no Ultimate Evolved' }),
  ).toBeVisible();
  await expect(page.locator('.trainer-progress-bars')).toContainText('8/964');
  await expect(page.locator('.trainer-progress-bars')).toContainText('2/38');
  await expect(page.locator('.trainer-team-slot')).toHaveCount(4);
  await expect(page.locator('.trainer-team-preview')).toContainText('Grovyle');
});
