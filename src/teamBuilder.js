import { sanitizePokemonId, sanitizePokemonIds } from './pokedex.js';
import { TYPES, attackMultiplier, defenseMatchups } from './typeChart.js';

// ---------------------------------------------------------------------------
// Atributos (Geração III: IVs 0–31, EVs até 255 por atributo e 510 no total)
// ---------------------------------------------------------------------------
export const STAT_KEYS = ['HP', 'Attack', 'Defense', 'Sp. Attack', 'Sp. Defense', 'Speed'];
export const STAT_LABELS = {
  HP: 'HP',
  Attack: 'Ataque',
  Defense: 'Defesa',
  'Sp. Attack': 'Atq. especial',
  'Sp. Defense': 'Def. especial',
  Speed: 'Velocidade',
};
export const STAT_SHORT = {
  HP: 'HP',
  Attack: 'Atq',
  Defense: 'Def',
  'Sp. Attack': 'AtE',
  'Sp. Defense': 'DfE',
  Speed: 'Vel',
};
export const MAX_TEAM = 6;
export const EV_TOTAL_LIMIT = 510;

// Nomes originais em inglês, como o PUE usa (decisão do Filipe, 24 dez 2026).
// Os pares sobe/desce são os mesmos da tabela NATURES de scripts/stats/stat_calc.gd.
export const NATURES = {
  hardy: { name: 'Hardy', up: null, down: null },
  lonely: { name: 'Lonely', up: 'Attack', down: 'Defense' },
  brave: { name: 'Brave', up: 'Attack', down: 'Speed' },
  adamant: { name: 'Adamant', up: 'Attack', down: 'Sp. Attack' },
  naughty: { name: 'Naughty', up: 'Attack', down: 'Sp. Defense' },
  bold: { name: 'Bold', up: 'Defense', down: 'Attack' },
  docile: { name: 'Docile', up: null, down: null },
  relaxed: { name: 'Relaxed', up: 'Defense', down: 'Speed' },
  impish: { name: 'Impish', up: 'Defense', down: 'Sp. Attack' },
  lax: { name: 'Lax', up: 'Defense', down: 'Sp. Defense' },
  timid: { name: 'Timid', up: 'Speed', down: 'Attack' },
  hasty: { name: 'Hasty', up: 'Speed', down: 'Defense' },
  serious: { name: 'Serious', up: null, down: null },
  jolly: { name: 'Jolly', up: 'Speed', down: 'Sp. Attack' },
  naive: { name: 'Naive', up: 'Speed', down: 'Sp. Defense' },
  modest: { name: 'Modest', up: 'Sp. Attack', down: 'Attack' },
  mild: { name: 'Mild', up: 'Sp. Attack', down: 'Defense' },
  quiet: { name: 'Quiet', up: 'Sp. Attack', down: 'Speed' },
  bashful: { name: 'Bashful', up: null, down: null },
  rash: { name: 'Rash', up: 'Sp. Attack', down: 'Sp. Defense' },
  calm: { name: 'Calm', up: 'Sp. Defense', down: 'Attack' },
  gentle: { name: 'Gentle', up: 'Sp. Defense', down: 'Defense' },
  sassy: { name: 'Sassy', up: 'Sp. Defense', down: 'Speed' },
  careful: { name: 'Careful', up: 'Sp. Defense', down: 'Sp. Attack' },
  quirky: { name: 'Quirky', up: null, down: null },
};

/**
 * Natureza ideal segundo a regra do próprio PUE — porte fiel de
 * StatCalc.perfect_nature (scripts/stats/stat_calc.gd), a mesma que o jogo
 * aplica aos espécimes de resgate ("bom espécime"):
 * sobe o maior entre Ataque e Atq. especial (empate → Ataque); Velocidade só
 * sobe se for ESTRITAMENTE maior que os dois ataques; desce o outro ataque
 * (com Velocidade em cima, desce o ataque mais fraco; empate → Atq. especial).
 * Por isso só devolve Adamant, Modest, Jolly ou Timid — nunca desce defesa.
 */
export function perfectNatureId(stats) {
  const atk = stats.Attack;
  const spa = stats['Sp. Attack'];
  const spe = stats.Speed;
  const up = spe > Math.max(atk, spa) ? 'Speed' : atk >= spa ? 'Attack' : 'Sp. Attack';
  const down =
    up === 'Attack' ? 'Sp. Attack' : up === 'Sp. Attack' ? 'Attack' : atk < spa ? 'Attack' : 'Sp. Attack';
  return Object.keys(NATURES).find((id) => NATURES[id].up === up && NATURES[id].down === down);
}

export function perfectNature(stats) {
  return natureInfo(perfectNatureId(stats));
}

/** Perfil ofensivo imposto por uma natureza: 'physical', 'special' ou null. */
export function natureProfile(id) {
  const nature = NATURES[id];
  if (!nature) return null;
  if (nature.up === 'Attack') return 'physical';
  if (nature.up === 'Sp. Attack') return 'special';
  return null;
}

export function natureInfo(id) {
  const nature = NATURES[id] || NATURES.hardy;
  return {
    id: NATURES[id] ? id : 'hardy',
    ...nature,
    effect: nature.up
      ? `+${STAT_LABELS[nature.up]}, −${STAT_LABELS[nature.down]}`
      : 'Neutra (sem bônus)',
  };
}

const total = (stats) => STAT_KEYS.reduce((sum, key) => sum + stats[key], 0);

/** Fórmula oficial de atributos da Geração III. */
export function calcStat(key, base, { level = 50, iv = 31, ev = 0, nature = 'hardy' } = {}) {
  const core = Math.floor(((2 * base + iv + Math.floor(ev / 4)) * level) / 100);
  if (key === 'HP') return base === 1 ? 1 : core + level + 10;
  const n = natureInfo(nature);
  const modifier = n.up === key ? 110 : n.down === key ? 90 : 100;
  return Math.floor(((core + 5) * modifier) / 100);
}

/** Atributos finais; sem `build`, usa natureza neutra e nenhum EV. */
export function statsAt(p, build, level = 50) {
  return Object.fromEntries(
    STAT_KEYS.map((key) => [
      key,
      calcStat(key, p.stats[key], {
        level,
        ev: build?.evs?.[key] || 0,
        nature: build?.nature?.id || 'hardy',
      }),
    ]),
  );
}

/** Faixa de valores possíveis (IV 0/EV 0/natureza negativa até IV 31/EV 252/natureza positiva). */
export function statRange(key, base, level = 50) {
  const negative =
    key === 'HP' ? 'hardy' : Object.keys(NATURES).find((n) => NATURES[n].down === key);
  const positive = key === 'HP' ? 'hardy' : Object.keys(NATURES).find((n) => NATURES[n].up === key);
  return {
    min: calcStat(key, base, { level, iv: 0, ev: 0, nature: negative }),
    max: calcStat(key, base, { level, iv: 31, ev: 252, nature: positive }),
  };
}

const spread = (entries) => {
  const evs = Object.fromEntries(STAT_KEYS.map((key) => [key, 0]));
  for (const [key, value] of entries) evs[key] = value;
  return evs;
};

const ROLES = {
  'fast-physical': {
    label: 'Atacante físico veloz',
    summary: 'Ataca primeiro e derruba com golpes físicos antes de levar dano.',
  },
  'fast-special': {
    label: 'Atacante especial veloz',
    summary: 'Usa a Velocidade para disparar golpes especiais antes do adversário.',
  },
  'fast-mixed': {
    label: 'Atacante misto veloz',
    summary: 'Ataque e Atq. especial equilibrados: pega de surpresa muralhas físicas e especiais.',
  },
  'bulky-physical': {
    label: 'Força bruta física',
    summary: 'Não é muito rápido, mas aguenta golpes e responde com muito dano físico.',
  },
  'bulky-special': {
    label: 'Força bruta especial',
    summary: 'Resiste bem e devolve golpes especiais poderosos, mesmo agindo depois.',
  },
  'bulky-mixed': {
    label: 'Atacante misto resistente',
    summary: 'Dano dos dois lados com HP extra para sobreviver mais um turno.',
  },
  'wall-physical': {
    label: 'Muralha física',
    summary: 'Segura atacantes físicos (Ataque) e desgasta o adversário com o tempo.',
  },
  'wall-special': {
    label: 'Muralha especial',
    summary: 'Segura golpes especiais (Fogo, Água, Elétrico, Psíquico…) com folga.',
  },
  'wall-mixed': {
    label: 'Muralha de HP',
    summary: 'HP enorme: o investimento corrige a defesa mais fraca.',
  },
  transform: {
    label: 'Imitador',
    summary: 'Transform copia golpes e atributos do adversário, exceto o HP.',
  },
};

/**
 * Recomenda papel, natureza e distribuição de EVs a partir dos atributos base.
 * É uma heurística de referência (padrão competitivo da Geração III), não uma regra do fangame.
 */
export function recommendBuild(p) {
  const s = p.stats;
  const atk = s.Attack,
    spa = s['Sp. Attack'],
    def = s.Defense,
    spd = s['Sp. Defense'],
    spe = s.Speed,
    hp = s.HP;
  const offense = Math.max(atk, spa);
  const physical = atk >= spa;
  const mixed = Math.min(atk, spa) >= 85 && Math.abs(atk - spa) <= 15;
  const bestDefense = Math.max(def, spd);
  const reasons = [];
  let role, nature, evs;

  if (p.id === 132) {
    role = 'transform';
    nature = 'hardy';
    evs = spread([['HP', 252]]);
    reasons.push('Transform copia Ataque, Defesas, Atq./Def. especial e Velocidade do alvo.');
    reasons.push('Só o HP é próprio de Ditto, então todo o investimento vai para ele.');
  } else if (hp === 1) {
    role = 'fast-physical';
    nature = 'jolly';
    evs = spread([
      ['Attack', 252],
      ['Speed', 252],
    ]);
    reasons.push(`${p.name} sempre tem 1 HP. Invista em Ataque e Velocidade em vez de HP.`);
  } else if (spe >= 80 && offense >= bestDefense - 10 && (offense >= 80 || spe >= bestDefense)) {
    role = mixed ? 'fast-mixed' : physical ? 'fast-physical' : 'fast-special';
    nature = mixed ? 'naive' : physical ? 'jolly' : 'timid';
    evs = mixed
      ? spread([
          ['Speed', 252],
          ['Attack', 128],
          ['Sp. Attack', 128],
        ])
      : spread([
          ['Speed', 252],
          [physical ? 'Attack' : 'Sp. Attack', 252],
          ['HP', 4],
        ]);
    reasons.push(
      `Velocidade base ${spe} é alta: vale maximizá-la para agir antes da maioria dos adversários.`,
    );
    reasons.push(
      mixed
        ? `Ataque ${atk} e Atq. especial ${spa} são parecidos: ele pega de surpresa muralhas físicas e especiais.`
        : `${physical ? 'Ataque' : 'Atq. especial'} ${offense} é o atributo ofensivo principal; o outro (${physical ? spa : atk}) é o sacrificado pela natureza ideal do PUE.`,
    );
  } else if (offense >= 90 && offense >= bestDefense) {
    role = mixed ? 'bulky-mixed' : physical ? 'bulky-physical' : 'bulky-special';
    nature = mixed ? (physical ? 'lonely' : 'mild') : physical ? 'adamant' : 'modest';
    evs = mixed
      ? spread([
          ['HP', 252],
          ['Attack', 128],
          ['Sp. Attack', 128],
        ])
      : spread([
          ['HP', 252],
          [physical ? 'Attack' : 'Sp. Attack', 252],
          [physical ? 'Sp. Defense' : 'Defense', 4],
        ]);
    reasons.push(
      `Velocidade base ${spe} não é das melhores: em vez dela, HP extra ajuda a aguentar o primeiro golpe.`,
    );
    reasons.push(
      `${physical ? 'Ataque' : 'Atq. especial'} ${offense} é alto o bastante para causar estrago mesmo agindo depois.`,
    );
  } else {
    const physicalWall = def >= spd;
    const weaker = Math.min(def, spd);
    if (hp >= 100 && weaker < bestDefense * 0.5) {
      role = 'wall-mixed';
      const patch = physicalWall ? 'Sp. Defense' : 'Defense';
      nature = patch === 'Defense' ? (physical ? 'impish' : 'bold') : physical ? 'careful' : 'calm';
      evs = spread([
        ['HP', 252],
        [patch, 252],
        [physicalWall ? 'Defense' : 'Sp. Defense', 4],
      ]);
      reasons.push(
        `HP base ${hp} é enorme, mas ${STAT_LABELS[patch]} (${weaker}) é muito baixa: o investimento compensa esse ponto fraco.`,
      );
    } else {
      role = physicalWall ? 'wall-physical' : 'wall-special';
      nature = physicalWall ? (physical ? 'impish' : 'bold') : physical ? 'careful' : 'calm';
      evs = spread([
        ['HP', 252],
        [physicalWall ? 'Defense' : 'Sp. Defense', 252],
        [physicalWall ? 'Sp. Defense' : 'Defense', 4],
      ]);
      reasons.push(
        `${physicalWall ? 'Defesa' : 'Def. especial'} ${bestDefense} é o ponto forte; HP e essa defesa juntos rendem mais que investir em ataque (${offense}).`,
      );
    }
    reasons.push(
      `O investimento ignora o ${physical ? 'Atq. especial' : 'Ataque'}, o atributo ofensivo que ${p.name} menos usa.`,
    );
  }

  const notes = [];
  if (p.evolution?.next?.length)
    notes.push(
      `A linha de ${p.name} inclui evoluções na Pokédex nacional. Os EVs são mantidos ao evoluir, mas os atributos base mudam.`,
    );
  if (total(s) < 330 && p.evolution?.next?.length)
    notes.push(
      'Atributos baixos para batalhas difíceis: priorize evoluir antes de investir pesado.',
    );

  const focus = STAT_KEYS.filter((key) => evs[key] >= 128).sort((a, b) => evs[b] - evs[a]);
  return {
    role: { id: role, ...ROLES[role] },
    nature: natureInfo(nature),
    evs,
    focus,
    reasons,
    notes,
  };
}

// ---------------------------------------------------------------------------
// Sugestão de golpes (a partir dos golpes aprendidos no jogo de referência)
// ---------------------------------------------------------------------------
const MULTI_HIT = {
  doublekick: 2,
  twineedle: 2,
  bonemerang: 2,
  doubleslap: 3,
  cometpunch: 3,
  furyattack: 3,
  pinmissile: 3,
  spikecannon: 3,
  barrage: 3,
  armthrust: 3,
  furyswipes: 3,
  bulletseed: 3,
  rockblast: 3,
  iciclespear: 3,
  bonerush: 3,
};
// Penalidades para golpes com recarga, carga, recuo forte, autodestruição ou condição.
const MOVE_PENALTY = {
  hyperbeam: 0.55,
  solarbeam: 0.6,
  skyattack: 0.5,
  skullbash: 0.55,
  razorwind: 0.5,
  explosion: 0.15,
  selfdestruct: 0.15,
  focuspunch: 0.3,
  dreameater: 0.3,
  overheat: 0.6,
  psychoboost: 0.6,
  superpower: 0.75,
  dig: 0.8,
  fly: 0.8,
  dive: 0.8,
  bounce: 0.8,
  thrash: 0.85,
  outrage: 0.85,
  petaldance: 0.85,
  rollout: 0.4,
  furycutter: 0.4,
  snore: 0.2,
  spitup: 0,
  facade: 0.6,
  doubleedge: 0.9,
  submission: 0.85,
  takedown: 0.85,
  hijumpkick: 0.8,
  jumpkick: 0.85,
  superpower: 0.85,
  megakick: 0.8,
  futuresight: 0.6,
  uproar: 0.6,
  revenge: 0.6,
  bide: 0,
  struggle: 0,
  rage: 0.3,
};
// Golpes sem poder fixo útil para comparação (dano fixo, OHKO, variável).
const VARIABLE_POWER = new Set([
  'seismictoss',
  'nightshade',
  'dragonrage',
  'sonicboom',
  'superfang',
  'psywave',
  'counter',
  'mirrorcoat',
  'lowkick',
  'flail',
  'reversal',
  'return',
  'frustration',
  'hiddenpower',
  'fissure',
  'guillotine',
  'horndrill',
  'sheercold',
  'present',
  'magnitude',
  'endeavor',
  'eruption',
  'waterspout',
  'beatup',
  'naturepower',
  'secretpower',
  'weatherball',
]);
const SUPPORT_PRIORITY = {
  physical: ['dragondance', 'swordsdance', 'bulkup', 'agility'],
  special: ['calmmind', 'amnesia', 'growth', 'agility'],
  wall: [
    'softboiled',
    'recover',
    'milkdrink',
    'toxic',
    'leechseed',
    'thunderwave',
    'reflect',
    'lightscreen',
    'rest',
    'stunspore',
  ],
};

/** Poder efetivo aproximado de um golpe para comparar opções (precisão e penalidades incluídas). */
export function effectivePower(move) {
  // Return com amizade máxima tem poder 102.
  if (move?.key === 'return') return 102 * (move.accuracy > 0 ? move.accuracy / 100 : 1);
  if (!move || move.category === 'Status' || VARIABLE_POWER.has(move.key)) return 0;
  const accuracy = move.accuracy > 0 ? move.accuracy / 100 : 1;
  return move.power * (MULTI_HIT[move.key] || 1) * accuracy * (MOVE_PENALTY[move.key] ?? 1);
}

/**
 * Até 4 golpes: melhor golpe com bônus de mesmo tipo (STAB), cobertura de tipos e,
 * conforme o papel, um golpe de apoio. `moves` vem de learnableMoves().
 */
export function suggestMoves(p, build, moves, profile = null) {
  if (!moves?.length) return [];
  if (build.role.id === 'transform') return moves.filter((m) => m.key === 'transform');
  const roleId = build.role.id;
  const wantsPhysical = profile ? profile === 'physical' : /physical/.test(roleId);
  const wantsSpecial = profile ? profile === 'special' : /special/.test(roleId);
  const mixedOrWall = !profile && (/mixed/.test(roleId) || roleId.startsWith('wall'));
  const attackerBias = (move) => {
    if (mixedOrWall)
      return move.category === 'Físico'
        ? p.stats.Attack / Math.max(p.stats.Attack, p.stats['Sp. Attack'])
        : p.stats['Sp. Attack'] / Math.max(p.stats.Attack, p.stats['Sp. Attack']);
    // Fora da categoria principal: penalidade proporcional ao atributo mais fraco.
    const offRatio =
      Math.min(p.stats.Attack, p.stats['Sp. Attack']) /
      Math.max(p.stats.Attack, p.stats['Sp. Attack']);
    const offBias = Math.max(0.4, offRatio * 0.9);
    if (wantsPhysical) return move.category === 'Físico' ? 1 : offBias;
    if (wantsSpecial) return move.category === 'Especial' ? 1 : offBias;
    return 1;
  };
  const score = (move) =>
    effectivePower(move) * attackerBias(move) * (p.types.includes(move.type) ? 1.5 : 1);
  const damaging = moves.filter((m) => effectivePower(m) > 0).sort((a, b) => score(b) - score(a));
  const chosen = [];
  const add = (move, reason) => {
    if (move && !chosen.some((c) => c.key === move.key)) chosen.push({ ...move, reason });
  };
  // 1) Melhor golpe STAB de cada tipo do Pokémon.
  //    Na Geração III a categoria depende do tipo: um STAB da categoria errada
  //    (ex.: golpes de Água num atacante físico) só entra se nada da categoria certa bater mais forte.
  for (const type of p.types) {
    const best = damaging.find((m) => m.type === type);
    if (!best) continue;
    const offCategory = !mixedOrWall && attackerBias(best) < 0.8;
    if (offCategory && damaging.some((m) => attackerBias(m) === 1 && score(m) > score(best)))
      continue;
    add(best, `Mesmo tipo (STAB): dano ×1,5`);
  }
  // 2) Apoio, quando faz sentido para o papel.
  const isWall = roleId.startsWith('wall');
  const supportList = isWall
    ? SUPPORT_PRIORITY.wall
    : /mixed/.test(roleId)
      ? []
      : SUPPORT_PRIORITY[wantsSpecial ? 'special' : 'physical'];
  const supports = supportList
    .map((key) => moves.find((m) => m.key === key))
    .filter(Boolean)
    .slice(0, isWall ? 2 : 1);
  const supportSlots = supports.length;
  // 3) Cobertura: golpes que acertam super efetivo tipos ainda não cobertos.
  const covered = () =>
    new Set(
      TYPES.filter((def) =>
        chosen.some((m) => m.category !== 'Status' && attackMultiplier(m.type, [def]) >= 2),
      ),
    );
  while (chosen.length < 4 - supportSlots) {
    const already = covered();
    let best = null,
      bestValue = 0;
    for (const move of damaging) {
      if (chosen.some((c) => c.key === move.key || c.type === move.type)) continue;
      const gain = TYPES.filter(
        (def) => !already.has(def) && attackMultiplier(move.type, [def]) >= 2,
      ).length;
      const value = score(move) * (1 + gain * 0.35);
      if (value > bestValue) {
        bestValue = value;
        best = move;
      }
    }
    if (!best) break;
    const gained = TYPES.filter(
      (def) => !already.has(def) && attackMultiplier(best.type, [def]) >= 2,
    );
    add(
      best,
      gained.length
        ? `Cobertura: super efetivo contra ${gained.length} ${gained.length === 1 ? 'tipo' : 'tipos'} a mais`
        : 'Dano alto e confiável',
    );
  }
  for (const support of supports)
    add(
      support,
      isWall ? 'Apoio: desgaste ou recuperação' : 'Apoio: aumenta o poder antes de atacar',
    );
  // Completa com outros golpes de apoio, se faltarem golpes de dano.
  for (const key of SUPPORT_PRIORITY.wall) {
    if (chosen.length >= 4) break;
    add(
      moves.find((m) => m.key === key),
      'Apoio',
    );
  }
  return chosen.slice(0, 4);
}

// Golpes de utilidade que sites competitivos (Smogon, Bulbapedia) costumam
// recomendar: desgaste, paralisia, queimadura, dreno e proteção.
const UTILITY_PRIORITY = [
  'toxic',
  'thunderwave',
  'willowisp',
  'leechseed',
  'stunspore',
  'confuseray',
  'spore',
  'sleeppowder',
  'substitute',
  'protect',
  'recover',
  'softboiled',
  'milkdrink',
  'rest',
  'safeguard',
];
// Golpes de prioridade da Geração III (atacam antes, mesmo com Velocidade menor).
const PRIORITY_MOVES = ['quickattack', 'machpunch', 'extremespeed'];

/**
 * Segunda aba (até 4 golpes): curadoria alternativa no estilo dos sites
 * competitivos — STAB secundário, cobertura nova, utilidade e prioridade.
 * Exclui os golpes da primeira aba (`primaryMoves`).
 */
export function suggestAlternateMoves(p, build, moves, primaryMoves = [], profile = null) {
  if (!moves?.length) return [];
  if (build.role.id === 'transform') return [];
  const excluded = new Set(primaryMoves.map((m) => m.key));
  const pool = moves.filter((m) => !excluded.has(m.key));
  if (!pool.length) return [];
  const roleId = build.role.id;
  const wantsPhysical = profile ? profile === 'physical' : /physical/.test(roleId);
  const wantsSpecial = profile ? profile === 'special' : /special/.test(roleId);
  const mixedOrWall = !profile && (/mixed/.test(roleId) || roleId.startsWith('wall'));
  const attackerBias = (move) => {
    if (mixedOrWall)
      return move.category === 'Físico'
        ? p.stats.Attack / Math.max(p.stats.Attack, p.stats['Sp. Attack'])
        : p.stats['Sp. Attack'] / Math.max(p.stats.Attack, p.stats['Sp. Attack']);
    const offRatio =
      Math.min(p.stats.Attack, p.stats['Sp. Attack']) /
      Math.max(p.stats.Attack, p.stats['Sp. Attack']);
    const offBias = Math.max(0.4, offRatio * 0.9);
    if (wantsPhysical) return move.category === 'Físico' ? 1 : offBias;
    if (wantsSpecial) return move.category === 'Especial' ? 1 : offBias;
    return 1;
  };
  const score = (move) =>
    effectivePower(move) * attackerBias(move) * (p.types.includes(move.type) ? 1.5 : 1);
  const damaging = pool.filter((m) => effectivePower(m) > 0).sort((a, b) => score(b) - score(a));
  const chosen = [];
  const add = (move, reason) => {
    if (move && !chosen.some((c) => c.key === move.key)) chosen.push({ ...move, reason });
  };
  // 1) STAB secundário: melhor golpe do tipo ainda não usado na aba 1.
  for (const type of p.types) {
    if (chosen.length >= 4) break;
    const best = damaging.find((m) => m.type === type);
    if (best) add(best, 'STAB alternativo: mesmo tipo, outra opção');
  }
  // 2) Cobertura: tipos ainda não cobertos pela aba 1 nem por esta.
  const covered = () =>
    new Set(
      TYPES.filter((def) =>
        [...primaryMoves, ...chosen].some(
          (m) => m.category !== 'Status' && attackMultiplier(m.type, [def]) >= 2,
        ),
      ),
    );
  while (chosen.length < 3) {
    const already = covered();
    let best = null,
      bestValue = 0;
    for (const move of damaging) {
      if (chosen.some((c) => c.key === move.key || c.type === move.type)) continue;
      const gain = TYPES.filter(
        (def) => !already.has(def) && attackMultiplier(move.type, [def]) >= 2,
      ).length;
      const value = score(move) * (1 + gain * 0.35);
      if (value > bestValue) {
        bestValue = value;
        best = move;
      }
    }
    if (!best) break;
    const gained = TYPES.filter(
      (def) => !already.has(def) && attackMultiplier(best.type, [def]) >= 2,
    );
    add(
      best,
      gained.length
        ? `Cobertura nova: super efetivo contra ${gained.length} ${gained.length === 1 ? 'tipo' : 'tipos'} a mais`
        : 'Dano alto e confiável',
    );
  }
  // 3) Utilidade ou prioridade (curadoria dos sites competitivos).
  if (chosen.length < 4) {
    const utility = UTILITY_PRIORITY.map((key) => pool.find((m) => m.key === key)).find(Boolean);
    const priority = PRIORITY_MOVES.map((key) => pool.find((m) => m.key === key)).find(Boolean);
    if (utility) add(utility, 'Utilidade: desgaste ou controle');
    else if (priority) add(priority, 'Prioridade: ataca antes');
  }
  // 4) Completa com o melhor dano restante.
  for (const move of damaging) {
    if (chosen.length >= 4) break;
    add(move, 'Dano alto e confiável');
  }
  return chosen.slice(0, 4);
}

/** As duas abas de golpes sugeridos (4 + 4), sem repetição entre elas. */
export function suggestMoveSets(p, build, moves, profile = null) {
  const primary = suggestMoves(p, build, moves, profile);
  const alternate = suggestAlternateMoves(p, build, moves, primary, profile);
  return { primary, alternate };
}

// ---------------------------------------------------------------------------
// Onde treinar EVs: Pokémon selvagens que concedem o atributo desejado
// ---------------------------------------------------------------------------
export function evTrainingSpots(stat, { pokemon, evYieldFor, encountersFor, limit = 3 }) {
  // Ordena pelo rendimento esperado por encontro (EVs × chance), não só pelos EVs:
  // um +3 raríssimo rende menos que um +2 comum.
  const candidates = [];
  for (const p of pokemon) {
    const amount = evYieldFor(p.id)[stat] || 0;
    if (!amount) continue;
    const encounters = encountersFor(p.id) || [];
    if (!encounters.length) continue;
    const best = [...encounters].sort((a, b) => (b.chance || 0) - (a.chance || 0))[0];
    candidates.push({
      pokemon: p,
      amount,
      encounter: best,
      expected: amount * (best.chance || 0.05),
    });
  }
  return candidates
    .sort((a, b) => b.expected - a.expected || b.amount - a.amount || a.pokemon.id - b.pokemon.id)
    .slice(0, limit);
}

// ---------------------------------------------------------------------------
// Análise de equipe
// ---------------------------------------------------------------------------
const attackTypesOf = (member, attackTypes) => attackTypes?.[member.id] ?? member.types;

/**
 * Fraquezas, resistências e cobertura ofensiva da equipe.
 * `attackTypes` (opcional) mapeia id -> tipos dos golpes escolhidos; sem ele, usa os tipos (STAB).
 */
export function analyzeTeam(members, attackTypes) {
  const defense = TYPES.map((type) => {
    const row = { type, weak: [], resist: [], immune: [], multipliers: {} };
    for (const member of members) {
      const m = attackMultiplier(type, member.types);
      row.multipliers[member.id] = m;
      if (m === 0) row.immune.push(member.id);
      else if (m > 1) row.weak.push(member.id);
      else if (m < 1) row.resist.push(member.id);
    }
    return row;
  });
  const sharedWeaknesses = defense
    .filter(
      (row) => row.weak.length >= 2 && row.weak.length > row.resist.length + row.immune.length,
    )
    .sort((a, b) => b.weak.length - a.weak.length);
  const unresisted = members.length
    ? defense.filter((row) => !row.resist.length && !row.immune.length).map((row) => row.type)
    : [];
  const offense = TYPES.map((type) => ({
    type,
    hitters: members
      .filter((member) =>
        attackTypesOf(member, attackTypes).some((attack) => attackMultiplier(attack, [type]) >= 2),
      )
      .map((member) => member.id),
  }));
  const uncovered = members.length
    ? offense.filter((row) => !row.hitters.length).map((row) => row.type)
    : [];
  const coverage = TYPES.length - uncovered.length;
  const typeCounts = {};
  for (const member of members)
    for (const t of member.types) typeCounts[t] = (typeCounts[t] || 0) + 1;
  const repeatedTypes = Object.entries(typeCounts)
    .filter(([, n]) => n >= 3)
    .map(([t]) => t);
  return {
    defense,
    sharedWeaknesses,
    unresisted,
    offense,
    uncovered,
    coverage: members.length ? coverage : 0,
    repeatedTypes,
  };
}

/** Maior multiplicador que `attacker` causa em `defender` (STAB ou golpes escolhidos). */
export function bestMultiplier(attackTypes, defenderTypes) {
  return Math.max(0, ...attackTypes.map((type) => attackMultiplier(type, defenderTypes)));
}

/** Compara a equipe com a equipe de um treinador: quem responde bem e quem corre risco. */
export function teamVsTrainer(members, enemies, attackTypes) {
  return enemies.map((enemy) => {
    const rows = members.map((member) => {
      const dealt = bestMultiplier(attackTypesOf(member, attackTypes), enemy.types);
      const taken = bestMultiplier(enemy.types, member.types);
      const speedEdge = member.stats.Speed - enemy.stats.Speed;
      return { id: member.id, dealt, taken, speedEdge, score: dealt / Math.max(taken, 0.25) };
    });
    const ranked = [...rows].sort((a, b) => b.score - a.score || b.speedEdge - a.speedEdge);
    return {
      enemy,
      best: ranked.filter((r) => r.dealt >= 2 && r.taken <= 1).map((r) => r.id),
      risky: rows.filter((r) => r.taken >= 2 && r.dealt < 2).map((r) => r.id),
      rows: ranked,
    };
  });
}

/** Resumo de 0 a 100 da preparação contra um treinador. */
export function trainerReadiness(matchups) {
  if (!matchups.length) return 0;
  const answered = matchups.filter((m) => m.best.length > 0).length;
  return Math.round((answered / matchups.length) * 100);
}

/**
 * Classifica candidatos a completar a equipe (Completar o time 2.0, 2ª revisão).
 *
 * A pergunta da sugestão é "qual Pokémon equilibra ESTE time" — e, por
 * decisão do Filipe (24 dez 2026), "por enquanto" só entra quem dá para
 * ter no jogo HOJE: com context.obtainFor, o pool passa pelo portão de
 * obtenção documentada no PUE (encontro, evento, pesca, evolução de forma
 * obtível ou nota do guia); espécie sem rota documentada fica FORA do
 * ranking. Sem context.obtainFor, nenhum portão (contrato antigo). A
 * preferência pelos capturados do usuário NÃO existe: captura pessoal
 * não entra na conta em nenhum dos modos.
 *
 * Pontuação em quatro componentes, todos de dados reais da wiki:
 * 1. DEFESA ponderada — resistir a fraqueza compartilhada vale 2 por membro
 *    fraco àquele tipo (imunidade 2,5); resistir a tipo que ninguém resiste
 *    vale 1,5. Ser fraco a tipo já problemático penaliza na mesma proporção
 *    (fraqueza compartilhada: −2 por membro fraco; um membro fraco: −1,5;
 *    tipo ainda sem fraco no time: −0,75; fraqueza ×4 pesa 1,5× mais).
 * 2. ATAQUE pelos golpes de verdade — o candidato só cobre um tipo se tiver
 *    golpe danoso real dele (context.learnsetFor; reserva: golpes sugeridos
 *    de context.movesFor; sem nenhum dos dois, STAB nominal). Qualidade do
 *    golpe = poder efetivo (potência × precisão × penalidades) × categoria
 *    (lado forte do candidato vale cheio; lado fraco vale 0,6 — ou 0,85 se
 *    Ataque e Atq. especial são próximos) × 1,5 se for STAB. Tipo defensivo
 *    novo coberto vale 2 × qualidade normalizada; tipo que o time já cobre
 *    tem retorno decrescente (redundância).
 * 3. ATRIBUTOS stat a stat — para cada atributo (HP, Ataque, Defesa, Atq.
 *    especial, Def. especial, Velocidade), o candidato pontua pelo quanto
 *    levanta a média do time, com peso maior (1,5) nos atributos em que a
 *    média do time está abaixo da média do pool, e menor (0,75) nos demais;
 *    teto de 3 por atributo e 6 no componente. As maiores contribuições em
 *    atributos carentes viram statReasons (a explicação do cartão).
 * 4. PAPEL (+2 por lacuna) — time sem ninguém rápido, sem tanque (muralha/
 *    força bruta) ou desequilibrado físico × especial, pelos papéis de
 *    recommendBuild, que são HEURÍSTICA de referência, não regra do jogo.
 * Desempate: soma de atributos base / 200.
 *
 * Cada item traz scoreParts { defense, offense, stats, role }, as razões
 * (fixes/walls/adds com o golpe usado, statReasons, roleReasons), build,
 * natureza ideal do jogo, golpes-chave e a anotação de obtenção.
 */
export function teammateCandidates(members, pool, context = {}) {
  if (!members.length || members.length >= MAX_TEAM) return { main: [], undocumented: [] };
  const analysis = analyzeTeam(members);
  const sharedWeak = new Map(analysis.sharedWeaknesses.map((row) => [row.type, row.weak.length]));
  const weakCount = new Map(analysis.defense.map((row) => [row.type, row.weak.length]));
  const unresisted = analysis.unresisted;
  const uncovered = new Set(analysis.uncovered);
  const memberIds = new Set(members.map((m) => m.id));

  const memberRoles = members.map((m) => recommendBuild(m).role.id);
  const hasFast = memberRoles.some((role) => role.startsWith('fast'));
  const hasTank = memberRoles.some((role) => role.startsWith('wall') || role.startsWith('bulky'));
  const physicalCount = memberRoles.filter((role) => role.includes('physical')).length;
  const specialCount = memberRoles.filter((role) => role.includes('special')).length;

  // Portão de obtenção: com obtainFor, só seguem as espécies com rota
  // documentada; a rota de cada uma é calculada uma única vez e reusada
  // como anotação do cartão.
  const obtainMap = context.obtainFor
    ? new Map(pool.map((p) => [p.id, context.obtainFor(p)]))
    : null;
  const candidates = obtainMap ? pool.filter((p) => obtainMap.get(p.id)) : pool;

  // Perfil de atributos: média do time × média do pool, atributo a atributo.
  const average = (list, key) => list.reduce((sum, p) => sum + p.stats[key], 0) / list.length;
  const teamAvg = Object.fromEntries(STAT_KEYS.map((key) => [key, average(members, key)]));
  const poolAvg = Object.fromEntries(
    STAT_KEYS.map((key) => [key, candidates.length ? average(candidates, key) : 0]),
  );

  // Golpes utilizáveis de uma espécie: learnset completo quando o chamador
  // fornece; senão os golpes sugeridos; senão null (cai para o STAB).
  const movesOf = (p) => {
    const learnset = context.learnsetFor ? context.learnsetFor(p) : null;
    if (learnset?.moves?.length) return learnset.moves;
    const suggestion = context.movesFor ? context.movesFor(p) : null;
    return suggestion?.moves?.length ? suggestion.moves : null;
  };
  // Melhor golpe danoso por tipo de ataque, com qualidade (ver cabeçalho).
  const attackQuality = (p, moves) => {
    const best = new Map();
    if (!moves) {
      // Sem learnset conhecido: STAB nominal (golpe de poder ~67 com STAB).
      for (const type of p.types) best.set(type, { quality: 100, move: null });
      return best;
    }
    const strongPhysical = p.stats.Attack >= p.stats['Sp. Attack'];
    const closeSides = Math.abs(p.stats.Attack - p.stats['Sp. Attack']) <= 10;
    for (const move of moves) {
      const power = effectivePower(move);
      if (power <= 0) continue;
      const onStrongSide = (move.category === 'Físico') === strongPhysical;
      const categoryFactor = onStrongSide ? 1 : closeSides ? 0.85 : 0.6;
      const quality = power * categoryFactor * (p.types.includes(move.type) ? 1.5 : 1);
      if (quality > (best.get(move.type)?.quality ?? 0)) best.set(move.type, { quality, move });
    }
    return best;
  };
  // Quanto o time atual já bate forte em cada tipo de ataque (redundância).
  const teamQuality = new Map();
  for (const member of members)
    for (const [type, entry] of attackQuality(member, movesOf(member)))
      if (entry.quality > (teamQuality.get(type)?.quality ?? 0))
        teamQuality.set(type, entry);

  const scored = candidates
    .filter((p) => !memberIds.has(p.id))
    .map((p) => {
      const matchups = defenseMatchups(p.types);
      const multiplier = (type) => matchups.find((m) => m.type === type)?.multiplier ?? 1;

      // 1) Defesa ponderada.
      let defenseScore = 0;
      const fixes = [];
      const walls = [];
      for (const [type, count] of sharedWeak) {
        const m = multiplier(type);
        if (m === 0) {
          defenseScore += 2.5 * count;
          fixes.push(type);
        } else if (m < 1) {
          defenseScore += 2 * count;
          fixes.push(type);
        } else if (m > 1) {
          defenseScore -= 2 * count * (m >= 4 ? 1.5 : 1);
        }
      }
      for (const type of unresisted) {
        if (multiplier(type) < 1) {
          defenseScore += 1.5;
          if (!fixes.includes(type)) walls.push(type);
        }
      }
      for (const [type, count] of weakCount) {
        if (sharedWeak.has(type)) continue;
        const m = multiplier(type);
        if (m > 1) defenseScore -= (count >= 1 ? 1.5 : 0.75) * (m >= 4 ? 1.5 : 1);
      }

      // 2) Ataque pelos golpes, com redundância.
      const quality = attackQuality(p, movesOf(p));
      let offenseScore = 0;
      let redundancyScore = 0;
      const adds = [];
      for (const defType of TYPES) {
        let best = null;
        for (const [atkType, entry] of quality)
          if (
            attackMultiplier(atkType, [defType]) >= 2 &&
            (!best || entry.quality > best.quality)
          )
            best = { atkType, ...entry };
        if (!best) continue;
        const normalized = Math.min(best.quality, 130) / 100;
        if (uncovered.has(defType)) {
          offenseScore += 2 * normalized;
          adds.push({
            type: defType,
            move: best.move?.name ?? null,
            moveType: best.atkType,
            quality: best.quality,
          });
        } else {
          const teamBest = teamQuality.get(best.atkType)?.quality ?? 0;
          redundancyScore += 2 * normalized * (teamBest >= best.quality ? 0.15 : 0.35) * 0.5;
        }
      }
      offenseScore += Math.min(redundancyScore, 1.5);

      // 3) Atributos stat a stat.
      let statScore = 0;
      const statParts = [];
      for (const key of STAT_KEYS) {
        const edge = p.stats[key] - teamAvg[key];
        if (edge <= 0) continue;
        const gap = poolAvg[key] - teamAvg[key];
        const contribution = Math.min(3, (edge / 25) * (gap > 0 ? 1.5 : 0.75));
        statScore += contribution;
        statParts.push({
          stat: key,
          teamAvg: Math.round(teamAvg[key]),
          value: p.stats[key],
          gap: Math.round(gap),
          contribution,
        });
      }
      statScore = Math.min(statScore, 6);
      const statReasons = statParts
        .filter((part) => part.gap >= 5 && part.value - part.teamAvg >= 15)
        .sort((a, b) => b.contribution - a.contribution)
        .slice(0, 2)
        .map(({ stat, teamAvg: avgNow, value }) => ({ kind: 'stat', stat, teamAvg: avgNow, value }));

      // 4) Papel (heurística de referência, como na 2.0).
      const build = recommendBuild(p);
      const role = build.role.id;
      const roleReasons = [];
      let roleScore = 0;
      if (!hasFast && role.startsWith('fast')) {
        roleScore += 2;
        roleReasons.push({ kind: 'fast', roleLabel: build.role.label });
      }
      if (!hasTank && (role.startsWith('wall') || role.startsWith('bulky'))) {
        roleScore += 2;
        roleReasons.push({ kind: 'tank', roleLabel: build.role.label });
      }
      const candidatePhysical = role.includes('physical');
      const candidateSpecial = role.includes('special');
      if (physicalCount - specialCount >= 2 && candidateSpecial && !candidatePhysical) {
        roleScore += 2;
        roleReasons.push({ kind: 'special', roleLabel: build.role.label });
      }
      if (specialCount - physicalCount >= 2 && candidatePhysical && !candidateSpecial) {
        roleScore += 2;
        roleReasons.push({ kind: 'physical', roleLabel: build.role.label });
      }

      const suggestion = context.movesFor ? context.movesFor(p) : null;
      const scoreParts = { defense: defenseScore, offense: offenseScore, stats: statScore, role: roleScore };
      return {
        pokemon: p,
        fixes,
        walls,
        adds,
        score: defenseScore + offenseScore + statScore + roleScore + total(p.stats) / 200,
        scoreParts,
        build,
        roleReasons,
        statReasons,
        nature: perfectNature(p.stats),
        keyMoves: suggestion?.moves ?? [],
        movesSource: suggestion?.source ?? null,
        // Rota de obtenção (anotação do cartão); com o portão ativo, toda
        // sugestão da lista principal tem rota documentada.
        obtain: obtainMap ? obtainMap.get(p.id) : undefined,
      };
    })
    .filter((s) => s.fixes.length || s.adds.length || s.walls.length)
    .sort((a, b) => b.score - a.score || a.pokemon.id - b.pokemon.id);

  return { main: scored, undocumented: [] };
}

/**
 * Sugere Pokémon que corrigem fraquezas compartilhadas e ampliam a cobertura.
 * Devolve só a lista principal de teammateCandidates (ver acima).
 */
export function suggestTeammates(members, pool, limit = 3, context = {}) {
  return teammateCandidates(members, pool, context).main.slice(0, limit);
}

export function sanitizeTeam(value, validIds, allowDuplicates = false) {
  if (!allowDuplicates) return sanitizePokemonIds(value, validIds).slice(0, MAX_TEAM);
  if (!Array.isArray(value)) return [];
  return value
    .map((id) => sanitizePokemonId(id, validIds))
    .filter((id) => id !== null)
    .slice(0, MAX_TEAM);
}
