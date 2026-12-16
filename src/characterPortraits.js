import battlePortraits from './data/pue-versus-portraits.json' with { type: 'json' };
import illustrativePortraits from './data/pue-illustrative-portraits.json' with { type: 'json' };

export function characterPortrait(id, official = battlePortraits[id]) {
  if (official) return { file: official, illustrative: false };
  const file = illustrativePortraits[id];
  return file ? { file, illustrative: true } : null;
}
