// Usage: node scripts/sync-pue-moves-tms.mjs "<Godot project directory>"
//
// Sincroniza golpes, learnsets e itens/TMs com os arquivos do jogo extraído:
// - src/data/pue-battle.json: versão, habilidades, learnset por nível e kit
//   padrão de cada espécie a partir de data/species.json (extraMoves, tipos,
//   base e evolução são preservados; divergências são relatadas, não chutadas).
// - src/data/pba-game-catalogues.json: golpes de data/moves.json e itens de
//   data/items.json, preservando descrição PT e locais de obtenção do guia.
// - src/data/pue-shops.json: estoque das lojas de data/shops.json.
// - Locais de obtenção das TMs que o Guia do Jogador não lista no campo
//   "onde", conferidos nos arquivos do jogo (recompensas de ginásio no
//   roteiro do guia; Mr. Psychic e troca por bebidas em scripts/story/story.gd).
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [root] = process.argv.slice(2);
if (!root) throw new Error('Informe a pasta do jogo extraído.');
const out = new URL('../src/data/', import.meta.url);
const read = (path) => JSON.parse(readFileSync(path, 'utf8'));
const game = (path) => read(join(root, path + '.json'));
const atlas = (name) => read(new URL(name + '.json', out));
// Preserva a formatação de cada arquivo (compacta ou indentada).
const save = (name, value) => {
  const path = new URL(name + '.json', out);
  const pretty = readFileSync(path, 'utf8').startsWith('{\n');
  writeFileSync(path, JSON.stringify(value, null, pretty ? 2 : 0) + '\n');
};

const project = readFileSync(join(root, 'project.godot'), 'utf8');
const version = project.match(/^config\/version="([^"]+)"/m)?.[1];
if (!version) throw new Error('Versão não encontrada em project.godot.');

const species = game('data/species');
const moves = game('data/moves').moves;
const itemsFile = game('data/items');
const shops = game('data/shops');

// --- Base de batalha / learnsets ---
const battle = atlas('pue-battle');
const records = [...Object.values(battle.species), ...Object.values(battle.forms).flat()];
let learnsetChanges = 0;
let abilityChanges = 0;
const divergences = [];
for (const record of records) {
  const entry = species[record.name];
  if (!entry) throw new Error('Espécie ausente no jogo: ' + record.name);
  if (JSON.stringify(record.learnset) !== JSON.stringify(entry.learnset)) {
    learnsetChanges += 1;
    record.learnset = entry.learnset;
  }
  if (JSON.stringify(record.abilities) !== JSON.stringify(entry.abilities)) {
    abilityChanges += 1;
    record.abilities = entry.abilities;
  }
  record.defaults = entry.moves;
  if (JSON.stringify(record.base) !== JSON.stringify(entry.base))
    divergences.push(record.name + ': base');
  if (JSON.stringify(record.types) !== JSON.stringify(entry.types))
    divergences.push(record.name + ': tipos');
}
battle.version = version;
save('pue-battle', battle);

// --- Catálogos de golpes e itens ---
// Locais das TMs fora do campo "onde" do Guia do Jogador 1.0.2.
const tmObtain = {
  // Recompensas de ginásio (roteiro e tabela de ginásios do guia).
  tm39: ['Recompensa do ginásio de Pewter (Brock), com a Insígnia da Rocha'],
  tm03: ['Recompensa do ginásio de Cerulean (Misty), com a Insígnia da Cascata'],
  tm34: ['Recompensa do ginásio de Vermilion (Lia), com a Insígnia do Trovão'],
  tm19: ['Recompensa do ginásio de Celadon (Erika), com a Insígnia do Arco-Íris'],
  tm06: ['Recompensa do ginásio de Fuchsia (Janine), com a Insígnia da Alma'],
  tm38: ['Recompensa do ginásio de Cinnabar (Nádia), com a Insígnia do Vulcão'],
  tm04: ['Recompensa do ginásio de Saffron (Sabrina), com a Insígnia do Pântano'],
  tm26: ['Recompensa do ginásio de Viridian (Blue), com a Insígnia da Terra'],
  // scripts/story/story.gd: mr_psychic_tm29 e THIRSTY_DRINKS.
  tm29: ['Presente do Mr. Psychic, na casa dele em Saffron'],
  tm16: ['Troca com a garota sedenta no terraço da Loja de Celadon: entregue uma Fresh Water'],
  tm20: ['Troca com a garota sedenta no terraço da Loja de Celadon: entregue uma Soda Pop'],
  tm33: ['Troca com a garota sedenta no terraço da Loja de Celadon: entregue uma Lemonade'],
  // Pickups nos mapas/cenas do jogo 1.0.9 (data/maps/*.json e
  // scenes/interiors/mt_moon/MtMoonOnixDen.tscn; TM40 também é presente
  // do Victor em data/trainers.json). TM51 Submission não foi encontrada
  // em nenhum arquivo varrido: fica "a informar".
  tm80: ['Mt. Moon, na toca do Onix (item escondido, sem bola visível)'],
  tm40: ['Rota 9, item no chão', 'Presente do Victor, no terraço do CLUB'],
  tm48: ['Rota 12, item no chão (requer Surf)'],
  tm18: ['Rota 15, item no chão'],
  tm11: ['Zona Safári, item no chão'],
  tm32: ['Zona Safári, item no chão'],
  tm47: ['Zona Safári, item no chão'],
};
// Itens novos no jogo sem descrição/local no guia.
const newItemInfo = {
  pue_vara_velha: {
    guideDescriptionPt: 'Vara de pesca para águas rasas.',
    guideObtain: ['Com o Guru da Pesca em Vermilion (tenha um Pokémon de Água na equipe)'],
  },
  pue_vara_boa: {
    guideDescriptionPt: 'Vara de pesca para águas rasas e médias.',
    guideObtain: ['Em Fuchsia, depois de pescar 3 Pokémon com a Old Rod'],
  },
  pue_vara_super: {
    guideDescriptionPt: 'Vara de pesca para águas rasas, médias e fundas.',
    guideObtain: ['Na casa da Rota 12 (tenha um Magikarp na equipe e a Good Rod)'],
  },
};

const catalogues = atlas('pba-game-catalogues');
const oldItems = new Map(catalogues.items.map((item) => [item.id, item]));
const gameItems = [...itemsFile.balls, ...itemsFile.items];
catalogues.moves = moves;
catalogues.moveCount = moves.length;
catalogues.items = gameItems.map((item) => {
  const old = oldItems.get(item.id);
  const extra = newItemInfo[item.id];
  return {
    ...item,
    ...(old?.guideNamePt && { guideNamePt: old.guideNamePt }),
    ...(old?.guideDescriptionPt && { guideDescriptionPt: old.guideDescriptionPt }),
    ...(extra?.guideDescriptionPt && { guideDescriptionPt: extra.guideDescriptionPt }),
    guideObtain: [
      ...new Set([
        ...(old?.guideObtain ?? []),
        ...(extra?.guideObtain ?? []),
        ...(tmObtain[item.id] ?? []),
      ]),
    ],
  };
});
catalogues.itemCount = catalogues.items.length;
save('pba-game-catalogues', catalogues);

// --- Lojas ---
const shopStock = {};
for (const [shop, stock] of Object.entries(shops)) {
  if (shop.startsWith('_') || !Array.isArray(stock)) continue;
  for (const item of stock) (shopStock[item] ??= []).push(shop);
}
save('pue-shops', shopStock);

// --- Versão dos dados de golpes/itens ---
const release = atlas('pue-release');
release.movesItemsVersion = version;
release.movesItemsExtractedAt = new Date().toISOString().slice(0, 10);
save('pue-release', release);

const tms = catalogues.items.filter((item) => item.category === 'tm');
const tmsWithPlace = tms.filter((item) => item.guideObtain.length || shopStock[item.id]?.length);
console.log(
  JSON.stringify(
    {
      version,
      species: records.length,
      learnsetChanges,
      abilityChanges,
      divergences,
      moves: moves.length,
      items: catalogues.items.length,
      tms: tms.length,
      tmsWithPlace: tmsWithPlace.length,
      tmsWithoutPlace: tms.filter((item) => !tmsWithPlace.includes(item)).map((item) => item.id),
    },
    null,
    2,
  ),
);
