import { expect, test } from '@playwright/test';
import { mockSprites } from './sprites.js';

test.beforeEach(async ({ page }) => {
  await mockSprites(page);
  await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

test('PUE 1.0 shows Blue, the new League and the epilogue through the credits', async ({
  page,
}) => {
  await page.goto('/#leaders');
  const blue = page
    .locator('.trainer-card')
    .filter({ has: page.getByRole('heading', { name: 'Blue', exact: true }) });
  await expect(blue).toContainText('Gligar');
  const portrait = blue.getByRole('img', { name: 'Retrato de confronto de Blue' });
  await portrait.scrollIntoViewIfNeeded();
  await expect.poll(() => portrait.evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Liga Pokémon' }).click();
  await expect(page.getByRole('heading', { name: /Provas e disputa do título/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Lance', exact: true }).first()).toBeVisible();
  await page.goto('/#guide');
  await page.getByRole('button', { name: /As fichas de custódia e os créditos/ }).click();
  await expect(page.locator('.chapter-content')).toContainText('Centro Pokémon de New Bark Town');
  await expect(page.locator('.chapter-content')).toContainText('acompanhe os créditos');
  await page.getByText('Exploração e pedidos · 32 pedidos').click();
  await expect(page.getByText(/New Bark Town abrem com 4 insígnias/)).toBeVisible();
});

test('PUE 1.0.1c shows scripted locations on the map, Pokédex and Guide', async ({ page }) => {
  await page.goto('/#map');
  const search = page.getByRole('textbox', { name: 'Buscar no mapa' });
  await search.fill('Riolu');
  await page.getByRole('button', { name: 'Abrir Rota 3', exact: true }).press('Enter');
  await expect(page.locator('.destination-panel')).toContainText('Grota do Rochedo');
  await page.getByRole('region', { name: 'Pokémon em Rota 3' })
    .getByRole('button', { name: 'Ver captura de Riolu' }).click();
  await expect(page.getByRole('dialog')).toContainText('Aceite levá-lo', { ignoreCase: true });
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.goto('/#guide');
  await page.getByRole('button', { name: /O Fantasma da Pousada/ }).click();
  await expect(page.locator('.chapter-content')).toContainText('Roda dos Cogumelos');
  await expect(page.getByRole('img', { name: 'Otto', exact: true })).toBeVisible();
  await page.getByRole('button', { name: /A Grota do Rochedo/ }).click();
  await expect(page.getByRole('img', { name: 'Tuca', exact: true })).toBeVisible();
  await page.goto('/#leaders');
  await page.getByRole('button', { name: /Adversários/ }).click();
  await page.getByPlaceholder('Buscar treinador, local, Pokémon ou golpe').fill('Vado');
  await expect(page.getByRole('heading', { name: 'Vado, Tuca e Biel' })).toBeVisible();
  await expect(page.getByRole('img', { name: 'Tuca', exact: true })).toBeVisible();
});

test('PUE 1.0 scales Route 26 adversaries with the player team', async ({ page }) => {
  await page.goto('/#leaders');
  await page.getByRole('button', { name: /Adversários/ }).click();
  await page.getByRole('combobox', { name: 'Filtrar facção' }).selectOption('regional_trainer');
  const davi = page.locator('.trainer-card').filter({
    has: page.getByRole('heading', { name: 'Davi', exact: true }),
  });
  await expect(davi).toContainText('Furret');
  await davi.getByRole('spinbutton').fill('10');
  await expect(davi).toContainText('Sentret');
  await expect(davi).toContainText('Hoothoot');
  await davi.getByRole('spinbutton').fill('100');
  await expect(davi).toContainText('Nv. 38–40');
  await davi.getByRole('combobox', { name: 'Progresso da campanha' }).selectOption('hall');
  await expect(davi).toContainText('Nv. 58–60');
});

test('PUE 1.0 maps New Bark encounters and shows the new release in the simulator', async ({
  page,
}) => {
  await page.goto('/#map');
  await page.getByRole('button', { name: 'Abrir NEW BARK TOWN', exact: true }).click();
  await expect(page.locator('.destination-panel')).toContainText('New Bark Town');
  await page.goto('/#tools');
  await expect(page.getByText('Dano do PUE 1.0.0')).toBeVisible();
  await page.getByRole('tab', { name: /Comparar/ }).click();
  await expect(page.locator('.pue-move-resources').first()).toContainText('PP por uso');
});

test('PUE 1.0 keeps the right portraits for each gym roster and the lighthouse scene', async ({ page }) => {
  await page.goto('/#leaders');
  await page.getByRole('button', { name: 'Equipe padrão' }).click();
  const giovanni = page.getByRole('img', { name: 'Retrato de confronto de Giovanni' });
  await giovanni.scrollIntoViewIfNeeded();
  await expect(giovanni).toHaveAttribute('src', /rocket_boss\.png$/);
  await expect.poll(() => giovanni.evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'PUE História', exact: true }).click();
  await expect(page.getByRole('img', { name: 'Retrato de confronto de Blue' })).toBeVisible();

  await page.goto('/#guide');
  await page.getByRole('button', { name: /O cais e o farol de Vermilion/ }).click();
  await expect(page.getByRole('img', { name: 'Retrato de confronto de Lia' })).toBeVisible();
  const surge = page.getByRole('img', { name: 'Retrato de Lt. Surge' });
  await surge.scrollIntoViewIfNeeded();
  await expect.poll(() => surge.evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);
});

test('PUE 1.0 uses the Misty sprite when her combat portrait fails to load', async ({ page }) => {
  await page.route('**/pue_v1_misty_10_luta.png', (route) => route.abort());
  await page.goto('/#leaders');
  const misty = page.locator('.trainer-card').filter({ has: page.getByRole('heading', { name: 'Misty', exact: true }) });
  await misty.scrollIntoViewIfNeeded();
  await expect(misty.getByRole('img', { name: 'Misty', exact: true })).toHaveAttribute('style', /misty_10\.png/);
  await page.goto('/#guide');
  await page.getByRole('button', { name: /O Gyarados do cabo/ }).click();
  await expect(page.getByRole('img', { name: 'Misty', exact: true })).toHaveAttribute('style', /misty_10\.png/);
});

test('PUE 1.0 shows the League combat portraits and keeps the sprites for the other entrants', async ({ page }) => {
  await page.goto('/#leaders');
  await page.getByRole('button', { name: 'Liga Pokémon' }).click();
  for (const [name, file] of Object.entries({
    Iara: 'ace_4.png',
    Dora: 'ace_6.png',
    Rael: 'biker_2.png',
    Marcos: 'sailor_2.png',
    Vítor: 'ace_1.png',
    Paula: 'ace_2.png',
  })) {
    const image = page.getByRole('img', { name: `Retrato de confronto de ${name}`, exact: true });
    await image.scrollIntoViewIfNeeded();
    await expect(image).toHaveAttribute('src', `/trainers/pue/versus/${file}`);
    await expect.poll(() => image.evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);
  }
  await expect(page.getByRole('img', { name: 'Elisa', exact: true }))
    .toHaveAttribute('style', /NPC_055_Scientist_F\.png/);
});

test('PUE 1.0 shows Kai’s final portrait in Rival and restores the Rocket and Galactic sprites when needed', async ({ page }) => {
  await page.route('**/pue_v1_proton_10_luta.png', (route) => route.abort());
  await page.goto('/#leaders');
  await page.getByRole('button', { name: 'Rival', exact: true }).click();
  const final = page.locator('.trainer-card').filter({ hasText: 'Final da Liga Pokémon · Planalto Índigo' });
  const portrait = final.getByRole('img', { name: 'Retrato de confronto de Kai', exact: true });
  await portrait.scrollIntoViewIfNeeded();
  await expect(portrait).toHaveAttribute('src', /pue_v1_kai_liga_luta\.png$/);
  await expect(final.getByRole('combobox', { name: 'Inicial do rival' })).toBeVisible();
  await page.getByRole('button', { name: 'Roteiro original' }).click();
  await expect(final).toHaveCount(0);

  await page.getByRole('button', { name: /Adversários/ }).click();
  const search = page.getByPlaceholder('Buscar treinador, local, Pokémon ou golpe');
  await search.fill('rocket_proton');
  const proton = page.getByRole('heading', { name: 'Proton', exact: true });
  await proton.scrollIntoViewIfNeeded();
  await expect(page.getByRole('img', { name: 'Proton', exact: true }))
    .toHaveAttribute('style', /proton_10\.png/);
  await search.clear();
  await page.getByRole('combobox', { name: 'Filtrar facção' }).selectOption('galactic_grunt');
  await expect(page.getByRole('img', { name: 'Recruta Galáctica', exact: true }))
    .toHaveAttribute('style', /NPC_192_Galactic_Grunt_F\.png/);
  await expect(page.getByRole('img', { name: 'Saturn', exact: true }))
    .toHaveAttribute('style', /NPC_195_Galactic_Commander_Saturn\.png/);
});

test('PUE 1.0 illustrates the League rounds and exams in the journey guide', async ({ page }) => {
  await page.goto('/#guide');
  await page.getByRole('button', { name: /Da fase de grupos à final com Kai/ }).click();
  await expect(page.getByRole('img', { name: 'Retrato de confronto de Kai' }))
    .toHaveAttribute('src', /pue_v1_kai_liga_luta\.png$/);
  const groups = page.locator('.step-list > li').nth(0);
  for (const name of ['Iara', 'Rael', 'Marcos', 'Vítor', 'Paula']) {
    await expect(groups.getByRole('img', { name: `Retrato de confronto de ${name}` })).toBeVisible();
  }
  const bracket = page.locator('.step-list > li').nth(1);
  const dora = bracket.getByRole('img', { name: 'Retrato de confronto de Dora' });
  await dora.scrollIntoViewIfNeeded();
  await expect.poll(() => dora.evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);
  await expect(bracket.getByRole('img', { name: 'Celso', exact: true }))
    .toHaveAttribute('style', /NPC_109\.png/);

  await page.getByRole('button', { name: /As quatro assinaturas e Lance/ }).click();
  for (const name of ['Lorelei', 'Bruno', 'Agatha', 'Will', 'Lance']) {
    await expect(page.getByRole('img', { name: `Retrato de confronto de ${name}` })).toBeVisible();
  }
});

test('PUE 1.0 uses the Rocket and Kai art for their own guide encounters', async ({ page }) => {
  await page.route('**/pue_v1_giovanni_10_luta.png', (route) => route.abort());
  await page.goto('/#guide');
  const chapter = page.locator('.chapter-content');
  await expect(chapter.getByRole('img', { name: 'Retrato de confronto de Kai' }))
    .toHaveAttribute('src', /pue_v1_kai_luta\.png$/);

  await page.getByRole('button', { name: /Escavação em Mt. Moon/ }).click();
  await expect(chapter.getByRole('img', { name: 'Retrato de confronto de Proton' }))
    .toHaveAttribute('src', /pue_v1_proton_10_luta\.png$/);
  await expect(chapter.getByRole('img', { name: 'Retrato de confronto de Recruta da Equipe Rocket' })).toBeVisible();

  await page.getByRole('button', { name: /O Gyarados do cabo/ }).click();
  await expect(chapter.getByRole('img', { name: 'Retrato de confronto de Kai' })).toBeVisible();
  await expect(chapter.getByRole('img', { name: 'Retrato de confronto de Proton' }))
    .toHaveAttribute('src', /\/proton\.png$/);

  await page.getByRole('button', { name: /O leilão e Giovanni/ }).click();
  await expect(chapter.getByRole('img', { name: 'Giovanni', exact: true }))
    .toHaveAttribute('style', /giovanni_10\.png/);
  await expect(chapter.getByRole('img', { name: 'Ariana', exact: true }))
    .toHaveAttribute('style', /ariana_10\.png/);
});
