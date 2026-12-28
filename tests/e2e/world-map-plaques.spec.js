import { test, expect } from '@playwright/test';

for (const width of [1440, 1024, 768, 390]) {
  test(`placas do mapa ficam distribuídas e legíveis na largura ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 950 });
    await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
    await page.goto('/#map-pba');
    await expect(page.locator('.pue-map-marker').first()).toBeAttached();
    await page.evaluate(() => document.fonts.ready);
    const collisions = await page.locator('.pue-map-marker').evaluateAll((markers) => {
      const boxes = markers.map((marker) => ({
        name: marker.getAttribute('aria-label'),
        rect: marker.getBoundingClientRect(),
      }));
      return boxes.flatMap((a, i) =>
        boxes
          .slice(i + 1)
          .filter(
            (b) =>
              a.rect.left < b.rect.right &&
              b.rect.left < a.rect.right &&
              a.rect.top < b.rect.bottom &&
              b.rect.top < a.rect.bottom,
          )
          .map((b) => `${a.name} / ${b.name}`),
      );
    });
    expect(collisions).toEqual([]);
    await expect(page.locator('.pue-map-marker.city .pue-plaque-emblem svg')).toHaveCount(
      await page.locator('.pue-map-marker.city').count(),
    );
    const leaders = page.locator('.pue-map-leaders line');
    await expect(leaders.first()).toBeAttached();
    await page.getByRole('button', { name: 'Mapa publicado', exact: true }).click();
    await expect(leaders).toHaveCount(10);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });
}

test('mapa no celular pode ser arrastado e revela destinos focados pelo teclado', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
  await page.goto('/#map-pba');
  const canvas = page.locator('.map-canvas');
  await canvas.scrollIntoViewIfNeeded();
  const rect = await canvas.boundingBox();
  const stage = page.locator('.map-transform');
  const initial = await stage.evaluate((el) => getComputedStyle(el).transform);
  await page.mouse.move(rect.x + rect.width * 0.7, rect.y + rect.height * 0.65);
  await page.mouse.down();
  await page.mouse.move(rect.x + rect.width * 0.3, rect.y + rect.height * 0.65, { steps: 6 });
  await page.mouse.up();
  await expect.poll(() => stage.evaluate((el) => getComputedStyle(el).transform)).not.toBe(initial);
  const lavender = page.getByRole('button', { name: 'Abrir LAVENDER TOWN' });
  await lavender.focus();
  await expect(lavender).toBeInViewport();
  await lavender.click();
  await expect(page.locator('.destination-panel h2')).toHaveText('Lavender Town');
  await page.getByRole('button', { name: 'Mapa-múndi', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Abrir LAVENDER TOWN' })).toBeFocused();
  const pewter = page.getByRole('button', { name: 'Abrir PEWTER CITY' });
  await pewter.focus();
  await expect(pewter).toBeFocused();
  await expect
    .poll(async () => {
      const marker = await pewter.boundingBox();
      const view = await canvas.boundingBox();
      return (
        marker.x >= view.x &&
        marker.x + marker.width <= view.x + view.width &&
        marker.y >= view.y &&
        marker.y + marker.height <= view.y + view.height
      );
    })
    .toBe(true);
  await page.keyboard.press('Enter');
  await expect(page.locator('.destination-panel h2')).toHaveText('Pewter City');
  await page.getByRole('button', { name: 'Mapa-múndi', exact: true }).click();
  await expect(pewter).toBeFocused();
  await page.getByRole('button', { name: 'Ver mapa inteiro' }).click();
  await expect
    .poll(async () => {
      const map = await page.locator('.pue-map-stage').boundingBox();
      const view = await canvas.boundingBox();
      return map.width <= view.width + 1 && map.height <= view.height + 1;
    })
    .toBe(true);
  await page.getByRole('button', { name: 'Restaurar visão' }).click();

  for (let i = 0; i < 8; i++) await page.getByRole('button', { name: 'Aproximar mapa' }).click();
  const edge = page.getByRole('button', { name: 'Abrir LAVENDER TOWN' });
  await edge.focus();
  await expect
    .poll(async () => {
      const marker = await edge.boundingBox();
      const view = await canvas.boundingBox();
      return (
        marker.x >= view.x &&
        marker.x + marker.width <= view.x + view.width &&
        marker.y >= view.y &&
        marker.y + marker.height <= view.y + view.height
      );
    })
    .toBe(true);
});

test('mapa usa toda a largura e mantém detalhes e filtros acessíveis', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 950 });
  await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
  await page.goto('/#map-pba');
  const workspace = page.locator('.map-workspace');
  const map = page.locator('.map-canvas');
  const details = page.getByRole('complementary', { name: 'Detalhes do destino' });
  await expect(map).toBeVisible();
  const workBox = await workspace.boundingBox();
  const mapBox = await map.boundingBox();
  const detailsBox = await details.boundingBox();
  expect(mapBox.width / workBox.width).toBeGreaterThan(0.95);
  expect(mapBox.width).toBeGreaterThan(1000);
  expect(detailsBox.y).toBeGreaterThan(mapBox.y + mapBox.height);

  await page.getByRole('button', { name: 'Abrir CERULEAN CITY' }).click();
  await expect(page.locator('.map-selected-destination')).toContainText('Cerulean City');
  await page.getByRole('button', { name: 'Ver Pokémon e detalhes', exact: true }).click();
  await expect(details.locator('h2')).toHaveText('Cerulean City');
  await expect(details).toBeInViewport();
  await expect(details.getByRole('button', { name: 'Ver esta etapa do guia' })).toBeVisible();

  await page.getByLabel('Filtrar pontos do mapa').selectOption('routes');
  await expect(page.locator('.pue-map-marker.city')).toHaveCount(0);
  await expect(page.locator('.pue-map-marker.route')).not.toHaveCount(0);
  await page.getByLabel('Buscar no mapa').fill('Águas da Rota 24 (nado)');
  await expect(details.locator('h2')).toHaveText('Rota 24');
  await page.getByLabel('Área de encontro no destino').selectOption('Águas da Rota 24 (nado)');
  await expect(details.locator('.map-encounter').first()).toContainText('Águas da Rota 24 (nado)');
});

test('rodinha aproxima o atlas e a arte local mostra itens das duas florestas', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
  await page.goto('/#map');
  const world = page.locator('.atlas-world');
  await world.scrollIntoViewIfNeeded();
  const box = await world.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + Math.min(160, box.height / 2));
  await page.mouse.wheel(0, -120);
  const scale = (locator, property) =>
    locator.evaluate((element, prop) => Number(element.style.getPropertyValue(prop)), property);
  await expect.poll(() => scale(world.locator('.map-transform'), '--zoom')).toBeGreaterThan(1);
  await world.locator('[data-place="viridian_forest"]').press('Enter');

  const local = page.locator('.atlas-local');
  await expect(local.locator('[data-poi="vf_pokeball"]')).toBeVisible();
  await local.getByRole('button', { name: 'Bosque Antigo', exact: true }).click();
  await expect(local.locator('[data-poi="ba_spell_tag"]')).toBeVisible();

  const view = local.getByLabel('Mapa local com zoom');
  await view.hover();
  await page.mouse.wheel(0, -120);
  await expect
    .poll(() => scale(view.locator('.atlas-local-scene'), '--map-scale'))
    .toBeGreaterThan(1);
  await page.goBack();
  await expect(local).toHaveCount(0);
  await expect(world.locator('[data-place="viridian_forest"]')).toBeFocused();
});

test('a aproximação GPS aceita cancelamento e abre só o último destino selecionado', async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
  await page.goto('/#map');
  const world = page.locator('.atlas-world');
  const pallet = world.locator('[data-place="pallet_town"]');
  const route = world.locator('[data-place="rt_24"]');
  const cue = world.locator('.atlas-gps-anchor');
  const local = world.locator('.atlas-local');

  await pallet.press('Enter');
  await expect(cue.locator('.atlas-gps-ring')).toHaveCount(2);
  await page.keyboard.press('Escape');
  await expect(cue).toHaveCount(0);
  await expect(pallet).toBeFocused();
  await expect(page).toHaveURL(/#map$/);

  await pallet.press('Enter');
  await route.press('Enter');
  await expect(local.locator('.atlas-local-scene > img')).toHaveAttribute('src', /route_24\.webp$/);
  await expect(local.locator('[data-poi="r24_tm45"]')).toBeVisible();
  await page.goBack();
  await expect(local).toHaveCount(0);
  await expect(route).toBeFocused();
});
