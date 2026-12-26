import { pokemon } from './pokedex.js';
import { mapSpeciesNames } from './saveImport.js';
import exploration from './data/pue-exploration.json' with { type: 'json' };

// ---------------------------------------------------------------------------
// Meu Treinador enriquecido — lógica pura de dados (sem tela, sem storage).
//
// Tudo aqui é calculado SOMENTE do resumo do save produzido por
// extractSaveSummary/sanitizeSaveSummary (src/saveImport.js), que por sua
// vez só carrega campos verificáveis do save bruto. Nenhuma função lê o
// save bruto, faz rede ou persiste qualquer coisa: o save segue
// somente-leitura, 100% local, e só o resumo existe fora dele.
//
// Invariantes herdados do parser e preservados aqui:
// - IVs/EVs existem no resumo apenas como dados pessoais do próprio
//   treinador; estas funções não os expõem em selos nem em destaques
//   públicos — collectionStats nem os lê.
// - vontade/aversão: o resumo só os carrega quando o jogo já revelou
//   (vista: true); estas funções não os leem de forma alguma.
// - Nenhum selo tem condição que o resumo não prove: cada selo abaixo cita
//   o campo do resumo que o sustenta, e `current`/`missing` são os números
//   desse campo.
// ---------------------------------------------------------------------------

const pct = (part, total) => (total > 0 ? Math.round((part / total) * 1000) / 10 : 0);
const list = (value) => (Array.isArray(value) ? value : []);
const mons = (resumo) => [
  ...list(resumo?.equipe).map((mon) => ({ ...mon, party: true })),
  ...list(resumo?.caixa).map((mon) => ({ ...mon, party: false })),
];

/**
 * Progresso da jornada a partir do resumo.
 * Retorna contagens e percentuais da Pokédex (capturados/vistos sobre o
 * total da Pokédex nacional da wiki), insígnias (sobre 8), pedidos,
 * lugares/segredos descobertos e os marcos que o próprio resumo já expõe
 * em pos_jogo (campeão, Mewtwo, Santuário, ovos das aves, revanches).
 */
export function journeyProgress(resumo, { totalSpecies = pokemon.length } = {}) {
  const caught = mapSpeciesNames(list(resumo?.dex?.capturados));
  const seenNames = list(resumo?.dex?.vistos);
  const seen = mapSpeciesNames(seenNames);
  const badges = list(resumo?.insignias);
  const pos = resumo?.pos_jogo ?? {};
  return {
    dex: {
      caught: caught.ids.length,
      caughtRaw: list(resumo?.dex?.capturados).length,
      caughtUnmapped: caught.missing,
      seen: seen.ids.length,
      seenRaw: seenNames.length,
      total: totalSpecies,
      caughtPct: pct(caught.ids.length, totalSpecies),
      seenPct: pct(seen.ids.length, totalSpecies),
    },
    badges: { count: badges.length, total: 8, ids: badges },
    requests: {
      done: list(resumo?.pedidos_concluidos).length,
      total: exploration.requests.length,
    },
    placesDiscovered: list(resumo?.lugares_descobertos).length,
    secretsDiscovered: list(resumo?.segredos_descobertos).length,
    zonesVisited: list(resumo?.zonas_visitadas).length,
    playTimeSeconds: resumo?.treinador?.tempo_segundos ?? 0,
    money: resumo?.treinador?.dinheiro ?? 0,
    milestones: {
      champion: Boolean(pos.campeao?.hall_fama || pos.campeao?.league_champion),
      mewtwoDone: Boolean(pos.mewtwo?.feito),
      mewtwoCaught: Boolean(pos.mewtwo?.capturado),
      sanctuaryVictories: pos.santuario?.vitorias ?? null,
      sanctuarySecretRooms: list(pos.santuario?.salas_secretas).length,
      bossBirdEggs: Object.values(pos.ovos ?? {}).filter((entry) => entry?.ovo).length,
      rematches: list(pos.revanches?.treinadores).length,
      leagueEditions: pos.liga_edicoes ?? null,
    },
  };
}

const seal = (id, title, current, goal) => ({
  id,
  title,
  current: Math.min(current, goal),
  goal,
  unlocked: current >= goal,
  missing: Math.max(0, goal - current),
});

/**
 * Selos locais do save. Cada condição usa um único campo verificável do
 * resumo (citado no comentário); estado = { current, goal, unlocked,
 * missing } em números — nada de condição que o save não prove.
 */
export function saveSeals(resumo) {
  const progress = journeyProgress(resumo);
  const all = mons(resumo);
  const collection = collectionStats(resumo);
  const playHours = progress.playTimeSeconds / 3600;
  return [
    seal('primeira-insignia', 'Primeira insígnia', progress.badges.count, 1), // resumo.insignias
    seal('meia-jornada', 'Meia jornada', progress.badges.count, 4),
    seal('oito-insignias', 'Oito insígnias', progress.badges.count, 8),
    seal('hall-da-fama', 'Hall da Fama', progress.milestones.champion ? 1 : 0, 1), // pos_jogo.campeao
    seal('primeira-captura', 'Primeira captura', progress.dex.caught, 1), // dex.capturados (mapeados)
    seal('colecionador-25', 'Colecionador · 25 espécies', progress.dex.caught, 25),
    seal('pesquisador-75', 'Pesquisador · 75 espécies', progress.dex.caught, 75),
    seal('dex-150', 'Pokédex · 150 espécies', progress.dex.caught, 150),
    seal('observador-50', 'Observador · 50 vistos', progress.dex.seen, 50), // dex.vistos (mapeados)
    seal('observador-150', 'Observador · 150 vistos', progress.dex.seen, 150),
    seal('equipe-cheia', 'Equipe cheia', list(resumo?.equipe).length, 6), // resumo.equipe
    seal('colecao-30', 'Coleção · 30 Pokémon', collection.total, 30), // equipe + caixa
    seal('nivel-50', 'Um Pokémon no nível 50', collection.levels.max ?? 0, 50), // level dos Mons
    seal('nivel-100', 'Um Pokémon no nível 100', collection.levels.max ?? 0, 100),
    seal('shiny-1', 'Um shiny na coleção', collection.shiny, 1), // mon.shiny
    seal('alfa-1', 'Um Alfa na coleção', collection.alfa, 1), // mon.alfa (pue_alfa)
    seal('explorador-10', 'Explorador · 10 lugares', progress.placesDiscovered, 10), // lugares_descobertos
    seal('segredos-3', 'Caça-segredos · 3 segredos', progress.secretsDiscovered, 3), // segredos_descobertos
    seal('pedidos-5', 'Prestativo · 5 pedidos', progress.requests.done, 5), // pedidos_concluidos
    seal(
      'santuario-1',
      'Santuário Lunar · primeira vitória',
      progress.milestones.sanctuaryVictories ?? 0, // pos_jogo.santuario.vitorias
      1,
    ),
    seal('mewtwo', 'O evento do Mewtwo', progress.milestones.mewtwoDone ? 1 : 0, 1), // pos_jogo.mewtwo.feito
    seal('tempo-10h', '10 horas de jornada', Math.floor(playHours), 10), // treinador.tempo_segundos
  ];
}

/** Resumo dos selos: { unlocked, total, percent }. */
export function saveSealsSummary(resumo) {
  const seals = saveSeals(resumo);
  const unlocked = seals.filter((entry) => entry.unlocked).length;
  return { unlocked, total: seals.length, percent: pct(unlocked, seals.length) };
}

const TYPES_BY_ID = new Map(pokemon.map((entry) => [entry.id, entry.types]));

/**
 * Estatísticas da coleção (equipe + caixa do resumo): distribuição por
 * tipo (tipos da Pokédex da wiki pela espécie de cada Mon), níveis
 * (média/maior, ovos fora da conta de níveis), contagens de shiny/Alfa e
 * destaques da equipe e da coleção. Não lê ivs, evs nem vontade.
 */
export function collectionStats(resumo) {
  const all = mons(resumo);
  const eggs = all.filter((mon) => mon.egg === true);
  const hatched = all.filter((mon) => mon.egg !== true);
  const byType = new Map();
  let unmapped = 0;
  for (const mon of hatched) {
    const id = mapSpeciesNames([mon.species]).ids[0];
    const types = id != null ? TYPES_BY_ID.get(id) : null;
    if (!types) {
      unmapped++;
      continue;
    }
    for (const type of types) byType.set(type, (byType.get(type) ?? 0) + 1);
  }
  const leveled = hatched.filter((mon) => Number.isFinite(mon.level));
  const highest = leveled.reduce(
    (best, mon) => (best == null || mon.level > best.level ? mon : best),
    null,
  );
  const party = all.filter((mon) => mon.party && mon.egg !== true);
  const partyLeveled = party.filter((mon) => Number.isFinite(mon.level));
  const partyHighest = partyLeveled.reduce(
    (best, mon) => (best == null || mon.level > best.level ? mon : best),
    null,
  );
  const brief = (mon) =>
    mon == null
      ? null
      : {
          species: mon.species,
          nickname: mon.nickname ?? null,
          level: mon.level ?? null,
          shiny: mon.shiny === true,
          alfa: mon.alfa === true,
        };
  return {
    total: all.length,
    partySize: list(resumo?.equipe).length,
    boxSize: list(resumo?.caixa).length,
    eggs: eggs.length,
    distinctSpecies: new Set(hatched.map((mon) => mon.species)).size,
    unmappedSpecies: unmapped,
    shiny: hatched.filter((mon) => mon.shiny === true).length,
    alfa: hatched.filter((mon) => mon.alfa === true).length,
    byType: [...byType.entries()]
      .map(([type, count]) => ({ type, count }))
      .sort((a, b) => b.count - a.count || a.type.localeCompare(b.type)),
    levels: {
      count: leveled.length,
      mean: leveled.length
        ? Math.round((leveled.reduce((sum, mon) => sum + mon.level, 0) / leveled.length) * 100) / 100
        : null,
      max: highest?.level ?? null,
      highest: brief(highest),
    },
    party: {
      size: party.length,
      meanLevel: partyLeveled.length
        ? Math.round(
            (partyLeveled.reduce((sum, mon) => sum + mon.level, 0) / partyLeveled.length) * 100,
          ) / 100
        : null,
      highest: brief(partyHighest),
      shiny: party.filter((mon) => mon.shiny === true).length,
      alfa: party.filter((mon) => mon.alfa === true).length,
    },
  };
}
