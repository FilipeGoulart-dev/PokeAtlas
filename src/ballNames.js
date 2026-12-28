// Nomes das bolas de captura: por decisão do Filipe (28 dez 2026), TODAS
// as bolas de captura aparecem com o nome em INGLÊS nos dois idiomas do
// site (antes o PT usava o saiNome/guia em português: "Poké Bola",
// "Grande Bola", ...). Os demais itens seguem bilíngues normalmente.
//
// O conjunto e os nomes são DERIVADOS dos dados, sem lista hardcoded:
//  - catálogo do jogo (pba-game-catalogues.json): itens category==='balls'
//    (poke_ball, great_ball, premier_ball, safari_ball, ultra_ball,
//    net_ball, nest_ball, master_ball), nome = item.name (EN);
//  - receitas da Mesa de Profissões (pueProfessionsData.js): todo sai
//    terminado em '_ball' (repeat_ball, heavy_ball, dusk_ball, quick_ball),
//    nome = saiNome.en.
// smoke_ball NÃO entra: é item de batalha (category 'battle'), não bola
// de captura, e nenhuma receita o produz.
import gameCatalogues from './data/pba-game-catalogues.json' with { type: 'json' };
import { RECIPES } from './data/pueProfessionsData.js';

const ballEnNameById = new Map();
for (const recipe of RECIPES) {
  if (recipe.sai?.endsWith('_ball') && recipe.saiNome?.en) {
    ballEnNameById.set(recipe.sai, recipe.saiNome.en);
  }
}
for (const item of gameCatalogues.items) {
  // O catálogo manda nos ids em comum (os nomes coincidem).
  if (item.category === 'balls') ballEnNameById.set(item.id, item.name);
}

export const BALL_EN_NAME_BY_ID = Object.freeze(Object.fromEntries(ballEnNameById));

export const isBallId = (id) => ballEnNameById.has(id ?? '');

export const ballEnglishName = (id) => ballEnNameById.get(id) ?? null;

// Nome bilíngue de uma bola: { pt: EN, en: EN }. Null para não-bolas.
export const ballBilingualName = (id) => {
  const en = ballEnglishName(id);
  return en ? { pt: en, en } : null;
};

// Resolve o nome de saída de uma receita/item: bola retorna o override
// em inglês nos dois idiomas; qualquer outro id mantém o nome recebido.
export const resolveBallOutputName = (id, fallbackName) => ballBilingualName(id) ?? fallbackName;
