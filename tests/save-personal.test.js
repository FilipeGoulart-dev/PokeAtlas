import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { extractSaveSummary, validateGameSave } from '../src/saveImport.js';
import { breedingCatalogue } from '../src/breeding.js';
import { talentTrees } from '../src/pueJourneyTools.js';
import {
  TALENT_SAVE_ID_TO_DATASET,
  currentTalentRanks,
  daycareCompatibility,
  daycareView,
  discordCardText,
  shinyPersonal,
  simulatorPlayerTeam,
  teamMemberView,
  teamViews,
  trainerCardData,
} from '../src/savePersonal.js';

const rawSave = readFileSync(new URL('./fixtures/save.json', import.meta.url), 'utf8');
const resumo = () => extractSaveSummary(validateGameSave(rawSave));

test('minha equipe: stats calculados, ability pelo slot e lado do simulador', () => {
  const members = teamViews(resumo());
  assert.deepEqual(
    members.map((member) => `${member.species} ${member.level}`),
    ['Grovyle 17', 'Pidgeotto 16', 'Primeape 15', 'Gastly 8'],
  );
  const grovyle = members[0];
  assert.equal(grovyle.ability.id, 'overgrow');
  assert.equal(grovyle.stats.hp, 46);
  assert.equal(grovyle.hpPercent, 100);
  assert.equal(grovyle.side.nature, 'modest');
  assert.deepEqual(grovyle.side.ivs, { hp: 12, atk: 14, def: 5, spa: 20, spd: 2, spe: 3 });
  assert.equal(grovyle.pick, 'pound');
  // Leer é status: fora da lista de dano, com aviso honesto.
  assert.match(grovyle.warnings.join(' '), /Leer/);
  // Vontade não revelada no save de teste não aparece (spoiler).
  assert.equal(grovyle.vontade, null);

  const team = simulatorPlayerTeam(resumo());
  assert.equal(team.members.length, 4);
  assert.match(team.members[0].label, /Grovyle · Nv\. 17/);
});

test('vontade só aparece quando revelada; item fora do simulador vira aviso', () => {
  const revealed = teamMemberView({
    species: 'Grovyle',
    level: 17,
    nature: 'modest',
    moves: ['pound'],
    ivs: { hp: 1, atk: 2, def: 3, spa: 4, spd: 5, spe: 6 },
    evs: {},
    held: 'soothe_bell',
    ability_slot: 0,
    hp: 10,
    vontade: { v: 'ambicioso', a: 'mau_perdedor', vista: true },
  });
  assert.deepEqual(revealed.vontade, { vontade: 'Ambicioso', aversao: 'Mau perdedor' });
  assert.equal(revealed.side.item, 'other');
  assert.match(revealed.warnings.join(' '), /Sino Reconfortante/);
  assert.ok(revealed.hpPercent < 100);

  const hidden = teamMemberView({
    species: 'Grovyle',
    level: 17,
    moves: [],
    ivs: {},
    evs: {},
    ability_slot: 9,
    vontade: { v: 'ambicioso', a: 'enjoado', vista: false },
  });
  assert.equal(hidden.vontade, null);
  assert.equal(hidden.ability, null);
  assert.match(hidden.warnings.join(' '), /ability_slot 9/);
  assert.match(hidden.warnings.join(' '), /IVs ausentes/);
});

test('caça shiny personalizada: possuídos saem dos alvos e exclusivas têm melhor ponto', () => {
  const base = resumo();
  const data = shinyPersonal(base);
  assert.equal(data.owned.length, 0);
  assert.equal(data.targets.length, 1025);
  assert.equal(data.denominator, 4096);
  assert.equal(data.exclusivasPescaRestantes.length, 16);
  const feebas = data.exclusivasPescaRestantes.find((target) => target.name === 'Feebas');
  assert.ok(feebas.pesca.chanceNaFaixaPct > 0);
  assert.equal(feebas.pesca.shinyNaFaixaPct, feebas.pesca.chanceNaFaixaPct / 4096);
  assert.equal(data.versoes.pesca, '1.4.0c');
  assert.equal(data.versoes.nadadores, '1.4.0c');

  const withShiny = {
    ...base,
    caixa: [{ species: 'Feebas', level: 10, shiny: true, moves: [], ivs: {}, evs: {} }],
  };
  const next = shinyPersonal(withShiny);
  assert.equal(next.owned.length, 1);
  assert.equal(next.owned[0].origem, 'caixa');
  assert.equal(next.exclusivasPescaRestantes.length, 15);
  assert.ok(!next.targets.some((target) => target.name === 'Feebas'));
});

test('talentos: ids do save mapeiam para o dataset e somam a pontuação atual', () => {
  const datasetIds = new Set(
    Object.values(talentTrees)
      .flat()
      .map((talent) => talent.id),
  );
  assert.equal(Object.keys(TALENT_SAVE_ID_TO_DATASET).length, 29);
  for (const datasetId of Object.values(TALENT_SAVE_ID_TO_DATASET))
    assert.ok(datasetIds.has(datasetId), datasetId);

  const current = currentTalentRanks(resumo());
  assert.deepEqual(current.ranks, {
    'leitura-de-iv': 1,
    observar: 1,
    'olho-de-criador': 1,
  });
  assert.equal(current.spentTotal, 3);
  assert.equal(current.spentByTree.Criador, 3);
  assert.deepEqual(current.unknown, []);

  const unknown = currentTalentRanks({ talentos: { talento_novo: 2, cri_iv: 99 } });
  assert.deepEqual(unknown.unknown, ['talento_novo']);
  assert.equal(unknown.ranks['leitura-de-iv'], 3); // limitado ao máximo do dataset
});

test('creche: vazia no fixture, casal reconhecido e compatibilidade por grupo de ovo', () => {
  assert.equal(daycareView(resumo()).vazia, true);

  const catalogueById = new Map(breedingCatalogue.map((entry) => [entry.id, entry]));
  const couple = daycareView({
    creche: {
      pai: { species: 'Bulbasaur', level: 20, gender: 'male', moves: [], ivs: {}, evs: {} },
      mae: { species: 'Chikorita', level: 20, gender: 'female', moves: [], ivs: {}, evs: {} },
      dias: 1,
    },
    treinador: { breeder_exp: 42 },
  });
  assert.equal(couple.mons.length, 2);
  assert.deepEqual(couple.campos, [{ key: 'dias', value: 1 }]);
  const compatibility = daycareCompatibility(couple.mons, catalogueById);
  assert.equal(compatibility.compativel, true);
  assert.ok(compatibility.sharedGroups.includes('plant'));

  const sameGender = daycareCompatibility(
    couple.mons.map((mon) => ({ ...mon, gender: 'male' })),
    catalogueById,
  );
  assert.equal(sameGender.compativel, false);
  assert.equal(daycareCompatibility([couple.mons[0]], catalogueById), null);
});

test('cartão do treinador: dados e texto do Discord sem IVs/EVs', () => {
  const card = trainerCardData(resumo());
  assert.equal(card.insigniasTotal, 1);
  assert.equal(card.insignias.length, 8);
  assert.equal(card.insignias[0].conquistada, true);
  assert.equal(card.dexBase, 964);
  assert.deepEqual(
    card.equipe.map((mon) => mon.species),
    ['Grovyle', 'Pidgeotto', 'Primeape', 'Gastly'],
  );
  const text = discordCardText(resumo());
  assert.match(text, /Insígnias: 1\/8/);
  assert.match(text, /Grovyle Nv\.17/);
  assert.match(text, /Pedidos: 2\/38/);
  assert.doesNotMatch(text, /\bIVs?\b|\bEVs?\b|vontade/i);
});

test('avisos de golpes separam status (esperado) de learnset divergente', () => {
  const members = teamViews(resumo());
  const grovyle = members[0];
  // Leer é status: aviso diz que não é erro, sem falar em atualizar base.
  assert.match(grovyle.warnings.join(' '), /Golpes de status do save \(Leer\)/);
  assert.match(grovyle.warnings.join(' '), /não um erro/);
  assert.doesNotMatch(grovyle.warnings.join(' '), /learnset pode ter mudado/);
  // Pidgeotto Nv. 16 tem Air Slash, que na base PUE 1.0.14 só vem no Nv. 57:
  // aviso de dano fora da lista, apontando atualização da base da wiki.
  const pidgeotto = members[1];
  assert.match(pidgeotto.warnings.join(' '), /Air Slash/);
  assert.match(pidgeotto.warnings.join(' '), /base de batalha do PUE 1\.0\.14/);
  assert.match(pidgeotto.warnings.join(' '), /atualizar a base de batalha da wiki/);
});

test('Creche pessoal usa flags do PUE e o determinante real do casal',()=>{
  for(const id of [489,490]) {const d=daycareCompatibility([{id,gender:'genderless'},{id:132,gender:'genderless'}]);assert.equal(d.compativel,false);assert.deepEqual(d.offspringIds,[]);}
  assert.deepEqual(daycareCompatibility([{id:25,gender:'male'},{id:39,gender:'female'}]).offspringIds,[174]);
  assert.deepEqual(daycareCompatibility([{id:132,gender:'genderless'},{id:25,gender:'male'}]).offspringIds,[172]);
  assert.equal(daycareCompatibility([{id:25,gender:null},{id:39,gender:'female'}]),null);
});
