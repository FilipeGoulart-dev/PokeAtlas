#!/usr/bin/env node
// Gera src/data/map-pins.json: camadas dos pinos do mapa (#map) agregadas
// por destino a partir dos datasets que já existem na wiki.
// Uso: node scripts/build-map-pins.mjs
// Rode de novo quando pesca, nadadores, TMs, segredos, pedidos ou
// treinadores regionais forem atualizados; tests/map-pins.test.js falha
// se o arquivo gravado divergir da agregação.
import { readFileSync, writeFileSync } from 'node:fs';
import { buildMapPins } from '../src/mapPins.js';

const read = (name) =>
  JSON.parse(readFileSync(new URL(`../src/data/${name}`, import.meta.url), 'utf8'));

const pins = buildMapPins({
  fishing: read('pue-fishing.json'),
  swimmers: read('pue-swimmers.json'),
  catalogues: read('pba-game-catalogues.json'),
  exploration: read('pue-exploration.json'),
  rosters: read('pue-battle-rosters.json'),
  staticEncounters: read('pue-static-encounters.json'),
});

writeFileSync(
  new URL('../src/data/map-pins.json', import.meta.url),
  JSON.stringify(pins, null, 1) + '\n',
);
console.log('map-pins.json gerado:', pins.meta.contagens);
console.log(
  'sem posição:',
  Object.fromEntries(Object.entries(pins.unmapped).map(([layer, rows]) => [layer, rows.length])),
);
