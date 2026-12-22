import { test, expect } from '@playwright/test';
import { mockSprites } from './sprites.js';

const lineup = [
  ['Charizard', 6],
  ['Blastoise', 9],
  ['Venusaur', 3],
  ['Gengar', 94],
  ['Dragonite', 149],
  ['Articuno', 144],
  ['Zapdos', 145],
  ['Moltres', 146],
  ['Mew', 151],
  ['Mewtwo', 150],
];

test.beforeEach(async ({ page }) => {
  await mockSprites(page);
  await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
});

// O herói usa a cadeia padrão de sprites (CDN PokeStats primeiro, com o CDN
// simulado a imagem ativa é sempre a primeira candidata: Scarlet/Violet
// animado). A arte local /art/<id>.png continua no pacote e é conferida no
// primeiro teste.
async function expectCurrent(page, [name, id]) {
  await expect(page.locator('.hero-pokemon-tag strong')).toHaveText(name);
  await expect(page.locator('.hero-number')).toHaveText(`#${String(id).padStart(3, '0')}`);
  await expect(page.locator('.hero-pokemon-image.is-active')).toHaveAttribute(
    'src',
    `https://assets.pokestats.gg/pokeapi/v1/anim/pokemon/versions/generation-ix/scarlet-violet/${id}.webp`,
  );
  await expect(page.getByRole('img', { name: `Sprite de ${name}` })).toHaveCount(1);
}

test('destaques giram suavemente, podem ser pausados e seguem a ordem solicitada', async ({
  page,
  request,
}) => {
  await page.clock.install();
  await page.goto('/');
  await expectCurrent(page, lineup[0]);
  for (const [, id] of lineup) {
    const response = await request.get(`/art/${id}.png`);
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('image/png');
  }
  await page.clock.fastForward(8000);
  await expectCurrent(page, lineup[1]);
  await page.getByRole('button', { name: 'Pausar rotação dos Pokémon' }).click();
  await page.clock.fastForward(24000);
  await expectCurrent(page, lineup[1]);
  // A rotação padrão usa os 6 primeiros da lista (a seleção é personalizável
  // e limitada a 6); os 10 arquivos /art/ conferidos acima seguem no pacote.
  for (const pokemon of lineup.slice(2, 6)) {
    await page.getByRole('button', { name: 'Próximo Pokémon em destaque' }).click();
    await expectCurrent(page, pokemon);
  }
  await page.getByRole('button', { name: 'Próximo Pokémon em destaque' }).click();
  await expectCurrent(page, lineup[0]);
  await page.getByRole('button', { name: 'Pokémon em destaque anterior' }).click();
  await expectCurrent(page, lineup[5]);
  await page.getByRole('button', { name: 'Retomar rotação dos Pokémon' }).click();
  await page.clock.fastForward(8000);
  await expectCurrent(page, lineup[0]);
});

test('movimento reduzido impede rotação automática, mantendo navegação no celular', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.install();
  await page.goto('/');
  await page.clock.fastForward(16000);
  await expectCurrent(page, lineup[0]);
  await expect(page.getByRole('button', { name: 'Pausar rotação dos Pokémon' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Próximo Pokémon em destaque' }).click();
  await expectCurrent(page, lineup[1]);
  await page.clock.fastForward(16000);
  await expectCurrent(page, lineup[1]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.getByRole('button', { name: 'Começar minha jornada' }).click();
  await expect(page.locator('.guide-intro')).toBeVisible();
});

test('preferência de sprites estáticos também desativa a rotação automática', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => localStorage.setItem('pokeatlas-still', 'true'));
  await page.clock.install();
  await page.goto('/');
  await page.clock.fastForward(16000);
  await expectCurrent(page, lineup[0]);
  await page.getByRole('button', { name: 'Abrir menu', exact: true }).click();
  await page.getByRole('button', { name: 'Preferências' }).click();
  await page.getByRole('checkbox', { name: 'Usar sprites estáticos' }).uncheck();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Pausar rotação dos Pokémon' })).toBeVisible();
  await page.clock.fastForward(8000);
  await expectCurrent(page, lineup[1]);
});

test('controles discretos continuam acessíveis no tema escuro e por teclado', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pokeatlas-dark', 'true'));
  await page.goto('/');
  const next = page.getByRole('button', { name: 'Próximo Pokémon em destaque' });
  await expect(next).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await next.focus();
  await expect(next).toBeFocused();
  await expect(next).toHaveCSS('outline-style', 'solid');
  await page.keyboard.press('Enter');
  await expectCurrent(page, lineup[1]);
});
