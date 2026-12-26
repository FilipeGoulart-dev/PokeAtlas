// Calculadora de odds do PokéAtlas — fórmulas extraídas dos arquivos do
// Project Ultimate Evolved 1.0.9 (somente leitura, 19 dez 2026) e revalidadas
// constante a constante contra a extração 1.0.11 em 22 dez 2026: shiny_pity.gd
// (PUE_ODDS 1/4096), capture.gd (STATUS_MULT, CHECKS, level_mult, shake_prob),
// arena_advanced/pesca.gd (TESOURO, GARRAFA, RAROS, corrente), os
// multiplicadores de bola de data/items.json e o catch_rate de 964 espécies —
// tudo idêntico. Nada aqui é fórmula de outro jogo: cada constante cita o
// arquivo/função de origem.
//
// Shiny: scripts/shiny_pity.gd — PUE_ODDS = 1/4096 e
//   chance() = 1 - (1 - PUE_ODDS) ^ pue_rolls, com pue_rolls = 1.
//   Nos arquivos da 1.0.9 nenhum método (amuleto, isca, horda) altera
//   pue_rolls; a única segunda rolagem é a da pesca com corrente >= 20
//   (arena_advanced/pesca.gd, _sortear). Com o ranking ativo, um "bilhete"
//   do servidor pode decidir o shiny (arena_advanced/ranking.gd); sem
//   bilhete, vale esta rolagem local.
// Pesca: arena_advanced/pesca.gd — TESOURO = 0.07, GARRAFA = 0.12 (dentro
//   do tesouro), RAROS = raro/ultra_raro/lendario com peso multiplicado por
//   mult = 1 + min(1, 0.15 * floor(corrente / 5)) em _sortear(); corrente
//   sobe a cada fisgada vencida (_fim_luta, inclusive tesouro), zera se o
//   peixe fugir (_fugiu) ou ao trocar de zona (tentar).
// Captura: scripts/stats/capture.gd — STATUS_MULT, CHECKS = 4,
//   level_mult() (bônus abaixo do nível 20), modified_rate(), shake_prob(),
//   catch_chance() = shake_prob(a) ^ 4 e mult_for() (Net/Nest Ball).
//   Bolas e multiplicadores: data/items.json (campo balls).
//   Taxa base por espécie: data/species.json (campo catch_rate), sincronizada
//   em src/data/pue-catch-rates.json.

export const PUE_VERSION = '1.0.11';

/** Chance shiny base por encontro/peixe: 1/4096 (shiny_pity.gd, PUE_ODDS). */
export const SHINY_BASE = 1 / 4096;

/** Chance de tesouro em vez de Pokémon a cada fisgada sorteada (pesca.gd). */
export const TREASURE_CHANCE = 0.07;
/** Dentro do tesouro, chance da garrafa com mensagem (pesca.gd, GARRAFA). */
export const BOTTLE_CHANCE = 0.12;
/** Degraus cujo peso a corrente bonifica (pesca.gd, RAROS). */
export const RARE_TIERS = ['raro', 'ultra_raro', 'lendario'];
/** Corrente mínima para a segunda rolagem shiny na pesca (pesca.gd). */
export const SECOND_ROLL_CHAIN = 20;

const clamp01 = (value) => Math.min(1, Math.max(0, value));

/**
 * Chance acumulada de pelo menos um sucesso em `attempts` tentativas
 * independentes com chance `p` cada: 1 - (1 - p) ^ attempts.
 */
export function cumulativeChance(p, attempts) {
  if (!(p > 0) || !(attempts > 0)) return 0;
  if (p >= 1) return 1;
  return clamp01(-Math.expm1(Math.floor(attempts) * Math.log1p(-p)));
}

/** Tentativas para atingir `target` de chance acumulada (null se impossível). */
export function attemptsFor(p, target) {
  if (!(p > 0) || !(target > 0)) return null;
  if (target >= 1) return null;
  if (p >= 1) return 1;
  return Math.max(1, Math.ceil(Math.log1p(-target) / Math.log1p(-p)));
}

/**
 * Chance shiny de um encontro/peixe com `rolls` rolagens independentes —
 * é o chance() do shiny_pity.gd. No jogo, rolls = 1 (2 na pesca com
 * corrente >= 20, quando a primeira rolagem falha).
 */
export function shinyChancePerEncounter(rolls = 1) {
  const n = Math.max(1, Math.floor(rolls) || 1);
  return clamp01(1 - Math.pow(1 - SHINY_BASE, n));
}

/** Multiplicador de peso dos raros conforme a corrente (pesca.gd, _sortear). */
export function rareWeightMultiplier(chain) {
  const corrente = Math.max(0, Math.floor(chain) || 0);
  return 1 + Math.min(1, 0.15 * Math.floor(corrente / 5));
}

/**
 * Chance de cada registro dentro da faixa (zona + profundidade), já com o
 * bônus de corrente nos raros. `entries` são os registros da faixa no
 * formato da wiki ({ especie, raridade, chance_na_faixa_pct }), em que
 * chance_na_faixa_pct já é a chance dentro da faixa em % (o peso do
 * registro sobre o total da faixa; os valores somam ~100) — apesar do
 * nome histórico do campo, não é um peso bruto.
 * Retorna [{ ...entry, pesoEfetivo, chanceNaFaixa }] na mesma ordem.
 */
export function bandChances(entries, chain = 0) {
  const mult = rareWeightMultiplier(chain);
  const weighted = (entries ?? []).map((entry) => ({
    ...entry,
    pesoEfetivo:
      Number(entry.chance_na_faixa_pct ?? 0) * (RARE_TIERS.includes(entry.raridade) ? mult : 1),
  }));
  const total = weighted.reduce((sum, entry) => sum + entry.pesoEfetivo, 0);
  return weighted.map((entry) => ({
    ...entry,
    chanceNaFaixa: total > 0 ? entry.pesoEfetivo / total : 0,
  }));
}

/**
 * Chance por fisgada sorteada. "Fisgada sorteada" é o lançamento que chega
 * ao sorteio do jogo (_sortear): 7% vira tesouro e os outros 93% sorteiam
 * um Pokémon da faixa. Não inclui errar o tempo da fisgada nem perder o
 * cabo de guerra — isso depende do jogador, não do sorteio.
 */
export function fishingPerCast({ entries, species, chain = 0, target = 'species' }) {
  const corrente = Math.max(0, Math.floor(chain) || 0);
  const shinyPerFish = shinyChancePerEncounter(corrente >= SECOND_ROLL_CHAIN ? 2 : 1);
  const pokemonChance = 1 - TREASURE_CHANCE;
  if (target === 'shiny') return pokemonChance * shinyPerFish;
  const found = bandChances(entries, corrente).find((entry) => entry.especie === species);
  const speciesPerCast = pokemonChance * (found?.chanceNaFaixa ?? 0);
  if (target === 'species-shiny') return speciesPerCast * shinyPerFish;
  return speciesPerCast;
}

/**
 * Chance acumulada em `casts` fisgadas sorteadas, simulando a corrente do
 * jogo: ela sobe 1 a cada fisgada vencida (inclusive tesouro) e aqui
 * assumimos que nenhuma escapa — se um peixe fugir, a corrente zera e a
 * chance real fica menor. Com corrente inicial >= 20, cada peixe já tem a
 * segunda rolagem shiny desde a primeira fisgada.
 */
export function fishingCumulative({ entries, species, chain = 0, casts = 0, target = 'species' }) {
  const total = Math.max(0, Math.floor(casts) || 0);
  let miss = 1;
  for (let i = 0; i < total; i += 1) {
    const p = fishingPerCast({ entries, species, chain: chain + i, target });
    if (p >= 1) return 1;
    miss *= 1 - p;
    if (miss === 0) return 1;
  }
  return clamp01(1 - miss);
}

/** Fisgadas (sem escapar nenhuma) para atingir `target`; null acima do teto. */
export function fishingCastsFor(
  { entries, species, chain = 0, target = 'species' },
  goal,
  cap = 500000,
) {
  if (!(goal > 0 && goal < 1)) return null;
  let miss = 1;
  for (let i = 0; i < cap; i += 1) {
    const p = fishingPerCast({ entries, species, chain: chain + i, target });
    miss *= 1 - p;
    if (1 - miss >= goal) return i + 1;
  }
  return null;
}

/** Bolas do jogo (data/items.json, campo balls) com o nome em português. */
export const BALLS = [
  { id: 'poke_ball', nome: 'Poké Ball', catchMult: 1.0 },
  { id: 'great_ball', nome: 'Great Ball', catchMult: 1.5 },
  { id: 'ultra_ball', nome: 'Ultra Ball', catchMult: 2.0 },
  { id: 'premier_ball', nome: 'Premier Ball', catchMult: 1.0 },
  { id: 'safari_ball', nome: 'Safari Ball', catchMult: 1.5 },
  { id: 'net_ball', nome: 'Net Ball', catchMult: 1.0, netTypes: ['water', 'bug'], netMult: 3.0 },
  { id: 'nest_ball', nome: 'Nest Ball', catchMult: 1.0, nest: true },
  { id: 'master_ball', nome: 'Master Ball', catchMult: 255.0, guaranteed: true },
];

/** Multiplicador de status (capture.gd, STATUS_MULT). */
export const STATUS_MULTIPLIERS = {
  nenhum: 1.0,
  sleep: 2.5,
  freeze: 2.5,
  paralysis: 1.5,
  poison: 1.5,
  burn: 1.5,
};

/** Bônus de nível baixo (capture.gd, level_mult): abaixo de 20, (30 - nível) / 10. */
export function captureLevelMultiplier(level) {
  const lv = Math.max(1, Math.floor(level) || 1);
  return lv >= 20 ? 1.0 : (30 - lv) / 10;
}

/** Multiplicador efetivo da bola (capture.gd, mult_for). */
export function ballMultiplier(ball, { level = 100, types = [] } = {}) {
  if (!ball) return 1.0;
  const lowerTypes = types.map((type) => String(type).toLowerCase());
  if (ball.netTypes?.some((type) => lowerTypes.includes(type))) return ball.netMult;
  if (ball.nest) return Math.max(1.0, (40 - Math.max(1, Math.floor(level) || 1)) / 10);
  return ball.catchMult;
}

/**
 * Chance de captura de uma bola, idêntica à do capture.gd:
 *   a = (3*HPmáx - 2*HP) * catch_rate * bola / (3*HPmáx), vezes o bônus de
 *   nível e o de status, com piso 1 (modified_rate). Como só a razão
 *   HP/HPmáx importa, a calculadora pede o HP em % — o resultado é exato,
 *   não uma aproximação (o jogo limita o HP a pelo menos 1).
 *   shake = floor(65536 / (255/a) ^ 0.1875) / 65536 (shake_prob; a >= 255
 *   é captura certa) e a chance final é shake ^ 4 (catch_chance, CHECKS=4).
 *   Pokémon Alfa (reverificado no PUE 1.0.11): a taxa base entra pela
 *   metade, com piso 3 — catch_rate efetivo = max(3, taxa / 2).
 */
export function alphaCatchRate(catchRate) {
  const rate = Number(catchRate);
  if (!Number.isFinite(rate) || rate <= 0) return null;
  return Math.max(3, rate / 2);
}

export function captureChance({
  catchRate,
  hpPercent = 100,
  ballId = 'poke_ball',
  status = 'nenhum',
  level = 100,
  types = [],
  alpha = false,
} = {}) {
  const ball = BALLS.find((entry) => entry.id === ballId) ?? BALLS[0];
  const baseRate = Number(catchRate);
  if (!Number.isFinite(baseRate) || baseRate <= 0) return null;
  const rate = alpha ? alphaCatchRate(baseRate) : baseRate;
  const hpFraction = Math.min(1, Math.max(0.001, Number(hpPercent) / 100 || 1));
  const mult = ballMultiplier(ball, { level, types });
  const levelMult = captureLevelMultiplier(level);
  const statusMult = STATUS_MULTIPLIERS[status] ?? 1.0;
  if (ball.guaranteed) {
    return {
      a: 255,
      shake: 1,
      chance: 1,
      ball,
      ballMult: mult,
      levelMult,
      statusMult,
      alpha: alpha === true,
      catchRate: baseRate,
      effectiveCatchRate: rate,
      guaranteed: true,
    };
  }
  const a = Math.max(((3 - 2 * hpFraction) / 3) * rate * mult * levelMult * statusMult, 1);
  const shake = a >= 255 ? 1 : Math.min(1, Math.floor(65536 / Math.pow(255 / a, 0.1875)) / 65536);
  return {
    a,
    shake,
    chance: Math.pow(shake, 4),
    ball,
    ballMult: mult,
    levelMult,
    statusMult,
    alpha: alpha === true,
    catchRate: baseRate,
    effectiveCatchRate: rate,
    guaranteed: a >= 255,
  };
}
