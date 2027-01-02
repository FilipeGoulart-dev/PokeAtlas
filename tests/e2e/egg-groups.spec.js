import { test, expect } from '@playwright/test';
import { mockSprites } from './sprites.js';

test.beforeEach(async ({ page }) => {
  await mockSprites(page);
  await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
});

test('rota #grupos cai no Planejador, com a referência de grupos na mesma página', async ({
  page,
}) => {
  await page.goto('/#grupos');
  await expect(page.getByRole('heading', { name: 'PokeCriação.' })).toBeVisible();
  const tabs = page.getByRole('tablist', { name: 'Funções do PokeCriação' });
  await expect(tabs.getByRole('tab')).toHaveCount(4);
  await expect(tabs.getByRole('tab', { name: 'Grupos de ovo' })).toHaveCount(0);
  await expect(tabs.getByRole('tab', { name: 'Planejador de ovos' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  const panel = page.getByRole('tabpanel', { name: 'Planejador de ovos' });
  const reference = panel.locator('#grupos-de-ovo');
  await expect(reference.getByRole('heading', { name: 'Grupos de ovo' })).toBeVisible();
  // Selo honesto da fonte: pue_creche.json do PUE 1.0.11, igual ao oficial.
  await expect(reference.getByText(/pue_creche\.json/).first()).toBeVisible();
  await expect(reference.getByText(/revalidados em 1.4.0c/)).toBeVisible();
  // Regras reais da Creche (creche.gd): Ditto curinga e 1.280 passos.
  await expect(reference.getByText('Ditto, o curinga')).toBeVisible();
  await expect(reference.getByText(/1\.280 passos/)).toBeVisible();
  // Os 15 grupos, com o Monstro selecionado por padrão (81 espécies).
  await expect(reference.locator('.egg-groups-card')).toHaveCount(15);
  await expect(
    reference.getByText('Mostrando 81 espécies do grupo Monstro (Monster)'),
  ).toBeVisible();
  await expect(reference.locator('.egg-groups-species-card')).toHaveCount(81);
  // Campo é o maior grupo: 263 espécies.
  await reference.getByRole('button', { name: /Campo/ }).click();
  await expect(reference.getByText('Mostrando 263 espécies do grupo Campo (Field)')).toBeVisible();
  await expect(reference.locator('.egg-groups-species-card')).toHaveCount(263);
  // Grupo Ditto tem uma única espécie.
  await reference.getByRole('button', { name: /Ditto/ }).click();
  await expect(reference.getByText('Mostrando 1 espécie do grupo Ditto (Ditto)')).toBeVisible();
  await expect(reference.locator('.egg-groups-species-card')).toHaveCount(1);
});

test('seletores do Planejador mostram os grupos e destacam o grupo em comum', async ({ page }) => {
  await page.goto('/#breeding/grupos');
  const tabs = page.getByRole('tablist', { name: 'Funções do PokeCriação' });
  await expect(tabs.getByRole('tab', { name: 'Planejador de ovos' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  const panel = page.getByRole('tabpanel', { name: 'Planejador de ovos' });
  const pickers = panel.locator('.egg-parent-picker');
  // Padrão: mãe Pikachu (Campo + Fada) e pai Ditto — os chips da mãe já
  // vêm destacados, porque o Ditto cobre todos os grupos dela.
  await expect(pickers.nth(0).locator('.egg-group-chip')).toHaveCount(2);
  await expect(pickers.nth(0).locator('.egg-group-chip.is-shared')).toHaveCount(2);
  await expect(pickers.nth(0)).toContainText('Campo');
  await expect(pickers.nth(0)).toContainText('Fada');
  await expect(panel.locator('.egg-result')).toContainText('Casal compatível');

  // Pai Pikachu: os dois grupos são compartilhados e ganham destaque.
  await page.getByLabel('Pokémon B', { exact: true }).selectOption('25');
  await expect(pickers.nth(1).locator('.egg-group-chip.is-shared')).toHaveCount(2);

  // Pai Charmander (Monstro + Dragão): nenhum grupo em comum, sem destaque,
  // e o veredito explica o motivo.
  await page.getByLabel('Pokémon B', { exact: true }).selectOption('4');
  await expect(pickers.nth(0).locator('.egg-group-chip.is-shared')).toHaveCount(0);
  await expect(panel.locator('.egg-result')).toContainText('Este casal não gera ovo.');
  await expect(panel.locator('.egg-result')).toContainText('não têm grupo de ovo em comum');

  // Mãe Mewtwo: o bloqueio de lendário aparece no veredito.
  await page.getByLabel('Pokémon A', { exact: true }).selectOption('150');
  await expect(panel.locator('.egg-result')).toContainText('lendário ou mítico não gera ovo');
});

test('busca global de Grupos de ovo abre a página unificada do Planejador', async ({ page }) => {
  await page.goto('/#pokedex');
  await page.getByRole('button', { name: /Buscar no PokéAtlas/ }).click();
  const input = page.getByRole('combobox', { name: /Buscar Pokémon, golpe/ });
  await input.fill('grupos de ovo');
  await page.getByRole('option', { name: /Grupos de ovo/ }).click();
  await expect(page).toHaveURL(/#breeding\/ovos/);
  const tabs = page.getByRole('tablist', { name: 'Funções do PokeCriação' });
  await expect(tabs.getByRole('tab', { name: 'Planejador de ovos' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(page.locator('#grupos-de-ovo')).toBeVisible();
});
