import {
  PROFESSIONS,
  MATERIALS,
  RECIPES,
  EXTERNAL_MATERIALS,
  PROFESSION_META,
} from './data/pueProfessionsData.js';

// Mesa de Profissões (PUE 1.1.0): lógica pura sobre os dados de
// data/pue_profissoes.json da extração, conferida contra o script do jogo
// arena_advanced/profissoes.gd. As regras são as do script:
//
// - XP para sair do nível n (função `precisa`): round(60 + 12 * n^1,5).
// - Rendimento de XP de uma tarefa (função `rendimento`): pela diferença
//   d = nível do jogador − nível da tarefa: d < 10 → ×1,0; 10–19 → ×0,5;
//   20–29 → ×0,2; 30+ → ×0,05. O ganho por fabricação é
//   max(1, round(xp da receita × rendimento)) (função `dar_xp`), aplicado
//   fabricação a fabricação, porque o nível pode subir no meio do caminho.
// - Fornecedor (função `fornecedor`): vende o material das profissões que o
//   jogador NÃO exerce, só até o grau 3 (fornecedor.grau_max) e nunca
//   material de geneticista, por 4× o preço de venda, até 20 itens por dia.
//
// Contrato consumido pela página Profissões:
//   flattenRequirements(recipeId, qty)
//     -> [{materialId, qty, kind:'collect'|'craft'|'external', prof, nivel, grau, chance?}]
//   supplierStatus(materialId, myProfessionIds) -> {canBuy, reason}
//   craftsNeeded(recipeId, fromLevel, targetLevel) -> {crafts, totalXp}
//   stepStatus(req, myLevels) -> 'ready'|'level-up'|'not-yours'|'free'|'external'

export const professionById = Object.fromEntries(PROFESSIONS.map((p) => [p.id, p]));
export const recipeById = Object.fromEntries(RECIPES.map((r) => [r.id, r]));
export const recipeByOutput = Object.fromEntries(RECIPES.map((r) => [r.sai, r]));
export const externalById = Object.fromEntries(EXTERNAL_MATERIALS.map((m) => [m.id, m]));

/** Materiais que são produto de outra receita (a cadeia tem no máximo 2 etapas). */
export const INTERMEDIATE_IDS = new Set(RECIPES.map((r) => r.sai).filter((sai) => MATERIALS[sai]));

// Materiais que só aparecem por chance, nunca em quantidade garantida:
// gem_dust é bônus de coleta nos veios (profissoes.gd sorteia gem_dust junto
// do minério) e rare_dna vem da captura de Pokémon Alfa.
export const CHANCE_MATERIALS = new Set(['gem_dust', 'rare_dna']);

/** Materiais que o Fornecedor nunca vende, mesmo fora das regras gerais. */
export const SUPPLIER_NEVER_SELLS = new Set([
  'gold_ore',
  'meteor_shard',
  'black_apricorn',
  'moon_flower',
  'dna_sample',
  'rare_dna',
]);
export const SUPPLIER_NEVER_SOLD = SUPPLIER_NEVER_SELLS;

const craftsFor = (qty, yieldPerCraft) => Math.ceil(qty / Math.max(1, yieldPerCraft));

/**
 * Achata os requisitos de uma receita: expande os intermediários (alloy_plate,
 * herbal_extract, cut_gem) nas suas próprias receitas e SOMA as quantidades
 * repetidas. kind: 'craft' para o intermediário em si (com o nível da receita
 * dele, que é o nível exigido para fabricá-lo), 'collect' para material-base
 * de MATERIAL e 'external' para o que não é material de profissão (arroz e
 * frutas comuns: lojas e forrageio). qty é quantas unidades do produto final
 * se quer (a receita rende `n` por fabricação). Receita desconhecida: [].
 */
export function flattenRequirements(recipeId, qty = 1) {
  const recipe = recipeById[recipeId];
  if (!recipe) return [];
  const totals = new Map();
  const add = (entry) => {
    const key = `${entry.kind}:${entry.materialId}`;
    const current = totals.get(key);
    if (current) current.qty += entry.qty;
    else totals.set(key, { ...entry });
  };
  const expand = (current, units, depth) => {
    const crafts = craftsFor(units, current.n);
    for (const [materialId, perCraft] of Object.entries(current.mats)) {
      const needed = perCraft * crafts;
      const material = MATERIALS[materialId];
      if (material && INTERMEDIATE_IDS.has(materialId)) {
        if (depth >= 2) throw new Error(`Cadeia longa demais em ${current.id}`);
        const subRecipe = recipeByOutput[materialId];
        add({
          materialId,
          qty: needed,
          kind: 'craft',
          prof: material.prof,
          nivel: subRecipe.nivel,
          grau: material.grau,
        });
        expand(subRecipe, needed, depth + 1);
      } else if (material) {
        add({
          materialId,
          qty: needed,
          kind: 'collect',
          prof: material.prof,
          nivel: material.nivel,
          grau: material.grau,
          ...(CHANCE_MATERIALS.has(materialId) ? { chance: true } : {}),
        });
      } else {
        add({ materialId, qty: needed, kind: 'external', prof: null, nivel: null, grau: null });
      }
    }
  };
  expand(recipe, qty, 1);
  return [...totals.values()];
}

/**
 * O Fornecedor vende este material para um jogador com estas profissões?
 * Retorna {canBuy, sells, reason} (sells é sinônimo de canBuy), com reason em
 * 'ok' | 'own-profession' | 'geneticist' | 'never-sold' | 'grade-too-high' |
 * 'external' (id que não é material de profissão). A ordem das checagens é do
 * motivo mais específico para o mais geral. Nos dados da 1.1.0, todo material
 * de grau > 3 também está entre os nunca vendidos ou é de geneticista, então
 * 'grade-too-high' só aparece se um dado futuro trouxer grau > grau_max fora
 * dessas listas; a checagem fica porque é a regra literal do script.
 */
export function supplierStatus(materialId, myProfessionIds = []) {
  const material = MATERIALS[materialId];
  if (!material) return { canBuy: false, sells: false, reason: 'external' };
  const mine = new Set(myProfessionIds);
  let reason = 'ok';
  if (mine.has(material.prof)) reason = 'own-profession';
  else if (material.prof === 'geneticista') reason = 'geneticist';
  else if (SUPPLIER_NEVER_SELLS.has(materialId)) reason = 'never-sold';
  else if (material.grau > PROFESSION_META.fornecedor.grauMax) reason = 'grade-too-high';
  const canBuy = reason === 'ok';
  return { canBuy, sells: canBuy, reason };
}

/** XP para sair do nível `level` e entrar no seguinte (função `precisa` do jogo). */
export function xpToNext(level) {
  const { xpBase, xpMult, xpExp } = PROFESSION_META;
  return Math.round(xpBase + xpMult * Math.pow(level, xpExp));
}

/** XP acumulado para ir do nível `from` ao nível `to` (soma de xpToNext). */
export function totalXp(from, to) {
  let total = 0;
  for (let level = from; level < Math.min(to, PROFESSION_META.nivelMax); level += 1) {
    total += xpToNext(level);
  }
  return total;
}

/** Fator de rendimento do XP pela diferença de nível (função `rendimento` do jogo). */
export function xpFactor(playerLevel, taskLevel) {
  const diff = playerLevel - taskLevel;
  if (diff < 10) return 1.0;
  if (diff < 20) return 0.5;
  if (diff < 30) return 0.2;
  return 0.05;
}
export const xpPenalty = xpFactor;

/** XP que UMA fabricação da receita rende para um jogador neste nível (`dar_xp`). */
export function craftXp(recipeId, playerLevel) {
  const recipe = recipeById[recipeId];
  if (!recipe) return 0;
  return Math.max(1, Math.round(recipe.xp * xpFactor(playerLevel, recipe.nivel)));
}

/**
 * Quantas fabricações da receita levam do nível `fromLevel` ao `targetLevel`,
 * SIMULANDO fabricação a fabricação: o ganho de cada uma usa o nível atual
 * (que sobe no caminho e muda o rendimento). Retorna {crafts, totalXp,
 * finalLevel}. Parte do começo do nível `fromLevel` (0 XP dentro dele) e não
 * passa do nível máximo. Receita desconhecida ou alvo já alcançado: zeros.
 */
export function craftsNeeded(recipeId, fromLevel, targetLevel, xpResidual = 0) {
  const recipe = recipeById[recipeId],
    max = PROFESSION_META.nivelMax;
  if (
    ![fromLevel, targetLevel, xpResidual].every(Number.isInteger) ||
    fromLevel < 1 ||
    fromLevel > max ||
    targetLevel < 1 ||
    targetLevel > max ||
    xpResidual < 0 ||
    (fromLevel === max ? xpResidual !== 0 : xpResidual >= xpToNext(fromLevel))
  )
    return null;
  if (!recipe || targetLevel <= fromLevel)
    return { crafts: 0, totalXp: 0, finalLevel: fromLevel, finalXpInLevel: xpResidual };
  if (fromLevel < recipe.nivel) return null;
  let level = fromLevel,
    intoLevel = xpResidual,
    crafts = 0,
    total = 0;
  while (level < targetLevel) {
    const gain = Math.max(1, Math.round(recipe.xp * xpFactor(level, recipe.nivel)));
    crafts += 1;
    total += gain;
    intoLevel += gain;
    while (level < max && intoLevel >= xpToNext(level)) {
      intoLevel -= xpToNext(level);
      level += 1;
    }
    if (level === max) intoLevel = 0;
    if (crafts > 10_000_000) throw new Error(`Simulação longa demais: ${recipeId}`);
  }
  return { crafts, totalXp: total, finalLevel: level, finalXpInLevel: intoLevel };
}

const normalizeLevels = (myLevels) => {
  if (!myLevels) return {};
  if (myLevels instanceof Map) return Object.fromEntries(myLevels);
  if (Array.isArray(myLevels)) {
    return Object.fromEntries(
      myLevels.map((entry) =>
        typeof entry === 'string'
          ? [entry, PROFESSION_META.nivelMax]
          : [entry.id, entry.nivel ?? entry.level ?? PROFESSION_META.nivelMax],
      ),
    );
  }
  return myLevels;
};

/**
 * Situação de um passo para o jogador: 'ready' (tem a profissão e o nível),
 * 'level-up' (tem a profissão, falta nível), 'not-yours' (não tem a
 * profissão), 'free' (profissão livre: culinaria/pesca) ou 'external'
 * (ingrediente de loja/forrageio). O passo pode ser uma linha de
 * flattenRequirements, uma receita, um material ou um id (string).
 * myLevels: {id: nivel} (o formato da página), Map, ou lista de profissões
 * ([{id, nivel}] ou ids soltos, que valem nível máximo).
 */
export function stepStatus(target, myLevels = {}) {
  let prof = null;
  let nivel = null;
  if (!target) return 'external';
  if (typeof target === 'string') {
    if (externalById[target]) return 'external';
    if (MATERIALS[target]) {
      prof = MATERIALS[target].prof;
      nivel = INTERMEDIATE_IDS.has(target) ? recipeByOutput[target].nivel : MATERIALS[target].nivel;
    } else if (recipeById[target]) {
      prof = recipeById[target].prof;
      nivel = recipeById[target].nivel;
    } else {
      return 'external';
    }
  } else {
    if (target.kind === 'external' || (target.materialId && externalById[target.materialId])) {
      return 'external';
    }
    prof = target.prof ?? null;
    nivel = target.nivel ?? null;
    if (target.materialId && MATERIALS[target.materialId] && nivel == null) {
      nivel = MATERIALS[target.materialId].nivel;
    }
    if (!prof && target.materialId && MATERIALS[target.materialId]) {
      prof = MATERIALS[target.materialId].prof;
    }
    if (!prof && target.sai && recipeByOutput[target.sai]) {
      prof = target.prof ?? recipeByOutput[target.sai].prof;
    }
    if (!prof) return 'external';
  }
  if (professionById[prof]?.tipo === 'livre') return 'free';
  const levels = normalizeLevels(myLevels);
  if (!(prof in levels)) return 'not-yours';
  return (levels[prof] ?? 0) >= (nivel ?? 0) ? 'ready' : 'level-up';
}
