import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeGlobalSearch, scoreEntry, searchEntries } from '../src/globalSearch.js';

// Entradas no mesmo formato do índice real (globalSearchIndex.js).
const entries = [
  {
    id: 'pokemon-25',
    kind: 'pokemon',
    title: 'Pikachu',
    subtitle: '#025 · Elétrico',
    keywords: '025 25 eletrico pokemon pokedex',
    pokemonId: 25,
  },
  {
    id: 'pokemon-1025',
    kind: 'pokemon',
    title: 'Pecharunt',
    subtitle: '#1025 · Veneno / Fantasma',
    keywords: '1025 veneno fantasma pokemon pokedex',
    pokemonId: 1025,
  },
  {
    id: 'move-thunderbolt',
    kind: 'move',
    title: 'Trovão',
    subtitle: 'Elétrico · Especial · Thunderbolt',
    keywords: 'Thunderbolt Trovão golpe ataque',
    route: 'moves?q=Thunderbolt',
  },
  {
    id: 'item-tm51',
    kind: 'item',
    title: 'TM51 Submission',
    subtitle: 'TM · ensina Submissão',
    keywords: 'TM51 Submission Submissao tm51 tm 51 maquina tecnica',
    route: 'items?q=TM51%20Submission',
  },
  {
    id: 'item-poke-ball',
    kind: 'item',
    title: 'Poké Ball',
    subtitle: 'Poké Bola',
    keywords: 'Poke Ball Poké Bola item',
    route: 'items?q=Pok%C3%A9%20Ball',
  },
  {
    id: 'place-cerulean',
    kind: 'place',
    title: 'Cerulean',
    subtitle: 'Cidade',
    keywords: 'Cerulean Cidade de Cerulean lugar mapa zona',
    route: 'map/place/cerulean',
  },
  {
    id: 'place-indigo',
    kind: 'place',
    title: 'Planalto Índigo',
    subtitle: 'Cidade',
    keywords: 'Planalto Indigo lugar mapa zona',
    route: 'map/place/indigo',
  },
  {
    id: 'trainer-gym-surge',
    kind: 'trainer',
    title: 'Lia',
    subtitle: 'Líder de ginásio · Insígnia Trovão · Cidade de Vermilion',
    keywords: 'Lt. Surge Lia lider ginasio insignia Trovao Cidade de Vermilion',
    route: 'leaders?tab=gyms&q=Lia',
  },
  {
    id: 'trainer-enemy-saturn',
    kind: 'trainer',
    title: 'Saturn',
    subtitle: 'Equipe Galáctica',
    keywords: 'Saturn equipe galactica treinador',
    route: 'leaders?tab=enemies&q=Saturn',
  },
  {
    id: 'tool-odds',
    kind: 'tool',
    title: 'Calculadora de odds',
    subtitle: 'Chance de shiny, pesca e captura',
    keywords: 'Calculadora de odds probabilidade chance shiny pesca captura ferramenta pagina',
    route: 'odds',
  },
];

const titles = (query) =>
  searchEntries(entries, query).flatMap((g) => g.results.map((r) => r.title));

test('normalização tira acento e caixa', () => {
  assert.equal(normalizeGlobalSearch('Pokédex ÍNDIGO'), 'pokedex indigo');
});

test('busca por espécie, parcial e número da Dex', () => {
  assert.equal(titles('pikachu')[0], 'Pikachu');
  assert.equal(titles('pika')[0], 'Pikachu');
  assert.equal(titles('25')[0], 'Pikachu');
  assert.equal(titles('#025')[0], 'Pikachu');
  assert.equal(titles('1025')[0], 'Pecharunt');
});

test('busca por golpe em PT-BR e EN', () => {
  assert.ok(titles('trovao').includes('Trovão'));
  assert.ok(titles('thunderbolt').includes('Trovão'));
});

test('busca por TM com e sem espaço', () => {
  assert.equal(titles('tm51')[0], 'TM51 Submission');
  assert.equal(titles('tm 51')[0], 'TM51 Submission');
  assert.ok(titles('submission').includes('TM51 Submission'));
});

test('busca por lugar e treinador, sem acento', () => {
  assert.ok(titles('cerulean').includes('Cerulean'));
  assert.ok(titles('indigo').includes('Planalto Índigo'));
  assert.ok(titles('lia').includes('Lia'));
  assert.ok(titles('galactica').includes('Saturn'));
});

test('busca por ferramenta e resultado agrupado', () => {
  const groups = searchEntries(entries, 'odds');
  assert.equal(groups[0].kind, 'tool');
  assert.equal(groups[0].results[0].route, 'odds');
});

test('sem resultado e consulta vazia', () => {
  assert.deepEqual(searchEntries(entries, 'xyzzy'), []);
  assert.deepEqual(searchEntries(entries, '   '), []);
  assert.equal(scoreEntry(entries[0], 'charizard'), 0);
});
