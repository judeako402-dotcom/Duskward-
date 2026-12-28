import type { MetaProfile, MetaUpgradeId, MutationDef, MutationId, SurvivorClassId, WeaponId } from './types';

export interface SurvivorClassDef {
  id: SurvivorClassId;
  name: string;
  ultName: string;
  ultDesc: string;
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
    ultName: 'Shockwave Nova',
    ultDesc: 'Blasts back & stuns all nearby undead for heavy damage.',
    passive: '+20 Max HP · +8% Damage',
    accent: '#45c4b0',
    hpBonus: 20,
    speedMult: 1,
    damageMult: 1.08,
    reloadMult: 1,
    fireResist: 0,
  },
  {
    id: 'recon',
    name: 'Recon',
    ultName: 'Bullet-Time',
    ultDesc: 'Slows zombies to a crawl & boosts fire rate for 5s.',
    passive: '+14% Speed · -18% Reload',
    accent: '#f5b841',
    hpBonus: 0,
    speedMult: 1.14,
    damageMult: 1,
    reloadMult: 0.82,
    fireResist: 0,
  },
  {
    id: 'pyro',
    name: 'Pyro',
    ultName: 'Inferno Ring',
    ultDesc: 'Ignites a huge blazing ring of fire pools around you.',
    passive: 'Fire-Proof · +1 Molotov',
    accent: '#ff6448',
    hpBonus: 10,
    speedMult: 1.03,
    damageMult: 1.04,
    reloadMult: 1,
    fireResist: 0.8,
  },
];

export const SURVIVOR_CLASS_MAP: Record<SurvivorClassId, SurvivorClassDef> = {
  vanguard: SURVIVOR_CLASSES[0],
  recon: SURVIVOR_CLASSES[1],
  pyro: SURVIVOR_CLASSES[2],
};

export interface MetaUpgradeDef {
  id: MetaUpgradeId;
  name: string;
  desc: string;
  maxLevel: number;
  baseCost: number;
  costStep: number;
  effectLabel: (level: number) => string;
  accent: string;
}

export const META_UPGRADES: MetaUpgradeDef[] = [
  {
    id: 'vitality',
    name: 'Reinforced Vest',
    desc: 'Permanently increases starting and maximum health.',
    maxLevel: 5,
    baseCost: 25,
    costStep: 20,
    effectLabel: (lv) => `+${lv * 15} Max HP`,
    accent: '#5ac97c',
  },
  {
    id: 'firepower',
    name: 'Hollow Rounds',
    desc: 'Permanently boosts damage dealt by all weapons.',
    maxLevel: 5,
    baseCost: 30,
    costStep: 25,
    effectLabel: (lv) => `+${lv * 8}% Damage`,
    accent: '#e04f3e',
  },
  {
    id: 'hands',
    name: 'Quick Hands',
    desc: 'Faster reloads across every scavenged firearm.',
    maxLevel: 4,
    baseCost: 25,
    costStep: 20,
    effectLabel: (lv) => `-${lv * 9}% Reload`,
    accent: '#f5a623',
  },
  {
    id: 'boots',
    name: 'Field Boots',
    desc: 'Quicker sprint speed and shorter dodge-dash cooldown.',
    maxLevel: 4,
    baseCost: 25,
    costStep: 20,
    effectLabel: (lv) => `+${lv * 6}% Speed`,
    accent: '#45c4b0',
  },
  {
    id: 'satchel',
    name: 'Firebomb Satchel',
    desc: 'Carry more Molotovs and start every run stocked.',
    maxLevel: 3,
    baseCost: 35,
    costStep: 30,
    effectLabel: (lv) => `${2 + lv} Max Molotovs`,
    accent: '#ff7043',
  },
  {
    id: 'luck',
    name: 'Scavenger Instinct',
    desc: 'Higher crate drops and bonus Dusk Shards earned.',
    maxLevel: 4,
    baseCost: 30,
    costStep: 25,
    effectLabel: (lv) => `+${lv * 18}% Shards`,
    accent: '#ffd166',
  },
];

export interface StarterWeaponDef {
  id: WeaponId;
  name: string;
  cost: number;
  summary: string;
  accent: string;
  ammoBonus: number;
  pushCdReduction: number;
  pushKbBonus: number;
}

export const STARTER_WEAPONS: StarterWeaponDef[] = [
  {
    id: 'pistol',
    name: 'Field Pouch',
    cost: 0,
    summary: '+10% reserve ammo · +8% push force.',
    accent: '#f5a623',
    ammoBonus: 0.1,
    pushCdReduction: 0,
    pushKbBonus: 0.08,
  },
  {
    id: 'shotgun',
    name: 'Breacher Sling',
    cost: 65,
    summary: '+15% reserve ammo · -10% push cooldown.',
    accent: '#e07a3e',
    ammoBonus: 0.15,
    pushCdReduction: 0.1,
    pushKbBonus: 0.08,
  },
  {
    id: 'smg',
    name: 'Ammo Bandolier',
    cost: 80,
    summary: '+20% reserve ammo · -10% push cooldown.',
    accent: '#f5c03e',
    ammoBonus: 0.2,
    pushCdReduction: 0.1,
    pushKbBonus: 0.06,
  },
  {
    id: 'rail',
    name: 'Kinetic Bracers',
    cost: 120,
    summary: '+15% reserve ammo · -12% push CD · +25% push.',
    accent: '#45c4b0',
    ammoBonus: 0.15,
    pushCdReduction: 0.12,
    pushKbBonus: 0.25,
  },
];

export function getArmoryScavengeBonuses(profile: MetaProfile) {
  let ammoBonus = 0;
  let pushCdReduction = 0;
  let pushKbBonus = 0;
  for (const kit of STARTER_WEAPONS) {
    if (profile.unlockedWeapons.includes(kit.id)) {
      ammoBonus += kit.ammoBonus;
      pushCdReduction += kit.pushCdReduction;
      pushKbBonus += kit.pushKbBonus;
    }
  }
  const cappedCd = Math.min(0.42, pushCdReduction);
  return {
    ammoMult: 1 + ammoBonus,
    pushCooldownMult: 1 - cappedCd,
    pushKnockbackMult: 1 + pushKbBonus,
    ammoPct: Math.round(ammoBonus * 100),
    pushCdPct: Math.round(cappedCd * 100),
    pushKbPct: Math.round(pushKbBonus * 100),
  };
}

export function getMetaUpgradeCost(def: MetaUpgradeDef, currentLevel: number): number {
  return def.baseCost + currentLevel * def.costStep;
}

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
