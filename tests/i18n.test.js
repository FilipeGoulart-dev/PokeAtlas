import assert from 'node:assert/strict';
import test from 'node:test';
import {
  convertPtNumbers,
  formatNumber,
  getStoredLang,
  normalizeLang,
  setStoredLang,
  translateText,
} from '../src/i18n.js';
import { EN_DICTIONARY } from '../src/i18n-en.js';
import { EN_REQUESTS } from '../src/i18n-requests-en.js';
import exploration from '../src/data/pue-exploration.json' with { type: 'json' };

test('fonte de fabricação (profissões) traduz profissão e nível', () => {
  assert.equal(
    translateText('Fabricação: profissão Técnico, nível 28'),
    'Crafting: Technician profession, level 28',
  );
  assert.equal(
    translateText('Fabricação: profissão Geneticista, nível 45'),
    'Crafting: Geneticist profession, level 45',
  );
});

test('fonte de coleta (profissões) traduz profissão, nível e mecânicas especiais', () => {
  assert.equal(
    translateText('Coleta: profissão Mineração, nível 20'),
    'Gathering: Mining profession, level 20',
  );
  assert.equal(
    translateText('Coleta: bônus da Mineração a partir do nível 10 (chance ao coletar)'),
    'Gathering: Mining bonus from level 10 (chance when gathering)',
  );
  assert.equal(
    translateText('Coleta: profissão Pesca, em toda fisgada'),
    'Gathering: Fishing profession, with every catch',
  );
  assert.equal(
    translateText('Coleta: profissão Geneticista, ao capturar ou soltar Pokémon'),
    'Gathering: Geneticist profession, when catching or releasing Pokémon',
  );
  assert.equal(
    translateText(
      'Coleta: profissão Geneticista, de Pokémon Alfa; com sorte, de capturas fortes a partir do nível 25',
    ),
    'Gathering: Geneticist profession, from Alpha Pokémon; with luck, from strong catches from level 25',
  );
  assert.equal(
    translateText('Fabricação: profissão Culinária, nível 5'),
    'Crafting: Cooking profession, level 5',
  );
});

test('idioma padrão é PT-BR e só EN é aceito como alternativa', () => {
  assert.equal(normalizeLang(undefined), 'pt-BR');
  assert.equal(normalizeLang('pt-BR'), 'pt-BR');
  assert.equal(normalizeLang('fr'), 'pt-BR');
  assert.equal(normalizeLang('en'), 'en');
});

test('idioma persiste no armazenamento', () => {
  const store = new Map();
  const storage = {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value),
  };
  assert.equal(getStoredLang(storage), 'pt-BR');
  setStoredLang('en', storage);
  assert.equal(getStoredLang(storage), 'en');
  setStoredLang('pt-BR', storage);
  assert.equal(getStoredLang(storage), 'pt-BR');
});

test('menu e ferramentas principais têm tradução', () => {
  assert.equal(translateText('Mapa de encontros'), 'Encounter Map');
  assert.equal(translateText('Roteiro de captura'), 'Capture Route');
  assert.equal(translateText('PokeCriação'), 'PokéBreeding');
  assert.equal(translateText('Caça Shiny'), 'Shiny Hunt');
  assert.equal(translateText('Calculadora de odds'), 'Odds Calculator');
  assert.equal(translateText('Meu treinador'), 'My Trainer');
  assert.equal(translateText('Guia da jornada'), 'Journey Guide');
});

test('dicionário cobre a interface sem chaves vazias', () => {
  const entries = Object.entries(EN_DICTIONARY);
  assert.ok(entries.length > 1500, `dicionário pequeno demais: ${entries.length}`);
  for (const [pt, en] of entries) {
    assert.ok(pt.trim(), 'chave vazia');
    assert.ok(typeof en === 'string' && en.trim(), `tradução vazia para ${pt}`);
  }
});

test('textos dinâmicos e números são convertidos', () => {
  assert.equal(translateText('Página atual: Mapa de encontros'), 'Current page: Encounter Map');
  assert.equal(translateText('Nv. 25'), 'Lv. 25');
  assert.equal(convertPtNumbers('1.025 espécies · 63,2%'), '1,025 espécies · 63.2%');
  assert.equal(convertPtNumbers('PUE 1.0.9'), 'PUE 1.0.9');
  assert.equal(formatNumber(1025, 'en'), '1,025');
  assert.equal(formatNumber(1025, 'pt-BR'), '1.025');
});

test('integração do save traduz ações e textos dinâmicos', () => {
  assert.equal(translateText('Equipe do save disponível', EN_DICTIONARY), 'Save team available');
  assert.equal(translateText('Voltar ao plano manual', EN_DICTIONARY), 'Return to manual plan');
  assert.equal(
    translateText('Ver build de Pikachu (espaço 2)', EN_DICTIONARY),
    'View build for Pikachu (slot 2)',
  );
  assert.equal(
    translateText('Remover Pikachu da equipe (espaço 1)', EN_DICTIONARY),
    'Remove Pikachu from team (slot 1)',
  );
  assert.equal(translateText('Caixa do save (35 Pokémon)', EN_DICTIONARY), 'Save box (35 Pokémon)');
  assert.equal(
    translateText('Avisos dos dados do save (2)', EN_DICTIONARY),
    'Save data warnings (2)',
  );
  assert.equal(translateText('· hoje no save: 1/3', EN_DICTIONARY), '· currently in save: 1/3');
  assert.equal(
    translateText('Plano manual preservado. O save tem 3 pontos aplicados.', EN_DICTIONARY),
    'Manual plan kept. The save has 3 applied points.',
  );
  assert.equal(translateText('3 pontos gastos', EN_DICTIONARY), '3 points spent');
});

test('texto sem tradução permanece como está', () => {
  assert.equal(translateText('Pikachu'), 'Pikachu');
  assert.equal(translateText(''), '');
});

test('títulos da jornada e condições de encontro aparecem em inglês', () => {
  assert.equal(translateText('O Fantasma da Pousada', EN_DICTIONARY), 'The Ghost at the Inn');
  assert.equal(
    translateText('Vila Pallet (bosques) (todos os modos de encontro)', EN_DICTIONARY),
    'Pallet Town (groves) (all encounter modes)',
  );
});

test('todas as missões têm título, NPC, local e resumo disponíveis no modo inglês', () => {
  assert.equal(exploration.requests.length, 38);
  for (const request of exploration.requests) {
    for (const field of ['title', 'npc', 'area', 'summary']) {
      assert.ok(EN_REQUESTS[request[field]], request.id + ' / ' + field);
    }
    assert.notEqual(translateText(request.summary, EN_DICTIONARY), request.summary);
  }
});

test('rótulo de nível isolado (cartões da Mesa de Profissões) vira Level N', () => {
  assert.equal(translateText('Nível 1', EN_DICTIONARY), 'Level 1');
  assert.equal(translateText('Nível 8', EN_DICTIONARY), 'Level 8');
  assert.equal(translateText('Nível 34', EN_DICTIONARY), 'Level 34');
});

test('o mapa traduz condições, contagens e rótulos compostos', () => {
  assert.equal(
    translateText('Fishing: 7 espécies em 1 zona (15 registros)', EN_DICTIONARY),
    'Fishing: 7 species across 1 zone (15 entries)',
  );
  assert.equal(
    translateText('Zona Safari (norte) (todos os modos de encontro)', EN_DICTIONARY),
    'Safari Zone (north) (all encounter modes)',
  );
  assert.equal(
    translateText('Encontros · Nadadores · Pedidos e treinadores', EN_DICTIONARY),
    'Encounters · Swimming Pokémon · Requests and trainers',
  );
});
