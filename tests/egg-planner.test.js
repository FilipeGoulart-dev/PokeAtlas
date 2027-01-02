import test from 'node:test';
import assert from 'node:assert/strict';
import { eggCatalogue, hiddenRoute, planPair } from '../src/eggPlanner.js';

const chances = (result, child = 0) =>
  Object.fromEntries(result.offspring[child].abilities.map(({ id, chance }) => [id, chance]));

test('catálogo usa as 964 espécies e a versão do PUE 1.0.11', () => {
  assert.equal(eggCatalogue.length, 964);
  assert.equal(eggCatalogue.find(({ id }) => id === 133).femaleRatio, 0.875);
  assert.equal(eggCatalogue.find(({ id }) => id === 132).isDitto, true);
});

test('mãe com oculta passa 60%; sem ela, o ovo não nasce com oculta', () => {
  const hidden = planPair({ motherId: 25, fatherId: 132, motherHidden: true });
  assert.equal(hidden.compatible, true);
  assert.equal(hidden.offspring[0].entry.name, 'Pichu');
  assert.deepEqual(chances(hidden), { lightning_rod: 0.6, static: 0.4 });

  const common = planPair({ motherId: 25, fatherId: 132, motherHidden: false });
  assert.deepEqual(chances(common), { static: 1 });
  assert.equal(common.hiddenChance, 0);
});

test('duas habilidades comuns dividem os 40% restantes', () => {
  const result = planPair({ motherId: 54, fatherId: 132, motherHidden: true });
  assert.deepEqual(chances(result), { swift_swim: 0.6, damp: 0.2, cloud_nine: 0.2 });
});

test('pai com oculta não transmite sem Ditto; com Ditto, transmite', () => {
  const fatherOnly = planPair({
    motherId: 25,
    fatherId: 26,
    motherHidden: false,
    fatherHidden: true,
  });
  assert.equal(fatherOnly.compatible, true);
  assert.equal(fatherOnly.hiddenChance, 0);

  const dittoRoute = planPair({
    motherId: 132,
    fatherId: 25,
    motherGender: 'genderless',
    fatherGender: 'male',
    fatherHidden: true,
  });
  assert.equal(dittoRoute.compatible, true);
  assert.equal(dittoRoute.hiddenChance, 0.6);
});

test('bloqueia Ditto+Ditto, lendário, bebê, sem ovos e grupos diferentes', () => {
  assert.equal(
    planPair({
      motherId: 132,
      fatherId: 132,
      motherGender: 'genderless',
      fatherGender: 'genderless',
    }).compatible,
    false,
  );
  assert.match(planPair({ motherId: 144, fatherId: 132 }).reasons.join(' '), /lendário/);
  assert.match(planPair({ motherId: 172, fatherId: 132 }).reasons.join(' '), /bebê/);
  assert.equal(planPair({ motherId: 25, fatherId: 4 }).compatible, false);
  assert.equal(planPair({ motherId: 479, fatherId: 132 }).compatible, true);
});

test('Nidoran e Volbeat/Illumise geram os dois filhotes em 50/50', () => {
  const nidoran = planPair({ motherId: 29, fatherId: 32 });
  assert.deepEqual(
    nidoran.offspring.map(({ entry, chance }) => [entry.name, chance]),
    [
      ['Nidoran♀', 0.5],
      ['Nidoran♂', 0.5],
    ],
  );
  const illumise = planPair({ motherId: 314, fatherId: 313 });
  assert.deepEqual(
    illumise.offspring.map(({ entry }) => entry.name),
    ['Illumise', 'Volbeat'],
  );
});

test('tempos da 1.0.11, talentos de prazo e passos de eclosão', () => {
  const same = planPair({ motherId: 25, fatherId: 25 });
  assert.deepEqual(same.timing.gameDays, [0.5, 1]);
  assert.deepEqual(same.timing.playedMinutes, [36, 72]);

  const faster = planPair({
    motherId: 25,
    fatherId: 132,
    daycareTalent: 2,
    hatchTalent: 2,
  });
  assert.deepEqual(faster.timing.gameDays, [0.375, 0.625]);
  assert.equal(faster.hatch.steps, 640);
  assert.equal(faster.hatch.metres, 512);
});

test('Everstone garante natureza e prevalece; dois itens sorteiam', () => {
  assert.match(
    planPair({ motherId: 25, fatherId: 132, everstone: 'father', fatherNature: 'timid' }).nature
      .text,
    /100% Timid/,
  );
  assert.match(
    planPair({ motherId: 25, fatherId: 132, everstone: 'both' }).nature.text,
    /50% Adamant.*50% Jolly/,
  );
  assert.match(
    planPair({ motherId: 25, fatherId: 132, natureTalent: true }).nature.text,
    /100% Adamant/,
  );
});

test('golpes iniciais são os últimos de nível até 5 e Golpe de Herança substitui o primeiro', () => {
  const plain = planPair({ motherId: 133, fatherId: 132 });
  assert.deepEqual(
    plain.offspring[0].initialMoves.map(({ name }) => name),
    ['Helping Hand', 'Tackle', 'Tail Whip', 'Sand Attack'],
  );
  const inherited = planPair({
    motherId: 133,
    fatherId: 132,
    moveTalent: true,
    motherKnownMove: 'quick_attack',
  });
  assert.equal(inherited.offspring[0].inheritedMove.name, 'Quick Attack');
  assert.deepEqual(
    inherited.offspring[0].finalMoves.map(({ name }) => name),
    ['Tackle', 'Tail Whip', 'Sand Attack', 'Quick Attack'],
  );
});

test('busca inversa explica mãe com oculta, Ditto e alvo sem oculta', () => {
  const pikachu = hiddenRoute(25);
  assert.equal(pikachu.hasHidden, true);
  assert.deepEqual(
    pikachu.femaleHiddenFamily.map(({ name }) => name),
    ['Pikachu', 'Raichu'],
  );
  assert.ok(pikachu.partners.length > 100);

  const eevee = hiddenRoute(133);
  assert.equal(eevee.hasHidden, true);

  const gastly = hiddenRoute(92);
  assert.equal(gastly.hasHidden, false);
});

test('sexo real e não-Ditto determinam espécie, HA, natureza e ordem de golpe',()=>{
  const swapped=planPair({motherId:25,fatherId:39,motherGender:'male',fatherGender:'female',motherHidden:true,fatherHidden:false,natureTalent:true});
  assert.equal(swapped.offspring[0].entry.id,174);assert.equal(swapped.hiddenChance,0);assert.match(swapped.nature.text,/100% Jolly/);
  assert.equal(planPair({motherId:128,fatherId:25,motherGender:'female',fatherGender:'male'}).compatible,false);
  const reversed=planPair({motherId:132,fatherId:25,motherGender:'genderless',fatherGender:'male',motherNature:'jolly',fatherNature:'adamant',natureTalent:true});
  assert.match(reversed.nature.text,/100% Adamant/);
  assert.match(planPair({motherId:132,fatherId:25,motherGender:'genderless',fatherGender:'male',motherNature:'jolly',fatherNature:'adamant',natureTalent:true,everstone:'mother'}).nature.text,/100% Jolly/);
  const moves=planPair({motherId:133,fatherId:133,motherGender:'male',fatherGender:'female',moveTalent:true,motherKnownMove:'quick_attack',fatherKnownMove:'bite'});
  assert.equal(moves.offspring[0].inheritedMove.id,'bite');
  const tm=planPair({motherId:5,fatherId:132,moveTalent:true,motherKnownMove:'fire_spin'});
  assert.equal(tm.offspring[0].inheritedMove.id,'fire_spin');
  assert.equal(planPair({motherId:5,fatherId:132,moveTalent:true,motherKnownMove:'not_a_move'}).offspring[0].inheritedMove,null);
});
test('Pokébola vem do determinante; mesma espécie sorteia, Master Ball vira Pokébola',()=>{
  const result=planPair({motherId:132,fatherId:25,motherGender:'genderless',fatherGender:'male',motherBall:'great_ball',fatherBall:'ultra_ball'});
  assert.deepEqual(result.ball,[{id:'ultra_ball',chance:1}]);
  const same=planPair({motherId:25,fatherId:25,motherBall:'master_ball',fatherBall:'ultra_ball'});
  assert.deepEqual(same.ball,[{id:'poke_ball',chance:.5},{id:'ultra_ball',chance:.5}]);
});
