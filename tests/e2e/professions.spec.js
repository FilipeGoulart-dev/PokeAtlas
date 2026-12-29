import { test, expect } from '@playwright/test';
import { MATERIALS, RECIPES } from '../../src/data/pueProfessionsData.js';
import { externalById, flattenRequirements } from '../../src/professions.js';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
  await page.route('https://assets.pokestats.gg/**', (route) => route.abort());
});

test('página Profissões: guia rápido, 8 cartões e Mesa', async ({ page }) => {
  await page.goto('/#profissoes');
  await expect(page.getByRole('heading', { name: 'Profissões', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Guia rápido: como funciona' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'As 8 profissões' })).toBeVisible();
  await expect(page.locator('.prof-card')).toHaveCount(8);
  // Mesa: um item fabricável já vem selecionado e a lista plana aparece.
  await expect(page.getByRole('heading', { name: 'Mesa de Profissões' })).toBeVisible();
  await expect(page.locator('.prof-flat-row').first()).toBeVisible();
  // Busca com autocomplete lista itens fabricáveis.
  await page.getByLabel('Buscar item fabricável pelo nome').fill('a');
  await expect(page.locator('.prof-suggestions li').first()).toBeVisible();
  // Subtítulo da sugestão: só o nível requerido, sem o nome da profissão.
  await expect(page.locator('.prof-suggestions li small').first()).toHaveText(/^Nível \d+$/);
  await page.locator('.prof-suggestions li button').first().click();
  await expect(page.locator('.prof-flat-row').first()).toBeVisible();
  // Calculadora de XP e textos de apoio.
  await expect(page.getByRole('heading', { name: 'Calculadora de XP' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Encomendas diárias' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'O Fornecedor' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Duplas recomendadas' })).toBeVisible();
  await expect(page.locator('.prof-duo-card')).toHaveCount(4);
});

test('grade navegável filtra por profissão, seleciona item e busca vazia lista tudo', async ({
  page,
}) => {
  await page.goto('/#profissoes');
  await expect(page.getByRole('heading', { name: 'Navegar pelos itens' })).toBeVisible();
  // Sem filtro, a grade mostra todas as 92 receitas.
  await expect(page.locator('.prof-browse-card')).toHaveCount(92);
  // Subtítulo do cartão: só "Nível N" embaixo do nome do item,
  // sem "Profissão · Nível" (a profissão fica nos chips/cores/selos).
  const subtitles = await page.locator('.prof-browse-card small').allInnerTexts();
  expect(subtitles).toHaveLength(92);
  for (const text of subtitles) expect(text.trim()).toMatch(/^Nível \d+$/);
  // Nenhum dos 92 cartões fica sem nome de item (as saídas finais, como as
  // Pokébolas, não estão em MATERIALS e vêm de recipe.saiNome).
  const browseNames = await page.locator('.prof-browse-name').allInnerTexts();
  expect(browseNames).toHaveLength(92);
  for (const name of browseNames) expect(name.trim().length).toBeGreaterThan(0);
  const cardByName = (name) =>
    page.locator('.prof-browse-card').filter({ has: page.getByText(name, { exact: true }) });
  // Bolas de captura usam o nome em inglês também no PT (decisão do
  // Filipe, 28 dez 2026): poke_ball -> "Poké Ball", great_ball ->
  // "Great Ball", quick_ball -> "Quick Ball".
  await expect(cardByName('Poké Ball').locator('small')).toHaveText('Nível 1');
  await expect(cardByName('Great Ball').locator('small')).toHaveText('Nível 8');
  await expect(cardByName('Quick Ball').locator('small')).toHaveText('Nível 34');
  await expect(cardByName('Liga Metálica').locator('small')).toHaveText('Nível 10');
  await expect(cardByName('Extrato de Ervas').locator('small')).toHaveText('Nível 12');
  await expect(cardByName('Gema Lapidada').locator('small')).toHaveText('Nível 16');
  // O nome PT antigo segue como apelido oculto da busca: digitar
  // "Poké Bola" encontra a receita, exibida como "Poké Ball".
  const aliasSearch = page.getByLabel('Buscar item fabricável pelo nome');
  await aliasSearch.fill('Poké Bola');
  await expect(page.locator('.prof-suggestions li strong').first()).toHaveText('Poké Ball');
  await aliasSearch.fill('');
  await aliasSearch.press('Escape');
  await expect(page.locator('.prof-browse-card small', { hasText: '·' })).toHaveCount(0);
  await expect(page.locator('.prof-browse-card small', { hasText: 'Técnico' })).toHaveCount(0);
  // Chip de Culinária reduz a grade às 5 receitas dela.
  await page.locator('.prof-chip', { hasText: 'Culinária' }).click();
  await expect(page.locator('.prof-browse-card')).toHaveCount(5);
  // Clicar num cartão atualiza o cabeçalho do resultado para aquele item.
  const firstCard = page.locator('.prof-browse-card').first();
  const itemName = (await firstCard.locator('.prof-browse-name').innerText()).trim();
  await firstCard.click();
  // Com os dados reais da Coleta por área, o detalhe da área usa a mesma
  // classe de cabeçalho; o da Mesa é o primeiro do DOM.
  await expect(page.locator('.prof-result-head h3').first()).toHaveText(itemName);
  await expect(firstCard).toHaveClass(/is-selected/);
  // Focar a busca com o campo vazio abre a lista com todas as receitas.
  const search = page.getByLabel('Buscar item fabricável pelo nome');
  await search.fill('');
  await search.click();
  await expect(page.locator('.prof-suggestions li').first()).toBeVisible();
  await expect(page.locator('.prof-suggestions li')).toHaveCount(92);
});

test('Minhas profissões persiste no localStorage e marca as etapas', async ({ page }) => {
  await page.goto('/#profissoes');
  await page.locator('.prof-mine-slot select').first().selectOption({ index: 1 });
  await page.locator('.prof-mine-slot input').first().fill('50');
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('pokeatlas-professions-mine')))
    .toContain('"level":50');
  await page.reload();
  await expect(page.locator('.prof-mine-slot input').first()).toHaveValue('50');
});

test('Coleta por área: título, texto honesto e grade clicável quando há dados', async ({
  page,
}) => {
  await page.goto('/#profissoes');
  await expect(page.getByRole('heading', { name: 'Coleta por área' })).toBeVisible({
    timeout: 30000,
  });
  // Texto honesto: os materiais PODEM aparecer, sem promessa de presença, e a
  // recarga é de 12 minutos jogados. Nada de travessão no texto da seção.
  const sectionText = await page.locator('.prof-page').innerText();
  expect(sectionText).toContain('podem aparecer');
  expect(sectionText).toContain('12 minutos jogados');
  expect(sectionText).not.toContain('—');
  const cards = page.locator('.coleta-card');
  const count = await cards.count();
  if (count > 0) {
    // Com o dataset do back-end, clicar numa área abre o detalhe dela com os
    // materiais possíveis, cada um com nome e nível.
    await cards.first().click();
    await expect(page.locator('.coleta-detail')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Materiais que podem aparecer' })).toBeVisible();
    const firstRow = page.locator('.coleta-detail .prof-flat-row').first();
    await expect(firstRow).toBeVisible();
    await expect(firstRow.locator('.prof-flat-name strong')).not.toHaveText('');
    await expect(firstRow).toContainText(/Nível \d+/);
  } else {
    // Sem o dataset ainda, a página avisa que a lista está sendo preparada.
    await expect(page.getByText(/lista de áreas desta versão está sendo preparada/)).toBeVisible();
  }
});

test('nav lateral leva às Profissões', async ({ page }) => {
  await page.goto('/#pokedex');
  await page.getByRole('button', { name: 'Abrir menu', exact: true }).click();
  await page.getByRole('button', { name: /Profissões/ }).click();
  await expect(page).toHaveURL(/#profissoes/);
  await expect(page.getByRole('heading', { name: 'Profissões', exact: true })).toBeVisible();
});

test('busca global encontra a página de Profissões', async ({ page }) => {
  await page.goto('/#pokedex');
  await page.getByRole('button', { name: /Buscar no PokéAtlas/ }).click();
  const input = page.getByRole('combobox', { name: /Buscar Pokémon, golpe/ });
  await input.fill('mesa de profissões');
  await page.getByRole('option', { name: /Profissões/ }).click();
  await expect(page).toHaveURL(/#profissoes/);
});
test('as 19 receitas com ingredientes externos exibem nomes e quantidades em PT e EN', async ({
  page,
}) => {
  const recipes = RECIPES.map((recipe) => ({
    recipe,
    rows: flattenRequirements(recipe.id, 1),
  })).filter(({ rows }) => rows.some((row) => row.kind === 'external'));
  expect(recipes).toHaveLength(19);
  for (const lang of ['pt', 'en']) {
    await page.goto('/#profissoes/mesa');
    await page.evaluate((lang) => localStorage.setItem('pokeatlas-lang', lang), lang);
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', lang === 'en' ? 'en' : 'pt-BR');
    const recipeTitle = page.locator('.prof-result-head h3').first();
    const rows = page.locator('.prof-page .prof-flat-list').first().locator('.prof-flat-row');
    for (const { recipe, rows: requirements } of recipes) {
      const name = (MATERIALS[recipe.sai]?.nome ?? recipe.saiNome)[lang];
      await page.locator('.prof-browse-name').getByText(name, { exact: true }).click();
      await expect(recipeTitle).toHaveText(name);
      for (const item of requirements.filter(
        (row) => row.kind === 'external' || recipe.sai === 'bento_atk',
      )) {
        const expected = (MATERIALS[item.materialId] ?? externalById[item.materialId]).nome[lang];
        const row = rows.filter({ has: page.getByText(expected, { exact: true }) });
        await expect(row.locator('.prof-flat-name strong')).toHaveText(expected);
        await expect(row.locator('.prof-flat-qty')).toHaveText('×' + item.qty);
      }
    }
  }
});

test('atalhos de profissões preservam a rota e focalizam as seções em PT/EN', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const lang of ['pt', 'en']) {
    await page.setViewportSize(
      lang === 'pt' ? { width: 1366, height: 768 } : { width: 390, height: 844 },
    );
    await page.goto('/#profissoes');
    await page.evaluate((lang) => localStorage.setItem('pokeatlas-lang', lang), lang);
    await page.reload();
    const links = page.locator('.prof-shortcuts a');
    const names =
      lang === 'pt'
        ? ['Mesa de Profissões', 'Minhas profissões', 'Coleta por área', 'Como funciona']
        : ['Professions Workbench', 'My professions', 'Gathering by area', 'How it works'];
    await expect(links).toHaveText(names);
    for (const [index, section] of ['mesa', 'minhas', 'coleta', 'guia'].entries()) {
      await links.nth(index).focus();
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(new RegExp('#profissoes/' + section + '$'));
      await expect(page.locator('[id="profissoes/' + section + '"]')).toBeFocused();
    }
    const columns = await page
      .locator('.prof-guide-grid')
      .evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);
    expect(columns).toBe(lang === 'pt' ? 3 : 1);
    await page.reload();
    await expect(page.locator('[id="profissoes/guia"]')).toBeFocused();
  }
});
