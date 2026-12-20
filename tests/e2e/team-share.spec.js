import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
});

test('compartilhar gera link com a equipe e copia para a área de transferência', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.addInitScript(() => localStorage.setItem('pokeatlas-team', '[6,94,149]'));
  await page.goto('/#team');
  await page.getByRole('button', { name: 'Compartilhar equipe' }).click();
  const link = page.getByLabel('Link da equipe');
  await expect(link).toHaveValue(/#team\?equipe=v1-6-94-149$/);
  await page.getByRole('button', { name: 'Copiar link' }).click();
  await expect(page.getByRole('button', { name: 'Link copiado' })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(
    /#team\?equipe=v1-6-94-149$/,
  );
  await page.getByRole('button', { name: 'Copiar texto para Discord' }).click();
  const discord = await page.evaluate(() => navigator.clipboard.readText());
  expect(discord).toContain('Charizard');
  expect(discord).toContain('#team?equipe=v1-6-94-149');
});

test('abrir link compartilhado mostra a equipe e só substitui após confirmar', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pokeatlas-team', '[25]'));
  await page.goto('/#team?equipe=v1-6-94');
  await expect(page.getByText('Você abriu uma equipe compartilhada')).toBeVisible();
  await expect(page.locator('.team-share-members')).toContainText('Charizard');
  await expect(page.locator('.team-share-members')).toContainText('Gengar');
  // Ainda não sobrescreveu a equipe salva.
  expect(await page.evaluate(() => localStorage.getItem('pokeatlas-team'))).toBe('[25]');
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Usar esta equipe' }).click();
  await expect(page.getByText('Você abriu uma equipe compartilhada')).toBeHidden();
  expect(JSON.parse(await page.evaluate(() => localStorage.getItem('pokeatlas-team')))).toEqual([
    6, 94,
  ]);
  await expect(page).toHaveURL(/#team$/);
});

test('manter a minha dispensa o link sem tocar na equipe', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pokeatlas-team', '[25]'));
  await page.goto('/#team?equipe=v1-6-94');
  await page.getByRole('button', { name: 'Manter a minha' }).click();
  await expect(page.getByText('Você abriu uma equipe compartilhada')).toBeHidden();
  expect(await page.evaluate(() => localStorage.getItem('pokeatlas-team'))).toBe('[25]');
});

test('link inválido avisa e não carrega equipe parcial', async ({ page }) => {
  await page.goto('/#team?equipe=v1-6-99999');
  await expect(page.getByText('Link de equipe não carregado')).toBeVisible();
  await expect(page.locator('.team-share-error')).toContainText('inválido ou incompleto');
  await page.getByRole('button', { name: 'Entendi' }).click();
  await expect(page.getByText('Link de equipe não carregado')).toBeHidden();
});
