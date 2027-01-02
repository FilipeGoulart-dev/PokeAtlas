import { test, expect } from '@playwright/test';
import { mockSprites } from './sprites.js';
import release from '../../src/data/pue-release.json' with { type: 'json' };
import { dataVersionOf } from '../../src/appUpdate.js';

test.beforeEach(async ({ page }) => {
  await mockSprites(page);
  await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
});

async function openMenu(page) {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Pokédex nacional' })).toBeVisible();
  await page.getByRole('button', { name: 'Abrir menu', exact: true }).click();
}

test('botão Buscar atualizações fica abaixo de Sobre o projeto e confirma a versão atual', async ({
  page,
}) => {
  await openMenu(page);
  const sidebarButtons = page.locator('.sidebar-bottom > button');
  const labels = await sidebarButtons.allTextContents();
  const aboutAt = labels.findIndex((text) => text.includes('Sobre o projeto'));
  const updateAt = labels.findIndex((text) => text.includes('Buscar atualizações'));
  expect(aboutAt).toBeGreaterThanOrEqual(0);
  expect(updateAt).toBe(aboutAt + 1);

  // No servidor de desenvolvimento, o index servido é o mesmo build
  // carregado: a conferência responde "versão mais recente" + selo.
  await page.getByRole('button', { name: 'Buscar atualizações' }).click();
  await expect(page.locator('.update-check-status')).toContainText(
    'Você está na versão mais recente',
  );
  await expect(page.locator('.update-check-status')).toContainText('Dados do jogo · PUE ' + dataVersionOf(release));
});

test('build servido diferente mostra Atualização disponível e a ação de recarregar', async ({
  page,
}) => {
  await openMenu(page);
  // Simula um deploy novo: o index servido passa a apontar outro hash.
  await page.route('**/index.html*', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><script type="module" src="/assets/preload-helper-ESTAVEL.js"></script><script type="module" src="/assets/main-OUTRO99.js"></script>',
    }),
  );
  await page.getByRole('button', { name: 'Buscar atualizações' }).click();
  await expect(page.locator('.update-check-status')).toContainText('Atualização disponível');
  await expect(
    page.getByRole('button', { name: 'Recarregar para atualizar' }),
  ).toBeVisible();
});
