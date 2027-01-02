import mountsData from './data/pue-mounts.json' with { type: 'json' };
import { pokemonById } from './pokedex.js';

// Guia de Montarias (#montarias): as 81 espécies montáveis do PUE 1.3.0.
// Velocidade e terreno vêm de data/mounts.json do jogo (conferidos contra o
// dataset da wiki na PR #105 e de novo nesta página). A obtenção NÃO é por
// espécie: nos scripts do jogo (player.gd, função mount_up; mount_rig.gd,
// can_ride) qualquer Pokémon de espécie montável que esteja na equipe pode
// ser montado — o que destrava é o terreno, via insígnia:
// - terra: livre, sem insígnia;
// - água (e entrar na água com uma de terra e água): Insígnia da Alma (Fuchsia);
// - voo: Insígnia do Vulcão (Cinnabar).
// Não existe item, evento ou flag por espécie para montar; onde conseguir
// cada espécie é assunto da Pokédex e dos mapas, não deste guia.

export const MOUNTS_DATA = mountsData;
export const MOUNTS_VERSION = mountsData.versao;
export const MOUNTS_DATA_VERSION = mountsData.dadosRevalidadosEm ?? MOUNTS_VERSION;
export const MOUNTS = mountsData.montarias;

/** Terrenos na ordem de exibição, com rótulo PT-BR. */
export const TERRAINS = [
  { id: 'terra', rotulo: 'Terra' },
  { id: 'agua', rotulo: 'Água' },
  { id: 'ambos', rotulo: 'Terra e água' },
  { id: 'ar', rotulo: 'Voo' },
];

export const TERRAIN_LABEL = Object.fromEntries(TERRAINS.map((t) => [t.id, t.rotulo]));

/** Texto de desbloqueio por terreno (a regra é do terreno, não da espécie). */
export const UNLOCK_TEXT = {
  livre: 'Sem insígnia: monta em terra desde o começo.',
  alma: 'Entrar na água exige a Insígnia da Alma (Fuchsia).',
  vulcao: 'Voar exige a Insígnia do Vulcão (Cinnabar).',
};

/** Texto de desbloqueio de uma montaria, com a nuance das de terra e água. */
export function unlockText(mount) {
  if (mount.terreno === 'ambos')
    return 'Em terra é livre; entrar na água exige a Insígnia da Alma (Fuchsia).';
  return UNLOCK_TEXT[mount.desbloqueio] ?? UNLOCK_TEXT.livre;
}

/** Formata a velocidade como no jogo (8,5 m/s). */
export function formatSpeed(speed) {
  return speed != null ? `${speed.toLocaleString('pt-BR')} m/s` : '—';
}

const normalize = (value) =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

/**
 * Filtra e ordena as montarias.
 * terreno: 'todas' ou um id de TERRAINS. busca: nome (com ou sem acento).
 * ordem: 'rapidas' (padrão), 'lentas' ou 'nome'.
 */
export function filterMounts({ terreno = 'todas', busca = '', ordem = 'rapidas' } = {}) {
  const query = normalize(busca).trim();
  const list = MOUNTS.filter((mount) => {
    if (terreno !== 'todas' && mount.terreno !== terreno) return false;
    if (query && !normalize(mount.name).includes(query)) return false;
    return true;
  });
  const byName = (a, b) => a.name.localeCompare(b.name);
  if (ordem === 'nome') return [...list].sort(byName);
  if (ordem === 'lentas') return [...list].sort((a, b) => a.speed - b.speed || byName(a, b));
  return [...list].sort((a, b) => b.speed - a.speed || byName(a, b));
}

/**
 * Comparador "melhor montaria para cada situação": a maior velocidade de
 * cada terreno, com todos os empates. Derivado só dos dados validados.
 * 'ambos' responde "terra e água numa só"; terra/água/ar são os puros.
 */
export function bestMounts() {
  const best = {};
  for (const { id } of TERRAINS) {
    const group = MOUNTS.filter((mount) => mount.terreno === id);
    const top = Math.max(...group.map((mount) => mount.speed));
    best[id] = group.filter((mount) => mount.speed === top);
  }
  return best;
}

/** Nome exibido da espécie (o dataset usa o nome do jogo, em inglês). */
export function mountDisplayName(mount) {
  return pokemonById[mount.id]?.name ?? mount.name;
}
