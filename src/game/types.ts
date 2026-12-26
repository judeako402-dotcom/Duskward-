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
  | 'flamer';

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
  | 'spitter'
  | 'screamer'
  | 'boomer'
  | 'boss_alpha'
  | 'boss_juggernaut'
  | 'boss_reaper'
  | 'boss_amalgam';

export type PickupKind = 'medkit' | 'overdrive' | 'relic' | 'molotov' | 'shard';

export type MetaUpgradeId =
  | 'vitality'
  | 'firepower'
  | 'hands'
  | 'boots'
  | 'satchel'
  | 'luck';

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

export interface MetaProfile {
  shards: number;
  upgrades: Record<MetaUpgradeId, number>;
  unlockedWeapons: WeaponId[];
  selectedStarter: WeaponId;
  selectedClass?: SurvivorClassId;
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
  reloading: boolean;
  empowered: boolean;
  evolved?: boolean;
}

export interface UpgradeChoice {
  uid: string;
  kind: 'weapon' | 'perk' | 'evolution';
  id: WeaponId | PerkId;
  title: string;
  subtitle: string;
  description: string;
  statDelta: string;
  accent: string;
  level?: number;
  maxLevel?: number;
  synergyHint?: string;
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
  reloading: boolean;
  reloadProgress: number;
  activeReloadWindow: [number, number] | null;
  activeReloadFailed: boolean;
  empoweredMag: boolean;
  dashReady: boolean;
  dashCooldownRatio: number;
  weaponId: WeaponId;
  weaponName: string;
  weaponTier: number;
  slots: [WeaponSlotHud, WeaponSlotHud | null];
  activeSlot: 0 | 1;
  molotovs: number;
  maxMolotovs: number;
  molotovCooldownRatio: number;
  score: number;
  bestScore: number;
  wave: number;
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
  ultCharge: number;
  ultReady: boolean;
  stashesFound: number;
  totalStashes: number;
  killCamText: string | null;
}

export interface RectObstacle {
  id: string;
  kind: 'fountain' | 'planter' | 'crate' | 'bollard' | 'crypt' | 'headstone' | 'pillar' | 'acunit' | 'skylight';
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
