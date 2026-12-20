import battlePortraits from './data/pue-versus-portraits.json' with { type: 'json' };
import illustrativePortraits from './data/pue-illustrative-portraits.json' with { type: 'json' };
import { galacticPortraits } from './data/galacticPortraits.js';
import { pokeatlasPortraits } from './data/pokeatlasPortraits.js';

export function characterPortrait(id, official = battlePortraits[id]) {
  // Arte própria do projeto para quem não tem retrato nos arquivos do
  // PUE 1.0.9: Equipe Galáctica e os 30 personagens de pokeatlasPortraits.js.
  if (galacticPortraits[id]) return { file: galacticPortraits[id], illustrative: false, own: true };
  if (pokeatlasPortraits[id])
    return { file: pokeatlasPortraits[id], illustrative: false, own: true };
  if (official) return { file: official, illustrative: false, own: false };
  const file = illustrativePortraits[id];
  return file ? { file, illustrative: true, own: false } : null;
}
