import { test, expect } from '@playwright/test';
import { mockSprites } from './sprites.js';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await mockSprites(page);
});

test('da ficha de Pecharunt à equipe, ao registro de capturas e aos favoritos', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByLabel('Buscar Pokémon').fill('#1025');
  await expect(page.locator('.pokemon-card')).toHaveCount(1);
  await page.getByRole('button', { name: 'Ver detalhes de Pecharunt' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('Fraquezas de tipo');
  await expect(dialog).toContainText('não foi confirmada');
  await dialog.getByRole('button', { name: 'Marcar como capturado' }).click();
  await dialog.getByRole('button', { name: 'Favoritar' }).click();
  await dialog.getByRole('button', { name: 'Adicionar à equipe' }).click();
  await dialog.getByRole('tab', { name: 'Onde encontrar' }).click();
  await expect(dialog).toContainText('Não há dados de encontro de Pecharunt');
  await expect(dialog.locator('.wiki-encounter')).toHaveCount(0);
  await dialog.getByRole('tab', { name: 'Golpes' }).click();
  await expect(dialog.locator('.learnset-table')).toContainText('Malignant Chain');
  await expect(dialog).toContainText('Scarlet/Violet');
  await dialog.getByRole('tab', { name: 'Melhor build' }).click();
  await expect(dialog.locator('.suggested-moves li')).toHaveCount(4);
  await dialog.getByRole('button', { name: 'Abrir no Montador de Equipe' }).click();
  await expect(page.locator('.team-slots')).toContainText('Pecharunt');
  await expect(page.locator('.team-slots img')).toHaveAttribute('src', /\/1025\.webp$/);
  const search = page.getByLabel('Buscar Pokémon para a equipe');
  for (const [id, name] of [
    [152, 'Chikorita'],
    [445, 'Garchomp'],
    [700, 'Sylveon'],
  ]) {
    await search.fill(`#${id}`);
    await page.getByRole('button', { name: `Adicionar ${name} à equipe`, exact: true }).click();
  }
  await page.reload();
  await expect(page.locator('.team-slot:not(.empty)')).toHaveCount(4);
  await page.getByRole('tab', { name: 'Defesa' }).click();
  await expect(page.locator('.type-matrix tbody tr')).toHaveCount(18);
  await page.getByRole('tab', { name: 'Montagem' }).click();
  await page.getByRole('button', { name: 'Remover Pecharunt da equipe' }).click();
  for (const source of ['favorites', 'caught']) {
    await page.getByLabel('Origem dos Pokémon').selectOption(source);
    await expect(page.locator('.team-picker-grid button')).toHaveCount(1);
    await expect(page.locator('.team-picker-grid')).toContainText('Pecharunt');
  }
  await page.getByRole('button', { name: 'Abrir menu', exact: true }).click();
  await page.getByRole('button', { name: 'Meu treinador' }).click();
  await expect(page.locator('.trainer-hero')).toContainText('1 captur');
  await page.getByRole('tab', { name: 'Estatísticas' }).click();
  await expect(page.locator('.trainer-stat-cards')).toContainText('de 1.025 capturados');
  await expect(page.locator('.type-progress li')).toHaveCount(18);
  await expect(page.locator('.type-progress li').filter({ hasText: 'Fantasma' })).toContainText(
    '1/',
  );
});

test('a ficha e o filtro de formas finais reconhecem evoluções de outras gerações', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByLabel('Buscar Pokémon').fill('#57');
  await page.getByRole('button', { name: 'Ver detalhes de Primeape' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('tab', { name: 'Evoluções' }).click();
  const evolution = dialog.locator('.evolution-line button').filter({ hasText: 'Annihilape' });
  await expect(evolution).toContainText('Rage Fist');
  await evolution.click();
  await expect(dialog.locator('h1')).toHaveText('Annihilape');
  await page.keyboard.press('Escape');

  await page.goto('/#team');
  const search = page.getByLabel('Buscar Pokémon para a equipe');
  await search.fill('#57');
  const primeape = page.getByRole('button', { name: 'Adicionar Primeape à equipe' });
  await expect(primeape).toBeVisible();
  await page.getByLabel('Origem dos Pokémon').selectOption('final');
  await expect(primeape).toHaveCount(0);
  await search.fill('#979');
  await expect(page.getByRole('button', { name: 'Adicionar Annihilape à equipe' })).toBeVisible();
});

test('batalha compara qualquer espécie da Pokédex e considera Fada', async ({ page }) => {
  await page.goto('/#tools');
  const defender = page.getByLabel('Pokémon defensor');
  await expect(defender.locator('option')).toHaveCount(1025);
  await defender.selectOption('700');
  await page.getByLabel('Tipo do golpe').selectOption('Dragon');
  await expect(page.locator('.type-result')).toContainText('Não afeta');
  await page.getByRole('tab', { name: /Comparar/ }).click();
  const a = page.getByLabel('Pokémon A', { exact: true });
  const b = page.getByLabel('Pokémon B', { exact: true });
  await expect(a.locator('option')).toHaveCount(1025);
  await expect(b.locator('option')).toHaveCount(1025);
  await a.selectOption('1025');
  await b.selectOption('445');
  await expect(page.locator('.compare-table')).toContainText('Pecharunt');
  await expect(page.locator('.compare-table')).toContainText('Garchomp');
  await expect(page.locator('.damage-result')).toHaveCount(0);
  await expect(page.locator('.damage-block').first()).toContainText('Dano indisponível');
  await a.selectOption('789');
  await expect(page.locator('.damage-block').first()).toContainText('Nenhum golpe de Cosmog');
});

test('creche mostra a forma base cadastrada no PUE e permite abrir a ficha', async ({ page }) => {
  await page.goto('/#breeding');
  const parent = page.getByRole('combobox', { name: 'Pokémon depositado', exact: true });
  await parent.selectOption('700');
  const egg = page.locator('.daycare-egg');
  await expect(egg).toContainText('Eevee');
  await parent.selectOption('25');
  await expect(egg).toContainText('Pichu');
  await egg.click();
  await expect(page.getByRole('dialog')).toContainText('Pichu');
});

test('quiz usa só capturados nacionais ou a geração selecionada, mesmo sem imagens', async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem('pokeatlas-caught', '[700, 908, 445, 1025]'));
  await page.route('https://assets.pokestats.gg/**', (route) => route.abort());
  await page.goto('/#quiz');
  const source = page.getByLabel('Pokémon do quiz');
  await expect(source).toHaveValue('all');
  await source.selectOption('caught');
  const choices = page.locator('.quiz-options');
  for (const name of ['Sylveon', 'Meowscarada', 'Garchomp', 'Pecharunt']) {
    await expect(choices).toContainText(name);
  }
  await source.selectOption('9');
  await expect(page.locator('.quiz-text-clue')).toContainText('9ª geração · Paldea');
  await page.locator('.quiz-option').first().click();
  await expect(page.locator('.quiz-reveal')).toBeVisible();
  await source.selectOption('1');
  await expect(page.locator('.quiz-reveal')).toHaveCount(0);
  await expect(page.locator('.quiz-stage img')).toHaveAttribute('src', /^\/sprites\/\d+\.png$/);
});

test('caças e registros manuais de Nuzlocke não inventam encontros no mapa', async ({ page }) => {
  await page.goto('/#shiny');
  await expect(page.locator('#shiny-pokemon option')).toHaveCount(1025);
  await page.getByLabel('Nome da caça').fill('#1025');
  await page.getByRole('button', { name: 'Iniciar caça' }).click();
  await expect(page.locator('.shiny-hunt')).toContainText('Pecharunt');
  await page.getByRole('button', { name: 'Abrir menu', exact: true }).click();
  await page.getByRole('button', { name: 'Meu treinador' }).click();
  await page.getByRole('tab', { name: 'Nuzlocke' }).click();
  const select = page.getByLabel('Primeiro encontro em Rota 1', { exact: true });
  await select.focus();
  await expect(select.locator('option')).toHaveCount(1026);
  await select.selectOption('1025');
  await expect(page.getByRole('button', { name: 'Ver Pecharunt' })).toBeVisible();
  await expect(page.getByText('Registro manual', { exact: true })).toBeVisible();
  await page.reload();
  await page.getByRole('tab', { name: 'Nuzlocke' }).click();
  await expect(select).toHaveValue('1025');
  await page.goto('/#map-pba');
  await page.getByLabel('Buscar no mapa').fill('Pecharunt');
  await expect(page.locator('.map-no-results')).toBeVisible();
});

test('mapa oficial filtra pela Pokédex sem misturar encontros do mod Coop', async ({ page }) => {
  await page.goto('/#map');
  const filter = page.getByLabel('Filtrar encontros por Pokémon');
  await expect(filter.locator('option')).toHaveCount(1026);
  await filter.selectOption('443');
  await expect(page.locator('.official-destination')).toContainText(
    'Nenhum dado de encontro disponível para Gible',
  );
  await page.getByLabel('Região do mapa').selectOption('4');
  await expect(page.locator('.official-destination h2')).toContainText('Wayward Cave');
  await expect(page.locator('.map-encounter').first()).toContainText('Gible');
  await filter.selectOption('1025');
  await expect(page.locator('.map-encounter')).toHaveCount(0);
  await page.getByRole('button', { name: 'Ver ficha de Pecharunt' }).click();
  await expect(page.getByRole('dialog')).toContainText('Pecharunt');
});

test('a busca reversa do guia encontra aprendizes de todas as gerações', async ({ page }) => {
  await page.goto('/#moves');
  await page.getByLabel('Buscar golpes').fill('Toxic');
  const card = page
    .locator('.move-card')
    .filter({ has: page.getByRole('heading', { name: 'Toxic', exact: true }) });
  await card.locator('.move-learners summary').click();
  await card.getByRole('button', { name: 'Jogos oficiais' }).click();
  await card.getByLabel('Buscar Pokémon que aprende Toxic').fill('#1025');
  const match = card.locator('.move-learners li');
  await expect(match).toHaveCount(1);
  await expect(match).toContainText('Pecharunt');
  await expect(match).toContainText('Scarlet/Violet');
  await match.getByRole('button').click();
  await expect(page.getByRole('dialog')).toContainText('Pecharunt');
});
