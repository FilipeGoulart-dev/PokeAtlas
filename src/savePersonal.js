import catalogue from './data/pba-game-catalogues.json' with { type: 'json' };
import { pokemon, pokemonById } from './pokedex.js';
import {
  pueBattle,
  pueBattleMoves,
  pueHeldItems,
  pueNatures,
  puePpCapacity,
  pueStatKeys,
  pueStats,
} from './pueBattle.js';
import { FISHING, PROGRESS, SWIMMERS, saveStatusSets, statusOf } from './pueProgress.js';
import { describeResumo, formatDinheiro, formatTempo, mapSpeciesNames } from './saveImport.js';
import { attemptsForChance } from './shinyHunts.js';
import { statuses } from './savedBattleScenarios.js';
import hiddenAbilities from './data/pue-hidden-abilities.json' with { type: 'json' };
export { TALENT_SAVE_ID_TO_DATASET, currentTalentRanks } from './talentSave.js';

// Áreas pessoais do save (equipe no simulador, Caça Shiny personalizada,
// Creche/Talentos e cartão do treinador). Tudo deriva do resumo local já
// importado — nenhum dado novo sai do navegador. IVs/EVs e vontade/aversão
// só aparecem aqui (áreas pessoais); o cartão compartilhável não os inclui.
// Campo ausente vira "a informar"/aviso, nunca valor inventado.

export const SHINY_DENOMINATOR = 4096;
export const SHINY_ATTEMPTS_50 = attemptsForChance(0.5, SHINY_DENOMINATOR);

const moveById = new Map(catalogue.moves.map((move) => [move.id, move]));
const itemById = new Map(catalogue.items.map((item) => [item.id, item]));

export const titleCaseId = (id) =>
  String(id ?? '')
    .split('_')
    .filter(Boolean)
    .map((part, index) => (index === 0 ? part.charAt(0).toUpperCase() + part.slice(1) : part))
    .join(' ');

export function speciesIdByName(name) {
  return mapSpeciesNames([name]).ids[0] ?? null;
}

export function moveName(id) {
  return moveById.get(id)?.name ?? titleCaseId(id);
}

export function itemName(id) {
  const item = itemById.get(id);
  return item ? (item.guideNamePt ?? item.name) : titleCaseId(id);
}

/**
 * Visão de um Pokémon do resumo para a área pessoal e para o simulador.
 * Stats são calculados pela wiki (ficha do PUE + nível/IV/EV/natureza);
 * a ability é cruzada pelo ability_slot com a ficha da espécie, porque o
 * save não guarda o nome dela. Avisos explicam cada aproximação.
 */
export function teamMemberView(mon) {
  if (!mon || typeof mon !== 'object' || !mon.species) return null;
  const id = speciesIdByName(mon.species);
  const species = id ? (pueBattle.species[id] ?? null) : null;
  const warnings = [];
  if (!id) warnings.push(`Espécie "${mon.species}" não foi encontrada na Pokédex da wiki.`);
  else if (!species)
    warnings.push(
      `${mon.species} não está na base de batalha do PUE ${pueBattle.version} da wiki; ` +
        'stats e golpes do simulador ficam a informar.',
    );

  const nature = pueNatures.includes(mon.nature) ? mon.nature : null;
  if (mon.nature && !nature) warnings.push(`Natureza "${mon.nature}" fora da lista do simulador.`);
  else if (!mon.nature)
    warnings.push('Natureza ausente no resumo; o simulador usa natureza neutra.');
  const level =
    Number.isInteger(mon.level) && mon.level >= 1 && mon.level <= 100 ? mon.level : null;
  if (!level) warnings.push('Nível ausente no resumo; o simulador usa 50 como referência.');

  // ability_slot 2 é a Habilidade Oculta da espécie (habilidade_oculta.gd);
  // 0 e 1 são as comuns da ficha de batalha.
  const hiddenAbilityId = id ? (hiddenAbilities.species[id] ?? null) : null;
  const abilityId =
    species && Number.isInteger(mon.ability_slot)
      ? mon.ability_slot === 2
        ? hiddenAbilityId
        : (species.abilities[mon.ability_slot] ?? null)
      : null;
  if (species && !abilityId)
    warnings.push(
      `ability_slot ${mon.ability_slot ?? 'a informar'} não corresponde a uma habilidade ` +
        'da ficha da espécie; habilidade a informar.',
    );

  const ivs = {};
  const evs = {};
  for (const key of pueStatKeys) {
    if (Number.isInteger(mon.ivs?.[key])) ivs[key] = mon.ivs[key];
    if (Number.isInteger(mon.evs?.[key])) evs[key] = mon.evs[key];
  }
  const missingIvs = pueStatKeys.filter((key) => !(key in ivs));
  const missingEvs = pueStatKeys.filter((key) => !(key in evs));
  if (missingIvs.length)
    warnings.push(
      `IVs ausentes no resumo (${missingIvs.join(', ')}): o simulador assume 31 nesses atributos.`,
    );
  if (missingEvs.length)
    warnings.push(
      `EVs ausentes no resumo (${missingEvs.join(', ')}): o simulador assume 0 nesses atributos.`,
    );

  const stats =
    species && level ? pueStats(species, { level, ivs, evs, nature: nature ?? 'hardy' }) : null;
  let hpPercent = 100;
  if (Number.isInteger(mon.hp) && mon.hp <= 0) {
    hpPercent = 1;
    warnings.push('HP atual 0 no save (desmaiado); o simulador abre com 1% de HP.');
  } else if (stats && Number.isInteger(mon.hp)) {
    hpPercent = Math.min(100, Math.max(1, Math.round((mon.hp / stats.hp) * 100)));
  } else if (!Number.isInteger(mon.hp)) {
    warnings.push('HP atual ausente no resumo; o simulador usa 100%.');
  }

  const held = typeof mon.held === 'string' && mon.held ? mon.held : '';
  const heldInSimulator = held && pueHeldItems.some((item) => item.id === held);
  if (held && !heldInSimulator)
    warnings.push(
      `Item segurado "${itemName(held)}" não tem efeito modelado no simulador; entra como "outro item".`,
    );

  const describeMove = (moveId) => {
    const move = moveById.get(moveId);
    return {
      id: moveId,
      name: moveName(moveId),
      category: move?.category ?? null,
      type: move?.type ?? null,
      power: move?.power ?? null,
    };
  };
  const moves = (Array.isArray(mon.moves) ? mon.moves : []).map(describeMove);
  const moves2 = (Array.isArray(mon.moves2) ? mon.moves2 : []).map(describeMove);
  const simulatorMoves = species && level ? pueBattleMoves(species, level) : [];
  const simulatorMoveIds = new Set(simulatorMoves.map((move) => move.id));
  const activeMoves = mon.active_loadout === 1 ? moves2 : moves;
  const pick = activeMoves.find((move) => simulatorMoveIds.has(move.id))?.id ?? null;
  const outsideSimulator = activeMoves.filter((move) => !simulatorMoveIds.has(move.id));
  // Duas causas bem diferentes, avisos separados: golpe de status nunca entra
  // no cálculo de dano (não é erro); golpe de dano fora da lista da espécie
  // neste nível indica learnset divergente entre o save e a base da wiki.
  const statusOutside = outsideSimulator.filter((move) => move.category === 'status');
  const damageOutside = outsideSimulator.filter((move) => move.category !== 'status');
  if (species && statusOutside.length)
    warnings.push(
      `Golpes de status do save (${statusOutside.map((move) => move.name).join(', ')}) ` +
        'não entram no cálculo de dano do simulador — é o comportamento esperado, não um erro.',
    );
  if (species && damageOutside.length)
    warnings.push(
      `Golpe(s) de dano fora da lista da espécie neste nível na base de batalha ` +
        `do PUE ${pueBattle.version} da wiki: ${damageOutside.map((move) => move.name).join(', ')}. ` +
        'Se o seu jogo está numa versão mais nova, o learnset pode ter mudado lá; ' +
        'atualizar a base de batalha da wiki para a versão atual do jogo resolve.',
    );
  if (species && activeMoves.length && !pick)
    warnings.push(
      'Nenhum golpe do save está na lista de dano do simulador; ele escolhe o primeiro da lista.',
    );

  // Vontade/aversão só quando o jogo já revelou: o resumo já descarta o não
  // revelado, e aqui repetimos a trava por segurança (spoiler).
  const vontade =
    mon.vontade && typeof mon.vontade === 'object' && mon.vontade.vista !== false
      ? {
          vontade: mon.vontade.v ? titleCaseId(mon.vontade.v) : null,
          aversao: mon.vontade.a ? titleCaseId(mon.vontade.a) : null,
        }
      : null;
  const status = mon.status || null;
  const knownStatus = ['burn', 'poison', 'paralysis', 'sleep', 'freeze'].includes(status);
  if (status && !knownStatus) warnings.push(`Condição "${status}" não é modelada no simulador.`);
  const ppUps = Number.isInteger(mon.pp_ups) ? mon.pp_ups : null;
  const pp = Number.isFinite(mon.pp) ? mon.pp : null;
  const ppCapacity = species ? puePpCapacity({ species, ppUps: ppUps ?? 0 }) : null;
  if (pp !== null && ppCapacity !== null && pp > ppCapacity)
    warnings.push(
      'PP do save excede a capacidade da base da wiki; o simulador usa o limite da wiki.',
    );

  return {
    id,
    species: mon.species,
    nickname: mon.nickname || null,
    level,
    gender: mon.gender || null,
    nature,
    shiny: mon.shiny === true,
    alfa: mon.alfa === true || mon.pue_alfa === true,
    friend: Number.isInteger(mon.friend) ? mon.friend : null,
    metZone: mon.met_zone || null,
    metLevel: Number.isInteger(mon.met_level) ? mon.met_level : null,
    ball: mon.ball ? itemName(mon.ball) : null,
    held: held ? itemName(held) : null,
    heldKnown: typeof mon.held === 'string',
    ability: abilityId
      ? {
          id: abilityId,
          hidden: mon.ability_slot === 2,
          name: abilityId
            .split('_')
            .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
            .join(' '),
        }
      : null,
    ivs,
    evs,
    ivTotal: Object.values(ivs).reduce((sum, value) => sum + value, 0),
    evTotal: Object.values(evs).reduce((sum, value) => sum + value, 0),
    ivComplete: missingIvs.length === 0,
    evComplete: missingEvs.length === 0,
    stats,
    hp: Number.isInteger(mon.hp) ? mon.hp : null,
    hpPercent,
    moves,
    moves2,
    activeMoves,
    activeLoadout: Number.isInteger(mon.active_loadout) ? mon.active_loadout : null,
    status,
    statusLabel: status ? (statuses[status] ?? titleCaseId(status)) : null,
    statusKnown: typeof mon.status === 'string',
    xp: Number.isInteger(mon.xp) ? mon.xp : null,
    pp,
    ppUps,
    egg: typeof mon.egg === 'boolean' ? mon.egg : null,
    eggSteps: Number.isInteger(mon.egg_steps) ? mon.egg_steps : null,
    battleRole: mon.battle_role ?? null,
    defaultAssist: typeof mon.default_assist === 'boolean' ? mon.default_assist : null,
    defaultWild: typeof mon.default_wild === 'boolean' ? mon.default_wild : null,
    expShare: typeof mon.exp_share === 'boolean' ? mon.exp_share : null,
    loyal: typeof mon.loyal === 'boolean' ? mon.loyal : null,
    evoPending: typeof mon.evo_pending === 'boolean' ? mon.evo_pending : null,
    evoCancelledLevel: Number.isInteger(mon.evo_cancelled_level) ? mon.evo_cancelled_level : null,
    evRespecUsed: typeof mon.ev_respec_used === 'boolean' ? mon.ev_respec_used : null,
    doces: Number.isInteger(mon.doces) ? mon.doces : null,
    renomes: Number.isInteger(mon.renomes) ? mon.renomes : null,
    slot: Number.isInteger(mon.slot) ? mon.slot : null,
    regiao: Number.isInteger(mon.regiao) ? mon.regiao : null,
    owner: mon.owner ?? null,
    otId: mon.ot_id ?? null,
    vontade,
    warnings,
    // Lado pronto para o simulador existente (mesmo formato dos cenários salvos).
    side: id
      ? {
          id,
          level: level ?? 50,
          hpPercent,
          ...(nature ? { nature } : {}),
          ...(abilityId ? { ability: abilityId } : {}),
          ...(held ? { item: heldInSimulator ? held : 'other' } : {}),
          ...(knownStatus ? { status } : {}),
          ...(ppUps !== null ? { ppUps } : {}),
          ...(pp !== null && ppCapacity !== null ? { currentPp: Math.min(pp, ppCapacity) } : {}),
          ...(Number.isInteger(mon.friend)
            ? { friendship: Math.min(255, Math.max(0, mon.friend)) }
            : {}),
          ivs,
          evs,
        }
      : null,
    pick,
  };
}

export function teamViews(resumo) {
  return (Array.isArray(resumo?.equipe) ? resumo.equipe : []).map(teamMemberView).filter(Boolean);
}

export function saveTeamSlots(resumo) {
  if (!Array.isArray(resumo?.equipe)) return [];
  return resumo.equipe
    .slice(0, 6)
    .map((mon, index) => {
      const member = teamMemberView(mon);
      const slot =
        Number.isInteger(mon?.team_index) && mon.team_index >= 0 && mon.team_index < 6
          ? mon.team_index
          : index;
      return member ? { ...member, index: slot, origin: 'equipe' } : null;
    })
    .filter(Boolean);
}

export function boxViews(resumo, ids = null, limit = Infinity) {
  if (!Array.isArray(resumo?.caixa)) return [];
  return resumo.caixa
    .slice(0, limit)
    .map((mon, index) => {
      if (ids && !ids.has(speciesIdByName(mon?.species))) return null;
      const member = teamMemberView(mon);
      return member ? { ...member, index, origin: 'caixa' } : null;
    })
    .filter(Boolean);
}

/** Associa cada slot aos dados de um indivíduo, não apenas à espécie. */
export function teamBuilderMembers(team, resumo, source) {
  const slots = saveTeamSlots(resumo);
  const party = slots.filter((member) => member.id);
  const box = boxViews(resumo, new Set(team)).filter((member) => member.id);
  const used = new Set();
  return team.map((id, index) => {
    const sameSlot = slots.find((member) => member.index === index);
    const candidates = [
      ...(source === 'save' && sameSlot?.id === id ? [sameSlot] : []),
      ...party.filter((member) => member.id === id),
      ...box.filter((member) => member.id === id),
    ];
    const member = candidates.find(
      (candidate) => !used.has(`${candidate.origin}:${candidate.index}`),
    );
    if (!member) return null;
    used.add(`${member.origin}:${member.index}`);
    return member;
  });
}

/** Equipe do save no formato do seletor "Minha equipe" do simulador. */
export function simulatorPlayerTeam(resumo) {
  const members = saveTeamSlots(resumo)
    .filter((member) => member.side)
    .map((member) => ({
      index: member.index,
      label: `${member.nickname || member.species} · ${member.level ? `Nv. ${member.level}` : 'nível a informar'}`,
      side: member.side,
      pick: member.pick,
      warnings: member.warnings,
    }));
  return members.length ? { name: resumo?.treinador?.nome ?? null, members } : null;
}

function bestBySpecies(registros, chanceKey) {
  const best = new Map();
  for (const registro of registros) {
    const current = best.get(registro.dex_id);
    if (!current || registro[chanceKey] > current[chanceKey]) best.set(registro.dex_id, registro);
  }
  return best;
}

/**
 * Caça Shiny personalizada: shinies possuídos (equipe + caixa do resumo) e
 * alvos restantes (todas as espécies sem shiny possuído), com o melhor ponto
 * de pesca (PUE 1.0.11) e de nadadores (PUE 1.0.11) quando os datasets têm a
 * espécie. Chance shiny é 1/4096 por Pokémon encontrado; a chance combinada
 * na pesca é peso dentro da faixa × 1/4096, rotulada como tal na tela.
 */
export function shinyPersonal(resumo) {
  const owned = [
    ...(Array.isArray(resumo?.equipe) ? resumo.equipe : []).map((mon) => ({
      mon,
      origem: 'equipe',
    })),
    ...(Array.isArray(resumo?.caixa) ? resumo.caixa : []).map((mon) => ({
      mon,
      origem: 'caixa',
    })),
  ]
    .filter(({ mon }) => mon?.shiny === true)
    .map(({ mon, origem }) => ({ ...teamMemberView(mon), origem }))
    .filter((member) => member.species);
  const ownedSpeciesIds = new Set(owned.map((member) => member.id).filter(Boolean));
  const sets = saveStatusSets(resumo);
  const bestFishing = bestBySpecies(FISHING.registros, 'chance_na_faixa_pct');
  const bestSwimmer = bestBySpecies(SWIMMERS.registros, 'chance_tabela_pct');
  const fishingExclusive = new Set(FISHING.exclusivas_da_pesca);
  const swimmerExclusive = new Set(
    SWIMMERS.registros.filter((r) => r.exclusivo_da_agua).map((r) => r.dex_id),
  );

  const targets = pokemon
    .filter((entry) => !ownedSpeciesIds.has(entry.id))
    .map((entry) => {
      const fishing = bestFishing.get(entry.id) ?? null;
      const swimmer = bestSwimmer.get(entry.id) ?? null;
      return {
        id: entry.id,
        name: entry.name,
        status: statusOf(sets, entry.id),
        exclusivaPesca: fishingExclusive.has(entry.name),
        exclusivaAgua: swimmerExclusive.has(entry.id),
        pesca: fishing
          ? {
              zona: fishing.zona,
              faixa: fishing.faixa,
              varaMinima: fishing.vara_minima,
              nivelMin: fishing.nivel_min,
              nivelMax: fishing.nivel_max,
              chanceNaFaixaPct: fishing.chance_na_faixa_pct,
              // Por fisgada que cai nesta faixa, antes de tesouro (7%) e corrente.
              shinyNaFaixaPct: fishing.chance_na_faixa_pct / SHINY_DENOMINATOR,
            }
          : null,
        nadadores: swimmer
          ? {
              local: swimmer.local,
              tipoAgua: swimmer.tipo_agua,
              nivelMin: swimmer.nivel_min,
              nivelMax: swimmer.nivel_max,
              chanceNaTabelaPct: swimmer.chance_tabela_pct,
              shinyNaTabelaPct: swimmer.chance_tabela_pct / SHINY_DENOMINATOR,
            }
          : null,
        melhorChancePct: Math.max(
          fishing?.chance_na_faixa_pct ?? 0,
          swimmer?.chance_tabela_pct ?? 0,
        ),
      };
    })
    .sort(
      (a, b) =>
        Number(b.exclusivaPesca) - Number(a.exclusivaPesca) ||
        Number(b.exclusivaAgua) - Number(a.exclusivaAgua) ||
        b.melhorChancePct - a.melhorChancePct ||
        a.id - b.id,
    );

  return {
    owned,
    targets,
    exclusivasPescaRestantes: targets.filter((target) => target.exclusivaPesca),
    denominator: SHINY_DENOMINATOR,
    attempts50: SHINY_ATTEMPTS_50,
    versoes: { pesca: FISHING._meta.versao_jogo, nadadores: SWIMMERS._meta.versao_jogo },
  };
}

function collectDaycareMons(value, depth, found, seen) {
  if (!value || typeof value !== 'object' || depth > 3) return;
  if (typeof value.species === 'string' && value.species) {
    const key = JSON.stringify(value).slice(0, 400);
    if (!seen.has(key)) {
      seen.add(key);
      found.push(value);
    }
    return;
  }
  for (const entry of Array.isArray(value) ? value : Object.values(value))
    collectDaycareMons(entry, depth + 1, found, seen);
}

/**
 * Estado da creche a partir do resumo. O formato interno de `daycare` não é
 * documentado nos datasets extraídos, então a leitura é defensiva: Pokémon
 * com campo `species` são reconhecidos em qualquer profundidade rasa, campos
 * escalares são listados como estão e o resto fica "a informar".
 */
export function daycareView(resumo) {
  const creche = resumo?.creche;
  const breederExp = resumo?.treinador?.breeder_exp ?? null;
  if (!creche || typeof creche !== 'object' || !Object.keys(creche).length)
    return { vazia: true, mons: [], campos: [], breederExp };
  const rawMons = [];
  collectDaycareMons(creche, 0, rawMons, new Set());
  const mons = rawMons.map((mon) => teamMemberView(mon)).filter(Boolean);
  const campos = Object.entries(creche)
    .filter(([, value]) => ['string', 'number', 'boolean'].includes(typeof value))
    .slice(0, 20)
    .map(([key, value]) => ({ key, value }));
  return { vazia: mons.length === 0 && campos.length === 0, mons, campos, breederExp };
}

/**
 * Compatibilidade de casal da creche pelos grupos de ovo do catálogo de
 * criação da wiki. Retorna null quando não dá para afirmar (espécie fora do
 * catálogo ou sexo ausente no resumo) — a tela mostra "a informar".
 */
export function daycareCompatibility(mons, catalogueById) {
  if (!Array.isArray(mons) || mons.length !== 2) return null;
  const [a, b] = mons;
  const entryA = a.id ? catalogueById.get(a.id) : null;
  const entryB = b.id ? catalogueById.get(b.id) : null;
  if (!entryA || !entryB) return null;
  const ditto = a.id === 132 || b.id === 132;
  const sharedGroups = entryA.eggGroups.filter((group) => entryB.eggGroups.includes(group));
  const undiscovered =
    entryA.eggGroups.includes('undiscovered') || entryB.eggGroups.includes('undiscovered');
  const gendersKnown = Boolean(a.gender && b.gender);
  const oppositeGenders =
    gendersKnown &&
    ((a.gender === 'male' && b.gender === 'female') ||
      (a.gender === 'female' && b.gender === 'male'));
  const compativel =
    !undiscovered &&
    (ditto ? !(a.id === 132 && b.id === 132) : sharedGroups.length > 0 && oppositeGenders);
  return {
    compativel,
    ditto,
    sharedGroups,
    gendersKnown,
    sameSpecies: a.id === b.id,
    motivo: undiscovered
      ? 'Uma das espécies está no grupo "Sem Ovos Descobertos".'
      : ditto
        ? a.id === 132 && b.id === 132
          ? 'Dois Ditto não geram ovo.'
          : 'Casal com Ditto.'
        : !sharedGroups.length
          ? 'Sem grupo de ovo em comum.'
          : !gendersKnown
            ? 'Sexo ausente no resumo: compatibilidade a informar.'
            : !oppositeGenders
              ? 'Mesmo sexo: não gera ovo sem Ditto.'
              : 'Grupos de ovo em comum e sexos opostos.',
  };
}

/** Dados do cartão do treinador (compartilhável: sem IVs/EVs nem vontade). */
export function trainerCardData(resumo) {
  const view = describeResumo(resumo);
  if (!view) return null;
  const badges = PROGRESS.insignias.map((badge) => ({
    ...badge,
    conquistada: (resumo.insignias ?? []).includes(badge.id),
  }));
  const shinies = [...(resumo.equipe ?? []), ...(resumo.caixa ?? [])].filter(
    (mon) => mon?.shiny === true,
  ).length;
  const dexBase = PROGRESS.dex_base.numeros;
  return {
    nome: view.treinador.nome,
    rival: view.treinador.rival,
    inicial: view.treinador.inicial,
    localizacao: view.treinador.localizacao,
    tempo: formatTempo(resumo.treinador?.tempo_segundos),
    dinheiro: formatDinheiro(resumo.treinador?.dinheiro),
    insignias: badges,
    insigniasTotal: badges.filter((badge) => badge.conquistada).length,
    dexCapturados: view.dex.capturados,
    dexVistos: view.dex.vistos,
    dexBase,
    dexPercent: dexBase ? (view.dex.capturados / dexBase) * 100 : null,
    dexVersao: PROGRESS.dex_base.versao_jogo,
    pedidos: view.pedidos,
    lugares: view.lugares,
    segredos: view.segredos,
    shinies,
    equipe: view.equipe.map((mon) => ({
      id: mon.id,
      species: mon.species,
      nickname: mon.nickname || null,
      level: mon.level,
      shiny: mon.shiny === true,
    })),
    pueVersion: view.pueVersion,
    importadoEm: view.importadoEm,
  };
}

const formatPercent = (value) =>
  value == null ? 'a informar' : `${value.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`;

const formatPercentEn = (value) =>
  value == null
    ? 'to be provided'
    : `${value.toLocaleString('en-US', { maximumFractionDigits: 1 })}%`;

/**
 * Texto formatado para colar no Discord. Nada é publicado automaticamente.
 * O texto vai para a área de transferência, onde o observador de idioma
 * não alcança: com `lang: 'en'`, sai em inglês.
 */
export function discordCardText(resumo, lang = 'pt-BR') {
  const card = trainerCardData(resumo);
  if (!card) return '';
  if (lang === 'en') {
    const lines = [
      `**${card.nome}** in Project Ultimate Evolved — ${card.tempo} of gameplay`,
      `🏅 Badges: ${card.insigniasTotal}/${card.insignias.length} · 📖 Pokédex: ${card.dexCapturados} caught (${formatPercentEn(card.dexPercent)} of the ${card.dexBase} base in PUE ${card.dexVersao}) · ${card.dexVistos} seen`,
      `⚔️ Team: ${card.equipe.map((mon) => `${mon.species} Lv.${mon.level}${mon.shiny ? ' ✨' : ''}`).join(', ') || 'to be provided'}`,
      `🧭 Requests: ${card.pedidos.concluidos}/${card.pedidos.total} · ✨ Shinies: ${card.shinies} · 📍 Saved on ${card.localizacao ?? 'to be provided'}`,
    ];
    if (card.rival || card.inicial)
      lines.push(
        `Rival: ${card.rival ?? 'to be provided'} · Starter: ${card.inicial ?? 'to be provided'}`,
      );
    lines.push('Card generated on PokéAtlas from my save (local read).');
    return lines.join('\n');
  }
  const lines = [
    `**${card.nome}** no Project Ultimate Evolved — ${card.tempo} de jogo`,
    `🏅 Insígnias: ${card.insigniasTotal}/${card.insignias.length} · 📖 Pokédex: ${card.dexCapturados} capturados (${formatPercent(card.dexPercent)} da base de ${card.dexBase} do PUE ${card.dexVersao}) · ${card.dexVistos} vistos`,
    `⚔️ Equipe: ${card.equipe.map((mon) => `${mon.species} Nv.${mon.level}${mon.shiny ? ' ✨' : ''}`).join(', ') || 'a informar'}`,
    `🧭 Pedidos: ${card.pedidos.concluidos}/${card.pedidos.total} · ✨ Shinies: ${card.shinies} · 📍 Salvo em ${card.localizacao ?? 'a informar'}`,
  ];
  if (card.rival || card.inicial)
    lines.push(`Rival: ${card.rival ?? 'a informar'} · Inicial: ${card.inicial ?? 'a informar'}`);
  lines.push('Cartão gerado no PokéAtlas a partir do meu save (leitura local).');
  return lines.join('\n');
}

export { pokemonById };
