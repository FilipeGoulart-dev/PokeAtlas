import test from 'node:test';
import assert from 'node:assert/strict';
import { pokedexSpriteScaleStyle } from '../src/pokedexSpriteScale.js';

// Alpha-height per frame (median for animated), with the same fixed viewport.
// This verifies the intended progression across the calibrated families.
const height = {
  1: [.854,.855], 2: [.713,.711], 3: [.658,.660],
  4: [.918,.906], 5: [.770,.766], 6: [.637,.527],
  7: [.914,.914], 8: [.898,.910], 9: [.873,.867],
};
test('starter sprite scale establishes growing visible heights without tiny sprites', () => {
  for (const family of [[1,2,3],[4,5,6],[7,8,9]]) {
    for (const [mode,key] of ['--pokedex-still-scale','--pokedex-animated-scale'].entries()) {
      const effective = family.map(id => {
        const factor = pokedexSpriteScaleStyle(id)[key];
        assert.ok(factor >= .5 && factor <= 1.08);
        return height[id][mode] * factor;
      });
      assert.ok(effective[0] < effective[1] && effective[1] < effective[2], String(effective));
    }
  }
  for (const id of [25,745,10034,10126,1025]) {
    assert.equal(pokedexSpriteScaleStyle(id), undefined, 'unmeasured and alternate forms unchanged');
  }
});
