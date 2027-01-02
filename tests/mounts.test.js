import test from 'node:test';
import assert from 'node:assert/strict';
import exploration from '../src/data/pue-exploration.json' with { type: 'json' };
import { pokemonById } from '../src/pokedex.js';
import {
  MOUNTS,
  MOUNTS_DATA,
  MOUNTS_DATA_VERSION,
  TERRAINS,
  bestMounts,
  filterMounts,
  formatSpeed,
  unlockText,
} from '../src/mounts.js';

test('dataset de montarias: 81 espécies da 1.3.0, IDs válidos na Pokédex', () => {
  assert.equal(MOUNTS_DATA.versao, '1.3.0');
  assert.equal(MOUNTS_DATA_VERSION, '1.4.0c');
  assert.equal(exploration.diving.length, 14);
  assert.equal(MOUNTS.length, 81);
  const names = new Set(MOUNTS.map((mount) => mount.name));
  assert.equal(names.size, 81);
  const terrainIds = new Set(TERRAINS.map((terrain) => terrain.id));
  for (const mount of MOUNTS) {
    assert.ok(pokemonById[mount.id], `${mount.name} sem ficha na Pokédex`);
    assert.equal(pokemonById[mount.id].name, mount.name);
    assert.ok(terrainIds.has(mount.terreno), `${mount.name} com terreno inválido`);
    assert.ok(mount.speed > 0, `${mount.name} sem velocidade`);
  }
});

test('dataset confere com o conjunto validado na PR #105 (pue-exploration)', () => {
  const validated = new Map(
    exploration.mounts.map((mount) => [
      mount.name,
      {
        speed: mount.speed,
        terreno: {
          terrestre: 'terra',
          aquática: 'agua',
          aérea: 'ar',
          'terrestre e aquática': 'ambos',
        }[mount.type],
      },
    ]),
  );
  assert.equal(validated.size, 81);
  for (const mount of MOUNTS) {
    const expected = validated.get(mount.name);
    assert.ok(expected, `${mount.name} fora do conjunto validado`);
    assert.equal(mount.speed, expected.speed, `${mount.name}: velocidade diverge`);
    assert.equal(mount.terreno, expected.terreno, `${mount.name}: terreno diverge`);
  }
});

test('contagem por terreno: 33 terra, 15 água, 15 ambos, 18 voo', () => {
  const count = (terreno) => MOUNTS.filter((mount) => mount.terreno === terreno).length;
  assert.equal(count('terra'), 33);
  assert.equal(count('agua'), 15);
  assert.equal(count('ambos'), 15);
  assert.equal(count('ar'), 18);
});

test('desbloqueio é por terreno (regra de player.gd/mount_up), nunca por espécie', () => {
  for (const mount of MOUNTS) {
    const text = unlockText(mount);
    if (mount.terreno === 'terra') assert.match(text, /Sem insígnia/);
    if (mount.terreno === 'agua') assert.match(text, /Insígnia da Alma \(Fuchsia\)/);
    if (mount.terreno === 'ambos') assert.match(text, /Em terra é livre/);
    if (mount.terreno === 'ar') assert.match(text, /Insígnia do Vulcão \(Cinnabar\)/);
  }
});

test('comparador: melhor de cada situação sai só dos dados validados', () => {
  const best = bestMounts();
  assert.deepEqual(
    best.terra.map((mount) => mount.name),
    ['Entei'],
  );
  assert.equal(best.terra[0].speed, 9.0);
  assert.deepEqual(
    best.agua.map((mount) => mount.name),
    ['Sharpedo'],
  );
  assert.equal(best.agua[0].speed, 8.5);
  assert.deepEqual(
    best.ambos.map((mount) => mount.name).sort(),
    ['Golduck', 'Nidoking', 'Poliwrath'],
  );
  assert.equal(best.ambos[0].speed, 7.0);
  assert.deepEqual(
    best.ar.map((mount) => mount.name).sort(),
    ['Aerodactyl', 'Moltres', 'Zapdos'],
  );
  assert.equal(best.ar[0].speed, 10.0);
});

test('filtros por terreno, busca e ordenação', () => {
  assert.equal(filterMounts().length, 81);
  assert.equal(filterMounts({ terreno: 'agua' }).length, 15);
  assert.equal(filterMounts({ terreno: 'ar' }).length, 18);
  assert.deepEqual(
    filterMounts({ busca: 'arcanine' }).map((mount) => mount.name),
    ['Arcanine'],
  );
  assert.deepEqual(
    filterMounts({ busca: 'GOLDUCK' }).map((mount) => mount.name),
    ['Golduck'],
  );
  const rapidas = filterMounts({ ordem: 'rapidas' });
  assert.equal(rapidas[0].speed, 10.0);
  const lentas = filterMounts({ ordem: 'lentas' });
  assert.equal(lentas[0].name, 'Snorlax');
  assert.equal(lentas[0].speed, 4.0);
  const porNome = filterMounts({ ordem: 'nome' });
  assert.equal(porNome[0].name, 'Aerodactyl');
  assert.equal(porNome[porNome.length - 1].name, 'Zapdos');
});

test('formatSpeed usa vírgula decimal pt-BR', () => {
  assert.equal(formatSpeed(8.5), '8,5 m/s');
  assert.equal(formatSpeed(10), '10 m/s');
  assert.equal(formatSpeed(null), '—');
});
