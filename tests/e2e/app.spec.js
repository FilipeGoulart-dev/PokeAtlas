import { test, expect } from '@playwright/test';
import { mockSprites, isSpriteRequest } from './sprites.js';

test.beforeEach(async ({ page }) => {
  await mockSprites(page);
  await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
});

test('search, details, captures and favorites persist', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Pokédex nacional' })).toBeVisible();
  await expect(page.locator('.pokemon-card')).toHaveCount(12);
  await page.getByRole('textbox', { name: 'Buscar Pokémon' }).fill('025');
  await expect(page.locator('.pokemon-card')).toHaveCount(1);
  await page.getByRole('button', { name: 'Adicionar Pikachu aos favoritos' }).click();
  await page.getByRole('button', { name: 'Ver detalhes de Pikachu' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button', { name: 'Marcar como capturado' }).click();
  await page.getByRole('tab', { name: 'Onde encontrar' }).click();
  await expect(page.locator('.wiki-encounter-list')).toContainText('Floresta Viridiana');
  await expect(page.getByLabel('Jogo e fonte dos encontros')).toHaveCount(0);
  await expect(page.locator('.wiki-encounter-list')).toContainText('0,23%');
  await page.getByRole('tab', { name: 'Evoluções' }).click();
  await expect(page.locator('.evolution-line')).toContainText('Raichu');
  await page.keyboard.press('Escape');
  await page.reload();
  await expect(page.locator('.collection-label')).toContainText('1');
  await page.getByRole('button', { name: 'Abrir menu', exact: true }).click();
  await page.getByRole('button', { name: 'Meus favoritos' }).click();
  await expect(page.getByRole('button', { name: 'Ver detalhes de Pikachu' })).toBeVisible();
  expect(errors).toEqual([]);
});
test('types, ordering and no-result state', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Filtrar por tipo').selectOption('Fire');
  await expect(page.locator('.pokemon-card')).toHaveCount(12);
  await page.getByLabel('Ordenar Pokémon').selectOption('name');
  await expect(page.locator('.pokemon-card').first()).toContainText('Arcanine');
  await page.getByRole('textbox', { name: 'Buscar Pokémon' }).fill('não existe');
  await expect(page.getByText('Nenhum Pokémon por aqui.')).toBeVisible();
  await page.getByRole('button', { name: 'Limpar filtros', exact: true }).click();
  await expect(page.locator('.pokemon-card')).toHaveCount(12);
});
test('151 local animations and static sprites resolve', async ({ page, request }) => {
  for (let id = 1; id <= 151; id++) {
    expect((await request.get(`/pokemon/${id}.gif`)).status()).toBe(200);
    expect((await request.get(`/sprites/${id}.png`)).status()).toBe(200);
  }
});
test('map destinations and related guide', async ({ page, request }) => {
  expect((await request.get('/maps/pue_world_pokeatlas_3d.jpg')).status()).toBe(200);
  await page.goto('/#map-pba');
  await expect(
    page.getByRole('img', { name: 'Mapa 3D de Kanto do Pokémon Ultimate Evolved' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Abrir CERULEAN CITY' }).click();
  await expect(page.locator('.destination-panel h2')).toHaveText('Cerulean City');
  await page.getByRole('button', { name: 'Aproximar mapa' }).click();
  await page.getByRole('button', { name: 'Ver esta etapa do guia' }).click();
  await expect(page.locator('.chapter-content')).toContainText('O Gyarados do cabo');
  await page.getByRole('button', { name: 'Marcar etapa como concluída' }).click();
  await page.reload();
  await expect(page.locator('.guide-intro')).toContainText('1 de 7 etapas');
});
test('gym leaders, league, rivals and original sprites', async ({ page }) => {
  await page.goto('/#leaders');
  const categories = page.getByRole('tablist', { name: 'Categorias de confrontos' });
  const gyms = categories.getByRole('tab', { name: 'Líderes de ginásio' });
  await expect(gyms).toHaveAttribute('aria-selected', 'true');
  await expect
    .poll(() =>
      categories
        .locator('img')
        .evaluateAll((images) => images.filter((image) => image.naturalWidth > 0).length),
    )
    .toBe(4);
  await expect(page.locator('.trainer-card')).toHaveCount(8);
  await expect(page.locator('.trainer-card').first()).toContainText('Brock');
  await gyms.press('ArrowRight');
  const league = page.getByRole('tabpanel', { name: 'Liga Pokémon' });
  await expect(league).toBeVisible();
  await expect(league.getByRole('heading', { name: /Inscritos da História PUE/ })).toBeVisible();
  await league.getByRole('tab', { name: 'Roteiro clássico' }).click();
  await expect(league.getByRole('heading', { name: /Oitavas de final/ })).toBeVisible();
  await league.getByRole('tab', { name: 'Elite dos Quatro' }).click();
  await expect(league.locator('.trainer-card')).toHaveCount(4);
  await expect(league.getByRole('heading', { name: 'Lorelei' })).toBeVisible();
  await categories.getByRole('tab', { name: 'Rival Clássico', exact: true }).click();
  const rival = page.getByRole('tabpanel', { name: 'Rival' });
  await expect(rival.getByRole('heading', { name: 'Kai' }).first()).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.getByRole('button', { name: 'Abrir menu', exact: true }).click();
  await page.getByRole('button', { name: 'Preferências' }).click();
  await page.getByRole('checkbox', { name: 'Usar sprites estáticos' }).check();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Abrir menu', exact: true }).click();
  await page
    .locator('.sidebar')
    .getByRole('button', { name: /^Pokédex/ })
    .click();
  await expect(page.locator('.pokemon-card img').first()).toHaveAttribute(
    'src',
    'https://assets.pokestats.gg/pokeapi/v1/pokemon/versions/generation-ix/scarlet-violet/1.webp',
  );
});
test('mobile menu, no horizontal overflow and theme', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Abrir menu' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Nove gerações.' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await expect(page.locator('.topbar-brand')).toContainText('ULTIMATE EVOLVED');
  await expect(page.locator('.sidebar')).toBeHidden();
  await page.getByRole('button', { name: 'Abrir menu' }).click();
  await expect(page.locator('.menu-toggle')).toHaveAttribute('aria-expanded', 'true');
  await expect(
    page.locator('.sidebar').getByRole('button', { name: 'Roteiro de captura' }),
  ).toBeVisible();
  await expect(
    page.locator('.sidebar').getByRole('button', { name: 'Mapa de encontros' }),
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.sidebar')).toBeHidden();
  await page.getByRole('button', { name: 'Abrir menu' }).click();
  await page.locator('.sidebar').getByRole('button', { name: 'Mapa de encontros' }).click();
  await expect(page.locator('.sidebar')).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Seu próximo destino.' })).toBeVisible();
  await expect(page.locator('.map-main')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.getByRole('button', { name: 'Ativar tema escuro' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('wiki is the only location source and period filtering still works', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Ver detalhes de Bulbasaur' }).click();
  await page.getByRole('tab', { name: 'Onde encontrar' }).click();
  await expect(page.getByLabel('Jogo e fonte dos encontros')).toHaveCount(0);
  await expect(page.locator('.wiki-encounter')).toContainText('Floresta Viridiana');
  await expect(page.locator('.wiki-encounter')).toContainText('0,09%');
  await expect(page.locator('.wiki-encounter')).toContainText('Noite');
  await expect(page.locator('.pokemon-locations')).not.toContainText('Escolha inicial');
  await page.getByLabel('Período do encontro').selectOption('dia');
  await expect(page.locator('.wiki-filter-empty')).toBeVisible();
  await expect(page.locator('.pokemon-locations')).not.toContainText('FireRed');
  await expect(page.locator('.pokemon-locations')).not.toContainText('LeafGreen');
  await expect(page.locator('.pokemon-locations option')).toHaveText([
    'Todos os horários',
    'Dia',
    'Noite',
  ]);
  await expect(page.locator('.wiki-original-link')).toHaveAttribute(
    'href',
    'https://pbawiki.server.tec.br/pt/pokedex/Bulbasaur',
  );
  await page.getByLabel('Período do encontro').selectOption('all');
  await expect(page.locator('.wiki-encounter')).toContainText('Noite');
  await expect(page.getByLabel('Período do encontro')).toHaveValue('all');
});
test('explicit empty Markdown entries are not presented as missing imports', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Ver detalhes de Ivysaur' }).click();
  await page.getByRole('tab', { name: 'Onde encontrar' }).click();
  await expect(page.locator('.wiki-pending')).toHaveCount(0);
  await expect(page.locator('.pokemon-locations select')).toHaveCount(0);
  await expect(page.locator('.wiki-no-records')).toContainText('Sem registro de encontro selvagem');
  await expect(page.locator('.wiki-original-link')).toHaveAttribute(
    'href',
    'https://pbawiki.server.tec.br/pt/pokedex/Ivysaur',
  );
  await expect(page.locator('.pokemon-locations')).not.toContainText('Obtenha por evolução');
  await page.getByRole('button', { name: 'Fechar janela' }).click();
  await page.getByRole('textbox', { name: 'Buscar Pokémon' }).fill('150');
  await page.getByRole('button', { name: 'Ver detalhes de Mewtwo' }).click();
  await page.getByRole('tab', { name: 'Onde encontrar' }).click();
  await expect(page.locator('.wiki-no-records')).toContainText('Sem registro de encontro selvagem');
  await expect(page.locator('.wiki-no-records')).toContainText(
    'Outras formas de obtenção não verificadas',
  );
  await expect(page.locator('.wiki-pending')).toHaveCount(0);
  await expect(page.locator('.pokemon-locations')).not.toContainText('Cerulean Cave');
  await expect(page.locator('.pokemon-locations select')).toHaveCount(0);
  await expect(page.locator('.wiki-original-link')).toHaveAttribute(
    'href',
    'https://pbawiki.server.tec.br/pt/pokedex/Mewtwo',
  );
});
test('all Caterpie records come from the Markdown and retain the compact mobile layout', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('textbox', { name: 'Buscar Pokémon' }).fill('010');
  await page.getByRole('button', { name: 'Ver detalhes de Caterpie' }).click();
  await page.getByRole('tab', { name: 'Onde encontrar' }).click();
  await expect(page.locator('.wiki-scope-note')).toHaveCount(0);
  await expect(page.locator('.wiki-encounter')).toHaveCount(12);
  await expect(
    page.locator('.wiki-encounter').filter({ hasText: 'Floresta Viridiana' }),
  ).toContainText('18,54%');
  await expect(
    page.locator('.wiki-encounter').filter({ hasText: 'Parte interna da Floresta de Viridian' }),
  ).toContainText('40%');
  await expect(
    page.locator('.wiki-encounter').filter({ hasText: 'Arredores da Floresta de Viridian' }),
  ).toContainText('70%');
  await expect(page.locator('.wiki-encounter-list')).not.toContainText('manteiga');
  await expect(page.locator('.wiki-encounter').first()).toContainText('Pewter City');
  await expect(page.locator('.wiki-original-link')).toHaveAttribute(
    'href',
    'https://pbawiki.server.tec.br/pt/pokedex/Caterpie',
  );
  expect(await page.locator('.modal').evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(
    true,
  );
});

test('location cards contain only location, level, percentage and time', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('textbox', { name: 'Buscar Pokémon' }).fill('025');
  await page.getByRole('button', { name: 'Ver detalhes de Pikachu' }).click();
  await page.getByRole('tab', { name: 'Onde encontrar' }).click();
  const rows = page.locator('.wiki-encounter');
  await expect(rows).toHaveCount(4);
  await expect(rows.first().locator(':scope > *')).toHaveCount(4);
  await expect(rows.first().locator('.wiki-encounter-name')).toHaveText('Floresta Viridiana');
  await expect(rows.first().locator('.wiki-level')).toHaveText('Nv. 3–5');
  await expect(rows.first().locator('.wiki-chance')).toHaveText('0,23%');
  await expect(rows.first().locator('.wiki-period')).toHaveText('Dia');
  await expect(page.locator('.wiki-source-card, .wiki-consulted, .wiki-footnote')).toHaveCount(0);
  await expect(page.locator('.modal .source-note')).toHaveCount(0);
  await expect(page.locator('.wiki-original-link')).toHaveText('PBA Wiki');
  await expect(page.locator('.wiki-original-link')).toHaveAttribute(
    'title',
    'Dados do Markdown · extração em 04/12/2026',
  );
  await page.getByLabel('Período do encontro').selectOption('noite');
  await expect(rows).toHaveCount(2);
  await expect(rows.last().locator('.wiki-period')).toHaveText('Qualquer horário');
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.locator('.modal').evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    ).toBe(true);
    for (const row of await rows.all())
      expect(await row.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  }
});

test('Markdown supplies previously missing locations without any external data requests', async ({
  page,
}) => {
  const external = [];
  page.on('request', (request) => {
    if (isSpriteRequest(request)) return;
    if (!new URL(request.url()).hostname.match(/^(localhost|127\.0\.0\.1)$/))
      external.push(request.url());
  });
  await page.route('https://**/*', (route) => route.abort());
  await page.goto('/');
  await page.getByRole('button', { name: 'Ver detalhes de Venusaur' }).click();
  await page.getByRole('tab', { name: 'Onde encontrar' }).click();
  await expect(page.locator('.wiki-encounter')).toHaveCount(1);
  await expect(page.locator('.wiki-encounter')).toContainText('Zona Safari Norte');
  await expect(page.locator('.wiki-level')).toHaveText('Nv. 38–40');
  await expect(page.locator('.wiki-chance')).toHaveText('0,42%');
  await expect(page.locator('.wiki-period')).toHaveText('Qualquer horário');
  await expect(page.locator('.wiki-pending, .wiki-scope-note')).toHaveCount(0);
  await page.getByRole('button', { name: 'Fechar janela' }).click();
  await page.getByRole('button', { name: 'Abrir menu', exact: true }).click();
  await page.getByRole('button', { name: 'Sobre o projeto' }).click();
  await expect(page.getByRole('dialog')).toContainText('pba_localizacoes_pokemon.md');
  await expect(page.getByRole('dialog')).toContainText('151');
  await expect(page.getByRole('dialog')).toContainText('1.016');
  await expect(page.getByRole('dialog')).not.toContainText('base local ainda parcial');
  expect(external).toEqual([]);
});

test('map searches Markdown encounters, filters time and opens capture details', async ({
  page,
}) => {
  await page.goto('/#map-pba');
  await expect(page.locator('.region-totals')).toContainText('132');
  await page.getByRole('textbox', { name: 'Buscar no mapa' }).fill('Bulbasaur');
  await expect(page.locator('.destination-grid .destination-item')).toHaveCount(1);
  await expect(page.locator('.destination-panel h2')).toHaveText('Viridian Forest');
  await expect(page.locator('.map-encounter')).toHaveCount(1);
  await expect(page.locator('.map-encounter')).toContainText('Nv. 4–6');
  await expect(page.locator('.map-encounter')).toContainText('0,09%');
  await page.getByLabel('Horário dos encontros no mapa').selectOption('dia');
  await expect(page.locator('.map-no-results')).toContainText('Nenhum destino encontrado');
  await expect(page.locator('.map-encounter')).toHaveCount(0);
  await page.getByLabel('Horário dos encontros no mapa').selectOption('noite');
  await page
    .getByRole('button', { name: 'Ver captura de Bulbasaur em Floresta Viridiana' })
    .click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.locator('.pokemon-locations')).toContainText('Floresta Viridiana');
  await expect(page.locator('.pokemon-locations')).toContainText('0,09%');
});

test('map retains source subareas and unpositioned locations with keyboard markers', async ({
  page,
}) => {
  await page.goto('/#map-pba');
  await page.getByRole('textbox', { name: 'Buscar no mapa' }).fill('route_24_water');
  await expect(page.locator('.destination-panel h2')).toHaveText('Rota 24');
  await expect(page.locator('.destination-grid .destination-item')).toHaveCount(1);
  await page.getByLabel('Área de encontro no destino').selectOption('route_24_water');
  await expect(page.locator('.map-encounter').first()).toContainText('route_24_water');
  await page.getByRole('textbox', { name: 'Buscar no mapa' }).fill('Nadadores de lagoa');
  await expect(page.locator('.destination-panel h2')).toHaveText('Sem posição definida');
  await expect(page.locator('.destination-description')).toContainText('não permite posicioná-las');
  await expect(page.locator('.map-encounter').first()).toContainText('Nadadores de lagoa');
  await page.getByRole('button', { name: 'Limpar busca do mapa' }).click();
  await page.getByLabel('Filtrar pontos do mapa').selectOption('routes');
  await expect(page.locator('.destination-grid .destination-item')).toHaveCount(25);
  const route = page.locator('.map-main').getByRole('button', { name: 'Rota 25', exact: true });
  await route.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.destination-panel h2')).toHaveText('Rota 25');
  await expect(route).toHaveAttribute('aria-pressed', 'true');
});

test('map pans, resets and stays within a narrow mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#map-pba');
  await page.getByRole('button', { name: 'Aproximar mapa' }).click();
  const canvas = await page.locator('.map-canvas').boundingBox();
  await page.mouse.move(canvas.x + 10, canvas.y + 10);
  await page.mouse.down();
  await page.mouse.move(canvas.x + 60, canvas.y + 30);
  await page.mouse.up();
  await expect(page.locator('.map-transform')).toHaveAttribute('style', /--pan-x: 50px/);
  await page.getByRole('button', { name: 'Restaurar visão' }).click();
  await expect(page.locator('.map-transform')).toHaveAttribute('style', /--pan-x: 0px/);
  await page.getByRole('textbox', { name: 'Buscar no mapa' }).fill('Pikachu');
  await expect(page.locator('.map-encounter').first()).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
  ).toBeTruthy();
});

test('trainer name and original-game avatar preview, save and persist across pages', async ({
  page,
  request,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Meu treinador: Treinador', exact: true }).click();
  await page.getByRole('button', { name: 'Personalizar treinador', exact: true }).click();
  const dialog = page.locator('.trainer-customize');
  await expect(dialog.getByRole('radio')).toHaveCount(36);
  await dialog.getByLabel('Nome do treinador').fill('  João de Kanto  ');
  await dialog.getByRole('radio', { name: 'Leaf Clássico', exact: true }).check();
  await expect(dialog.locator('.trainer-preview')).toContainText('Olá, João de Kanto!');
  await expect(dialog.locator('.trainer-preview img')).toHaveAttribute(
    'src',
    '/trainers/pue/versus/green_battle.png',
  );
  await dialog.getByRole('button', { name: 'Salvar perfil' }).click();
  await expect(page.locator('.toast')).toContainText('Perfil do treinador atualizado!');
  await expect(page.locator('.profile-text')).toContainText('Olá, João de Kanto!');
  await expect(page.locator('.trainer-profile-button img')).toHaveAttribute(
    'src',
    '/trainers/pue/versus/green_battle.png',
  );
  await page.getByRole('button', { name: 'Abrir menu', exact: true }).click();
  await page.getByRole('button', { name: 'Mapa de encontros', exact: true }).click();
  await page.reload();
  await expect(page.locator('.profile-text')).toContainText('João de Kanto');
  await page.getByRole('button', { name: 'Meu treinador: João de Kanto', exact: true }).click();
  await page.getByRole('button', { name: 'Personalizar treinador', exact: true }).click();
  await expect(dialog.getByRole('radio', { name: 'Leaf Clássico', exact: true })).toBeChecked();
  await expect(dialog.getByLabel('Nome do treinador')).toHaveValue('João de Kanto');
  for (const name of ['red_battle', 'green_battle'])
    expect((await request.get(`/trainers/pue/versus/${name}.png`)).status()).toBe(200);
});

test('trainer edits without saving are discarded and whitespace-only names are rejected', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Abrir menu', exact: true }).click();
  await page.getByRole('button', { name: 'Preferências', exact: true }).click();
  await page.getByRole('button', { name: /Personalizar nome e avatar/ }).click();
  const dialog = page.locator('.trainer-customize');
  await dialog.getByLabel('Nome do treinador').fill('   ');
  await dialog.getByRole('button', { name: 'Salvar perfil' }).click();
  await expect(dialog.getByRole('alert')).toHaveText('Digite um nome para o seu treinador.');
  await expect(dialog.getByLabel('Nome do treinador')).toBeFocused();
  await dialog.getByLabel('Nome do treinador').fill('Misty fã');
  await dialog.getByRole('radio', { name: 'Misty Clássico', exact: true }).check();
  await page.locator('.trainer-back').getByRole('button', { name: 'Meu treinador' }).click();
  await expect(page.locator('.profile-text')).toContainText('Olá, Treinador!');
  await page.getByRole('button', { name: 'Personalizar treinador', exact: true }).click();
  await expect(dialog.getByRole('radio', { name: 'Rival Clássico', exact: true })).toBeChecked();
  await dialog.getByLabel('Nome do treinador').fill('Outro nome');
  await page.reload();
  await expect(page.locator('.profile-text')).toContainText('Olá, Treinador!');
});

test('trainer profile works on mobile, with keyboard avatar selection and malformed storage', async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem('pokeatlas-trainer-name', JSON.stringify({ bad: 'value' }));
    localStorage.setItem('pokeatlas-trainer-avatar', JSON.stringify('../bad'));
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Meu treinador: Treinador', exact: true }).click();
  await page.getByRole('button', { name: 'Personalizar treinador', exact: true }).click();
  const dialog = page.locator('.trainer-customize');
  const input = dialog.getByLabel('Nome do treinador');
  await expect(input).toHaveAttribute('maxlength', '24');
  await input.fill('Treinadora Ágata');
  const red = dialog.getByRole('radio', { name: 'Red Clássico', exact: true });
  await red.focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('ArrowRight');
  await expect(dialog.getByRole('radio', { name: 'Leaf Clássico', exact: true })).toBeChecked();
  expect(
    await dialog.evaluate((element) => element.scrollWidth <= element.clientWidth),
  ).toBeTruthy();
  await dialog.getByRole('button', { name: 'Salvar perfil' }).click();
  await expect(
    page.getByRole('button', {
      name: 'Meu treinador: Treinadora Ágata',
      exact: true,
    }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).toBeTruthy();
});

test('Coop family supports capture, navigation, evolution and estimated encounter', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('textbox', { name: 'Buscar Pokémon' }).fill('0443');
  await page.getByRole('button', { name: 'Ver detalhes de Gible' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('POKÉMON BATTLE ADVANCED COOP');
  await page.getByRole('button', { name: 'Marcar como capturado' }).click();
  await page.getByRole('tab', { name: 'Onde encontrar' }).click();
  await expect(dialog).toContainText('Túnel de rocha B1F');
  await expect(dialog).toContainText('16,67% (estimada)');
  await expect(dialog).toContainText('Nível não informado');
  await page.getByRole('tab', { name: 'Evoluções' }).click();
  await dialog.getByRole('button', { name: /Gabite/ }).click();
  await expect(dialog).toContainText('Gabite');
  await page.getByRole('tab', { name: 'Evoluções' }).click();
  await dialog.getByRole('button', { name: /Garchomp/ }).click();
  await expect(dialog).toContainText('Garchomp');
  await page.getByRole('button', { name: /Anterior/ }).click();
  await expect(dialog).toContainText('Gabite');
  await page.keyboard.press('Escape');
  await page.reload();
  await expect(page.locator('.collection-label')).toContainText('1 / 1025');
});

test('Coop Gible is discoverable on the map without attributing its estimated encounter to the Wiki', async ({
  page,
}) => {
  await page.goto('/#map-pba');
  await page.getByRole('textbox', { name: 'Buscar no mapa' }).fill('Gible');
  await expect(page.locator('.destination-panel h2')).toHaveText('Rock Tunnel');
  const encounter = page.getByRole('button', {
    name: 'Ver captura de Gible em Túnel de rocha B1F',
  });
  await expect(encounter).toContainText('16,67% estimada · Coop');
  await expect(encounter).toContainText('Horário não informado');
  await encounter.click();
  await expect(page.getByRole('dialog')).toContainText('não é uma taxa confirmada do mod');
  await expect(page.getByRole('dialog').getByRole('link', { name: 'PBA Wiki' })).toHaveCount(0);
});

test('novo guia mantém o progresso antigo separado e percorre as cenas do PDF', async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem('pokeatlas-progress', '[1,2,12]'));
  await page.goto('/#guide');
  await expect(page.locator('.guide-intro')).toContainText('0 de 7 etapas');
  await expect(page.locator('.chapter-content')).toContainText('pue_historia');
  await page.getByRole('button', { name: 'Marcar etapa como concluída' }).click();
  await page.getByRole('button', { name: 'Próxima etapa' }).click();
  await expect(page.locator('.chapter-content')).toContainText('Daisy');
  await page.getByRole('button', { name: /O museu de Pewter/ }).click();
  await expect(page.locator('.chapter-pokemon')).toHaveAttribute(
    'src',
    'https://assets.pokestats.gg/pokeapi/v1/pokemon/versions/generation-ix/scarlet-violet/208.webp',
  );
  await page.getByRole('button', { name: /O caminho para a Silph/ }).click();
  await expect(page.locator('.chapter-content')).toContainText('não detalha a venda');
  await expect(page.getByRole('button', { name: 'Próxima etapa' })).toBeDisabled();
  await page.reload();
  await expect(page.locator('.guide-intro')).toContainText('1 de 7 etapas');
  expect(await page.evaluate(() => localStorage.getItem('pokeatlas-progress'))).toBe('[1,2,12]');
});
