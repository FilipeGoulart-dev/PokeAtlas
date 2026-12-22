// Ids das 16 espécies exclusivas da pesca (extraídos na 1.0.8 e revalidados contra a 1.0.11 em 22 dez 2026), de
// src/data/pue-fishing.json. Módulo leve para a Pokédex não carregar o
// dataset inteiro de pesca/nadadores no bundle inicial; o teste
// tests/pue-progress.test.js confere que bate com o dataset.
// Espécies: Feebas, Lotad, Lombre, Barboach, Whiscash, Basculin, Wishiwashi, Arrokuda, Barraskewda, Wailmer, Bruxish, Alomomola, Finizen, Relicanth, Spheal, Sealeo.
export const FISHING_EXCLUSIVE_IDS = new Set([
  270, 271, 320, 339, 340, 349, 363, 364, 369, 550, 594, 746, 779, 846, 847, 963,
]);
