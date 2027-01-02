import data from './data/pue-daycare.json' with { type: 'json' };
import { pairCompatibility, offspringIdsFor, QUALITY_PLANS } from './puePair.js';

export const daycareVersion = '1.4.0c';
export const inheritanceDataVersion = data.version;
export const breederMaxLevel = data.plans.length;
export const daycareSpecies = data.eggSpecies;
export const daycareStats = [
  ['hp', 'HP'],
  ['atk', 'Ataque'],
  ['def', 'Defesa'],
  ['spa', 'Atq. Especial'],
  ['spd', 'Def. Especial'],
  ['spe', 'Velocidade'],
];

function rawDistribution(parentIV) {
  const odds = Array(32).fill(0);
  const total = data.inheritance.reduce((sum, { chance }) => sum + chance, 0);
  for (const { chance, delta: [min, max] } of data.inheritance) {
    const share = chance / total / (max - min + 1);
    for (let delta = min; delta <= max; delta++) {
      const value = Math.max(0, Math.min(31, parentIV + delta));
      odds[value] += share;
    }
  }
  return odds;
}

// Modelo condicional de prioridades históricas: apenas IVs iguais disputam a mesma posição.
// A implementação interna de egg_ivs em 1.4.0c não estava disponível.
function rankProbability(rankStart, tiedCount, slots) {
  return Math.max(0, Math.min(tiedCount, slots - rankStart)) / tiedCount;
}

// Creche 1.4.0c sorteia independentemente um dos dois pais para cada atributo.
// Sem bônus: as faixas do JSON revalidado formam a distribuição.
// Com bônus: a prioridade por IV herdado e desempate uniforme é a hipótese do
// modelo histórico, não uma garantia de implementação do egg_ivs atual.
export function simulateDaycare({parentAId,parentBId,parentAGender,parentBGender,parentAIVs,parentBIVs,quality='none'} = {}) {
  const pair = pairCompatibility(parentAId,parentBId,parentAGender,parentBGender);
  const plan = QUALITY_PLANS[quality];
  const a = daycareStats.map(([key]) => parentAIVs?.[key]);
  const b = daycareStats.map(([key]) => parentBIVs?.[key]);
  if (!pair.compatible || !plan || [...a,...b].some(iv => !Number.isInteger(iv) || iv < 0 || iv > 31)) return null;
  const eggs = offspringIdsFor(pair.determinerId).map(id => daycareSpecies[id]).filter(Boolean);
  if (!eggs.length) return null;
  const totals = daycareStats.map(() => Array(32).fill(0));
  for (let mask=0; mask<64; mask++) {
    const inherited = a.map((iv,i) => mask & (1<<i) ? b[i] : iv);
    inherited.forEach((iv,i) => {
      const rankStart = inherited.filter(other => other > iv).length;
      const tiedCount = inherited.filter(other => other === iv).length;
      const perfect = rankProbability(rankStart,tiedCount,plan.perfect);
      const boosted = rankProbability(rankStart,tiedCount,plan.perfect+plan.above)-perfect;
      const ordinary = 1-perfect-boosted;
      rawDistribution(iv).forEach((chance,output) => {
        totals[i][output] += chance * ordinary / 64;
        totals[i][Math.max(output,data.aboveAverageMin)] += chance * boosted / 64;
      });
      totals[i][31] += perfect/64;
    });
  }
  const stats = daycareStats.map(([key,label],i) => {
    const odds=totals[i],parentIV=a[i];
    return {key,label,parentIV,partnerIV:b[i],outcomes:odds.map((probability,iv)=>({iv,probability})).filter(x=>x.probability>0),
      perfectChance:odds[31],sameChance:odds[parentIV],lowerChance:odds.slice(0,parentIV).reduce((sum,odds)=>sum+odds,0),higherChance:odds.slice(parentIV+1).reduce((sum,odds)=>sum+odds,0)};
  });
  return {egg:eggs[0], eggs, pair, plan, stats, minimumBoost:data.aboveAverageMin, conditionalRank:plan.perfect>0||plan.above>0};
}
