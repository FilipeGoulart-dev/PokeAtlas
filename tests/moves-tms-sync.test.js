import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import catalogues from '../src/data/pba-game-catalogues.json' with { type: 'json' };
import pueBattle from '../src/data/pue-battle.json' with { type: 'json' };
import pueShops from '../src/data/pue-shops.json' with { type: 'json' };
import release from '../src/data/pue-release.json' with { type: 'json' };

describe('sincronização de golpes e TMs (PUE 1.0.11)', () => {
  it('rotula a versão dos dados de golpes/itens', () => {
    assert.equal(release.movesItemsVersion, '1.0.11');
    assert.equal(release.movesItemsExtractedAt, '2026-12-21');
    assert.equal(pueBattle.version, '1.0.11');
    assert.equal(catalogues.moveCount, catalogues.moves.length);
    assert.equal(catalogues.itemCount, catalogues.items.length);
  });

  it('mantém o nível de aprendizado conferido no jogo', () => {
    const pidgeotto = pueBattle.species[17];
    assert.equal(pidgeotto.name, 'Pidgeotto');
    assert.deepEqual(
      pidgeotto.learnset.filter(([, move]) => move === 'air_slash'),
      [[57, 'air_slash']],
    );
  });

  it('toda TM tem local de obtenção ou fica explicitamente sem', () => {
    const tms = catalogues.items.filter((item) => item.category === 'tm');
    assert.equal(tms.length, 52);
    const withPlace = tms.filter((item) => item.guideObtain?.length || pueShops[item.id]?.length);
    // 32 do Guia 1.0.2 + 8 de ginásio + Mr. Psychic + 3 trocas por bebidas
    // + 7 pickups/presentes nos arquivos do jogo. Só a TM51 fica sem.
    assert.equal(withPlace.length, 51, `TMs com local: ${withPlace.length}`);
    const byId = Object.fromEntries(tms.map((item) => [item.id, item]));
    assert.match(byId.tm39.guideObtain.join(' '), /Pewter/);
    assert.match(byId.tm29.guideObtain.join(' '), /Mr\. Psychic/);
    assert.match(byId.tm16.guideObtain.join(' '), /Fresh Water/);
  });

  it('inclui as varas de pesca com onde obter', () => {
    for (const id of ['pue_vara_velha', 'pue_vara_boa', 'pue_vara_super']) {
      const rod = catalogues.items.find((item) => item.id === id);
      assert.ok(rod, id);
      assert.ok(rod.guideObtain.length, id);
    }
  });
});
