// Sincroniza os dados de criação usados pelo planejador de ovos.
//
// Uso:
//   node scripts/sync-pue-breeding.mjs "<pasta do jogo extraído>"
//
// Fontes (somente leitura):
//   data/pue_creche.json — grupos de ovo, lendários/míticos e bebês;
//   data/species.json    — espécies do PUE e proporção de fêmeas.
// As regras de casal/ovo ficam em arena_advanced/creche.gd e a herança da
// Habilidade Oculta em arena_advanced/habilidade_oculta.gd.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.argv[2];
if (!root) {
  console.error('Uso: node scripts/sync-pue-breeding.mjs "<pasta do jogo extraído>"');
  process.exit(1);
}

const readJson = (path) => JSON.parse(readFileSync(join(root, path), 'utf8'));
const creche = readJson('data/pue_creche.json');
const species = readJson('data/species.json');
const version = readFileSync(join(root, 'project.godot'), 'utf8').match(
  /config\/version="([^"]+)"/,
)?.[1];

const byDex = new Map();
for (const [name, entry] of Object.entries(species)) {
  if (name === '_doc' || !entry || typeof entry !== 'object') continue;
  const dex = Number(entry.dex_no);
  if (!Number.isInteger(dex) || byDex.has(dex)) continue; // forma canônica primeiro
  byDex.set(dex, entry);
}

const legendary = new Set(creche.lendarios.map(Number));
const babies = new Set(creche.bebes.map(Number));
const entries = {};
for (const [dex, entry] of [...byDex.entries()].sort((a, b) => a[0] - b[0])) {
  entries[dex] = {
    grupos: creche.grupos[String(dex)] ?? ['no-eggs'],
    femeas: entry.gender_ratio,
    ...(legendary.has(dex) ? { lendario: true } : {}),
    ...(babies.has(dex) ? { bebe: true } : {}),
  };
}

const output = {
  _meta: {
    descricao:
      'Grupos de ovo, sexo e bloqueios de criação das espécies do Project Ultimate Evolved.',
    versao_jogo: version ?? 'a informar',
    extraido_em: new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(
      new Date(),
    ),
    fonte:
      'data/pue_creche.json + data/species.json do jogo, extraídos somente leitura; regras em arena_advanced/creche.gd',
    total_especies: Object.keys(entries).length,
    lendarios_ou_miticos: [...legendary].filter((dex) => byDex.has(dex)).length,
    bebes: [...babies].filter((dex) => byDex.has(dex)).length,
  },
  species: entries,
};

writeFileSync(
  new URL('../src/data/pue-breeding.json', import.meta.url),
  `${JSON.stringify(output, null, 1)}\n`,
);
console.log(
  `pue-breeding.json: ${output._meta.total_especies} espécies, PUE ${output._meta.versao_jogo}`,
);
