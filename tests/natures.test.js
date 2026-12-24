import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  NATURES,
  calcStat,
  natureProfile,
  perfectNature,
  perfectNatureId,
  recommendBuild,
  suggestMoveSets,
} from '../src/teamBuilder.js';
import { learnableMoves } from '../src/learnsets.js';

const pokemon = JSON.parse(readFileSync(new URL('../src/data/pokemon.json', import.meta.url)));
const byId = (id) => pokemon.find((p) => p.id === id);
const stats = (Attack, spa, Speed) => ({
  HP: 80,
  Attack,
  Defense: 80,
  'Sp. Attack': spa,
  'Sp. Defense': 80,
  Speed,
});

test('perfect_nature: caso-âncora Corviknight → Adamant (regra do jogo, não Impish)', () => {
  // Corviknight: Atk 87, SpA 53, Spe 67 — sobe o Ataque e desce o Atq. Esp.
  assert.equal(perfectNatureId(byId(823).stats), 'adamant');
  assert.equal(perfectNature(byId(823).stats).name, 'Adamant');
});

test('perfect_nature: exemplos reais conferidos no stat_calc.gd', () => {
  assert.equal(perfectNatureId(byId(6).stats), 'modest'); // Charizard: SpA 109 > Spe 100
  assert.equal(perfectNatureId(byId(94).stats), 'modest'); // Gengar: SpA 130 > Spe 110
  assert.equal(perfectNatureId(byId(445).stats), 'adamant'); // Garchomp: Atk 130
  assert.equal(perfectNatureId(byId(135).stats), 'timid'); // Jolteon: Spe 130 > SpA 110, desce Atk 65
  assert.equal(perfectNatureId(byId(461).stats), 'jolly'); // Weavile: Spe 125 > Atk 120, desce SpA 45
  assert.equal(perfectNatureId(byId(254).stats), 'timid'); // Sceptile: Spe 120 > SpA 105
});

test('perfect_nature: desempates fiéis ao código do jogo', () => {
  // Ataque e Atq. Esp. empatados → vence o físico (Adamant).
  assert.equal(perfectNatureId(stats(100, 100, 50)), 'adamant');
  // Velocidade empatada com o maior ataque NÃO sobe (precisa ser estritamente maior).
  assert.equal(perfectNatureId(stats(100, 50, 100)), 'adamant');
  assert.equal(perfectNatureId(stats(50, 100, 100)), 'modest');
  // Com Velocidade em cima e ataques empatados, desce o Atq. Esp. (Jolly).
  assert.equal(perfectNatureId(stats(80, 80, 90)), 'jolly');
  // Com Velocidade em cima, desce o ataque mais fraco.
  assert.equal(perfectNatureId(stats(60, 110, 130)), 'timid');
  assert.equal(perfectNatureId(stats(110, 60, 130)), 'jolly');
});

test('perfect_nature: varredura — só Adamant/Modest/Jolly/Timid e nunca desce defesa', () => {
  const allowed = new Set(['adamant', 'modest', 'jolly', 'timid']);
  for (const p of pokemon) {
    const id = perfectNatureId(p.stats);
    assert.ok(allowed.has(id), `${p.name}: ${id}`);
    const nature = NATURES[id];
    assert.ok(
      nature.down === 'Attack' || nature.down === 'Sp. Attack',
      `${p.name}: desce ${nature.down}`,
    );
  }
});

test('fórmula de atributos bate com o stat_calc.gd (HP sem natureza; ±10% nos demais)', () => {
  // Charizard SpA 109, IV 31, EV 252, Nv. 50, Modest → 177.
  assert.equal(calcStat('Sp. Attack', 109, { level: 50, iv: 31, ev: 252, nature: 'modest' }), 177);
  // HP ignora a natureza.
  assert.equal(
    calcStat('HP', 78, { level: 50, nature: 'adamant' }),
    calcStat('HP', 78, { level: 50, nature: 'hardy' }),
  );
  // Natureza que reduz: Charizard Atk 84 com Modest (−10%) no Nv. 50, IV 31, EV 0.
  const neutral = calcStat('Attack', 84, { level: 50, iv: 31, ev: 0, nature: 'hardy' });
  const lowered = calcStat('Attack', 84, { level: 50, iv: 31, ev: 0, nature: 'modest' });
  assert.ok(lowered < neutral, `${lowered} < ${neutral}`);
});

test('natureProfile: só naturezas de ataque definem perfil físico/especial', () => {
  assert.equal(natureProfile('adamant'), 'physical');
  assert.equal(natureProfile('naughty'), 'physical');
  assert.equal(natureProfile('modest'), 'special');
  assert.equal(natureProfile('jolly'), null);
  assert.equal(natureProfile('impish'), null);
  assert.equal(natureProfile('hardy'), null);
});

test('golpes sugeridos acompanham o perfil da natureza escolhida (Gengar)', () => {
  const gengar = byId(94);
  const build = recommendBuild(gengar);
  const moves = learnableMoves(94);
  const special = suggestMoveSets(gengar, build, moves, 'special');
  const physical = suggestMoveSets(gengar, build, moves, 'physical');
  // Perfil especial: a aba 1 tem golpe especial de destaque (Thunderbolt).
  assert.ok(special.primary.some((m) => m.key === 'thunderbolt'));
  // Perfil físico: a aba 1 vira física (Shadow Ball é Físico no modelo do PUE).
  assert.ok(physical.primary.some((m) => m.key === 'shadowball'));
  assert.ok(physical.primary.every((m) => m.category !== 'Especial'));
  // As duas abas seguem sem repetição entre si nos dois perfis.
  for (const set of [special, physical]) {
    const keys = [...set.primary, ...set.alternate].map((m) => m.key);
    assert.equal(new Set(keys).size, keys.length);
  }
});

test('nomes das naturezas em inglês nas duas tabelas (teamBuilder e breeding)', async () => {
  const { NATURES: breedingNatures } = await import('../src/breeding.js');
  for (const [id, nature] of Object.entries(NATURES)) {
    assert.equal(nature.name.toLowerCase(), id, `teamBuilder: ${id}`);
  }
  for (const nature of breedingNatures) {
    assert.equal(nature.name.toLowerCase(), nature.id, `breeding: ${nature.id}`);
  }
});
