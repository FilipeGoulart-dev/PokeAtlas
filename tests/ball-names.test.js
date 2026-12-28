import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BALL_EN_NAME_BY_ID,
  ballBilingualName,
  ballEnglishName,
  isBallId,
  resolveBallOutputName,
} from '../src/ballNames.js';
import gameCatalogues from '../src/data/pba-game-catalogues.json' with { type: 'json' };
import { MATERIALS, RECIPES } from '../src/data/pueProfessionsData.js';

// Decisão do Filipe (28 dez 2026): nomes de TODAS as bolas de captura em
// inglês também na versão PT. Conjunto derivado dos dados: catálogo
// (category 'balls') + receitas da Mesa com sai terminado em '_ball'.
const EXPECTED_BALLS = {
  poke_ball: 'Poké Ball',
  great_ball: 'Great Ball',
  premier_ball: 'Premier Ball',
  safari_ball: 'Safari Ball',
  ultra_ball: 'Ultra Ball',
  net_ball: 'Net Ball',
  nest_ball: 'Nest Ball',
  master_ball: 'Master Ball',
  repeat_ball: 'Repeat Ball',
  heavy_ball: 'Heavy Ball',
  dusk_ball: 'Dusk Ball',
  quick_ball: 'Quick Ball',
};

test('conjunto de bolas derivado dos dados tem exatamente as 12 bolas de captura', () => {
  assert.deepEqual({ ...BALL_EN_NAME_BY_ID }, EXPECTED_BALLS);
  // smoke_ball é item de batalha (Bola de Fumaça), não bola de captura.
  assert.equal(isBallId('smoke_ball'), false);
  assert.equal(ballEnglishName('smoke_ball'), null);
  const smoke = gameCatalogues.items.find((item) => item.id === 'smoke_ball');
  if (smoke) assert.notEqual(smoke.category, 'balls');
});

test('bola em PT mostra o nome em inglês e em EN fica inalterada', () => {
  for (const [id, en] of Object.entries(EXPECTED_BALLS)) {
    assert.deepEqual(ballBilingualName(id), { pt: en, en }, id);
    assert.equal(ballEnglishName(id), en, id);
  }
});

// Mesma resolução usada por outputName() da Mesa de Profissões: os
// quatro pontos (grade, sugestões da busca, cabeçalho do resultado e
// select da calculadora de XP) leem pick(outputName(recipe)), então
// provar a resolução prova os quatro de uma vez.
const mesaOutputName = (recipe) =>
  resolveBallOutputName(recipe.sai, MATERIALS[recipe.sai]?.nome ?? recipe.saiNome);
const pick = (nome, lang) => nome?.[lang] ?? nome?.pt ?? '';

test('Mesa: bola sai com nome EN em PT e em EN; não-bola fica inalterado', () => {
  const pokeBall = RECIPES.find((recipe) => recipe.sai === 'poke_ball');
  assert.equal(pokeBall.saiNome.pt, 'Poké Bola'); // dado de origem intacto
  assert.equal(pick(mesaOutputName(pokeBall), 'pt'), 'Poké Ball');
  assert.equal(pick(mesaOutputName(pokeBall), 'en'), 'Poké Ball');

  const greatBall = RECIPES.find((recipe) => recipe.sai === 'great_ball');
  assert.equal(pick(mesaOutputName(greatBall), 'pt'), 'Great Ball');
  assert.equal(pick(mesaOutputName(greatBall), 'en'), 'Great Ball');

  for (const recipe of RECIPES.filter((r) => r.sai.endsWith('_ball'))) {
    assert.equal(pick(mesaOutputName(recipe), 'pt'), EXPECTED_BALLS[recipe.sai], recipe.id);
    assert.equal(pick(mesaOutputName(recipe), 'en'), EXPECTED_BALLS[recipe.sai], recipe.id);
  }

  const naoBola = RECIPES.find((recipe) => recipe.sai === 'alloy_plate');
  assert.equal(pick(mesaOutputName(naoBola), 'pt'), 'Liga Metálica');
  assert.equal(pick(mesaOutputName(naoBola), 'en'), 'Metal Alloy');
  assert.equal(resolveBallOutputName('alloy_plate', naoBola.saiNome), naoBola.saiNome);
  assert.equal(isBallId('alloy_plate'), false);
});

test('catálogo: portugueseName de bola é o nome EN; de não-bola não muda', () => {
  // Mesma regra aplicada na montagem de gameItems em ReferenceCatalogues.
  const cataloguePortugueseName = (item) => ballEnglishName(item.id) || item.guideNamePt || '';
  for (const item of gameCatalogues.items.filter((i) => i.category === 'balls')) {
    assert.equal(cataloguePortugueseName(item), item.name, item.id);
  }
  const netBall = gameCatalogues.items.find((item) => item.id === 'net_ball');
  assert.equal(netBall.guideNamePt, 'Poké Bola Rede'); // dado intacto
  assert.equal(cataloguePortugueseName(netBall), 'Net Ball');
  const potion = gameCatalogues.items.find((item) => item.id === 'potion');
  if (potion) assert.equal(cataloguePortugueseName(potion), potion.guideNamePt || '');
});
