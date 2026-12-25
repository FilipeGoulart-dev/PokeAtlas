import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  recommendBuild,
  suggestMoves,
  suggestTeammates,
  teammateCandidates,
} from '../src/teamBuilder.js';
import { pueLearnableMoves, suggestionMoves } from '../src/pueLearnsets.js';
import { isObtainable, obtainRoute } from '../src/pueObtain.js';
import { TYPES } from '../src/typeChart.js';

const pokemon = JSON.parse(readFileSync(new URL('../src/data/pokemon.json', import.meta.url)));
const byId = (id) => pokemon.find((p) => p.id === id);
const finalForms = pokemon.filter((p) => !p.evolution?.next?.length);

const movesFor = (p) => {
  const source = suggestionMoves(p.id, null);
  if (!source.moves.length) return null;
  return { moves: suggestMoves(p, recommendBuild(p), source.moves), source: source.source };
};
const obtainFor = (p) => obtainRoute(p.id);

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
// Pontuação 2.0: papéis, cobertura por golpes e filtro de obtenção
// ---------------------------------------------------------------------------
test('papéis: time lento e físico recebe sugestões com bônus de velocidade e de especial', () => {
  const team = [143, 464, 68].map(byId); // Snorlax, Rhyperior, Machamp: bulky-physical
  const { main } = teammateCandidates(team, finalForms, { movesFor, obtainFor });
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

test('cobertura ofensiva usa os golpes sugeridos, não só o STAB', () => {
  const team = [byId(25)];
  const withMoves = teammateCandidates(team, finalForms, { movesFor });
  const stabOnly = teammateCandidates(team, finalForms, {});
  const magearnaMoves = withMoves.main.find((s) => s.pokemon.id === 801);
  const magearnaStab = stabOnly.main.find((s) => s.pokemon.id === 801);
  assert.ok(magearnaMoves && magearnaStab, 'Magearna deveria ser candidata nos dois modos');
  // Magearna é Aço/Fada; Ground e Grass só entram pela cobertura dos golpes.
  assert.ok(magearnaMoves.adds.includes('Ground'));
  assert.ok(magearnaMoves.adds.includes('Grass'));
  assert.ok(!magearnaStab.adds.includes('Ground'));
  assert.ok(!magearnaStab.adds.includes('Grass'));
});

test('filtro de obtenção: principais só com rota documentada; resto vai para undocumented', () => {
  const pool = [byId(823), byId(249)]; // Corviknight (evolução) × Lugia (sem fonte)
  const { main, undocumented } = teammateCandidates([byId(25)], pool, {
    requireObtain: true,
    movesFor,
    obtainFor,
  });
  assert.deepEqual(
    main.map((s) => s.pokemon.id),
    [823],
  );
  assert.deepEqual(
    undocumented.map((s) => s.pokemon.id),
    [249],
  );
  assert.equal(main[0].obtain.kind, 'evolution');
  assert.equal(undocumented[0].obtain, null);
});

test('cartão completo: natureza ideal do jogo, golpes-chave, papel e rota', () => {
  const { main } = teammateCandidates([6, 9, 25].map(byId), finalForms, {
    requireObtain: true,
    movesFor,
    obtainFor,
  });
  assert.ok(main.length >= 3);
  for (const s of main.slice(0, 3)) {
    assert.ok(s.nature.name, 'sem natureza ideal');
    assert.ok(s.build.role.label, 'sem papel');
    assert.ok(s.keyMoves.length > 0, `${s.pokemon.name} sem golpes-chave`);
    assert.ok(s.obtain, `${s.pokemon.name} principal sem rota de obtenção`);
    assert.equal(s.movesSource, 'pue');
  }
});

test('suggestTeammates continua compatível sem contexto (contrato antigo)', () => {
  const suggestions = suggestTeammates([6, 9, 25].map(byId), finalForms, 3);
  assert.equal(suggestions.length, 3);
  assert.ok(suggestions.every((s) => s.fixes.length || s.adds.length || s.walls.length));
  assert.deepEqual(suggestTeammates([], finalForms), []);
});
