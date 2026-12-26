import dittoData from './data/pue-ditto.json' with { type: 'json' };

// Ditto disfarçado (#ditto): mecânica do PUE minerada na 1.0.11 e
// revalidada na 1.0.15, de data/pue_ditto.json, das tabelas de
// data/encounters/*.json e do script arena_advanced/ditto.gd (funções
// antes/escolher/depois/revelado).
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
// - 1.0.15 (revalidação de 25 dez 2026): os dados (pue_ditto.json, tabelas
//   de encontros e as constantes 82/16/2, 0,4% e 5%) seguem idênticos; o
//   script mudou só no cão lendário: o nível dele aparece como "??" na
//   placa, na inspeção e na luta (nivel_oculto/nivel/texto_nivel) e ele
//   ficou arisco (classe Andarilho.passo): percebe o treinador a 9,5 m
//   (correndo ou montado) ou 5,5 m (andando), encara, grita e foge em
//   arrancadas de 10 m/s; 4 arrancadas seguidas cansam (5,5 s parado),
//   encurralado ele para por 3,5 s e nunca foge para além de 14 m do mato
//   da zona onde nasceu.

/** Chance da mecânica do disfarce furtivo, em % por surgimento (0,4%). As
 * zonas furtivas NÃO têm fatia de slot (a linha tem peso 0): cada linha de
 * ZONAS_FURTIVAS traz chanceMecanicaPct com este valor e slotChance: null.
 * As ZONAS_DIRETAS trazem pesoTipo 'peso-do-slot' e a chance real do slot
 * do próprio Ditto (campo chance, de game-locations.json). */
export const DITTO_DISGUISE_CHANCE_PCT = dittoData.mecanica.chanceFurtiva * 100;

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
