import puePokedex from './data/pue-pokedex.json' with { type: 'json' };

export const TIERS = ['SSS', 'SS', 'S', 'A', 'B', 'C', 'D', 'E', 'F'];
const bounded = (x, max) => Number.isInteger(x) && x >= 0 && x <= max;
const isPartial = (r) => r?.status === 'partial';
export const UNSCORED_REASONS = [
  'reference-only',
  'no-obtainment-evidence',
  'stage-unknown',
  'post-game',
];
export function rankingCounts(section) {
  const partial = section.rows.filter(isPartial).length;
  return {
    total: section.rows.length,
    partial,
    complete: section.rows.length - partial,
    abilities: Object.keys(section.abilityTable ?? {}).length,
    documentedAbilities: Object.values(section.abilityTable ?? {}).filter((a) => a.points !== null)
      .length,
    alternativesUnknown: section.rows.filter((r) => !isPartial(r) && r.unconfirmedOptions?.length)
      .length,
  };
}
export function unscoredReason(section, pokemon) {
  return section.unscoredReasons?.[pokemon.id] ?? (pokemon.referenceOnly ? 'reference-only' : null);
}
export function validateRanking(data, pokemon = null) {
  if (data?.schemaVersion !== 2 || typeof data.gameVersion !== 'string')
    throw Error('Invalid ranking version');
  const abilityTable = data.strength?.abilityTable;
  const obtained = data.coverageMode === 'obtainable';
  const expanded = data.coverageMode === 'expanded' || obtained;
  const universe = obtained ? new Set(data.obtainableIds) : null;
  if (obtained && (!Array.isArray(data.obtainableIds) || !universe.size || universe.size !== data.obtainableIds.length || data.obtainableIds.some(id=>!Number.isInteger(id)||id<1) || !data.obtainabilityEvidence || Object.keys(data.obtainabilityEvidence).length!==universe.size || [...universe].some(id=>!data.obtainabilityEvidence[id]?.pt || !data.obtainabilityEvidence[id]?.en || !data.obtainabilityEvidence[id]?.source) || (pokemon && [...universe].some(id=>!pokemon.some(p=>p.id===id))))) throw Error('Invalid obtainable universe');
  const declared = data.strength?.abilityCount;
  if (
    !abilityTable ||
    typeof abilityTable !== 'object' ||
    Array.isArray(abilityTable) ||
    !Object.keys(abilityTable).length ||
    (expanded && !Number.isInteger(declared)) ||
    (declared !== undefined && declared !== Object.keys(abilityTable).length)
  )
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
    const rowIds = new Set(v.rows.map((r) => r.id));
    const eligibleIds = obtained ? universe : pokemon ? new Set(pokemon.map((p) => p.id)) : null;
    const reasons = v.unscoredReasons;
    if (reasons !== undefined) {
      if (
        !reasons ||
        typeof reasons !== 'object' ||
        Array.isArray(reasons) ||
        Object.entries(reasons).some(
          ([id, reason]) =>
            !/^[1-9]\d*$/.test(id) ||
            rowIds.has(Number(id)) ||
            (eligibleIds && !eligibleIds.has(Number(id))) ||
            !UNSCORED_REASONS.includes(reason) ||
            (obtained && reason !== 'stage-unknown') ||
            (!obtained && expanded && key === 'strength' && reason !== 'reference-only'),
        )
      )
        throw Error('Invalid unscored reason');
    }
    if (obtained && key==='strength' && v.rows.length!==universe.size) throw Error('Strength must cover obtainable universe');
    if (eligibleIds && v.rows.some((r) => !eligibleIds.has(r.id)))
      throw Error('Invalid ranking identity');
    if (
      expanded &&
      eligibleIds &&
      (!reasons || [...eligibleIds].some((id) => !rowIds.has(id) && !Object.hasOwn(reasons, id)))
    )
      throw Error('Incomplete ranking coverage');
    const expectedWeights =
      key === 'strength'
        ? { stats: 40, coverage: 25, abilities: 15, typing: 20 }
        : { availability: 25, easiness: 15, evolution: 15, offense: 30, defense: 15 };
    if (
      v.maxScore !== 100 ||
      !v.weights ||
      Object.keys(v.weights).length !== Object.keys(expectedWeights).length ||
      Object.entries(expectedWeights).some(([k, w]) => v.weights[k] !== w)
    )
      throw Error('Invalid ranking weights');
    for (const r of v.rows) {
      const partial = key === 'strength' && isPartial(r),
        max = partial ? 85 : v.maxScore;
      if (
        !Number.isInteger(r.id) ||
        r.id < 1 ||
        typeof r.name !== 'string' ||
        !r.name.trim() ||
        !Number.isFinite(r.score) ||
        r.score < 0 ||
        r.score > max
      )
        throw Error('Invalid ranking score');
      if (partial ? r.tier !== null : !TIERS.includes(r.tier)) throw Error('Invalid tier');
      if (
        key === 'journey' &&
        expanded &&
        (!Number.isInteger(r.estimatedStage) ||
          r.estimatedStage < 0 ||
          r.estimatedStage > (obtained ? 10 : 8) ||
          !r.accessEvidence ||
          typeof r.accessEvidence.pt !== 'string' ||
          !r.accessEvidence.pt.trim() ||
          typeof r.accessEvidence.en !== 'string' ||
          !r.accessEvidence.en.trim())
      )
        throw Error('Invalid journey access evidence');
      if (key === 'strength') {
        if (
          r.scoreMax !== max ||
          !['scored', 'partial'].includes(r.status) ||
          !Array.isArray(r.abilityOptions) ||
          r.abilityOptions.length === 0 ||
          new Set(r.abilityOptions).size !== r.abilityOptions.length ||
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
        Object.keys(r.components).length !== Object.keys(v.weights).length - Number(partial) ||
        Object.keys(v.weights).some(
          (k) => !(partial && k === 'abilities') && !Object.hasOwn(r.components, k),
        ) ||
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
      !Array.isArray(v.cuts) ||
      v.cuts.length !== TIERS.length ||
      v.cuts.some(
        (c, i) =>
          c.tier !== TIERS[i] ||
          c.n !== complete.filter((r) => r.tier === c.tier).length ||
          (c.n === 0
            ? c.cut !== null && !Number.isFinite(c.cut)
            : !Number.isFinite(c.cut) ||
              Math.abs(
                c.cut - Math.min(...complete.filter((r) => r.tier === c.tier).map((r) => r.score)),
              ) > 1e-9),
      ) ||
      complete.some((r) => v.cuts.find((c) => c.n > 0 && r.score >= c.cut)?.tier !== r.tier)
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
// The rank is computed from PUE types, not the older FR/LG display dataset.
export function rankingPokemonTypes(pokemon) {
  const types = puePokedex.species[pokemon.id]?.types;
  return types?.map((type) => type[0].toUpperCase() + type.slice(1)) ?? pokemon.types;
}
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
    eligible = data.coverageMode==='obtainable' ? new Set(data.obtainableIds) : null,
    byId = new Map(v.rows.map((r) => [r.id, r])),
    q = normalize(search);
  const category = (p) => (!p.rank ? 2 : isPartial(p.rank) ? 1 : 0);
  return pokemon
    .filter(p=>!eligible || eligible.has(p.id))
    .map((p) => ({ ...p, types: rankingPokemonTypes(p) }))
    .filter(
      (p) =>
        (!type || p.types.includes(type)) &&
        (!q || normalize(p.name).includes(q) || String(p.id) === q.replace(/^#/, '')),
    )
    .map((p) => ({
      ...p,
      rank: byId.get(p.id) ?? null,
      unscoredReason: byId.has(p.id) ? null : unscoredReason(v, p),
    }))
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
