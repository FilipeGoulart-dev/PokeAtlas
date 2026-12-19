import battlePortraits from './data/pue-versus-portraits.json' with { type: 'json' };
import illustrativePortraits from './data/pue-illustrative-portraits.json' with { type: 'json' };
import { galacticPortraits } from './data/galacticPortraits.js';

export function characterPortrait(id, official = battlePortraits[id]) {
  // Equipe Galáctica: arte própria do projeto (sem retrato nos arquivos do
  // PUE 1.0.9), embutida em galacticPortraits.js.
  if (galacticPortraits[id]) return { file: galacticPortraits[id], illustrative: false };
  if (official) return { file: official, illustrative: false };
  const file = illustrativePortraits[id];
  return file ? { file, illustrative: true } : null;
}
