import { test, expect } from '@playwright/test';
import { mockSprites } from './sprites.js';

test.beforeEach(async ({ page }) => {
  await mockSprites(page);
  await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

test('a Pokédex mantém o texto, métricas e identificação dentro do destaque', async ({ page }) => {
  for (const lang of ['pt', 'en']) {
    for (const dark of [false, true]) {
      for (const [width, height] of [
        [1363, 936],
        [1366, 768],
        [1440, 900],
        [1536, 864],
        [1024, 768],
        [390, 844],
      ]) {
        await page.setViewportSize({ width, height });
        await page.goto('/#pokedex');
        await page.evaluate(
          ({ lang, dark }) => {
            localStorage.setItem('pokeatlas-lang', lang);
            localStorage.setItem('pokeatlas-dark', JSON.stringify(dark));
          },
          { lang, dark },
        );
        await page.reload();
        await expect(page.locator('html')).toHaveAttribute('lang', lang === 'en' ? 'en' : 'pt-BR');
        await expect(page.locator('html')).toHaveAttribute('data-theme', dark ? 'dark' : 'light');
        const hero = page.locator('.hero');
        await expect(hero.locator('.hero-meta')).toBeVisible();
        const box = await hero.boundingBox();
        for (const selector of ['.hero-copy', '.hero-meta', '.hero-pokemon-tag']) {
          const child = await hero.locator(selector).boundingBox();
          expect(child.y, selector).toBeGreaterThanOrEqual(box.y);
          expect(child.y + child.height, selector).toBeLessThanOrEqual(box.y + box.height + 1);
          expect(child.x + child.width, selector).toBeLessThanOrEqual(box.x + box.width + 1);
        }
      }
    }
  }
});

test('a seleção nacional do carrossel mantém a ordem depois de recarregar', async ({ page }) => {
  await page.goto('/#pokedex');
  await page.evaluate(() => {
    localStorage.setItem('pokeatlas-hero-pokemon', JSON.stringify([6, 9, 94, 149, 144, 25]));
  });
  await page.reload();
  const name = page.locator('.hero-pokemon-tag strong');
  for (const pokemon of [
    'Charizard',
    'Blastoise',
    'Gengar',
    'Dragonite',
    'Articuno',
    'Pikachu',
    'Charizard',
  ]) {
    await expect(name).toHaveText(pokemon);
    if (pokemon !== 'Pikachu') await expect(name).not.toHaveText('Venusaur');
    await page.getByRole('button', { name: 'Próximo Pokémon em destaque' }).click();
  }
});

test('o menu modal circula o foco e devolve ao botão em desktop e mobile', async ({ page }) => {
  for (const viewport of [
    { width: 1366, height: 768 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto('/#map');
    const toggle = page.getByRole('button', { name: 'Abrir menu' });
    await toggle.click();
    const drawer = page.getByRole('dialog', { name: 'Menu principal' });
    await expect(drawer.getByRole('button', { name: 'Fechar menu' })).toBeFocused();
    await expect(page.locator('.app-body')).toHaveAttribute('inert', '');
    await page.keyboard.press('Shift+Tab');
    await expect(drawer.getByRole('link', { name: /PokéAtlas/ })).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(drawer.getByRole('link', { name: 'Filipe Goulart' })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(drawer.getByRole('link', { name: /PokéAtlas/ })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(drawer).toHaveCount(0);
    await expect(toggle).toBeFocused();
    await expect(page.locator('.app-body')).not.toHaveAttribute('inert');
    await page.keyboard.press('Enter');
    await drawer.getByRole('button', { name: /Pokédex/ }).click();
    await expect(page).toHaveURL(/#pokedex$/);
    await expect(toggle).toBeFocused();
  }
});

test('legenda do mapa tem fonte legível e fica contida no mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#map');
  const legend = page.locator('.map-legend');
  for (const dark of [false, true]) {
    await page.evaluate(
      (dark) => localStorage.setItem('pokeatlas-dark', JSON.stringify(dark)),
      dark,
    );
    await page.reload();
    await expect(legend).toHaveCSS('font-size', '12px');
    await expect(legend).toHaveCSS('flex-wrap', 'wrap');
    const box = await legend.boundingBox();
    expect(box.x + box.width).toBeLessThanOrEqual(390);
    for (const label of await legend.locator(':scope > span').all()) {
      const item = await label.boundingBox();
      expect(item.x + item.width).toBeLessThanOrEqual(box.x + box.width + 1);
    }
  }
});

test('Preferências e Sobre assumem o foco e liberam a rolagem ao fechar', async ({ page }) => {
  await page.goto('/#map');
  const toggle = page.getByRole('button', { name: 'Abrir menu' });
  const drawer = page.getByRole('dialog', { name: 'Menu principal' });
  for (const action of ['Preferências', 'Sobre o projeto']) {
    await toggle.click();
    await drawer.getByRole('button', { name: action }).click();
    const modal = page
      .getByRole('dialog')
      .filter({ has: page.getByRole('button', { name: 'Fechar janela' }) });
    await expect(modal).toBeFocused();
    await expect(page.locator('body')).toHaveCSS('overflow', 'hidden');
    await page.keyboard.press('Escape');
    await expect(modal).toHaveCount(0);
    await expect(toggle).toBeFocused();
    await expect(page.locator('body')).not.toHaveCSS('overflow', 'hidden');
  }
});
