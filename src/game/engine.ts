import { gameAudio } from './audio';
import { ACHIEVEMENT_MAP } from './codex';
import {
  getBiomeAt,
  getMapArenaCanvas,
  getWorldArchwayOverlay,
  MAP_DEFS,
  MAP_ORDER,
  QUADRANT_ORIGINS,
  WORLD_H,
  WORLD_LAMPS,
  WORLD_PROP_SPOTS,
  WORLD_SOLID_RECTS,
  WORLD_SPAWN_GATES,
  WORLD_W,
} from './maps';
import { getWaveMutation, SURVIVOR_CLASS_MAP } from './meta';
import {
  ARENA_H,
  ARENA_W,
  getEnemyIconDataUrl,
  getEvolvedWeaponIconDataUrl,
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
  loadSelectedMap,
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
  MetaProfile,
  MutationDef,
  PerkId,
  PickupKind,
  RectObstacle,
  RunSummaryWeapon,
  SurvivorClassId,
  UpgradeChoice,
  WeaponId,
  WeaponSlotHud,
} from './types';
import { generateUpgradeChoices, WEAPON_EVOLUTIONS, WEAPONS } from './weapons';

interface WeaponSlotState {
  id: WeaponId;
  tier: number;
  ammo: number;
  reloadTimer: number;
  reloadTotal: number;
  empowered: boolean;
  activeReloadFailed: boolean;
  windowStart: number;
  windowEnd: number;
  evolved: boolean;
  kills: number;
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
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  hitFlash: number;
}

interface GraveHand {
  x: number;
  y: number;
  phase: 'idle' | 'telegraph' | 'grab';
  timer: number;
  cooldown: number;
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
  slots: [WeaponSlotState, WeaponSlotState | null];
  activeSlot: 0 | 1;
  fireTimer: number;
  overdriveTimer: number;
  killsSinceHeal: number;
  molotovs: number;
  maxMolotovs: number;
  molotovCooldown: number;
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
}

interface PropEntity {
  id: number;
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
  empowered?: boolean;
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
    kind === 'boss_amalgam'
  );
}

function getBossLabel(kind: EnemyKind): string {
  if (kind === 'boss_juggernaut') return 'Plague Juggernaut';
  if (kind === 'boss_reaper') return 'Reaper Stalker';
  if (kind === 'boss_amalgam') return 'The Amalgam';
  return 'Dusk Alpha';
}

export class DuskwardEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private bank: PixelBank;
  private decalCanvas: HTMLCanvasElement;
  private decalCtx: CanvasRenderingContext2D;
  private lightCanvas: HTMLCanvasElement;
  private lightCtx: CanvasRenderingContext2D;
  private onHudUpdate: (snap: HudSnapshot) => void;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private worldTime = 0;
  private hudEmitTimer = 0;
  private lastHudKey = '';

  private viewW = 1280;
  private viewH = 720;
  private dpr = 1;
  private renderScale = 2.0;
  private camX = ARENA_W / 2;
  private camY = ARENA_H / 2 + 80;
  private renderOffsetX = 0;
  private renderOffsetY = 0;

  private state: GameState = 'TITLE_MENU';
  private mapId: MapId = MAP_ORDER[Math.floor(Math.random() * MAP_ORDER.length)];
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
  private runActiveReloads = 0;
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
  private lastBiome: MapId = 'square';
  private maxWeaponCutsceneShown = false;
  private tempestShotCount = 0;

  // Round 5: Classes, Ultimates, Exploration, Hazards & Kill Cam
  private classId: SurvivorClassId = 'vanguard';
  private ultCharge = 0;
  private bulletTimeTimer = 0;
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

  // Input state: separated held vs justPressed
  private heldKeys = new Set<string>();
  private mouseDown = false;
  private mouseScreenX = 0;
  private mouseScreenY = 0;
  private mouseWorldX = ARENA_W / 2 + 80;
  private mouseWorldY = ARENA_H / 2;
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

  constructor(canvas: HTMLCanvasElement, onHudUpdate: (snap: HudSnapshot) => void) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    this.bank = getPixelBank();

    // Persistent decal canvas layer: zero extra per-frame draw calls for gore/scorch/splinters
    this.decalCanvas = document.createElement('canvas');
    this.decalCanvas.width = ARENA_W;
    this.decalCanvas.height = ARENA_H;
    this.decalCtx = this.decalCanvas.getContext('2d')!;
    this.decalCtx.imageSmoothingEnabled = false;
    this.decalCtx.setTransform(0.5, 0, 0, 0.5, 0, 0);

    this.lightCanvas = document.createElement('canvas');
    this.lightCanvas.width = 480;
    this.lightCanvas.height = 270;
    this.lightCtx = this.lightCanvas.getContext('2d')!;

    this.onHudUpdate = onHudUpdate;
    this.player = this.createInitialPlayer();

    this.initAmbientLeaves();
    this.initWeather();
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
    this.initTitleSilhouettes();
    gameAudio.setMapAmbience(mapId);
    this.emitHud(true);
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

  triggerUltimate(): void {
    if (this.state !== 'PLAYING' || this.ultCharge < 1 || this.cutscene?.active) return;
    this.ultCharge = 0;
    const p = this.player;
    const def = SURVIVOR_CLASS_MAP[this.classId];
    gameAudio.playUltimate(this.classId);
    this.spawnFloat(p.x, p.y - 30, `${def.ultName.toUpperCase()}!`, def.accent, 1.1);
    this.addShake(this.classId === 'recon' ? 6.5 : 11);

    if (this.classId === 'vanguard') {
      const blastR = 235;
      this.spawnRing(p.x, p.y, blastR, '#45c4b0', 0.48, 5);
      this.spawnRing(p.x, p.y, blastR * 0.65, '#b8fff3', 0.36, 3);
      this.spawnBurst(p.x, p.y, 28, '#45c4b0', 260, 0.45, 3.5);
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.055);
      for (const e of [...this.enemies]) {
        const dx = e.x - p.x;
        const dy = e.y - p.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d <= blastR) {
          const push = isBossKind(e.kind) ? 140 : 420;
          e.vx += (dx / d) * push;
          e.vy += (dy / d) * push;
          e.windupTimer = 0;
          e.attackCooldown = Math.max(e.attackCooldown, 1.2);
          this.damageEnemy(e, isBossKind(e.kind) ? 110 : 92, dx / d, dy / d, 240, true);
        }
      }
    } else if (this.classId === 'recon') {
      this.bulletTimeTimer = 5.0;
      p.overdriveTimer = Math.max(p.overdriveTimer, 5.0);
      this.spawnRing(p.x, p.y, 190, '#f5b841', 0.55, 3.5);
      this.spawnBurst(p.x, p.y, 18, '#ffd166', 180, 0.4, 2.5);
      const slot = this.getActiveSlot();
      slot.ammo = this.getMaxAmmoForSlot(slot);
      slot.reloadTimer = 0;
      slot.empowered = true;
    } else {
      // Pyro: Inferno Ring — huge blazing circle of fire pools
      const ringR = 96;
      this.spawnRing(p.x, p.y, ringR + 48, '#ff6448', 0.52, 4.5);
      this.spawnBurst(p.x, p.y, 30, '#ff8a4c', 220, 0.45, 3.5);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const fx = Math.max(WALL_T + 30, Math.min(WORLD_W - WALL_T - 30, p.x + Math.cos(a) * ringR));
        const fy = Math.max(WALL_T + 30, Math.min(WORLD_H - WALL_T - 30, p.y + Math.sin(a) * ringR));
        this.firePools.push({ x: fx, y: fy, radius: 52, life: 5.5, maxLife: 5.5, tickTimer: 0.08 });
        this.paintScorchDecal(fx, fy, 36);
      }
      for (const e of [...this.enemies]) {
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d <= ringR + 58) {
          e.burnTimer = 4.2;
          const dx = (e.x - p.x) / (d || 1);
          const dy = (e.y - p.y) / (d || 1);
          this.damageEnemy(e, 64, dx, dy, 180, true);
        }
      }
    }
    this.emitHud(true);
  }

  private createWeaponSlot(id: WeaponId, tier = 1): WeaponSlotState {
    const def = WEAPONS[id];
    const handBonus = this.meta.upgrades.hands ?? 0;
    const halfWin = 0.095 + handBonus * 0.015;
    return {
      id,
      tier,
      ammo: def.magSize,
      reloadTimer: 0,
      reloadTotal: def.reloadTime,
      empowered: false,
      activeReloadFailed: false,
      windowStart: 0.54 - halfWin,
      windowEnd: 0.54 + halfWin,
      evolved: false,
      kills: 0,
    };
  }

  private pickRandomWorldSpawn(): { x: number; y: number; biome: MapId } {
    const biome = MAP_ORDER[Math.floor(Math.random() * MAP_ORDER.length)];
    const origin = QUADRANT_ORIGINS[biome];
    const pad = WALL_T + 56;
    const minX = origin.x + pad;
    const maxX = origin.x + ARENA_W - pad;
    const minY = origin.y + pad;
    const maxY = origin.y + ARENA_H - pad;
    const subTrackTop = origin.y + ARENA_H / 2 - 96;
    const subTrackBot = origin.y + ARENA_H / 2 + 96;

    for (let i = 0; i < 48; i++) {
      const x = minX + Math.random() * (maxX - minX);
      const y = minY + Math.random() * (maxY - minY);
      // Keep fresh spawns safely off the rushing Subway rails
      if (biome === 'subway' && y > subTrackTop && y < subTrackBot) continue;

      let blocked = false;
      for (const r of WORLD_SOLID_RECTS) {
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
      x: Math.round(origin.x + ARENA_W / 2),
      y: Math.round(origin.y + (biome === 'subway' ? ARENA_H / 2 + 168 : ARENA_H / 2 + 112)),
      biome,
    };
  }

  private createInitialPlayer(): Player {
    this.meta = loadMetaProfile();
    this.classId = this.meta.selectedClass ?? 'vanguard';
    const classDef = SURVIVOR_CLASS_MAP[this.classId];
    const starterId = this.meta.unlockedWeapons.includes(this.meta.selectedStarter)
      ? this.meta.selectedStarter
      : 'pistol';
    const maxHp = 100 + (this.meta.upgrades.vitality ?? 0) * 15 + classDef.hpBonus;
    const maxMolotovs = 2 + (this.meta.upgrades.satchel ?? 0) + (this.classId === 'pyro' ? 1 : 0);
    const slot0 = this.createWeaponSlot(starterId, 1);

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
      recoil: 0,
      muzzleFlash: 0,
      squashX: 1,
      squashY: 1,
      slots: [slot0, null],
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
    for (let i = 0; i < 34; i++) {
      this.leaves.push({
        x: Math.random() * WORLD_W,
        y: Math.random() * WORLD_H,
        vx: 11 + Math.random() * 14,
        vy: 6 + Math.random() * 10,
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
    const origin = QUADRANT_ORIGINS[this.mapId];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      this.titleSilhouettes.push({
        x: origin.x + ARENA_W / 2 + Math.cos(a) * (150 + Math.random() * 110),
        y: origin.y + ARENA_H / 2 + Math.sin(a) * (110 + Math.random() * 75),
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
    const tick = (now: number) => {
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);
      this.update(dt);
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
    this.decalCtx.save();
    this.decalCtx.setTransform(1, 0, 0, 1, 0, 0);
    this.decalCtx.clearRect(0, 0, this.decalCanvas.width, this.decalCanvas.height);
    this.decalCtx.restore();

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
    this.runActiveReloads = 0;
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
    this.ultCharge = 0;
    this.bulletTimeTimer = 0;
    this.killCamTimer = 0;
    this.killCamText = null;
    this.playerGrabTimer = 0;
    this.liveRailTimer = 5.5;
    this.liveRailActive = false;
    this.liveRailCooldown = 0;
    this.groanTimer = 2.4;
    this.initWeather();
    this.initWorldStashes();
    this.initWorldBarricades();
    this.initGraveHands();
    this.decalCtx.save();
    this.decalCtx.setTransform(1, 0, 0, 1, 0, 0);
    this.decalCtx.clearRect(0, 0, this.decalCanvas.width, this.decalCanvas.height);
    this.decalCtx.restore();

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
    this.spawnArenaProps(16);
    this.beginWave(1);
    this.showMapEvent(`Spawned in ${MAP_DEFS[this.mapId].name}`);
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
    this.supplyDrops = [];
    this.mapEventLabel = null;
    this.mapEventTimer = 0;
    this.activeToast = null;
    this.toastQueue = [];
    this.train = { phase: 'idle', timer: 13, lane: 0, x: 0, len: 290, hitIds: new Set() };
    this.decalCtx.save();
    this.decalCtx.setTransform(1, 0, 0, 1, 0, 0);
    this.decalCtx.clearRect(0, 0, this.decalCanvas.width, this.decalCanvas.height);
    this.decalCtx.restore();
    this.cutscene = null;
    this.bloodMoonTimer = 0;
    this.mapId = MAP_ORDER[Math.floor(Math.random() * MAP_ORDER.length)];
    this.lastBiome = this.mapId;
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
      this.state = 'PAUSED';
      this.heldKeys.clear();
      this.mouseDown = false;
      this.touchFiring = false;
      gameAudio.setBossTension(false);
      this.emitHud(true);
    } else if (this.state === 'PAUSED') {
      this.state = 'PLAYING';
      this.emitHud(true);
    }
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
        slot.reloadTimer = 0;
        slot.empowered = true;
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
      } else if (!p.slots[1]) {
        // Fill empty secondary slot automatically for dual-weapon loadouts!
        const newSlot = this.createWeaponSlot(wId, 1);
        p.slots[1] = newSlot;
        p.activeSlot = 1;
        newSlot.ammo = this.getMaxAmmoForSlot(newSlot);
      } else {
        // Replace currently active slot
        const curTier = p.slots[p.activeSlot]!.tier;
        const newSlot = this.createWeaponSlot(wId, Math.max(1, Math.min(2, curTier)));
        p.slots[p.activeSlot] = newSlot;
        newSlot.ammo = this.getMaxAmmoForSlot(newSlot);
      }
    } else {
      const pId = choice.id as PerkId;
      if (pId === 'medkit') {
        p.maxHp += 20;
        p.hp = Math.min(p.maxHp, p.hp + 40);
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
    }

    p.invuln = 1.2;
    this.spawnRing(p.x, p.y, 76, choice.accent, 0.36, 3);
    this.wave += 1;
    // Restock 1 Molotov every 2 waves & replenish a couple barrels/crates
    if (this.wave % 2 === 1 && p.molotovs < p.maxMolotovs) {
      p.molotovs += 1;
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
      if (this.state === 'PLAYING' || this.state === 'PAUSED') this.togglePause();
      return;
    }

    if (code === 'KeyM') {
      this.toggleMute();
      return;
    }

    if (this.state === 'WAVE_UPGRADE') {
      if (code === 'Digit1') this.selectUpgrade(0);
      else if (code === 'Digit2') this.selectUpgrade(1);
      else if (code === 'Digit3') this.selectUpgrade(2);
      return;
    }

    if (this.state === 'PLAYING' && !this.heldKeys.has(code)) {
      if (code === 'Space' || code === 'ShiftLeft' || code === 'ShiftRight') {
        this.dashBufferTimer = 0.14;
      } else if (code === 'KeyR') {
        this.reloadQueued = true;
      } else if (code === 'KeyQ' || code === 'Tab') {
        this.swapQueued = true;
      } else if (code === 'Digit1') {
        this.swapWeaponSlot(0);
      } else if (code === 'Digit2') {
        this.swapWeaponSlot(1);
      } else if (code === 'KeyF' || code === 'KeyG') {
        this.molotovQueued = true;
      } else if (code === 'KeyE' || code === 'KeyX' || code === 'KeyU') {
        this.triggerUltimate();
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

  private getActiveSlot(): WeaponSlotState {
    return this.player.slots[this.player.activeSlot] ?? this.player.slots[0];
  }

  private getWeaponDef() {
    return WEAPONS[this.getActiveSlot().id];
  }

  private getDamageMultiplier(): number {
    const slot = this.getActiveSlot();
    const perkLv = this.perks.damage ?? 0;
    const metaLv = this.meta.upgrades.firepower ?? 0;
    const tierBonus = 1 + (slot.tier - 1) * 0.18;
    const evoBonus = slot.evolved ? WEAPON_EVOLUTIONS[slot.id].damageMult : 1;
    const empowered = slot.empowered ? 1.3 : 1;
    const classMult = SURVIVOR_CLASS_MAP[this.classId].damageMult;
    return (1 + perkLv * 0.22 + metaLv * 0.08) * tierBonus * evoBonus * empowered * classMult;
  }

  private getFireRateMultiplier(): number {
    const slot = this.getActiveSlot();
    const perkLv = this.perks.firerate ?? 0;
    const tierBonus = 1 + (slot.tier - 1) * 0.1;
    const evoBonus = slot.evolved ? WEAPON_EVOLUTIONS[slot.id].fireRateMult : 1;
    const overdrive = this.player.overdriveTimer > 0 ? 1.55 : 1;
    const bt = this.bulletTimeTimer > 0 ? 1.35 : 1;
    return (1 + perkLv * 0.18) * tierBonus * evoBonus * overdrive * bt;
  }

  private getMaxAmmoForSlot(slot: WeaponSlotState): number {
    const base = WEAPONS[slot.id].magSize;
    const perkLv = this.perks.mag ?? 0;
    const evoBonus = slot.evolved ? WEAPON_EVOLUTIONS[slot.id].magMult : 1;
    return Math.round(base * (1 + perkLv * 0.3) * evoBonus);
  }

  private getReloadDurationForSlot(slot: WeaponSlotState): number {
    const base = WEAPONS[slot.id].reloadTime;
    const perkLv = this.perks.mag ?? 0;
    const metaLv = this.meta.upgrades.hands ?? 0;
    const evoBonus = slot.evolved ? WEAPON_EVOLUTIONS[slot.id].reloadMult : 1;
    const overdrive = this.player.overdriveTimer > 0 ? 0.65 : 1;
    const classMult = SURVIVOR_CLASS_MAP[this.classId].reloadMult;
    return Math.max(0.24, base * Math.pow(0.88, perkLv) * (1 - metaLv * 0.09) * evoBonus * overdrive * classMult);
  }

  private getMoveSpeed(): number {
    const perkLv = this.perks.speed ?? 0;
    const metaLv = this.meta.upgrades.boots ?? 0;
    const overdrive = this.player.overdriveTimer > 0 ? 1.15 : 1;
    const classMult = SURVIVOR_CLASS_MAP[this.classId].speedMult;
    const grabMult = this.playerGrabTimer > 0 ? 0.38 : 1;
    return 196 * (1 + perkLv * 0.1 + metaLv * 0.06) * overdrive * classMult * grabMult;
  }

  private getDashCooldownDuration(): number {
    const perkLv = this.perks.dash ?? 0;
    const metaLv = this.meta.upgrades.boots ?? 0;
    return Math.max(0.48, 1.35 * Math.pow(0.78, perkLv) * (1 - metaLv * 0.06));
  }

  // ---- Interactive Props (Explosive Barrels & Breakable Crates) ----

  private spawnArenaProps(count: number): void {
    const occupiedSpots = this.props.map((pr) => ({ x: pr.x, y: pr.y }));
    const freeSpots = WORLD_PROP_SPOTS.filter(
      (sp) =>
        Math.hypot(sp.x - this.player.x, sp.y - this.player.y) > 95 &&
        !occupiedSpots.some((o) => Math.hypot(o.x - sp.x, o.y - sp.y) < 40)
    );
    for (let i = freeSpots.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [freeSpots[i], freeSpots[j]] = [freeSpots[j], freeSpots[i]];
    }
    const spawnCount = Math.min(count, freeSpots.length);
    for (let i = 0; i < spawnCount; i++) {
      const spot = freeSpots[i];
      const kind: 'barrel' | 'crate' = Math.random() < 0.52 ? 'barrel' : 'crate';
      this.props.push({
        id: this.nextPropId++,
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
      this.spawnBurst(prop.x, prop.y, 12, '#8c603e', 135, 0.4, 3);
      this.spawnGibs(prop.x, prop.y, 6, '#7a5131', '#4d321e', 140);
      this.paintDecal(prop.x, prop.y, 12, 5, '#4d321e', 0.42);
      // Drop supply loot!
      const roll = Math.random();
      const luck = this.meta.upgrades.luck ?? 0;
      if (roll < 0.32) {
        this.spawnPickup(prop.x, prop.y, 'molotov');
      } else if (roll < 0.62) {
        this.spawnPickup(prop.x, prop.y, 'medkit');
      } else if (roll < 0.8 + luck * 0.04) {
        this.spawnPickup(prop.x, prop.y, 'shard');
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

    const swarmBonus = this.activeMutation?.id === 'swarm_tide' ? 6 : 0;
    const totalCount = 7 + wave * 3 + Math.floor(wave * wave * 0.24) + swarmBonus;
    const hasBoss = wave % 5 === 0;

    let bossKind: EnemyKind | null = null;
    if (hasBoss) {
      const cycle = Math.floor(wave / 5 - 1) % 4;
      bossKind =
        cycle === 0
          ? 'boss_amalgam'
          : cycle === 1
            ? 'boss_alpha'
            : cycle === 2
              ? 'boss_juggernaut'
              : 'boss_reaper';
      gameAudio.playBossWarn();
      this.waveBannerText = `WAVE ${wave} · ${getBossLabel(bossKind).toUpperCase()}`;
    } else {
      this.waveBannerText = `WAVE ${wave}`;
    }
    this.waveBannerSub = this.activeMutation ? `Mutation: ${this.activeMutation.name}` : '';
    this.waveBannerTimer = 2.4;

    if (wave >= 5) this.tryUnlockAchievement('wave_5');
    if (wave >= 10) this.tryUnlockAchievement('wave_10');
    if (wave >= 11) this.tryUnlockAchievement('nightmare_survivor');
    if (wave >= 15) this.tryUnlockAchievement('wave_15');

    // Trigger Blood Moon Event on Wave 4, 8, 12...
    if (wave >= 3 && wave % 3 === 0 && this.bloodMoonTriggeredWave !== wave) {
      this.bloodMoonTriggeredWave = wave;
      this.triggerBloodMoon(20);
    }

    let runningDelay = 0.5;
    for (let i = 0; i < totalCount; i++) {
      const r = Math.random();
      let kind: EnemyKind = 'shambler';
      const boomerBoost = this.activeMutation?.id === 'volatile_blood' ? 0.14 : 0;
      if (wave >= 4 && r < 0.09 + boomerBoost) {
        kind = 'boomer';
      } else if (wave >= 3 && r < 0.19 + boomerBoost) {
        kind = 'screamer';
      } else if (wave >= 4 && r < Math.min(0.38, 0.25 + wave * 0.015)) {
        kind = 'spitter';
      } else if (wave >= 3 && r < Math.min(0.54, 0.36 + wave * 0.02)) {
        kind = 'brute';
      } else if (wave >= 2 && r < 0.72) {
        kind = 'runner';
      }
      // Prefer gates closest to the player's current biome so combat stays intense!
      const gateIndex = this.pickNearbyGateIndex();
      this.waveQueue.push({ kind, delay: runningDelay, gateIndex });
      const baseGap = Math.max(0.22, 0.88 - wave * 0.052);
      runningDelay = baseGap * (0.62 + Math.random() * 0.55);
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
    const scored = WORLD_SPAWN_GATES.map((g, i) => ({
      i,
      d: Math.hypot(g.x - this.player.x, g.y - this.player.y),
    })).sort((a, b) => a.d - b.d);
    const pool = scored.slice(0, 4);
    return pool[Math.floor(Math.random() * pool.length)].i;
  }

  private spawnEnemy(kind: EnemyKind, gateIndex: number, customX?: number, customY?: number): void {
    const entry = this.codexStats[kind] ?? { seen: 0, kills: 0 };
    entry.seen += 1;
    this.codexStats[kind] = entry;
    this.codexDirty = true;

    const gate = WORLD_SPAWN_GATES[gateIndex % WORLD_SPAWN_GATES.length];
    const jitter = (Math.random() - 0.5) * 44;
    const x = customX ?? gate.x + (gate.dx === 0 ? jitter : gate.dx * 12);
    const y = customY ?? gate.y + (gate.dy === 0 ? jitter : gate.dy * 12);

    const waveScale = 1 + (this.wave - 1) * 0.13;
    const ironhide = this.activeMutation?.id === 'ironhide' ? 1.28 : 1;
    const rushMut = this.activeMutation?.id === 'crimson_rush' ? 1.2 : 1;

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
        hp = (520 + this.wave * 90) * ironhide;
        speed = 56 * rushMut;
        damage = 26;
        scoreValue = 1200;
        shardValue = 16;
        break;
      case 'boss_juggernaut':
        radius = 22;
        hp = (680 + this.wave * 105) * ironhide;
        speed = 44 * rushMut;
        damage = 28;
        scoreValue = 1600;
        shardValue = 22;
        break;
      case 'boss_reaper':
        radius = 18;
        hp = (600 + this.wave * 95) * ironhide;
        speed = 68 * rushMut;
        damage = 24;
        scoreValue = 1900;
        shardValue = 26;
        break;
      case 'boss_amalgam':
        radius = 24;
        hp = (720 + this.wave * 115) * ironhide;
        speed = 46 * rushMut;
        damage = 30;
        scoreValue = 2400;
        shardValue = 32;
        break;
    }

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
    };
    this.enemies.push(spawned);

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
      const origin = QUADRANT_ORIGINS[this.mapId];
      this.updateTitleSilhouettes(dt);
      this.camX = origin.x + ARENA_W / 2 + Math.sin(this.worldTime * 0.28) * 32;
      this.camY = origin.y + ARENA_H / 2 + 52 + Math.cos(this.worldTime * 0.22) * 18;
      return;
    }

    if (this.state === 'PAUSED' || this.state === 'WAVE_UPGRADE') {
      this.shakeMag *= Math.pow(0.01, dt);
      return;
    }

    // Short dramatic boss/weapon cutscene (camera pans smoothly to highlight target!)
    if (this.cutscene && this.cutscene.active) {
      const c = this.cutscene;
      c.timer -= dt;
      const elapsed = c.duration - c.timer;
      // Dynamic camera pan + cinematic push-in zoom, then smooth ease-out restore!
      const targetZoom =
        c.timer < 0.38
          ? c.prevZoom
          : Math.min(3.3, c.prevZoom * 1.28);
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
    } else if (this.wave >= 3) {
      this.bloodMoonCooldown -= dt;
      if (this.bloodMoonCooldown <= 0) {
        this.bloodMoonCooldown = 34 + Math.random() * 10;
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

    if (this.bulletTimeTimer > 0) {
      this.bulletTimeTimer = Math.max(0, this.bulletTimeTimer - dt);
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
        if (nearest) gameAudio.playZombieGroan(nearest.kind);
      }
    }

    this.updateCameraAndMouse(dt);
    this.updatePlayer(dt);
    this.updateProps(dt);
    this.updateWorldExploreAndHazards(dt);
    this.updateMapEvents(dt);
    this.updateWaveSpawner(dt);
    const enemyDt = this.bulletTimeTimer > 0 ? dt * 0.28 : dt;
    this.updateEnemies(enemyDt);
    this.updateProjectiles(dt);
    this.updateMolotovsAndFire(dt);
    this.updateAcidGlobsAndPools(enemyDt);
    this.updatePickups(dt);
    this.updateParticles(dt);
    this.updateGibs(dt);
    this.updateShells(dt);
    this.updateRings(dt);
    this.updateFloats(dt);
    this.updateGhosts(dt);
    this.updateShake(dt);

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

    // Check wave completion
    if (this.waveQueue.length === 0 && this.enemies.length === 0) {
      if (this.waveClearDelay <= 0) {
        this.waveClearDelay = 0.78;
        this.waveBonus = 250 + this.wave * 110;
        const waveShards = this.computeShardGain(6 + this.wave * 2);
        this.runShards += waveShards;
        this.addScore(this.waveBonus);
        gameAudio.playWaveClear();
        this.spawnFloat(
          this.player.x,
          this.player.y - 26,
          `+${this.waveBonus} · +${waveShards} SHARDS`,
          '#ffd166',
          0.95
        );
        this.spawnRing(this.player.x, this.player.y, 115, '#f5a623', 0.55, 3);
      } else {
        this.waveClearDelay -= dt;
        if (this.waveClearDelay <= 0) {
          const active = this.getActiveSlot();
          const owned = this.player.slots
            .filter((s): s is WeaponSlotState => s !== null)
            .map((s) => ({ id: s.id, evolved: s.evolved }));
          this.upgradeChoices = generateUpgradeChoices(
            this.wave,
            active.id,
            active.tier,
            this.perks,
            this.player.hp,
            this.player.maxHp,
            owned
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
    }

    this.hudEmitTimer -= dt;
    if (this.hudEmitTimer <= 0) {
      this.hudEmitTimer = 0.055;
      this.emitHud(false);
    }
  }

  private computeShardGain(base: number): number {
    const luck = 1 + (this.meta.upgrades.luck ?? 0) * 0.18;
    const mutBonus =
      this.activeMutation?.id === 'ironhide'
        ? 1.4
        : this.activeMutation?.id === 'crimson_rush'
          ? 1.25
          : 1;
    return Math.max(1, Math.round(base * luck * mutBonus));
  }

  private updateAmbientLeaves(dt: number): void {
    for (const leaf of this.leaves) {
      leaf.phase += dt * 1.9;
      leaf.x += (leaf.vx + Math.sin(leaf.phase) * 9) * dt;
      leaf.y += (leaf.vy + Math.cos(leaf.phase * 0.7) * 5) * dt;
      if (leaf.x > WORLD_W + 10) leaf.x = -10;
      if (leaf.y > WORLD_H + 10) leaf.y = -10;
    }
  }

  private updateTitleSilhouettes(dt: number): void {
    const origin = QUADRANT_ORIGINS[this.mapId];
    const cx = origin.x + ARENA_W / 2;
    const cy = origin.y + ARENA_H / 2;
    for (const s of this.titleSilhouettes) {
      s.phase += dt * 3.8;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.x < origin.x + 90 || s.x > origin.x + ARENA_W - 90) s.vx *= -1;
      if (s.y < origin.y + 90 || s.y > origin.y + ARENA_H - 90) s.vy *= -1;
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
    const halfVisW = this.viewW / (2 * this.renderScale);
    const halfVisH = this.viewH / (2 * this.renderScale);

    // Subtle mouse look-ahead while keeping survivor right near the focal center ("Among Us" POV feel)
    const lookX = this.pointerActive ? ((this.mouseScreenX - this.viewW / 2) / this.viewW) * 86 : 0;
    const lookY = this.pointerActive ? ((this.mouseScreenY - this.viewH / 2) / this.viewH) * 62 : 0;

    let targetX = this.player.x + lookX;
    let targetY = this.player.y + lookY;

    // Clamp camera smoothly inside the seamless 2x2 Mega-World
    if (WORLD_W > halfVisW * 2) {
      targetX = Math.max(halfVisW, Math.min(WORLD_W - halfVisW, targetX));
    } else {
      targetX = WORLD_W / 2;
    }
    if (WORLD_H > halfVisH * 2) {
      targetY = Math.max(halfVisH, Math.min(WORLD_H - halfVisH, targetY));
    } else {
      targetY = WORLD_H / 2;
    }

    const follow = Math.min(1, dt * 8.5);
    this.camX += (targetX - this.camX) * follow;
    this.camY += (targetY - this.camY) * follow;

    this.renderOffsetX = this.viewW / 2 - this.camX * this.renderScale;
    this.renderOffsetY = this.viewH / 2 - this.camY * this.renderScale;

    if (this.pointerActive) {
      this.mouseWorldX = (this.mouseScreenX - this.renderOffsetX) / this.renderScale;
      this.mouseWorldY = (this.mouseScreenY - this.renderOffsetY) / this.renderScale;
    }

    // Seamless biome detection as survivor walks through archway bridges
    if (this.state === 'PLAYING') {
      const currentBiome = getBiomeAt(this.player.x, this.player.y);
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

    // Throw Molotov
    if (this.molotovQueued) {
      this.molotovQueued = false;
      if (p.molotovs > 0 && p.molotovCooldown <= 0) {
        p.molotovs -= 1;
        p.molotovCooldown = 0.65;
        gameAudio.playMolotovThrow();
        const tx = Math.max(WALL_T + 20, Math.min(WORLD_W - WALL_T - 20, this.mouseWorldX));
        const ty = Math.max(WALL_T + 20, Math.min(WORLD_H - WALL_T - 20, this.mouseWorldY));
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

      const dashPerk = this.perks.dash ?? 0;
      if (dashPerk > 0) {
        const radius = 76 + dashPerk * 20;
        this.spawnRing(p.x, p.y, radius, '#5cd6c3', 0.28, 3);
        for (const e of [...this.enemies]) {
          const dx = e.x - p.x;
          const dy = e.y - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist < radius && dist > 0) {
            const force = (300 + dashPerk * 80) * (isBossKind(e.kind) ? 0.2 : e.kind === 'brute' ? 0.55 : 1);
            e.vx += (dx / dist) * force;
            e.vy += (dy / dist) * force;
            this.damageEnemy(e, 14 * dashPerk, dx / dist, dy / dist, 0, false);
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
    } else {
      const accel = len > 0 ? 17 : 13;
      p.vx += (ix * moveSpeed - p.vx) * Math.min(1, dt * accel);
      p.vy += (iy * moveSpeed - p.vy) * Math.min(1, dt * accel);
    }

    p.x += p.vx * dt;
    p.y += p.vy * dt;
    this.resolveArenaBounds(p, true);
    for (const obs of WORLD_SOLID_RECTS) this.resolveCircleRect(p, obs);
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
      p.angle = Math.atan2(this.touchAimY, this.touchAimX);
      this.mouseWorldX = p.x + Math.cos(p.angle) * 140;
      this.mouseWorldY = p.y + Math.sin(p.angle) * 140;
    } else {
      p.angle = Math.atan2(this.mouseWorldY - p.y, this.mouseWorldX - p.x);
    }

    // Active reload & normal reload
    const slot = this.getActiveSlot();
    const maxAmmo = this.getMaxAmmoForSlot(slot);

    if (this.reloadQueued) {
      this.reloadQueued = false;
      if (slot.reloadTimer > 0 && !slot.activeReloadFailed) {
        const progress = 1 - slot.reloadTimer / slot.reloadTotal;
        if (progress >= slot.windowStart && progress <= slot.windowEnd) {
          // PERFECT ACTIVE RELOAD!
          slot.reloadTimer = 0;
          slot.ammo = maxAmmo;
          slot.empowered = true;
          slot.activeReloadFailed = false;
          this.runActiveReloads += 1;
          if (this.runActiveReloads >= 3) this.tryUnlockAchievement('active_reload');
          gameAudio.playActiveReload(true);
          this.spawnFloat(p.x, p.y - 24, 'EMPOWERED +30%!', '#ffd166', 0.92);
          this.spawnRing(p.x, p.y, 44, '#ffd166', 0.25, 2.5);
          this.spawnBurst(p.x, p.y, 8, '#ffd166', 110, 0.24, 2.5);
        } else if (progress > 0.14) {
          slot.activeReloadFailed = true;
          gameAudio.playActiveReload(false);
          this.spawnFloat(p.x, p.y - 22, 'JAM', '#e04f3e', 0.78);
        }
      } else if (slot.reloadTimer <= 0 && slot.ammo < maxAmmo) {
        slot.reloadTotal = this.getReloadDurationForSlot(slot);
        slot.reloadTimer = slot.reloadTotal;
        slot.empowered = false;
        slot.activeReloadFailed = false;
        gameAudio.playReload(false);
      }
    }

    if (slot.reloadTimer > 0) {
      slot.reloadTimer -= dt;
      if (slot.reloadTimer <= 0) {
        slot.reloadTimer = 0;
        slot.ammo = maxAmmo;
        slot.activeReloadFailed = false;
        gameAudio.playReload(true);
      }
    }

    if ((this.mouseDown || this.touchFiring) && slot.reloadTimer <= 0 && p.fireTimer <= 0) {
      if (slot.ammo <= 0) {
        slot.reloadTotal = this.getReloadDurationForSlot(slot);
        slot.reloadTimer = slot.reloadTotal;
        slot.empowered = false;
        slot.activeReloadFailed = false;
        gameAudio.playEmptyClick();
        gameAudio.playReload(false);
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
    const dmg = def.damage * this.getDamageMultiplier();
    const extraPierce = (this.perks.pierce ?? 0) + (evo ? evo.extraPierce : 0);
    const ricochets = (this.perks.ricochet ?? 0) + (evo ? evo.extraBounces : 0);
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
        radius: def.bulletSize + (slot.empowered ? 0.6 : 0) + (evo ? 0.8 : 0),
        damage: dmg,
        life: def.range / spd,
        maxLife: def.range / spd,
        color: isTempestFan
          ? '#7ce8da'
          : evo
            ? evo.bulletColor
            : slot.empowered
              ? '#fff0a3'
              : def.isFlame
                ? Math.random() < 0.5
                  ? '#ff7043'
                  : '#ffd166'
                : def.bulletColor,
        knockback: def.knockback * (slot.empowered ? 1.25 : 1) * (evo ? 1.25 : 1),
        pierceLeft: def.pierce + extraPierce,
        bouncesLeft: def.isFlame ? 0 : ricochets,
        hitIds: new Set<number>(),
        isBeam: def.isBeam,
        isFlame: def.isFlame,
        empowered: slot.empowered || Boolean(evo),
        weaponId: slot.id,
        explosiveRadius: evo?.explosiveRadius,
        siphonBonus: evo?.siphonBonus,
        heavyBlast: def.id === 'shotgun' || def.id === 'scatter' || def.id === 'rail' || Boolean(slot.empowered || evo),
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
      slot.empowered ? '#fff0a3' : def.isFlame ? '#ff944d' : '#ffe8a3',
      def.isFlame ? 95 : 140,
      def.isFlame ? 0.16 : 0.1,
      def.isFlame ? 3 : 2
    );

    if (!def.isFlame && !def.isBeam) {
      const ejectAngle = p.angle + Math.PI / 2 + (Math.random() - 0.5) * 0.45;
      const ejectSpd = 48 + Math.random() * 44;
      this.shells.push({
        x: p.x + Math.cos(p.angle) * 4,
        y: p.y + Math.sin(p.angle) * 4,
        z: 6,
        vx: Math.cos(ejectAngle) * ejectSpd,
        vy: Math.sin(ejectAngle) * ejectSpd,
        vz: 78 + Math.random() * 35,
        color: def.id === 'shotgun' || def.id === 'scatter' ? '#d4483d' : '#e0b84c',
        life: 3.5,
      });
      if (this.shells.length > 56) this.shells.shift();
    }

    if (slot.ammo <= 0) {
      slot.reloadTotal = this.getReloadDurationForSlot(slot);
      slot.reloadTimer = slot.reloadTotal;
      slot.empowered = false;
      slot.activeReloadFailed = false;
      gameAudio.playReload(false);
    }
  }

  private updateWaveSpawner(dt: number): void {
    if (this.waveQueue.length === 0) return;
    if (this.enemies.length >= 28) return;
    const next = this.waveQueue[0];
    next.delay -= dt;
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
    const count = this.enemies.length;

    for (let i = count - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (!e) continue;
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      e.spawnAnim = Math.max(0, e.spawnAnim - dt);
      e.rallyTimer = Math.max(0, e.rallyTimer - dt);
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

      const dx = p.x - e.x;
      const dy = p.y - e.y;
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
            this.spawnEnemy('runner', 0, Math.max(WALL_T + 20, Math.min(WORLD_W - WALL_T - 20, e.x - 32)), e.y);
            this.spawnEnemy('runner', 0, Math.max(WALL_T + 20, Math.min(WORLD_W - WALL_T - 20, e.x + 32)), e.y);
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
        const insideArena =
          e.x > WALL_T + 14 && e.x < WORLD_W - WALL_T - 14 && e.y > WALL_T + 14 && e.y < WORLD_H - WALL_T - 14;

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
                this.enemies.splice(j, 1);
                if (j < i) i -= 1;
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

        // Limb-loss blood drip trail (heavier when both limbs are torn!)
        if (e.limbsLost > 0 && Math.random() < (e.limbsLost >= 2 ? 0.2 : 0.09)) {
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
          }
        }

        // Scarier randomized zombie AI personalities + massive Blood Moon speed boost!
        const bloodMoonMult = this.bloodMoonTimer > 0 ? 1.42 : 1;
        const enrageMult = e.enraged ? 1.35 : 1;
        const rallyMult = e.rallyTimer > 0 ? 1.42 : 1;
        const limpingMult = e.limbsLost >= 2 ? 0.78 : e.limbsLost === 1 ? 0.94 : 1;
        let aiSpeedMult = bloodMoonMult * enrageMult * rallyMult * limpingMult;
        let steerX = dirX;
        let steerY = dirY;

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

        // Fast squared-distance separation steering
        let sepX = 0;
        let sepY = 0;
        for (let j = 0; j < this.enemies.length; j++) {
          if (i === j) continue;
          const other = this.enemies[j];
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
        }

        e.vx += (desiredVx + sepX - e.vx) * Math.min(1, dt * 6.5);
        e.vy += (desiredVy + sepY - e.vy) * Math.min(1, dt * 6.5);
        e.angle = Math.atan2(dy, dx);
      }

      e.x += e.vx * dt;
      e.y += e.vy * dt;

      const enteredArena =
        e.x > WALL_T + e.radius &&
        e.x < WORLD_W - WALL_T - e.radius &&
        e.y > WALL_T + e.radius &&
        e.y < WORLD_H - WALL_T - e.radius;
      if (enteredArena) {
        this.resolveArenaBounds(e, true);
      } else {
        e.x = Math.max(-24, Math.min(WORLD_W + 24, e.x));
        e.y = Math.max(-24, Math.min(WORLD_H + 24, e.y));
      }

      for (const obs of WORLD_SOLID_RECTS) this.resolveCircleRect(e, obs);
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
    if (idx !== -1) this.enemies.splice(idx, 1);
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
      targetX: Math.max(WALL_T + 20, Math.min(WORLD_W - WALL_T - 20, leadX)),
      targetY: Math.max(WALL_T + 20, Math.min(WORLD_H - WALL_T - 20, leadY)),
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

      let hitWall = false;
      if (b.x < WALL_T || b.x > WORLD_W - WALL_T) {
        if (b.bouncesLeft > 0) {
          b.vx *= -1;
          b.x = Math.max(WALL_T + 1, Math.min(WORLD_W - WALL_T - 1, b.x));
          b.bouncesLeft -= 1;
          b.hitIds.clear();
          snapHomingOnBounce();
          this.spawnBurst(b.x, b.y, 3, '#ffd166', 90, 0.16, 2);
        } else hitWall = true;
      }
      if (b.y < WALL_T || b.y > WORLD_H - WALL_T) {
        if (b.bouncesLeft > 0) {
          b.vy *= -1;
          b.y = Math.max(WALL_T + 1, Math.min(WORLD_H - WALL_T - 1, b.y));
          b.bouncesLeft -= 1;
          b.hitIds.clear();
          snapHomingOnBounce();
          this.spawnBurst(b.x, b.y, 3, '#ffd166', 90, 0.16, 2);
        } else hitWall = true;
      }
      if (hitWall) {
        if (!b.isFlame) this.spawnBurst(b.x, b.y, 3, '#b8a991', 80, 0.18, 2);
        this.projectiles.splice(i, 1);
        continue;
      }

      // Static obstacles & inner biome divider walls
      let hitObstacle = false;
      for (const obs of WORLD_SOLID_RECTS) {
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
          this.damageEnemy(e, b.damage, dirX, dirY, b.knockback, Boolean(b.isBeam || b.empowered || b.heavyBlast));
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
    heavy: boolean
  ): void {
    e.hp -= amount;
    e.hitFlash = 0.08;
    e.squash = 1.24;

    if (knockback > 0) {
      const resist = isBossKind(e.kind) ? 0.12 : e.kind === 'brute' ? 0.42 : 1.08;
      e.vx += dirX * knockback * resist;
      e.vy += dirY * knockback * resist;
    }

    if (amount >= 10 || heavy) {
      this.spawnFloat(
        e.x + (Math.random() - 0.5) * 12,
        e.y - e.radius - 4,
        `${Math.round(amount)}`,
        heavy ? '#ffd166' : '#fff3d1',
        heavy ? 1.05 : 0.85
      );
    }

    e.recentDamage += amount;
    e.recentDamageTimer = 0.28;

    if (e.hp <= 0) {
      if (e.kind === 'boomer') this.detonateBoomer(e);
      else this.killEnemy(e, dirX, dirY);
    } else {
      // REALISTIC LIMB DISMEMBERMENT PHYSICS: multi-pellet shotgun blasts & heavy hits rip limbs off while zombies stay active!
      if (!isBossKind(e.kind) && e.limbsLost < 2) {
        const threshold = e.limbsLost === 0 ? 0.68 : 0.34;
        const heavyImpact = heavy || e.recentDamage >= 22 || amount >= 16 || knockback >= 110;
        if (e.hp / e.maxHp < threshold && heavyImpact) {
          const isLeg = e.limbsLost === 1;
          e.limbsLost += 1;
          e.recentDamage = 0;
          gameAudio.playLimbTear();
          if (heavy) this.hitstopTimer = Math.max(this.hitstopTimer, 0.022);
          // Physics knockback impulse from the blast tearing the limb free
          e.vx += dirX * (heavy ? 180 : 95);
          e.vy += dirY * (heavy ? 180 : 95);
          this.spawnSeveredLimb(e, dirX, dirY, isLeg ? 'leg' : 'arm');
          this.spawnBurst(e.x, e.y - 2, 10, '#b82534', 185, 0.34, 3);
          this.paintDecal(e.x + dirX * 8, e.y + dirY * 8, 12, 9, '#6e1920', 0.48);
          this.spawnFloat(e.x, e.y - e.radius - 12, isLeg ? 'LEG TORN!' : 'ARM TORN!', '#ff6b6b', 0.8);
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
    this.enemies.splice(idx, 1);

    this.kills += 1;
    this.combo += 1;
    this.comboTimer = 3.2;
    if (this.combo > this.bestCombo) this.bestCombo = this.combo;

    // Codex, Weapon Kill, & Achievement tracking
    const cEntry = this.codexStats[e.kind] ?? { seen: 1, kills: 0 };
    cEntry.kills += 1;
    this.codexStats[e.kind] = cEntry;
    this.codexDirty = true;

    this.getActiveSlot().kills += 1;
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
    const isSpecial = e.kind === 'screamer' || e.kind === 'boomer' || e.kind === 'spitter';
    const isCritKill =
      isBig ||
      isSpecial ||
      this.getActiveSlot().empowered ||
      this.getActiveSlot().id === 'shotgun' ||
      this.getActiveSlot().id === 'scatter';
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
      if (this.getActiveSlot().empowered || isSpecial) {
        this.spawnRing(e.x, e.y, 38, '#fff0a3', 0.18, 2);
      }
    } else if (this.enemies.length === 0 && this.waveQueue.length === 0) {
      this.hitstopTimer = 0.055;
    }

    // Charge survivor class Ultimate from kills
    if (this.ultCharge < 1) {
      const chargeAmt = isBossKind(e.kind) ? 0.45 : isBig ? 0.14 : isSpecial ? 0.1 : 0.072;
      const wasReady = this.ultCharge >= 1;
      this.ultCharge = Math.min(1, this.ultCharge + chargeAmt);
      if (!wasReady && this.ultCharge >= 1) {
        this.spawnFloat(this.player.x, this.player.y - 30, 'ULT READY!', SURVIVOR_CLASS_MAP[this.classId].accent, 0.95);
        this.spawnRing(this.player.x, this.player.y, 44, SURVIVOR_CLASS_MAP[this.classId].accent, 0.32, 2.5);
      }
    }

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
    if (isBossKind(e.kind)) {
      this.spawnPickup(e.x - 16, e.y, 'medkit');
      this.spawnPickup(e.x + 16, e.y, 'relic');
      this.spawnPickup(e.x, e.y + 14, 'molotov');
    } else if (e.kind === 'brute' && dropRoll < 0.5) {
      this.spawnPickup(e.x, e.y, Math.random() < 0.4 ? 'medkit' : Math.random() < 0.6 ? 'molotov' : 'overdrive');
    } else if (dropRoll < 0.1 + (this.meta.upgrades.luck ?? 0) * 0.015) {
      const lowHp = this.player.hp < this.player.maxHp * 0.65;
      const kind: PickupKind =
        lowHp && Math.random() < 0.48
          ? 'medkit'
          : Math.random() < 0.25
            ? 'molotov'
            : Math.random() < 0.45
              ? 'shard'
              : Math.random() < 0.55
                ? 'overdrive'
                : 'relic';
      this.spawnPickup(e.x, e.y, kind);
    }
  }

  private damagePlayer(amount: number, pushX: number, pushY: number): void {
    const p = this.player;
    if (p.invuln > 0 || this.state !== 'PLAYING') return;
    p.hp = Math.max(0, p.hp - Math.max(1, Math.round(amount)));
    p.hitFlash = 0.2;
    p.invuln = 0.72;
    p.squashX = 1.25;
    p.squashY = 0.78;
    const len = Math.hypot(pushX, pushY) || 1;
    p.vx += (pushX / len) * 215;
    p.vy += (pushY / len) * 215;
    this.addShake(7.5);
    this.hitstopTimer = 0.04;
    gameAudio.playPlayerHurt();
    this.spawnBurst(p.x, p.y, 10, '#e04f3e', 130, 0.35, 3);
    this.paintDecal(p.x, p.y, 10, 8, '#7a252a', 0.38);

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
        for (const e of [...this.enemies]) {
          if (Math.hypot(e.x - fp.x, e.y - fp.y) < fp.radius + e.radius) {
            e.burnTimer = 2.5;
            this.damageEnemy(e, 14, 0, 0, 0, false);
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

  private spawnPickup(x: number, y: number, kind: PickupKind): void {
    this.pickups.push({
      x: Math.max(WALL_T + 20, Math.min(WORLD_W - WALL_T - 20, x)),
      y: Math.max(WALL_T + 20, Math.min(WORLD_H - WALL_T - 20, y)),
      kind,
      life: 12.0,
      bobPhase: Math.random() * 6,
    });
  }

  private updatePickups(dt: number): void {
    const p = this.player;
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      pk.life -= dt;
      pk.bobPhase += dt * 4.5;
      if (pk.life <= 0) {
        this.pickups.splice(i, 1);
        continue;
      }
      const d = Math.hypot(p.x - pk.x, p.y - pk.y);
      if (d < 54) {
        pk.x += ((p.x - pk.x) / (d || 1)) * 185 * dt;
        pk.y += ((p.y - pk.y) / (d || 1)) * 185 * dt;
      }
      if (d < p.radius + 12) {
        if (pk.kind === 'medkit') {
          gameAudio.playPickup('medkit');
          p.hp = Math.min(p.maxHp, p.hp + 30);
          this.spawnFloat(pk.x, pk.y - 10, '+30 HP', '#6bd17b', 1.0);
        } else if (pk.kind === 'overdrive') {
          gameAudio.playPickup('overdrive');
          p.overdriveTimer = 5.5;
          const slot = this.getActiveSlot();
          slot.ammo = this.getMaxAmmoForSlot(slot);
          slot.reloadTimer = 0;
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

  private paintDecal(x: number, y: number, w: number, h: number, color: string, alpha: number): void {
    this.decalCtx.save();
    this.decalCtx.globalAlpha = alpha;
    this.decalCtx.fillStyle = color;
    this.decalCtx.fillRect(Math.round(x - w / 2), Math.round(y - h / 2), w, h);
    this.decalCtx.fillRect(Math.round(x - w * 0.35 + (Math.random() - 0.5) * 6), Math.round(y - h * 0.6), Math.max(2, w - 4), Math.max(2, h - 2));
    this.decalCtx.restore();
  }

  private paintScorchDecal(x: number, y: number, radius: number): void {
    this.decalCtx.save();
    this.decalCtx.globalAlpha = 0.44;
    this.decalCtx.fillStyle = '#121116';
    this.decalCtx.beginPath();
    this.decalCtx.arc(x, y, radius, 0, Math.PI * 2);
    this.decalCtx.fill();
    this.decalCtx.fillStyle = '#2b201c';
    this.decalCtx.beginPath();
    this.decalCtx.arc(x, y, radius * 0.65, 0, Math.PI * 2);
    this.decalCtx.fill();
    this.decalCtx.restore();
  }

  private paintWallSplatter(x: number, y: number, dirX: number, dirY: number, color: string): void {
    // Check nearby perimeter walls and WORLD_SOLID_RECTS faces and paint directional splatter streaks
    const reach = 58;
    const hitPoints: Array<{ hx: number; hy: number }> = [];
    if (x < WALL_T + reach) hitPoints.push({ hx: WALL_T - 2, hy: y });
    if (x > WORLD_W - WALL_T - reach) hitPoints.push({ hx: WORLD_W - WALL_T + 2, hy: y });
    if (y < WALL_T + reach) hitPoints.push({ hx: x, hy: WALL_T - 2 });
    if (y > WORLD_H - WALL_T - reach) hitPoints.push({ hx: x, hy: WORLD_H - WALL_T + 2 });

    for (const obs of WORLD_SOLID_RECTS) {
      const cx = Math.max(obs.x, Math.min(obs.x + obs.w, x + dirX * 18));
      const cy = Math.max(obs.y, Math.min(obs.y + obs.h, y + dirY * 18));
      const d = Math.hypot(x - cx, y - cy);
      if (d < reach) {
        hitPoints.push({ hx: cx, hy: cy });
        if (hitPoints.length >= 2) break;
      }
    }

    if (hitPoints.length === 0) return;
    this.decalCtx.save();
    for (const pt of hitPoints) {
      this.decalCtx.globalAlpha = 0.56;
      this.decalCtx.fillStyle = color;
      this.decalCtx.fillRect(Math.round(pt.hx - 7), Math.round(pt.hy - 6), 14, 10);
      this.decalCtx.globalAlpha = 0.42;
      this.decalCtx.fillStyle = '#361217';
      for (let i = 0; i < 4; i++) {
        const dx = (Math.random() - 0.5) * 18;
        const dy = Math.random() * 12;
        this.decalCtx.fillRect(Math.round(pt.hx + dx), Math.round(pt.hy + dy), 3, 2 + Math.floor(Math.random() * 6));
      }
    }
    this.decalCtx.restore();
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
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= 220) this.particles.shift();
      const a = Math.random() * Math.PI * 2;
      const spd = speed * (0.35 + Math.random() * 0.85);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: size * (0.7 + Math.random() * 0.6),
        color,
        life: life * (0.65 + Math.random() * 0.55),
        maxLife: life,
        drag: 0.08,
      });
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
        this.particles.splice(i, 1);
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

  private resolveArenaBounds(body: { x: number; y: number; radius: number }, clampInside: boolean): void {
    if (!clampInside) return;
    body.x = Math.max(WALL_T + body.radius, Math.min(WORLD_W - WALL_T - body.radius, body.x));
    body.y = Math.max(WALL_T + body.radius, Math.min(WORLD_H - WALL_T - body.radius, body.y));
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

    // 1. Unified 2x2 Mega-World quadrants (only blits visible biomes for top FPS!) + archways + decals
    const visMinX = this.camX - this.viewW / (2 * this.renderScale) - 40;
    const visMaxX = this.camX + this.viewW / (2 * this.renderScale) + 40;
    const visMinY = this.camY - this.viewH / (2 * this.renderScale) - 40;
    const visMaxY = this.camY + this.viewH / (2 * this.renderScale) + 40;

    for (const qId of MAP_ORDER) {
      const o = QUADRANT_ORIGINS[qId];
      if (o.x + ARENA_W < visMinX || o.x > visMaxX || o.y + ARENA_H < visMinY || o.y > visMaxY) continue;
      ctx.drawImage(getMapArenaCanvas(qId), o.x, o.y);
    }
    ctx.drawImage(getWorldArchwayOverlay(), 0, 0);
    ctx.drawImage(this.decalCanvas, 0, 0, WORLD_W, WORLD_H);

    // 2. Animated fountain water (Town Square quadrant) + Fountain Pulse telegraph
    const sq = QUADRANT_ORIGINS.square;
    const waterFrame = Math.floor(this.worldTime * 2.2) % 2;
    ctx.drawImage(this.bank.fountainWaterFrames[waterFrame], sq.x + ARENA_W / 2 - 40, sq.y + ARENA_H / 2 - 40);
    if (this.fountainChargeTimer > 0) {
      const pct = 1 - this.fountainChargeTimer / 1.8;
      ctx.strokeStyle = '#7ce8da';
      ctx.lineWidth = 2.5;
      ctx.globalAlpha = 0.35 + pct * 0.55;
      ctx.beginPath();
      ctx.arc(sq.x + ARENA_W / 2, sq.y + ARENA_H / 2, 48 + pct * 96, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // 2b. Subway Train Rush danger stripes & rushing train (Subway quadrant)
    if (this.train.phase !== 'idle') {
      const subO = QUADRANT_ORIGINS.subway;
      const trackTop = subO.y + ARENA_H / 2 - 76;
      const laneY = this.train.lane === 0 ? trackTop + 14 : trackTop + 94;
      const laneH = 44;
      if (this.train.phase === 'warning') {
        const blink = Math.floor(this.worldTime * 10) % 2 === 0;
        ctx.fillStyle = blink ? 'rgba(255, 92, 64, 0.36)' : 'rgba(255, 209, 102, 0.16)';
        ctx.fillRect(subO.x + WALL_T, laneY, ARENA_W - WALL_T * 2, laneH);
        ctx.fillStyle = '#ffd166';
        for (let sx = subO.x + WALL_T + 12; sx < subO.x + ARENA_W - WALL_T - 20; sx += 56) {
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

    // 2b2. Subway Electrified Live Rails (crackling cyan-yellow arcs between train rushes)
    if (this.liveRailActive && this.train.phase === 'idle') {
      const subO = QUADRANT_ORIGINS.subway;
      const trackTop = subO.y + ARENA_H / 2 - 76;
      const railsY = [trackTop + 23, trackTop + 47, trackTop + 103, trackTop + 127];
      ctx.save();
      for (const ry of railsY) {
        ctx.fillStyle = 'rgba(103, 232, 249, 0.35)';
        ctx.fillRect(subO.x + WALL_T, ry - 4, ARENA_W - WALL_T * 2, 9);
        ctx.fillStyle = Math.floor(this.worldTime * 22) % 2 === 0 ? '#67e8f9' : '#fef08a';
        for (let ax = subO.x + WALL_T + 14; ax < subO.x + ARENA_W - WALL_T - 14; ax += 48) {
          const jitter = Math.sin(this.worldTime * 35 + ax * 0.13) * 3;
          ctx.fillRect(Math.round(ax + jitter), ry - 2, 18, 4);
        }
      }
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
        const pct = 1 - sd.timer / 2.2;
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sd.x, sd.y, 38 - pct * 22, 0, Math.PI * 2);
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

    // 3. Gate warning glows (outer mega-world gates)
    for (let i = 0; i < 4; i++) {
      const wt = this.gateWarnTimers[i];
      if (wt > 0) {
        const g = WORLD_SPAWN_GATES[i];
        ctx.globalAlpha = 0.42 * (wt / 0.5);
        ctx.fillStyle = '#e04f3e';
        ctx.beginPath();
        ctx.arc(g.x, g.y, 44, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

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

    // 6. Pickups
    for (const pk of this.pickups) {
      if (pk.life < 2.5 && Math.floor(this.worldTime * 10) % 2 === 0) continue;
      const bob = Math.sin(pk.bobPhase) * 2.5;
      ctx.fillStyle =
        pk.kind === 'medkit'
          ? 'rgba(107, 209, 123, 0.3)'
          : pk.kind === 'shard'
            ? 'rgba(245, 166, 35, 0.32)'
            : pk.kind === 'molotov'
              ? 'rgba(255, 112, 67, 0.32)'
              : 'rgba(69, 196, 176, 0.3)';
      ctx.beginPath();
      ctx.arc(pk.x, pk.y + 2, 12, 0, Math.PI * 2);
      ctx.fill();
      const sp = this.bank.pickups[pk.kind];
      ctx.drawImage(sp, Math.round(pk.x - 8), Math.round(pk.y - 7 + bob), 16, 14);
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
        const total = e.windupType === 'detonate' ? 0.45 : 0.68;
        const pct = 1 - e.windupTimer / total;
        const c = e.kind === 'boomer' ? '#ff8a3d' : e.kind === 'boss_juggernaut' ? '#8ce04f' : '#e04f3e';
        ctx.strokeStyle = c;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.slamRadius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 0.16 + pct * 0.25;
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.slamRadius * pct, 0, Math.PI * 2);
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
      ctx.globalAlpha = r.life / r.maxLife;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.lineWidth;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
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
        const sz = s.kind === 'brute' ? 38 : 30;
        const sway =
          s.gait === 'waddle'
            ? Math.sin(s.phase * 2.5) * 0.12
            : s.gait === 'limp'
              ? Math.sin(s.phase * 2.2) * 0.16 + 0.06
              : s.gait === 'bound'
                ? 0.09
                : Math.sin(s.phase * 1.8) * 0.06;
        ctx.save();
        ctx.globalAlpha = 0.85;
        ctx.translate(Math.round(s.x), Math.round(s.y));
        if (s.vx < 0) ctx.scale(-1, 1);
        ctx.rotate(sway);
        ctx.drawImage(sp, -sz / 2, -sz / 2, sz, sz);
        ctx.restore();
      }
      const titleOrigin = QUADRANT_ORIGINS[this.mapId];
      ctx.save();
      ctx.translate(Math.round(titleOrigin.x + ARENA_W / 2), Math.round(titleOrigin.y + ARENA_H / 2 + 104));
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.beginPath();
      ctx.ellipse(0, 10, 10, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.drawImage(this.bank.survivor.frames[0], -14, -14, 28, 28);
      ctx.drawImage(this.bank.weapons.pistol.canvas, 4, -2, 16, 8);
      ctx.restore();
    } else {
      for (const g of this.ghosts) {
        ctx.globalAlpha = (g.life / 0.22) * 0.42;
        ctx.fillStyle = g.color;
        ctx.fillRect(Math.round(g.x - 8), Math.round(g.y - 8), 16, 16);
      }
      ctx.globalAlpha = 1;

      for (const e of this.enemies) this.drawEnemy(ctx, e);
      this.drawPlayer(ctx);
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

    for (const b of this.projectiles) {
      if (b.isBeam) {
        ctx.strokeStyle = b.color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(b.prevX, b.prevY);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(b.prevX, b.prevY);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      } else if (b.isFlame) {
        const a = Math.max(0.15, b.life / b.maxLife);
        ctx.globalAlpha = a;
        ctx.fillStyle = b.color;
        const sz = b.radius * (1.8 - a * 0.6);
        ctx.fillRect(Math.round(b.x - sz / 2), Math.round(b.y - sz / 2), Math.round(sz), Math.round(sz));
        ctx.globalAlpha = 1;
      } else {
        ctx.strokeStyle = b.empowered ? 'rgba(255,240,160,0.75)' : 'rgba(255,226,145,0.48)';
        ctx.lineWidth = b.radius;
        ctx.beginPath();
        ctx.moveTo(b.prevX, b.prevY);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.fillStyle = b.color;
        ctx.fillRect(Math.round(b.x - b.radius), Math.round(b.y - b.radius), Math.round(b.radius * 2), Math.round(b.radius * 2));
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

    // 11. Pre-baked Streetlamp Glow Blits across Mega-World (viewport-culled!)
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const lamp of WORLD_LAMPS) {
      if (
        lamp.x + lamp.radius < visMinX ||
        lamp.x - lamp.radius > visMaxX ||
        lamp.y + lamp.radius < visMinY ||
        lamp.y - lamp.radius > visMaxY
      ) {
        continue;
      }
      const flicker = 0.94 + Math.sin(this.worldTime * 5.2 + lamp.phase) * 0.05;
      const d = lamp.radius * 2 * flicker;
      ctx.drawImage(this.bank.lampGlow, lamp.x - d / 2, lamp.y - d / 2, d, d);
    }
    if (this.state === 'PLAYING' && this.player.muzzleFlash > 0) {
      const fx = this.player.x + Math.cos(this.player.angle) * 20;
      const fy = this.player.y + Math.sin(this.player.angle) * 20;
      ctx.drawImage(this.bank.lampGlow, fx - 46, fy - 46, 92, 92);
    }
    ctx.restore();

    for (const lamp of WORLD_LAMPS) {
      if (lamp.x + 20 < visMinX || lamp.x - 20 > visMaxX || lamp.y + 20 < visMinY || lamp.y - 20 > visMaxY) continue;
      ctx.drawImage(this.bank.lampPost, Math.round(lamp.x - 8), Math.round(lamp.y - 12), 16, 16);
    }

    // 12. Leaves
    for (const leaf of this.leaves) {
      ctx.fillStyle = leaf.color;
      ctx.fillRect(Math.round(leaf.x), Math.round(leaf.y), leaf.size + 1, leaf.size);
    }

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

    // 14. In-world Active Reload Timing Bar right above survivor!
    if (this.state === 'PLAYING') {
      const slot = this.getActiveSlot();
      if (slot.reloadTimer > 0) {
        const bw = 38;
        const bx = Math.round(this.player.x - bw / 2);
        const by = Math.round(this.player.y - 26);
        const prog = 1 - slot.reloadTimer / slot.reloadTotal;
        ctx.fillStyle = '#11141e';
        ctx.fillRect(bx - 1, by - 1, bw + 2, 7);
        ctx.fillStyle = '#333b52';
        ctx.fillRect(bx, by, bw, 5);
        // Sweet spot window
        ctx.fillStyle = slot.activeReloadFailed ? '#7d3b3b' : '#ffd166';
        ctx.fillRect(
          Math.round(bx + bw * slot.windowStart),
          by,
          Math.max(4, Math.round(bw * (slot.windowEnd - slot.windowStart))),
          5
        );
        // Moving cursor pip
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(bx + bw * prog) - 1, by - 1, 2, 7);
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
      ctx.fillStyle = this.getActiveSlot().empowered ? '#ffd166' : this.player.recoil > 1.5 ? '#ff944d' : '#45c4b0';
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
        ctx.fillStyle = `rgba(224, 79, 62, ${pulse * 0.45})`;
        ctx.fillRect(0, 0, this.viewW, this.viewH);
      }

      if (this.lightningFlash > 0) {
        ctx.fillStyle = `rgba(225, 240, 255, ${this.lightningFlash * 0.36})`;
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
    for (const e of this.enemies) {
      if (!isBossKind(e.kind) && e.kind !== 'screamer' && e.kind !== 'boomer') continue;
      const sx = ox + e.x * this.renderScale;
      const sy = oy + e.y * this.renderScale;
      if (sx > 24 && sx < this.viewW - 24 && sy > 24 && sy < this.viewH - 24) continue;

      const angle = Math.atan2(sy - this.viewH / 2, sx - this.viewW / 2);
      const ix = Math.max(pad, Math.min(this.viewW - pad, sx));
      const iy = Math.max(pad + 56, Math.min(this.viewH - pad, sy));

      ctx.save();
      ctx.translate(ix, iy);
      ctx.rotate(angle);
      ctx.fillStyle = isBossKind(e.kind) ? '#e04f3e' : e.kind === 'boomer' ? '#ff8a3d' : '#c28aff';
      ctx.beginPath();
      ctx.moveTo(9, 0);
      ctx.lineTo(-6, -6);
      ctx.lineTo(-6, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  private drawPlayer(ctx: CanvasRenderingContext2D): void {
    const p = this.player;
    const slot = this.getActiveSlot();
    const flip = Math.cos(p.angle) < 0;
    const speedMag = Math.hypot(p.vx, p.vy);
    const moving = speedMag > 16;
    const survPair = this.bank.survivorByClass[this.classId];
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
    const scarfMain = this.classId === 'recon' ? '#f5b841' : this.classId === 'pyro' ? '#ff6448' : '#45c4b0';
    const scarfDark = this.classId === 'recon' ? '#b87a1a' : this.classId === 'pyro' ? '#b52f20' : '#2a8f82';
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

    if (p.overdriveTimer > 0 || this.bulletTimeTimer > 0) {
      ctx.strokeStyle = this.bulletTimeTimer > 0 ? 'rgba(245, 184, 65, 0.85)' : 'rgba(255, 209, 102, 0.78)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 2, 15 + Math.sin(this.worldTime * 12) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (p.invuln > 0 && p.hitFlash <= 0 && Math.floor(this.worldTime * 18) % 2 === 0) {
      ctx.globalAlpha = 0.6;
    }

    ctx.save();
    ctx.translate(0, Math.round(walkBob));
    ctx.rotate(moveLean);
    ctx.scale(flip ? -p.squashX : p.squashX, p.squashY);
    ctx.drawImage(sprite, -14, -15, 28, 28);
    ctx.restore();

    ctx.save();
    ctx.translate(0, Math.round(walkBob * 0.6));
    ctx.rotate(p.angle);
    if (flip) ctx.scale(1, -1);
    const ws = slot.evolved ? this.bank.evolvedWeapons[slot.id] : this.bank.weapons[slot.id];
    const wScale = slot.evolved ? 1.55 : 1.45;
    const wW = ws.canvas.width * wScale;
    const wH = ws.canvas.height * wScale;
    ctx.drawImage(ws.canvas, Math.round(4 - p.recoil), Math.round(-wH / 2 + 2), Math.round(wW), Math.round(wH));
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

    let drawW = 30;
    let drawH = 30;
    if (e.kind === 'brute') {
      drawW = 40;
      drawH = 30;
    } else if (e.kind === 'boomer') {
      drawW = 34;
      drawH = 28;
    } else if (e.kind === 'boss_amalgam') {
      drawW = Math.round(62 * e.mergeScale);
      drawH = Math.round(40 * e.mergeScale);
    } else if (isBossKind(e.kind)) {
      drawW = 56;
      drawH = 36;
    } else if (e.enraged) {
      drawW = Math.round(drawW * 1.15);
      drawH = Math.round(drawH * 1.15);
    }

    ctx.save();
    ctx.translate(Math.round(e.x), Math.round(e.y));

    ctx.fillStyle = 'rgba(8, 10, 18, 0.45)';
    ctx.beginPath();
    ctx.ellipse(0, e.radius * 0.72, e.radius * 0.95, e.radius * 0.45, 0, 0, Math.PI * 2);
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

    // Enraged / Blood Moon aura
    if (e.enraged || (this.bloodMoonTimer > 0 && !isBossKind(e.kind))) {
      ctx.strokeStyle = e.enraged ? 'rgba(255, 77, 109, 0.9)' : 'rgba(235, 36, 56, 0.55)';
      ctx.lineWidth = e.enraged ? 2.2 : 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 3, 0, Math.PI * 2);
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

    // Spitter / Screamer puff glow
    if (e.windupTimer > 0 && (e.windupType === 'spit' || e.windupType === 'screech')) {
      ctx.fillStyle = e.windupType === 'screech' ? 'rgba(194, 138, 255, 0.42)' : 'rgba(140, 224, 79, 0.4)';
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    const spawnScale = 1 - e.spawnAnim * 0.9;
    const absorbS = e.beingAbsorbed ? (e.absorbScale ?? 0.8) : 1;
    ctx.translate(0, Math.round(gaitBob));
    ctx.scale((flip ? -1 : 1) * e.squash * spawnScale * absorbS, (2 - e.squash) * spawnScale * absorbS);
    ctx.rotate(gaitTilt + (e.beingAbsorbed ? Math.sin(this.worldTime * 32 + e.id) * 0.28 : 0));
    ctx.drawImage(sprite, Math.round(-drawW / 2), Math.round(-drawH / 2 - 2), drawW, drawH);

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

  private showMapEvent(label: string, duration = 2.8): void {
    this.mapEventLabel = label;
    this.mapEventTimer = duration;
    this.emitHud(true);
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
    if (this.lightningFlash > 0) this.lightningFlash = Math.max(0, this.lightningFlash - dt * 3.4);
    if (this.mapId === 'rooftop' && this.state === 'PLAYING') {
      this.lightningTimer -= dt;
      if (this.lightningTimer <= 0) {
        this.lightningTimer = 11 + Math.random() * 12;
        this.lightningFlash = 1;
        gameAudio.playLightning();
      }
    }
    for (const s of this.weatherStreaks) {
      s.x -= s.spd * 0.28 * dt;
      s.y += s.spd * dt;
      if (s.y > this.viewH + 30 || s.x < -30) {
        s.x = Math.random() * (this.viewW + 220);
        s.y = -20 - Math.random() * 80;
      }
    }
    for (const fb of this.fogBands) {
      fb.x += fb.vx * dt;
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
    this.showMapEvent('BLOOD MOON RISING!', 4.0);
    this.spawnRing(this.player.x, this.player.y, 240, '#e02840', 0.8, 5);
    // Summon 2 blood-crazed runners nearby to kick off the crimson surge!
    for (let k = 0; k < 2; k++) {
      if (this.enemies.length < 28) {
        this.spawnEnemy('runner', this.pickNearbyGateIndex());
      }
    }
  }

  private initWorldStashes(): void {
    this.stashes = [
      { id: 'stash-square', biome: 'square', x: 108, y: 108, radius: 16, opened: false, hp: 45, hitFlash: 0 },
      { id: 'stash-cemetery', biome: 'cemetery', x: WORLD_W - 108, y: 108, radius: 16, opened: false, hp: 45, hitFlash: 0 },
      { id: 'stash-subway', biome: 'subway', x: 108, y: WORLD_H - 108, radius: 16, opened: false, hp: 45, hitFlash: 0 },
      { id: 'stash-rooftop', biome: 'rooftop', x: WORLD_W - 108, y: WORLD_H - 108, radius: 16, opened: false, hp: 45, hitFlash: 0 },
    ];
  }

  private initWorldBarricades(): void {
    this.barricades = [
      // Archway lanes & tactical cover barricades
      { id: 'bar-sq-e', x: ARENA_W - 150, y: ARENA_H / 2 - 28, w: 22, h: 56, hp: 90, maxHp: 90, hitFlash: 0 },
      { id: 'bar-sq-s', x: ARENA_W / 2 - 28, y: ARENA_H - 148, w: 56, h: 22, hp: 90, maxHp: 90, hitFlash: 0 },
      { id: 'bar-cem-w', x: ARENA_W + 130, y: ARENA_H / 2 - 28, w: 22, h: 56, hp: 90, maxHp: 90, hitFlash: 0 },
      { id: 'bar-cem-s', x: ARENA_W + ARENA_W / 2 - 28, y: ARENA_H - 148, w: 56, h: 22, hp: 90, maxHp: 90, hitFlash: 0 },
      { id: 'bar-sub-n', x: ARENA_W / 2 - 28, y: ARENA_H + 126, w: 56, h: 22, hp: 90, maxHp: 90, hitFlash: 0 },
      { id: 'bar-roof-n', x: ARENA_W + ARENA_W / 2 - 28, y: ARENA_H + 126, w: 56, h: 22, hp: 90, maxHp: 90, hitFlash: 0 },
    ];
  }

  private initGraveHands(): void {
    const cem = QUADRANT_ORIGINS.cemetery;
    this.graveHands = [
      { x: cem.x + 290, y: cem.y + 320, phase: 'idle', timer: 0, cooldown: 3.5 },
      { x: cem.x + 950, y: cem.y + 330, phase: 'idle', timer: 0, cooldown: 5.5 },
      { x: cem.x + 410, y: cem.y + 620, phase: 'idle', timer: 0, cooldown: 4.5 },
      { x: cem.x + 840, y: cem.y + 600, phase: 'idle', timer: 0, cooldown: 6.5 },
    ];
  }

  private openSecretStash(st: SecretStash): void {
    if (st.opened) return;
    st.opened = true;
    const bonusShards = this.computeShardGain(15);
    this.runShards += bonusShards;
    this.player.hp = this.player.maxHp;
    this.player.molotovs = this.player.maxMolotovs;
    this.player.overdriveTimer = Math.max(this.player.overdriveTimer, 4.5);
    this.addScore(400);
    gameAudio.playStashOpen();
    this.spawnRing(st.x, st.y, 76, '#ffd166', 0.48, 3.5);
    this.spawnBurst(st.x, st.y, 20, '#ffd166', 180, 0.5, 3);
    const found = this.stashes.filter((s) => s.opened).length;
    this.spawnFloat(st.x, st.y - 22, `STASH! +${bonusShards} SHARDS`, '#ffd166', 1.05);
    this.toastQueue.push({
      id: this.nextToastId++,
      title: `Stash Found (${found}/4)`,
      subtitle: 'Full heal, Molotovs & Overdrive!',
      accent: '#ffd166',
    });
    this.emitHud(true);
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

    // 2. Barricade hit flashes & player collision
    for (const bar of this.barricades) {
      if (bar.hp <= 0) continue;
      bar.hitFlash = Math.max(0, bar.hitFlash - dt);
      this.resolveCircleRect(p, { id: bar.id, kind: 'crate', x: bar.x, y: bar.y, w: bar.w, h: bar.h, blocksBullets: true });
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
      const sub = QUADRANT_ORIGINS.subway;
      const trackTop = sub.y + ARENA_H / 2 - 76;
      const railsY = [trackTop + 23, trackTop + 47, trackTop + 103, trackTop + 127];
      const inSubX = p.x > sub.x + WALL_T && p.x < sub.x + ARENA_W - WALL_T;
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
      for (const e of [...this.enemies]) {
        if (e.x < sub.x + WALL_T || e.x > sub.x + ARENA_W - WALL_T) continue;
        for (const ry of railsY) {
          if (Math.abs(e.y - ry) < 10 && Math.random() < dt * 4) {
            this.damageEnemy(e, 14, 0, e.y < ry ? -1 : 1, 90, false);
            this.spawnBurst(e.x, e.y, 3, '#67e8f9', 90, 0.16, 2);
            break;
          }
        }
      }
    }
  }

  private updateMapEvents(dt: number): void {
    const p = this.player;
    const sq = QUADRANT_ORIGINS.square;
    const cem = QUADRANT_ORIGINS.cemetery;
    const sub = QUADRANT_ORIGINS.subway;
    const roof = QUADRANT_ORIGINS.rooftop;

    // 1. Town Square Fountain Pulse (always active in square quadrant!)
    const fX = sq.x + ARENA_W / 2;
    const fY = sq.y + ARENA_H / 2;
    if (this.fountainChargeTimer > 0) {
      this.fountainChargeTimer -= dt;
      if (this.fountainChargeTimer <= 0) {
        if (this.mapId === 'square') gameAudio.playFountainPulse();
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
        this.fountainPulseTimer = 14;
        this.fountainChargeTimer = 1.8;
        if (this.mapId === 'square') this.showMapEvent('Fountain Pulse');
      }
    }

    // 2. Cemetery Fog Surge + Bonus Shard Wisp (in cemetery quadrant)
    if (this.fogSurgeTimer > 0) {
      this.fogSurgeTimer -= dt;
    } else {
      this.fogSurgeCooldown -= dt;
      if (this.fogSurgeCooldown <= 0) {
        this.fogSurgeCooldown = 22;
        this.fogSurgeTimer = 7.5;
        if (this.mapId === 'cemetery') this.showMapEvent('Crypt Fog Surge');
        const sx = cem.x + WALL_T + 140 + Math.random() * (ARENA_W - WALL_T * 2 - 280);
        const sy = cem.y + WALL_T + 140 + Math.random() * (ARENA_H - WALL_T * 2 - 280);
        this.spawnPickup(sx, sy, 'shard');
      }
    }

    // 3. Subway Train Rush (across subway quadrant rail tracks!)
    const t = this.train;
    const trackTop = sub.y + ARENA_H / 2 - 76;
    const laneY = t.lane === 0 ? trackTop + 14 : trackTop + 94;
    const laneH = 44;

    if (t.phase === 'idle') {
      t.timer -= dt;
      if (t.timer <= 0) {
        t.phase = 'warning';
        t.timer = 2.4;
        t.lane = t.lane === 0 ? 1 : 0;
        t.hitIds.clear();
        if (this.mapId === 'subway') {
          gameAudio.playTrainHorn();
          this.showMapEvent(t.lane === 0 ? 'Train: North Track!' : 'Train: South Track!', 3.2);
        }
      }
    } else if (t.phase === 'warning') {
      t.timer -= dt;
      if (t.timer <= 0) {
        t.phase = 'rush';
        t.x = t.lane === 0 ? sub.x + ARENA_W + 40 : sub.x - t.len - 40;
        if (this.mapId === 'subway') this.addShake(4.5);
      }
    } else if (t.phase === 'rush') {
      const dir = t.lane === 0 ? -1 : 1;
      t.x += dir * 740 * dt;
      if (this.mapId === 'subway') this.addShake(2.2);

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

      if ((dir < 0 && t.x + t.len < sub.x - 80) || (dir > 0 && t.x > sub.x + ARENA_W + 80)) {
        t.phase = 'idle';
        t.timer = 15 + Math.random() * 5;
      }
    }

    // 4. Rooftop Supply Drops (in rooftop quadrant!)
    this.supplyDropTimer -= dt;
    if (this.supplyDropTimer <= 0 && this.supplyDrops.length < 2) {
      this.supplyDropTimer = 19;
      const dx = roof.x + 180 + Math.random() * (ARENA_W - 360);
      const dy = roof.y + 140 + Math.random() * (ARENA_H - 280);
      if (Math.hypot(dx - (roof.x + ARENA_W / 2), dy - (roof.y + ARENA_H / 2)) > 95) {
        this.supplyDrops.push({ x: dx, y: dy, timer: 2.2, life: 18 });
        if (this.mapId === 'rooftop') {
          gameAudio.playSupplyDrop();
          this.showMapEvent('Supply Drop Incoming!');
        }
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
          this.spawnPickup(sd.x - 10, sd.y, 'medkit');
          this.spawnPickup(sd.x + 10, sd.y, 'molotov');
          this.spawnPickup(sd.x, sd.y + 8, 'shard');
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

    // Progressive dusk -> midnight tint by wave + map mood + Cemetery fog surge
    const waveCycle = Math.min(1, (this.wave - 1) / 8);
    const isMist = this.activeMutation?.id === 'thick_mist';
    const isFogSurge = this.mapId === 'cemetery' && this.fogSurgeTimer > 0;
    const baseDark =
      this.mapId === 'subway' ? 0.34 : this.mapId === 'cemetery' ? 0.32 : 0.24;
    const darkness = Math.min(
      0.78,
      baseDark + waveCycle * 0.22 + (isMist ? 0.2 : 0) + (isFogSurge ? 0.18 : 0)
    );
    const flicker =
      this.mapId === 'subway' && Math.sin(this.worldTime * 27) > 0.94 ? 0.1 : 0;

    lCtx.globalCompositeOperation = 'source-over';
    lCtx.clearRect(0, 0, lCanvas.width, lCanvas.height);
    lCtx.fillStyle =
      this.bloodMoonTimer > 0
        ? `rgba(88, 10, 22, ${Math.min(0.68, darkness + 0.16)})`
        : this.activeMutation?.id === 'crimson_rush'
          ? `rgba(28, 12, 22, ${Math.min(0.82, darkness + flicker)})`
          : isFogSurge
            ? `rgba(18, 30, 32, ${Math.min(0.82, darkness)})`
            : `rgba(10, 13, 24, ${Math.min(0.82, darkness + flicker)})`;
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

    // Cut out visible streetlamps across the unified Mega-World
    for (const lamp of WORLD_LAMPS) {
      const lx = (ox + lamp.x * this.renderScale) * sx;
      const ly = (oy + lamp.y * this.renderScale) * sy;
      const lr = lamp.radius * 0.72 * this.renderScale * sx;
      if (lx + lr < 0 || lx - lr > lCanvas.width || ly + lr < 0 || ly - lr > lCanvas.height) continue;
      const lg = lCtx.createRadialGradient(lx, ly, 4, lx, ly, lr);
      lg.addColorStop(0, 'rgba(0,0,0,0.92)');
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
    // Rain streaks on rooftop (always) and square (wave 3+)
    const showRain = this.mapId === 'rooftop' || (this.mapId === 'square' && this.wave >= 3);
    if (showRain) {
      ctx.strokeStyle = this.mapId === 'rooftop' ? 'rgba(185, 208, 240, 0.24)' : 'rgba(195, 210, 235, 0.18)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (const s of this.weatherStreaks) {
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x - s.len * 0.28, s.y + s.len);
      }
      ctx.stroke();
    }

    // Rolling mist bands on Cemetery (always, intensified during fog surge) & Thick Mist mutation
    if (this.mapId === 'cemetery' || this.activeMutation?.id === 'thick_mist') {
      const boost = this.mapId === 'cemetery' && this.fogSurgeTimer > 0 ? 2.1 : 1;
      for (const fb of this.fogBands) {
        ctx.fillStyle = `rgba(170, 214, 210, ${Math.min(0.24, fb.alpha * boost)})`;
        ctx.fillRect(Math.round(fb.x), Math.round(fb.y), fb.w, fb.h);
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
    const rw = compact ? 84 : 124;
    const rh = compact ? 54 : 80;
    const rx = this.viewW - rw - (compact ? 10 : 16);
    const ry = compact ? 92 : 112;
    const sx = rw / WORLD_W;
    const sy = rh / WORLD_H;

    ctx.save();
    ctx.fillStyle = 'rgba(13, 16, 26, 0.86)';
    ctx.fillRect(rx, ry, rw, rh);

    // Highlight current biome quadrant subtly
    const qo = QUADRANT_ORIGINS[this.mapId];
    ctx.fillStyle =
      this.bloodMoonTimer > 0 ? 'rgba(224, 40, 64, 0.22)' : 'rgba(124, 232, 218, 0.08)';
    ctx.fillRect(rx + qo.x * sx, ry + qo.y * sy, ARENA_W * sx, ARENA_H * sy);

    // Biome divider lines with archway gaps
    ctx.strokeStyle = '#3b445e';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(rx + rw / 2, ry);
    ctx.lineTo(rx + rw / 2, ry + rh);
    ctx.moveTo(rx, ry + rh / 2);
    ctx.lineTo(rx + rw, ry + rh / 2);
    ctx.stroke();

    ctx.strokeStyle = this.bloodMoonTimer > 0 ? '#ff4d6d' : '#4a5575';
    ctx.lineWidth = 2;
    ctx.strokeRect(rx, ry, rw, rh);

    // Subway train danger stripe on radar
    if (this.train.phase !== 'idle') {
      const sub = QUADRANT_ORIGINS.subway;
      const trackTop = sub.y + ARENA_H / 2 - 76;
      const laneY = this.train.lane === 0 ? trackTop + 14 : trackTop + 94;
      ctx.fillStyle =
        this.train.phase === 'warning' ? 'rgba(255, 209, 102, 0.55)' : 'rgba(224, 79, 62, 0.85)';
      ctx.fillRect(rx + sub.x * sx + 1, ry + laneY * sy, ARENA_W * sx - 2, Math.max(2, 44 * sy));
    }

    // Barrels & Supply Drops
    ctx.fillStyle = '#ff8a3d';
    for (const pr of this.props) {
      if (pr.kind !== 'barrel') continue;
      ctx.fillRect(rx + pr.x * sx - 1, ry + pr.y * sy - 1, 2, 2);
    }
    ctx.fillStyle = '#ffd166';
    for (const sd of this.supplyDrops) {
      ctx.fillRect(rx + sd.x * sx - 2, ry + sd.y * sy - 2, 4, 4);
    }
    // Unopened Secret Loot Stashes as bright golden diamond pips
    ctx.fillStyle = '#ffe68a';
    for (const st of this.stashes) {
      if (st.opened) continue;
      const sxp = rx + st.x * sx;
      const syp = ry + st.y * sy;
      ctx.save();
      ctx.translate(sxp, syp);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-2, -2, 4, 4);
      ctx.restore();
    }

    // Zombies across all 4 biomes
    for (const e of this.enemies) {
      const ex = rx + e.x * sx;
      const ey = ry + e.y * sy;
      if (isBossKind(e.kind)) {
        ctx.fillStyle = e.kind === 'boss_amalgam' ? '#ff5d73' : '#ff4d4d';
        ctx.fillRect(ex - 2.5, ey - 2.5, 5, 5);
      } else if (e.enraged) {
        ctx.fillStyle = '#ff4d6d';
        ctx.fillRect(ex - 1.5, ey - 1.5, 3, 3);
      } else if (e.kind === 'screamer' || e.kind === 'boomer' || e.kind === 'spitter') {
        ctx.fillStyle = '#ffd166';
        ctx.fillRect(ex - 1.2, ey - 1.2, 2.4, 2.4);
      } else {
        ctx.fillStyle = '#c45b4f';
        ctx.fillRect(ex - 1, ey - 1, 2, 2);
      }
    }

    // Player dot & aim tick
    const ppx = rx + this.player.x * sx;
    const ppy = ry + this.player.y * sy;
    ctx.strokeStyle = 'rgba(124, 232, 218, 0.85)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(ppx, ppy);
    ctx.lineTo(ppx + Math.cos(this.player.angle) * 7, ppy + Math.sin(this.player.angle) * 7);
    ctx.stroke();
    ctx.fillStyle = '#7ce8da';
    ctx.fillRect(ppx - 1.5, ppy - 1.5, 3, 3);

    ctx.restore();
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
      reloading: slot.reloadTimer > 0,
      empowered: slot.empowered,
      evolved: slot.evolved,
    };
  }

  private emitHud(force: boolean): void {
    const boss = this.enemies.find((e) => isBossKind(e.kind)) ?? null;
    gameAudio.setBossTension(boss !== null && this.state === 'PLAYING');
    const slot = this.getActiveSlot();
    const maxAmmo = this.getMaxAmmoForSlot(slot);
    const dashCdTotal = this.getDashCooldownDuration();
    const dashRatio = this.player.dashCooldown <= 0 ? 1 : 1 - this.player.dashCooldown / dashCdTotal;
    const reloadProgress = slot.reloadTimer > 0 ? 1 - slot.reloadTimer / slot.reloadTotal : 1;

    const snap: HudSnapshot = {
      state: this.state,
      mapId: this.mapId,
      hp: Math.ceil(this.player.hp),
      maxHp: this.player.maxHp,
      ammo: slot.ammo,
      maxAmmo,
      reloading: slot.reloadTimer > 0,
      reloadProgress,
      activeReloadWindow: slot.reloadTimer > 0 ? [slot.windowStart, slot.windowEnd] : null,
      activeReloadFailed: slot.activeReloadFailed,
      empoweredMag: slot.empowered,
      dashReady: this.player.dashCooldown <= 0,
      dashCooldownRatio: Math.max(0, Math.min(1, dashRatio)),
      weaponId: slot.id,
      weaponName: this.toSlotHud(slot).name,
      weaponTier: slot.tier,
      slots: [this.toSlotHud(this.player.slots[0]), this.player.slots[1] ? this.toSlotHud(this.player.slots[1]) : null],
      activeSlot: this.player.activeSlot,
      molotovs: this.player.molotovs,
      maxMolotovs: this.player.maxMolotovs,
      molotovCooldownRatio: Math.max(0, Math.min(1, 1 - this.player.molotovCooldown / 0.65)),
      score: this.score,
      bestScore: this.bestScore,
      wave: this.wave,
      enemiesRemaining: this.waveQueue.length + this.enemies.length,
      kills: this.kills,
      combo: this.combo,
      comboTimerRatio: Math.max(0, Math.min(1, this.comboTimer / 3.2)),
      bestCombo: this.bestCombo,
      overdriveTime: this.player.overdriveTimer,
      bossHpRatio: boss ? Math.max(0, boss.hp / boss.maxHp) : null,
      bossName: boss
        ? boss.kind === 'boss_amalgam' && boss.mergeCount > 0
          ? `${getBossLabel(boss.kind)} · MERGED ×${boss.mergeCount}`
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
      bloodMoonTimeLeft: Math.ceil(this.bloodMoonTimer),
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
      ultCharge: this.ultCharge,
      ultReady: this.ultCharge >= 1,
      stashesFound: this.stashes.filter((s) => s.opened).length,
      totalStashes: this.stashes.length || 4,
      killCamText: this.killCamText,
    };

    const key = JSON.stringify({
      s: snap.state,
      mp: snap.mapId,
      h: snap.hp,
      mh: snap.maxHp,
      a: snap.ammo,
      as: snap.activeSlot,
      s2: snap.slots[1]?.name ?? '',
      r: snap.reloading,
      rp: Math.round(snap.reloadProgress * 20),
      em: snap.empoweredMag,
      d: Math.round(snap.dashCooldownRatio * 20),
      m: snap.molotovs,
      w: snap.weaponName,
      sc: snap.score,
      rs: snap.runShards,
      b: snap.bestScore,
      wv: snap.wave,
      er: snap.enemiesRemaining,
      c: snap.combo,
      ct: Math.round(snap.comboTimerRatio * 20),
      bh: snap.bossHpRatio !== null ? Math.round(snap.bossHpRatio * 50) : -1,
      mu: snap.muted,
      tid: snap.toast?.id ?? 0,
      ev: snap.mapEventLabel ?? '',
      bm: snap.bloodMoonTimeLeft,
      cs: snap.cutscene?.title ?? '',
      ult: Math.round(snap.ultCharge * 20),
      st: snap.stashesFound,
      kc: snap.killCamText ?? '',
    });

    if (force || key !== this.lastHudKey) {
      this.lastHudKey = key;
      this.onHudUpdate(snap);
    }
  }
}
