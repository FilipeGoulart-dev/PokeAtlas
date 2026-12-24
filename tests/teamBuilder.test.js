import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  MAX_TEAM,
  analyzeTeam,
  calcStat,
  evTrainingSpots,
  recommendBuild,
  sanitizeTeam,
  statsAt,
  suggestMoves,
  suggestMoveSets,
  suggestAlternateMoves,
  suggestTeammates,
  teamVsTrainer,
  trainerReadiness,
} from '../src/teamBuilder.js';
import { evYield, learnableMoves } from '../src/learnsets.js';

const pokemon = JSON.parse(readFileSync(new URL('../src/data/pokemon.json', import.meta.url)));
const byId = (id) => pokemon.find((p) => p.id === id);

test('fórmula de atributos da Geração III (IV 31, EVs e natureza)', () => {
  // Charizard Timid (Speed +, Attack -) com 252 EVs em Speed e Sp. Attack no nível 50.
  const charizard = byId(6);
  const build = recommendBuild(charizard);
  assert.equal(build.nature.name, 'Timid');
  const stats = statsAt(charizard, build, 50);
  assert.equal(stats.Speed, 167);
  assert.equal(stats['Sp. Attack'], 161);
  const shedinja = byId(292);
  assert.equal(statsAt(shedinja, recommendBuild(shedinja), 100).HP, 1);
  assert.equal(recommendBuild(shedinja).evs.HP, 0);
  assert.equal(calcStat('HP', 78, { level: 50, ev: 0 }), 153);
  assert.equal(calcStat('HP', 78, { level: 100, ev: 0 }), 297);
});

test('cada Pokémon recebe uma build válida (510 EVs no máximo e papel coerente)', () => {
  for (const p of pokemon) {
    const build = recommendBuild(p);
    const total = Object.values(build.evs).reduce((a, b) => a + b, 0);
    assert.ok(total <= 510, `${p.name}: ${total} EVs`);
    assert.ok(
      Object.values(build.evs).every((v) => v >= 0 && v <= 252),
      p.name,
    );
    assert.ok(build.role.label && build.role.summary, p.name);
    assert.ok(build.nature.name, p.name);
    assert.ok(build.reasons.length > 0, p.name);
  }
  assert.equal(recommendBuild(byId(132)).role.id, 'transform');
  assert.equal(recommendBuild(byId(143)).role.id, 'bulky-physical');
  assert.equal(recommendBuild(byId(150)).role.id, 'fast-special');
  assert.equal(recommendBuild(byId(9)).role.id, 'wall-special');
});

test('golpes sugeridos: até 4, aprendidos de verdade e sem repetir', () => {
  for (const id of [3, 6, 9, 25, 65, 94, 130, 143, 149, 150, 152, 445, 700, 1025]) {
    const p = byId(id);
    const moves = learnableMoves(id);
    const suggested = suggestMoves(p, recommendBuild(p), moves);
    assert.ok(suggested.length > 0 && suggested.length <= 4, p.name);
    const keys = suggested.map((m) => m.key);
    assert.equal(new Set(keys).size, keys.length, p.name);
    for (const move of suggested) {
      assert.ok(
        moves.some((m) => m.key === move.key),
        `${p.name} não aprende ${move.name}`,
      );
      assert.ok(move.reason, `${p.name}/${move.name} sem justificativa`);
    }
  }
  const ditto = suggestMoves(byId(132), recommendBuild(byId(132)), learnableMoves(132));
  assert.deepEqual(
    ditto.map((m) => m.key),
    ['transform'],
  );
});

test('conjunto de 2 abas: 4 + 4, sem repetir entre abas e com curadoria própria', () => {
  for (const id of [3, 6, 9, 25, 65, 94, 130, 143, 149, 150, 152, 445, 700, 1025]) {
    const p = byId(id);
    const moves = learnableMoves(id);
    const build = recommendBuild(p);
    const { primary, alternate } = suggestMoveSets(p, build, moves);
    assert.ok(primary.length > 0 && primary.length <= 4, `${p.name}: aba 1`);
    assert.ok(alternate.length > 0 && alternate.length <= 4, `${p.name}: aba 2`);
    const keys = [...primary, ...alternate].map((m) => m.key);
    assert.equal(new Set(keys).size, keys.length, `${p.name}: sem repetição entre abas`);
    for (const move of [...primary, ...alternate]) {
      assert.ok(
        moves.some((m) => m.key === move.key),
        `${p.name} não aprende ${move.name}`,
      );
      assert.ok(move.reason, `${p.name}/${move.name} sem justificativa`);
    }
  }
  // Ditto só tem a aba 1 (transform) e a aba 2 fica vazia.
  const dittoSets = suggestMoveSets(byId(132), recommendBuild(byId(132)), learnableMoves(132));
  assert.deepEqual(
    dittoSets.primary.map((m) => m.key),
    ['transform'],
  );
  assert.deepEqual(dittoSets.alternate, []);
});

test('alternativa curada traz STAB secundário e utilidade/prioridade', () => {
  // Charizard: aba 1 com Flamethrower (Fire STAB) + cobertura; aba 2 deve trazer
  // outro STAB (Flying) e, se houver, utilidade ou prioridade.
  const p = byId(6);
  const moves = learnableMoves(6);
  const build = recommendBuild(p);
  const primary = suggestMoves(p, build, moves);
  const alternate = suggestAlternateMoves(p, build, moves, primary);
  assert.ok(alternate.length > 0);
  assert.ok(!alternate.some((m) => primary.some((x) => x.key === m.key)));
  // Pelo menos um STAB secundário (tipo do Charizard ausente na aba 1).
  const primaryTypes = new Set(primary.map((m) => m.type));
  const hasSecondaryStab = alternate.some(
    (m) => p.types.includes(m.type) && !primaryTypes.has(m.type),
  );
  assert.ok(hasSecondaryStab, 'esperava STAB secundário na aba 2');
});

test('análise de equipe aponta fraquezas compartilhadas e cobertura', () => {
  const team = [6, 9, 25, 143, 65, 149].map(byId);
  const analysis = analyzeTeam(team);
  const shared = analysis.sharedWeaknesses.map((r) => r.type);
  assert.ok(shared.includes('Electric'));
  assert.ok(shared.includes('Rock'));
  assert.equal(analysis.coverage, 12);
  assert.equal(analysis.defense.length, 18);
  const sylveon = analyzeTeam([byId(700)]);
  assert.deepEqual(sylveon.defense.find((r) => r.type === 'Dragon').immune, [700]);
  assert.deepEqual(sylveon.defense.find((r) => r.type === 'Poison').weak, [700]);
  assert.deepEqual(sylveon.offense.find((r) => r.type === 'Dark').hitters, [700]);
  assert.equal(analyzeTeam([byId(789)], { 789: [] }).coverage, 0);
  assert.deepEqual(analyzeTeam([]).uncovered, []);
  // Golpes escolhidos ampliam a cobertura em relação ao STAB.
  const withMoves = analyzeTeam([byId(6)], { 6: ['Fire', 'Ground', 'Dragon'] });
  assert.ok(withMoves.coverage > analyzeTeam([byId(6)]).coverage);
});

test('comparação com treinador e sugestão de parceiros', () => {
  const team = [byId(7), byId(1)];
  const brock = [byId(74), byId(95)];
  const result = teamVsTrainer(team, brock);
  assert.equal(result.length, 2);
  assert.ok(result[0].best.includes(7));
  assert.ok(result[0].best.includes(1));
  assert.equal(trainerReadiness(result), 100);
  const pool = pokemon.filter((p) => !p.evolution?.next);
  const suggestions = suggestTeammates([6, 9, 25].map(byId), pool, 3);
  assert.equal(suggestions.length, 3);
  assert.ok(suggestions.every((s) => ![6, 9, 25].includes(s.pokemon.id)));
  assert.ok(suggestions.every((s) => s.fixes.length || s.adds.length || s.walls.length));
  assert.deepEqual(suggestTeammates([], pool), []);
});

test('pontos de treino de EVs priorizam o maior rendimento', () => {
  const encounters = {
    41: [{ location: 'Mt. Moon', chance: 0.5 }],
    21: [{ location: 'Rota 3', chance: 0.3 }],
  };
  const spots = evTrainingSpots('Speed', {
    pokemon: [byId(41), byId(21), byId(19)],
    evYieldFor: (id) => evYield(id),
    encountersFor: (id) => encounters[id],
  });
  assert.ok(spots.length >= 1);
  assert.ok(spots.every((s) => s.amount > 0 && s.encounter.location));
  for (let i = 1; i < spots.length; i++) assert.ok(spots[i - 1].expected >= spots[i].expected);
  // +2 comum vence +3 raro.
  const rare = evTrainingSpots('Speed', {
    pokemon: [byId(26), byId(25)],
    evYieldFor: (id) => evYield(id),
    encountersFor: (id) =>
      ({ 26: [{ location: 'Safari', chance: 0.004 }], 25: [{ location: 'Usina', chance: 0.28 }] })[
        id
      ],
  });
  assert.equal(rare[0].pokemon.id, 25);
});

test('equipe salva é higienizada (ids válidos, sem duplicatas, máximo 6)', () => {
  const valid = new Set(pokemon.map((p) => p.id));
  assert.deepEqual(
    sanitizeTeam([1, '4', 4, 9999, 'x', 7, 25, 143, 150, 151], valid),
    [1, 4, 7, 25, 143, 150],
  );
  assert.equal(sanitizeTeam([1, 2, 3, 4, 5, 6, 7, 8], valid).length, MAX_TEAM);
  assert.deepEqual(sanitizeTeam('nope', valid), []);
  assert.deepEqual(sanitizeTeam([true, [6], '0445', 445, '1025', 10034]), [445, 1025]);
});
