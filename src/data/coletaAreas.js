// Coleta por área: contrato de dados do back-end para a visão "Coleta por
// área" da Mesa de Profissões (#profissoes).
//
// O back-end gera src/data/pueColetaAreas.json por script a partir da
// extração do jogo (versão 1.2.0). Este módulo carrega esse JSON quando ele
// existe e normaliza as variações de formato para um formato único que a
// página consome:
//
//   {
//     id: string,
//     nome: { pt, en } | string,
//     bioma: { pt, en } | string,
//     vagas: number | null,          // pontos ativos ao mesmo tempo
//     semColeta: boolean,             // área marcada sem coleta
//     materiais: [{ item, profissao, nivel }],
//   }
//
// Enquanto o JSON não está na branch, a lista fica vazia e a página mostra
// um aviso honesto de que os dados estão sendo preparados. Nenhum dado de
// área é inventado aqui: tudo vem do JSON do back-end ou fica ausente.
import { MATERIALS, PROFESSIONS } from './pueProfessionsData.js';

let modules = {};
try {
  // import.meta.glob só existe sob o Vite; nos testes em Node puro a chamada
  // falha e o módulo segue com a lista vazia, sem quebrar a suíte.
  modules = import.meta.glob('./pueColetaAreas.json', {
    eager: true,
    import: 'default',
  });
} catch {
  modules = {};
}
const rawDataset = Object.values(modules)[0] ?? null;

export const COLETA_VERSAO =
  (rawDataset && typeof rawDataset === 'object' && !Array.isArray(rawDataset)
    ? (rawDataset.versao ?? rawDataset.versaoJogo ?? rawDataset.version ?? null)
    : null) ?? '1.2.0';

// Recarga de um ponto depois de colher, em minutos jogados. Fato do jogo
// repassado pela frente de dados; a página exibe esse número no texto
// honesto sobre como a coleta funciona.
export const COLETA_RECARGA_MINUTOS = 12;

const professionIds = new Set(PROFESSIONS.map((profession) => profession.id));

function asName(value) {
  if (value == null) return { pt: '', en: '' };
  if (typeof value === 'string') return { pt: value, en: value };
  return { pt: value.pt ?? value.en ?? '', en: value.en ?? value.pt ?? '' };
}

function asNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

export function normalizeColetaMaterial(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw.item ?? raw.id ?? raw.material ?? raw.materialId;
  if (!item) return null;
  const known = MATERIALS[item];
  const profissao = raw.profissao ?? raw.prof ?? known?.prof ?? null;
  return {
    item,
    nome: raw.nome ? asName(raw.nome) : (known?.nome ?? asName(item)),
    profissao: professionIds.has(profissao) ? profissao : profissao,
    nivel: asNumber(raw.nivel ?? raw.level) ?? known?.nivel ?? null,
  };
}

export function normalizeColetaArea(raw, index = 0) {
  if (!raw || typeof raw !== 'object') return null;
  const materiaisFonte = raw.materiais ?? raw.materiaisPossiveis ?? raw.materiais_possiveis ?? [];
  const materiais = (Array.isArray(materiaisFonte) ? materiaisFonte : [])
    .map(normalizeColetaMaterial)
    .filter(Boolean);
  const semColeta =
    raw.semColeta === true ||
    raw.sem_coleta === true ||
    raw.coleta === false ||
    raw.temColeta === false ||
    materiais.length === 0;
  return {
    id: String(raw.id ?? raw.slug ?? `area-${index}`),
    nome: asName(raw.nome ?? raw.name ?? raw.titulo),
    bioma: asName(raw.bioma ?? raw.biome),
    vagas: asNumber(
      raw.vagas ?? raw.vagasSimultaneas ?? raw.pontosSimultaneos ?? raw.pontos ?? raw.slots,
    ),
    semColeta,
    materiais,
  };
}

export function normalizeColetaAreas(raw) {
  if (!raw) return [];
  const list = Array.isArray(raw)
    ? raw
    : (raw.areas ?? raw.areasColeta ?? raw.locais ?? []);
  if (!Array.isArray(list)) return [];
  return list.map((area, index) => normalizeColetaArea(area, index)).filter(Boolean);
}

export const COLETA_AREAS = normalizeColetaAreas(rawDataset);
export const COLETA_TEM_DADOS = COLETA_AREAS.length > 0;
