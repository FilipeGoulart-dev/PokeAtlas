// Confere os retratos de adversários da wiki contra os arquivos do jogo.
//
// Uso: node scripts/sync-pue-portraits.mjs "<pasta do jogo extraído>"
//
// Fonte da verdade no jogo (PUE 1.0.9):
// - data/trainer_portraits.json: chefes em `named` (trainer_id -> arquivo) e
//   classes em `classes` (classe ou "classe:sprite" -> arquivos em
//   assets/ui/portraits/trainers/). No jogo, o indivíduo dentro da classe é
//   escolhido por um hash estável do trainer_id; qualquer arquivo da classe
//   é um retrato oficial daquela classe.
// - data/trainers.json: classe e sprite de cada treinador.
//
// Regra da wiki: quem tem arte oficial no jogo fica em
// src/data/pue-versus-portraits.json; quem NÃO tem arte no jogo (classe sem
// retrato, Liga História, NPCs do guia) usa arte própria do PokéAtlas
// (src/data/galacticPortraits.js e src/data/pokeatlasPortraits.js), rotulada
// "Arte própria do PokéAtlas". O pue-illustrative-portraits.json ficou vazio
// e só volta a ser usado se surgir personagem sem arte própria ainda.
// Este script só relata divergências; não altera os JSONs.
import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';

const gameDir = process.argv[2];
if (!gameDir) {
  console.error('Uso: node scripts/sync-pue-portraits.mjs "<pasta do jogo extraído>"');
  process.exit(2);
}

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
const trainers = readJson(join(gameDir, 'data/trainers.json'));
const portraits = readJson(join(gameDir, 'data/trainer_portraits.json'));
const versus = readJson(new URL('../src/data/pue-versus-portraits.json', import.meta.url));
const illustrative = readJson(
  new URL('../src/data/pue-illustrative-portraits.json', import.meta.url),
);
// Ids com arte própria embutida (base64): só as chaves interessam aqui.
const ownIds = ['galacticPortraits.js', 'pokeatlasPortraits.js'].flatMap((file) =>
  [...readFileSync(new URL('../src/data/' + file, import.meta.url), 'utf8').matchAll(
    /^ {2}'?([\w-]+)'?:$/gm,
  )].map((match) => match[1]),
);

function officialFiles(trainerId) {
  const named = portraits.named[trainerId];
  if (named) return [named.file ?? basename(named.path, '.png')];
  const trainer = trainers[trainerId];
  if (!trainer) return null;
  const sprite = basename(trainer.sprite ?? '', '.png');
  for (const key of [`${trainer.class}:${sprite}`, trainer.class]) {
    if (portraits.classes[key]) return portraits.classes[key].files;
  }
  return null;
}

let problems = 0;
for (const [trainerId, file] of Object.entries(versus)) {
  const files = officialFiles(trainerId);
  if (files && !files.includes(basename(file, '.png'))) {
    console.log(`ERRADO  ${trainerId}: wiki usa ${file}, jogo usa ${files.join('/')}.png`);
    problems += 1;
  }
}
for (const [trainerId, file] of Object.entries(illustrative)) {
  const files = officialFiles(trainerId);
  if (files) {
    console.log(
      `PROMOVER ${trainerId}: ${file} já é arte oficial da classe no jogo; mover para pue-versus-portraits.json`,
    );
    problems += 1;
  }
}
for (const trainerId of ownIds) {
  const files = officialFiles(trainerId);
  if (files) {
    console.log(
      `PROMOVER ${trainerId}: o jogo ganhou arte oficial (${files.join('/')}.png); trocar a arte própria pela do jogo`,
    );
    problems += 1;
  }
}
console.log(
  problems
    ? `${problems} divergência(s) encontrada(s).`
    : 'Retratos conferem com o jogo: oficiais em versus, arte própria só sem arte no jogo.',
);
process.exit(problems ? 1 : 0);
