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
};

export const EVENT_NOTES = {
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
      }[area];
  return mapId ? '#map/place/' + mapId : null;
}
