import dittoData from './data/pue-ditto.json' with { type: 'json' };

// Ditto disfarçado (#ditto): mecânica do PUE 1.0.11, minerada de
// data/pue_ditto.json, das tabelas de data/encounters/*.json e do script
// arena_advanced/ditto.gd (funções antes/escolher/depois/revelado).
//
// O que a fonte diz:
// - Todo Ditto selvagem nasce disfarçado de outra espécie e só vira Ditto na
//   captura ou no desmaio (puf rosa + aviso "Era um Ditto!"). Luta a luta
//   inteira com tipos, golpes e atributos do disfarce (menos o HP); nome,
//   placa e Pokédex mostram o disfarce, e o Ditto só é marcado como "visto"
//   quando o disfarce cai.
// - Sem pista: nada denuncia o disfarce. A única exceção é o shiny falso:
//   5% dos disfarçados usam a paleta shiny SEM o brilho (o Mon não é shiny).
//   Ditto shiny de verdade usa a paleta shiny do disfarce e brilha normal.
// - Duas rotas de nascimento:
//   1. Tabelas com linha própria de Ditto (zonasDiretas): o Ditto sorteado
//      já nasce disfarçado.
//   2. Linha "furtiva" (zonasFurtivas): 46 tabelas têm uma linha de Ditto de
//      peso 0 que nunca é sorteada; em vez disso, qualquer spawn de terra da
//      tabela tem 0,4% de chance de virar um Ditto disfarçado da espécie
//      sorteada. Não vale para spawn na água (swim), tier lendário/ultra
//      raro, nem para o líder da manada (candidato a Alfa).
// - Faixas do disfarce, por peso: local 82% (espécie da mesma tabela e
//   horário), inédita 16% (pool de data/pue_ditto.json: espécies que não
//   aparecem de outro jeito no jogo, sem lendários) e cão lendário 2%
//   (só Entei, Raikou e Suicune; no máximo um vivo por vez; em vez de ficar
//   na área de spawn, ele anda pelo mapa de zona em zona).

export const DITTO_DATA = dittoData;
export const DITTO_VERSION = dittoData.versao;
export const DITTO_MECANICA = dittoData.mecanica;
export const ZONAS_FURTIVAS = dittoData.zonasFurtivas;
export const ZONAS_DIRETAS = dittoData.zonasDiretas;
export const CAES = dittoData.caes;
export const INEDITAS = dittoData.ineditas;

/** Rótulo de período igual ao das fichas da Pokédex. */
export const PERIODO_LABEL = { dia: 'Dia', noite: 'Noite', sempre: 'Qualquer horário' };

const normalize = (value) =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

/** Busca nos disfarces inéditos pelo nome (com ou sem acento). */
export function searchIneditas(busca = '') {
  const query = normalize(busca).trim();
  if (!query) return INEDITAS;
  return INEDITAS.filter((name) => normalize(name).includes(query));
}

/** Faixa de nível como exibida no guia (Nv. 5–8). */
export function levelLabel(zona) {
  return zona.min === zona.max ? `Nv. ${zona.min}` : `Nv. ${zona.min}–${zona.max}`;
}
