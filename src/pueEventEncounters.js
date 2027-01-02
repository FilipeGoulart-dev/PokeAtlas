import eventData from './data/pue-event-encounters.json' with { type: 'json' };

export const PUE_EVENT_DATA = eventData;

export const EVENT_TYPES = {
  reward: ['Prêmio ou presente', 'Prize or gift'],
  quest: ['Missão ou ajuda', 'Quest or help'],
  observation: ['Observação (evento)', 'Observation (event)'],
  story: ['Evento da história', 'Story event'],
  fixed: ['Encontro fixo', 'Fixed encounter'],
  wounded_tutorial: ['Pokémon ferido (tutorial)', 'Wounded Pokémon (tutorial)'],
  rescue_tutorial: ['Resgate (tutorial)', 'Rescue (tutorial)'],
  rescue_possible: ['Possível resgate aleatório', 'Possible random rescue'],
  wounded_possible: ['Pode aparecer ferido', 'May appear wounded'],
  wounded_jackpot: ['Prêmio raro do Pokémon ferido', 'Rare wounded Pokémon prize'],
  rescue_opponent: ['Participante de resgate (adversário)', 'Rescue participant (opponent)'],
  quest_target: ['Objetivo de missão', 'Quest objective'],
  show_quest_target: ['Missão de apresentação', 'Show-Pokémon quest'],
  island_daily_traveler: ['Viajante diário da ilha', 'Daily island traveler'],
  island_boss: ['Chefe da ilha (captura condicional)', 'Island boss (conditional capture)'],
  island_calm: ['Evento para acalmar (sem captura)', 'Calming event (no capture)'],
};

export const EVENT_NOTES = {
  show_quest_target: [
    'Leve o Pokémon que já possui para apresentar ao personagem. A missão não cria um ponto de encontro ou captura.',
    'Bring a Pokémon you already own to show the character. The quest does not create an encounter or capture point.',
  ],
  island_daily_traveler: [
    'Depois da história da ilha, dos 12 segredos, de uma patrulha e da conversa com Mewtwo na nascente limpa, um viajante por dia jogado pode ser encontrado e capturado. A espécie varia; vencer ou capturar consome o encontro do dia.',
    'After the island story, all 12 secrets, a patrol and the conversation with Mewtwo at the clean spring, one traveler per played day can be found and caught. The species varies; winning or catching consumes the daily encounter.',
  ],
  island_boss: [
    'Encontro distinto da história principal. Após concluir a história da ilha, os 12 segredos, uma patrulha e a conversa com Mewtwo na nascente limpa, enfrente o chefe em três estágios. A captura abre no terceiro se ele aceitar: na primeira captura, aceita sempre; depois, tem 20% de chance de aceitar por aparição. Após resolver o encontro, volta em 6 horas jogadas.',
    'Separate from the main story encounter. After completing the island story, all 12 secrets, a patrol and the conversation with Mewtwo at the clean spring, face the boss in three stages. Catching opens in stage three if it accepts: it always accepts before the first catch, then has a 20% chance of accepting per appearance. After the encounter is resolved, it returns after six hours played.',
  ],
  island_calm: [
    'Desafio da antena da ilha. Acalme o Pokémon na batalha; não é possível capturá-lo neste evento.',
    'The island antenna challenge. Calm the Pokémon in battle; it cannot be caught in this event.',
  ],
  wounded_possible: [
    'Sorteio entre os encontros visíveis da área, respeitando horário e clima. Ajude com um item adequado ao problema. Não há ponto fixo nem garantia de aparecer.',
    'Drawn from the area’s visible encounters, respecting time and weather. Help with an item suitable for the condition. No fixed spawn point or guaranteed appearance.',
  ],
  wounded_jackpot: [
    'Prêmio raro do evento do Pokémon ferido, registrado nos arquivos do jogo para esta área. Não faz parte da tabela normal de encontros.',
    'Rare prize of the wounded Pokémon event, recorded in the game files for this area. It is not part of the normal encounter table.',
  ],
  rescue_possible: [
    'Pode ser sorteado como vítima do resgate. Vença os adversários para ajudá-lo; não é um spawn fixo nem uma promessa de captura.',
    'May be selected as a rescue victim. Defeat the attackers to help it; this is not a fixed spawn or a capture guarantee.',
  ],
  rescue_opponent: [
    'Participa da batalha do resgate; isso não confirma disponibilidade de captura.',
    'Appears in a rescue battle; this does not confirm catchability.',
  ],
  fixed: [
    'Registrado como encontro fixo nos arquivos. A forma de interação e a captura dependem do evento.',
    'Recorded as a fixed encounter in the game files. Interaction and catchability depend on the event.',
  ],
};

export function eventLocationsForPokemon(id) {
  return (eventData.species[String(id)] ?? []).map((event) => ({
    ...event,
    place: eventData.areas[event.area],
  }));
}

export function groupEventLocations(id) {
  const entries = eventLocationsForPokemon(id);
  return Object.keys(EVENT_TYPES)
    .map((type) => ({ type, entries: entries.filter((row) => row.type === type) }))
    .filter((group) => group.entries.length > 0);
}

// Existing map destinations only; never turn event eligibility into a capture pin.
export function eventAreaMapHref(area) {
  const route = /^route_(\d+)$/.exec(area);
  const mapId = route
    ? 'route-' + route[1]
    : {
        mt_moon_1f: 'moon', mt_moon_b1f: 'moon', mt_moon_b2f: 'moon',
        mt_moon_den: 'moon', mt_moon_grove: 'moon',
        rock_tunnel_1f: 'rock', rock_tunnel_b1f: 'rock',
        viridian_forest: 'forest', pallet_woods: 'pallet', cerulean_depths: 'cerulean',
        glass_lagoon: 'safari', safari_blind: 'safari', lavender_bell: 'lavender',
        pallet_pier: 'pallet', pallet_prologue: 'pallet', buoy_house: 'pallet',
        viridian_east: 'viridian', viridian_cafe: 'viridian',
        cape_tide: 'route-25', route5_sheep: 'route-5', route5_boarders: 'route-5',
        cerulean_lanes: 'cerulean', cerulean_sidecar: 'cerulean',
        vermilion_aquarium: 'vermilion', vermilion_dock: 'vermilion', ssanne_hold: 'vermilion',
        celadon_greenhouse: 'celadon', game_corner: 'celadon', rocket_hideout_b3f: 'celadon',
        fuchsia_workshop: 'fuchsia', fuchsia_garden: 'fuchsia', fuchsia_zoo: 'fuchsia',
        riolu_grotto: 'route-3', cinnabar_lab: 'cinnabar', tower_ghost: 'tower',
        route2_creek: 'route-2', route1_farm: 'route-1', route4_valley: 'route-4',
        pewter_podium: 'pewter',
        cerulean_moon_show: 'cerulean', route25_stargazers: 'route-25',
      }[area];
  return mapId ? '#map/place/' + mapId : null;
}
