import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COLETA_AREAS,
  COLETA_RECARGA_MINUTOS,
  normalizeColetaArea,
  normalizeColetaAreas,
} from '../src/data/coletaAreas.js';

// A visão "Coleta por área" consome o JSON gerado pelo back-end
// (src/data/pueColetaAreas.json). Estes testes cobrem o normalizador, que
// aceita as variações de campo do contrato e nunca inventa dado: sem JSON,
// a lista fica vazia e a página mostra o aviso de preparação.

test('sem dataset do back-end, a lista normalizada é uma lista (possivelmente vazia)', () => {
  assert.ok(Array.isArray(COLETA_AREAS));
  assert.deepEqual(normalizeColetaAreas(null), []);
  assert.deepEqual(normalizeColetaAreas(undefined), []);
  assert.deepEqual(normalizeColetaAreas({}), []);
});

test('normaliza área no formato do contrato (objeto com areas)', () => {
  const areas = normalizeColetaAreas({
    versao: '1.2.0',
    areas: [
      {
        id: 'rota-1',
        nome: { pt: 'Rota 1', en: 'Route 1' },
        bioma: { pt: 'Planície', en: 'Plains' },
        vagas: 3,
        materiais: [{ item: 'copper_ore' }, { item: 'apricorn' }],
      },
    ],
  });
  assert.equal(areas.length, 1);
  const [area] = areas;
  assert.equal(area.id, 'rota-1');
  assert.deepEqual(area.nome, { pt: 'Rota 1', en: 'Route 1' });
  assert.equal(area.vagas, 3);
  assert.equal(area.semColeta, false);
  assert.equal(area.materiais.length, 2);
  // Material conhecido completa profissão, nível e nome pelo catálogo da Mesa.
  assert.equal(area.materiais[0].profissao, 'mineracao');
  assert.equal(area.materiais[0].nivel, 1);
  assert.deepEqual(area.materiais[0].nome, { pt: 'Minério de Cobre', en: 'Copper Ore' });
});

test('aceita nomes de campo alternativos do gerador', () => {
  const [area] = normalizeColetaAreas([
    {
      id: 'caverna-x',
      nome: 'Caverna X',
      bioma: 'Caverna',
      vagasSimultaneas: 5,
      materiais: [{ item: 'iron_ore', profissao: 'mineracao', nivel: 10 }],
    },
  ]);
  assert.equal(area.vagas, 5);
  assert.deepEqual(area.nome, { pt: 'Caverna X', en: 'Caverna X' });
  assert.equal(area.materiais[0].nivel, 10);
});

test('área sem materiais ou marcada fica como semColeta', () => {
  const marcada = normalizeColetaArea({ id: 'pallet', nome: 'Pallet Town', semColeta: true });
  assert.equal(marcada.semColeta, true);
  const vazia = normalizeColetaArea({ id: 'viridian', nome: 'Viridian City', materiais: [] });
  assert.equal(vazia.semColeta, true);
});

test('recarga exibida na página é de 12 minutos jogados', () => {
  assert.equal(COLETA_RECARGA_MINUTOS, 12);
});

test('textos da seção não usam travessão', async () => {
  const { readFile } = await import('node:fs/promises');
  const source = await readFile(
    new URL('../src/pages/ColetaAreasSection.jsx', import.meta.url),
    'utf8',
  );
  assert.ok(!source.includes('—'), 'a seção Coleta por área não pode usar travessão');
});
