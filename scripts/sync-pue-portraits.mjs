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
// src/data/pue-versus-portraits.json; só quem NÃO tem arte no jogo (classe sem
// retrato, Liga História, NPCs do guia) fica em
// src/data/pue-illustrative-portraits.json, rotulado "Retrato ilustrativo".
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
console.log(
  problems
    ? `${problems} divergência(s) encontrada(s).`
    : 'Retratos conferem com o jogo: oficiais em versus, ilustrativos só sem arte no jogo.',
);
process.exit(problems ? 1 : 0);
