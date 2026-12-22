// Página inicial visual do Meu Treinador: modelo puro (sem React) a partir do
// resumo do save importado. Sem save, retorna null — a interface mostra o
// estado vazio convidativo, sem nenhum número inventado.
import { trainerCardData } from './savePersonal.js';
import { questChecklist, placesAndSecrets } from './pueProgress.js';

const percent = (value, total) =>
  total > 0 ? Math.min(100, Math.max(0, (value / total) * 100)) : 0;

/**
 * Indicadores de progresso do save. Os totais vêm dos datasets já rotulados
 * da wiki (Pokédex base do PUE, 38 pedidos, lugares/segredos derivados).
 * O "progresso geral" é a média simples dos indicadores, exibida com esse
 * rótulo — é uma leitura da wiki, não um número do jogo.
 */
export function trainerHomeModel(resumo) {
  const card = trainerCardData(resumo);
  if (!card) return null;
  const pedidos = questChecklist(resumo);
  const { lugares, segredos } = placesAndSecrets(resumo);
  const indicadores = [
    {
      id: 'pokedex',
      label: 'Pokédex',
      valor: card.dexCapturados,
      total: card.dexBase,
      detalhe: `${card.dexVistos} vistos · base do PUE ${card.dexVersao}`,
    },
    {
      id: 'insignias',
      label: 'Insígnias',
      valor: card.insigniasTotal,
      total: card.insignias.length,
      detalhe:
        card.insigniasTotal >= card.insignias.length
          ? 'todas conquistadas 🏆'
          : `próxima: ${card.insignias.find((badge) => !badge.conquistada)?.nome_pt ?? 'a informar'}`,
    },
    {
      id: 'pedidos',
      label: 'Pedidos dos moradores',
      valor: pedidos.concluidos,
      total: pedidos.total,
      detalhe: `${pedidos.total - pedidos.concluidos} pendentes`,
    },
    {
      id: 'lugares',
      label: 'Lugares descobertos',
      valor: lugares.descobertos.length + lugares.foraDaLista.length,
      total: lugares.total,
      detalhe: 'total derivado dos dados do PUE 1.0.3',
    },
    {
      id: 'segredos',
      label: 'Segredos descobertos',
      valor: segredos.descobertos.length,
      total: segredos.total,
      detalhe: 'total derivado dos dados do PUE 1.0.3',
    },
  ].map((item) => ({ ...item, percentual: percent(item.valor, item.total) }));
  const progressoGeral =
    indicadores.reduce((sum, item) => sum + item.percentual, 0) / indicadores.length;
  return {
    nome: card.nome,
    rival: card.rival,
    inicial: card.inicial,
    localizacao: card.localizacao,
    tempo: card.tempo,
    dinheiro: card.dinheiro,
    insignias: card.insignias,
    insigniasTotal: card.insigniasTotal,
    equipe: card.equipe,
    shinies: card.shinies,
    indicadores,
    progressoGeral,
    pueVersion: card.pueVersion,
  };
}

/**
 * Cartões de ferramentas da página inicial (a navegação do Meu Treinador é
 * só por eles, sem barra de abas). `tab` abre a ferramenta dentro do Meu
 * Treinador; `route` navega para outra página da wiki (Pesca/Nadadores).
 */
export const TRAINER_TOOLS = [
  {
    id: 'diary',
    tab: 'diary',
    emoji: '📓',
    titulo: 'Diário da jornada',
    descricao: 'Sua jornada registrada automaticamente a partir do save importado.',
    cor: '#e97850',
  },
  {
    id: 'missing',
    tab: 'missing',
    emoji: '🧭',
    titulo: 'O que falta',
    descricao: 'Pedidos, lugares e segredos que ainda faltam no seu save.',
    cor: '#426956',
  },
  {
    id: 'tip',
    tab: 'tip',
    emoji: '📍',
    titulo: 'Dica por localização',
    descricao: 'O que dá para capturar onde seu save foi gravado.',
    cor: '#b3541e',
  },
  {
    id: 'team',
    tab: 'team',
    emoji: '⚔️',
    titulo: 'Minha equipe',
    descricao: 'Seu time do save direto no simulador de batalha.',
    cor: '#7c4dff',
  },
  {
    id: 'shiny',
    tab: 'shiny',
    emoji: '✨',
    titulo: 'Caça Shiny',
    descricao: 'Alvos personalizados a partir dos Pokémon que você já viu.',
    cor: '#c9930a',
    destaque: true,
  },
  {
    id: 'daycare',
    tab: 'daycare',
    emoji: '🌱',
    titulo: 'Creche e Talentos',
    descricao: 'Casal da creche, compatibilidade e suas árvores de talentos.',
    cor: '#2f7a4f',
  },
  {
    id: 'eggs',
    route: 'breeding/ovos',
    emoji: '🥚',
    titulo: 'Planejador de ovos',
    descricao: 'Casal compatível, filhote e chance de Habilidade Oculta.',
    cor: '#d2691e',
    destaque: true,
  },
  {
    id: 'card',
    tab: 'card',
    emoji: '🪪',
    titulo: 'Cartão do treinador',
    descricao: 'Gere seu cartão com insígnias e equipe para compartilhar.',
    cor: '#1565c0',
  },
  {
    id: 'pesca',
    route: 'agua',
    emoji: '🎣',
    titulo: 'Pesca',
    descricao: 'Onde pescar cada Pokémon: água rasa, média ou funda.',
    cor: '#0277bd',
    destaque: true,
  },
  {
    id: 'nadadores',
    route: 'agua/nadadores',
    emoji: '🏊',
    titulo: 'Nadadores',
    descricao: 'Pokémon visíveis nadando nos rios, lagos e mares de Kanto.',
    cor: '#00838f',
  },
  {
    id: 'odds',
    route: 'roteiro/odds',
    emoji: '🎲',
    titulo: 'Calculadora de odds',
    descricao: 'Chances reais de shiny, pesca, captura e Pokémon Alfa no PUE 1.0.11.',
    cor: '#6a1b9a',
  },
  {
    id: 'achievements',
    tab: 'achievements',
    emoji: '🏆',
    titulo: 'Conquistas',
    descricao: 'Medalhas do PokéAtlas pelo seu progresso na wiki.',
    cor: '#8e6d00',
  },
  {
    id: 'stats',
    tab: 'stats',
    emoji: '📊',
    titulo: 'Estatísticas',
    descricao: 'Suas capturas por tipo e destinos completos.',
    cor: '#546e7a',
  },
  {
    id: 'customize',
    tab: 'customize',
    emoji: '🎨',
    titulo: 'Personalizar treinador',
    descricao: 'Nome, avatar, importação do save e backup do progresso.',
    cor: '#ad1457',
  },
  {
    id: 'nuzlocke',
    tab: 'nuzlocke',
    emoji: '💀',
    titulo: 'Nuzlocke',
    descricao: 'Registre o primeiro encontro de cada destino do desafio.',
    cor: '#4e342e',
  },
];
