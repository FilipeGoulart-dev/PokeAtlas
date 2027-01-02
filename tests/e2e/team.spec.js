import { test, expect } from '@playwright/test';
import { mockSprites } from './sprites.js';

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
    // Superfícies com gradiente (ex.: o cartão de metal do treinador) não têm
    // backgroundColor sólido: a cor real atrás do texto é a do gradiente no
    // ponto ocupado pelo elemento. Sem isto, o texto escuro gravado no metal
    // claro seria medido contra o fundo escuro da página e reprovado à toa.
    function splitTopLevel(text) {
      const parts = [];
      let depth = 0,
        start = 0;
      for (let i = 0; i < text.length; i++) {
        if (text[i] === '(') depth++;
        else if (text[i] === ')') depth--;
        else if (text[i] === ',' && depth === 0) {
          parts.push(text.slice(start, i).trim());
          start = i + 1;
        }
      }
      parts.push(text.slice(start).trim());
      return parts;
    }
    function gradientColorAt(element, ancestor) {
      const image = getComputedStyle(ancestor).backgroundImage;
      if (!image || image === 'none') return null;
      const layers = splitTopLevel(image).filter((l) => l.startsWith('linear-gradient('));
      if (!layers.length) return null;
      const layer = layers[layers.length - 1];
      const tokens = splitTopLevel(layer.slice('linear-gradient('.length, -1));
      let angle = 180;
      let stopTokens = tokens;
      const first = tokens[0];
      if (/^-?\d+(\.\d+)?deg$/.test(first)) {
        angle = parseFloat(first);
        stopTokens = tokens.slice(1);
      } else if (first.startsWith('to ')) {
        angle = { 'to top': 0, 'to right': 90, 'to bottom': 180, 'to left': 270 }[first] ?? 180;
        stopTokens = tokens.slice(1);
      }
      const stops = stopTokens.map((token) => {
        const match = token.match(/^(.*?)(?:\s+(-?\d+(?:\.\d+)?)%\s*)?$/);
        return { color: rgba(match[1]), pos: match[2] === undefined ? null : parseFloat(match[2]) };
      });
      if (!stops.length) return null;
      if (stops[0].pos === null) stops[0].pos = 0;
      if (stops[stops.length - 1].pos === null) stops[stops.length - 1].pos = 100;
      for (let i = 1; i < stops.length - 1; i++) {
        if (stops[i].pos !== null) continue;
        let j = i;
        while (stops[j].pos === null) j++;
        const from = stops[i - 1].pos,
          to = stops[j].pos;
        for (let k = i; k < j; k++) stops[k].pos = from + ((to - from) * (k - i + 1)) / (j - i + 1);
      }
      const box = ancestor.getBoundingClientRect();
      const center = element.getBoundingClientRect();
      const cx = center.left + center.width / 2 - (box.left + box.width / 2);
      const cy = center.top + center.height / 2 - (box.top + box.height / 2);
      const rad = (angle * Math.PI) / 180;
      const dx = Math.sin(rad),
        dy = -Math.cos(rad);
      const length = Math.abs(box.width * dx) + Math.abs(box.height * dy) || 1;
      const pos = Math.min(1, Math.max(0, 0.5 + (cx * dx + cy * dy) / length)) * 100;
      let a = stops[0],
        b = stops[stops.length - 1];
      for (let i = 0; i < stops.length - 1; i++)
        if (pos >= stops[i].pos && pos <= stops[i + 1].pos) {
          a = stops[i];
          b = stops[i + 1];
          break;
        }
      const span = b.pos - a.pos || 1;
      const t = Math.min(1, Math.max(0, (pos - a.pos) / span));
      return a.color.map((v, i) => v + (b.color[i] - v) * t);
    }
    return selectors.flatMap((selector) =>
      Array.from(document.querySelectorAll(selector)).map((element) => {
        const style = getComputedStyle(element);
        const parents = [];
        for (let p = element; p; p = p.parentElement) parents.unshift(p);
        let bg = [255, 255, 255];
        for (const p of parents) {
          const gradient = gradientColorAt(element, p);
          if (gradient)
            bg = bg.map((v, i) => gradient[i] * gradient[3] + v * (1 - gradient[3]));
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
  for (const selector of selectors)
    expect(
      measurements.some((m) => m.selector === selector),
      `nenhum elemento: ${selector}`,
    ).toBe(true);
  const failures = measurements.filter((m) => m.ratio < 4.5);
  expect(failures, JSON.stringify(failures.slice(0, 12), null, 1)).toEqual([]);
}

test.beforeEach(async ({ page }) => {
  await mockSprites(page);
  await page.addInitScript(() => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('pokeatlas-onboarded', 'true');
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

test('monta a equipe pela ficha e pelo seletor, com análise e melhor build', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Ver detalhes de Charizard', exact: true }).click();
  await page.getByRole('tab', { name: 'Melhor build', exact: true }).click();
  await expect(page.locator('.build-summary')).toContainText('Atacante especial veloz');
  // Simulador abre na natureza coerente com o perfil veloz do Charizard.
  await expect(page.getByLabel('Natureza do simulador')).toHaveValue('timid');
  await expect(page.locator('.build-summary')).toContainText('Natureza e EVs alinhados');
  await expect(page.locator('.build-stats')).toContainText('161');
  await expect(page.locator('.suggested-moves li')).toHaveCount(4);
  // Segunda aba de golpes sugeridos (curadoria alternativa).
  await expect(page.locator('.suggested-moves-switch')).toBeAttached();
  await page.getByRole('tab', { name: 'Aba 2' }).click();
  await expect(page.locator('.suggested-moves li')).toHaveCount(4);
  await page.getByRole('tab', { name: 'Aba 1' }).click();
  await page.getByRole('tab', { name: 'Golpes', exact: true }).click();
  await expect(page.locator('.learnset-table')).toContainText('Flamethrower');
  await page.getByRole('button', { name: /Adicionar à equipe/ }).click();
  await page.getByRole('tab', { name: 'Melhor build', exact: true }).click();
  await page.getByRole('button', { name: 'Abrir no Montador de Equipe' }).click();
  await expect(page).toHaveURL(/#team$/);
  await expect(page.locator('.team-slot:not(.empty)')).toHaveCount(1);

  for (const name of ['Blastoise', 'Pikachu']) {
    await page.getByLabel('Buscar Pokémon para a equipe').fill(name);
    await page.getByRole('button', { name: `Adicionar ${name} à equipe`, exact: true }).click();
  }
  await expect(page.locator('.team-slot:not(.empty)')).toHaveCount(3);
  await expect(page.locator('.team-summary-cards')).toContainText('Elétrico');
  expect(JSON.parse(await page.evaluate(() => localStorage.getItem('pokeatlas-team')))).toEqual([
    6, 9, 25,
  ]);

  await page.getByRole('tab', { name: 'Contra líderes' }).click();
  await expect(page.locator('.matchup-card').first()).toBeVisible();
  await page.getByRole('tab', { name: 'Melhor build' }).click();
  await expect(page.locator('.team-build-detail')).toContainText('Onde treinar os EVs');

  await page.reload();
  // A restauração pós-reload depende da hidratação da página (chunk sob demanda);
  // espera determinística pela montagem do montador antes de contar os espaços.
  await page.locator('.team-slots').waitFor({ state: 'attached' });
  await expect(page.locator('.team-slot:not(.empty)')).toHaveCount(3);
  await page.getByRole('button', { name: 'Remover Pikachu da equipe' }).click();
  await expect(page.locator('.team-slot:not(.empty)')).toHaveCount(2);
});

test('cards abrem o seletor ou a build e trocam um membro sem alterar os outros', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    if (!localStorage.getItem('pokeatlas-team'))
      localStorage.setItem('pokeatlas-team', '[6,9,3,25,94]');
    localStorage.setItem('pokeatlas-favorites', '[149]');
  });
  await page.goto('/#team');
  const picker = page.getByRole('region', { name: 'Escolher Pokémon para a equipe' });
  const search = picker.getByLabel('Buscar Pokémon para a equipe');
  await page.getByRole('button', { name: 'Adicionar Pokémon no espaço 6' }).click();
  await expect(search).toBeFocused();
  await picker.getByLabel('Origem dos Pokémon').selectOption('favorites');
  await expect(picker.locator('.team-picker-grid button')).toHaveCount(1);
  await picker.getByRole('button', { name: 'Adicionar Dragonite à equipe' }).click();

  await page.getByRole('button', { name: /Cobertura ofensiva/ }).click();
  await expect(page.getByRole('tabpanel', { name: 'Ataque' })).toBeVisible();
  await page.getByRole('button', { name: /Fraquezas compartilhadas/ }).click();
  await expect(page.getByRole('tabpanel', { name: 'Defesa' })).toBeVisible();

  await page.getByRole('button', { name: 'Ver build de Pikachu' }).click();
  const build = page.getByRole('tabpanel', { name: 'Melhor build' });
  await expect(build.getByRole('tab', { name: 'Pikachu' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await build.getByRole('button', { name: 'Trocar Pikachu' }).click();
  await expect(search).toBeFocused();
  await picker.getByLabel('Origem dos Pokémon').selectOption('all');
  await search.fill('#143');
  await picker.getByRole('button', { name: 'Trocar Pikachu por Snorlax' }).click();
  await expect(build.getByRole('tab', { name: 'Snorlax' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await page.reload();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('pokeatlas-team')))).toEqual([
    6, 9, 3, 143, 94, 149,
  ]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('sugestões para completar 2.0: pool obtenível e cartão compacto que expande ao clique', async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem('pokeatlas-team', '[6,9,25]');
  });
  await page.goto('/#team');
  const section = page.locator('.teammate-suggestions');
  await expect(section.getByRole('heading', { name: /Sugestões para completar/ })).toBeVisible();
  const cards = section.locator('.suggestion-grid article');
  await expect(cards).toHaveCount(3);
  // Pool obtenível: Dialga e Magearna estão no dataset do jogo, mas não são
  // obteníveis no PUE atual — não podem aparecer como sugestão.
  await expect(section).not.toContainText('Dialga');
  await expect(section).not.toContainText('Magearna');
  await expect(section.locator('.teammate-undocumented')).toHaveCount(0);
  // O topo é de quem equilibra o time: Steelix, imune a Elétrico (fraqueza
  // compartilhada de Charizard e Blastoise), abre o ranking.
  const first = cards.first();
  await expect(first).toContainText('Steelix');
  // Cartão FECHADO (padrão): nome, tipos e UMA linha de motivo — sem os
  // detalhes (natureza, golpes, obtenção ficam escondidos).
  await expect(first.locator('.suggestion-main-reason')).toContainText('Resiste a Elétrico');
  for (const card of await cards.all()) {
    await expect(card).toHaveAttribute('aria-expanded', 'false');
    await expect(card.locator('.suggestion-details')).toHaveCount(0);
    await expect(card).not.toContainText('Natureza sugerida pelo perfil:');
  }
  await expect(page.locator('.source-note')).toContainText('obtenção documentada');
  // Clicar no cartão EXPANDE: aparecem todas as razões, golpes, natureza
  // ideal e a rota de obtenção (sempre documentada, com o portão ativo).
  await first.click();
  await expect(first).toHaveAttribute('aria-expanded', 'true');
  const details = first.locator('.suggestion-details');
  await expect(details).toContainText('Natureza sugerida pelo perfil:');
  await expect(details).toContainText('Natureza histórica de espécime ideal (resgate/NPC):');
  await expect(details).toContainText('Golpes:');
  await expect(details.locator('.suggestion-obtain')).toContainText(
    /Onde pegar:|Encontro especial:|Pesca:|Como obter:/,
  );
  // Os outros cartões seguem fechados (expansão é por cartão).
  await expect(cards.nth(1)).toHaveAttribute('aria-expanded', 'false');
  // Clicar de novo RECOLHE o cartão.
  await first.click();
  await expect(first).toHaveAttribute('aria-expanded', 'false');
  await expect(first.locator('.suggestion-details')).toHaveCount(0);
  // Reabre e usa o "Ver ficha" de dentro dos detalhes.
  await first.click();
  await expect(first).toHaveAttribute('aria-expanded', 'true');
  const firstName = await first.locator('strong').first().innerText();
  await first
    .locator('.suggestion-details')
    .getByRole('button', { name: 'Ver ficha' })
    .click();
  await expect(page.getByRole('dialog')).toContainText(firstName);
});

test('ferramentas: calculadora de tipos e estimativa de dano', async ({ page }) => {
  await page.goto('/#tools');
  await expect(page.locator('.type-result')).toContainText('×4');
  await page.getByLabel('Tipo do golpe').selectOption('Ground');
  await expect(page.locator('.type-result')).toContainText('×0');
  const tabs = page.getByRole('tablist', { name: 'Ferramentas' });
  await expect(tabs.getByRole('tab')).toHaveCount(3);
  await expect
    .poll(() =>
      tabs
        .locator('img')
        .evaluateAll((images) => images.filter((image) => image.naturalWidth > 0).length),
    )
    .toBe(5);
  await tabs.getByRole('tab', { name: 'Calculadora de tipos' }).press('ArrowRight');
  await expect(page.getByRole('tabpanel', { name: /Comparar/ })).toBeVisible();
  await expect(page.locator('.compare-table')).toContainText('129');
  await expect(page.getByLabel('Golpe de Charizard')).toHaveValue('flamethrower');
  const damage = page.locator('.damage-result').first();
  await expect(damage).toContainText('22–26 de 154 HP'); // regra de duração da 1.0.4;
  await page.getByLabel('Sol ativo').check();
  await expect(damage).toContainText('33–39 de 154 HP');
  await page.getByLabel('Sol ativo').uncheck();
  await page.getByLabel('Simular acerto crítico').first().check();
  await expect(damage).toContainText('33–39 de 154 HP');
  await page.getByLabel('HP atual (%) B').fill('50');
  await expect(damage).toContainText('33–39 de 77 HP atual (154 máx.)');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByText('Ajustes de Charizard').click();
  await expect(page.getByLabel('IV de HP').first()).toBeVisible();
  const pageWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(pageWidth).toBeLessThanOrEqual(390);
  await tabs.getByRole('tab', { name: 'Mecânicas do PUE' }).click();
  await expect(page.getByRole('heading', { name: 'Controles e esquiva' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Ver as Poké Bolas' })).toBeVisible();
});

test('simulador PUE mostra a chance por golpe e combina precisão e esquiva', async ({ page }) => {
  await page.goto('/#tools');
  await page.getByRole('tab', { name: /Comparar/ }).click();
  const left = page.getByRole('article', { name: 'Configuração do Pokémon A' });
  const right = page.getByRole('article', { name: 'Configuração do Pokémon B' });
  const move = page.getByLabel('Golpe de Charizard');
  const chance = page.locator('.pue-hit-chance').first();
  await expect(move.locator('option[value="fire_blast"]')).toHaveText('Fire Blast · 93%');
  await move.selectOption('fire_blast');
  await expect(chance).toContainText('Chance de acerto 93%');
  await left.getByText('Ajustes de Charizard').click();
  await right.getByText('Ajustes de Blastoise').click();
  await left.getByLabel('Estágio de precisão').selectOption('-1');
  await right.getByLabel('Estágio de esquiva').selectOption('1');
  await expect(chance).toContainText('Chance de acerto 52,31%');
  await right.getByLabel('Minimize', { exact: true }).check();
  await expect(chance).toContainText('Chance de acerto 36,62%');
  await left.getByLabel('Modo de mira').selectOption('manual');
  await expect(chance).toContainText('Chance de acerto 70%');
  await right.getByLabel('Identificado (Foresight)', { exact: true }).check();
  await expect(chance).toContainText('Chance de acerto 100%');
});

test('simulador PUE distingue preparo, aviso de área e recarga', async ({ page }) => {
  await page.goto('/#tools');
  await page.getByRole('tab', { name: /Comparar/ }).click();
  const attacker = page.getByRole('article', { name: 'Configuração do Pokémon A' });
  const move = page.getByLabel('Golpe de Charizard');
  const times = page.locator('.pue-move-timing').first();
  await expect(times.locator('dd')).toHaveText(['0,28 s', '4 s', '0,5 s']);
  await attacker.getByText('Ajustes de Charizard').click();
  await attacker.getByLabel('Estágio de Velocidade').selectOption('2');
  await expect(times.locator('dd')).toHaveText(['0,26 s', '4 s', '0,5 s']);
  await attacker.getByLabel('Item segurado').selectOption('quick_claw');
  await expect(times.locator('dd')).toHaveText(['0,26 s', '3,2 s', '0,4 s']);
  await move.selectOption('earthquake');
  await expect(times).toContainText('Aviso de área');
  await expect(times.locator('dd')).toHaveText(['0,3 s', '8 s', '0,4 s']);
  await move.selectOption('solar_beam');
  await page.getByLabel('Chuva ativa').check();
  await expect(times).toContainText('A chuva impede o uso deste golpe.');
});

test('simulador PUE mostra PP, fôlego e recuperação para golpes de dano e de status', async ({
  page,
}) => {
  await page.goto('/#tools');
  await page.getByRole('tab', { name: /Comparar/ }).click();
  const attacker = page.getByRole('article', { name: 'Configuração do Pokémon A' });
  const resources = page.locator('.pue-move-resources').first();
  await expect(resources.locator('dd')).toHaveText(['5', '14', '125']);
  await expect(resources).toContainText('restam 120 PP e 111 de fôlego');
  await attacker.getByText('Ajustes de Charizard').click();
  await attacker.getByLabel('PP Ups usados').selectOption('1');
  await expect(resources.locator('dd')).toHaveText(['5', '14', '150']);
  await attacker.getByLabel('PP atual').fill('60');
  await attacker.getByLabel('Fôlego atual').fill('25');
  await expect(resources).toContainText('restam 55 PP e 11 de fôlego');
  await expect(resources).toContainText('recupera 5,5/s até 55');
  await page.getByLabel('Pokémon B', { exact: true }).selectOption('150');
  await expect(resources.locator('dd')).toHaveText(['7,5', '14', '150']);
  await expect(resources).toContainText('restam 52,5 PP e 11 de fôlego');
  await attacker.getByLabel('PP atual').fill('5');
  await expect(resources).toContainText('PP insuficiente');
  await page.getByLabel('Incluir golpes de status').check();
  await page.getByLabel('Golpe de Charizard').selectOption('protect');
  await expect(resources.locator('dd')).toHaveText(['7,5', '17', '150']);
  await page.getByText('Como PP e fôlego se recuperam no PUE').click();
  await expect(page.locator('.pue-resource-guide')).toContainText('25% do PP máximo após 10 s');
});

test('quiz revela a resposta e conta a sequência', async ({ page }) => {
  await page.goto('/#quiz');
  const answer = await page.locator('.quiz-stage img').getAttribute('src');
  const id = Number(answer.match(/(\d+)\.(?:png|webp)$/)[1]);
  const names = await page.locator('.quiz-option').allTextContents();
  const pokemon = await page.evaluate(
    async (id) =>
      (await (await fetch('/src/data/pokemon.json')).json()).find((p) => p.id === id).name,
    id,
  );
  const index = names.findIndex((n) => n.endsWith(pokemon));
  await page.keyboard.press(String(index + 1));
  await expect(page.locator('.quiz-reveal')).toContainText('Acertou');
  await expect(page.locator('.quiz-streak')).toContainText('1');
  await page.keyboard.press('Enter');
  await expect(page.locator('.quiz-reveal')).toHaveCount(0);
});

test('treinador: conquistas, Nuzlocke e backup com código de transferência', async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('progress')) return;
    sessionStorage.setItem('progress', '1');
    localStorage.setItem('pokeatlas-caught', '[1,4,7]');
  });
  await page.goto('/#trainer');
  // Sem abas: a navegação do Meu Treinador é pelos cartões de ferramentas.
  await page.locator('.trainer-tool-card', { hasText: 'Conquistas' }).click();
  await expect(page.locator('.achievement-grid li.unlocked')).toHaveCount(2);
  await page.locator('.trainer-back-button').click();
  await page.locator('.trainer-tool-card', { hasText: 'Nuzlocke' }).click();
  await page.getByLabel('Primeiro encontro em Rota 1', { exact: true }).selectOption({ index: 1 });
  await page.getByLabel('Apelido do encontro em Rota 1', { exact: true }).fill('Birdie');
  await expect(page.locator('.nuzlocke-summary')).toContainText('1 encontros');

  await page.getByRole('button', { name: 'Personalizar treinador' }).click();
  await page.getByRole('button', { name: 'Copiar código' }).click();
  const code = await page.locator('.transfer-code textarea').first().inputValue();
  expect(code).toMatch(/^PKA1\./);

  await page.evaluate(() => {
    localStorage.removeItem('pokeatlas-caught');
    localStorage.removeItem('pokeatlas-nuzlocke');
  });
  await page.reload();
  await page.goto('/#trainer/personalizar');
  await page.getByRole('button', { name: 'Colar código' }).click();
  await page.getByLabel('Código de transferência').fill(code);
  await page.getByRole('button', { name: 'Ler código' }).click();
  await expect(page.locator('.backup-confirm')).toContainText('3 capturas');
  await page.getByRole('button', { name: 'Restaurar agora' }).click();
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('pokeatlas-nuzlocke')))
    .toContain('Birdie');
  expect(await page.evaluate(() => localStorage.getItem('pokeatlas-caught'))).toBe('[1,4,7]');
});

test('mapa mostra quanto falta capturar e filtra destinos completos', async ({ page }) => {
  await page.goto('/#map-pba');
  await page.getByText('Só o que falta capturar').click();
  await expect(page.locator('.destination-missing')).toContainText(/Faltam \d+ de \d+/);
  await expect(page.locator('.map-missing-badge').first()).toBeAttached();
});

for (const theme of ['light', 'dark']) {
  test(`novas páginas mantêm contraste WCAG >= 4.5 no tema ${theme}`, async ({ page }) => {
    await page.addInitScript(
      (dark) => {
        localStorage.setItem('pokeatlas-dark', dark);
        localStorage.setItem('pokeatlas-team', '[6,9,25]');
      },
      String(theme === 'dark'),
    );
    await page.goto('/#team');
    await page.locator('.team-slots').waitFor();
    await expectReadable(page, [
      '.team-slot-main strong',
      '.team-slot-role',
      '.team-summary-cards strong',
      '.team-summary-cards small',
      '.team-page .atlas-feature-tabs button',
      '.team-picker-grid strong',
      '.team-picker-grid small',
    ]);
    await page.getByRole('tab', { name: 'Defesa' }).click();
    await expectReadable(page, ['.type-matrix tbody th', '.team-matrix-name']);
    await page.getByRole('tab', { name: 'Melhor build' }).click();
    await expectReadable(page, [
      '.build-headline > span',
      '.build-role-summary',
      '.build-stats td',
      '.suggested-moves strong',
      '.suggested-moves small',
      '.build-reasons li',
      '.ev-spot-row strong',
    ]);
    await page.goto('/#tools');
    await page.getByRole('tab', { name: /Comparar/ }).click();
    await expectReadable(page, [
      '.tool-select span',
      '.compare-heads strong',
      '.compare-heads small',
      '.compare-table td b',
      '.pue-battle-flags label',
      '.pue-hit-chance span',
      '.pue-move-timing dt',
      '.pue-move-resources dt',
      '.damage-result span',
    ]);
    await page.goto('/#quiz');
    await page.locator('.quiz-option').first().waitFor();
    await expectReadable(page, ['.quiz-option', '.quiz-side article span', '.quiz-streak']);
    await page.goto('/#trainer');
    await page.locator('.trainer-tool-card', { hasText: 'Conquistas' }).click();
    await page.locator('.achievement-grid').waitFor();
    await expectReadable(page, [
      '.achievement-grid strong',
      '.achievement-grid small',
      '.trainer-hero p',
    ]);
    await page.locator('.trainer-back-button').click();
    await page.locator('.trainer-tool-card', { hasText: 'Nuzlocke' }).click();
    await expectReadable(page, [
      '.nuzlocke-intro li',
      '.nuzlocke-table tbody th strong',
      '.nuzlocke-table tbody th small',
    ]);
  });
}
