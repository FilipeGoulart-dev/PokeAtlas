import { test, expect } from '@playwright/test';
import { mockSprites } from './sprites.js';

test.beforeEach(async ({ page }) => {
  await mockSprites(page);
  await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
});

async function expectReadable(page, selectors) {
  const measurements = await page.evaluate((sels) => {
    const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    function rgba(value) {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = value;
      context.fillRect(0, 0, 1, 1);
      const bytes = Array.from(context.getImageData(0, 0, 1, 1).data);
      return [...bytes.slice(0, 3), bytes[3] / 255];
    }
    const lum = (color) =>
      color
        .slice(0, 3)
        .map((x) => {
          x /= 255;
          return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
        })
        .reduce((total, x, i) => total + x * [0.2126, 0.7152, 0.0722][i], 0);
    return sels.flatMap((selector) =>
      Array.from(document.querySelectorAll(selector)).map((element) => {
        const style = getComputedStyle(element);
        const parents = [];
        for (let p = element; p; p = p.parentElement) parents.unshift(p);
        let bg = [255, 255, 255];
        for (const p of parents) {
          const c = rgba(getComputedStyle(p).backgroundColor);
          bg = bg.map((v, i) => c[i] * c[3] + v * (1 - c[3]));
        }
        const fg = rgba(style.color);
        const L = lum(fg),
          B = lum(bg);
        return {
          selector,
          text: element.textContent.trim().slice(0, 55),
          ratio: (Math.max(L, B) + 0.05) / (Math.min(L, B) + 0.05),
        };
      }),
    );
  }, selectors);
  expect(measurements.length).toBeGreaterThan(0);
  for (const m of measurements) {
    expect(m.ratio, JSON.stringify(m)).toBeGreaterThanOrEqual(4.5);
  }
}

test('PokeCriação usa dois Pokémon e calcula a herança da Creche', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Abrir menu', exact: true }).click();
  await page
    .locator('.sidebar nav')
    .getByRole('button', { name: 'PokeCriação', exact: true })
    .click();
  await expect(page).toHaveURL(/#breeding$/);
  await expect(page.getByRole('heading', { name: 'PokeCriação.' })).toBeVisible();
  const parent = page.getByRole('combobox', { name: 'Pokémon A', exact: true });
  await expect(parent).toHaveCount(1);
  await expect(page.getByLabel('Pokémon B',{exact:true})).toHaveValue('132');
  await expect(parent.locator('option[value="144"]')).toHaveCount(0);
  const tabs = page.getByRole('tablist', { name: 'Funções do PokeCriação' });
  await expect(tabs.getByRole('tab')).toHaveCount(4);
  await expect
    .poll(() =>
      tabs
        .locator('img')
        .evaluateAll((images) => images.filter((image) => image.naturalWidth >= 400).length),
    )
    .toBe(2);
  await expect(page.locator('.daycare-egg')).toContainText('Charmander');
  await page.getByLabel('Buscar Pokémon A').fill('Pikachu');
  await parent.selectOption('25');
  await expect(page.locator('.daycare-egg')).toContainText('Pichu');

  await page.getByLabel('IV A de HP', { exact: true }).fill('30');
  await page.getByLabel('Talento de qualidade').selectOption('quality1');
  await expect(page.getByRole('status')).toContainText('IVs garantidos em 31: 1');
  await page.getByRole('button', { name: 'Ver chances de herança' }).click();
  const inheritance = tabs.getByRole('tab', { name: 'Herança de IVs' });
  await expect(inheritance).toBeFocused();
  await expect(page.getByRole('tabpanel', { name: 'Herança de IVs' })).toContainText(
    'Pikachu + Ditto · Pichu · Ovos de Qualidade I',
  );
  await expect(page.locator('.daycare-stat').first()).toContainText('IV B 20');
  await page.locator('.daycare-stat').first().getByText('Distribuição dos IVs').click();
  await expect(page.getByRole('meter', { name: 'Chance de IV 31' })).toBeVisible();
  await inheritance.press('ArrowRight');
  await expect(tabs.getByRole('tab', { name: 'Planejador de ovos' })).toBeFocused();
  // A referência de grupos de ovo foi unificada à aba do Planejador.
  await expect(page.getByRole('tabpanel', { name: 'Planejador de ovos' })).toContainText(
    'pue_creche.json',
  );
  await tabs.getByRole('tab', { name: 'Planejador de ovos' }).press('ArrowRight');
  await expect(tabs.getByRole('tab', { name: 'Guia da Creche' })).toBeFocused();
  await expect(
    page.getByRole('heading', { name: 'Como funciona a Creche no PUE 1.4.0c' }),
  ).toBeVisible();
  await expect(page.getByRole('tabpanel', { name: 'Guia da Creche' })).toContainText(
    '1.280 passos',
  );
  await tabs.getByRole('tab', { name: 'Simulador' }).click();
  await expect(parent).toHaveValue('25');
  await expect(page.getByLabel('IV A de HP', { exact: true })).toHaveValue('30');
  await page.getByLabel('IV A de HP', { exact: true }).fill('32');
  await expect(page.getByRole('status')).toContainText('Preencha os doze IVs');
  await page.getByRole('button', { name: 'Restaurar exemplo' }).click();
  await expect(parent).toHaveValue('6');
  await expect(page.getByLabel('Talento de qualidade')).toHaveValue('none');
  await tabs.getByRole('tab', { name: 'Herança de IVs' }).click();
  await expect(page.locator('.daycare-stat').first()).toContainText('40%');
});

test('PokeCriação mantém contraste WCAG >= 4.5 no tema claro/escuro e layout sem overflow em 390x844', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#breeding');
  await page.locator('.breeding-page h1').waitFor();

  const selectors = [
    '.breeding-page h1',
    '.breeding-page h2',
    '.breeding-page h3',
    '.daycare-panel p',
    '.daycare-stat-title span',
    '.daycare-odds dd',
    '.daycare-stat summary',
  ];

  const tabs = page.getByRole('tablist', { name: 'Funções do PokeCriação' });
  await tabs.getByRole('tab', { name: 'Herança de IVs' }).click();
  await expectReadable(page, [
    ...selectors,
    '.daycare-tab-label strong',
    '.daycare-tab-label > span',
  ]);

  await page.getByRole('button', { name: 'Ativar tema escuro', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expectReadable(page, selectors);
  await tabs.getByRole('tab', { name: 'Guia da Creche' }).click();
  await expectReadable(page, [...selectors, '.daycare-timing dt', '.daycare-timing dd']);

  // Mobile 390x844 sem rolagem horizontal
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Abrir menu' }).click();
  await page
    .locator('.sidebar nav')
    .getByRole('button', { name: 'PokeCriação', exact: true })
    .click();
  await expect(page.getByRole('heading', { name: 'PokeCriação.' })).toBeVisible();

  for (const name of ['Simulador', 'Herança de IVs', 'Guia da Creche']) {
    await tabs.getByRole('tab', { name, exact: true }).click();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  }
});

test('mistura dos dois IVs e inglês mostram 30% e ressalvas', async ({page})=>{
  await page.addInitScript(()=>localStorage.setItem('pokeatlas-lang','en'));
  await page.goto('/#breeding');
  await expect(page.locator('html')).toHaveAttribute('lang','en');
  await expect(page.getByLabel('Pokémon B',{exact:true})).toHaveValue('132');
  await page.getByLabel('IV A HP',{exact:true}).fill('0');
  await page.getByLabel('IV B HP',{exact:true}).fill('31');
  await page.getByRole('tab',{name:'IV inheritance',exact:true}).click();
  await expect(page.locator('.daycare-stat').first()).toContainText('30%');
  await page.getByRole('tab',{name:/Daycare Guide/i}).click();
  await expect(page.getByText(/Up to five eggs wait in the queue/)).toBeVisible();
});
