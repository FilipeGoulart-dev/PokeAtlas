// Locais de treinamento por tipo (#treino): ranking de onde treinar um
// Pokémon de um tipo, calculado das tabelas de encontros do próprio jogo.
//
// Dataset: src/data/pue-training.json (gerado por
// scripts/sync-pue-training.mjs a partir da extração do vigia; PUE 1.0.15).
// Cada tabela é um local + método (arquivo de encontros + modo; na pesca,
// zona + faixa de vara), com a fatia real de cada espécie na tabela.
//
// Métrica (explicada na página):
//   rendimento = Σ fatia × eficácia × exp. base × nível médio da faixa
// onde a eficácia é a do melhor ataque do(s) tipo(s) de quem treina contra a
// espécie selvagem, pela tabela de tipos DO JOGO (pue-type-chart.json).
//   fracos  = fatia dos encontros com eficácia ≥ 2×
//   perigo  = fatia dos encontros cuja espécie tem um tipo que bate
//             super-efetivo (≥ 2×) no(s) tipo(s) de quem treina
// O rendimento vira um índice (melhor local = 100) só para leitura; a ordem
// é a do rendimento bruto.
import chartData from './data/pue-type-chart.json' with { type: 'json' };
import trainingData from './data/pue-training.json' with { type: 'json' };

export const TRAINING_DATA = trainingData;
export const TRAINING_TABLES = trainingData.tables;
export const TRAINING_VERSION = (trainingData.source?.name ?? '').replace(
  'Project Ultimate Evolved ',
  '',
);

export const TRAINING_TYPES = [
  'Normal',
  'Fire',
  'Water',
  'Electric',
  'Grass',
  'Ice',
  'Fighting',
  'Poison',
  'Ground',
  'Flying',
  'Psychic',
  'Bug',
  'Rock',
  'Ghost',
  'Dragon',
  'Dark',
  'Steel',
  'Fairy',
];

const capitalize = (name) => name.charAt(0).toUpperCase() + name.slice(1);
const CHART = Object.fromEntries(
  Object.entries(chartData).map(([attack, row]) => [
    capitalize(attack),
    Object.fromEntries(Object.entries(row).map(([defense, mult]) => [capitalize(defense), mult])),
  ]),
);

// Eficácia de um ataque de `attack` contra uma espécie dos tipos dados,
// pela tabela de tipos do jogo.
export function attackMultiplier(attack, defenderTypes) {
  return defenderTypes.reduce((total, defense) => total * (CHART[attack]?.[defense] ?? 1), 1);
}

// Melhor eficácia que quem treina (1 ou 2 tipos) alcança contra a espécie.
export function bestEffectiveness(traineeTypes, wildTypes) {
  return Math.max(...traineeTypes.map((type) => attackMultiplier(type, wildTypes)));
}

// Quanto a espécie selvagem ameaça quem treina: o melhor golpe do próprio
// tipo dela contra o(s) tipo(s) de quem treina.
export function threatMultiplier(wildTypes, traineeTypes) {
  return Math.max(...wildTypes.map((type) => attackMultiplier(type, traineeTypes)));
}

// Estatísticas de uma tabela para quem treina com os tipos dados.
export function tableStats(table, traineeTypes) {
  let score = 0;
  let weakShare = 0;
  let dangerShare = 0;
  let avgLevel = 0;
  const species = table.entries.map((entry) => {
    const eff = bestEffectiveness(traineeTypes, entry.types);
    const threat = threatMultiplier(entry.types, traineeTypes);
    const midLevel = (entry.min + entry.max) / 2;
    score += entry.share * eff * entry.baseExp * midLevel;
    if (eff >= 2) weakShare += entry.share;
    if (threat >= 2) dangerShare += entry.share;
    avgLevel += entry.share * midLevel;
    return { ...entry, eff, threat };
  });
  return { table, score, weakShare, dangerShare, avgLevel, species };
}

// Ranking completo dos locais para os tipos dados, melhor primeiro.
// `index` normaliza o rendimento (melhor local = 100) para leitura.
export function rankTraining(tables, traineeTypes) {
  const rows = tables
    .map((table) => tableStats(table, traineeTypes))
    .sort((a, b) => b.score - a.score || a.table.place.localeCompare(b.table.place, 'pt-BR'));
  const top = rows[0]?.score ?? 0;
  return rows.map((row) => ({ ...row, index: top > 0 ? Math.round((row.score / top) * 100) : 0 }));
}
