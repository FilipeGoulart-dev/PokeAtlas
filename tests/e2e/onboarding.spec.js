import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { mockSprites, isSpriteRequest } from './sprites.js';

const { source: encounterSource, coverage } = JSON.parse(
  readFileSync(new URL('../../src/data/game-locations.json', import.meta.url), 'utf8'),
);

test('seleciona uma skin do PUE nas boas-vindas e troca pelo editor de perfil', async ({
  page,
}) => {
  await mockSprites(page);
  await page.goto('/');
  const onboarding = page.getByTestId('welcome-onboarding');
  await onboarding.getByLabel(/Nome do treinador/).fill('Marina');
  await onboarding.getByRole('radio', { name: 'Kai PUE', exact: true }).check();
  const preview = onboarding.getByRole('img', { name: 'Avatar: Kai', exact: true });
  await expect.poll(() => preview.evaluate((image) => image.naturalWidth)).toBeGreaterThan(0);
  await onboarding.getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('button', { name: /Começar minha jornada/ }).click();
  await expect(page.locator('.trainer-profile-button img')).toHaveAttribute(
    'src',
    /pue_v1_kai_luta\.png$/,
  );
  await page.reload();
  await page.getByRole('button', { name: 'Meu treinador: Marina', exact: true }).click();
  await page.getByRole('button', { name: 'Personalizar treinador', exact: true }).click();
  const dialog = page.locator('.trainer-customize');
  await expect(dialog.getByRole('radio', { name: 'Kai PUE', exact: true })).toBeChecked();
  await dialog.getByRole('radio', { name: 'Nádia PUE', exact: true }).check();
  await dialog.getByRole('button', { name: 'Salvar perfil' }).click();
  await expect(page.locator('.trainer-profile-button img')).toHaveAttribute(
    'src',
    /pue_v1_nadia_luta\.png$/,
  );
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

test('exibe tela de boas-vindas com personalização seguida de explicação apenas no primeiro acesso', async ({
  page,
}) => {
  await mockSprites(page);
  const externalUrls = [];
  page.on('request', (req) => {
    if (isSpriteRequest(req)) return;
    const url = new URL(req.url());
    if (!['localhost', '127.0.0.1'].includes(url.hostname) && url.protocol.startsWith('http')) {
      externalUrls.push(req.url());
    }
  });

  await page.goto('/');

  // Passo 1: Tela de boas-vindas com nome e avatar e créditos do autor
  const onboarding = page.getByTestId('welcome-onboarding');
  await expect(onboarding).toBeVisible();
  await expect(onboarding.locator('.onboarding-footer')).toContainText('Filipe Goulart');
  await expect(page.getByRole('heading', { name: 'Boas-vindas ao PokéAtlas!' })).toBeVisible();
  await expect(onboarding.getByRole('radio')).toHaveCount(36);

  // Validação de nome em branco
  const nameInput = onboarding.getByLabel(/Nome do treinador/);
  await nameInput.fill('   ');
  await onboarding.getByRole('button', { name: 'Continuar' }).click();
  await expect(onboarding.getByRole('alert')).toHaveText('Digite um nome para o seu treinador.');

  // Personaliza nome e avatar
  await nameInput.fill('  Marina  ');
  await onboarding.getByRole('radio', { name: 'Leaf Clássico', exact: true }).check();
  await expect(onboarding.locator('.trainer-preview')).toContainText('Olá, Marina!');
  await expect(onboarding.locator('.trainer-preview img')).toHaveAttribute(
    'src',
    '/trainers/pue/versus/green_battle.png',
  );

  // Avança para o Passo 2: Tela de explicação do que se pode fazer no guia
  await onboarding.getByRole('button', { name: 'Continuar' }).click();
  const tourStep = page.getByTestId('onboarding-step-tour');
  await expect(tourStep).toBeVisible();
  await expect(
    page.getByRole('heading', {
      name: 'Tudo pronto, Marina! Veja o que você pode fazer aqui no guia.',
    }),
  ).toBeVisible();

  await expect(tourStep.locator('.onboarding-feature-card')).toHaveCount(6);
  await expect(tourStep).toContainText('Pokédex nacional (1.025 Pokémon)');
  await expect(tourStep).toContainText('Mapa Interativo em 2D e 3D');
  await expect(tourStep).toContainText('Guia da Jornada Passo a Passo');
  await expect(tourStep).toContainText('Líderes, Liga Pokémon e Rival');
  await expect(tourStep).toContainText('Catálogos de Golpes e Itens');
  await expect(tourStep).toContainText('Simulador de PokeCriação');

  // Pode voltar ao perfil e avançar novamente
  await tourStep.getByRole('button', { name: 'Voltar ao perfil' }).click();
  await expect(onboarding.getByLabel(/Nome do treinador/)).toHaveValue('  Marina  ');
  await onboarding.getByRole('button', { name: 'Continuar' }).click();

  // Conclui e entra no guia
  await page.getByRole('button', { name: /Começar minha jornada/ }).click();
  await expect(onboarding).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Pokédex nacional' })).toBeVisible();
  await expect(page.locator('.profile-text')).toContainText('Olá, Marina!');
  await expect(page.locator('.trainer-profile-button img')).toHaveAttribute(
    'src',
    '/trainers/pue/versus/green_battle.png',
  );
  await expect(page.locator('.sidebar-footer')).toContainText('Filipe Goulart');
  await expect(page.locator('.main-footer')).toContainText('Filipe Goulart');

  await page.getByRole('button', { name: 'Abrir menu', exact: true }).click();
  const aboutButton = page.getByRole('button', { name: 'Sobre o projeto', exact: true });
  await aboutButton.click();
  const aboutDialog = page.getByRole('dialog', { name: 'Sobre o PokéAtlas', exact: true });
  await expect(aboutDialog).toBeVisible();
  await expect(
    aboutDialog.getByText('Filipe Goularte de Andrade Resende', { exact: true }),
  ).toBeVisible();
  const encounterSummary = aboutDialog
    .getByRole('listitem')
    .filter({ hasText: encounterSource.name });
  await expect(encounterSummary).toContainText(encounterSource.fileName);
  await expect(encounterSummary).toContainText(
    coverage.encounterRecords.toLocaleString('pt-BR') +
      ' registros de encontro de ' +
      coverage.speciesWithEncounters.toLocaleString('pt-BR') +
      ' espécies em ' +
      coverage.encounterTables.toLocaleString('pt-BR') +
      ' tabelas',
  );
  await expect(aboutDialog.getByRole('link', { name: /@FilipeGoulart-dev/ })).toHaveAttribute(
    'href',
    'https://github.com/FilipeGoulart-dev',
  );
  await page.keyboard.press('Escape');
  await expect(aboutDialog).toBeHidden();
  // O botão "Sobre o projeto" fica na barra lateral, que fecha ao abrir o
  // modal; ao fechar, o foco vai para o botão do menu (sempre presente).
  await expect(page.getByRole('button', { name: 'Abrir menu', exact: true })).toBeFocused();

  // Recarrega e navega: NÃO aparece novamente após o primeiro acesso
  await page.reload();
  await expect(page.getByTestId('welcome-onboarding')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Pokédex nacional' })).toBeVisible();
  await page.goto('/#map');
  await expect(page.getByTestId('welcome-onboarding')).toHaveCount(0);
  expect(externalUrls).toEqual([]);
});

test('permite pular introdução, abrir seção direta na explicação e rever via Preferências', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByTestId('welcome-onboarding')).toBeVisible();

  await page.getByRole('button', { name: 'Pular introdução' }).click();
  await expect(page.getByTestId('welcome-onboarding')).toHaveCount(0);
  await expect(page.locator('.profile-text')).toContainText('Olá, Treinador!');

  // Recarregando continua fora da tela de boas-vindas
  await page.reload();
  await expect(page.getByTestId('welcome-onboarding')).toHaveCount(0);

  // Pode ser revista sob demanda em Preferências e pular direto para PokeCriação
  await page.getByRole('button', { name: 'Abrir menu', exact: true }).click();
  await page.getByRole('button', { name: 'Preferências', exact: true }).click();
  await page.getByRole('button', { name: 'Rever tela de boas-vindas' }).click();
  await expect(page.getByTestId('welcome-onboarding')).toBeVisible();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('button', { name: /Testar a PokeCriação/ }).click();
  await expect(page).toHaveURL(/#breeding$/);
  await expect(page.getByRole('heading', { name: 'PokeCriação.' })).toBeVisible();
});

test('boas-vindas e explicação mantêm contraste WCAG >= 4.5 (claro/escuro) e zero overflow em 390x844', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');

  const step1Selectors = [
    '.onboarding-hero-card h1',
    '.onboarding-lead',
    '.onboarding-form-card h2',
    '.onboarding-cta-btn',
    '.trainer-avatar-tile > span',
  ];
  await expectReadable(page, step1Selectors);

  await page.getByRole('button', { name: 'Ativar tema escuro', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expectReadable(page, step1Selectors);

  // Passo 2 contraste no tema escuro e claro
  await page.getByRole('button', { name: 'Continuar' }).click();
  const step2Selectors = [
    '.onboarding-tour-head h1',
    '.onboarding-feature-card h3',
    '.onboarding-feature-card p',
    '.onboarding-feature-link',
    '.onboarding-cta-btn',
  ];
  await expectReadable(page, step2Selectors);
  await page.getByRole('button', { name: 'Ativar tema claro', exact: true }).click();
  await expectReadable(page, step2Selectors);

  // Mobile 390x844 nas duas telas sem rolagem horizontal
  await page.setViewportSize({ width: 390, height: 844 });
  const overflowStep2 = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflowStep2).toBeLessThanOrEqual(0);

  await page.getByRole('button', { name: 'Voltar ao perfil' }).click();
  const overflowStep1 = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflowStep1).toBeLessThanOrEqual(0);
});
