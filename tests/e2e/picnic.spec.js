import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
  await page.route('https://assets.pokestats.gg/**', (route) => route.abort());
  await page.route('https://raw.githubusercontent.com/**', (route) => route.abort());
});

async function openPicnic(page) {
  await page.goto('/#guide');
  await page.getByRole('tab', { name: 'Exploração' }).click();
  const exploration = page.getByRole('tabpanel', { name: 'Exploração' });
  await exploration.getByRole('button', { name: 'Piquenique', exact: true }).click();
  const section = exploration.locator('#journey-piquenique');
  await expect(section.getByText('Panela vazia')).toBeVisible();
  return section;
}

test('panela interativa: o botão Ver receitas revela as tabelas de receitas e frutas', async ({
  page,
}) => {
  const section = await openPicnic(page);
  const toggle = section.locator('.picnic-recipes-reveal > button');
  await expect(toggle).toHaveText('Ver receitas');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(section.getByRole('table', { name: 'Receitas do piquenique' })).toHaveCount(0);
  await expect(section.getByRole('table', { name: 'Frutas da mesa de cozinha' })).toHaveCount(0);

  await toggle.click();
  await expect(toggle).toHaveText('Ocultar receitas');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  const recipes = section.getByRole('table', { name: 'Receitas do piquenique' });
  await expect(recipes).toBeVisible();
  await expect(recipes.locator('tbody tr')).toHaveCount(8);
  await expect(recipes).toContainText('Banquete');
  const berries = section.getByRole('table', { name: 'Frutas da mesa de cozinha' });
  await expect(berries).toBeVisible();
  await expect(berries.locator('tbody tr')).toHaveCount(13);
  await expect(berries).toContainText('Fruta Lum');
  await expect(berries).toContainText('Selvagem');
  await expect(berries).not.toContainText('Aspear');

  await section.getByRole('button', { name: 'Ocultar receitas' }).click();
  await expect(section.getByRole('table', { name: 'Receitas do piquenique' })).toHaveCount(0);
});

test('panela interativa: montar a base do Curry reconhece o prato e as vagas funcionam', async ({
  page,
}) => {
  const section = await openPicnic(page);
  const palette = section.locator('.picnic-palette');
  const result = section.locator('.picnic-result');

  // Só Arroz já é a base exata do Mingau.
  await palette.getByRole('button', { name: 'Arroz' }).click();
  await expect(result).toContainText('Mingau');
  await expect(result).toContainText('Cura imediata: 25%');

  // Arroz + Sal não é a base de nenhum prato.
  await palette.getByRole('button', { name: 'Sal' }).click();
  await expect(result).toContainText('Dessa mistura não sai nenhum prato do jogo');
  await section.getByRole('button', { name: 'Esvaziar panela' }).click();
  await expect(section.getByText('Panela vazia')).toBeVisible();

  // Arroz + Especiarias: a base exata do Curry.
  await palette.getByRole('button', { name: 'Arroz' }).click();
  await palette.getByRole('button', { name: 'Especiarias' }).click();
  await expect(result).toContainText('Curry');
  await expect(result).toContainText('Requisito: Cozinha de Campo 2');
  await expect(result).toContainText('Cura imediata: 60%');
  await expect(result).toContainText('Duração do bônus: 150 minutos');
  await expect(section.getByText('Vagas de sabor')).toBeVisible();
  await expect(section.getByText('Vagas de status')).toBeVisible();

  // Sem vaga escolhida, a fruta cai na vaga de sabor e mostra a direção.
  await palette.getByRole('button', { name: /Fruta Cheri/ }).click();
  await expect(result).toContainText('Atributos favorecidos:');
  await expect(result).toContainText('Ataque ↑');
  await expect(result).toContainText('Ataque Especial ↓');

  // Na vaga de status, uma fruta sem status é recusada com a explicação…
  await section
    .getByRole('button', { name: 'Escolher fruta para a vaga de status' })
    .first()
    .click();
  await palette.getByRole('button', { name: /Fruta Pinap/ }).click();
  await expect(section.locator('.picnic-note')).toContainText(
    'A Fruta Pinap não cobre nenhum status',
  );
  // …e uma fruta de status entra e aparece no resultado.
  await palette.getByRole('button', { name: /Fruta Pecha/ }).click();
  await expect(result).toContainText('Status cobertos:');
  await expect(result).toContainText('Envenenamento');

  // Esvaziar devolve a panela ao estado inicial.
  await section.getByRole('button', { name: 'Esvaziar panela' }).click();
  await expect(section.getByText('Panela vazia')).toBeVisible();
  await expect(result).toContainText('Monte a base de um prato');
});
