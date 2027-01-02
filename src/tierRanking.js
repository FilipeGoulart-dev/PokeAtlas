export const TIERS = ['SSS', 'SS', 'S', 'A', 'B', 'C', 'D', 'E', 'F'];
export function validateRanking(data) {
  if (data?.schemaVersion !== 1 || typeof data.gameVersion !== 'string')
    throw Error('Invalid ranking version');
  for (const key of ['journey', 'strength']) {
    const v = data[key];
    if (
      !v ||
      !Array.isArray(v.rows) ||
      !Number.isInteger(v.expectedCount) ||
      v.rows.length > v.expectedCount ||
      new Set(v.rows.map((r) => r.id)).size !== v.rows.length
    )
      throw Error('Invalid ranking cohort');
    for (const r of v.rows) {
      if (
        !Number.isInteger(r.id) ||
        r.id < 1 ||
        typeof r.name !== 'string' ||
        !Number.isFinite(r.score) ||
        r.score < 0 ||
        r.score > v.maxScore
      )
        throw Error('Invalid ranking score');
      if (
        key === 'strength' &&
        v.maxScore < 100 &&
        (r.tier !== null || !TIERS.includes(r.provisionalTier))
      )
        throw Error('Partial score must not receive tier');
      if (key === 'journey' && !TIERS.includes(r.tier)) throw Error('Invalid journey tier');
      if (r.components !== null) {
        const ks = Object.keys(r.components);
        if (
          ks.some(
            (k) =>
              !Object.hasOwn(v.weights, k) ||
              !Number.isFinite(r.components[k]) ||
              r.components[k] < 0 ||
              r.components[k] > v.weights[k],
          )
        )
          throw Error('Invalid component');
        if (Math.abs(Object.values(r.components).reduce((a, b) => a + b, 0) - r.score) > 0.02)
          throw Error('Component sum mismatch');
      }
    }
  }
  return data;
}
const normalize = (s) =>
  String(s ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
export function selectRanking({
  data,
  view,
  pokemon,
  search = '',
  type = '',
  tier = '',
  status = 'scored',
}) {
  const v = data[view],
    byId = new Map(v.rows.map((r) => [r.id, r]));
  const q = normalize(search);
  return pokemon
    .filter(
      (p) =>
        (!type || p.types.includes(type)) &&
        (!q || normalize(p.name).includes(q) || String(p.id) === q.replace(/^#/, '')),
    )
    .map((p) => ({ ...p, rank: byId.get(p.id) ?? null }))
    .filter(
      (p) =>
        (status === 'all' || (status === 'scored' ? !!p.rank : !p.rank)) &&
        (!tier || (view === 'strength' ? p.rank?.provisionalTier : p.rank?.tier) === tier),
    )
    .sort((a, b) =>
      a.rank && b.rank
        ? b.rank.score - a.rank.score || a.id - b.id
        : a.rank
          ? -1
          : b.rank
            ? 1
            : a.id - b.id,
    );
}
