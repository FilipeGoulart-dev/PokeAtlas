import talentTrees from './data/pue-talents.json' with { type: 'json' };

// IDs do save (flags.pue_talentos) → IDs do dataset da wiki (PUE 1.0.3).
export const TALENT_SAVE_ID_TO_DATASET = {
  des_folego: 'folego',
  des_leitura: 'leitura-do-golpe',
  des_ritmo: 'ritmo',
  des_troca: 'terceira-troca',
  des_instinto: 'instinto',
  des_entrada: 'entrada-segura',
  des_reserva: 'ultima-reserva',
  des_segundo: 'segundo-folego',
  cri_olho: 'olho-de-criador',
  cri_observar: 'observar',
  cri_iv: 'leitura-de-iv',
  cri_ovos1: 'ovos-de-qualidade-i',
  cri_faixas: 'faixas-de-potencial',
  cri_ovos2: 'ovos-de-qualidade-ii',
  cri_choca: 'choca-rapido',
  cri_creche: 'creche-generosa',
  cri_natureza: 'natureza-herdada',
  cri_ovos3: 'ovos-de-qualidade-iii',
  cri_heranca: 'golpe-de-heranca',
  cri_linhagem: 'linhagem-perfeita',
  cui_laco: 'laco-forte',
  cui_cozinha: 'cozinha-de-campo',
  cui_mao: 'mao-boa',
  cui_recuperacao: 'recuperacao',
  cui_exp: 'exp-compartilhada',
  cui_banquete: 'banquete',
  cui_firme: 'amizade-firme',
  cui_voz: 'voz-de-confianca',
  cui_nunca: 'nunca-sozinho',
};

const talentByDatasetId = new Map(
  Object.values(talentTrees)
    .flat()
    .map((talent) => [talent.id, talent]),
);

/** Pontos reais do save; não remove dependências divergentes do dataset da wiki. */
export function currentTalentRanks(resumo) {
  const ranks = {};
  const unknown = [];
  for (const [saveId, rank] of Object.entries(resumo?.talentos ?? {})) {
    const datasetId = TALENT_SAVE_ID_TO_DATASET[saveId];
    const talent = datasetId ? talentByDatasetId.get(datasetId) : null;
    if (!talent) {
      unknown.push(saveId);
      continue;
    }
    const value = Math.min(talent.max, Math.max(0, Math.round(Number(rank) || 0)));
    if (value > 0) ranks[datasetId] = value;
  }
  const spentByTree = Object.fromEntries(
    Object.entries(talentTrees).map(([name, tree]) => [
      name,
      tree.reduce((sum, talent) => sum + (ranks[talent.id] ?? 0) * talent.cost, 0),
    ]),
  );
  return {
    ranks,
    unknown,
    spentTotal: Object.values(spentByTree).reduce((sum, points) => sum + points, 0),
    spentByTree,
  };
}
