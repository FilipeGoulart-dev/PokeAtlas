import catalogue from './data/pba-game-catalogues.json' with { type: 'json' };
import { pokemon, pokemonById } from './pokedex.js';
import {
  pueBattle,
  pueBattleMoves,
  pueHeldItems,
  pueNatures,
  pueStatKeys,
  pueStats,
} from './pueBattle.js';
import { FISHING, PROGRESS, SWIMMERS, saveStatusSets, statusOf } from './pueProgress.js';
import { describeResumo, formatDinheiro, formatTempo, mapSpeciesNames } from './saveImport.js';
import { attemptsForChance } from './shinyHunts.js';
import { talentPoints, talentTrees, treePoints } from './pueJourneyTools.js';
import hiddenAbilities from './data/pue-hidden-abilities.json' with { type: 'json' };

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
  if (missingIvs.length)
    warnings.push(
      `IVs ausentes no resumo (${missingIvs.join(', ')}): o simulador assume 31 nesses atributos.`,
    );

  const stats = species
    ? pueStats(species, { level: mon.level, ivs, evs, nature: nature ?? 'hardy' })
    : null;
  let hpPercent = 100;
  if (stats && Number.isInteger(mon.hp)) {
    if (mon.hp <= 0) {
      hpPercent = 1;
      warnings.push('HP atual 0 no save (desmaiado); o simulador abre com 1% de HP.');
    } else {
      hpPercent = Math.min(100, Math.max(1, Math.round((mon.hp / stats.hp) * 100)));
    }
  }

  const held = typeof mon.held === 'string' && mon.held ? mon.held : '';
  const heldInSimulator = held && pueHeldItems.some((item) => item.id === held);
  if (held && !heldInSimulator)
    warnings.push(
      `Item segurado "${itemName(held)}" não tem efeito modelado no simulador; entra como "outro item".`,
    );

  const moves = (Array.isArray(mon.moves) ? mon.moves : []).map((moveId) => ({
    id: moveId,
    name: moveName(moveId),
    category: moveById.get(moveId)?.category ?? null,
  }));
  const simulatorMoves = species ? pueBattleMoves(species, mon.level) : [];
  const simulatorMoveIds = new Set(simulatorMoves.map((move) => move.id));
  const pick = moves.find((move) => simulatorMoveIds.has(move.id))?.id ?? null;
  const outsideSimulator = moves.filter((move) => !simulatorMoveIds.has(move.id));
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
  if (species && moves.length && !pick)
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

  return {
    id,
    species: mon.species,
    nickname: mon.nickname || null,
    level: mon.level,
    gender: mon.gender || null,
    nature,
    shiny: mon.shiny === true,
    alfa: mon.alfa === true || mon.pue_alfa === true,
    friend: Number.isInteger(mon.friend) ? mon.friend : null,
    metZone: mon.met_zone || null,
    metLevel: Number.isInteger(mon.met_level) ? mon.met_level : null,
    ball: mon.ball ? itemName(mon.ball) : null,
    held: held ? itemName(held) : null,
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
    stats,
    hp: Number.isInteger(mon.hp) ? mon.hp : null,
    hpPercent,
    moves,
    vontade,
    warnings,
    // Lado pronto para o simulador existente (mesmo formato dos cenários salvos).
    side: id
      ? {
          id,
          level: mon.level,
          hpPercent,
          ...(nature ? { nature } : {}),
          ...(abilityId ? { ability: abilityId } : {}),
          ...(held ? { item: heldInSimulator ? held : 'other' } : {}),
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

/** Equipe do save no formato do seletor "Minha equipe" do simulador. */
export function simulatorPlayerTeam(resumo) {
  const members = teamViews(resumo)
    .filter((member) => member.side)
    .map((member) => ({
      label: `${member.nickname || member.species} · Nv. ${member.level}`,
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
 * de pesca (PUE 1.0.8) e de nadadores (PUE 1.0.9) quando os datasets têm a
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

// Ids dos talentos no save (flags.pue_talentos) → ids do dataset da wiki
// (src/data/pue-talents.json, 29 talentos). Mapeamento por nome, conferido
// com a extração do PUE 1.0.3 do protótipo unificado.
export const TALENT_SAVE_ID_TO_DATASET = {
  des_folego: 'folego',
  des_leitura: 'leitura-do-golpe',
  des_ritmo: 'ritmo',
  des_troca: 'terceira-troca',
  des_instinto: 'instinto',
  des_entrada: 'entrada-segura',
  des_reserva: 'ultima-reserva',
  des_segundo: 'segundo-folego',
  cri_olho: 'olho-de-criador',
  cri_observar: 'observar',
  cri_iv: 'leitura-de-iv',
  cri_ovos1: 'ovos-de-qualidade-i',
  cri_faixas: 'faixas-de-potencial',
  cri_ovos2: 'ovos-de-qualidade-ii',
  cri_choca: 'choca-rapido',
  cri_creche: 'creche-generosa',
  cri_natureza: 'natureza-herdada',
  cri_ovos3: 'ovos-de-qualidade-iii',
  cri_heranca: 'golpe-de-heranca',
  cri_linhagem: 'linhagem-perfeita',
  cui_laco: 'laco-forte',
  cui_cozinha: 'cozinha-de-campo',
  cui_mao: 'mao-boa',
  cui_recuperacao: 'recuperacao',
  cui_exp: 'exp-compartilhada',
  cui_banquete: 'banquete',
  cui_firme: 'amizade-firme',
  cui_voz: 'voz-de-confianca',
  cui_nunca: 'nunca-sozinho',
};

const talentByDatasetId = new Map(
  Object.values(talentTrees)
    .flat()
    .map((talent) => [talent.id, talent]),
);

/** Pontuação atual de talentos vinda do resumo, já no formato do planejador. */
export function currentTalentRanks(resumo) {
  const ranks = {};
  const unknown = [];
  for (const [saveId, rank] of Object.entries(resumo?.talentos ?? {})) {
    const datasetId = TALENT_SAVE_ID_TO_DATASET[saveId];
    const talent = datasetId ? talentByDatasetId.get(datasetId) : null;
    if (!talent) {
      unknown.push(saveId);
      continue;
    }
    const value = Math.min(talent.max, Math.max(0, Math.round(Number(rank) || 0)));
    if (value > 0) ranks[datasetId] = value;
  }
  return {
    ranks,
    unknown,
    spentTotal: talentPoints(ranks),
    spentByTree: Object.fromEntries(
      Object.entries(talentTrees).map(([name, tree]) => [name, treePoints(tree, ranks)]),
    ),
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

/** Texto formatado para colar no Discord. Nada é publicado automaticamente. */
export function discordCardText(resumo) {
  const card = trainerCardData(resumo);
  if (!card) return '';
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
