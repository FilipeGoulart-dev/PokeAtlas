import { getAtlasStorage } from './atlasStorage.js';
import { BASE } from './assetPath.js';
import portraits from './data/pue-versus-portraits.json' with { type: 'json' };
export const TRAINER_NAME_LIMIT = 24;
export const DEFAULT_TRAINER_NAME = 'Treinador';
export const DEFAULT_TRAINER_AVATAR = 'rival_early';

const pueAvatars = [
  ['pue_kai', 'Kai', 'lab_story'],
  ['pue_kai_liga', 'Kai da Liga', 'liga-kai'],
  ['pue_blue', 'Blue', 'giovanni_gym'],
  ['pue_brock', 'Brock', 'brock'],
  ['pue_misty', 'Misty', 'misty'],
  ['pue_lia', 'Lia', 'pue_lia_revanche'],
  ['pue_erika', 'Erika', 'erika'],
  ['pue_janine', 'Janine', 'koga'],
  ['pue_sabrina', 'Sabrina', 'sabrina'],
  ['pue_nadia', 'Nádia', 'blaine'],
  ['pue_lorelei', 'Lorelei', 'liga-lorelei'],
  ['pue_bruno', 'Bruno', 'liga-bruno'],
  ['pue_agatha', 'Agatha', 'liga-agatha'],
  ['pue_will', 'Will', 'liga-will'],
  ['pue_lance', 'Lance', 'liga-lance'],
  ['pue_giovanni', 'Giovanni', 'pue_giovanni_silph'],
  ['pue_proton', 'Proton', 'rocket_proton'],
].map(([id, name, portraitId]) => ({ id, name, portrait: portraits[portraitId] }));

const classicAvatars = [
  ['red', 'Red', 'red_battle.png'],
  ['leaf', 'Leaf', 'green_battle.png'],
  ['rival_early', 'Rival', 'blue.png'],
  ['brock', 'Brock', 'brock_dyn.png'],
  ['misty', 'Misty', 'misty_dyn.png'],
  ['lt_surge', 'Lt. Surge', 'surge_dyn.png'],
  ['erika', 'Erika', 'erika_dyn.png'],
  ['koga', 'Koga', 'koga.png'],
  ['sabrina', 'Sabrina', 'sabrina_astral.png'],
  ['blaine', 'Blaine', 'blaine.png'],
  ['giovanni', 'Giovanni', 'rocket_boss.png'],
  ['lorelei', 'Lorelei', portraits['liga-lorelei']],
  ['bruno', 'Bruno', portraits['liga-bruno']],
  ['agatha', 'Agatha', portraits['liga-agatha']],
  ['lance', 'Lance', portraits['liga-lance']],
  ['champion_rival', 'Rival campeão', 'blue_battle.png'],
  ['oak', 'Professor Oak', 'oak.png'],
].map(([id, name, portrait]) => ({ id, name, portrait }));

export const classicTrainerPortraits = Object.fromEntries(
  classicAvatars.map(({ id, portrait }) => [id, portrait]),
);

export const trainerAvatars = [
  ...classicAvatars,
  ...pueAvatars,
  { id: 'pue_kai_historia', name: 'Kai · História', portrait: 'pue_v1_kai.png' },
  { id: 'pue_lia_historia', name: 'Lia · História', portrait: 'pue_v1_lia.png' },
];

export function cleanTrainerName(value) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, TRAINER_NAME_LIMIT)
    .trim();
}

/** Origem de um retrato, para o selo discreto na grade única de escolha. */
export function trainerAvatarCollection(avatar) {
  return avatar?.id?.startsWith('pue_') ? 'PUE' : 'Clássico';
}

export const TRAINER_NAME_SOURCE_KEY = 'pokeatlas-trainer-name-source';

/** Origem do nome exibido: 'manual' (personalizado), 'save' (do save) ou null. */
export function sanitizeTrainerNameSource(value) {
  return value === 'manual' || value === 'save' ? value : null;
}

/**
 * Decide se o nome do save importado deve virar o nome exibido.
 * Adota quando ainda não há personalização (nome padrão), quando o nome já
 * veio de um save anterior (reimportação atualiza) ou quando já é igual.
 * Nome personalizado manualmente (ou salvo antes desta origem existir)
 * nunca é sobrescrito: retorna null e a pessoa pode adotar o nome do save
 * pelo botão no editor de perfil.
 */
export function decideSaveTrainerName(currentName, nameSource, saveName) {
  const fromSave = cleanTrainerName(saveName);
  if (!fromSave) return null;
  const current = cleanTrainerName(currentName);
  if (current === fromSave)
    return nameSource === 'save' ? null : { name: fromSave, source: 'save' };
  if (!current || current === DEFAULT_TRAINER_NAME || nameSource === 'save')
    return { name: fromSave, source: 'save' };
  return null;
}

/** Origem a gravar quando a pessoa salva o perfil no editor/boas-vindas. */
export function trainerNameSourceOnSave(name, saveName) {
  const clean = cleanTrainerName(name);
  if (!clean || clean === DEFAULT_TRAINER_NAME) return null;
  return clean === cleanTrainerName(saveName) ? 'save' : 'manual';
}

export function resolveTrainerProfile(name, avatarId) {
  return {
    name: cleanTrainerName(name) || DEFAULT_TRAINER_NAME,
    avatar:
      trainerAvatars.find((avatar) => avatar.id === avatarId) ||
      trainerAvatars.find((avatar) => avatar.id === DEFAULT_TRAINER_AVATAR),
  };
}

export function characterPortraitPath(file) {
  // Retratos embutidos (ex.: Equipe Galáctica) já vêm como data URI.
  if (file?.startsWith('data:')) return file;
  return BASE + 'trainers/pue/versus/' + file;
}

export function trainerAvatarPath(avatar) {
  return characterPortraitPath(avatar.portrait);
}

export const ONBOARDING_STORAGE_KEY = 'pokeatlas-onboarded';

export function hasCompletedOnboarding(storage = getAtlasStorage()) {
  try {
    const raw = storage?.getItem(ONBOARDING_STORAGE_KEY);
    if (!raw) return false;
    return raw === 'true' || JSON.parse(raw) === true;
  } catch {
    return false;
  }
}

export function markOnboardingCompleted(storage = getAtlasStorage()) {
  try {
    storage?.setItem(ONBOARDING_STORAGE_KEY, 'true');
  } catch {}
}
