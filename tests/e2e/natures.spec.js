import { test, expect } from '@playwright/test';
import { mockSprites } from './sprites.js';

test.beforeEach(async ({ page }) => {
  await mockSprites(page);
  await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
});

test('simulador de naturezas: perfil coerente, referência histórica, EVs e nível', async ({page}) => {
  await page.goto('/#pokedex');
  await page.getByLabel('Buscar Pokémon').fill('#823');
  await page.getByRole('button', { name: 'Ver detalhes de Corviknight', exact: true }).click();
  await page.getByRole('tab', { name: 'Melhor build', exact: true }).click();
  const natureSelect = page.getByLabel('Natureza do simulador');
  await expect(natureSelect).toHaveValue('impish');
  await expect(page.locator('.build-summary')).toContainText('Natureza e EVs alinhados');
  const attackRow = page.locator('.nature-sim-stats tbody tr', { hasText: 'Ataque' }).first();
  await expect(attackRow).toContainText('107');
  await page.getByRole('button', { name: 'Experimentar natureza histórica' }).click();
  await expect(natureSelect).toHaveValue('adamant');
  await expect(attackRow).toContainText('117');
  await expect(page.locator('.build-summary')).toContainText('Ajuste personalizado');
  await page.getByRole('button', { name: 'Restaurar perfil sugerido' }).click();
  await expect(natureSelect).toHaveValue('impish');
  await page.getByLabel('EV de Ataque', {exact:true}).fill('252');
  await expect(page.getByLabel('EV de Ataque', {exact:true})).toHaveValue('2');
  await page.getByLabel('Perfil estratégico').selectOption('special');
  await expect(natureSelect).toHaveValue('modest');
  await page.getByLabel('Nível do simulador').fill('100');
  await expect(page.locator('.nature-sim-stats')).toContainText('Nv. 100');
});

test('English form-specific profile and disclaimer', async ({page}) => {
  await page.addInitScript(()=>localStorage.setItem('pokeatlas-lang','en'));
  await page.goto('/#pokedex');
  await page.getByLabel(/Search Pokémon|Buscar Pokémon/i).fill('#902');
  await page.getByRole('button', {name:/details.*Basculegion|Ver detalhes de Basculegion/i}).click();
  await page.getByRole('tab', {name:/Best build|Melhor build/i}).click();
  await page.getByLabel(/Build form|Forma da build/).selectOption('Basculegion Female');
  await expect(page.getByLabel(/Nature.*simulator|Simulator nature|Natureza do simulador/i)).toHaveValue('mild');
  await expect(page.locator('.build-summary')).toContainText('This form’s suggestions use only revalidated level-up moves');
  await expect(page.getByRole('button', { name: 'Try historical nature' })).toBeVisible();
  await page.getByLabel(/Strategic profile|Perfil estratégico/).selectOption('defensive');
  await expect(page.locator('.build-summary')).toContainText('Defense and support');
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
  await expect(section).toContainText('1.4.0c');
  await expect(section).toContainText('Isso não define uma melhor natureza universal.');
  await expect(section).toContainText('com Ditto, do outro Pokémon');
});

test('guide nature advice is consistent and localized on mobile', async ({page}) => {
  await page.addInitScript(()=>localStorage.setItem('pokeatlas-lang','en'));
  await page.setViewportSize({width:390,height:844});
  await page.goto('/#guide');
  await page.getByRole('tab', {name: 'Progression', exact: true}).click();
  const section=page.locator('#journey-naturezas');
  await expect(section).toContainText('This does not define a universal best nature.');
  await expect(section).toContainText('with Ditto, the other Pokémon’s');
  await expect(section).toContainText('The historical formula is');
  await expect(section).toContainText('unavailable for revalidation');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
