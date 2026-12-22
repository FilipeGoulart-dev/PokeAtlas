import { pbaLeaders } from './data/pba-leaders.js';
import gymTeams from './data/pue-gym-teams.json' with { type: 'json' };
import rosters from './data/pue-battle-rosters.json' with { type: 'json' };

// Adversários do Montador de equipe a partir dos dados atuais do jogo
// (equipes padrão e do ramo História), não das equipes clássicas resumidas.
// Rótulo de versão: equipes conferidas com o PUE 1.0.9 na auditoria de
// 19 dez 2026 e revalidadas registro a registro contra a extração 1.0.11 em
// 22 dez 2026 (ginásios, Liga clássica, Liga História e regionais); a página
// de Líderes usa as mesmas fontes.
export const TEAM_BUILDER_TRAINERS_VERSION = '1.0.11';

const gymKey = (id) => ({ lt_surge: 'surge', giovanni: 'giovanni_gym' })[id] ?? id;
const partyPairs = (party) => party.map(({ id, level }) => [id, level]);
const levelLabel = (team) => {
  const levels = team.map(([, level]) => level);
  return `${Math.min(...levels)}–${Math.max(...levels)}`;
};

const eliteTips = {
  e4_lorelei:
    'Elétrico é ótimo contra seus Pokémon aquáticos. Contra Jynx, prefira Fogo ou ataques físicos fortes. Leve Full Restores.',
  e4_bruno:
    'Água e Planta resolvem Onix e Steelix; Psíquico e Voador ajudam contra os lutadores. Evite um Pokémon Normal contra Machamp.',
  e4_agatha:
    'A equipe também é do tipo Veneno. Psíquico é uma boa resposta. Leve itens para Sono e Veneno e não conte com golpes Normais contra os fantasmas.',
  e4_lance:
    'Gelo é excelente contra os dragões. Use Elétrico contra Gyarados e Água contra Aerodactyl e Charizard. Reserve recursos para o Campeão.',
};

function gymTrainers(mode) {
  return pbaLeaders.map((leader) => {
    const source = gymTeams[gymKey(leader.id)];
    const story = mode === 'historia' && source?.storyParty;
    const team = partyPairs(story ? source.storyParty : source.party);
    return {
      id: leader.id,
      name: story ? source.storyName : leader.name,
      city: leader.city,
      type: leader.type,
      badge: leader.badge,
      level: levelLabel(team),
      team,
      portrait: story ? source.storyPortrait || leader.pueStoryPortrait : leader.portrait,
      tip:
        story && leader.id === 'giovanni'
          ? 'Blue usa seis Pokémon do tipo Terra. Confira as tipagens secundárias ao escolher seus golpes.'
          : leader.tip,
    };
  });
}

function leagueTrainers(mode) {
  if (mode === 'historia') {
    const champion = rosters.league.story.champion;
    const team = partyPairs(champion.party);
    return [
      {
        id: champion.id,
        name: champion.name,
        city: 'Campeão da Liga História',
        type: 'Dragon',
        level: levelLabel(team),
        team,
        portrait: null,
        tip: 'Lance fecha a Liga História com a equipe toda no nível 60. Gelo cobre Altaria, Kingdra e os dragões; Elétrico ajuda contra Gyarados.',
      },
    ];
  }
  const elite = rosters.league.elite.map((member, index) => {
    const team = partyPairs(member.party);
    return {
      id: member.id,
      name: member.name,
      city: `Elite dos Quatro · ${index + 1}`,
      level: levelLabel(team),
      team,
      portrait: null,
      tip: eliteTips[member.id] ?? 'Confira as tipagens da equipe antes de montar a sua.',
    };
  });
  const blue = rosters.league.final.find(({ id }) => id === 'blue');
  const blueTeam = partyPairs(blue.teams[0].party);
  return [
    ...elite,
    {
      id: 'champion_rival',
      name: 'Blue',
      city: 'Campeão da Liga',
      level: levelLabel(blueTeam),
      team: blueTeam,
      portrait: 'blue_battle.png',
      tip: 'A equipe final varia com seu inicial; a mostrada é a variante do Squirtle. Monte cobertura de Água, Elétrico, Gelo e ataques físicos fortes.',
    },
  ];
}

/** Lista de adversários do Montador no modo 'historia' ou 'padrao'. */
export function teamBuilderTrainers(mode = 'historia') {
  return [...gymTrainers(mode), ...leagueTrainers(mode)];
}
