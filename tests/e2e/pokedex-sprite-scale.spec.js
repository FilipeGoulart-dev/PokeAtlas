import { test, expect } from '@playwright/test';
import { mockSprites } from './sprites.js';

for (const lang of ['pt-BR','en']) {
  test(`Pokédex relative starter artwork in grid/list/detail/evolution (${lang})`, async ({ page }) => {
    const english = lang === 'en';
    await page.setViewportSize(english ? { width: 390, height: 844 } : { width: 1440, height: 1000 });
    await mockSprites(page);
    await page.addInitScript(({lang,still}) => {
      localStorage.setItem('pokeatlas-onboarded','true');
      localStorage.setItem('pokeatlas-lang',lang);
      localStorage.setItem('pokeatlas-still',JSON.stringify(still));
      localStorage.setItem('pokeatlas-caught','[4,7]');
    },{lang,still:english});
    await page.goto('/#pokedex');
    const button = name => page.getByRole('button',{name:english ? new RegExp('View details (?:for|of) '+name+'$') : 'Ver detalhes de '+name});
    const scale = loc => loc.evaluate(el=>Number(getComputedStyle(el).scale));
    const starters=['Bulbasaur','Ivysaur','Venusaur','Charmander','Charmeleon','Charizard','Squirtle','Wartortle','Blastoise'];
    const factors=[.56,.80,1.05,english?.58:.53,english?.77:.66,1.08,.66,.83,1];
    for(const [i,name] of starters.entries()){
      const sprite=button(name).locator('img');
      await expect(sprite).toHaveAttribute('src',new RegExp((english?'/v1/pokemon/':'/v1/anim/pokemon/')+'.*/'+(i+1)+'\\.webp$'));
      expect(await scale(sprite)).toBeCloseTo(factors[i],2);
    }
    await page.locator('[aria-label="Visualizar em lista"],[aria-label="List view"],[aria-label="View as list"]').click();
    await expect(page.locator('.pokemon-grid')).toHaveClass(/is-list/);
    expect(await scale(button('Charmander').locator('img'))).toBeCloseTo(factors[3],2);
    expect(await scale(button('Charizard').locator('img'))).toBeCloseTo(1.08,2);
    await button('Charmeleon').click();
    const dialog = page.getByRole('dialog');
    const detail = dialog.locator('.detail-pokemon');
    await expect(detail).toBeVisible();
    expect(await scale(detail)).toBeCloseTo(factors[4],2);
    await dialog.locator('.variant-controls select').first().selectOption('shiny');
    await expect(detail).toHaveAttribute('src',/scarlet-violet\/shiny\/5.webp$/);
    expect(await scale(detail)).toBeCloseTo(factors[4],2);
    await dialog.getByRole('tab',{name:english?'Evolutions':'Evoluções'}).click();
    const evolution = dialog.locator('.evolution-line img');
    await expect(evolution).toHaveCount(3);
    for (const [i,factor] of [.58,.77,1.08].entries()) {
      expect(await scale(evolution.nth(i))).toBeCloseTo(factor,2);
    }
    expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('pokeatlas-caught')))).toEqual([4,7]);
  });
}

test('relative scale follows actual fallback source and leaves other tools unchanged', async ({page})=>{
  await page.addInitScript(()=>{localStorage.setItem('pokeatlas-onboarded','true');localStorage.setItem('pokeatlas-still','false')});
  const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=','base64');
  await page.route('https://assets.pokestats.gg/**',route=>{
    const u=route.request().url();
    if(u.endsWith('/4.webp')&&u.includes('/anim/'))return route.abort();
    if(u.endsWith('/5.webp')&&u.includes('/scarlet-violet/'))return route.abort();
    return route.fulfill({status:200,contentType:'image/png',body:png});
  });
  await page.goto('/#pokedex');
  const card=name=>page.getByRole('button',{name:'Ver detalhes de '+name}).locator('img');
  await expect(card('Charmander')).toHaveAttribute('src',/v1\/pokemon\/versions\/generation-ix\/scarlet-violet\/4.webp$/);
  expect(Number(await card('Charmander').evaluate(el=>getComputedStyle(el).scale))).toBeCloseTo(.58,2);
  await expect(card('Charmeleon')).toHaveAttribute('src',/legends-za\/5.webp$/);
  expect(await card('Charmeleon').evaluate(el=>getComputedStyle(el).scale)).toBe('none');
  await page.goto('/#breeding');
  await page.getByRole('combobox',{name:'Pokémon A',exact:true}).selectOption('4');
  const parent=page.locator('.daycare-parent img').first();
  await expect(parent).toHaveAttribute('src',/\/4.webp$/);
  expect(await parent.evaluate(el=>getComputedStyle(el).scale)).toBe('none');
});
