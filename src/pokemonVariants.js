import genderData from './data/pokemon-gender.json' with { type: 'json' };
import forms from './data/pokemon-forms.json' with { type: 'json' };
import { hasFemaleSprite, spriteCandidates } from './pokemonSprites.js';

// gender_rate: -1 sem gênero, 0 só macho, 8 só fêmea, demais ambos.
export function genderOptions(id) {
  const rate = genderData[id]?.[0];
  if (rate == null || rate === -1) return [{ value: 'M', label: 'Sem gênero' }];
  if (rate === 0) return [{ value: 'M', label: 'Macho' }];
  if (rate === 8) return [{ value: 'F', label: 'Fêmea' }];
  return [
    { value: 'M', label: 'Macho' },
    { value: 'F', label: 'Fêmea' },
  ];
}

export function pokemonForms(id) {
  return forms[id] || [];
}

export function variantCandidates(id, shiny, gender, still, form = null) {
  // Os IDs de forma são identificadores da PokeAPI, não números da Pokédex.
  // Não presumimos que formas alternativas tenham os mesmos dimorfismos da base.
  const female = !form && gender === 'F' && hasFemaleSprite(id);
  const selectedForm = pokemonForms(id).find((item) => item.id === Number(form));
  const game = selectedForm?.kind === 'mega' ? 'legends-za' : 'scarlet-violet';
  return spriteCandidates(form || id, { shiny, female, still, local: !form, game });
}

export function variantFallback(id, shiny, gender, still, form = null) {
  const candidates = variantCandidates(id, shiny, gender, still, form);
  return candidates[1] || candidates[0];
}

export function variantSprite(id, shiny, gender, still, form = null) {
  return variantCandidates(id, shiny, gender, still, form)[0];
}
