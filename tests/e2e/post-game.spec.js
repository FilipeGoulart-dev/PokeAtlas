import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
  await page.route('https://assets.pokestats.gg/**', (route) => route.abort());
});

test('página Depois da Liga: hub, checklist híbrida rotulada e guia do Santuário', async ({
  page,
}) => {
  await page.goto('/#pos-liga');
  await expect(page.getByRole('heading', { name: 'Depois da Liga' })).toBeVisible();
  await expect(page.getByText(/Aviso de spoiler/)).toBeVisible();
  // Sem save: automáticos marcados como "Sem save"; manuais aceitam marcação.
  await expect(page.locator('.postgame-check')).toHaveCount(9);
  await expect(page.locator('.postgame-check.is-sem-save')).toHaveCount(7);
  await expect(page.getByText('pelo seu save').first()).toBeVisible();
  await expect(page.getByText('marcado por você').first()).toBeVisible();
  // Cartões dos 8 itens com os rótulos honestos de desbloqueio.
  await expect(page.getByRole('heading', { name: 'Evento do Mewtwo' })).toBeVisible();
  await expect(page.getByText('Depois da Silph Co. (NÃO é pós-Liga)')).toBeVisible();
  await expect(
    page.getByText('Insígnia da Rocha + Rockets do Mt. Moon derrotados (NÃO é pós-Liga)'),
  ).toBeVisible();
  // Guia do Santuário Lunar.
  await expect(page.getByRole('heading', { name: /Guia rápido do Santuário Lunar/ })).toBeVisible();
  await expect(page.getByText('Salão dos Cristais')).toBeVisible();
  await expect(page.getByText(/Clefable, a Guardiã Lunar/)).toBeVisible();
  // Marcação manual persiste no navegador.
  await page.getByLabel('Enfrentar o Bruno na Pedreira').check();
  await expect(page.locator('.postgame-check.is-feito')).toHaveCount(1);
  await page.reload();
  await expect(page.getByLabel('Enfrentar o Bruno na Pedreira')).toBeChecked();
});

test('nav lateral leva ao Depois da Liga', async ({ page }) => {
  await page.goto('/#pokedex');
  await page.getByRole('button', { name: 'Abrir menu', exact: true }).click();
  await page.getByRole('button', { name: /Depois da Liga/ }).click();
  await expect(page).toHaveURL(/#pos-liga/);
  await expect(page.getByRole('heading', { name: 'Depois da Liga' })).toBeVisible();
});
