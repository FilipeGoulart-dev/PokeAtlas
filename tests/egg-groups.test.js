import test from 'node:test';
import assert from 'node:assert/strict';
import breeding from '../src/data/pue-breeding.json' with { type: 'json' };
import { pokemonById } from '../src/pokedex.js';
import {
  EGG_GROUP_CATALOGUE,
  EGG_GROUP_INFO,
  EGG_GROUPS_DATA,
  EGG_GROUPS_VERSION,
  compatibleGroupIds,
  eggGroupLabel,
  groupCounts,
  searchEggSpecies,
  speciesEggInfo,
  speciesInGroup,
} from '../src/eggGroups.js';

// Grupos de ovo: dataset gerado de data/pue_creche.json do PUE 1.0.11
// (o arquivo que a Creche do jogo consulta), cruzado com as 964 espécies
// de data/species.json. Os grupos são idênticos aos oficiais (PokeAPI).

test('dataset de grupos de ovo: versão 1.0.11, 964 espécies, 15 grupos', () => {
  assert.equal(EGG_GROUPS_VERSION, '1.0.11');
  assert.equal(EGG_GROUPS_DATA._meta.total_especies, 964);
  assert.equal(EGG_GROUP_CATALOGUE.length, 964);
  assert.equal(EGG_GROUP_INFO.length, 15);
  const slugs = new Set(EGG_GROUP_INFO.map((group) => group.id));
  assert.equal(slugs.size, 15);
  for (const entry of EGG_GROUP_CATALOGUE) {
    assert.ok(pokemonById[entry.id], `#${entry.id} sem ficha na Pokédex`);
    assert.equal(entry.name, pokemonById[entry.id].name);
    assert.ok(entry.groups.length >= 1 && entry.groups.length <= 2, `${entry.name}: nº de grupos`);
    for (const group of entry.groups) assert.ok(slugs.has(group), `${entry.name}: grupo ${group}`);
  }
});

test('dataset confere com pue-breeding.json (mesma extração do pue_creche.json)', () => {
  const breedingSpecies = breeding.species;
  assert.equal(Object.keys(breedingSpecies).length, 964);
  for (const entry of EGG_GROUP_CATALOGUE) {
    assert.deepEqual(
      entry.groups,
      breedingSpecies[entry.id].grupos,
      `#${entry.id}: grupos divergem do pue-breeding`,
    );
    assert.equal(
      entry.legendary,
      Boolean(breedingSpecies[entry.id].lendario),
      `#${entry.id}: lendário`,
    );
    assert.equal(entry.baby, Boolean(breedingSpecies[entry.id].bebe), `#${entry.id}: bebê`);
  }
  assert.equal(EGG_GROUP_CATALOGUE.filter((entry) => entry.legendary).length, 87);
  assert.equal(EGG_GROUP_CATALOGUE.filter((entry) => entry.baby).length, 19);
});

test('contagens por grupo e total que pode gerar ovo', () => {
  const counts = groupCounts();
  assert.equal(counts.get('ground'), 263);
  assert.equal(counts.get('water1'), 111);
  assert.equal(counts.get('no-eggs'), 135);
  assert.equal(counts.get('ditto'), 1);
  // Regra da_ovo() de arena_advanced/creche.gd: 827 geram ovo, 137 não.
  assert.equal(EGG_GROUP_CATALOGUE.filter((entry) => entry.canBreed).length, 827);
  assert.equal(EGG_GROUP_CATALOGUE.filter((entry) => !entry.canBreed).length, 137);
});

test('rótulos PT/EN dos grupos seguem os nomes oficiais', () => {
  assert.equal(eggGroupLabel('ground'), 'Campo');
  assert.equal(eggGroupLabel('humanshape'), 'Humanoide');
  assert.equal(eggGroupLabel('indeterminate'), 'Amorfo');
  assert.equal(eggGroupLabel('no-eggs'), 'Não põe ovos');
  const en = Object.fromEntries(EGG_GROUP_INFO.map((group) => [group.id, group.en]));
  assert.equal(en.ground, 'Field');
  assert.equal(en.humanshape, 'Human-Like');
  assert.equal(en.indeterminate, 'Amorphous');
  assert.equal(en['no-eggs'], 'No Eggs');
});

test('Pikachu: Campo e Fada, pode gerar ovo e cruza com os próprios grupos', () => {
  const pikachu = speciesEggInfo(25);
  assert.deepEqual(pikachu.groups, ['ground', 'fairy']);
  assert.equal(pikachu.canBreed, true);
  assert.deepEqual(pikachu.blockReasons, []);
  assert.deepEqual(compatibleGroupIds(pikachu), ['ground', 'fairy']);
});

test('Ditto: grupo próprio, curinga de todos os grupos de quem gera ovo', () => {
  const ditto = speciesEggInfo(132);
  assert.equal(ditto.isDitto, true);
  assert.equal(ditto.canBreed, true);
  const compatible = compatibleGroupIds(ditto);
  assert.equal(compatible.length, 13);
  assert.ok(!compatible.includes('ditto'));
  assert.ok(!compatible.includes('no-eggs'));
  assert.deepEqual(
    speciesInGroup('ditto').map((entry) => entry.id),
    [132],
  );
});

test('bloqueios: lendário, bebê e grupo Não põe ovos não geram ovo', () => {
  const mewtwo = speciesEggInfo(150);
  assert.equal(mewtwo.canBreed, false);
  assert.ok(mewtwo.blockReasons.some((reason) => reason.includes('lendário')));
  assert.deepEqual(compatibleGroupIds(mewtwo), []);

  const pichu = speciesEggInfo(172);
  assert.equal(pichu.canBreed, false);
  assert.ok(pichu.blockReasons.some((reason) => reason.includes('bebê')));

  // Nidorina não é lendária nem bebê: o único bloqueio é o grupo no-eggs.
  const nidorina = speciesEggInfo(30);
  assert.equal(nidorina.legendary, false);
  assert.equal(nidorina.baby, false);
  assert.equal(nidorina.canBreed, false);
  assert.deepEqual(nidorina.blockReasons, ['grupo “Não põe ovos”']);
});

test('busca por nome ou número, insensível a caixa', () => {
  assert.deepEqual(
    searchEggSpecies('pikachu').map((entry) => entry.id),
    [25],
  );
  assert.deepEqual(
    searchEggSpecies('PIKACHU').map((entry) => entry.id),
    [25],
  );
  assert.deepEqual(
    searchEggSpecies('25').map((entry) => entry.id),
    [25],
  );
  assert.deepEqual(searchEggSpecies(''), []);
  assert.deepEqual(searchEggSpecies('espécie-que-não-existe'), []);
  assert.equal(speciesEggInfo(9999), null);
});
