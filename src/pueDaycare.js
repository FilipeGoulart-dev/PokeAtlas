import data from './data/pue-daycare.json' with { type: 'json' };

export const daycareVersion = data.version;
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

// Godot's jitter is smaller than 1. Only equal IVs compete for the same rank.
function rankProbability(rankStart, tiedCount, slots) {
  return Math.max(0, Math.min(tiedCount, slots - rankStart)) / tiedCount;
}

export function simulateDaycare(parentId, parentIVs, breederLevel) {
  const egg = daycareSpecies[parentId];
  const plan = data.plans[breederLevel - 1];
  const ivs = daycareStats.map(([key]) => parentIVs[key]);
  if (!egg || !plan || ivs.some((iv) => !Number.isInteger(iv) || iv < 0 || iv > 31)) return null;

  const stats = daycareStats.map(([key, label], index) => {
    const parentIV = ivs[index];
    const rankStart = ivs.filter((iv) => iv > parentIV).length;
    const tiedCount = ivs.filter((iv) => iv === parentIV).length;
    const perfectSlot = rankProbability(rankStart, tiedCount, plan.perfect);
    const boostedSlot = rankProbability(rankStart, tiedCount, plan.perfect + plan.above) - perfectSlot;
    const ordinarySlot = 1 - perfectSlot - boostedSlot;
    const odds = Array(32).fill(0);
    rawDistribution(parentIV).forEach((probability, iv) => {
      odds[iv] += probability * ordinarySlot;
      odds[Math.max(iv, data.aboveAverageMin)] += probability * boostedSlot;
    });
    odds[31] += perfectSlot;
    return {
      key, label, parentIV,
      outcomes: odds.map((probability, iv) => ({ iv, probability })).filter(({ probability }) => probability > 0),
      perfectChance: odds[31],
      sameChance: odds[parentIV],
      lowerChance: odds.slice(0, parentIV).reduce((sum, odds) => sum + odds, 0),
      higherChance: odds.slice(parentIV + 1).reduce((sum, odds) => sum + odds, 0),
    };
  });
  return { egg, plan, stats, minimumBoost: data.aboveAverageMin };
}
