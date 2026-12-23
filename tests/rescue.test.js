import test from 'node:test';
import assert from 'node:assert/strict';
import {
  RESCUE_DATA,
  RESCUE_JACKPOTS,
  RESCUE_MECANICA,
  RESCUE_VITIMAS,
  RESCUE_ZONAS,
  chanceLabel,
  filterZonas,
  levelLabel,
  speciesId,
} from '../src/rescue.js';

// Resgates selvagens: dataset minerado do PUE 1.0.11 (data/rescue.json,
// data/encounters/*.json, scripts/wild_rescue.gd, rescue_event.gd, game.gd,
// mon.gd, stat_calc.gd e wild_friend.gd).

test('dataset de resgates: versão e contagens da fonte 1.0.11', () => {
  assert.equal(RESCUE_DATA.versao, '1.0.11');
  assert.equal(RESCUE_ZONAS.length, 22);
  assert.equal(RESCUE_VITIMAS.length, 202);
  assert.equal(new Set(RESCUE_ZONAS.map((zona) => zona.id)).size, 22, 'zona duplicada');
  for (const zona of RESCUE_ZONAS) {
    assert.ok(zona.vitimas.length > 0, `${zona.id} sem vítimas`);
    assert.ok(zona.atacantes.length >= 2, `${zona.id} sem atacantes`);
    assert.equal(zona.chefe, zona.atacantes[0], `${zona.id}: chefe é o primeiro atacante`);
    assert.equal(
      zona.totalPeso,
      zona.vitimas.reduce((soma, vitima) => soma + vitima.peso, 0),
      `${zona.id}: totalPeso diverge da soma`,
    );
    assert.ok(zona.min <= zona.max, `${zona.id}: faixa de nível invertida`);
  }
});

test('mecânica confere com os scripts do jogo', () => {
  // wild_rescue.gd: STANDOFF_S 180, CRY_EVERY 20, ATTACKERS [2,3],
  // VICTIM_FRIEND 40. game.gd: 50% resgate no evento de rota, EVENT_GAP 300,
  // spawn a 20–30 m. wild_friend.gd: CATCH_OPEN 50, BUBBLE 70, MAX_FRIENDS 3.
  // stat_calc.gd: good_ivs sorteia cada IV entre 16 e IV_MAX (31).
  assert.equal(RESCUE_MECANICA.confrontoSegundos, 180);
  assert.equal(RESCUE_MECANICA.choroSegundos, 20);
  assert.deepEqual(RESCUE_MECANICA.atacantes, [2, 3]);
  assert.equal(RESCUE_MECANICA.chanceResgateNoEvento, 0.5);
  assert.equal(RESCUE_MECANICA.resfriamentoSegundos, 300);
  assert.deepEqual(RESCUE_MECANICA.distancia, [20, 30]);
  assert.equal(RESCUE_MECANICA.amizadeInicial, 40);
  assert.equal(RESCUE_MECANICA.amizadeCaptura, 50);
  assert.equal(RESCUE_MECANICA.amizadeVinculo, 70);
  assert.equal(RESCUE_MECANICA.maxAmigos, 3);
  assert.equal(RESCUE_MECANICA.ivMin, 16);
  assert.equal(RESCUE_MECANICA.ivMax, 31);
});

test('jackpots são exatamente os de peso 1 da fonte', () => {
  assert.deepEqual(
    RESCUE_JACKPOTS.map((j) => `${j.zona.id}:${j.especie}`).sort(),
    [
      'route_11:Mr. Mime',
      'route_14:Chansey',
      'route_15:Furret',
      'route_17:Muk',
      'route_17:Weezing',
      'route_18:Pidgeot',
      'viridian_forest:Bulbasaur',
    ].sort(),
  );
  assert.ok(RESCUE_VITIMAS.every((v) => v.peso >= 1));
  assert.ok(RESCUE_VITIMAS.filter((v) => v.peso > 1).length === 195);
});

test('chanceLabel calcula a chance dentro da tabela da zona', () => {
  const viridian = RESCUE_ZONAS.find((zona) => zona.id === 'viridian_forest');
  const bulbasaur = viridian.vitimas.find((v) => v.especie === 'Bulbasaur');
  assert.equal(chanceLabel(bulbasaur, viridian), `${((1 / viridian.totalPeso) * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`);
  const soma = viridian.vitimas.reduce(
    (acc, v) => acc + Number(chanceLabel(v, viridian).replace('%', '').replace(',', '.')),
    0,
  );
  assert.ok(Math.abs(soma - 100) < 1, `chances da zona somam ${soma}`);
});

test('busca filtra por zona, vítima e atacante, sem acento', () => {
  assert.equal(filterZonas('').length, 22);
  assert.deepEqual(filterZonas('bulbasaur').map((z) => z.id), ['viridian_forest']);
  assert.deepEqual(filterZonas('Mr. Mime').map((z) => z.id), ['route_11']);
  assert.deepEqual(filterZonas('floresta').map((z) => z.id), ['viridian_forest']);
  // Onix é atacante do Rock Tunnel (as duas zonas).
  assert.deepEqual(filterZonas('onix').map((z) => z.id).sort(), [
    'rock_tunnel_1f',
    'rock_tunnel_b1f',
  ]);
  assert.equal(filterZonas('espécie-que-não-existe').length, 0);
});

test('speciesId resolve nomes do jogo, inclusive Nidoran M/F', () => {
  assert.equal(speciesId('Bulbasaur'), 1);
  assert.equal(speciesId('Mr. Mime'), 122);
  assert.equal(speciesId('Nidoran M'), 32);
  assert.equal(speciesId('Nidoran F'), 29);
  for (const vitima of RESCUE_VITIMAS) {
    assert.ok(speciesId(vitima.especie) != null, `sem id na Pokédex: ${vitima.especie}`);
  }
  for (const zona of RESCUE_ZONAS) {
    for (const atacante of zona.atacantes) {
      assert.ok(speciesId(atacante) != null, `sem id na Pokédex: ${atacante}`);
    }
  }
});

test('levelLabel formata faixa e nível único', () => {
  assert.equal(levelLabel({ min: 5, max: 8 }), 'Nv. 5–8');
  assert.equal(levelLabel({ min: 7, max: 7 }), 'Nv. 7');
});
