// Panela interativa do piquenique — lógica pura e nomes de exibição.
//
// Os dados de jogo (receitas, frutas da mesa de cozinha, vagas, cura, XP e
// duração) vêm de `data/pue-recipes.json`, cópia fiel de `data/recipes.json`
// do PUE 1.0.14. Os dados registram apenas a DIREÇÃO do efeito de cada fruta
// (atributo favorecido e atributo oposto); a força exata de cada fruta vive
// no código do jogo e não é exibida. A Aspear Berry existe como item, mas
// NÃO está na mesa de cozinha do jogo — por isso não entra aqui.
import recipesData from './data/pue-recipes.json' with { type: 'json' };

export const picnicVersion = recipesData.version;
export const picnicMealsPerDay = recipesData.meals_per_day;

export const dishNames = {
  porridge: 'Mingau',
  vegetables: 'Legumes',
  tisane: 'Chá de Ervas',
  stew: 'Ensopado',
  curry: 'Curry',
  gratin: 'Gratinado',
  broth: 'Caldo',
  feast: 'Banquete',
};

// Mesmos textos da coluna "Requisito" da tabela de receitas do Guia,
// consistentes com os recipe_tiers do jogo (mingau livre; Cozinha de Campo
// 1/2/3; Banquete pelo talento de mesmo nome).
export const dishRequirements = {
  porridge: 'Livre',
  vegetables: 'Cozinha de Campo 1',
  tisane: 'Cozinha de Campo 1',
  stew: 'Cozinha de Campo 2',
  curry: 'Cozinha de Campo 2',
  gratin: 'Cozinha de Campo 3',
  broth: 'Cozinha de Campo 3',
  feast: 'Talento Banquete',
};

export const baseItemNames = {
  rice: 'Arroz',
  salt: 'Sal',
  spices: 'Especiarias',
  bitter_herbs: 'Ervas Amargas',
  honey: 'Mel',
  milk: 'Leite',
  tiny_mushroom: 'Cogumelo Pequeno',
  big_mushroom: 'Cogumelo Grande',
};

// Nomes em inglês idênticos aos do catálogo de itens — usados para resolver
// a arte do item pela mesma regra do catálogo (`itemImage`).
export const baseItemNamesEn = {
  rice: 'Rice',
  salt: 'Salt',
  spices: 'Spices',
  bitter_herbs: 'Bitter Herbs',
  honey: 'Honey',
  milk: 'Milk',
  tiny_mushroom: 'Tiny Mushroom',
  big_mushroom: 'Big Mushroom',
};

// Nomes PT idênticos aos do catálogo de itens (guideNamePt).
export const berryNames = {
  cheri_berry: 'Fruta Cheri',
  persim_berry: 'Fruta Persim',
  pinap_berry: 'Fruta Pinap',
  oran_berry: 'Fruta Oran',
  razz_berry: 'Fruta Razz',
  pecha_berry: 'Fruta Pecha',
  nanab_berry: 'Fruta Nanab',
  sitrus_berry: 'Fruta Sitrus',
  bluk_berry: 'Fruta Bluk',
  chesto_berry: 'Fruta Chesto',
  rawst_berry: 'Fruta Rawst',
  leppa_berry: 'Fruta Leppa',
  lum_berry: 'Fruta Lum',
};

export const berryNamesEn = {
  cheri_berry: 'Cheri Berry',
  persim_berry: 'Persim Berry',
  pinap_berry: 'Pinap Berry',
  oran_berry: 'Oran Berry',
  razz_berry: 'Razz Berry',
  pecha_berry: 'Pecha Berry',
  nanab_berry: 'Nanab Berry',
  sitrus_berry: 'Sitrus Berry',
  bluk_berry: 'Bluk Berry',
  chesto_berry: 'Chesto Berry',
  rawst_berry: 'Rawst Berry',
  leppa_berry: 'Leppa Berry',
  lum_berry: 'Lum Berry',
};

// Cor de cada fruta conforme o ícone registrado no catálogo de itens do
// jogo (campo `icon.color`); os cogumelos usam a mesma convenção.
export const picnicItemColors = {
  cheri_berry: '#e04b4b',
  persim_berry: '#e8a13a',
  pinap_berry: '#e0c040',
  oran_berry: '#3f6fd8',
  razz_berry: '#c94f6d',
  pecha_berry: '#f29ab8',
  nanab_berry: '#e88ab0',
  sitrus_berry: '#e8c23f',
  bluk_berry: '#4a5a86',
  chesto_berry: '#5a4fa0',
  rawst_berry: '#5fb0d8',
  leppa_berry: '#d8493f',
  lum_berry: '#8fc04a',
  tiny_mushroom: '#d8b06a',
  big_mushroom: '#c98a52',
};

export const flavorNames = {
  spicy: 'Picante',
  sour: 'Azedo',
  sweet: 'Doce',
  dry: 'Seco',
  bitter: 'Amargo',
  wild: 'Selvagem',
};

export const statNames = {
  atk: 'Ataque',
  def: 'Defesa',
  spa: 'Ataque Especial',
  spd: 'Defesa Especial',
  spe: 'Velocidade',
  random: 'Aleatório',
};

export const statusNames = {
  paralysis: 'Paralisia',
  confusion: 'Confusão',
  poison: 'Envenenamento',
  sleep: 'Sono',
  burn: 'Queimadura',
  random: 'Qualquer status (aleatório)',
};

export const baseItemIds = Object.keys(baseItemNames);

export const cookingBerries = Object.entries(recipesData.berries).map(([id, data]) => ({
  id,
  ...data,
}));

export const picnicRecipes = recipesData.recipes;

const berryById = new Map(cookingBerries.map((berry) => [berry.id, berry]));

export function berryData(berryId) {
  return berryById.get(berryId) ?? null;
}

// Um prato é reconhecido quando a base da panela é EXATAMENTE a combinação
// de ingredientes da receita (mesmos itens, mesmas quantidades, nada além).
export function matchRecipe(baseCounts) {
  return (
    picnicRecipes.find((recipe) => {
      const keys = new Set([...Object.keys(recipe.ingredients), ...Object.keys(baseCounts)]);
      for (const key of keys) {
        if ((recipe.ingredients[key] ?? 0) !== (baseCounts[key] ?? 0)) return false;
      }
      return true;
    }) ?? null
  );
}

// Só entram nas vagas de status as frutas com campo `status` no jogo
// (a Lum Berry, de status aleatório, incluída).
export function canFillStatusSlot(berryId) {
  const berry = berryById.get(berryId);
  return Boolean(berry && berry.status);
}

export function emptyPot() {
  return { base: {}, flavor: [], status: [] };
}

export function potRecipe(pot) {
  return matchRecipe(pot.base);
}

function withBase(pot, base) {
  const before = matchRecipe(pot.base)?.id ?? null;
  const after = matchRecipe(base)?.id ?? null;
  // Se a base deixa de ser o mesmo prato, as frutas saem junto: as vagas
  // pertencem à receita reconhecida.
  return before === after ? { ...pot, base } : { base, flavor: [], status: [] };
}

export function addBaseItem(pot, itemId) {
  if (!Object.hasOwn(baseItemNames, itemId)) return pot;
  return withBase(pot, { ...pot.base, [itemId]: (pot.base[itemId] ?? 0) + 1 });
}

export function removeBaseItem(pot, itemId) {
  const count = pot.base[itemId] ?? 0;
  if (count <= 0) return pot;
  const base = { ...pot.base };
  if (count === 1) delete base[itemId];
  else base[itemId] = count - 1;
  return withBase(pot, base);
}

// Coloca uma fruta numa vaga ('flavor' ou 'status') do prato reconhecido.
// Retorna { pot, error } — error é null em caso de sucesso, ou uma das
// chaves: 'sem-prato', 'sem-status', 'cheio'.
export function addBerry(pot, berryId, slot) {
  const recipe = matchRecipe(pot.base);
  if (!recipe) return { pot, error: 'sem-prato' };
  if (!berryById.has(berryId)) return { pot, error: 'sem-prato' };
  if (slot === 'status') {
    if (!canFillStatusSlot(berryId)) return { pot, error: 'sem-status' };
    if (pot.status.length >= recipe.status_slots) return { pot, error: 'cheio' };
    return { pot: { ...pot, status: [...pot.status, berryId] }, error: null };
  }
  if (pot.flavor.length >= recipe.flavor_slots) return { pot, error: 'cheio' };
  return { pot: { ...pot, flavor: [...pot.flavor, berryId] }, error: null };
}

// Sem vaga escolhida: a fruta vai para a primeira vaga de sabor livre; se
// não houver, para uma vaga de status livre (quando a fruta tem status).
export function autoPlaceBerry(pot, berryId) {
  const recipe = matchRecipe(pot.base);
  if (!recipe) return { pot, error: 'sem-prato', slot: null };
  if (pot.flavor.length < recipe.flavor_slots) {
    const placed = addBerry(pot, berryId, 'flavor');
    return { ...placed, slot: placed.error ? null : 'flavor' };
  }
  if (pot.status.length < recipe.status_slots) {
    const placed = addBerry(pot, berryId, 'status');
    return { ...placed, slot: placed.error ? null : 'status' };
  }
  return { pot, error: 'cheio', slot: null };
}

export function removeBerry(pot, slot, index) {
  const list = pot[slot];
  if (!Array.isArray(list) || index < 0 || index >= list.length) return pot;
  return { ...pot, [slot]: list.filter((_, i) => i !== index) };
}

// Direção do efeito das frutas de sabor: um item por atributo distinto, na
// ordem em que as frutas foram colocadas. A Lum Berry entra como 'random'.
export function flavorSummary(pot) {
  const seen = new Set();
  const summary = [];
  for (const berryId of pot.flavor) {
    const berry = berryById.get(berryId);
    if (!berry || seen.has(berry.stat)) continue;
    seen.add(berry.stat);
    summary.push({ stat: berry.stat, opposite: berry.opposite });
  }
  return summary;
}

// Status cobertos pelas frutas das vagas de status, sem repetir.
export function statusSummary(pot) {
  const seen = new Set();
  const summary = [];
  for (const berryId of pot.status) {
    const berry = berryById.get(berryId);
    if (!berry || !berry.status || seen.has(berry.status)) continue;
    seen.add(berry.status);
    summary.push(berry.status);
  }
  return summary;
}
