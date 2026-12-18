import { pokemonById } from './pokedex.js';
import { chapters } from './data/guide.js';
import { pbaLeaders } from './data/pba-leaders.js';
import { daycareSpecies } from './pueDaycare.js';

const leaders = new Map(pbaLeaders.map((leader) => [leader.id, leader]));
export const badgeByChapter = new Map(
  chapters.flatMap((chapter) => {
    const leader = leaders.get(chapter.gymLeaderId);
    return leader ? [[chapter.id, { name: leader.badge, city: leader.city }]] : [];
  }),
);
export const hatchSpecies = new Set(
  Object.values(daycareSpecies)
    .map(({ id }) => id)
    .filter((id) => Number.isInteger(id) && pokemonById[id]),
);

const knownSubject = (kind, subject) =>
  Number.isInteger(subject) &&
  (kind === 'capture'
    ? Boolean(pokemonById[subject])
    : kind === 'badge'
      ? badgeByChapter.has(subject)
      : kind === 'hatch' && hatchSpecies.has(subject));
const eventKey = (kind, subject) => kind + ':' + subject;

export function sanitizeJourneyEvents(value) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  return value.flatMap((entry) => {
    if (
      !knownSubject(entry?.kind, entry?.subject) ||
      typeof entry.at !== 'string' ||
      !Number.isFinite(Date.parse(entry.at))
    )
      return [];
    const id = entry.kind === 'hatch' ? entry.id : eventKey(entry.kind, entry.subject);
    if (typeof id !== 'string' || !id || id.length > 80 || seen.has(id)) return [];
    seen.add(id);
    return [{ id, kind: entry.kind, subject: entry.subject, at: new Date(entry.at).toISOString() }];
  });
}

export function recordJourneyEvent(events, kind, subject, at, hatchId) {
  if (!knownSubject(kind, subject)) return events;
  const id = kind === 'hatch' ? hatchId : eventKey(kind, subject);
  if (events.some((entry) => entry.id === id)) return events;
  const [entry] = sanitizeJourneyEvents([{ id, kind, subject, at }]);
  return entry ? [entry, ...events] : events;
}

export function journeyTimeline(events, caught, progress) {
  const dates = new Map(events.map(({ id, at }) => [id, at]));
  function record(kind, subject) {
    const id = eventKey(kind, subject);
    return { id, kind, subject, at: dates.get(id) ?? null };
  }
  return [
    ...events.filter(({ kind }) => kind === 'hatch'),
    ...caught.map((id) => record('capture', id)),
    ...progress.filter((id) => badgeByChapter.has(id)).map((id) => record('badge', id)),
  ].sort((a, b) => (b.at ?? '').localeCompare(a.at ?? ''));
}
