import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  effectivePower,
  recommendBuild,
  suggestMoves,
  suggestTeammates,
  teammateCandidates,
} from '../src/teamBuilder.js';
import { hasPueLearnset, pueLearnableMoves, suggestionMoves } from '../src/pueLearnsets.js';
import { isObtainable, obtainRoute } from '../src/pueObtain.js';
import { TYPES } from '../src/typeChart.js';

const pokemon = JSON.parse(readFileSync(new URL('../src/data/pokemon.json', import.meta.url)));
const byId = (id) => pokemon.find((p) => p.id === id);
const finalForms = pokemon.filter((p) => !p.evolution?.next?.length);
// Pool das sugestões: formas finais da Pokédex do jogo (dataset do PUE).
const gameFinalForms = finalForms.filter((p) => hasPueLearnset(p.id));

const movesFor = (p) => {
  const source = suggestionMoves(p.id, null);
  if (!source.moves.length) return null;
  return { moves: suggestMoves(p, recommendBuild(p), source.moves), source: source.source };
};
const learnsetFor = (p) => {
  const source = suggestionMoves(p.id, null);
  return source.moves.length ? source : null;
};
const obtainFor = (p) => obtainRoute(p.id);
const context = { movesFor, learnsetFor, obtainFor };

// ---------------------------------------------------------------------------
// Fonte unificada de golpes (§2.3 da avaliação)
// ---------------------------------------------------------------------------
test('sugestões usam o learnset do PUE quando a espécie está no dataset do jogo', () => {
  const pikachu = suggestionMoves(25, null);
  assert.equal(pikachu.source, 'pue');
  assert.equal(pikachu.reference, null);
  const thunderShock = pikachu.moves.find((m) => m.key === 'thundershock');
  assert.ok(thunderShock, 'Pikachu aprende Thunder Shock no PUE');
  assert.equal(thunderShock.type, 'Electric');
  assert.equal(thunderShock.category, 'Especial');
  assert.equal(thunderShock.source, 'Nv. 1');
  assert.ok(pikachu.moves.every((m) => m.pue === true));
  // Ditto no PUE só tem Transform, como na referência.
  const ditto = suggestionMoves(132, null);
  assert.equal(ditto.source, 'pue');
  assert.deepEqual(
    ditto.moves.map((m) => m.key),
    ['transform'],
  );
});

test('golpes do PUE têm tipo e categoria no formato da wiki', () => {
  for (const id of [3, 6, 25, 94, 130, 445, 823]) {
    const moves = pueLearnableMoves(id, null);
    assert.ok(moves?.length, `${byId(id).name} sem golpes do PUE`);
    for (const move of moves) {
      assert.ok(TYPES.includes(move.type), `${move.name}: tipo ${move.type}`);
      assert.ok(
        ['Físico', 'Especial', 'Status'].includes(move.category),
        `${move.name}: categoria ${move.category}`,
      );
      assert.ok(move.source, `${move.name}: sem fonte`);
    }
  }
});

test('espécie fora do dataset do PUE cai para a referência, rotulada', () => {
  // Simisear (514) não está no pue-battle.json 1.0.11.
  assert.equal(pueLearnableMoves(514, null), null);
  const simisear = suggestionMoves(514, null);
  assert.equal(simisear.source, 'reference');
  assert.ok(simisear.moves.length > 0, 'referência nacional cobre o Simisear');
  assert.ok(simisear.moves.every((m) => m.pue !== true));
});

test('golpes sugeridos a partir do PUE pertencem ao learnset do jogo', () => {
  for (const id of [6, 25, 823]) {
    const p = byId(id);
    const { moves } = suggestionMoves(id, null);
    const suggested = suggestMoves(p, recommendBuild(p), moves);
    assert.ok(suggested.length > 0, p.name);
    for (const move of suggested)
      assert.ok(
        moves.some((m) => m.key === move.key),
        `${p.name} não aprende ${move.name} no PUE`,
      );
  }
});

// ---------------------------------------------------------------------------
// Obtenção no PUE (§2.4 da avaliação)
// ---------------------------------------------------------------------------
test('obtenção: selvagem, evento e pesca vêm dos dados documentados', () => {
  const pikachu = obtainRoute(25);
  assert.equal(pikachu.kind, 'wild');
  assert.ok(pikachu.location && pikachu.weight > 0);
  const mewtwo = obtainRoute(150);
  assert.equal(mewtwo.kind, 'static');
  assert.ok(mewtwo.place);
  const feebas = obtainRoute(349);
  assert.equal(feebas.kind, 'fishing');
  assert.ok(feebas.chancePct > 0 && feebas.zone);
});

test('obtenção: evolução a partir de forma obtível monta o caminho com níveis do jogo', () => {
  const corviknight = obtainRoute(823);
  assert.equal(corviknight.kind, 'evolution');
  assert.equal(corviknight.base.kind, 'wild');
  assert.equal(corviknight.base.speciesId, 821);
  assert.deepEqual(
    corviknight.steps.map((s) => [s.toId, s.method, s.level]),
    [
      [822, 'level', 18],
      [823, 'level', 38],
    ],
  );
});

test('obtenção: sem fonte documentada, devolve null (a informar, nunca chute)', () => {
  assert.equal(obtainRoute(249), null, 'Lugia não tem obtenção documentada na wiki');
  assert.equal(obtainRoute(1025), null, 'Pecharunt não tem obtenção documentada na wiki');
  assert.equal(isObtainable(249), false);
  assert.equal(isObtainable(823), true);
});

// ---------------------------------------------------------------------------
// Pontuação: balanço profundo por tipo, atributos e golpes sobre o pool
// OBTENÍVEL — obtenção documentada é o portão do ranking (decisão do
// Filipe, 24 dez 2026, 2ª revisão: "por enquanto", só quem dá para ter
// no jogo hoje; Dialga e Magearna, que estão no dataset mas não são
// obteníveis, ficam fora).
// ---------------------------------------------------------------------------
test('papéis: time lento e físico recebe sugestões com bônus de velocidade e de especial', () => {
  const team = [143, 464, 68].map(byId); // Snorlax, Rhyperior, Machamp: bulky-physical
  const { main } = teammateCandidates(team, gameFinalForms, context);
  const top = main.slice(0, 3);
  assert.ok(top.length === 3);
  assert.ok(
    top.some((s) => s.roleReasons.some((r) => r.kind === 'fast')),
    'ninguém rápido entre as sugestões principais',
  );
  assert.ok(
    top.some((s) => s.roleReasons.some((r) => r.kind === 'special')),
    'nenhum atacante especial entre as sugestões principais',
  );
});

test('cobertura ofensiva usa os golpes de verdade (learnset), não só o STAB', () => {
  const team = [byId(25)];
  const withMoves = teammateCandidates(team, gameFinalForms, context);
  const stabOnly = teammateCandidates(team, gameFinalForms, {});
  const aggronMoves = withMoves.main.find((s) => s.pokemon.id === 306);
  const aggronStab = stabOnly.main.find((s) => s.pokemon.id === 306);
  assert.ok(aggronMoves && aggronStab, 'Aggron deveria ser candidato nos dois modos');
  // Aggron é Aço/Pedra; Elétrico (Earthquake) e Planta (Ice Punch) só entram
  // pela cobertura dos golpes, e cada cobertura nova diz QUAL golpe a faz.
  const moveTypes = aggronMoves.adds.map((a) => a.type);
  assert.ok(moveTypes.includes('Electric'));
  assert.ok(moveTypes.includes('Grass'));
  assert.ok(aggronMoves.adds.every((a) => a.move));
  assert.ok(!aggronStab.adds.map((a) => a.type).includes('Electric'));
  assert.ok(!aggronStab.adds.map((a) => a.type).includes('Grass'));
});

test('cobertura por golpe: categoria do lado forte vale cheio, a do lado fraco vale menos', () => {
  // Steelix (208) é físico (Atk 85 × SpA 55): Earthquake (físico, STAB de
  // Terrestre) cobre Electric com qualidade cheia × 1,5 de STAB.
  // Scizor (212) também é físico (Atk 130 × SpA 55): Steel Beam (especial,
  // STAB de Aço) cobre Fairy valendo 0,6 × 1,5.
  const { main } = teammateCandidates([6, 9, 25].map(byId), gameFinalForms, context);
  const steelix = main.find((s) => s.pokemon.id === 208);
  assert.ok(steelix, 'Steelix deveria ser candidato');
  const quake = suggestionMoves(208, null).moves.find((m) => m.key === 'earthquake');
  const electric = steelix.adds.find((a) => a.type === 'Electric');
  assert.equal(electric.move, quake.name);
  assert.ok(Math.abs(electric.quality - effectivePower(quake) * 1.5) < 1e-9);
  const scizor = main.find((s) => s.pokemon.id === 212);
  assert.ok(scizor, 'Scizor deveria ser candidato');
  const beam = suggestionMoves(212, null).moves.find((m) => m.key === 'steelbeam');
  const fairy = scizor.adds.find((a) => a.type === 'Fairy');
  assert.equal(fairy.move, beam.name);
  assert.ok(Math.abs(fairy.quality - effectivePower(beam) * 0.6 * 1.5) < 1e-9);
});

test('obtenção é o portão: sem rota documentada, a espécie fica fora do ranking', () => {
  const pool = [byId(823), byId(249)]; // Corviknight (evolução) × Lugia (sem fonte)
  const { main, undocumented } = teammateCandidates([byId(25)], pool, context);
  assert.deepEqual(undocumented, []);
  assert.deepEqual(
    main.map((s) => s.pokemon.id),
    [823],
    'Lugia, sem obtenção documentada, não pode aparecer como sugestão',
  );
  assert.equal(main[0].obtain.kind, 'evolution');
});

test('pool obtenível: Dialga e Magearna (no dataset, sem obtenção) fora; Steelix abre', () => {
  const { main, undocumented } = teammateCandidates([6, 9, 25].map(byId), gameFinalForms, context);
  assert.deepEqual(undocumented, []);
  assert.ok(main.every((s) => gameFinalForms.includes(s.pokemon)));
  assert.ok(
    main.every((s) => s.obtain),
    'toda sugestão principal tem obtenção documentada no PUE',
  );
  assert.ok(!main.some((s) => s.pokemon.id === 483), 'Dialga não é obtenível: fora');
  assert.ok(!main.some((s) => s.pokemon.id === 801), 'Magearna não é obtenível: fora');
  // Steelix é imune a Elétrico, a fraqueza compartilhada do time: tem que abrir o ranking.
  assert.equal(main[0].pokemon.id, 208);
  assert.ok(main[0].fixes.includes('Electric'));
});

test('defesa ponderada: tampar fraqueza de 3 membros vale mais que a de 2', () => {
  const doisFracos = [6, 9, 25].map(byId); // Charizard e Blastoise fracos a Elétrico
  const tresFracos = [6, 9, 130].map(byId); // + Gyarados fraco a Elétrico
  const steelix2 = teammateCandidates(doisFracos, gameFinalForms, context).main.find(
    (s) => s.pokemon.id === 208,
  );
  const steelix3 = teammateCandidates(tresFracos, gameFinalForms, context).main.find(
    (s) => s.pokemon.id === 208,
  );
  assert.ok(steelix2 && steelix3, 'Steelix deveria ser candidato nos dois times');
  assert.ok(
    steelix3.scoreParts.defense > steelix2.scoreParts.defense,
    `defesa deveria pesar mais com 3 fracos (${steelix3.scoreParts.defense} ≤ ${steelix2.scoreParts.defense})`,
  );
});

test('atributos stat a stat: candidato que levanta a dimensão carente pontua e explica', () => {
  const team = [143, 464, 68].map(byId); // lento (Vel. média 42) e físico (Atq.Esp. médio 62)
  const { main } = teammateCandidates(team, gameFinalForms, context);
  const gengar = main.find((s) => s.pokemon.id === 94);
  assert.ok(gengar, 'Gengar deveria ser candidato');
  assert.ok(gengar.scoreParts.stats > 0);
  const stats = gengar.statReasons.map((r) => r.stat);
  assert.ok(stats.includes('Speed'), 'a explicação deveria citar a Velocidade');
  assert.ok(stats.includes('Sp. Attack'), 'a explicação deveria citar o Atq. especial');
  const speed = gengar.statReasons.find((r) => r.stat === 'Speed');
  assert.equal(speed.teamAvg, 42);
  assert.equal(speed.value, 110);
});

test('cartão completo: natureza ideal do jogo, golpes-chave, papel e rota de obtenção', () => {
  const { main } = teammateCandidates([6, 9, 25].map(byId), gameFinalForms, context);
  assert.ok(main.length >= 3);
  for (const s of main.slice(0, 3)) {
    assert.ok(s.nature.name, 'sem natureza ideal');
    assert.ok(s.build.role.label, 'sem papel');
    assert.ok(s.keyMoves.length > 0, `${s.pokemon.name} sem golpes-chave`);
    assert.ok(s.obtain && typeof s.obtain === 'object', 'com o portão, toda sugestão tem rota');
    assert.equal(s.movesSource, 'pue');
  }
});

test('suggestTeammates continua compatível sem contexto (contrato antigo)', () => {
  const suggestions = suggestTeammates([6, 9, 25].map(byId), finalForms, 3);
  assert.equal(suggestions.length, 3);
  assert.ok(suggestions.every((s) => s.fixes.length || s.adds.length || s.walls.length));
  assert.deepEqual(suggestTeammates([], finalForms), []);
});
