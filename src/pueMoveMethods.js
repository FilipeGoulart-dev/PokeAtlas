import battle from './data/pue-battle.json' with { type: 'json' };
import methods from './data/pue-move-methods-140c.json' with { type: 'json' };
export const evidenceVersion = methods._meta.version;
export const gameMoveForms = (id) => battle.forms[id] ?? [];
export function gameMoveRecord(id, formName = '') {
  return formName ? gameMoveForms(id).find((record) => record.name === formName) ?? null : battle.species[id] ?? null;
}
export function moveMethodRows(record) {
  if (!record) return [];
  const byMove = methods.species[record.name] ?? {};
  const proven = (method) => method.tm?.length || method.tutor || method.evolution;
  return [...new Set([...(record.extraMoves ?? []), ...Object.keys(byMove).filter((id) => proven(byMove[id]))])].map(id => {
    const evidence = byMove[id] ?? {};
    const labels = [];
    if (evidence.tm?.length) labels.push('Compatibilidade com TM');
    if (evidence.tutor) labels.push('Compatibilidade com tutor');
    if (evidence.evolution) labels.push('Golpe de evolução');
    if (evidence.tmUnconfirmed) labels.push('Método por TM não confirmado');
    if (!labels.length) labels.push('Método não confirmado');
    return { id, labels, confirmed: Boolean(proven(evidence)), evidence };
  });
}

// Reverse index for reference only; never promotes compatibility into legal builds.
export function pueLearnersOf(moveId, en = false) {
  return Object.entries(battle.species).flatMap(([id, base]) =>
    [base, ...gameMoveForms(id)].flatMap((record) => {
      const levels = record.learnset.filter(([, knownMove]) => knownMove === moveId)
        .map(([level]) => level === 1 ? (en ? 'Start' : 'Início') : (en ? 'Lv. ' : 'Nv. ') + level);
      const row = moveMethodRows(record).find((entry) => entry.id === moveId);
      const evidence = row?.evidence ?? {};
      const labels = [];
      if (evidence.tm?.length) labels.push((en ? 'TM compatibility: ' : 'Compatibilidade com TM: ') + evidence.tm.map(id => id.toUpperCase().replace('_ROAR', '')).join(', '));
      if (evidence.tutor) labels.push(en ? 'Tutor compatibility' : 'Compatibilidade com tutor');
      if (evidence.evolution) labels.push(en ? 'Evolution move' : 'Golpe de evolução');
      if (evidence.tmUnconfirmed) labels.push(en ? 'TM method unconfirmed' : 'Método por TM não confirmado');
      if (row && !labels.length) labels.push(en ? 'Method unconfirmed' : 'Método não confirmado');
      if (!levels.length && !row) return [];
      return [{
        id: Number(id),
        formName: record === base ? null : record.name,
        methods: [...new Set([...levels, ...labels])],
        source: 'PUE ' + evidenceVersion,
      }];
    }));
}
