import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { parseBackup } from '../src/backup.js';
import { extractSaveSummary, sanitizeSaveSummary, validateGameSave } from '../src/saveImport.js';
import {
  boxViews,
  saveTeamSlots,
  simulatorPlayerTeam,
  teamBuilderMembers,
  teamMemberView,
} from '../src/savePersonal.js';
import { sanitizeBattleSnapshot } from '../src/savedBattleScenarios.js';
import {
  TALENT_LEVEL_KEY,
  TALENT_LEVEL_SOURCE_KEY,
  TALENT_RANKS_KEY,
  TALENT_SOURCE_KEY,
  TEAM_KEY,
  TEAM_MANUAL_KEY,
  TEAM_SOURCE_KEY,
  bestSaveRod,
  initialTalentLevelSource,
  initialTalentSource,
  initialTeamSource,
  sameTalentRanks,
  sanitizeKnownTalentRanks,
  sanitizeStoredTeam,
  sanitizeTeamBackup,
  saveBoxIds,
  saveTeamIds,
  saveTeamUnknown,
} from '../src/saveTools.js';

const raw = JSON.parse(readFileSync(new URL('./fixtures/save.json', import.meta.url), 'utf8'));
const summary = (save = raw) => extractSaveSummary(validateGameSave(JSON.stringify(save)));
const storage = (values = {}) => ({
  getItem: (key) => (key in values ? JSON.stringify(values[key]) : null),
});

function mon(species, extra = {}) {
  return { species, level: 10, ivs: {}, evs: {}, moves: [], ...extra };
}

test('estado legado distingue escolhas manuais e defaults automáticos', () => {
  assert.equal(initialTeamSource(storage()), 'auto');
  assert.equal(initialTeamSource(storage({ [TEAM_KEY]: [6, 9] })), 'manual');
  assert.equal(initialTeamSource(storage({ [TEAM_KEY]: [6], [TEAM_SOURCE_KEY]: 'save' })), 'save');
  assert.equal(initialTalentSource(storage()), 'auto');
  assert.equal(initialTalentSource(storage({ [TALENT_RANKS_KEY]: { folego: 1 } })), 'manual');
  assert.equal(
    initialTalentSource(
      storage({ [TALENT_RANKS_KEY]: { folego: 1 }, [TALENT_SOURCE_KEY]: 'save' }),
    ),
    'save',
  );
  assert.equal(initialTalentLevelSource(storage({ [TALENT_LEVEL_KEY]: '12' })), 'auto');
  assert.equal(initialTalentLevelSource(storage({ [TALENT_LEVEL_KEY]: '20' })), 'manual');
  assert.equal(
    initialTalentLevelSource(
      storage({ [TALENT_LEVEL_KEY]: '12', [TALENT_LEVEL_SOURCE_KEY]: 'manual' }),
    ),
    'manual',
  );
  assert.equal(
    initialTalentLevelSource(
      storage({ [TALENT_LEVEL_KEY]: '20', [TALENT_LEVEL_SOURCE_KEY]: 'auto' }),
    ),
    'auto',
  );
  assert.deepEqual(sanitizeStoredTeam([25, 25, 6, 10034]), [25, 25, 6]);
  assert.deepEqual(sanitizeTeamBackup([]), []);
  assert.equal(sanitizeTeamBackup(null), null);
});

test('equipe mantém ordem, espécies repetidas e índices reais sem misturar indivíduos', () => {
  const data = {
    equipe: [
      mon('Pikachu', { nickname: 'A' }),
      mon('Fora da wiki'),
      mon('Pikachu', { nickname: 'B' }),
      mon('Nidoran F'),
    ],
    caixa: [mon('Pikachu', { nickname: 'C' })],
  };
  assert.deepEqual(saveTeamIds(data), [25, 25, 29]);
  assert.deepEqual(saveTeamUnknown(data), ['Fora da wiki']);
  const slots = saveTeamSlots(data);
  assert.deepEqual(
    slots.map(({ id, index }) => [id, index]),
    [
      [25, 0],
      [null, 1],
      [25, 2],
      [29, 3],
    ],
  );
  const members = teamBuilderMembers([25, 25, 29, 25], data, 'save');
  assert.deepEqual(
    members.map(({ nickname, index, origin }) => [nickname, index, origin]),
    [
      ['A', 0, 'equipe'],
      ['B', 2, 'equipe'],
      [null, 3, 'equipe'],
      ['C', 0, 'caixa'],
    ],
  );
  assert.deepEqual(
    simulatorPlayerTeam(data).members.map(({ index }) => index),
    [0, 2, 3],
  );
  assert.deepEqual(
    teamBuilderMembers([29, 25, 25], data, 'manual').map(({ nickname }) => nickname),
    [null, 'A', 'B'],
  );
});

test('buracos da equipe do arquivo mantêm o slot no resumo e no simulador', () => {
  const save = structuredClone(raw);
  save.state.party = [
    null,
    mon('Pikachu', { nickname: 'A' }),
    null,
    mon('Pikachu', { nickname: 'B' }),
  ];
  const data = summary(save);
  assert.deepEqual(
    data.equipe.map(({ team_index }) => team_index),
    [1, 3],
  );
  const restored = sanitizeSaveSummary(JSON.parse(JSON.stringify(data)));
  assert.deepEqual(
    saveTeamSlots(restored).map(({ index }) => index),
    [1, 3],
  );
  assert.deepEqual(
    teamBuilderMembers([25, 25], restored, 'save').map(({ nickname, index }) => [nickname, index]),
    [
      ['A', 1],
      ['B', 3],
    ],
  );
  assert.deepEqual(
    simulatorPlayerTeam(restored).members.map(({ index }) => index),
    [1, 3],
  );
});

test('dados opcionais não viram zero e kit ativo, condição e PP chegam ao simulador', () => {
  const save = structuredClone(raw);
  save.state.party = [
    mon('Pikachu', {
      level: 0,
      hp: 0,
      xp: 0,
      pp: 42.5,
      pp_ups: 2,
      status: 'burn',
      held: '',
      moves: ['thunder_shock'],
      moves2: ['quick_attack'],
      active_loadout: 1,
      ivs: { hp: 5 },
      evs: { atk: 0 },
    }),
  ];
  const data = summary(save);
  const view = teamMemberView(data.equipe[0]);
  assert.equal(view.level, null);
  assert.equal(view.stats, null);
  assert.equal(view.friend, null);
  assert.equal(view.xp, 0);
  assert.equal(view.pp, 42.5);
  assert.equal(view.ppUps, 2);
  assert.equal(view.statusLabel, 'Queimadura');
  assert.equal(view.heldKnown, true);
  assert.equal(view.held, null);
  assert.equal(view.ivComplete, false);
  assert.equal(view.evComplete, false);
  assert.deepEqual(
    view.activeMoves.map(({ id }) => id),
    ['quick_attack'],
  );
  assert.equal(view.side.level, 50);
  assert.equal(view.side.hpPercent, 1);
  assert.equal(view.side.status, 'burn');
  assert.equal(view.side.currentPp, 42.5);
  assert.match(view.warnings.join(' '), /EVs ausentes/);
  assert.match(view.warnings.join(' '), /HP atual 0/);
  const withLevel = teamMemberView(
    mon('Pikachu', { moves: ['thunder_shock'], moves2: ['quick_attack'], active_loadout: 1 }),
  );
  assert.equal(withLevel.pick, 'quick_attack');
  assert.deepEqual(
    teamMemberView(mon('Pikachu', { moves: ['thunder_shock'], moves2: [], active_loadout: 1 }))
      .activeMoves,
    [],
  );
});

test('caixa integral, IDs únicos e melhor vara vêm do resumo sem inventar valores', () => {
  const save = structuredClone(raw);
  save.state.box = Array.from({ length: 45 }, (_, index) =>
    mon(index === 44 ? 'Feebas' : 'Pikachu', { nickname: `M${index}` }),
  );
  save.state.bag = { pue_vara_velha: 1, pue_vara_boa: 1, pue_vara_super: 0 };
  const data = summary(save);
  assert.equal(data.caixa.length, 45);
  assert.equal(boxViews(data).length, 45);
  assert.equal(boxViews(data, null, 12).length, 12);
  assert.deepEqual(saveBoxIds(data), [25, 349]);
  assert.equal(boxViews(data, new Set([349]))[0].nickname, 'M44');
  assert.equal(bestSaveRod(data), 'Good Rod');
  assert.equal(bestSaveRod({ mochila: { pue_vara_velha: 1, pue_vara_super: 2 } }), 'Super Rod');
  assert.equal(bestSaveRod({ mochila: { pue_vara_velha: 1 } }), 'Old Rod');
  assert.equal(bestSaveRod({ mochila: { pue_vara_super: 0 } }), null);
  assert.equal(bestSaveRod(null), null);
});

test('ranks conhecidos e backups manuais preservam dependências e repetições do save', () => {
  const known = sanitizeKnownTalentRanks({
    folego: 2,
    'linhagem-perfeita': 1,
    unknown: 3,
    observar: 0,
  });
  assert.deepEqual(known, { folego: 2, 'linhagem-perfeita': 1 });
  assert.equal(sameTalentRanks({ folego: 2, observar: 1 }, { observar: 1, folego: 2 }), true);
  assert.equal(sameTalentRanks({ folego: 2 }, { folego: 1 }), false);
  const backup = parseBackup({
    app: 'PokeAtlas',
    format: 1,
    data: {
      [TEAM_KEY]: [25, 25, 6],
      [TEAM_SOURCE_KEY]: 'save',
      [TEAM_MANUAL_KEY]: [6, 6, 9],
      'pokeatlas-pue-talents-manual': { folego: 1 },
    },
  });
  assert.deepEqual(backup.data[TEAM_KEY], [25, 25, 6]);
  assert.deepEqual(backup.data[TEAM_MANUAL_KEY], [6, 6, 9]);
  assert.deepEqual(backup.data['pokeatlas-pue-talents-manual'], { folego: 1 });
  const manualOnly = parseBackup({
    app: 'PokeAtlas',
    format: 1,
    data: { [TEAM_MANUAL_KEY]: [6, 6] },
  });
  assert.deepEqual(manualOnly.data[TEAM_MANUAL_KEY], [6, 6]);
});

test('cenário salvo mantém habilidade oculta preenchida pelo save', () => {
  const snapshot = sanitizeBattleSnapshot({
    sides: [{ id: 25, ability: 'lightning_rod' }, { id: 6 }],
    sun: false,
  });
  assert.equal(snapshot.sides[0].ability, 'lightning_rod');
  const wrong = sanitizeBattleSnapshot({
    sides: [{ id: 25, ability: 'chlorophyll' }, { id: 6 }],
    sun: false,
  });
  assert.equal(wrong.sides[0].ability, undefined);
});
