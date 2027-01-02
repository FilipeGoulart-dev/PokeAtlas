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
  await page.getByRole('tab', { name: 'Liga Pokémon' }).click();
  await expect(page.getByRole('heading', { name: /Provas e disputa do título/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Lance', exact: true }).first()).toBeVisible();
  await page.goto('/#guide');
  await page.getByRole('button', { name: /As fichas de custódia e os créditos/ }).click();
  await expect(page.locator('.chapter-content')).toContainText('Centro Pokémon de New Bark Town');
  await expect(page.locator('.chapter-content')).toContainText('acompanhe os créditos');
  await page.getByRole('tab', { name: 'Exploração' }).click();
  await expect(page.getByRole('heading', { name: 'Pedidos por local · 38' })).toBeVisible();
  await expect(page.getByText(/New Bark Town abrem com 4 insígnias/)).toBeVisible();
  await expect(page.getByText(/Starmie é uma montaria aquática de 7 m/)).toBeVisible();
  await page.getByRole('searchbox', { name: /Buscar pedidos/ }).fill('artesa iris');
  await expect(page.getByText('1–2 de 2 pedidos')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'O sino do portão · Artesã Íris' })).toBeVisible();
});

test('PUE 1.0.3 shows scripted locations on the map, Pokédex and Guide', async ({ page }) => {
  await page.goto('/#map');
  const search = page.getByRole('textbox', { name: 'Buscar no mapa' });
  await search.fill('Riolu');
  await page.getByRole('button', { name: 'Abrir Rota 3', exact: true }).press('Enter');
  await expect(page.locator('.destination-panel')).toContainText('Grota do Rochedo');
  await page.getByRole('button', { name: 'Encontros e pontos' }).click();
  await page
    .getByRole('complementary', { name: 'Detalhes do destino' })
    .getByRole('button', { name: 'Ver captura de Riolu', exact: true })
    .click();
  await expect(page.getByRole('dialog')).toContainText('Aceite levá-lo', { ignoreCase: true });
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.goto('/#guide');
  await page.getByRole('button', { name: /O Fantasma da Pousada/ }).click();
  await expect(page.locator('.chapter-content')).toContainText('Roda dos Cogumelos');
  await expect(
    page.getByRole('img', { name: 'Retrato próprio do PokéAtlas de Otto' }),
  ).toBeVisible();
  await page.getByRole('button', { name: /A Grota do Rochedo/ }).click();
  await expect(page.locator('.step-list')).toContainText('Tuca e Biel');
  await page.goto('/#leaders');
  await page.getByRole('tab', { name: /Adversários/ }).click();
  await page.getByPlaceholder('Buscar treinador, local, Pokémon ou golpe').fill('Vado');
  await expect(page.getByRole('heading', { name: 'Vado, Tuca e Biel' })).toBeVisible();
  const participants = page.getByRole('list', { name: 'Participantes do confronto' });
  await expect(
    participants.getByRole('img', { name: 'Retrato próprio do PokéAtlas de Tuca' }),
  ).toBeVisible();
});

test('PUE 1.0 scales Route 26 adversaries with the player team', async ({ page }) => {
  await page.goto('/#leaders');
  await page.getByRole('tab', { name: /Adversários/ }).click();
  await page.getByRole('combobox', { name: 'Filtrar facção' }).selectOption('regional_trainer');
  const davi = page
    .locator('.trainer-card')
    .filter({ has: page.getByRole('heading', { name: 'Davi', exact: true }) })
    .filter({ hasText: 'Rota 26' })
    .first();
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
  await expect(page.getByText('Dano do PUE 1.0.14')).toBeVisible();
  await page.getByRole('tab', { name: /Comparar/ }).click();
  await expect(page.locator('.pue-move-resources').first()).toContainText('PP estimado por uso');
});

test('PUE 1.0 keeps the right portraits for each gym roster and the lighthouse scene', async ({
  page,
}) => {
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

test('PUE 1.0 leaves Misty’s card usable when her portrait fails to load', async ({ page }) => {
  await page.route('**/pue_v1_misty_10_luta.png', (route) => route.abort());
  await page.goto('/#leaders');
  const misty = page
    .locator('.trainer-card')
    .filter({ has: page.getByRole('heading', { name: 'Misty', exact: true }) });
  await misty.scrollIntoViewIfNeeded();
  await expect(misty.locator('.trainer-portrait')).toHaveCount(0);
  await expect(misty).toContainText('Misty');
  await page.goto('/#guide');
  await page.getByRole('button', { name: /O Gyarados do cabo/ }).click();
  await expect(page.locator('.chapter-trainer')).toHaveCount(0);
  await expect(page.locator('.step-list')).toContainText('Misty');
});

test('PUE 1.0 shows the League portraits and labels own PokéAtlas art', async ({ page }) => {
  await page.goto('/#leaders');
  await page.getByRole('tab', { name: 'Liga Pokémon' }).click();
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
  const elisa = page
    .locator('.trainer-card')
    .filter({ has: page.getByRole('heading', { name: 'Elisa', exact: true }) });
  await expect(elisa).toBeVisible();
  const elisaPortrait = elisa.getByRole('img', { name: 'Retrato próprio do PokéAtlas de Elisa' });
  await expect(elisaPortrait).toHaveAttribute('src', /^data:image\/webp;base64,/);
  await expect.poll(() => elisaPortrait.evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);
  await expect(elisa.getByText('Arte própria do PokéAtlas', { exact: true })).toBeVisible();
});

test('PUE 1.0 shows Kai’s final portrait and own PokéAtlas portraits for the Galactic opponents', async ({
  page,
}) => {
  await page.route('**/pue_v1_proton_10_luta.png', (route) => route.abort());
  await page.goto('/#leaders');
  await page.getByRole('tab', { name: 'Rival', exact: true }).click();
  const final = page
    .locator('.trainer-card')
    .filter({ hasText: 'Final da Liga Pokémon · Planalto Índigo' });
  const portrait = final.getByRole('img', { name: 'Retrato de confronto de Kai', exact: true });
  await portrait.scrollIntoViewIfNeeded();
  await expect(portrait).toHaveAttribute('src', /pue_v1_kai_liga_luta\.png$/);
  await expect(final.getByRole('combobox', { name: 'Inicial do rival' })).toBeVisible();
  await page.getByRole('button', { name: 'Roteiro original' }).click();
  await expect(final).toHaveCount(0);

  await page.getByRole('tab', { name: /Adversários/ }).click();
  const search = page.getByPlaceholder('Buscar treinador, local, Pokémon ou golpe');
  await search.fill('rocket_proton');
  const proton = page.getByRole('heading', { name: 'Proton', exact: true });
  await proton.scrollIntoViewIfNeeded();
  await expect(
    page.locator('.trainer-card').filter({ has: proton }).locator('.trainer-portrait'),
  ).toHaveCount(0);
  await search.clear();
  await page.getByRole('combobox', { name: 'Filtrar facção' }).selectOption('galactic_grunt');
  await expect(page.getByRole('heading', { name: 'Recruta Galáctica', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Saturn', exact: true })).toBeVisible();
  for (const name of ['Recruta Galáctica', 'Recruta Galáctico', 'Saturn']) {
    await expect(
      page.getByRole('img', { name: 'Retrato próprio do PokéAtlas de ' + name, exact: true }),
    ).toBeVisible();
  }
});

test('PUE 1.0 illustrates the League rounds and exams in the journey guide', async ({ page }) => {
  await page.goto('/#guide');
  await page.getByRole('button', { name: /Da fase de grupos à final com Kai/ }).click();
  await expect(page.getByRole('img', { name: 'Retrato de confronto de Kai' })).toHaveAttribute(
    'src',
    /pue_v1_kai_liga_luta\.png$/,
  );
  const groups = page.locator('.step-list > li').nth(0);
  for (const name of ['Iara', 'Rael', 'Marcos', 'Vítor', 'Paula']) {
    await expect(
      groups.getByRole('img', { name: `Retrato de confronto de ${name}` }),
    ).toBeVisible();
  }
  const bracket = page.locator('.step-list > li').nth(1);
  const dora = bracket.getByRole('img', { name: 'Retrato de confronto de Dora' });
  await dora.scrollIntoViewIfNeeded();
  await expect.poll(() => dora.evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);
  await expect(bracket).toContainText('Celso');
  await expect(
    bracket.getByRole('img', { name: 'Retrato próprio do PokéAtlas de Celso' }),
  ).toHaveAttribute('src', /^data:image\/webp;base64,/);

  await page.getByRole('button', { name: /As quatro assinaturas e Lance/ }).click();
  for (const name of ['Lorelei', 'Bruno', 'Agatha', 'Will', 'Lance']) {
    await expect(page.getByRole('img', { name: `Retrato de confronto de ${name}` })).toBeVisible();
  }
});

test('PUE 1.0 uses the Rocket and Kai art for their own guide encounters', async ({ page }) => {
  await page.route('**/pue_v1_giovanni_10_luta.png', (route) => route.abort());
  await page.goto('/#guide');
  const chapter = page.locator('.chapter-content');
  await expect(chapter.getByRole('img', { name: 'Retrato de confronto de Kai' })).toHaveAttribute(
    'src',
    /pue_v1_kai_luta\.png$/,
  );

  await page.getByRole('button', { name: /Escavação em Mt. Moon/ }).click();
  await expect(
    chapter.getByRole('img', { name: 'Retrato de confronto de Proton' }),
  ).toHaveAttribute('src', /pue_v1_proton_10_luta\.png$/);
  await expect(
    chapter.getByRole('img', { name: 'Retrato de confronto de Recruta da Equipe Rocket' }),
  ).toBeVisible();

  await page.getByRole('button', { name: /O Gyarados do cabo/ }).click();
  await expect(chapter.getByRole('img', { name: 'Retrato de confronto de Kai' })).toBeVisible();
  await expect(
    chapter.getByRole('img', { name: 'Retrato de confronto de Proton' }),
  ).toHaveAttribute('src', /\/proton\.png$/);

  await page.getByRole('button', { name: /O leilão e Giovanni/ }).click();
  await expect(chapter.locator('.chapter-trainer')).toHaveCount(0);
  await expect(
    chapter.getByRole('img', { name: 'Retrato de Ariana', exact: true }),
  ).toHaveAttribute('src', /ariana\.png$/);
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

test('PUE 1.0.11 mostra os pesos e marcos do Safári e os adversários do ginásio de Blue', async ({
  page,
}) => {
  await page.goto('/#map');
  await page.getByRole('button', { name: 'Abrir Zona Safari', exact: true }).click();
  const safari = page.getByRole('complementary', { name: 'Detalhes do destino' });
  await safari.getByText('Coordenadas no jogo', { exact: true }).click();
  await expect(safari.getByText(/Saída do túnel no Vale.*X 390,5.*Z -73,5/)).toBeVisible();
  await safari.getByLabel('Área de encontro no destino').selectOption({
    label: 'Zona Safari · Vale da Grande Travessia (manada) (todos os modos de encontro)',
  });
  await expect(
    safari.getByRole('button', { name: /Ver captura de Tauros em.*manada/ }),
  ).toContainText('10%');

  await page.goto('/#leaders');
  await page.getByRole('tab', { name: /^Adversários/ }).click();
  await page.getByPlaceholder('Buscar treinador, local, Pokémon ou golpe').fill('arena de Blue');
  const cora = page
    .locator('.trainer-card')
    .filter({ has: page.getByRole('heading', { name: 'Cora', exact: true }) });
  const bento = page
    .locator('.trainer-card')
    .filter({ has: page.getByRole('heading', { name: 'Bento', exact: true }) });
  await expect(cora).toContainText('Sandslash');
  await expect(cora).toContainText('Marowak');
  await expect(bento).toContainText('Dugtrio');
  await expect(bento).toContainText('Golem');
  await expect(
    page.getByText(/Equipes conferidas com Project Ultimate Evolved 1.4.0c/),
  ).toBeVisible();
});

test('PUE 1.0.2 organizes the journey and combat references into accessible tabs', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#guide');
  const campaign = page.getByRole('tab', { name: 'Campanha' });
  await expect(campaign).toHaveAttribute('aria-selected', 'true');
  const tabImages = page.getByRole('tablist', { name: 'Guia da Jornada' }).locator('img');
  await expect
    .poll(() =>
      tabImages.evaluateAll((images) => images.filter((image) => image.naturalWidth > 0).length),
    )
    .toBe(4);
  await expect(
    page.getByRole('heading', { name: 'Discord, nuvem e cópia de segurança' }),
  ).toBeVisible();
  await campaign.focus();
  await campaign.press('ArrowRight');
  const exploration = page.getByRole('tabpanel', { name: 'Exploração' });
  await expect(exploration).toBeVisible();
  await expect(exploration.locator('details')).toHaveCount(0);
  await expect(exploration.getByRole('button', { name: 'Próxima' })).toBeEnabled();
  await exploration.getByRole('button', { name: 'Próxima' }).click();
  await expect(exploration.getByText('7–12 de 38 pedidos')).toBeVisible();
  await exploration.getByRole('button', { name: 'Piquenique', exact: true }).click();
  await expect(exploration.locator('#journey-piquenique')).toBeFocused();
  await expect(page).toHaveURL(/#guide$/);
  await expect(exploration.getByRole('table', { name: 'Achados da Pedreira Velha' })).toBeVisible();
  await exploration.getByRole('button', { name: 'Ver receitas' }).click();
  await expect(exploration.getByRole('table', { name: 'Receitas do piquenique' })).toBeVisible();
  await expect
    .poll(() =>
      exploration
        .locator('#journey-piquenique .journey-section-art img')
        .evaluate((image) => image.naturalWidth),
    )
    .toBeGreaterThan(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  await page.getByRole('tab', { name: 'Progressão' }).click();
  await expect(
    page.getByRole('heading', { name: 'Nível de Treinador, obediência e talentos' }),
  ).toBeVisible();
  await expect(page.getByRole('tabpanel', { name: 'Progressão' })).toContainText('Desafiante');
  await page.getByRole('tab', { name: 'Segredos' }).click();
  await expect(page.getByText(/Depois do confronto na Silph/)).toBeHidden();
  await page
    .getByRole('button', { name: 'Revelar detalhes de Articuno, Zapdos e Moltres' })
    .click();
  await expect(page.getByRole('button', { name: 'Ver Articuno' })).toBeVisible();
  await page
    .getByRole('button', { name: 'Ocultar detalhes de Articuno, Zapdos e Moltres' })
    .click();
  await expect(page.getByRole('button', { name: 'Ver Articuno' })).toBeHidden();

  await campaign.click();
  await page.getByRole('link', { name: 'Ver Mecânicas do PUE' }).click();
  await expect(page).toHaveURL(/#tools\/mechanics$/);
  await expect(page.getByRole('tab', { name: 'Mecânicas do PUE' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(page.getByRole('heading', { name: 'Smokescreen e luta no co-op' })).toBeVisible();
  await expect(page.getByRole('tabpanel', { name: 'Mecânicas do PUE' })).toContainText('20 m');
});

test('the three PUE 1.0.2 planning tools use guide data and preserve talent points', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#guide');
  await page.getByRole('tab', { name: 'Progressão' }).click();
  await expect(page.getByRole('heading', { name: 'Planejador de talentos' })).toBeVisible();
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
  await expect(
    page.getByRole('button', { name: 'Remover nível de Cozinha de Campo' }),
  ).toBeDisabled();
  await expect(page.getByText('6 pontos gastos', { exact: true })).toBeVisible();
  await page.getByLabel('Já usei a redistribuição gratuita no jogo').check();
  await expect(page.getByText('₽6.000', { exact: true })).toBeVisible();

  await page.getByRole('tab', { name: 'Exploração' }).click();
  await expect(
    page.getByRole('heading', { name: 'Calculadora do Concurso de Captura' }),
  ).toBeVisible();
  await page.getByLabel('Espécie no concurso').selectOption('caterpie');
  await page.getByLabel('Nível do Pokémon', { exact: true }).fill('7');
  await page.getByLabel('Pokémon Shiny', { exact: true }).check();
  await expect(page.getByText('106 pontos', { exact: true })).toBeVisible();
  await expect(page.getByText(/Recompensa única.*Quick Claw/)).toBeVisible();

  await expect(page.getByRole('heading', { name: 'Planejador de mineração' })).toBeVisible();
  await page.getByLabel('Item desejado').selectOption('Hard Stone');
  await page.getByLabel('Veios de caverna', { exact: true }).fill('0');
  await expect(page.locator('.guide-tool-result').filter({ hasText: 'Hard Stone' })).toContainText(
    '87,97%',
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  await page.reload();
  await page.getByRole('tab', { name: 'Progressão' }).click();
  await expect(page.getByRole('heading', { name: 'Planejador de talentos' })).toBeVisible();
  await expect(page.getByText('6 pontos gastos', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Nível de Treinador', { exact: true })).toHaveValue('10');
});

test('uses Oak’s portrait and labels the illustrations of Daisy, Bill and Fuji', async ({
  page,
}) => {
  await page.goto('/#guide');
  const chapter = page.locator('.chapter-content');
  await page.getByRole('button', { name: /A luz sobre Pallet/ }).click();
  const stepOak = chapter
    .locator('.step-list')
    .getByRole('img', { name: 'Retrato de Professor Oak', exact: true });
  await expect(stepOak).toHaveAttribute('src', '/trainers/pue/versus/oak.png');

  await page.getByRole('button', { name: /A encomenda e a Pokédex/ }).click();
  const cover = chapter.locator('.chapter-art');
  const oak = cover.getByRole('img', { name: 'Retrato de Professor Oak', exact: true });
  await expect(oak).toBeVisible();
  await expect(oak).toHaveAttribute('src', '/trainers/pue/versus/oak.png');
  await expect.poll(() => oak.evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);
  await expect(cover.getByRole('img', { name: 'Pikachu', exact: true })).toBeVisible();
  await expect(chapter.locator('.step-list')).toContainText('Daisy');
  await expect(
    chapter.getByRole('img', { name: 'Retrato próprio do PokéAtlas de Daisy' }),
  ).toBeVisible();
  for (const [title, name] of [
    ['O Gyarados do cabo', 'Bill'],
    ['A Torre Pokémon e o catálogo', 'Sr. Fuji'],
  ]) {
    await page.getByRole('button', { name: new RegExp(title) }).click();
    const illustration = chapter.getByRole('img', {
      name: 'Retrato próprio do PokéAtlas de ' + name,
    });
    await expect(illustration).toBeVisible();
    await expect.poll(() => illustration.evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);
    await expect(chapter.getByText('Arte própria do PokéAtlas', { exact: true })).toBeVisible();
  }
});

test('Kai and Lia story portraits can be previewed and saved as avatars', async ({ page }) => {
  await page.goto('/#guide');
  const profile = page.getByRole('button', { name: 'Meu treinador: Treinador', exact: true });
  await profile.click();
  await page.getByRole('button', { name: 'Personalizar treinador', exact: true }).click();
  const dialog = page.locator('.trainer-customize');
  for (const [name, file] of [
    ['Kai · História', 'pue_v1_kai.png'],
    ['Lia · História', 'pue_v1_lia.png'],
  ]) {
    await dialog.getByRole('radio', { name: name + ' PUE', exact: true }).check();
    const preview = dialog.getByRole('img', { name: 'Avatar: ' + name, exact: true });
    await expect(preview).toHaveAttribute('src', '/trainers/pue/versus/' + file);
    await expect.poll(() => preview.evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);
  }
  await dialog.getByRole('button', { name: 'Salvar perfil', exact: true }).click();
  await page.reload();
  await expect(
    profile.getByRole('img', { name: 'Avatar: Lia · História', exact: true }),
  ).toHaveAttribute('src', '/trainers/pue/versus/pue_v1_lia.png');
});
