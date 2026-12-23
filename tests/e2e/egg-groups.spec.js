import { test, expect } from '@playwright/test';
import { mockSprites } from './sprites.js';

test.beforeEach(async ({ page }) => {
  await mockSprites(page);
  await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
});

test('aba Grupos de ovo: selo da fonte, 15 grupos e lista de espécies', async ({ page }) => {
  await page.goto('/#grupos');
  await expect(page.getByRole('heading', { name: 'PokeCriação.' })).toBeVisible();
  const tabs = page.getByRole('tablist', { name: 'Funções do PokeCriação' });
  await expect(tabs.getByRole('tab', { name: 'Grupos de ovo' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  const panel = page.getByRole('tabpanel', { name: 'Grupos de ovo' });
  await expect(panel.getByRole('heading', { name: 'Grupos de ovo' })).toBeVisible();
  // Selo honesto da fonte: pue_creche.json do PUE 1.0.11, igual ao oficial.
  await expect(panel.getByText(/pue_creche\.json/).first()).toBeVisible();
  await expect(panel.getByText(/idênticos aos oficiais \(PokeAPI\)/)).toBeVisible();
  // Regras reais da Creche (creche.gd): Ditto curinga e 1.280 passos.
  await expect(panel.getByText('Ditto, o curinga')).toBeVisible();
  await expect(panel.getByText(/1\.280 passos/)).toBeVisible();
  // Os 15 grupos, com o Monstro selecionado por padrão (81 espécies).
  await expect(panel.locator('.egg-groups-card')).toHaveCount(15);
  await expect(panel.getByText('Mostrando 81 espécies do grupo Monstro (Monster)')).toBeVisible();
  await expect(panel.locator('.egg-groups-species-card')).toHaveCount(81);
  // Campo é o maior grupo: 263 espécies.
  await panel.getByRole('button', { name: /Campo/ }).click();
  await expect(panel.getByText('Mostrando 263 espécies do grupo Campo (Field)')).toBeVisible();
  await expect(panel.locator('.egg-groups-species-card')).toHaveCount(263);
  // Grupo Ditto tem uma única espécie.
  await panel.getByRole('button', { name: /Ditto/ }).click();
  await expect(panel.getByText('Mostrando 1 espécie do grupo Ditto (Ditto)')).toBeVisible();
  await expect(panel.locator('.egg-groups-species-card')).toHaveCount(1);
});

test('busca de espécie mostra grupos, bloqueio e compatibilidade', async ({ page }) => {
  await page.goto('/#breeding/grupos');
  const panel = page.getByRole('tabpanel', { name: 'Grupos de ovo' });
  const search = panel.getByLabel('Buscar espécie pelo nome ou número');

  await search.fill('pikachu');
  await expect(panel.getByText('Pode gerar ovo na Creche.')).toBeVisible();
  await expect(panel.locator('.egg-groups-detail')).toContainText('Campo');
  await expect(panel.locator('.egg-groups-detail')).toContainText('Fada');
  await expect(panel.locator('.egg-groups-compat')).toContainText('Campo, Fada.');

  await search.fill('mewtwo');
  await expect(panel.getByText('Não gera ovo na Creche.')).toBeVisible();
  await expect(panel.locator('.egg-groups-reasons')).toContainText('lendário');

  await search.fill('nidorina');
  await expect(panel.getByText('Não gera ovo na Creche.')).toBeVisible();
  await expect(panel.locator('.egg-groups-reasons')).toContainText('grupo “Não põe ovos”');

  await search.fill('ditto');
  await expect(panel.getByText('Pode gerar ovo na Creche.')).toBeVisible();
  await expect(panel.locator('.egg-groups-compat')).toContainText(
    'todos os grupos de quem pode gerar ovo',
  );

  await search.fill('espécie-que-não-existe');
  await expect(panel.getByText('Nenhuma espécie encontrada com essa busca.')).toBeVisible();
});

test('Planejar este ovo leva ao Planejador com a espécie escolhida', async ({ page }) => {
  await page.goto('/#grupos');
  const panel = page.getByRole('tabpanel', { name: 'Grupos de ovo' });
  await panel.getByLabel('Buscar espécie pelo nome ou número').fill('pikachu');
  await panel.getByRole('button', { name: 'Planejar este ovo' }).click();
  const tabs = page.getByRole('tablist', { name: 'Funções do PokeCriação' });
  await expect(tabs.getByRole('tab', { name: 'Planejador de ovos' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
});
