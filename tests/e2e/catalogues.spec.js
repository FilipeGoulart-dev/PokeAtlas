import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
});

test('sidebar opens move catalogue with English names, Portuguese data and shared type badges', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Abrir menu', exact: true }).click();
  await page.getByRole('button', { name: 'Golpes', exact: true }).click();
  await expect(page).toHaveURL(/#moves$/);
  await expect(page.locator('.catalogue-results')).toContainText('608 golpes encontrados');
  await expect(page.locator('.move-card')).toHaveCount(24);
  await page.getByRole('button', { name: 'Mostrar mais golpes', exact: true }).click();
  await expect(page.locator('.move-card')).toHaveCount(48);
  await page.getByLabel('Buscar golpes').fill('TM24');
  await expect(page.locator('.move-card')).toHaveCount(1);
  await expect(page.locator('.move-card h2')).toHaveText('Thunderbolt');
  await expect(page.locator('.move-card .reference-portuguese-name')).toHaveText('Trovão');
  await expect(page.locator('.move-card .type-badge')).toHaveClass(/type-electric/);
  await expect(page.locator('.move-card .type-badge')).toHaveText('Elétrico');
  await expect(page.locator('.move-tm-value')).toHaveText('TM24');
  await page.getByLabel('Buscar golpes').fill('trovão');
  await expect(page.locator('.move-card h2').filter({ hasText: /^Thunder$/ })).toHaveCount(1);
  await expect(page.locator('.move-card h2').filter({ hasText: /^Thunderbolt$/ })).toHaveCount(1);
  await page.getByLabel('Tipo do golpe').selectOption('Fire');
  await expect(page.locator('.catalogue-empty')).toContainText('Nenhum resultado encontrado');
  await page.locator('.catalogue-empty').getByRole('button', { name: 'Limpar filtros' }).click();
  await page.getByRole('button', { name: 'Status', exact: true }).click();
  await page.getByLabel('Com TM indicada').check();
  await expect(page.locator('.move-card .move-category').first()).toHaveText('Status');
  await expect(page.locator('.move-card .move-tm-value').first()).toContainText('TM');
});

test('ficha de golpe mostra os atributos e abre quem aprende no PUE em tela móvel', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#moves');
  await expect(page.getByLabel('Tipo do golpe')).toHaveCount(1);
  await page.getByLabel('Buscar golpes').fill('TM24');
  const card = page.locator('.move-card').filter({
    has: page.getByRole('heading', { name: 'Thunderbolt', exact: true }),
  });
  const highlights = card.locator('.move-attributes');
  await expect(highlights).toContainText('Poder');
  await expect(highlights).toContainText('Fôlego');
  await expect(highlights).toContainText('Recarga');
  await card.getByText('Detalhes do golpe', { exact: true }).click();
  await expect(card.getByText('Precisão de acerto (base)', { exact: true })).toBeVisible();
  await card.getByText('Quem aprende', { exact: true }).click();
  await card.getByRole('searchbox', { name: 'Buscar Pokémon que aprende Thunderbolt' }).fill('#25');
  const learner = card.getByRole('button', { name: /Pikachu/ });
  await expect(learner).toContainText('TM24');
  await expect(learner).toContainText('PUE 1.4.0c');
  await learner.click();
  await expect(page.getByRole('dialog', { name: 'Detalhes de Pikachu' })).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).toBeTruthy();
});

test('items use English headings, Portuguese subtitles, local artwork, price and acquisition', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Abrir menu', exact: true }).click();
  await page.getByRole('button', { name: 'Itens', exact: true }).click();
  await expect(page.locator('.catalogue-results')).toContainText('269 itens encontrados');
  await page.getByLabel('Buscar itens').fill('Antídoto');
  await expect(page.locator('.item-card')).toHaveCount(1);
  await expect(page.locator('.item-card h2')).toHaveText('Antidote');
  await expect(page.locator('.reference-portuguese-name')).toHaveText('Antídoto');
  await expect(page.locator('.reference-description')).toContainText('envenenamento');
  await expect(page.locator('.item-art img')).toHaveAttribute(
    'src',
    /^data:image\/webp;base64,/,
  );
  await expect
    .poll(() => page.locator('.item-art img').evaluate((image) => image.naturalHeight))
    .toBeGreaterThan(30);
  await expect(page.locator('.item-price')).toContainText('100');
  await expect(page.getByText('Efeito e como obter', { exact: true })).toBeVisible();
  await expect(page.locator('.item-obtain')).toContainText('Celadon · 2º andar · itens');
  await page.getByLabel('Buscar itens').fill('master ball');
  await expect(page.locator('.item-card h2')).toHaveText('Master Ball');
  await expect(page.locator('.item-price')).toContainText('0');
  await expect(page.locator('.item-obtain')).toContainText('Captura garantida');
  await expect(page.locator('.item-card')).not.toContainText('gratuito');
});

test('catálogo do jogo inclui as 52 TMs e os itens adicionais', async ({ page }) => {
  await page.goto('/#items');
  await page.getByLabel('Categoria do item').selectOption('tm');
  await expect(page.locator('.catalogue-results')).toContainText('52 itens encontrados');
  await page.getByLabel('Buscar itens').fill('Flamethrower');
  await expect(page.locator('.item-card h2')).toHaveText('TM35 Flamethrower');
  await expect(page.locator('.item-taught-move strong')).toHaveText('Lança-Chamas');
  await expect(page.locator('.item-art img')).toHaveAttribute(
    'src',
    /^data:image\/webp;base64,/,
  );
  await page.getByLabel('Buscar itens').fill('TM48');
  await expect(page.locator('.item-card h2')).toHaveText('TM48 Skill Swap');
  await page.getByRole('button', { name: 'Limpar filtros', exact: true }).first().click();
  await page.getByLabel('Buscar itens').fill('Pokedex');
  const pokedex = page.locator('.item-card').filter({
    has: page.getByRole('heading', { name: 'Pokédex', exact: true }),
  });
  await expect(pokedex).toBeVisible();
  await expect(pokedex.locator('.item-art img')).toHaveAttribute(
    'src',
    /^data:image\/webp;base64,/,
  );
  await expect
    .poll(() => pokedex.locator('.item-art img').evaluate((image) => image.naturalWidth))
    .toBeGreaterThan(0);
  await expect(pokedex.locator('.item-art-missing')).toHaveCount(0);
  for (const [query, name] of [
    ['Flashlight', 'FLASHLIGHT'],
    ['Leftovers', 'Leftovers'],
    ['Premier Ball', 'Premier Ball'],
    ['Oran Berry', 'Oran Berry'],
    ['TM80', 'TM80 Rock Slide'],
  ]) {
    await page.getByLabel('Buscar itens').fill(query);
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
  }
  await page.getByLabel('Buscar itens').fill('item-inexistente-xyz');
  await expect(page.locator('.catalogue-empty')).toBeVisible();
});

test('catalogues work offline from external hosts, and remain usable on mobile in dark mode', async ({
  page,
}) => {
  const external = [];
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (!['localhost', '127.0.0.1'].includes(url.hostname)) {
      external.push(url.href);
      return route.abort();
    }
    return route.continue();
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  await page.goto('/#items');
  await page.getByLabel('Buscar itens').fill('poção');
  await expect(page.locator('.item-card').first()).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).toBeTruthy();
  await page.getByRole('button', { name: 'Abrir menu', exact: true }).click();
  await page.locator('.sidebar').getByRole('button', { name: 'Golpes', exact: true }).click();
  await page.getByLabel('Tipo do golpe').selectOption('Fire');
  await expect(page.locator('.catalogue-results')).toContainText('33 golpes encontrados');
  await expect(page.locator('.move-card .type-badge').first()).toHaveText('Fogo');
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).toBeTruthy();
  expect(
    external.every((url) =>
      url.startsWith('https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/'),
    ),
  ).toBe(true);
});

test('embedded item artwork does not depend on the old local sprite files', async ({ page }) => {
  // A arte dos itens do jogo é embutida (data URL WebP): mesmo com o
  // arquivo antigo do manifesto indisponível, o cartão mostra a arte.
  await page.route('**/items/antidote.png', (route) => route.abort());
  await page.goto('/#items');
  await page.getByLabel('Buscar itens').fill('antidote');
  await expect(page.locator('.item-art img')).toHaveAttribute(
    'src',
    /^data:image\/webp;base64,/,
  );
  await expect(page.locator('.item-art-missing')).toHaveCount(0);
  await expect(page.locator('.reference-description')).toContainText('envenenamento');
});

test('move details expose estimated cooldown, distinct accuracy values and current descriptions', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#moves');
  await page.getByLabel('Buscar golpes').fill('Flamethrower');
  const card = page.locator('.move-card').filter({ has: page.getByRole('heading', {name:'Flamethrower',exact:true}) });
  await expect(card.locator('.move-attributes').getByText('4 s', {exact:true})).toBeVisible();
  await card.getByText('Detalhes do golpe', {exact:true}).click();
  await expect(card.getByText('Precisão de preparo (base)', {exact:true})).toBeVisible();
  await expect(card.getByText('PP est. por uso', {exact:true})).toBeVisible();
  await page.getByLabel('Buscar golpes').fill('Fake Out');
  const fake = page.locator('.move-card').filter({has:page.getByRole('heading',{name:'Fake Out',exact:true})});
  await expect(fake.locator('.reference-description')).toContainText('5 segundos');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
});
