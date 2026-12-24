import { test, expect } from '@playwright/test';
import { mockSprites } from './sprites.js';

test.beforeEach(async ({ page }) => {
  await mockSprites(page);
  await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
});

test('simulador de naturezas da ficha: ideal do PUE, troca de natureza e nível ao vivo', async ({
  page,
}) => {
  await page.goto('/#pokedex');
  await page.getByLabel('Buscar Pokémon').fill('#823');
  await page.getByRole('button', { name: 'Ver detalhes de Corviknight', exact: true }).click();
  await page.getByRole('tab', { name: 'Melhor build', exact: true }).click();

  // Corviknight abre na natureza ideal do jogo: Adamant (não Impish, da heurística antiga).
  const natureSelect = page.getByLabel('Natureza do simulador');
  await expect(natureSelect).toHaveValue('adamant');
  await expect(page.locator('.build-summary')).toContainText('Natureza ideal no PUE');

  // Ataque no Nv. 50 (IV 31, EV 0): base 87 → 117 com Adamant (+10%).
  const attackRow = page.locator('.nature-sim-stats tbody tr', { hasText: 'Ataque' }).first();
  await expect(attackRow).toContainText('117');

  // Trocar para uma natureza neutra derruba o bônus: 107, e o aviso muda.
  await natureSelect.selectOption('hardy');
  await expect(attackRow).toContainText('107');
  await expect(page.locator('.build-summary')).toContainText('Natureza personalizada');

  // Botão de voltar restaura a ideal.
  await page.getByRole('button', { name: /Voltar à natureza ideal/ }).click();
  await expect(natureSelect).toHaveValue('adamant');
  await expect(attackRow).toContainText('117');

  // Nível 100 recalcula ao vivo: Ataque 231 com Adamant.
  await page.getByLabel('Nível do simulador').fill('100');
  await expect(attackRow).toContainText('231');
});

test('página de Naturezas no Guia: tabela das 25 e regras do PUE', async ({ page }) => {
  await page.goto('/#guide');
  await page.getByRole('tab', { name: 'Progressão' }).click();
  const panel = page.getByRole('tabpanel', { name: 'Progressão' });
  await panel.getByRole('button', { name: 'Naturezas', exact: true }).click();
  const section = panel.locator('#journey-naturezas');
  await expect(section).toBeFocused();
  await expect(section.getByRole('table')).toContainText('Adamant');
  await expect(section.getByRole('table')).toContainText('Quirky');
  await expect(section).toContainText('Nature Mints');
  await expect(section).toContainText('Synchronize');
  await expect(section).toContainText('1.0.11');
});
