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
  await page.getByRole('tab', { name: 'Exploração' }).click();
  await page.getByText('Exploração e pedidos · 38 pedidos').click();
  await expect(page.getByText(/New Bark Town abrem com 4 insígnias/)).toBeVisible();
  await expect(page.getByText(/Starmie é uma montaria aquática de 7 m/)).toBeVisible();
  await page.locator('.guide-exploration').getByText('LAVENDER', { exact: true }).click();
  await expect(page.getByRole('heading', { name: 'O sino do portão · Artesã Íris' })).toBeVisible();
});

test('PUE 1.0.3 shows scripted locations on the map, Pokédex and Guide', async ({ page }) => {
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

test('PUE 1.0.2 links Skill Swap to TM48', async ({ page }) => {
  await page.goto('/#moves');
  await page.getByLabel('Buscar golpes').fill('TM48');
  const move = page.locator('.move-card');
  await expect(move).toHaveCount(1);
  await expect(move.getByRole('heading', { name: 'Skill Swap' })).toBeVisible();
  await expect(move).toContainText('trocam de habilidade');

  await page.goto('/#items');
  await page.getByLabel('Buscar itens').fill('TM48');
  await expect(page.locator('.item-taught-move strong')).toHaveText('Skill Swap');
});

test('PUE 1.0.3 mostra os pesos e marcos do Safári e os adversários do ginásio de Blue', async ({ page }) => {
  await page.goto('/#map');
  await page.getByRole('button', { name: 'Abrir Zona Safari', exact: true }).click();
  const safari = page.getByRole('complementary', { name: 'Detalhes do destino' });
  await safari.getByText('Coordenadas no jogo', { exact: true }).click();
  await expect(safari.getByText(/Saída do túnel no Vale.*X 390,5.*Z -73,5/)).toBeVisible();
  await safari.getByLabel('Área de encontro no destino').selectOption({
    label: 'Zona Safari · Vale da Grande Travessia (manada) (todos os modos de encontro)',
  });
  await expect(safari.getByRole('button', { name: /Ver captura de Tauros em.*manada/ }))
    .toContainText('Peso 60');

  await page.goto('/#leaders');
  await page.getByRole('button', { name: /^Adversários/ }).click();
  await page.getByPlaceholder('Buscar treinador, local, Pokémon ou golpe').fill('arena de Blue');
  const cora = page.locator('.trainer-card').filter({ has: page.getByRole('heading', { name: 'Cora', exact: true }) });
  const bento = page.locator('.trainer-card').filter({ has: page.getByRole('heading', { name: 'Bento', exact: true }) });
  await expect(cora).toContainText('Sandslash');
  await expect(cora).toContainText('Marowak');
  await expect(bento).toContainText('Dugtrio');
  await expect(bento).toContainText('Golem');
  await expect(page.getByText('Equipes e retratos extraídos de Project Ultimate Evolved 1.0.3.')).toBeVisible();
});

test('PUE 1.0.2 organizes the journey and combat references into accessible tabs', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#guide');
  const campaign = page.getByRole('tab', { name: 'Campanha' });
  await expect(campaign).toHaveAttribute('aria-selected', 'true');
  await page.getByText('Novidades da 1.0.2').click();
  await expect(page.getByRole('heading', { name: 'Discord, nuvem e cópia de segurança' })).toBeVisible();
  await campaign.focus();
  await campaign.press('ArrowRight');
  const exploration = page.getByRole('tabpanel', { name: 'Exploração' });
  await expect(exploration).toBeVisible();
  await exploration.getByText('Mineração e atividades de coleta').click();
  await expect(exploration.getByRole('table', { name: 'Achados da Pedreira Velha' })).toBeVisible();
  await exploration.getByText('Piquenique e receitas').click();
  await expect(exploration.getByRole('table', { name: 'Receitas do piquenique' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  await page.getByRole('tab', { name: 'Progressão' }).click();
  await page.getByText('Nível de Treinador, obediência e talentos').click();
  await expect(page.getByRole('tabpanel', { name: 'Progressão' })).toContainText('Desafiante');
  await page.getByRole('tab', { name: 'Segredos' }).click();
  await expect(page.getByText(/Depois do confronto na Silph/)).toBeHidden();
  await page.getByText('Articuno, Zapdos e Moltres', { exact: true }).click();
  await expect(page.getByRole('button', { name: 'Ver Articuno' })).toBeVisible();

  await campaign.click();
  await page.getByText('Novidades da 1.0.2').click();
  await page.getByRole('link', { name: 'Ver Mecânicas do PUE' }).click();
  await expect(page).toHaveURL(/#tools\/mechanics$/);
  await expect(page.getByRole('tab', { name: 'Mecânicas do PUE' })).toHaveAttribute('aria-selected', 'true');
  await page.getByText('Smokescreen e luta no co-op').click();
  await expect(page.getByRole('tabpanel', { name: 'Mecânicas do PUE' })).toContainText('20 m');
});


test('the three PUE 1.0.2 planning tools use guide data and preserve talent points', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#guide');
  await page.getByRole('tab', { name: 'Progressão' }).click();
  await page.getByText('Planejador de talentos', { exact: true }).click();
  await page.getByLabel('Nível de Treinador', { exact: true }).fill('10');
  await page.getByLabel('Árvore de talentos').selectOption('Cuidador');
  const addBanquet = page.getByRole('button', { name: 'Adicionar nível de Banquete' });
  await expect(addBanquet).toBeDisabled();
  const addCooking = page.getByRole('button', { name: 'Adicionar nível de Cozinha de Campo' });
  for (let rank = 0; rank < 3; rank++) await addCooking.click();
  const addBond = page.getByRole('button', { name: 'Adicionar nível de Laço Forte' });
  await addBond.click();
  await addBond.click();
  await addBanquet.click();
  await expect(page.getByRole('button', { name: 'Remover nível de Cozinha de Campo' })).toBeDisabled();
  await expect(page.getByText('6 pontos gastos', { exact: true })).toBeVisible();
  await page.getByLabel('Já usei a redistribuição gratuita no jogo').check();
  await expect(page.getByText('₽6.000', { exact: true })).toBeVisible();

  await page.getByRole('tab', { name: 'Exploração' }).click();
  await page.getByText('Calculadora do Concurso de Captura', { exact: true }).click();
  await page.getByLabel('Espécie no concurso').selectOption('caterpie');
  await page.getByLabel('Nível do Pokémon', { exact: true }).fill('7');
  await page.getByLabel('Pokémon Shiny', { exact: true }).check();
  await expect(page.getByText('106 pontos', { exact: true })).toBeVisible();
  await expect(page.getByText(/Recompensa única.*Quick Claw/)).toBeVisible();

  await page.getByText('Planejador de mineração', { exact: true }).click();
  await page.getByLabel('Item desejado').selectOption('Hard Stone');
  await page.getByLabel('Veios de caverna', { exact: true }).fill('0');
  await expect(page.locator('.guide-tool-result').filter({ hasText: 'Hard Stone' })).toContainText('74,81%');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  await page.reload();
  await page.getByRole('tab', { name: 'Progressão' }).click();
  await page.getByText('Planejador de talentos', { exact: true }).click();
  await expect(page.getByText('6 pontos gastos', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Nível de Treinador', { exact: true })).toHaveValue('10');
});


test('shows the story sprites where the campaign introduces Oak, Daisy, Bill and Fuji', async ({
  page, request,
}) => {
  await page.goto('/#guide');
  const cases = [
    ['A luz sobre Pallet', 'Professor Oak', 'oak_10.png'],
    ['A encomenda e a Pokédex', 'Daisy', 'daisy_10.png'],
    ['O Gyarados do cabo', 'Bill', 'bill_10.png'],
    ['A Torre Pokémon e o catálogo', 'Sr. Fuji', 'fuji_10.png'],
  ];
  for (const [chapter, name, file] of cases) {
    await page.getByRole('button', { name: new RegExp(chapter) }).click();
    const sprite = page.getByRole('img', { name, exact: true });
    await expect(sprite).toBeVisible();
    await expect(sprite).toHaveCSS('background-image', new RegExp(file));
    const image = await request.get('/trainers/pue/' + file);
    expect(image.ok()).toBe(true);
    expect((await image.body()).subarray(1, 4).toString()).toBe('PNG');
  }
});

test('Kai and Lia story portraits can be previewed and saved as avatars', async ({ page }) => {
  await page.goto('/#guide');
  const profile = page.getByRole('button', { name: 'Personalizar treinador: Treinador', exact: true });
  await profile.click();
  const dialog = page.getByRole('dialog', { name: 'Personalizar treinador', exact: true });
  await dialog.getByRole('button', { name: 'Retratos do PUE', exact: true }).click();
  for (const [name, file] of [['Kai · História', 'pue_v1_kai.png'], ['Lia · História', 'pue_v1_lia.png']]) {
    await dialog.getByRole('radio', { name, exact: true }).check();
    const preview = dialog.getByRole('img', { name: 'Avatar: ' + name, exact: true });
    await expect(preview).toHaveAttribute('src', '/trainers/pue/versus/' + file);
    await expect.poll(() => preview.evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);
  }
  await dialog.getByRole('button', { name: 'Salvar perfil', exact: true }).click();
  await page.reload();
  await expect(profile.getByRole('img', { name: 'Avatar: Lia · História', exact: true })).toHaveAttribute(
    'src',
    '/trainers/pue/versus/pue_v1_lia.png',
  );
});
