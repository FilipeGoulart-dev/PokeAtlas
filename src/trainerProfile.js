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

export const trainerAvatars = [
  { id: 'red', name: 'Red' },
  { id: 'leaf', name: 'Leaf' },
  { id: 'rival_early', name: 'Rival' },
  { id: 'brock', name: 'Brock' },
  { id: 'misty', name: 'Misty' },
  { id: 'lt_surge', name: 'Lt. Surge' },
  { id: 'erika', name: 'Erika' },
  { id: 'koga', name: 'Koga' },
  { id: 'sabrina', name: 'Sabrina' },
  { id: 'blaine', name: 'Blaine' },
  { id: 'giovanni', name: 'Giovanni' },
  { id: 'lorelei', name: 'Lorelei' },
  { id: 'bruno', name: 'Bruno' },
  { id: 'agatha', name: 'Agatha' },
  { id: 'lance', name: 'Lance' },
  { id: 'champion_rival', name: 'Rival campeão' },
  { id: 'oak', name: 'Professor Oak' },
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

export function resolveTrainerProfile(name, avatarId) {
  return {
    name: cleanTrainerName(name) || DEFAULT_TRAINER_NAME,
    avatar:
      trainerAvatars.find((avatar) => avatar.id === avatarId) ||
      trainerAvatars.find((avatar) => avatar.id === DEFAULT_TRAINER_AVATAR),
  };
}

export function trainerAvatarPath(avatar) {
  return avatar.portrait
    ? `${BASE}trainers/pue/versus/${avatar.portrait}`
    : `${BASE}trainers/${avatar.id}.png`;
}

export const ONBOARDING_STORAGE_KEY = 'pokeatlas-onboarded';

export function hasCompletedOnboarding(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem(ONBOARDING_STORAGE_KEY);
    if (!raw) return false;
    return raw === 'true' || JSON.parse(raw) === true;
  } catch {
    return false;
  }
}

export function markOnboardingCompleted(storage = globalThis.localStorage) {
  try {
    storage?.setItem(ONBOARDING_STORAGE_KEY, 'true');
  } catch {}
}
