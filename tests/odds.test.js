import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BALLS,
  alphaCatchRate,
  SHINY_BASE,
  attemptsFor,
  ballMultiplier,
  bandChances,
  captureChance,
  captureLevelMultiplier,
  cumulativeChance,
  fishingCastsFor,
  fishingCumulative,
  fishingPerCast,
  rareWeightMultiplier,
  shinyChancePerEncounter,
} from '../src/odds.js';
import catchRates from '../src/data/pue-catch-rates.json' with { type: 'json' };
import fishing from '../src/data/pue-fishing.json' with { type: 'json' };

const close = (actual, expected, epsilon = 1e-9) =>
  assert.ok(Math.abs(actual - expected) < epsilon, `${actual} ≈ ${expected}`);

test('shiny base do PUE é 1/4096 e a acumulada bate com a conta manual', () => {
  assert.equal(SHINY_BASE, 1 / 4096);
  // 1 - (4095/4096)^1000 e 1 - (4095/4096)^4096, calculados à mão.
  close(cumulativeChance(SHINY_BASE, 1000), 0.21664588585949446);
  close(cumulativeChance(SHINY_BASE, 4096), 0.6321654705556539);
  assert.equal(cumulativeChance(SHINY_BASE, 0), 0);
});

test('encontros para 50%, 90% e 99% de chance acumulada shiny', () => {
  // ceil(ln(1-alvo) / ln(4095/4096)).
  assert.equal(attemptsFor(SHINY_BASE, 0.5), 2839);
  assert.equal(attemptsFor(SHINY_BASE, 0.9), 9431);
  assert.equal(attemptsFor(SHINY_BASE, 0.99), 18861);
  assert.ok(cumulativeChance(SHINY_BASE, 2839) >= 0.5);
  assert.ok(cumulativeChance(SHINY_BASE, 2838) < 0.5);
});

test('segunda rolagem shiny dobra (quase) a chance por peixe', () => {
  close(shinyChancePerEncounter(1), 1 / 4096);
  // 1 - (4095/4096)^2.
  close(shinyChancePerEncounter(2), 0.0004882216453552246);
});

test('corrente bonifica o peso dos raros em degraus de 5, até 2×', () => {
  // mult = 1 + min(1, 0.15 * floor(corrente / 5)) — pesca.gd, _sortear.
  assert.equal(rareWeightMultiplier(0), 1);
  assert.equal(rareWeightMultiplier(4), 1);
  close(rareWeightMultiplier(5), 1.15);
  close(rareWeightMultiplier(20), 1.6);
  close(rareWeightMultiplier(34), 1.9);
  assert.equal(rareWeightMultiplier(35), 2);
  assert.equal(rareWeightMultiplier(500), 2);
});

const FAIXA = [
  { especie: 'Comum', raridade: 'comum', chance_na_faixa_pct: 90 },
  { especie: 'Raro', raridade: 'raro', chance_na_faixa_pct: 10 },
];

test('peso na faixa com e sem corrente', () => {
  close(bandChances(FAIXA, 0)[1].chanceNaFaixa, 0.1);
  // Corrente 35: raro pesa 20 contra 90 do comum → 20/110.
  close(bandChances(FAIXA, 35)[1].chanceNaFaixa, 20 / 110);
  // Comum não é bonificado: a soma das chances continua 1.
  close(
    bandChances(FAIXA, 35).reduce((sum, entry) => sum + entry.chanceNaFaixa, 0),
    1,
  );
});

test('chance por fisgada desconta os 7% de tesouro', () => {
  // 0.93 * 10% na faixa = 9,3% por fisgada sorteada.
  close(fishingPerCast({ entries: FAIXA, species: 'Raro', chain: 0 }), 0.093);
  // Shiny qualquer: 0.93/4096; com corrente 20, segunda rolagem.
  close(fishingPerCast({ entries: FAIXA, chain: 0, target: 'shiny' }), 0.93 / 4096);
  close(
    fishingPerCast({ entries: FAIXA, chain: 20, target: 'shiny' }),
    0.93 * 0.0004882216453552246,
  );
  // Shiny da espécie: espécie por fisgada × shiny por peixe.
  close(
    fishingPerCast({ entries: FAIXA, species: 'Raro', chain: 0, target: 'species-shiny' }),
    0.093 / 4096,
  );
});

test('acumulada da pesca simula a corrente subindo a cada fisgada', () => {
  // 5 fisgadas a 9,3% (corrente 0–4), depois o bônus de 1,15× entra:
  // conferido à mão, 10 fisgadas ≈ 64,82% e o 50% cai na 7ª fisgada.
  close(
    fishingCumulative({ entries: FAIXA, species: 'Raro', chain: 0, casts: 10 }),
    0.6482330462630179,
  );
  assert.equal(fishingCastsFor({ entries: FAIXA, species: 'Raro', chain: 0 }, 0.5), 7);
  // Shiny pescando sem escapar: a segunda rolagem a partir da corrente 20
  // encurta a caça em relação aos 2.839 encontros do mapa.
  assert.equal(fishingCastsFor({ entries: FAIXA, chain: 0, target: 'shiny' }, 0.5), 1537);
});

test('captura reproduz o capture.gd (a, balanço e chance final)', () => {
  // Taxa 45 (Bulbasaur), HP cheio, Poké Ball, nível 20: a = 45/3 = 15,
  // shake = floor(65536 / (255/15)^0.1875)/65536, chance = shake^4.
  const base = captureChance({ catchRate: 45, hpPercent: 100, ballId: 'poke_ball', level: 20 });
  close(base.a, 15);
  close(base.shake, 0.5878753662109375);
  close(base.chance, 0.11943759481833335);
  // Dormindo multiplica a por 2,5.
  const asleep = captureChance({
    catchRate: 45,
    hpPercent: 100,
    ballId: 'poke_ball',
    status: 'sleep',
    level: 20,
  });
  close(asleep.a, 37.5);
  close(asleep.chance, 0.23746887762540736);
  // Lendário (taxa 3) com 1% de HP, Ultra Ball e dormindo: a = 14,9.
  const legendary = captureChance({
    catchRate: 3,
    hpPercent: 1,
    ballId: 'ultra_ball',
    status: 'sleep',
    level: 70,
  });
  close(legendary.a, 14.9);
  close(legendary.chance, 0.11884348684231756);
  // Pikachu (taxa 190) de HP cheio numa Poké Ball.
  close(
    captureChance({ catchRate: 190, hpPercent: 100, ballId: 'poke_ball', level: 20 }).chance,
    0.35181694524983903,
  );
});

test('bônus de nível baixo, Net/Nest Ball e Master Ball', () => {
  // level_mult: abaixo de 20, (30 - nível) / 10; de 20 em diante, 1.
  close(captureLevelMultiplier(5), 2.5);
  close(captureLevelMultiplier(19), 1.1);
  assert.equal(captureLevelMultiplier(20), 1);
  const net = BALLS.find((ball) => ball.id === 'net_ball');
  assert.equal(ballMultiplier(net, { types: ['Water'] }), 3);
  assert.equal(ballMultiplier(net, { types: ['Electric'] }), 1);
  const nest = BALLS.find((ball) => ball.id === 'nest_ball');
  close(ballMultiplier(nest, { level: 5 }), 3.5);
  assert.equal(ballMultiplier(nest, { level: 40 }), 1);
  const master = captureChance({ catchRate: 3, hpPercent: 100, ballId: 'master_ball' });
  assert.equal(master.chance, 1);
  assert.equal(master.guaranteed, true);
  // a >= 255 também é captura certa, mesmo sem Master Ball.
  const certain = captureChance({
    catchRate: 255,
    hpPercent: 1,
    ballId: 'ultra_ball',
    status: 'sleep',
    level: 20,
  });
  assert.equal(certain.chance, 1);
});

test('captura do Alfa entra com a taxa pela metade (piso 3)', () => {
  assert.equal(alphaCatchRate(255), 127.5);
  assert.equal(alphaCatchRate(45), 22.5);
  assert.equal(alphaCatchRate(3), 3);
  // Wooper Alfa (taxa 255), HP cheio, nível 20+: Poké ~26%, Ultra ~44%,
  // Net (Água) ~59% — exemplos da varredura do PUE 1.0.11.
  const wooper = { catchRate: 255, hpPercent: 100, level: 20, types: ['Water'], alpha: true };
  close(captureChance({ ...wooper, ballId: 'poke_ball' }).chance, 0.2608329034731454);
  close(captureChance({ ...wooper, ballId: 'ultra_ball' }).chance, 0.4386614554107983);
  close(captureChance({ ...wooper, ballId: 'net_ball' }).chance, 0.5945675697410968);
  // Tauros Alfa (taxa 45): HP cheio com Ultra ~12%; HP 10% + sono ~51%.
  close(
    captureChance({ catchRate: 45, hpPercent: 100, ballId: 'ultra_ball', level: 35, alpha: true })
      .chance,
    0.11943759481833335,
  );
  close(
    captureChance({
      catchRate: 45,
      hpPercent: 10,
      ballId: 'ultra_ball',
      status: 'sleep',
      level: 35,
      alpha: true,
    }).chance,
    0.514008715139773,
  );
});

test('dados sincronizados sustentam a calculadora', () => {
  assert.equal(catchRates._meta.versao_jogo, '1.0.11');
  assert.equal(Object.keys(catchRates.taxas).length, 964);
  assert.equal(catchRates.taxas['1'], 45); // Bulbasaur
  assert.equal(catchRates.taxas['25'], 190); // Pikachu
  assert.equal(catchRates.taxas['150'], 3); // Mewtwo
  // A pesca da wiki (658 registros) foi conferida idêntica à da 1.0.11.
  assert.equal(fishing.registros.length, 658);
  assert.ok(fishing.registros.some((entry) => entry.especie === 'Feebas'));
  for (const entry of fishing.registros) {
    assert.ok(entry.chance_na_faixa_pct > 0, entry.especie);
  }
});
