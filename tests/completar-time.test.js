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
// Pontuação revista: balanço por tipo, atributos e golpes — obtenção anota,
// não filtra (correção do Filipe, 24 dez 2026)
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
  const magearnaMoves = withMoves.main.find((s) => s.pokemon.id === 801);
  const magearnaStab = stabOnly.main.find((s) => s.pokemon.id === 801);
  assert.ok(magearnaMoves && magearnaStab, 'Magearna deveria ser candidata nos dois modos');
  // Magearna é Aço/Fada; Ground e Grass só entram pela cobertura dos golpes,
  // e cada cobertura nova diz QUAL golpe a faz.
  const moveTypes = magearnaMoves.adds.map((a) => a.type);
  assert.ok(moveTypes.includes('Ground'));
  assert.ok(moveTypes.includes('Grass'));
  assert.ok(magearnaMoves.adds.every((a) => a.move));
  assert.ok(!magearnaStab.adds.map((a) => a.type).includes('Ground'));
  assert.ok(!magearnaStab.adds.map((a) => a.type).includes('Grass'));
});

test('cobertura por golpe: categoria do lado forte vale cheio, a do lado fraco vale menos', () => {
  // Scrafty (560) é físico (Atk 90 × SpA 45): Crunch (físico, STAB) cobre
  // Psychic com qualidade cheia; Sludge Bomb (especial) cobre Fairy valendo 0,6.
  const { main } = teammateCandidates([6, 9, 25].map(byId), gameFinalForms, context);
  const scrafty = main.find((s) => s.pokemon.id === 560);
  assert.ok(scrafty, 'Scrafty deveria ser candidato');
  const learnset = suggestionMoves(560, null).moves;
  const crunch = learnset.find((m) => m.key === 'crunch');
  const sludge = learnset.find((m) => m.key === 'sludgebomb');
  const psychic = scrafty.adds.find((a) => a.type === 'Psychic');
  const fairy = scrafty.adds.find((a) => a.type === 'Fairy');
  assert.equal(psychic.move, crunch.name);
  assert.ok(Math.abs(psychic.quality - effectivePower(crunch) * 1.5) < 1e-9);
  assert.equal(fairy.move, sludge.name);
  assert.ok(Math.abs(fairy.quality - effectivePower(sludge) * 0.6) < 1e-9);
});

test('obtenção não filtra: sem rota documentada continua sugestão principal, só anotada', () => {
  const pool = [byId(823), byId(249)]; // Corviknight (evolução) × Lugia (sem fonte)
  const { main, undocumented } = teammateCandidates([byId(25)], pool, context);
  assert.deepEqual(undocumented, []);
  assert.deepEqual(
    main.map((s) => s.pokemon.id).sort((a, b) => a - b),
    [249, 823],
    'ninguém é excluído por falta de obtenção documentada',
  );
  assert.equal(main.find((s) => s.pokemon.id === 823).obtain.kind, 'evolution');
  assert.equal(main.find((s) => s.pokemon.id === 249).obtain, null);
});

test('pool completo da Pokédex do jogo: o topo mistura rota documentada e “a informar”', () => {
  const { main, undocumented } = teammateCandidates([6, 9, 25].map(byId), gameFinalForms, context);
  assert.deepEqual(undocumented, []);
  assert.ok(main.every((s) => gameFinalForms.includes(s.pokemon)));
  const top = main.slice(0, 3);
  assert.ok(
    top.some((s) => s.obtain === null),
    'o topo deveria incluir espécie sem obtenção documentada (anotação, não filtro)',
  );
  assert.ok(
    top.some((s) => s.obtain),
    'o topo deveria incluir espécie com rota documentada',
  );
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
  const gholdengo = main.find((s) => s.pokemon.id === 1000);
  assert.ok(gholdengo, 'Gholdengo deveria ser candidato');
  assert.ok(gholdengo.scoreParts.stats > 0);
  const stats = gholdengo.statReasons.map((r) => r.stat);
  assert.ok(stats.includes('Speed'), 'a explicação deveria citar a Velocidade');
  assert.ok(stats.includes('Sp. Attack'), 'a explicação deveria citar o Atq. especial');
  const speed = gholdengo.statReasons.find((r) => r.stat === 'Speed');
  assert.equal(speed.teamAvg, 42);
  assert.equal(speed.value, 84);
});

test('cartão completo: natureza ideal do jogo, golpes-chave, papel e anotação de obtenção', () => {
  const { main } = teammateCandidates([6, 9, 25].map(byId), gameFinalForms, context);
  assert.ok(main.length >= 3);
  for (const s of main.slice(0, 3)) {
    assert.ok(s.nature.name, 'sem natureza ideal');
    assert.ok(s.build.role.label, 'sem papel');
    assert.ok(s.keyMoves.length > 0, `${s.pokemon.name} sem golpes-chave`);
    assert.ok(s.obtain === null || typeof s.obtain === 'object', 'obtenção é anotação ou null');
    assert.equal(s.movesSource, 'pue');
  }
});

test('suggestTeammates continua compatível sem contexto (contrato antigo)', () => {
  const suggestions = suggestTeammates([6, 9, 25].map(byId), finalForms, 3);
  assert.equal(suggestions.length, 3);
  assert.ok(suggestions.every((s) => s.fixes.length || s.adds.length || s.walls.length));
  assert.deepEqual(suggestTeammates([], finalForms), []);
});
