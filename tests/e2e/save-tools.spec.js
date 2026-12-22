import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { mockSprites } from './sprites.js';

const fixture = JSON.parse(readFileSync(new URL('../fixtures/save.json', import.meta.url), 'utf8'));

async function importSave(page, save = fixture) {
  await page.goto('/#trainer/personalizar');
  await page.setInputFiles('[aria-label="Arquivo save do jogo PUE"]', {
    name: 'save.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(save)),
  });
  await page
    .locator('.save-import')
    .getByRole('button', { name: 'Importar e preencher o Diário' })
    .click();
  await expect(page.locator('.save-import')).toContainText('Save importado');
}

async function guidePlanner(page) {
  await page.goto('/#guide');
  await page.getByRole('tab', { name: 'Progressão' }).click();
  const planner = page.locator('#journey-planejador-talentos');
  await expect(planner.getByRole('heading', { name: 'Planejador de talentos' })).toBeVisible();
  return planner;
}

async function stored(page, key) {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key)), key);
}

test.beforeEach(async ({ page }) => {
  await mockSprites(page);
  await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

test('equipe e plano manuais legados sobrevivem à importação e podem ser restaurados', async ({
  page,
}) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => {
    if (sessionStorage.getItem('save-tools-manual')) return;
    sessionStorage.setItem('save-tools-manual', '1');
    localStorage.setItem('pokeatlas-team', '[6,9]');
    localStorage.setItem('pokeatlas-pue-talents', JSON.stringify({ folego: 1 }));
    localStorage.setItem('pokeatlas-pue-talents-level', '"20"');
  });
  await importSave(page);
  await page.goto('/#team');
  await expect(page.locator('.team-save-banner')).toContainText('Equipe do save disponível');
  await expect(page.locator('.team-slot:not(.empty)')).toHaveCount(2);
  expect(await stored(page, 'pokeatlas-team')).toEqual([6, 9]);
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Usar equipe do save' }).click();
  await expect(page.locator('.team-slot:not(.empty)')).toHaveCount(4);
  expect(await stored(page, 'pokeatlas-team-manual')).toEqual([6, 9]);
  await page.getByRole('button', { name: 'Voltar à equipe manual' }).click();
  await expect(page.locator('.team-slot:not(.empty)')).toHaveCount(2);
  expect(await stored(page, 'pokeatlas-team')).toEqual([6, 9]);

  let planner = await guidePlanner(page);
  await expect(planner.getByLabel('Nível de Fôlego', { exact: true })).toHaveText('1/3');
  await expect(planner.getByLabel('Nível de Treinador', { exact: true })).toHaveValue('20');
  await planner.getByRole('button', { name: 'Usar distribuição do save' }).click();
  await expect(planner.getByLabel('Árvore de talentos')).toHaveValue('Criador');
  await expect(planner.getByLabel('Nível de Leitura de IV', { exact: true })).toHaveText('1/3');
  await planner.getByRole('button', { name: 'Voltar ao plano manual' }).click();
  await expect(planner.getByLabel('Nível de Fôlego', { exact: true })).toHaveText('1/3');

  const changed = structuredClone(fixture);
  changed.state.party = [changed.state.party[0]];
  changed.state.party[0].species = 'Pikachu';
  changed.state.party[0].nickname = 'Raio';
  changed.state.flags.pue_talentos = { cri_iv: 2 };
  await importSave(page, changed);
  await page.goto('/#team');
  await expect(page.locator('.team-slot:not(.empty)')).toHaveCount(2);
  expect(await stored(page, 'pokeatlas-team')).toEqual([6, 9]);
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Usar equipe do save' }).click();
  await expect(page.locator('.team-slot:not(.empty)')).toHaveCount(1);
  await expect(page.locator('.team-slot').first()).toContainText('Raio');
  await page.getByRole('button', { name: 'Voltar à equipe manual' }).click();
  expect(await stored(page, 'pokeatlas-team')).toEqual([6, 9]);

  planner = await guidePlanner(page);
  await expect(planner.getByLabel('Nível de Fôlego', { exact: true })).toHaveText('1/3');
  await planner.getByRole('button', { name: 'Usar distribuição do save' }).click();
  await expect(planner.getByLabel('Nível de Leitura de IV', { exact: true })).toHaveText('2/3');
  await planner.getByRole('button', { name: 'Voltar ao plano manual' }).click();
  await expect(planner.getByLabel('Nível de Fôlego', { exact: true })).toHaveText('1/3');
  expect(errors).toEqual([]);
});

test('sem escolhas manuais o save preenche equipe e talentos e acompanha reimportações', async ({
  page,
}) => {
  await importSave(page);
  await page.goto('/#team');
  await expect(page.locator('.team-save-banner')).toContainText('Equipe do save');
  await expect(page.locator('.team-slot:not(.empty)')).toHaveCount(4);
  await page.getByRole('tab', { name: 'Ataque' }).click();
  await expect(page.getByRole('radio', { name: 'Golpes do save' })).toBeChecked();

  let planner = await guidePlanner(page);
  await expect(planner.getByLabel('Árvore de talentos')).toHaveValue('Criador');
  await expect(planner.getByLabel('Nível de Treinador', { exact: true })).toHaveValue('');
  await expect(planner.getByLabel('Já usei a redistribuição gratuita no jogo')).toBeChecked();
  await expect(planner.getByLabel('Nível de Leitura de IV', { exact: true })).toHaveText('1/3');

  const changed = structuredClone(fixture);
  changed.state.party = [changed.state.party[0]];
  changed.state.party[0].species = 'Pikachu';
  changed.state.party[0].nickname = 'Raio';
  changed.state.flags.pue_talentos = { cri_iv: 2 };
  await importSave(page, changed);
  await page.goto('/#team');
  await expect(page.locator('.team-slot:not(.empty)')).toHaveCount(1);
  await expect(page.locator('.team-slot').first()).toContainText('Raio');
  planner = await guidePlanner(page);
  await expect(planner.getByLabel('Nível de Leitura de IV', { exact: true })).toHaveText('2/3');

  await page.goto('/#trainer/creche');
  await page.getByRole('button', { name: 'Adicionar nível de Leitura de IV' }).click();
  await expect(page.getByLabel('Nível de Leitura de IV', { exact: true })).toHaveText('3/3');
  planner = await guidePlanner(page);
  await expect(planner.getByLabel('Nível de Leitura de IV', { exact: true })).toHaveText('3/3');
  await expect(planner).toContainText('Plano manual preservado');
  await importSave(page, changed);
  planner = await guidePlanner(page);
  await expect(planner.getByLabel('Nível de Leitura de IV', { exact: true })).toHaveText('3/3');
  await page.goto('/#trainer/creche');
  await page.getByRole('button', { name: 'Recomeçar do save' }).click();
  await expect(page.getByLabel('Nível de Leitura de IV', { exact: true })).toHaveText('2/3');
  await page.getByRole('button', { name: 'Voltar ao plano manual' }).click();
  await expect(page.getByLabel('Nível de Leitura de IV', { exact: true })).toHaveText('3/3');
});

test('dados reais, caixa integral, pedidos e vara do save preenchem outras áreas', async ({
  page,
}) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.setViewportSize({ width: 390, height: 844 });
  const changed = structuredClone(fixture);
  changed.state.party[0].moves2 = ['quick_attack'];
  changed.state.party[0].active_loadout = 1;
  changed.state.party[0].status = 'burn';
  changed.state.party[0].pp = 42.5;
  changed.state.party[0].pp_ups = 1;
  changed.state.box = Array.from({ length: 35 }, (_, index) => ({
    ...changed.state.box[index % 3],
    nickname: `M${index}`,
    species: index === 34 ? 'Feebas' : 'Pikachu',
  }));
  changed.state.bag.pue_vara_velha = 1;
  changed.state.bag.pue_vara_boa = 1;
  await importSave(page, changed);

  await page.goto('/#team');
  await page.getByRole('button', { name: 'Ver build de Grovyle' }).click();
  const details = page.getByRole('region', { name: 'Dados do save do Pokémon' });
  await expect(details).toContainText('Kit 2 (ativo)');
  await expect(details).toContainText('Quick Attack');
  await expect(details).toContainText('Queimadura');
  await expect(details).toContainText('42,5');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await details.getByRole('link', { name: 'Abrir no simulador' }).click();
  await expect(page.getByLabel('Pokémon A', { exact: true })).toHaveValue('253');
  await expect(page.getByLabel('Golpe de Grovyle')).toHaveValue('quick_attack');

  await page.goto('/#team');
  const picker = page.getByRole('region', { name: 'Escolher Pokémon para a equipe' });
  await picker.getByLabel('Origem dos Pokémon').selectOption('box');
  await picker.getByLabel('Buscar Pokémon para a equipe').fill('Feebas');
  await expect(picker.getByRole('button', { name: 'Adicionar Feebas à equipe' })).toBeVisible();

  await page.goto('/#trainer/equipe');
  await page.locator('.save-box summary').click();
  await expect(page.locator('.save-box .save-member')).toHaveCount(12);
  await page.getByRole('button', { name: 'Mostrar mais Pokémon da caixa' }).click();
  await expect(page.locator('.save-box .save-member')).toHaveCount(24);
  await page.getByRole('button', { name: 'Mostrar mais Pokémon da caixa' }).click();
  await expect(page.locator('.save-box .save-member')).toHaveCount(35);

  await page.goto('/#guide');
  await page.getByRole('tab', { name: 'Exploração' }).click();
  await expect(page.getByText('2 concluídos no save', { exact: false })).toBeVisible();
  await page.getByRole('searchbox', { name: /Buscar pedidos/ }).fill('potro');
  await expect(page.locator('.journey-request-done')).toHaveCount(1);
  await expect(page.locator('.journey-request-done')).toContainText('Concluído no save');

  await page.goto('/#agua');
  const rod = page.getByLabel('Filtrar pela vara que tenho');
  await expect(rod).toHaveValue('Good Rod');
  await rod.selectOption('Old Rod');
  await expect(rod).toHaveValue('Old Rod');
  expect(errors).toEqual([]);
});
