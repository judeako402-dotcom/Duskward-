import { gameAudio } from './audio';
import {
  DamageQueue,
  FixedTimestepClock,
  FlowField,
  PriorityEventQueue,
  SpatialHashGrid,
  sampleWaveIntensity,
  swapAndPop,
} from './sim';
import {
  CHUNK_H,
  CHUNK_W,
  CHUNK_WALL_T,
  clearChunkCaches,
  generateChunkData,
  getChunkBiome,
  getChunkCanvas,
  getChunkDecalCanvas,
  getChunkKey,
  worldToChunkCoords,
  type ChunkData,
  type ChunkLampNode,
} from './chunks';
import { ACHIEVEMENT_MAP } from './codex';
import { MAP_DEFS } from './maps';
import { REGION_BIOME_POOLS, REGION_PROFILES, type RegionId } from './regions';
import { getWaveMutation, SURVIVOR_CLASS_MAP, SURVIVOR_SKIN_MAP } from './meta';
import {
  ARENA_H,
  ARENA_W,
  getEnemyIconDataUrl,
  getEvolvedWeaponIconDataUrl,
  getMeleeIconDataUrl,
  getPixelBank,
  getUpgradeIconDataUrl,
  WALL_T,
  ZOMBIE_OUTFITS,
  type PixelBank,
  type ZombieOutfit,
} from './pixelArt';
import {
  awardRunMeta,
  getBestScore,
  loadCodex,
  loadMetaProfile,
  loadTouchSettings,
  recordPlayedMap,
  saveCodex,
  saveSelectedMap,
  unlockAchievement,
} from './storage';
import type {
  AchievementId,
  CodexStats,
  EnemyKind,
  GameState,
  HudSnapshot,
  MapId,
  MeleeWeaponId,
  MetaProfile,
  MutationDef,
  PerkId,
  PickupKind,
  RectObstacle,
  RelicId,
  RunSummaryWeapon,
  SquadStance,
  SurvivorClassId,
  SurvivorSkinId,
  TouchSettings,
  UpgradeChoice,
  WeaponId,
  WeaponRarity,
  WeaponSlotHud,
  WeatherKind,
  WorldMapSnapshot,
} from './types';
import {
  generateUpgradeChoices,
  MELEE_WEAPONS,
  pickScavengeWeaponId,
  RELICS,
  rollWeaponRarity,
  WEAPON_AMMO_PACKS,
  WEAPON_EVOLUTIONS,
  WEAPON_RARITIES,
  WEAPONS,
} from './weapons';

interface WeaponSlotState {
  id: WeaponId;
  tier: number;
  rarity: WeaponRarity;
  ammo: number;
  reserveAmmo: number;
  reloadTimer: number;
  reloadTotal: number;
  evolved: boolean;
  kills: number;
  epicLeechKills?: number;
}

interface LootContainer {
  id: string;
  chunkKey: string;
  kind: 'locker' | 'shelf' | 'rubble';
  x: number;
  y: number;
  w: number;
  h: number;
  opened: boolean;
  progress: number;
  hitFlash: number;
}

interface Crow {
  id: string;
  chunkKey: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  state: 'perched' | 'flying';
  phase: number;
  peckTimer: number;
  wingPhase: number;
}

interface VolatileBurst {
  x: number;
  y: number;
  radius: number;
  timer: number;
  maxTimer: number;
}

interface RevealCache {
  x: number;
  y: number;
  accent: string;
  label: string;
  timer: number;
  duration: number;
  stage: number; // 0 = shake/glint, 1 = latch pop, 2 = suspense beat, 3 = burst
  rare: boolean;
  onBurst: () => void;
}

interface OilSlick {
  id: string;
  chunkKey: string;
  x: number;
  y: number;
  rx: number;
  ry: number;
  burning: boolean;
  burnTimer: number;
  burnTick: number;
  spreadTimer: number;
  spreadDone: boolean;
  life: number; // -1 = permanent chunk slick, >0 = temporary spill
}

interface VendingMachine {
  id: string;
  chunkKey: string;
  x: number;
  y: number;
  w: number;
  h: number;
  theme: 'soda' | 'med' | 'ammo';
  opened: boolean;
  hitFlash: number;
  progress: number;
}

interface BoardedWindow {
  id: string;
  chunkKey: string;
  x: number;
  y: number;
  w: number;
  h: number;
  planks: number; // 0 = breached (zombies emerge!), 1..3 = boarded
  maxPlanks: number;
  breachTick: number;
  spawnCooldown: number;
  hitFlash: number;
}

interface BreakerBox {
  id: string;
  chunkKey: string;
  x: number;
  y: number;
  w: number;
  h: number;
  hitFlash: number;
  toggleCooldown: number;
}

interface Workbench {
  id: string;
  chunkKey: string;
  x: number;
  y: number;
  w: number;
  h: number;
  usesLeft: number;
  hitFlash: number;
  useCooldown: number;
}

interface EscapeGrate {
  id: string;
  chunkKey: string;
  pairId: string;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  label: string;
}

interface TrainEvent {
  phase: 'idle' | 'warning' | 'rush';
  timer: number;
  lane: 0 | 1; // 0 = upper rail right->left, 1 = lower rail left->right
  x: number;
  len: number;
  hitIds: Set<number>;
}

interface SupplyDrop {
  x: number;
  y: number;
  timer: number; // >0 descending, <=0 landed
  life: number;
}

interface WeatherStreak {
  x: number;
  y: number;
  len: number;
  spd: number;
}

interface FogBand {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  alpha: number;
}

interface SecretStash {
  id: string;
  chunkKey: string;
  biome: MapId;
  x: number;
  y: number;
  radius: number;
  opened: boolean;
  hp: number;
  hitFlash: number;
}

interface Barricade {
  id: string;
  chunkKey: string;
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  hitFlash: number;
}

interface GraveHand {
  id: string;
  chunkKey: string;
  x: number;
  y: number;
  phase: 'idle' | 'telegraph' | 'grab';
  timer: number;
  cooldown: number;
}

interface Turret {
  id: number;
  x: number;
  y: number;
  angle: number;
  hp: number;
  maxHp: number;
  life: number;
  maxLife: number;
  fireTimer: number;
  muzzleFlash: number;
}

interface ProximityMine {
  id: number;
  x: number;
  y: number;
  armTimer: number;
  armed: boolean;
  beepTimer: number;
  life: number;
}

interface HitIndicator {
  angle: number;
  life: number;
  maxLife: number;
}

interface Player {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  angle: number;
  hp: number;
  maxHp: number;
  walkPhase: number;
  hitFlash: number;
  invuln: number;
  dashTimer: number;
  dashCooldown: number;
  dashDirX: number;
  dashDirY: number;
  recoil: number;
  muzzleFlash: number;
  squashX: number;
  squashY: number;
  slots: [WeaponSlotState | null, WeaponSlotState | null];
  activeSlot: 0 | 1;
  fireTimer: number;
  overdriveTimer: number;
  killsSinceHeal: number;
  molotovs: number;
  maxMolotovs: number;
  molotovCooldown: number;
  dashTrail: Array<{ x: number; y: number; life: number }>;
}

interface Enemy {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  scoreValue: number;
  shardValue: number;
  angle: number;
  walkPhase: number;
  hitFlash: number;
  burnTimer: number;
  burnTick: number;
  rallyTimer: number;
  squash: number;
  attackCooldown: number;
  windupTimer: number;
  windupType: 'none' | 'lunge' | 'rush' | 'slam' | 'spit' | 'screech' | 'detonate' | 'summon';
  rushTimer: number;
  rushDirX: number;
  rushDirY: number;
  slamRadius: number;
  spawnAnim: number;
  trait: 'stalker' | 'flanker' | 'lurker' | 'berserk';
  weaveSign: number;
  weavePhase: number;
  limbsLost: number;
  enraged: boolean;
  enrageTimer: number;
  mergeScale: number;
  mergeCount: number;
  mergeCooldown: number;
  mergeTargets: Array<{ x: number; y: number }>;
  outfit: ZombieOutfit;
  gait: 'shamble' | 'limp' | 'bound' | 'waddle' | 'twitch';
  gaitRate: number;
  recentDamage: number;
  recentDamageTimer: number;
  beingAbsorbed?: boolean;
  absorbScale?: number;
  crawling?: boolean;
  stunTimer: number;
  chillTimer: number;
  shieldBrokenTimer: number;
  wardenPhase: 1 | 2 | 3;
  stalkerAlpha: number;
  stalkerPhaseTimer: number;
  isElite?: boolean;
  wallSplatCooldown?: number;
  isWaveEnemy?: boolean;
  mutationTier?: number;
  districtVariant?: 'warden_scout' | 'rail_runner' | 'rooftop_roofer' | 'mist_revenant';
}

interface Companion {
  id: number;
  role: 'rifle' | 'medic';
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  hp: number;
  maxHp: number;
  downed: boolean;
  reviveTimer: number;
  fireTimer: number;
  healTimer: number;
  walkPhase: number;
  recoil: number;
  muzzleFlash: number;
  hitFlash: number;
}

interface StrandedSurvivor {
  id: string;
  chunkKey: string;
  role: 'rifle' | 'medic';
  name: string;
  x: number;
  y: number;
  rescueProgress: number; // 0..1
  rescued: boolean;
}

interface LightningArc {
  points: Array<{ x: number; y: number }>;
  life: number;
  maxLife: number;
  color: string;
}

interface AlarmCar {
  id: string;
  chunkKey: string;
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  wrecked: boolean;
  hp: number;
  maxHp: number;
  alarmTimer: number;
  alarmChirp: number;
  exploded: boolean;
  hitFlash: number;
}

interface RainPuddle {
  id: string;
  chunkKey: string;
  x: number;
  y: number;
  rx: number;
  ry: number;
  electrifiedTimer: number;
  zapTick: number;
}

interface DecoyFlare {
  x: number;
  y: number;
  vx: number;
  vy: number;
  z: number;
  vz: number;
  life: number;
  maxLife: number;
  smokeTick: number;
}

interface HoldoutBeacon {
  id: string;
  chunkKey: string;
  x: number;
  y: number;
  radius: number;
  active: boolean;
  completed: boolean;
  progress: number; // 0..10s
  duration: number;
  spawnTick: number;
  label: string;
}

interface SwayTree {
  id: string;
  chunkKey: string;
  x: number;
  y: number;
  radius: number;
  hue: string;
  shade: string;
  phase: number;
}

interface PropEntity {
  id: number;
  chunkKey?: string;
  kind: 'barrel' | 'crate';
  x: number;
  y: number;
  radius: number;
  hp: number;
  maxHp: number;
  hitFlash: number;
}

interface Projectile {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  life: number;
  maxLife: number;
  color: string;
  knockback: number;
  pierceLeft: number;
  bouncesLeft: number;
  hitIds: Set<number>;
  isBeam?: boolean;
  isFlame?: boolean;
  weaponId?: WeaponId;
  explosiveRadius?: number;
  siphonBonus?: number;
  heavyBlast?: boolean;
  evolved?: boolean;
}

interface ThrownMolotov {
  x: number;
  y: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  progress: number;
  duration: number;
}

interface FirePool {
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  tickTimer: number;
}

interface AcidGlob {
  x: number;
  y: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  progress: number;
  duration: number;
}

interface AcidPool {
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  drag: number;
}

interface Gib {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  color: string;
  stainColor: string;
  life: number;
  shape?: 'chunk' | 'arm' | 'leg';
  angle?: number;
  vAngle?: number;
  boneColor?: string;
  sleeveColor?: string;
}

interface ShellCasing {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  color: string;
  life: number;
}

interface ShockRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
  lineWidth: number;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

interface Pickup {
  x: number;
  y: number;
  kind: PickupKind;
  life: number;
  bobPhase: number;
  weaponId?: WeaponId;
  rarity?: WeaponRarity;
  amount?: number;
}

interface LeafParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  color: string;
  size: number;
}

interface GhostTrail {
  x: number;
  y: number;
  life: number;
  color: string;
}

interface TitleSilhouette {
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  kind: EnemyKind;
  outfit: ZombieOutfit;
  gait: Enemy['gait'];
}

interface SpawnEntry {
  kind: EnemyKind;
  delay: number;
  gateIndex: number;
}

function isBossKind(kind: EnemyKind): boolean {
  return (
    kind === 'boss_alpha' ||
    kind === 'boss_juggernaut' ||
    kind === 'boss_reaper' ||
    kind === 'boss_amalgam' ||
    kind === 'boss_warden'
  );
}

function getBossLabel(kind: EnemyKind): string {
  if (kind === 'boss_juggernaut') return 'Plague Juggernaut';
  if (kind === 'boss_reaper') return 'Reaper Stalker';
  if (kind === 'boss_amalgam') return 'The Amalgam';
  if (kind === 'boss_warden') return 'Iron Warden';
  return 'Dusk Alpha';
}

export class DuskwardEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private bank: PixelBank;
  private lightCanvas: HTMLCanvasElement;
  private lightCtx: CanvasRenderingContext2D;
  private onHudUpdate: (snap: HudSnapshot) => void;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private worldTime = 0;
  private hudEmitTimer = 0;
  private lastHudKey = '';

  // Infinite randomized chunk world state
  private worldSeed = Math.floor(Math.random() * 1_000_000_000);
  private currentRegion: RegionId = 'luzon_purok';
  private loadedChunks = new Map<string, ChunkData>();
  private loadedSolidRects: RectObstacle[] = [];
  private loadedLamps: ChunkLampNode[] = [];
  private lastPlayerChunkKey = '';
  private brokenLampIds = new Set<string>();
  private openedStashIds = new Set<string>();
  private rescuedSurvivorIds = new Set<string>();
  private strandedSurvivors: StrandedSurvivor[] = [];
  private companions: Companion[] = [];
  private nextCompanionId = 1;
  private survivorsRescued = 0;
  private relics: RelicId[] = [];
  private lightningArcs: LightningArc[] = [];
  private shoveCooldown = 0;
  private shoveSlashTimer = 0;
  private shoveSlashAngle = 0;
  private shoveQueued = false;
  private meleeId: MeleeWeaponId = 'knife';
  private destroyedBarricadeIds = new Set<string>();
  private spawnedChunkKeys = new Set<string>();
  private roamingChunkKeys = new Set<string>();
  private discoveredChunks = new Map<string, { cx: number; cy: number; biome: MapId }>();
  private alarmCars: AlarmCar[] = [];
  private explodedCarIds = new Set<string>();
  private puddles: RainPuddle[] = [];
  private decoyFlares: DecoyFlare[] = [];
  private holdouts: HoldoutBeacon[] = [];
  private completedHoldoutIds = new Set<string>();
  private swayTrees: SwayTree[] = [];
  private flareStock = 2;
  private maxFlares = 3;
  private flareCooldown = 0;
  private flareQueued = false;
  private squadStance: SquadStance = 'follow';
  private worldMapOpen = false;
  private rerollsLeft = 2;
  private banishesLeft = 2;
  private banishedUpgradeKeys: string[] = [];
  private lootContainers: LootContainer[] = [];
  private openedLockerIds = new Set<string>();
  private searchNoise: { x: number; y: number; timer: number } | null = null;
  private heavyLockerNoteShown = false;
  private distressCuePlayed = false;
  private crows: Crow[] = [];
  private roofAlphas = new Map<string, number>();
  private volatileBursts: VolatileBurst[] = [];
  private revealCaches: RevealCache[] = [];
  private oilSlicks: OilSlick[] = [];
  private vendingMachines: VendingMachine[] = [];
  private poppedVendingIds = new Set<string>();
  private heartbeatTimer = 0;
  private boardedWindows: BoardedWindow[] = [];
  private breakerBoxes: BreakerBox[] = [];
  private workbenches: Workbench[] = [];
  private escapeGrates: EscapeGrate[] = [];
  private powerOn = true;
  private escapeCooldown = 0;
  private windowPlankStates = new Map<string, number>();
  private workbenchUses = new Map<string, number>();

  private viewW = 1280;
  private viewH = 720;
  private dpr = 1;
  private renderScale = 2.0;
  private camX = CHUNK_W / 2;
  private camY = CHUNK_H / 2 + 80;
  private renderOffsetX = 0;
  private renderOffsetY = 0;

  private state: GameState = 'TITLE_MENU';
  private mapId: MapId = 'square';
  private lastPlayerStepFrame = 0;
  private meta: MetaProfile = loadMetaProfile();
  private hitstopTimer = 0;
  private shakeMag = 0;
  private shakeX = 0;
  private shakeY = 0;
  private shakeKickX = 0;
  private shakeKickY = 0;

  private player: Player;
  private perks: Partial<Record<PerkId, number>> = {};
  private enemies: Enemy[] = [];
  private props: PropEntity[] = [];
  private nextEnemyId = 1;
  private nextPropId = 1;
  private projectiles: Projectile[] = [];
  private molotovsThrown: ThrownMolotov[] = [];
  private firePools: FirePool[] = [];
  private acidGlobs: AcidGlob[] = [];
  private acidPools: AcidPool[] = [];
  private particles: Particle[] = [];
  private gibs: Gib[] = [];
  private shells: ShellCasing[] = [];
  private rings: ShockRing[] = [];
  private floats: FloatingText[] = [];
  private pickups: Pickup[] = [];
  private ghosts: GhostTrail[] = [];
  private leaves: LeafParticle[] = [];
  private titleSilhouettes: TitleSilhouette[] = [];

  private score = 0;
  private bestScore = getBestScore();
  private isNewBest = false;
  private runShards = 0;
  private metaAwarded = false;
  private wave = 1;
  private activeMutation: MutationDef | null = null;
  private waveQueue: SpawnEntry[] = [];
  private waveClearDelay = 0;
  private waveKills = 0;
  private waveKillTarget = 12;
  private waveThreat = 0;
  private waveThreatDuration = 56;
  private waveMutationTier = 0;
  private waveAdvancing = false;
  private lastKillTime = 0;
  private dryFireCooldown = 0;
  private lootedChunkKeys = new Set<string>();
  private waveBannerText = '';
  private waveBannerSub = '';
  private waveBannerTimer = 0;
  private waveBonus = 0;
  private kills = 0;
  private combo = 0;
  private comboTimer = 0;
  private bestCombo = 0;
  private upgradeChoices: UpgradeChoice[] = [];

  // Codex, Achievements & Run Tracking
  private codexStats: CodexStats = loadCodex();
  private codexDirty = false;
  private runAchievements: AchievementId[] = [];
  private toastQueue: Array<{ id: number; title: string; subtitle: string; accent: string }> = [];
  private activeToast: { id: number; title: string; subtitle: string; accent: string } | null = null;
  private toastTimer = 0;
  private nextToastId = 1;
  private runMolotovKills = 0;
  private evolutionsEarned: string[] = [];
  private currentExplosionKills = 0;
  private inExplosion = false;
  private inFireTick = false;

  // Map Events, Dynamic Weather & Lighting
  private fountainPulseTimer = 11;
  private fountainChargeTimer = 0;
  private fogSurgeCooldown = 14;
  private fogSurgeTimer = 0;
  private train: TrainEvent = { phase: 'idle', timer: 13, lane: 0, x: 0, len: 290, hitIds: new Set() };
  private supplyDropTimer = 15;
  private supplyDrops: SupplyDrop[] = [];
  private weatherStreaks: WeatherStreak[] = [];
  private fogBands: FogBand[] = [];
  private lightningTimer = 9;
  private lightningFlash = 0;
  private mapEventLabel: string | null = null;
  private mapEventTimer = 0;

  // Blood Moon & Short Cinematic Cutscenes
  private bloodMoonTimer = 0;
  private bloodMoonCooldown = 36;
  private bloodMoonTriggeredWave = 0;
  private cutscene: {
    active: boolean;
    timer: number;
    duration: number;
    focusX: number;
    focusY: number;
    title: string;
    subtitle: string;
    accent: string;
    prevZoom: number;
    category: 'boss' | 'evolution' | 'legendary';
    iconUrl?: string;
  } | null = null;
  // Subtitles (from voice clips / TTS)
  private subtitle: { text: string; speaker: string } | null = null;
  private lastBiome: MapId = 'square';
  private maxWeaponCutsceneShown = false;
  private tempestShotCount = 0;

  // Round 5: Survivor traits, Exploration, Hazards & Kill Cam
  private classId: SurvivorClassId = 'vanguard';
  private skinId: SurvivorSkinId = 'town_guard';
  private stashes: SecretStash[] = [];
  private barricades: Barricade[] = [];
  private graveHands: GraveHand[] = [];
  private liveRailTimer = 5.5;
  private liveRailActive = false;
  private liveRailCooldown = 0;
  private playerGrabTimer = 0;
  private groanTimer = 2.6;
  private killCamTimer = 0;
  private killCamDuration = 1.15;
  private killCamPrevZoom = 1.8;
  private killCamX = 0;
  private killCamY = 0;
  private killCamText: string | null = null;

  // Round 6: Gadgets, Weather Hazards, Hit Indicators & Touch Settings
  private turrets: Turret[] = [];
  private mines: ProximityMine[] = [];
  private nextGadgetId = 1;
  private turretStock = 1;
  private maxTurrets = 2;
  private mineStock = 2;
  private maxMines = 3;
  private turretQueued = false;
  private mineQueued = false;
  private weatherKind: WeatherKind = 'clear';
  private weatherTimer = 18;
  private windDirX = 1;
  private windDirY = 0.2;
  private windStrength = 0;
  private weatherLabel: string | null = null;
  private inShelter = false;
  private acidTickTimer = 0;
  private lightningBolt: Array<{ x: number; y: number }> | null = null;
  private hitIndicators: HitIndicator[] = [];
  private touchAimAssist = loadTouchSettings().aimAssist;
  private dynamicSpawnGates: Array<{ x: number; y: number }> = [
    { x: CHUNK_W / 2, y: 120 },
    { x: CHUNK_W / 2, y: CHUNK_H - 120 },
    { x: 120, y: CHUNK_H / 2 },
    { x: CHUNK_W - 120, y: CHUNK_H / 2 },
  ];

  // Input state: separated held vs justPressed
  private heldKeys = new Set<string>();
  private mouseDown = false;
  private mouseScreenX = 0;
  private mouseScreenY = 0;
  private mouseWorldX = CHUNK_W / 2 + 80;
  private mouseWorldY = CHUNK_H / 2;
  private pointerActive = false;
  private dashBufferTimer = 0;
  private reloadQueued = false;
  private molotovQueued = false;
  private swapQueued = false;
  private touchMoveX = 0;
  private touchMoveY = 0;
  private touchAimX = 0;
  private touchAimY = 0;
  private touchAimActive = false;
  private touchFiring = false;
  private gateWarnTimers = [0, 0, 0, 0];
  private pausedFrameRendered = false;
  private readonly fixedClock = new FixedTimestepClock();
  private readonly enemyGrid = new SpatialHashGrid<Enemy>(64);
  private readonly flowField = new FlowField(31, 31, 48);
  private readonly damageQueue = new DamageQueue<Enemy>();
  private readonly eventQueue = new PriorityEventQueue();
  private particleCursor = 0;

  constructor(canvas: HTMLCanvasElement, onHudUpdate: (snap: HudSnapshot) => void) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    this.bank = getPixelBank();

    this.lightCanvas = document.createElement('canvas');
    this.lightCanvas.width = 480;
    this.lightCanvas.height = 270;
    this.lightCtx = this.lightCanvas.getContext('2d')!;

    this.onHudUpdate = onHudUpdate;
    this.mapId = getChunkBiome(this.worldSeed, 0, 0, REGION_BIOME_POOLS[this.currentRegion]);
    this.lastBiome = this.mapId;
    this.ensureChunksAround(CHUNK_W / 2, CHUNK_H / 2, false);
    this.player = this.createInitialPlayer();

    this.initAmbientLeaves();
    this.initWeather();
    this.resetWorldEffects();
    this.initTitleSilhouettes();
    gameAudio.setMapAmbience(this.mapId);
    this.bindEvents();
    this.handleResize();
    this.emitHud(true);
  }

  setMap(mapId: MapId): void {
    this.mapId = mapId;
    this.lastBiome = mapId;
    saveSelectedMap(mapId);
    this.initAmbientLeaves();
    this.initWeather();
    this.resetWorldEffects();
    this.initTitleSilhouettes();
    gameAudio.setMapAmbience(mapId);
    this.emitHud(true);
  }

  setTouchSettings(settings: TouchSettings): void {
    this.touchAimAssist = settings.aimAssist;
  }

  skipCutscene(): void {
    if (!this.cutscene) return;
    this.renderScale = this.cutscene.prevZoom;
    this.cutscene = null;
    this.emitHud(true);
  }

  setTouchMove(x: number, y: number): void {
    this.touchMoveX = x;
    this.touchMoveY = y;
  }

  setTouchAim(x: number, y: number, active: boolean, firing: boolean): void {
    this.touchAimX = x;
    this.touchAimY = y;
    this.touchAimActive = active;
    this.touchFiring = firing;
  }

  triggerDash(): void {
    if (this.state === 'PLAYING') this.dashBufferTimer = 0.14;
  }

  triggerReload(): void {
    if (this.state === 'PLAYING') this.reloadQueued = true;
  }

  triggerMolotov(): void {
    if (this.state === 'PLAYING') this.molotovQueued = true;
  }

  triggerTurret(): void {
    if (this.state === 'PLAYING') this.turretQueued = true;
  }

  triggerMine(): void {
    if (this.state === 'PLAYING') this.mineQueued = true;
  }

  private getMaxReserveForSlot(slot: WeaponSlotState): number {
    const base = WEAPON_AMMO_PACKS[slot.id].maxReserve;
    const rarityMult = WEAPON_RARITIES[slot.rarity ?? 'common'].reserveMult;
    return Math.round(base * rarityMult);
  }

  private createWeaponSlot(id: WeaponId, tier = 1, rarity: WeaponRarity = 'common'): WeaponSlotState {
    const def = WEAPONS[id];
    const pack = WEAPON_AMMO_PACKS[id];
    const rDef = WEAPON_RARITIES[rarity];
    return {
      id,
      tier,
      rarity,
      ammo: Math.round(def.magSize * rDef.magMult),
      reserveAmmo: Math.round(pack.startReserve * rDef.reserveMult),
      reloadTimer: 0,
      reloadTotal: Math.max(0.24, def.reloadTime * rDef.reloadMult),
      evolved: false,
      kills: 0,
      epicLeechKills: 0,
    };
  }

  private rebuildChunkCollisionCache(): void {
    const rects: RectObstacle[] = [];
    const lamps: ChunkLampNode[] = [];
    for (const chunk of this.loadedChunks.values()) {
      for (const r of chunk.borderWalls) rects.push(r);
      for (const o of chunk.obstacles) rects.push(o);
      for (const l of chunk.lamps) lamps.push(l);
    }
    this.loadedSolidRects = rects;
    this.loadedLamps = lamps;
  }

  private isPointInCover(wx: number, wy: number): boolean {
    const { cx, cy } = worldToChunkCoords(wx, wy);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const chunk = this.loadedChunks.get(getChunkKey(cx + dx, cy + dy));
        if (!chunk) continue;
        for (const cz of chunk.coverZones) {
          if (wx >= cz.x && wx <= cz.x + cz.w && wy >= cz.y && wy <= cz.y + cz.h) {
            return true;
          }
        }
      }
    }
    return false;
  }

  setInteractHeld(held: boolean): void {
    if (this.state !== 'PLAYING') return;
    if (held) {
      if (!this.heldKeys.has('KeyE')) this.tryInteractNearestLandmark();
      this.heldKeys.add('KeyE');
    } else {
      this.heldKeys.delete('KeyE');
    }
  }

  private ensureChunksAround(wx: number, wy: number, populateEntities = true): void {
    const { cx, cy } = worldToChunkCoords(wx, wy);
    const centerKey = getChunkKey(cx, cy);
    if (centerKey === this.lastPlayerChunkKey && this.loadedChunks.size > 0 && !populateEntities) return;
    const sameCenter = centerKey === this.lastPlayerChunkKey && this.loadedChunks.size > 0;
    this.lastPlayerChunkKey = centerKey;

    const neededKeys = new Set<string>();
    let changed = false;

    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const ncx = cx + dx;
        const ncy = cy + dy;
        const key = getChunkKey(ncx, ncy);
        neededKeys.add(key);
        let data = this.loadedChunks.get(key);
        if (!data) {
          data = generateChunkData(this.worldSeed, ncx, ncy, REGION_BIOME_POOLS[this.currentRegion]);
          this.loadedChunks.set(key, data);
          changed = true;
        }
        if (populateEntities && !this.spawnedChunkKeys.has(key)) {
          this.populateChunkEntities(data);
        }
      }
    }
    if (sameCenter && !changed) return;

    // Unload chunks further than 1 ring away to keep memory & collision tiny
    for (const [key] of this.loadedChunks) {
      if (!neededKeys.has(key)) {
        this.loadedChunks.delete(key);
        this.barricades = this.barricades.filter((b) => b.chunkKey !== key);
        this.graveHands = this.graveHands.filter((g) => g.chunkKey !== key);
        this.stashes = this.stashes.filter((s) => s.chunkKey !== key);
        this.props = this.props.filter((pr) => pr.chunkKey !== key);
        changed = true;
      }
    }

    if (changed) {
      this.rebuildChunkCollisionCache();
    }
  }

  private populateChunkEntities(chunk: ChunkData): void {
    if (!this.spawnedChunkKeys.has(chunk.key)) {
      this.spawnedChunkKeys.add(chunk.key);
      for (const b of chunk.barricades) {
        if (this.destroyedBarricadeIds.has(b.id)) continue;
        this.barricades.push({
          id: b.id,
          chunkKey: chunk.key,
          x: b.x,
          y: b.y,
          w: b.w,
          h: b.h,
          hp: 90,
          maxHp: 90,
          hitFlash: 0,
        });
      }
      // 1-2 fresh interactive barrels/crates per newly visited chunk
      const spots = chunk.propSpots;
      const take = Math.min(2, spots.length);
      for (let i = 0; i < take; i++) {
        const sp = spots[i];
        const kind: 'barrel' | 'crate' = (i + chunk.cx + chunk.cy) % 2 === 0 ? 'barrel' : 'crate';
        this.props.push({
          id: this.nextPropId++,
          chunkKey: chunk.key,
          kind,
          x: sp.x,
          y: sp.y,
          radius: 12,
          hp: kind === 'barrel' ? 28 : 34,
          maxHp: kind === 'barrel' ? 28 : 34,
          hitFlash: 0,
        });
      }
    }
    for (const g of chunk.graveSpots) {
      if (!this.graveHands.some((gh) => gh.id === g.id)) {
        this.graveHands.push({
          id: g.id,
          chunkKey: chunk.key,
          x: g.x,
          y: g.y,
          phase: 'idle',
          timer: 0,
          cooldown: 3.5 + Math.random() * 4,
        });
      }
    }
    if (chunk.stashSpot && !this.openedStashIds.has(chunk.stashSpot.id)) {
      if (!this.stashes.some((s) => s.id === chunk.stashSpot!.id)) {
        this.stashes.push({
          id: chunk.stashSpot.id,
          chunkKey: chunk.key,
          biome: chunk.stashSpot.biome,
          x: chunk.stashSpot.x,
          y: chunk.stashSpot.y,
          radius: 16,
          opened: false,
          hp: 45,
          hitFlash: 0,
        });
      }
    }
    // Spawn rescueable Stranded Survivors occasionally in outer chunks (deterministic hash per chunk)
    const sHash = Math.abs(Math.imul(chunk.cx * 73856093 ^ chunk.cy * 19349663 ^ this.worldSeed, 2654435761)) % 100;
    const isOrigin = Math.abs(chunk.cx) <= 1 && Math.abs(chunk.cy) <= 1;
    const survId = `surv_${chunk.cx}_${chunk.cy}`;
    if (
      !isOrigin &&
      sHash < 24 &&
      !this.rescuedSurvivorIds.has(survId) &&
      !this.strandedSurvivors.some((s) => s.id === survId)
    ) {
      const names = ['Mira', 'Cole', 'Hana', 'Tomas', 'Nora', 'Eli', 'Dina', 'Gabe'];
      const sx = chunk.cx * CHUNK_W + CHUNK_W * (0.28 + ((sHash % 5) * 0.11));
      const sy = chunk.cy * CHUNK_H + CHUNK_H * (0.3 + (((sHash >> 3) % 4) * 0.12));
      const blocked = chunk.obstacles.some(
        (o) => sx > o.x - 24 && sx < o.x + o.w + 24 && sy > o.y - 24 && sy < o.y + o.h + 24
      );
      if (!blocked) {
        this.strandedSurvivors.push({
          id: survId,
          chunkKey: chunk.key,
          role: sHash % 2 === 0 ? 'rifle' : 'medic',
          name: names[sHash % names.length],
          x: sx,
          y: sy,
          rescueProgress: 0,
          rescued: false,
        });
      }
    }
    if (this.state === 'PLAYING') {
      this.spawnRoamingZombiesForChunk(chunk);
    }

    // Keep loose supplies visible; firearms are tucked into searchable containers.
    if (this.state === 'PLAYING' && !this.lootedChunkKeys.has(chunk.key)) {
      this.lootedChunkKeys.add(chunk.key);
      for (const iz of chunk.interiorZones) {
        if (Math.random() < 0.62) {
          const wx = iz.x + 26 + Math.random() * Math.max(12, iz.w - 52);
          const wy = iz.y + 34 + Math.random() * Math.max(12, iz.h - 48);
          this.spawnPickup(wx, wy, Math.random() < 0.72 ? 'ammo' : 'medkit');
        }
      }
      const extraDrops = 2 + Math.floor(Math.random() * 2);
      for (let li = 0; li < extraDrops; li++) {
        for (let tries = 0; tries < 10; tries++) {
          const lx = chunk.originX + 90 + Math.random() * (CHUNK_W - 180);
          const ly = chunk.originY + 90 + Math.random() * (CHUNK_H - 180);
          if (chunk.obstacles.some((o) => lx > o.x - 18 && lx < o.x + o.w + 18 && ly > o.y - 18 && ly < o.y + o.h + 18)) continue;
          this.spawnPickup(lx, ly, Math.random() < 0.72 ? 'ammo' : 'medkit');
          break;
        }
      }
    }

    // Track explored chunks for Sector Map (M / Tab)
    this.discoveredChunks.set(chunk.key, { cx: chunk.cx, cy: chunk.cy, biome: chunk.biome });

    // Deterministic chunk environmental traps: Alarm Cars, Puddles, Oil Slicks, Vending Machines & Holdout Beacons
    const cHash = Math.abs(Math.imul(chunk.cx * 1597334677 ^ chunk.cy * 3812015801 ^ this.worldSeed, 2654435761));
    if (chunk.biome !== 'subway') {
      const carColors = ['#6b423b', '#3f5466', '#615e4b', '#4d4757'];
      const carId = `car_${chunk.cx}_${chunk.cy}_0`;
      if (!this.explodedCarIds.has(carId) && !this.alarmCars.some((c) => c.id === carId)) {
        const cxCar = chunk.originX + CHUNK_WALL_T + 120 + (cHash % 5) * 180;
        const cyCar = chunk.originY + (cHash % 2 === 0 ? 150 : CHUNK_H - 210);
        const blocked =
          chunk.obstacles.some((o) => cxCar + 64 > o.x - 16 && cxCar < o.x + o.w + 16 && cyCar + 34 > o.y - 16 && cyCar < o.y + o.h + 16) ||
          Math.hypot(cxCar + 30 - (chunk.originX + CHUNK_W / 2), cyCar + 16 - (chunk.originY + CHUNK_H / 2)) < 120;
        if (!blocked) {
          this.alarmCars.push({
            id: carId,
            chunkKey: chunk.key,
            x: cxCar,
            y: cyCar,
            w: 62,
            h: 32,
            color: carColors[(cHash >>> 3) % carColors.length],
            wrecked: (cHash & 1) === 1 && chunk.biome === 'cemetery',
            hp: 95,
            maxHp: 95,
            alarmTimer: 0,
            alarmChirp: 0,
            exploded: false,
            hitFlash: 0,
          });
        }
      }
    }

    // 2 reflective puddles per chunk (shimmer in lightning & conduct electricity!)
    for (let pi = 0; pi < 2; pi++) {
      const pId = `pud_${chunk.cx}_${chunk.cy}_${pi}`;
      if (this.puddles.some((pd) => pd.id === pId)) continue;
      const pSeed = Math.abs(Math.imul(cHash + pi * 997, 2246822519));
      const px = chunk.originX + CHUNK_WALL_T + 140 + (pSeed % (CHUNK_W - CHUNK_WALL_T * 2 - 280));
      const py = chunk.originY + CHUNK_WALL_T + 110 + (((pSeed >>> 8) % (CHUNK_H - CHUNK_WALL_T * 2 - 220)));
      if (!chunk.obstacles.some((o) => px > o.x - 24 && px < o.x + o.w + 24 && py > o.y - 18 && py < o.y + o.h + 18)) {
        this.puddles.push({
          id: pId,
          chunkKey: chunk.key,
          x: px,
          y: py,
          rx: 28 + (pSeed % 18),
          ry: 16 + ((pSeed >>> 5) % 10),
          electrifiedTimer: 0,
          zapTick: 0,
        });
      }
    }

    // 2 flammable oil slicks per chunk (shoot, spark, molotov, or Tesla to trigger chain ignition!)
    for (let oi = 0; oi < 2; oi++) {
      const oId = `oil_${chunk.cx}_${chunk.cy}_${oi}`;
      if (this.oilSlicks.some((ol) => ol.id === oId)) continue;
      const oSeed = Math.abs(Math.imul(cHash + oi * 1777 + 313, 3266489917));
      const ox = chunk.originX + CHUNK_WALL_T + 150 + (oSeed % (CHUNK_W - CHUNK_WALL_T * 2 - 300));
      const oy = chunk.originY + CHUNK_WALL_T + 125 + (((oSeed >>> 7) % (CHUNK_H - CHUNK_WALL_T * 2 - 250)));
      if (!chunk.obstacles.some((o) => ox > o.x - 26 && ox < o.x + o.w + 26 && oy > o.y - 20 && oy < o.y + o.h + 20)) {
        this.oilSlicks.push({
          id: oId,
          chunkKey: chunk.key,
          x: ox,
          y: oy,
          rx: 26 + (oSeed % 16),
          ry: 15 + ((oSeed >>> 4) % 9),
          burning: false,
          burnTimer: 0,
          burnTick: 0,
          spreadTimer: 0,
          spreadDone: false,
          life: -1,
        });
      }
    }

    // Interactive Vending Machine beside storefront bays (shoot or shove to crack open!)
    const themes: Array<'soda' | 'med' | 'ammo'> = ['soda', 'ammo', 'med'];
    if (chunk.interiorZones.length > 0) {
      const iz = chunk.interiorZones[0];
      const vId = `vend_${chunk.cx}_${chunk.cy}_0`;
      if (!this.vendingMachines.some((vm) => vm.id === vId)) {
        const vx = iz.x + iz.w - 28;
        const vy = iz.y + 12;
        this.vendingMachines.push({
          id: vId,
          chunkKey: chunk.key,
          x: vx,
          y: vy,
          w: 20,
          h: 26,
          theme: themes[cHash % themes.length],
          opened: this.poppedVendingIds.has(vId),
          hitFlash: 0,
          progress: 0,
        });
      }
    } else if (chunk.biome !== 'cemetery') {
      const vId = `vend_${chunk.cx}_${chunk.cy}_0`;
      if (!this.vendingMachines.some((vm) => vm.id === vId)) {
        const vx = chunk.originX + CHUNK_WALL_T + 110 + (cHash % 3) * 240;
        const vy = chunk.originY + CHUNK_WALL_T + 68;
        if (!chunk.obstacles.some((o) => vx + 22 > o.x - 10 && vx < o.x + o.w + 10 && vy + 28 > o.y - 10 && vy < o.y + o.h + 10)) {
          this.vendingMachines.push({
            id: vId,
            chunkKey: chunk.key,
            x: vx,
            y: vy,
            w: 20,
            h: 26,
            theme: themes[cHash % themes.length],
            opened: this.poppedVendingIds.has(vId),
            hitFlash: 0,
            progress: 0,
          });
        }
      }
    }

    // Story Landmarks per Chunk: Boarded Windows, Power Breaker Box, Salvage Workbench & Linked Escape Grates
    if (chunk.interiorZones.length > 0) {
      const iz = chunk.interiorZones[0];
      // Destructible boarded window on front wall of storefront
      const bwId = `win_${chunk.cx}_${chunk.cy}_0`;
      if (!this.boardedWindows.some((bw) => bw.id === bwId)) {
        const savedPlanks = this.windowPlankStates.get(bwId);
        this.boardedWindows.push({
          id: bwId,
          chunkKey: chunk.key,
          x: iz.x + 12,
          y: iz.y + iz.h - 10,
          w: 36,
          h: 12,
          planks: savedPlanks !== undefined ? savedPlanks : 3,
          maxPlanks: 3,
          breachTick: 3.5 + (cHash % 4),
          spawnCooldown: 5.5,
          hitFlash: 0,
        });
      }
      // Salvage Workbench tucked inside the storefront corner
      const wbId = `wb_${chunk.cx}_${chunk.cy}_0`;
      if (!this.workbenches.some((wb) => wb.id === wbId)) {
        const savedUses = this.workbenchUses.get(wbId);
        this.workbenches.push({
          id: wbId,
          chunkKey: chunk.key,
          x: iz.x + 10,
          y: iz.y + 12,
          w: 32,
          h: 16,
          usesLeft: savedUses !== undefined ? savedUses : 3,
          hitFlash: 0,
          useCooldown: 0,
        });
      }
    }

    // Power Breaker Box (toggles streetlamps ON/BLACKOUT for the whole block!)
    const brId = `brk_${chunk.cx}_${chunk.cy}_0`;
    if (!this.breakerBoxes.some((br) => br.id === brId)) {
      const bx =
        chunk.interiorZones.length > 0
          ? chunk.interiorZones[0].x - 24
          : chunk.originX + CHUNK_WALL_T + 88 + (cHash % 2) * 140;
      const by =
        chunk.interiorZones.length > 0
          ? chunk.interiorZones[0].y + 18
          : chunk.originY + CHUNK_WALL_T + 56;
      if (
        bx > chunk.originX + 40 &&
        !chunk.obstacles.some((o) => bx + 18 > o.x - 6 && bx < o.x + o.w + 6 && by + 22 > o.y - 6 && by < o.y + o.h + 6)
      ) {
        this.breakerBoxes.push({
          id: brId,
          chunkKey: chunk.key,
          x: bx,
          y: by,
          w: 16,
          h: 22,
          hitFlash: 0,
          toggleCooldown: 0,
        });
      }
    }

    // Linked Pair of Sewer Grates / Rooftop Escape Hatches across the sector!
    const gIdA = `grate_${chunk.cx}_${chunk.cy}_a`;
    const gIdB = `grate_${chunk.cx}_${chunk.cy}_b`;
    if (!this.escapeGrates.some((g) => g.id === gIdA)) {
      const ax = chunk.originX + CHUNK_WALL_T + 110;
      const ay = chunk.originY + CHUNK_H - CHUNK_WALL_T - 110;
      const bx = chunk.originX + CHUNK_W - CHUNK_WALL_T - 110;
      const by = chunk.originY + CHUNK_WALL_T + 120;
      const label = chunk.biome === 'rooftop' ? 'HATCH' : 'SEWER';
      this.escapeGrates.push(
        { id: gIdA, chunkKey: chunk.key, pairId: gIdB, x: ax, y: ay, targetX: bx, targetY: by, label },
        { id: gIdB, chunkKey: chunk.key, pairId: gIdA, x: bx, y: by, targetX: ax, targetY: ay, label }
      );
    }

    // Swaying wind-reactive trees in Town Square & Cemetery
    if (chunk.biome === 'square' || chunk.biome === 'cemetery') {
      const tCount = chunk.biome === 'cemetery' ? 3 : 2;
      for (let ti = 0; ti < tCount; ti++) {
        const tId = `tree_${chunk.cx}_${chunk.cy}_${ti}`;
        if (this.swayTrees.some((tr) => tr.id === tId)) continue;
        const tSeed = Math.abs(Math.imul(cHash + ti * 1423, 3266489917));
        const tx = chunk.originX + 78 + (ti % 2 === 0 ? 40 : CHUNK_W - 190) + ((tSeed % 60) - 30);
        const ty = chunk.originY + 86 + (ti >= 2 ? CHUNK_H - 180 : (tSeed % 2 === 0 ? 40 : CHUNK_H - 180));
        this.swayTrees.push({
          id: tId,
          chunkKey: chunk.key,
          x: tx,
          y: ty,
          radius: 26 + (tSeed % 10),
          hue: chunk.biome === 'cemetery' ? '#3d5944' : '#567849',
          shade: chunk.biome === 'cemetery' ? '#243629' : '#324a2a',
          phase: (tSeed % 100) * 0.06,
        });
      }
    }

    // Timed Holdout Radio Flare / Vault beacon on select non-origin chunks
    const isHoldoutOrigin = Math.abs(chunk.cx) <= 0 && Math.abs(chunk.cy) <= 0;
    const hId = `hold_${chunk.cx}_${chunk.cy}`;
    if (!isHoldoutOrigin && (cHash % 100) < 28 && !this.completedHoldoutIds.has(hId) && !this.holdouts.some((h) => h.id === hId)) {
      const hx = chunk.originX + CHUNK_W * (0.24 + ((cHash % 5) * 0.13));
      const hy = chunk.originY + CHUNK_H * (0.26 + (((cHash >>> 4) % 4) * 0.15));
      const blocked = chunk.obstacles.some((o) => hx > o.x - 42 && hx < o.x + o.w + 42 && hy > o.y - 42 && hy < o.y + o.h + 42);
      if (!blocked) {
        this.holdouts.push({
          id: hId,
          chunkKey: chunk.key,
          x: hx,
          y: hy,
          radius: 76,
          active: false,
          completed: false,
          progress: 0,
          duration: 10,
          spawnTick: 1.5,
          label: (cHash & 2) === 0 ? 'RADIO FLARE' : 'LOOT VAULT',
        });
      }
    }

    // Lootable lockers & shelves inside every open interior across all biomes
    for (const ls of chunk.lockerSpots) {
      if (this.lootContainers.some((c) => c.id === ls.id)) continue;
      this.lootContainers.push({
        id: ls.id,
        chunkKey: chunk.key,
        kind: ls.kind,
        x: ls.x,
        y: ls.y,
        w: ls.w,
        h: ls.h,
        opened: this.openedLockerIds.has(ls.id),
        progress: 0,
        hitFlash: 0,
      });
    }

    // Ambient perched crows in non-subway biomes
    if (chunk.biome !== 'subway') {
      const crowCount = 2 + (cHash % 2);
      for (let ci = 0; ci < crowCount; ci++) {
        const crId = `crow_${chunk.cx}_${chunk.cy}_${ci}`;
        if (this.crows.some((cr) => cr.id === crId)) continue;
        const crSeed = Math.abs(Math.imul(cHash + ci * 733, 2654435761));
        const crx = chunk.originX + 90 + (crSeed % (CHUNK_W - 180));
        const cry = chunk.originY + 90 + ((crSeed >>> 8) % (CHUNK_H - 180));
        const blocked = chunk.obstacles.some(
          (o) => crx > o.x - 16 && crx < o.x + o.w + 16 && cry > o.y - 16 && cry < o.y + o.h + 16
        );
        if (!blocked) {
          this.crows.push({
            id: crId,
            chunkKey: chunk.key,
            x: crx,
            y: cry,
            vx: 0,
            vy: 0,
            state: 'perched',
            phase: (crSeed % 100) * 0.06,
            peckTimer: 0.8 + (crSeed % 20) * 0.14,
            wingPhase: 0,
          });
        }
      }
    }
  }

  private spawnRoamingZombiesForChunk(chunk: ChunkData): void {
    if (this.roamingChunkKeys.has(chunk.key)) return;
    // Cap roaming additions slightly when hordes are already massive for silky FPS
    if (this.enemies.length > 68) return;
    this.roamingChunkKeys.add(chunk.key);

    const isOriginChunk = chunk.cx === 0 && chunk.cy === 0;
    const count = isOriginChunk ? (this.wave <= 1 ? 2 : 3) : 4 + Math.floor(Math.random() * 3);
    const pool: EnemyKind[] =
      this.wave >= 3
        ? ['shambler', 'shambler', 'runner', 'riot', 'stalker', 'spitter']
        : this.wave >= 2
          ? ['shambler', 'shambler', 'runner', 'riot']
          : isOriginChunk
            ? ['shambler']
            : ['shambler', 'shambler', 'shambler', 'runner'];

    for (let i = 0; i < count; i++) {
      const kind = pool[Math.floor(Math.random() * pool.length)];
      for (let tries = 0; tries < 8; tries++) {
        const rx = chunk.originX + CHUNK_WALL_T + 70 + Math.random() * (CHUNK_W - CHUNK_WALL_T * 2 - 140);
        const ry = chunk.originY + CHUNK_WALL_T + 70 + Math.random() * (CHUNK_H - CHUNK_WALL_T * 2 - 140);
        if (Math.hypot(rx - this.player.x, ry - this.player.y) < (isOriginChunk ? 210 : 170)) continue;
        const blocked = chunk.obstacles.some(
          (o) => rx > o.x - 20 && rx < o.x + o.w + 20 && ry > o.y - 20 && ry < o.y + o.h + 20
        );
        if (blocked) continue;
        this.spawnEnemy(kind, Math.floor(Math.random() * 4), rx, ry);
        break;
      }
    }
  }

  private breakLamp(lamp: ChunkLampNode): void {
    if (this.brokenLampIds.has(lamp.id)) return;
    this.brokenLampIds.add(lamp.id);
    gameAudio.playLampBreak();
    this.spawnBurst(lamp.x, lamp.y - 6, 12, '#ffe699', 150, 0.34, 2.2);
    this.spawnBurst(lamp.x, lamp.y - 6, 6, '#90a4bf', 110, 0.42, 2);
    this.paintDecal(lamp.x, lamp.y + 4, 16, 10, '#101219', 0.45);
  }

  private pickRandomWorldSpawn(): { x: number; y: number; biome: MapId } {
    const startCx = Math.floor(Math.random() * 3) - 1;
    const startCy = Math.floor(Math.random() * 3) - 1;
    const biome = getChunkBiome(
      this.worldSeed,
      startCx,
      startCy,
      REGION_BIOME_POOLS[this.currentRegion]
    );
    const originX = startCx * CHUNK_W;
    const originY = startCy * CHUNK_H;
    this.lastPlayerChunkKey = '';
    this.ensureChunksAround(originX + CHUNK_W / 2, originY + CHUNK_H / 2, false);

    const pad = CHUNK_WALL_T + 72;
    const minX = originX + pad;
    const maxX = originX + CHUNK_W - pad;
    const minY = originY + pad;
    const maxY = originY + CHUNK_H - pad;
    const subTrackTop = originY + CHUNK_H / 2 - 96;
    const subTrackBot = originY + CHUNK_H / 2 + 96;

    for (let i = 0; i < 48; i++) {
      const x = minX + Math.random() * (maxX - minX);
      const y = minY + Math.random() * (maxY - minY);
      if (biome === 'subway' && y > subTrackTop && y < subTrackBot) continue;

      let blocked = false;
      for (const r of this.loadedSolidRects) {
        if (x > r.x - 28 && x < r.x + r.w + 28 && y > r.y - 28 && y < r.y + r.h + 28) {
          blocked = true;
          break;
        }
      }
      if (!blocked) {
        return { x: Math.round(x), y: Math.round(y), biome };
      }
    }
    return {
      x: Math.round(originX + CHUNK_W / 2),
      y: Math.round(originY + (biome === 'subway' ? CHUNK_H / 2 + 168 : CHUNK_H / 2 + 128)),
      biome,
    };
  }

  private createInitialPlayer(): Player {
    this.meta = loadMetaProfile();
    this.classId = this.meta.selectedClass ?? 'vanguard';
    this.skinId = this.meta.selectedSkin ?? 'town_guard';
    const classDef = SURVIVOR_CLASS_MAP[this.classId];
    const maxHp = 100 + classDef.hpBonus;
    const maxMolotovs = 2 + (this.classId === 'pyro' ? 1 : 0);

    const spawn = this.pickRandomWorldSpawn();
    this.mapId = spawn.biome;
    this.lastBiome = spawn.biome;
    return {
      x: spawn.x,
      y: spawn.y,
      vx: 0,
      vy: 0,
      radius: 10,
      angle: -Math.PI / 2,
      hp: maxHp,
      maxHp,
      walkPhase: 0,
      hitFlash: 0,
      invuln: 0,
      dashTimer: 0,
      dashCooldown: 0,
      dashDirX: 0,
      dashDirY: 0,
      dashTrail: [],
      recoil: 0,
      muzzleFlash: 0,
      squashX: 1,
      squashY: 1,
      // Player spawns truly unarmed and must scavenge weapons & ammo!
      slots: [null, null],
      activeSlot: 0,
      fireTimer: 0,
      overdriveTimer: 0,
      killsSinceHeal: 0,
      molotovs: maxMolotovs,
      maxMolotovs,
      molotovCooldown: 0,
    };
  }

  private initAmbientLeaves(): void {
    this.leaves = [];
    const palette = MAP_DEFS[this.mapId].leafPalette;
    for (let i = 0; i < 36; i++) {
      this.leaves.push({
        x: Math.random() * this.viewW,
        y: Math.random() * this.viewH,
        vx: 14 + Math.random() * 18,
        vy: 8 + Math.random() * 12,
        phase: Math.random() * Math.PI * 2,
        color: palette[i % palette.length],
        size: Math.random() < 0.5 ? 2 : 3,
      });
    }
  }

  private initTitleSilhouettes(): void {
    this.titleSilhouettes = [];
    const kinds: EnemyKind[] = ['shambler', 'runner', 'shambler', 'runner', 'brute', 'spitter', 'screamer', 'boomer'];
    const gaits: Array<Enemy['gait']> = ['shamble', 'limp', 'bound', 'twitch'];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      this.titleSilhouettes.push({
        x: CHUNK_W / 2 + Math.cos(a) * (150 + Math.random() * 110),
        y: CHUNK_H / 2 + Math.sin(a) * (110 + Math.random() * 75),
        vx: (Math.random() - 0.5) * 24,
        vy: (Math.random() - 0.5) * 24,
        phase: Math.random() * 10,
        kind: kinds[i],
        outfit: ZOMBIE_OUTFITS[Math.floor(Math.random() * ZOMBIE_OUTFITS.length)],
        gait: gaits[i % gaits.length],
      });
    }
  }

  start(): void {
    if (this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    this.fixedClock.reset(this.lastTimestamp);
    const tick = (now: number) => {
      if (this.state === 'PAUSED') {
        if (!this.pausedFrameRendered) {
          this.render();
          this.pausedFrameRendered = true;
        }
        this.lastTimestamp = now;
        this.rafId = requestAnimationFrame(tick);
        return;
      }
      this.pausedFrameRendered = false;
      this.fixedClock.advance(now, (dt) => {
        this.update(dt);
      });
      this.lastTimestamp = now;
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    saveCodex(this.codexStats);
    this.damageQueue.clear();
    gameAudio.cancelVoice();
    this.unbindEvents();
  }

  // ---- Public Shell Commands ----

  refreshMeta(): void {
    this.meta = loadMetaProfile();
    this.emitHud(true);
  }

  startNewGame(): void {
    gameAudio.unlock();
    this.bestScore = getBestScore();
    this.isNewBest = false;
    this.meta = loadMetaProfile();
    this.player = this.createInitialPlayer();
    this.perks = {};
    this.enemies = [];
    this.props = [];
    this.projectiles = [];
    this.molotovsThrown = [];
    this.firePools = [];
    this.acidGlobs = [];
    this.acidPools = [];
    this.particles = [];
    this.gibs = [];
    this.shells = [];
    this.rings = [];
    this.floats = [];
    this.pickups = [];
    this.ghosts = [];
    this.turrets = [];
    this.mines = [];
    this.hitIndicators = [];
    this.turretStock = 1;
    this.mineStock = 2;
    this.turretQueued = false;
    this.mineQueued = false;
    this.weatherKind = 'clear';
    this.weatherTimer = 14;
    this.weatherLabel = null;
    this.windStrength = 0;
    this.inShelter = false;
    this.acidTickTimer = 0;
    this.lightningBolt = null;

    // Fresh randomized infinite world seed every run!
    this.currentRegion = 'luzon_purok';
    this.worldSeed = Math.floor(Math.random() * 1_000_000_000);
    clearChunkCaches();
    this.loadedChunks.clear();
    this.brokenLampIds.clear();
    this.openedStashIds.clear();
    this.destroyedBarricadeIds.clear();
    this.spawnedChunkKeys.clear();
    this.barricades = [];
    this.graveHands = [];
    this.stashes = [];
    this.lastPlayerChunkKey = '';

    this.player = this.createInitialPlayer();
    this.ensureChunksAround(this.player.x, this.player.y, true);

    this.score = 0;
    this.runShards = 0;
    this.metaAwarded = false;
    this.wave = 1;
    this.activeMutation = null;
    this.kills = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.bestCombo = 0;
    this.waveBonus = 0;
    this.upgradeChoices = [];
    this.waveClearDelay = 0;
    this.waveKills = 0;
    this.waveKillTarget = 12;
    this.waveThreat = 0;
    this.waveThreatDuration = 56;
    this.waveMutationTier = 0;
    this.waveAdvancing = false;
    this.lastKillTime = 0;
    this.dryFireCooldown = 0;
    this.lootedChunkKeys.clear();
    this.hitstopTimer = 0;
    this.shakeMag = 0;
    this.dashBufferTimer = 0;
    this.reloadQueued = false;
    this.molotovQueued = false;
    this.swapQueued = false;
    this.gateWarnTimers = [0, 0, 0, 0];

    this.runAchievements = [];
    this.toastQueue = [];
    this.activeToast = null;
    this.toastTimer = 0;
    this.runMolotovKills = 0;
    this.evolutionsEarned = [];
    this.currentExplosionKills = 0;
    this.inExplosion = false;
    this.inFireTick = false;

    this.fountainPulseTimer = 10;
    this.fountainChargeTimer = 0;
    this.fogSurgeCooldown = 14;
    this.fogSurgeTimer = 0;
    this.train = { phase: 'idle', timer: 13, lane: 0, x: 0, len: 290, hitIds: new Set() };
    this.supplyDropTimer = 14;
    this.supplyDrops = [];
    this.mapEventLabel = null;
    this.mapEventTimer = 0;
    this.lightningTimer = 8;
    this.lightningFlash = 0;
    this.bloodMoonTimer = 0;
    this.bloodMoonCooldown = 36;
    this.bloodMoonTriggeredWave = 0;
    this.cutscene = null;
    this.maxWeaponCutsceneShown = false;
    this.lastBiome = this.mapId;
    this.killCamTimer = 0;
    this.killCamText = null;
    this.playerGrabTimer = 0;
    this.liveRailTimer = 5.5;
    this.liveRailActive = false;
    this.liveRailCooldown = 0;
    this.groanTimer = 2.4;
    this.rescuedSurvivorIds.clear();
    this.strandedSurvivors = [];
    this.companions = [];
    this.survivorsRescued = 0;
    this.relics = [];
    this.lightningArcs = [];
    this.shoveCooldown = 0;
    this.shoveSlashTimer = 0;
    this.shoveQueued = false;
    this.meleeId = 'knife';
    this.roamingChunkKeys.clear();
    this.discoveredChunks.clear();
    this.alarmCars = [];
    this.explodedCarIds.clear();
    this.puddles = [];
    this.decoyFlares = [];
    this.holdouts = [];
    this.completedHoldoutIds.clear();
    this.swayTrees = [];
    this.flareStock = 2;
    this.maxFlares = 3;
    this.flareCooldown = 0;
    this.flareQueued = false;
    this.squadStance = 'follow';
    this.worldMapOpen = false;
    this.rerollsLeft = 2;
    this.banishesLeft = 2;
    this.banishedUpgradeKeys = [];
    this.lootContainers = [];
    this.openedLockerIds.clear();
    this.searchNoise = null;
    this.heavyLockerNoteShown = false;
    this.distressCuePlayed = false;
    this.crows = [];
    this.roofAlphas.clear();
    this.volatileBursts = [];
    this.revealCaches = [];
    this.oilSlicks = [];
    this.vendingMachines = [];
    this.poppedVendingIds.clear();
    this.heartbeatTimer = 0;
    this.boardedWindows = [];
    this.breakerBoxes = [];
    this.workbenches = [];
    this.escapeGrates = [];
    this.powerOn = true;
    this.escapeCooldown = 0;
    this.windowPlankStates.clear();
    this.workbenchUses.clear();
    this.initWeather();
    this.resetWorldEffects();

    const played = recordPlayedMap(this.mapId);
    if (played.length >= 4) {
      this.tryUnlockAchievement('four_maps');
    }

    this.camX = this.player.x;
    this.camY = this.player.y;
    this.lastPlayerStepFrame = 0;
    this.state = 'PLAYING';
    gameAudio.setMapAmbience(this.mapId);
    this.initAmbientLeaves();
    this.spawnArenaProps(8);
    this.beginWave(1);
    for (const c of this.loadedChunks.values()) {
      this.populateChunkEntities(c);
      this.spawnRoamingZombiesForChunk(c);
    }
    this.showMapEvent(`Dropped into ${MAP_DEFS[this.mapId].name}`);
    this.emitHud(true);
  }

  returnToTitle(): void {
    this.state = 'TITLE_MENU';
    this.meta = loadMetaProfile();
    this.heldKeys.clear();
    this.mouseDown = false;
    this.enemies = [];
    this.props = [];
    this.projectiles = [];
    this.molotovsThrown = [];
    this.firePools = [];
    this.acidGlobs = [];
    this.acidPools = [];
    this.rings = [];
    this.pickups = [];
    this.gibs = [];
    this.turrets = [];
    this.mines = [];
    this.hitIndicators = [];
    this.supplyDrops = [];
    this.mapEventLabel = null;
    this.mapEventTimer = 0;
    this.activeToast = null;
    this.toastQueue = [];
    this.train = { phase: 'idle', timer: 13, lane: 0, x: 0, len: 290, hitIds: new Set() };
    this.cutscene = null;
    this.bloodMoonTimer = 0;
    this.worldSeed = Math.floor(Math.random() * 1_000_000_000);
    clearChunkCaches();
    this.meleeId = 'knife';
    this.currentRegion = 'luzon_purok';
    this.roamingChunkKeys.clear();
    this.discoveredChunks.clear();
    this.alarmCars = [];
    this.explodedCarIds.clear();
    this.puddles = [];
    this.decoyFlares = [];
    this.holdouts = [];
    this.completedHoldoutIds.clear();
    this.swayTrees = [];
    this.worldMapOpen = false;
    this.banishedUpgradeKeys = [];
    this.lootContainers = [];
    this.openedLockerIds.clear();
    this.searchNoise = null;
    this.heavyLockerNoteShown = false;
    this.distressCuePlayed = false;
    this.crows = [];
    this.roofAlphas.clear();
    this.volatileBursts = [];
    this.revealCaches = [];
    this.oilSlicks = [];
    this.vendingMachines = [];
    this.poppedVendingIds.clear();
    this.heartbeatTimer = 0;
    this.boardedWindows = [];
    this.breakerBoxes = [];
    this.workbenches = [];
    this.escapeGrates = [];
    this.powerOn = true;
    this.escapeCooldown = 0;
    this.windowPlankStates.clear();
    this.workbenchUses.clear();
    this.loadedChunks.clear();
    this.lastPlayerChunkKey = '';
    this.resetWorldEffects();
    this.mapId = getChunkBiome(this.worldSeed, 0, 0, REGION_BIOME_POOLS[this.currentRegion]);
    this.lastBiome = this.mapId;
    this.ensureChunksAround(CHUNK_W / 2, CHUNK_H / 2, false);
    this.initAmbientLeaves();
    this.initTitleSilhouettes();
    gameAudio.setMapAmbience(this.mapId);
    if (this.codexDirty) {
      saveCodex(this.codexStats);
      this.codexDirty = false;
    }
    gameAudio.setBossTension(false);
    this.emitHud(true);
  }

  togglePause(): void {
    if (this.state === 'PLAYING') {
      this.setPaused(true);
    } else if (this.state === 'PAUSED') {
      this.setPaused(false);
    }
  }

  setPaused(paused: boolean): void {
    if (paused && this.state === 'PLAYING') {
      this.state = 'PAUSED';
      this.heldKeys.clear();
      this.mouseDown = false;
      this.touchFiring = false;
      gameAudio.setBossTension(false);
      this.emitHud(true);
    } else if (!paused && this.state === 'PAUSED') {
      this.state = 'PLAYING';
      this.pausedFrameRendered = false;
      this.emitHud(true);
    }
  }

  /**
   * Transitions the live world into a new regional campaign stop while keeping
   * the player's weapons, ammo, perks, relics, score, and wave progress intact.
   */
  private resetRegionalWorldState(): void {
    this.loadedChunks.clear();
    this.loadedSolidRects = [];
    this.loadedLamps = [];
    this.lastPlayerChunkKey = '';
    this.spawnedChunkKeys.clear();
    this.roamingChunkKeys.clear();
    this.discoveredChunks.clear();
    this.brokenLampIds.clear();
    this.openedStashIds.clear();
    this.destroyedBarricadeIds.clear();
    this.lootedChunkKeys.clear();
    this.rescuedSurvivorIds.clear();

    this.enemies = [];
    this.props = [];
    this.projectiles = [];
    this.molotovsThrown = [];
    this.firePools = [];
    this.acidGlobs = [];
    this.acidPools = [];
    this.particles = [];
    this.gibs = [];
    this.shells = [];
    this.rings = [];
    this.floats = [];
    this.pickups = [];
    this.ghosts = [];
    this.hitIndicators = [];
    this.turrets = [];
    this.mines = [];
    this.supplyDrops = [];

    this.barricades = [];
    this.graveHands = [];
    this.stashes = [];
    this.strandedSurvivors = [];
    this.alarmCars = [];
    this.explodedCarIds.clear();
    this.puddles = [];
    this.decoyFlares = [];
    this.holdouts = [];
    this.completedHoldoutIds.clear();
    this.swayTrees = [];
    this.lootContainers = [];
    this.openedLockerIds.clear();
    this.searchNoise = null;
    this.heavyLockerNoteShown = false;
    this.distressCuePlayed = false;
    this.crows = [];
    this.roofAlphas.clear();
    this.volatileBursts = [];
    this.revealCaches = [];
    this.oilSlicks = [];
    this.vendingMachines = [];
    this.poppedVendingIds.clear();
    this.boardedWindows = [];
    this.breakerBoxes = [];
    this.workbenches = [];
    this.escapeGrates = [];
    this.windowPlankStates.clear();
    this.workbenchUses.clear();
    this.worldMapOpen = false;
  }

  private applyCrossingHullPenalty(hullPenalty: number): void {
    const damage = Math.round(hullPenalty);
    if (!Number.isFinite(damage) || damage <= 0) return;
    this.player.hp = Math.max(1, this.player.hp - damage);
    this.player.hitFlash = Math.max(this.player.hitFlash, 0.2);
  }

  applyCrossingAbortPenalty(hullPenalty: number): void {
    this.applyCrossingHullPenalty(hullPenalty);
    this.emitHud(true);
  }

  travelToRegion(regionId: RegionId, hullPenalty = 0): void {
    const profile = REGION_PROFILES[regionId];
    this.currentRegion = regionId;
    this.worldSeed = (this.worldSeed + (regionId === 'visayas_port' ? 7919 : 15485863)) >>> 0;
    clearChunkCaches();
    this.resetRegionalWorldState();
    this.applyCrossingHullPenalty(hullPenalty);
    const { cx, cy } = worldToChunkCoords(this.player.x, this.player.y);
    this.mapId = getChunkBiome(
      this.worldSeed,
      cx,
      cy,
      REGION_BIOME_POOLS[this.currentRegion]
    );
    this.lastBiome = this.mapId;
    this.initAmbientLeaves();
    this.initWeather();
    this.resetWorldEffects();
    this.ensureChunksAround(this.player.x, this.player.y, true);
    for (const c of this.loadedChunks.values()) {
      this.populateChunkEntities(c);
      this.spawnRoamingZombiesForChunk(c);
    }
    this.state = 'PLAYING';
    this.pausedFrameRendered = false;
    gameAudio.setMapAmbience(this.mapId);
    const arriveLine = `Nakarating sa ${profile.name}. Mag-ingat kayo.`;
    gameAudio.playTagalogLine(arriveLine, 'radio', 'fil-PH', 3);
    this.showMapEvent(`ARRIVED: ${profile.name.toUpperCase()}`, 3.4, 3);
    this.emitHud(true);
  }

  refreshBestScore(): void {
    this.bestScore = getBestScore();
    this.emitHud(true);
  }

  toggleMute(): boolean {
    gameAudio.unlock();
    const m = gameAudio.toggleMute();
    this.emitHud(true);
    return m;
  }

  swapWeaponSlot(target?: 0 | 1): void {
    if (this.state !== 'PLAYING') return;
    const p = this.player;
    if (!p.slots[0] && !p.slots[1]) return;
    const nextSlot: 0 | 1 = target !== undefined ? target : p.activeSlot === 0 ? 1 : 0;
    if (nextSlot === p.activeSlot) return;
    if (!p.slots[nextSlot]) return;
    p.activeSlot = nextSlot;
    p.fireTimer = Math.min(p.fireTimer, 0.08);
    gameAudio.playWeaponSwap();
    this.spawnFloat(p.x, p.y - 20, WEAPONS[p.slots[nextSlot]!.id].name, '#ffd166', 0.78);
    this.emitHud(true);
  }

  selectUpgrade(index: number): void {
    if (this.state !== 'WAVE_UPGRADE') return;
    const choice = this.upgradeChoices[index];
    if (!choice) return;

    gameAudio.unlock();
    gameAudio.playUpgradePick();

    const p = this.player;
    if (choice.kind === 'evolution') {
      const wId = choice.id as WeaponId;
      const evo = WEAPON_EVOLUTIONS[wId];
      const existingIdx = p.slots.findIndex((s) => s && s.id === wId);
      if (existingIdx !== -1) {
        const slot = p.slots[existingIdx]!;
        slot.evolved = true;
        slot.tier = Math.max(slot.tier, 5);
        slot.ammo = this.getMaxAmmoForSlot(slot);
        slot.reserveAmmo = Math.min(
          this.getMaxReserveForSlot(slot),
          slot.reserveAmmo + WEAPON_AMMO_PACKS[wId].boxReserve
        );
        slot.reloadTimer = 0;
        p.activeSlot = existingIdx as 0 | 1;
      }
      if (!this.evolutionsEarned.includes(evo.name)) {
        this.evolutionsEarned.push(evo.name);
      }
      gameAudio.playEvolution();
      this.spawnFloat(p.x, p.y - 28, `${evo.name.toUpperCase()}!`, evo.accent, 1.05);
      this.spawnRing(p.x, p.y, 118, evo.accent, 0.52, 4);
      this.tryUnlockAchievement('evolutionist');
      this.startCutscene(
        p.x,
        p.y,
        evo.name.toUpperCase(),
        `${WEAPONS[wId].name.toUpperCase()} + ${choice.subtitle.split('+')[1]?.trim().toUpperCase() ?? 'PERK'}`,
        evo.accent,
        2.3,
        'evolution',
        getEvolvedWeaponIconDataUrl(wId)
      );
    } else if (choice.kind === 'weapon') {
      const wId = choice.id as WeaponId;
      const existingIdx = p.slots.findIndex((s) => s && s.id === wId);
      if (existingIdx !== -1) {
        const slot = p.slots[existingIdx]!;
        slot.tier = Math.min(5, slot.tier + 1);
        slot.ammo = this.getMaxAmmoForSlot(slot);
        slot.reserveAmmo = Math.min(
          this.getMaxReserveForSlot(slot),
          slot.reserveAmmo + WEAPON_AMMO_PACKS[wId].boxReserve
        );
        slot.reloadTimer = 0;
        p.activeSlot = existingIdx as 0 | 1;
        if (slot.tier >= 5 && !this.maxWeaponCutsceneShown) {
          this.maxWeaponCutsceneShown = true;
          this.startCutscene(
            p.x,
            p.y,
            `${WEAPONS[wId].name.toUpperCase()} MK.5`,
            'HIGHEST TIER LEGENDARY WEAPON',
            '#ffd166',
            2.1,
            'legendary',
            getUpgradeIconDataUrl('weapon', wId)
          );
        }
      } else if (!p.slots[0]) {
        const newSlot = this.createWeaponSlot(wId, 1);
        p.slots[0] = newSlot;
        p.activeSlot = 0;
        newSlot.ammo = this.getMaxAmmoForSlot(newSlot);
      } else if (!p.slots[1]) {
        const newSlot = this.createWeaponSlot(wId, 1);
        p.slots[1] = newSlot;
        p.activeSlot = 1;
        newSlot.ammo = this.getMaxAmmoForSlot(newSlot);
      } else {
        const curTier = p.slots[p.activeSlot]?.tier ?? 1;
        const newSlot = this.createWeaponSlot(wId, Math.max(1, Math.min(2, curTier)));
        p.slots[p.activeSlot] = newSlot;
        newSlot.ammo = this.getMaxAmmoForSlot(newSlot);
      }
    } else if (choice.kind === 'relic') {
      const rId = choice.id as RelicId;
      if (!this.relics.includes(rId)) {
        this.relics.push(rId);
        if (rId === 'ember_heart') {
          this.maxTurrets += 1;
          this.maxMines += 1;
          this.turretStock += 1;
          this.mineStock += 1;
        }
        const rDef = RELICS[rId];
        this.spawnRing(p.x, p.y, 92, rDef.accent, 0.44, 3);
        this.spawnFloat(p.x, p.y - 26, `RELIC: ${rDef.name.toUpperCase()}`, rDef.accent, 0.95);
      }
    } else if (choice.kind === 'melee') {
      const mId = choice.id as MeleeWeaponId;
      this.meleeId = mId;
      const mDef = MELEE_WEAPONS[mId];
      this.shoveCooldown = 0;
      gameAudio.playEvolution();
      this.spawnRing(p.x, p.y, 96, mDef.accent, 0.46, 3.5);
      this.spawnFloat(p.x, p.y - 28, `${mDef.name.toUpperCase()}!`, mDef.accent, 1.0);
      if (mId === 'chainsaw') {
        this.startCutscene(
          p.x,
          p.y,
          'RIPPER CHAINSAW',
          'MAXIMUM MELEE CHAIN UNLOCKED',
          mDef.accent,
          2.1,
          'legendary',
          getMeleeIconDataUrl(mId)
        );
      }
    } else {
      const pId = choice.id as PerkId;
      if (pId === 'medkit') {
        p.maxHp += choice.gilded ? 45 : 20;
        p.hp = Math.min(p.maxHp, p.hp + (choice.gilded ? 70 : 40));
      } else {
        this.perks[pId] = (this.perks[pId] ?? 0) + 1;
        if (pId === 'mag') {
          for (const slot of p.slots) {
            if (!slot) continue;
            slot.ammo = this.getMaxAmmoForSlot(slot);
            slot.reloadTimer = 0;
          }
        }
      }
      if (choice.gilded) {
        this.rerollsLeft += 1;
        for (const slot of p.slots) {
          if (!slot) continue;
          const maxRes = this.getMaxReserveForSlot(slot);
          slot.reserveAmmo = Math.min(maxRes, slot.reserveAmmo + Math.ceil(maxRes * 0.3));
        }
        gameAudio.playJackpotChime();
        this.spawnRing(p.x, p.y, 112, '#ffd166', 0.55, 3.5);
        this.spawnFloat(p.x, p.y - 30, 'GILDED BONUS! +1 REROLL', '#ffe066', 1.0);
      }
    }

    p.invuln = 1.2;
    this.spawnRing(p.x, p.y, 76, choice.accent, 0.36, 3);
    this.wave += 1;
    // Restock gadgets every 2 waves & bonus reroll every 5 waves
    if (this.wave % 5 === 0) {
      this.rerollsLeft += 1;
    }
    if (this.wave % 2 === 1) {
      if (p.molotovs < p.maxMolotovs) p.molotovs += 1;
      if (this.turretStock < this.maxTurrets) this.turretStock += 1;
      if (this.mineStock < this.maxMines) this.mineStock += 1;
      if (this.flareStock < this.maxFlares) this.flareStock += 1;
    }
    this.spawnArenaProps(Math.max(0, 6 - this.props.length));
    this.state = 'PLAYING';
    this.upgradeChoices = [];
    this.beginWave(this.wave);
    this.emitHud(true);
  }

  // ---- Input Binding ----

  private handleResize = (): void => {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    this.viewW = Math.max(320, Math.floor(rect.width));
    this.viewH = Math.max(240, Math.floor(rect.height));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.floor(this.viewW * this.dpr);
    this.canvas.height = Math.floor(this.viewH * this.dpr);
    this.canvas.style.width = `${this.viewW}px`;
    this.canvas.style.height = `${this.viewH}px`;

    // Closer "Among Us"-style player-centered camera scale (shows ~620x390 logical pixels around survivor)
    const targetScale = Math.max(this.viewW / 680, this.viewH / 410);
    this.renderScale = Math.max(1.45, Math.min(2.65, targetScale));
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

    gameAudio.unlock();

    if (
      code === 'Space' ||
      code === 'Tab' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight'
    ) {
      e.preventDefault();
    }

    if (this.cutscene && this.cutscene.active) {
      if (code === 'Space' || code === 'Enter' || code === 'Escape') {
        this.skipCutscene();
      }
      return;
    }

    if (code === 'Escape' || code === 'KeyP') {
      if (this.worldMapOpen) {
        this.worldMapOpen = false;
        this.emitHud(true);
        return;
      }
      if (this.state === 'PLAYING' || this.state === 'PAUSED') this.togglePause();
      return;
    }

    if (code === 'KeyM') {
      this.toggleMute();
      return;
    }

    if (code === 'Tab' && (this.state === 'PLAYING' || this.worldMapOpen)) {
      this.toggleWorldMap();
      return;
    }

    if (this.state === 'WAVE_UPGRADE') {
      if (code === 'Digit1') this.selectUpgrade(0);
      else if (code === 'Digit2') this.selectUpgrade(1);
      else if (code === 'Digit3') this.selectUpgrade(2);
      else if (code === 'KeyR') this.rerollUpgrades();
      return;
    }

    if (this.worldMapOpen) return;

    if (this.state === 'PLAYING' && !this.heldKeys.has(code)) {
      if (code === 'Space' || code === 'ShiftLeft' || code === 'ShiftRight') {
        this.dashBufferTimer = 0.14;
      } else if (code === 'KeyR') {
        this.reloadQueued = true;
      } else if (code === 'KeyQ') {
        this.swapQueued = true;
      } else if (code === 'Digit1') {
        this.swapWeaponSlot(0);
      } else if (code === 'Digit2') {
        this.swapWeaponSlot(1);
      } else if (code === 'KeyF') {
        this.molotovQueued = true;
      } else if (code === 'KeyG') {
        this.cycleSquadStance();
      } else if (code === 'KeyX') {
        this.flareQueued = true;
      } else if (code === 'KeyE') {
        this.tryInteractNearestLandmark();
      } else if (code === 'KeyC' || code === 'KeyZ') {
        this.turretQueued = true;
      } else if (code === 'KeyV' || code === 'KeyB') {
        this.mineQueued = true;
      } else if (code === 'KeyT' || code === 'KeyK') {
        this.shoveQueued = true;
      }
    }

    this.heldKeys.add(code);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.heldKeys.delete(e.code);
  };

  private handleMouseMove = (e: MouseEvent): void => {
    const rect = this.canvas.getBoundingClientRect();
    this.mouseScreenX = e.clientX - rect.left;
    this.mouseScreenY = e.clientY - rect.top;
    this.pointerActive = true;
  };

  private handleMouseDown = (e: MouseEvent): void => {
    gameAudio.unlock();
    const rect = this.canvas.getBoundingClientRect();
    this.mouseScreenX = e.clientX - rect.left;
    this.mouseScreenY = e.clientY - rect.top;
    this.pointerActive = true;
    if (e.button === 0) {
      this.mouseDown = true;
    } else if (e.button === 1 && this.state === 'PLAYING') {
      e.preventDefault();
      this.shoveQueued = true;
    } else if (e.button === 2 && this.state === 'PLAYING') {
      this.molotovQueued = true;
    }
  };

  private handleMouseUp = (e: MouseEvent): void => {
    if (e.button === 0) this.mouseDown = false;
  };

  private handleWheel = (e: WheelEvent): void => {
    if (this.state !== 'PLAYING') return;
    if (Math.abs(e.deltaY) > 4) {
      this.swapQueued = true;
    }
  };

  private handleBlur = (): void => {
    this.heldKeys.clear();
    this.mouseDown = false;
  };

  private handleVisibility = (): void => {
    if (document.hidden) {
      this.heldKeys.clear();
      this.mouseDown = false;
      if (this.state === 'PLAYING') {
        this.state = 'PAUSED';
        this.emitHud(true);
      }
    }
  };

  private handleContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('mousemove', this.handleMouseMove);
    this.canvas.addEventListener('mousedown', this.handleMouseDown);
    window.addEventListener('mouseup', this.handleMouseUp);
    this.canvas.addEventListener('wheel', this.handleWheel, { passive: true });
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('visibilitychange', this.handleVisibility);
    this.canvas.addEventListener('contextmenu', this.handleContextMenu);
  }

  private unbindEvents(): void {
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('mousemove', this.handleMouseMove);
    this.canvas.removeEventListener('mousedown', this.handleMouseDown);
    window.removeEventListener('mouseup', this.handleMouseUp);
    this.canvas.removeEventListener('wheel', this.handleWheel);
    window.removeEventListener('blur', this.handleBlur);
    document.removeEventListener('visibilitychange', this.handleVisibility);
    this.canvas.removeEventListener('contextmenu', this.handleContextMenu);
  }

  // ---- Computed Player Stats ----

  private getActiveSlot(): WeaponSlotState | null {
    return this.player.slots[this.player.activeSlot] ?? this.player.slots[0] ?? this.player.slots[1] ?? null;
  }

  private getWeaponDef() {
    const slot = this.getActiveSlot();
    return slot ? WEAPONS[slot.id] : null;
  }

  private getDamageMultiplier(): number {
    const slot = this.getActiveSlot();
    const perkLv = this.perks.damage ?? 0;
    const tierBonus = slot ? 1 + (slot.tier - 1) * 0.1 : 1;
    const rarityBonus = slot ? WEAPON_RARITIES[slot.rarity ?? 'common'].damageMult : 1;
    const evoBonus = slot?.evolved ? WEAPON_EVOLUTIONS[slot.id].damageMult : 1;
    const classMult = SURVIVOR_CLASS_MAP[this.classId].damageMult;
    return (1 + perkLv * 0.12) * tierBonus * rarityBonus * evoBonus * classMult;
  }

  private getFireRateMultiplier(): number {
    const slot = this.getActiveSlot();
    const perkLv = this.perks.firerate ?? 0;
    const tierBonus = slot ? 1 + (slot.tier - 1) * 0.04 : 1;
    const evoBonus = slot?.evolved ? WEAPON_EVOLUTIONS[slot.id].fireRateMult : 1;
    const overdrive = this.player.overdriveTimer > 0 ? 1.55 : 1;
    return (1 + perkLv * 0.1) * tierBonus * evoBonus * overdrive;
  }

  private getMaxAmmoForSlot(slot: WeaponSlotState): number {
    const base = WEAPONS[slot.id].magSize;
    const perkLv = this.perks.mag ?? 0;
    const rarityBonus = WEAPON_RARITIES[slot.rarity ?? 'common'].magMult;
    const evoBonus = slot.evolved ? WEAPON_EVOLUTIONS[slot.id].magMult : 1;
    return Math.round(base * (1 + perkLv * 0.15) * rarityBonus * evoBonus);
  }

  private getReloadDurationForSlot(slot: WeaponSlotState): number {
    const base = WEAPONS[slot.id].reloadTime;
    const perkLv = this.perks.mag ?? 0;
    const rarityBonus = WEAPON_RARITIES[slot.rarity ?? 'common'].reloadMult;
    const evoBonus = slot.evolved ? WEAPON_EVOLUTIONS[slot.id].reloadMult : 1;
    const overdrive = this.player.overdriveTimer > 0 ? 0.65 : 1;
    const classMult = SURVIVOR_CLASS_MAP[this.classId].reloadMult;
    return Math.max(0.24, base * Math.pow(0.9, perkLv) * rarityBonus * evoBonus * overdrive * classMult);
  }

  private getMoveSpeed(): number {
    const perkLv = this.perks.speed ?? 0;
    const overdrive = this.player.overdriveTimer > 0 ? 1.15 : 1;
    const classMult = SURVIVOR_CLASS_MAP[this.classId].speedMult;
    const grabMult = this.playerGrabTimer > 0 ? 0.38 : 1;
    return 196 * (1 + perkLv * 0.1) * overdrive * classMult * grabMult;
  }

  private getDashCooldownDuration(): number {
    const perkLv = this.perks.dash ?? 0;
    return Math.max(0.48, 1.35 * Math.pow(0.78, perkLv));
  }

  // ---- Interactive Props (Explosive Barrels & Breakable Crates) ----

  private spawnArenaProps(count: number): void {
    const occupiedSpots = this.props.map((pr) => ({ x: pr.x, y: pr.y }));
    const pool: Array<{ x: number; y: number; chunkKey: string }> = [];
    for (const chunk of this.loadedChunks.values()) {
      for (const sp of chunk.propSpots) {
        if (
          Math.hypot(sp.x - this.player.x, sp.y - this.player.y) > 95 &&
          !occupiedSpots.some((o) => Math.hypot(o.x - sp.x, o.y - sp.y) < 42)
        ) {
          pool.push({ x: sp.x, y: sp.y, chunkKey: chunk.key });
        }
      }
    }
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const spawnCount = Math.min(count, pool.length);
    for (let i = 0; i < spawnCount; i++) {
      const spot = pool[i];
      const kind: 'barrel' | 'crate' = Math.random() < 0.52 ? 'barrel' : 'crate';
      this.props.push({
        id: this.nextPropId++,
        chunkKey: spot.chunkKey,
        kind,
        x: spot.x,
        y: spot.y,
        radius: 12,
        hp: kind === 'barrel' ? 28 : 34,
        maxHp: kind === 'barrel' ? 28 : 34,
        hitFlash: 0,
      });
    }
  }

  private damageProp(prop: PropEntity, dmg: number): void {
    prop.hp -= dmg;
    prop.hitFlash = 0.08;
    if (prop.hp > 0) {
      this.spawnBurst(prop.x, prop.y, 2, prop.kind === 'barrel' ? '#ffd166' : '#a67449', 70, 0.2, 2);
      return;
    }
    const idx = this.props.indexOf(prop);
    if (idx === -1) return;
    this.props.splice(idx, 1);

    if (prop.kind === 'barrel') {
      this.triggerExplosion(prop.x, prop.y, 108, 125, '#ff7043', true);
    } else {
      gameAudio.playCrateBreak();
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.02);
      this.addWorldShake(prop.x, prop.y, 3.2, 260);
      this.spawnBurst(prop.x, prop.y, 12, '#8c603e', 135, 0.4, 3);
      this.spawnGibs(prop.x, prop.y, 6, '#7a5131', '#4d321e', 140);
      this.paintDecal(prop.x, prop.y, 12, 5, '#4d321e', 0.42);
      // Variable loot table + scavenge recovery valve so low-ammo players don't soft-lock
      const roll = Math.random();
      const unarmed = !this.getActiveSlot();
      const lowAmmo = this.isAmmoCriticallyLow();
      if (unarmed && roll < 0.72) {
        const wId: WeaponId = this.wave <= 1 ? (Math.random() < 0.62 ? 'pistol' : 'shotgun') : pickScavengeWeaponId(this.wave);
        this.spawnPickup(prop.x, prop.y, 'weapon_drop', wId);
        this.spawnFloat(prop.x, prop.y - 14, '+SIDEARM!', '#e0b25c', 0.85);
      } else if (lowAmmo && roll < 0.68) {
        const jackpot = Math.random() < 0.24;
        this.spawnPickup(prop.x, prop.y, 'ammo');
        if (jackpot) {
          this.spawnPickup(prop.x + 12, prop.y + 4, 'ammo');
          gameAudio.playJackpotChime();
          this.spawnFloat(prop.x, prop.y - 14, 'DOUBLE AMMO!', '#ffe066', 0.9);
        } else {
          this.spawnFloat(prop.x, prop.y - 14, '+AMMO', '#d4d0c2', 0.78);
        }
      } else if (roll < 0.44) {
        const jackpot = Math.random() < 0.16;
        this.spawnPickup(prop.x, prop.y, 'ammo');
        if (jackpot) {
          this.spawnPickup(prop.x + 12, prop.y + 4, 'ammo');
          gameAudio.playJackpotChime();
          this.spawnFloat(prop.x, prop.y - 14, 'JACKPOT AMMO!', '#ffe066', 0.88);
        }
      } else if (roll < 0.52) {
        const rar = rollWeaponRarity(this.wave);
        this.spawnPickup(prop.x, prop.y, 'weapon_drop', pickScavengeWeaponId(this.wave), undefined, rar);
        if (rar === 'rare' || rar === 'epic') {
          gameAudio.playJackpotChime();
          this.spawnFloat(prop.x, prop.y - 14, `${WEAPON_RARITIES[rar].label.toUpperCase()}!`, WEAPON_RARITIES[rar].color, 0.9);
        }
      } else if (roll < 0.72) {
        this.spawnPickup(prop.x, prop.y, 'medkit');
      } else if (roll < 0.85) {
        this.spawnPickup(prop.x, prop.y, 'molotov');
      } else if (roll < 0.94) {
        this.spawnPickup(prop.x, prop.y, 'shard');
        this.spawnFloat(prop.x, prop.y - 12, '+SHARD', '#e0b25c', 0.75);
      } else {
        this.spawnPickup(prop.x, prop.y, 'overdrive');
      }
    }
  }

  private triggerExplosion(
    x: number,
    y: number,
    radius: number,
    baseDamage: number,
    color: string,
    hurtsPlayer: boolean
  ): void {
    gameAudio.playExplosion();
    this.addWorldShake(x, y, 14.5, 420);
    this.hitstopTimer = Math.max(this.hitstopTimer, 0.058);
    this.spawnRing(x, y, radius, color, 0.34, 4);
    this.spawnRing(x, y, radius * 0.72, '#ffd166', 0.24, 3);
    this.spawnBurst(x, y, 22, '#ff8a3d', 200, 0.44, 4);
    this.spawnBurst(x, y, 12, '#3d3430', 110, 0.55, 5);
    this.paintScorchDecal(x, y, radius * 0.48);

    // Damage enemies with heavy knockback
    const prevExp = this.inExplosion;
    const prevKills = this.currentExplosionKills;
    if (!prevExp) {
      this.inExplosion = true;
      this.currentExplosionKills = 0;
    }
    const snapshot = [...this.enemies];
    for (const e of snapshot) {
      const dx = e.x - x;
      const dy = e.y - y;
      const d = Math.hypot(dx, dy);
      if (d <= radius + e.radius) {
        const falloff = 1 - (d / (radius + e.radius)) * 0.45;
        this.damageEnemy(
          e,
          baseDamage * falloff,
          dx / (d || 1),
          dy / (d || 1),
          320 * falloff,
          true
        );
      }
    }

    // Chain-detonate nearby barrels or smash crates!
    const propsSnap = [...this.props];
    for (const pr of propsSnap) {
      if (Math.hypot(pr.x - x, pr.y - y) < radius) {
        this.damageProp(pr, 999);
      }
    }

    // Chain-ignite nearby oil slicks & spill fresh oil on heavy blasts
    for (const ol of this.oilSlicks) {
      if (!ol.burning && Math.hypot(ol.x - x, ol.y - y) < radius + ol.rx + 28) {
        this.igniteOilSlick(ol, true);
      }
    }
    if (hurtsPlayer && radius >= 100 && this.oilSlicks.length < 28) {
      const pCoords = worldToChunkCoords(x, y);
      this.oilSlicks.push({
        id: `spill_${Math.round(x)}_${Math.round(y)}_${Math.floor(this.worldTime * 10)}`,
        chunkKey: getChunkKey(pCoords.cx, pCoords.cy),
        x: x + (Math.random() - 0.5) * 18,
        y: y + (Math.random() - 0.5) * 14,
        rx: 26,
        ry: 16,
        burning: true,
        burnTimer: 4.2,
        burnTick: 0.25,
        spreadTimer: 0.16,
        spreadDone: false,
        life: 16,
      });
    }

    // Shatter nearby destructible street lamps so blasts genuinely darken areas!
    for (const lamp of this.loadedLamps) {
      if (!this.brokenLampIds.has(lamp.id) && Math.hypot(lamp.x - x, lamp.y - y) <= radius + 16) {
        this.breakLamp(lamp);
      }
    }

    // Damage destructible barricades inside blast radius
    for (const bar of this.barricades) {
      if (bar.hp <= 0) continue;
      const bx = bar.x + bar.w / 2;
      const by = bar.y + bar.h / 2;
      if (Math.hypot(bx - x, by - y) <= radius + 24) {
        bar.hp -= baseDamage * 0.8;
        bar.hitFlash = 0.1;
        if (bar.hp <= 0) {
          this.destroyedBarricadeIds.add(bar.id);
          gameAudio.playCrateBreak();
          this.spawnGibs(bx, by, 8, '#9c6c43', '#4d321b', 140);
        }
      }
    }

    if (!prevExp) {
      if (this.currentExplosionKills >= 4) {
        this.tryUnlockAchievement('barrel_blast');
      }
      this.inExplosion = false;
      this.currentExplosionKills = prevKills;
    }

    // Light chip damage to player if standing way too close
    if (hurtsPlayer) {
      const pd = Math.hypot(this.player.x - x, this.player.y - y);
      if (pd < radius * 0.68) {
        this.damagePlayer(14, this.player.x - x, this.player.y - y);
      }
    }
  }

  // ---- Wave Director ----

  private beginWave(wave: number): void {
    this.waveQueue = [];
    this.activeMutation = getWaveMutation(wave);
    this.waveKills = 0;
    this.waveThreat = 0;
    this.waveMutationTier = 0;
    this.waveClearDelay = 0;
    this.waveAdvancing = false;
    this.lastKillTime = this.worldTime;

    const swarmBonus = this.activeMutation?.id === 'swarm_tide' ? 6 : 0;
    const earlyCurve = Math.min(wave, 16);
    const lateLinear = Math.max(0, wave - 16) * 4;
    const totalCount = 12 + wave * 5 + Math.floor(earlyCurve * earlyCurve * 0.22 + lateLinear) + swarmBonus;
    this.waveKillTarget = Math.max(9, Math.round(totalCount * 0.72));
    // Slower, consistent pacing so each wave has breathing room to scavenge & fight cleanly
    this.waveThreatDuration = Math.min(118, 92 + (wave - 1) * 3);
    const hasBoss = wave % 5 === 0;

    let bossKind: EnemyKind | null = null;
    if (hasBoss) {
      const cycle = Math.floor(wave / 5 - 1) % 5;
      bossKind =
        cycle === 0
          ? 'boss_amalgam'
          : cycle === 1
            ? 'boss_warden'
            : cycle === 2
              ? 'boss_alpha'
              : cycle === 3
                ? 'boss_juggernaut'
                : 'boss_reaper';
      gameAudio.playBossWarn();
      this.waveBannerText = `WAVE ${wave} · ${getBossLabel(bossKind).toUpperCase()}`;
      const bossLine = gameAudio.pickTagalogLine('boss', [
        'Hala, may malaki! Maghanda kayo!',
        'Nandiyan na yung malaking bulok! Iwas muna!',
        'Ingat! Mabigat yan, ’wag palapit!',
      ]);
      if (gameAudio.playTagalogLine(bossLine, 'survivor', 'fil-PH', 3)) {
        this.showMapEvent(`SURVIVOR: ${bossLine.toUpperCase()}`, 2.6);
      }
    } else {
      this.waveBannerText = `WAVE ${wave}`;
    }
    this.waveBannerSub = this.activeMutation ? `Mutation: ${this.activeMutation.name}` : '';
    this.waveBannerTimer = 2.4;

    if (wave >= 5) this.tryUnlockAchievement('wave_5');
    if (wave >= 10) this.tryUnlockAchievement('wave_10');
    if (wave >= 11) this.tryUnlockAchievement('nightmare_survivor');
    if (wave >= 15) this.tryUnlockAchievement('wave_15');

    // Trigger Blood Moon Event on Wave 3, 6, 9...
    if (wave >= 3 && wave % 3 === 0 && this.bloodMoonTriggeredWave !== wave) {
      this.bloodMoonTriggeredWave = wave;
      this.triggerBloodMoon(22);
    }

    // Wave 1 onboarding: searchable rubble and a breakable crate near the unarmed spawn.
    if (wave === 1) {
      const megaphoneLine =
        'Paalala sa mga residente: manatiling kalmado. Walang emergency sa barangay.';
      gameAudio.playTagalogLine(megaphoneLine, 'radio', 'fil-PH', 3);
      this.showMapEvent('MEGAPHONE: MANATILING KALMADO. WALANG EMERGENCY.', 3.4);
      const pCoords = worldToChunkCoords(this.player.x, this.player.y);
      const pChunk = this.loadedChunks.get(getChunkKey(pCoords.cx, pCoords.cy));
      if (pChunk) {
        this.lootedChunkKeys.add(pChunk.key);
        const isClear = (lx: number, ly: number, pad = 18) =>
          !this.loadedSolidRects.some(
            (o) => lx > o.x - pad && lx < o.x + o.w + pad && ly > o.y - pad && ly < o.y + o.h + pad
          );
        const tryPlaceNear = (ox: number, oy: number, place: (x: number, y: number) => void) => {
          for (let tries = 0; tries < 10; tries++) {
            const lx = this.player.x + ox + (tries === 0 ? 0 : (Math.random() - 0.5) * 80);
            const ly = this.player.y + oy + (tries === 0 ? 0 : (Math.random() - 0.5) * 80);
            if (!isClear(lx, ly)) continue;
            place(lx, ly);
            return true;
          }
          return false;
        };

        // A guaranteed nearby rubble pile teaches the held-search interaction without granting a free gun.
        tryPlaceNear(92, -18, (x, y) => {
          this.lootContainers.push({
            id: `opening_rubble_${this.worldSeed}`,
            chunkKey: pChunk.key,
            kind: 'rubble',
            x,
            y,
            w: 28,
            h: 16,
            opened: false,
            progress: 0,
            hitFlash: 0,
          });
        });
        // One obvious breakable crate in sightline teaches push/break scavenging naturally.
        tryPlaceNear(-86, -34, (x, y) => {
          this.props.push({
            id: this.nextPropId++,
            kind: 'crate',
            x,
            y,
            radius: 13,
            hp: 18,
            maxHp: 18,
            hitFlash: 0,
          });
        });

      }
    }

    let runningDelay = wave <= 1 ? 0.85 : 0.35;
    for (let i = 0; i < totalCount; i++) {
      const r = Math.random();
      let kind: EnemyKind = 'shambler';
      const boomerBoost = this.activeMutation?.id === 'volatile_blood' ? 0.14 : 0;
      if (wave === 1) {
        // Calm onboarding: first 6 zombies are shamblers; cap runners gently at 16%
        kind = i >= 6 && r < 0.16 ? 'runner' : 'shambler';
      } else if (wave >= 3 && r < 0.11 + boomerBoost) {
        kind = 'boomer';
      } else if (wave >= 2 && r < 0.2 + boomerBoost) {
        kind = 'screamer';
      } else if (wave >= 2 && r < 0.3 + boomerBoost) {
        kind = 'stalker';
      } else if (wave >= 2 && r < 0.4 + boomerBoost) {
        kind = 'riot';
      } else if (wave >= 3 && r < Math.min(0.52, 0.39 + wave * 0.014)) {
        kind = 'spitter';
      } else if (wave >= 2 && r < Math.min(0.64, 0.49 + wave * 0.016)) {
        kind = 'brute';
      } else if (r < Math.min(0.84, 0.32 + wave * 0.06)) {
        kind = 'runner';
      }
      const gateIndex = this.pickNearbyGateIndex();
      this.waveQueue.push({ kind, delay: runningDelay, gateIndex });
      const baseGap = wave === 1 ? 0.96 : Math.max(0.38, 0.86 - wave * 0.036);
      runningDelay = baseGap * (0.7 + Math.random() * 0.42);
    }

    if (bossKind) {
      this.waveQueue.splice(Math.min(3, this.waveQueue.length), 0, {
        kind: bossKind,
        delay: 0.9,
        gateIndex: this.pickNearbyGateIndex(),
      });
    }
  }

  private pickNearbyGateIndex(): number {
    return Math.floor(Math.random() * 4);
  }

  private pickDynamicSpawnPos(gateIndex: number): { x: number; y: number } {
    const baseAngle = (gateIndex % 4) * (Math.PI / 2) + (Math.random() - 0.5) * 0.9;
    for (let tries = 0; tries < 18; tries++) {
      const ang = baseAngle + (tries > 0 ? (Math.random() - 0.5) * 1.9 : 0);
      const dist = 360 + Math.random() * 190;
      const sx = this.player.x + Math.cos(ang) * dist;
      const sy = this.player.y + Math.sin(ang) * dist;
      let blocked = false;
      for (const r of this.loadedSolidRects) {
        if (sx > r.x - 24 && sx < r.x + r.w + 24 && sy > r.y - 24 && sy < r.y + r.h + 24) {
          blocked = true;
          break;
        }
      }
      if (!blocked) return { x: sx, y: sy };
    }
    return {
      x: this.player.x + Math.cos(baseAngle) * 420,
      y: this.player.y + Math.sin(baseAngle) * 420,
    };
  }

  private spawnEnemy(kind: EnemyKind, gateIndex: number, customX?: number, customY?: number): void {
    const entry = this.codexStats[kind] ?? { seen: 0, kills: 0 };
    entry.seen += 1;
    this.codexStats[kind] = entry;
    this.codexDirty = true;

    const sp = customX !== undefined && customY !== undefined ? { x: customX, y: customY } : this.pickDynamicSpawnPos(gateIndex);
    const x = sp.x;
    const y = sp.y;
    this.dynamicSpawnGates[gateIndex % 4] = { x, y };

    const waveScale = 1 + Math.pow(this.wave, 1.1) * 0.18;
    const ironhide = this.activeMutation?.id === 'ironhide' ? 1.32 : 1;
    const rushMut = this.activeMutation?.id === 'crimson_rush' ? 1.24 : 1;

    let radius = 10;
    let hp = 42 * waveScale * ironhide;
    let speed = (58 + Math.min(46, this.wave * 3.4)) * rushMut;
    let damage = 12;
    let scoreValue = 100;
    let shardValue = 1;

    switch (kind) {
      case 'runner':
        radius = 9;
        hp = 26 * waveScale * ironhide;
        speed = (92 + Math.min(54, this.wave * 4.2)) * rushMut;
        damage = 10;
        scoreValue = 135;
        shardValue = 1;
        break;
      case 'brute':
        radius = 15;
        hp = 128 * waveScale * ironhide;
        speed = (42 + Math.min(26, this.wave * 2)) * rushMut;
        damage = 22;
        scoreValue = 260;
        shardValue = 3;
        break;
      case 'spitter':
        radius = 10;
        hp = 48 * waveScale * ironhide;
        speed = (54 + Math.min(24, this.wave * 1.8)) * rushMut;
        damage = 11;
        scoreValue = 185;
        shardValue = 2;
        break;
      case 'screamer':
        radius = 10;
        hp = 56 * waveScale * ironhide;
        speed = (52 + Math.min(20, this.wave * 1.5)) * rushMut;
        damage = 10;
        scoreValue = 240;
        shardValue = 3;
        break;
      case 'boomer':
        radius = 12;
        hp = 38 * waveScale * ironhide;
        speed = (68 + Math.min(34, this.wave * 2.5)) * rushMut;
        damage = 18;
        scoreValue = 220;
        shardValue = 3;
        break;
      case 'boss_alpha':
        radius = 20;
        hp = (520 + Math.min(this.wave, 10) * 90) * ironhide;
        speed = 56 * rushMut;
        damage = 26;
        scoreValue = 1200;
        shardValue = 16;
        break;
      case 'boss_juggernaut':
        radius = 22;
        hp = (680 + Math.min(this.wave, 10) * 105) * ironhide;
        speed = 44 * rushMut;
        damage = 28;
        scoreValue = 1600;
        shardValue = 22;
        break;
      case 'boss_reaper':
        radius = 18;
        hp = (600 + Math.min(this.wave, 10) * 95) * ironhide;
        speed = 68 * rushMut;
        damage = 24;
        scoreValue = 1900;
        shardValue = 26;
        break;
      case 'boss_amalgam':
        radius = 24;
        hp = (720 + Math.min(this.wave, 10) * 115) * ironhide;
        speed = 46 * rushMut;
        damage = 30;
        scoreValue = 2400;
        shardValue = 32;
        break;
      case 'riot':
        radius = 12;
        hp = 78 * waveScale * ironhide;
        speed = (48 + Math.min(26, this.wave * 2)) * rushMut;
        damage = 15;
        scoreValue = 210;
        shardValue = 3;
        break;
      case 'stalker':
        radius = 10;
        hp = 44 * waveScale * ironhide;
        speed = (84 + Math.min(44, this.wave * 3.5)) * rushMut;
        damage = 17;
        scoreValue = 230;
        shardValue = 3;
        break;
      case 'boss_warden':
        radius = 23;
        hp = (760 + Math.min(this.wave, 10) * 120) * ironhide;
        speed = 50 * rushMut;
        damage = 28;
        scoreValue = 2600;
        shardValue = 34;
        break;
    }

    // Enemies strike harder every wave
    damage = Math.round(damage * (1 + Math.max(0, this.wave - 1) * 0.065));

    const traits: Array<Enemy['trait']> = ['stalker', 'flanker', 'lurker', 'berserk'];
    const trait = traits[Math.floor(Math.random() * traits.length)];
    const variance = 0.88 + Math.random() * 0.24;
    const outfit = ZOMBIE_OUTFITS[Math.floor(Math.random() * ZOMBIE_OUTFITS.length)];
    let gait: Enemy['gait'] = 'shamble';
    let gaitRate = 0.9 + Math.random() * 0.35;
    if (kind === 'runner') {
      gait = Math.random() < 0.72 ? 'bound' : 'twitch';
      gaitRate = 1.35 + Math.random() * 0.35;
    } else if (kind === 'brute' || kind === 'boomer' || isBossKind(kind)) {
      gait = 'waddle';
      gaitRate = 0.78 + Math.random() * 0.22;
    } else if (kind === 'screamer') {
      gait = 'twitch';
      gaitRate = 1.25 + Math.random() * 0.3;
    } else if (kind === 'spitter') {
      gait = Math.random() < 0.5 ? 'limp' : 'shamble';
      gaitRate = 0.95 + Math.random() * 0.25;
    } else {
      const sg: Array<Enemy['gait']> = ['shamble', 'limp', 'twitch', 'waddle'];
      gait = sg[Math.floor(Math.random() * sg.length)];
      if (gait === 'twitch') gaitRate = 1.2 + Math.random() * 0.3;
    }

    // Occasional gold-crowned mini-boss Elite champion!
    const isElite =
      !isBossKind(kind) &&
      this.wave >= 2 &&
      (kind === 'brute' || kind === 'riot' || kind === 'stalker' || kind === 'spitter' || kind === 'runner') &&
       Math.random() < Math.min(0.10, 0.04 + this.wave * 0.008);
    if (isElite) {
      hp = Math.round(hp * 1.55);
      speed *= 1.14;
      damage = Math.round(damage * 1.25);
      scoreValue = Math.round(scoreValue * 2.2);
      shardValue += 4;
      radius = Math.round(radius * 1.12);
    }

    // Biome-exclusive district zombie variants for distinct late-wave identity!
    let districtVariant: Enemy['districtVariant'];
    if (!isBossKind(kind) && (kind === 'shambler' || kind === 'runner') && Math.random() < Math.min(0.42, 0.2 + this.wave * 0.025)) {
      const pCoords = worldToChunkCoords(x, y);
      const biome = this.loadedChunks.get(getChunkKey(pCoords.cx, pCoords.cy))?.biome ?? this.mapId;
      if (biome === 'square') {
        districtVariant = 'warden_scout';
        hp = Math.round(hp * 1.18);
      } else if (biome === 'subway') {
        districtVariant = 'rail_runner';
        speed *= 1.16;
      } else if (biome === 'rooftop') {
        districtVariant = 'rooftop_roofer';
        hp = Math.round(hp * 1.1);
      } else {
        districtVariant = 'mist_revenant';
        shardValue += 1;
      }
    }

    const spawned: Enemy = {
      id: this.nextEnemyId++,
      kind,
      x,
      y,
      vx: 0,
      vy: 0,
      radius,
      hp,
      maxHp: hp,
      speed: speed * (isBossKind(kind) ? 1 : variance),
      damage,
      scoreValue,
      shardValue,
      angle: Math.atan2(this.player.y - y, this.player.x - x),
      walkPhase: Math.random() * 10,
      hitFlash: 0,
      burnTimer: 0,
      burnTick: 0,
      rallyTimer: 0,
      squash: 1.35,
      attackCooldown: 1.2 + Math.random() * 1.2,
      windupTimer: 0,
      windupType: 'none',
      rushTimer: 0,
      rushDirX: 0,
      rushDirY: 0,
      slamRadius: isBossKind(kind) ? 96 : kind === 'boomer' ? 78 : 58,
      spawnAnim: 0.25,
      trait,
      weaveSign: Math.random() < 0.5 ? -1 : 1,
      weavePhase: Math.random() * Math.PI * 2,
      limbsLost: 0,
      enraged: false,
      enrageTimer: 0,
      mergeScale: 1,
      mergeCount: 0,
      mergeCooldown: 3.4,
      mergeTargets: [],
      outfit,
      gait,
      gaitRate,
      recentDamage: 0,
      recentDamageTimer: 0,
      crawling: false,
      stunTimer: 0,
      chillTimer: 0,
      shieldBrokenTimer: 0,
      wardenPhase: 1,
      stalkerAlpha: kind === 'stalker' ? 0.32 : 1,
      stalkerPhaseTimer: 0,
      isElite,
      wallSplatCooldown: 0,
      isWaveEnemy: customX === undefined,
      mutationTier: 0,
      districtVariant,
    };
    this.enemies.push(spawned);

    // Elite spawn telegraph: notify player + controller vibration
    if (isElite) {
      this.spawnFloat(x, y - radius - 14, 'ELITE CHAMPION!', '#ffd166', 0.95);
      gameAudio.vibrateGamepad(160, 0.7);
      this.showMapEvent('ELITE CHAMPION SPAWNED!', 3.0);
    }

    if (customX === undefined) {
      this.gateWarnTimers[gateIndex % 4] = 0.5;
    }
    this.spawnBurst(x, y, 6, '#5c6b54', 70, 0.35, 3);

    // Short dramatic boss intro cutscene!
    if (isBossKind(kind) && this.state === 'PLAYING') {
      const sub =
        kind === 'boss_amalgam'
          ? 'FLESH-MERGING ABOMINATION'
          : kind === 'boss_juggernaut'
            ? 'PLAGUE SIEGE TITAN'
            : kind === 'boss_reaper'
              ? 'PHANTOM SCYTHE HUNTER'
              : 'APEX ENFORCER';
      this.startCutscene(
        x,
        y,
        getBossLabel(kind).toUpperCase(),
        sub,
        kind === 'boss_juggernaut' ? '#8ce04f' : kind === 'boss_reaper' ? '#a366ff' : '#ff5d73',
        2.35,
        'boss',
        getEnemyIconDataUrl(kind)
      );
    }
  }

  // ---- Main Simulation Step ----

  private update(dt: number): void {
    this.worldTime += dt;
    this.updateAmbientLeaves(dt);
    this.updateWeather(dt);
    this.updateToast(dt);

    if (this.state === 'TITLE_MENU') {
      this.updateTitleSilhouettes(dt);
      this.camX = CHUNK_W / 2 + Math.sin(this.worldTime * 0.28) * 38;
      this.camY = CHUNK_H / 2 + 52 + Math.cos(this.worldTime * 0.22) * 20;
      return;
    }

    if (this.state === 'PAUSED' || this.state === 'WAVE_UPGRADE' || this.worldMapOpen) {
      this.shakeMag *= Math.pow(0.01, dt);
      return;
    }

    // Wave-adaptive procedural synth combat music
    const bossPresent = this.enemies.some((e) => isBossKind(e.kind));
    gameAudio.updateCombatMusic(
      dt,
      this.state === 'PLAYING' && !this.cutscene?.active,
      this.wave,
      bossPresent,
      this.bloodMoonTimer > 0
    );

    // Subtitle advancement
    const sub = gameAudio.updateSubtitles(dt);
    this.subtitle = sub ?? null;

    // Short dramatic boss/weapon cutscene (camera pans smoothly to highlight target!)
    if (this.cutscene && this.cutscene.active) {
      const c = this.cutscene;
      c.timer -= dt;
      const elapsed = c.duration - c.timer;
      // Dynamic camera pan + cinematic push-in zoom, then smooth ease-out restore!
      const targetZoom =
        c.timer < 0.38
          ? c.prevZoom
          : Math.min(3.8, c.prevZoom * 1.45);
      this.renderScale += (targetZoom - this.renderScale) * Math.min(1, dt * 6.5);
      this.camX += (c.focusX - this.camX) * Math.min(1, dt * 6.5);
      this.camY += (c.focusY - this.camY) * Math.min(1, dt * 6.5);
      // Keep target rings/particles gently alive for dramatic punch
      if (elapsed < 0.3 && Math.random() < 0.55) {
        this.spawnBurst(c.focusX, c.focusY, 2, c.accent, 130, 0.45, 3);
      }
      this.updateParticles(dt * 0.42);
      this.updateRings(dt * 0.5);
      this.updateShake(dt);
      if (c.timer <= 0) {
        this.renderScale = c.prevZoom;
        this.cutscene = null;
        this.emitHud(true);
      }
      return;
    }

    if (this.bloodMoonTimer > 0) {
      this.bloodMoonTimer = Math.max(0, this.bloodMoonTimer - dt);
    } else if (this.wave >= 2) {
      this.bloodMoonCooldown -= dt * (1 + this.waveMutationTier * 0.45);
      if (this.bloodMoonCooldown <= 0) {
        this.bloodMoonCooldown = 28 + Math.random() * 10;
        this.triggerBloodMoon(20);
      }
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this.updateShake(dt);
      return;
    }

    if (this.state === 'GAME_OVER') {
      this.updateParticles(dt);
      this.updateGibs(dt);
      this.updateFloats(dt);
      this.updateRings(dt);
      this.updateShake(dt);
      return;
    }

    // Boss Finisher Slow-Motion Kill Cam!
    if (this.killCamTimer > 0) {
      this.killCamTimer = Math.max(0, this.killCamTimer - dt);
      const simDt = dt * 0.24;
      const targetZoom =
        this.killCamTimer < 0.28
          ? this.killCamPrevZoom
          : Math.min(3.1, this.killCamPrevZoom * 1.24);
      this.renderScale += (targetZoom - this.renderScale) * Math.min(1, dt * 6);
      this.camX += (this.killCamX - this.camX) * Math.min(1, dt * 5.2);
      this.camY += (this.killCamY - this.camY) * Math.min(1, dt * 5.2);
      this.renderOffsetX = this.viewW / 2 - this.camX * this.renderScale;
      this.renderOffsetY = this.viewH / 2 - this.camY * this.renderScale;
      this.updateParticles(simDt);
      this.updateGibs(simDt);
      this.updateRings(simDt);
      this.updateFloats(simDt);
      this.updateShake(dt);
      if (this.killCamTimer <= 0) {
        this.renderScale = this.killCamPrevZoom;
        this.killCamText = null;
        this.emitHud(true);
      }
      return;
    }

    if (this.playerGrabTimer > 0) {
      this.playerGrabTimer = Math.max(0, this.playerGrabTimer - dt);
    }
    if (this.enemies.length > 0 && this.state === 'PLAYING') {
      this.groanTimer -= dt;
      if (this.groanTimer <= 0) {
        this.groanTimer = 2.1 + Math.random() * 2.2;
        let nearest: Enemy | null = null;
        let bestD = 360;
        for (const e of this.enemies) {
          const d = Math.hypot(e.x - this.player.x, e.y - this.player.y);
          if (d < bestD) {
            bestD = d;
            nearest = e;
          }
        }
        if (nearest) {
          if (bestD < 225 && Math.random() < 0.13) {
            const infectedLine = gameAudio.pickTagalogLine('infected', [
              'Kainin kitaaa…',
              'Amoy sariwa…',
              'Dito ka na…',
              'Gutoooom…',
              '’Wag kang tumakbo…',
            ]);
            if (gameAudio.playTagalogLine(infectedLine, 'infected', 'fil-PH', 1)) {
              this.showMapEvent(`INFECTED: ${infectedLine.toUpperCase()}`, 2.2);
            }
          } else {
            gameAudio.playZombieGroan(nearest.kind);
          }
        }
      }
    }

    this.updateCameraAndMouse(dt);
    this.ensureChunksAround(this.player.x, this.player.y, true);
    this.updatePlayer(dt);
    if (this.shoveCooldown > 0) this.shoveCooldown = Math.max(0, this.shoveCooldown - dt);
    if (this.shoveSlashTimer > 0) this.shoveSlashTimer = Math.max(0, this.shoveSlashTimer - dt);
    if (this.shoveQueued) {
      this.shoveQueued = false;
      this.performShove();
    }
    if (this.flareCooldown > 0) this.flareCooldown = Math.max(0, this.flareCooldown - dt);
    if (this.flareQueued) {
      this.flareQueued = false;
      this.performTossFlare();
    }
    this.updateTurretsAndMines(dt);
    this.updateCompanions(dt);
    this.updateStrandedSurvivors(dt);
    this.updateProps(dt);
    this.updateLootContainers(dt);
    this.updateVendingMachines(dt);
    this.updateOilSlicks(dt);
    this.updateCrows(dt);
    this.updateRoofFades(dt);
    this.updateVolatileBursts(dt);
    this.updateRevealCaches(dt);
    this.updateWorldExploreAndHazards(dt);

    // Subtle low-HP heartbeat pulse audio when <= 30% HP
    if (this.state === 'PLAYING' && this.player.hp > 0 && this.player.hp / Math.max(1, this.player.maxHp) <= 0.3) {
      this.heartbeatTimer -= dt;
      if (this.heartbeatTimer <= 0) {
        this.heartbeatTimer = 1.12;
        gameAudio.playHeartbeat();
      }
    } else {
      this.heartbeatTimer = 0.25;
    }
    this.updateMapEvents(dt);
    this.updateWaveSpawner(dt);
    this.updateEnemies(dt);
    this.updateProjectiles(dt);
    this.updateMolotovsAndFire(dt);
    this.updateAcidGlobsAndPools(dt);
    this.updatePickups(dt);
    this.updateParticles(dt);
    // Deferred hit resolution: apply queued AoE/hazard/melee damage after entity loops
    this.damageQueue.drain((ev) => {
      if (this.enemies.indexOf(ev.target) === -1) return;
      const kb = Math.hypot(ev.knockbackX, ev.knockbackY);
      const nx = kb > 0 ? ev.knockbackX / kb : 0;
      const ny = kb > 0 ? ev.knockbackY / kb : 0;
      this.damageEnemy(ev.target, ev.amount, nx, ny, kb, ev.source === 'heavy');
    });
    this.updateGibs(dt);
    this.updateShells(dt);
    this.updateRings(dt);
    this.updateFloats(dt);
    this.updateGhosts(dt);
    for (let i = this.lightningArcs.length - 1; i >= 0; i--) {
      this.lightningArcs[i].life -= dt;
      if (this.lightningArcs[i].life <= 0) this.lightningArcs.splice(i, 1);
    }
    this.updateShake(dt);
    for (let i = this.hitIndicators.length - 1; i >= 0; i--) {
      this.hitIndicators[i].life -= dt;
      if (this.hitIndicators[i].life <= 0) this.hitIndicators.splice(i, 1);
    }

    if (this.mapEventTimer > 0) {
      this.mapEventTimer = Math.max(0, this.mapEventTimer - dt);
      if (this.mapEventTimer <= 0) this.mapEventLabel = null;
    }

    for (let i = 0; i < 4; i++) {
      this.gateWarnTimers[i] = Math.max(0, this.gateWarnTimers[i] - dt);
    }
    if (this.waveBannerTimer > 0) this.waveBannerTimer = Math.max(0, this.waveBannerTimer - dt);
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
        this.comboTimer = 0;
      }
    }

    // Dynamic Threat Escalation — calmer stall threshold so wave rhythm stays consistent!
    if (!this.waveAdvancing) {
      const stalling = this.worldTime - this.lastKillTime > 9.5;
      const threatRate = (stalling ? 1.3 : 1.0) / Math.max(40, this.waveThreatDuration);
      this.waveThreat = Math.min(1, this.waveThreat + dt * threatRate);

      const nextTier =
        this.waveThreat >= 0.85 ? 3 : this.waveThreat >= 0.65 ? 2 : this.waveThreat >= 0.35 ? 1 : 0;
      if (nextTier > this.waveMutationTier) {
        this.waveMutationTier = nextTier;
        gameAudio.playBossWarn();
        this.showMapEvent(`Zombies Mutating · Tier ${nextTier}`);
        if (nextTier === 1) {
          gameAudio.playTagalogLine(
            'Hindi sila bumabagal. Lalong lumalala yung bulok.',
            'radio',
            'fil-PH',
            3
          );
        }
        this.supplyDropTimer = Math.min(this.supplyDropTimer, 2.8);
        this.fogSurgeCooldown = Math.min(this.fogSurgeCooldown, 2.5);
        this.bloodMoonCooldown = Math.min(this.bloodMoonCooldown, 6.0);
        for (const e of this.enemies) {
          if (isBossKind(e.kind)) continue;
          const prevTier = e.mutationTier ?? 0;
          if (nextTier > prevTier) {
            e.mutationTier = nextTier;
            e.maxHp = Math.round(e.maxHp * 1.24);
            e.hp = Math.min(e.maxHp, Math.round(e.hp * 1.24));
            e.speed *= 1.13;
            e.damage = Math.round(e.damage * 1.18);
            e.scoreValue = Math.round(e.scoreValue * 1.15);
            this.spawnBurst(e.x, e.y, 4, '#c060ff', 90, 0.3, 2);
          }
        }
        this.spawnFloat(
          this.player.x,
          this.player.y - 32,
          `HORDE MUTATED T${nextTier}!`,
          '#e066ff',
          1.0
        );
      }
    }

    // Monotonic Wave Advancement: advances cleanly when Kill Quota OR Escalation Timer completes!
    if (!this.waveAdvancing && (this.waveKills >= this.waveKillTarget || this.waveThreat >= 1)) {
      this.waveAdvancing = true;
      this.waveClearDelay = 0.78;
      this.waveBonus = 250 + this.wave * 110;
      const waveShards = this.computeShardGain(6 + this.wave * 2);
      this.runShards += waveShards;
      this.addScore(this.waveBonus);
      gameAudio.playWaveClear();
      this.spawnFloat(
        this.player.x,
        this.player.y - 26,
        `WAVE ${this.wave} CLEAR · +${waveShards} SHARDS`,
        '#ffd166',
        0.95
      );
      this.spawnRing(this.player.x, this.player.y, 115, '#f5a623', 0.55, 3);
    }
    if (this.waveAdvancing) {
      this.waveClearDelay -= dt;
      // Ensure active Boss Cache / Stash / Vault anticipation bursts finish before pausing for Tombstones!
      if (this.revealCaches.length > 0 && this.waveClearDelay < 0.35) {
        this.waveClearDelay = 0.35;
      }
      if (this.waveClearDelay <= 0) {
        const active = this.getActiveSlot();
        const owned = this.player.slots
          .filter((s): s is WeaponSlotState => s !== null)
          .map((s) => ({ id: s.id, evolved: s.evolved }));
        this.upgradeChoices = generateUpgradeChoices(
          this.wave,
          active ? active.id : null,
          active ? active.tier : 1,
          this.perks,
          this.player.hp,
          this.player.maxHp,
          owned,
          this.relics,
          this.meleeId,
          this.banishedUpgradeKeys
        );
        if (this.codexDirty) {
          saveCodex(this.codexStats);
          this.codexDirty = false;
        }
        this.state = 'WAVE_UPGRADE';
        this.heldKeys.clear();
        this.mouseDown = false;
        this.emitHud(true);
        return;
      }
    }

    this.hudEmitTimer -= dt;
    if (this.hudEmitTimer <= 0) {
      this.hudEmitTimer = 0.055;
      this.emitHud(false);
    }
  }

  private computeShardGain(base: number): number {
    const relicBonus = this.relics.includes('magnet_coil') ? 1.2 : 1;
    const mutBonus =
      this.activeMutation?.id === 'ironhide'
        ? 1.4
        : this.activeMutation?.id === 'crimson_rush'
          ? 1.25
          : 1;
    return Math.max(1, Math.round(base * relicBonus * mutBonus));
  }

  triggerShove(): void {
    if (this.state === 'PLAYING') {
      this.shoveQueued = true;
    }
  }

  private performShove(): void {
    if (this.shoveCooldown > 0 || this.state !== 'PLAYING') return;
    const p = this.player;
    const unarmed = !this.getActiveSlot();
    const mDef = MELEE_WEAPONS[this.meleeId];
    this.shoveCooldown = unarmed ? 0.52 : mDef.cooldown;
    this.shoveSlashTimer = unarmed ? 0.16 : this.meleeId === 'chainsaw' ? 0.28 : 0.22;
    this.shoveSlashAngle = p.angle;
    p.recoil = Math.max(p.recoil, unarmed ? 3.0 : this.meleeId === 'fire_axe' ? 5.2 : this.meleeId === 'chainsaw' ? 4.4 : 3.8);
    gameAudio.playShove(unarmed ? 'knife' : this.meleeId);
    this.addShake(
      unarmed ? 2.1 : this.meleeId === 'chainsaw' ? 5.4 : this.meleeId === 'fire_axe' ? 4.6 : 3.2,
      Math.cos(p.angle) * 2.2,
      Math.sin(p.angle) * 2.2
    );

    const hasEmber = this.relics.includes('ember_heart');
    const reach = unarmed ? 48 : mDef.reach;
    const halfCone = unarmed ? 0.92 : mDef.halfCone;
    const baseDmg = unarmed
      ? 12 * (p.overdriveTimer > 0 ? 1.35 : 1)
      : (mDef.damage + (this.perks.damage ?? 0) * (10 + mDef.tier * 2)) * (p.overdriveTimer > 0 ? 1.35 : 1);

    if (unarmed) {
      this.spawnBurst(p.x + Math.cos(p.angle) * 16, p.y + Math.sin(p.angle) * 16, 4, '#d9d3c3', 85, 0.2, 2);
    }

    let hitCount = 0;
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d > reach + e.radius) continue;
      const a = Math.atan2(dy, dx);
      let diff = a - p.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      if (Math.abs(diff) > halfCone && d > e.radius + 18) continue;

      hitCount += 1;
      const nx = dx / (d || 1);
      const ny = dy / (d || 1);
      const stunAmt = unarmed ? 0.58 : mDef.stun;
      const wasWindingUp = e.windupTimer > 0 && e.windupType !== 'none';
      e.stunTimer = Math.max(e.stunTimer, isBossKind(e.kind) ? Math.min(0.4, stunAmt * 0.4) : stunAmt);
      e.windupTimer = 0;
      e.windupType = 'none';
      if (wasWindingUp) {
        this.spawnFloat(e.x, e.y - e.radius - 14, 'INTERRUPTED!', '#7ce8da', 0.86);
        this.runShards += this.computeShardGain(1);
      }
      if (!unarmed && e.kind === 'riot' && e.shieldBrokenTimer <= 0) {
        e.shieldBrokenTimer = this.meleeId === 'fire_axe' || this.meleeId === 'chainsaw' ? 4.2 : 2.8;
        gameAudio.playShieldClank();
        this.spawnFloat(e.x, e.y - e.radius - 14, 'GUARD BROKEN!', '#7ce8da', 0.88);
        this.spawnBurst(e.x, e.y, 10, '#c8d6e0', 165, 0.28, 2.5);
      }
      if (!unarmed && (hasEmber || mDef.bleedTime > 0)) {
        e.burnTimer = Math.max(e.burnTimer, Math.max(hasEmber ? 2.8 : 0, mDef.bleedTime));
      }
      if (!unarmed && (this.meleeId === 'fire_axe' || this.meleeId === 'chainsaw') && !isBossKind(e.kind) && e.limbsLost < 2) {
        e.limbsLost += 1;
        this.spawnBurst(e.x, e.y, 9, '#b8252d', 175, 0.34, 2.6);
      }
      if (!unarmed && this.meleeId === 'chainsaw') {
        this.spawnBurst(e.x, e.y, 7, '#ffd166', 180, 0.22, 2);
      }
      const kbForce = unarmed ? 295 : mDef.knockback;
      this.damageQueue.enqueue(e, baseDmg, nx * kbForce, ny * kbForce, !unarmed ? 'heavy' : 'light');
      // Small tactile dust puff at impact point on bare-handed push
      if (unarmed) {
        this.spawnBurst(e.x - nx * 6, e.y - ny * 6, 4, '#fff2cc', 110, 0.18, 2.2);
      }
    }
    if (hitCount > 0 && unarmed) {
      gameAudio.playPushImpact();
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.025);
      this.addWorldShake(p.x, p.y, 3.6, 220);
      this.spawnFloat(
        p.x + Math.cos(p.angle) * 28,
        p.y + Math.sin(p.angle) * 28 - 12,
        hitCount >= 2 ? `SHOVE ×${hitCount}!` : 'PUSH!',
        '#ffe6a3',
        0.78
      );
    }

    // Deflect incoming acid globs & break nearby crates/stashes/lockers
    for (let i = this.acidGlobs.length - 1; i >= 0; i--) {
      const g = this.acidGlobs[i];
      if (Math.hypot(g.x - p.x, g.y - p.y) < reach) {
        this.spawnBurst(g.x, g.y, 6, '#92e04f', 110, 0.24, 2);
        this.acidGlobs.splice(i, 1);
      }
    }
    for (const pr of [...this.props]) {
      if (Math.hypot(pr.x - p.x, pr.y - p.y) < reach + pr.radius) {
        this.damageProp(pr, baseDmg);
      }
    }
    for (const st of this.stashes) {
      if (!st.opened && Math.hypot(st.x - p.x, st.y - p.y) < reach + st.radius) {
        st.hp -= baseDmg;
        st.hitFlash = 0.1;
        if (st.hp <= 0) this.openSecretStash(st);
      }
    }
    for (const vm of this.vendingMachines) {
      if (!vm.opened && Math.hypot(vm.x + vm.w / 2 - p.x, vm.y + vm.h / 2 - p.y) < reach + 20) {
        this.crackVendingMachine(vm);
      }
    }
  }

  private spawnLightningArc(x1: number, y1: number, x2: number, y2: number, color: string): void {
    const segs = 5;
    const pts: Array<{ x: number; y: number }> = [{ x: x1, y: y1 }];
    for (let s = 1; s < segs; s++) {
      const t = s / segs;
      pts.push({
        x: x1 + (x2 - x1) * t + (Math.random() - 0.5) * 18,
        y: y1 + (y2 - y1) * t + (Math.random() - 0.5) * 18,
      });
    }
    pts.push({ x: x2, y: y2 });
    this.lightningArcs.push({ points: pts, life: 0.16, maxLife: 0.16, color });
  }

  private updateStrandedSurvivors(dt: number): void {
    const p = this.player;
    for (let i = this.strandedSurvivors.length - 1; i >= 0; i--) {
      const s = this.strandedSurvivors[i];
      if (s.rescued) continue;
      const d = Math.hypot(p.x - s.x, p.y - s.y);
      if (d < 68) {
        s.rescueProgress = Math.min(1, s.rescueProgress + dt * 0.72);
        if (s.rescueProgress >= 1) {
          s.rescued = true;
          this.rescuedSurvivorIds.add(s.id);
          this.survivorsRescued += 1;
          gameAudio.playRescueChime();
          const shardBonus = this.computeShardGain(this.companions.length >= 2 ? 10 : 5);
          this.runShards += shardBonus;
          this.addScore(250);
          this.spawnRing(s.x, s.y, 76, '#5cd6c3', 0.45, 3);
          this.spawnBurst(s.x, s.y, 16, '#7ce8da', 145, 0.45, 3);
          if (this.companions.length < 2) {
            this.companions.push({
              id: this.nextCompanionId++,
              role: s.role,
              name: s.name,
              x: s.x,
              y: s.y,
              vx: 0,
              vy: 0,
              angle: Math.atan2(p.y - s.y, p.x - s.x),
              hp: 110,
              maxHp: 110,
              downed: false,
              reviveTimer: 0,
              fireTimer: 0.4,
              healTimer: 6,
              walkPhase: 0,
              recoil: 0,
              muzzleFlash: 0,
              hitFlash: 0,
            });
            this.spawnFloat(s.x, s.y - 24, `${s.name.toUpperCase()} JOINED (${s.role.toUpperCase()})`, '#7ce8da', 1.0);
          } else {
            p.hp = Math.min(p.maxHp, p.hp + 40);
            p.overdriveTimer = Math.max(p.overdriveTimer, 4.5);
            this.spawnFloat(s.x, s.y - 24, `RESCUED! +40 HP · +${shardBonus} SHARDS`, '#ffd166', 1.0);
          }
          this.strandedSurvivors.splice(i, 1);
        }
      } else if (s.rescueProgress > 0) {
        s.rescueProgress = Math.max(0, s.rescueProgress - dt * 0.25);
      }
    }
  }

  private updateCompanions(dt: number): void {
    const p = this.player;
    for (let idx = 0; idx < this.companions.length; idx++) {
      const c = this.companions[idx];
      c.hitFlash = Math.max(0, c.hitFlash - dt);
      c.recoil = Math.max(0, c.recoil - dt * 22);
      c.muzzleFlash = Math.max(0, c.muzzleFlash - dt);

      if (c.downed) {
        const distP = Math.hypot(p.x - c.x, p.y - c.y);
        c.reviveTimer += dt * (distP < 52 ? 3.2 : 1);
        if (c.reviveTimer >= 12) {
          c.downed = false;
          c.hp = Math.round(c.maxHp * 0.65);
          c.reviveTimer = 0;
          this.spawnRing(c.x, c.y, 44, '#7ce8da', 0.3, 2);
          this.spawnFloat(c.x, c.y - 18, `${c.name.toUpperCase()} UP!`, '#7ce8da', 0.85);
        }
        continue;
      }

      // Tactical Squad Stance: FOLLOW (flank player) / HOLD (anchor spot) / HUNT (chase threats)
      let goalX = c.x;
      let goalY = c.y;
      if (this.squadStance === 'follow') {
        const slotAngle = p.angle + Math.PI * (idx === 0 ? 0.72 : -0.72);
        goalX = p.x + Math.cos(slotAngle) * 52;
        goalY = p.y + Math.sin(slotAngle) * 52;
      } else if (this.squadStance === 'hunt') {
        let huntTarget: Enemy | null = null;
        let hDist = 420;
        for (const e of this.enemies) {
          const ed = Math.hypot(e.x - p.x, e.y - p.y);
          if (ed < hDist) {
            hDist = ed;
            huntTarget = e;
          }
        }
        if (huntTarget) {
          const ang = Math.atan2(c.y - huntTarget.y, c.x - huntTarget.x);
          goalX = huntTarget.x + Math.cos(ang) * 95;
          goalY = huntTarget.y + Math.sin(ang) * 95;
        } else {
          goalX = p.x + (idx === 0 ? 48 : -48);
          goalY = p.y - 36;
        }
      }
      const dx = goalX - c.x;
      const dy = goalY - c.y;
      const d = Math.hypot(dx, dy);
      if (d > 380) {
        c.x = p.x + (idx === 0 ? -36 : 36);
        c.y = p.y + 24;
      } else if (this.squadStance !== 'hold' && d > 14) {
        const spd = Math.min(this.squadStance === 'hunt' ? 210 : 185, d * 3.4);
        c.vx += ((dx / d) * spd - c.vx) * Math.min(1, dt * 8);
        c.vy += ((dy / d) * spd - c.vy) * Math.min(1, dt * 8);
      } else {
        c.vx *= Math.pow(0.02, dt);
        c.vy *= Math.pow(0.02, dt);
      }
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      const cTmp = { x: c.x, y: c.y, radius: 10, vx: c.vx, vy: c.vy };
      for (const obs of this.loadedSolidRects) {
        this.resolveCircleRect(cTmp, obs);
      }
      c.x = cTmp.x;
      c.y = cTmp.y;
      c.vx = cTmp.vx;
      c.vy = cTmp.vy;
      c.walkPhase += dt * (Math.hypot(c.vx, c.vy) > 12 ? 8 : 0);

      // Medic periodic healing pulse
      if (c.role === 'medic') {
        c.healTimer -= dt;
        if (c.healTimer <= 0 && p.hp < p.maxHp) {
          c.healTimer = 8.5;
          p.hp = Math.min(p.maxHp, p.hp + 12);
          this.spawnRing(c.x, c.y, 46, '#6bd17b', 0.35, 2);
          this.spawnFloat(p.x, p.y - 20, '+12 MEDIC', '#6bd17b', 0.85);
        }
      }

      // Target nearest enemy
      let target: Enemy | null = null;
      let bestDist = 310;
      for (const e of this.enemies) {
        const ed = Math.hypot(e.x - c.x, e.y - c.y);
        if (ed < bestDist) {
          bestDist = ed;
          target = e;
        }
      }
      if (target) {
        c.angle = Math.atan2(target.y - c.y, target.x - c.x);
        c.fireTimer -= dt;
        if (c.fireTimer <= 0) {
          c.fireTimer = (c.role === 'rifle' ? 0.56 : 0.9) * (this.squadStance === 'hold' ? 0.78 : 1);
          c.recoil = 2.6;
          c.muzzleFlash = 0.06;
          gameAudio.playTurretShot();
          const mx = c.x + Math.cos(c.angle) * 14;
          const my = c.y + Math.sin(c.angle) * 14;
          const spd = 610;
          this.projectiles.push({
            x: mx,
            y: my,
            prevX: c.x,
            prevY: c.y,
            vx: Math.cos(c.angle) * spd,
            vy: Math.sin(c.angle) * spd,
            radius: 2.5,
            damage: c.role === 'rifle' ? 18 + this.wave * 1.6 : 12 + this.wave,
            life: 0.65,
            maxLife: 0.65,
            color: c.role === 'rifle' ? '#ffd98a' : '#7be8a3',
            knockback: 45,
            pierceLeft: 0,
            bouncesLeft: 0,
            hitIds: new Set(),
          });
        }
      } else {
        c.angle = p.angle;
      }

      // Take contact chip damage from touching enemies
      for (const e of this.enemies) {
        if (Math.hypot(e.x - c.x, e.y - c.y) < e.radius + 10) {
          c.hp -= e.damage * dt * 0.45;
          c.hitFlash = 0.08;
          if (c.hp <= 0) {
            c.hp = 0;
            c.downed = true;
            c.reviveTimer = 0;
            this.spawnFloat(c.x, c.y - 18, `${c.name.toUpperCase()} DOWN!`, '#e87066', 0.9);
            break;
          }
        }
      }
    }
  }

  private updateAmbientLeaves(dt: number): void {
    const gustX = this.windDirX * this.windStrength * 1.4;
    const gustY = this.windDirY * this.windStrength * 1.1;
    for (const leaf of this.leaves) {
      leaf.phase += dt * 1.9;
      leaf.x += (leaf.vx + gustX + Math.sin(leaf.phase) * 10) * dt;
      leaf.y += (leaf.vy + gustY + Math.cos(leaf.phase * 0.7) * 6) * dt;
      if (leaf.x > this.viewW + 16) leaf.x = -12;
      if (leaf.x < -16) leaf.x = this.viewW + 12;
      if (leaf.y > this.viewH + 16) leaf.y = -12;
      if (leaf.y < -16) leaf.y = this.viewH + 12;
    }
  }

  private updateTitleSilhouettes(dt: number): void {
    const cx = CHUNK_W / 2;
    const cy = CHUNK_H / 2;
    for (const s of this.titleSilhouettes) {
      s.phase += dt * 3.8;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.x < 90 || s.x > CHUNK_W - 90) s.vx *= -1;
      if (s.y < 90 || s.y > CHUNK_H - 90) s.vy *= -1;
      const dx = s.x - cx;
      const dy = s.y - cy;
      const d = Math.hypot(dx, dy);
      if (d < 98 && d > 0) {
        s.vx += (dx / d) * 40 * dt;
        s.vy += (dy / d) * 40 * dt;
      }
    }
  }

  private updateCameraAndMouse(dt: number): void {
    // Subtle mouse look-ahead while keeping survivor right near the focal center
    const lookX = this.pointerActive ? ((this.mouseScreenX - this.viewW / 2) / this.viewW) * 86 : 0;
    const lookY = this.pointerActive ? ((this.mouseScreenY - this.viewH / 2) / this.viewH) * 62 : 0;

    // Infinite expanding chunk world: NO clamping to fixed world borders!
    const targetX = this.player.x + lookX;
    const targetY = this.player.y + lookY;

    const follow = Math.min(1, dt * 8.5);
    this.camX += (targetX - this.camX) * follow;
    this.camY += (targetY - this.camY) * follow;

    this.renderOffsetX = this.viewW / 2 - this.camX * this.renderScale;
    this.renderOffsetY = this.viewH / 2 - this.camY * this.renderScale;

    if (this.pointerActive) {
      this.mouseWorldX = (this.mouseScreenX - this.renderOffsetX) / this.renderScale;
      this.mouseWorldY = (this.mouseScreenY - this.renderOffsetY) / this.renderScale;
    }

    // Seamless biome detection as survivor travels between distant randomized regions
    if (this.state === 'PLAYING') {
      const { cx, cy } = worldToChunkCoords(this.player.x, this.player.y);
      const currentBiome = getChunkBiome(
        this.worldSeed,
        cx,
        cy,
        REGION_BIOME_POOLS[this.currentRegion]
      );
      if (currentBiome !== this.lastBiome) {
        this.lastBiome = currentBiome;
        this.mapId = currentBiome;
        gameAudio.setMapAmbience(currentBiome);
        recordPlayedMap(currentBiome);
        this.showMapEvent(`Entering ${MAP_DEFS[currentBiome].name}`);
      }
    }
  }

  private updateProps(dt: number): void {
    for (const pr of this.props) {
      pr.hitFlash = Math.max(0, pr.hitFlash - dt);
    }
  }

  private updatePlayer(dt: number): void {
    const p = this.player;
    p.hitFlash = Math.max(0, p.hitFlash - dt);
    p.invuln = Math.max(0, p.invuln - dt);
    p.recoil = Math.max(0, p.recoil - dt * 24);
    p.muzzleFlash = Math.max(0, p.muzzleFlash - dt);
    p.dashCooldown = Math.max(0, p.dashCooldown - dt);
    p.molotovCooldown = Math.max(0, p.molotovCooldown - dt);
    p.overdriveTimer = Math.max(0, p.overdriveTimer - dt);
    p.fireTimer = Math.max(0, p.fireTimer - dt);
    p.squashX += (1 - p.squashX) * Math.min(1, dt * 14);
    p.squashY += (1 - p.squashY) * Math.min(1, dt * 14);

    if (this.dashBufferTimer > 0) this.dashBufferTimer -= dt;

    if (this.swapQueued) {
      this.swapQueued = false;
      this.swapWeaponSlot();
    }

    // Deploy Auto-Turret (C / Z or mobile button)
    if (this.turretQueued) {
      this.turretQueued = false;
      if (this.turretStock > 0 && this.turrets.length < 2) {
        this.turretStock -= 1;
        const dx = Math.cos(p.angle) * 26;
        const dy = Math.sin(p.angle) * 26;
        this.turrets.push({
          id: this.nextGadgetId++,
          x: p.x + dx,
          y: p.y + dy,
          angle: p.angle,
          hp: 90,
          maxHp: 90,
          life: 18,
          maxLife: 18,
          fireTimer: 0.25,
          muzzleFlash: 0,
        });
        gameAudio.playTurretDeploy();
        this.spawnRing(p.x + dx, p.y + dy, 32, '#45c4b0', 0.28, 2.5);
        this.spawnFloat(p.x + dx, p.y + dy - 18, 'TURRET DEPLOYED', '#7ce8da', 0.85);
      }
    }

    // Deploy Proximity Mine (V / B or mobile button)
    if (this.mineQueued) {
      this.mineQueued = false;
      if (this.mineStock > 0 && this.mines.length < 4) {
        this.mineStock -= 1;
        const dx = Math.cos(p.angle) * 18;
        const dy = Math.sin(p.angle) * 18;
        this.mines.push({
          id: this.nextGadgetId++,
          x: p.x + dx,
          y: p.y + dy,
          armTimer: 0.6,
          armed: false,
          beepTimer: 0.4,
          life: 45,
        });
        gameAudio.playMineDeploy();
        this.spawnRing(p.x + dx, p.y + dy, 26, '#ff6464', 0.25, 2);
      }
    }

    // Throw Molotov
    if (this.molotovQueued) {
      this.molotovQueued = false;
      if (p.molotovs > 0 && p.molotovCooldown <= 0) {
        p.molotovs -= 1;
        p.molotovCooldown = 0.65;
        gameAudio.playMolotovThrow();
        const tx = this.mouseWorldX;
        const ty = this.mouseWorldY;
        const dist = Math.hypot(tx - p.x, ty - p.y);
        const clampedDist = Math.min(260, dist);
        const a = Math.atan2(ty - p.y, tx - p.x);
        this.molotovsThrown.push({
          x: p.x,
          y: p.y,
          startX: p.x,
          startY: p.y,
          targetX: p.x + Math.cos(a) * clampedDist,
          targetY: p.y + Math.sin(a) * clampedDist,
          progress: 0,
          duration: Math.max(0.28, clampedDist / 440),
        });
      }
    }

    let ix = this.touchMoveX;
    let iy = this.touchMoveY;
    if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) iy -= 1;
    if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) iy += 1;
    if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) ix -= 1;
    if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) ix += 1;
    const len = Math.hypot(ix, iy);
    if (len > 1) {
      ix /= len;
      iy /= len;
    }

    if (this.dashBufferTimer > 0 && p.dashCooldown <= 0 && p.dashTimer <= 0) {
      this.dashBufferTimer = 0;
      p.dashTimer = 0.16;
      p.invuln = Math.max(p.invuln, 0.25);
      p.dashCooldown = this.getDashCooldownDuration();
      if (len > 0) {
        p.dashDirX = ix;
        p.dashDirY = iy;
      } else {
        p.dashDirX = Math.cos(p.angle);
        p.dashDirY = Math.sin(p.angle);
      }
      p.squashX = 1.28;
      p.squashY = 0.78;
      gameAudio.playDash();
      this.spawnBurst(p.x, p.y, 7, '#a5b0c7', 85, 0.28, 3);
      p.dashTrail = [{ x: p.x, y: p.y, life: 0.25 }];

      const dashPerk = this.perks.dash ?? 0;
      if (dashPerk > 0) {
        const radius = 76 + dashPerk * 20;
        this.spawnRing(p.x, p.y, radius, '#5cd6c3', 0.28, 3);
        for (let i = 0; i < this.enemies.length; i++) {
          const e = this.enemies[i];
          const dx = e.x - p.x;
          const dy = e.y - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist < radius && dist > 0) {
            const force = (300 + dashPerk * 80) * (isBossKind(e.kind) ? 0.2 : e.kind === 'brute' ? 0.55 : 1);
            e.vx += (dx / dist) * force;
            e.vy += (dy / dist) * force;
            this.damageQueue.enqueue(e, 14 * dashPerk, 0, 0, 'light');
          }
        }
      }
    }

    const moveSpeed = this.getMoveSpeed();
    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
      p.vx = p.dashDirX * 520;
      p.vy = p.dashDirY * 520;
      if (Math.random() < 0.85) {
        this.ghosts.push({ x: p.x, y: p.y, life: 0.16, color: '#45c4b0' });
      }
      // Record dash trail positions for fade-out ghost effect
      if (Math.random() < 0.5) {
        p.dashTrail.push({ x: p.x, y: p.y, life: 0.2 });
      }
      p.dashTrail = p.dashTrail.filter((t) => (t.life -= dt) > 0);
    } else {
      // Slippery rain & acid rain lower damping so the survivor slides smoothly on wet ground
      const wet = this.weatherKind === 'rain' || this.weatherKind === 'storm' || this.weatherKind === 'acid';
      const accel = wet ? (len > 0 ? 7.6 : 4.6) : len > 0 ? 17 : 13;
      p.vx += (ix * moveSpeed - p.vx) * Math.min(1, dt * accel);
      p.vy += (iy * moveSpeed - p.vy) * Math.min(1, dt * accel);
      // Wind gusts gently push the survivor across open areas
      if (this.windStrength > 0) {
        p.vx += this.windDirX * this.windStrength * 0.42 * dt;
        p.vy += this.windDirY * this.windStrength * 0.42 * dt;
      }
    }

    p.x += p.vx * dt;
    p.y += p.vy * dt;
    for (const obs of this.loadedSolidRects) this.resolveCircleRect(p, obs);
    for (const pr of this.props) {
      const dx = p.x - pr.x;
      const dy = p.y - pr.y;
      const minD = p.radius + pr.radius;
      const dSq = dx * dx + dy * dy;
      if (dSq < minD * minD && dSq > 0.001) {
        const d = Math.sqrt(dSq);
        p.x += (dx / d) * (minD - d);
        p.y += (dy / d) * (minD - d);
      }
    }

    const speedMag = Math.hypot(p.vx, p.vy);
    if (speedMag > 16) {
      p.walkPhase += dt * (3.2 + speedMag / 26);
      const stepFrame = Math.floor(p.walkPhase) % 4;
      if (stepFrame !== this.lastPlayerStepFrame && (stepFrame === 0 || stepFrame === 2) && p.dashTimer <= 0) {
        this.lastPlayerStepFrame = stepFrame;
        const dustColor =
          this.mapId === 'cemetery'
            ? '#607069'
            : this.mapId === 'subway'
              ? '#5a6375'
              : this.mapId === 'rooftop'
                ? '#78859c'
                : '#7c7668';
        this.particles.push({
          x: p.x + (stepFrame === 0 ? -3 : 3) + (Math.random() - 0.5) * 3,
          y: p.y + 10,
          vx: -p.vx * 0.15 + (Math.random() - 0.5) * 18,
          vy: -p.vy * 0.15 - 6 - Math.random() * 8,
          size: 2 + (Math.random() < 0.4 ? 1 : 0),
          color: dustColor,
          life: 0.24,
          maxLife: 0.24,
          drag: 4.5,
        });
      }
    } else {
      // Gentle idle settle
      p.walkPhase += dt * 1.4;
    }
    if (this.touchAimActive && Math.hypot(this.touchAimX, this.touchAimY) > 0.15) {
      let desired = Math.atan2(this.touchAimY, this.touchAimX);
      // Subtle mobile aim assist within a tight angular cone toward nearest visible zombie
      if (this.touchAimAssist && this.enemies.length > 0) {
        let bestDiff = 0.28;
        let bestAngle = desired;
        for (const e of this.enemies) {
          const d = Math.hypot(e.x - p.x, e.y - p.y);
          if (d > 420) continue;
          const ea = Math.atan2(e.y - p.y, e.x - p.x);
          let diff = ea - desired;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          if (Math.abs(diff) < Math.abs(bestDiff)) {
            bestDiff = Math.abs(diff);
            bestAngle = ea;
          }
        }
        if (bestAngle !== desired) {
          let snap = bestAngle - desired;
          while (snap > Math.PI) snap -= Math.PI * 2;
          while (snap < -Math.PI) snap += Math.PI * 2;
          desired += snap * 0.55;
        }
      }
      p.angle = desired;
      this.mouseWorldX = p.x + Math.cos(p.angle) * 140;
      this.mouseWorldY = p.y + Math.sin(p.angle) * 140;
    } else {
      p.angle = Math.atan2(this.mouseWorldY - p.y, this.mouseWorldX - p.x);
    }

    // Strict Finite Ammo Reload (active reload bonus completely removed) + Unarmed bare-handed push
    if (this.dryFireCooldown > 0) this.dryFireCooldown = Math.max(0, this.dryFireCooldown - dt);
    const slot = this.getActiveSlot();
    if (!slot) {
      this.reloadQueued = false;
      if (this.mouseDown || this.touchFiring) {
        this.performShove();
      }
      return;
    }

    const maxAmmo = this.getMaxAmmoForSlot(slot);

    if (this.reloadQueued) {
      this.reloadQueued = false;
      if (slot.reloadTimer <= 0 && slot.ammo < maxAmmo) {
        if (slot.reserveAmmo > 0) {
          slot.reloadTotal = this.getReloadDurationForSlot(slot);
          slot.reloadTimer = slot.reloadTotal;
          gameAudio.playReload(false);
        } else if (this.dryFireCooldown <= 0) {
          this.dryFireCooldown = 0.45;
          gameAudio.playEmptyClick();
          this.spawnFloat(p.x, p.y - 22, 'NO AMMO', '#e05a4f', 0.78);
        }
      }
    }

    if (slot.reloadTimer > 0) {
      slot.reloadTimer -= dt;
      if (slot.reloadTimer <= 0) {
        slot.reloadTimer = 0;
        const needed = Math.max(0, maxAmmo - slot.ammo);
        const loaded = Math.min(needed, slot.reserveAmmo);
        slot.ammo += loaded;
        slot.reserveAmmo -= loaded;
        gameAudio.playReload(true);
      }
    }

    if ((this.mouseDown || this.touchFiring) && slot.reloadTimer <= 0 && p.fireTimer <= 0) {
      if (slot.ammo <= 0) {
        if (slot.reserveAmmo > 0) {
          slot.reloadTotal = this.getReloadDurationForSlot(slot);
          slot.reloadTimer = slot.reloadTotal;
          gameAudio.playEmptyClick();
          gameAudio.playReload(false);
        } else if (this.dryFireCooldown <= 0) {
          this.dryFireCooldown = 0.42;
          gameAudio.playEmptyClick();
          this.spawnFloat(p.x, p.y - 22, 'EMPTY!', '#e05a4f', 0.78);
        }
      } else {
        this.fireWeapon(slot);
      }
    }
  }

  private fireWeapon(slot: WeaponSlotState): void {
    const p = this.player;
    const def = WEAPONS[slot.id];
    const fireRate = def.fireRate * this.getFireRateMultiplier();
    p.fireTimer = 1 / fireRate;
    slot.ammo -= 1;
    p.recoil = def.isFlame ? 1.2 : def.id === 'shotgun' || def.id === 'scatter' ? 5.2 : 2.6;
    p.muzzleFlash = def.isFlame ? 0.05 : 0.075;
    p.squashX = 0.91;
    p.squashY = 1.09;

    const weaponSprite = slot.evolved ? this.bank.evolvedWeapons[slot.id] : this.bank.weapons[slot.id];
    const muzzleDist = weaponSprite.muzzleX + 4;
    const mx = p.x + Math.cos(p.angle) * muzzleDist;
    const my = p.y + Math.sin(p.angle) * muzzleDist;

    const evo = slot.evolved ? WEAPON_EVOLUTIONS[slot.id] : null;
    const rDef = WEAPON_RARITIES[slot.rarity ?? 'common'];
    const dmg = def.damage * this.getDamageMultiplier();
    const extraPierce = (this.perks.pierce ?? 0) + rDef.extraPierce + (evo ? evo.extraPierce : 0);
    const ricochets = (this.perks.ricochet ?? 0) + rDef.extraBounce + (evo ? evo.extraBounces : 0);
    let totalPellets = def.pellets + (evo ? evo.extraPellets : 0);
    let volleySpread = def.spread * (evo && def.pellets === 1 ? 1.5 : 1);

    // Shredder Tempest (Evolved SMG): every 4th shot erupts in a 5-bolt electric fan volley!
    let isTempestFan = false;
    if (evo && slot.id === 'smg') {
      this.tempestShotCount += 1;
      if (this.tempestShotCount % 4 === 0) {
        isTempestFan = true;
        totalPellets = 5;
        volleySpread = 0.48;
        this.spawnBurst(mx, my, 5, '#7ce8da', 140, 0.16, 2.5);
      }
    }

    for (let i = 0; i < totalPellets; i++) {
      const spreadOffset = isTempestFan
        ? ((i / (totalPellets - 1)) - 0.5) * volleySpread
        : (Math.random() - 0.5) * volleySpread;
      const angle = p.angle + spreadOffset;
      const spd = def.speed * (def.isFlame ? 0.85 + Math.random() * 0.3 : 0.96 + Math.random() * 0.08);
      this.projectiles.push({
        x: mx,
        y: my,
        prevX: p.x + Math.cos(p.angle) * 6,
        prevY: p.y + Math.sin(p.angle) * 6,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        radius: def.bulletSize + (evo ? 0.8 : 0),
        damage: dmg,
        life: def.range / spd,
        maxLife: def.range / spd,
        color: isTempestFan
          ? '#7ce8da'
          : evo
            ? evo.bulletColor
            : (slot.rarity === 'epic' ? '#d896ff' : def.isFlame
              ? Math.random() < 0.5
                ? '#ff7043'
                : '#ffd166'
              : def.bulletColor),
        knockback: def.knockback * rDef.knockbackMult * (evo ? 1.25 : 1),
        pierceLeft: def.pierce + extraPierce,
        bouncesLeft: def.isFlame ? 0 : ricochets,
        hitIds: new Set<number>(),
        isBeam: def.isBeam,
        isFlame: def.isFlame,
        weaponId: slot.id,
        explosiveRadius: evo?.explosiveRadius,
        siphonBonus: evo?.siphonBonus,
        heavyBlast: def.id === 'shotgun' || def.id === 'scatter' || def.id === 'rail' || Boolean(evo),
        evolved: Boolean(evo),
      });
    }

    const heavyShot = def.id === 'shotgun' || def.id === 'scatter';
    const shakeAmt = def.shake * (p.overdriveTimer > 0 ? 0.85 : 1) * (heavyShot ? 1.25 : 1);
    this.addShake(shakeAmt, -Math.cos(p.angle) * (heavyShot ? 5.2 : 1.6), -Math.sin(p.angle) * (heavyShot ? 5.2 : 1.6));
    gameAudio.playShot(def.id);
    this.spawnBurst(
      mx,
      my,
      def.isFlame ? 2 : 3,
      def.isFlame ? '#ff944d' : '#ffe8a3',
      def.isFlame ? 95 : 140,
      def.isFlame ? 0.16 : 0.1,
      def.isFlame ? 3 : 2
    );

    if (!def.isFlame && !def.isBeam) {
      const ejectAngle = p.angle + Math.PI / 2 + (Math.random() - 0.5) * 0.45;
      const ejectSpd = 54 + Math.random() * 48;
      this.shells.push({
        x: p.x + Math.cos(p.angle) * 4,
        y: p.y + Math.sin(p.angle) * 4,
        z: 7,
        vx: Math.cos(ejectAngle) * ejectSpd,
        vy: Math.sin(ejectAngle) * ejectSpd,
        vz: 88 + Math.random() * 40,
        color: def.id === 'shotgun' || def.id === 'scatter' ? '#d4483d' : '#f0c858',
        life: 5.5,
      });
      if (this.shells.length > 90) this.shells.shift();
    }

    if (slot.ammo <= 0 && slot.reserveAmmo > 0) {
      slot.reloadTotal = this.getReloadDurationForSlot(slot);
      slot.reloadTimer = slot.reloadTotal;
      gameAudio.playReload(false);
    }
  }

  private updateWaveSpawner(dt: number): void {
    if (this.waveQueue.length === 0) return;
    if (this.enemies.length >= 36) return;
    const next = this.waveQueue[0];
    const intensity = sampleWaveIntensity(this.waveThreat, this.bloodMoonTimer > 0);
    next.delay -= dt * intensity.spawnRateMultiplier;
    if (next.delay <= 0.45 && this.gateWarnTimers[next.gateIndex] < 0.2) {
      this.gateWarnTimers[next.gateIndex] = 0.25;
    }
    if (next.delay <= 0) {
      this.waveQueue.shift();
      this.spawnEnemy(next.kind, next.gateIndex);
    }
  }

  private updateEnemies(dt: number): void {
    const p = this.player;
    // Rebuild broad-phase enemy spatial hash grid once per fixed tick
    this.enemyGrid.clear();
    for (let k = 0; k < this.enemies.length; k++) {
      this.enemyGrid.insert(this.enemies[k]);
    }
    // Recompute coarse Dijkstra flow field around player every ~10 ticks (or cell change)
    this.flowField.update(p.x, p.y, this.loadedSolidRects, 10, 12);
    const count = this.enemies.length;

    for (let i = count - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (!e) continue;
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      e.spawnAnim = Math.max(0, e.spawnAnim - dt);
      e.rallyTimer = Math.max(0, e.rallyTimer - dt);
      if (e.wallSplatCooldown && e.wallSplatCooldown > 0) e.wallSplatCooldown -= dt;
      if (e.stunTimer > 0) e.stunTimer = Math.max(0, e.stunTimer - dt);
      if (e.chillTimer > 0) e.chillTimer = Math.max(0, e.chillTimer - dt);
      if (e.shieldBrokenTimer > 0) e.shieldBrokenTimer = Math.max(0, e.shieldBrokenTimer - dt);
      if (e.kind === 'stalker') {
        e.stalkerPhaseTimer += dt;
        const distP = Math.hypot(p.x - e.x, p.y - e.y);
        const reveal = e.windupTimer > 0 || e.rushTimer > 0 || e.hitFlash > 0 || distP < 110;
        const targetA = reveal ? 1 : 0.24 + Math.sin(e.stalkerPhaseTimer * 3.5) * 0.08;
        e.stalkerAlpha += (targetA - e.stalkerAlpha) * Math.min(1, dt * 8);
      }
      if (e.kind === 'boss_warden') {
        const hpRatio = e.hp / Math.max(1, e.maxHp);
        const nextPhase: 1 | 2 | 3 = hpRatio < 0.32 ? 3 : hpRatio < 0.65 ? 2 : 1;
        if (nextPhase !== e.wardenPhase) {
          e.wardenPhase = nextPhase;
          gameAudio.playBossWarn();
          this.spawnRing(e.x, e.y, 130, '#e0b25c', 0.45, 4);
          this.addWorldShake(e.x, e.y, 10, 480);
          this.spawnFloat(e.x, e.y - e.radius - 18, `PHASE ${nextPhase}!`, '#ffd166', 1.1);
          if (nextPhase === 2) {
            this.spawnEnemy('riot', 0, e.x - 42, e.y);
            this.spawnEnemy('riot', 1, e.x + 42, e.y);
          } else if (nextPhase === 3) {
            e.enraged = true;
            this.spawnEnemy('stalker', 0, e.x - 48, e.y - 24);
            this.spawnEnemy('stalker', 1, e.x + 48, e.y + 24);
          }
        }
      } else if (isBossKind(e.kind) && !e.enraged && e.hp / Math.max(1, e.maxHp) <= 0.55) {
        // Universal Phase 2 enrage surge across all bosses for dramatic mid-fight escalation
        e.enraged = true;
        gameAudio.playBossWarn();
        this.spawnRing(e.x, e.y, 128, '#ff5d73', 0.48, 4.5);
        this.addWorldShake(e.x, e.y, 10, 440);
        this.spawnBurst(e.x, e.y, 18, '#ff5d73', 180, 0.42, 3.5);
        this.spawnFloat(e.x, e.y - e.radius - 26, 'PHASE 2 · ENRAGED!', '#ff6b7a', 1.15);
      }
      e.squash += (1 - e.squash) * Math.min(1, dt * 10);
      // Dramatically faster attack aggression during Blood Moon!
      const cdRate = this.bloodMoonTimer > 0 ? 1.65 : 1;
      e.attackCooldown = Math.max(0, e.attackCooldown - dt * cdRate);
      if (e.recentDamageTimer > 0) {
        e.recentDamageTimer -= dt;
        if (e.recentDamageTimer <= 0) e.recentDamage = 0;
      }
      e.beingAbsorbed = false;
      e.absorbScale = 1;

      if (e.burnTimer > 0) {
        e.burnTimer -= dt;
        e.burnTick -= dt;
        if (e.burnTick <= 0) {
          e.burnTick = 0.25;
          this.spawnBurst(e.x, e.y - 4, 1, '#ff8a4c', 35, 0.22, 2);
          this.inFireTick = true;
          this.damageEnemy(e, 8 * (1 + (this.perks.damage ?? 0) * 0.2), 0, 0, 0, false);
          this.inFireTick = false;
          if (e.hp <= 0) continue;
        }
      }

      // Redirect non-boss zombies toward active Decoy Flares or blaring Alarm Cars!
      let targetX = p.x;
      let targetY = p.y;
      if (!isBossKind(e.kind)) {
        let lureBest = Infinity;
        for (const fl of this.decoyFlares) {
          const fd = Math.hypot(fl.x - e.x, fl.y - e.y);
          if (fd < lureBest) {
            lureBest = fd;
            targetX = fl.x;
            targetY = fl.y;
          }
        }
        if (!Number.isFinite(lureBest)) {
          let carBest = Infinity;
          for (const car of this.alarmCars) {
            if (car.exploded || car.alarmTimer <= 0) continue;
            const cx = car.x + car.w / 2;
            const cy = car.y + car.h / 2;
            const cd = Math.hypot(cx - e.x, cy - e.y);
            if (cd < carBest) {
              carBest = cd;
              targetX = cx;
              targetY = cy;
            }
            if (!Number.isFinite(carBest) && this.searchNoise) {
              const noiseDistance = Math.hypot(this.searchNoise.x - e.x, this.searchNoise.y - e.y);
              if (noiseDistance < 390) {
                targetX = this.searchNoise.x;
                targetY = this.searchNoise.y;
              }
            }
          }
        }
      }
      const dx = targetX - e.x;
      const dy = targetY - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      const dirX = dx / dist;
      const dirY = dy / dist;

      // Active windups
      if (e.windupTimer > 0) {
        e.windupTimer -= dt;
        e.vx *= Math.pow(0.02, dt);
        e.vy *= Math.pow(0.02, dt);
        e.angle = Math.atan2(dy, dx);

        if (e.windupTimer <= 0) {
          if (e.windupType === 'rush' || e.windupType === 'lunge') {
            e.rushTimer = e.kind === 'boss_reaper' ? 0.42 : isBossKind(e.kind) ? 0.5 : 0.34;
            e.rushDirX = dirX;
            e.rushDirY = dirY;
            e.attackCooldown = e.kind === 'boss_reaper' ? 1.9 : isBossKind(e.kind) ? 2.4 : 2.1;
            e.squash = 1.3;
          } else if (e.windupType === 'slam') {
            this.triggerEnemySlam(e);
            e.attackCooldown = isBossKind(e.kind) ? 2.9 : 2.8;
          } else if (e.windupType === 'spit') {
            if (e.kind === 'boss_juggernaut') {
              // Triple acid lob volley!
              this.fireAcidGlob(e, p.x, p.y);
              this.fireAcidGlob(e, p.x - 56, p.y + 30);
              this.fireAcidGlob(e, p.x + 56, p.y - 30);
              e.attackCooldown = 3.2;
            } else {
              this.fireAcidGlob(e, p.x, p.y);
              e.attackCooldown = 2.8 + Math.random() * 0.9;
            }
          } else if (e.windupType === 'screech') {
            gameAudio.playScreamerScreech();
            this.spawnRing(e.x, e.y, 175, '#c28aff', 0.45, 3);
            for (const ally of this.enemies) {
              if (Math.hypot(ally.x - e.x, ally.y - e.y) < 180) {
                ally.rallyTimer = 3.2;
              }
            }
            e.attackCooldown = 4.6;
          } else if (e.windupType === 'detonate') {
            this.detonateBoomer(e);
            continue;
          } else if (e.windupType === 'summon') {
            gameAudio.playScreamerScreech();
            this.spawnRing(e.x, e.y, 70, '#a366ff', 0.4, 3);
            this.spawnEnemy('runner', 0, e.x - 32, e.y);
            this.spawnEnemy('runner', 0, e.x + 32, e.y);
            e.attackCooldown = 5.4;
          }
          e.windupType = 'none';
        }
      } else if (e.rushTimer > 0) {
        e.rushTimer -= dt;
        const rushSpd = e.kind === 'boss_reaper' ? 320 : isBossKind(e.kind) ? 265 : 275;
        e.vx = e.rushDirX * rushSpd;
        e.vy = e.rushDirY * rushSpd;
        if (e.kind === 'boss_reaper' && Math.random() < 0.75) {
          this.ghosts.push({ x: e.x, y: e.y, life: 0.22, color: '#a366ff' });
        } else if (Math.random() < 0.45) {
          this.spawnBurst(e.x, e.y, 1, '#a89f8d', 30, 0.2, 2);
        }
      } else {
        const insideArena = true;

        // AMALGAM BOSS: Physically haul nearby zombies inward with pulsing flesh tendrils & absorb them!
        if (e.kind === 'boss_amalgam') {
          e.mergeTargets = [];
          e.mergeCooldown -= dt;
          const pullRange = 270;
          for (let j = this.enemies.length - 1; j >= 0; j--) {
            const ally = this.enemies[j];
            if (ally === e || isBossKind(ally.kind)) continue;
            const adx = e.x - ally.x;
            const ady = e.y - ally.y;
            const ad = Math.hypot(adx, ady);
            if (ad < pullRange) {
              e.mergeTargets.push({ x: ally.x, y: ally.y });
              ally.beingAbsorbed = true;
              const pullPct = 1 - ad / pullRange;
              ally.absorbScale = Math.max(0.45, 1 - pullPct * 0.55);
              // Strong accelerating flesh-tendril suction drag
              const suction = 165 + pullPct * 240;
              ally.vx += (adx / (ad || 1)) * suction * dt;
              ally.vy += (ady / (ad || 1)) * suction * dt;
              if (Math.random() < 0.25) {
                this.spawnBurst(ally.x, ally.y, 1, '#ff4d6d', 45, 0.22, 2);
              }
              if (ad < e.radius + ally.radius + 10 && e.mergeCount < 14) {
                const lastIdx = this.enemies.length - 1;
                swapAndPop(this.enemies, j);
                if (j < i) i -= 1;
                else if (lastIdx === i) i = j;
                e.mergeCount += 1;
                e.mergeScale = Math.min(2.15, 1 + e.mergeCount * 0.1);
                e.radius = Math.min(46, 24 + e.mergeCount * 1.9);
                e.maxHp += ally.maxHp;
                e.hp = Math.min(e.maxHp, e.hp + ally.maxHp * 1.3);
                e.damage += 4;
                e.scoreValue += Math.round(ally.scoreValue * 1.25);
                e.shardValue += 1;
                e.slamRadius = Math.min(156, 96 + e.mergeCount * 5.5);
                e.squash = 1.46;
                gameAudio.playBossMerge();
                this.addWorldShake(e.x, e.y, 9.5, 420);
                this.spawnRing(e.x, e.y, e.radius + 28, '#ff4d6d', 0.36, 3);
                this.spawnBurst(e.x, e.y, 16, '#ff5d73', 175, 0.42, 3.8);
                this.paintDecal(e.x, e.y, 16, 12, '#691826', 0.52);
                this.spawnFloat(e.x, e.y - e.radius - 10, `ABSORBED x${e.mergeCount}!`, '#ff5d73', 1.0);
              }
            }
          }
        }

        // Limb-loss blood drip / drag smear trail (heavy crimson drag when crawling!)
        if (e.crawling && Math.random() < 0.35) {
          this.paintDecal(e.x, e.y + 4, 8, 5, '#5c141b', 0.44);
        } else if (e.limbsLost > 0 && Math.random() < (e.limbsLost >= 2 ? 0.2 : 0.09)) {
          this.paintDecal(e.x, e.y + 5, e.limbsLost >= 2 ? 6 : 4, e.limbsLost >= 2 ? 4 : 3, '#6e1920', 0.38);
        }

        if (e.attackCooldown <= 0 && insideArena) {
          if (e.kind === 'runner' && dist < 185 && dist > 60) {
            e.windupType = 'rush';
            e.windupTimer = 0.3;
            e.squash = 0.78;
          } else if (e.kind === 'brute' && dist < 85) {
            e.windupType = 'slam';
            e.windupTimer = 0.65;
            e.squash = 0.8;
          } else if (e.kind === 'spitter' && dist < 260 && dist > 85) {
            e.windupType = 'spit';
            e.windupTimer = 0.55;
            e.squash = 1.2;
          } else if (e.kind === 'screamer' && dist < 290) {
            e.windupType = 'screech';
            e.windupTimer = 0.55;
            e.squash = 1.22;
          } else if (e.kind === 'boomer' && dist < 56) {
            e.windupType = 'detonate';
            e.windupTimer = 0.45;
            e.squash = 1.32;
          } else if (e.kind === 'boss_alpha') {
            if (dist < 108) {
              e.windupType = 'slam';
              e.windupTimer = 0.66;
              e.squash = 0.76;
            } else if (dist > 140) {
              e.windupType = 'rush';
              e.windupTimer = 0.46;
              e.squash = 0.8;
            }
          } else if (e.kind === 'boss_juggernaut') {
            if (dist < 108) {
              e.windupType = 'slam';
              e.windupTimer = 0.7;
              e.squash = 0.75;
            } else if (dist > 120) {
              e.windupType = 'spit';
              e.windupTimer = 0.65;
              e.squash = 1.2;
            }
          } else if (e.kind === 'boss_reaper') {
            if (Math.random() < 0.35 && this.enemies.length < 18) {
              e.windupType = 'summon';
              e.windupTimer = 0.65;
              e.squash = 1.2;
            } else {
              e.windupType = 'rush';
              e.windupTimer = 0.42;
              e.squash = 0.75;
            }
          } else if (e.kind === 'boss_amalgam') {
            if (dist < e.slamRadius + 16) {
              e.windupType = 'slam';
              e.windupTimer = 0.74;
              e.squash = 0.76;
            } else if (Math.random() < 0.28 && this.enemies.length < 22) {
              e.windupType = 'summon';
              e.windupTimer = 0.65;
              e.squash = 1.25;
            }
          } else if (e.kind === 'stalker' && dist < 210 && dist > 55) {
            e.windupType = 'lunge';
            e.windupTimer = 0.34;
            e.squash = 0.76;
          } else if (e.kind === 'boss_warden') {
            if (dist < 118) {
              e.windupType = 'slam';
              e.windupTimer = e.wardenPhase === 3 ? 0.46 : 0.64;
              e.squash = 0.76;
            } else if (e.wardenPhase >= 2 && Math.random() < 0.55) {
              e.windupType = 'rush';
              e.windupTimer = e.wardenPhase === 3 ? 0.32 : 0.44;
              e.squash = 0.8;
            } else {
              e.windupType = 'spit';
              e.windupTimer = e.wardenPhase === 3 ? 0.4 : 0.58;
              e.squash = 1.2;
            }
          } else if (!isBossKind(e.kind) && (e.mutationTier ?? 0) >= 2 && (this.wave >= 2 || (e.mutationTier ?? 0) >= 3) && dist > 88 && dist < 275 && Math.random() < 0.42) {
            // Mutated Tier 2+ (Violet Spore / Crimson Volatile) gains Spore Lob ranged attack with clear telegraph!
            e.windupType = 'spit';
            e.windupTimer = 0.58;
            e.squash = 1.24;
          } else if (!isBossKind(e.kind) && (e.mutationTier ?? 0) >= 1 && dist > 56 && dist < 175 && Math.random() < 0.35) {
            // Mutated Tier 1+ (Amber Veined) gains Volatile Lunge with readable windup!
            e.windupType = 'lunge';
            e.windupTimer = 0.48;
            e.squash = 0.74;
          }
        }

        // Scarier randomized zombie AI personalities + massive Blood Moon speed boost!
        const bloodMoonMult = this.bloodMoonTimer > 0 ? 1.42 : 1;
        const enrageMult = e.enraged ? 1.35 : 1;
        const rallyMult = e.rallyTimer > 0 ? 1.42 : 1;
        const limpingMult = e.crawling ? 0.48 : e.limbsLost >= 2 ? 0.65 : e.limbsLost === 1 ? 0.92 : 1;
        const chillMult = e.chillTimer > 0 ? 0.72 : 1;
        const stunMult = e.stunTimer > 0 ? 0.12 : 1;
        let oilSlow = 1;
        for (const ol of this.oilSlicks) {
          if (Math.hypot((e.x - ol.x) / ol.rx, (e.y - ol.y) / ol.ry) <= 1.08) {
            oilSlow = 0.66;
            break;
          }
        }
        let aiSpeedMult = bloodMoonMult * enrageMult * rallyMult * limpingMult * chillMult * stunMult * oilSlow;
        let steerX = dirX;
        let steerY = dirY;
        // Route around buildings/obstacles via O(1) coarse Dijkstra flow field when mid-range
        if (dist > 56 && !isBossKind(e.kind)) {
          const flow = this.flowField.sample(e.x, e.y);
          if (flow) {
            steerX = flow.dx * 0.8 + dirX * 0.2;
            steerY = flow.dy * 0.8 + dirY * 0.2;
            const sLen = Math.hypot(steerX, steerY) || 1;
            steerX /= sLen;
            steerY /= sLen;
          }
        }

        if (!isBossKind(e.kind)) {
          if (e.trait === 'flanker' && dist > 64 && dist < 340) {
            const weave = Math.sin(this.worldTime * 2.1 + e.weavePhase) * 0.45 + 0.38 * e.weaveSign;
            steerX = dirX - dirY * weave;
            steerY = dirY + dirX * weave;
          } else if (e.trait === 'berserk') {
            const jitter = Math.sin(this.worldTime * 6.5 + e.weavePhase) * 0.32;
            steerX = dirX - dirY * jitter;
            steerY = dirY + dirX * jitter;
            if (e.hp < e.maxHp * 0.55) aiSpeedMult *= 1.22;
          } else if (e.trait === 'lurker' && dist > 190) {
            aiSpeedMult *= 0.82;
          }
        }

        let desiredVx = steerX * e.speed * aiSpeedMult;
        let desiredVy = steerY * e.speed * aiSpeedMult;
        if ((e.kind === 'spitter' || e.kind === 'screamer') && dist < 135) {
          desiredVx = -dirX * e.speed * 0.75 * bloodMoonMult;
          desiredVy = -dirY * e.speed * 0.75 * bloodMoonMult;
        }

        // Broad-phase SpatialHashGrid separation steering (near O(n) instead of O(n^2))
        let sepX = 0;
        let sepY = 0;
        this.enemyGrid.queryRadius(e.x, e.y, e.radius + 40, (other) => {
          if (other === e) return;
          const sdx = e.x - other.x;
          const sdy = e.y - other.y;
          const minDist = e.radius + other.radius + 4;
          const dSq = sdx * sdx + sdy * sdy;
          if (dSq > 0.01 && dSq < minDist * minDist) {
            const d = Math.sqrt(dSq);
            const push = (minDist - d) / minDist;
            sepX += (sdx / d) * push * 115;
            sepY += (sdy / d) * push * 115;
          }
        });

        e.vx += (desiredVx + sepX - e.vx) * Math.min(1, dt * 6.5);
        e.vy += (desiredVy + sepY - e.vy) * Math.min(1, dt * 6.5);
        e.angle = Math.atan2(dy, dx);
      }

      // Mild weather push on enemies during wind gusts / storms
      if (this.windStrength > 0) {
        e.vx += this.windDirX * this.windStrength * 0.28 * dt;
        e.vy += this.windDirY * this.windStrength * 0.28 * dt;
      }

      e.x += e.vx * dt;
      e.y += e.vy * dt;

      // Recycle enemies that fall way too far behind as player sprints across infinite chunks
      if (Math.hypot(e.x - p.x, e.y - p.y) > 1650 && !isBossKind(e.kind)) {
        const np = this.pickDynamicSpawnPos(this.pickNearbyGateIndex());
        e.x = np.x;
        e.y = np.y;
      }

      const preWallVx = e.vx;
      const preWallVy = e.vy;
      const preWallSpd = Math.hypot(preWallVx, preWallVy);
      for (const obs of this.loadedSolidRects) {
        const prevX = e.x;
        const prevY = e.y;
        this.resolveCircleRect(e, obs);
        // High-speed knockback WALL-SPLAT!
        if (
          preWallSpd > 250 &&
          (!e.wallSplatCooldown || e.wallSplatCooldown <= 0) &&
          (Math.abs(e.x - prevX) > 0.5 || Math.abs(e.y - prevY) > 0.5)
        ) {
          e.wallSplatCooldown = 0.6;
          e.hp -= 24;
          e.stunTimer = Math.max(e.stunTimer, 0.45);
          e.hitFlash = 0.1;
          gameAudio.playWallSplat();
          this.paintDecal(e.x, e.y, 16, 12, '#7d1c24', 0.62);
          this.spawnBurst(e.x, e.y, 8, '#c22f3b', 130, 0.3, 2.5);
          this.spawnFloat(e.x, e.y - e.radius - 12, 'SPLAT! -24', '#ff7b61', 0.85);
          this.addWorldShake(e.x, e.y, 3.2, 220);
        }
      }
      for (const car of this.alarmCars) {
        if (car.exploded) continue;
        this.resolveCircleRect(e, { id: car.id, kind: 'crate', x: car.x, y: car.y, w: car.w, h: car.h, blocksBullets: true });
      }
      for (const bar of this.barricades) {
        if (bar.hp <= 0) continue;
        if (
          e.x + e.radius > bar.x &&
          e.x - e.radius < bar.x + bar.w &&
          e.y + e.radius > bar.y &&
          e.y - e.radius < bar.y + bar.h
        ) {
          e.vx *= 0.45;
          e.vy *= 0.45;
          this.resolveCircleRect(e, { id: bar.id, kind: 'crate', x: bar.x, y: bar.y, w: bar.w, h: bar.h, blocksBullets: true });
          bar.hp -= dt * (isBossKind(e.kind) ? 75 : e.kind === 'brute' ? 32 : 14);
          bar.hitFlash = 0.08;
          if (bar.hp <= 0) {
            gameAudio.playCrateBreak();
            this.spawnGibs(bar.x + bar.w / 2, bar.y + bar.h / 2, 7, '#9c6c43', '#4d321b', 130);
          }
        }
      }
      e.walkPhase += dt * (2.6 + Math.hypot(e.vx, e.vy) / 22) * e.gaitRate;

      const pd = Math.hypot(p.x - e.x, p.y - e.y);
      if (pd < p.radius + e.radius - 1) {
        const bmDmg = this.bloodMoonTimer > 0 ? 1.4 : 1;
        this.damagePlayer(Math.round(e.damage * bmDmg), p.x - e.x, p.y - e.y);
      }
    }
  }

  private detonateBoomer(e: Enemy): void {
    const idx = this.enemies.indexOf(e);
    if (idx !== -1) swapAndPop(this.enemies, idx);
    this.kills += 1;
    this.addScore(e.scoreValue);
    this.runShards += this.computeShardGain(e.shardValue);
    this.spawnGibs(e.x, e.y, 10, '#ff8a3d', '#8c3b1b', 190);
    this.triggerExplosion(e.x, e.y, 82, 95, '#ff8a3d', true);
  }

  private triggerEnemySlam(e: Enemy): void {
    this.spawnRing(e.x, e.y, e.slamRadius, e.kind === 'boss_juggernaut' ? '#8ce04f' : '#e04f3e', 0.36, 4);
    this.spawnBurst(e.x, e.y, isBossKind(e.kind) ? 18 : 11, '#b8845c', 145, 0.4, 3);
    this.paintScorchDecal(e.x, e.y, e.slamRadius * 0.35);
    this.addWorldShake(e.x, e.y, isBossKind(e.kind) ? 11.5 : 7.0, 420);
    gameAudio.playExplosion();

    const pd = Math.hypot(this.player.x - e.x, this.player.y - e.y);
    if (pd <= e.slamRadius + this.player.radius * 0.6) {
      this.damagePlayer(e.damage + 6, this.player.x - e.x, this.player.y - e.y);
    }
  }

  private fireAcidGlob(e: Enemy, tx: number, ty: number): void {
    gameAudio.playSpit();
    const leadX = tx + this.player.vx * 0.24;
    const leadY = ty + this.player.vy * 0.24;
    this.acidGlobs.push({
      x: e.x,
      y: e.y,
      startX: e.x,
      startY: e.y,
      targetX: leadX,
      targetY: leadY,
      progress: 0,
      duration: 0.62,
    });
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const b = this.projectiles[i];
      b.prevX = b.x;
      b.prevY = b.y;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.isFlame) {
        b.vx *= Math.pow(0.28, dt);
        b.vy *= Math.pow(0.28, dt);
      }
      if (b.life <= 0) {
        this.projectiles.splice(i, 1);
        continue;
      }

      // Wall bounce / stop (Golden Lawbringer snaps homing toward nearest enemy on bounce!)
      const snapHomingOnBounce = () => {
        if (!b.evolved || b.weaponId !== 'pistol') return;
        let best: Enemy | null = null;
        let bestD = 380;
        for (const e of this.enemies) {
          if (b.hitIds.has(e.id)) continue;
          const d = Math.hypot(e.x - b.x, e.y - b.y);
          if (d < bestD) {
            bestD = d;
            best = e;
          }
        }
        if (best) {
          const spd = Math.hypot(b.vx, b.vy);
          const ang = Math.atan2(best.y - b.y, best.x - b.x);
          b.vx = Math.cos(ang) * spd;
          b.vy = Math.sin(ang) * spd;
          this.spawnRing(b.x, b.y, 18, '#ffd166', 0.2, 2);
        }
      };

      // Static chunk obstacles & border walls
      let hitObstacle = false;
      for (const obs of this.loadedSolidRects) {
        if (!obs.blocksBullets) continue;
        if (b.x + b.radius > obs.x && b.x - b.radius < obs.x + obs.w && b.y + b.radius > obs.y && b.y - b.radius < obs.y + obs.h) {
          if (b.bouncesLeft > 0) {
            const left = Math.abs(b.x - obs.x);
            const right = Math.abs(obs.x + obs.w - b.x);
            const top = Math.abs(b.y - obs.y);
            const bottom = Math.abs(obs.y + obs.h - b.y);
            if (Math.min(left, right) < Math.min(top, bottom)) b.vx *= -1;
            else b.vy *= -1;
            b.x = b.prevX;
            b.y = b.prevY;
            b.bouncesLeft -= 1;
            b.hitIds.clear();
            snapHomingOnBounce();
          } else {
            hitObstacle = true;
            if (!b.isFlame) this.spawnBurst(b.x, b.y, 3, '#98a3b8', 75, 0.16, 2);
          }
          break;
        }
      }
      if (hitObstacle) {
        this.projectiles.splice(i, 1);
        continue;
      }

      // Destructible street lamps (shoot to shatter & darken the area!)
      if (!b.isFlame) {
        let hitLamp = false;
        for (const lamp of this.loadedLamps) {
          if (this.brokenLampIds.has(lamp.id)) continue;
          if (this.segmentCircleHit(b.prevX, b.prevY, b.x, b.y, lamp.x, lamp.y - 5, 9 + b.radius)) {
            this.breakLamp(lamp);
            hitLamp = true;
            break;
          }
        }
        if (hitLamp && b.pierceLeft <= 0) {
          this.projectiles.splice(i, 1);
          continue;
        }
      }

      // Interactive Barrels & Crates
      let hitProp = false;
      for (const pr of [...this.props]) {
        if (this.segmentCircleHit(b.prevX, b.prevY, b.x, b.y, pr.x, pr.y, pr.radius + b.radius)) {
          this.damageProp(pr, b.damage);
          hitProp = true;
          break;
        }
      }
      if (hitProp && b.pierceLeft <= 0) {
        this.projectiles.splice(i, 1);
        continue;
      }

      // Secret Loot Stashes (can be shot open!)
      let hitStash = false;
      for (const st of this.stashes) {
        if (st.opened) continue;
        if (this.segmentCircleHit(b.prevX, b.prevY, b.x, b.y, st.x, st.y, st.radius + b.radius)) {
          st.hp -= b.damage;
          st.hitFlash = 0.1;
          this.spawnBurst(b.x, b.y, 4, '#ffd166', 95, 0.2, 2);
          if (st.hp <= 0) this.openSecretStash(st);
          hitStash = true;
          break;
        }
      }
      if (hitStash && b.pierceLeft <= 0) {
        this.projectiles.splice(i, 1);
        continue;
      }

      // Alarm Cars (shooting triggers horn, lures zombies, then explodes!)
      let hitCar = false;
      for (const car of this.alarmCars) {
        if (car.exploded) continue;
        if (
          b.x + b.radius > car.x &&
          b.x - b.radius < car.x + car.w &&
          b.y + b.radius > car.y &&
          b.y - b.radius < car.y + car.h
        ) {
          this.damageAlarmCar(car, b.damage);
          this.spawnBurst(b.x, b.y, 4, '#ffd166', 120, 0.18, 2);
          hitCar = true;
          break;
        }
      }
      if (hitCar) {
        this.projectiles.splice(i, 1);
        continue;
      }

      // Vending Machines (shoot to crack glass & pop bonus supplies!)
      let hitVend = false;
      for (const vm of this.vendingMachines) {
        if (vm.opened) continue;
        if (
          this.segmentCircleHit(
            b.prevX,
            b.prevY,
            b.x,
            b.y,
            vm.x + vm.w / 2,
            vm.y + vm.h / 2,
            15 + b.radius
          )
        ) {
          this.crackVendingMachine(vm);
          hitVend = true;
          break;
        }
      }
      if (hitVend && b.pierceLeft <= 0) {
        this.projectiles.splice(i, 1);
        continue;
      }

      // Oil Slicks — bullets/flames/Tesla sparks ignite oil slicks into chain-reaction infernos!
      for (const ol of this.oilSlicks) {
        if (ol.burning) continue;
        if (Math.hypot((b.x - ol.x) / ol.rx, (b.y - ol.y) / ol.ry) <= 1.15) {
          if (b.isFlame || b.weaponId === 'tesla' || b.isBeam || Math.random() < 0.28) {
            this.igniteOilSlick(ol, true);
          }
        }
      }

      // Power Breaker Boxes can also be shot from range to toggle district lighting!
      let hitBreaker = false;
      for (const br of this.breakerBoxes) {
        if (br.toggleCooldown > 0) continue;
        if (
          this.segmentCircleHit(
            b.prevX,
            b.prevY,
            b.x,
            b.y,
            br.x + br.w / 2,
            br.y + br.h / 2,
            12 + b.radius
          )
        ) {
          this.togglePowerBreaker(br);
          hitBreaker = true;
          break;
        }
      }
      if (hitBreaker && b.pierceLeft <= 0) {
        this.projectiles.splice(i, 1);
        continue;
      }

      // Boarded Windows take chip damage when players shoot through them
      for (const bw of this.boardedWindows) {
        if (bw.planks <= 0) continue;
        if (
          this.segmentCircleHit(
            b.prevX,
            b.prevY,
            b.x,
            b.y,
            bw.x + bw.w / 2,
            bw.y + bw.h / 2,
            16 + b.radius
          )
        ) {
          bw.hitFlash = 0.12;
          gameAudio.playBoardHit(false);
          this.spawnBurst(b.x, b.y, 4, '#a67449', 80, 0.2, 2);
          break;
        }
      }

      // Tesla / Arc Coil electrifies rain puddles on contact!
      if (b.weaponId === 'tesla') {
        for (const pud of this.puddles) {
          if (Math.hypot((b.x - pud.x) / pud.rx, (b.y - pud.y) / pud.ry) <= 1.25 && pud.electrifiedTimer <= 0.5) {
            pud.electrifiedTimer = 6.0;
            gameAudio.playZap();
            this.spawnRing(pud.x, pud.y, pud.rx + 12, '#7ce8ff', 0.3, 2.5);
          }
        }
      }

      // Destructible Barricades (absorb bullets & shatter into splinters)
      let hitBar = false;
      for (const bar of this.barricades) {
        if (bar.hp <= 0) continue;
        if (
          b.x + b.radius > bar.x &&
          b.x - b.radius < bar.x + bar.w &&
          b.y + b.radius > bar.y &&
          b.y - b.radius < bar.y + bar.h
        ) {
          bar.hp -= b.damage;
          bar.hitFlash = 0.08;
          this.spawnBurst(b.x, b.y, 4, '#9c6c43', 100, 0.2, 2);
          if (bar.hp <= 0) {
            gameAudio.playCrateBreak();
            this.spawnGibs(bar.x + bar.w / 2, bar.y + bar.h / 2, 8, '#9c6c43', '#4d321b', 140);
            this.paintDecal(bar.x + bar.w / 2, bar.y + bar.h / 2, 26, 12, '#3d2817', 0.35);
          }
          hitBar = true;
          break;
        }
      }
      if (hitBar) {
        this.projectiles.splice(i, 1);
        continue;
      }

      // Enemies
      let removeBullet = false;
      const bLen = Math.hypot(b.vx, b.vy) || 1;
      const dirX = b.vx / bLen;
      const dirY = b.vy / bLen;

      for (let j = this.enemies.length - 1; j >= 0; j--) {
        const e = this.enemies[j];
        if (!e || b.hitIds.has(e.id)) continue;
        if (this.segmentCircleHit(b.prevX, b.prevY, b.x, b.y, e.x, e.y, e.radius + b.radius)) {
          b.hitIds.add(e.id);
          if (b.isFlame) e.burnTimer = b.evolved ? 3.5 : 2.2;
          const prevHp = e.hp;
          let dmgMult = 1;
          // Riot Guard frontal steel shield deflects regular bullets!
          if (e.kind === 'riot' && e.shieldBrokenTimer <= 0 && !b.isFlame && !b.isBeam) {
            const dot = dirX * Math.cos(e.angle) + dirY * Math.sin(e.angle);
            if (dot < -0.25) {
              dmgMult = 0.25;
              gameAudio.playShieldClank();
              this.spawnBurst(b.x, b.y, 4, '#c8d6e0', 150, 0.18, 2);
              this.spawnFloat(e.x, e.y - e.radius - 10, 'BLOCKED', '#9eb8cc', 0.72);
            }
          }
          if (this.relics.includes('frost_lens')) {
            e.chillTimer = Math.max(e.chillTimer, 1.6);
          }
          if (b.weaponId === 'tesla') {
            this.spawnLightningArc(b.prevX, b.prevY, e.x, e.y, b.color);
            let chains = 0;
            const maxChains = b.evolved ? 4 : 2;
            let lastX = e.x;
            let lastY = e.y;
            for (const near of this.enemies) {
              if (near.id === e.id || chains >= maxChains) continue;
              if (Math.hypot(near.x - lastX, near.y - lastY) < 135) {
                chains += 1;
                this.spawnLightningArc(lastX, lastY, near.x, near.y, b.color);
                this.damageEnemy(near, b.damage * (b.evolved ? 0.72 : 0.58), dirX, dirY, 30, Boolean(b.evolved));
                if (this.relics.includes('frost_lens')) near.chillTimer = Math.max(near.chillTimer, 1.4);
                lastX = near.x;
                lastY = near.y;
              }
            }
          }
          // Aimed Headshot Weakpoint: reward crisp shots hitting upper head zone on upright enemies!
          const hitY = (b.prevY + b.y) * 0.5;
          const isHeadshot =
            !b.isFlame &&
            !e.crawling &&
            hitY <= e.y - e.radius * 0.14 &&
            dmgMult >= 1;
          this.damageEnemy(
            e,
            b.damage * dmgMult,
            dirX,
            dirY,
            b.knockback * dmgMult,
            Boolean(b.isBeam || b.heavyBlast || isHeadshot),
            isHeadshot
          );
          if (b.explosiveRadius && b.explosiveRadius > 0) {
            this.triggerExplosion(b.x, b.y, b.explosiveRadius, b.damage * 0.55, b.color, false);
            // Brimstone Coach (Evolved Shotgun): ignite & leave burning ember pool!
            if (b.evolved && b.weaponId === 'shotgun' && this.firePools.length < 10) {
              this.firePools.push({ x: b.x, y: b.y, radius: 32, life: 2.2, maxLife: 2.2, tickTimer: 0.25 });
            }
          }
          // Riptide Sawed-Off (Evolved Scatter): hydro splash ring pushing crowds back!
          if (b.evolved && b.weaponId === 'scatter' && Math.random() < 0.35) {
            this.spawnRing(b.x, b.y, 26, '#8ef5e6', 0.22, 2);
          }
          // Starlance Cannon (Evolved Rail): chain lightning arc to nearby undead!
          if (b.evolved && b.weaponId === 'rail') {
            let arcs = 0;
            for (const nearby of this.enemies) {
              if (nearby.id === e.id || arcs >= 2) continue;
              if (Math.hypot(nearby.x - e.x, nearby.y - e.y) < 145) {
                arcs += 1;
                this.damageEnemy(nearby, b.damage * 0.42, dirX, dirY, 60, false);
                this.spawnRing(nearby.x, nearby.y, 22, '#aef9ff', 0.22, 2);
                this.spawnBurst((e.x + nearby.x) / 2, (e.y + nearby.y) / 2, 4, '#aef9ff', 120, 0.2, 2.5);
              }
            }
          }
          // Soulfire Burner (Evolved Flamer): azure healing soul siphon sparks back to player!
          if (b.siphonBonus && prevHp > 0 && e.hp <= 0) {
            this.player.hp = Math.min(this.player.maxHp, this.player.hp + b.siphonBonus);
            if (b.evolved && b.weaponId === 'flamer') {
              this.spawnBurst(e.x, e.y, 5, '#7ca8ff', 110, 0.32, 3);
              this.spawnRing(this.player.x, this.player.y, 26, '#7ca8ff', 0.25, 2);
            }
          }
          if (!b.isFlame) this.spawnBurst(b.x, b.y, 4, b.evolved ? b.color : '#a6bf84', 115, 0.22, 2);
          if (b.pierceLeft > 0) b.pierceLeft -= 1;
          else {
            removeBullet = true;
            break;
          }
        }
      }
      if (removeBullet) this.projectiles.splice(i, 1);
    }
  }

  private damageEnemy(
    e: Enemy,
    amount: number,
    dirX: number,
    dirY: number,
    knockback: number,
    heavy: boolean,
    isHeadshot = false
  ): void {
    const critChance =
      (this.relics.includes('blood_vial') ? 0.16 : 0.09) +
      (this.classId === 'recon' ? 0.09 : 0) +
      (this.player.overdriveTimer > 0 ? 0.14 : 0);
    const isCrit = !isHeadshot && amount >= 10 && Math.random() < critChance;
    const finalDmg = isHeadshot ? amount * 2.0 : isCrit ? amount * 1.85 : amount;
    e.hp -= finalDmg;
    e.hitFlash = isHeadshot ? 0.11 : 0.08;
    e.squash = isHeadshot ? 1.38 : isCrit ? 1.32 : 1.24;
    if (isHeadshot) {
      heavy = true;
      gameAudio.playHeadshotPop();
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.024);
      this.spawnBurst(e.x, e.y - e.radius * 0.6, 8, '#ffe066', 165, 0.24, 2.5);
      this.spawnBurst(e.x, e.y - e.radius * 0.6, 5, '#e84855', 145, 0.22, 2.5);
    } else if (isCrit) {
      heavy = true;
      gameAudio.playCritHit();
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.022);
      this.spawnBurst(e.x, e.y - 4, 6, '#ffe680', 140, 0.2, 2);
    }

    if (knockback > 0) {
      const resist = isBossKind(e.kind) ? 0.12 : e.kind === 'brute' ? 0.42 : 1.08;
      e.vx += dirX * knockback * resist;
      e.vy += dirY * knockback * resist;
    }

    if (finalDmg >= 10 || heavy || isHeadshot) {
      this.spawnFloat(
        e.x + (Math.random() - 0.5) * 10,
        e.y - e.radius - (isHeadshot ? 10 : 4),
        isHeadshot ? `HEADSHOT ${Math.round(finalDmg)}!` : isCrit ? `CRIT ${Math.round(finalDmg)}!` : `${Math.round(finalDmg)}`,
        isHeadshot ? '#ff7666' : isCrit ? '#ffe066' : heavy ? '#ffd166' : '#fff3d1',
        isHeadshot ? 1.25 : isCrit ? 1.2 : heavy ? 1.05 : 0.85
      );
    }

    e.recentDamage += amount;
    e.recentDamageTimer = 0.28;

    if (e.hp <= 0) {
      if (e.kind === 'boomer') this.detonateBoomer(e);
      else this.killEnemy(e, dirX, dirY);
    } else {
      // Boomer low-HP audio warning: SFX (not voice) so it still plays when voice is disabled
      if (e.kind === 'boomer' && e.hp / e.maxHp < 0.3) {
        gameAudio.playZombieGroan('boomer');
      }
      // REALISTIC LIMB DISMEMBERMENT PHYSICS: multi-pellet shotgun blasts & heavy hits rip limbs off while zombies stay active!
      if (!isBossKind(e.kind) && e.limbsLost < 2) {
        const threshold = e.limbsLost === 0 ? 0.68 : 0.34;
        const heavyImpact = heavy || e.recentDamage >= 22 || amount >= 16 || knockback >= 110;
        if (e.hp / e.maxHp < threshold && heavyImpact) {
          const isLeg = e.limbsLost === 1;
          e.limbsLost += 1;
          if (isLeg && !isBossKind(e.kind) && e.kind !== 'brute') {
            e.crawling = true;
          }
          e.recentDamage = 0;
          gameAudio.playLimbTear();
          if (heavy) this.hitstopTimer = Math.max(this.hitstopTimer, 0.022);
          // Physics knockback impulse from the blast tearing the limb free
          e.vx += dirX * (heavy ? 180 : 95);
          e.vy += dirY * (heavy ? 180 : 95);
          this.spawnSeveredLimb(e, dirX, dirY, isLeg ? 'leg' : 'arm');
          this.spawnBurst(e.x, e.y - 2, 10, '#b82534', 185, 0.34, 3);
          this.paintDecal(e.x + dirX * 8, e.y + dirY * 8, 12, 9, '#6e1920', 0.48);
          this.spawnFloat(e.x, e.y - e.radius - 12, isLeg ? (e.crawling ? 'CRIPPLED!' : 'LEG TORN!') : 'ARM TORN!', '#ff6b6b', 0.8);
          this.addWorldShake(e.x, e.y, 4.2, 260);
        }
      }

      // ENRAGE -> HIGHER LEVEL ASCENSION when surviving wounds (doubled during Blood Moon!)
      const enrageChance = this.bloodMoonTimer > 0 ? 0.32 : 0.16;
      if (!e.enraged && !isBossKind(e.kind) && e.hp / e.maxHp < 0.48 && Math.random() < enrageChance) {
        this.enrageEnemy(e);
      }

      gameAudio.playHit(heavy || e.kind === 'brute' || isBossKind(e.kind));
      const hitMat: 'metal' | 'rubber' | 'flesh' =
        e.kind === 'brute' ||
        isBossKind(e.kind) ||
        e.outfit === 'worker' ||
        e.outfit === 'firefighter' ||
        e.outfit === 'police'
          ? 'metal'
          : e.outfit === 'hazmat'
            ? 'rubber'
            : 'flesh';
      gameAudio.playMaterialHit(hitMat);
    }
  }

  private enrageEnemy(e: Enemy): void {
    if (e.enraged || isBossKind(e.kind)) return;
    e.enraged = true;
    e.maxHp = Math.round(e.maxHp * 1.25);
    e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.35);
    e.damage = Math.round(e.damage * 1.35);
    e.scoreValue = Math.round(e.scoreValue * 1.5);
    e.shardValue += 1;
    this.spawnRing(e.x, e.y, 34, '#ff4d6d', 0.32, 2.5);
    this.spawnFloat(e.x, e.y - e.radius - 14, 'ENRAGED!', '#ff4d6d', 0.85);
  }

  private killEnemy(e: Enemy, dirX: number, dirY: number): void {
    const idx = this.enemies.indexOf(e);
    if (idx === -1) return;
    swapAndPop(this.enemies, idx);

    this.kills += 1;
    this.combo += 1;
    this.comboTimer = 3.2;
    if (this.combo > this.bestCombo) this.bestCombo = this.combo;

    // Codex, Weapon Kill, & Achievement tracking
    const cEntry = this.codexStats[e.kind] ?? { seen: 1, kills: 0 };
    cEntry.kills += 1;
    this.codexStats[e.kind] = cEntry;
    this.codexDirty = true;

    const activeKillSlot = this.getActiveSlot();
    if (activeKillSlot) {
      activeKillSlot.kills += 1;
      // Prototype (Epic) weapon unique bonus trait: leech +1 HP every 5 kills!
      if (activeKillSlot.rarity === 'epic') {
        activeKillSlot.epicLeechKills = (activeKillSlot.epicLeechKills ?? 0) + 1;
        if (activeKillSlot.epicLeechKills >= 5) {
          activeKillSlot.epicLeechKills = 0;
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + 1);
          this.spawnFloat(this.player.x, this.player.y - 22, '+1 HP', '#c874ff', 0.8);
        }
      }
    }
    // Mutated Tier 3 (Crimson Volatile) leaves a telegraphed toxic spore burst on death!
    if ((e.mutationTier ?? 0) >= 3 && !isBossKind(e.kind)) {
      this.volatileBursts.push({ x: e.x, y: e.y, radius: 66, timer: 0.65, maxTimer: 0.65 });
      this.spawnFloat(e.x, e.y - 18, 'VOLATILE!', '#ff4d6d', 0.78);
    }
    this.waveKills += 1;
    this.lastKillTime = this.worldTime;
    if (this.inExplosion) this.currentExplosionKills += 1;
    if (this.inFireTick) {
      this.runMolotovKills += 1;
      if (this.runMolotovKills >= 12) this.tryUnlockAchievement('pyromaniac');
    }
    if (this.kills >= 1) this.tryUnlockAchievement('first_blood');
    if (this.combo >= 20) this.tryUnlockAchievement('combo_20');
    if (isBossKind(e.kind)) this.tryUnlockAchievement('boss_slayer');

    const mutScore = this.activeMutation?.id === 'thick_mist' ? 1.35 : 1;
    const multiplier = 1 + Math.min(4, Math.floor((this.combo - 1) / 4)) * 0.5;
    const gained = Math.round(e.scoreValue * multiplier * mutScore);
    this.addScore(gained);

    const shardGain = this.computeShardGain(e.shardValue);
    this.runShards += shardGain;

    const isBig = e.kind === 'brute' || isBossKind(e.kind);
    const isSpecial =
      e.kind === 'screamer' ||
      e.kind === 'boomer' ||
      e.kind === 'spitter' ||
      e.kind === 'riot' ||
      e.kind === 'stalker';
    if ((isSpecial || isBossKind(e.kind)) && this.relics.includes('blood_vial')) {
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 2);
      this.spawnFloat(this.player.x, this.player.y - 22, '+2 HP', '#d4574c', 0.75);
    }
    const isCritKill =
      isBig ||
      isSpecial ||
      activeKillSlot?.id === 'shotgun' ||
      activeKillSlot?.id === 'scatter';
    gameAudio.playKill(isBig);

    if (isBossKind(e.kind)) {
      this.hitstopTimer = 0.06;
      this.addWorldShake(e.x, e.y, 14, 500);
      this.spawnRing(e.x, e.y, 110, '#ffd166', 0.45, 5);
      this.spawnRing(e.x, e.y, 74, '#ff4d6d', 0.36, 4);
      // Boss Finisher Slow-Motion Kill Cam!
      if (this.state === 'PLAYING' && !this.cutscene?.active) {
        this.killCamPrevZoom = this.renderScale;
        this.killCamTimer = this.killCamDuration;
        this.killCamX = e.x;
        this.killCamY = e.y;
        this.killCamText = 'BOSS SLAIN';
        gameAudio.playKillCamBoom();
      }
    } else if (isCritKill) {
      this.hitstopTimer = Math.max(this.hitstopTimer, isBig ? 0.048 : 0.026);
      this.addWorldShake(e.x, e.y, isBig ? 7.2 : 3.2, 340);
      if (isSpecial) {
        this.spawnRing(e.x, e.y, 38, '#fff0a3', 0.18, 2);
      }
    } else if (this.waveKills >= this.waveKillTarget) {
      this.hitstopTimer = 0.055;
    }

    // Charge survivor class Ultimate from kills
    // Deeper gore decals, wall/cover splatters & chunky flying pixel gibs pushed along impact direction
    const splatColor =
      e.kind === 'spitter' || e.kind === 'boss_juggernaut'
        ? '#5db837'
        : e.kind === 'screamer' || e.kind === 'boss_reaper'
          ? '#6f4b9c'
          : isBossKind(e.kind)
            ? '#7d2f3c'
            : '#5c2e31';
    const bitColor = e.kind === 'spitter' ? '#8ce04f' : e.kind === 'screamer' ? '#d2b8f5' : '#6e8c62';

    this.spawnBurst(e.x, e.y, isBig ? 18 : 10, splatColor, isBig ? 165 : 120, 0.42, isBig ? 4 : 3);
    this.spawnGibs(e.x + dirX * 4, e.y + dirY * 4, isBig ? 12 : 5, bitColor, splatColor, isBig ? 190 : 145, dirX, dirY);
    this.paintDecal(e.x + dirX * 8, e.y + dirY * 8, isBig ? 22 : 12, isBig ? 16 : 9, splatColor, 0.42);
    this.paintDecal(e.x + dirX * 16, e.y + dirY * 14, isBig ? 10 : 6, isBig ? 8 : 5, '#3b1e22', 0.34);
    this.paintWallSplatter(e.x, e.y, dirX, dirY, splatColor);

    this.spawnFloat(e.x, e.y - 10, `+${gained}`, '#f5c249', isBig ? 1.15 : 0.88);

    const vampLv = this.perks.vampire ?? 0;
    if (vampLv > 0) {
      this.player.killsSinceHeal += 1;
      if (this.player.killsSinceHeal >= 6) {
        this.player.killsSinceHeal = 0;
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + vampLv);
        this.spawnFloat(this.player.x, this.player.y - 18, `+${vampLv} HP`, '#6bd17b', 0.9);
      }
    }

    const expLv = this.perks.explosive ?? 0;
    if (expLv > 0) {
      this.triggerExplosion(e.x, e.y, 48 + expLv * 14, 26 * expLv, '#ff7043', false);
    }

    const dropRoll = Math.random();
    const mutTier = e.mutationTier ?? 0;
    if (isBossKind(e.kind)) {
      // Multi-stage anticipation reveal for Boss Cache!
      const cx = e.x;
      const cy = e.y;
      this.spawnRevealCache(cx, cy, '#ffd166', 'BOSS CACHE', 0.85, true, () => {
        const bonusRar = rollWeaponRarity(this.wave, 2);
        this.spawnPickup(cx - 22, cy - 6, 'weapon_drop', pickScavengeWeaponId(this.wave + 1), undefined, bonusRar);
        this.spawnPickup(cx + 22, cy - 6, 'relic');
        this.spawnPickup(cx - 12, cy + 16, 'medkit');
        this.spawnPickup(cx + 12, cy + 16, 'overdrive');
        this.spawnPickup(cx, cy - 18, 'ammo');
        this.spawnPickup(cx, cy + 26, 'molotov');
        this.runShards += this.computeShardGain(14);
        if (this.flareStock < this.maxFlares) this.flareStock += 1;
        if (this.turretStock < this.maxTurrets) this.turretStock += 1;
        if (this.mineStock < this.maxMines) this.mineStock += 1;
        this.toastQueue.push({
          id: this.nextToastId++,
          title: 'Boss Cache Opened!',
          subtitle: `${WEAPON_RARITIES[bonusRar].label} Armament, Relic & Full Restock`,
          accent: '#e0b25c',
        });
      });
    } else if (e.isElite) {
      const rar = rollWeaponRarity(this.wave, 1);
      this.runShards += this.computeShardGain(5);
      this.spawnPickup(e.x - 10, e.y, 'shard');
      this.spawnPickup(e.x + 10, e.y, Math.random() < 0.55 ? 'overdrive' : 'medkit');
      if (Math.random() < 0.32) {
        this.spawnPickup(e.x, e.y - 12, 'weapon_drop', pickScavengeWeaponId(this.wave), undefined, rar);
      } else {
        this.spawnPickup(e.x, e.y - 12, 'ammo');
      }
      gameAudio.playJackpotChime();
      this.spawnFloat(e.x, e.y - 20, 'ELITE BOUNTY!', '#ffd166', 0.95);
    } else if (mutTier >= 2 && dropRoll < 0.52 + mutTier * 0.1) {
      // High-threat mutated zombies pay out richer bundles & higher-rarity drops
      this.runShards += this.computeShardGain(mutTier >= 3 ? 4 : 2);
      if (Math.random() < 0.22) {
        const rar = rollWeaponRarity(this.wave, mutTier >= 3 ? 2 : 1);
        this.spawnPickup(e.x, e.y, 'weapon_drop', pickScavengeWeaponId(this.wave), undefined, rar);
        this.spawnFloat(e.x, e.y - 18, `${WEAPON_RARITIES[rar].label.toUpperCase()} DROP!`, WEAPON_RARITIES[rar].color, 0.85);
      } else {
        this.spawnPickup(e.x - 6, e.y, 'ammo');
        if (mutTier >= 3 || Math.random() < 0.4) {
          this.spawnPickup(e.x + 8, e.y + 4, 'shard');
        }
        this.spawnFloat(e.x, e.y - 18, `MUTANT CACHE +${mutTier >= 3 ? 4 : 2}`, '#e0b25c', 0.82);
      }
    } else if (e.districtVariant === 'rooftop_roofer') {
      // Toxic dust puff hazard on Rooftop variant death
      this.spawnBurst(e.x, e.y, 12, '#a3d95b', 95, 0.45, 3);
      if (this.acidPools.length < 14) {
        this.acidPools.push({ x: e.x, y: e.y, radius: 22, life: 2.6, maxLife: 2.6 });
      }
    } else if (e.districtVariant === 'warden_scout' && dropRoll < 0.45) {
      this.spawnPickup(e.x, e.y, 'ammo');
    } else if (e.districtVariant === 'mist_revenant' && dropRoll < 0.48) {
      this.spawnPickup(e.x, e.y, 'shard');
    } else if (e.kind === 'brute' && dropRoll < 0.5) {
      this.spawnPickup(e.x, e.y, Math.random() < 0.4 ? 'medkit' : Math.random() < 0.6 ? 'molotov' : 'overdrive');
    } else if (dropRoll < 0.18 + (this.isAmmoCriticallyLow() ? 0.12 : 0)) {
      const lowHp = this.player.hp < this.player.maxHp * 0.65;
      const lowAmmo = this.isAmmoCriticallyLow();
      const kind: PickupKind =
        lowAmmo && Math.random() < 0.72
          ? 'ammo'
          : lowHp && Math.random() < 0.45
            ? 'medkit'
            : Math.random() < 0.36
              ? 'ammo'
              : Math.random() < 0.55
                ? 'molotov'
                : Math.random() < 0.78
                  ? 'shard'
                  : 'overdrive';
      this.spawnPickup(e.x, e.y, kind);
    }
  }

  private damagePlayer(amount: number, pushX: number, pushY: number): void {
    const p = this.player;
    if (p.invuln > 0 || this.state !== 'PLAYING') return;
    p.hp = Math.max(0, p.hp - Math.max(1, Math.round(amount)));
    for (const container of this.lootContainers) container.progress = 0;
    if (Math.random() < 0.18) {
      const hurtLine = gameAudio.pickTagalogLine('hurt', [
        'Aray! Layo ka sa’kin!',
        'Lintek, ang sakit!',
        '’Wag mo ’kong kagatin!',
        'Tama na, pare!',
        'Diyos ko, muntik na!',
      ]);
      if (gameAudio.playTagalogLine(hurtLine, 'survivor', 'fil-PH', 2)) {
        this.showMapEvent(`SURVIVOR: ${hurtLine.toUpperCase()}`, 2.1);
      }
    }
    p.hitFlash = 0.2;
    p.invuln = 0.72;
    p.squashX = 1.25;
    p.squashY = 0.78;
    const len = Math.hypot(pushX, pushY) || 1;
    p.vx += (pushX / len) * 215;
    p.vy += (pushY / len) * 215;
    // Screen-edge directional hit arrow pointing toward attacker origin!
    const fromAngle = Math.atan2(-pushY, -pushX);
    if (this.hitIndicators.length >= 4) this.hitIndicators.shift();
    this.hitIndicators.push({ angle: fromAngle, life: 0.72, maxLife: 0.72 });
    this.addShake(7.5);
    this.hitstopTimer = 0.04;
    gameAudio.playPlayerHurt();
    this.spawnBurst(p.x, p.y, 10, '#e04f3e', 130, 0.35, 3);
    this.paintDecal(p.x, p.y, 10, 8, '#7a252a', 0.38);
    if (this.relics.includes('thorn_charm')) {
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (Math.hypot(e.x - p.x, e.y - p.y) < p.radius + e.radius + 32) {
          const dx = e.x - p.x;
          const dy = e.y - p.y;
          const dl = Math.hypot(dx, dy) || 1;
          this.damageQueue.enqueue(e, 35, (dx / dl) * 280, (dy / dl) * 280, 'heavy');
        }
      }
    }

    if (p.hp <= 0) {
      this.state = 'GAME_OVER';
      this.heldKeys.clear();
      this.mouseDown = false;
      gameAudio.playGameOver();
      this.spawnRing(p.x, p.y, 85, '#e04f3e', 0.55, 4);
      if (!this.metaAwarded) {
        this.metaAwarded = true;
        this.meta = awardRunMeta(this.runShards, this.kills, this.wave);
      }
      if (this.codexDirty) {
        saveCodex(this.codexStats);
        this.codexDirty = false;
      }
      this.emitHud(true);
    }
  }

  private updateMolotovsAndFire(dt: number): void {
    for (let i = this.molotovsThrown.length - 1; i >= 0; i--) {
      const m = this.molotovsThrown[i];
      m.progress += dt / m.duration;
      m.x = m.startX + (m.targetX - m.startX) * m.progress;
      m.y = m.startY + (m.targetY - m.startY) * m.progress;
      if (Math.random() < 0.65) {
        this.spawnBurst(m.x, m.y - Math.sin(m.progress * Math.PI) * 34, 1, '#ff944d', 30, 0.2, 2);
      }
      if (m.progress >= 1) {
        gameAudio.playMolotovShatter();
        this.addShake(6.0);
        this.paintScorchDecal(m.targetX, m.targetY, 44);
        this.spawnRing(m.targetX, m.targetY, 64, '#ff7043', 0.34, 3);
        this.spawnBurst(m.targetX, m.targetY, 18, '#ff944d', 160, 0.4, 3);
        this.firePools.push({
          x: m.targetX,
          y: m.targetY,
          radius: 56,
          life: 5.2,
          maxLife: 5.2,
          tickTimer: 0.1,
        });
        for (const pr of [...this.props]) {
          if (Math.hypot(pr.x - m.targetX, pr.y - m.targetY) < 62) {
            this.damageProp(pr, 999);
          }
        }
        for (const ol of this.oilSlicks) {
          if (!ol.burning && Math.hypot(ol.x - m.targetX, ol.y - m.targetY) < 76 + ol.rx) {
            this.igniteOilSlick(ol, true);
          }
        }
        this.molotovsThrown.splice(i, 1);
      }
    }

    for (let i = this.firePools.length - 1; i >= 0; i--) {
      const fp = this.firePools[i];
      fp.life -= dt;
      fp.tickTimer -= dt;
      if (fp.life <= 0) {
        this.firePools.splice(i, 1);
        continue;
      }
      if (Math.random() < 0.45) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.random() * fp.radius * 0.85;
        this.spawnBurst(fp.x + Math.cos(a) * r, fp.y + Math.sin(a) * r, 1, Math.random() < 0.5 ? '#ff7043' : '#ffd166', 25, 0.26, 3);
      }
      if (fp.tickTimer <= 0) {
        fp.tickTimer = 0.28;
        for (let i = 0; i < this.enemies.length; i++) {
          const e = this.enemies[i];
          if (Math.hypot(e.x - fp.x, e.y - fp.y) < fp.radius + e.radius) {
            e.burnTimer = 2.5;
            this.damageQueue.enqueue(e, 14, 0, 0, 'light');
          }
        }
      }
    }
  }

  private updateAcidGlobsAndPools(dt: number): void {
    for (let i = this.acidGlobs.length - 1; i >= 0; i--) {
      const g = this.acidGlobs[i];
      g.progress += dt / g.duration;
      g.x = g.startX + (g.targetX - g.startX) * g.progress;
      g.y = g.startY + (g.targetY - g.startY) * g.progress;
      if (g.progress >= 1) {
        this.acidPools.push({ x: g.targetX, y: g.targetY, radius: 28, life: 4.5, maxLife: 4.5 });
        this.spawnBurst(g.targetX, g.targetY, 7, '#8ce04f', 70, 0.3, 3);
        this.acidGlobs.splice(i, 1);
      }
    }

    for (let i = this.acidPools.length - 1; i >= 0; i--) {
      const pool = this.acidPools[i];
      pool.life -= dt;
      if (pool.life <= 0) {
        this.acidPools.splice(i, 1);
        continue;
      }
      if (Math.hypot(this.player.x - pool.x, this.player.y - pool.y) < pool.radius + this.player.radius * 0.4) {
        this.damagePlayer(8, this.player.x - pool.x, this.player.y - pool.y);
      }
    }
  }

  private spawnPickup(
    x: number,
    y: number,
    kind: PickupKind,
    weaponId?: WeaponId,
    amount?: number,
    rarity?: WeaponRarity
  ): void {
    const rolledRarity =
      kind === 'weapon_drop'
        ? rarity ?? rollWeaponRarity(this.wave)
        : undefined;
    this.pickups.push({
      x,
      y,
      kind,
      life: kind === 'weapon_drop' ? 45.0 : kind === 'ammo' ? 28.0 : 14.0,
      bobPhase: Math.random() * 6,
      weaponId,
      rarity: rolledRarity,
      amount,
    });
  }

  private openLootContainer(lc: LootContainer): void {
    if (lc.opened) return;
    lc.opened = true;
    lc.hitFlash = 0.16;
    this.openedLockerIds.add(lc.id);
    this.hitstopTimer = Math.max(this.hitstopTimer, 0.02);
    const cx = lc.x + lc.w / 2;
    const cy = lc.y + lc.h / 2;
    const dropX = cx + (Math.random() - 0.5) * 14;
    const dropY = cy + 20;
    const roll = Math.random();
    const meleeChance = lc.kind === 'rubble' ? 0.52 : lc.kind === 'shelf' ? 0.3 : 0.2;
    const weaponChance = lc.kind === 'locker' ? 0.2 : 0.1;
    const meleeUpgrade: Partial<Record<MeleeWeaponId, MeleeWeaponId>> = {
      knife: 'machete',
      machete: 'fire_axe',
      fire_axe: 'chainsaw',
    };
    const foundMelee = meleeUpgrade[this.meleeId];
    const isHeavyLocker = lc.kind === 'locker' && roll >= meleeChance && roll < meleeChance + 0.14;

    if (isHeavyLocker) {
      if (!this.heavyLockerNoteShown) {
        this.heavyLockerNoteShown = true;
        this.showMapEvent('RESPONDER NOTE: WALANG DUMATING NA RESPONDE.', 3.4);
        gameAudio.playTagalogLine(
          'Kung nababasa mo ’to, walang dumating na backup.',
          'radio',
          'fil-PH',
          3
        );
      }
      const rar = rollWeaponRarity(this.wave, 1);
      const isRarePlus = rar === 'rare' || rar === 'epic';
      this.spawnRevealCache(
        cx,
        cy + 8,
        WEAPON_RARITIES[rar].color,
        isRarePlus ? 'HEAVY LOCKER' : 'LOCKER',
        isRarePlus ? 0.68 : 0.48,
        isRarePlus,
        () => {
          const wId = pickScavengeWeaponId(this.wave);
          this.spawnPickup(dropX, dropY, 'weapon_drop', wId, undefined, rar);
          if (this.isAmmoCriticallyLow() || isRarePlus) {
            this.spawnPickup(dropX + 14, dropY, 'ammo');
          }
          this.spawnFloat(cx, cy - 12, `${WEAPON_RARITIES[rar].label.toUpperCase()} DROP!`, WEAPON_RARITIES[rar].color, 0.9);
        }
      );
      return;
    }

    gameAudio.playCrateBreak();
    this.spawnBurst(
      cx,
      cy + 8,
      9,
      lc.kind === 'locker' ? '#95a5b8' : lc.kind === 'rubble' ? '#887661' : '#c8a678',
      110,
      0.28,
      2.4
    );
    if (roll < meleeChance) {
      if (foundMelee) {
        this.meleeId = foundMelee;
        this.shoveCooldown = 0;
        gameAudio.playEvolution();
        this.spawnRing(cx, cy, 42, MELEE_WEAPONS[foundMelee].accent, 0.28, 2.5);
        this.spawnFloat(cx, cy - 10, `FOUND ${MELEE_WEAPONS[foundMelee].name.toUpperCase()}!`, MELEE_WEAPONS[foundMelee].accent, 0.92);
        this.emitHud(true);
      } else {
        this.spawnPickup(dropX, dropY, this.isAmmoCriticallyLow() ? 'ammo' : 'medkit');
      }
    } else if (roll < meleeChance + weaponChance) {
      const wId: WeaponId = this.wave <= 1
        ? (Math.random() < 0.65 ? 'pistol' : 'shotgun')
        : pickScavengeWeaponId(this.wave);
      const rar = rollWeaponRarity(this.wave, -1);
      this.spawnPickup(dropX, dropY, 'weapon_drop', wId, undefined, rar);
      this.spawnFloat(cx, cy - 10, 'FOUND A WEAPON', WEAPON_RARITIES[rar].color, 0.85);
    } else if (this.isAmmoCriticallyLow() && roll < meleeChance + weaponChance + 0.32) {
      this.spawnPickup(dropX, dropY, 'ammo');
      this.spawnFloat(cx, cy - 10, '+AMMO', '#d4d0c2', 0.8);
    } else if (roll < meleeChance + weaponChance + 0.54) {
      this.spawnPickup(dropX, dropY, 'medkit');
    } else if (roll < meleeChance + weaponChance + 0.7) {
      this.spawnPickup(dropX, dropY, 'molotov');
    } else {
      this.spawnPickup(dropX, dropY, 'shard');
    }
  }

  private igniteOilSlick(ol: OilSlick, announce = false): void {
    if (ol.burning) return;
    ol.burning = true;
    ol.burnTimer = 4.6;
    ol.burnTick = 0.12;
    ol.spreadTimer = 0.18;
    ol.spreadDone = false;
    gameAudio.playOilIgnite();
    this.addWorldShake(ol.x, ol.y, 4.8, 300);
    this.spawnRing(ol.x, ol.y, ol.rx + 24, '#ff7b29', 0.34, 3);
    this.spawnBurst(ol.x, ol.y, 14, '#ff9933', 155, 0.36, 3);
    this.spawnBurst(ol.x, ol.y, 8, '#ffe066', 120, 0.28, 2.5);
    this.paintScorchDecal(ol.x, ol.y, Math.max(ol.rx, ol.ry));
    if (announce) {
      this.spawnFloat(ol.x, ol.y - 16, 'CHAIN IGNITE!', '#ffaa44', 1.0);
    }
  }

  private updateOilSlicks(dt: number): void {
    for (let i = this.oilSlicks.length - 1; i >= 0; i--) {
      const ol = this.oilSlicks[i];
      if (ol.life > 0) {
        ol.life -= dt;
        if (ol.life <= 0) {
          swapAndPop(this.oilSlicks, i);
          continue;
        }
      }
      if (!ol.burning) continue;
      ol.burnTimer -= dt;
      ol.burnTick -= dt;
      if (!ol.spreadDone) {
        ol.spreadTimer -= dt;
        if (ol.spreadTimer <= 0) {
          ol.spreadDone = true;
          // Chain-ignite nearby oil slicks & barrels within 95px!
          for (const other of this.oilSlicks) {
            if (!other.burning && Math.hypot(other.x - ol.x, other.y - ol.y) < ol.rx + other.rx + 60) {
              this.igniteOilSlick(other, false);
            }
          }
          for (const pr of [...this.props]) {
            if (pr.kind === 'barrel' && Math.hypot(pr.x - ol.x, pr.y - ol.y) < ol.rx + 62) {
              this.damageProp(pr, 999);
            }
          }
        }
      }
      if (Math.random() < 0.55) {
        const a = Math.random() * Math.PI * 2;
        this.spawnBurst(
          ol.x + Math.cos(a) * Math.random() * ol.rx * 0.85,
          ol.y + Math.sin(a) * Math.random() * ol.ry * 0.85,
          1,
          Math.random() < 0.5 ? '#ff7043' : '#ffd166',
          38,
          0.26,
          2.8
        );
      }
      if (ol.burnTick <= 0) {
        ol.burnTick = 0.26;
        for (let i = 0; i < this.enemies.length; i++) {
          const e = this.enemies[i];
          if (Math.hypot((e.x - ol.x) / (ol.rx + e.radius), (e.y - ol.y) / (ol.ry + e.radius)) <= 1.05) {
            e.burnTimer = 2.8;
            this.damageQueue.enqueue(e, 16, 0, 0, 'light');
          }
        }
      }
      if (ol.burnTimer <= 0) {
        ol.burning = false;
        if (ol.life < 0) this.oilSlicks.splice(i, 1);
      }
    }
  }

  private crackVendingMachine(vm: VendingMachine): void {
    if (vm.opened) return;
    vm.opened = true;
    vm.hitFlash = 0.2;
    this.poppedVendingIds.add(vm.id);
    const cx = vm.x + vm.w / 2;
    const cy = vm.y + vm.h / 2;
    gameAudio.playCrateBreak();
    gameAudio.playJackpotChime();
    this.hitstopTimer = Math.max(this.hitstopTimer, 0.026);
    this.addWorldShake(cx, cy, 4.2, 260);
    this.spawnBurst(cx, cy, 12, '#a8e6ff', 145, 0.34, 2.5);
    this.spawnBurst(cx, cy, 8, '#ffd166', 110, 0.3, 2.2);
    const dy = vm.y + vm.h + 12;
    if (vm.theme === 'med') {
      this.spawnPickup(cx - 8, dy, 'medkit');
      this.spawnPickup(cx + 10, dy, 'shard');
      this.spawnFloat(cx, vm.y - 10, 'MED PACK!', '#6bd17b', 0.92);
    } else if (vm.theme === 'ammo') {
      this.spawnPickup(cx - 8, dy, 'ammo');
      this.spawnPickup(cx + 10, dy, 'ammo');
      this.spawnFloat(cx, vm.y - 10, 'AMMO DROP!', '#ffe066', 0.92);
    } else {
      this.spawnPickup(cx - 8, dy, 'overdrive');
      this.spawnPickup(cx + 10, dy, 'ammo');
      this.spawnFloat(cx, vm.y - 10, 'OVERDRIVE!', '#58c9b9', 0.92);
    }
    // Bonus environmental chain: sparks can electrify a nearby puddle!
    for (const pud of this.puddles) {
      if (Math.hypot(pud.x - cx, pud.y - cy) < 110 && pud.electrifiedTimer <= 0.4) {
        pud.electrifiedTimer = 5.0;
        gameAudio.playZap();
        this.spawnRing(pud.x, pud.y, pud.rx + 12, '#7ce8ff', 0.3, 2.5);
      }
    }
  }

  private updateVendingMachines(dt: number): void {
    const p = this.player;
    for (const vm of this.vendingMachines) {
      if (vm.hitFlash > 0) vm.hitFlash = Math.max(0, vm.hitFlash - dt);
      if (vm.opened) continue;
      const cx = vm.x + vm.w / 2;
      const cy = vm.y + vm.h / 2;
      if (Math.hypot(p.x - cx, p.y - cy) < 36) {
        vm.progress += dt / 0.34;
        if (vm.progress >= 1) this.crackVendingMachine(vm);
      } else {
        vm.progress = Math.max(0, vm.progress - dt * 2);
      }
    }
    this.updateLandmarks(dt);
  }

  private updateLandmarks(dt: number): void {
    if (this.escapeCooldown > 0) this.escapeCooldown = Math.max(0, this.escapeCooldown - dt);
    for (const br of this.breakerBoxes) {
      if (br.hitFlash > 0) br.hitFlash = Math.max(0, br.hitFlash - dt);
      if (br.toggleCooldown > 0) br.toggleCooldown = Math.max(0, br.toggleCooldown - dt);
    }
    for (const wb of this.workbenches) {
      if (wb.hitFlash > 0) wb.hitFlash = Math.max(0, wb.hitFlash - dt);
      if (wb.useCooldown > 0) wb.useCooldown = Math.max(0, wb.useCooldown - dt);
    }
    for (const bw of this.boardedWindows) {
      if (bw.hitFlash > 0) bw.hitFlash = Math.max(0, bw.hitFlash - dt);
      const wx = bw.x + bw.w / 2;
      const wy = bw.y + bw.h / 2;
      const nearPlayer = Math.hypot(this.player.x - wx, this.player.y - wy) < 360;
      if (!nearPlayer) continue;
      if (bw.planks > 0) {
        // Zombies outside chew through boards over time when player is nearby!
        bw.breachTick -= dt * (this.bloodMoonTimer > 0 ? 1.55 : 0.72);
        if (bw.breachTick <= 0 && this.enemies.length < 36) {
          bw.breachTick = 6.2 + Math.random() * 3.0;
          bw.planks = Math.max(0, bw.planks - 1);
          bw.hitFlash = 0.14;
          this.windowPlankStates.set(bw.id, bw.planks);
          gameAudio.playBoardHit(bw.planks === 0);
          this.spawnBurst(wx, wy, 8, '#a67449', 105, 0.3, 2.4);
          if (bw.planks === 0) {
            this.spawnFloat(wx, wy - 14, 'WINDOW BREACHED!', '#ff6b6b', 0.85);
          }
        }
      } else if (this.enemies.length < 36 && this.wave >= 1) {
        bw.spawnCooldown -= dt;
        if (bw.spawnCooldown <= 0) {
          bw.spawnCooldown = 11 + Math.random() * 4;
          this.spawnEnemy(Math.random() < 0.35 ? 'runner' : 'shambler', 0, wx, wy + 18);
          this.spawnBurst(wx, wy + 10, 6, '#7a5131', 90, 0.28, 2);
        }
      }
    }
  }

  private tryInteractNearestLandmark(): boolean {
    const p = this.player;

    let nearestContainer: LootContainer | null = null;
    let nearestContainerDistance = 48;
    for (const container of this.lootContainers) {
      if (container.opened) continue;
      const distance = Math.hypot(p.x - (container.x + container.w / 2), p.y - (container.y + container.h / 2));
      if (distance < nearestContainerDistance) {
        nearestContainerDistance = distance;
        nearestContainer = container;
      }
    }
    if (nearestContainer) {
      if (nearestContainer.progress <= 0) {
        this.searchNoise = { x: nearestContainer.x + nearestContainer.w / 2, y: nearestContainer.y + nearestContainer.h / 2, timer: 2.4 };
        gameAudio.playSearchRustle();
        this.showMapEvent('RUMMAGING — NOISE CARRIES', 1.6);
        const insideBuilding = Array.from(this.loadedChunks.values()).some((chunk) =>
          chunk.interiorZones.some(
            (zone) =>
              p.x >= zone.x - 8 &&
              p.x <= zone.x + zone.w + 8 &&
              p.y >= zone.y - 8 &&
              p.y <= zone.y + zone.h + 8
          )
        );
        if (!this.distressCuePlayed && insideBuilding && Math.random() < 0.025) {
          this.distressCuePlayed = true;
          const distressLine = gameAudio.pickTagalogLine('distress', [
            'Tatay, tulong po…',
            'May tao ba diyan? Buksan n’yo…',
            'Ma, nasaan ka…',
          ]);
          gameAudio.playTagalogLine(distressLine, 'infected', 'fil-PH', 2);
          this.showMapEvent(`MUFFLED VOICE: ${distressLine.toUpperCase()}`, 2.6);
        }
      }
      return true;
    }
    if (
      p.slots.every((weapon) => weapon !== null) &&
      this.pickups.some(
        (pickup) =>
          pickup.kind === 'weapon_drop' &&
          Math.hypot(p.x - pickup.x, p.y - pickup.y) < p.radius + 14
      )
    ) {
      return true;
    }

    // 1. Escape Grate / Rooftop Hatch teleport pair
    if (this.escapeCooldown <= 0) {
      for (const g of this.escapeGrates) {
        if (Math.hypot(p.x - g.x, p.y - g.y) < 42) {
          this.escapeCooldown = 2.6;
          this.spawnBurst(p.x, p.y, 12, '#8fa3ad', 120, 0.34, 3);
          p.x = g.targetX;
          p.y = g.targetY;
          p.invuln = Math.max(p.invuln, 0.85);
          this.camX = p.x;
          this.camY = p.y;
          gameAudio.playGrateEscape();
          this.spawnRing(p.x, p.y, 38, '#7ce8da', 0.32, 2.5);
          this.spawnBurst(p.x, p.y, 12, '#7ce8da', 120, 0.34, 2.5);
          this.spawnFloat(p.x, p.y - 20, `${g.label} ESCAPE!`, '#7ce8da', 0.92);
          return true;
        }
      }
    }

    // 2. Power Breaker Box (toggles street lighting ON / BLACKOUT)
    for (const br of this.breakerBoxes) {
      if (br.toggleCooldown > 0) continue;
      if (Math.hypot(p.x - (br.x + br.w / 2), p.y - (br.y + br.h / 2)) < 46) {
        this.togglePowerBreaker(br);
        return true;
      }
    }

    // 3. Salvage Workbench (upgrade equipped gun rarity OR craft ammo/bandage!)
    for (const wb of this.workbenches) {
      if (wb.usesLeft <= 0 || wb.useCooldown > 0) continue;
      if (Math.hypot(p.x - (wb.x + wb.w / 2), p.y - (wb.y + wb.h / 2)) < 50) {
        this.useWorkbench(wb);
        return true;
      }
    }

    // 4. Repair Boarded Window planks (+1 plank for 2 shards)
    for (const bw of this.boardedWindows) {
      if (bw.planks >= bw.maxPlanks) continue;
      if (Math.hypot(p.x - (bw.x + bw.w / 2), p.y - (bw.y + bw.h / 2)) < 48) {
        if (this.runShards >= 2) {
          this.runShards -= 2;
          bw.planks += 1;
          bw.breachTick = 6.5;
          bw.hitFlash = 0.12;
          this.windowPlankStates.set(bw.id, bw.planks);
          gameAudio.playBoardHit(false);
          this.spawnBurst(bw.x + bw.w / 2, bw.y + bw.h / 2, 6, '#c49664', 85, 0.24, 2);
          this.spawnFloat(bw.x + bw.w / 2, bw.y - 10, `BOARDED (${bw.planks}/3)`, '#e0b25c', 0.85);
        } else {
          this.spawnFloat(bw.x + bw.w / 2, bw.y - 10, 'NEED 2 SHARDS', '#e06a5e', 0.8);
        }
        return true;
      }
    }

    // 5. Crack open Vending Machine
    for (const vm of this.vendingMachines) {
      if (!vm.opened && Math.hypot(p.x - (vm.x + vm.w / 2), p.y - (vm.y + vm.h / 2)) < 46) {
        this.crackVendingMachine(vm);
        return true;
      }
    }

    return false;
  }

  private togglePowerBreaker(br: BreakerBox): void {
    br.toggleCooldown = 0.7;
    br.hitFlash = 0.18;
    this.powerOn = !this.powerOn;
    gameAudio.playBreakerToggle(this.powerOn);
    this.spawnBurst(br.x + br.w / 2, br.y + br.h / 2, 8, this.powerOn ? '#ffe066' : '#70d6ff', 110, 0.25, 2.2);
    this.showMapEvent(this.powerOn ? 'District Power Restored!' : 'Blackout Active · Lights Off');
    this.spawnFloat(
      br.x + br.w / 2,
      br.y - 12,
      this.powerOn ? 'POWER ON' : 'BLACKOUT',
      this.powerOn ? '#ffe066' : '#70d6ff',
      0.92
    );
  }

  private useWorkbench(wb: Workbench): void {
    wb.useCooldown = 0.5;
    wb.hitFlash = 0.16;
    const cx = wb.x + wb.w / 2;
    const cy = wb.y + wb.h / 2;
    const activeSlot = this.getActiveSlot();
    const spareSlot = this.player.slots.find((s, i) => s !== null && i !== this.player.activeSlot);
    const upgradeOrder: Array<'common' | 'uncommon' | 'rare' | 'epic'> = ['common', 'uncommon', 'rare', 'epic'];

    // If holding a spare gun & active gun isn't max tier, salvage the spare gun to upgrade the active weapon!
    if (activeSlot && spareSlot) {
      const curRar = activeSlot.rarity ?? 'common';
      const curIdx = upgradeOrder.indexOf(curRar);
      if (curIdx < upgradeOrder.length - 1) {
        const nextRar = upgradeOrder[curIdx + 1];
        const spareIdx = this.player.slots.indexOf(spareSlot);
        if (spareIdx !== -1) this.player.slots[spareIdx] = null;
        activeSlot.rarity = nextRar;
        wb.usesLeft -= 1;
        this.workbenchUses.set(wb.id, wb.usesLeft);
        gameAudio.playWorkbenchCraft();
        this.spawnRing(cx, cy, 42, WEAPON_RARITIES[nextRar].color, 0.35, 3);
        this.spawnBurst(cx, cy, 14, WEAPON_RARITIES[nextRar].color, 130, 0.36, 2.5);
        this.spawnFloat(cx, wb.y - 12, `UPGRADED -> ${WEAPON_RARITIES[nextRar].label.toUpperCase()}!`, WEAPON_RARITIES[nextRar].color, 0.98);
        this.emitHud(true);
        return;
      }
    }

    // Otherwise craft ammo + small medkit for 4 shards!
    if (this.runShards >= 4) {
      this.runShards -= 4;
      wb.usesLeft -= 1;
      this.workbenchUses.set(wb.id, wb.usesLeft);
      gameAudio.playWorkbenchCraft();
      this.spawnPickup(cx - 10, wb.y + wb.h + 14, 'ammo');
      this.spawnPickup(cx + 10, wb.y + wb.h + 14, 'medkit');
      this.spawnBurst(cx, cy, 10, '#e0b25c', 110, 0.3, 2.2);
      this.spawnFloat(cx, wb.y - 12, 'CRAFTED SUPPLY!', '#6bd17b', 0.9);
      this.emitHud(true);
    } else {
      this.spawnFloat(cx, wb.y - 12, 'NEED 4 SHARDS OR SPARE GUN', '#e0b25c', 0.8);
    }
  }

  private updateLootContainers(dt: number): void {
    const p = this.player;
    if (this.searchNoise) {
      this.searchNoise.timer -= dt;
      if (this.searchNoise.timer <= 0) this.searchNoise = null;
    }
    for (const lc of this.lootContainers) {
      if (lc.hitFlash > 0) lc.hitFlash = Math.max(0, lc.hitFlash - dt);
      if (lc.opened) continue;
      const cx = lc.x + lc.w / 2;
      const cy = lc.y + lc.h / 2;
      if (
        Math.hypot(p.x - cx, p.y - cy) < 46 &&
        this.heldKeys.has('KeyE') &&
        Math.hypot(p.vx, p.vy) < 44
      ) {
        lc.progress += dt / 1.15;
        if (lc.progress >= 1) this.openLootContainer(lc);
      } else {
        lc.progress = Math.max(0, lc.progress - dt * 1.5);
      }
    }
  }

  private updateCrows(dt: number): void {
    const p = this.player;
    const firedRecently = this.player.muzzleFlash > 0.05;
    for (let i = this.crows.length - 1; i >= 0; i--) {
      const cr = this.crows[i];
      cr.phase += dt;
      if (cr.state === 'perched') {
        cr.peckTimer -= dt;
        if (cr.peckTimer <= 0) {
          cr.peckTimer = 1.1 + Math.random() * 2.2;
        }
        const d = Math.hypot(p.x - cr.x, p.y - cr.y);
        if (d < 112 || (firedRecently && d < 270)) {
          cr.state = 'flying';
          const awayA = Math.atan2(cr.y - p.y, cr.x - p.x) + (Math.random() - 0.5) * 0.9;
          const spd = 165 + Math.random() * 55;
          cr.vx = Math.cos(awayA) * spd;
          cr.vy = Math.sin(awayA) * spd - 45;
          this.spawnBurst(cr.x, cr.y, 3, '#22262e', 65, 0.45, 2.2);
        }
      } else {
        cr.wingPhase += dt * 18;
        cr.x += cr.vx * dt;
        cr.y += cr.vy * dt;
        if (Math.hypot(cr.x - p.x, cr.y - p.y) > 950) {
          this.crows.splice(i, 1);
        }
      }
    }
  }

  private updateRoofFades(dt: number): void {
    const p = this.player;
    for (const chunk of this.loadedChunks.values()) {
      for (const iz of chunk.interiorZones) {
        const key = `${iz.x},${iz.y}`;
        const inside =
          p.x >= iz.x - 10 &&
          p.x <= iz.x + iz.w + 10 &&
          p.y >= iz.y - 26 &&
          p.y <= iz.y + iz.h + 18;
        const target = inside ? 0.1 : 0.92;
        const cur = this.roofAlphas.get(key) ?? 0.92;
        const next = cur + (target - cur) * Math.min(1, dt * 10);
        this.roofAlphas.set(key, next);
      }
    }
  }

  private updateVolatileBursts(dt: number): void {
    const p = this.player;
    for (let i = this.volatileBursts.length - 1; i >= 0; i--) {
      const vb = this.volatileBursts[i];
      vb.timer -= dt;
      if (vb.timer <= 0) {
        this.spawnRing(vb.x, vb.y, vb.radius, '#ff4d6d', 0.32, 3.5);
        this.spawnBurst(vb.x, vb.y, 14, '#ff4d6d', 155, 0.38, 3);
        this.spawnBurst(vb.x, vb.y, 8, '#c874ff', 110, 0.32, 2.5);
        this.addWorldShake(vb.x, vb.y, 5.5, 320);
        if (Math.hypot(p.x - vb.x, p.y - vb.y) <= vb.radius + p.radius * 0.5) {
          this.damagePlayer(16, vb.x, vb.y);
        }
        this.volatileBursts.splice(i, 1);
      }
    }
  }

  private isAmmoCriticallyLow(): boolean {
    const active = this.getActiveSlot();
    if (!active) return true;
    const pack = WEAPON_AMMO_PACKS[active.id];
    const total = active.ammo + active.reserveAmmo;
    return total <= Math.max(pack.boxReserve, Math.ceil(this.getMaxAmmoForSlot(active) * 0.9));
  }

  private spawnRevealCache(
    x: number,
    y: number,
    accent: string,
    label: string,
    duration: number,
    rare: boolean,
    onBurst: () => void
  ): void {
    gameAudio.playCacheTick(0);
    this.revealCaches.push({
      x,
      y,
      accent,
      label,
      timer: duration,
      duration,
      stage: 0,
      rare,
      onBurst,
    });
  }

  private updateRevealCaches(dt: number): void {
    for (let i = this.revealCaches.length - 1; i >= 0; i--) {
      const rc = this.revealCaches[i];
      rc.timer -= dt;
      const pct = Math.min(1, 1 - rc.timer / rc.duration);
      const nextStage = pct >= 0.68 ? 2 : pct >= 0.34 ? 1 : 0;
      if (nextStage > rc.stage) {
        rc.stage = nextStage;
        gameAudio.playCacheTick(nextStage + (rc.rare ? 1 : 0));
        this.spawnBurst(rc.x, rc.y - 4, rc.rare ? 5 : 3, rc.accent, 65 + nextStage * 22, 0.22, 2);
      }
      if (rc.timer <= 0) {
        this.revealCaches.splice(i, 1);
        gameAudio.playCacheBurst(rc.rare);
        this.spawnRing(rc.x, rc.y, rc.rare ? 92 : 64, rc.accent, 0.42, rc.rare ? 3.5 : 2.5);
        this.spawnBurst(rc.x, rc.y, rc.rare ? 22 : 12, rc.accent, 175, 0.45, rc.rare ? 3.2 : 2.4);
        this.addWorldShake(rc.x, rc.y, rc.rare ? 6.5 : 3.5, 340);
        rc.onBurst();
      }
    }
  }

  private updatePickups(dt: number): void {
    const p = this.player;
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      if (pk.kind !== 'weapon_drop') {
        pk.life -= dt;
      }
      pk.bobPhase += dt * 4.5;
      if (pk.life <= 0) {
        this.pickups.splice(i, 1);
        continue;
      }
      const d = Math.hypot(p.x - pk.x, p.y - pk.y);
      const magnetRange = pk.kind === 'weapon_drop' ? 32 : this.relics.includes('magnet_coil') ? 135 : 54;
      if (d < magnetRange && !(pk.kind === 'ammo' && !this.getActiveSlot())) {
        const pullSpd = this.relics.includes('magnet_coil') ? 280 : 185;
        pk.x += ((p.x - pk.x) / (d || 1)) * pullSpd * dt;
        pk.y += ((p.y - pk.y) / (d || 1)) * pullSpd * dt;
      }
      const containerTakesInteraction =
        pk.kind === 'weapon_drop' &&
        this.lootContainers.some(
          (container) =>
            !container.opened &&
            Math.hypot(
              container.x + container.w / 2 - p.x,
              container.y + container.h / 2 - p.y
            ) < 46
        );
      if (
        pk.kind === 'weapon_drop' &&
        p.slots.every((slot) => slot !== null) &&
        (!this.heldKeys.has('KeyE') || containerTakesInteraction)
      ) {
        continue;
      }
      if (d < p.radius + 14) {
        if (pk.kind === 'ammo') {
          const held = p.slots.filter((s): s is WeaponSlotState => s !== null);
          if (held.length === 0) continue; // Leave ammo on ground until player has a weapon!
          let addedAny = 0;
          for (const hs of held) {
            const pack = WEAPON_AMMO_PACKS[hs.id];
            const bonus = pk.amount ?? pack.boxReserve;
            const before = hs.reserveAmmo;
            hs.reserveAmmo = Math.min(this.getMaxReserveForSlot(hs), hs.reserveAmmo + bonus);
            addedAny += hs.reserveAmmo - before;
          }
          if (addedAny <= 0) continue; // Already at max reserve!
          gameAudio.playPickup('overdrive');
          this.spawnFloat(pk.x, pk.y - 10, `+${addedAny} AMMO`, '#f0c858', 0.92);
        } else if (pk.kind === 'weapon_drop') {
          const wId: WeaponId = pk.weaponId ?? pickScavengeWeaponId(this.wave);
          const rar: WeaponRarity = pk.rarity ?? 'common';
          const rDef = WEAPON_RARITIES[rar];
          const rLabel = rar !== 'common' ? `${rDef.label.toUpperCase()} ` : '';
          const pack = WEAPON_AMMO_PACKS[wId];
          const existingIdx = p.slots.findIndex((s) => s && s.id === wId);
          if (existingIdx !== -1) {
            const hs = p.slots[existingIdx]!;
            const rarityOrder: Record<WeaponRarity, number> = { common: 0, uncommon: 1, rare: 2, epic: 3 };
            let upgraded = false;
            if (rarityOrder[rar] > rarityOrder[hs.rarity ?? 'common']) {
              hs.rarity = rar;
              hs.ammo = Math.max(hs.ammo, this.getMaxAmmoForSlot(hs));
              upgraded = true;
            }
            const before = hs.reserveAmmo;
            hs.reserveAmmo = Math.min(
              this.getMaxReserveForSlot(hs),
              hs.reserveAmmo + pack.boxReserve
            );
            gameAudio.playPickup('overdrive');
            this.spawnFloat(
              pk.x,
              pk.y - 12,
              upgraded
                ? `${rLabel}${WEAPONS[wId].name.toUpperCase()} UP!`
                : `+${Math.max(0, hs.reserveAmmo - before)} ${WEAPONS[wId].name.toUpperCase()} AMMO`,
              upgraded ? rDef.color : '#f0c858',
              0.92
            );
          } else if (!p.slots[0]) {
            const newSlot = this.createWeaponSlot(wId, 1, rar);
            p.slots[0] = newSlot;
            p.activeSlot = 0;
            gameAudio.playWeaponSwap();
            this.spawnFloat(pk.x, pk.y - 14, `FOUND ${rLabel}${WEAPONS[wId].name.toUpperCase()}!`, rDef.color, 1.0);
            if (rar === 'rare' || rar === 'epic') {
              const lootLine = gameAudio.pickTagalogLine('loot', [
                'Paldo! Ayos ’to!',
                'Swerte, may magandang gamit!',
                'Ayan, mabubuhay pa!',
              ]);
              if (gameAudio.playTagalogLine(lootLine, 'survivor', 'fil-PH', 2)) {
                this.showMapEvent(`SURVIVOR: ${lootLine.toUpperCase()}`, 1.9);
              }
            }
          } else if (!p.slots[1]) {
            const newSlot = this.createWeaponSlot(wId, 1, rar);
            p.slots[1] = newSlot;
            p.activeSlot = 1;
            gameAudio.playWeaponSwap();
            this.spawnFloat(pk.x, pk.y - 14, `FOUND ${rLabel}${WEAPONS[wId].name.toUpperCase()}!`, rDef.color, 1.0);
            if (rar === 'rare' || rar === 'epic') {
              const lootLine = gameAudio.pickTagalogLine('loot', [
                'Paldo! Ayos ’to!',
                'Swerte, may magandang gamit!',
                'Ayan, mabubuhay pa!',
              ]);
              if (gameAudio.playTagalogLine(lootLine, 'survivor', 'fil-PH', 2)) {
                this.showMapEvent(`SURVIVOR: ${lootLine.toUpperCase()}`, 1.9);
              }
            }
          } else {
            const cur = p.slots[p.activeSlot]!;
            const prevId = cur.id;
            const prevRarity = cur.rarity ?? 'common';
            p.slots[p.activeSlot] = this.createWeaponSlot(wId, 1, rar);
            gameAudio.playWeaponSwap();
            this.spawnFloat(pk.x, pk.y - 14, `EQUIPPED ${rLabel}${WEAPONS[wId].name.toUpperCase()}`, rDef.color, 0.95);
            this.spawnPickup(pk.x + 28, pk.y + 8, 'weapon_drop', prevId, undefined, prevRarity);
          }
          this.emitHud(true);
        } else if (pk.kind === 'medkit') {
          gameAudio.playPickup('medkit');
          p.hp = Math.min(p.maxHp, p.hp + 30);
          this.spawnFloat(pk.x, pk.y - 10, '+30 HP', '#6bd17b', 1.0);
        } else if (pk.kind === 'overdrive') {
          gameAudio.playPickup('overdrive');
          p.overdriveTimer = 5.5;
          const slot = this.getActiveSlot();
          if (slot) {
            const needed = Math.max(0, this.getMaxAmmoForSlot(slot) - slot.ammo);
            const load = Math.min(needed, slot.reserveAmmo);
            slot.ammo += load;
            slot.reserveAmmo -= load;
            slot.reloadTimer = 0;
          }
          this.spawnFloat(pk.x, pk.y - 10, 'OVERDRIVE!', '#ffd166', 1.05);
        } else if (pk.kind === 'molotov') {
          gameAudio.playPickup('overdrive');
          p.molotovs = Math.min(p.maxMolotovs, p.molotovs + 1);
          this.spawnFloat(pk.x, pk.y - 10, '+1 MOLOTOV', '#ff8a4c', 0.95);
        } else if (pk.kind === 'shard') {
          gameAudio.playShardPickup();
          const gain = this.computeShardGain(6);
          this.runShards += gain;
          this.spawnFloat(pk.x, pk.y - 10, `+${gain} SHARDS`, '#ffd166', 0.92);
        } else {
          gameAudio.playPickup('relic');
          this.addScore(500);
          this.spawnFloat(pk.x, pk.y - 10, '+500 RELIC', '#45c4b0', 1.05);
        }
        this.spawnRing(pk.x, pk.y, 32, '#fff1c2', 0.24, 2);
        this.pickups.splice(i, 1);
      }
    }
  }

  private addScore(points: number): void {
    this.score += points;
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      this.isNewBest = true;
    }
  }

  private withChunkDecalCtx(wx: number, wy: number, draw: (ctx: CanvasRenderingContext2D, lx: number, ly: number) => void): void {
    const { cx, cy } = worldToChunkCoords(wx, wy);
    const key = getChunkKey(cx, cy);
    const canvas = this.getChunkDecalForRun(key, true);
    if (!canvas) return;
    const dCtx = canvas.getContext('2d');
    if (!dCtx) return;
    draw(dCtx, wx - cx * CHUNK_W, wy - cy * CHUNK_H);
  }

  private paintDecal(x: number, y: number, w: number, h: number, color: string, alpha: number): void {
    this.withChunkDecalCtx(x, y, (dCtx, lx, ly) => {
      dCtx.save();
      dCtx.globalAlpha = alpha;
      dCtx.fillStyle = color;
      dCtx.fillRect(Math.round(lx - w / 2), Math.round(ly - h / 2), w, h);
      dCtx.fillRect(
        Math.round(lx - w * 0.35 + (Math.random() - 0.5) * 6),
        Math.round(ly - h * 0.6),
        Math.max(2, w - 4),
        Math.max(2, h - 2)
      );
      dCtx.restore();
    });
  }

  private paintScorchDecal(x: number, y: number, radius: number): void {
    this.withChunkDecalCtx(x, y, (dCtx, lx, ly) => {
      dCtx.save();
      dCtx.globalAlpha = 0.44;
      dCtx.fillStyle = '#121116';
      dCtx.beginPath();
      dCtx.arc(lx, ly, Math.max(1, radius), 0, Math.PI * 2);
      dCtx.fill();
      dCtx.fillStyle = '#2b201c';
      dCtx.beginPath();
      dCtx.arc(lx, ly, Math.max(1, radius * 0.65), 0, Math.PI * 2);
      dCtx.fill();
      dCtx.restore();
    });
  }

  private paintWallSplatter(x: number, y: number, dirX: number, dirY: number, color: string): void {
    const reach = 58;
    const hitPoints: Array<{ hx: number; hy: number }> = [];
    for (const obs of this.loadedSolidRects) {
      const cx = Math.max(obs.x, Math.min(obs.x + obs.w, x + dirX * 18));
      const cy = Math.max(obs.y, Math.min(obs.y + obs.h, y + dirY * 18));
      if (Math.hypot(x - cx, y - cy) < reach) {
        hitPoints.push({ hx: cx, hy: cy });
        if (hitPoints.length >= 2) break;
      }
    }
    if (hitPoints.length === 0) return;
    for (const pt of hitPoints) {
      this.withChunkDecalCtx(pt.hx, pt.hy, (dCtx, lx, ly) => {
        dCtx.save();
        dCtx.globalAlpha = 0.56;
        dCtx.fillStyle = color;
        dCtx.fillRect(Math.round(lx - 7), Math.round(ly - 6), 14, 10);
        dCtx.globalAlpha = 0.42;
        dCtx.fillStyle = '#361217';
        for (let i = 0; i < 4; i++) {
          const dx = (Math.random() - 0.5) * 18;
          const dy = Math.random() * 12;
          dCtx.fillRect(Math.round(lx + dx), Math.round(ly + dy), 3, 2 + Math.floor(Math.random() * 6));
        }
        dCtx.restore();
      });
    }
  }

  private spawnSeveredLimb(e: Enemy, dirX: number, dirY: number, shape: 'arm' | 'leg'): void {
    const sleeveMap: Record<ZombieOutfit, string> = {
      civilian: '#594b45',
      worker: '#e66c2c',
      businessman: '#343a4c',
      police: '#2e4a7d',
      medic: '#d8e4ed',
      chef: '#e8ecf2',
      hazmat: '#e3d034',
      punk: '#282633',
      firefighter: '#34363d',
      hiker: '#3b6647',
    };
    const sleeve = e.kind === 'shambler' || e.kind === 'runner' ? sleeveMap[e.outfit] : '#5a6357';
    const perpX = -dirY;
    const perpY = dirX;
    const side = Math.random() < 0.5 ? -1 : 1;
    const spd = 145 + Math.random() * 85;
    if (this.gibs.length >= 64) this.gibs.shift();
    this.gibs.push({
      x: e.x + perpX * side * 6,
      y: e.y + perpY * side * 4,
      z: 9,
      vx: dirX * spd + perpX * side * (45 + Math.random() * 45),
      vy: dirY * spd + perpY * side * (45 + Math.random() * 45),
      vz: 145 + Math.random() * 65,
      size: shape === 'leg' ? 8 : 7,
      color: '#769a68',
      stainColor: '#6e1920',
      life: 3.4,
      shape,
      angle: Math.random() * Math.PI * 2,
      vAngle: (Math.random() < 0.5 ? -1 : 1) * (10 + Math.random() * 9),
      boneColor: '#ebe3cf',
      sleeveColor: shape === 'leg' ? '#2c3447' : sleeve,
    });
    // Accompany with smaller flesh & bone chunks flying in the blast cone
    this.spawnGibs(e.x, e.y, 4, '#7d2029', '#5c1f25', 180, dirX, dirY);
  }

  private spawnGibs(
    x: number,
    y: number,
    count: number,
    color: string,
    stainColor: string,
    speed: number,
    dirX = 0,
    dirY = 0
  ): void {
    for (let i = 0; i < count; i++) {
      if (this.gibs.length >= 64) this.gibs.shift();
      const a = Math.random() * Math.PI * 2;
      const spd = speed * (0.35 + Math.random() * 0.75);
      this.gibs.push({
        x,
        y,
        z: 5 + Math.random() * 6,
        vx: Math.cos(a) * spd + dirX * 95,
        vy: Math.sin(a) * spd + dirY * 95,
        vz: 95 + Math.random() * 90,
        size: 3 + Math.floor(Math.random() * 2),
        color,
        stainColor,
        life: 0.9 + Math.random() * 0.55,
      });
    }
  }

  private spawnBurst(x: number, y: number, count: number, color: string, speed: number, life: number, size: number): void {
    const maxParticles = 220;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = speed * (0.35 + Math.random() * 0.85);
      const pt = {
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: size * (0.7 + Math.random() * 0.6),
        color,
        life: life * (0.65 + Math.random() * 0.55),
        maxLife: life,
        drag: 0.08,
      };
      if (this.particles.length >= maxParticles) {
        this.particles[this.particleCursor] = pt;
        this.particleCursor = (this.particleCursor + 1) % maxParticles;
      } else {
        this.particles.push(pt);
      }
    }
  }

  private spawnRing(x: number, y: number, maxRadius: number, color: string, maxLife: number, lineWidth: number): void {
    this.rings.push({ x, y, radius: 6, maxRadius, color, life: maxLife, maxLife, lineWidth });
  }

  private spawnFloat(x: number, y: number, text: string, color: string, scale = 1): void {
    if (this.floats.length > 26) this.floats.shift();
    this.floats.push({ x, y, vy: -34, text, color, life: 0.72, maxLife: 0.72, scale });
  }

  private addShake(mag: number, kickX = 0, kickY = 0): void {
    this.shakeMag = Math.min(16, Math.max(this.shakeMag, mag));
    this.shakeKickX = Math.max(-10, Math.min(10, this.shakeKickX + kickX));
    this.shakeKickY = Math.max(-10, Math.min(10, this.shakeKickY + kickY));
  }

  private addWorldShake(x: number, y: number, maxMag: number, falloffDist: number): void {
    const d = Math.hypot(this.player.x - x, this.player.y - y);
    if (d >= falloffDist) return;
    const t = Math.pow(1 - d / falloffDist, 1.35);
    const kickMag = maxMag * t * 0.45;
    const a = Math.atan2(this.player.y - y, this.player.x - x);
    this.addShake(maxMag * t, Math.cos(a) * kickMag, Math.sin(a) * kickMag);
  }

  private updateShake(dt: number): void {
    if (this.shakeMag > 0.1) {
      this.shakeX = (Math.random() - 0.5) * 2 * this.shakeMag + this.shakeKickX;
      this.shakeY = (Math.random() - 0.5) * 2 * this.shakeMag + this.shakeKickY;
      this.shakeMag *= Math.pow(0.0018, dt);
    } else {
      this.shakeMag = 0;
      this.shakeX = this.shakeKickX;
      this.shakeY = this.shakeKickY;
    }
    this.shakeKickX *= Math.pow(0.0008, dt);
    this.shakeKickY *= Math.pow(0.0008, dt);
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        swapAndPop(this.particles, i);
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= Math.pow(pt.drag, dt);
      pt.vy *= Math.pow(pt.drag, dt);
    }
  }

  private updateGibs(dt: number): void {
    for (let i = this.gibs.length - 1; i >= 0; i--) {
      const g = this.gibs[i];
      g.life -= dt;
      if (g.life <= 0) {
        this.paintDecal(g.x, g.y, g.size + 1, g.size - 1, g.stainColor, 0.72);
        this.gibs.splice(i, 1);
        continue;
      }
      if (g.z > 0 || Math.abs(g.vz) > 4 || Math.abs(g.vx) > 6 || Math.abs(g.vy) > 6) {
        g.x += g.vx * dt;
        g.y += g.vy * dt;
        if (g.angle !== undefined && g.vAngle !== undefined) {
          g.angle += g.vAngle * dt;
        }
        g.vz -= 510 * dt;
        g.z += g.vz * dt;
        // Mid-air arterial blood droplets from flying severed limbs
        if (g.shape && g.z > 2 && Math.random() < 0.35) {
          this.paintDecal(g.x, g.y, 3, 2, '#6e1920', 0.25);
        }
        if (g.z < 0) {
          g.z = 0;
          g.vz = -g.vz * 0.42;
          g.vx *= 0.6;
          g.vy *= 0.6;
          if (g.vAngle !== undefined) g.vAngle *= 0.52;
          this.paintDecal(g.x, g.y, g.size + 3, g.size, g.stainColor, 0.46);
        } else if (g.z === 0) {
          g.vx *= Math.pow(0.05, dt);
          g.vy *= Math.pow(0.05, dt);
        }
      }
    }
  }

  private updateShells(dt: number): void {
    for (let i = this.shells.length - 1; i >= 0; i--) {
      const s = this.shells[i];
      s.life -= dt;
      if (s.life <= 0) {
        this.shells.splice(i, 1);
        continue;
      }
      if (s.z > 0 || Math.abs(s.vz) > 4) {
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vz -= 420 * dt;
        s.z += s.vz * dt;
        if (s.z < 0) {
          s.z = 0;
          s.vz = -s.vz * 0.42;
          s.vx *= 0.55;
          s.vy *= 0.55;
        }
      }
    }
  }

  private updateRings(dt: number): void {
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      if (r.life <= 0) {
        this.rings.splice(i, 1);
        continue;
      }
      const t = 1 - r.life / r.maxLife;
      r.radius = r.maxRadius * (1 - Math.pow(1 - t, 3));
    }
  }

  private updateFloats(dt: number): void {
    for (let i = this.floats.length - 1; i >= 0; i--) {
      const f = this.floats[i];
      f.life -= dt;
      f.y += f.vy * dt;
      f.vy *= Math.pow(0.2, dt);
      if (f.life <= 0) this.floats.splice(i, 1);
    }
  }

  private updateGhosts(dt: number): void {
    for (let i = this.ghosts.length - 1; i >= 0; i--) {
      this.ghosts[i].life -= dt;
      if (this.ghosts[i].life <= 0) this.ghosts.splice(i, 1);
    }
  }

  private updateTurretsAndMines(dt: number): void {
    // Auto-Turrets track & shoot nearest zombie
    for (let i = this.turrets.length - 1; i >= 0; i--) {
      const t = this.turrets[i];
      t.life -= dt;
      t.muzzleFlash = Math.max(0, t.muzzleFlash - dt);
      t.fireTimer = Math.max(0, t.fireTimer - dt);
      if (t.life <= 0 || t.hp <= 0) {
        this.spawnBurst(t.x, t.y, 10, '#707d9c', 110, 0.35, 2.5);
        this.turrets.splice(i, 1);
        continue;
      }
      let target: Enemy | null = null;
      let bestD = 250;
      for (const e of this.enemies) {
        const d = Math.hypot(e.x - t.x, e.y - t.y);
        if (d < bestD) {
          bestD = d;
          target = e;
        }
      }
      if (target) {
        t.angle = Math.atan2(target.y - t.y, target.x - t.x);
        if (t.fireTimer <= 0) {
          t.fireTimer = 0.24;
          t.muzzleFlash = 0.06;
          gameAudio.playTurretShot();
          const mx = t.x + Math.cos(t.angle) * 12;
          const my = t.y + Math.sin(t.angle) * 12;
          this.projectiles.push({
            x: mx,
            y: my,
            prevX: mx,
            prevY: my,
            vx: Math.cos(t.angle) * 560,
            vy: Math.sin(t.angle) * 560,
            radius: 3,
            damage: 16 + this.wave * 2,
            life: 0.65,
            maxLife: 0.65,
            color: '#7ce8da',
            knockback: 45,
            pierceLeft: 0,
            bouncesLeft: 0,
            hitIds: new Set(),
          });
        }
      }
    }

    // Proximity Mines arm & detonate on enemy proximity
    for (let i = this.mines.length - 1; i >= 0; i--) {
      const m = this.mines[i];
      m.life -= dt;
      if (m.life <= 0) {
        this.mines.splice(i, 1);
        continue;
      }
      if (!m.armed) {
        m.armTimer -= dt;
        if (m.armTimer <= 0) {
          m.armed = true;
          gameAudio.playMineBeep();
        }
        continue;
      }
      m.beepTimer -= dt;
      if (m.beepTimer <= 0) {
        m.beepTimer = 1.6;
      }
      let triggered = false;
      for (const e of this.enemies) {
        if (Math.hypot(e.x - m.x, e.y - m.y) < 34 + e.radius) {
          triggered = true;
          break;
        }
      }
      if (triggered) {
        this.mines.splice(i, 1);
        this.triggerExplosion(m.x, m.y, 102, 138 + this.wave * 8, '#ff5263', false);
      }
    }
  }

  private resolveArenaBounds(_body: { x: number; y: number; radius: number }, _clampInside: boolean): void {
    // Infinite chunk world: entities are only blocked by chunk walls & interior cover
  }

  private resolveCircleRect(body: { x: number; y: number; radius: number }, rect: RectObstacle): void {
    const cx = Math.max(rect.x, Math.min(body.x, rect.x + rect.w));
    const cy = Math.max(rect.y, Math.min(body.y, rect.y + rect.h));
    const dx = body.x - cx;
    const dy = body.y - cy;
    const distSq = dx * dx + dy * dy;
    if (distSq < body.radius * body.radius) {
      const dist = Math.sqrt(distSq);
      if (dist > 0.001) {
        body.x += (dx / dist) * (body.radius - dist);
        body.y += (dy / dist) * (body.radius - dist);
      } else {
        body.y = rect.y - body.radius;
      }
    }
  }

  private segmentCircleHit(x1: number, y1: number, x2: number, y2: number, cx: number, cy: number, r: number): boolean {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    let t = 0;
    if (lenSq > 0.0001) t = Math.max(0, Math.min(1, ((cx - x1) * dx + (cy - y1) * dy) / lenSq));
    const px = x1 + t * dx;
    const py = y1 + t * dy;
    return (px - cx) * (px - cx) + (py - cy) * (py - cy) <= r * r;
  }

  // ---- Crisp Pixel-Art Rendering Pipeline ----

  private render(): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.imageSmoothingEnabled = false;

    const mapDef = MAP_DEFS[this.mapId];
    ctx.fillStyle = mapDef.voidColor;
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    const ox = this.viewW / 2 - this.camX * this.renderScale + this.shakeX;
    const oy = this.viewH / 2 - this.camY * this.renderScale + this.shakeY;

    ctx.save();
    ctx.translate(Math.round(ox), Math.round(oy));
    ctx.scale(this.renderScale, this.renderScale);

    // 1. Infinite expanding chunk terrain & per-chunk decal canvases (strictly viewport-culled!)
    const visMinX = this.camX - this.viewW / (2 * this.renderScale) - 48;
    const visMaxX = this.camX + this.viewW / (2 * this.renderScale) + 48;
    const visMinY = this.camY - this.viewH / (2 * this.renderScale) - 48;
    const visMaxY = this.camY + this.viewH / (2 * this.renderScale) + 48;

    const waterFrame = Math.floor(this.worldTime * 2.2) % 2;
    let activeSubOrigin: { x: number; y: number } | null = null;
    for (const chunk of this.loadedChunks.values()) {
      if (
        chunk.originX + CHUNK_W < visMinX ||
        chunk.originX > visMaxX ||
        chunk.originY + CHUNK_H < visMinY ||
        chunk.originY > visMaxY
      ) {
        continue;
      }
      ctx.drawImage(
        getChunkCanvas(this.worldSeed, chunk, REGION_BIOME_POOLS[this.currentRegion]),
        chunk.originX,
        chunk.originY
      );
      const decal = this.getChunkDecalForRun(chunk.key, false);
      if (decal) {
        ctx.drawImage(decal, chunk.originX, chunk.originY, CHUNK_W, CHUNK_H);
      }
      if (chunk.hasFountain) {
        ctx.drawImage(
          this.bank.fountainWaterFrames[waterFrame],
          chunk.originX + CHUNK_W / 2 - 40,
          chunk.originY + CHUNK_H / 2 - 40
        );
      }
      if (chunk.hasSubwayTrack && !activeSubOrigin) {
        activeSubOrigin = { x: chunk.originX, y: chunk.originY };
      }
    }

    // 2. Fountain Pulse telegraph on player's current Town Square chunk
    const pCoords = worldToChunkCoords(this.player.x, this.player.y);
    const pChunk = this.loadedChunks.get(getChunkKey(pCoords.cx, pCoords.cy));
    if (this.fountainChargeTimer > 0 && pChunk?.hasFountain) {
      const pct = Math.max(0, Math.min(1, 1 - this.fountainChargeTimer / 1.8));
      ctx.strokeStyle = '#7ce8da';
      ctx.lineWidth = 2.5;
      ctx.globalAlpha = 0.35 + pct * 0.55;
      ctx.beginPath();
      ctx.arc(pChunk.originX + CHUNK_W / 2, pChunk.originY + CHUNK_H / 2, Math.max(0.5, 48 + pct * 96), 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // 2b. Subway Train Rush danger stripes & rushing train
    if (this.train.phase !== 'idle' && activeSubOrigin) {
      const trackTop = activeSubOrigin.y + CHUNK_H / 2 - 76;
      const laneY = this.train.lane === 0 ? trackTop + 14 : trackTop + 94;
      const laneH = 44;
      if (this.train.phase === 'warning') {
        const blink = Math.floor(this.worldTime * 10) % 2 === 0;
        ctx.fillStyle = blink ? 'rgba(255, 92, 64, 0.36)' : 'rgba(255, 209, 102, 0.16)';
        ctx.fillRect(activeSubOrigin.x, laneY, CHUNK_W, laneH);
        ctx.fillStyle = '#ffd166';
        for (let sx = activeSubOrigin.x + 12; sx < activeSubOrigin.x + CHUNK_W - 20; sx += 56) {
          ctx.fillRect(sx, laneY + laneH / 2 - 2, 22, 4);
        }
      } else if (this.train.phase === 'rush') {
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(this.train.x - 2, laneY + 4, this.train.len + 4, laneH - 2);
        ctx.fillStyle = '#283245';
        ctx.fillRect(this.train.x, laneY + 2, this.train.len, laneH - 4);
        ctx.fillStyle = '#f5a623';
        ctx.fillRect(this.train.x, laneY + 10, this.train.len, 4);
        ctx.fillRect(this.train.x, laneY + laneH - 14, this.train.len, 4);
        ctx.fillStyle = '#fff0a3';
        for (let wx = 18; wx < this.train.len - 22; wx += 34) {
          ctx.fillRect(this.train.x + wx, laneY + 16, 20, laneH - 32);
        }
        const headX = this.train.lane === 0 ? this.train.x : this.train.x + this.train.len;
        ctx.fillStyle = 'rgba(255, 240, 170, 0.28)';
        ctx.beginPath();
        ctx.arc(headX, laneY + laneH / 2, 46, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 2b2. Subway Electrified Live Rails
    if (this.liveRailActive && this.train.phase === 'idle' && activeSubOrigin) {
      const trackTop = activeSubOrigin.y + CHUNK_H / 2 - 76;
      const railsY = [trackTop + 23, trackTop + 47, trackTop + 103, trackTop + 127];
      ctx.save();
      for (const ry of railsY) {
        ctx.fillStyle = 'rgba(103, 232, 249, 0.35)';
        ctx.fillRect(activeSubOrigin.x, ry - 4, CHUNK_W, 9);
        ctx.fillStyle = Math.floor(this.worldTime * 22) % 2 === 0 ? '#67e8f9' : '#fef08a';
        for (let ax = activeSubOrigin.x + 14; ax < activeSubOrigin.x + CHUNK_W - 14; ax += 48) {
          const jitter = Math.sin(this.worldTime * 35 + ax * 0.13) * 3;
          ctx.fillRect(Math.round(ax + jitter), ry - 2, 18, 4);
        }
      }
      ctx.restore();
    }

    // 2b2b. Reflective Rain Puddles (shimmer in lightning & crackle when electrified!)
    for (const pud of this.puddles) {
      const elec = pud.electrifiedTimer > 0;
      const wetBoost = this.weatherKind === 'rain' || this.weatherKind === 'storm' || this.weatherKind === 'acid' ? 0.42 : 0.22;
      const lit = this.lightningFlash > 0.1 ? this.lightningFlash * 0.48 : 0;
      ctx.save();
      ctx.fillStyle = elec
        ? `rgba(102, 232, 255, ${0.42 + Math.sin(this.worldTime * 28) * 0.14})`
        : this.weatherKind === 'acid'
          ? `rgba(130, 210, 68, ${wetBoost})`
          : `rgba(128, 178, 224, ${wetBoost + lit})`;
      ctx.beginPath();
      ctx.ellipse(pud.x, pud.y, pud.rx, pud.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      if (elec) {
        ctx.strokeStyle = Math.floor(this.worldTime * 20) % 2 === 0 ? '#ffffff' : '#67e8f9';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(pud.x - pud.rx * 0.6, pud.y + (Math.random() - 0.5) * 6);
        ctx.lineTo(pud.x, pud.y + (Math.random() - 0.5) * 10);
        ctx.lineTo(pud.x + pud.rx * 0.6, pud.y + (Math.random() - 0.5) * 6);
        ctx.stroke();
      } else if (lit > 0.08) {
        ctx.strokeStyle = 'rgba(230, 245, 255, 0.75)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(pud.x, pud.y, pud.rx * 0.72, pud.ry * 0.6, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 2b2b2. Flammable Oil Slicks (iridescent unlit sheen or roaring chain-fire!)
    for (const ol of this.oilSlicks) {
      if (ol.x + ol.rx < visMinX - 20 || ol.x - ol.rx > visMaxX + 20 || ol.y + ol.ry < visMinY - 20 || ol.y - ol.ry > visMaxY + 20) continue;
      ctx.save();
      if (ol.burning) {
        const flick = 0.85 + Math.sin(this.worldTime * 22 + ol.x) * 0.15;
        ctx.fillStyle = 'rgba(26, 18, 16, 0.72)';
        ctx.beginPath();
        ctx.ellipse(ol.x, ol.y, ol.rx, ol.ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(255, 96, 36, ${0.58 * flick})`;
        ctx.beginPath();
        ctx.ellipse(ol.x, ol.y - 1, ol.rx * 0.92, ol.ry * 0.85, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(255, 214, 92, ${0.65 * flick})`;
        ctx.beginPath();
        ctx.ellipse(ol.x + Math.sin(this.worldTime * 14 + ol.y) * 3, ol.y - 2, ol.rx * 0.56, ol.ry * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(12, 13, 18, 0.78)';
        ctx.beginPath();
        ctx.ellipse(ol.x, ol.y, ol.rx, ol.ry, 0, 0, Math.PI * 2);
        ctx.fill();
        // Subtle iridescent violet/teal fuel sheen
        ctx.strokeStyle = 'rgba(116, 98, 168, 0.44)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(ol.x - 2, ol.y - 1, ol.rx * 0.72, ol.ry * 0.62, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(72, 162, 154, 0.34)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(ol.x + 3, ol.y + 1, ol.rx * 0.42, ol.ry * 0.36, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 2b2c. Timed Holdout Radio Flare / Vault Beacons
    for (const h of this.holdouts) {
      if (h.completed) continue;
      const pulse = 0.55 + Math.sin(this.worldTime * 5) * 0.25;
      ctx.save();
      ctx.strokeStyle = h.active ? '#ffd166' : `rgba(224, 178, 92, ${pulse})`;
      ctx.lineWidth = h.active ? 3 : 2;
      ctx.setLineDash(h.active ? [] : [6, 6]);
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      if (h.active) {
        ctx.strokeStyle = '#7ce8da';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius + 5, -Math.PI / 2, -Math.PI / 2 + (h.progress / h.duration) * Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#2b2d30';
      ctx.fillRect(h.x - 8, h.y - 8, 16, 16);
      ctx.fillStyle = h.active ? '#7ce8da' : '#e0b25c';
      ctx.fillRect(h.x - 4, h.y - 4, 8, 8);
      ctx.font = 'bold 7px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff0b8';
      ctx.fillText(h.active ? `${Math.ceil(h.duration - h.progress)}s` : h.label, h.x, h.y - 14);
      ctx.restore();
    }

    // 2b2d. Alarm Cars (intact & wrecked vehicles — shoot to trigger alarm & explosion!)
    for (const car of this.alarmCars) {
      if (car.exploded) continue;
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.44)';
      ctx.fillRect(Math.round(car.x + 3), Math.round(car.y + 5), car.w, car.h);
      ctx.fillStyle = '#14171a';
      ctx.fillRect(Math.round(car.x - 1), Math.round(car.y - 1), car.w + 2, car.h + 2);
      ctx.fillStyle = car.hitFlash > 0 ? '#ffe6a3' : car.color;
      ctx.fillRect(Math.round(car.x), Math.round(car.y), car.w, car.h);
      // Windshield & rear glass
      ctx.fillStyle = car.wrecked ? '#292e33' : '#7ea2b8';
      ctx.fillRect(Math.round(car.x + 12), Math.round(car.y + 4), 14, car.h - 8);
      ctx.fillRect(Math.round(car.x + car.w - 20), Math.round(car.y + 5), 9, car.h - 10);
      // Roof highlight
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(Math.round(car.x + 26), Math.round(car.y + 5), 14, car.h - 10);
      // Blinking alarm headlights!
      if (car.alarmTimer > 0 && Math.floor(this.worldTime * 12) % 2 === 0) {
        ctx.fillStyle = '#fff5b8';
        ctx.beginPath();
        ctx.arc(car.x + car.w + 6, car.y + 6, 12, 0, Math.PI * 2);
        ctx.arc(car.x + car.w + 6, car.y + car.h - 6, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 92, 64, 0.72)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(car.x + car.w / 2, car.y + car.h / 2, 42 + ((this.worldTime * 90) % 36), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 2b2e. Tossed Decoy Flares
    for (const fl of this.decoyFlares) {
      ctx.save();
      ctx.fillStyle = 'rgba(255, 72, 72, 0.25)';
      ctx.beginPath();
      ctx.arc(fl.x, fl.y, 32 + Math.sin(this.worldTime * 16) * 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#201818';
      ctx.fillRect(Math.round(fl.x - 4), Math.round(fl.y - fl.z - 2), 8, 4);
      ctx.fillStyle = Math.floor(this.worldTime * 22) % 2 === 0 ? '#ffffff' : '#ff4d5a';
      ctx.fillRect(Math.round(fl.x + 2), Math.round(fl.y - fl.z - 3), 4, 6);
      ctx.restore();
    }

    // 2b3. Cemetery Grabbing Grave Hands
    for (const gh of this.graveHands) {
      if (gh.phase === 'idle') {
        ctx.fillStyle = 'rgba(20, 28, 26, 0.6)';
        ctx.beginPath();
        ctx.ellipse(gh.x, gh.y, 13, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#3f574b';
        ctx.fillRect(Math.round(gh.x - 8), Math.round(gh.y - 2), 16, 3);
      } else if (gh.phase === 'telegraph') {
        const pulse = Math.sin(this.worldTime * 18) * 0.25 + 0.55;
        ctx.strokeStyle = `rgba(160, 238, 224, ${pulse})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(gh.x, gh.y, 20, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#9bb5a9';
        ctx.fillRect(Math.round(gh.x - 4), Math.round(gh.y - 3), 3, 5);
        ctx.fillRect(Math.round(gh.x + 2), Math.round(gh.y - 4), 3, 6);
      } else {
        // Reaching skeletal pale hands!
        ctx.fillStyle = 'rgba(124, 232, 218, 0.22)';
        ctx.beginPath();
        ctx.arc(gh.x, gh.y, 24, 0, Math.PI * 2);
        ctx.fill();
        const wobble = Math.sin(this.worldTime * 20) * 2;
        ctx.fillStyle = '#d9e3dd';
        ctx.fillRect(Math.round(gh.x - 9), Math.round(gh.y - 12 + wobble), 4, 14);
        ctx.fillRect(Math.round(gh.x - 2), Math.round(gh.y - 15 - wobble), 4, 16);
        ctx.fillRect(Math.round(gh.x + 5), Math.round(gh.y - 11 + wobble), 4, 13);
        ctx.fillStyle = '#7cd1c8';
        ctx.fillRect(Math.round(gh.x - 9), Math.round(gh.y - 13 + wobble), 4, 2);
        ctx.fillRect(Math.round(gh.x - 2), Math.round(gh.y - 16 - wobble), 4, 2);
        ctx.fillRect(Math.round(gh.x + 5), Math.round(gh.y - 12 + wobble), 4, 2);
      }
    }

    // 2c. Rooftop Supply Drops (Rooftop quadrant)
    for (const sd of this.supplyDrops) {
      if (sd.timer > 0) {
        const pct = Math.max(0, Math.min(1, 1 - sd.timer / 2.2));
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sd.x, sd.y, Math.max(0.5, 38 - pct * 22), 0, Math.PI * 2);
        ctx.stroke();
        const dropY = sd.y - (sd.timer / 2.2) * 140;
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.beginPath();
        ctx.ellipse(sd.x, sd.y + 4, 8 + pct * 6, 4 + pct * 2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.drawImage(this.bank.crate, Math.round(sd.x - 10), Math.round(dropY - 12), 20, 20);
        ctx.fillStyle = '#eef0f6';
        ctx.fillRect(Math.round(sd.x - 14), Math.round(dropY - 30), 28, 10);
        ctx.fillStyle = '#e04f3e';
        ctx.fillRect(Math.round(sd.x - 6), Math.round(dropY - 30), 12, 10);
      } else {
        ctx.fillStyle = `rgba(255, 209, 102, ${0.26 + Math.sin(this.worldTime * 8) * 0.12})`;
        ctx.beginPath();
        ctx.arc(sd.x, sd.y, 19, 0, Math.PI * 2);
        ctx.fill();
        ctx.drawImage(this.bank.crate, Math.round(sd.x - 11), Math.round(sd.y - 11), 22, 22);
      }
    }

    // 3. Spawn warning indicators & deployed gadgets (Auto-Turrets & Proximity Mines)
    for (let i = 0; i < 4; i++) {
      const wt = this.gateWarnTimers[i];
      if (wt > 0) {
        const g = this.dynamicSpawnGates[i];
        ctx.globalAlpha = 0.42 * (wt / 0.5);
        ctx.fillStyle = '#e04f3e';
        ctx.beginPath();
        ctx.arc(g.x, g.y, 28, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    for (const m of this.mines) {
      const blink = m.armed && Math.floor(this.worldTime * 6 + m.id) % 2 === 0;
      ctx.drawImage(blink ? this.bank.mineArmed : this.bank.mine, Math.round(m.x - 10), Math.round(m.y - 10), 20, 20);
      if (blink) {
        ctx.strokeStyle = 'rgba(255, 82, 99, 0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(m.x, m.y, 24, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    for (const t of this.turrets) {
      ctx.drawImage(this.bank.turretBase, Math.round(t.x - 12), Math.round(t.y - 12), 24, 24);
      ctx.save();
      ctx.translate(Math.round(t.x), Math.round(t.y - 2));
      ctx.rotate(t.angle);
      ctx.drawImage(this.bank.turretHead, -11, -11, 22, 22);
      if (t.muzzleFlash > 0) {
        ctx.fillStyle = '#fff5c2';
        ctx.fillRect(10, -2, 6, 4);
      }
      ctx.restore();
      const lifePct = Math.max(0, Math.min(1, t.life / t.maxLife));
      ctx.fillStyle = '#0f121b';
      ctx.fillRect(Math.round(t.x - 11), Math.round(t.y - 18), 22, 3);
      ctx.fillStyle = '#45c4b0';
      ctx.fillRect(Math.round(t.x - 11), Math.round(t.y - 18), Math.round(22 * lifePct), 3);
    }

    // 4. Shell casings
    for (const s of this.shells) {
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.fillRect(Math.round(s.x), Math.round(s.y + 1), 3, 2);
      ctx.fillStyle = s.color;
      ctx.fillRect(Math.round(s.x), Math.round(s.y - s.z), 3, 2);
    }

    // 5. Fire & Acid hazard pools
    for (const fp of this.firePools) {
      const fade = Math.min(1, fp.life / 0.9);
      ctx.globalAlpha = 0.5 * fade;
      ctx.fillStyle = '#d44c26';
      ctx.beginPath();
      ctx.arc(fp.x, fp.y, fp.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd166';
      ctx.globalAlpha = 0.35 * fade;
      ctx.beginPath();
      ctx.arc(fp.x, fp.y, fp.radius * (0.55 + Math.sin(this.worldTime * 9 + fp.x) * 0.08), 0, Math.PI * 2);
      ctx.fill();
    }
    for (const pool of this.acidPools) {
      const fade = Math.min(1, pool.life / 1.0);
      ctx.globalAlpha = 0.58 * fade;
      ctx.fillStyle = '#5bb837';
      ctx.beginPath();
      ctx.arc(pool.x, pool.y, pool.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#a0f056';
      ctx.fillRect(
        Math.round(pool.x + Math.sin(this.worldTime * 4 + pool.x) * 8),
        Math.round(pool.y + Math.cos(this.worldTime * 3.5 + pool.y) * 8),
        4,
        4
      );
    }
    ctx.globalAlpha = 1;

    // 6. Pickups + high-visibility ground glints (keeps minimal HUD uncluttered!)
    for (const pk of this.pickups) {
      if (pk.kind !== 'weapon_drop' && pk.life < 2.5 && Math.floor(this.worldTime * 10) % 2 === 0) continue;
      const bob = Math.sin(pk.bobPhase) * 2.5;
      const glintColor =
        pk.kind === 'weapon_drop'
          ? WEAPON_RARITIES[pk.rarity ?? 'common'].color
          : pk.kind === 'medkit'
            ? '#6bd17b'
            : pk.kind === 'ammo'
              ? '#f0c858'
              : pk.kind === 'shard'
                ? '#ffd166'
                : pk.kind === 'molotov'
                  ? '#ff8a4c'
                  : '#45c4b0';
      const pulse = 0.55 + Math.sin(this.worldTime * 5.2 + pk.bobPhase) * 0.45;
      ctx.save();
      ctx.globalAlpha = 0.28 + pulse * 0.22;
      ctx.fillStyle = glintColor;
      ctx.beginPath();
      ctx.arc(pk.x, pk.y + 2, pk.kind === 'weapon_drop' ? 16 : 12, 0, Math.PI * 2);
      ctx.fill();
      // Subtle vertical beacon sliver so dropped gear & ammo pop on dark streets
      ctx.globalAlpha = (pk.kind === 'weapon_drop' ? 0.3 : 0.16) * (0.65 + pulse * 0.35);
      ctx.fillRect(Math.round(pk.x - 1), Math.round(pk.y - (pk.kind === 'weapon_drop' ? 28 : 18)), 2, pk.kind === 'weapon_drop' ? 28 : 18);
      ctx.restore();

      if (pk.kind === 'weapon_drop' && pk.weaponId && this.bank.weapons[pk.weaponId]) {
        const wc = this.bank.weapons[pk.weaponId].canvas;
        const sc = 1.15;
        ctx.drawImage(wc, Math.round(pk.x - (wc.width * sc) / 2), Math.round(pk.y - (wc.height * sc) / 2 + bob), Math.round(wc.width * sc), Math.round(wc.height * sc));
      } else {
        const sp = this.bank.pickups[pk.kind];
        ctx.drawImage(sp, Math.round(pk.x - 8), Math.round(pk.y - 7 + bob), 16, 14);
      }

      // Crisp rotating 4-point pixel sparkle diamond glint
      const spR = 3 + pulse * (pk.kind === 'weapon_drop' && (pk.rarity === 'rare' || pk.rarity === 'epic') ? 4.5 : 2.8);
      const gx = Math.round(pk.x + Math.cos(this.worldTime * 1.4 + pk.bobPhase) * 6);
      const gy = Math.round(pk.y - 7 + bob);
      ctx.save();
      ctx.globalAlpha = 0.6 + pulse * 0.4;
      ctx.fillStyle = '#fffef0';
      ctx.fillRect(gx - Math.round(spR), gy, Math.round(spR * 2) + 1, 1);
      ctx.fillRect(gx, gy - Math.round(spR), 1, Math.round(spR * 2) + 1);
      ctx.fillStyle = glintColor;
      ctx.fillRect(gx - 1, gy - 1, 3, 3);
      ctx.restore();
    }

    // 6a. Distinct Ground Weapon Inspect Card when standing near a weapon_drop
    if (this.state === 'PLAYING') {
      let nearestDrop: Pickup | null = null;
      let bestDist = 72;
      for (const pk of this.pickups) {
        if (pk.kind !== 'weapon_drop' || !pk.weaponId) continue;
        const d = Math.hypot(pk.x - this.player.x, pk.y - this.player.y);
        if (d < bestDist) {
          bestDist = d;
          nearestDrop = pk;
        }
      }
      if (nearestDrop && nearestDrop.weaponId) {
        const wDef = WEAPONS[nearestDrop.weaponId];
        const rarDef = WEAPON_RARITIES[nearestDrop.rarity ?? 'common'];
        const activeSlot = this.getActiveSlot();
        const estDmg = Math.round(wDef.damage * rarDef.damageMult * wDef.pellets);
        const curDmg = activeSlot
          ? Math.round(
              WEAPONS[activeSlot.id].damage *
                WEAPON_RARITIES[activeSlot.rarity ?? 'common'].damageMult *
                WEAPONS[activeSlot.id].pellets
            )
          : 0;
        const dmgDiff = activeSlot ? estDmg - curDmg : estDmg;
        const cardW = 136;
        const cardH = 44;
        const cx = Math.round(nearestDrop.x - cardW / 2);
        const cy = Math.round(nearestDrop.y - 68);
        ctx.save();
        ctx.fillStyle = 'rgba(12, 16, 20, 0.86)';
        ctx.fillRect(cx, cy, cardW, cardH);
        ctx.strokeStyle = rarDef.color;
        ctx.lineWidth = 1.25;
        ctx.strokeRect(cx + 0.5, cy + 0.5, cardW - 1, cardH - 1);
        ctx.textAlign = 'left';
        ctx.font = '700 8px Silkscreen, monospace';
        ctx.fillStyle = rarDef.color;
        const title = `${rarDef.id === 'common' ? '' : rarDef.label.toUpperCase() + ' '}${wDef.name}`;
        ctx.fillText(title.slice(0, 21), cx + 6, cy + 12);
        ctx.font = '600 7px monospace';
        ctx.fillStyle = '#d4d0c2';
        ctx.fillText(`DMG ${estDmg}`, cx + 6, cy + 23);
        ctx.fillStyle = dmgDiff > 0 ? '#6bd17b' : dmgDiff < 0 ? '#e06a5e' : '#9e998b';
        ctx.fillText(
          activeSlot ? (dmgDiff > 0 ? `(+${dmgDiff})` : dmgDiff < 0 ? `(${dmgDiff})` : '(=)') : 'NEW',
          cx + 46,
          cy + 23
        );
        ctx.fillStyle = '#e0b25c';
        ctx.textAlign = 'right';
        ctx.fillText(`${Math.round(wDef.magSize * rarDef.magMult)} MAG`, cx + cardW - 6, cy + 23);
        ctx.textAlign = 'left';
        ctx.fillStyle = '#a6b0b8';
        ctx.fillText(rarDef.trait.slice(0, 24), cx + 6, cy + 35);
        ctx.restore();
      }
    }

    // 6a2. Interactive Vending Machines beside storefronts (bump/shoot to pop!)
    for (const vm of this.vendingMachines) {
      if (vm.x + vm.w < visMinX - 24 || vm.x > visMaxX + 24 || vm.y + vm.h < visMinY - 24 || vm.y > visMaxY + 24) continue;
      const bodyColor = vm.theme === 'med' ? '#cfd8dc' : vm.theme === 'ammo' ? '#525b4a' : '#8c3b3b';
      const glowColor = vm.theme === 'med' ? '#6bd17b' : vm.theme === 'ammo' ? '#f0c858' : '#70d6ff';
      const flick = Math.sin(this.worldTime * 11 + vm.x) > -0.82;
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.44)';
      ctx.fillRect(Math.round(vm.x + 2), Math.round(vm.y + 4), vm.w, vm.h);
      ctx.fillStyle = '#111419';
      ctx.fillRect(Math.round(vm.x), Math.round(vm.y), vm.w, vm.h);
      ctx.fillStyle = vm.hitFlash > 0 ? '#fff0bd' : bodyColor;
      ctx.fillRect(Math.round(vm.x + 1), Math.round(vm.y + 1), vm.w - 2, vm.h - 2);
      // Display glass window (glowing when intact, dark/cracked when popped)
      if (vm.opened) {
        ctx.fillStyle = '#1d2229';
        ctx.fillRect(Math.round(vm.x + 3), Math.round(vm.y + 4), vm.w - 6, 13);
        ctx.fillStyle = '#4c5866';
        ctx.fillRect(Math.round(vm.x + 5), Math.round(vm.y + 8), 4, 1);
        ctx.fillRect(Math.round(vm.x + 9), Math.round(vm.y + 9), 3, 2);
      } else {
        ctx.fillStyle = flick ? glowColor : '#2c3d47';
        ctx.fillRect(Math.round(vm.x + 3), Math.round(vm.y + 4), vm.w - 6, 13);
        // Stock rows inside glowing glass
        ctx.fillStyle = 'rgba(14, 18, 24, 0.55)';
        ctx.fillRect(Math.round(vm.x + 3), Math.round(vm.y + 8), vm.w - 6, 1);
        ctx.fillRect(Math.round(vm.x + 3), Math.round(vm.y + 12), vm.w - 6, 1);
        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        ctx.fillRect(Math.round(vm.x + 4), Math.round(vm.y + 5), 4, 3);
        if (flick) {
          ctx.globalAlpha = 0.14;
          ctx.fillStyle = glowColor;
          ctx.fillRect(Math.round(vm.x - 4), Math.round(vm.y + vm.h - 2), vm.w + 8, 12);
          ctx.globalAlpha = 1;
        }
      }
      // Dispense slot
      ctx.fillStyle = '#14181f';
      ctx.fillRect(Math.round(vm.x + 4), Math.round(vm.y + vm.h - 6), vm.w - 8, 4);
      if (!vm.opened && vm.progress > 0) {
        ctx.fillStyle = '#0e1116';
        ctx.fillRect(Math.round(vm.x - 1), Math.round(vm.y - 6), vm.w + 2, 4);
        ctx.fillStyle = glowColor;
        ctx.fillRect(Math.round(vm.x), Math.round(vm.y - 5), Math.round(vm.w * vm.progress), 2);
      } else if (!vm.opened && this.state === 'PLAYING' && Math.hypot(this.player.x - (vm.x + vm.w / 2), this.player.y - (vm.y + vm.h / 2)) < 56) {
        this.drawWorldPrompt(ctx, vm.x + vm.w / 2, vm.y - 10, 'E', 'LOOT', glowColor);
      }
      ctx.restore();
    }

    // 6a3. Destructible Boarded Windows on Storefronts
    for (const bw of this.boardedWindows) {
      if (bw.x + bw.w < visMinX - 24 || bw.x > visMaxX + 24 || bw.y + bw.h < visMinY - 24 || bw.y > visMaxY + 24) continue;
      ctx.save();
      // Dark interior frame
      ctx.fillStyle = '#12151a';
      ctx.fillRect(Math.round(bw.x), Math.round(bw.y), bw.w, bw.h);
      ctx.fillStyle = bw.planks === 0 ? '#2b181a' : '#2d454d';
      ctx.fillRect(Math.round(bw.x + 2), Math.round(bw.y + 2), bw.w - 4, bw.h - 4);
      // Wooden planks nailed across window
      for (let pi = 0; pi < bw.planks; pi++) {
        ctx.fillStyle = bw.hitFlash > 0 ? '#ffe6a3' : pi % 2 === 0 ? '#a67449' : '#8a5d36';
        ctx.fillRect(Math.round(bw.x - 1), Math.round(bw.y + 1 + pi * 3.5), bw.w + 2, 3);
        ctx.fillStyle = '#241c14';
        ctx.fillRect(Math.round(bw.x + 2), Math.round(bw.y + 2 + pi * 3.5), 1, 1);
        ctx.fillRect(Math.round(bw.x + bw.w - 3), Math.round(bw.y + 2 + pi * 3.5), 1, 1);
      }
      if (
        bw.planks < bw.maxPlanks &&
        this.state === 'PLAYING' &&
        Math.hypot(this.player.x - (bw.x + bw.w / 2), this.player.y - (bw.y + bw.h / 2)) < 58
      ) {
        this.drawWorldPrompt(ctx, bw.x + bw.w / 2, bw.y - 11, 'E', bw.planks === 0 ? 'BOARD (2)' : 'FIX (2)', '#e0b25c');
      }
      ctx.restore();
    }

    // 6a4. Power Breaker Boxes (ON / BLACKOUT lighting switch!)
    for (const br of this.breakerBoxes) {
      if (br.x + br.w < visMinX - 24 || br.x > visMaxX + 24 || br.y + br.h < visMinY - 24 || br.y > visMaxY + 24) continue;
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.fillRect(Math.round(br.x + 2), Math.round(br.y + 3), br.w, br.h);
      ctx.fillStyle = '#111419';
      ctx.fillRect(Math.round(br.x), Math.round(br.y), br.w, br.h);
      ctx.fillStyle = br.hitFlash > 0 ? '#fff0bd' : '#5e6b73';
      ctx.fillRect(Math.round(br.x + 1), Math.round(br.y + 1), br.w - 2, br.h - 2);
      // Status indicator LED + hazard bolt stripe
      ctx.fillStyle = this.powerOn ? '#ffe066' : '#e05a4f';
      ctx.fillRect(Math.round(br.x + 4), Math.round(br.y + 4), 4, 4);
      ctx.fillStyle = '#1c2228';
      ctx.fillRect(Math.round(br.x + 4), Math.round(br.y + 11), br.w - 8, 6);
      ctx.fillStyle = this.powerOn ? '#6bd17b' : '#4a555e';
      ctx.fillRect(Math.round(br.x + 5), Math.round(br.y + (this.powerOn ? 12 : 14)), br.w - 10, 2);
      if (this.state === 'PLAYING' && Math.hypot(this.player.x - (br.x + br.w / 2), this.player.y - (br.y + br.h / 2)) < 56) {
        this.drawWorldPrompt(ctx, br.x + br.w / 2, br.y - 11, 'E', this.powerOn ? 'LIGHTS OFF' : 'POWER ON', this.powerOn ? '#ffe066' : '#70d6ff');
      }
      ctx.restore();
    }

    // 6a5. Salvage Workbenches (salvage spare gun -> rarity upgrade, or craft supplies!)
    for (const wb of this.workbenches) {
      if (wb.x + wb.w < visMinX - 28 || wb.x > visMaxX + 28 || wb.y + wb.h < visMinY - 28 || wb.y > visMaxY + 28) continue;
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(Math.round(wb.x + 2), Math.round(wb.y + 4), wb.w, wb.h);
      ctx.fillStyle = '#111419';
      ctx.fillRect(Math.round(wb.x), Math.round(wb.y), wb.w, wb.h);
      ctx.fillStyle = wb.hitFlash > 0 ? '#ffe6a3' : '#7a5436';
      ctx.fillRect(Math.round(wb.x + 1), Math.round(wb.y + 1), wb.w - 2, wb.h - 2);
      ctx.fillStyle = '#9e7049';
      ctx.fillRect(Math.round(wb.x + 2), Math.round(wb.y + 2), wb.w - 4, 5);
      // Blueprint mat + wrench detail
      ctx.fillStyle = '#3c6e8c';
      ctx.fillRect(Math.round(wb.x + 5), Math.round(wb.y + 4), 10, 8);
      ctx.fillStyle = '#b4c2cc';
      ctx.fillRect(Math.round(wb.x + 19), Math.round(wb.y + 5), 8, 2);
      ctx.fillRect(Math.round(wb.x + 21), Math.round(wb.y + 9), 5, 3);
      // Uses dots
      for (let ui = 0; ui < wb.usesLeft; ui++) {
        ctx.fillStyle = '#e0b25c';
        ctx.fillRect(Math.round(wb.x + 5 + ui * 6), Math.round(wb.y + wb.h - 3), 3, 2);
      }
      if (wb.usesLeft > 0 && this.state === 'PLAYING' && Math.hypot(this.player.x - (wb.x + wb.w / 2), this.player.y - (wb.y + wb.h / 2)) < 58) {
        const hasSpare = this.player.slots.some((s, idx) => s !== null && idx !== this.player.activeSlot);
        this.drawWorldPrompt(ctx, wb.x + wb.w / 2, wb.y - 11, 'E', hasSpare ? 'UPGRADE' : 'CRAFT (4)', '#e0b25c');
      }
      ctx.restore();
    }

    // 6a6. Linked Sewer Grates & Rooftop Escape Hatches
    for (const g of this.escapeGrates) {
      if (g.x < visMinX - 30 || g.x > visMaxX + 30 || g.y < visMinY - 30 || g.y > visMaxY + 30) continue;
      ctx.save();
      ctx.fillStyle = '#11161a';
      ctx.beginPath();
      ctx.arc(Math.round(g.x), Math.round(g.y), 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = this.escapeCooldown > 0 ? '#4d5861' : '#58a89d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(Math.round(g.x), Math.round(g.y), 12, 0, Math.PI * 2);
      ctx.stroke();
      // Iron grate bars
      ctx.fillStyle = '#3c4852';
      for (let bx = -7; bx <= 7; bx += 4) {
        ctx.fillRect(Math.round(g.x + bx), Math.round(g.y - 9), 2, 18);
      }
      if (this.escapeCooldown <= 0 && this.state === 'PLAYING' && Math.hypot(this.player.x - g.x, this.player.y - g.y) < 54) {
        this.drawWorldPrompt(ctx, g.x, g.y - 22, 'E', g.label, '#7ce8da');
      }
      ctx.restore();
    }

    // 6b. Lootable Lockers & Shelves inside open interiors
    for (const lc of this.lootContainers) {
      if (lc.x + lc.w < visMinX - 24 || lc.x > visMaxX + 24 || lc.y + lc.h < visMinY - 24 || lc.y > visMaxY + 24) continue;
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(Math.round(lc.x + 2), Math.round(lc.y + 4), lc.w, lc.h);
      ctx.fillStyle = '#12151a';
      ctx.fillRect(Math.round(lc.x), Math.round(lc.y), lc.w, lc.h);
      if (lc.kind === 'locker') {
        ctx.fillStyle = lc.opened ? '#262b33' : lc.hitFlash > 0 ? '#dbe5f0' : '#4f6270';
        ctx.fillRect(Math.round(lc.x + 2), Math.round(lc.y + 2), lc.w - 4, lc.h - 4);
        ctx.fillStyle = lc.opened ? '#171a20' : '#394854';
        ctx.fillRect(Math.round(lc.x + 4), Math.round(lc.y + 4), lc.w - 8, 5);
        if (!lc.opened) {
          ctx.fillStyle = '#d4a64a';
          ctx.fillRect(Math.round(lc.x + lc.w - 6), Math.round(lc.y + 8), 2, 4);
        }
      } else if (lc.kind === 'shelf') {
        ctx.fillStyle = lc.opened ? '#362c24' : lc.hitFlash > 0 ? '#f0dec0' : '#73573d';
        ctx.fillRect(Math.round(lc.x + 2), Math.round(lc.y + 2), lc.w - 4, lc.h - 4);
        if (!lc.opened) {
          ctx.fillStyle = '#b54a42';
          ctx.fillRect(Math.round(lc.x + 4), Math.round(lc.y + 4), 6, 5);
          ctx.fillStyle = '#d4a64a';
          ctx.fillRect(Math.round(lc.x + 12), Math.round(lc.y + 4), 7, 5);
          ctx.fillStyle = '#589978';
          ctx.fillRect(Math.round(lc.x + 20), Math.round(lc.y + 5), 4, 4);
        }
      } else {
        ctx.fillStyle = lc.opened ? '#38342f' : lc.hitFlash > 0 ? '#d5c6ad' : '#756a59';
        ctx.fillRect(Math.round(lc.x + 2), Math.round(lc.y + 8), lc.w - 4, lc.h - 10);
        ctx.fillStyle = lc.opened ? '#292722' : '#4e493f';
        ctx.fillRect(Math.round(lc.x + 1), Math.round(lc.y + 3), 9, 8);
        ctx.fillRect(Math.round(lc.x + 10), Math.round(lc.y + 1), 8, 10);
        ctx.fillRect(Math.round(lc.x + 18), Math.round(lc.y + 5), 9, 7);
        if (!lc.opened) {
          ctx.fillStyle = '#b89a6d';
          ctx.fillRect(Math.round(lc.x + 7), Math.round(lc.y + 9), 12, 2);
        }
      }
      if (!lc.opened) {
        const gPulse = 0.45 + Math.sin(this.worldTime * 4.6 + lc.x) * 0.4;
        ctx.fillStyle = `rgba(240, 200, 88, ${gPulse})`;
        ctx.fillRect(Math.round(lc.x + lc.w / 2 - 2), Math.round(lc.y - 4), 4, 2);
        if (lc.progress > 0) {
          ctx.strokeStyle = '#ffd166';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(lc.x + lc.w / 2, lc.y + lc.h / 2, 16, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * lc.progress);
          ctx.stroke();
        }
      }
    }

    // 6c. Telegraphed Volatile Tier 3 Death Bursts
    for (const vb of this.volatileBursts) {
      const pct = 1 - Math.max(0, vb.timer / vb.maxTimer);
      ctx.save();
      ctx.fillStyle = `rgba(255, 70, 96, ${0.12 + pct * 0.22})`;
      ctx.beginPath();
      ctx.arc(vb.x, vb.y, vb.radius * (0.35 + pct * 0.65), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ff4d6d';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(vb.x, vb.y, vb.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // 6d. Multi-Stage Anticipation Reveal Caches (shake/glint -> latch pop -> burst)
    for (const rc of this.revealCaches) {
      const pct = Math.min(1, 1 - rc.timer / rc.duration);
      const shake = (1 + rc.stage * 1.4) * Math.sin(this.worldTime * (34 + rc.stage * 18));
      const popLift = rc.stage === 2 ? -5 : rc.stage === 1 ? -2 : 0;
      ctx.save();
      ctx.translate(rc.x + shake, rc.y + popLift);
      // Warm radial glint glow behind cache
      ctx.globalAlpha = 0.2 + pct * 0.48;
      ctx.fillStyle = rc.accent;
      ctx.beginPath();
      ctx.arc(0, 0, 12 + pct * 18, 0, Math.PI * 2);
      ctx.fill();
      // Rotating star glint ring
      ctx.globalAlpha = 0.85;
      ctx.strokeStyle = rc.accent;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, 16, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
      ctx.stroke();
      // Crate/locker silhouette pulsing open
      ctx.fillStyle = '#1b1f23';
      ctx.fillRect(-10, -7, 20, 14);
      ctx.strokeStyle = rc.stage >= 2 ? '#fff4cc' : rc.accent;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-10, -7, 20, 14);
      // Latch pop bar
      ctx.fillStyle = rc.accent;
      ctx.fillRect(-3, -2 - (rc.stage >= 1 ? 3 : 0), 6, 4);
      // Crisp diegetic label so players immediately anticipate what is opening
      ctx.globalAlpha = 0.92;
      ctx.font = 'bold 6px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(10, 12, 16, 0.85)';
      ctx.fillText(rc.label, 0, 19);
      ctx.fillStyle = rc.stage >= 2 ? '#fff4cc' : rc.accent;
      ctx.fillText(rc.label, 0, 18);
      ctx.restore();
    }

    // 7. Interactive Barrels & Breakable Crates
    for (const pr of this.props) {
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.beginPath();
      ctx.ellipse(pr.x, pr.y + 10, 11, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      const sp =
        pr.kind === 'barrel'
          ? pr.hitFlash > 0
            ? this.bank.barrelFlash
            : this.bank.barrel
          : pr.hitFlash > 0
            ? this.bank.crateFlash
            : this.bank.crate;
      ctx.drawImage(sp, Math.round(pr.x - 12), Math.round(pr.y - 12), 24, 24);
    }

    // 7b. Secret Loot Stashes (1 per biome corner)
    for (const st of this.stashes) {
      if (!st.opened) {
        const glow = 0.24 + Math.sin(this.worldTime * 6 + st.x) * 0.14;
        ctx.fillStyle = `rgba(255, 209, 102, ${glow})`;
        ctx.beginPath();
        ctx.arc(st.x, st.y, 20, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.ellipse(st.x, st.y + 9, 13, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      const chSp = st.opened ? this.bank.stashChestOpen : this.bank.stashChest;
      ctx.drawImage(chSp, Math.round(st.x - 13), Math.round(st.y - 11), 26, 20);
      if (st.hitFlash > 0) {
        ctx.fillStyle = 'rgba(255, 245, 200, 0.55)';
        ctx.fillRect(Math.round(st.x - 13), Math.round(st.y - 11), 26, 20);
      }
    }

    // 7c. Destructible Barricades & Crumbling Cover
    for (const bar of this.barricades) {
      if (bar.hp <= 0) continue;
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.fillRect(Math.round(bar.x + 3), Math.round(bar.y + 5), bar.w, bar.h);
      const bSp = bar.hp < bar.maxHp * 0.55 ? this.bank.barricadeDamaged : this.bank.barricade;
      ctx.drawImage(bSp, Math.round(bar.x), Math.round(bar.y), bar.w, bar.h);
      if (bar.hitFlash > 0) {
        ctx.fillStyle = 'rgba(255, 240, 200, 0.45)';
        ctx.fillRect(Math.round(bar.x), Math.round(bar.y), bar.w, bar.h);
      }
    }

    // 8. Telegraph rings
    for (const e of this.enemies) {
      if (e.windupTimer > 0 && (e.windupType === 'slam' || e.windupType === 'detonate')) {
        const total =
          e.windupType === 'detonate'
            ? 0.45
            : e.kind === 'boss_amalgam'
              ? 0.74
              : e.kind === 'boss_juggernaut'
                ? 0.7
                : 0.68;
        const pct = Math.max(0, Math.min(1, 1 - e.windupTimer / total));
        const slamR = Math.max(0, e.slamRadius);
        const c = e.kind === 'boomer' ? '#ff8a3d' : e.kind === 'boss_juggernaut' ? '#8ce04f' : '#e04f3e';
        ctx.strokeStyle = c;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(e.x, e.y, slamR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 0.16 + pct * 0.25;
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(e.x, e.y, Math.max(0, slamR * pct), 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      } else if (e.windupTimer > 0 && e.windupType === 'rush') {
        ctx.strokeStyle = e.kind === 'boss_reaper' ? '#a366ff' : '#ffd166';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(e.x, e.y);
        ctx.lineTo(e.x + Math.cos(e.angle) * 52, e.y + Math.sin(e.angle) * 52);
        ctx.stroke();
      }
    }

    for (const r of this.rings) {
      ctx.globalAlpha = Math.max(0, r.life / r.maxLife);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.lineWidth;
      ctx.beginPath();
      ctx.arc(r.x, r.y, Math.max(0, r.radius), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // 9. Actors
    if (this.state === 'TITLE_MENU') {
      for (const s of this.titleSilhouettes) {
        const pair =
          s.kind === 'shambler' || s.kind === 'runner'
            ? this.bank.zombieOutfits[s.outfit][s.kind]
            : this.bank.enemies[s.kind];
        const fIdx = Math.floor(s.phase * 1.6) % pair.frames.length;
        const sp = pair.frames[fIdx];
        const isTallZombie = s.kind === 'shambler' || s.kind === 'runner';
        const sw = s.kind === 'brute' ? 38 : isTallZombie ? 28 : 30;
        const sh = s.kind === 'brute' ? 34 : isTallZombie ? 39 : 30;
        const sway =
          s.gait === 'waddle'
            ? Math.sin(s.phase * 2.5) * 0.12
            : s.gait === 'limp'
              ? Math.sin(s.phase * 2.2) * 0.16 + 0.06
              : s.gait === 'bound'
                ? 0.09
                : Math.sin(s.phase * 1.8) * 0.06;
        ctx.save();
        ctx.globalAlpha = 0.94;
        ctx.translate(Math.round(s.x), Math.round(s.y));
        ctx.fillStyle = 'rgba(8, 10, 18, 0.36)';
        ctx.beginPath();
        ctx.ellipse(0, 12, 10, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
        if (s.vx < 0) ctx.scale(-1, 1);
        ctx.rotate(sway);
        ctx.drawImage(sp, Math.round(-sw / 2), Math.round(-sh + 14), sw, sh);
        ctx.restore();
      }
      ctx.save();
      ctx.translate(Math.round(CHUNK_W / 2), Math.round(CHUNK_H / 2 + 104));
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.beginPath();
      ctx.ellipse(0, 11, 11, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.drawImage(
        this.bank.survivorByClass[SURVIVOR_SKIN_MAP[this.skinId].paletteClass].frames[0],
        -14,
        -26,
        28,
        39
      );
      ctx.drawImage(this.bank.weapons.pistol.canvas, 4, -4, 17, 9);
      ctx.restore();
    } else {
      for (const g of this.ghosts) {
        ctx.globalAlpha = (g.life / 0.22) * 0.42;
        ctx.fillStyle = g.color;
        ctx.fillRect(Math.round(g.x - 8), Math.round(g.y - 8), 16, 16);
      }
      ctx.globalAlpha = 1;

      for (const s of this.strandedSurvivors) this.drawStrandedSurvivor(ctx, s);
      for (const c of this.companions) this.drawCompanion(ctx, c);
      for (const e of this.enemies) this.drawEnemy(ctx, e);
      this.drawPlayer(ctx);
      for (const arc of this.lightningArcs) {
        const alpha = Math.max(0, arc.life / arc.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = arc.color;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        arc.points.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
      }
    }

    // 10. Gibs & Projectiles & Molotovs
    for (const g of this.gibs) {
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.fillRect(Math.round(g.x - g.size / 2), Math.round(g.y + 1), g.size, Math.max(2, Math.round(g.size * 0.5)));
      if (g.shape === 'arm' || g.shape === 'leg') {
        ctx.save();
        ctx.translate(Math.round(g.x), Math.round(g.y - g.z));
        ctx.rotate(g.angle ?? 0);
        // Dark pixel outline
        ctx.fillStyle = '#12151d';
        ctx.fillRect(-5, -3, 10, 6);
        // Sleeve / pant cuff matched to zombie outfit
        ctx.fillStyle = g.sleeveColor ?? '#594b45';
        ctx.fillRect(-4, -2, 5, 4);
        // Flesh / hand or boot end
        ctx.fillStyle = g.shape === 'leg' ? '#241e1c' : g.color;
        ctx.fillRect(1, -2, 3, 4);
        // Torn crimson stump + protruding white bone!
        ctx.fillStyle = '#a81e2c';
        ctx.fillRect(-4, -2, 2, 4);
        ctx.fillStyle = g.boneColor ?? '#ebe3cf';
        ctx.fillRect(-6, -1, 2, 2);
        ctx.restore();
      } else {
        ctx.fillStyle = g.color;
        ctx.fillRect(Math.round(g.x - g.size / 2), Math.round(g.y - g.z - g.size / 2), g.size, g.size);
      }
    }

    // Gently swaying wind-reactive tree canopies (depth overlay!)
    for (const tr of this.swayTrees) {
      const swayX = Math.sin(this.worldTime * (this.windStrength > 0 ? 3.4 : 1.3) + tr.phase) * (this.windStrength > 0 ? 4.5 : 1.8) + this.windDirX * (this.windStrength * 0.04);
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.arc(tr.x + 4, tr.y + 6, tr.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = tr.shade;
      ctx.beginPath();
      ctx.arc(tr.x + swayX * 0.6, tr.y, tr.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = tr.hue;
      ctx.beginPath();
      ctx.arc(tr.x + swayX - 3, tr.y - 3, tr.radius * 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(220, 240, 170, 0.14)';
      ctx.beginPath();
      ctx.arc(tr.x + swayX - 7, tr.y - 8, tr.radius * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const b of this.projectiles) {
      if (b.isBeam) {
        ctx.strokeStyle = b.color;
        ctx.globalAlpha = 0.38;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(b.prevX, b.prevY);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(b.prevX, b.prevY);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(b.prevX, b.prevY);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      } else if (b.isFlame) {
        const a = Math.max(0.15, b.life / b.maxLife);
        ctx.globalAlpha = a;
        ctx.fillStyle = b.color;
        const sz = b.radius * (1.85 - a * 0.55);
        ctx.beginPath();
        ctx.arc(b.x, b.y, sz * 0.55, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff5cc';
        ctx.globalAlpha = a * 0.65;
        ctx.beginPath();
        ctx.arc(b.x, b.y, sz * 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      } else {
        // Tapered crisp hot-core bullet tracer with dark edge separation
        const dx = b.x - b.prevX;
        const dy = b.y - b.prevY;
        const tailLen = Math.hypot(dx, dy);
        const nx = tailLen > 0.01 ? dx / tailLen : 1;
        const ny = tailLen > 0.01 ? dy / tailLen : 0;
        const tx = b.x - nx * Math.max(10, Math.min(28, tailLen * 1.45));
        const ty = b.y - ny * Math.max(10, Math.min(28, tailLen * 1.45));

        ctx.strokeStyle = b.evolved ? 'rgba(255, 232, 130, 0.72)' : 'rgba(255, 210, 118, 0.45)';
        ctx.lineWidth = Math.max(2, b.radius * 1.15);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();

        ctx.strokeStyle = '#fffdf0';
        ctx.lineWidth = Math.max(1, b.radius * 0.48);
        ctx.beginPath();
        ctx.moveTo(tx + (b.x - tx) * 0.45, ty + (b.y - ty) * 0.45);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();

        ctx.fillStyle = '#14171c';
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius + 0.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = b.evolved ? '#fff5b8' : b.color;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    for (const m of this.molotovsThrown) {
      const arc = Math.sin(m.progress * Math.PI) * 42;
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.beginPath();
      ctx.arc(m.x, m.y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.drawImage(this.bank.pickups.molotov, Math.round(m.x - 6), Math.round(m.y - arc - 8), 12, 12);
    }

    for (const g of this.acidGlobs) {
      // Landing ring telegraph so player can dodge incoming spore/acid lobs cleanly
      ctx.save();
      ctx.strokeStyle = `rgba(182, 232, 92, ${0.32 + g.progress * 0.55})`;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(g.targetX, g.targetY, 26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = `rgba(140, 224, 79, ${0.06 + g.progress * 0.14})`;
      ctx.beginPath();
      ctx.arc(g.targetX, g.targetY, 26 * g.progress, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const arc = Math.sin(g.progress * Math.PI) * 34;
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.arc(g.x, g.y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8ce04f';
      ctx.fillRect(Math.round(g.x - 5), Math.round(g.y - arc - 5), 10, 10);
    }

    for (const pt of this.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(Math.round(pt.x - pt.size / 2), Math.round(pt.y - pt.size / 2), Math.ceil(pt.size), Math.ceil(pt.size));
    }
    ctx.globalAlpha = 1;

    // 10b. Smooth-fading open-interior roofs & flickering neon/painted signs (drawn OVER actors!)
    for (const chunk of this.loadedChunks.values()) {
      for (const iz of chunk.interiorZones) {
        if (iz.x + iz.w < visMinX - 40 || iz.x > visMaxX + 40 || iz.y + iz.h < visMinY - 40 || iz.y > visMaxY + 40) continue;
        const rAlpha = this.roofAlphas.get(`${iz.x},${iz.y}`) ?? 0.92;
        const rx = iz.x;
        const ry = iz.y - 22;
        const rw = iz.w;
        const rh = iz.h + 22;

        // Realistic irregular neon sign flicker
        const flickWave =
          Math.sin(this.worldTime * 7.3 + iz.signSeed) *
          Math.sin(this.worldTime * 19.1 + iz.signSeed * 0.37);
        const signOn = flickWave > -0.78;
        const signAlpha = signOn ? 0.92 : 0.25;

        // Subtle colored doorway glow spilling onto concrete below
        if (signOn) {
          ctx.save();
          ctx.globalAlpha = 0.14;
          ctx.fillStyle = iz.signColor;
          ctx.fillRect(Math.round(rx + 18), Math.round(ry + rh - 4), rw - 36, 18);
          ctx.restore();
        }

        // Smoothly fading roof parapet with gravel depth, spinning HVAC unit, skylight & striped awning overhang
        if (rAlpha > 0.04) {
          ctx.save();
          ctx.globalAlpha = rAlpha;
          // Grounded front lip shadow
          ctx.fillStyle = 'rgba(8, 10, 14, 0.34)';
          ctx.fillRect(Math.round(rx), Math.round(ry + rh + 1), rw, 5);
          ctx.fillStyle = '#0e1014';
          ctx.fillRect(Math.round(rx - 2), Math.round(ry - 2), rw + 4, rh + 4);
          ctx.fillStyle = iz.trimColor;
          ctx.fillRect(Math.round(rx), Math.round(ry), rw, rh);
          ctx.fillStyle = 'rgba(18, 20, 26, 0.25)';
          ctx.fillRect(Math.round(rx + 4), Math.round(ry + rh - 5), rw - 8, 3);
          ctx.fillStyle = iz.roofColor;
          ctx.fillRect(Math.round(rx + 5), Math.round(ry + 5), rw - 10, rh - 10);
          ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
          ctx.fillRect(Math.round(rx + 9), Math.round(ry + 9), rw - 18, Math.max(8, rh - 26));
          // Rooftop HVAC unit with subtly rotating fan blades
          ctx.fillStyle = '#181c22';
          ctx.fillRect(Math.round(rx + 14), Math.round(ry + 12), 24, 16);
          ctx.fillStyle = '#68717e';
          ctx.fillRect(Math.round(rx + 15), Math.round(ry + 13), 22, 14);
          ctx.fillStyle = '#1f252e';
          ctx.fillRect(Math.round(rx + 19), Math.round(ry + 15), 14, 10);
          const fanStep = Math.floor(this.worldTime * 6 + iz.signSeed) % 2;
          ctx.fillStyle = '#8b95a3';
          if (fanStep === 0) {
            ctx.fillRect(Math.round(rx + 25), Math.round(ry + 16), 2, 8);
            ctx.fillRect(Math.round(rx + 22), Math.round(ry + 19), 8, 2);
          } else {
            ctx.fillRect(Math.round(rx + 23), Math.round(ry + 17), 6, 2);
            ctx.fillRect(Math.round(rx + 24), Math.round(ry + 19), 4, 2);
          }
          // Skylight glass frame + diagonal glint
          ctx.fillStyle = '#151920';
          ctx.fillRect(Math.round(rx + rw - 44), Math.round(ry + 14), 26, 14);
          ctx.fillStyle = '#4e7688';
          ctx.fillRect(Math.round(rx + rw - 42), Math.round(ry + 16), 22, 10);
          ctx.fillStyle = 'rgba(205, 236, 248, 0.32)';
          ctx.fillRect(Math.round(rx + rw - 40), Math.round(ry + 17), 7, 5);
          // Roof conduit pipe seam
          ctx.fillStyle = '#5a6370';
          ctx.fillRect(Math.round(rx + 38), Math.round(ry + 19), Math.max(8, rw - 82), 2);
          // Striped front overhang awning lip
          ctx.fillStyle = '#14171c';
          ctx.fillRect(Math.round(rx + 6), Math.round(ry + rh - 6), rw - 12, 6);
          for (let ax = rx + 8; ax < rx + rw - 10; ax += 10) {
            const stripe = Math.floor((ax - rx) / 10) % 2 === 0;
            ctx.fillStyle = stripe ? iz.signColor : '#d4c6ae';
            ctx.fillRect(Math.round(ax), Math.round(ry + rh - 5), 5, 4);
          }
          ctx.restore();
        }

        // Flickering storefront/chapel/booth/penthouse sign on front lip
        ctx.save();
        ctx.globalAlpha = Math.max(0.35, rAlpha) * signAlpha;
        const sw = Math.max(46, iz.signText.length * 8 + 14);
        const sx = Math.round(rx + rw / 2 - sw / 2);
        const sy = Math.round(ry + rh - 15);
        ctx.fillStyle = '#12151a';
        ctx.fillRect(sx, sy, sw, 14);
        ctx.strokeStyle = iz.signColor;
        ctx.lineWidth = 1;
        ctx.strokeRect(sx + 0.5, sy + 0.5, sw - 1, 13);
        ctx.font = '700 8px Silkscreen, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = iz.signColor;
        ctx.fillText(iz.signText, Math.round(rx + rw / 2), sy + 10);
        ctx.restore();
      }
    }

    // 10c. Ambient perched & startled flying pixel crows
    for (const cr of this.crows) {
      if (cr.x < visMinX - 30 || cr.x > visMaxX + 30 || cr.y < visMinY - 30 || cr.y > visMaxY + 30) continue;
      ctx.save();
      ctx.translate(Math.round(cr.x), Math.round(cr.y));
      if (cr.state === 'perched') {
        const peck = cr.peckTimer < 0.16 ? 2 : 0;
        ctx.fillStyle = 'rgba(0,0,0,0.34)';
        ctx.fillRect(-4, 2, 8, 3);
        ctx.fillStyle = '#161920';
        ctx.fillRect(-4, -3 + peck, 7, 5);
        ctx.fillStyle = '#2d3340';
        ctx.fillRect(-3, -2 + peck, 4, 3);
        ctx.fillStyle = '#d4a64a';
        ctx.fillRect(3, -2 + peck, 2, 2);
      } else {
        const flap = Math.sin(cr.wingPhase) * 5;
        ctx.fillStyle = '#12151b';
        ctx.fillRect(-3, -2, 6, 4);
        ctx.strokeStyle = '#1e232e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-2, 0);
        ctx.lineTo(-9, flap);
        ctx.moveTo(2, 0);
        ctx.lineTo(9, flap);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 11. Pre-baked Streetlamp Glow Blits (respects power breaker box ON/BLACKOUT!)
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const lamp of this.loadedLamps) {
      if (this.brokenLampIds.has(lamp.id)) continue;
      if (
        lamp.x + lamp.radius < visMinX ||
        lamp.x - lamp.radius > visMaxX ||
        lamp.y + lamp.radius < visMinY ||
        lamp.y - lamp.radius > visMaxY
      ) {
        continue;
      }
      if (!this.powerOn) {
        // Emergency amber flicker during blackout
        if (Math.sin(this.worldTime * 8 + lamp.phase) < 0.72) continue;
        ctx.globalAlpha = 0.25;
      } else {
        ctx.globalAlpha = 1;
      }
      const flicker = 0.94 + Math.sin(this.worldTime * 5.2 + lamp.phase) * 0.05;
      const d = lamp.radius * 2 * flicker;
      ctx.drawImage(this.bank.lampGlow, lamp.x - d / 2, lamp.y - d / 2, d, d);
    }
    ctx.globalAlpha = 1;
    if (this.state === 'PLAYING' && this.player.muzzleFlash > 0) {
      const fx = this.player.x + Math.cos(this.player.angle) * 20;
      const fy = this.player.y + Math.sin(this.player.angle) * 20;
      ctx.drawImage(this.bank.lampGlow, fx - 46, fy - 46, 92, 92);
    }
    ctx.restore();

    for (const lamp of this.loadedLamps) {
      if (lamp.x + 20 < visMinX || lamp.x - 20 > visMaxX || lamp.y + 20 < visMinY || lamp.y - 20 > visMaxY) continue;
      const sprite = this.brokenLampIds.has(lamp.id) ? this.bank.lampPostBroken : this.bank.lampPost;
      ctx.drawImage(sprite, Math.round(lamp.x - 8), Math.round(lamp.y - 12), 16, 16);
    }

    // 12. Leaves (drawn in screen space below for infinite coverage)

    // 13. Floating numbers
    ctx.textAlign = 'center';
    for (const f of this.floats) {
      ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
      ctx.font = `700 ${Math.round(9.5 * f.scale)}px Silkscreen, monospace`;
      ctx.fillStyle = '#101219';
      ctx.fillText(f.text, Math.round(f.x) + 1, Math.round(f.y) + 1);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, Math.round(f.x), Math.round(f.y));
    }
    ctx.globalAlpha = 1;

    // 14. Clean in-world reload progress bar (no active-reload timing notch)
    if (this.state === 'PLAYING') {
      const slot = this.getActiveSlot();
      if (slot && slot.reloadTimer > 0) {
        const bw = 34;
        const bx = Math.round(this.player.x - bw / 2);
        const by = Math.round(this.player.y - 26);
        const prog = 1 - slot.reloadTimer / slot.reloadTotal;
        ctx.fillStyle = '#11141e';
        ctx.fillRect(bx - 1, by - 1, bw + 2, 6);
        ctx.fillStyle = '#2d3338';
        ctx.fillRect(bx, by, bw, 4);
        ctx.fillStyle = '#ddd9cc';
        ctx.fillRect(bx, by, Math.round(bw * prog), 4);
      }
    }

    // 15. Crosshair reticle
    if (this.state === 'PLAYING' && this.pointerActive) {
      const cx = Math.round(this.mouseWorldX);
      const cy = Math.round(this.mouseWorldY);
      ctx.fillStyle = '#11141e';
      ctx.fillRect(cx - 8, cy - 1, 6, 3);
      ctx.fillRect(cx + 3, cy - 1, 6, 3);
      ctx.fillRect(cx - 1, cy - 8, 3, 6);
      ctx.fillRect(cx - 1, cy + 3, 3, 6);
      ctx.fillStyle = this.player.recoil > 1.5 ? '#ff944d' : this.getActiveSlot() ? '#45c4b0' : '#ddd9cc';
      ctx.fillRect(cx - 7, cy, 4, 1);
      ctx.fillRect(cx + 3, cy, 4, 1);
      ctx.fillRect(cx, cy - 7, 1, 4);
      ctx.fillRect(cx, cy + 3, 1, 4);
      ctx.fillStyle = '#fff5d6';
      ctx.fillRect(cx, cy, 1, 1);
    }

    ctx.restore();

    // Screen-space Dynamic Weather, Day-to-Night Lighting + Flashlight Cone, Fog & Radar
    if (this.state === 'PLAYING') {
      this.drawDynamicLighting(ctx, ox, oy);
      this.drawWeatherOverlay(ctx);

      if (this.player.hp <= this.player.maxHp * 0.3) {
        const pulse = 0.14 + Math.abs(Math.sin(this.worldTime * 4.5)) * 0.14;
        ctx.fillStyle = `rgba(176, 52, 42, ${pulse * 0.45})`;
        ctx.fillRect(0, 0, this.viewW, this.viewH);
      }

      // Stylized Cutscene Spotlight, Speed Lines & Shutter Flash during boss/legendary reveals!
      if (this.cutscene && this.cutscene.active) {
        const c = this.cutscene;
        const elapsed = c.duration - c.timer;
        const fx = ox + c.focusX * this.renderScale;
        const fy = oy + c.focusY * this.renderScale;

        // Dramatic radial dim-out spotlight around target
        const spot = ctx.createRadialGradient(
          fx,
          fy,
          36,
          fx,
          fy,
          Math.max(this.viewW, this.viewH) * 0.55
        );
        spot.addColorStop(0, 'rgba(0,0,0,0)');
        spot.addColorStop(0.55, 'rgba(6,8,16,0.45)');
        spot.addColorStop(1, 'rgba(4,5,12,0.78)');
        ctx.fillStyle = spot;
        ctx.fillRect(0, 0, this.viewW, this.viewH);

        // Stylized rotating radial action speed lines radiating from target
        ctx.save();
        ctx.strokeStyle = c.accent;
        ctx.globalAlpha = 0.26;
        ctx.lineWidth = 2;
        const lineCount = 16;
        const outerR = Math.max(this.viewW, this.viewH) * 0.72;
        for (let i = 0; i < lineCount; i++) {
          const ang = (i / lineCount) * Math.PI * 2 + this.worldTime * 0.65;
          const innerR = 68 + (i % 3) * 26;
          ctx.beginPath();
          ctx.moveTo(fx + Math.cos(ang) * innerR, fy + Math.sin(ang) * innerR);
          ctx.lineTo(fx + Math.cos(ang) * outerR, fy + Math.sin(ang) * outerR);
          ctx.stroke();
        }
        ctx.restore();

        // Crisp initial impact shutter flash
        if (elapsed < 0.18) {
          ctx.fillStyle = c.accent;
          ctx.globalAlpha = (1 - elapsed / 0.18) * 0.42;
          ctx.fillRect(0, 0, this.viewW, this.viewH);
          ctx.globalAlpha = 1;
        }
      } else {
        // Offscreen threat directional arrows for Bosses / Screamers / Boomers
        this.drawOffscreenIndicators(ctx, ox, oy);
        // Compact Corner Radar (tucked beneath top-right score HUD — clear of touch sticks)
        this.drawRadar(ctx);
      }

      // Wave banner in screen space
      if (this.waveBannerTimer > 0) {
        ctx.globalAlpha = Math.min(1, this.waveBannerTimer / 0.45);
        ctx.textAlign = 'center';
        ctx.font = '700 28px Silkscreen, monospace';
        ctx.fillStyle = 'rgba(12, 14, 22, 0.9)';
        ctx.fillText(this.waveBannerText, this.viewW / 2 + 2, 118);
        ctx.fillStyle = this.wave % 5 === 0 ? '#ff6f5e' : '#ffd166';
        ctx.fillText(this.waveBannerText, this.viewW / 2, 116);
        if (this.waveBannerSub) {
          ctx.font = '600 13px DM Sans, sans-serif';
          ctx.fillStyle = '#c8d1eb';
          ctx.fillText(this.waveBannerSub, this.viewW / 2, 138);
        }
        ctx.globalAlpha = 1;
      }
    }

    ctx.restore();
  }

  private drawOffscreenIndicators(ctx: CanvasRenderingContext2D, ox: number, oy: number): void {
    const pad = 34;
    const cx = this.viewW / 2;
    const cy = this.viewH / 2;

    // 1. Offscreen threat directional arrows (Bosses, Boomers, Screamers)
    for (const e of this.enemies) {
      if (!isBossKind(e.kind) && e.kind !== 'screamer' && e.kind !== 'boomer') continue;
      const sx = ox + e.x * this.renderScale;
      const sy = oy + e.y * this.renderScale;
      if (sx > 24 && sx < this.viewW - 24 && sy > 24 && sy < this.viewH - 24) continue;

      const angle = Math.atan2(sy - cy, sx - cx);
      const ix = Math.max(pad, Math.min(this.viewW - pad, sx));
      const iy = Math.max(pad + 56, Math.min(this.viewH - pad, sy));

      ctx.save();
      ctx.translate(ix, iy);
      ctx.rotate(angle);
      const isBoss = isBossKind(e.kind);
      ctx.fillStyle = isBoss ? '#ff4d5e' : e.kind === 'boomer' ? '#ff8a3d' : '#c28aff';
      ctx.beginPath();
      ctx.moveTo(isBoss ? 12 : 9, 0);
      ctx.lineTo(isBoss ? -7 : -6, isBoss ? -8 : -6);
      ctx.lineTo(isBoss ? -7 : -6, isBoss ? 8 : 6);
      ctx.closePath();
      ctx.fill();
      if (isBoss) {
        ctx.strokeStyle = '#fff1c2';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.restore();
    }

    // 2. Offscreen Secret Loot Stash arrows (golden diamond chevrons!)
    for (const st of this.stashes) {
      if (st.opened) continue;
      const sx = ox + st.x * this.renderScale;
      const sy = oy + st.y * this.renderScale;
      if (sx > 24 && sx < this.viewW - 24 && sy > 24 && sy < this.viewH - 24) continue;
      const angle = Math.atan2(sy - cy, sx - cx);
      const ix = Math.max(pad, Math.min(this.viewW - pad, sx));
      const iy = Math.max(pad + 56, Math.min(this.viewH - pad, sy));
      ctx.save();
      ctx.translate(ix, iy);
      ctx.rotate(angle);
      ctx.fillStyle = '#ffd166';
      ctx.strokeStyle = '#141722';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(0, -6);
      ctx.lineTo(-7, 0);
      ctx.lineTo(0, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 2b. Offscreen Stranded Survivor SOS beacons (teal cross chevrons!)
    for (const s of this.strandedSurvivors) {
      if (s.rescued) continue;
      const sx = ox + s.x * this.renderScale;
      const sy = oy + s.y * this.renderScale;
      if (sx > 24 && sx < this.viewW - 24 && sy > 24 && sy < this.viewH - 24) continue;
      const angle = Math.atan2(sy - cy, sx - cx);
      const ix = Math.max(pad, Math.min(this.viewW - pad, sx));
      const iy = Math.max(pad + 56, Math.min(this.viewH - pad, sy));
      ctx.save();
      ctx.translate(ix, iy);
      ctx.rotate(angle);
      ctx.fillStyle = '#5cd6c3';
      ctx.strokeStyle = '#0e1918';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(11, 0);
      ctx.lineTo(-6, -6);
      ctx.lineTo(-3, 0);
      ctx.lineTo(-6, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 3. Screen-edge Directional Hit Arrows when damaged!
    if (this.hitIndicators.length > 0) {
      const rx = Math.min(this.viewW, this.viewH) * 0.34;
      for (const hi of this.hitIndicators) {
        const a = Math.max(0, hi.life / hi.maxLife);
        ctx.save();
        ctx.translate(cx + Math.cos(hi.angle) * rx, cy + Math.sin(hi.angle) * rx);
        ctx.rotate(hi.angle);
        ctx.globalAlpha = Math.min(1, a * 1.15);
        ctx.fillStyle = '#ff3b52';
        ctx.strokeStyle = '#18070b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(15, 0);
        ctx.lineTo(-8, -11);
        ctx.lineTo(-3, 0);
        ctx.lineTo(-8, 11);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  private drawPlayer(ctx: CanvasRenderingContext2D): void {
    const p = this.player;
    const slot = this.getActiveSlot();
    const flip = Math.cos(p.angle) < 0;
    const speedMag = Math.hypot(p.vx, p.vy);
    const moving = speedMag > 16;
    const skin = SURVIVOR_SKIN_MAP[this.skinId];
    const survPair = this.bank.survivorByClass[skin.paletteClass];
    const frame = moving ? Math.floor(p.walkPhase) % survPair.frames.length : 1;
    const sprite = p.hitFlash > 0 ? survPair.flashFrames[frame] : survPair.frames[frame];

    // Smooth stride lean + vertical walk bob (or gentle idle breath)
    const walkBob = moving
      ? Math.abs(Math.sin(p.walkPhase * Math.PI * 0.5)) * -2.2
      : Math.sin(this.worldTime * 3.1) * 0.8;
    const moveLean = moving ? Math.max(-0.1, Math.min(0.1, p.vx / 1400)) : 0;
    const shadowStretch = moving ? 1 + Math.abs(Math.sin(p.walkPhase * Math.PI * 0.5)) * 0.16 : 1;

    ctx.save();
    ctx.translate(Math.round(p.x), Math.round(p.y));

    ctx.fillStyle = 'rgba(8, 10, 18, 0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 11, 10 * shadowStretch, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Fluttering class-tinted scarf tail trailing behind survivor's motion
    const scarfMain = skin.accent;
    const scarfDark =
      skin.paletteClass === 'recon' ? '#b87a1a' : skin.paletteClass === 'pyro' ? '#b52f20' : '#2a8f82';
    const scarfDirX = moving ? -p.vx / Math.max(40, speedMag) : flip ? 1 : -1;
    const scarfDirY = moving ? -p.vy / Math.max(40, speedMag) : 0.15;
    const flutter = Math.sin(this.worldTime * (moving ? 14 : 4.5)) * (moving ? 3.5 : 1.5);
    ctx.fillStyle = scarfDark;
    ctx.fillRect(
      Math.round(scarfDirX * 8 + flutter * 0.3),
      Math.round(-3 + walkBob + scarfDirY * 3 + flutter * 0.4),
      5,
      3
    );
    ctx.fillStyle = scarfMain;
    ctx.fillRect(
      Math.round(scarfDirX * 12 + flutter * 0.6),
      Math.round(-2 + walkBob + scarfDirY * 5 + flutter * 0.7),
      4,
      2
    );

    if (p.overdriveTimer > 0) {
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.78)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 2, 15 + Math.sin(this.worldTime * 12) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (p.invuln > 0 && p.hitFlash <= 0 && Math.floor(this.worldTime * 18) % 2 === 0) {
      ctx.globalAlpha = 0.6;
    }

    // Dash ghost trail: fading afterimages behind the survivor
    for (const tr of p.dashTrail) {
      const alpha = Math.max(0, tr.life / 0.25);
      ctx.save();
      ctx.translate(Math.round(tr.x - p.x), Math.round(tr.y - p.y));
      ctx.globalAlpha = alpha * 0.5;
      ctx.drawImage(sprite, -14, -26, 28, 39);
      ctx.restore();
    }

    ctx.save();
    ctx.translate(0, Math.round(walkBob));
    ctx.rotate(moveLean);
    ctx.scale(flip ? -p.squashX : p.squashX, p.squashY);
    ctx.drawImage(sprite, -14, -26, 28, 39);
    ctx.restore();

    ctx.save();
    ctx.translate(0, Math.round(walkBob * 0.6));
    ctx.rotate(p.angle);

    // Subtle tactical aim line only when armed
    if (slot && this.state === 'PLAYING' && !this.cutscene) {
      ctx.strokeStyle = 'rgba(221, 217, 204, 0.14)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.moveTo(22, 0);
      ctx.lineTo(108, 0);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    if (flip) ctx.scale(1, -1);
    let wx = Math.round(4 - p.recoil * 1.15);
    let wW = 14;
    if (slot) {
      const ws = slot.evolved ? this.bank.evolvedWeapons[slot.id] : this.bank.weapons[slot.id];
      const wScale = slot.evolved ? 1.54 : 1.42;
      wW = ws.canvas.width * wScale;
      const wH = ws.canvas.height * wScale;
      const recoilTilt = -Math.min(0.28, p.recoil * 0.048);
      ctx.save();
      ctx.translate(wx, -3);
      ctx.rotate(recoilTilt);
      ctx.drawImage(ws.canvas, 0, Math.round(-wH / 2 + 2), Math.round(wW), Math.round(wH));
      ctx.restore();
    } else if (this.shoveSlashTimer > 0) {
      // Bare-handed push fists thrust outward
      const thrust = (this.shoveSlashTimer / 0.16) * 8;
      ctx.fillStyle = '#141019';
      ctx.fillRect(Math.round(8 + thrust), -6, 6, 5);
      ctx.fillRect(Math.round(8 + thrust), 1, 6, 5);
      ctx.fillStyle = '#e5b892';
      ctx.fillRect(Math.round(9 + thrust), -5, 4, 3);
      ctx.fillRect(Math.round(9 + thrust), 2, 4, 3);
    }

    // Bare-handed push arc OR armed chained melee weapon slash
    if (this.shoveSlashTimer > 0) {
      if (!slot) {
        const t = this.shoveSlashTimer / 0.16;
        const arcR = 24 + (1 - t) * 18;
        ctx.save();
        ctx.rotate(this.shoveSlashAngle - p.angle);
        ctx.globalAlpha = Math.min(1, t * 0.9);
        ctx.strokeStyle = '#d9d3c3';
        ctx.lineWidth = 3 * t + 1;
        ctx.beginPath();
        ctx.arc(0, 0, arcR, -0.78, 0.78);
        ctx.stroke();
        ctx.restore();
      } else {
        const mDef = MELEE_WEAPONS[this.meleeId];
        const maxT = this.meleeId === 'chainsaw' ? 0.28 : 0.22;
        const t = this.shoveSlashTimer / maxT;
        const arcR = mDef.reach * 0.72 + (1 - t) * 18;
        ctx.save();
        ctx.rotate(this.shoveSlashAngle - p.angle);
        ctx.globalAlpha = Math.min(1, t * 1.25);
        ctx.strokeStyle = this.relics.includes('ember_heart') ? '#ff944d' : mDef.slashColor;
        ctx.lineWidth = (this.meleeId === 'chainsaw' ? 9 : this.meleeId === 'fire_axe' ? 7 : 5) * t + 1;
        ctx.beginPath();
        ctx.arc(0, 0, arcR, -mDef.halfCone * 0.9, mDef.halfCone * 0.9);
        ctx.stroke();
        ctx.strokeStyle = this.meleeId === 'chainsaw' ? '#ffd166' : '#ffffff';
        ctx.lineWidth = 2.2 * t;
        ctx.setLineDash(this.meleeId === 'chainsaw' ? [6, 4] : []);
        ctx.beginPath();
        ctx.arc(0, 0, arcR + 6, -mDef.halfCone * 0.76, mDef.halfCone * 0.76);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
    }

    // Sharp directional muzzle flash petal on shot
    if (slot && p.muzzleFlash > 0) {
      const mAmt = Math.min(1, p.muzzleFlash / 0.075);
      const tipX = wx + wW - 1;
      const tipY = 0;
      const flLen = 10 + mAmt * 12;
      ctx.fillStyle = '#ffd27d';
      ctx.beginPath();
      ctx.moveTo(tipX, tipY - 3 * mAmt);
      ctx.lineTo(tipX + flLen, tipY);
      ctx.lineTo(tipX, tipY + 3 * mAmt);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(tipX + 2, tipY, 2.5 + mAmt * 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.restore();
    ctx.globalAlpha = 1;
  }

  private drawEnemy(ctx: CanvasRenderingContext2D, e: Enemy): void {
    const pair =
      e.kind === 'shambler' || e.kind === 'runner'
        ? this.bank.zombieOutfits[e.outfit][e.kind]
        : this.bank.enemies[e.kind];
    const frame = Math.floor(e.walkPhase) % pair.frames.length;
    const sprite = e.hitFlash > 0 ? pair.flashFrames[frame] : pair.frames[frame];
    const flip = Math.cos(e.angle) < 0;

    // Distinct procedural walk gait kinematics (sway, bob, tilt, twitch!)
    let gaitBob = 0;
    let gaitTilt = 0;
    const limping = e.limbsLost >= 1;
    switch (e.gait) {
      case 'bound':
        gaitBob = -Math.abs(Math.sin(e.walkPhase * Math.PI * 0.5)) * 3.4;
        gaitTilt = 0.14 + Math.sin(e.walkPhase * Math.PI * 0.5) * 0.08;
        break;
      case 'limp':
        gaitBob = Math.sin(e.walkPhase * Math.PI * 0.5) > 0.2 ? 1.4 : -1.6;
        gaitTilt = Math.sin(e.walkPhase * Math.PI * 0.5) * 0.22 + 0.08;
        break;
      case 'waddle':
        gaitBob = -Math.abs(Math.cos(e.walkPhase * Math.PI * 0.5)) * 1.8;
        gaitTilt = Math.sin(e.walkPhase * Math.PI * 0.5) * 0.16;
        break;
      case 'twitch':
        gaitBob = (frame % 2 === 0 ? -1.4 : 0.8) + Math.sin(this.worldTime * 28 + e.id) * 0.6;
        gaitTilt = Math.sin(this.worldTime * 19 + e.id * 3) * 0.15;
        break;
      default: // shamble
        gaitBob = -Math.abs(Math.sin(e.walkPhase * Math.PI * 0.5)) * 1.5;
        gaitTilt = Math.sin(e.walkPhase * Math.PI * 0.5) * 0.09;
        break;
    }
    if (limping) {
      gaitTilt += Math.sin(e.walkPhase * Math.PI * 0.5) * 0.14 + 0.07;
      gaitBob += frame === 2 ? 1.5 : 0;
    }

    const isTallZombie =
      e.kind === 'shambler' ||
      e.kind === 'runner' ||
      e.kind === 'riot' ||
      e.kind === 'stalker' ||
      e.kind === 'spitter' ||
      e.kind === 'screamer';
    let drawW = isTallZombie ? 30 : 32;
    let drawH = isTallZombie ? 40 : 32;
    if (e.kind === 'brute') {
      drawW = 42;
      drawH = 44;
    } else if (e.kind === 'boomer') {
      drawW = 36;
      drawH = 40;
    } else if (e.kind === 'boss_amalgam') {
      // Preserve true 2:1 pixel matrix aspect ratio so bosses look imposing instead of squashed!
      const sc = 3.35 * e.mergeScale;
      drawW = Math.round(sprite.width * sc);
      drawH = Math.round(sprite.height * sc);
    } else if (isBossKind(e.kind)) {
      const sc = e.kind === 'boss_juggernaut' ? 3.25 : 3.1;
      drawW = Math.round(sprite.width * sc);
      drawH = Math.round(sprite.height * sc);
    } else if (e.enraged) {
      drawW = Math.round(drawW * 1.15);
      drawH = Math.round(drawH * 1.15);
    }

    ctx.save();
    ctx.translate(Math.round(e.x), Math.round(e.y));
    if (e.kind === 'stalker') {
      ctx.globalAlpha = Math.max(0.18, Math.min(1, e.stalkerAlpha));
    }

    ctx.fillStyle = 'rgba(8, 10, 18, 0.45)';
    ctx.beginPath();
    ctx.ellipse(0, e.radius * 0.72, e.radius * (e.crawling ? 1.15 : 0.95), e.radius * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();

    // Amalgam dual pulsing crimson flesh tendrils latching onto victims!
    if (e.kind === 'boss_amalgam' && e.mergeTargets.length > 0) {
      for (const mt of e.mergeTargets) {
        const tx = mt.x - e.x;
        const ty = mt.y - e.y;
        const wave = Math.sin(this.worldTime * 18 + tx) * 6;
        ctx.strokeStyle = 'rgba(130, 16, 36, 0.85)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(tx * 0.5 + wave, ty * 0.5 - wave, tx, ty);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 82, 110, 0.9)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(tx * 0.5 + wave, ty * 0.5 - wave, tx, ty);
        ctx.stroke();
      }
    }

    // Elite Champion gold crown aura + colorblind hatching pattern!
    if (e.isElite) {
      ctx.strokeStyle = 'rgba(255, 214, 92, 0.9)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(-5, -e.radius - 20, 10, 4);
      ctx.fillRect(-5, -e.radius - 23, 2, 3);
      ctx.fillRect(-1, -e.radius - 24, 2, 4);
      ctx.fillRect(3, -e.radius - 23, 2, 3);
      // Colorblind-friendly cross-hatch on crown base
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let i = -6; i <= 6; i += 3) {
        ctx.moveTo(i, -e.radius - 18);
        ctx.lineTo(i, -e.radius - 14);
      }
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-6, -e.radius - 16);
      ctx.lineTo(6, -e.radius - 16);
      ctx.stroke();
    }

    // Enraged / Blood Moon aura
    if (e.enraged || (this.bloodMoonTimer > 0 && !isBossKind(e.kind))) {
      ctx.strokeStyle = e.enraged ? 'rgba(255, 77, 109, 0.9)' : 'rgba(235, 36, 56, 0.55)';
      ctx.lineWidth = e.enraged ? 2.2 : 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 3, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Stall-Escalation Mutation Aura
    if ((e.mutationTier ?? 0) > 0 && !isBossKind(e.kind)) {
      const mTier = e.mutationTier ?? 1;
      const pulse = 0.5 + Math.sin(this.worldTime * 8 + e.id) * 0.35;
      ctx.strokeStyle =
        mTier >= 3
          ? `rgba(255, 70, 96, ${0.55 + pulse * 0.35})`
          : mTier === 2
            ? `rgba(218, 96, 255, ${0.45 + pulse * 0.3})`
            : `rgba(235, 168, 66, ${0.4 + pulse * 0.25})`;
      ctx.lineWidth = mTier >= 3 ? 2.4 : 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 3 + mTier * 1.2, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Rally aura from Screamer
    if (e.rallyTimer > 0) {
      ctx.strokeStyle = 'rgba(194, 138, 255, 0.65)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 4, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Spitter / Screamer / Mutated Spore Lob charge glow
    if (e.windupTimer > 0 && (e.windupType === 'spit' || e.windupType === 'screech')) {
      const isMutantLob = (e.mutationTier ?? 0) >= 2 && e.windupType === 'spit' && e.kind !== 'spitter';
      ctx.fillStyle =
        e.windupType === 'screech'
          ? 'rgba(194, 138, 255, 0.42)'
          : isMutantLob
            ? 'rgba(200, 100, 255, 0.44)'
            : 'rgba(140, 224, 79, 0.4)';
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 8 + Math.sin(this.worldTime * 22) * 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Mutated Tier 1+ / Stalker directional lunge telegraph vector!
    if (e.windupTimer > 0 && e.windupType === 'lunge') {
      const lx = this.player.x - e.x;
      const ly = this.player.y - e.y;
      const ld = Math.hypot(lx, ly) || 1;
      const lineLen = Math.min(108, ld);
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 200, 87, 0.78)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo((lx / ld) * lineLen, (ly / ld) * lineLen);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255, 184, 77, 0.25)';
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Clear boss slam & summon ground telegraph rings!
    if (isBossKind(e.kind) && e.windupTimer > 0 && (e.windupType === 'slam' || e.windupType === 'summon')) {
      const slamR = e.windupType === 'slam' ? (e.slamRadius || 96) : 76;
      ctx.save();
      ctx.strokeStyle = e.windupType === 'summon' ? 'rgba(182, 114, 255, 0.85)' : 'rgba(255, 92, 92, 0.88)';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, slamR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = e.windupType === 'summon' ? 'rgba(163, 102, 255, 0.14)' : 'rgba(255, 82, 82, 0.16)';
      ctx.beginPath();
      ctx.arc(0, 0, slamR * Math.max(0.18, 1 - e.windupTimer / 0.72), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Subtle boss phase pips above silhouette
    if (isBossKind(e.kind)) {
      const totalPips = e.kind === 'boss_warden' ? 3 : 2;
      const activePhase = e.kind === 'boss_warden' ? e.wardenPhase : e.enraged ? 2 : 1;
      const startX = -((totalPips - 1) * 9) / 2;
      for (let pi = 0; pi < totalPips; pi++) {
        ctx.fillStyle = pi < activePhase ? (activePhase >= 2 ? '#ff6b7a' : '#ffd166') : 'rgba(255,255,255,0.22)';
        ctx.fillRect(Math.round(startX + pi * 9 - 2), Math.round(-drawH + 2), 5, 4);
      }
    }

    ctx.save();
    const spawnScale = 1 - e.spawnAnim * 0.9;
    const absorbS = e.beingAbsorbed ? (e.absorbScale ?? 0.8) : 1;
    const crawlSqX = e.crawling ? 1.18 : 1;
    const crawlSqY = e.crawling ? 0.56 : 1;
    const crawlYOff = e.crawling ? 5 + Math.abs(Math.sin(e.walkPhase * 1.4)) * 1.5 : 0;
    // Boomer low-HP swelling: pulsing visual warning before detonation!
    const boomerSwell = e.kind === 'boomer' && e.hp / e.maxHp < 0.3
      ? 1 + Math.sin(this.worldTime * 14) * 0.08
      : 1;
    ctx.translate(0, Math.round(gaitBob + crawlYOff));
    ctx.scale(
      (flip ? -1 : 1) * e.squash * spawnScale * absorbS * crawlSqX * boomerSwell,
      (2 - e.squash) * spawnScale * absorbS * crawlSqY * boomerSwell
    );
    ctx.rotate(
      gaitTilt +
        (e.crawling ? Math.sin(e.walkPhase * 1.6) * 0.24 : 0) +
        (e.beingAbsorbed ? Math.sin(this.worldTime * 32 + e.id) * 0.28 : 0)
    );
    ctx.drawImage(
      sprite,
      Math.round(-drawW / 2),
      isBossKind(e.kind)
        ? Math.round(-drawH + 14)
        : isTallZombie || e.kind === 'brute' || e.kind === 'boomer'
          ? Math.round(-drawH + 14)
          : Math.round(-drawH / 2 - 2),
      drawW,
      drawH
    );

    // Distinct visual mutation traits (T1 amber veins, T2 violet spines, T3 crimson volatile crest)
    if ((e.mutationTier ?? 0) > 0 && !isBossKind(e.kind)) {
      const mt = e.mutationTier ?? 1;
      const topY = isTallZombie || e.kind === 'brute' || e.kind === 'boomer' ? -drawH + 15 : -drawH / 2 - 2;
      if (mt >= 1) {
        // Amber glowing veined eyes & shoulder pustules
        ctx.fillStyle = mt >= 3 ? '#ff4d6d' : mt === 2 ? '#e08aff' : '#ffc857';
        ctx.fillRect(-3, topY + 6, 2, 2);
        ctx.fillRect(1, topY + 6, 2, 2);
        ctx.fillRect(-6, topY + 14, 2, 3);
        ctx.fillRect(4, topY + 15, 2, 3);
      }
      if (mt >= 2) {
        // Dorsal hunched violet spore spines
        ctx.fillStyle = mt >= 3 ? '#ff5c7a' : '#c864ff';
        ctx.fillRect(-6, topY + 9, 3, 2);
        ctx.fillRect(-8, topY + 11, 2, 3);
        ctx.fillRect(4, topY + 9, 3, 2);
        ctx.fillRect(6, topY + 11, 2, 3);
      }
      if (mt >= 3) {
        // Crackling crimson volatile crest
        const cPulse = Math.sin(this.worldTime * 14 + e.id) > 0 ? 1 : 0;
        ctx.fillStyle = '#ff2a4d';
        ctx.fillRect(-2, topY - 4 - cPulse, 4, 4);
        ctx.fillStyle = '#ffe082';
        ctx.fillRect(-1, topY - 2 - cPulse, 2, 2);
      }
    }

    // Biome-exclusive district zombie variant badges & gear overlays
    if (e.districtVariant === 'warden_scout') {
      // Town Square patrol officer: teal cap band & chest badge
      ctx.fillStyle = '#58c9b9';
      ctx.fillRect(-5, -drawH + 20, 10, 2);
      ctx.fillRect(2, -drawH + 28, 3, 3);
    } else if (e.districtVariant === 'rail_runner') {
      // Subway conductor: glowing amber headlamp cone sweeping ahead
      ctx.save();
      ctx.fillStyle = 'rgba(255, 214, 102, 0.16)';
      ctx.beginPath();
      ctx.moveTo(4, -drawH + 21);
      ctx.lineTo(36, -drawH + 10);
      ctx.lineTo(36, -drawH + 34);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(2, -drawH + 20, 3, 3);
      ctx.restore();
    } else if (e.districtVariant === 'rooftop_roofer') {
      // Rooftop hazmat roofer: bright safety vest stripes & lime spore canister
      ctx.fillStyle = '#e8c547';
      ctx.fillRect(-6, -drawH + 27, 12, 2);
      ctx.fillStyle = '#92e04f';
      ctx.fillRect(-8, -drawH + 23, 3, 6);
    } else if (e.districtVariant === 'mist_revenant') {
      // Cemetery mist revenant: pale spectral veil glint & lantern dot
      const gAlpha = 0.45 + Math.sin(this.worldTime * 6 + e.id) * 0.25;
      ctx.fillStyle = `rgba(148, 232, 224, ${gAlpha})`;
      ctx.fillRect(6, -drawH + 24, 3, 4);
      ctx.strokeStyle = `rgba(148, 232, 224, ${gAlpha * 0.65})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, -10, e.radius + 3, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Boomer low-HP swelling glow: pulsing orange-red halo warns of imminent detonation!
    if (e.kind === 'boomer' && e.hp / e.maxHp < 0.3) {
      const swellAlpha = 0.35 + Math.sin(this.worldTime * 18 + e.id) * 0.25;
      ctx.strokeStyle = `rgba(255, 138, 61, ${swellAlpha})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 6 + Math.sin(this.worldTime * 18) * 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = `rgba(255, 138, 61, ${swellAlpha * 0.15})`;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 10, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle shattered-guard indicator on riot worker (sprite already carries Image 1 STOP sign!)
    if (e.kind === 'riot' && e.shieldBrokenTimer > 0) {
      ctx.strokeStyle = 'rgba(124, 232, 218, 0.8)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(0, -6, 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Iron Warden boss phase glow visor ring
    if (e.kind === 'boss_warden' && e.wardenPhase >= 2) {
      ctx.strokeStyle = e.wardenPhase === 3 ? '#ff5d47' : '#e0b25c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, Math.round(drawW * 0.36), 0, Math.PI * 2);
      ctx.stroke();
    }

    // Chilled frost tint
    if (e.chillTimer > 0) {
      ctx.strokeStyle = 'rgba(108, 200, 232, 0.85)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 2, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Embedded absorbed zombie eyes & writhing arms bulging out of The Amalgam!
    if (e.kind === 'boss_amalgam' && e.mergeCount > 0) {
      for (let m = 0; m < Math.min(8, e.mergeCount); m++) {
        const a = (m / Math.max(1, e.mergeCount)) * Math.PI * 2 + this.worldTime * 0.9;
        const rx = Math.cos(a) * (drawW * 0.28);
        const ry = Math.sin(a) * (drawH * 0.26);
        ctx.fillStyle = '#ffe08a';
        ctx.fillRect(Math.round(rx) - 1, Math.round(ry) - 1, 2, 2);
        ctx.fillStyle = '#ff4d6d';
        ctx.fillRect(Math.round(rx * 1.18), Math.round(ry * 1.18), 3, 2);
      }
    }

    // Visual Limb-Loss / Torn Crimson Stump + Bone Fleck markers on active mutilated zombies!
    if (e.limbsLost >= 1) {
      ctx.fillStyle = '#12080a';
      ctx.fillRect(Math.round(drawW * 0.16), -4, 7, 7);
      ctx.fillStyle = '#b81f2c';
      ctx.fillRect(Math.round(drawW * 0.18), -3, 5, 5);
      ctx.fillStyle = '#ebe3cf';
      ctx.fillRect(Math.round(drawW * 0.26), -1, 2, 2);
    }
    if (e.limbsLost >= 2) {
      ctx.fillStyle = '#12080a';
      ctx.fillRect(Math.round(-drawW * 0.26), Math.round(drawH * 0.18), 7, 6);
      ctx.fillStyle = '#b81f2c';
      ctx.fillRect(Math.round(-drawW * 0.24), Math.round(drawH * 0.2), 5, 4);
      ctx.fillStyle = '#ebe3cf';
      ctx.fillRect(Math.round(-drawW * 0.22), Math.round(drawH * 0.28), 2, 2);
    }
    ctx.restore();

    // Glowing crimson eyes when enraged or during Blood Moon
    if (e.enraged || this.bloodMoonTimer > 0) {
      ctx.fillStyle = this.bloodMoonTimer > 0 ? '#ff2a4d' : '#ff4d6d';
      ctx.fillRect(-3, -drawH / 2 + 6, 3, 2);
      ctx.fillRect(2, -drawH / 2 + 6, 3, 2);
    }

    if (!isBossKind(e.kind) && e.hp < e.maxHp) {
      const bw = e.kind === 'brute' ? 28 : 20;
      const pct = Math.max(0, e.hp / e.maxHp);
      ctx.fillStyle = '#12141c';
      ctx.fillRect(-bw / 2 - 1, -drawH / 2 - 7, bw + 2, 5);
      ctx.fillStyle = e.burnTimer > 0 ? '#ff7043' : '#e04f3e';
      ctx.fillRect(-bw / 2, -drawH / 2 - 6, Math.round(bw * pct), 3);
    }

    ctx.restore();
  }

  // ---- Weather, Map Events, Lighting, Radar & Achievements ----

  private tryUnlockAchievement(id: AchievementId): void {
    const def = ACHIEVEMENT_MAP[id];
    if (!def) return;
    const { unlockedNow, totalShards } = unlockAchievement(id, def.rewardShards);
    if (!unlockedNow) return;
    this.meta.shards = totalShards;
    if (!this.runAchievements.includes(id)) this.runAchievements.push(id);
    this.toastQueue.push({
      id: this.nextToastId++,
      title: `Medal: ${def.name}`,
      subtitle: `+${def.rewardShards} Dusk Shards`,
      accent: def.accent,
    });
    gameAudio.playAchievement();
  }

  private updateToast(dt: number): void {
    if (this.activeToast) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.activeToast = null;
        this.emitHud(true);
      }
    } else if (this.toastQueue.length > 0) {
      this.activeToast = this.toastQueue.shift()!;
      this.toastTimer = 2.9;
      this.emitHud(true);
    }
  }

  private showMapEvent(
    label: string,
    duration = 2.8,
    priority: 1 | 2 | 3 = 2,
    onceKey?: string
  ): void {
    const accepted = this.eventQueue.enqueue({
      id: label,
      label,
      priority,
      duration,
      onceKey,
    });
    if (accepted && this.eventQueue.current) {
      this.mapEventLabel = this.eventQueue.current.label;
      this.mapEventTimer = this.eventQueue.current.duration;
      this.emitHud(true);
    }
  }

  private getChunkDecalForRun(key: string, createIfMissing = true): HTMLCanvasElement | null {
    return getChunkDecalCanvas(key, createIfMissing, this.worldSeed);
  }

  private resetWorldEffects(): void {
    this.damageQueue.clear();
    this.eventQueue.reset();
    this.flowField.invalidate();
    this.enemyGrid.clear();
    this.particleCursor = 0;
  }

  private initWeather(): void {
    this.weatherStreaks = [];
    for (let i = 0; i < 42; i++) {
      this.weatherStreaks.push({
        x: Math.random() * 1400,
        y: Math.random() * 900,
        len: 10 + Math.random() * 14,
        spd: 360 + Math.random() * 220,
      });
    }
    this.fogBands = [];
    for (let i = 0; i < 5; i++) {
      this.fogBands.push({
        x: Math.random() * 1400 - 200,
        y: i * 155 + Math.random() * 40,
        w: 360 + Math.random() * 260,
        h: 72 + Math.random() * 40,
        vx: (i % 2 === 0 ? 1 : -1) * (12 + Math.random() * 14),
        alpha: 0.08 + Math.random() * 0.06,
      });
    }
  }

  private updateWeather(dt: number): void {
    if (this.lightningFlash > 0) {
      this.lightningFlash = Math.max(0, this.lightningFlash - dt * 3.1);
      if (this.lightningFlash <= 0.12) this.lightningBolt = null;
    }

    if (this.state === 'PLAYING') {
      this.inShelter = this.isPointInCover(this.player.x, this.player.y);

      this.weatherTimer -= dt;
      if (this.weatherTimer <= 0) {
        this.weatherTimer = 13 + Math.random() * 10;
        const r = Math.random();
        let next: WeatherKind = 'clear';
        if (this.wave <= 1) {
          // Keep Wave 1 free of hazardous acid rain / storms so onboarding stays clean
          next = r < 0.25 ? 'fog' : r < 0.5 ? 'rain' : r < 0.72 ? 'wind' : 'clear';
        } else if (this.mapId === 'rooftop') {
          next = r < 0.34 ? 'storm' : r < 0.56 ? 'acid' : r < 0.78 ? 'rain' : r < 0.9 ? 'fog' : 'wind';
        } else if (this.mapId === 'cemetery') {
          next = r < 0.36 ? 'fog' : r < 0.56 ? 'wind' : r < 0.74 ? 'acid' : r < 0.88 ? 'rain' : 'clear';
        } else if (this.mapId === 'subway') {
          next = r < 0.34 ? 'fog' : r < 0.56 ? 'wind' : r < 0.7 ? 'acid' : 'clear';
        } else {
          next = r < 0.24 ? 'acid' : r < 0.44 ? 'fog' : r < 0.64 ? 'storm' : r < 0.82 ? 'rain' : r < 0.92 ? 'wind' : 'clear';
        }
        this.weatherKind = next;
        const gustAngle = (Math.random() < 0.5 ? 0 : Math.PI) + (Math.random() - 0.5) * 0.7;
        this.windDirX = Math.cos(gustAngle);
        this.windDirY = Math.sin(gustAngle);
        this.windStrength = next === 'storm' ? 92 : next === 'wind' ? 68 : next === 'acid' ? 32 : 0;
        this.weatherLabel =
          next === 'storm'
            ? 'THUNDERSTORM'
            : next === 'acid'
              ? 'ACID RAIN'
              : next === 'fog'
                ? 'HEAVY FOG'
                : next === 'rain'
                  ? 'SLIPPERY RAIN'
                  : next === 'wind'
                    ? 'WIND GUSTS'
                    : null;
        if (next === 'wind' || next === 'storm') gameAudio.playWindGust();
        if (next === 'acid') gameAudio.playAcidHiss();
      }

      // Acid Rain: lightly damages exposed player & zombies under cover rules!
      if (this.weatherKind === 'acid') {
        this.acidTickTimer -= dt;
        // Caustic ground fizz droplets around player viewport
        if (Math.random() < 0.55) {
          const sx = this.player.x + (Math.random() - 0.5) * this.viewW * 0.9;
          const sy = this.player.y + (Math.random() - 0.5) * this.viewH * 0.9;
          if (!this.isPointInCover(sx, sy)) {
            this.spawnBurst(sx, sy, 2, '#9ce856', 45, 0.22, 2);
          }
        }
        if (this.acidTickTimer <= 0) {
          this.acidTickTimer = 1.65;
          if (!this.inShelter && this.player.hp > 12) {
            this.player.hp = Math.max(12, this.player.hp - 2);
            this.player.hitFlash = Math.max(this.player.hitFlash, 0.08);
            this.spawnBurst(this.player.x, this.player.y - 6, 4, '#9ce856', 65, 0.28, 2);
            this.spawnFloat(this.player.x, this.player.y - 22, '-2 ACID', '#a3e635', 0.65);
            gameAudio.playAcidHiss();
          }
          // Light corrosion tick on exposed zombies
          for (const e of this.enemies) {
            if (isBossKind(e.kind)) continue;
            if (!this.isPointInCover(e.x, e.y)) {
              const acidDmg = Math.max(2, Math.round(e.maxHp * 0.035));
              e.hp = Math.max(1, e.hp - acidDmg);
              e.hitFlash = Math.max(e.hitFlash, 0.05);
            }
          }
        }
      }
    }

    // Thunderstorm & rooftop lightning bolts with rolling thunder audio
    if ((this.weatherKind === 'storm' || this.mapId === 'rooftop') && this.state === 'PLAYING') {
      this.lightningTimer -= dt;
      if (this.lightningTimer <= 0) {
        this.lightningTimer = (this.weatherKind === 'storm' ? 6.5 : 13) + Math.random() * 9;
        this.lightningFlash = 1;
        // Generate crisp jagged sky-to-horizon bolt path
        const startX = this.viewW * (0.15 + Math.random() * 0.7);
        const pts: Array<{ x: number; y: number }> = [{ x: startX, y: 0 }];
        let bx = startX;
        let by = 0;
        const segs = 7;
        for (let i = 1; i <= segs; i++) {
          bx += (Math.random() - 0.5) * 68;
          by = (this.viewH * 0.65 * i) / segs;
          pts.push({ x: bx, y: by });
        }
        this.lightningBolt = pts;
        this.addShake(this.weatherKind === 'storm' ? 4.5 : 2.5);
        gameAudio.playLightning();
        gameAudio.playThunderRumble();
        // Lightning strikes electrify nearby open rain puddles!
        for (const pud of this.puddles) {
          if (Math.hypot(pud.x - this.player.x, pud.y - this.player.y) < 560 && Math.random() < 0.45) {
            pud.electrifiedTimer = 5.5;
          }
        }
      }
    }

    const windSlant = this.windStrength > 0 ? this.windDirX * (this.windStrength * 1.9) : -105;
    const speedScale = this.weatherKind === 'storm' ? 1.35 : this.weatherKind === 'acid' ? 1.05 : 1;
    for (const s of this.weatherStreaks) {
      s.x += windSlant * dt;
      s.y += s.spd * speedScale * dt;
      if (s.y > this.viewH + 30 || s.x < -40 || s.x > this.viewW + 40) {
        s.x = Math.random() * (this.viewW + 240) - 120;
        s.y = -20 - Math.random() * 80;
      }
    }
    for (const fb of this.fogBands) {
      fb.x += (fb.vx + this.windDirX * this.windStrength * 0.35) * dt;
      if (fb.x > this.viewW + 120) fb.x = -fb.w - 40;
      if (fb.x + fb.w < -120) fb.x = this.viewW + 40;
    }
  }

  private startCutscene(
    focusX: number,
    focusY: number,
    title: string,
    subtitle: string,
    accent: string,
    duration = 2.0,
    category: 'boss' | 'evolution' | 'legendary' = 'boss',
    iconUrl?: string
  ): void {
    this.cutscene = {
      active: true,
      timer: duration,
      duration,
      focusX,
      focusY,
      title,
      subtitle,
      accent,
      prevZoom: this.renderScale,
      category,
      iconUrl,
    };
    this.heldKeys.clear();
    this.mouseDown = false;
    gameAudio.playCutsceneBoom();
    this.addShake(9);
    this.spawnRing(focusX, focusY, 108, accent, 0.55, 4);
    this.emitHud(true);
  }

  private triggerBloodMoon(duration = 20): void {
    this.bloodMoonTimer = duration;
    gameAudio.playBloodMoon();
    this.addShake(8);
    this.showMapEvent('BLOOD MOON RISING · PULANG BUWAN!', 4.0);
    gameAudio.playTagalogLine('Pulang buwan… labas lahat sila!', 'survivor', 'fil-PH', 3);
    this.spawnRing(this.player.x, this.player.y, 240, '#e02840', 0.8, 5);
    // Summon 2 blood-crazed runners nearby to kick off the crimson surge!
    for (let k = 0; k < 2; k++) {
      if (this.enemies.length < 28) {
        this.spawnEnemy('runner', this.pickNearbyGateIndex());
      }
    }
  }

  private openSecretStash(st: SecretStash): void {
    if (st.opened) return;
    st.opened = true;
    this.openedStashIds.add(st.id);
    const sx = st.x;
    const sy = st.y;
    const found = this.openedStashIds.size;
    this.spawnRevealCache(sx, sy, '#ffd166', 'SECRET STASH', 0.72, true, () => {
      const bonusShards = this.computeShardGain(16);
      this.runShards += bonusShards;
      this.player.hp = this.player.maxHp;
      this.player.molotovs = this.player.maxMolotovs;
      this.turretStock = Math.min(this.maxTurrets, this.turretStock + 1);
      this.mineStock = Math.min(this.maxMines, this.mineStock + 1);
      this.player.overdriveTimer = Math.max(this.player.overdriveTimer, 4.5);
      this.addScore(420);
      const rar = rollWeaponRarity(this.wave, 1);
      this.spawnPickup(sx - 18, sy + 12, 'weapon_drop', pickScavengeWeaponId(this.wave + 1), undefined, rar);
      this.spawnPickup(sx + 18, sy + 12, 'ammo');
      gameAudio.playStashOpen();
      this.spawnFloat(sx, sy - 24, `STASH! +${bonusShards} SHARDS`, '#ffd166', 1.05);
      this.toastQueue.push({
        id: this.nextToastId++,
        title: `Secret Stash #${found}`,
        subtitle: `${WEAPON_RARITIES[rar].label} Drop, Full Heal & Overdrive!`,
        accent: '#ffd166',
      });
      this.emitHud(true);
    });
  }

  private updateWorldExploreAndHazards(dt: number): void {
    const p = this.player;

    // 1. Secret Loot Stashes: walk near to open + sparkle cue
    for (const st of this.stashes) {
      st.hitFlash = Math.max(0, st.hitFlash - dt);
      if (st.opened) continue;
      if (Math.random() < 0.08) {
        this.spawnBurst(st.x + (Math.random() - 0.5) * 18, st.y - 4, 1, '#ffd166', 28, 0.45, 2);
      }
      if (Math.hypot(p.x - st.x, p.y - st.y) < 34) {
        this.openSecretStash(st);
      }
    }

    // 2. Barricade & Alarm Car hit flashes + player collision
    for (const bar of this.barricades) {
      if (bar.hp <= 0) continue;
      bar.hitFlash = Math.max(0, bar.hitFlash - dt);
      this.resolveCircleRect(p, { id: bar.id, kind: 'crate', x: bar.x, y: bar.y, w: bar.w, h: bar.h, blocksBullets: true });
    }

    for (const car of this.alarmCars) {
      if (car.exploded) continue;
      car.hitFlash = Math.max(0, car.hitFlash - dt);
      this.resolveCircleRect(p, { id: car.id, kind: 'crate', x: car.x, y: car.y, w: car.w, h: car.h, blocksBullets: true });
      if (car.alarmTimer > 0) {
        car.alarmTimer -= dt;
        car.alarmChirp -= dt;
        if (car.alarmChirp <= 0) {
          car.alarmChirp = 0.72;
          gameAudio.playCarAlarm();
          this.spawnRing(car.x + car.w / 2, car.y + car.h / 2, 120, '#ff8a4c', 0.35, 2);
        }
        if (car.alarmTimer <= 0) {
          this.explodeAlarmCar(car);
        }
      }
    }

    // 2b. Electrified Puddles zap & stun zombies standing inside!
    for (const pud of this.puddles) {
      if (pud.electrifiedTimer <= 0) continue;
      pud.electrifiedTimer = Math.max(0, pud.electrifiedTimer - dt);
      pud.zapTick -= dt;
      if (pud.zapTick <= 0) {
        pud.zapTick = 0.42;
        for (let i = 0; i < this.enemies.length; i++) {
          const e = this.enemies[i];
          if (Math.hypot((e.x - pud.x) / (pud.rx + 6), (e.y - pud.y) / (pud.ry + 6)) <= 1) {
            e.stunTimer = Math.max(e.stunTimer, 0.35);
            this.damageQueue.enqueue(e, 14, 0, 0, 'light');
            this.spawnBurst(e.x, e.y, 3, '#7ce8ff', 95, 0.16, 2);
            gameAudio.playZap();
          }
        }
      }
    }

    // 2c. Tossed Decoy Flares
    for (let i = this.decoyFlares.length - 1; i >= 0; i--) {
      const fl = this.decoyFlares[i];
      fl.life -= dt;
      if (fl.life <= 0) {
        this.decoyFlares.splice(i, 1);
        continue;
      }
      if (fl.z > 0 || Math.abs(fl.vz) > 4) {
        fl.x += fl.vx * dt;
        fl.y += fl.vy * dt;
        fl.vz -= 340 * dt;
        fl.z += fl.vz * dt;
        if (fl.z < 0) {
          fl.z = 0;
          fl.vz = -fl.vz * 0.32;
          fl.vx *= 0.45;
          fl.vy *= 0.45;
        }
      }
      fl.smokeTick -= dt;
      if (fl.smokeTick <= 0) {
        fl.smokeTick = 0.12;
        this.spawnBurst(fl.x, fl.y - fl.z, 2, '#ff6464', 52, 0.38, 2.5);
      }
    }

    // 2d. Timed Holdout Radio Flare / Vault Beacons
    for (const h of this.holdouts) {
      if (h.completed) continue;
      const inside = Math.hypot(p.x - h.x, p.y - h.y) <= h.radius;
      if (inside && !h.active) {
        h.active = true;
        gameAudio.playSquadOrder();
        this.showMapEvent(`${h.label} Activated! Hold the Zone!`);
        gameAudio.playTagalogLine(
          'Hawakan ang linya! Baka may makarinig sa radyo.',
          'radio',
          'fil-PH',
          3
        );
      }
      if (h.active) {
        if (inside) {
          h.progress += dt;
        } else {
          h.progress = Math.max(0, h.progress - dt * 0.35);
        }
        h.spawnTick -= dt;
        if (h.spawnTick <= 0 && this.enemies.length < 44) {
          h.spawnTick = 1.9;
          const ang = Math.random() * Math.PI * 2;
          const sx = h.x + Math.cos(ang) * 240;
          const sy = h.y + Math.sin(ang) * 240;
          this.spawnEnemy(Math.random() < 0.45 ? 'runner' : 'shambler', 0, sx, sy);
        }
        if (h.progress >= h.duration) {
          h.completed = true;
          this.completedHoldoutIds.add(h.id);
          const hx = h.x;
          const hy = h.y;
          const label = h.label;
          gameAudio.playHoldoutComplete();
          this.spawnRevealCache(hx, hy, '#ffd166', 'VAULT CACHE', 0.8, true, () => {
            const rar = rollWeaponRarity(this.wave, 2);
            this.spawnPickup(hx - 20, hy, 'medkit');
            this.spawnPickup(hx + 20, hy, 'overdrive');
            this.spawnPickup(hx, hy - 18, 'weapon_drop', pickScavengeWeaponId(this.wave + 1), undefined, rar);
            this.spawnPickup(hx - 14, hy + 16, 'ammo');
            this.spawnPickup(hx + 14, hy + 16, 'shard');
            this.runShards += this.computeShardGain(18);
            if (this.flareStock < this.maxFlares) this.flareStock += 1;
            if (this.turretStock < this.maxTurrets) this.turretStock += 1;
            this.toastQueue.push({
              id: this.nextToastId++,
              title: `${label} Secured!`,
              subtitle: `+18 Shards, ${WEAPON_RARITIES[rar].label} Drop & Restock`,
              accent: '#ffd166',
            });
          });
        }
      }
    }

    // 3. Cemetery Grabbing Grave Hands
    for (const gh of this.graveHands) {
      if (gh.phase === 'idle') {
        gh.cooldown -= dt;
        const pNear = Math.hypot(p.x - gh.x, p.y - gh.y) < 95;
        if (gh.cooldown <= 0 && (pNear || Math.random() < 0.015)) {
          gh.phase = 'telegraph';
          gh.timer = 0.85;
        }
      } else if (gh.phase === 'telegraph') {
        gh.timer -= dt;
        if (gh.timer <= 0) {
          gh.phase = 'grab';
          gh.timer = 2.0;
          if (Math.hypot(p.x - gh.x, p.y - gh.y) < 260) gameAudio.playGraveGrab();
          this.spawnBurst(gh.x, gh.y, 6, '#7cd1c8', 85, 0.3, 2);
        }
      } else {
        gh.timer -= dt;
        if (Math.hypot(p.x - gh.x, p.y - gh.y) < 26 && p.dashTimer <= 0) {
          this.playerGrabTimer = Math.max(this.playerGrabTimer, 0.35);
          if (gh.timer > 1.85) this.spawnFloat(p.x, p.y - 22, 'GRABBED!', '#7cd1c8', 0.85);
        }
        for (const e of this.enemies) {
          if (Math.hypot(e.x - gh.x, e.y - gh.y) < 26) {
            e.vx *= 0.6;
            e.vy *= 0.6;
          }
        }
        if (gh.timer <= 0) {
          gh.phase = 'idle';
          gh.cooldown = 5.5 + Math.random() * 4.5;
        }
      }
    }

    // 4. Subway Electrified Live Rails (crackles between train rushes)
    if (this.train.phase === 'idle') {
      if (this.liveRailActive) {
        this.liveRailTimer -= dt;
        if (this.liveRailTimer <= 0) {
          this.liveRailActive = false;
          this.liveRailTimer = 6.5;
        }
      } else {
        this.liveRailTimer -= dt;
        if (this.liveRailTimer <= 0) {
          this.liveRailActive = true;
          this.liveRailTimer = 4.2;
          if (this.mapId === 'subway') this.showMapEvent('Live Rails Active');
        }
      }
    } else {
      this.liveRailActive = false;
    }

    this.liveRailCooldown = Math.max(0, this.liveRailCooldown - dt);
    if (this.liveRailActive) {
      for (const chunk of this.loadedChunks.values()) {
        if (!chunk.hasSubwayTrack) continue;
        const trackTop = chunk.originY + CHUNK_H / 2 - 76;
        const railsY = [trackTop + 23, trackTop + 47, trackTop + 103, trackTop + 127];
        const inSubX = p.x > chunk.originX && p.x < chunk.originX + CHUNK_W;
        if (inSubX && this.liveRailCooldown <= 0 && p.dashTimer <= 0) {
          for (const ry of railsY) {
            if (Math.abs(p.y - ry) < 12) {
              this.liveRailCooldown = 0.7;
              gameAudio.playRailShock();
              this.damagePlayer(8, 0, p.y < ry ? -180 : 180);
              this.spawnBurst(p.x, p.y, 10, '#67e8f9', 150, 0.25, 2.5);
              break;
            }
          }
        }
        for (let i = 0; i < this.enemies.length; i++) {
          const e = this.enemies[i];
          if (e.x < chunk.originX || e.x > chunk.originX + CHUNK_W) continue;
          for (const ry of railsY) {
            if (Math.abs(e.y - ry) < 10 && Math.random() < dt * 4) {
              this.damageQueue.enqueue(e, 14, 0, e.y < ry ? -90 : 90, 'light');
              this.spawnBurst(e.x, e.y, 3, '#67e8f9', 90, 0.16, 2);
              break;
            }
          }
        }
      }
    }
  }

  private updateMapEvents(dt: number): void {
    const promoted = this.eventQueue.tick(dt);
    if (promoted && promoted.label !== this.mapEventLabel) {
      this.mapEventLabel = promoted.label;
      this.mapEventTimer = Math.max(this.mapEventTimer, promoted.duration);
      this.emitHud(true);
    }
    const p = this.player;
    const pCoords = worldToChunkCoords(p.x, p.y);
    const pChunk = this.loadedChunks.get(getChunkKey(pCoords.cx, pCoords.cy));
    if (!pChunk) return;

    // 1. Town Square Fountain Pulse (on player's current square chunk!)
    if (pChunk.hasFountain) {
      const fX = pChunk.originX + CHUNK_W / 2;
      const fY = pChunk.originY + CHUNK_H / 2;
      if (this.fountainChargeTimer > 0) {
        this.fountainChargeTimer -= dt;
        if (this.fountainChargeTimer <= 0) {
          gameAudio.playFountainPulse();
          this.spawnRing(fX, fY, 165, '#7ce8da', 0.55, 4);
          this.spawnBurst(fX, fY, 18, '#7ce8da', 160, 0.45, 3);
          if (Math.hypot(p.x - fX, p.y - fY) <= 165) {
            p.hp = Math.min(p.maxHp, p.hp + 10);
            this.spawnFloat(p.x, p.y - 20, '+10 HP', '#7ce8da', 0.9);
          }
          for (const e of this.enemies) {
            const dx = e.x - fX;
            const dy = e.y - fY;
            const d = Math.hypot(dx, dy) || 1;
            if (d <= 175) {
              const push = isBossKind(e.kind) ? 90 : 260;
              e.vx += (dx / d) * push;
              e.vy += (dy / d) * push;
            }
          }
        }
      } else {
        this.fountainPulseTimer -= dt;
        if (this.fountainPulseTimer <= 0) {
          this.fountainPulseTimer = 9;
          this.fountainChargeTimer = 1.6;
          this.showMapEvent('Fountain Pulse');
        }
      }
    }

    // 2. Cemetery Fog Surge + Bonus Shard Wisp
    if (this.fogSurgeTimer > 0) {
      this.fogSurgeTimer -= dt;
    } else if (pChunk.biome === 'cemetery') {
      this.fogSurgeCooldown -= dt * (1 + this.waveMutationTier * 0.45);
      if (this.fogSurgeCooldown <= 0) {
        this.fogSurgeCooldown = 13;
        this.fogSurgeTimer = 6.5;
        this.showMapEvent('Crypt Fog Surge');
        const sx = pChunk.originX + CHUNK_WALL_T + 140 + Math.random() * (CHUNK_W - CHUNK_WALL_T * 2 - 280);
        const sy = pChunk.originY + CHUNK_WALL_T + 140 + Math.random() * (CHUNK_H - CHUNK_WALL_T * 2 - 280);
        this.spawnPickup(sx, sy, 'shard');
      }
    }

    // 3. Subway Train Rush (on player's active subway chunk!)
    const t = this.train;
    if (pChunk.hasSubwayTrack || t.phase === 'rush') {
      const trackTop = pChunk.originY + CHUNK_H / 2 - 76;
      const laneY = t.lane === 0 ? trackTop + 14 : trackTop + 94;
      const laneH = 44;

      if (t.phase === 'idle') {
        t.timer -= dt;
        if (t.timer <= 0) {
          t.phase = 'warning';
          t.timer = 2.2;
          t.lane = t.lane === 0 ? 1 : 0;
          t.hitIds.clear();
          gameAudio.playTrainHorn();
          this.showMapEvent(t.lane === 0 ? 'Train: North Track!' : 'Train: South Track!', 3.2);
        }
      } else if (t.phase === 'warning') {
        t.timer -= dt;
        if (t.timer <= 0) {
          t.phase = 'rush';
          t.x = t.lane === 0 ? pChunk.originX + CHUNK_W + 40 : pChunk.originX - t.len - 40;
          this.addShake(4.5);
        }
      } else if (t.phase === 'rush') {
        const dir = t.lane === 0 ? -1 : 1;
        t.x += dir * 740 * dt;
        this.addShake(2.2);

        for (let i = this.enemies.length - 1; i >= 0; i--) {
          const e = this.enemies[i];
          if (t.hitIds.has(e.id)) continue;
          if (e.x > t.x && e.x < t.x + t.len && e.y > laneY && e.y < laneY + laneH) {
            t.hitIds.add(e.id);
            this.damageEnemy(e, isBossKind(e.kind) ? 140 : 999, dir, dir * 0.1, 380, true);
          }
        }
        if (p.x > t.x && p.x < t.x + t.len && p.y > laneY + 2 && p.y < laneY + laneH - 2) {
          this.damagePlayer(28, 0, t.lane === 0 ? -1 : 1);
        }

        if ((dir < 0 && t.x + t.len < pChunk.originX - 180) || (dir > 0 && t.x > pChunk.originX + CHUNK_W + 180)) {
          t.phase = 'idle';
          t.timer = 10 + Math.random() * 4;
        }
      }
    }

    // 4. Supply Drops across ALL biomes (accelerated as threat escalates!)
    this.supplyDropTimer -= dt * (1 + this.waveMutationTier * 0.5);
    if (this.supplyDropTimer <= 0 && this.supplyDrops.length < 3) {
      this.supplyDropTimer = pChunk.biome === 'rooftop' ? 10 : 13.5;
      const dx = pChunk.originX + 160 + Math.random() * (CHUNK_W - 320);
      const dy = pChunk.originY + 130 + Math.random() * (CHUNK_H - 260);
      if (Math.hypot(dx - (pChunk.originX + CHUNK_W / 2), dy - (pChunk.originY + CHUNK_H / 2)) > 85) {
        this.supplyDrops.push({ x: dx, y: dy, timer: 2.0, life: 22 });
        gameAudio.playSupplyDrop();
        this.showMapEvent('Supply Drop Incoming!');
      }
    }

    for (let i = this.supplyDrops.length - 1; i >= 0; i--) {
      const sd = this.supplyDrops[i];
      if (sd.timer > 0) {
        sd.timer -= dt;
        if (sd.timer <= 0) {
          this.spawnRing(sd.x, sd.y, 44, '#ffd166', 0.32, 3);
          this.spawnBurst(sd.x, sd.y, 10, '#ffd166', 120, 0.3, 3);
        }
      } else {
        sd.life -= dt;
        if (Math.hypot(p.x - sd.x, p.y - sd.y) < 26) {
          this.spawnPickup(sd.x - 14, sd.y, 'ammo');
          this.spawnPickup(sd.x + 14, sd.y, 'weapon_drop', pickScavengeWeaponId(this.wave));
          this.spawnPickup(sd.x, sd.y - 12, 'medkit');
          this.spawnPickup(sd.x, sd.y + 12, 'shard');
          if (this.turretStock < this.maxTurrets) this.turretStock += 1;
          gameAudio.playCrateBreak();
          this.spawnFloat(sd.x, sd.y - 18, 'SUPPLY CRATE!', '#ffd166', 0.9);
          this.supplyDrops.splice(i, 1);
        } else if (sd.life <= 0) {
          this.supplyDrops.splice(i, 1);
        }
      }
    }
  }

  private drawDynamicLighting(ctx: CanvasRenderingContext2D, ox: number, oy: number): void {
    const lCanvas = this.lightCanvas;
    const lCtx = this.lightCtx;
    const sx = lCanvas.width / this.viewW;
    const sy = lCanvas.height / this.viewH;

    // Lifted bright dusk lighting so floors, props & tall Zombie Pack sprites shine clearly!
    const waveCycle = Math.min(1, (this.wave - 1) / 10);
    const isMist = this.activeMutation?.id === 'thick_mist' || this.weatherKind === 'fog';
    const isFogSurge = this.mapId === 'cemetery' && this.fogSurgeTimer > 0;
    const baseDark =
      this.mapId === 'subway' ? 0.19 : this.mapId === 'cemetery' ? 0.17 : 0.09;
    const flashLift = this.lightningFlash > 0 ? this.lightningFlash * 0.42 : 0;
    const darkness = Math.max(
      0.04,
      Math.min(
        this.bloodMoonTimer > 0 || isMist || isFogSurge ? 0.48 : 0.36,
        baseDark + waveCycle * 0.14 + (isMist ? 0.12 : 0) + (isFogSurge ? 0.09 : 0) - flashLift
      )
    );
    const flicker =
      this.mapId === 'subway' && Math.sin(this.worldTime * 27) > 0.94 ? 0.08 : 0;

    lCtx.globalCompositeOperation = 'source-over';
    lCtx.clearRect(0, 0, lCanvas.width, lCanvas.height);
    // Parse the region's ambientTint hex (#rrggbb) for the base darkness colour.
    const tint = REGION_PROFILES[this.currentRegion].ambientTint;
    const tr = parseInt(tint.slice(1, 3), 16);
    const tg = parseInt(tint.slice(3, 5), 16);
    const tb = parseInt(tint.slice(5, 7), 16);
    lCtx.fillStyle =
      this.bloodMoonTimer > 0
        ? `rgba(82, 10, 20, ${Math.min(0.46, darkness + 0.08)})`
        : this.weatherKind === 'acid'
          ? `rgba(22, 34, 16, ${Math.min(0.44, darkness + 0.05)})`
          : this.activeMutation?.id === 'crimson_rush'
            ? `rgba(28, 12, 22, ${Math.min(0.46, darkness + flicker)})`
            : isFogSurge || this.weatherKind === 'fog'
              ? `rgba(24, 34, 36, ${Math.min(0.48, darkness)})`
              : `rgba(${tr}, ${tg}, ${tb}, ${Math.min(0.42, darkness + flicker)})`;
    lCtx.fillRect(0, 0, lCanvas.width, lCanvas.height);

    // Cut out light sources with destination-out
    lCtx.globalCompositeOperation = 'destination-out';
    const px = (ox + this.player.x * this.renderScale) * sx;
    const py = (oy + this.player.y * this.renderScale) * sy;

    // Soft personal halo around player
    const haloR = 72 * this.renderScale * sx;
    const halo = lCtx.createRadialGradient(px, py, 8, px, py, haloR);
    halo.addColorStop(0, 'rgba(0,0,0,1)');
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    lCtx.fillStyle = halo;
    lCtx.beginPath();
    lCtx.arc(px, py, haloR, 0, Math.PI * 2);
    lCtx.fill();

    // Directional flashlight cone cutting cleanly through dusk/fog!
    const coneLen = (isFogSurge ? 215 : 265) * this.renderScale * sx;
    const halfSpread = 0.34;
    const ang = this.player.angle;
    const coneGrad = lCtx.createRadialGradient(px, py, 6, px, py, coneLen);
    coneGrad.addColorStop(0, 'rgba(0,0,0,0.98)');
    coneGrad.addColorStop(0.7, 'rgba(0,0,0,0.65)');
    coneGrad.addColorStop(1, 'rgba(0,0,0,0)');
    lCtx.fillStyle = coneGrad;
    lCtx.beginPath();
    lCtx.moveTo(px, py);
    lCtx.arc(px, py, coneLen, ang - halfSpread, ang + halfSpread);
    lCtx.closePath();
    lCtx.fill();

    // Cut out visible INTACT streetlamps (dimmed to emergency flicker during power blackout!)
    for (const lamp of this.loadedLamps) {
      if (this.brokenLampIds.has(lamp.id)) continue;
      if (!this.powerOn && Math.sin(this.worldTime * 8 + lamp.phase) < 0.72) continue;
      const lx = (ox + lamp.x * this.renderScale) * sx;
      const ly = (oy + lamp.y * this.renderScale) * sy;
      const lr = lamp.radius * (this.powerOn ? 0.72 : 0.42) * this.renderScale * sx;
      if (lx + lr < 0 || lx - lr > lCanvas.width || ly + lr < 0 || ly - lr > lCanvas.height) continue;
      const lg = lCtx.createRadialGradient(lx, ly, 4, lx, ly, lr);
      lg.addColorStop(0, this.powerOn ? 'rgba(0,0,0,0.92)' : 'rgba(0,0,0,0.45)');
      lg.addColorStop(1, 'rgba(0,0,0,0)');
      lCtx.fillStyle = lg;
      lCtx.beginPath();
      lCtx.arc(lx, ly, lr, 0, Math.PI * 2);
      lCtx.fill();
    }

    // Cut out fire pools
    for (const fp of this.firePools) {
      const fx = (ox + fp.x * this.renderScale) * sx;
      const fy = (oy + fp.y * this.renderScale) * sy;
      const fr = fp.radius * 2.2 * this.renderScale * sx;
      const fg = lCtx.createRadialGradient(fx, fy, 4, fx, fy, fr);
      fg.addColorStop(0, 'rgba(0,0,0,0.95)');
      fg.addColorStop(1, 'rgba(0,0,0,0)');
      lCtx.fillStyle = fg;
      lCtx.beginPath();
      lCtx.arc(fx, fy, fr, 0, Math.PI * 2);
      lCtx.fill();
    }

    // Cut out active Decoy Flares & Alarm Car headlights
    for (const fl of this.decoyFlares) {
      const fx = (ox + fl.x * this.renderScale) * sx;
      const fy = (oy + fl.y * this.renderScale) * sy;
      const fr = 120 * this.renderScale * sx;
      const fg = lCtx.createRadialGradient(fx, fy, 4, fx, fy, fr);
      fg.addColorStop(0, 'rgba(0,0,0,0.96)');
      fg.addColorStop(1, 'rgba(0,0,0,0)');
      lCtx.fillStyle = fg;
      lCtx.beginPath();
      lCtx.arc(fx, fy, fr, 0, Math.PI * 2);
      lCtx.fill();
    }

    ctx.drawImage(lCanvas, 0, 0, this.viewW, this.viewH);

    // Subtle warm flashlight volumetric tint over world
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const wPx = ox + this.player.x * this.renderScale;
    const wPy = oy + this.player.y * this.renderScale;
    const wLen = 205 * this.renderScale;
    const beam = ctx.createRadialGradient(wPx, wPy, 8, wPx, wPy, wLen);
    beam.addColorStop(0, 'rgba(255, 232, 175, 0.14)');
    beam.addColorStop(1, 'rgba(255, 220, 145, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(wPx, wPy);
    ctx.arc(wPx, wPy, wLen, ang - 0.28, ang + 0.28);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private drawWeatherOverlay(ctx: CanvasRenderingContext2D): void {
    // Screen-space drifting leaves (infinite coverage!)
    for (const leaf of this.leaves) {
      ctx.fillStyle = leaf.color;
      ctx.fillRect(Math.round(leaf.x), Math.round(leaf.y), leaf.size + 1, leaf.size);
    }

    // Dynamic rain / acid rain / storm / wind streaks across all biomes
    const isAcid = this.weatherKind === 'acid';
    const showRain =
      isAcid || this.weatherKind === 'rain' || this.weatherKind === 'storm' || this.mapId === 'rooftop';
    if (showRain || this.weatherKind === 'wind') {
      const windDx = this.windStrength > 0 ? this.windDirX * 14 : -5;
      ctx.strokeStyle = isAcid
        ? 'rgba(154, 232, 82, 0.42)'
        : this.weatherKind === 'storm'
          ? 'rgba(182, 208, 242, 0.36)'
          : showRain
            ? 'rgba(185, 208, 240, 0.25)'
            : 'rgba(210, 224, 242, 0.16)';
      ctx.lineWidth = this.weatherKind === 'storm' || isAcid ? 1.5 : 1;
      ctx.beginPath();
      for (const s of this.weatherStreaks) {
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x + windDx * 0.7, s.y + (showRain ? s.len : 2));
      }
      ctx.stroke();
    }

    // Acid rain caustic atmospheric wash & gentle exposure vignette
    if (isAcid) {
      ctx.fillStyle = 'rgba(110, 180, 48, 0.065)';
      ctx.fillRect(0, 0, this.viewW, this.viewH);
      if (!this.inShelter && this.state === 'PLAYING') {
        const pulse = 0.16 + Math.sin(this.worldTime * 4.5) * 0.05;
        const vg = ctx.createRadialGradient(
          this.viewW / 2,
          this.viewH / 2,
          Math.min(this.viewW, this.viewH) * 0.3,
          this.viewW / 2,
          this.viewH / 2,
          Math.max(this.viewW, this.viewH) * 0.72
        );
        vg.addColorStop(0, 'rgba(130, 210, 50, 0)');
        vg.addColorStop(1, `rgba(130, 210, 50, ${pulse})`);
        ctx.fillStyle = vg;
        ctx.fillRect(0, 0, this.viewW, this.viewH);
      }
    }

    // Heavy Fog rolling multi-layered translucent banks (plus Cemetery/Thick Mist!)
    const heavyFog = this.weatherKind === 'fog';
    if (heavyFog || this.mapId === 'cemetery' || this.activeMutation?.id === 'thick_mist') {
      const boost = heavyFog ? 2.5 : this.mapId === 'cemetery' && this.fogSurgeTimer > 0 ? 2.1 : 1;
      for (const fb of this.fogBands) {
        ctx.fillStyle = heavyFog
          ? `rgba(168, 178, 174, ${Math.min(0.28, fb.alpha * boost)})`
          : `rgba(166, 206, 200, ${Math.min(0.22, fb.alpha * boost)})`;
        ctx.fillRect(Math.round(fb.x), Math.round(fb.y), fb.w, fb.h);
      }
      if (heavyFog) {
        const fogGrad = ctx.createRadialGradient(
          this.viewW / 2,
          this.viewH / 2,
          Math.min(this.viewW, this.viewH) * 0.18,
          this.viewW / 2,
          this.viewH / 2,
          Math.max(this.viewW, this.viewH) * 0.68
        );
        fogGrad.addColorStop(0, 'rgba(155, 165, 162, 0.04)');
        fogGrad.addColorStop(1, 'rgba(145, 155, 152, 0.34)');
        ctx.fillStyle = fogGrad;
        ctx.fillRect(0, 0, this.viewW, this.viewH);
      }
    }

    // Jagged Thunderstorm Forked Lightning Bolt & crisp sky flash!
    if (this.lightningFlash > 0) {
      ctx.fillStyle = `rgba(220, 234, 255, ${this.lightningFlash * 0.32})`;
      ctx.fillRect(0, 0, this.viewW, this.viewH);
      if (this.lightningBolt && this.lightningBolt.length > 1) {
        ctx.save();
        ctx.strokeStyle = `rgba(180, 212, 255, ${this.lightningFlash * 0.7})`;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(this.lightningBolt[0].x, this.lightningBolt[0].y);
        for (let i = 1; i < this.lightningBolt.length; i++) {
          ctx.lineTo(this.lightningBolt[i].x, this.lightningBolt[i].y);
        }
        ctx.stroke();
        ctx.strokeStyle = `rgba(255, 255, 255, ${this.lightningFlash})`;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }
    }

    // Blood Moon: whole world drenched in crimson, giant rising blood moon glow, heartbeat vignette & ash embers
    if (this.bloodMoonTimer > 0) {
      const pulse = 0.28 + Math.sin(this.worldTime * 5.2) * 0.09;
      ctx.fillStyle = `rgba(145, 10, 26, 0.14)`;
      ctx.fillRect(0, 0, this.viewW, this.viewH);

      // Soft giant crimson moon corona along the top horizon
      const moonX = this.viewW * 0.5;
      const moonY = Math.max(24, this.viewH * 0.08);
      const moonGlow = ctx.createRadialGradient(moonX, moonY, 6, moonX, moonY, Math.min(this.viewW, this.viewH) * 0.42);
      moonGlow.addColorStop(0, 'rgba(255, 72, 92, 0.34)');
      moonGlow.addColorStop(0.35, 'rgba(195, 22, 42, 0.18)');
      moonGlow.addColorStop(1, 'rgba(150, 10, 24, 0)');
      ctx.fillStyle = moonGlow;
      ctx.fillRect(0, 0, this.viewW, this.viewH);

      const grad = ctx.createRadialGradient(
        this.viewW / 2,
        this.viewH / 2,
        Math.min(this.viewW, this.viewH) * 0.22,
        this.viewW / 2,
        this.viewH / 2,
        Math.max(this.viewW, this.viewH) * 0.72
      );
      grad.addColorStop(0, 'rgba(180, 14, 34, 0)');
      grad.addColorStop(1, `rgba(195, 12, 34, ${pulse})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.viewW, this.viewH);

      ctx.fillStyle = 'rgba(255, 92, 110, 0.65)';
      for (let i = 0; i < 32; i++) {
        const seed = i * 97.3;
        const ex = (seed * 19 + Math.sin(this.worldTime * 1.6 + seed) * 34) % this.viewW;
        const ey = this.viewH - (((this.worldTime * (42 + (i % 5) * 11) + seed * 11) % (this.viewH + 24)) - 12);
        const sz = i % 3 === 0 ? 3 : 2;
        ctx.fillRect(Math.round(ex), Math.round(ey), sz, sz);
      }
    }
  }

  private drawRadar(ctx: CanvasRenderingContext2D): void {
    const compact = this.viewW < 640;
    const rw = compact ? 84 : 116;
    const rh = compact ? 54 : 74;
    const rx = this.viewW - rw - (compact ? 10 : 16);
    const ry = compact ? 84 : 96;
    const rangeX = 2000;
    const rangeY = 1280;
    const sx = rw / (rangeX * 2);
    const sy = rh / (rangeY * 2);
    const midX = rx + rw / 2;
    const midY = ry + rh / 2;
    const toRadar = (wx: number, wy: number) => ({
      x: midX + (wx - this.player.x) * sx,
      y: midY + (wy - this.player.y) * sy,
    });

    ctx.save();
    ctx.beginPath();
    ctx.rect(rx, ry, rw, rh);
    ctx.clip();

    ctx.fillStyle = '#1b2021';
    ctx.fillRect(rx, ry, rw, rh);

    // Subtle weathered field-map biome wash (Image 2 style!)
    const biomeTint: Record<MapId, string> = {
      square: 'rgba(138, 126, 94, 0.22)',
      cemetery: 'rgba(72, 108, 92, 0.22)',
      subway: 'rgba(104, 100, 82, 0.22)',
      rooftop: 'rgba(128, 92, 72, 0.22)',
    };
    const { cx: pcx, cy: pcy } = worldToChunkCoords(this.player.x, this.player.y);
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const b = getChunkBiome(
          this.worldSeed,
          pcx + dx,
          pcy + dy,
          REGION_BIOME_POOLS[this.currentRegion]
        );
        const tl = toRadar((pcx + dx) * CHUNK_W, (pcy + dy) * CHUNK_H);
        ctx.fillStyle = biomeTint[b];
        ctx.fillRect(tl.x, tl.y, CHUNK_W * sx, CHUNK_H * sy);
        ctx.strokeStyle = 'rgba(221, 217, 204, 0.08)';
        ctx.lineWidth = 1;
        ctx.strokeRect(tl.x, tl.y, CHUNK_W * sx, CHUNK_H * sy);
      }
    }

    // Subtle hand-drawn gridlines
    ctx.strokeStyle = 'rgba(221, 217, 204, 0.05)';
    ctx.beginPath();
    ctx.moveTo(rx, midY);
    ctx.lineTo(rx + rw, midY);
    ctx.moveTo(midX, ry);
    ctx.lineTo(midX, ry + rh);
    ctx.stroke();

    // Barrels, Supply Drops, Turrets, Mines & Unopened Secret Loot Stashes
    ctx.fillStyle = '#c97c46';
    for (const pr of this.props) {
      if (pr.kind !== 'barrel') continue;
      const p = toRadar(pr.x, pr.y);
      ctx.fillRect(p.x - 1, p.y - 1, 2, 2);
    }
    ctx.fillStyle = '#5fa39a';
    for (const t of this.turrets) {
      const p = toRadar(t.x, t.y);
      ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
    }
    ctx.fillStyle = '#d4a24e';
    for (const m of this.mines) {
      const p = toRadar(m.x, m.y);
      ctx.fillRect(p.x - 1, p.y - 1, 2, 2);
    }
    ctx.fillStyle = '#e0c07a';
    for (const sd of this.supplyDrops) {
      const p = toRadar(sd.x, sd.y);
      ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
    }
    ctx.fillStyle = '#e6c56e';
    for (const st of this.stashes) {
      if (st.opened) continue;
      const p = toRadar(st.x, st.y);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-2, -2, 4, 4);
      ctx.restore();
    }
    // Stranded Survivors (pulsing teal cross) & AI Companions (soft mint dot)
    ctx.fillStyle = '#5cd6c3';
    for (const s of this.strandedSurvivors) {
      if (s.rescued) continue;
      const p = toRadar(s.x, s.y);
      ctx.fillRect(p.x - 2.5, p.y - 1, 5, 2);
      ctx.fillRect(p.x - 1, p.y - 2.5, 2, 5);
    }
    ctx.fillStyle = '#9be8bc';
    for (const c of this.companions) {
      const p = toRadar(c.x, c.y);
      ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
    }
    // Holdout Radio Beacons (pulsing gold ring on Radar)
    ctx.fillStyle = '#f5c249';
    for (const h of this.holdouts) {
      if (h.completed) continue;
      const p = toRadar(h.x, h.y);
      ctx.fillRect(p.x - 2.5, p.y - 2.5, 5, 5);
    }

    // Zombies relative to player
    for (const e of this.enemies) {
      const p = toRadar(e.x, e.y);
      if (isBossKind(e.kind)) {
        ctx.fillStyle = '#c84a40';
        ctx.fillRect(p.x - 2.5, p.y - 2.5, 5, 5);
      } else if (e.enraged) {
        ctx.fillStyle = '#d45a4e';
        ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
      } else if (e.kind === 'screamer' || e.kind === 'boomer' || e.kind === 'spitter') {
        ctx.fillStyle = '#c89643';
        ctx.fillRect(p.x - 1.2, p.y - 1.2, 2.4, 2.4);
      } else {
        ctx.fillStyle = '#9e4c42';
        ctx.fillRect(p.x - 1, p.y - 1, 2, 2);
      }
    }

    // Player center pip + directional compass tick
    ctx.strokeStyle = '#ddd9cc';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(midX, midY);
    ctx.lineTo(midX + Math.cos(this.player.angle) * 7, midY + Math.sin(this.player.angle) * 7);
    ctx.stroke();
    ctx.fillStyle = '#ddd9cc';
    ctx.fillRect(midX - 1.5, midY - 1.5, 3, 3);

    ctx.restore();

    // Weathered double inked border around the map
    ctx.strokeStyle = this.bloodMoonTimer > 0 ? '#a84239' : '#4f5554';
    ctx.lineWidth = 2;
    ctx.strokeRect(rx + 1, ry + 1, rw - 2, rh - 2);
    ctx.strokeStyle = '#111417';
    ctx.lineWidth = 1;
    ctx.strokeRect(rx + 0.5, ry + 0.5, rw - 1, rh - 1);
  }

  // ---- HUD Snapshot Emitter ----

  private toSlotHud(slot: WeaponSlotState): WeaponSlotHud {
    const def = WEAPONS[slot.id];
    const evo = slot.evolved ? WEAPON_EVOLUTIONS[slot.id] : null;
    return {
      id: slot.id,
      name: evo ? evo.name : slot.tier > 1 ? `${def.name} Mk.${slot.tier}` : def.name,
      tier: slot.tier,
      ammo: slot.ammo,
      maxAmmo: this.getMaxAmmoForSlot(slot),
      reserveAmmo: slot.reserveAmmo,
      reloading: slot.reloadTimer > 0,
      evolved: slot.evolved,
      rarity: slot.rarity,
    };
  }

  private emitHud(force: boolean): void {
    const boss = this.enemies.find((e) => isBossKind(e.kind)) ?? null;
    gameAudio.setBossTension(boss !== null && this.state === 'PLAYING');
    const slot = this.getActiveSlot();
    const maxAmmo = slot ? this.getMaxAmmoForSlot(slot) : 0;
    const ammo = slot ? slot.ammo : 0;
    const reserveAmmo = slot ? slot.reserveAmmo : 0;
    const reloading = slot ? slot.reloadTimer > 0 : false;
    const dashCdTotal = this.getDashCooldownDuration();
    const dashRatio = this.player.dashCooldown <= 0 ? 1 : 1 - this.player.dashCooldown / dashCdTotal;
    const reloadProgress = slot && slot.reloadTimer > 0 ? 1 - slot.reloadTimer / slot.reloadTotal : 1;
    const bossHpRatio = boss ? Math.max(0, boss.hp / boss.maxHp) : null;
    const hpCeil = Math.ceil(this.player.hp);
    const bmLeft = Math.ceil(this.bloodMoonTimer);
    const enemiesRemaining = Math.max(0, this.waveKillTarget - this.waveKills);
    const stashesFound = this.openedStashIds.size;
    let interactionHint: HudSnapshot['interactionHint'] = null;
    if (this.state === 'PLAYING') {
      if (this.lootContainers.some(
        (container) =>
          !container.opened &&
          Math.hypot(
            container.x + container.w / 2 - this.player.x,
            container.y + container.h / 2 - this.player.y
          ) < 58
      )) {
        interactionHint = 'search';
      } else if (this.player.slots.every((weapon) => weapon !== null) && this.pickups.some(
        (pickup) =>
          pickup.kind === 'weapon_drop' &&
          Math.hypot(pickup.x - this.player.x, pickup.y - this.player.y) < 52
      )) {
        interactionHint = 'swap';
      }
    }

    // Fast primitive diff key (zero JSON.stringify allocation per frame!)
    const key =
      `${this.state}|${this.mapId}|${hpCeil}|${this.player.maxHp}|${ammo}|${reserveAmmo}|${this.player.activeSlot}|` +
      `${slot?.id ?? 'none'}|${slot?.tier ?? 0}|${slot?.rarity ?? 'common'}|${slot?.evolved ? 1 : 0}|${reloading ? 1 : 0}|${Math.round(reloadProgress * 20)}|` +
      `${Math.round(dashRatio * 20)}|${this.player.molotovs}|${this.turretStock}|${this.mineStock}|` +
      `${this.score}|${this.runShards}|${this.bestScore}|${this.wave}|${this.waveKills}|${this.waveKillTarget}|` +
      `${Math.round(this.waveThreat * 40)}|${this.waveMutationTier}|${this.combo}|` +
      `${Math.round(this.comboTimer * 6)}|${bossHpRatio !== null ? Math.round(bossHpRatio * 50) : -1}|` +
      `${gameAudio.isMuted() ? 1 : 0}|${this.activeToast?.id ?? 0}|${this.mapEventLabel ?? ''}|${bmLeft}|` +
      `${this.cutscene?.title ?? ''}|${stashesFound}|${this.killCamText ?? ''}|${this.subtitle?.text ?? ''}|` +
      `${this.weatherKind}|${this.inShelter ? 1 : 0}|${this.player.slots[0]?.id ?? ''}|${this.player.slots[1]?.id ?? ''}|` +
      `${Math.round(this.shoveCooldown * 10)}|${this.meleeId}|${this.relics.length}|${this.companions.length}|${this.survivorsRescued}|` +
      `${this.flareStock}|${this.squadStance}|${this.rerollsLeft}|${this.banishesLeft}|${this.worldMapOpen ? 1 : 0}|${this.currentRegion}|` +
      `${Math.round(this.player.hitFlash * 20)}|${Math.round((this.holdouts.find((h) => h.active && !h.completed)?.progress ?? -1) * 4)}|` +
      `${interactionHint ?? ''}`;

    if (!force && key === this.lastHudKey) return;
    this.lastHudKey = key;

    const activeHoldout = this.holdouts.find((h) => h.active && !h.completed) ?? null;
    const worldMap: WorldMapSnapshot | null = this.worldMapOpen
      ? {
          playerX: this.player.x,
          playerY: this.player.y,
          playerAngle: this.player.angle,
          chunks: Array.from(this.discoveredChunks.values()),
          markers: [
            ...this.enemies.filter((e) => isBossKind(e.kind)).map((b) => ({ kind: 'boss' as const, x: b.x, y: b.y, label: getBossLabel(b.kind) })),
            ...this.stashes.filter((s) => !s.opened).map((s) => ({ kind: 'stash' as const, x: s.x, y: s.y })),
            ...this.strandedSurvivors.filter((s) => !s.rescued).map((s) => ({ kind: 'survivor' as const, x: s.x, y: s.y, label: s.name })),
            ...this.holdouts.filter((h) => !h.completed).map((h) => ({ kind: 'holdout' as const, x: h.x, y: h.y, label: h.label })),
            ...this.alarmCars.filter((c) => !c.exploded).map((c) => ({ kind: 'alarm_car' as const, x: c.x + c.w / 2, y: c.y + c.h / 2 })),
            ...this.companions.map((c) => ({ kind: 'companion' as const, x: c.x, y: c.y, label: c.name })),
          ],
        }
      : null;

    const snap: HudSnapshot = {
      state: this.state,
      mapId: this.mapId,
      hp: hpCeil,
      maxHp: this.player.maxHp,
      ammo,
      maxAmmo,
      reserveAmmo,
      unarmed: slot === null,
      reloading,
      reloadProgress,
      dashReady: this.player.dashCooldown <= 0,
      dashCooldownRatio: Math.max(0, Math.min(1, dashRatio)),
      weaponId: slot ? slot.id : null,
      weaponName: slot ? this.toSlotHud(slot).name : 'Unarmed',
      weaponTier: slot ? slot.tier : 0,
      weaponRarity: slot ? slot.rarity : undefined,
      slots: [
        this.player.slots[0] ? this.toSlotHud(this.player.slots[0]) : null,
        this.player.slots[1] ? this.toSlotHud(this.player.slots[1]) : null,
      ],
      activeSlot: this.player.activeSlot,
      molotovs: this.player.molotovs,
      maxMolotovs: this.player.maxMolotovs,
      molotovCooldownRatio: Math.max(0, Math.min(1, 1 - this.player.molotovCooldown / 0.65)),
      score: this.score,
      bestScore: this.bestScore,
      wave: this.wave,
      waveKills: this.waveKills,
      waveKillTarget: this.waveKillTarget,
      waveThreat: this.waveThreat,
      waveMutationTier: this.waveMutationTier,
      enemiesRemaining,
      kills: this.kills,
      combo: this.combo,
      comboTimerRatio: Math.max(0, Math.min(1, this.comboTimer / 3.2)),
      bestCombo: this.bestCombo,
      overdriveTime: this.player.overdriveTimer,
      bossHpRatio,
      bossName: boss
        ? boss.kind === 'boss_amalgam' && boss.mergeCount > 0
          ? `${getBossLabel(boss.kind)} · MERGED ×${boss.mergeCount}`
          : boss.kind === 'boss_warden'
            ? `${getBossLabel(boss.kind)} · P${boss.wardenPhase}`
            : getBossLabel(boss.kind)
        : null,
      mutation: this.activeMutation,
      perks: { ...this.perks },
      upgradeChoices: this.upgradeChoices,
      waveBonus: this.waveBonus,
      runShards: this.runShards,
      totalShards: this.meta.shards,
      muted: gameAudio.isMuted(),
      isNewBest: this.isNewBest,
      lowHp: this.player.hp <= this.player.maxHp * 0.3,
      toast: this.activeToast,
      mapEventLabel: this.mapEventLabel,
      runAchievements: [...this.runAchievements],
      runWeapons: this.player.slots
        .filter((s): s is WeaponSlotState => s !== null)
        .map((s): RunSummaryWeapon => ({
          id: s.id,
          name: this.toSlotHud(s).name,
          tier: s.tier,
          evolved: s.evolved,
          kills: s.kills,
        })),
      evolutionsEarned: [...this.evolutionsEarned],
      bloodMoonActive: this.bloodMoonTimer > 0,
      bloodMoonTimeLeft: bmLeft,
      cutscene: this.cutscene
        ? {
            title: this.cutscene.title,
            subtitle: this.cutscene.subtitle,
            accent: this.cutscene.accent,
            category: this.cutscene.category,
            iconUrl: this.cutscene.iconUrl,
          }
        : null,
      classId: this.classId,
      stashesFound,
      totalStashes: Math.max(4, stashesFound + this.stashes.filter((s) => !s.opened).length),
      killCamText: this.killCamText,
      turrets: this.turretStock,
      maxTurrets: this.maxTurrets,
      mines: this.mineStock,
      maxMines: this.maxMines,
      weatherKind: this.weatherKind,
      weatherLabel: this.weatherLabel,
      inShelter: this.inShelter,
      shoveReady: this.shoveCooldown <= 0,
      shoveCooldownRatio: Math.max(
        0,
        Math.min(1, 1 - this.shoveCooldown / MELEE_WEAPONS[this.meleeId].cooldown)
      ),
      meleeId: this.meleeId,
      meleeName: MELEE_WEAPONS[this.meleeId].name,
      meleeTier: MELEE_WEAPONS[this.meleeId].tier,
      relics: [...this.relics],
      companionsCount: this.companions.length,
      survivorsRescued: this.survivorsRescued,
      flares: this.flareStock,
      maxFlares: this.maxFlares,
      squadStance: this.squadStance,
      rerollsLeft: this.rerollsLeft,
      banishesLeft: this.banishesLeft,
      worldMapOpen: this.worldMapOpen,
      worldMap,
      currentRegion: this.currentRegion,
      playerHitFlash: Math.max(0, Math.min(1, this.player.hitFlash / 0.2)),
      holdoutProgress: activeHoldout ? activeHoldout.progress / activeHoldout.duration : null,
      holdoutLabel: activeHoldout ? activeHoldout.label : null,
      interactionHint,
      subtitle: this.subtitle,
    };

    this.onHudUpdate(snap);
  }

  // ---- New Public Actions & Helpers ----

  triggerFlare(): void {
    if (this.state === 'PLAYING') {
      this.flareQueued = true;
    }
  }

  private performTossFlare(): void {
    if (this.flareCooldown > 0 || this.flareStock <= 0 || this.state !== 'PLAYING') return;
    this.flareStock -= 1;
    this.flareCooldown = 0.8;
    const p = this.player;
    const spd = 250;
    this.decoyFlares.push({
      x: p.x + Math.cos(p.angle) * 14,
      y: p.y + Math.sin(p.angle) * 14,
      vx: Math.cos(p.angle) * spd,
      vy: Math.sin(p.angle) * spd,
      z: 10,
      vz: 120,
      life: 9.0,
      maxLife: 9.0,
      smokeTick: 0.05,
    });
    gameAudio.playFlareToss();
    this.spawnFloat(p.x, p.y - 24, 'DECOY FLARE!', '#ff7878', 0.8);
    this.emitHud(true);
  }

  cycleSquadStance(): void {
    if (this.companions.length === 0) return;
    const order: SquadStance[] = ['follow', 'hold', 'hunt'];
    this.squadStance = order[(order.indexOf(this.squadStance) + 1) % order.length];
    gameAudio.playSquadOrder();
    this.spawnRing(this.player.x, this.player.y, 70, '#7ce8da', 0.3, 2);
    this.spawnFloat(
      this.player.x,
      this.player.y - 28,
      `SQUAD: ${this.squadStance.toUpperCase()}`,
      '#7ce8da',
      0.85
    );
    this.emitHud(true);
  }

  toggleWorldMap(): void {
    if (this.state !== 'PLAYING' && !this.worldMapOpen) return;
    this.worldMapOpen = !this.worldMapOpen;
    this.heldKeys.clear();
    this.mouseDown = false;
    this.emitHud(true);
  }

  rerollUpgrades(): void {
    if (this.state !== 'WAVE_UPGRADE' || this.rerollsLeft <= 0) return;
    this.rerollsLeft -= 1;
    gameAudio.playReroll();
    const active = this.getActiveSlot();
    const owned = this.player.slots
      .filter((s): s is WeaponSlotState => s !== null)
      .map((s) => ({ id: s.id, evolved: s.evolved }));
    this.upgradeChoices = generateUpgradeChoices(
      this.wave,
      active ? active.id : null,
      active ? active.tier : 1,
      this.perks,
      this.player.hp,
      this.player.maxHp,
      owned,
      this.relics,
      this.meleeId,
      this.banishedUpgradeKeys
    );
    this.emitHud(true);
  }

  banishUpgrade(index: number): void {
    if (this.state !== 'WAVE_UPGRADE' || this.banishesLeft <= 0) return;
    const target = this.upgradeChoices[index];
    if (!target) return;
    this.banishesLeft -= 1;
    this.banishedUpgradeKeys.push(`${target.kind}:${target.id}`);
    gameAudio.playBanish();
    const active = this.getActiveSlot();
    const owned = this.player.slots
      .filter((s): s is WeaponSlotState => s !== null)
      .map((s) => ({ id: s.id, evolved: s.evolved }));
    const existingKeys = new Set(
      this.upgradeChoices.filter((_, i) => i !== index).map((c) => `${c.kind}:${c.id}`)
    );
    const pool = generateUpgradeChoices(
      this.wave,
      active ? active.id : null,
      active ? active.tier : 1,
      this.perks,
      this.player.hp,
      this.player.maxHp,
      owned,
      this.relics,
      this.meleeId,
      [...this.banishedUpgradeKeys, ...Array.from(existingKeys)]
    );
    if (pool[0]) {
      const copy = [...this.upgradeChoices];
      copy[index] = pool[0];
      this.upgradeChoices = copy;
    }
    this.emitHud(true);
  }

  private damageAlarmCar(car: AlarmCar, dmg: number): void {
    if (car.exploded) return;
    car.hp -= dmg;
    car.hitFlash = 0.08;
    if (car.alarmTimer <= 0 && car.hp < car.maxHp * 0.92) {
      car.alarmTimer = 5.0;
      car.alarmChirp = 0.05;
      gameAudio.playCarAlarm();
      this.showMapEvent('Car Alarm Triggered! Luring Horde...');
    }
    if (car.hp <= 0) {
      this.explodeAlarmCar(car);
    }
  }

  private explodeAlarmCar(car: AlarmCar): void {
    if (car.exploded) return;
    car.exploded = true;
    this.explodedCarIds.add(car.id);
    const cx = car.x + car.w / 2;
    const cy = car.y + car.h / 2;
    this.triggerExplosion(cx, cy, 138, 180, '#ff8a3d', true);
    this.paintScorchDecal(cx, cy, 52);
    this.spawnGibs(cx, cy, 12, '#3c4047', '#d46a2f', 210);
    this.addWorldShake(cx, cy, 12, 480);
    this.spawnFloat(cx, cy - 22, 'CAR BOOM!', '#ffd166', 1.1);
  }

  private drawStrandedSurvivor(ctx: CanvasRenderingContext2D, s: StrandedSurvivor): void {
    const pulse = 0.55 + Math.sin(this.worldTime * 5) * 0.25;
    ctx.save();
    ctx.translate(Math.round(s.x), Math.round(s.y));
    ctx.strokeStyle = `rgba(92, 214, 195, ${pulse})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 22 + Math.sin(this.worldTime * 4) * 4, 0, Math.PI * 2);
    ctx.stroke();
    if (s.rescueProgress > 0) {
      ctx.strokeStyle = '#7ce8da';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, 26, -Math.PI / 2, -Math.PI / 2 + s.rescueProgress * Math.PI * 2);
      ctx.stroke();
    }
    const pair = s.role === 'medic' ? this.bank.survivorByClass.recon : this.bank.survivorByClass.vanguard;
    ctx.drawImage(pair.frames[0], -13, -24, 26, 36);
    ctx.fillStyle = '#0e1718';
    ctx.fillRect(-16, -33, 32, 9);
    ctx.fillStyle = s.role === 'medic' ? '#6bd17b' : '#7ce8da';
    ctx.font = 'bold 7px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(s.rescueProgress > 0 ? 'RESCUING' : 'SOS', 0, -26);
    ctx.restore();
  }

  private drawCompanion(ctx: CanvasRenderingContext2D, c: Companion): void {
    const pair = c.role === 'medic' ? this.bank.survivorByClass.recon : this.bank.survivorByClass.vanguard;
    const moving = Math.hypot(c.vx, c.vy) > 12;
    const frame = moving ? Math.floor(c.walkPhase) % pair.frames.length : 0;
    const flip = Math.cos(c.angle) < 0;
    ctx.save();
    ctx.translate(Math.round(c.x), Math.round(c.y));
    ctx.globalAlpha = c.downed ? 0.5 : 1;
    ctx.fillStyle = 'rgba(8, 10, 18, 0.42)';
    ctx.beginPath();
    ctx.ellipse(0, 11, 9, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.scale(flip ? -1 : 1, c.downed ? 0.55 : 1);
    ctx.drawImage(c.hitFlash > 0 ? pair.flashFrames[frame] : pair.frames[frame], -13, -24, 26, 36);
    ctx.restore();
    if (!c.downed) {
      ctx.save();
      ctx.rotate(c.angle);
      if (flip) ctx.scale(1, -1);
      ctx.drawImage(this.bank.weapons.pistol.canvas, Math.round(3 - c.recoil), -3, 13, 6);
      if (c.muzzleFlash > 0) {
        ctx.fillStyle = '#ffe599';
        ctx.beginPath();
        ctx.arc(17 - c.recoil, 0, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    // Companion name & mini health bar
    ctx.fillStyle = '#121518';
    ctx.fillRect(-10, -20, 20, 3);
    ctx.fillStyle = c.downed ? '#e0b25c' : c.role === 'medic' ? '#6bd17b' : '#5cd6c3';
    ctx.fillRect(-10, -20, Math.round(20 * (c.downed ? c.reviveTimer / 12 : c.hp / c.maxHp)), 3);
    ctx.restore();
  }

  private drawWorldPrompt(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    key: string,
    label: string,
    accent: string
  ): void {
    const px = Math.round(x);
    const py = Math.round(y);
    ctx.save();
    ctx.font = '700 7px Silkscreen, monospace';
    const text = `[${key}] ${label}`;
    const w = Math.max(40, ctx.measureText(text).width + 10);
    const h = 13;
    ctx.fillStyle = 'rgba(12, 16, 20, 0.88)';
    ctx.fillRect(Math.round(px - w / 2), Math.round(py - h / 2), Math.round(w), h);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1;
    ctx.strokeRect(Math.round(px - w / 2) + 0.5, Math.round(py - h / 2) + 0.5, Math.round(w) - 1, h - 1);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f2efe4';
    ctx.fillText(text, px, py + 2.5);
    ctx.restore();
  }
}
