import pokemonDescriptionsPtBr from './data/pokemon-descriptions-ptbr.json' with { type: 'json' };

export const typeNames = {
  Grass: 'Planta',
  Poison: 'Veneno',
  Fire: 'Fogo',
  Flying: 'Voador',
  Water: 'Água',
  Bug: 'Inseto',
  Normal: 'Normal',
  Electric: 'Elétrico',
  Ground: 'Terra',
  Fairy: 'Fada',
  Fighting: 'Lutador',
  Psychic: 'Psíquico',
  Rock: 'Pedra',
  Ice: 'Gelo',
  Ghost: 'Fantasma',
  Dragon: 'Dragão',
  Steel: 'Aço',
  Dark: 'Sombrio',
};
export const typeColors = {
  Grass: '#76a877',
  Poison: '#a47ab5',
  Fire: '#e88a5f',
  Flying: '#939fc9',
  Water: '#77a8d0',
  Bug: '#a3ae64',
  Normal: '#aaa494',
  Electric: '#d9b748',
  Ground: '#c49b70',
  Fighting: '#bb7865',
  Psychic: '#cd84a3',
  Rock: '#aaa17d',
  Ice: '#7bbab8',
  Ghost: '#9082b5',
  Dragon: '#797bb4',
  Steel: '#8b9da5',
  Dark: '#887e72',
  Fairy: '#d58da9',
};
export const pad = (id) => String(id).padStart(id > 151 ? 4 : 3, '0');
// Base PT-BR adaptada dos flavor texts da PokeAPI para as 1.025 espécies.
// Descrições locais preservam o contexto do catálogo; Gible e sua linha usam Pokémon Scarlet (v40).
// Fonte: https://github.com/PokeAPI/pokeapi/blob/master/data/v2/csv/pokemon_species_flavor_text.csv
export const descriptions = {
  ...pokemonDescriptionsPtBr,
  1: 'A semente em suas costas cresce junto com ele. Um parceiro equilibrado para os primeiros desafios de Kanto.',
  4: 'A chama na ponta de sua cauda indica sua vitalidade. Evolui em um dos Pokémon mais emblemáticos de Kanto.',
  6: 'Sobrevoa o céu em busca de adversários fortes. Apesar da aparência, em FireRed/LeafGreen é do tipo Fogo e Voador.',
  7: 'Protege-se dentro de seu casco e ataca com jatos de água. Uma boa escolha para atravessar cavernas e enfrentar Pokémon de Pedra.',
  25: 'Armazena eletricidade nas bochechas. Pode ser encontrado na Floresta de Viridian, mas é um encontro raro.',
  133: 'Sua evolução se adapta a diferentes condições. Em Kanto, Water Stone, Thunder Stone e Fire Stone oferecem três caminhos.',
  150: 'Um Pokémon criado a partir de pesquisas genéticas, com notável poder psíquico.',
  151: 'Um Pokémon mítico de Kanto, conhecido por sua grande versatilidade de golpes.',
  443: 'Esconde-se em cavernas e, quando uma presa ou um inimigo passa, salta para fora e morde. A força do ataque às vezes chega a lascar seus dentes. No PokéAtlas, integra a linha Coop de Pokémon Ultimate Evolved.',
  444: 'Em casos raros, troca de pele e perde as escamas. Remédios feitos com elas podem revigorar até um corpo exausto. No PokéAtlas, integra a linha Coop de Pokémon Ultimate Evolved.',
  445: 'Dizem que, quando corre em alta velocidade, suas asas criam lâminas de vento capazes de derrubar árvores próximas. No PokéAtlas, integra a linha Coop de Pokémon Ultimate Evolved.',
};
// Limites da Pokédex nacional para cada geração.
export const generationRegions = [
  'Kanto',
  'Johto',
  'Hoenn',
  'Sinnoh',
  'Unova',
  'Kalos',
  'Alola',
  'Galar',
  'Paldea',
];
export const generationLimits = [151, 251, 386, 493, 649, 721, 809, 905, 1025];
export function pokemonGeneration(id) {
  const index = generationLimits.findIndex((limit) => id <= limit && id > 0);
  return index < 0 ? null : index + 1;
}

export const normalizeSearch = (text) =>
  String(text ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();

// Números completos devem ser inequívocos: 025 é Pikachu e não #1025 nem #0250.
export function matchesPokemon(p, query) {
  if (!query) return true;
  if (/^#\d+$|^\d{3,}$/.test(query)) return p.id === Number(query.replace('#', ''));
  return normalizeSearch(p.name).includes(query) || pad(p.id).includes(query);
}

export function filterPokemon(
  data,
  {
    search = '',
    type = 'all',
    status = 'all',
    caught = [],
    favorites = [],
    sort = 'number',
    generation = 'all',
    seen = [],
    fishingExclusive = [],
  },
) {
  const q = normalizeSearch(search);
  const list = data.filter(
    (p) =>
      matchesPokemon(p, q) &&
      (type === 'all' || p.types.includes(type)) &&
      (generation === 'all' || pokemonGeneration(p.id) === Number(generation)) &&
      (status === 'all' ||
        (status === 'caught'
          ? caught.includes(p.id)
          : status === 'missing'
            ? !caught.includes(p.id)
            : status === 'seen'
              ? seen.includes(p.id) && !caught.includes(p.id)
              : status === 'fishing'
                ? fishingExclusive.includes(p.id)
                : favorites.includes(p.id))),
  );
  return [...list].sort((a, b) =>
    sort === 'name'
      ? a.name.localeCompare(b.name)
      : sort === 'total'
        ? Object.values(b.stats).reduce((a, b) => a + b, 0) -
          Object.values(a.stats).reduce((a, b) => a + b, 0)
        : a.id - b.id,
  );
}
