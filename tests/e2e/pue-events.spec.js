import { expect, test } from '@playwright/test';
import { mockSprites } from './sprites.js';

async function openPokemon(page, name, lang = 'pt-BR') {
  await mockSprites(page);
  await page.addInitScript((lang) => {
    localStorage.setItem('pokeatlas-onboarded', 'true');
    localStorage.setItem('pokeatlas-lang', lang);
  }, lang);
  await page.goto('/#pokedex');
  await page.getByRole('textbox', { name: lang === 'en' ? /Search Pokémon/ : 'Buscar Pokémon' }).fill(name);
  await page.getByRole('button', { name: lang === 'en' ? new RegExp('View details (?:for|of) ' + name) : 'Ver detalhes de ' + name }).click();
  await page.getByRole('tab', { name: lang === 'en' ? 'Where to find' : 'Onde encontrar' }).click();
}
test('Dratini mostra prêmio de Celadon e Lagoa de Vidro sem criar captura ou ferido', async ({ page }) => {
  await openPokemon(page, 'Dratini');
  const region = page.getByRole('region', { name: 'Encontros e eventos especiais' });
  await expect(region).toBeVisible();
  await expect(region).toContainText('Lagoa de Vidro');
  await expect(region).toContainText('2.800 moedas');
  await expect(region).toContainText('Nv. 18');
  await expect(region).not.toContainText('Túnel de Pedra');
  await expect(region).not.toContainText('Pode aparecer ferido');
  await expect(region.getByRole('link', { name: 'Ver região no mapa' }).first()).toHaveAttribute('href', '#map/place/celadon');
  await expect(region.getByRole('button', { name: /Planejar captura/ })).toHaveCount(0);
  await expect(page.locator('.wiki-encounter-list')).toContainText('Zona Safari (centro)');
});
test('Ponyta mostra missão de busca no píer sem tratar como captura', async ({ page }) => {
  await openPokemon(page, 'Ponyta');
  const region = page.getByRole('region', { name: 'Encontros e eventos especiais' });
  await expect(region).toContainText('O potro fujão');
  await expect(region).toContainText('Pallet · píer ao sul');
});
test('events are readable in English', async ({ page }) => {
  await openPokemon(page, 'Dratini', 'en');
  const region = page.getByRole('region', { name: 'Encounters and special events' });
  await expect(region).toContainText('Glass Lagoon');
  await expect(region).toContainText('2,800 coins');
  await expect(region).toContainText('Prize or gift');
});
