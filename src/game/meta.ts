import type { MutationDef, MutationId, SurvivorClassId, SurvivorSkinId } from './types';

export interface SurvivorClassDef {
  id: SurvivorClassId;
  name: string;
  traitName: string;
  passive: string;
  accent: string;
  hpBonus: number;
  speedMult: number;
  damageMult: number;
  reloadMult: number;
  fireResist: number; // 0..1 multiplier reduction
}

export const SURVIVOR_CLASSES: SurvivorClassDef[] = [
  {
    id: 'vanguard',
    name: 'Vanguard',
    traitName: 'Hard to Drop',
    passive: '+12 Max HP · +4% Damage',
    accent: '#23685e',
    hpBonus: 12,
    speedMult: 1,
    damageMult: 1.04,
    reloadMult: 1,
    fireResist: 0,
  },
  {
    id: 'recon',
    name: 'Recon',
    traitName: 'Light-Footed',
    passive: '+6% Move Speed · -6% Reload Time',
    accent: '#765617',
    hpBonus: 0,
    speedMult: 1.06,
    damageMult: 1,
    reloadMult: 0.94,
    fireResist: 0,
  },
  {
    id: 'pyro',
    name: 'Firebreak',
    traitName: 'Fireproof',
    passive: '55% Fire Resistance · +1 Starting Molotov',
    accent: '#a13d34',
    hpBonus: 0,
    speedMult: 1,
    damageMult: 1,
    reloadMult: 1,
    fireResist: 0.55,
  },
];

export const SURVIVOR_CLASS_MAP: Record<SurvivorClassId, SurvivorClassDef> = {
  vanguard: SURVIVOR_CLASSES[0],
  recon: SURVIVOR_CLASSES[1],
  pyro: SURVIVOR_CLASSES[2],
};

export interface SurvivorSkinDef {
  id: SurvivorSkinId;
  name: string;
  description: string;
  cost: number;
  accent: string;
  paletteClass: SurvivorClassId;
}

export const SURVIVOR_SKINS: SurvivorSkinDef[] = [
  {
    id: 'town_guard',
    name: 'Town Guard',
    description: 'Weathered teal field gear.',
    cost: 0,
    accent: '#45c4b0',
    paletteClass: 'vanguard',
  },
  {
    id: 'forest_ranger',
    name: 'Forest Ranger',
    description: 'Olive trail jacket with brass accents.',
    cost: 80,
    accent: '#f5b841',
    paletteClass: 'recon',
  },
  {
    id: 'firewatch',
    name: 'Firewatch',
    description: 'Soot-dark jacket and ember-red scarf.',
    cost: 120,
    accent: '#ff6448',
    paletteClass: 'pyro',
  },
];

export const SURVIVOR_SKIN_MAP: Record<SurvivorSkinId, SurvivorSkinDef> = {
  town_guard: SURVIVOR_SKINS[0],
  forest_ranger: SURVIVOR_SKINS[1],
  firewatch: SURVIVOR_SKINS[2],
};

export const NIGHTMARE_MUTATIONS: Record<MutationId, MutationDef> = {
  crimson_rush: {
    id: 'crimson_rush',
    name: 'Crimson Rush',
    desc: 'Undead move 20% faster · +25% Shards',
    accent: '#e04f3e',
  },
  volatile_blood: {
    id: 'volatile_blood',
    name: 'Volatile Blood',
    desc: 'Extra Boomers spawn · chain blast chaos',
    accent: '#ff7043',
  },
  thick_mist: {
    id: 'thick_mist',
    name: 'Midnight Mist',
    desc: 'Tighter dusk fog · +35% Score',
    accent: '#7a8ab0',
  },
  swarm_tide: {
    id: 'swarm_tide',
    name: 'Swarm Tide',
    desc: 'Larger horde surge · faster drops',
    accent: '#8ce04f',
  },
  ironhide: {
    id: 'ironhide',
    name: 'Ironhide Horde',
    desc: 'Tougher elites & Brutes · +40% Shards',
    accent: '#d9a441',
  },
};

const MUTATION_ORDER: MutationId[] = [
  'crimson_rush',
  'volatile_blood',
  'thick_mist',
  'swarm_tide',
  'ironhide',
];

export function getWaveMutation(wave: number): MutationDef | null {
  if (wave <= 10) return null;
  const idx = (wave - 11) % MUTATION_ORDER.length;
  return NIGHTMARE_MUTATIONS[MUTATION_ORDER[idx]];
}
