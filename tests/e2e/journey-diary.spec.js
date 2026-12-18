import { expect, test } from '@playwright/test';
import { mockSprites } from './sprites.js';

test.beforeEach(async ({ page }) => {
  await mockSprites(page);
  await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

test('Diário da jornada registra capturas, a insígnia e uma eclosão em ordem', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-17T15:00:00Z'));
  await page.goto('/#pokedex');
  await page.getByRole('textbox', { name: 'Buscar Pokémon' }).fill('Pikachu');
  await page.getByRole('button', { name: 'Ver detalhes de Pikachu' }).click();
  await page.getByRole('button', { name: 'Marcar como capturado' }).click();
  await page.getByRole('button', { name: 'Fechar janela' }).click();

  await page.clock.setFixedTime(new Date('2026-12-17T15:10:00Z'));
  await page.goto('/#guide');
  await page.getByRole('button', { name: /O museu de Pewter/ }).click();
  await page.getByRole('button', { name: 'Marcar etapa como concluída' }).click();

  await page.clock.setFixedTime(new Date('2026-12-17T15:20:00Z'));
  await page.goto('/#breeding');
  await page.getByRole('button', { name: 'Registrar eclosão no diário' }).click();
  await expect(page).toHaveURL(/#trainer\/diario$/);
  const diary = page.getByRole('tabpanel', { name: 'Diário da jornada' });
  await expect(diary.locator('.diary-entry-info strong')).toHaveText([
    'Eclosão · Charmander',
    'Insígnia · Rocha',
    'Captura · Pikachu',
  ]);
  await expect(diary.locator('time')).toHaveCount(3);
  await page.reload();
  await diary.getByRole('button', { name: 'Insígnias', exact: true }).click();
  await expect(diary.locator('.diary-entry-info strong')).toHaveText(['Insígnia · Rocha']);
  await diary.getByRole('button', { name: 'Etapa do Guia' }).click();
  await page.getByRole('button', { name: /Etapa concluída · clique para desfazer/ }).click();
  await page.goto('/#trainer/diario');
  await expect(diary.locator('.diary-entry-info strong')).toHaveText([
    'Eclosão · Charmander',
    'Captura · Pikachu',
  ]);
});

test('Diário da jornada preserva registros antigos sem inventar datas e permite corrigir eclosão', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    if (!localStorage.getItem('pokeatlas-caught')) localStorage.setItem('pokeatlas-caught', '[25]');
  });
  await page.goto('/#trainer/diario');
  const diary = page.getByRole('tabpanel', { name: 'Diário da jornada' });
  await expect(diary.getByRole('heading', { name: 'Sem data registrada' })).toBeVisible();
  await expect(diary.locator('time')).toHaveCount(0);
  await diary.getByLabel('Pokémon eclodido').selectOption('4');
  await diary.getByRole('button', { name: 'Registrar eclosão', exact: true }).click();
  await expect(diary.locator('.diary-entry-info strong')).toHaveText(['Eclosão · Charmander']);
  page.once('dialog', (dialog) => dialog.accept());
  await diary.getByRole('button', { name: 'Remover eclosão de Charmander' }).click();
  await expect(diary.getByText('Nenhum registro neste filtro.')).toBeVisible();
  await diary.getByRole('button', { name: 'Todos', exact: true }).click();
  await diary.getByRole('button', { name: 'Abrir ficha' }).click();
  await expect(page.getByRole('dialog', { name: 'Detalhes de Pikachu' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});
