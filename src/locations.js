export const WIKI_ORIGIN = 'https://pbawiki.server.tec.br';
export const WIKI_POKEDEX = `${WIKI_ORIGIN}/pt/pokedex`;
export const periodLabels = { dia: 'Dia', noite: 'Noite', sempre: 'Qualquer horário' };

const { levelCeilings } = exploration;
export const encounterCeilingNote = levelCeilings
  ? `Teto do Vale do Oeste e das Profundezas. Até 4 insígnias, Nv. ${levelCeilings.badges[4]}. Com 5, 6, 7 e 8 insígnias, Nv. ${levelCeilings.badges.slice(5).join(', ')}, respectivamente. Após o Hall da Fama, Nv. ${levelCeilings.champion}.`
  : '';

export function encounterLevelLabel({
  min,
  max,
  scalesWithParty,
  partyLevelRange,
  levelText,
  disguised,
}) {
  if (levelText) return levelText;
  if (disguised) return 'Nível varia com o encontro';
  if (scalesWithParty) {
    const [from, to] = partyLevelRange || [0, 100];
    const cap = levelCeilings?.champion ?? 100;
    return from > 0 || to < 100
      ? `Faixa de escala da equipe: ${Math.max(2, from)}–${Math.min(to, cap)}`
      : 'Escala com a equipe';
  }
  return min == null ? 'Nível não informado' : `Nv. ${min}${min !== max ? `–${max}` : ''}`;
}

export function wikiPokemonUrl(pokemon) {
  // Grafias conferidas no sitemap público da PBA Wiki.
  const name = { 29: 'Nidoran F', 32: 'Nidoran M' }[pokemon.id] || pokemon.name;
  return `${WIKI_POKEDEX}/${encodeURIComponent(name)}`;
}

export function filterWikiEncounters(encounters, period = 'all') {
  // "Sempre" também é válido ao procurar encontros de dia ou à noite.
  return encounters.filter((e) => period === 'all' || e.period === period || e.period === 'sempre');
}

export function formatChance(value) {
  // A Wiki publica números arredondados; não recalculamos nem somamos probabilidades.
  const chance =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && value.trim()
        ? Number(value)
        : Number.NaN;
  if (!Number.isFinite(chance)) return '—';
  return `${new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 4 }).format(chance)}%`;
}

export function formatSourceDate(isoDate) {
  return new Date(`${isoDate}T12:00:00Z`).toLocaleDateString('pt-BR', { timeZone: 'UTC' });
}
import exploration from './data/pue-exploration.json' with { type: 'json' };
