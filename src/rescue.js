import rescueData from './data/pue-rescue.json' with { type: 'json' };
import { pokemon } from './pokedex.js';

// Guia de Resgates Selvagens (#resgates): sistema "N17" do PUE 1.0.11,
// minerado de data/rescue.json, data/encounters/*.json e dos scripts
// scripts/wild_rescue.gd, scripts/world/rescue_event.gd, scripts/game.gd
// (maybe_spawn_route_event/ask_rescue), scripts/stats/mon.gd
// (make_good_specimen), scripts/stats/stat_calc.gd (good_ivs/perfect_nature)
// e scripts/wild_friend.gd (sistema de amizade dos companheiros selvagens).
//
// O que a fonte diz:
// - Gatilho: ao explorar rotas, Mt. Moon e Rock Tunnel, o jogo sorteia um
//   "evento de rota" (resgate ou Pokémon ferido — sistema irmão, fora deste
//   guia). Se a zona tem tabela de resgate, o evento é um resgate em 50% das
//   vezes. O resgate nasce a 20–30 m do jogador; só há um evento por vez e,
//   depois que um evento termina, o próximo espera 300 s (5 min). Com 3
//   companheiros selvagens já seguindo o jogador, nenhum evento novo nasce.
//   Rotas 1 e 2 não têm resgate de propósito (doc de data/rescue.json).
// - O confronto: a vítima fica encurralada por 2 ou 3 atacantes (o primeiro
//   da lista é o chefe), chorando a cada 20 s — é o choro que entrega a
//   posição. O cerco dura no máximo 180 s: se o tempo acabar, a vítima foge.
//   Ao aceitar ajudar, os outros atacantes se dispersam e a batalha é contra
//   o chefe (1 nível acima da vítima; a vítima nasce na faixa de nível de
//   terra da zona). Vencer ou capturar o chefe = resgate feito; perder ou
//   desistir = a vítima foge.
// - A vítima NÃO entra na equipe na hora: ela nasce "bom espécime"
//   (natureza perfeita para a espécie + IVs sorteados entre 16 e 31 em cada
//   atributo) e vira um companheiro selvagem que segue o jogador, com
//   amizade inicial 40 (faixa "à vontade", 35–49). Capturar um companheiro
//   só abre com amizade 50+ (chance 80% de 50–59, 90% de 60–69 e 100% com
//   70+); a amizade sobe andando com ele (+1 a cada 15 s), fazendo carinho
//   (+2), alimentando (+3) e em piquenique (+6). Com 70+ ele ganha a bolha
//   de vínculo e é guardado no save. Máximo de 3 companheiros por vez.
// - Tutorial: a Floresta de Viridian tem um resgate roteirizado único
//   (Caterpie nv. 5 encurralado por Kakuna e 2 Weedle) que ensina o sistema;
//   a tabela de vítimas da floresta é a do arquivo de dados.
// - Repetível: nada nos scripts limita o resgate a uma vez por zona; o que
//   limita é o sorteio do evento e o resfriamento de 300 s.

export const RESCUE_DATA = rescueData;
export const RESCUE_VERSION = rescueData.versao;
export const RESCUE_MECANICA = rescueData.mecanica;
export const RESCUE_ZONAS = rescueData.zonas;

/** Todas as vítimas com a zona de cada uma, para busca e destaques. */
export const RESCUE_VITIMAS = RESCUE_ZONAS.flatMap((zona) =>
  zona.vitimas.map((vitima) => ({ ...vitima, zona })),
);

/** Vítimas de peso 1: as mais raras de cada tabela ("jackpots"). */
export const RESCUE_JACKPOTS = RESCUE_VITIMAS.filter((vitima) => vitima.peso === 1);

/** Chance da vítima dentro do resgate da zona, em % com uma casa. */
export function chanceLabel(vitima, zona) {
  const pct = (vitima.peso / zona.totalPeso) * 100;
  return `${pct.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`;
}

/** Faixa de nível da zona como exibida no guia (Nv. 5–8). */
export function levelLabel(zona) {
  return zona.min === zona.max ? `Nv. ${zona.min}` : `Nv. ${zona.min}–${zona.max}`;
}

const normalize = (value) =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

/**
 * Filtra as zonas pela busca: casa com o nome da zona, de uma vítima ou de
 * um atacante (com ou sem acento). Sem busca, devolve todas as zonas.
 */
export function filterZonas(busca = '') {
  const query = normalize(busca).trim();
  if (!query) return RESCUE_ZONAS;
  return RESCUE_ZONAS.filter((zona) => {
    if (normalize(zona.rotulo).includes(query)) return true;
    if (zona.atacantes.some((nome) => normalize(nome).includes(query))) return true;
    return zona.vitimas.some((vitima) => normalize(vitima.especie).includes(query));
  });
}

const NAME_ALIASES = { 'Nidoran F': 'Nidoran♀', 'Nidoran M': 'Nidoran♂' };
const byName = new Map(pokemon.map((entry) => [entry.name, entry.id]));

/** Id da Pokédex de uma espécie pelo nome do jogo (para abrir a ficha). */
export function speciesId(nome) {
  return byName.get(NAME_ALIASES[nome] ?? nome) ?? null;
}
