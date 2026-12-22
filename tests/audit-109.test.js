import test from 'node:test';
import assert from 'node:assert/strict';
import { teamBuilderTrainers } from '../src/teamBuilderTrainers.js';
import { estimatePueDamage, pueBattle } from '../src/pueBattle.js';
import catalogue from '../src/data/pba-game-catalogues.json' with { type: 'json' };
import exploration from '../src/data/pue-exploration.json' with { type: 'json' };
import hidden from '../src/data/pue-hidden-abilities.json' with { type: 'json' };
import swimmers from '../src/data/pue-swimmers.json' with { type: 'json' };
import rosters from '../src/data/pue-battle-rosters.json' with { type: 'json' };
import { computeAchievements } from '../src/achievements.js';
import { teamMemberView } from '../src/savePersonal.js';

test('montador usa equipes atuais: Lia/Janine/Nádia/Blue na História, Elite atual no padrão', () => {
  const story = teamBuilderTrainers('historia');
  const names = story.map((t) => t.name);
  assert.ok(names.includes('Lia') && names.includes('Janine') && names.includes('Nádia'));
  assert.ok(names.includes('Blue'));
  assert.ok(!names.includes('Lt. Surge') && !names.includes('Koga') && !names.includes('Blaine'));
  const brock = story.find((t) => t.id === 'brock');
  assert.deepEqual(brock.team, [
    [74, 17],
    [111, 18],
    [95, 19],
  ]);
  const standard = teamBuilderTrainers('padrao');
  const lorelei = standard.find((t) => t.name === 'Lorelei');
  assert.equal(Math.max(...lorelei.team.map(([, level]) => level)), 69);
  const blue = standard.find((t) => t.name === 'Blue');
  assert.equal(blue.team.length, 6);
});

test('dano da 1.0.4: fator 0,65, eficácia suavizada e firmeza de 65% do HP', () => {
  const move = catalogue.moves.find((m) => m.id === 'flamethrower');
  const result = estimatePueDamage({
    attacker: { species: pueBattle.species[6], level: 50 },
    defender: { species: pueBattle.species[1], level: 50 },
    move,
  });
  assert.equal(result.duration.factor, 0.65);
  assert.ok(result.max <= Math.ceil(result.maxHp * 0.65));
  // Sem a regra, STAB + super efetivo passaria disso com folga; com ela, fica abaixo do HP.
  assert.ok(result.max < result.maxHp);
  const fixed = estimatePueDamage({
    attacker: { species: pueBattle.species[6], level: 50 },
    defender: { species: pueBattle.species[9], level: 50 },
    move: catalogue.moves.find((m) => m.id === 'dragon_rage'),
  });
  assert.equal(fixed.max, Math.round(40 * 0.65));
});

test('mergulho tem 14 espécies e montarias legadas têm velocidade', () => {
  assert.equal(exploration.diving.length, 14);
  assert.equal(new Set(exploration.mounts.map(({ name }) => name)).size, exploration.mounts.length);
  for (const name of [
    'Starmie',
    'Sharpedo',
    'Mantine',
    'Dewgong',
    'Feraligatr',
    'Swampert',
    'Tentacruel',
  ])
    assert.ok(exploration.diving.includes(name), name);
  assert.ok(
    !exploration.mounts.some((m) => ['Mewtwo', 'Entei'].includes(m.name) && m.speed == null),
  );
  for (const name of ['Mewtwo', 'Entei'])
    assert.equal(exploration.mounts.find((mount) => mount.name === name)?.speed, 9, name);
  for (const name of ['Ursaluna', 'Wyrdeer'])
    assert.ok(
      exploration.mounts.some((mount) => mount.name === name),
      name,
    );
});

test('habilidades ocultas mapeadas e ability_slot 2 resolvido no save', () => {
  assert.equal(hidden._meta.com_hidden_ability, 812);
  assert.equal(hidden.species[1], 'chlorophyll');
  const view = teamMemberView({
    species: 'Bulbasaur',
    level: 20,
    ability_slot: 2,
    moves: [],
    ivs: {},
    evs: {},
    hp: 50,
  });
  assert.equal(view.ability.id, 'chlorophyll');
  assert.equal(view.ability.hidden, true);
});

test('nadadores sincronizados com a 1.0.11 e treinadores regionais catalogados', () => {
  assert.equal(swimmers._meta.versao_jogo, '1.0.11');
  assert.equal(swimmers.registros.length, 254);
  assert.equal(new Set(swimmers.registros.map((r) => r.especie)).size, 52);
  const regionals = rosters.enemies.filter((e) => e.faction === 'regional_trainer');
  assert.ok(regionals.length >= 34);
  assert.ok(regionals.every((e) => e.area && (e.party?.length > 0 || e.scaling?.length > 0)));
  // Área "ba": spawns ba_* ficam na zona OLD WOODS do world.json.
  const bosque = regionals.filter((e) => e.id.startsWith('pue_ba_'));
  assert.deepEqual(bosque.map((e) => e.name).sort(), ['Ivo', 'Lis', 'Tobias']);
  assert.ok(bosque.every((e) => e.area === 'Bosque Antigo (Old Woods)'));
});

test('conquistas não pedem Mew/Mewtwo e aves são pelo ovo', () => {
  const list = computeAchievements({ caught: [144, 145, 146, 369] });
  const birds = list.find((a) => a.id === 'birds');
  const legends = list.find((a) => a.id === 'legends');
  assert.ok(birds.unlocked && /ovo/.test(birds.description));
  assert.ok(legends.unlocked && /Relicanth/.test(legends.description));
});
