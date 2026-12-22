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
