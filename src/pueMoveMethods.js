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
