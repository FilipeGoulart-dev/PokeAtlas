import test from 'node:test';
import assert from 'node:assert/strict';
import {
  decodeTeamShare,
  discordTeamText,
  encodeTeamShare,
  readTeamShare,
  teamShareHref,
} from '../src/teamShare.js';

test('ida e volta: codifica e decodifica a equipe na mesma ordem', () => {
  const team = [6, 94, 149, 25, 3, 9];
  assert.equal(encodeTeamShare(team), 'v1-6-94-149-25-3-9');
  assert.deepEqual(decodeTeamShare(encodeTeamShare(team)), { ok: true, team });
  assert.equal(teamShareHref(team), '#team?equipe=v1-6-94-149-25-3-9');
  assert.deepEqual(readTeamShare('team?equipe=v1-6-94-149-25-3-9'), {
    code: 'v1-6-94-149-25-3-9',
    ok: true,
    team,
  });
});

test('equipe de um só Pokémon e equipe vazia', () => {
  assert.equal(encodeTeamShare([25]), 'v1-25');
  assert.deepEqual(decodeTeamShare('v1-25'), { ok: true, team: [25] });
  assert.equal(encodeTeamShare([]), null);
  assert.equal(teamShareHref([]), null);
  assert.equal(encodeTeamShare(null), null);
});

test('codificar ignora ids inválidos, repetidos e acima do limite', () => {
  assert.equal(encodeTeamShare([6, 6, 99999, 'x', 94]), 'v1-6-94');
  assert.equal(encodeTeamShare([1, 2, 3, 4, 5, 6, 7]), 'v1-1-2-3-4-5-6');
});

test('links inválidos são recusados sem carregar equipe parcial', () => {
  assert.deepEqual(decodeTeamShare('v2-6-94'), { ok: false, reason: 'version' });
  assert.deepEqual(decodeTeamShare('6-94'), { ok: false, reason: 'version' });
  assert.deepEqual(decodeTeamShare('v1'), { ok: false, reason: 'empty' });
  assert.deepEqual(decodeTeamShare('v1-1-2-3-4-5-6-7'), { ok: false, reason: 'too-many' });
  assert.deepEqual(decodeTeamShare('v1-6-6'), { ok: false, reason: 'duplicate' });
  assert.deepEqual(decodeTeamShare('v1-6-99999'), { ok: false, reason: 'invalid' });
  assert.deepEqual(decodeTeamShare('v1-abc'), { ok: false, reason: 'invalid' });
  assert.deepEqual(decodeTeamShare('v1-6-'), { ok: false, reason: 'invalid' });
  assert.deepEqual(decodeTeamShare(''), { ok: false, reason: 'invalid' });
  assert.deepEqual(decodeTeamShare(null), { ok: false, reason: 'invalid' });
  assert.deepEqual(decodeTeamShare(`v1-${'1-'.repeat(40)}1`), { ok: false, reason: 'invalid' });
});

test('rota sem o parâmetro não é link compartilhado', () => {
  assert.equal(readTeamShare('team'), null);
  assert.equal(readTeamShare('team?outra=coisa'), null);
  assert.equal(readTeamShare('pokedex'), null);
  assert.deepEqual(readTeamShare('team?equipe='), { code: '', ok: false, reason: 'invalid' });
});

test('texto para Discord traz o resumo e o link', () => {
  const text = discordTeamText(
    [
      { name: 'Charizard', typesLabel: 'Fogo/Voador', roleLabel: 'Atacante especial veloz' },
      { name: 'Gengar', typesLabel: 'Fantasma/Veneno', roleLabel: 'Atacante especial veloz' },
    ],
    'https://exemplo.test/#team?equipe=v1-6-94',
  );
  assert.match(text, /Minha equipe no PokéAtlas/);
  assert.match(text, /1\. \*\*Charizard\*\* \(Fogo\/Voador\) — Atacante especial veloz/);
  assert.match(text, /2\. \*\*Gengar\*\*/);
  assert.match(text, /https:\/\/exemplo\.test\/#team\?equipe=v1-6-94/);
});
