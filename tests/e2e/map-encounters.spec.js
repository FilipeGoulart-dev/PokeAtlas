import { test, expect } from '@playwright/test';
import { mockSprites } from './sprites.js';

test.beforeEach(async ({ page }) => {
  await mockSprites(page);
  await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
});

test('selecionar uma cidade revela Pokémon e conserva os dados detalhados de encontro', async ({
  page,
}) => {
  await page.goto('/#map-pba');
  await page.getByRole('button', { name: 'Abrir PALLET TOWN' }).click();
  const localMap = page.getByRole('region', { name: 'Pallet Town', exact: true });
  await expect(localMap.locator('.atlas-local-scene > img')).toHaveAttribute('src', /pallet_town\.webp$/);
  await localMap.getByRole('button', { name: 'Encontros e pontos' }).click();
  const details = page.getByRole('complementary', { name: 'Detalhes do destino' });
  await expect(details).toBeInViewport();
  const grid = details.locator('.destination-species-grid');
  await expect(
    grid.getByRole('button', { name: 'Ver captura de Pidgey', exact: true }),
  ).toHaveCount(1);
  await expect(grid.locator('button')).toHaveCount(16);
  await expect(details.locator('.map-encounter').first()).toContainText('Vila Pallet');
  await expect(details.locator('.map-encounter').first()).toContainText('70%');
  await expect(details.locator('.map-weight-note').first()).toContainText(
    'Nas linhas sem chance fixa',
  );
  await grid.getByRole('button', { name: 'Ver captura de Pidgey', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByRole('dialog')).toContainText('Pidgey');
  await expect(page.getByRole('tab', { name: 'Onde encontrar' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
});

test('cidade, floresta e rota exibem encontros próprios; filtros e local sem dados funcionam', async ({
  page,
}) => {
  await page.goto('/#map-pba');
  await page.getByRole('button', { name: 'Abrir PEWTER CITY' }).click();
  const details = page.getByRole('complementary', { name: 'Detalhes do destino' });
  await expect(page.locator('.atlas-local-scene > img')).toHaveAttribute('src', /pewter_city\.webp$/);
  await expect(details).toContainText('Caterpie');
  await page.getByRole('button', { name: 'Mapa-múndi', exact: true }).click();
  await page.getByRole('button', { name: 'Abrir Floresta de Viridian' }).click();
  await expect(page.locator('.atlas-local-scene > img')).toHaveAttribute('src', /viridian_forest\.webp$/);
  await expect(details).toContainText('Bulbasaur');
  await page.getByRole('button', { name: 'Mapa-múndi', exact: true }).click();
  await page.getByRole('button', { name: 'Abrir Rota 24' }).click();
  await expect(page.locator('.atlas-local-scene > img')).toHaveAttribute('src', /route_24\.webp$/);
  await page.getByRole('button', { name: 'Encontros e pontos' }).click();
  await expect(details).toContainText('Squirtle');
  await page.getByLabel('Área de encontro no destino').selectOption('Águas da Rota 24 (nado)');
  await expect(details.locator('.map-encounter').first()).toContainText('Águas da Rota 24 (nado)');
  await page.getByLabel('Horário dos encontros no mapa').selectOption('dia');
  await expect(details.locator('.map-encounter').first()).toContainText('Águas da Rota 24 (nado)');
  await page.getByLabel('Horário dos encontros no mapa').selectOption('all');
  await page.getByRole('button', { name: 'Mapa-múndi', exact: true }).click();
  await page.getByRole('button', { name: 'Abrir SAFFRON CITY' }).click();
  await expect(page.locator('.atlas-local-scene > img')).toHaveAttribute('src', /saffron_city\.webp$/);
  await expect(page.locator('.map-selected-destination')).toContainText('9 espécies registradas');
  await page.getByRole('button', { name: 'Mapa-múndi', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Abrir NEW BARK TOWN' })).toBeEnabled();
});

test('Casa do Mar e Mill Hill abrem detalhes com os dados da 1.0', async ({ page }) => {
  await page.goto('/#map');
  const markers = page.locator('.pue-map-marker');
  await expect(markers).toHaveCount(53);
  await expect(page.locator('.pue-map-marker:disabled')).toHaveCount(0);
  await expect(page.locator('.region-totals')).toContainText('26 rotas');
  await page.getByRole('button', { name: 'Abrir Casa do Mar', exact: true }).press('Enter');
  await expect(page.locator('.atlas-local-scene > img')).toHaveAttribute('src', /sea_cottage\.webp$/);
  await page.getByRole('button', { name: 'Encontros e pontos' }).click();
  const details = page.getByRole('complementary', { name: 'Detalhes do destino' });
  await expect(details).toContainText('Casa de Bill no Cabo da Rota 25.');
  await expect(details.getByRole('button', { name: 'Ver esta etapa do guia' })).toBeEnabled();

  await page.getByRole('button', { name: 'Mapa-múndi', exact: true }).click();
  await page.getByRole('button', { name: 'Abrir Mill Hill', exact: true }).press('Enter');
  await expect(page.locator('.atlas-local-scene > img')).toHaveAttribute('src', /mill_hill\.webp$/);
  await expect(details.locator('.map-encounter').first()).toContainText('New Bark Town (colina)');
});

test('Creche da Rota 5 abre a mesma lista de encontros da rota', async ({ page }) => {
  await page.goto('/#map');
  const daycare = page.getByRole('button', { name: 'Abrir Creche da Rota 5', exact: true });
  const route = page.getByRole('button', { name: 'Abrir Rota 5', exact: true });
  const details = page.getByRole('complementary', { name: 'Detalhes do destino' });
  await daycare.press('Enter');
  await expect(daycare).toHaveAttribute('aria-pressed', 'true');
  await expect(route).toHaveAttribute('aria-pressed', 'false');
  await expect(details.locator('h2')).toHaveText('Rota 5');
  await page.getByRole('button', { name: 'Mapa-múndi', exact: true }).click();
  await route.press('Enter');
  await expect(route).toHaveAttribute('aria-pressed', 'true');
  await expect(daycare).toHaveAttribute('aria-pressed', 'false');
  await expect(details.locator('h2')).toHaveText('Rota 5');
});

test('as entradas têm plaquinhas próprias e mantêm o vínculo com os locais de referência', async ({
  page,
}) => {
  await page.goto('/#map');
  const details = page.getByRole('complementary', { name: 'Detalhes do destino' });
  await page.getByRole('button', { name: 'Abrir CERULEAN CITY', exact: true }).press('Enter');
  await page.getByRole('button', { name: 'Encontros e pontos' }).click();
  await details.getByRole('button', { name: 'Caverna de Cerulean', exact: true }).click();
  await expect(details.locator('h2')).toHaveText('Cerulean Cave');
  const search = page.getByRole('textbox', { name: 'Buscar no mapa' });
  for (const [query, heading, label = query] of [
    ['Caverna de Cerulean', 'Cerulean Cave'],
    ['Torre Pokémon', 'Pokémon Tower'],
    ['Vulcão de Cinnabar', 'Cinnabar Volcano'],
    ['Usina de Energia', 'Power Plant'],
    ['Caverna de Diglett', 'Diglett’s Cave', 'Caverna de Diglett · Rota 11'],
  ]) {
    await search.fill(query);
    const plaque = page.getByRole('button', { name: 'Abrir ' + label, exact: true });
    await expect(plaque.locator('.pue-entry-plaque')).toHaveText(label);
    await plaque.press('Enter');
    await expect(page.locator('.atlas-local-scene > img')).toBeVisible();
    await expect(details.locator('h2')).toHaveText(heading);
    await page.getByRole('button', { name: 'Mapa-múndi', exact: true }).click();
  }
  await search.clear();
  await expect(details).toContainText('A entrada norte fica na Rota 2.');
  await page.getByLabel('Filtrar pontos do mapa').selectOption('points');
  await expect(page.locator('.pue-entry-plaque')).toHaveCount(6);
  await page.getByLabel('Filtrar pontos do mapa').selectOption('cities');
  await expect(page.getByRole('button', { name: 'Abrir Planalto Índigo' })).toBeEnabled();
});

test('as entradas da Caverna de Diglett abrem a mesma lista de encontros', async ({ page }) => {
  await page.goto('/#map');
  const north = page.getByRole('button', {
    name: 'Abrir Caverna de Diglett · Rota 2',
    exact: true,
  });
  const south = page.getByRole('button', {
    name: 'Abrir Caverna de Diglett · Rota 11',
    exact: true,
  });
  const details = page.getByRole('complementary', { name: 'Detalhes do destino' });
  await north.press('Enter');
  await expect(north).toHaveAttribute('aria-pressed', 'true');
  await expect(south).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.atlas-local-scene > img')).toHaveAttribute('src', /DiglettsCaveNorth\.webp$/);
  await expect(details).toContainText('Entrada norte');
  const records = details.locator('.map-encounter');
  await expect(records).toHaveCount(6);
  const northRecords = await records.allTextContents();

  await page.getByRole('button', { name: 'Mapa-múndi', exact: true }).click();
  await south.press('Enter');
  await expect(south).toHaveAttribute('aria-pressed', 'true');
  await expect(north).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.atlas-local-scene > img')).toHaveAttribute('src', /DiglettsCaveSouth\.webp$/);
  await expect(details).toContainText('Entrada sul');
  await expect(records).toHaveText(northRecords);
  await expect(details.getByRole('button', { name: 'Rota 2', exact: true })).toBeVisible();
  await expect(details.getByRole('button', { name: 'Rota 11', exact: true })).toBeVisible();
});

test('prévia da lista funciona no celular e pode ser fechada', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#map-pba');
  const city = page.getByRole('button', { name: 'Abrir CERULEAN CITY' });
  await city.focus();
  await page.keyboard.press('Enter');
  const localMap = page.getByRole('region', { name: 'Cerulean City', exact: true });
  await expect(localMap.locator('.atlas-local-scene > img')).toHaveAttribute('src', /cerulean_city\.webp$/);
  await localMap.getByRole('button', { name: 'Mapa-múndi', exact: true }).click();
  await expect(localMap).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test('a ficha de captura leva à área, espécie e horário e o link pode ser reaberto', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#pokedex');
  await page.getByRole('textbox', { name: 'Buscar Pokémon' }).fill('Squirtle');
  await page.getByRole('button', { name: 'Ver detalhes de Squirtle' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('tab', { name: 'Onde encontrar' }).click();
  await dialog
    .getByRole('link', { name: 'Ver no mapa: Águas da Rota 24 (nado)', exact: true })
    .press('Enter');

  await expect(dialog).toHaveCount(0);
  await expect(page).toHaveURL(/#map\/encounter\?pokemon=7&/);
  const details = page.getByRole('complementary', { name: 'Detalhes do destino' });
  await expect(details.getByRole('heading', { name: 'Rota 24', exact: true })).toBeVisible();
  await expect(details).toBeFocused();
  await expect(details).toBeInViewport();
  await expect(page.getByLabel('Área de encontro no destino')).toHaveValue(
    'Águas da Rota 24 (nado)',
  );
  await expect(page.getByLabel('Horário dos encontros no mapa')).toHaveValue('dia');
  const rows = details.locator('.map-encounter');
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText('0,3%');
  await details.getByRole('button', { name: 'Ver ponto no mapa' }).click();
  await expect(page.getByRole('button', { name: 'Abrir Rota 24', exact: true })).toBeFocused();

  await page.reload();
  await expect(details.getByRole('heading', { name: 'Rota 24', exact: true })).toBeVisible();
  await expect(rows).toHaveCount(1);
  await details.getByRole('button', { name: 'Mostrar outras espécies' }).click();
  await expect.poll(() => rows.count()).toBeGreaterThan(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.goBack();
  await expect(page).toHaveURL(/#pokedex$/);
});

test('eventos mapeados têm link e áreas sem posição mantêm o registro legível', async ({
  page,
}) => {
  await page.goto('/#pokedex');
  const search = page.getByRole('textbox', { name: 'Buscar Pokémon' });
  await search.fill('Poliwag');
  await page.getByRole('button', { name: 'Ver detalhes de Poliwag' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('tab', { name: 'Onde encontrar' }).click();
  const lakes = dialog
    .locator('.wiki-encounter')
    .filter({ hasText: 'Pokémon aquáticos dos lagos' })
    .first();
  await expect(lakes.getByText('Sem ponto no mapa')).toBeVisible();
  await expect(lakes.getByRole('link')).toHaveCount(0);
  await page.keyboard.press('Escape');

  await search.fill('Riolu');
  await page.getByRole('button', { name: 'Ver detalhes de Riolu' }).click();
  await dialog.getByRole('tab', { name: 'Onde encontrar' }).click();
  await dialog.getByRole('link', { name: 'Ver no mapa: Rota 3 Sul · Grota do Rochedo' }).click();
  const details = page.getByRole('complementary', { name: 'Detalhes do destino' });
  await expect(details.getByRole('heading', { name: 'Rota 3', exact: true })).toBeVisible();
  await expect(page.getByLabel('Área de encontro no destino')).toHaveValue(
    'Rota 3 Sul · Grota do Rochedo',
  );
  await expect(details.locator('.map-encounter').first()).toContainText('Resgate');
  await expect(details.locator('.map-encounter').first()).toContainText('Atrás do Prado da Lua');
});

test('pinos juntam pesca, nadadores, TMs, pedidos e treinadores no painel do lugar', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#map');
  const filters = page.getByRole('group', { name: 'Filtrar pinos do mapa por tipo' });
  await expect(filters.getByRole('button', { name: /Todos os pinos/ })).toContainText('51 lugares');
  await filters.getByRole('button', { name: /Pesca/ }).click();
  await expect(filters.getByRole('button', { name: /Pesca/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  // Pino sem pesca fica atenuado, mas continua no mapa e clicável.
  await expect(page.getByRole('button', { name: 'Abrir PALLET TOWN' })).toHaveClass(
    /pin-filtered-out/,
  );
  await expect(page.getByRole('button', { name: 'Abrir CERULEAN CITY' })).not.toHaveClass(
    /pin-filtered-out/,
  );

  await page.getByRole('button', { name: 'Abrir CERULEAN CITY' }).focus();
  await page.keyboard.press('Enter');
  const localMap = page.getByRole('region', { name: 'Cerulean City', exact: true });
  await expect(localMap.locator('.atlas-local-scene > img')).toHaveAttribute('src', /cerulean_city\.webp$/);
  await expect(localMap.getByRole('heading')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(localMap).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Abrir CERULEAN CITY' })).toBeFocused();

  await page.getByRole('button', { name: 'Abrir CERULEAN CITY' }).press('Enter');
  await localMap.getByRole('button', { name: 'Encontros e pontos' }).click();
  const details = page.getByRole('complementary', { name: 'Detalhes do destino' });
  await expect(details.getByRole('heading', { name: /Pesca/ })).toBeVisible();
  await expect(details.getByRole('heading', { name: /Nadadores/ })).toBeVisible();
  await expect(details.getByRole('heading', { name: /TMs neste lugar/ })).toBeVisible();
  await expect(details).toContainText('TM03 Water Pulse');
  await expect(details.getByRole('heading', { name: /^Pedidos/ })).toBeVisible();
  await expect(details.getByRole('heading', { name: /Treinadores regionais/ })).toBeVisible();
  const fishingZone = details
    .locator('.map-pin-zone summary', { hasText: 'Cerulean Lake · Lago · Nv.' })
    .first();
  await fishingZone.click();
  await expect(details.locator('.map-pin-species').first()).toBeVisible();

  const unmapped = page.getByRole('region', { name: 'Registros sem posição no mapa' });
  await expect(unmapped).toContainText('Sem posição no mapa');
  await expect(unmapped).toContainText('Pond swimmers');
  await expect(unmapped).toContainText('TM51 Submission');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test('selos ficam dentro da plaquinha e nenhum marcador cobre o vizinho', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#map');
  await expect(page.locator('.pue-map-marker')).toHaveCount(53);
  const report = await page.evaluate(() => {
    const markers = [...document.querySelectorAll('.pue-map-marker')];
    // Todo selo vive dentro da peça do próprio marcador (plaquinha ou pino),
    // nunca flutuando sobre o mapa.
    const floating = [...document.querySelectorAll('.map-pin-badges')].filter(
      (badge) => !badge.closest('.pue-map-plaque, .pue-route-pin, .pue-poi-pin, .pue-entry-plaque'),
    ).length;
    const boxes = markers.map((el) => {
      const rects = [el, ...el.querySelectorAll('*')]
        .map((node) => node.getBoundingClientRect())
        .filter((rect) => rect.width > 0);
      return {
        label: el.getAttribute('aria-label'),
        left: Math.min(...rects.map((rect) => rect.left)),
        top: Math.min(...rects.map((rect) => rect.top)),
        right: Math.max(...rects.map((rect) => rect.right)),
        bottom: Math.max(...rects.map((rect) => rect.bottom)),
      };
    });
    const overlaps = [];
    for (let i = 0; i < boxes.length; i += 1) {
      for (let j = i + 1; j < boxes.length; j += 1) {
        const a = boxes[i];
        const b = boxes[j];
        const overlapX = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const overlapY = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (overlapX > 0.5 && overlapY > 0.5) overlaps.push(`${a.label} <> ${b.label}`);
      }
    }
    return { floating, overlaps };
  });
  expect(report.floating).toBe(0);
  expect(report.overlaps).toEqual([]);
});

test('arte do atlas substitui o desenho e mantém pontos, áreas e links de andares', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#map/place/tower');
  const details = page.getByRole('complementary', { name: 'Detalhes do destino' });
  const tower = details.locator('.im-inner').first();
  await tower.getByRole('button', { name: 'Ver o mapa do andar 3F', exact: true }).click();
  await expect(tower.locator('.atlas-point-list')).toContainText('Escape Rope');
  await expect(tower.locator('.im-map-wrap')).toHaveCount(0);
  const entrance = tower.getByRole('button', { name: 'Ver no atlas', exact: true });
  await entrance.click();
  const local = page.locator('.atlas-local');
  await expect(local.locator('.atlas-local-scene > img')).toHaveAttribute('src', /PokemonTower3F\.webp$/);
  await local.getByRole('button', { name: 'Mapa-múndi', exact: true }).click();
  await expect(local).toHaveCount(0);
  await expect(entrance).toBeFocused();
  await expect(tower.locator('.atlas-point-list')).toContainText('Escape Rope');

  await page.goto('/#map/place/forest?alfa=viridian_forest_enxame');
  const forest = details.locator('.vf-inner');
  await expect(
    forest.getByRole('button', { name: 'Ver o mapa da área Bosque Oeste' }),
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(forest.getByRole('status')).toContainText('Clareira do Enxame');
  await expect(forest.locator('.vf-map-wrap')).toHaveCount(0);
  await expect(forest.locator('.atlas-point-list').first()).toBeVisible();
  await forest.getByRole('button', { name: 'Ver no atlas', exact: true }).click();
  await expect(page).toHaveURL(/atlas=viridian_forest&alfa=viridian_forest_enxame/);
});
