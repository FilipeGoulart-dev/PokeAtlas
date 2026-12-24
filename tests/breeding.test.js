import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import {
  ABILITY_NAMES_PT,
  EGG_GROUP_NAMES,
  EGG_MOVE_NAMES_PT,
  POKE_BALLS,
  defaultParentConfig,
  GENDER_INFO,
  evaluateBreeding,
  filterBreedingPokemon,
  findBreedingPaths,
  findCompatiblePartners,
  breedingCatalogue,
} from '../src/breeding.js';

const pokemonData = JSON.parse(readFileSync(new URL('../src/data/pokemon.json', import.meta.url)));

test('PokeCriação tem todas as espécies da Pokédex, em ordem, com seus próprios metadados', () => {
  assert.deepEqual(
    breedingCatalogue.map((p) => p.id),
    pokemonData.map((p) => p.id),
  );
  assert.equal(breedingCatalogue[0].id, 1);
  assert.equal(breedingCatalogue[0].name, 'Bulbasaur');
  assert.equal(breedingCatalogue[28].name, 'Nidoran♀');
  assert.equal(breedingCatalogue[31].name, 'Nidoran♂');
  assert.equal(breedingCatalogue[121].name, 'Mr. Mime');
  assert.equal(breedingCatalogue[150].id, 151);
  assert.equal(breedingCatalogue[150].name, 'Mew');

  for (const [i, p] of breedingCatalogue.entries()) {
    assert.equal(p.name, pokemonData[i].name);
    if (!pokemonData[i].referenceOnly) assert.ok(existsSync(`public/sprites/${p.id}.png`));
    assert.ok(p.eggGroups.length >= 1);
    assert.ok(p.eggCycles > 0);
    assert.ok(GENDER_INFO[p.gender]);
    assert.ok(p.abilitiesPt.length > 0);
    assert.ok(breedingCatalogue.some((entry) => entry.id === p.baseSpeciesId));
    for (const group of p.eggGroups) {
      assert.ok(EGG_GROUP_NAMES[group]);
    }
  }

  for (const ball of POKE_BALLS) {
    assert.ok(existsSync(`public/items/${ball.sprite}`));
  }
});

test('PokeCriação traduz 100% das habilidades e movimentos de ovo da Pokédex nacional para português', () => {
  for (const p of breedingCatalogue) {
    if (p.hiddenAbilityPt)
      assert.notEqual(
        p.hiddenAbilityPt,
        pokemonData[p.id - 1].abilities
          .find((a) => a.endsWith(' (Hidden Ability)'))
          .replace(' (Hidden Ability)', ''),
      );
    for (const ab of p.abilities) {
      assert.ok(ABILITY_NAMES_PT[ab], `Habilidade sem tradução: ${ab}`);
    }
    for (const moveCode of p.eggMoves) {
      assert.ok(EGG_MOVE_NAMES_PT[moveCode], `Movimento de ovo sem tradução: ${moveCode}`);
      assert.doesNotMatch(EGG_MOVE_NAMES_PT[moveCode], /^[A-Z0-9_]+$/);
    }
  }
});

test('PokeCriação filtra por nome em inglês, número da Pokédex e grupo de ovos em português', () => {
  const dragons = filterBreedingPokemon(breedingCatalogue, { query: 'dragao' });
  assert.ok(dragons.some((p) => p.name === 'Dragonite'));
  assert.ok(dragons.some((p) => p.name === 'Charizard'));

  const byNumber = filterBreedingPokemon(breedingCatalogue, { query: '#132' });
  assert.equal(byNumber.length, 1);
  assert.equal(byNumber[0].name, 'Ditto');
  assert.deepEqual(
    filterBreedingPokemon(breedingCatalogue, { query: '025' }).map((p) => p.id),
    [25],
  );
  assert.equal(filterBreedingPokemon(breedingCatalogue, { query: '#1025' })[0].name, 'Pecharunt');
  assert.equal(
    filterBreedingPokemon(breedingCatalogue, { query: 'gible', eggGroup: 'dragon' })[0].id,
    443,
  );
});

test('PokeCriação avalia cruzamento direto, escolha da fêmea e passos na 3ª Geração · Kanto vs Esmeralda', () => {
  const asLaprasMother = evaluateBreeding({
    parentAId: 6, // Charizard
    parentBId: 131, // Lapras
    generationId: 'gen3-frlg',
    femaleSlot: 'B',
    flameBody: true,
  });
  assert.equal(asLaprasMother.compatible, true);
  assert.equal(asLaprasMother.canChooseFemale, true);
  assert.deepEqual(asLaprasMother.sharedGroups, ['monster']);
  assert.equal(asLaprasMother.primaryOffspring.name, 'Lapras');
  // (40 + 1) * 256 = 10,496 steps in FRLG, Flame Body ignored
  assert.equal(asLaprasMother.hatch.steps, 10496);
  assert.equal(asLaprasMother.hatch.flameBodyIgnored, true);

  const asCharizardMotherEmerald = evaluateBreeding({
    parentAId: 6,
    parentBId: 131,
    generationId: 'gen3-emerald',
    femaleSlot: 'A',
    flameBody: true,
  });
  assert.equal(asCharizardMotherEmerald.primaryOffspring.name, 'Charmander');
  assert.equal(asCharizardMotherEmerald.hatch.effectiveCycles, 10);
  assert.equal(asCharizardMotherEmerald.hatch.flameBodyApplied, true);
});

test('PokeCriação respeita regras especiais de Nidoran, sem gênero, Ditto e Lendários', () => {
  assert.equal(evaluateBreeding({ parentAId: 30, parentBId: 132 }).compatible, false);
  assert.equal(evaluateBreeding({ parentAId: 31, parentBId: 34 }).compatible, false);

  const nidoF = evaluateBreeding({ parentAId: 29, parentBId: 34, generationId: 'gen3-frlg' });
  assert.equal(nidoF.compatible, true);
  assert.deepEqual(
    nidoF.offspring.map((o) => o.pokemon.name),
    ['Nidoran♀', 'Nidoran♂'],
  );

  const nidokingGen3 = evaluateBreeding({
    parentAId: 34,
    parentBId: 132,
    generationId: 'gen3-frlg',
  });
  assert.equal(nidokingGen3.offspring.length, 1);
  assert.equal(nidokingGen3.offspring[0].pokemon.name, 'Nidoran♂');

  const nidokingGen5 = evaluateBreeding({
    parentAId: 34,
    parentBId: 132,
    generationId: 'gen5-bw',
  });
  assert.equal(nidokingGen5.offspring.length, 2);

  assert.equal(evaluateBreeding({ parentAId: 82, parentBId: 101 }).compatible, false);
  const magnetonDitto = evaluateBreeding({ parentAId: 82, parentBId: 132 });
  assert.equal(magnetonDitto.compatible, true);
  assert.equal(magnetonDitto.primaryOffspring.name, 'Magnemite');

  assert.equal(evaluateBreeding({ parentAId: 132, parentBId: 132 }).compatible, false);
  assert.equal(evaluateBreeding({ parentAId: 150, parentBId: 132 }).compatible, false);
});

test('PokeCriação calcula probabilidades exatas de IVs (Laço do Destino), Brilhante e Natureza', () => {
  const cfgKnot = { ...defaultParentConfig(), item: 'destiny-knot' };
  const cfgEver = { ...defaultParentConfig(), item: 'everstone', nature: 'jolly' };

  const gen8Eval = evaluateBreeding({
    parentAId: 6,
    parentBId: 131,
    generationId: 'gen8',
    masuda: true,
    shinyCharm: true,
    configA: cfgKnot,
    configB: cfgEver,
  });

  assert.equal(gen8Eval.ivOdds.inheritedCount, 5);
  assert.ok(Math.abs(gen8Eval.ivOdds.prob6Perfect - 1 / 32) < 1e-6);
  assert.ok(Math.abs(gen8Eval.shinyOdds.probability - 1 / 512) < 1e-6);
  assert.equal(gen8Eval.natureOdds.chancePct, 100);
  assert.ok(gen8Eval.natureOdds.summary.includes('Jolly'));
});

test('PokeCriação encontra caminhos em cadeia de 1 ponte e 2 pontes na Pokédex nacional', () => {
  const oneHop = findBreedingPaths(131, 130); // Lapras (Água 1/Monstro) + Gyarados (Água 2/Dragão)
  assert.equal(oneHop.direct, false);
  assert.equal(oneHop.hops, 1);
  assert.ok(oneHop.paths.length > 0);

  const twoHop = findBreedingPaths(12, 104); // Butterfree (Inseto) -> Paras -> Bulbasaur -> Cubone (Monstro)
  assert.equal(twoHop.direct, false);
  assert.equal(twoHop.hops, 2);
  assert.equal(twoHop.paths[0].nodes.length, 4);

  // Agora há uma segunda ponte para o grupo Humanoide (ex.: Clobbopus).
  const nationalPath = findBreedingPaths(73, 68);
  assert.equal(nationalPath.direct, false);
  assert.equal(nationalPath.hops, 2);
  assert.ok(nationalPath.paths.some((path) => path.nodes.some((p) => p.id > 151)));

  const partnersOfDitto = findCompatiblePartners(132);
  assert.equal(partnersOfDitto.filter((p) => p.id <= 151).length, 143);
  assert.deepEqual(
    partnersOfDitto,
    breedingCatalogue.filter((p) => p.id !== 132 && !p.eggGroups.includes('undiscovered')),
  );
});

test('PokeCriação usa a raiz evolutiva nacional e respeita filhotes e espécies especiais', () => {
  const withDitto = (id, gen = 'gen9') =>
    evaluateBreeding({ parentAId: id, parentBId: 132, generationId: gen });
  for (const [id, child] of [
    [25, 172],
    [107, 236],
    [212, 123],
    [445, 443],
    [448, 447],
    [490, 489],
    [700, 133],
    [908, 906],
  ]) {
    assert.equal(withDitto(id).primaryOffspring.id, child);
  }
  assert.deepEqual(
    withDitto(314).offspring.map(({ pokemon }) => pokemon.id),
    [314, 313],
  );
  assert.equal(withDitto(143, 'gen3-frlg').primaryOffspring.id, 143);
  assert.equal(withDitto(143, 'gen9').primaryOffspring.id, 446);
  assert.equal(withDitto(667).parentA.genderInfo.female, 87.5);
  assert.equal(withDitto(445).parentA.hiddenAbilityPt, 'Pele Áspera');
  assert.ok(!withDitto(445).parentA.abilities.includes('Rough Skin'));
  for (const id of [172, 447, 1025]) {
    assert.equal(withDitto(id).compatible, false);
    assert.deepEqual(findCompatiblePartners(id), []);
  }
  assert.ok(findCompatiblePartners(6).some((p) => p.id === 445));
});
