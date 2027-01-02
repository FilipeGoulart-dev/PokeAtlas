import {test,expect} from '@playwright/test';
import {mockSprites} from './sprites.js';
for(const locale of ['pt-BR','en'])test('Tier List only obtainable, both views '+locale,async ({page})=>{
 const en=locale==='en';
 await mockSprites(page);
 await page.addInitScript(({locale})=>{localStorage.setItem('pokeatlas-onboarded','true');localStorage.setItem('pokeatlas-lang',locale)},{locale});
 await page.goto('/#tiers');
 const panel=page.locator('.tier-ranking');
 await expect(panel).toBeVisible();
 const search=panel.getByLabel(en?'Search Pokémon':'Buscar Pokémon');
 const status=panel.getByLabel(en?'Data status':'Estado dos dados');
 for(const view of [en?'Journey usefulness':'Utilidade na jornada',en?'Raw strength':'Força bruta']){
  await panel.getByRole('button',{name:view,exact:true}).click();
  await status.selectOption('all');
  const journey=view===(en?'Journey usefulness':'Utilidade na jornada');
  for(const name of ['Dragonite','Togekiss','Togetic','Natu','Scizor',...(journey?['Slowking','Politoed','Magmortar','Electivire','Porygon-Z','Whimsicott','Gible','Finneon','Mantyke','Bonsly']:[])]){
   await search.fill(name);const card=panel.locator('.tier-card').filter({has:page.getByRole('button',{name,exact:true})});
   await expect(card).toBeVisible();
   await card.locator('summary').click();
   await expect(card).toContainText(en?'Acquisition evidence':'Evidência de obtenção');
   if(journey)await expect(card).toContainText(en?'Estimated stage':'Estágio estimado');
   if(journey&&name==='Gible')await expect(card).toContainText(en?'daily island traveler, postgame':'viajante diário na Ilha de Maré, pós-jogo');
  }
  for(const name of ['Zacian','Lunala']){
   await search.fill(name);await expect(panel.locator('.tier-card')).toHaveCount(0);
   await status.selectOption('excluded');await expect(panel.locator('.tier-card')).toHaveCount(0);
   await status.selectOption('all');
  }
 }
 await page.goto('/#pokedex');
 await page.getByLabel(en?'Search Pokémon':'Buscar Pokémon').fill('#888');
 await expect(page.getByRole('button',{name:/Zacian/i}).first()).toBeVisible();
});
