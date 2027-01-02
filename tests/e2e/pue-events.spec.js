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
test('Dratini mostra prêmio de Celadon e Lagoa de Vidro e jackpot do ferido sem criar captura selvagem', async ({ page }) => {
  await openPokemon(page, 'Dratini');
  const region = page.getByRole('region', { name: 'Encontros e eventos especiais' });
  await expect(region).toBeVisible();
  await expect(region).toContainText('Lagoa de Vidro');
  await expect(region).toContainText('2.800 moedas');
  await expect(region).toContainText('Nv. 18');
  await expect(region).toContainText('Túnel de Pedra');
  await expect(region).toContainText('Prêmio raro do Pokémon ferido');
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

test('viajante diário da ilha, sem pino fictício, em português mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openPokemon(page, 'Treecko');
  const region = page.getByRole('region', { name: 'Encontros e eventos especiais' });
  const event = region.locator('details').filter({ hasText: 'Viajante diário da ilha' });
  await expect(event).toContainText('Whistle Woods');
  await expect(event).toContainText('Nv. 8');
  await expect(event).toContainText('um viajante por dia jogado');
  await expect(event).toContainText('Mapa da ilha ainda não disponível');
  await expect(event.getByRole('link')).toHaveCount(0);
  const overflow = await event.evaluate((el) => el.scrollWidth > el.clientWidth + 1);
  expect(overflow).toBe(false);
});

test('island Mewtwo differs from the historic boss and has no fake map link', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openPokemon(page, 'Mewtwo', 'en');
  const region = page.getByRole('region', { name: 'Encounters and special events' });
  const event = region.locator('details').filter({ hasText: 'Island boss (conditional capture)' });
  await expect(event).toContainText('Island · Sanctuary');
  await expect(event).toContainText('Lv. 60');
  await expect(event).toContainText('stage three if it accepts');
  await expect(event.getByRole('link')).toHaveCount(0);
  await expect(page.locator('.capture-fixed')).toContainText('90');
});

test('Corviknight antenna event does not permit catching', async ({ page }) => {
  await openPokemon(page, 'Corviknight', 'en');
  const region = page.getByRole('region', { name: 'Encounters and special events' });
  const event = region.locator('details').filter({ hasText: 'Calming event (no capture)' });
  await expect(event).toContainText('Island · Antenna');
  await expect(event).toContainText('cannot be caught in this event');
  await expect(event.getByRole('link')).toHaveCount(0);
});

test('missão para mostrar Staryu não é spawn e leva à Rota 25', async ({ page }) => {
  await openPokemon(page, 'Staryu');
  const region = page.getByRole('region', { name: 'Encontros e eventos especiais' });
  const event = region.locator('details').filter({ hasText: 'Missão de apresentação' });
  await expect(event).toContainText('Acampamento dos Observadores');
  await expect(event).toContainText('não cria um ponto de encontro ou captura');
  await expect(event.getByRole('link')).toHaveAttribute('href', '#map/place/route-25');
});

test('Dratini event area link closes the detail and selects Rock Tunnel without a capture point', async ({ page }) => {
  await openPokemon(page, 'Dratini');
  const region = page.getByRole('region', { name: 'Encontros e eventos especiais' });
  const link = region.locator('details').filter({ hasText: 'Prêmio raro do Pokémon ferido' })
    .getByRole('link', { name: 'Ver região no mapa' }).first();
  await expect(link).toHaveAttribute('href', '#map/place/rock');
  // A modified click behaves like an ordinary anchor; the original tab stays open.
  const popupPromise = page.context().waitForEvent('page');
  await link.click({ modifiers: ['Control'] });
  const popup = await popupPromise;
  await popup.waitForURL('**/#map/place/rock');
  await popup.close();
  await expect(page).toHaveURL(/#pokedex$/);
  await expect(page.getByRole('dialog')).toBeVisible();
  await link.click();
  await expect(page).toHaveURL(/#map\/place\/rock$/);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('.destination-summary h2')).toHaveText('Rock Tunnel');
  await expect(page.locator('.map-capture-context')).toHaveCount(0);
});

test('Staryu show-quest link on mobile closes the detail and selects Route 25, no capture point', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openPokemon(page, 'Staryu', 'en');
  const region = page.getByRole('region', { name: 'Encounters and special events' });
  const link = region.locator('details').filter({ hasText: 'Show-Pokémon quest' }).getByRole('link');
  await expect(link).toHaveAttribute('href', '#map/place/route-25');
  await link.click();
  await expect(page).toHaveURL(/#map\/place\/route-25$/);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('.destination-summary h2')).toHaveText('Route 25');
  await expect(page.locator('.map-capture-context')).toHaveCount(0);
});
