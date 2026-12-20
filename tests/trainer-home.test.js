import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { extractSaveSummary, validateGameSave } from '../src/saveImport.js';
import { TRAINER_TOOLS, trainerHomeModel } from '../src/trainerHome.js';

const rawSave = readFileSync(new URL('./fixtures/save.json', import.meta.url), 'utf8');
const resumo = () => extractSaveSummary(validateGameSave(rawSave));

test('página inicial do treinador: sem save, modelo nulo (nada inventado)', () => {
  assert.equal(trainerHomeModel(null), null);
  assert.equal(trainerHomeModel(undefined), null);
});

test('página inicial do treinador: indicadores e equipe do save de teste', () => {
  const model = trainerHomeModel(resumo());
  assert.equal(model.nome, 'TESTE');
  assert.equal(model.insignias.length, 8);
  assert.equal(model.insigniasTotal, 1);
  assert.equal(model.insignias[0].conquistada, true);
  assert.equal(model.insignias[1].conquistada, false);

  const byId = Object.fromEntries(model.indicadores.map((item) => [item.id, item]));
  assert.deepEqual([byId.pokedex.valor, byId.pokedex.total], [8, 964]);
  assert.deepEqual([byId.insignias.valor, byId.insignias.total], [1, 8]);
  assert.deepEqual([byId.pedidos.valor, byId.pedidos.total], [2, 38]);
  assert.equal(byId.lugares.total, 37);
  assert.equal(byId.segredos.total, 32);
  for (const item of model.indicadores) {
    assert.ok(item.percentual >= 0 && item.percentual <= 100, item.id);
  }
  const expected =
    model.indicadores.reduce((sum, item) => sum + item.percentual, 0) / model.indicadores.length;
  assert.equal(model.progressoGeral, expected);

  assert.deepEqual(
    model.equipe.map((mon) => `${mon.species} ${mon.level}`),
    ['Grovyle 17', 'Pidgeotto 16', 'Primeape 15', 'Gastly 8'],
  );
  // O modelo da página inicial não expõe IVs/EVs nem vontade/aversão.
  for (const mon of model.equipe) {
    assert.equal('ivs' in mon, false);
    assert.equal('evs' in mon, false);
    assert.equal('vontade' in mon, false);
  }
});

test('grade de ferramentas cobre todas as rotas e destaca Pesca e Caça Shiny', () => {
  const tabs = TRAINER_TOOLS.filter((tool) => tool.tab).map((tool) => tool.tab);
  assert.deepEqual(
    [...tabs].sort(),
    [
      'achievements',
      'card',
      'customize',
      'daycare',
      'diary',
      'missing',
      'nuzlocke',
      'shiny',
      'stats',
      'team',
      'tip',
    ].sort(),
  );
  const routes = TRAINER_TOOLS.filter((tool) => tool.route).map((tool) => tool.route);
  assert.deepEqual(routes, ['breeding/ovos', 'agua', 'agua/nadadores', 'roteiro/odds']);
  assert.deepEqual(
    TRAINER_TOOLS.filter((tool) => tool.destaque).map((tool) => tool.id),
    ['shiny', 'eggs', 'pesca'],
  );
});
