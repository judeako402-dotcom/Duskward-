export type GameState =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'WAVE_UPGRADE'
  | 'PAUSED'
  | 'GAME_OVER';

export type WeaponId =
  | 'pistol'
  | 'shotgun'
  | 'smg'
  | 'scatter'
  | 'rail'
  | 'flamer'
  | 'crossbow'
  | 'tesla';

export type WeaponRarity = 'common' | 'uncommon' | 'rare' | 'epic';

export interface WeaponRarityDef {
  id: WeaponRarity;
  label: string;
  color: string;
  damageMult: number;
  magMult: number;
  reserveMult: number;
  reloadMult: number;
  extraPierce: number;
  extraBounce: number;
  knockbackMult: number;
  trait: string;
}

export type MeleeWeaponId = 'knife' | 'machete' | 'fire_axe' | 'chainsaw';

export interface MeleeWeaponDef {
  id: MeleeWeaponId;
  tier: number;
  name: string;
  shortDesc: string;
  statLabel: string;
  damage: number;
  reach: number;
  halfCone: number;
  cooldown: number;
  knockback: number;
  stun: number;
  bleedTime: number;
  slashColor: string;
  accent: string;
}

export type PerkId =
  | 'damage'
  | 'firerate'
  | 'mag'
  | 'pierce'
  | 'ricochet'
  | 'explosive'
  | 'speed'
  | 'vampire'
  | 'dash'
  | 'medkit';

export type EnemyKind =
  | 'shambler'
  | 'runner'
  | 'brute'
  | 'riot'
  | 'stalker'
  | 'spitter'
  | 'screamer'
  | 'boomer'
  | 'boss_alpha'
  | 'boss_juggernaut'
  | 'boss_reaper'
  | 'boss_amalgam'
  | 'boss_warden';

export type RelicId =
  | 'blood_vial'
  | 'magnet_coil'
  | 'thorn_charm'
  | 'frost_lens'
  | 'ember_heart';

export interface RelicDef {
  id: RelicId;
  name: string;
  desc: string;
  statLabel: string;
  accent: string;
}

export type PickupKind = 'medkit' | 'overdrive' | 'relic' | 'molotov' | 'shard' | 'ammo' | 'weapon_drop';

export type MutationId =
  | 'crimson_rush'
  | 'volatile_blood'
  | 'thick_mist'
  | 'swarm_tide'
  | 'ironhide';

export interface MutationDef {
  id: MutationId;
  name: string;
  desc: string;
  accent: string;
}

export type SurvivorClassId = 'vanguard' | 'recon' | 'pyro';
export type SurvivorSkinId = 'town_guard' | 'forest_ranger' | 'firewatch';

export interface MetaProfile {
  shards: number;
  unlockedSkins: SurvivorSkinId[];
  selectedSkin: SurvivorSkinId;
  selectedClass: SurvivorClassId;
  totalKills: number;
  bestWave: number;
}

export interface WeaponDef {
  id: WeaponId;
  name: string;
  shortDesc: string;
  damage: number;
  fireRate: number;
  pellets: number;
  spread: number;
  speed: number;
  magSize: number;
  reloadTime: number;
  range: number;
  knockback: number;
  shake: number;
  bulletColor: string;
  bulletSize: number;
  pierce: number;
  auto: boolean;
  isBeam?: boolean;
  isFlame?: boolean;
  accent: string;
  minWave: number;
}

export interface WeaponSlotHud {
  id: WeaponId;
  name: string;
  tier: number;
  ammo: number;
  maxAmmo: number;
  reserveAmmo: number;
  reloading: boolean;
  evolved?: boolean;
  rarity?: WeaponRarity;
}

export interface UpgradeChoice {
  uid: string;
  kind: 'weapon' | 'perk' | 'evolution' | 'relic' | 'melee';
  id: WeaponId | PerkId | RelicId | MeleeWeaponId;
  title: string;
  subtitle: string;
  description: string;
  statDelta: string;
  accent: string;
  level?: number;
  maxLevel?: number;
  synergyHint?: string;
  gilded?: boolean;
  bonusTag?: string;
}

export type AchievementId =
  | 'first_blood'
  | 'wave_5'
  | 'wave_10'
  | 'wave_15'
  | 'boss_slayer'
  | 'combo_20'
  | 'pyromaniac'
  | 'active_reload'
  | 'evolutionist'
  | 'barrel_blast'
  | 'four_maps'
  | 'nightmare_survivor';

export interface AchievementDef {
  id: AchievementId;
  name: string;
  desc: string;
  rewardShards: number;
  accent: string;
}

export interface CodexEntryDef {
  kind: EnemyKind;
  name: string;
  role: 'Standard' | 'Special' | 'Boss';
  threat: 1 | 2 | 3 | 4 | 5;
  summary: string;
  tip: string;
  accent: string;
}

export type CodexStats = Partial<Record<EnemyKind, { seen: number; kills: number }>>;

export interface RunSummaryWeapon {
  id: WeaponId;
  name: string;
  tier: number;
  evolved: boolean;
  kills: number;
}

export type MapId = 'square' | 'cemetery' | 'subway' | 'rooftop';

export type TouchMode = 'auto' | 'on' | 'off';

export interface TouchSettings {
  mode: TouchMode;
  size: number; // 0.75..1.35
  opacity: number; // 0.35..1
  aimAssist: boolean;
}

export type WeatherKind = 'clear' | 'rain' | 'wind' | 'storm' | 'acid' | 'fog';

export type SquadStance = 'follow' | 'hold' | 'hunt';

export interface WorldMapChunkInfo {
  cx: number;
  cy: number;
  biome: MapId;
}

export interface WorldMapMarker {
  kind: 'boss' | 'stash' | 'survivor' | 'holdout' | 'alarm_car' | 'companion';
  x: number;
  y: number;
  label?: string;
}

export interface WorldMapSnapshot {
  playerX: number;
  playerY: number;
  playerAngle: number;
  chunks: WorldMapChunkInfo[];
  markers: WorldMapMarker[];
}

export interface AudioSettings {
  sfxVolume: number; // 0..1
  ambienceVolume: number; // 0..1
  muted: boolean;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  score: number;
  wave: number;
  kills: number;
  weapon: string;
  bestCombo: number;
  mapId?: MapId;
  buildTags?: string[];
  createdAt: number;
}

export interface HudSnapshot {
  state: GameState;
  mapId: MapId;
  hp: number;
  maxHp: number;
  ammo: number;
  maxAmmo: number;
  reserveAmmo: number;
  unarmed: boolean;
  reloading: boolean;
  reloadProgress: number;
  dashReady: boolean;
  dashCooldownRatio: number;
  weaponId: WeaponId | null;
  weaponName: string;
  weaponTier: number;
  weaponRarity?: WeaponRarity;
  slots: [WeaponSlotHud | null, WeaponSlotHud | null];
  activeSlot: 0 | 1;
  molotovs: number;
  maxMolotovs: number;
  molotovCooldownRatio: number;
  score: number;
  bestScore: number;
  wave: number;
  waveKills: number;
  waveKillTarget: number;
  waveThreat: number;
  waveMutationTier: number;
  enemiesRemaining: number;
  kills: number;
  combo: number;
  comboTimerRatio: number;
  bestCombo: number;
  overdriveTime: number;
  bossHpRatio: number | null;
  bossName: string | null;
  mutation: MutationDef | null;
  perks: Partial<Record<PerkId, number>>;
  upgradeChoices: UpgradeChoice[];
  waveBonus: number;
  runShards: number;
  totalShards: number;
  muted: boolean;
  isNewBest: boolean;
  lowHp: boolean;
  toast: { id: number; title: string; subtitle: string; accent: string } | null;
  mapEventLabel: string | null;
  runAchievements: AchievementId[];
  runWeapons: RunSummaryWeapon[];
  evolutionsEarned: string[];
  bloodMoonActive: boolean;
  bloodMoonTimeLeft: number;
  cutscene: {
    title: string;
    subtitle: string;
    accent: string;
    category: 'boss' | 'evolution' | 'legendary';
    iconUrl?: string;
  } | null;
  classId: SurvivorClassId;
  stashesFound: number;
  totalStashes: number;
  killCamText: string | null;
  turrets: number;
  maxTurrets: number;
  mines: number;
  maxMines: number;
  weatherKind: WeatherKind;
  weatherLabel: string | null;
  inShelter: boolean;
  shoveReady: boolean;
  shoveCooldownRatio: number;
  meleeId: MeleeWeaponId;
  meleeName: string;
  meleeTier: number;
  relics: RelicId[];
  companionsCount: number;
  survivorsRescued: number;
  flares: number;
  maxFlares: number;
  squadStance: SquadStance;
  rerollsLeft: number;
  banishesLeft: number;
  worldMapOpen: boolean;
  worldMap: WorldMapSnapshot | null;
  currentRegion: import('./regions').RegionId;
  playerHitFlash: number;
  holdoutProgress: number | null;
  holdoutLabel: string | null;
  interactionHint: 'search' | 'swap' | null;
  subtitle: { text: string; speaker: string } | null;
}

export interface RectObstacle {
  id: string;
  kind:
    | 'fountain'
    | 'planter'
    | 'crate'
    | 'bollard'
    | 'crypt'
    | 'headstone'
    | 'pillar'
    | 'acunit'
    | 'skylight'
    | 'building_teal'
    | 'building_brick'
    | 'dumpster'
    | 'bench'
    | 'fence'
    | 'tree'
    | 'water_tower';
  x: number;
  y: number;
  w: number;
  h: number;
  blocksBullets: boolean;
}

export interface LampNode {
  x: number;
  y: number;
  radius: number;
  phase: number;
}
