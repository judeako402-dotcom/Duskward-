import type {
  MeleeWeaponDef,
  MeleeWeaponId,
  PerkId,
  RelicDef,
  RelicId,
  UpgradeChoice,
  WeaponDef,
  WeaponId,
  WeaponRarity,
  WeaponRarityDef,
} from './types';

export const WEAPONS: Record<WeaponId, WeaponDef> = {
  pistol: {
    id: 'pistol',
    name: 'Service Pistol',
    shortDesc: 'Reliable sidearm with crisp accuracy.',
    damage: 24,
    fireRate: 4.5,
    pellets: 1,
    spread: 0.035,
    speed: 620,
    magSize: 12,
    reloadTime: 0.9,
    range: 560,
    knockback: 95,
    shake: 2.2,
    bulletColor: '#ffe082',
    bulletSize: 3,
    pierce: 0,
    auto: true,
    accent: '#f5a623',
    minWave: 1,
  },
  shotgun: {
    id: 'shotgun',
    name: 'Pump Shotgun',
    shortDesc: 'Heavy 6-pellet spread that pushes back crowds.',
    damage: 14,
    fireRate: 1.55,
    pellets: 6,
    spread: 0.34,
    speed: 520,
    magSize: 6,
    reloadTime: 1.25,
    range: 340,
    knockback: 185,
    shake: 6.2,
    bulletColor: '#ffb74d',
    bulletSize: 3,
    pierce: 0,
    auto: true,
    accent: '#e07a3e',
    minWave: 1,
  },
  smg: {
    id: 'smg',
    name: 'Trench SMG',
    shortDesc: 'Rapid-fire submachine gun built for combo chains.',
    damage: 15,
    fireRate: 10.5,
    pellets: 1,
    spread: 0.13,
    speed: 580,
    magSize: 28,
    reloadTime: 1.1,
    range: 460,
    knockback: 55,
    shake: 1.8,
    bulletColor: '#ffd166',
    bulletSize: 2.5,
    pierce: 0,
    auto: true,
    accent: '#f5c03e',
    minWave: 1,
  },
  scatter: {
    id: 'scatter',
    name: 'Twin Scatter',
    shortDesc: 'Sawed-off volley that shreds nearby brutes.',
    damage: 16,
    fireRate: 2.3,
    pellets: 8,
    spread: 0.44,
    speed: 490,
    magSize: 4,
    reloadTime: 0.95,
    range: 270,
    knockback: 220,
    shake: 7.5,
    bulletColor: '#ff8a65',
    bulletSize: 3.2,
    pierce: 0,
    auto: true,
    accent: '#e04f3e',
    minWave: 2,
  },
  rail: {
    id: 'rail',
    name: 'Rail Carbine',
    shortDesc: 'High-velocity piercing bolt that cuts straight through lines.',
    damage: 62,
    fireRate: 2.1,
    pellets: 1,
    spread: 0.01,
    speed: 980,
    magSize: 7,
    reloadTime: 1.15,
    range: 720,
    knockback: 160,
    shake: 5.0,
    bulletColor: '#7ce8da',
    bulletSize: 4,
    pierce: 4,
    auto: true,
    isBeam: true,
    accent: '#45c4b0',
    minWave: 2,
  },
  flamer: {
    id: 'flamer',
    name: 'Torch Sweeper',
    shortDesc: 'Short-range ember stream that ignites packs over time.',
    damage: 9,
    fireRate: 15,
    pellets: 2,
    spread: 0.28,
    speed: 310,
    magSize: 48,
    reloadTime: 1.35,
    range: 215,
    knockback: 24,
    shake: 1.2,
    bulletColor: '#ff7043',
    bulletSize: 4.5,
    pierce: 1,
    auto: true,
    isFlame: true,
    accent: '#ff7043',
    minWave: 3,
  },
  crossbow: {
    id: 'crossbow',
    name: 'Heavy Crossbow',
    shortDesc: 'Silent steel bolt that skewers rows and triggers heavy knockback.',
    damage: 78,
    fireRate: 1.65,
    pellets: 1,
    spread: 0.015,
    speed: 780,
    magSize: 5,
    reloadTime: 1.05,
    range: 680,
    knockback: 230,
    shake: 3.6,
    bulletColor: '#d9c6a0',
    bulletSize: 3.6,
    pierce: 3,
    auto: true,
    accent: '#c8b07a',
    minWave: 2,
  },
  tesla: {
    id: 'tesla',
    name: 'Arc Coil',
    shortDesc: 'Unleashes crackling arcs that chain lightning between packed undead.',
    damage: 26,
    fireRate: 3.8,
    pellets: 1,
    spread: 0.08,
    speed: 680,
    magSize: 14,
    reloadTime: 1.15,
    range: 420,
    knockback: 45,
    shake: 2.8,
    bulletColor: '#7be0ff',
    bulletSize: 3.8,
    pierce: 0,
    auto: true,
    isBeam: true,
    accent: '#5cc8ff',
    minWave: 3,
  },
};

export const WEAPON_AMMO_PACKS: Record<WeaponId, { startReserve: number; boxReserve: number; maxReserve: number }> = {
  pistol: { startReserve: 24, boxReserve: 18, maxReserve: 96 },
  shotgun: { startReserve: 12, boxReserve: 10, maxReserve: 48 },
  smg: { startReserve: 56, boxReserve: 36, maxReserve: 196 },
  scatter: { startReserve: 8, boxReserve: 8, maxReserve: 36 },
  rail: { startReserve: 10, boxReserve: 8, maxReserve: 42 },
  flamer: { startReserve: 48, boxReserve: 42, maxReserve: 192 },
  crossbow: { startReserve: 10, boxReserve: 7, maxReserve: 35 },
  tesla: { startReserve: 20, boxReserve: 16, maxReserve: 78 },
};

export const WEAPON_RARITIES: Record<WeaponRarity, WeaponRarityDef> = {
  common: {
    id: 'common',
    label: 'Standard',
    color: '#c8c3b5',
    damageMult: 1,
    magMult: 1,
    reserveMult: 1,
    reloadMult: 1,
    extraPierce: 0,
    extraBounce: 0,
    knockbackMult: 1,
    trait: 'Standard issue',
  },
  uncommon: {
    id: 'uncommon',
    label: 'Tuned',
    color: '#58c9b9',
    damageMult: 1.18,
    magMult: 1.15,
    reserveMult: 1.15,
    reloadMult: 0.88,
    extraPierce: 0,
    extraBounce: 0,
    knockbackMult: 1.08,
    trait: 'Crisp recoil · +18% dmg',
  },
  rare: {
    id: 'rare',
    label: 'Custom',
    color: '#e8b04a',
    damageMult: 1.38,
    magMult: 1.2,
    reserveMult: 1.25,
    reloadMult: 0.84,
    extraPierce: 1,
    extraBounce: 0,
    knockbackMult: 1.22,
    trait: 'Piercing · +38% dmg',
  },
  epic: {
    id: 'epic',
    label: 'Prototype',
    color: '#c874ff',
    damageMult: 1.62,
    magMult: 1.35,
    reserveMult: 1.35,
    reloadMult: 0.78,
    extraPierce: 1,
    extraBounce: 1,
    knockbackMult: 1.32,
    trait: 'Leech +1 HP/5 KO · Ricochet',
  },
};

export function rollWeaponRarity(wave: number, luckLevel = 0, bonus = 0): WeaponRarity {
  const effectiveWave = Math.max(1, wave + bonus);
  const roll = Math.random();
  // Pace Wave 1 cleanly (mostly Standard/Tuned) while scaling rewards for higher waves, luck & caches
  const epicChance =
    effectiveWave <= 1 && bonus <= 0
      ? 0.015 + luckLevel * 0.01
      : Math.min(0.28, Math.max(0.02, (effectiveWave - 1) * 0.036 + luckLevel * 0.022));
  const rareChance =
    effectiveWave <= 1 && bonus <= 0
      ? 0.07 + luckLevel * 0.02
      : Math.min(0.4, 0.1 + (effectiveWave - 1) * 0.052 + luckLevel * 0.032);
  const uncommonChance = Math.min(0.46, 0.22 + effectiveWave * 0.035 + luckLevel * 0.02);
  if (roll < epicChance) return 'epic';
  if (roll < epicChance + rareChance) return 'rare';
  if (roll < epicChance + rareChance + uncommonChance) return 'uncommon';
  return 'common';
}

export function pickScavengeWeaponId(wave: number): WeaponId {
  const pool: WeaponId[] = ['pistol', 'pistol', 'shotgun', 'smg'];
  if (wave >= 2) pool.push('scatter', 'crossbow', 'rail');
  if (wave >= 3) pool.push('flamer', 'tesla');
  return pool[Math.floor(Math.random() * pool.length)];
}

export interface PerkDef {
  id: PerkId;
  name: string;
  description: string;
  statLabel: (nextLevel: number) => string;
  maxLevel: number;
  accent: string;
  weight: number;
}

export const PERKS: Record<PerkId, PerkDef> = {
  damage: {
    id: 'damage',
    name: 'Hollow-Point',
    description: 'Boosts base damage for every projectile fired.',
    statLabel: (lv) => `+22% damage (${lv * 22}% total)`,
    maxLevel: 5,
    accent: '#e04f3e',
    weight: 14,
  },
  firerate: {
    id: 'firerate',
    name: 'Rapid Receiver',
    description: 'Cycles your weapon faster with tighter trigger response.',
    statLabel: (lv) => `+18% fire rate (${lv * 18}% total)`,
    maxLevel: 4,
    accent: '#f5a623',
    weight: 13,
  },
  mag: {
    id: 'mag',
    name: 'Extended Drum',
    description: 'Adds magazine capacity and speeds up reload time.',
    statLabel: (lv) => `+30% mag · -12% reload (Lv ${lv})`,
    maxLevel: 4,
    accent: '#e6b84d',
    weight: 11,
  },
  pierce: {
    id: 'pierce',
    name: 'Steel Core',
    description: 'Rounds punch straight through additional zombies.',
    statLabel: (lv) => `+1 pierce (+${lv} total)`,
    maxLevel: 3,
    accent: '#45c4b0',
    weight: 9,
  },
  ricochet: {
    id: 'ricochet',
    name: 'Ricochet Tips',
    description: 'Projectiles bounce off stone walls and fountain cover.',
    statLabel: (lv) => `+1 wall bounce (${lv} total)`,
    maxLevel: 2,
    accent: '#68b5e8',
    weight: 8,
  },
  explosive: {
    id: 'explosive',
    name: 'Shrapnel Charge',
    description: 'Enemies burst in a damaging ember blast on death.',
    statLabel: (lv) => `Blast radius ${48 + lv * 14}px (Lv ${lv})`,
    maxLevel: 3,
    accent: '#ff7043',
    weight: 8,
  },
  speed: {
    id: 'speed',
    name: 'Adrenaline Stride',
    description: 'Sharper footwork and quicker movement speed.',
    statLabel: (lv) => `+10% move speed (${lv * 10}% total)`,
    maxLevel: 4,
    accent: '#8ce04f',
    weight: 10,
  },
  vampire: {
    id: 'vampire',
    name: 'Scavenger Tonic',
    description: 'Restore health periodically after clearing zombie packs.',
    statLabel: (lv) => `+${lv} HP every 6 kills`,
    maxLevel: 3,
    accent: '#e0638d',
    weight: 8,
  },
  dash: {
    id: 'dash',
    name: 'Shockwave Dash',
    description: 'Shortens dash cooldown and knocks back nearby undead.',
    statLabel: (lv) => `-22% cooldown · knockback (Lv ${lv})`,
    maxLevel: 3,
    accent: '#5cd6c3',
    weight: 9,
  },
  medkit: {
    id: 'medkit',
    name: 'Field Medkit',
    description: 'Immediately restores 40 HP and expands maximum health.',
    statLabel: () => `+40 HP · +20 Max HP`,
    maxLevel: 99,
    accent: '#6bd17b',
    weight: 12,
  },
};

export interface EvolutionDef {
  weaponId: WeaponId;
  requiredPerk: PerkId;
  requiredLevel: number;
  name: string;
  shortDesc: string;
  statDelta: string;
  accent: string;
  damageMult: number;
  fireRateMult: number;
  magMult: number;
  reloadMult: number;
  extraPellets: number;
  extraPierce: number;
  extraBounces: number;
  bulletColor: string;
  explosiveRadius?: number;
  siphonBonus?: number;
}

export const WEAPON_EVOLUTIONS: Record<WeaponId, EvolutionDef> = {
  pistol: {
    weaponId: 'pistol',
    requiredPerk: 'ricochet',
    requiredLevel: 1,
    name: 'Golden Lawbringer',
    shortDesc: 'Twin-shot golden bolts that bounce and punch clean through packs.',
    statDelta: 'EVOLVE · 2x gold bolts · +2 bounce',
    accent: '#ffd166',
    damageMult: 1.55,
    fireRateMult: 1.25,
    magMult: 1.35,
    reloadMult: 0.82,
    extraPellets: 1,
    extraPierce: 1,
    extraBounces: 2,
    bulletColor: '#ffe97d',
  },
  shotgun: {
    weaponId: 'shotgun',
    requiredPerk: 'explosive',
    requiredLevel: 1,
    name: 'Brimstone Coach',
    shortDesc: 'Incendiary flak shells that detonate on impact and scatter brutes.',
    statDelta: 'EVOLVE · Explosive shells · +2 pellets',
    accent: '#ff7043',
    damageMult: 1.4,
    fireRateMult: 1.15,
    magMult: 1.34,
    reloadMult: 0.85,
    extraPellets: 2,
    extraPierce: 0,
    extraBounces: 0,
    bulletColor: '#ff8a5b',
    explosiveRadius: 46,
  },
  smg: {
    weaponId: 'smg',
    requiredPerk: 'firerate',
    requiredLevel: 2,
    name: 'Shredder Tempest',
    shortDesc: 'Twin-barrel bullet storm with razor tracers and lightning reloads.',
    statDelta: 'EVOLVE · Twin stream · +35% ROF',
    accent: '#ffd966',
    damageMult: 1.32,
    fireRateMult: 1.35,
    magMult: 1.5,
    reloadMult: 0.72,
    extraPellets: 1,
    extraPierce: 0,
    extraBounces: 0,
    bulletColor: '#fff099',
  },
  scatter: {
    weaponId: 'scatter',
    requiredPerk: 'pierce',
    requiredLevel: 1,
    name: 'Riptide Sawed-Off',
    shortDesc: 'Ten-pellet piercing volley that turns tight alleys into confetti.',
    statDelta: 'EVOLVE · 10 pellets · +2 pierce',
    accent: '#5cd6c3',
    damageMult: 1.38,
    fireRateMult: 1.18,
    magMult: 1.5,
    reloadMult: 0.82,
    extraPellets: 2,
    extraPierce: 2,
    extraBounces: 0,
    bulletColor: '#8ef5e6',
  },
  rail: {
    weaponId: 'rail',
    requiredPerk: 'damage',
    requiredLevel: 2,
    name: 'Starlance Cannon',
    shortDesc: 'Overcharged cyan rail beam that pierces endlessly and blasts targets.',
    statDelta: 'EVOLVE · Shockwave beam · +5 pierce',
    accent: '#7ce8da',
    damageMult: 1.65,
    fireRateMult: 1.22,
    magMult: 1.28,
    reloadMult: 0.82,
    extraPellets: 0,
    extraPierce: 5,
    extraBounces: 0,
    bulletColor: '#aef9ff',
    explosiveRadius: 58,
  },
  flamer: {
    weaponId: 'flamer',
    requiredPerk: 'vampire',
    requiredLevel: 1,
    name: 'Soulfire Burner',
    shortDesc: 'Cursed azure flame stream that burns fiercely and siphons health.',
    statDelta: 'EVOLVE · Soul siphon · +60% burn',
    accent: '#7ca8ff',
    damageMult: 1.6,
    fireRateMult: 1.18,
    magMult: 1.4,
    reloadMult: 0.82,
    extraPellets: 1,
    extraPierce: 2,
    extraBounces: 0,
    bulletColor: '#8bb8ff',
    siphonBonus: 1,
  },
  crossbow: {
    weaponId: 'crossbow',
    requiredPerk: 'pierce',
    requiredLevel: 1,
    name: 'Phantom Ballista',
    shortDesc: 'Twin spectral bolts that skewer whole corridors and split stone.',
    statDelta: 'EVOLVE · Twin bolts · +4 pierce',
    accent: '#c4e0a8',
    damageMult: 1.55,
    fireRateMult: 1.25,
    magMult: 1.4,
    reloadMult: 0.8,
    extraPellets: 1,
    extraPierce: 4,
    extraBounces: 1,
    bulletColor: '#d6f5b0',
  },
  tesla: {
    weaponId: 'tesla',
    requiredPerk: 'ricochet',
    requiredLevel: 1,
    name: 'Storm Sovereign',
    shortDesc: 'Forked lightning discharge that jumps across hordes and blasts shields.',
    statDelta: 'EVOLVE · Shockwave arc · +2 bounce',
    accent: '#7ce8ff',
    damageMult: 1.5,
    fireRateMult: 1.25,
    magMult: 1.42,
    reloadMult: 0.82,
    extraPellets: 1,
    extraPierce: 2,
    extraBounces: 2,
    bulletColor: '#a6f0ff',
    explosiveRadius: 42,
  },
};

export const RELICS: Record<RelicId, RelicDef> = {
  blood_vial: {
    id: 'blood_vial',
    name: 'Crimson Vial',
    desc: 'Heals +2 HP on special or boss kills and boosts critical punch.',
    statLabel: '+15% Crit · +2 HP / elite KO',
    accent: '#d4574c',
  },
  magnet_coil: {
    id: 'magnet_coil',
    name: 'Lodestone Core',
    desc: 'Pulls pickups from wide range and squeezes extra Dusk Shards.',
    statLabel: '2.5x Magnet · +20% Shards',
    accent: '#e0b25c',
  },
  thorn_charm: {
    id: 'thorn_charm',
    name: 'Barbed Charm',
    desc: 'Attackers who strike you take sharp thorn damage and knockback.',
    statLabel: '35 Thorns · Repel knockback',
    accent: '#9c9e8a',
  },
  frost_lens: {
    id: 'frost_lens',
    name: 'Rime Prism',
    desc: 'Rounds chill targets, slowing their rush speed for 1.6 seconds.',
    statLabel: '-28% Enemy Slow on hit',
    accent: '#6cc8e8',
  },
  ember_heart: {
    id: 'ember_heart',
    name: 'Pyre Heart',
    desc: 'Melee shoves and blasts ignite undead. Adds +1 Turret & Mine cap.',
    statLabel: 'Ignite shove · +1 Gadgets',
    accent: '#eb7a3c',
  },
};

export const RELIC_ORDER: RelicId[] = [
  'blood_vial',
  'magnet_coil',
  'thorn_charm',
  'frost_lens',
  'ember_heart',
];

const WEAPON_ORDER: WeaponId[] = [
  'shotgun',
  'smg',
  'scatter',
  'rail',
  'flamer',
  'crossbow',
  'tesla',
  'pistol',
];

export const MELEE_WEAPONS: Record<MeleeWeaponId, MeleeWeaponDef> = {
  knife: {
    id: 'knife',
    tier: 1,
    name: 'Combat Knife',
    shortDesc: 'Crisp close-quarters shove and slash that cracks shields.',
    statLabel: '38 dmg · Fast shove',
    damage: 38,
    reach: 80,
    halfCone: 1.04,
    cooldown: 0.68,
    knockback: 420,
    stun: 0.65,
    bleedTime: 0,
    slashColor: '#e6e1d3',
    accent: '#c8c3b5',
  },
  machete: {
    id: 'machete',
    tier: 2,
    name: 'Jungle Machete',
    shortDesc: 'Wide sweeping steel cleave that shreds packs and inflicts bleed.',
    statLabel: '74 dmg · Wide cleave · Bleed',
    damage: 74,
    reach: 98,
    halfCone: 1.24,
    cooldown: 0.62,
    knockback: 480,
    stun: 0.85,
    bleedTime: 2.2,
    slashColor: '#f0b6a8',
    accent: '#d97b5c',
  },
  fire_axe: {
    id: 'fire_axe',
    tier: 3,
    name: 'Fire Axe',
    shortDesc: 'Heavy crimson axe chop with huge knockback and armor crush.',
    statLabel: '124 dmg · Shield shatter · Stun',
    damage: 124,
    reach: 112,
    halfCone: 1.38,
    cooldown: 0.72,
    knockback: 590,
    stun: 1.25,
    bleedTime: 3.0,
    slashColor: '#ff7b61',
    accent: '#e04f3e',
  },
  chainsaw: {
    id: 'chainsaw',
    tier: 4,
    name: 'Ripper Chainsaw',
    shortDesc: 'Roaring twin-tooth saw sweep that tears limbs and chews crowds.',
    statLabel: '185 dmg · Limb shred · Saw rev',
    damage: 185,
    reach: 124,
    halfCone: 1.52,
    cooldown: 0.56,
    knockback: 650,
    stun: 1.4,
    bleedTime: 4.0,
    slashColor: '#ffd166',
    accent: '#f5b841',
  },
};

export const MELEE_ORDER: MeleeWeaponId[] = ['knife', 'machete', 'fire_axe', 'chainsaw'];

export function generateUpgradeChoices(
  waveCleared: number,
  currentWeapon: WeaponId | null,
  weaponTier: number,
  perks: Partial<Record<PerkId, number>>,
  hp: number,
  maxHp: number,
  ownedWeapons: Array<{ id: WeaponId; evolved: boolean }> = [],
  ownedRelics: RelicId[] = [],
  currentMelee: MeleeWeaponId = 'knife',
  banishedKeys: string[] = []
): UpgradeChoice[] {
  const pool: Array<{ choice: UpgradeChoice; weight: number }> = [];
  const evolutionsReady: UpgradeChoice[] = [];
  const banishedSet = new Set(banishedKeys);

  for (const owned of ownedWeapons) {
    if (owned.evolved) continue;
    const evo = WEAPON_EVOLUTIONS[owned.id];
    const reqLv = perks[evo.requiredPerk] ?? 0;
    if (reqLv >= evo.requiredLevel) {
      evolutionsReady.push({
        uid: `evolve-${owned.id}`,
        kind: 'evolution',
        id: owned.id,
        title: evo.name,
        subtitle: `Fused Evolution · ${WEAPONS[owned.id].name} + ${PERKS[evo.requiredPerk].name}`,
        description: evo.shortDesc,
        statDelta: evo.statDelta,
        accent: evo.accent,
        synergyHint: `FUSED WEAPON`,
      });
    }
  }

  // Offer tuning up current weapon when armed
  if (currentWeapon && weaponTier < 5) {
    const def = WEAPONS[currentWeapon];
    pool.push({
      weight: 13,
      choice: {
        uid: `weapon-upgrade-${currentWeapon}-${weaponTier + 1}`,
        kind: 'weapon',
        id: currentWeapon,
        title: `${def.name} Mk.${weaponTier + 1}`,
        subtitle: `Weapon Upgrade · Tier ${weaponTier + 1}`,
        description: `Refines barrels and chamber for higher punch and faster handling.`,
        statDelta: `+18% damage · +10% fire rate`,
        accent: def.accent,
        level: weaponTier + 1,
        maxLevel: 5,
      },
    });
  }

  // Offer unlocking other weapons
  const availableWeapons = WEAPON_ORDER.filter(
    (id) => id !== currentWeapon && WEAPON_ORDER.includes(id) && WEAPONS[id].minWave <= waveCleared + 1
  );
  for (const wId of availableWeapons) {
    const def = WEAPONS[wId];
    const evo = WEAPON_EVOLUTIONS[wId];
    const perkLv = perks[evo.requiredPerk] ?? 0;
    const synergyHint =
      perkLv >= evo.requiredLevel
        ? `READY → ${evo.name}`
        : `Fuses w/ ${PERKS[evo.requiredPerk].name}`;
    pool.push({
      weight: waveCleared <= 2 ? 12 : 9,
      choice: {
        uid: `weapon-new-${wId}`,
        kind: 'weapon',
        id: wId,
        title: def.name,
        subtitle: `Primary Weapon · Switch`,
        description: def.shortDesc,
        statDelta: `${def.pellets > 1 ? `${def.pellets}x` : ''}${def.damage} dmg · ${def.magSize} mag`,
        accent: def.accent,
        synergyHint,
      },
    });
  }

  // Offer eligible perks
  const perkIds = Object.keys(PERKS) as PerkId[];
  for (const pId of perkIds) {
    const def = PERKS[pId];
    const currentLv = perks[pId] ?? 0;
    if (currentLv >= def.maxLevel) continue;

    // Slight boost to medkit if player is hurt
    let weight = def.weight;
    if (pId === 'medkit') {
      const missingRatio = 1 - hp / maxHp;
      weight = missingRatio > 0.45 ? 20 : missingRatio > 0.2 ? 12 : 6;
    }

    // Check if this perk unlocks an evolution synergy with an owned weapon!
    let synergyHint: string | undefined;
    for (const owned of ownedWeapons) {
      if (owned.evolved) continue;
      const evo = WEAPON_EVOLUTIONS[owned.id];
      if (evo.requiredPerk === pId) {
        synergyHint =
          currentLv + 1 >= evo.requiredLevel
            ? `Unlocks → ${evo.name}`
            : `Synergy: ${evo.name} (${currentLv + 1}/${evo.requiredLevel})`;
        break;
      }
    }

    pool.push({
      weight,
      choice: {
        uid: `perk-${pId}-${currentLv + 1}`,
        kind: 'perk',
        id: pId,
        title: def.name,
        subtitle: pId === 'medkit' ? 'Recovery · Instant' : `Combat Perk · Lv ${currentLv + 1}`,
        description: def.description,
        statDelta: def.statLabel(currentLv + 1),
        accent: def.accent,
        level: currentLv + 1,
        maxLevel: pId === 'medkit' ? undefined : def.maxLevel,
        synergyHint,
      },
    });
  }

  // Offer unowned Relic Trinkets starting Wave 2
  if (waveCleared >= 2) {
    const missingRelics = RELIC_ORDER.filter((id) => !ownedRelics.includes(id));
    for (const rId of missingRelics) {
      const def = RELICS[rId];
      pool.push({
        weight: 6.5,
        choice: {
          uid: `relic-${rId}`,
          kind: 'relic',
          id: rId,
          title: def.name,
          subtitle: 'Relic Trinket · Passive',
          description: def.desc,
          statDelta: def.statLabel,
          accent: def.accent,
          synergyHint: 'RUN RELIC',
        },
      });
    }
  }

  // Offer next chained melee weapon upgrade (Knife -> Machete -> Fire Axe -> Chainsaw)
  const meleeIdx = MELEE_ORDER.indexOf(currentMelee);
  if (meleeIdx !== -1 && meleeIdx < MELEE_ORDER.length - 1) {
    const nextMeleeId = MELEE_ORDER[meleeIdx + 1];
    const mDef = MELEE_WEAPONS[nextMeleeId];
    const minWaveForMelee = nextMeleeId === 'machete' ? 1 : nextMeleeId === 'fire_axe' ? 2 : 4;
    if (waveCleared >= minWaveForMelee) {
      pool.push({
        weight: waveCleared >= minWaveForMelee + 1 ? 11.5 : 8.5,
        choice: {
          uid: `melee-${nextMeleeId}`,
          kind: 'melee',
          id: nextMeleeId,
          title: mDef.name,
          subtitle: `Melee Chain · Tier ${mDef.tier}`,
          description: mDef.shortDesc,
          statDelta: mDef.statLabel,
          accent: mDef.accent,
          synergyHint: `UPGRADES [T] FROM ${MELEE_WEAPONS[currentMelee].name.toUpperCase()}`,
        },
      });
    }
  }

  // Weighted sampling without replacement, preferring at least 1 weapon option
  const filteredPool = pool.filter((item) => !banishedSet.has(`${item.choice.kind}:${item.choice.id}`));
  const filteredEvos = evolutionsReady.filter((c) => !banishedSet.has(`${c.kind}:${c.id}`));
  const picked: UpgradeChoice[] = [];
  const usedIds = new Set<string>();

  const pickOne = (items: Array<{ choice: UpgradeChoice; weight: number }>) => {
    const eligible = items.filter(
      (item) =>
        !usedIds.has(`${item.choice.kind}:${item.choice.id}`) &&
        !banishedSet.has(`${item.choice.kind}:${item.choice.id}`)
    );
    if (eligible.length === 0) return null;
    const total = eligible.reduce((sum, item) => sum + item.weight, 0);
    let r = Math.random() * total;
    for (const item of eligible) {
      r -= item.weight;
      if (r <= 0) return item.choice;
    }
    return eligible[eligible.length - 1].choice;
  };

  // Always guarantee an eligible weapon evolution synergy card in slot 1!
  if (filteredEvos.length > 0) {
    const evoPick = filteredEvos[Math.floor(Math.random() * filteredEvos.length)];
    picked.push(evoPick);
    usedIds.add(`weapon:${evoPick.id}`);
    usedIds.add(`evolution:${evoPick.id}`);
  }

  // First remaining slot guarantees a weapon choice when available
  if (!picked.some((c) => c.kind === 'weapon' || c.kind === 'evolution')) {
    const weaponItems = filteredPool.filter((item) => item.choice.kind === 'weapon');
    const firstWeapon = pickOne(weaponItems);
    if (firstWeapon) {
      picked.push(firstWeapon);
      usedIds.add(`${firstWeapon.kind}:${firstWeapon.id}`);
    }
  }

  while (picked.length < 3) {
    // Cap weapon cards at 2 so perks are always represented
    const weaponCount = picked.filter((c) => c.kind === 'weapon').length;
    const candidates =
      weaponCount >= 2 ? filteredPool.filter((item) => item.choice.kind === 'perk') : filteredPool;
    const next = pickOne(candidates) ?? pickOne(filteredPool) ?? pickOne(pool);
    if (!next) break;
    picked.push(next);
    usedIds.add(`${next.kind}:${next.id}`);
  }

  // Shuffle presentation order lightly so slot 1 isn't always weapon
  for (let i = picked.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [picked[i], picked[j]] = [picked[j], picked[i]];
  }

  // Variable anticipation reward: small chance for a rare Gilded perk tombstone roll from Wave 2+
  if (waveCleared >= 2) {
    let gildedAssigned = false;
    for (const c of picked) {
      if (gildedAssigned) break;
      if (c.kind === 'perk' && Math.random() < 0.16) {
        c.gilded = true;
        c.bonusTag = c.id === 'medkit' ? '+25 MAX HP · +1 REROLL' : '+1 REROLL · +BONUS AMMO';
        gildedAssigned = true;
      }
    }
  }

  return picked;
}
