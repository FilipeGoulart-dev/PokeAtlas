import breeding from './data/pue-breeding.json' with { type: 'json' };
import daycare from './data/pue-daycare.json' with { type: 'json' };

export const QUALITY_PLANS = {
  none: { perfect: 0, above: 0, label: 'Sem Ovos de Qualidade' },
  quality1: { perfect: 1, above: 0, label: 'Ovos de Qualidade I' },
  quality2: { perfect: 2, above: 1, label: 'Ovos de Qualidade II' },
  quality3: { perfect: 3, above: 2, label: 'Ovos de Qualidade III' },
  lineage: { perfect: 4, above: 2, label: 'Linhagem Perfeita' },
};
export const gendersFor = (id) => {
  const ratio = breeding.species[id]?.femeas;
  return ratio == null ? [] : ratio < 0 ? ['genderless'] : ratio === 0 ? ['male'] : ratio === 1 ? ['female'] : ['female', 'male'];
};
export const defaultGender = (id, preference) => gendersFor(id).includes(preference) ? preference : gendersFor(id)[0];
export const isDitto = (id) => breeding.species[id]?.grupos.includes('ditto') ?? false;
export const canBreed = (id) => {
  const e = breeding.species[id];
  return Boolean(e && !e.lendario && !e.bebe && !e.grupos.includes('no-eggs'));
};

export function pairCompatibility(aId, bId, aGender, bGender) {
  const a = breeding.species[aId], b = breeding.species[bId];
  if (!a || !b) return { compatible: false, reason: 'unknown', sharedGroups: [] };
  const sharedGroups = a.grupos.filter(g => g !== 'no-eggs' && b.grupos.includes(g));
  if (!canBreed(aId) || !canBreed(bId)) return { compatible: false, reason: 'blocked', sharedGroups };
  if (isDitto(aId) && isDitto(bId)) return { compatible: false, reason: 'double-ditto', sharedGroups };
  if (aGender != null && !gendersFor(aId).includes(aGender) || bGender != null && !gendersFor(bId).includes(bGender)) return { compatible: false, reason: 'invalid-gender', sharedGroups };
  const ditto = isDitto(aId) || isDitto(bId);
  if (!ditto && (aGender == null || bGender == null)) return { compatible: null, reason: 'missing-gender', sharedGroups };
  if (!ditto && !((aGender === 'female' && bGender === 'male') || (aGender === 'male' && bGender === 'female'))) return { compatible: false, reason: 'opposite-gender', sharedGroups };
  const sameSpecies = Number(aId) === Number(bId);
  if (!ditto && !sameSpecies && !sharedGroups.length) return { compatible: false, reason: 'no-group', sharedGroups };
  const determinerSide = isDitto(aId) ? 'B' : isDitto(bId) || aGender === 'female' ? 'A' : 'B';
  return { compatible: true, reason: ditto ? 'ditto' : 'compatible', sharedGroups, ditto, sameSpecies, kind: sameSpecies ? 'same' : 'other', determinerSide, determinerId: Number(determinerSide === 'A' ? aId : bId) };
}
const TWINS = [[29, 32], [314, 313]];
export function offspringIdsFor(id) {
  const baseId = daycare.eggSpecies[id]?.id;
  if (!baseId) return [];
  return TWINS.find(pair => pair.includes(baseId)) ?? [baseId];
}
