import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { mockSprites, isSpriteRequest } from './sprites.js';

const { source: encounterSource, coverage } = JSON.parse(
  readFileSync(new URL('../../src/data/game-locations.json', import.meta.url), 'utf8'),
);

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
  await expect(page.locator('.wiki-encounter-list')).toContainText('Floresta de Viridian');
  await expect(page.getByLabel('Jogo e fonte dos encontros')).toHaveCount(0);
  await expect(page.locator('.wiki-encounter-list')).toContainText('Nv. 3–5');
  await expect(page.locator('.wiki-encounter-list')).toContainText('10%');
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
  // Desde o atlas interativo (PR #132), abrir um destino cobre o mapa-múndi
  // com a vista local (que tem o próprio zoom, "Aproximar mapa local") e os
  // controles do mapa-múndi ficam ocultos. O zoom do mapa-múndi é exercitado
  // antes de abrir o destino, enquanto o controle está ativo.
  await page.getByRole('button', { name: 'Aproximar mapa', exact: true }).click();
  await expect(page.locator('.map-transform')).toHaveAttribute('style', /--zoom: 1\.15/);
  await page.getByRole('button', { name: 'Abrir CERULEAN CITY' }).click();
  await expect(page.locator('.destination-panel h2')).toHaveText('Cerulean City');
  await page.getByRole('button', { name: 'Ver esta etapa do guia' }).click();
  await expect(page.locator('.chapter-content')).toContainText('O Gyarados do cabo');
  await page.getByRole('button', { name: 'Marcar etapa como concluída' }).click();
  await page.reload();
  // Página sob demanda: espera o guia recarregar antes de conferir o progresso.
  await page.locator('.guide-intro').waitFor();
  await expect(page.locator('.guide-intro')).toContainText('1 de 21 etapas');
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
  await categories.getByRole('tab', { name: 'Rival', exact: true }).click();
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

test('game files are the only location source and period filtering still works', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Ver detalhes de Bulbasaur' }).click();
  await page.getByRole('tab', { name: 'Onde encontrar' }).click();
  await expect(page.getByLabel('Jogo e fonte dos encontros')).toHaveCount(0);
  // Encontros atuais vêm das tabelas do PUE 1.0.15 (validadas contra o jogo):
  // Bulbasaur aparece na Floresta de Viridian com a chance calculada da tabela.
  await expect(page.locator('.wiki-encounter')).toHaveCount(3);
  await expect(page.locator('.wiki-encounter').first()).toContainText(
    'Floresta de Viridian (Bosque Antigo)',
  );
  await expect(page.locator('.wiki-encounter').first()).toContainText('0,3%');
  await expect(page.locator('.wiki-encounter').first()).toContainText('Dia');
  await expect(page.locator('.pokemon-locations')).toContainText('Pokémon inicial');
  await expect(page.locator('.pokemon-locations')).toContainText('Dados do jogo');
  await expect(page.locator('.pokemon-locations')).not.toContainText('FireRed');
  await expect(page.locator('.pokemon-locations')).not.toContainText('LeafGreen');
  await expect(page.locator('.pokemon-locations option')).toHaveText([
    'Todos os horários',
    'Dia',
    'Noite',
  ]);
  await page.getByLabel('Período do encontro').selectOption('dia');
  await expect(page.locator('.wiki-encounter')).toHaveCount(3);
  await page.getByLabel('Período do encontro').selectOption('noite');
  await expect(page.locator('.wiki-encounter')).toHaveCount(1);
  await expect(page.locator('.wiki-encounter')).toContainText('Qualquer horário');
  await page.getByLabel('Período do encontro').selectOption('all');
  await expect(page.locator('.wiki-encounter')).toHaveCount(3);
  await expect(page.getByLabel('Período do encontro')).toHaveValue('all');
});
test('species with few records show real data instead of missing-import placeholders', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Ver detalhes de Ivysaur' }).click();
  await page.getByRole('tab', { name: 'Onde encontrar' }).click();
  // Nas tabelas atuais do PUE o Ivysaur tem um encontro real (Rota 14).
  await expect(page.locator('.wiki-pending')).toHaveCount(0);
  await expect(page.locator('.wiki-encounter')).toHaveCount(1);
  await expect(page.locator('.wiki-encounter')).toContainText('Rota 14 (bosque)');
  await expect(page.locator('.wiki-encounter')).toContainText('Nv. 28–30');
  await expect(page.locator('.wiki-encounter')).toContainText('0,3%');
  await expect(page.locator('.pokemon-locations')).not.toContainText('Obtenha por evolução');
  await page.getByRole('button', { name: 'Fechar janela' }).click();
  await page.getByRole('textbox', { name: 'Buscar Pokémon' }).fill('150');
  await page.getByRole('button', { name: 'Ver detalhes de Mewtwo' }).click();
  await page.getByRole('tab', { name: 'Onde encontrar' }).click();
  // Mewtwo não está nas tabelas selvagens, mas tem o evento da história
  // (PR #106): a ficha mostra o evento em vez de um vazio genérico.
  await expect(page.locator('.wiki-no-records')).toContainText(
    'Sem registro de encontro selvagem nas tabelas',
  );
  await expect(page.locator('.wiki-pending')).toHaveCount(0);
  await expect(page.locator('.pokemon-locations')).toContainText('Evento da História');
  await expect(page.locator('.pokemon-locations')).toContainText('Caverna de Cerulean');
  await expect(page.locator('.pokemon-locations')).toContainText('Nv. 90');
  await expect(page.locator('.pokemon-locations select')).toHaveCount(0);
});
test('all Caterpie records come from the game tables and retain the compact mobile layout', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('textbox', { name: 'Buscar Pokémon' }).fill('010');
  await page.getByRole('button', { name: 'Ver detalhes de Caterpie' }).click();
  await page.getByRole('tab', { name: 'Onde encontrar' }).click();
  await expect(page.locator('.wiki-scope-note')).toHaveCount(0);
  // 16 registros nas tabelas do PUE 1.0.11 (game-locations.json, espécie 10).
  await expect(page.locator('.wiki-encounter')).toHaveCount(16);
  await expect(page.locator('.wiki-encounter').first()).toContainText(
    'Cidade de Lavender (bosque)',
  );
  await expect(
    page
      .locator('.wiki-encounter')
      .filter({ hasText: 'Floresta de Viridian (todos os modos de encontro)' }),
  ).toContainText('23,85%');
  await expect(
    page.locator('.wiki-encounter').filter({ hasText: 'Floresta de Viridian (Bosque Oeste)' }),
  ).toContainText('22,85%');
  await expect(
    page
      .locator('.wiki-encounter')
      .filter({ hasText: 'Floresta de Viridian (interior do enxame de Butterfree)' }),
  ).toContainText('96%');
  expect(await page.locator('.modal').evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(
    true,
  );
});

test('location cards contain only location, level, chance and time', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('textbox', { name: 'Buscar Pokémon' }).fill('025');
  await page.getByRole('button', { name: 'Ver detalhes de Pikachu' }).click();
  await page.getByRole('tab', { name: 'Onde encontrar' }).click();
  const rows = page.locator('.wiki-encounter');
  await expect(rows).toHaveCount(4);
  await expect(rows.first().locator(':scope > *')).toHaveCount(4);
  await expect(rows.first().locator('.wiki-encounter-name')).toContainText(
    'Usina de Energia (encontros visíveis)',
  );
  await expect(rows.first().locator('.wiki-level')).toHaveText('Nv. 17–22');
  await expect(rows.first().locator('.wiki-chance')).toHaveText('10%');
  await expect(rows.first().locator('.wiki-period')).toHaveText('Qualquer horário');
  await expect(page.locator('.wiki-source-card, .wiki-consulted, .wiki-footnote')).toHaveCount(0);
  await expect(page.locator('.modal .source-note')).toHaveCount(0);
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

test('game tables supply previously missing locations without any external data requests', async ({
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
  await expect(page.locator('.wiki-encounter')).toContainText('Zona Safari (norte)');
  await expect(page.locator('.wiki-level')).toHaveText('Nv. 38–40');
  await expect(page.locator('.wiki-chance')).toHaveText('0,3%');
  await expect(page.locator('.wiki-period')).toHaveText('Qualquer horário');
  await expect(page.locator('.wiki-pending, .wiki-scope-note')).toHaveCount(0);
  await page.getByRole('button', { name: 'Fechar janela' }).click();
  await page.getByRole('button', { name: 'Abrir menu', exact: true }).click();
  await page.getByRole('button', { name: 'Sobre o projeto' }).click();
  const aboutDialog = page.getByRole('dialog');
  await expect(aboutDialog).toContainText(encounterSource.fileName);
  await expect(aboutDialog).toContainText(
    coverage.encounterRecords.toLocaleString('pt-BR') + ' registros de encontro',
  );
  await expect(aboutDialog).toContainText(
    coverage.speciesWithEncounters.toLocaleString('pt-BR') + ' espécies',
  );
  await expect(aboutDialog).not.toContainText('base local ainda parcial');
  expect(external).toEqual([]);
});

test('map searches game-table encounters, filters time and opens capture details', async ({
  page,
}) => {
  // Primeiro teste a carregar a página do mapa: a compilação inicial do
  // servidor de desenvolvimento pode passar do timeout padrão de 30 s.
  test.setTimeout(120000);
  await page.goto('/#map-pba', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.region-totals')).toContainText('204 áreas');
  await expect(page.locator('.region-totals')).toContainText('1.445 registros');
  await page.getByRole('textbox', { name: 'Buscar no mapa' }).fill('Bulbasaur');
  await expect(page.locator('.destination-grid .destination-item')).toHaveCount(1);
  await expect(page.locator('.destination-panel h2')).toHaveText('Viridian Forest');
  await expect(page.locator('.map-encounter')).toHaveCount(3);
  await expect(page.locator('.map-encounter').filter({ hasText: 'Nv. 4–6' })).toContainText(
    '0,3%',
  );
  await page.getByLabel('Horário dos encontros no mapa').selectOption('dia');
  await expect(page.locator('.map-encounter')).toHaveCount(3);
  await page.getByLabel('Horário dos encontros no mapa').selectOption('noite');
  await expect(page.locator('.map-encounter')).toHaveCount(1);
  await expect(page.locator('.map-encounter')).toContainText('Sempre');
  await page.getByLabel('Horário dos encontros no mapa').selectOption('all');
  await page
    .getByRole('button', {
      name: 'Ver captura de Bulbasaur em Floresta de Viridian (todos os modos de encontro)',
    })
    .click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.locator('.pokemon-locations')).toContainText('Floresta de Viridian');
  await expect(page.locator('.pokemon-locations')).toContainText('0,3%');
});

test('map retains source subareas and unpositioned locations with keyboard markers', async ({
  page,
}) => {
  await page.goto('/#map-pba');
  // A busca é por nome de destino/espécie; as subáreas vêm das tabelas do jogo
  // e são escolhidas no seletor de área do destino (nomes em português).
  await page.getByRole('textbox', { name: 'Buscar no mapa' }).fill('Rota 24');
  await expect(page.locator('.destination-panel h2')).toHaveText('Rota 24');
  await expect(page.locator('.destination-grid .destination-item')).toHaveCount(1);
  const areaSelect = page.getByLabel('Área de encontro no destino');
  await expect(areaSelect.locator('option')).toHaveText([
    'Todas as áreas deste destino',
    'Águas da Rota 24 (nado)',
    'Rota 24 (todos os modos de encontro)',
  ]);
  await areaSelect.selectOption({ label: 'Águas da Rota 24 (nado)' });
  await expect(page.locator('.map-encounter').first()).toContainText('Águas da Rota 24');
  await page.getByRole('textbox', { name: 'Buscar no mapa' }).fill('');
  await page.locator('.destination-item', { hasText: 'Sem posição definida' }).click();
  await expect(page.locator('.destination-panel h2')).toHaveText('Sem posição definida');
  await expect(page.locator('.destination-description')).toContainText('não permite posicioná-las');
  await expect(page.locator('.map-encounter').first()).toContainText('Pokémon aquáticos dos lagos');
  await expect(page.locator('.destination-grid .destination-item')).toHaveCount(52);
  const route = page
    .locator('.map-main')
    .getByRole('button', { name: 'Abrir Rota 25', exact: true });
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

test('Coop family supports capture, navigation and evolution without inventing encounters', async ({
  page,
}) => {
  // Fluxo longo com diálogo sob demanda e reload; sob carga o timeout padrão
  // de 30 s estoura sem nenhuma asserção falhar.
  test.setTimeout(120000);
  await page.goto('/');
  await page.getByRole('textbox', { name: 'Buscar Pokémon' }).fill('0443');
  await page.getByRole('button', { name: 'Ver detalhes de Gible' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('POKÉDEX DO PUE · Nº 0443');
  await page.getByRole('button', { name: 'Marcar como capturado' }).click();
  await page.getByRole('tab', { name: 'Onde encontrar' }).click();
  // O Gible não está nas tabelas selvagens do PUE: nada de encontro estimado.
  await expect(dialog).toContainText('Sem registro de encontro selvagem nas tabelas do projeto');
  await expect(dialog).not.toContainText('16,67%');
  await expect(dialog.locator('.wiki-encounter')).toHaveCount(0);
  await page.getByRole('tab', { name: 'Evoluções' }).click();
  await dialog.getByRole('button', { name: /Gabite/ }).click();
  await expect(dialog).toContainText('Gabite');
  await page.getByRole('tab', { name: 'Evoluções' }).click();
  await dialog.getByRole('button', { name: /Garchomp/ }).click();
  await expect(dialog).toContainText('Garchomp');
  await page.getByRole('button', { name: /Anterior/ }).click();
  await expect(dialog).toContainText('Gabite');
  await page.keyboard.press('Escape');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('.collection-label')).toContainText('1 / 1025');
});

test('Gible has no encounter on the map, matching the game tables', async ({ page }) => {
  await page.goto('/#map-pba');
  await page.getByRole('textbox', { name: 'Buscar no mapa' }).fill('Gible');
  await expect(page.locator('.map-no-results')).toContainText('Nenhum destino encontrado');
  await expect(page.locator('.destination-grid .destination-item')).toHaveCount(0);
});

test('novo guia mantém o progresso antigo separado e percorre as cenas do PDF', async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem('pokeatlas-progress', '[1,2,12]'));
  await page.goto('/#guide');
  await page.locator('.guide-intro').waitFor();
  await expect(page.locator('.guide-intro')).toContainText('0 de 21 etapas');
  await expect(page.locator('.chapter-content')).toContainText('A luz sobre Pallet');
  await page.getByRole('button', { name: 'Marcar etapa como concluída' }).click();
  await page.getByRole('button', { name: 'Próxima etapa' }).click();
  await expect(page.locator('.chapter-content')).toContainText('A encomenda e a Pokédex');
  await page.getByRole('button', { name: /O museu de Pewter/ }).click();
  await expect(page.locator('.chapter-pokemon')).toHaveAttribute(
    'src',
    'https://assets.pokestats.gg/pokeapi/v1/pokemon/versions/generation-ix/scarlet-violet/208.webp',
  );
  await page.getByRole('button', { name: /As fichas de custódia/ }).click();
  await expect(page.locator('.chapter-content')).toContainText('Centro Pokémon de New Bark Town');
  await expect(page.getByRole('button', { name: 'Próxima etapa' })).toBeDisabled();
  await page.reload();
  await page.locator('.guide-intro').waitFor();
  await expect(page.locator('.guide-intro')).toContainText('1 de 21 etapas');
  expect(await page.evaluate(() => localStorage.getItem('pokeatlas-progress'))).toBe('[1,2,12]');
});
