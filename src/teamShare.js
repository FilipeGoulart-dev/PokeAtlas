import { pokemonById } from './pokedex.js';
import { MAX_TEAM } from './teamBuilder.js';

// ---------------------------------------------------------------------------
// Compartilhar equipe por link (100% local: a equipe viaja na própria URL)
//
// Formato v1: #team?equipe=v1-<id>-<id>-...  (1 a 6 espécies, na ordem)
// O prefixo de versão permite evoluir o formato depois (ex.: incluir
// natureza/golpes) sem quebrar links antigos: versão desconhecida é
// recusada com mensagem clara em vez de carregar uma equipe errada.
// ---------------------------------------------------------------------------

export const TEAM_SHARE_PARAM = 'equipe';
export const TEAM_SHARE_VERSION = 'v1';
// Um link válido tem no máximo "v1-" + 6 ids de até 4 dígitos com hífens.
const MAX_CODE_LENGTH = 64;

/** Codifica a equipe (ids) no código que vai na URL. Equipe vazia -> null. */
export function encodeTeamShare(team) {
  const ids = (Array.isArray(team) ? team : []).filter(
    (id) => Number.isInteger(id) && pokemonById[id],
  );
  const unique = [...new Set(ids)].slice(0, MAX_TEAM);
  if (!unique.length) return null;
  return `${TEAM_SHARE_VERSION}-${unique.join('-')}`;
}

/** Link (hash) do montador com a equipe codificada, ou null sem equipe. */
export function teamShareHref(team) {
  const code = encodeTeamShare(team);
  return code ? `#team?${TEAM_SHARE_PARAM}=${code}` : null;
}

/**
 * Decodifica o código da URL.
 * Retorna { ok: true, team } ou { ok: false, reason } — nunca uma equipe
 * parcial: link inválido não carrega nada.
 */
export function decodeTeamShare(code) {
  if (typeof code !== 'string' || !code || code.length > MAX_CODE_LENGTH)
    return { ok: false, reason: 'invalid' };
  const parts = code.split('-');
  if (parts[0] !== TEAM_SHARE_VERSION) return { ok: false, reason: 'version' };
  const raw = parts.slice(1);
  if (!raw.length) return { ok: false, reason: 'empty' };
  if (raw.length > MAX_TEAM) return { ok: false, reason: 'too-many' };
  const team = raw.map((part) => (/^\d{1,4}$/.test(part) ? Number(part) : NaN));
  if (team.some((id) => !pokemonById[id])) return { ok: false, reason: 'invalid' };
  if (new Set(team).size !== team.length) return { ok: false, reason: 'duplicate' };
  return { ok: true, team };
}

/**
 * Lê a equipe compartilhada da rota (hash sem o '#').
 * Sem o parâmetro, retorna null (navegação normal do montador).
 */
export function readTeamShare(route) {
  if (typeof route !== 'string' || !route.startsWith('team?')) return null;
  const params = new URLSearchParams(route.slice('team?'.length));
  if (!params.has(TEAM_SHARE_PARAM)) return null;
  const code = params.get(TEAM_SHARE_PARAM) ?? '';
  return { code, ...decodeTeamShare(code) };
}

export const TEAM_SHARE_ERRORS = {
  version:
    'Este link de equipe usa um formato mais novo do que esta versão do PokéAtlas entende. Atualize a página e tente de novo.',
  empty: 'Este link de equipe não traz nenhum Pokémon.',
  'too-many': `Este link traz mais de ${MAX_TEAM} Pokémon, então não é uma equipe válida do montador.`,
  duplicate: 'Este link repete o mesmo Pokémon, então não é uma equipe válida do montador.',
  invalid:
    'Este link de equipe está inválido ou incompleto. Confira se ele foi copiado inteiro e tente de novo.',
};

/**
 * Texto pronto para colar no Discord: resumo da equipe + link.
 * `entries`: [{ name, typesLabel, roleLabel }] na ordem da equipe.
 * O texto vai para a área de transferência, onde o observador de idioma
 * não alcança: com `lang: 'en'`, o cabeçalho/rodapé saem em inglês e o
 * chamador deve passar typesLabel/roleLabel já em inglês.
 */
export function discordTeamText(entries, url, lang = 'pt-BR') {
  const en = lang === 'en';
  const lines = entries.map(
    (entry, i) =>
      `${i + 1}. **${entry.name}**${entry.typesLabel ? ` (${entry.typesLabel})` : ''}${
        entry.roleLabel ? ` — ${entry.roleLabel}` : ''
      }`,
  );
  return [
    en ? '🎒 **My team on PokéAtlas**' : '🎒 **Minha equipe no PokéAtlas**',
    ...lines,
    '',
    en ? `Open in the Team Builder: ${url}` : `Abrir no Montador de Equipe: ${url}`,
  ].join('\n');
}
