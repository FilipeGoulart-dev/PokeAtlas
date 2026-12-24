import { pokemon } from './pokedex.js';
import { matchesPokemon, normalizeSearch } from './lib.js';
import genderData from './data/pokemon-gender.json' with { type: 'json' };
import kantoBreedingMap from './data/kanto-breeding.json' with { type: 'json' };
import nationalBreedingMap from './data/national-breeding.json' with { type: 'json' };
import translations from './data/national-breeding-pt.json' with { type: 'json' };

export const EGG_GROUP_NAMES = {
  monster: 'Monstro',
  water_1: 'Água 1',
  water_2: 'Água 2',
  water_3: 'Água 3',
  bug: 'Inseto',
  flying: 'Voador',
  field: 'Campo',
  fairy: 'Fada',
  grass: 'Planta',
  human_like: 'Humanoide',
  mineral: 'Mineral',
  amorphous: 'Amorfo',
  ditto: 'Ditto',
  dragon: 'Dragão',
  undiscovered: 'Sem Ovos Descobertos',
};

export const EGG_GROUP_COLORS = {
  monster: '#b85d43',
  water_1: '#3b82c4',
  water_2: '#2d6da8',
  water_3: '#265c8f',
  bug: '#7a9e2f',
  flying: '#6d83c7',
  field: '#b8873d',
  fairy: '#d46b9e',
  grass: '#4f9a56',
  human_like: '#a86454',
  mineral: '#7a828c',
  amorphous: '#795da8',
  ditto: '#9d68b8',
  dragon: '#5b54c4',
  undiscovered: '#6e7673',
};

export const GENDER_INFO = {
  male_only: {
    label: '100% Macho (♂)',
    short: 'Apenas ♂',
    male: 100,
    female: 0,
    canBeMale: true,
    canBeFemale: false,
    genderless: false,
  },
  female_only: {
    label: '100% Fêmea (♀)',
    short: 'Apenas ♀',
    male: 0,
    female: 100,
    canBeMale: false,
    canBeFemale: true,
    genderless: false,
  },
  genderless: {
    label: 'Sem gênero',
    short: 'Sem gênero',
    male: 0,
    female: 0,
    canBeMale: false,
    canBeFemale: false,
    genderless: true,
  },
  f12_5: {
    label: '87,5% Macho · 12,5% Fêmea',
    short: '87,5% ♂ · 12,5% ♀',
    male: 87.5,
    female: 12.5,
    canBeMale: true,
    canBeFemale: true,
    genderless: false,
  },
  f25: {
    label: '75% Macho · 25% Fêmea',
    short: '75% ♂ · 25% ♀',
    male: 75,
    female: 25,
    canBeMale: true,
    canBeFemale: true,
    genderless: false,
  },
  f50: {
    label: '50% Macho · 50% Fêmea',
    short: '50% ♂ · 50% ♀',
    male: 50,
    female: 50,
    canBeMale: true,
    canBeFemale: true,
    genderless: false,
  },
  f75: {
    label: '25% Macho · 75% Fêmea',
    short: '25% ♂ · 75% ♀',
    male: 25,
    female: 75,
    canBeMale: true,
    canBeFemale: true,
    genderless: false,
  },
  f87_5: {
    label: '12,5% Macho · 87,5% Fêmea',
    short: '12,5% ♂ · 87,5% ♀',
    male: 12.5,
    female: 87.5,
    canBeMale: true,
    canBeFemale: true,
    genderless: false,
  },
};

export const STAT_KEYS = ['HP', 'Attack', 'Defense', 'Sp. Attack', 'Sp. Defense', 'Speed'];

export const STAT_LABELS_PT = {
  HP: 'HP',
  Attack: 'Ataque',
  Defense: 'Defesa',
  'Sp. Attack': 'Atq. Esp.',
  'Sp. Defense': 'Def. Esp.',
  Speed: 'Velocidade',
};

export const GENERATIONS = [
  {
    id: 'gen3-frlg',
    num: 3,
    label: '3ª Geração · Kanto (Padrão)',
    stepsPerCycle: 256,
    addOneCycle: true,
    flameBodyWorks: false,
    everstoneMode: 'none',
    overlapIvs: true,
    powerItemsWork: false,
    destinyKnotWorks: false,
    masudaRolls: 0,
    shinyCharmWorks: false,
    baseShinyDenom: 8192,
    haMode: 'none',
    ballMode: 'standard',
  },
  {
    id: 'gen3-emerald',
    num: 3,
    label: '3ª Geração · Hoenn (Esmeralda)',
    stepsPerCycle: 256,
    addOneCycle: true,
    flameBodyWorks: true,
    everstoneMode: 'female_or_ditto_50',
    overlapIvs: true,
    powerItemsWork: false,
    destinyKnotWorks: false,
    masudaRolls: 0,
    shinyCharmWorks: false,
    baseShinyDenom: 8192,
    haMode: 'none',
    ballMode: 'standard',
  },
  {
    id: 'gen2',
    num: 2,
    label: '2ª Geração · Johto Clássico',
    stepsPerCycle: 256,
    addOneCycle: false,
    flameBodyWorks: false,
    everstoneMode: 'none',
    overlapIvs: false,
    powerItemsWork: false,
    destinyKnotWorks: false,
    masudaRolls: 0,
    shinyCharmWorks: false,
    baseShinyDenom: 8192,
    haMode: 'none',
    ballMode: 'none',
  },
  {
    id: 'gen4-dppt',
    num: 4,
    label: '4ª Geração · Sinnoh',
    stepsPerCycle: 255,
    addOneCycle: true,
    flameBodyWorks: true,
    everstoneMode: 'female_or_ditto_50_no_masuda',
    overlapIvs: true,
    powerItemsWork: false,
    destinyKnotWorks: false,
    masudaRolls: 4,
    shinyCharmWorks: false,
    baseShinyDenom: 8192,
    haMode: 'none',
    ballMode: 'standard',
  },
  {
    id: 'gen4-hgss',
    num: 4,
    label: '4ª Geração · Johto',
    stepsPerCycle: 255,
    addOneCycle: true,
    flameBodyWorks: true,
    everstoneMode: 'either_50_no_masuda',
    overlapIvs: false,
    powerItemsWork: true,
    destinyKnotWorks: false,
    masudaRolls: 4,
    shinyCharmWorks: false,
    baseShinyDenom: 8192,
    haMode: 'none',
    ballMode: 'standard',
  },
  {
    id: 'gen5-bw',
    num: 5,
    label: '5ª Geração · Unova I',
    stepsPerCycle: 257,
    addOneCycle: false,
    flameBodyWorks: true,
    everstoneMode: 'either_50',
    overlapIvs: false,
    powerItemsWork: true,
    destinyKnotWorks: false,
    masudaRolls: 5,
    shinyCharmWorks: false,
    baseShinyDenom: 8192,
    haMode: 'female_60',
    ballMode: 'standard',
  },
  {
    id: 'gen5-b2w2',
    num: 5,
    label: '5ª Geração · Unova II',
    stepsPerCycle: 257,
    addOneCycle: false,
    flameBodyWorks: true,
    everstoneMode: 'either_100',
    overlapIvs: false,
    powerItemsWork: true,
    destinyKnotWorks: false,
    masudaRolls: 5,
    shinyCharmWorks: true,
    baseShinyDenom: 8192,
    haMode: 'female_80',
    ballMode: 'standard',
  },
  {
    id: 'gen6',
    num: 6,
    label: '6ª Geração · Kalos e Hoenn',
    stepsPerCycle: 257,
    addOneCycle: false,
    flameBodyWorks: true,
    everstoneMode: 'either_100',
    overlapIvs: false,
    powerItemsWork: true,
    destinyKnotWorks: true,
    masudaRolls: 5,
    shinyCharmWorks: true,
    baseShinyDenom: 4096,
    haMode: 'any_60',
    ballMode: 'female_only',
  },
  {
    id: 'gen7',
    num: 7,
    label: '7ª Geração · Alola',
    stepsPerCycle: 255,
    addOneCycle: false,
    flameBodyWorks: true,
    everstoneMode: 'either_100',
    overlapIvs: false,
    powerItemsWork: true,
    destinyKnotWorks: true,
    masudaRolls: 5,
    shinyCharmWorks: true,
    baseShinyDenom: 4096,
    haMode: 'any_60',
    ballMode: 'gen7_plus',
  },
  {
    id: 'gen8',
    num: 8,
    label: '8ª Geração · Galar e Sinnoh',
    stepsPerCycle: 128,
    addOneCycle: false,
    flameBodyWorks: true,
    everstoneMode: 'either_100',
    overlapIvs: false,
    powerItemsWork: true,
    destinyKnotWorks: true,
    masudaRolls: 6,
    shinyCharmWorks: true,
    skipBaseRollOnBonus: true,
    baseShinyDenom: 4096,
    haMode: 'any_60',
    ballMode: 'gen7_plus',
  },
  {
    id: 'gen9',
    num: 9,
    label: '9ª Geração · Paldea',
    stepsPerCycle: 128,
    addOneCycle: false,
    flameBodyWorks: true,
    everstoneMode: 'either_100',
    overlapIvs: false,
    powerItemsWork: true,
    destinyKnotWorks: true,
    masudaRolls: 6,
    shinyCharmWorks: true,
    skipBaseRollOnBonus: true,
    baseShinyDenom: 4096,
    haMode: 'any_60',
    ballMode: 'gen7_plus',
  },
];

export const NATURES = [
  { id: 'hardy', name: 'Hardy', effect: 'Neutra' },
  { id: 'lonely', name: 'Lonely', effect: '+Ataque, -Defesa' },
  { id: 'brave', name: 'Brave', effect: '+Ataque, -Velocidade' },
  { id: 'adamant', name: 'Adamant', effect: '+Ataque, -Atq. Esp.' },
  { id: 'naughty', name: 'Naughty', effect: '+Ataque, -Def. Esp.' },
  { id: 'bold', name: 'Bold', effect: '+Defesa, -Ataque' },
  { id: 'docile', name: 'Docile', effect: 'Neutra' },
  { id: 'relaxed', name: 'Relaxed', effect: '+Defesa, -Velocidade' },
  { id: 'impish', name: 'Impish', effect: '+Defesa, -Atq. Esp.' },
  { id: 'lax', name: 'Lax', effect: '+Defesa, -Def. Esp.' },
  { id: 'timid', name: 'Timid', effect: '+Velocidade, -Ataque' },
  { id: 'hasty', name: 'Hasty', effect: '+Velocidade, -Defesa' },
  { id: 'serious', name: 'Serious', effect: 'Neutra' },
  { id: 'jolly', name: 'Jolly', effect: '+Velocidade, -Atq. Esp.' },
  { id: 'naive', name: 'Naive', effect: '+Velocidade, -Def. Esp.' },
  { id: 'modest', name: 'Modest', effect: '+Atq. Esp., -Ataque' },
  { id: 'mild', name: 'Mild', effect: '+Atq. Esp., -Defesa' },
  { id: 'quiet', name: 'Quiet', effect: '+Atq. Esp., -Velocidade' },
  { id: 'bashful', name: 'Bashful', effect: 'Neutra' },
  { id: 'rash', name: 'Rash', effect: '+Atq. Esp., -Def. Esp.' },
  { id: 'calm', name: 'Calm', effect: '+Def. Esp., -Ataque' },
  { id: 'gentle', name: 'Gentle', effect: '+Def. Esp., -Defesa' },
  { id: 'sassy', name: 'Sassy', effect: '+Def. Esp., -Velocidade' },
  { id: 'careful', name: 'Careful', effect: '+Def. Esp., -Atq. Esp.' },
  { id: 'quirky', name: 'Quirky', effect: 'Neutra' },
];

export const BREEDING_ITEMS = [
  { id: 'none', name: 'Nenhum item', desc: 'Sem efeito adicional na herança.' },
  {
    id: 'everstone',
    name: 'Pedra Eterna',
    desc: 'Transmite a Natureza do portador (Esmeralda em diante).',
  },
  {
    id: 'destiny-knot',
    name: 'Laço do Destino',
    desc: 'Aumenta de 3 para 5 os IVs herdados dos pais (6ª Geração+).',
  },
  {
    id: 'power-weight',
    name: 'Peso Poderoso',
    stat: 'HP',
    desc: 'Garante a herança do IV de HP do portador (4ª Ger. Johto+).',
  },
  {
    id: 'power-bracer',
    name: 'Braçadeira Poderosa',
    stat: 'Attack',
    desc: 'Garante a herança do IV de Ataque do portador (4ª Ger. Johto+).',
  },
  {
    id: 'power-belt',
    name: 'Cinto Poderoso',
    stat: 'Defense',
    desc: 'Garante a herança do IV de Defesa do portador (4ª Ger. Johto+).',
  },
  {
    id: 'power-lens',
    name: 'Lente Poderosa',
    stat: 'Sp. Attack',
    desc: 'Garante a herança do IV de Atq. Esp. do portador (4ª Ger. Johto+).',
  },
  {
    id: 'power-band',
    name: 'Faixa Poderosa',
    stat: 'Sp. Defense',
    desc: 'Garante a herança do IV de Def. Esp. do portador (4ª Ger. Johto+).',
  },
  {
    id: 'power-anklet',
    name: 'Tornozeleira Poderosa',
    stat: 'Speed',
    desc: 'Garante a herança do IV de Velocidade do portador (4ª Ger. Johto+).',
  },
];

export const POKE_BALLS = [
  { id: 'poke-ball', name: 'Pokébola', sprite: 'poke-ball.png', inheritable: true },
  { id: 'great-ball', name: 'Grande Bola', sprite: 'great-ball.png', inheritable: true },
  { id: 'ultra-ball', name: 'Ultra Bola', sprite: 'ultra-ball.png', inheritable: true },
  { id: 'safari-ball', name: 'Bola Safari', sprite: 'safari-ball.png', inheritable: true },
  { id: 'master-ball', name: 'Bola Mestre', sprite: 'master-ball.png', inheritable: false },
];

export const ABILITY_NAMES_PT = {
  ...translations.abilities,
  'Arena Trap': 'Armadilha de Arena',
  'Battle Armor': 'Armadura de Batalha',
  Blaze: 'Chama',
  Chlorophyll: 'Clorofila',
  'Clear Body': 'Corpo Limpo',
  'Cloud Nine': 'Aclimatação',
  'Compound Eyes': 'Olhos Compostos',
  'Cute Charm': 'Charme Fofo',
  Damp: 'Umidade',
  'Early Bird': 'Madrugador',
  'Effect Spore': 'Esporo de Efeito',
  'Flame Body': 'Corpo de Chama',
  'Flash Fire': 'Absorve-Fogo',
  Guts: 'Determinação',
  'Hyper Cutter': 'Hipercorte',
  Illuminate: 'Iluminação',
  Immunity: 'Imunidade',
  'Inner Focus': 'Foco Interno',
  Insomnia: 'Insônia',
  Intimidate: 'Intimidação',
  'Keen Eye': 'Olhar Aguçado',
  Levitate: 'Levitação',
  'Lightning Rod': 'Para-Raios',
  Limber: 'Flexibilidade',
  'Liquid Ooze': 'Lodo Líquido',
  'Magnet Pull': 'Atração Magnética',
  'Natural Cure': 'Cura Natural',
  Oblivious: 'Desatento',
  Overgrow: 'Supercrescimento',
  'Own Tempo': 'Ritmo Próprio',
  Pickup: 'Coleta',
  'Poison Point': 'Ponto Venenoso',
  Pressure: 'Pressão',
  'Rock Head': 'Cabeça de Pedra',
  'Run Away': 'Fuga',
  'Sand Veil': 'Véu de Areia',
  'Serene Grace': 'Graça Serena',
  'Shed Skin': 'Troca de Pele',
  'Shell Armor': 'Armadura de Concha',
  'Shield Dust': 'Pó de Escudo',
  Soundproof: 'À Prova de Som',
  Static: 'Estática',
  Stench: 'Fedor',
  'Sticky Hold': 'Aderência',
  Sturdy: 'Robustez',
  Swarm: 'Enxame',
  'Swift Swim': 'Nado Rápido',
  Synchronize: 'Sincronismo',
  'Thick Fat': 'Gordura Espessa',
  Torrent: 'Torrente',
  Trace: 'Rastro',
  'Vital Spirit': 'Espírito Vital',
  'Volt Absorb': 'Absorve-Volts',
  'Water Absorb': 'Absorve-Água',
  'Water Veil': 'Véu de Água',
};

export const EGG_MOVE_NAMES_PT = {
  ...translations.eggMoves,
  AIR_CUTTER: 'Corte Aéreo',
  AMNESIA: 'Amnésia',
  ANCIENT_POWER: 'Poder Ancestral',
  AROMATHERAPY: 'Aromaterapia',
  ASSIST: 'Assistência',
  ASTONISH: 'Espanto',
  AURORA_BEAM: 'Raio Aurora',
  BARRIER: 'Barreira',
  BATON_PASS: 'Passar Bastão',
  BEAT_UP: 'Surra',
  BELLY_DRUM: 'Tambor de Barriga',
  BIDE: 'Pacificar',
  BITE: 'Mordida',
  BLOCK: 'Bloqueio',
  BODY_SLAM: 'Pancada Corporal',
  BUBBLE_BEAM: 'Raio de Bolhas',
  CHARGE: 'Carga',
  CHARM: 'Encanto',
  CONFUSE_RAY: 'Raio da Confusão',
  CONFUSION: 'Confusão',
  COUNTER: 'Contra-Ataque',
  CROSS_CHOP: 'Golpe Cruzado',
  CRUNCH: 'Mastigada',
  CRUSH_CLAW: 'Garra Esmagadora',
  CURSE: 'Maldição',
  DESTINY_BOND: 'Laço do Destino',
  DIG: 'Cavar',
  DISABLE: 'Desativar',
  DOUBLE_EDGE: 'Faca de Dois Gumes',
  DOUBLE_KICK: 'Chute Duplo',
  DOUBLE_SLAP: 'Tapa Duplo',
  DRAGON_BREATH: 'Sopro do Dragão',
  DRAGON_DANCE: 'Dança do Dragão',
  DRAGON_RAGE: 'Fúria do Dragão',
  ENCORE: 'Bis',
  ENDEAVOR: 'Esforço',
  ENDURE: 'Resistir',
  EXPLOSION: 'Explosão',
  FAINT_ATTACK: 'Ataque Dissimulado',
  FAKE_OUT: 'Surpresa',
  FAKE_TEARS: 'Lágrimas Falsas',
  FALSE_SWIPE: 'Falso Corte',
  FEATHER_DANCE: 'Dança de Penas',
  FIRE_PUNCH: 'Soco de Fogo',
  FIRE_SPIN: 'Redemoinho de Fogo',
  FISSURE: 'Fissura',
  FLAIL: 'Debater',
  FLAME_WHEEL: 'Roda de Fogo',
  FOCUS_ENERGY: 'Focar Energia',
  FORESIGHT: 'Previsão',
  FURY_ATTACK: 'Ataque de Fúria',
  FURY_SWIPES: 'Golpes de Fúria',
  FUTURE_SIGHT: 'Visão do Futuro',
  GIGA_DRAIN: 'Gigadreno',
  GRASS_WHISTLE: 'Apito de Grama',
  GRUDGE: 'Rancor',
  GUST: ' lufada de Vento'.trim().replace(/^l/, 'L'),
  HAZE: 'Névoa Negra',
  HEAL_BELL: 'Sino de Cura',
  HEAT_WAVE: 'Onda de Calor',
  HELPING_HAND: 'Mão Amiga',
  HI_JUMP_KICK: 'Super Chute Pulo',
  HORN_DRILL: 'Chifre Broca',
  HOWL: 'Uivo',
  HYDRO_PUMP: 'Hidrobomba',
  HYPNOSIS: 'Hipnose',
  ICE_BALL: 'Bola de Gelo',
  ICE_PUNCH: 'Soco de Gelo',
  ICICLE_SPEAR: 'Lança de Gelo',
  IMPRISON: 'Aprisionar',
  INGRAIN: 'Enraizar',
  KARATE_CHOP: 'Golpe de Karatê',
  KNOCK_OFF: 'Derrubar',
  LEECH_LIFE: 'Suga-Vida',
  LEECH_SEED: 'Semente Sanguessuga',
  LICK: 'Lambida',
  LIGHT_SCREEN: 'Tela de Luz',
  MACH_PUNCH: 'Soco Rápido',
  MAGICAL_LEAF: 'Folha Mágica',
  MAGNITUDE: 'Magnitude',
  MEAN_LOOK: 'Olhar Malvado',
  MEDITATE: 'Meditar',
  MEGA_DRAIN: 'Megadreno',
  MEGA_PUNCH: 'Megassoco',
  METAL_CLAW: 'Garra de Metal',
  METRONOME: 'Metrônomo',
  MIMIC: 'Mímica',
  MIND_READER: 'Leitor de Mentes',
  MIRROR_COAT: 'Manto Espelho',
  MIRROR_MOVE: 'Movimento Espelho',
  MIST: 'Neblina',
  MOONLIGHT: 'Luz do Luar',
  MUD_SPORT: 'Esporte de Lama',
  NATURE_POWER: 'Poder da Natureza',
  OCTAZOOKA: 'Octazuca',
  OUTRAGE: 'Ultraje',
  PAIN_SPLIT: 'Dividir Dor',
  PERISH_SONG: 'Canto Mortal',
  PETAL_DANCE: 'Dança das Pétalas',
  POISON_FANG: 'Presa Venenosa',
  PRESENT: 'Presente',
  PSYBEAM: 'Feixe Psíquico',
  PSYCHIC: 'Psíquico',
  PSYCH_UP: 'Autossugestão',
  PSYWAVE: 'Onda Psíquica',
  PURSUIT: 'Perseguição',
  QUICK_ATTACK: 'Ataque Rápido',
  RAPID_SPIN: 'Giro Rápido',
  RAZOR_LEAF: 'Folha Navalha',
  RAZOR_WIND: 'Vento Cortante',
  REFLECT: 'Refletir',
  REFRESH: 'Refrescar',
  REVENGE: 'Vingança',
  REVERSAL: 'Reversão',
  ROCK_SLIDE: 'Deslizamento de Rochas',
  ROLE_PLAY: 'Interpretação',
  ROLLING_KICK: 'Chute Giratório',
  SAFEGUARD: 'Salvaguarda',
  SCARY_FACE: 'Cara Assustadora',
  SCREECH: 'Guincho',
  SHADOW_PUNCH: 'Soco das Sombras',
  SIGNAL_BEAM: 'Raio Sinalizador',
  SILVER_WIND: 'Vento Prateado',
  SKULL_BASH: 'Quebra-Crânio',
  SKY_ATTACK: 'Ataque do Céu',
  SLAM: 'Batida',
  SLEEP_TALK: 'Falar Dormindo',
  SMELLING_SALT: 'Sal de Cheiro',
  SNORE: 'Ronco',
  SPIKES: 'Espinhos',
  SPITE: 'Rancor Sombrio',
  SPLASH: 'Borrifada',
  STEEL_WING: 'Asa de Aço',
  STOMP: 'Pisotear',
  SUBSTITUTE: 'Substituto',
  SUPERSONIC: 'Supersônico',
  SWAGGER: 'Valentia',
  SWEET_SCENT: 'Doce Aroma',
  SWORDS_DANCE: 'Dança das Espadas',
  SYNTHESIS: 'Fotossíntese',
  TAKE_DOWN: 'Investida Brusca',
  THRASH: 'Espancar',
  THUNDER_PUNCH: 'Soco Trovoada',
  TICKLE: 'Cócegas',
  TRICK: 'Truque',
  TRI_ATTACK: 'Tri-Ataque',
  UPROAR: 'Alvoroço',
  WATER_SPORT: 'Esporte Aquático',
  WHIRLWIND: 'Redemoinho',
  WILL_O_WISP: 'Fogo-Fátuo',
  WISH: 'Desejo',
  YAWN: 'Bocejo',
};

export const normalizeBreedingSearch = (value) =>
  String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

export function translateAbility(name) {
  return ABILITY_NAMES_PT[name] || name;
}

export function translateEggMove(code) {
  return EGG_MOVE_NAMES_PT[code] || code;
}

const genderByRate = {
  '-1': 'genderless',
  0: 'male_only',
  1: 'f12_5',
  2: 'f25',
  4: 'f50',
  6: 'f75',
  7: 'f87_5',
  8: 'female_only',
};
const breedingData = { ...nationalBreedingMap, ...kantoBreedingMap };
const hiddenSuffix = ' (Hidden Ability)';

export function buildBreedingCatalogue(list = pokemon, meta = breedingData) {
  const byId = new Map(list.map((p) => [p.id, p]));
  // A raiz pode ser de outra geração (ex.: Pikachu → Pichu, Sylveon → Eevee).
  function rootId(p) {
    const prev = byId.get(Number(p.evolution?.prev?.[0]));
    return prev ? rootId(prev) : (meta[p.id]?.baseSpeciesId ?? p.id);
  }
  return list.map((p) => {
    const b = meta[p.id];
    const gender = b?.gender || genderByRate[genderData[p.id]?.[0]];
    if (!b || !GENDER_INFO[gender])
      throw new Error(`Metadados de criação ausentes para #${p.id} ${p.name}`);
    const abilities = p.abilities.filter((name) => !name.endsWith(hiddenSuffix));
    const hidden = p.abilities.find((name) => name.endsWith(hiddenSuffix));
    const baseSpeciesId = rootId(p);
    const eggMoves = b.eggMoves.length ? b.eggMoves : meta[baseSpeciesId].eggMoves;
    return {
      id: p.id,
      name: p.name,
      types: p.types,
      abilities,
      abilitiesPt: abilities.map(translateAbility),
      hiddenAbilityPt: hidden ? translateAbility(hidden.slice(0, -hiddenSuffix.length)) : null,
      eggGroups: b.eggGroups,
      eggGroupLabels: b.eggGroups.map((g) => EGG_GROUP_NAMES[g]),
      eggCycles: b.eggCycles,
      gender,
      genderInfo: GENDER_INFO[gender],
      baseSpeciesId,
      eggMoves,
      eggMovesPt: eggMoves.map(translateEggMove),
    };
  });
}

export const breedingCatalogue = buildBreedingCatalogue();
const catalogueById = new Map(breedingCatalogue.map((p) => [p.id, p]));

export function defaultParentConfig() {
  return {
    ivs: { HP: 31, Attack: 31, Defense: 31, 'Sp. Attack': 31, 'Sp. Defense': 31, Speed: 31 },
    item: 'none',
    nature: 'adamant',
    abilitySlot: '0',
    ball: 'poke-ball',
    shinyParent: false,
  };
}

function getGeneration(genId) {
  return GENERATIONS.find((g) => g.id === genId) || GENERATIONS[0];
}

export function filterBreedingPokemon(catalogue, { query = '', eggGroup = 'all' } = {}) {
  const search = normalizeSearch(query);
  const groupQuery = normalizeBreedingSearch(query);
  return catalogue.filter((p) => {
    if (eggGroup !== 'all' && !p.eggGroups.includes(eggGroup)) return false;
    return (
      matchesPokemon(p, search) ||
      (groupQuery &&
        !/^#?\d+$/.test(search) &&
        normalizeBreedingSearch(p.eggGroupLabels.join(' ')).includes(groupQuery))
    );
  });
}

// Até a 8ª geração estes bebês só nascem com incenso. O simulador não equipa incensos.
const withoutIncense = {
  298: 183,
  360: 202,
  406: 315,
  433: 358,
  438: 185,
  439: 122,
  440: 113,
  446: 143,
  458: 226,
};

function resolveOffspringList(speciesDeterminer, gen, byId) {
  const { id, baseSpeciesId } = speciesDeterminer;
  const pair = (a, b) => [a, b].map((pid) => ({ pokemon: byId.get(pid), chance: 50 }));
  if (id === 29 || (baseSpeciesId === 32 && gen.num >= 5)) return pair(29, 32);
  if (id === 314 || (id === 313 && gen.num >= 5)) return pair(314, 313);
  // Manaphy com Ditto sempre produz Phione.
  let child = id === 490 ? 489 : baseSpeciesId;
  if (gen.num < 9 && withoutIncense[child]) child = withoutIncense[child];
  return [{ pokemon: byId.get(child), chance: 100 }];
}

function computeDayCareRate(parentA, parentB, compatible, differentOT) {
  if (!compatible) {
    return {
      tier: 'Incompatíveis',
      chancePerCycle: 0,
      quote: '“Os dois preferem brincar com outros Pokémon do que um com o outro.”',
    };
  }
  const sameSpecies = parentA.id === parentB.id;
  if (sameSpecies && differentOT) {
    return {
      tier: 'Muito compatíveis',
      chancePerCycle: 70,
      quote: '“Os dois parecem se dar muito bem!”',
    };
  }
  if (sameSpecies || differentOT) {
    return {
      tier: 'Compatíveis',
      chancePerCycle: 50,
      quote: '“Os dois parecem se dar bem.”',
    };
  }
  return {
    tier: 'Pouco compatíveis',
    chancePerCycle: 20,
    quote: '“Os dois realmente não parecem gostar muito um do outro.”',
  };
}

export function calculateIvOdds(configA, configB, gen) {
  if (gen.num === 2) {
    // Gen 2 uses DVs (0-15)
    const defMax = configA.ivs.Defense >= 15 || configB.ivs.Defense >= 15;
    const spMax = configA.ivs['Sp. Attack'] >= 15 || configB.ivs['Sp. Attack'] >= 15;
    const perStat = {
      HP: defMax && spMax ? 12.5 : 6.25,
      Attack: 6.25,
      Defense: defMax ? 50 : 6.25,
      'Sp. Attack': spMax ? 25 : 6.25,
      'Sp. Defense': spMax ? 25 : 6.25,
      Speed: 6.25,
    };
    return {
      isGen2Dv: true,
      inheritedCount: 2,
      maxValue: 15,
      prob6Perfect: (1 / 16) * (defMax ? 0.5 : 1 / 16) * (spMax ? 0.25 : 1 / 16) * (1 / 16),
      prob5PlusPerfect: 0.012,
      perStatPerfect: perStat,
      note: 'A 2ª Geração utiliza DVs (0–15): a Defesa é herdada e o atributo Especial tem 50% de chance de passar.',
    };
  }

  const hasDestinyKnot =
    gen.destinyKnotWorks && (configA.item === 'destiny-knot' || configB.item === 'destiny-knot');
  const inheritedCount = hasDestinyKnot ? 5 : 3;

  const powerItemA = gen.powerItemsWork
    ? BREEDING_ITEMS.find((i) => i.id === configA.item)?.stat || null
    : null;
  const powerItemB = gen.powerItemsWork
    ? BREEDING_ITEMS.find((i) => i.id === configB.item)?.stat || null
    : null;

  const is31A = STAT_KEYS.map((k) => Number(configA.ivs[k]) >= 31);
  const is31B = STAT_KEYS.map((k) => Number(configB.ivs[k]) >= 31);

  // Distribution of exact count of 31-IV stats: dist[0..6]
  const dist = [0, 0, 0, 0, 0, 0, 0];
  const statPerfectProb = [0, 0, 0, 0, 0, 0];

  function accumulateScenario(weight, statProbs) {
    // DP for number of 31s across 6 independent stats in this scenario
    let dp = [1, 0, 0, 0, 0, 0, 0];
    for (let s = 0; s < 6; s++) {
      const p = statProbs[s];
      statPerfectProb[s] += weight * p;
      const next = [0, 0, 0, 0, 0, 0, 0];
      for (let c = 0; c <= s; c++) {
        next[c] += dp[c] * (1 - p);
        next[c + 1] += dp[c] * p;
      }
      dp = next;
    }
    for (let c = 0; c <= 6; c++) dist[c] += weight * dp[c];
  }

  function subsetsOfSize(arr, k) {
    const out = [];
    function rec(start, cur) {
      if (cur.length === k) {
        out.push([...cur]);
        return;
      }
      for (let i = start; i < arr.length; i++) {
        cur.push(arr[i]);
        rec(i + 1, cur);
        cur.pop();
      }
    }
    rec(0, []);
    return out;
  }

  if (gen.overlapIvs && !powerItemA && !powerItemB) {
    // Exact 6^3 * 2^3 = 1,728 states for Gen 3 / Gen 4 DPPt overlapping picks
    const total = 216;
    for (let s1 = 0; s1 < 6; s1++) {
      for (let s2 = 0; s2 < 6; s2++) {
        for (let s3 = 0; s3 < 6; s3++) {
          const picked = new Set([s1, s2, s3]);
          const probs = STAT_KEYS.map((_, idx) =>
            picked.has(idx) ? 0.5 * Number(is31A[idx]) + 0.5 * Number(is31B[idx]) : 1 / 32,
          );
          accumulateScenario(1 / total, probs);
        }
      }
    }
  } else {
    const powerBranches = [];
    if (powerItemA && powerItemB) {
      powerBranches.push({ weight: 0.5, forcedIdx: STAT_KEYS.indexOf(powerItemA), from: 'A' });
      powerBranches.push({ weight: 0.5, forcedIdx: STAT_KEYS.indexOf(powerItemB), from: 'B' });
    } else if (powerItemA) {
      powerBranches.push({ weight: 1, forcedIdx: STAT_KEYS.indexOf(powerItemA), from: 'A' });
    } else if (powerItemB) {
      powerBranches.push({ weight: 1, forcedIdx: STAT_KEYS.indexOf(powerItemB), from: 'B' });
    } else {
      powerBranches.push({ weight: 1, forcedIdx: -1, from: null });
    }

    for (const branch of powerBranches) {
      const pool = [0, 1, 2, 3, 4, 5].filter((idx) => idx !== branch.forcedIdx);
      const chooseK = branch.forcedIdx >= 0 ? inheritedCount - 1 : inheritedCount;
      const combos = subsetsOfSize(pool, chooseK);
      const w = branch.weight / combos.length;
      for (const combo of combos) {
        const chosen = new Set(combo);
        const probs = STAT_KEYS.map((_, idx) => {
          if (idx === branch.forcedIdx) {
            return branch.from === 'A' ? Number(is31A[idx]) : Number(is31B[idx]);
          }
          if (chosen.has(idx)) {
            return 0.5 * Number(is31A[idx]) + 0.5 * Number(is31B[idx]);
          }
          return 1 / 32;
        });
        accumulateScenario(w, probs);
      }
    }
  }

  const perStatPerfect = {};
  STAT_KEYS.forEach((k, idx) => {
    perStatPerfect[k] = +(statPerfectProb[idx] * 100).toFixed(2);
  });

  const warnings = [];
  if (
    !gen.destinyKnotWorks &&
    (configA.item === 'destiny-knot' || configB.item === 'destiny-knot')
  ) {
    warnings.push('O Laço do Destino só passa a transmitir 5 IVs a partir da 6ª Geração.');
  }
  if (
    !gen.powerItemsWork &&
    (BREEDING_ITEMS.find((i) => i.id === configA.item)?.stat ||
      BREEDING_ITEMS.find((i) => i.id === configB.item)?.stat)
  ) {
    warnings.push('Os Itens Poderosos só garantem IVs na criação a partir da 4ª Geração (Johto).');
  }

  return {
    isGen2Dv: false,
    inheritedCount,
    maxValue: 31,
    hasDestinyKnot,
    overlapBug: Boolean(gen.overlapIvs && !powerItemA && !powerItemB),
    prob6Perfect: dist[6],
    prob5PlusPerfect: dist[5] + dist[6],
    perStatPerfect,
    warnings,
  };
}

export function calculateShinyOdds(gen, { masuda = false, shinyCharm = false, configA, configB }) {
  if (gen.num === 2) {
    const anyShiny = Boolean(configA?.shinyParent || configB?.shinyParent);
    if (anyShiny) {
      return {
        numerator: 1,
        denominator: 64,
        probability: 1 / 64,
        label: '1 / 64',
        note: 'Na 2ª Geração, cruzar com um parceiro Brilhante eleva a chance até 1 em 64.',
      };
    }
    return {
      numerator: 1,
      denominator: 8192,
      probability: 1 / 8192,
      label: '1 / 8.192',
      note: 'Taxa base de Brilhante da 2ª à 5ª Geração.',
    };
  }

  const extraMasuda = masuda ? gen.masudaRolls : 0;
  const extraCharm = shinyCharm && gen.shinyCharmWorks ? 2 : 0;
  const bonusRolls = extraMasuda + extraCharm;
  const totalRolls = gen.skipBaseRollOnBonus && bonusRolls > 0 ? bonusRolls : 1 + bonusRolls;
  const probability = totalRolls / gen.baseShinyDenom;
  const approxDenom = Math.round(1 / probability);

  const notes = [];
  if (masuda && gen.masudaRolls === 0) {
    notes.push('O Método Masuda só existe a partir da 4ª Geração.');
  }
  if (shinyCharm && !gen.shinyCharmWorks) {
    notes.push('O Amuleto Brilhante só existe a partir da 5ª Geração (Unova II).');
  }

  return {
    numerator: totalRolls,
    denominator: gen.baseShinyDenom,
    approxDenom,
    probability,
    label:
      totalRolls === 1
        ? `1 / ${gen.baseShinyDenom.toLocaleString('pt-BR')}`
        : `~1 / ${approxDenom.toLocaleString('pt-BR')}`,
    notes,
  };
}

export function calculateNatureOdds(
  gen,
  { configA, configB, femaleSlot, hasDitto, dittoSlot, masuda = false },
) {
  if (gen.num === 2) {
    return {
      inherited: false,
      chancePct: 0,
      summary: 'A 2ª Geração ainda não possui o sistema de Naturezas.',
    };
  }

  const everA = configA.item === 'everstone';
  const everB = configB.item === 'everstone';
  const natA = NATURES.find((n) => n.id === configA.nature) || NATURES[0];
  const natB = NATURES.find((n) => n.id === configB.nature) || NATURES[0];

  if (gen.everstoneMode === 'none') {
    return {
      inherited: false,
      chancePct: 4,
      summary:
        everA || everB
          ? 'Aleatória (1/25 · 4% cada) — a Pedra Eterna só herda Natureza a partir de Esmeralda.'
          : 'Aleatória (1/25 · 4% para cada uma das 25 Naturezas).',
    };
  }

  if (
    masuda &&
    (gen.everstoneMode === 'female_or_ditto_50_no_masuda' ||
      gen.everstoneMode === 'either_50_no_masuda')
  ) {
    return {
      inherited: false,
      chancePct: 4,
      summary:
        'Aleatória (4% cada) — na 4ª Geração, a Pedra Eterna não funciona em conjunto com o Método Masuda.',
    };
  }

  if (
    gen.everstoneMode === 'female_or_ditto_50' ||
    gen.everstoneMode === 'female_or_ditto_50_no_masuda'
  ) {
    const eligibleSlot = hasDitto ? dittoSlot : femaleSlot;
    const holder = eligibleSlot === 'A' ? (everA ? natA : null) : everB ? natB : null;
    if (holder) {
      return {
        inherited: true,
        chancePct: 50,
        summary: `50% de chance de herdar ${holder.name} (${holder.effect}) via Pedra Eterna.`,
      };
    }
    return {
      inherited: false,
      chancePct: 4,
      summary:
        everA || everB
          ? 'Aleatória (4%) — nesta geração, apenas a fêmea ou o Ditto transmite Natureza com Pedra Eterna.'
          : 'Aleatória (1/25 · 4% para cada Natureza).',
    };
  }

  if (gen.everstoneMode === 'either_50') {
    if (everA && everB) {
      return {
        inherited: true,
        chancePct: 50,
        summary: `50% de chance total de herança dividida entre ${natA.name} e ${natB.name}.`,
      };
    }
    if (everA || everB) {
      const holder = everA ? natA : natB;
      return {
        inherited: true,
        chancePct: 50,
        summary: `50% de chance de herdar ${holder.name} (${holder.effect}).`,
      };
    }
    return { inherited: false, chancePct: 4, summary: 'Aleatória (1/25 · 4% para cada Natureza).' };
  }

  // either_100 (B2W2 - Gen 9)
  if (everA && everB) {
    return {
      inherited: true,
      chancePct: 100,
      summary: `50% ${natA.name} (${natA.effect}) · 50% ${natB.name} (${natB.effect}).`,
    };
  }
  if (everA || everB) {
    const holder = everA ? natA : natB;
    return {
      inherited: true,
      chancePct: 100,
      summary: `100% garantida: ${holder.name} (${holder.effect}).`,
    };
  }
  return { inherited: false, chancePct: 4, summary: 'Aleatória (1/25 · 4% para cada Natureza).' };
}

export function calculateAbilityOdds(
  gen,
  { speciesDeterminer, determinerConfig, hasDitto, primaryOffspring },
) {
  if (gen.num === 2) {
    return { summary: 'A 2ª Geração não possui habilidades de Pokémon.' };
  }
  const abilities = primaryOffspring.abilitiesPt;
  const singleAbility = abilities.length <= 1;

  if (gen.haMode === 'none') {
    return {
      summary: singleAbility
        ? `100% ${abilities[0]} (única habilidade natural da espécie).`
        : `50% ${abilities[0]} · 50% ${abilities[1]} (sorteada entre as habilidades naturais).`,
    };
  }

  const slot = determinerConfig.abilitySlot;
  if (slot === 'ha') {
    if (hasDitto && (gen.haMode === 'female_60' || gen.haMode === 'female_80')) {
      return {
        summary:
          '0% Habilidade Oculta — na 5ª Geração, a Habilidade Oculta não é transmitida ao cruzar com Ditto.',
      };
    }
    const haPct = gen.haMode === 'female_80' ? 80 : 60;
    const remPct = 100 - haPct;
    return {
      summary: singleAbility
        ? `${haPct}% Habilidade Oculta · ${remPct}% ${abilities[0]}.`
        : `${haPct}% Habilidade Oculta · ${remPct / 2}% ${abilities[0]} · ${remPct / 2}% ${abilities[1]}.`,
    };
  }

  if (gen.num >= 6) {
    if (singleAbility) {
      return { summary: `100% ${abilities[0]} (espécie com apenas 1 habilidade regular).` };
    }
    const chosenIdx = slot === '1' ? 1 : 0;
    const otherIdx = chosenIdx === 0 ? 1 : 0;
    return {
      summary: `80% ${abilities[chosenIdx]} (habilidade de ${speciesDeterminer.name}) · 20% ${abilities[otherIdx]}.`,
    };
  }

  // Gen 5 regular ability
  return {
    summary: singleAbility
      ? `100% ${abilities[0]}.`
      : `80% habilidade da mãe · 20% outra habilidade regular (${abilities.join(' / ')}).`,
  };
}

export function calculateBallOdds(
  gen,
  { parentA, parentB, configA, configB, femaleSlot, hasDitto, dittoSlot },
) {
  const stdBall = POKE_BALLS[0];
  if (gen.ballMode === 'none') {
    return {
      balls: [],
      summary: 'A 2ª Geração não registra a Pokébola de origem do ovo.',
    };
  }
  if (gen.ballMode === 'standard') {
    return {
      balls: [{ ball: stdBall, chance: 100 }],
      summary: '100% Pokébola padrão (da 3ª à 5ª Geração, todo ovo nasce em Pokébola comum).',
    };
  }

  const resolveBall = (ballId) => {
    const found = POKE_BALLS.find((b) => b.id === ballId) || stdBall;
    return found.inheritable ? found : stdBall;
  };

  if (gen.ballMode === 'female_only') {
    if (hasDitto) {
      const nonDitto = dittoSlot === 'A' ? parentB : parentA;
      const nonDittoCfg = dittoSlot === 'A' ? configB : configA;
      if (nonDitto.gender === 'male_only' || nonDitto.gender === 'genderless') {
        return {
          balls: [{ ball: stdBall, chance: 100 }],
          summary:
            '100% Pokébola padrão (na 6ª Geração, machos e sem gênero com Ditto usam Pokébola).',
        };
      }
      const b = resolveBall(nonDittoCfg.ball);
      return {
        balls: [{ ball: b, chance: 100 }],
        summary: `100% ${b.name}${nonDittoCfg.ball === 'master-ball' ? ' (Bola Mestre não é herdável)' : ''}.`,
      };
    }
    const femCfg = femaleSlot === 'A' ? configA : configB;
    const b = resolveBall(femCfg.ball);
    return {
      balls: [{ ball: b, chance: 100 }],
      summary: `100% ${b.name} (herdada da mãe).`,
    };
  }

  // Gen 7+
  if (hasDitto) {
    const nonDittoCfg = dittoSlot === 'A' ? configB : configA;
    const b = resolveBall(nonDittoCfg.ball);
    return {
      balls: [{ ball: b, chance: 100 }],
      summary: `100% ${b.name}${nonDittoCfg.ball === 'master-ball' ? ' (Bola Mestre reverte para Pokébola)' : ' (herdada do parceiro não-Ditto)'}.`,
    };
  }

  if (parentA.baseSpeciesId === parentB.baseSpeciesId && parentA.id === parentB.id) {
    const bA = resolveBall(configA.ball);
    const bB = resolveBall(configB.ball);
    if (bA.id === bB.id) {
      return {
        balls: [{ ball: bA, chance: 100 }],
        summary: `100% ${bA.name} (ambos os pais da mesma espécie).`,
      };
    }
    return {
      balls: [
        { ball: bA, chance: 50 },
        { ball: bB, chance: 50 },
      ],
      summary: `50% ${bA.name} · 50% ${bB.name} (pais da mesma espécie na 7ª Geração+).`,
    };
  }

  const femCfg = femaleSlot === 'A' ? configA : configB;
  const b = resolveBall(femCfg.ball);
  return {
    balls: [{ ball: b, chance: 100 }],
    summary: `100% ${b.name} (herdada da fêmea).`,
  };
}

export function evaluateBreeding({
  parentAId,
  parentBId,
  generationId = 'gen3-frlg',
  femaleSlot = 'A',
  differentOT = false,
  masuda = false,
  shinyCharm = false,
  flameBody = false,
  configA = defaultParentConfig(),
  configB = defaultParentConfig(),
  catalogue = breedingCatalogue,
}) {
  const byId =
    catalogue === breedingCatalogue ? catalogueById : new Map(catalogue.map((p) => [p.id, p]));
  const parentA = byId.get(Number(parentAId)) || null;
  const parentB = byId.get(Number(parentBId)) || null;
  const gen = getGeneration(generationId);

  if (!parentA || !parentB) {
    return { ready: false, generation: gen, parentA, parentB };
  }

  const aUndiscovered = parentA.eggGroups.includes('undiscovered');
  const bUndiscovered = parentB.eggGroups.includes('undiscovered');

  // Check undiscovered first
  if (aUndiscovered || bUndiscovered) {
    const blockedNames = [aUndiscovered ? parentA.name : null, bUndiscovered ? parentB.name : null]
      .filter(Boolean)
      .join(' e ');
    const nidoHint =
      [30, 31].includes(parentA.id) || [30, 31].includes(parentB.id)
        ? ' Curiosidade clássica de Kanto: Nidorina e Nidoqueen pertencem ao grupo Sem Ovos Descobertos — use Nidoran♀ ou Nidoran♂/Nidorino/Nidoking!'
        : '';
    return {
      ready: true,
      compatible: false,
      generation: gen,
      parentA,
      parentB,
      sharedGroups: [],
      reason: `${blockedNames} pertence ao grupo Sem Ovos Descobertos e não pode reproduzir na creche (nem mesmo com Ditto).${nidoHint}`,
      dayCare: computeDayCareRate(parentA, parentB, false, differentOT),
    };
  }

  // Ditto + Ditto
  if (parentA.id === 132 && parentB.id === 132) {
    return {
      ready: true,
      compatible: false,
      generation: gen,
      parentA,
      parentB,
      sharedGroups: [],
      reason: 'Dois Ditto não produzem ovos juntos. Combine Ditto com outro Pokémon reproduzível.',
      dayCare: computeDayCareRate(parentA, parentB, false, differentOT),
    };
  }

  const hasDitto = parentA.id === 132 || parentB.id === 132;
  const dittoSlot = parentA.id === 132 ? 'A' : parentB.id === 132 ? 'B' : null;

  if (!hasDitto) {
    if (parentA.genderInfo.genderless || parentB.genderInfo.genderless) {
      const gName = parentA.genderInfo.genderless ? parentA.name : parentB.name;
      return {
        ready: true,
        compatible: false,
        generation: gen,
        parentA,
        parentB,
        sharedGroups: [],
        reason: `${gName} não possui gênero e só consegue cruzar diretamente com Ditto.`,
        dayCare: computeDayCareRate(parentA, parentB, false, differentOT),
      };
    }

    if (parentA.gender === 'male_only' && parentB.gender === 'male_only') {
      return {
        ready: true,
        compatible: false,
        generation: gen,
        parentA,
        parentB,
        sharedGroups: [],
        reason: `${parentA.name} e ${parentB.name} são espécies 100% machos (♂) e não podem formar um casal sem Ditto.`,
        dayCare: computeDayCareRate(parentA, parentB, false, differentOT),
      };
    }

    if (parentA.gender === 'female_only' && parentB.gender === 'female_only') {
      return {
        ready: true,
        compatible: false,
        generation: gen,
        parentA,
        parentB,
        sharedGroups: [],
        reason: `${parentA.name} e ${parentB.name} são espécies 100% fêmeas (♀) e precisam de um parceiro macho ou Ditto.`,
        dayCare: computeDayCareRate(parentA, parentB, false, differentOT),
      };
    }
  }

  const sharedGroups = hasDitto
    ? ['ditto']
    : parentA.eggGroups.filter((g) => parentB.eggGroups.includes(g));

  if (!sharedGroups.length) {
    return {
      ready: true,
      compatible: false,
      generation: gen,
      parentA,
      parentB,
      sharedGroups: [],
      reason: `${parentA.name} (${parentA.eggGroupLabels.join(' / ')}) e ${parentB.name} (${parentB.eggGroupLabels.join(' / ')}) não possuem nenhum grupo de ovos em comum. Veja abaixo os caminhos de criação em cadeia!`,
      dayCare: computeDayCareRate(parentA, parentB, false, differentOT),
    };
  }

  // Determine female / species-determining parent
  let canChooseFemale = false;
  let effectiveFemaleSlot = femaleSlot === 'B' ? 'B' : 'A';
  let speciesDeterminer;
  let determinerConfig;

  if (hasDitto) {
    speciesDeterminer = dittoSlot === 'A' ? parentB : parentA;
    determinerConfig = dittoSlot === 'A' ? configB : configA;
    effectiveFemaleSlot = dittoSlot === 'A' ? 'B' : 'A';
  } else {
    const aCanF_bCanM = parentA.genderInfo.canBeFemale && parentB.genderInfo.canBeMale;
    const bCanF_aCanM = parentB.genderInfo.canBeFemale && parentA.genderInfo.canBeMale;
    if (aCanF_bCanM && bCanF_aCanM) {
      canChooseFemale = true;
    } else if (aCanF_bCanM) {
      effectiveFemaleSlot = 'A';
    } else {
      effectiveFemaleSlot = 'B';
    }
    speciesDeterminer = effectiveFemaleSlot === 'A' ? parentA : parentB;
    determinerConfig = effectiveFemaleSlot === 'A' ? configA : configB;
  }

  const offspring = resolveOffspringList(speciesDeterminer, gen, byId);
  const primaryOffspring = offspring[0].pokemon;

  const baseCycles = primaryOffspring.eggCycles;
  const effectiveCycles = flameBody && gen.flameBodyWorks ? Math.ceil(baseCycles / 2) : baseCycles;
  const totalCyclesApplied = gen.addOneCycle ? effectiveCycles + 1 : effectiveCycles;
  const hatchSteps = totalCyclesApplied * gen.stepsPerCycle;
  const flameBodyIgnored = Boolean(flameBody && !gen.flameBodyWorks);

  const ivOdds = calculateIvOdds(configA, configB, gen);
  const shinyOdds = calculateShinyOdds(gen, { masuda, shinyCharm, configA, configB });
  const natureOdds = calculateNatureOdds(gen, {
    configA,
    configB,
    femaleSlot: effectiveFemaleSlot,
    hasDitto,
    dittoSlot,
    masuda,
  });
  const abilityOdds = calculateAbilityOdds(gen, {
    speciesDeterminer,
    determinerConfig,
    hasDitto,
    primaryOffspring,
  });
  const ballOdds = calculateBallOdds(gen, {
    parentA,
    parentB,
    configA,
    configB,
    femaleSlot: effectiveFemaleSlot,
    hasDitto,
    dittoSlot,
  });

  return {
    ready: true,
    compatible: true,
    viaDitto: hasDitto,
    dittoSlot,
    canChooseFemale,
    femaleSlot: effectiveFemaleSlot,
    speciesDeterminer,
    generation: gen,
    parentA,
    parentB,
    sharedGroups,
    sharedGroupLabels: hasDitto
      ? ['Parceiro Universal (Ditto)']
      : sharedGroups.map((g) => EGG_GROUP_NAMES[g]),
    reason: hasDitto
      ? `Compatíveis via Ditto! A espécie do ovo segue ${speciesDeterminer.name}.`
      : `Compatíveis diretamente pelo${sharedGroups.length > 1 ? 's grupos' : ' grupo'} de ovos ${sharedGroups.map((g) => EGG_GROUP_NAMES[g]).join(' e ')}.`,
    dayCare: computeDayCareRate(parentA, parentB, true, differentOT),
    offspring,
    primaryOffspring,
    hatch: {
      baseCycles,
      effectiveCycles,
      stepsPerCycle: gen.stepsPerCycle,
      steps: hatchSteps,
      flameBodyApplied: Boolean(flameBody && gen.flameBodyWorks),
      flameBodyIgnored,
    },
    ivOdds,
    shinyOdds,
    natureOdds,
    abilityOdds,
    ballOdds,
  };
}

export function findBreedingPaths(parentAId, parentBId, catalogue = breedingCatalogue) {
  const byId =
    catalogue === breedingCatalogue ? catalogueById : new Map(catalogue.map((p) => [p.id, p]));
  const a = byId.get(Number(parentAId));
  const b = byId.get(Number(parentBId));
  if (!a || !b) return { direct: false, paths: [], reason: null };

  if (a.eggGroups.includes('undiscovered') || b.eggGroups.includes('undiscovered')) {
    return {
      direct: false,
      paths: [],
      reason: 'Pokémon do grupo Sem Ovos Descobertos não possuem caminhos de criação.',
    };
  }

  if (a.id === 132 || b.id === 132) {
    if (a.id === 132 && b.id === 132) {
      return { direct: false, paths: [], reason: 'Dois Ditto não podem cruzar entre si.' };
    }
    return {
      direct: true,
      hops: 0,
      paths: [
        {
          hops: 0,
          nodes: [a, b],
          groups: ['ditto'],
        },
      ],
      reason: null,
    };
  }

  if (a.genderInfo.genderless || b.genderInfo.genderless) {
    return {
      direct: false,
      paths: [],
      reason:
        'Espécies sem gênero só reproduzem diretamente com Ditto e não formam cadeias de grupos de ovos.',
    };
  }

  const directGroups = a.eggGroups.filter((g) => b.eggGroups.includes(g));
  const canPairDirectly =
    (a.genderInfo.canBeMale && b.genderInfo.canBeFemale) ||
    (a.genderInfo.canBeFemale && b.genderInfo.canBeMale);

  if (directGroups.length > 0 && canPairDirectly) {
    return {
      direct: true,
      hops: 0,
      paths: [
        {
          hops: 0,
          nodes: [a, b],
          groups: directGroups,
        },
      ],
      reason: null,
    };
  }

  // Bridge candidates: evolutionary base representatives that have 2 egg groups (or can bridge genders)
  // and can hatch both Female (to receive from previous male) and Male (to pass to next female).
  // Note: Nidoran♀ (29) is special because its eggs hatch into Nidoran♂ (32) as well!
  const seenFamilies = new Set();
  const bridges = [];
  for (const p of catalogue) {
    if (p.id === a.id || p.id === b.id) continue;
    if (p.eggGroups.includes('undiscovered') || p.eggGroups.includes('ditto')) continue;
    const canBridge = (p.genderInfo.canBeFemale && p.genderInfo.canBeMale) || p.id === 29;
    if (!canBridge) continue;
    const famKey = `${p.baseSpeciesId}-${p.eggGroups.join(',')}`;
    if (seenFamilies.has(famKey)) continue;
    seenFamilies.add(famKey);
    bridges.push(p);
  }

  const sharesGroup = (x, y) => x.eggGroups.filter((g) => y.eggGroups.includes(g));

  // 1-hop paths: A -> M1 -> B
  const oneHop = [];
  for (const m1 of bridges) {
    const g1 = sharesGroup(a, m1);
    const g2 = sharesGroup(m1, b);
    if (g1.length > 0 && g2.length > 0) {
      // Ensure at least one end isn't two male-only or two female-only
      if (a.gender === 'female_only' && b.gender === 'male_only') {
        // B (male) -> M1 (female -> male) -> A (female) works in reverse direction!
      }
      oneHop.push({
        hops: 1,
        nodes: [a, m1, b],
        groups: [g1[0], g2[0]],
      });
    }
  }

  if (oneHop.length > 0) {
    return {
      direct: false,
      hops: 1,
      paths: oneHop.slice(0, 6),
      reason: null,
    };
  }

  // 2-hop paths: A -> M1 -> M2 -> B
  const twoHop = [];
  const usedPairs = new Set();
  for (const m1 of bridges) {
    const g1 = sharesGroup(a, m1);
    if (!g1.length) continue;
    for (const m2 of bridges) {
      if (m2.id === m1.id || m2.baseSpeciesId === m1.baseSpeciesId) continue;
      const gMid = sharesGroup(m1, m2);
      if (!gMid.length) continue;
      const g2 = sharesGroup(m2, b);
      if (!g2.length) continue;
      const sig = `${g1[0]}-${m1.baseSpeciesId}-${gMid[0]}-${m2.baseSpeciesId}-${g2[0]}`;
      if (usedPairs.has(sig)) continue;
      usedPairs.add(sig);
      twoHop.push({
        hops: 2,
        nodes: [a, m1, m2, b],
        groups: [g1[0], gMid[0], g2[0]],
      });
      if (twoHop.length >= 6) break;
    }
    if (twoHop.length >= 6) break;
  }

  return {
    direct: false,
    hops: twoHop.length ? 2 : null,
    paths: twoHop,
    reason: twoHop.length
      ? null
      : 'Não foi encontrado um caminho de até 2 pontes entre esses Pokémon na Pokédex nacional.',
  };
}

export function findCompatiblePartners(pokemonId, catalogue = breedingCatalogue) {
  const byId =
    catalogue === breedingCatalogue ? catalogueById : new Map(catalogue.map((p) => [p.id, p]));
  const target = byId.get(Number(pokemonId));
  if (!target || target.eggGroups.includes('undiscovered')) return [];

  return catalogue.filter((candidate) => {
    if (target.id === 132) {
      return candidate.id !== 132 && !candidate.eggGroups.includes('undiscovered');
    }
    if (candidate.id === 132) return true;
    if (candidate.eggGroups.includes('undiscovered')) return false;
    if (target.genderInfo.genderless || candidate.genderInfo.genderless) return false;
    if (target.gender === 'male_only' && candidate.gender === 'male_only') return false;
    if (target.gender === 'female_only' && candidate.gender === 'female_only') return false;
    return target.eggGroups.some((g) => candidate.eggGroups.includes(g));
  });
}

export function formatOddsPercent(probability) {
  const pct = probability * 100;
  if (pct <= 0) return '0%';
  if (pct >= 99.995) return '100%';
  if (pct >= 10) return `${pct.toFixed(1).replace('.', ',')}%`;
  if (pct >= 1) return `${pct.toFixed(2).replace('.', ',')}%`;
  return `${pct.toFixed(3).replace('.', ',')}%`;
}
