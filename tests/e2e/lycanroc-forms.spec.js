import { expect, test } from '@playwright/test';
import { mockSprites } from './sprites.js';

for (const lang of ['pt-BR', 'en']) {
  test(`Lycanroc distinct form art, shiny and national progress (${lang})`, async ({ page }) => {
    if (lang === 'en') await page.setViewportSize({ width: 390, height: 844 });
    await mockSprites(page);
    await page.addInitScript((lang) => {
      localStorage.setItem('pokeatlas-onboarded', 'true');
      localStorage.setItem('pokeatlas-lang', lang);
      localStorage.setItem('pokeatlas-caught', '[25,745]');
      localStorage.setItem('pokeatlas-favorites', '[745]');
    }, lang);
    await page.goto('/#pokedex');
    const english = lang === 'en';
    await page.getByRole('textbox', { name: english ? /Search Pokémon/ : 'Buscar Pokémon' }).fill('Lycanroc');
    await page.getByRole('button', { name: english ? /View details (?:for|of) Lycanroc/ : 'Ver detalhes de Lycanroc' }).click();
    const dialog = page.getByRole('dialog');
    const form = dialog.locator('.variant-controls select').nth(0);
    const version = dialog.locator('.variant-controls select').nth(1);
    const data = dialog.locator('.lycanroc-form-details');
    const img = dialog.locator('.pokemon-variant img');
    const saveSnapshot = () => page.evaluate(() => Object.fromEntries(Object.entries(localStorage)));
    const before = await saveSnapshot();
    for (const [key, id, label, ability, speed] of [
      ['base',745,english ? 'Midday form' : 'Forma diurna','Sand Rush',112],
      ['10126',10126,english ? 'Midnight form' : 'Forma noturna','Vital Spirit',82],
      ['10152',10152,english ? 'Dusk form' : 'Forma crepuscular','Tough Claws',110],
      ['base',745,english ? 'Midday form' : 'Forma diurna','Sand Rush',112],
    ]) {
      await form.selectOption(key);
      await expect(data.locator('h3')).toContainText(label);
      await expect(form.locator('option:checked')).toHaveText(label);
      await expect(data).toContainText(ability);
      await expect(data.locator('dd').last()).toHaveText(String(speed));
      for (const variant of ['normal','shiny']) {
        await version.selectOption(variant);
        await expect(img).toHaveAttribute('src', new RegExp('/scarlet-violet/' + (variant === 'shiny' ? 'shiny/' : '') + id + '\\.webp$'));
        await expect.poll(() => img.evaluate(el => el.complete && el.naturalWidth > 0)).toBe(true);
      }
    }
    await expect(data).toContainText(english ? 'remain for the Midday form' : 'continuam sendo da forma diurna');
    await expect(data).toContainText(english ? 'Rockruff evolution' : 'Evolução de Rockruff');
    expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    expect(await saveSnapshot()).toEqual(before);
    expect(JSON.parse(before['pokeatlas-caught'])).toEqual([25,745]);
    expect(JSON.parse(before['pokeatlas-favorites'])).toEqual([745]);
  });
}
