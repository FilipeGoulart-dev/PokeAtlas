export const TIERS = ['SSS', 'SS', 'S', 'A', 'B', 'C', 'D', 'E', 'F'];
const bounded = (x, max) => Number.isInteger(x) && x >= 0 && x <= max;
const isPartial = (r) => r?.status === 'partial';
export function validateRanking(data) {
  if (data?.schemaVersion !== 2 || typeof data.gameVersion !== 'string')
    throw Error('Invalid ranking version');
  const abilityTable = data.strength?.abilityTable;
  if (!abilityTable || Object.keys(abilityTable).length !== 150)
    throw Error('Invalid ability table');
  for (const [id, a] of Object.entries(abilityTable)) {
    if (
      !/^[a-z0-9_]+$/.test(id) ||
      !a.reason ||
      !a.source ||
      !Array.isArray(a.advancedLines) ||
      a.advancedLines.some((n) => !Number.isInteger(n) || n < 1)
    )
      throw Error('Invalid ability evidence');
    if (
      a.points === null
        ? a.impact !== null || a.reliability !== null
        : !bounded(a.impact, 5) ||
          !bounded(a.reliability, 3) ||
          a.points !== a.impact * a.reliability
    )
      throw Error('Invalid ability score');
  }
  for (const key of ['journey', 'strength']) {
    const v = data[key];
    if (
      !v ||
      !Array.isArray(v.rows) ||
      !Number.isInteger(v.expectedCount) ||
      v.rows.length !== v.expectedCount ||
      new Set(v.rows.map((r) => r.id)).size !== v.rows.length
    )
      throw Error('Invalid ranking cohort');
    for (const r of v.rows) {
      const partial = key === 'strength' && isPartial(r),
        max = partial ? 85 : v.maxScore;
      if (
        !Number.isInteger(r.id) ||
        r.id < 1 ||
        typeof r.name !== 'string' ||
        !Number.isFinite(r.score) ||
        r.score < 0 ||
        r.score > max
      )
        throw Error('Invalid ranking score');
      if (partial ? r.tier !== null : !TIERS.includes(r.tier)) throw Error('Invalid tier');
      if (key === 'strength') {
        if (
          r.scoreMax !== max ||
          !['scored', 'partial'].includes(r.status) ||
          !Array.isArray(r.abilityOptions) ||
          r.abilityOptions.length === 0 ||
          r.abilityOptions.some((id) => !Object.hasOwn(abilityTable, id)) ||
          !Array.isArray(r.unconfirmedOptions)
        )
          throw Error('Invalid ability assignment');
        const unknown = r.abilityOptions.filter((id) => abilityTable[id].points === null);
        if (
          unknown.length !== r.unconfirmedOptions.length ||
          unknown.some((id) => !r.unconfirmedOptions.includes(id))
        )
          throw Error('Invalid unknown ability list');
        if (partial) {
          if (
            r.bestAbility !== null ||
            Object.hasOwn(r.components, 'abilities') ||
            unknown.length !== r.abilityOptions.length
          )
            throw Error('Partial score cannot invent ability');
        } else {
          const a = abilityTable[r.bestAbility];
          if (
            !r.abilityOptions.includes(r.bestAbility) ||
            a?.points === null ||
            r.components.abilities !== a?.points ||
            typeof r.bestIsHidden !== 'boolean' ||
            r.abilityOptions.some(
              (id) => abilityTable[id].points !== null && abilityTable[id].points > a.points,
            )
          )
            throw Error('Invalid ability choice');
        }
      }
      if (
        !r.components ||
        Object.keys(r.components).some(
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
    const complete = v.rows.filter((r) => !isPartial(r));
    if (
      key === 'strength' &&
      (complete.length !== v.completeCount || v.rows.length - complete.length !== v.partialCount)
    )
      throw Error('Invalid partial count');
    if (
      v.cuts.length !== TIERS.length ||
      v.cuts.some(
        (c, i) =>
          c.tier !== TIERS[i] ||
          c.n !== complete.filter((r) => r.tier === c.tier).length ||
          !Number.isFinite(c.cut),
      ) ||
      complete.some((r) => v.cuts.find((c) => r.score >= c.cut)?.tier !== r.tier)
    )
      throw Error('Invalid tier distribution');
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
    byId = new Map(v.rows.map((r) => [r.id, r])),
    q = normalize(search);
  const category = (p) => (!p.rank ? 2 : isPartial(p.rank) ? 1 : 0);
  return pokemon
    .filter(
      (p) =>
        (!type || p.types.includes(type)) &&
        (!q || normalize(p.name).includes(q) || String(p.id) === q.replace(/^#/, '')),
    )
    .map((p) => ({ ...p, rank: byId.get(p.id) ?? null }))
    .filter(
      (p) =>
        (status === 'all' ||
          (status === 'scored'
            ? !!p.rank
            : status === 'classified'
              ? !!p.rank && !isPartial(p.rank)
              : status === 'partial'
                ? isPartial(p.rank)
                : !p.rank)) &&
        (!tier || p.rank?.tier === tier),
    )
    .sort(
      (a, b) =>
        category(a) - category(b) ||
        (a.rank && b.rank ? b.rank.score - a.rank.score || a.id - b.id : a.id - b.id),
    );
}
