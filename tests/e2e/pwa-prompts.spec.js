import { test, expect } from '@playwright/test';
import { mockSprites } from './sprites.js';

// Os avisos do PWA dependem de eventos do navegador/service worker que não
// existem no servidor de desenvolvimento; disparamos os mesmos eventos que
// o Chrome e o registro do SW disparam em produção.
test.beforeEach(async ({ page }) => {
  await mockSprites(page);
  await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Pokédex nacional' })).toBeVisible();
});

test('convite de instalação aparece com o prompt do navegador e a dispensa persiste', async ({
  page,
}) => {
  await page.evaluate(() => {
    const event = new Event('beforeinstallprompt');
    event.prompt = async () => {};
    event.userChoice = Promise.resolve({ outcome: 'dismissed' });
    window.dispatchEvent(event);
  });
  const prompt = page.locator('.pwa-prompt');
  await expect(prompt).toContainText('Instalar o PokéAtlas');
  await page.getByRole('button', { name: /dispensar o convite de instalação/ }).click();
  await expect(prompt).toHaveCount(0);
  expect(
    await page.evaluate(() => localStorage.getItem('pokeatlas-install-dismissed-at')),
  ).toBeTruthy();

  // Mesmo com um novo prompt do navegador, a dispensa recente segura o convite.
  await page.evaluate(() => {
    const event = new Event('beforeinstallprompt');
    event.prompt = async () => {};
    event.userChoice = Promise.resolve({ outcome: 'dismissed' });
    window.dispatchEvent(event);
  });
  await expect(page.locator('.pwa-prompt')).toHaveCount(0);
});

test('aviso de nova versão oferece recarregar e pode ficar para depois', async ({ page }) => {
  await page.evaluate(() => window.dispatchEvent(new Event('pokeatlas:pwa-update')));
  const prompt = page.locator('.pwa-prompt');
  await expect(prompt).toContainText('Nova versão do PokéAtlas disponível');
  await expect(page.getByRole('button', { name: 'Recarregar', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Deixar a atualização para depois' }).click();
  await expect(prompt).toHaveCount(0);
});

test('aviso de pronto offline aparece e fecha', async ({ page }) => {
  await page.evaluate(() => window.dispatchEvent(new Event('pokeatlas:pwa-offline-ready')));
  const prompt = page.locator('.pwa-prompt');
  await expect(prompt).toContainText('Pronto para usar offline');
  await page.getByRole('button', { name: 'Fechar aviso de pronto offline' }).click();
  await expect(prompt).toHaveCount(0);
});
