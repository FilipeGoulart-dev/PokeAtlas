import postgame from './data/pue-postgame.json' with { type: 'json' };

// Lógica pura do hub "Depois da Liga" (#pos-liga): monta a checklist híbrida
// a partir do resumo do save (automático, onde o jogo grava marca) e das
// marcações manuais do jogador (localStorage, nunca o save). Item automático
// e item manual nunca se misturam sem rótulo — ver describeChecklistItem.

export const POSTGAME_DATA = postgame;
export const POSTGAME_VERSION = postgame.versao;
export const MANUAL_MARKS_KEY = 'pokeatlas-pos-liga-manuais';

// Itens da checklist na ordem da página. `auto` lê o pos_jogo do resumo;
// `manual` (Bruno/Lance) não tem marca no save e é sempre marcação do jogador.
export const CHECKLIST_ITEMS = [
  { id: 'campeao', rotulo: 'Virar campeão da Liga', tipo: 'auto' },
  { id: 'mewtwo', rotulo: 'Evento do Mewtwo', tipo: 'auto' },
  { id: 'ovo-articuno', rotulo: 'Ovo de chefe · Articuno', tipo: 'auto' },
  { id: 'ovo-zapdos', rotulo: 'Ovo de chefe · Zapdos', tipo: 'auto' },
  { id: 'ovo-moltres', rotulo: 'Ovo de chefe · Moltres', tipo: 'auto' },
  { id: 'santuario-chefe', rotulo: 'Vencer a Guardiã do Santuário Lunar', tipo: 'auto' },
  { id: 'santuario-segredos', rotulo: 'Abrir os 3 baús secretos do Santuário', tipo: 'auto' },
  { id: 'bruno', rotulo: 'Enfrentar o Bruno na Pedreira', tipo: 'manual' },
  { id: 'lance', rotulo: 'Enfrentar o Lance no Safari', tipo: 'manual' },
];

const MANUAL_IDS = new Set(CHECKLIST_ITEMS.filter((i) => i.tipo === 'manual').map((i) => i.id));

/** Higieniza as marcações manuais vindas do localStorage. */
export function sanitizeManualMarks(value) {
  const out = {};
  if (!value || typeof value !== 'object' || Array.isArray(value)) return out;
  for (const id of MANUAL_IDS) if (value[id] === true) out[id] = true;
  return out;
}

const hasPosJogo = (resumo) =>
  Boolean(resumo && typeof resumo === 'object' && resumo.pos_jogo && typeof resumo.pos_jogo === 'object');

/**
 * Estado de um item da checklist.
 * Retorna { estado, detalhe } com estado em:
 * - 'feito' (automático confirmado pelo save, ou manual marcado)
 * - 'pendente' (save diz que ainda não)
 * - 'parcial' (progresso parcial conhecido, ex.: salas secretas)
 * - 'sem-save' (item automático sem resumo importado ou resumo antigo)
 * - 'manual' (item manual ainda não marcado pelo jogador)
 */
export function checklistItemState(item, resumo, manuais) {
  if (item.tipo === 'manual') {
    return manuais?.[item.id] === true
      ? { estado: 'feito', detalhe: 'Marcado por você.' }
      : { estado: 'manual', detalhe: 'O save não registra este encontro — marque você mesmo.' };
  }
  if (!hasPosJogo(resumo))
    return {
      estado: 'sem-save',
      detalhe: resumo
        ? 'Resumo antigo: importe o save de novo para o PokéAtlas ler as marcas do pós-jogo.'
        : 'Importe seu save para o PokéAtlas marcar este item sozinho.',
    };
  const pos = resumo.pos_jogo;
  switch (item.id) {
    case 'campeao':
      return pos.campeao?.hall_fama || pos.campeao?.league_champion
        ? { estado: 'feito', detalhe: 'Seu save registra a entrada no Hall da Fama.' }
        : { estado: 'pendente', detalhe: 'Seu save ainda não registra o Hall da Fama.' };
    case 'mewtwo': {
      if (pos.mewtwo?.capturado)
        return { estado: 'feito', detalhe: 'Seu save registra: Mewtwo capturado.' };
      if (pos.mewtwo?.escapou)
        return {
          estado: 'feito',
          detalhe: 'Seu save registra: o evento terminou e o Mewtwo escapou (ele não volta).',
        };
      if (pos.mewtwo?.feito)
        return { estado: 'feito', detalhe: 'Seu save registra o evento concluído.' };
      return { estado: 'pendente', detalhe: 'O evento ainda não aconteceu no seu save.' };
    }
    case 'ovo-articuno':
    case 'ovo-zapdos':
    case 'ovo-moltres': {
      const ave = item.id.slice('ovo-'.length);
      const entry = pos.ovos?.[ave];
      if (entry?.ovo)
        return {
          estado: 'feito',
          detalhe:
            entry.total > 1
              ? `Seu save registra ${entry.total} ovos desta ave.`
              : 'Seu save registra o primeiro ovo desta ave.',
        };
      return { estado: 'pendente', detalhe: 'Nenhum ovo desta ave no seu save ainda.' };
    }
    case 'santuario-chefe': {
      const vitorias = pos.santuario?.vitorias;
      if (Number.isInteger(vitorias) && vitorias >= 1)
        return {
          estado: 'feito',
          detalhe: `Seu save registra ${vitorias} vitória(s) sobre a Guardiã.`,
        };
      return { estado: 'pendente', detalhe: 'A Guardiã ainda não foi vencida no seu save.' };
    }
    case 'santuario-segredos': {
      const salas = Array.isArray(pos.santuario?.salas_secretas) ? pos.santuario.salas_secretas : [];
      if (salas.length >= 3)
        return { estado: 'feito', detalhe: 'Seu save registra os 3 baús secretos abertos.' };
      if (salas.length >= 1)
        return {
          estado: 'parcial',
          detalhe: `Seu save registra ${salas.length} de 3 baús secretos abertos.`,
        };
      return { estado: 'pendente', detalhe: 'Nenhum baú secreto aberto no seu save ainda.' };
    }
    default:
      return { estado: 'pendente', detalhe: '' };
  }
}

/** Checklist completa com estados + progresso (feitos contam 1; parcial conta 0). */
export function buildChecklist(resumo, manuais) {
  const items = CHECKLIST_ITEMS.map((item) => ({
    ...item,
    ...checklistItemState(item, resumo, manuais),
  }));
  const feitos = items.filter((item) => item.estado === 'feito').length;
  return { items, feitos, total: items.length };
}

/** Informações extras do save para os cartões de revanches e da Liga (não entram na conta). */
export function postGameSaveInfo(resumo) {
  if (!hasPosJogo(resumo)) return null;
  const pos = resumo.pos_jogo;
  const treinadores = Array.isArray(pos.revanches?.treinadores) ? pos.revanches.treinadores : [];
  return {
    revanchesTreinadores: treinadores.length,
    liaEspecial: pos.revanches?.lia_especial === true,
    ligaEdicoes: Number.isInteger(pos.liga_edicoes) ? pos.liga_edicoes : null,
    mewtwoNoTime:
      Array.isArray(resumo.dex?.capturados) && resumo.dex.capturados.includes('Mewtwo'),
  };
}
