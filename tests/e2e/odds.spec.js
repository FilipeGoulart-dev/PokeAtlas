import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pokeatlas-onboarded', 'true'));
});

test('aba shiny calcula a chance acumulada e os marcos 50/90/99', async ({ page }) => {
  await page.goto('/#odds');
  await expect(page.getByRole('heading', { name: 'Roteiro de captura.' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Calculadora de odds' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await page.getByLabel('Encontros (tentativas)').fill('4096');
  await expect(page.locator('.odds-results')).toContainText('63,2%');
  await expect(page.locator('.odds-table')).toContainText('2.839');
  await expect(page.locator('.odds-table')).toContainText('9.431');
  await expect(page.locator('.odds-table')).toContainText('18.861');
});

test('aba pesca mostra tesouro, corrente e chance por fisgada', async ({ page }) => {
  await page.goto('/#odds/pesca');
  await expect(page.getByLabel('Zona de pesca')).toBeVisible();
  await expect(page.locator('.odds-results')).toContainText('Tesouro por fisgada');
  await expect(page.locator('.odds-results')).toContainText('7%');
  await page.getByLabel('Corrente atual (pescas seguidas na zona)').fill('20');
  await expect(page.locator('.odds-results')).toContainText('segunda rolagem ativa');
});

test('aba captura calcula a chance de uma bola e respeita espécie fora do PUE', async ({
  page,
}) => {
  await page.goto('/#odds/captura');
  await expect(page.getByLabel('Pokémon selvagem')).toHaveValue('Pikachu');
  // Taxa 190, HP cheio, Poké Ball, nível 20 → 35,2% por bola (35,18%).
  await expect(page.locator('.odds-results')).toContainText('35,2%');
  await page.getByLabel('Bola').selectOption('master_ball');
  await expect(page.locator('.odds-results')).toContainText('100%');
});

test('aba Alfa localiza o melhor campo de horda e calcula por manada', async ({ page }) => {
  await page.goto('/#odds/alfa');
  await expect(page.getByRole('tab', { name: 'Alfa' })).toHaveAttribute('aria-selected', 'true');
  // Seleção recolhida: o botão mostra a espécie atual (Wooper) e o menu
  // de pesquisa só abre ao tocar nele.
  const speciesButton = page.getByRole('button', { name: 'Espécie alvo Wooper' });
  await expect(speciesButton).toBeVisible();
  await expect(speciesButton).toHaveAttribute('aria-expanded', 'false');
  await expect(page.getByRole('combobox', { name: 'Buscar espécie alvo' })).toHaveCount(0);
  await expect(page.getByText('Único local onde Wooper pode aparecer Alfa.')).toBeVisible();
  await expect(page.locator('.odds-results').first()).toContainText('Cidade de Cerulean · Noite');
  await expect(page.locator('.odds-results').first()).toContainText('4%');
  await speciesButton.click();
  const search = page.getByRole('combobox', { name: 'Buscar espécie alvo' });
  await expect(search).toBeFocused();
  await expect(page.getByRole('listbox', { name: 'Espécie alvo' }).getByRole('option')).toHaveCount(
    41,
  );
  await expect(page.getByRole('option', { name: /Wooper/ })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await search.fill('zubat');
  await expect(page.getByRole('listbox', { name: 'Espécie alvo' }).getByRole('option')).toHaveCount(
    1,
  );
  await page.getByRole('option', { name: /Zubat/ }).click();
  await expect(page.getByRole('button', { name: 'Espécie alvo Zubat' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Espécie alvo Zubat' })).toBeFocused();
  await expect(page.getByRole('combobox', { name: 'Buscar espécie alvo' })).toHaveCount(0);
  await page.getByLabel('Horário da caça').selectOption('noite');
  await expect(page.locator('.odds-results').first()).toContainText('Rota 1 · Noite');
  await expect(page.getByText('Patrulhas reais de 3 zonas')).toBeVisible();
  await expect(page.getByText('Sono noturno:')).toBeVisible();
});

test('menu da espécie alvo: Esc e clique fora não trocam, busca vazia mantém, setas e Enter escolhem', async ({
  page,
}) => {
  await page.goto('/#odds/alfa');
  const wooperButton = page.getByRole('button', { name: 'Espécie alvo Wooper' });
  // Busca sem resultado mostra o status e não troca a espécie; Esc fecha.
  await wooperButton.click();
  const search = page.getByRole('combobox', { name: 'Buscar espécie alvo' });
  await search.fill('especie-que-nao-existe');
  await expect(page.getByText('Nenhuma espécie Alfa encontrada.')).toBeVisible();
  await expect(page.getByRole('listbox', { name: 'Espécie alvo' }).getByRole('option')).toHaveCount(
    0,
  );
  await search.press('Escape');
  await expect(page.getByRole('combobox', { name: 'Buscar espécie alvo' })).toHaveCount(0);
  await expect(wooperButton).toBeVisible();
  await expect(wooperButton).toBeFocused();
  // Pesquisa por nome + Enter escolhe (Gastly: local único, à noite).
  await wooperButton.click();
  await page.getByRole('combobox', { name: 'Buscar espécie alvo' }).fill('gastly');
  await page.getByRole('combobox', { name: 'Buscar espécie alvo' }).press('Enter');
  await expect(page.getByRole('button', { name: 'Espécie alvo Gastly' })).toBeVisible();
  await expect(page.getByText('Único local onde Gastly pode aparecer Alfa.')).toBeVisible();
  await expect(page.locator('.odds-results').first()).toContainText('Floresta de Viridian · Noite');
  // Setas navegam a partir da espécie atual (Gastly → próxima da lista).
  await page.getByRole('button', { name: 'Espécie alvo Gastly' }).click();
  const reopened = page.getByRole('combobox', { name: 'Buscar espécie alvo' });
  await reopened.press('ArrowDown');
  await reopened.press('Enter');
  await expect(page.getByRole('button', { name: 'Espécie alvo Koffing' })).toBeVisible();
  // Clique fora fecha sem trocar.
  await page.getByRole('button', { name: 'Espécie alvo Koffing' }).click();
  await expect(page.getByRole('combobox', { name: 'Buscar espécie alvo' })).toBeVisible();
  await page.locator('.odds-explain').first().click();
  await expect(page.getByRole('combobox', { name: 'Buscar espécie alvo' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Espécie alvo Koffing' })).toBeVisible();
});

test('botão Caçar de um faltante atualiza espécie, horário, checklist e rola até os controles', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const resumo = {
      versao_resumo: 1,
      importado_em: new Date().toISOString(),
      pue_version: '1.0.11',
      treinador: { nome: 'TESTE', tempo_segundos: 3600, dinheiro: 1000 },
      insignias: [],
      dex: { capturados: ['Wooper', 'Tauros'], vistos: ['Wooper', 'Tauros'] },
      equipe: [{ species: 'Wooper', level: 20, alfa: true }],
      caixa: [{ species: 'Tauros', level: 32, alfa: true }],
      pedidos_concluidos: [],
      lugares_descobertos: [],
      segredos_descobertos: [],
      talentos: {},
      mochila: { poke_ball: 11 },
      creche: null,
      relogio_jogo_minutos: 12 * 60,
      zonas_visitadas: [],
    };
    localStorage.setItem('pokeatlas-save-summary', JSON.stringify(resumo));
  });
  await page.goto('/#odds/alfa');
  await expect(page.getByText('2/41')).toBeVisible();
  await page.getByLabel('Horário da caça').selectOption('dia');
  const zubatMissing = page.locator('.alpha-missing-list li', { hasText: 'Zubat' });
  await zubatMissing.getByRole('button', { name: 'Caçar' }).click();
  const speciesButton = page.getByRole('button', { name: 'Espécie alvo Zubat' });
  await expect(speciesButton).toBeVisible();
  await expect(speciesButton).toBeInViewport();
  await expect(page.getByLabel('Horário da caça')).toHaveValue('all');
  await expect(
    page.locator('.odds-results', { hasText: 'Melhor ponto para Zubat Alfa' }),
  ).toContainText('Rota 1 · Noite');
  await expect(
    page.getByRole('heading', { name: 'Checklist de captura: Zubat Alfa' }),
  ).toBeVisible();
});

test('aba Alfa sem save convida a importar, aceita hora manual e patrulha ao vivo persiste', async ({
  page,
}) => {
  await page.goto('/#odds/alfa');
  await expect(page.getByRole('heading', { name: 'Caça Alfa personalizada' })).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Importar save em Personalizar treinador' }),
  ).toBeVisible();
  await page.getByLabel('Hora atual no jogo (HH:MM)').fill('17:30');
  await page.getByRole('button', { name: 'Usar esta hora' }).click();
  await expect(page.getByText(/agora no jogo ≈/)).toBeVisible();
  await expect(page.getByText('Tempo real até amanhecer (06:00)')).toBeVisible();
  // Checklist sem save: chances sem quantidades inventadas.
  await expect(
    page.getByText('Chance de cada bola no Alfa (sem save, sem quantidades)'),
  ).toBeVisible();
  await expect(page.getByRole('columnheader', { name: 'Você tem' })).toHaveCount(0);
  // Patrulha ao vivo: toque grande, acumulada e persistência.
  const tap = page.getByRole('button', { name: '+1 manada vista' });
  await tap.click();
  await tap.click();
  await tap.click();
  await expect(page.getByText('Chance acumulada de pelo menos 1 Alfa: 11,5%.')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Chance acumulada de pelo menos 1 Alfa: 11,5%.')).toBeVisible();
  await page.getByRole('button', { name: 'Desfazer toque' }).click();
  await expect(page.getByText('Chance acumulada de pelo menos 1 Alfa: 7,84%.')).toBeVisible();
});

test('aba Alfa com save de teste mostra coleção, janela do save e checklist da mochila', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const resumo = {
      versao_resumo: 1,
      importado_em: new Date().toISOString(),
      pue_version: '1.0.11',
      game_version: '0.8.1',
      save_gravado_em: new Date().toISOString(),
      treinador: { nome: 'TESTE', tempo_segundos: 3600, dinheiro: 1000 },
      insignias: [],
      dex: { capturados: ['Wooper', 'Tauros'], vistos: ['Wooper', 'Tauros'] },
      equipe: [{ species: 'Wooper', level: 20, alfa: true }],
      caixa: [{ species: 'Tauros', level: 32, alfa: true }],
      pedidos_concluidos: [],
      lugares_descobertos: ['route_14'],
      segredos_descobertos: [],
      talentos: {},
      mochila: { poke_ball: 11, net_ball: 3, nest_ball: 2 },
      creche: null,
      relogio_jogo_minutos: 19 * 60 + 39,
      zonas_visitadas: ['route_14', 'cerulean_city'],
    };
    localStorage.setItem('pokeatlas-save-summary', JSON.stringify(resumo));
  });
  await page.goto('/#odds/alfa');
  await expect(page.getByText('2/41')).toBeVisible();
  await expect(page.getByText('Faltantes e o melhor ponto de cada uma')).toBeVisible();
  await expect(page.getByText('destino já visitado').first()).toBeVisible();
  await expect(page.getByText(/Se estiver jogando desde a gravação do save/)).toBeVisible();
  await expect(page.getByText(/Fato do save: o jogo foi gravado às 19:39/)).toBeVisible();
  await expect(page.getByText('Bolas da sua mochila × chance no Alfa')).toBeVisible();
  await expect(page.getByRole('columnheader', { name: 'Você tem' })).toBeVisible();
  // Link do ranking abre o destino com a área destacada no mapa interno.
  await page.getByRole('link', { name: 'Ver no mapa interno' }).first().click();
  await expect(page.getByText(/Área destacada da Caça Alfa:/)).toBeVisible();
});
