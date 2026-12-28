// Gera src/data/pueColetaAreas.json: coleta de profissões por área do PUE.
//
// Uso:
//   node scripts/build-coleta-areas.mjs <pasta da extração do jogo>
//
// A pasta da extração precisa conter:
//   data/pue_profissoes.json   (nodo.por_lugar, nodo.recarga_min, nodo.pular, nodos)
//   data/encounters/*.json     (tabelas de encontros de cada área)
//   data/maps/*.json           (zonas do mundo aberto, com rect e neighbors)
//   arena_advanced/eventos.gd  (CAIXEIRO_ZONAS e CAIXEIRO_TABELAS)
//   arena_advanced/pk_areas.gd (LUGARES: onde cada tabela tem pontos de spawn)
//
// A conta replica arena_advanced/prof_mundo.gd (ProfissoesAdvanced):
//   bioma_de(nome, dentro):
//     - nome vazio ou em nodo.pular: sem bioma (mapa pulado, sem coleta);
//     - prefixo em CAIXEIRO_TABELAS: vale o bioma da tabela de prefixos;
//     - senão CAIXEIRO_ZONAS[nome], com padrão "caverna" dentro de interior
//       e "campo" no mundo aberto.
//   nivel_area(tabela): média de (level_range[0] + level_range[-1]) / 2 das
//     linhas da tabela, ponderada por max(weight, 0) (weight ausente vale 1);
//     linhas sem level_range são ignoradas; sem tabela ou sem peso, 0.
//   tipo_da_vaga: um nodo é elegível quando biomas[bioma] > 0 e
//     area_min <= nível da área <= area_max.
//   passo(): sem bioma ou nível 0, nenhum ponto nasce; o número de vagas
//     simultâneas é nodo.por_lugar[bioma].
//
// Como o jogo enxerga cada área:
//   - Interior (caverna, torre, usina, mergulho): o "lugar" é a própria
//     tabela de encontros. Em pk_areas.gd essas tabelas só têm pontos de
//     spawn do tipo "porta", e é assim que este script reconhece interior.
//   - Mundo aberto: o "lugar" é a zona (route_3, viridian_city, ...). A zona
//     de uma tabela sai dos pontos de spawn dela em pk_areas.gd: cada ponto
//     cai dentro do rect de uma ou mais zonas de data/maps; em sobreposição
//     de rects vale a zona de menor rect (a mais específica) e a zona da
//     tabela é a mais frequente entre os pontos dela.
//   - Tabela fora de pk_areas.gd, ou genérica com pontos em várias zonas
//     (pond_swim), não tem zona determinável a partir dos arquivos: fica
//     FORA do dataset e é listada no relatório impresso pelo script.
//
// Nomes: EN é o campo "area" da própria tabela do jogo, com o travessão
// que algumas tabelas usam como separador trocado por hífen (regra da casa:
// nada de travessão em texto voltado ao visitante); PT é o nome que a
// wiki já usa para a tabela (labels e encounterPlace de
// scripts/sync-pue-demo.mjs, lidos daqui de dentro para não duplicar).
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [extracao] = process.argv.slice(2);
if (!extracao) {
  process.exitCode = 1;
  throw new Error('Informe a pasta da extração do jogo (a que contém data/ e arena_advanced/).');
}

const VERSAO_JOGO = '1.2.0';
const read = (path) => JSON.parse(readFileSync(path, 'utf8'));
const dataDir = join(extracao, 'data');
const profissoes = read(join(dataDir, 'pue_profissoes.json'));
const eventosGd = readFileSync(join(extracao, 'arena_advanced', 'eventos.gd'), 'utf8');
const pkAreasGd = readFileSync(join(extracao, 'arena_advanced', 'pk_areas.gd'), 'utf8');
const syncDemo = readFileSync(new URL('./sync-pue-demo.mjs', import.meta.url), 'utf8');

// ------------------------------------------------------------------ fontes GD
function parseZonas() {
  const bloco = eventosGd.match(/const CAIXEIRO_ZONAS := \{([\s\S]*?)\n\}/)?.[1] ?? '';
  const zonas = {};
  for (const m of bloco.matchAll(/"([a-z0-9_]+)":\s*"([a-z]+)"/g)) zonas[m[1]] = m[2];
  return zonas;
}
function parseTabelasPrefixo() {
  const bloco = eventosGd.match(/const CAIXEIRO_TABELAS := \[([\s\S]*?)\]\n/)?.[1] ?? '';
  const pares = [];
  for (const m of bloco.matchAll(/\["([a-z0-9_]+)",\s*"([a-z]+)"\]/g)) pares.push([m[1], m[2]]);
  return pares;
}
function parseLugares() {
  const bloco = pkAreasGd.match(/const LUGARES := \{([\s\S]*?)\n\}/)?.[1] ?? '';
  const lugares = {};
  for (const m of bloco.matchAll(/"([a-z0-9_]+)":\s*\[((?:\[[^\]]*\],?\s*)+)\]/g)) {
    const pontos = [];
    for (const p of m[2].matchAll(/\["(mato|visible|swim|porta)",\s*(-?[\d.]+),\s*(-?[\d.]+),/g)) {
      pontos.push({ tipo: p[1], x: Number(p[2]), z: Number(p[3]) });
    }
    lugares[m[1]] = pontos;
  }
  return lugares;
}

const caixeiroZonas = parseZonas();
const caixeiroTabelas = parseTabelasPrefixo();
const lugares = parseLugares();
const pular = new Set(profissoes.nodo.pular);
const porLugar = profissoes.nodo.por_lugar;

// ------------------------------------------------------------- zonas do mundo
const zonasMundo = new Map(); // id -> rect [x, z, w, h]
for (const file of readdirSync(join(dataDir, 'maps'))) {
  if (!file.endsWith('.json')) continue;
  const mapa = read(join(dataDir, 'maps', file));
  if (mapa && Array.isArray(mapa.rect) && Array.isArray(mapa.neighbors) && mapa.id) {
    zonasMundo.set(mapa.id, mapa.rect);
  }
}
function zonaDoPonto(x, z) {
  let melhor = null;
  for (const [id, [rx, rz, w, h]] of zonasMundo) {
    if (x >= rx && x <= rx + w && z >= rz && z <= rz + h) {
      const area = w * h;
      if (!melhor || area < melhor.area) melhor = { id, area };
    }
  }
  return melhor?.id ?? null;
}
function zonaDaTabela(pontos) {
  const votos = new Map();
  for (const ponto of pontos) {
    const zona = zonaDoPonto(ponto.x, ponto.z);
    if (zona) votos.set(zona, (votos.get(zona) ?? 0) + 1);
  }
  let melhor = null;
  for (const [zona, n] of votos) {
    if (!melhor || n > melhor.n) melhor = { zona, n };
  }
  return melhor?.zona ?? null;
}

// ---------------------------------------------------------------- nomes PT
function parseObjetoSimples(fonte, nomeConst) {
  const bloco = fonte.match(new RegExp(`const ${nomeConst} = \\{([\\s\\S]*?)\\n\\};`))?.[1] ?? '';
  const obj = {};
  for (const m of bloco.matchAll(/(\w+):\s*'([^']*)'/g)) obj[m[1]] = m[2];
  for (const m of bloco.matchAll(/(\w+):\s*"([^"]*)"/g)) obj[m[1]] ??= m[2];
  return obj;
}
const labelsPt = parseObjetoSimples(syncDemo, 'labels');
const floorAreasPt = parseObjetoSimples(syncDemo, 'floorAreas');
const routeAreasPt = parseObjetoSimples(syncDemo, 'routeAreas');
function nomePt(id) {
  if (labelsPt[id]) return labelsPt[id];
  const rota = id.match(/^route_(\d+)(?:_([a-z]+))?$/);
  if (rota && (!rota[2] || routeAreasPt[rota[2]])) {
    return 'Rota ' + rota[1] + (rota[2] ? ' (' + routeAreasPt[rota[2]] + ')' : '');
  }
  const andar = id.match(/^(.+?)_(b?)(\d+)f(_water)?$/);
  if (andar && floorAreasPt[andar[1]]) {
    return floorAreasPt[andar[1]] + ' (' + andar[3] + 'º ' + (andar[2] ? 'subsolo' : 'andar') +
      (andar[4] ? ' · águas' : '') + ')';
  }
  return null;
}

// ------------------------------------------------------- conta do jogo (réplica)
function nivelArea(tabela) {
  let soma = 0;
  let pesoTotal = 0;
  for (const e of tabela?.entries ?? []) {
    const lr = e.level_range;
    if (!Array.isArray(lr) || lr.length === 0) continue;
    const w = Math.max(Number(e.weight ?? 1), 0);
    soma += w * (Number(lr[0]) + Number(lr[lr.length - 1])) * 0.5;
    pesoTotal += w;
  }
  return pesoTotal > 0 ? soma / pesoTotal : 0;
}
function biomaDe(nome, dentro) {
  if (!nome || pular.has(nome)) return '';
  for (const [prefixo, bioma] of caixeiroTabelas) {
    if (nome.startsWith(prefixo)) return bioma;
  }
  return caixeiroZonas[nome] ?? (dentro ? 'caverna' : 'campo');
}
function elegiveis(bioma, nivel) {
  const lista = [];
  for (const [id, nodo] of Object.entries(profissoes.nodos)) {
    const peso = Number(nodo.biomas?.[bioma] ?? 0);
    if (peso > 0 && nivel >= Number(nodo.area_min) && nivel <= Number(nodo.area_max)) {
      lista.push({ item: nodo.item, nodo: id, profissao: nodo.prof, nivel: Number(nodo.nivel), peso });
    }
  }
  return lista.sort((a, b) => a.nivel - b.nivel || a.item.localeCompare(b.item));
}

// ------------------------------------------------------------------- dataset
const areas = [];
const foraDoDataset = [];
const tabelasDir = join(dataDir, 'encounters');
for (const file of readdirSync(tabelasDir).filter((f) => f.endsWith('.json')).sort()) {
  const id = file.slice(0, -5);
  const tabela = read(join(tabelasDir, file));
  const pontos = lugares[id];
  if (!pontos) {
    foraDoDataset.push(`${id}: sem pontos em pk_areas.gd (LUGARES), zona não determinável`);
    continue;
  }
  const interior = pontos.every((p) => p.tipo === 'porta');
  const zona = interior ? null : zonaDaTabela(pontos);
  if (!interior && !zona) {
    foraDoDataset.push(`${id}: pontos fora de qualquer zona de data/maps`);
    continue;
  }
  if (!interior && new Set(pontos.map((p) => zonaDoPonto(p.x, p.z)).filter(Boolean)).size > 1
      && pontos.length <= 5) {
    // Tabela genérica espalhada por várias zonas (ex.: pond_swim, os lagos):
    // não é uma área única do jogo.
    const zonas = [...new Set(pontos.map((p) => zonaDoPonto(p.x, p.z)).filter(Boolean))];
    if (zonas.length > 2) {
      foraDoDataset.push(`${id}: tabela genérica com pontos em ${zonas.length} zonas (${zonas.join(', ')})`);
      continue;
    }
  }
  const nomeLugar = interior ? id : zona;
  const nivel = Math.round(nivelArea(tabela) * 100) / 100;
  const pt = nomePt(id);
  if (!pt) {
    foraDoDataset.push(`${id}: sem nome PT nas fontes da wiki (labels/encounterPlace)`);
    continue;
  }
  const base = {
    id,
    nome: { pt, en: (tabela.area ?? id).replaceAll(' — ', ' - ') },
    tabela: id,
    zona,
    interior,
    nivelMedio: nivel,
  };
  if (pular.has(nomeLugar)) {
    areas.push({ ...base, bioma: null, vagas: 0, coleta: false, motivo: 'mapa_pulado', materiais: [] });
    continue;
  }
  const bioma = biomaDe(nomeLugar, interior);
  const vagas = Number(porLugar[bioma] ?? 0);
  if (vagas <= 0 || nivel <= 0) {
    areas.push({
      ...base, bioma, vagas, coleta: false,
      motivo: vagas <= 0 ? 'sem_vagas' : 'sem_linhas_de_encontro',
      materiais: [],
    });
    continue;
  }
  areas.push({ ...base, bioma, vagas, coleta: true, materiais: elegiveis(bioma, nivel) });
}

// Mapas pulados sem nenhuma tabela de encontros: entram marcados como sem
// coleta para o front poder dizer isso em vez de simplesmente sumir com eles.
// indigo_plateau é o único dos três pulados nessa situação (safari_zone e
// safari_vale têm tabelas, já marcadas acima). Nome EN de data/maps e PT do
// guia da wiki (src/data/guide.js).
for (const id of pular) {
  if (areas.some((a) => a.zona === id || a.id === id)) continue;
  const mapaFile = join(dataDir, 'maps', id + '.json');
  let en = id;
  try { en = read(mapaFile).name ?? id; } catch { /* sem mapa: fica o id */ }
  const ptConhecido = { indigo_plateau: 'Planalto Índigo' }[id];
  areas.push({
    id, nome: { pt: ptConhecido ?? en, en }, tabela: null, zona: id, interior: false,
    nivelMedio: null, bioma: null, vagas: 0, coleta: false, motivo: 'mapa_pulado', materiais: [],
  });
}

areas.sort((a, b) => a.id.localeCompare(b.id));

const saida = {
  versaoJogo: VERSAO_JOGO,
  fonte: 'data/pue_profissoes.json, data/encounters, data/maps, arena_advanced/eventos.gd, arena_advanced/prof_mundo.gd e arena_advanced/pk_areas.gd da extração do jogo',
  recargaMin: Number(profissoes.nodo.recarga_min),
  vagasPorBioma: porLugar,
  areas,
};
const destino = new URL('../src/data/pueColetaAreas.json', import.meta.url).pathname;
writeFileSync(destino, JSON.stringify(saida, null, 2) + '\n');

// ------------------------------------------------------------------ relatório
const comColeta = areas.filter((a) => a.coleta);
const semColeta = areas.filter((a) => !a.coleta);
console.log(`Áreas no dataset: ${areas.length} (${comColeta.length} com coleta, ${semColeta.length} sem coleta)`);
console.log('Sem coleta:');
for (const a of semColeta) console.log(`  ${a.id}: motivo ${a.motivo} (bioma ${a.bioma ?? 'nenhum'}, vagas ${a.vagas}, nível ${a.nivelMedio ?? 'sem tabela'})`);
console.log('Fora do dataset (bioma/zona não determinável a partir dos arquivos):');
for (const linha of foraDoDataset) console.log('  ' + linha);
console.log(`Gravado em ${destino}`);
