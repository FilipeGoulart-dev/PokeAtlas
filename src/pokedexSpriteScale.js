// Visual comparison only; these are not canonical world dimensions.
// Calibration: PokeStats Scarlet/Violet alpha > 32 bounding boxes, static
// 512² and frame-union/median animated 256², for the Kanto starter families.
// The final form retains approximately its former image size, while earlier
// forms are modestly smaller and still identifiable in list/phone views.
// Unmeasured Pokémon and alternative resources keep their previous scale.
const calibration = Object.freeze({
  1: [0.56, 0.56], 2: [0.80, 0.80], 3: [1.05, 1.05],
  4: [0.58, 0.53], 5: [0.77, 0.66], 6: [1.08, 1.08],
  7: [0.66, 0.66], 8: [0.83, 0.83], 9: [1, 1],
});

// CSS selects the *currently rendered* source, not the initial preference;
// when the CDN falls back to another game, the adjustment is not assumed.
export function pokedexSpriteScaleStyle(id) {
  const measured = calibration[id];
  if (!measured) return undefined;
  return {
    '--pokedex-still-scale': measured[0],
    '--pokedex-animated-scale': measured[1],
  };
}
