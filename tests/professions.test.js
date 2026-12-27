import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PROFESSIONS,
  MATERIALS,
  RECIPES,
  EXTERNAL_MATERIALS,
  PROFESSION_META,
} from '../src/data/pueProfessionsData.js';
import {
  flattenRequirements,
  supplierStatus,
  xpToNext,
  totalXp,
  xpFactor,
  craftXp,
  craftsNeeded,
  stepStatus,
  SUPPLIER_NEVER_SELLS,
} from '../src/professions.js';

const byId = (rows) => Object.fromEntries(rows.map((row) => [row.materialId, row]));

test('dados: 8 profissões, 19 materiais, 92 receitas da extração 1.1.0', () => {
  assert.equal(PROFESSIONS.length, 8);
  assert.equal(Object.keys(MATERIALS).length, 19);
  assert.equal(RECIPES.length, 92);
  assert.deepEqual(PROFESSIONS.map((p) => p.tipo).sort(), [
    'coleta',
    'coleta',
    'livre',
    'livre',
    'producao',
    'producao',
    'producao',
    'producao',
  ]);
  assert.equal(PROFESSION_META.nivelMax, 50);
  assert.equal(PROFESSION_META.fornecedor.mult, 4);
  assert.equal(PROFESSION_META.fornecedor.porDia, 20);
  assert.equal(PROFESSION_META.fornecedor.grauMax, 3);
  assert.equal(PROFESSION_META.encomenda.mult, 1.5);
  assert.equal(PROFESSION_META.encomenda.xpMult, 2.0);
  assert.equal(PROFESSION_META.troca.preco, 10000);
  assert.equal(PROFESSION_META.troca.esperaS, 21600);
  assert.equal(PROFESSION_META.nodo.recargaMin, 12);
  assert.equal(PROFESSION_META.ranks.length, 5);
  assert.equal(PROFESSION_META.veio.niveis.rare_candy, 35);
  assert.deepEqual(PROFESSION_META.fruteira, { sitrus_berry: 5, leppa_berry: 5, lum_berry: 15 });
  // Nomes dos materiais pelo guia oficial.
  assert.deepEqual(MATERIALS.copper_ore.nome, { pt: 'Minério de Cobre', en: 'Copper Ore' });
  assert.deepEqual(MATERIALS.alloy_plate.nome, { pt: 'Liga Metálica', en: 'Metal Alloy' });
  assert.deepEqual(MATERIALS.cut_gem.nome, { pt: 'Gema Lapidada', en: 'Cut Gem' });
  // Nome de produto que já existe no catálogo do site: vale o do site.
  const linking = RECIPES.find((r) => r.id === 'artesao_linking_cord');
  assert.deepEqual(linking.saiNome, { en: 'Linking Cord', pt: 'Cabo de Ligação' });
  // Externos: arroz e frutas comuns, com nome do catálogo.
  assert.equal(EXTERNAL_MATERIALS.length, 10);
  assert.deepEqual(EXTERNAL_MATERIALS.find((m) => m.id === 'rice').nome, {
    en: 'Rice',
    pt: 'Arroz',
  });
});

test('flatten: Linking Cord soma a cadeia dos intermediários', () => {
  const flat = byId(flattenRequirements('artesao_linking_cord', 1));
  // Base somada: 4 meteor_shard + 4 iron_ore + 4 copper_ore + 12 gem_dust.
  assert.equal(flat.meteor_shard.qty, 4);
  assert.equal(flat.meteor_shard.kind, 'collect');
  assert.equal(flat.iron_ore.qty, 4);
  assert.equal(flat.copper_ore.qty, 4);
  assert.equal(flat.gem_dust.qty, 12);
  // Intermediários entram como 'craft', com o nível da receita deles.
  assert.equal(flat.alloy_plate.qty, 4);
  assert.equal(flat.alloy_plate.kind, 'craft');
  assert.equal(flat.alloy_plate.nivel, 10);
  assert.equal(flat.cut_gem.qty, 4);
  assert.equal(flat.cut_gem.kind, 'craft');
  assert.equal(flat.cut_gem.nivel, 16);
  assert.equal(Object.keys(flat).length, 6);
  // Dobro do produto, dobro de tudo.
  const double = byId(flattenRequirements('artesao_linking_cord', 2));
  assert.equal(double.gem_dust.qty, 24);
  assert.equal(double.alloy_plate.qty, 8);
});

test('flatten: bento tem externos (arroz e fruta) e kelp de pesca', () => {
  const flat = byId(flattenRequirements('culinaria_bento_atk', 1));
  assert.deepEqual({ qty: flat.rice.qty, kind: flat.rice.kind }, { qty: 2, kind: 'external' });
  assert.equal(flat.cheri_berry.qty, 3);
  assert.equal(flat.cheri_berry.kind, 'external');
  assert.equal(flat.kelp.qty, 2);
  assert.equal(flat.kelp.kind, 'collect');
  assert.equal(flat.kelp.prof, 'pesca');
});

test('flatten: receita que rende 2 por fabricação usa teto de fabricações', () => {
  // Potion rende 2: pedir 3 poções são 2 fabricações (6 ervas, 2 oran).
  const flat = byId(flattenRequirements('boticario_potion', 3));
  assert.equal(flat.medicinal_herb.qty, 6);
  assert.equal(flat.oran_berry.qty, 2);
  assert.equal(flat.oran_berry.kind, 'external');
  assert.deepEqual(flattenRequirements('receita_que_nao_existe'), []);
});

test('fornecedor: cada motivo da regra', () => {
  // Vende: material de profissão que o jogador não tem, grau <= 3.
  assert.deepEqual(supplierStatus('copper_ore', ['botanica']), {
    canBuy: true,
    sells: true,
    reason: 'ok',
  });
  assert.equal(supplierStatus('silver_ore', []).canBuy, true);
  // Não vende a própria profissão.
  assert.equal(supplierStatus('copper_ore', ['mineracao']).reason, 'own-profession');
  assert.equal(supplierStatus('copper_ore', ['mineracao']).canBuy, false);
  // Nunca vende material de geneticista, nem para quem não é geneticista.
  assert.equal(supplierStatus('dna_sample', ['mineracao']).reason, 'geneticist');
  assert.equal(supplierStatus('rare_dna', []).reason, 'geneticist');
  // Nunca vendidos, mesmo com grau e profissão livres.
  for (const id of ['gold_ore', 'meteor_shard', 'black_apricorn', 'moon_flower']) {
    assert.equal(supplierStatus(id, []).reason, 'never-sold', id);
    assert.equal(supplierStatus(id, []).canBuy, false, id);
  }
  assert.equal(SUPPLIER_NEVER_SELLS.size, 6);
  // Grau acima do máximo: nos dados da 1.1.0 todo grau > 3 já cai em
  // never-sold/geneticist, então o motivo é exercitado com material sintético.
  MATERIALS.__teste_grau = { id: '__teste_grau', prof: 'mineracao', nivel: 99, grau: 9, xp: 0 };
  try {
    assert.equal(supplierStatus('__teste_grau', []).reason, 'grade-too-high');
  } finally {
    delete MATERIALS.__teste_grau;
  }
  // Id que não é material de profissão.
  assert.equal(supplierStatus('rice', []).reason, 'external');
});

test('curva de XP: precisa(n) e total 1→50 = 85.682', () => {
  assert.equal(xpToNext(1), 72);
  assert.equal(xpToNext(2), 94);
  assert.equal(xpToNext(10), 439);
  assert.equal(totalXp(1, 2), 72);
  assert.equal(totalXp(1, 50), 85682);
  assert.equal(totalXp(50, 50), 0);
  assert.equal(totalXp(20, 10), 0);
});

test('rendimento: faixas da diferença de nível do profissoes.gd', () => {
  assert.equal(xpFactor(5, 5), 1.0);
  assert.equal(xpFactor(1, 46), 1.0); // abaixo do nível da tarefa: sem penalidade
  assert.equal(xpFactor(19, 10), 1.0); // diferença 9
  assert.equal(xpFactor(20, 10), 0.5); // diferença 10
  assert.equal(xpFactor(29, 10), 0.5); // diferença 19
  assert.equal(xpFactor(30, 10), 0.2); // diferença 20
  assert.equal(xpFactor(39, 10), 0.2); // diferença 29
  assert.equal(xpFactor(40, 10), 0.05); // diferença 30
  // Ganho por fabricação: max(1, round(xp * rendimento)).
  assert.equal(craftXp('boticario_potion', 20), 21); // 41 * 0,5 = 20,5 -> 21
  assert.equal(craftXp('artesao_cut_gem', 40), 12); // 61 * 0,2 = 12,2 -> 12
});

test('craftsNeeded: simulação fabricação a fabricação', () => {
  // Alloy Plate (xp 32, nível 10) do 1 ao 10: rendimento sempre x1,
  // precisa de 1.872 XP -> 59 fabricações, 1.888 XP somados.
  assert.deepEqual(craftsNeeded('tecnico_alloy_plate', 1, 10), {
    crafts: 59,
    totalXp: 1888,
    finalLevel: 10,
  });
  // Cut Gem (xp 61, nível 16) do 40 ao 41: diferença 24 -> x0,2 -> 12 XP por
  // fabricação; o nível 40 pede 3.096 XP -> 258 fabricações exatas.
  assert.deepEqual(craftsNeeded('artesao_cut_gem', 40, 41), {
    crafts: 258,
    totalXp: 3096,
    finalLevel: 41,
  });
  // Potion (xp 41, nível 1) do 20 ao 21: diferença 19 -> x0,5 -> 21 XP por
  // fabricação; o nível 20 pede 1.133 XP -> 54 fabricações, 1.134 XP.
  assert.deepEqual(craftsNeeded('boticario_potion', 20, 21), {
    crafts: 54,
    totalXp: 1134,
    finalLevel: 21,
  });
  // Alvo já alcançado ou receita desconhecida: nada a fabricar.
  assert.deepEqual(craftsNeeded('boticario_potion', 10, 10), {
    crafts: 0,
    totalXp: 0,
    finalLevel: 10,
  });
  assert.equal(craftsNeeded('receita_que_nao_existe', 1, 10).crafts, 0);
});

test('stepStatus: ready, level-up, not-yours, free e external', () => {
  const flat = byId(flattenRequirements('artesao_linking_cord', 1));
  const alloyRow = flattenRequirements('artesao_linking_cord', 1).find(
    (row) => row.materialId === 'alloy_plate',
  );
  assert.equal(stepStatus(alloyRow, { tecnico: 10 }), 'ready');
  assert.equal(stepStatus(alloyRow, { tecnico: 9 }), 'level-up');
  assert.equal(stepStatus(alloyRow, { boticario: 50 }), 'not-yours');
  assert.equal(stepStatus(flat.meteor_shard, { mineracao: 40 }), 'ready');
  assert.equal(stepStatus(flat.meteor_shard, { mineracao: 39 }), 'level-up');
  // Pesca é livre: kelp não pede profissão principal.
  const bento = byId(flattenRequirements('culinaria_bento_atk', 1));
  assert.equal(stepStatus(bento.kelp, {}), 'free');
  assert.equal(stepStatus(bento.rice, { culinaria: 50 }), 'external');
  // Por id de material e de receita.
  assert.equal(stepStatus('copper_ore', { mineracao: 1 }), 'ready');
  assert.equal(stepStatus('copper_ore', {}), 'not-yours');
  assert.equal(stepStatus('culinaria_bento_atk', {}), 'free');
  assert.equal(stepStatus('rice', {}), 'external');
});
