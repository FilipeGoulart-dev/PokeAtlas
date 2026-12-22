import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
});

// Resolve CSS Color 4 (color-mix included) through canvas, then composite surfaces.
async function expectReadable(page, selectors) {
  const measurements = await page.evaluate((selectors) => {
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
    return selectors.flatMap((selector) =>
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
  for (const measurement of measurements)
    expect(measurement.ratio, JSON.stringify(measurement)).toBeGreaterThanOrEqual(4.5);
}

test('saved dark theme applies before the application starts, without a light background', async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem('pokeatlas-dark', 'true'));
  await page.route('**/src/main.jsx', (route) => route.abort());
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('html')).toHaveCSS('background-color', 'rgb(20, 30, 29)');
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark');
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#141e1d');
});

test('system preference is the initial theme, but explicit light choice persists', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Ativar tema claro', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'light');
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#dde5ec');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('.pokemon-card').first()).toHaveCSS(
    'background-color',
    'rgb(240, 244, 247)',
  );
});

test('dark palette keeps text readable across the Pokédex, map, guide and trainers', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('button', { name: 'Ativar tema escuro', exact: true }).click();
  await expectReadable(page, [
    '.profile-text strong',
    '.profile-text small',
    '.card-bottom h3',
    '.type-badge',
    '.search-box input',
    '.nav-link',
    '.sidebar-progress > button',
    '.results-line strong',
    '.journey-card h3',
    '.journey-card > p',
  ]);
  await page.getByRole('button', { name: 'Abrir menu', exact: true }).click();
  await page.getByRole('button', { name: 'Mapa de encontros', exact: true }).click();
  // Páginas carregam sob demanda: espera o conteúdo antes de medir.
  await page.locator('.destination-panel h2').first().waitFor();
  await expectReadable(page, [
    '.page-title h1',
    '.page-title p',
    '.destination-panel h2',
    '.map-encounter-copy > strong',
    '.map-encounter-copy > small',
    '.map-encounter-values b',
    '.region-filters select',
    '.map-disclaimer',
  ]);
  // O fundo do mapa no tema escuro é o mesmo verde-azulado de antes; hoje ele
  // é a cor de fundo do canvas do mapa (o desenho não é mais um SVG com rect).
  await expect(page.locator('.map-main .map-canvas')).toHaveCSS(
    'background-color',
    'rgb(32, 62, 64)',
  );
  await page.getByRole('button', { name: 'Abrir menu', exact: true }).click();
  await page.getByRole('button', { name: 'Guia da jornada', exact: true }).click();
  await page.locator('.guide-intro').waitFor();
  await expectReadable(page, [
    '.guide-intro strong',
    '.guide-intro p',
    '.chapter-art h2',
    '.chapter-list strong',
    '.step-list li p',
    '.beginner-tip p',
  ]);
  await page.getByRole('button', { name: 'Abrir menu', exact: true }).click();
  await page.getByRole('button', { name: 'Líderes e adversários', exact: true }).click();
  await page.locator('.trainer-card').first().waitFor();
  await expectReadable(page, [
    '.leaders-banner h3',
    '.leaders-banner p',
    '.trainer-team strong',
    '.trainer-team small',
    '.trainer-tip p',
  ]);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('light palette keeps text readable across the Pokédex and map', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  // Fundo da página no azul nevoeiro e cartão em off-white azulado (não mais
  // branco puro nem quase branco).
  await expect(page.locator('html')).toHaveCSS('background-color', 'rgb(221, 229, 236)');
  // Mede o texto corrido das superfícies novas (fundo, cartões, barra
  // lateral). Os acentos de design do tema claro (cores de tipo, laranja do
  // item ativo, valores em bronze) são pré-existentes e ficam fora desta
  // medição — no tema escuro eles são medidos pelo teste acima.
  await expectReadable(page, [
    '.profile-text strong',
    '.profile-text small',
    '.card-bottom h3',
    '.search-box input',
    '.journey-card h3',
    '.journey-card > p',
  ]);
  await page.getByRole('button', { name: 'Abrir menu', exact: true }).click();
  await page.getByRole('button', { name: 'Mapa de encontros', exact: true }).click();
  await page.locator('.destination-panel h2').first().waitFor();
  await expectReadable(page, [
    '.page-title h1',
    '.page-title p',
    '.destination-panel h2',
    '.map-encounter-copy > strong',
    '.map-encounter-copy > small',
    '.region-filters select',
  ]);
});

test('dark dialogs, encounters and mobile trainer editor use the same readable surfaces', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('button', { name: 'Ver detalhes de Bulbasaur', exact: true }).click();
  await expectReadable(page, [
    '.detail-hero h1',
    '.pokemon-description',
    '.stat strong',
    '.stat > span',
    '.primary-button',
  ]);
  await page.getByRole('tab', { name: 'Onde encontrar', exact: true }).click();
  await expectReadable(page, [
    '.wiki-encounter-name strong',
    '.wiki-level',
    '.wiki-chance',
    '.wiki-period',
    '.location-filter select',
  ]);
  await expect(page.locator('.modal-close')).toHaveCSS('background-color', 'rgb(38, 56, 49)');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Abrir menu', exact: true }).click();
  await page.getByRole('button', { name: 'Preferências', exact: true }).click();
  await expectReadable(page, ['.setting-row strong', '.setting-row small', '.danger-button']);
  await page.getByRole('button', { name: /Personalizar nome e avatar/ }).click();
  // A personalização virou a página #trainer/personalizar: espera o editor
  // carregar antes de medir (página sob demanda).
  await page.locator('.trainer-editor h2').waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  await expectReadable(page, [
    '.trainer-editor h2',
    '.trainer-preview strong',
    '.trainer-name-label',
    '.trainer-name-input',
    '.trainer-name-hint',
    '.trainer-avatar-tile > span',
    '.trainer-storage-note',
  ]);
  await expect(page.locator('.trainer-avatar-tile img').first()).toHaveCSS('filter', 'none');
  const radio = page.getByRole('radio', { name: 'Red Clássico', exact: true });
  await radio.focus();
  await page.keyboard.press('Space');
  await expect(radio).toBeChecked();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).toBeTruthy();
  // Na página de personalização não há "Cancelar": sai pelo botão de voltar.
  await page.locator('.trainer-back-button').click();
  await page.getByRole('button', { name: 'Ativar tema claro', exact: true }).click();
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'light');
});
