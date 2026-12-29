import { pokemon } from './pokedex.js';
import { badgeByChapter, recordJourneyEvent } from './journeyDiary.js';
import exploration from './data/pue-exploration.json' with { type: 'json' };
import { currentTalentRanks } from './talentSave.js';

// Importação do save do Pokémon Ultimate Evolved (Godot) — 100% local.
//
// Princípios (docs do projeto): o arquivo é lido só no navegador (FileReader),
// a wiki apenas LÊ o save (nunca grava ou devolve um save modificado) e só o
// resumo da seção 5 vai para o localStorage — nunca o save inteiro. Nada aqui
// faz requisição de rede com conteúdo do save.
//
// Validação espelha o validate_import/save_compat.gd do jogo: JSON com
// `state`, pue_build "full", pue_version >= 1.x e game_version >= 0.4.0.

export const RESUMO_VERSION = 1;
export const SAVE_RESUMO_KEY = 'pokeatlas-save-summary';
// O jogo grava em save.json (espaço 1), save1.json (2) e save2.json (3).
export const SAVE_FILE_PATTERN = /^save\d*\.json$/i;

const MIN_PUE_VERSION = [1, 0, 0];
const MIN_GAME_VERSION = [0, 4, 0];
// O save usa "Nidoran F"/"Nidoran M"; a Pokédex do PokéAtlas usa ♀/♂.
const SPECIES_ALIASES = { 'Nidoran F': 'Nidoran♀', 'Nidoran M': 'Nidoran♂' };
const ID_BY_SPECIES = new Map(pokemon.map(({ id, name }) => [name, id]));
for (const [alias, name] of Object.entries(SPECIES_ALIASES)) {
  const id = ID_BY_SPECIES.get(name);
  if (id !== undefined) ID_BY_SPECIES.set(alias, id);
}

// Insígnias no save (ids do jogo) → etapa do Guia da wiki que as entrega.
// A wiki já segue a ordem do PUE: Vulcão é a 6ª e Pântano a 7ª.
export const badgeChapterBySaveId = new Map([
  ['boulder', 3],
  ['cascade', 5],
  ['thunder', 8],
  ['rainbow', 9],
  ['soul', 6],
  ['volcano', 7],
  ['marsh', 12],
  ['earth', 13],
]);

export const SAVE_PATHS = {
  windows: '%APPDATA%\\Godot\\app_userdata\\Project Ultimate Evolved\\save.json',
  android: 'Downloads/PokemonUltimateEvolved/save.json',
  macos: '~/Library/Application Support/Godot/app_userdata/Project Ultimate Evolved/save.json',
  linux: '~/.local/share/godot/app_userdata/Project Ultimate Evolved/save.json',
  unknown: 'pasta de dados do usuário do Godot · Project Ultimate Evolved (padrão do Godot)',
};

export function isSaveFileName(name) {
  return SAVE_FILE_PATTERN.test(String(name ?? ''));
}

export function detectSavePlatform(nav = globalThis.navigator) {
  const hint =
    `${nav?.userAgentData?.platform ?? ''} ${nav?.platform ?? ''} ${nav?.userAgent ?? ''}`.toLowerCase();
  if (/android/.test(hint)) return 'android';
  if (/win/.test(hint)) return 'windows';
  if (/mac/.test(hint)) return 'macos';
  if (/linux|x11|cros/.test(hint)) return 'linux';
  return 'unknown';
}

function parseVersion(value) {
  const match = /^(\d+)\.(\d+)(?:\.(\d+))?/.exec(String(value ?? ''));
  if (!match) return null;
  return [Number(match[1]), Number(match[2]), Number(match[3] ?? 0)];
}

function compareVersion(a, b) {
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] - b[i];
  }
  return 0;
}

/** Valida um save como o jogo faria. Retorna o objeto salvo ou lança Error em PT-BR. */
export function validateGameSave(input) {
  let save = input;
  if (typeof input === 'string') {
    try {
      save = JSON.parse(input);
    } catch {
      throw new Error('O arquivo não é um JSON válido.');
    }
  }
  if (!save || typeof save !== 'object' || Array.isArray(save))
    throw new Error('Isso não parece um save do PUE.');
  if (!save.state || typeof save.state !== 'object' || Array.isArray(save.state))
    throw new Error('Isso não parece um save do PUE: o campo "state" está ausente.');
  if (save.pue_build !== 'full')
    throw new Error('Save de outra build: este PokéAtlas só aceita arquivos com pue_build "full".');
  const pue = parseVersion(save.pue_version);
  if (!pue || compareVersion(pue, MIN_PUE_VERSION) < 0)
    throw new Error(
      `Save do PUE incompatível: esperada a versão 1.0.0 ou maior${
        save.pue_version ? ` (este save é ${save.pue_version})` : ''
      }.`,
    );
  const game = parseVersion(save.game_version);
  if (!game || compareVersion(game, MIN_GAME_VERSION) < 0)
    throw new Error(
      `Save do jogo antigo demais: esperada a versão 0.4.0 ou maior${
        save.game_version ? ` (este save é ${save.game_version})` : ''
      }.`,
    );
  if (!Array.isArray(save.state.party))
    throw new Error('Isso não parece um save do PUE: o campo "state.party" está ausente.');
  return save;
}

const cleanString = (value, max = 80) =>
  typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : null;

function cleanInt(value, min = 0, max = Number.MAX_SAFE_INTEGER) {
  if ((typeof value !== 'number' && typeof value !== 'string') || value === '') return null;
  const n = Math.round(Number(value));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : null;
}

function cleanBoolean(value) {
  return typeof value === 'boolean' ? value : null;
}

function cleanNumber(value, max = Number.MAX_SAFE_INTEGER) {
  if ((typeof value !== 'number' && typeof value !== 'string') || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? Math.min(max, n) : null;
}

function cleanLevel(value) {
  const n = cleanInt(value);
  return n !== null && n >= 1 && n <= 100 ? n : null;
}

function cleanStringList(value, maxCount = 1500, maxLength = 64) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  for (const item of value) {
    if (typeof item === 'string' && item && item.length <= maxLength) seen.add(item);
    if (seen.size >= maxCount) break;
  }
  return [...seen];
}

function cleanStatBlock(value, keys, maxValue) {
  const out = {};
  if (!value || typeof value !== 'object') return out;
  for (const key of keys) {
    const n = cleanInt(value[key], 0, maxValue);
    if (n !== null) out[key] = n;
  }
  return out;
}

const STAT_KEYS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];

function cleanBag(value) {
  const out = {};
  if (!value || typeof value !== 'object') return out;
  for (const [item, quantity] of Object.entries(value).slice(0, 200)) {
    const n = cleanInt(quantity, 0, 9999);
    if (item.length <= 64 && n !== null) out[item] = n;
  }
  return out;
}

function cleanTalentos(value) {
  const out = {};
  if (!value || typeof value !== 'object') return out;
  for (const [talent, rank] of Object.entries(value).slice(0, 60)) {
    const n = cleanInt(rank, 0, 10);
    if (talent.length <= 48 && n !== null && n > 0) out[talent] = n;
  }
  return out;
}

function cleanPokemon(mon) {
  if (!mon || typeof mon !== 'object') return null;
  const species = cleanString(mon.species, 40);
  if (!species) return null;
  const moves = cleanStringList(mon.moves, 8, 40);
  const clean = {
    species,
    nickname: cleanString(mon.nickname, 16),
    level: cleanLevel(mon.level),
    gender: cleanString(mon.gender, 10),
    nature: cleanString(mon.nature, 24),
    shiny: mon.shiny === true,
    // Marca Alfa (1.0.6): o save guarda pue_alfa; no resumo já importado, alfa.
    alfa: mon.pue_alfa === true || mon.alfa === true,
    friend: cleanInt(mon.friend, 0, 255),
    met_zone: cleanString(mon.met_zone, 60),
    met_level: cleanInt(mon.met_level, 0, 100),
    moves,
    moves2: cleanStringList(mon.moves2, 8, 40),
    active_loadout: cleanInt(mon.active_loadout, 0, 1),
    ivs: cleanStatBlock(mon.ivs, STAT_KEYS, 31),
    evs: cleanStatBlock(mon.evs, STAT_KEYS, 252),
    held: mon.held === '' ? '' : cleanString(mon.held, 40),
    ball: cleanString(mon.ball, 40),
    ability_slot: cleanInt(mon.ability_slot, 0, 3),
    hp: cleanInt(mon.hp, 0, 999),
    status: mon.status === '' ? '' : cleanString(mon.status, 32),
    xp: cleanInt(mon.xp),
    pp: cleanNumber(mon.pp, 9999),
    pp_ups: cleanInt(mon.pp_ups, 0, 3),
    egg: cleanBoolean(mon.egg),
    egg_steps: cleanInt(mon.egg_steps),
    battle_role: cleanString(mon.battle_role, 32),
    default_assist: cleanBoolean(mon.default_assist),
    default_wild: cleanBoolean(mon.default_wild),
    exp_share: cleanBoolean(mon.pue_exp_share ?? mon.exp_share),
    loyal: cleanBoolean(mon.loyal),
    evo_pending: cleanBoolean(mon.evo_pending),
    evo_cancelled_level: cleanInt(mon.evo_cancelled_level, 0, 100),
    ev_respec_used: cleanBoolean(mon.ev_respec_used),
    doces: cleanInt(mon.pue_doces),
    renomes: cleanInt(mon.pue_renomes),
    slot: cleanInt(mon.pue_slot ?? mon.slot),
    regiao: cleanInt(mon.pue_regiao ?? mon.regiao),
    owner: cleanString(mon.owner, 32),
    ot_id: cleanString(mon.ot_id, 32),
  };
  // Vontade/aversão só quando o próprio jogo já revelou (vista: true) —
  // decisão de spoiler pendente; por padrão não mostramos o que não viu.
  // No resumo já importado o campo é `vontade`; no save bruto é `pue_vontade`.
  const rawVontade = mon.vontade ?? mon.pue_vontade;
  const revealed = mon.vontade !== undefined || rawVontade?.vista === true;
  if (rawVontade && typeof rawVontade === 'object' && revealed) {
    try {
      const text = JSON.stringify(rawVontade);
      if (text.length <= 2000) clean.vontade = JSON.parse(text);
    } catch {
      /* ignora conteúdo corrompido */
    }
  }
  return clean;
}

function cleanPokemonList(value, maxCount = Infinity, party = false) {
  if (!Array.isArray(value)) return [];
  return value.slice(0, maxCount).flatMap((mon, index) => {
    const clean = cleanPokemon(mon);
    if (!clean) return [];
    if (party) clean.team_index = cleanInt(mon.team_index, 0, 5) ?? index;
    return [clean];
  });
}

function cleanCreche(value) {
  if (!value || typeof value !== 'object') return null;
  if (!Object.keys(value).length) return null;
  try {
    const text = JSON.stringify(value);
    return text.length > 10_000 ? null : JSON.parse(text);
  } catch {
    return null;
  }
}

/** Extrai o resumo (seção 5 do plano) de um save já validado. */
export function extractSaveSummary(save, now = new Date()) {
  const state = save.state;
  const flags = state.flags && typeof state.flags === 'object' ? state.flags : {};
  const pedidos = Object.keys(flags)
    .filter((key) => key.startsWith('pq_') && !key.startsWith('pqc_') && !key.endsWith('_ok'))
    .filter((key) => Number(flags[key]) >= 2)
    .map((key) => key.slice(3))
    .sort();
  const timestamp = save.saved_at;
  const hasTimestamp =
    typeof timestamp === 'number' || (typeof timestamp === 'string' && timestamp.trim() !== '');
  const savedDate = new Date(hasTimestamp ? Number(timestamp) * 1000 : NaN);
  const savedAt = Number.isFinite(savedDate.getTime()) ? savedDate.toISOString() : null;
  return {
    versao_resumo: RESUMO_VERSION,
    importado_em: now.toISOString(),
    pue_version: cleanString(save.pue_version, 20),
    game_version: cleanString(save.game_version, 20),
    save_gravado_em: savedAt,
    treinador: {
      nome: cleanString(state.player_name, 24) ?? 'Sem nome',
      rival: cleanString(state.rival_name, 24),
      inicial: cleanString(flags.pue_inicial, 40),
      tempo_segundos: cleanInt(state.play_time, 0) ?? 0,
      dinheiro: cleanInt(state.money, 0) ?? 0,
      localizacao: cleanString(save.location, 60),
      trainer_exp: cleanInt(state.trainer_exp),
      breeder_exp: cleanInt(state.breeder_exp),
    },
    insignias: cleanStringList(state.badges, 8, 24),
    dex: {
      capturados: cleanStringList(state.dex_caught),
      vistos: cleanStringList(state.dex_seen),
    },
    equipe: cleanPokemonList(state.party, 6, true),
    caixa: cleanPokemonList(state.box),
    pedidos_concluidos: pedidos.slice(0, 60),
    lugares_descobertos: Object.keys(flags)
      .filter((key) => key.startsWith('place_discovered_'))
      .map((key) => key.slice('place_discovered_'.length))
      .sort()
      .slice(0, 120),
    segredos_descobertos: Object.keys(flags)
      .filter((key) => key.startsWith('secret_discovered_'))
      .map((key) => key.slice('secret_discovered_'.length))
      .sort()
      .slice(0, 120),
    talentos: cleanTalentos(flags.pue_talentos),
    talentos_resets: cleanInt(flags.pue_talentos_resets),
    mochila: cleanBag(state.bag),
    creche: cleanCreche(state.daycare),
    // Caça Alfa personalizada: relógio do jogo na gravação (clock_minutes
    // acumulado; a hora do dia é o resto por 1440) e zonas visitadas
    // (flags visited_<zona>). Resumos antigos não têm os campos e a tela
    // trata como "a informar" até reimportar.
    relogio_jogo_minutos:
      state.clock_minutes != null &&
      Number.isFinite(Number(state.clock_minutes)) &&
      Number(state.clock_minutes) >= 0
        ? Math.round(Number(state.clock_minutes) * 100) / 100
        : null,
    zonas_visitadas: Object.keys(flags)
      .filter((key) => key.startsWith('visited_'))
      .map((key) => key.slice('visited_'.length))
      .sort()
      .slice(0, 200),
    // Depois da Liga (hub #pos-liga): 7 grupos de marcas do pós-jogo, lidos
    // das mesmas flags. Resumos antigos não têm o campo e a página trata
    // como "a informar" até reimportar (mesmo padrão da Caça Alfa).
    pos_jogo: extractPosJogo(flags),
  };
}

// Uids das aves dos habitats no ovo_chefe.gd (flags pue_ovo_<uid>/pue_ovos_<uid>).
export const BOSS_BIRD_UIDS = { articuno: 'sf_articuno', zapdos: 'r10_zapdos', moltres: 'vc_moltres' };
// Salas secretas do Santuário Lunar: pue_dg1_<sala> só é gravado para elas
// (ao abrir o baú); as demais salas não têm marca no save (dungeon1.gd).
export const SANCTUARY_SECRET_ROOMS = ['s1', 's2', 's3'];

function extractPosJogo(flags) {
  const flagBool = (key) => flags[key] === true;
  const flagInt = (key) => {
    const n = cleanInt(flags[key], 0, 999999);
    return n;
  };
  const ovos = {};
  for (const [ave, uid] of Object.entries(BOSS_BIRD_UIDS)) {
    ovos[ave] = { ovo: flagBool(`pue_ovo_${uid}`), total: flagInt(`pue_ovos_${uid}`) ?? 0 };
  }
  const revanchesIds = Object.keys(flags)
    .filter((key) => key.startsWith('pue_rev_') && flags[key] && typeof flags[key] === 'object')
    .map((key) => key.slice('pue_rev_'.length))
    .sort()
    .slice(0, 500);
  return {
    campeao: {
      hall_fama: flagBool('pue_hall_fama'),
      league_champion: flagBool('league_champion'),
    },
    mewtwo: {
      feito: flagBool('mewtwo_event_done'),
      capturado: flagBool('mewtwo_caught'),
      escapou: flagBool('mewtwo_gone'),
    },
    ovos,
    santuario: {
      vitorias: flagInt('pue_dg1_vitorias'),
      primeira: flagBool('pue_dg1_primeira'),
      salas_secretas: SANCTUARY_SECRET_ROOMS.filter((sala) => flagBool(`pue_dg1_${sala}`)),
    },
    revanches: {
      treinadores: revanchesIds,
      lia_especial: revanchesIds.includes('pue_lia_revanche'),
    },
    liga_edicoes: flagInt('pue_liga_edicoes'),
  };
}

/** Higieniza um resumo vindo do localStorage. Retorna null se não prestar. */
export function sanitizeSaveSummary(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  if (value.versao_resumo !== RESUMO_VERSION) return null;
  if (typeof value.pue_version !== 'string') return null;
  const treinador = value.treinador;
  const dex = value.dex;
  if (!treinador || typeof treinador !== 'object') return null;
  if (typeof treinador.nome !== 'string') return null;
  if (!dex || !Array.isArray(dex.capturados) || !Array.isArray(dex.vistos)) return null;
  const importadoEm =
    typeof value.importado_em === 'string' && Number.isFinite(Date.parse(value.importado_em))
      ? value.importado_em
      : null;
  const clean = rebuildStoredResumo(value, importadoEm ? new Date(importadoEm) : new Date(0));
  clean.importado_em = importadoEm;
  clean.save_gravado_em =
    typeof value.save_gravado_em === 'string' && Number.isFinite(Date.parse(value.save_gravado_em))
      ? value.save_gravado_em
      : null;
  return clean;
}

/** Reconstrói as flags do pós-jogo a partir do pos_jogo guardado (round-trip do resumo). */
function posJogoFlags(pos) {
  if (!pos || typeof pos !== 'object') return {};
  const flags = {};
  if (pos.campeao?.hall_fama) flags.pue_hall_fama = true;
  if (pos.campeao?.league_champion) flags.league_champion = true;
  if (pos.mewtwo?.feito) flags.mewtwo_event_done = true;
  if (pos.mewtwo?.capturado) flags.mewtwo_caught = true;
  if (pos.mewtwo?.escapou) flags.mewtwo_gone = true;
  for (const [ave, uid] of Object.entries(BOSS_BIRD_UIDS)) {
    const entry = pos.ovos?.[ave];
    if (!entry) continue;
    if (entry.ovo) flags[`pue_ovo_${uid}`] = true;
    if (Number.isInteger(entry.total) && entry.total > 0) flags[`pue_ovos_${uid}`] = entry.total;
  }
  const santuario = pos.santuario;
  if (santuario) {
    if (Number.isInteger(santuario.vitorias)) flags.pue_dg1_vitorias = santuario.vitorias;
    if (santuario.primeira) flags.pue_dg1_primeira = true;
    for (const sala of Array.isArray(santuario.salas_secretas) ? santuario.salas_secretas : [])
      if (SANCTUARY_SECRET_ROOMS.includes(sala)) flags[`pue_dg1_${sala}`] = true;
  }
  for (const id of Array.isArray(pos.revanches?.treinadores) ? pos.revanches.treinadores : [])
    if (typeof id === 'string' && id) flags[`pue_rev_${id}`] = {};
  if (Number.isInteger(pos.liga_edicoes)) flags.pue_liga_edicoes = pos.liga_edicoes;
  return flags;
}

function rebuildStoredResumo(value, importedAt) {
  const stateLike = {
    player_name: value.treinador?.nome,
    rival_name: value.treinador?.rival,
    play_time: value.treinador?.tempo_segundos,
    money: value.treinador?.dinheiro,
    trainer_exp: value.treinador?.trainer_exp,
    breeder_exp: value.treinador?.breeder_exp,
    location: value.treinador?.localizacao,
    party: value.equipe,
    box: value.caixa,
    bag: value.mochila,
    daycare: value.creche,
    clock_minutes: value.relogio_jogo_minutos,
    flags: {
      pue_inicial: value.treinador?.inicial,
      pue_talentos: value.talentos,
      pue_talentos_resets: value.talentos_resets,
      ...Object.fromEntries((value.zonas_visitadas ?? []).map((id) => ['visited_' + id, true])),
      ...Object.fromEntries(
        (value.lugares_descobertos ?? []).map((id) => ['place_discovered_' + id, true]),
      ),
      ...Object.fromEntries(
        (value.segredos_descobertos ?? []).map((id) => ['secret_discovered_' + id, true]),
      ),
      ...Object.fromEntries((value.pedidos_concluidos ?? []).map((id) => ['pq_' + id, 2])),
      ...posJogoFlags(value.pos_jogo),
    },
  };
  const fake = {
    pue_version: value.pue_version,
    game_version: value.game_version,
    location: value.treinador?.localizacao,
    saved_at: null,
    state: stateLike,
  };
  const resumo = extractSaveSummary(fake, importedAt);
  resumo.insignias = cleanStringList(value.insignias, 8, 24);
  resumo.dex = {
    capturados: cleanStringList(value.dex.capturados),
    vistos: cleanStringList(value.dex.vistos),
  };
  return resumo;
}

/** Converte nomes de espécies do save em ids da Pokédex do PokéAtlas. */
export function mapSpeciesNames(names) {
  const ids = new Set();
  const missing = [];
  for (const name of Array.isArray(names) ? names : []) {
    if (typeof name !== 'string' || !name) continue;
    const id = ID_BY_SPECIES.get(name);
    if (id === undefined) {
      if (!missing.includes(name)) missing.push(name);
    } else {
      ids.add(id);
    }
  }
  return { ids: [...ids], missing };
}

export function summarySpeciesIds(resumo) {
  return mapSpeciesNames(resumo?.dex?.capturados).ids;
}

/** Ids das etapas do Guia correspondentes às insígnias do save. */
export function summaryBadgeChapterIds(badges) {
  if (!Array.isArray(badges)) return [];
  return [
    ...new Set(badges.map((id) => badgeChapterBySaveId.get(id)).filter((id) => id !== undefined)),
  ];
}

export function describeBadges(badges) {
  if (!Array.isArray(badges)) return [];
  return badges.map((id) => {
    const chapter = badgeChapterBySaveId.get(id);
    const badge = chapter !== undefined ? badgeByChapter.get(chapter) : null;
    return badge ? { id, name: badge.name, city: badge.city } : { id, name: id, city: null };
  });
}

export function formatTempo(seconds) {
  const total = Math.max(0, Math.round(Number(seconds) || 0));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  return `${hours}h ${String(minutes).padStart(2, '0')}min`;
}

export function formatDinheiro(value) {
  return '$' + Math.max(0, Math.round(Number(value) || 0)).toLocaleString('pt-BR');
}

/** Visão pronta para a prévia de importação e para o cartão do resumo. */
export function describeResumo(resumo) {
  if (!resumo || typeof resumo !== 'object') return null;
  const dex = resumo.dex ?? {};
  const { ids, missing } = mapSpeciesNames(dex.capturados);
  const equipe = (Array.isArray(resumo.equipe) ? resumo.equipe : []).map((mon) => ({
    ...mon,
    id: ID_BY_SPECIES.get(mon.species) ?? null,
  }));
  const talents = currentTalentRanks(resumo);
  return {
    importadoEm: resumo.importado_em ?? null,
    saveGravadoEm: resumo.save_gravado_em ?? null,
    pueVersion: resumo.pue_version ?? null,
    gameVersion: resumo.game_version ?? null,
    treinador: {
      nome: resumo.treinador?.nome ?? 'Sem nome',
      rival: resumo.treinador?.rival ?? null,
      inicial: resumo.treinador?.inicial ?? null,
      localizacao: resumo.treinador?.localizacao ?? null,
      tempo: formatTempo(resumo.treinador?.tempo_segundos),
      dinheiro: formatDinheiro(resumo.treinador?.dinheiro),
      trainerExp: resumo.treinador?.trainer_exp ?? null,
      breederExp: resumo.treinador?.breeder_exp ?? null,
    },
    insignias: describeBadges(resumo.insignias),
    dex: {
      capturados: dex.capturados?.length ?? 0,
      capturadosMapeados: ids.length,
      vistos: dex.vistos?.length ?? 0,
      totalWiki: pokemon.length,
      faltandoNaWiki: missing,
    },
    pedidos: {
      concluidos: Array.isArray(resumo.pedidos_concluidos) ? resumo.pedidos_concluidos.length : 0,
      total: exploration.requests.length,
    },
    lugares: Array.isArray(resumo.lugares_descobertos) ? resumo.lugares_descobertos.length : 0,
    segredos: Array.isArray(resumo.segredos_descobertos) ? resumo.segredos_descobertos.length : 0,
    equipe,
    caixa: Array.isArray(resumo.caixa) ? resumo.caixa.length : 0,
    mochila:
      resumo.mochila && typeof resumo.mochila === 'object' ? Object.keys(resumo.mochila).length : 0,
    talentos: talents.spentTotal,
    talentosDesconhecidos: talents.unknown,
    talentosResets: resumo.talentos_resets ?? null,
    creche: Boolean(resumo.creche),
  };
}

/**
 * Mescla o resumo no Diário: capturas e insígnias viram eventos datados pela
 * gravação do save (saved_at). Registros manuais já existentes são mantidos —
 * reimportar não apaga anotação de ninguém.
 */
export function mergeJourneyEvents(events, resumo) {
  const at = resumo?.save_gravado_em || resumo?.importado_em;
  if (!at) return Array.isArray(events) ? events : [];
  let next = Array.isArray(events) ? events : [];
  for (const id of summarySpeciesIds(resumo)) next = recordJourneyEvent(next, 'capture', id, at);
  for (const chapter of summaryBadgeChapterIds(resumo?.insignias))
    next = recordJourneyEvent(next, 'badge', chapter, at);
  return next;
}

/** Exporta o resumo como arquivo do jogador (nunca o save inteiro). */
export function resumoFileName(now = new Date()) {
  return `pokeatlas-resumo-${now.toISOString().slice(0, 10)}.json`;
}

/** Valida um resumo exportado (backup do resumo, seção 7.9). */
export function parseResumoExport(input) {
  let value = input;
  if (typeof input === 'string') {
    if (input.length > 5 * 1024 * 1024) throw new Error('Arquivo de resumo grande demais.');
    try {
      value = JSON.parse(input);
    } catch {
      throw new Error('O arquivo não é um JSON válido.');
    }
  }
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Isso não parece um resumo do PokéAtlas.');
  if (value.versao_resumo === undefined)
    throw new Error('Isso não parece um resumo do PokéAtlas: falta o campo "versao_resumo".');
  if (value.versao_resumo !== RESUMO_VERSION)
    throw new Error(
      `Versão de resumo não suportada: esperada a ${RESUMO_VERSION}${
        value.versao_resumo ? ` (o arquivo tem ${value.versao_resumo})` : ''
      }.`,
    );
  const resumo = sanitizeSaveSummary(value);
  if (!resumo) throw new Error('O resumo está incompleto ou corrompido.');
  return resumo;
}
