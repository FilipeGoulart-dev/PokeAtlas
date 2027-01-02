import battle from './data/pue-battle.json' with { type: 'json' };
import { levelLabel } from './learnsets.js';
import { pueMoveInfo, suggestionMoves } from './pueLearnsets.js';
import { STAT_KEYS, natureInfo, recommendBuild } from './teamBuilder.js';

const sourceKeys = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
export const buildForms = (id) => battle.forms[id] ?? [];
export function buildSubject(p, formName = '') {
  const form = formName && buildForms(p.id).find((f) => f.name === formName);
  if (!form) return { pokemon: p, form: null };
  const stats = Object.fromEntries(STAT_KEYS.map((key, i) => [key, form.base[sourceKeys[i]]]));
  const types = form.types.map((type) => type[0].toUpperCase() + type.slice(1));
  return { pokemon: { ...p, name: form.name, stats, types }, form };
}

// Alternate forms use only the revalidated level-up list; the expanded informational
// compatibility overlay never feeds this recommendation tool.
export function buildMoves(p, form, catalogue = null) {
  if (!form) return suggestionMoves(p.id, catalogue);
  const byKey = new Map();
  for (const [level, id] of form.learnset ?? []) {
    const info = pueMoveInfo(id, catalogue, levelLabel(level));
    if (info && !byKey.has(info.key)) byKey.set(info.key, info);
  }
  return { source: 'pue-form-level', reference: null, moves: [...byKey.values()] };
}
const spread = (...pairs) => Object.fromEntries(STAT_KEYS.map(k => [k, pairs.find(([key]) => key === k)?.[1] ?? 0]));
export const BUILD_PROFILES = [
  ['auto', 'Perfil recomendado'],
  ['physical', 'Ataque físico'],
  ['special', 'Ataque especial'],
  ['mixed', 'Ataque misto'],
  ['defensive', 'Defensivo e apoio'],
];
export function availableBuildProfiles(p) {
  // Do not invent alternative roles for Ditto/Transform or 1-HP species.
  return p.id === 132 || p.stats.HP === 1 ? BUILD_PROFILES.slice(0, 1) : BUILD_PROFILES;
}
export function buildPreset(p, profile = 'auto') {
  const base = recommendBuild(p);
  if (profile === 'auto' || !availableBuildProfiles(p).some(([id]) => id === profile)) return base;
  const fast = p.stats.Speed >= 80;
  let nature, evs, role;
  if (profile === 'physical' || profile === 'special') {
    const physical = profile === 'physical', attack = physical ? 'Attack' : 'Sp. Attack';
    nature = physical ? (fast ? 'jolly' : 'adamant') : (fast ? 'timid' : 'modest');
    evs = fast ? spread([attack,252],['Speed',252],['HP',4]) : spread([attack,252],['HP',252],['Speed',4]);
    role = { id: (fast ? 'fast-' : 'bulky-') + profile, label: physical ? 'Ataque físico' : 'Ataque especial', summary: 'Perfil ofensivo de referência; velocidade favorece mobilidade e preparo, não ordem de turnos.' };
  } else if (profile === 'mixed') {
    nature = fast ? 'naive' : 'hardy';
    evs = spread([fast?'Speed':'HP',252],['Attack',128],['Sp. Attack',128]);
    role = { id: fast?'fast-mixed':'bulky-mixed', label:'Ataque misto', summary:'Distribuição experimental entre os dois ataques, sem garantia de golpes ou combinação adequada.' };
  } else {
    const physical = p.stats.Defense >= p.stats['Sp. Defense'];
    const defend = physical ? 'Defense' : 'Sp. Defense';
    const atk = p.stats.Attack >= p.stats['Sp. Attack'];
    nature = physical ? (atk?'impish':'bold') : (atk?'careful':'calm');
    evs = spread(['HP',252],[defend,252],[physical?'Sp. Defense':'Defense',4]);
    role = { id: physical?'wall-physical':'wall-special', label:'Defensivo e apoio', summary:'Cenário de resistência e utilidade; o melhor investimento depende do adversário e dos golpes disponíveis.' };
  }
  return {role,nature:natureInfo(nature),evs,focus:STAT_KEYS.filter(k=>evs[k]>=128),reasons:['Perfil alternativo para comparação, não uma melhor build universal.'],notes:[]};
}
export function withCappedEv(evs, key, value) {
  const requested = Number.isFinite(Number(value)) ? Math.trunc(Number(value)) : 0;
  const available = Math.max(0, 510 - STAT_KEYS.filter(k=>k!==key).reduce((n,k)=>n+(evs[k]??0),0));
  return {...evs,[key]:Math.min(252,available,Math.max(0,requested))};
}
