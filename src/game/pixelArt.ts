import type {
  EnemyKind,
  LampNode,
  MeleeWeaponId,
  MetaUpgradeId,
  PerkId,
  PickupKind,
  RectObstacle,
  RelicId,
  SurvivorClassId,
  WeaponId,
} from './types';

// Expanded town square tailored for the closer player-centered camera
export const ARENA_W = 1248;
export const ARENA_H = 800;
export const WALL_T = 40;

export const ARENA_OBSTACLES: RectObstacle[] = [
  // Central cracked stone fountain
  { id: 'fountain', kind: 'fountain', x: ARENA_W / 2 - 52, y: ARENA_H / 2 - 52, w: 104, h: 104, blocksBullets: true },
  // Four quadrant overgrown brick planters
  { id: 'planter-nw', kind: 'planter', x: 196, y: 156, w: 84, h: 52, blocksBullets: true },
  { id: 'planter-ne', kind: 'planter', x: ARENA_W - 280, y: 156, w: 84, h: 52, blocksBullets: true },
  { id: 'planter-sw', kind: 'planter', x: 196, y: ARENA_H - 208, w: 84, h: 52, blocksBullets: true },
  { id: 'planter-se', kind: 'planter', x: ARENA_W - 280, y: ARENA_H - 208, w: 84, h: 52, blocksBullets: true },
  // Flanking stone bollards along central avenue
  { id: 'bollard-nw', kind: 'bollard', x: ARENA_W / 2 - 148, y: ARENA_H / 2 - 148, w: 24, h: 24, blocksBullets: true },
  { id: 'bollard-ne', kind: 'bollard', x: ARENA_W / 2 + 124, y: ARENA_H / 2 - 148, w: 24, h: 24, blocksBullets: true },
  { id: 'bollard-sw', kind: 'bollard', x: ARENA_W / 2 - 148, y: ARENA_H / 2 + 124, w: 24, h: 24, blocksBullets: true },
  { id: 'bollard-se', kind: 'bollard', x: ARENA_W / 2 + 124, y: ARENA_H / 2 + 124, w: 24, h: 24, blocksBullets: true },
];

export const PROP_SPAWN_SPOTS: Array<{ x: number; y: number }> = [
  { x: 356, y: 248 },
  { x: ARENA_W - 356, y: 248 },
  { x: 356, y: ARENA_H - 248 },
  { x: ARENA_W - 356, y: ARENA_H - 248 },
  { x: ARENA_W / 2, y: 186 },
  { x: ARENA_W / 2, y: ARENA_H - 186 },
  { x: 240, y: ARENA_H / 2 },
  { x: ARENA_W - 240, y: ARENA_H / 2 },
  { x: 468, y: 140 },
  { x: ARENA_W - 468, y: ARENA_H - 140 },
  { x: 146, y: 280 },
  { x: ARENA_W - 146, y: ARENA_H - 280 },
];

export const ARENA_LAMPS: LampNode[] = [
  { x: 170, y: 138, radius: 150, phase: 0.4 },
  { x: ARENA_W - 170, y: 138, radius: 150, phase: 1.9 },
  { x: 170, y: ARENA_H - 138, radius: 150, phase: 3.1 },
  { x: ARENA_W - 170, y: ARENA_H - 138, radius: 150, phase: 4.7 },
  { x: ARENA_W / 2 - 118, y: ARENA_H / 2 - 102, radius: 135, phase: 2.3 },
  { x: ARENA_W / 2 + 118, y: ARENA_H / 2 + 102, radius: 135, phase: 5.2 },
  // Alleyway gate lanterns
  { x: ARENA_W / 2 - 64, y: WALL_T + 14, radius: 105, phase: 0.8 },
  { x: ARENA_W / 2 + 64, y: ARENA_H - WALL_T - 14, radius: 105, phase: 3.9 },
  { x: WALL_T + 14, y: ARENA_H / 2 - 64, radius: 105, phase: 2.7 },
  { x: ARENA_W - WALL_T - 14, y: ARENA_H / 2 + 64, radius: 105, phase: 1.2 },
];

export const SPAWN_GATES: Array<{ x: number; y: number; dx: number; dy: number }> = [
  { x: ARENA_W / 2, y: 14, dx: 0, dy: 1 },
  { x: ARENA_W / 2, y: ARENA_H - 14, dx: 0, dy: -1 },
  { x: 14, y: ARENA_H / 2, dx: 1, dy: 0 },
  { x: ARENA_W - 14, y: ARENA_H / 2, dx: -1, dy: 0 },
];

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

function bakeMatrix(rows: string[], palette: Record<string, string>, flash = false): HTMLCanvasElement {
  const h = rows.length;
  const w = Math.max(...rows.map((r) => r.length));
  const [c, ctx] = createCanvas(w, h);
  for (let y = 0; y < h; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') continue;
      const color = palette[ch];
      if (!color) continue;
      ctx.fillStyle = flash ? '#fff9eb' : color;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  return c;
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export type ZombieOutfit =
  | 'civilian'
  | 'worker'
  | 'businessman'
  | 'police'
  | 'medic'
  | 'chef'
  | 'hazmat'
  | 'punk'
  | 'firefighter'
  | 'hiker';

export const ZOMBIE_OUTFITS: ZombieOutfit[] = [
  'civilian',
  'worker',
  'businessman',
  'police',
  'medic',
  'chef',
  'hazmat',
  'punk',
  'firefighter',
  'hiker',
];

export interface SpritePair {
  frames: HTMLCanvasElement[];
  flashFrames: HTMLCanvasElement[];
}

// Tall Detailed Survivor (20x28, crisp Zombie Pack proportions with expressive face, scarf, belt, boots!)
const SURVIVOR_PALETTE: Record<string, string> = {
  o: '#11141a',
  h: '#593c2c',
  H: '#7a543c',
  s: '#f0c8a4',
  S: '#d4a37b',
  e: '#1a1f28',
  w: '#ffffff',
  t: '#45c4b0',
  T: '#2a8c80',
  c: '#465873',
  C: '#2d3a4f',
  p: '#323c4e',
  P: '#212836',
  b: '#2e241e',
  B: '#4a3a30',
  g: '#e0b25c',
  m: '#6e7682',
};

const CLASS_SURVIVOR_PALETTES: Record<SurvivorClassId, Record<string, string>> = {
  vanguard: SURVIVOR_PALETTE,
  recon: {
    ...SURVIVOR_PALETTE,
    t: '#f5b841',
    T: '#b87a1a',
    c: '#556648',
    C: '#37422f',
    p: '#383d46',
    P: '#242830',
    g: '#7ce8da',
    h: '#3e322b',
    H: '#5c493e',
  },
  pyro: {
    ...SURVIVOR_PALETTE,
    t: '#e85d4a',
    T: '#a32f22',
    c: '#6e342f',
    C: '#47201d',
    p: '#332b34',
    P: '#201a21',
    g: '#ffd166',
    h: '#2c2726',
    H: '#4a413e',
  },
};

function bakeTallSurvivorFrame(
  classId: SurvivorClassId,
  pal: Record<string, string>,
  frameIdx: 0 | 1 | 2 | 3,
  flash: boolean
): HTMLCanvasElement {
  const [c, ctx] = createCanvas(20, 28);
  const px = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = flash ? '#fff9eb' : color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };
  const o = pal.o;
  const bobY = frameIdx === 1 || frameIdx === 3 ? -1 : 0;
  const legSwing = frameIdx === 0 ? -2 : frameIdx === 2 ? 2 : 0;

  // Back tactical backpack
  px(2, 11 + bobY, 4, 8, o);
  px(3, 12 + bobY, 2, 6, classId === 'pyro' ? '#a83c2c' : '#5e4c3a');
  px(3, 13 + bobY, 2, 1, pal.g);

  // Legs (animated tall stride with heavy boots)
  const lx = 6 + Math.max(-1, Math.min(1, legSwing));
  const rx = 11 - Math.max(-1, Math.min(1, legSwing));
  const ly = 20 + (frameIdx === 0 ? -1 : frameIdx === 2 ? 1 : 0);
  const ry = 20 + (frameIdx === 2 ? -1 : frameIdx === 0 ? 1 : 0);

  px(lx - 1, ly - 1, 5, 7, o);
  px(lx, ly, 3, 4, pal.p);
  px(lx, ly, 1, 4, pal.P);
  px(lx, ly + 4, 4, 2, pal.b);
  px(lx + 1, ly + 4, 2, 1, pal.B);

  px(rx - 1, ry - 1, 5, 7, o);
  px(rx, ry, 3, 4, pal.p);
  px(rx + 2, ry, 1, 4, pal.P);
  px(rx, ry + 4, 4, 2, pal.b);
  px(rx + 1, ry + 4, 2, 1, pal.B);

  // Torso jacket + shaded belt + tactical harness
  px(4, 11 + bobY, 12, 10, o);
  px(5, 12 + bobY, 10, 8, pal.c);
  px(5, 12 + bobY, 2, 8, pal.C);
  px(13, 12 + bobY, 2, 8, pal.C);
  // Inner shirt / zipper / chest straps
  px(9, 12 + bobY, 2, 6, pal.m);
  px(7, 13 + bobY, 1, 5, '#1d222b');
  px(12, 13 + bobY, 1, 5, '#1d222b');
  // Utility belt + brass buckle
  px(5, 18 + bobY, 10, 2, pal.b);
  px(9, 18 + bobY, 2, 2, pal.g);

  // Scarf wrap around neck
  px(4, 10 + bobY, 12, 3, o);
  px(5, 11 + bobY, 10, 2, pal.t);
  px(5, 12 + bobY, 10, 1, pal.T);

  // Arms swinging gently with walk cycle
  const backArmY = 13 + bobY + (frameIdx === 0 ? 1 : frameIdx === 2 ? -1 : 0);
  px(2, backArmY, 3, 6, o);
  px(3, backArmY + 1, 2, 3, pal.C);
  px(3, backArmY + 4, 2, 1, pal.s);

  const frontArmY = 13 + bobY + (frameIdx === 0 ? -1 : frameIdx === 2 ? 1 : 0);
  px(14, frontArmY, 4, 6, o);
  px(15, frontArmY + 1, 2, 3, pal.c);
  px(15, frontArmY + 4, 2, 1, pal.s);

  // Tall expressive Head with clear face, eyebrows, eyes, nose, jawline
  const hx = 5;
  const hy = 2 + bobY;
  px(hx - 1, hy - 1, 12, 10, o);
  px(hx, hy, 10, 8, pal.s);
  px(hx, hy + 6, 10, 2, pal.S); // chin shading

  if (classId === 'pyro') {
    // Gas mask respirator + amber glowing goggles
    px(hx + 1, hy + 3, 9, 4, '#24292e');
    px(hx + 2, hy + 4, 3, 2, '#ffbe4d');
    px(hx + 6, hy + 4, 3, 2, '#ffbe4d');
    px(hx + 3, hy + 4, 1, 1, '#ffffff');
    px(hx + 7, hy + 4, 1, 1, '#ffffff');
    px(hx + 4, hy + 6, 3, 2, '#5e646b');
    px(hx + 5, hy + 7, 1, 1, '#1a1c20');
  } else {
    // Expressive eyes, sclera, dark brows, subtle nose & smirk
    px(hx + 2, hy + 3, 2, 1, pal.h); // left brow
    px(hx + 7, hy + 3, 2, 1, pal.h); // right brow
    px(hx + 2, hy + 4, 1, 2, pal.w);
    px(hx + 3, hy + 4, 1, 2, pal.e);
    px(hx + 7, hy + 4, 1, 2, pal.w);
    px(hx + 8, hy + 4, 1, 2, pal.e);
    px(hx + 5, hy + 5, 1, 1, pal.S); // nose
    px(hx + 4, hy + 7, 3, 1, '#7a483a'); // determined mouth
  }

  // Distinctive class headwear
  if (classId === 'vanguard') {
    // Tactical peaked cap with brass emblem
    px(hx - 1, hy - 2, 12, 4, o);
    px(hx, hy - 1, 10, 3, '#334257');
    px(hx, hy - 1, 10, 1, '#4c617d');
    px(hx + 4, hy, 2, 1, pal.g);
    px(hx + 1, hy + 2, 10, 1, '#1e2736'); // visor bill
  } else if (classId === 'recon') {
    // Scout hood + forehead teal goggles
    px(hx - 1, hy - 2, 12, 4, o);
    px(hx, hy - 1, 10, 3, '#4c5942');
    px(hx + 1, hy + 1, 4, 2, '#1a2426');
    px(hx + 6, hy + 1, 4, 2, '#1a2426');
    px(hx + 2, hy + 1, 2, 1, '#7ce8da');
    px(hx + 7, hy + 1, 2, 1, '#7ce8da');
  } else {
    // Heavy fire-resistant helmet + yellow stripe
    px(hx - 2, hy - 2, 14, 5, o);
    px(hx - 1, hy - 1, 12, 3, '#9c3228');
    px(hx, hy - 1, 10, 1, '#c94a3c');
    px(hx - 1, hy + 1, 12, 1, '#e8c448');
  }

  return c;
}

// Shambler
const SHAMBLER_PAL: Record<string, string> = {
  o: '#12151d',
  g: '#769a68',
  G: '#53734a',
  e: '#e5f299',
  c: '#594b45',
  C: '#3c322e',
  m: '#3f5f47',
};
const SHAMBLER_F1 = [
  '....oooooo......',
  '...ogGggGgo.....',
  '..ogggggeggo.oo.',
  '..ogGgggeGgoogg.',
  '..ooGGggGGooGGo.',
  '..oCcmmccCCoo...',
  '..oCccCccCCggo..',
  '.oCccCCCCccGgo..',
  '..oCCmmmmCCoo...',
  '..ooCCooCCo.....',
  '...oo..ooo......',
];
const SHAMBLER_F2 = [
  '....oooooo......',
  '...ogGggGgo.....',
  '..ogggggeggo....',
  '..ogGgggeGgoooo.',
  '..ooGGggGGogggo.',
  '..oCcmmccCCGGoo.',
  '..oCccCccCCoo...',
  '.oCccCCCCccGgo..',
  '..oCCmmmmCCoo...',
  '...ooCo.oCCo....',
  '....oo...oo.....',
];

// Runner
const RUNNER_PAL: Record<string, string> = {
  o: '#141118',
  g: '#9aa88a',
  G: '#6f7c61',
  e: '#ffb444',
  r: '#9e3e3b',
  R: '#6e2827',
};
const RUNNER_F1 = [
  '.....ooooo......',
  '....ogGgGgo.oo..',
  '...oggggeggogo..',
  '...ogGggeGgooo..',
  '..oorrRrrrro....',
  '.oRRrRRRRrrggo..',
  '..orrrRRrrroo...',
  '..oRRrrrrRo.....',
  '.oo.oo..oo......',
];
const RUNNER_F2 = [
  '.....ooooo......',
  '....ogGgGgo.....',
  '...oggggeggooo..',
  '...ogGggeGgogo..',
  '..oorrRrrrrooo..',
  '.oRRrRRRRrrGo...',
  '..orrrRRrrroo...',
  '...oRrrrrRRo....',
  '....oo...ooo....',
];

// Brute
const BRUTE_PAL: Record<string, string> = {
  o: '#101219',
  g: '#6d8267',
  G: '#4b5b47',
  e: '#ff6954',
  y: '#c79a38',
  v: '#50566b',
  V: '#33384a',
  b: '#2c2523',
};
const BRUTE_F1 = [
  '......oooooooooo......',
  '....oovvvVVvvvVvoo....',
  '...ovVVvyyVVyyVvVvo...',
  '..ovVvvvVVvvVVvvvVvo..',
  '..ovVvvggggggvvvVVvo..',
  '.obvVVggGgggGggVVvboo.',
  '.obvVyggGgggeggVyvboo.',
  '.oVVVygGGgggeggVyVVVo.',
  '.oVVvygGGGGggGgVyvVVo.',
  '.oVVvvvVVyyyyVVvvvVVo.',
  '..oVVvvVVvvvvVVvvVVo..',
  '..ovVvvvVVVVVVvvvVvo..',
  '..obvVvvVVvvVVvvvboo..',
  '...obooVVVooVVVoobo...',
  '...ooo.ooo..ooo.ooo...',
];
const BRUTE_F2 = [
  '......oooooooooo......',
  '....oovvvVVvvvVvoo....',
  '...ovVVvyyVVyyVvVvo...',
  '..ovVvvvVVvvVVvvvVvo..',
  '..ovVvvggggggvvvVVvo..',
  '.oovVVggGgggGggVVvvoo.',
  '.obvVyggGgggeggVyvboo.',
  '.obVVygGGgggeggVyVVbo.',
  '.oVVvygGGGGggGgVyvVVo.',
  '.oVVvvvVVyyyyVVvvvVVo.',
  '..oVVvvVVvvvvVVvvVVo..',
  '..obVvvvVVVVVVvvvVbo..',
  '...ovVvvVVvvVVvvVvo...',
  '....oooVVooooVVooo....',
  '......ooo....ooo......',
];

// Spitter
const SPITTER_PAL: Record<string, string> = {
  o: '#111613',
  g: '#8ce04f',
  G: '#589c32',
  d: '#3e5445',
  D: '#27362c',
  e: '#eaff99',
  h: '#6c8772',
};
const SPITTER_F1 = [
  '....oooooo......',
  '...odgGggdo.....',
  '..odggggegdo....',
  '..odGgggegdo....',
  '..ooddDDddoo....',
  '.oDDdggggdDho...',
  '.oDdgGggGgDho...',
  '.oDddGGGGddoo...',
  '..oDDDddDDDo....',
  '...ooDD.DDo.....',
  '....oo...oo.....',
];
const SPITTER_F2 = [
  '....oooooo......',
  '...odGgggdo.....',
  '..odggggegdo....',
  '..odGgggegdo....',
  '..ooddDDddoo....',
  '.oDDdgGGgdDho...',
  '.oDdggGGggDho...',
  '.oDddGGGGddoo...',
  '..oDDDddDDDo....',
  '..ooDD..DDoo....',
  '...oo....oo.....',
];

// NEW Special: Screamer (pale lavender lantern-caller that rallies nearby undead)
const SCREAMER_PAL: Record<string, string> = {
  o: '#14111c',
  p: '#d2b8f5', // pale bone-lavender
  P: '#9a78cc',
  c: '#403457', // dark shawl
  C: '#271e38',
  e: '#ffffff',
  m: '#ff70c8', // shrieking jaw glow
};
const SCREAMER_F1 = [
  '....oooooo......',
  '...oPPppPPo.....',
  '..oPpepppepo....',
  '..oPppmmmppo....',
  '..oPPpmmmPPo....',
  '..occCCCCCCo....',
  '.oCCccppccCCo...',
  '.oCCcPPPPcCCo...',
  '..oCCCccCCCo....',
  '..ooCC..CCo.....',
  '...oo...oo......',
];
const SCREAMER_F2 = [
  '....oooooo......',
  '...oPpPPppoo....',
  '..oPpepppepo....',
  '..oPpmmmmmpo....',
  '..oPPpmmmPPo....',
  '..occCCCCCCo....',
  '.oCCCcppcCCCo...',
  '.oCCcPPPPcCCo...',
  '..oCCCccCCCo....',
  '...oCC..CCoo....',
  '...oo....oo.....',
];

// NEW Special: Boomer (bloated orange-amber volatile zombie that detonates on death/proximity)
const BOOMER_PAL: Record<string, string> = {
  o: '#171110',
  b: '#ff8a3d', // glowing volatile sac
  B: '#cc5221',
  y: '#ffe078', // molten highlight
  s: '#7d8a6f', // pale skin
  c: '#3d3030',
};
const BOOMER_F1 = [
  '.....oooooo.......',
  '...ooBBBBBBoo.....',
  '..oBBbbyybbBBo....',
  '.oBBbbyyyybbBBo...',
  '.oBbyysssyybbBo...',
  '.oBbsesbsesbbBo...',
  '.oBBbbyyyybbBBo...',
  '.oBBbbybbbBbbBo...',
  '..oBBBBBBBBBBoo...',
  '..ooBccBBccBBo....',
  '...ooo....ooo.....',
];
const BOOMER_F2 = [
  '.....oooooo.......',
  '...ooBBBBBBoo.....',
  '..oBBbbyybbBBo....',
  '.oBBbbyyybbbBBo...',
  '.oBbyysssyybbBo...',
  '.oBbsesbsesbbBo...',
  '.oBBbbyyyybbBBo...',
  '.oBBBBbyyybBBBo...',
  '..oBBBBBBBBBBoo...',
  '...ooBccBBccBo....',
  '....ooo...ooo.....',
];

// BOSS 1: Dusk Alpha (burgundy moss colossus)
const BOSS_ALPHA_PAL: Record<string, string> = {
  o: '#0e0f17',
  c: '#4e2d39',
  C: '#2e1922',
  g: '#6d8d64',
  G: '#475e41',
  e: '#ffd166',
  a: '#e04f3e',
  m: '#395543',
  b: '#292226',
};
const BOSS_ALPHA_F1 = [
  '........oooooooooooo........',
  '......oocCCmmmmmmCCcoo......',
  '....oocCCCccCcCcccCCCcoo....',
  '...oCCccccCCccCCccccCCCo....',
  '..oCCccmcggGggggGgcmmCCCo...',
  '..oCCcmmgGGggggGGgmmmCCCo...',
  '.obCCcmggGgggeegggGmCCCboo..',
  '.obCCcagGggggaaaggGaCCCboo..',
  '.obCCaagGGGGgaagGGGaACCboo..',
  '.oCCCaaacccGGGGcccacCCCCoo..',
  '.oCCccaaacCCaaCCcaaaccCCoo..',
  '..oCCCccCCccaaCCccCCccCCo...',
  '..obCCCmCCCCccCCCCmCCCbo....',
  '...obCCCccccCCccccCCCbo.....',
  '....ooboCCCooooCCCoboo......',
  '.....ooo.ooo..ooo.ooo.......',
];
const BOSS_ALPHA_F2 = [
  '........oooooooooooo........',
  '......oocCCmmmmmmCCcoo......',
  '....oocCCCccCcCcccCCCcoo....',
  '...oCCccccCCccCCccccCCCo....',
  '..oCCccmcggGggggGgcmmCCCo...',
  '..oCCcmmgGGggggGGgmmmCCCo...',
  '.oCCCcmggGgggeegggGmCCCoo...',
  '.obCCcagGggggaaaggGaCCCboo..',
  '.obCCaagGGGGgaagGGGaACCboo..',
  '.obCCaaacccGGGGcccacCCCboo..',
  '.oCCCcaaacCCaaCCcaaaccCCoo..',
  '..oCCCccCCccaaCCccCCccCCo...',
  '..obCCCmCCCCccCCCCmCCCbo....',
  '...ooCCCccccCCccccCCCoo.....',
  '.....oooCCCooooCCCooo.......',
  '.......ooo......ooo.........',
];

// BOSS 2: Plague Juggernaut (toxic acid-armored titan)
const BOSS_JUGG_PAL: Record<string, string> = {
  o: '#0c120e',
  a: '#37473f', // heavy steel plate
  A: '#222d27',
  g: '#8ce04f', // glowing acid core/tubes
  G: '#4ea331',
  e: '#eaff99',
  d: '#4d6150',
  y: '#c7aa38',
};
const BOSS_JUGG_F1 = [
  '.......oooooooooooooo.......',
  '.....ooaaaAAggggAAaaaoo.....',
  '...ooaaAAAaGggggGaAAAaaoo...',
  '..oaaAAaaaddddddddaAAaaaoo..',
  '.oayAAaagGdGGddGGdGgaAAyao..',
  '.oaaAAaagGdeeddeedGgaAAaao..',
  '.oAAAAaaGGddddddddGGaaAAAAo.',
  '.oAAAAggaaGGggggGGaaggAAAAo.',
  '.oaaAAggaaAAggggAAaaggAAaao.',
  '..oAAAaaAAAAggggAAAAaaAAAo..',
  '..oaaAAAaaAAyyyyAAaaAAAaao..',
  '...oaAAAaaAAAAAAAAaaAAAao...',
  '...ooaaAAoooAAAAoooAAaaoo...',
  '....oooo....oooo....oooo....',
];
const BOSS_JUGG_F2 = [
  '.......oooooooooooooo.......',
  '.....ooaaaAAggggAAaaaoo.....',
  '...ooaaAAAaGggggGaAAAaaoo...',
  '..oaaAAaaaddddddddaAAaaaoo..',
  '.oayAAaagGdGGddGGdGgaAAyao..',
  '.oaaAAaagGdeeddeedGgaAAaao..',
  '.oAAAAaaGGddddddddGGaaAAAAo.',
  '.oAAAAggaaGGggggGGaaggAAAAo.',
  '.oaaAAggaaAAggggAAaaggAAaao.',
  '..oAAAaaAAAAggggAAAAaaAAAo..',
  '...oAAaaAAAAyyyyAAAAaaAAo...',
  '...oaaAAaaAAAAAAAAaaAAaao...',
  '....ooAAAoooAAAAoooAAAoo....',
  '......ooo...oooo...ooo......',
];

// BOSS 4: The Amalgam (hulking flesh-merged abomination with grasping extra arms & glowing eyes)
const BOSS_AMALGAM_PAL: Record<string, string> = {
  o: '#12080e',
  f: '#78283c', // raw crimson flesh
  F: '#4d192a', // deep coagulated muscle
  m: '#9e3e52', // torn sinew highlight
  g: '#ff6f61', // glowing absorbed cores/eyes
  e: '#ffe6a3', // bright eye flares
  p: '#6e8c62', // absorbed zombie skin chunks
  b: '#d4c9b8', // protruding bone ribs
};
const BOSS_AMALGAM_F1 = [
  '......oooo....oooooo..oooo..',
  '....oofffFooooFFFFFFooFffoo.',
  '..ooffmmFFFggFFmmmmFFggFffo.',
  '.ooffmFFppFFgFeemmFFeFgFFmo.',
  'ooffFFFFppFFbbmmFFFFbbmFFFfo',
  'offFFFFFmmFFbbFFggFFbbFFFFfo',
  'ofmmFFFFmmFFmmFFggFFmmFFmFfo',
  'ooFFFFppFFmmFFFFggFFFFmmFFoo',
  '.offFppFFbbFFmmFFFFmmFFbFFo.',
  '..oFFmmFFbbFFmmFFFFmmFFFoo..',
  '..ooFFFmmFFFFFFggFFFFFooo...',
  '...ooFFFooFFFFmmmmFFFFoo....',
  '...ooFFooo..ooFFFFooFFoo....',
  '....ooo......ooooo..ooo.....',
];
const BOSS_AMALGAM_F2 = [
  '.....oooo..oooooo....oooo...',
  '...oofffFooFFFFFFooooFffoo..',
  '..ooffmmFFggFmmmmFFggFFffoo.',
  '.ooffmFFppFgFeemmFFeFgFFmfo.',
  'offFFFFFppFFbbmmFFFFbbmFFfmo',
  'ofmmFFFFmmFFbbFFggFFbbFFFFfo',
  'offFFFFFmmFFmmFFggFFmmFFmmfo',
  'ooFFFFppFFmmFFFFggFFFFmmFFoo',
  '.ooFFppFFbbFFmmFFFFmmFFbFFo.',
  '..oFFFmmFbbFFmmFFFFmmFFFoo..',
  '...ooFFmmFFFFFFggFFFFFooo...',
  '....oFFFooFFFFmmmmFFFFoo....',
  '...ooFFoo...ooFFFFoo.oFFo...',
  '....ooo......ooooo....oo....',
];

// BOSS 3: Reaper Stalker (hooded phantom scythe horror)
const BOSS_REAPER_PAL: Record<string, string> = {
  o: '#0c0b12',
  r: '#2c223b', // dark tattered shroud
  R: '#1a1326',
  p: '#a366ff', // spectral violet glow
  e: '#f0b8ff',
  s: '#9aa4b8', // scythe steel
  S: '#616a7d',
};
const BOSS_REAPER_F1 = [
  '..ooo...oooooooooooo...ooo..',
  '.osSSo.orRRRRppRRRRro.oSSso.',
  '.osSo..orRRrrpprrRRro..oSso.',
  '..oSo.orRrrrpffprrrRro.oSo..'.replace('f', 'e').replace('f', 'e'),
  '..ooo.orRrrpeeeprrrRro.ooo..',
  '...ooorRRrRRpppRRrRRrooo....',
  '..oRRRRrrrRRpppRRrrrRRRRo...',
  '..oRRrRrrrRRRRRRRrrrRrRRo...',
  '...oRRRRrrRRpppRRrrRRRRo....',
  '....oRRRRrRRpppRRrRRRRo.....',
  '.....oRrrRRrRRRrrRRrrRo.....',
  '......oRo..oRRRRo..oRo......',
  '.......o....oooo....o.......',
];
const BOSS_REAPER_F2 = [
  '...ooo..oooooooooooo..ooo...',
  '..osSSoorRRRRppRRRRroosSSo..',
  '..osSo.orRRrrpprrRRro.oSso..',
  '...oSo.orRrrpeepprrRro.oSo..',
  '...ooo.orRrrpeeeprrrRroooo..',
  '...ooorRRrRRpppRRrRRrooo....',
  '..oRRRRrrrRRpppRRrrrRRRRo...',
  '...oRRrRrrRRRRRRRrrRrRRo....',
  '...oRRRRrrRRpppRRrrRRRRo....',
  '....oRRRRrRRpppRRrRRRRo.....',
  '.....oRrrRRrRRRrrRRrrRo.....',
  '.....oRRo...oRRo...oRRo.....',
  '......oo.....oo.....oo......',
];

const RIOT_PAL: Record<string, string> = {
  o: '#0f1216',
  H: '#3a4a59',
  h: '#647d94',
  v: '#7ebad9',
  G: '#6e8c74',
  g: '#9cb89f',
  S: '#4e5d6b',
  s: '#9cb0c2',
  B: '#283038',
};
const RIOT_F1 = [
  '.....ooooo......',
  '....oHHhhHo.....',
  '...oHvvvvvHo....',
  '...oHGGggGHo.oo.',
  '..oBSHHBBHSsoSSo',
  '..oBSHHHBHSsoSSo',
  '..oBBBBBBBSsoSSo',
  '..oBSHHBBBSsoSSo',
  '...oBBBBBBooSSo.',
  '...oBBooBB..oo..',
  '...oBB..oB......',
  '...oo...oo......',
];
const RIOT_F2 = [
  '.....ooooo......',
  '....oHHhhHo.....',
  '...oHvvvvvHo....',
  '...oHGGggGHo.oo.',
  '..oBSHHBBHSsoSSo',
  '..oBSHHHBHSsoSSo',
  '..oBBBBBBBSsoSSo',
  '..oBSHHBBBSsoSSo',
  '...oBBBBBBooSSo.',
  '....oB..oBB.oo..',
  '...oB...oBB.....',
  '...oo....oo.....',
];

const STALKER_PAL: Record<string, string> = {
  o: '#0b0a12',
  D: '#221c33',
  d: '#3e335c',
  P: '#785ca3',
  e: '#e85d75',
  C: '#5d4a7d',
};
const STALKER_F1 = [
  '....ooooo.....',
  '...oDdddDo....',
  '..oDdeDedDo...',
  '..oDDddddDo...',
  '.oDPPPdPPPDoo.',
  'oCCoDDDDDoCCCo',
  '.o..oDDDDo..o.',
  '....oD..oD....',
  '...oD...oD....',
  '...oo....oo...',
];
const STALKER_F2 = [
  '....ooooo.....',
  '...oDdddDo....',
  '..oDdeDedDo...',
  '..oDDddddDo...',
  '.oDPPPdPPPDoo.',
  'oCo.oDDDDo.oCo',
  '....oDDDDo....',
  '...oD...oD....',
  '..oD.....oD...',
  '..oo.....oo...',
];

const BOSS_WARDEN_PAL: Record<string, string> = {
  o: '#100d0b',
  A: '#3d3933',
  a: '#635d52',
  Y: '#c89643',
  y: '#f2ca79',
  S: '#7f898f',
  R: '#a84239',
  e: '#ffd166',
};
const BOSS_WARDEN_F1 = [
  '.......oooooooooooo.......',
  '.....ooAAAaaaYYYAAaoo.....',
  '....oAAAaYYYYyyYYYYAao....',
  '...oAAaaAoeeyyyeeoAAaao...',
  '..oAAAaaAAAAaaAAAAaaAAAo..',
  '.oYYYYAAAARRYYYRRAAAYYYYo.',
  'oSYYYYAAaAAYYYYYAAaAAYYYSo',
  'oSSooAAaaAAAAAAAAAaaAAooSo',
  'oSS..oAAAaaAAAAaaAAAAo..So',
  '.oo..oAAAYYYYYYYYAAao...oo',
  '.....oAAAaaAAAAaaAAAo.....',
  '.....oAAAo..oo..oAAAo.....',
  '....oAAAo........oAAAo....',
  '....oooo..........oooo....',
];
const BOSS_WARDEN_F2 = [
  '.......oooooooooooo.......',
  '.....ooAAAaaaYYYAAaoo.....',
  '....oAAAaYYYYyyYYYYAao....',
  '...oAAaaAoeeyyyeeoAAaao...',
  '..oAAAaaAAAAaaAAAAaaAAAo..',
  '.oYYYYAAAARRYYYRRAAAYYYYo.',
  'oSYYYYAAaAAYYYYYAAaAAYYYSo',
  'oSSooAAaaAAAAAAAAAaaAAooSo',
  'oSS..oAAAaaAAAAaaAAAAo..So',
  '.oo..oAAAYYYYYYYYAAao...oo',
  '......oAAAaaAAaaAAAo......',
  '....oAAAo..oooo..oAAAo....',
  '...oAAAo..........oAAAo...',
  '...oooo............oooo...',
];

// Chunky Black-Outlined Pixel-Art Weapons (inspired by weapon sheets!)
const WEAPON_MATRICES: Record<WeaponId, { rows: string[]; pal: Record<string, string>; muzzleX: number }> = {
  pistol: {
    rows: [
      '..oooooooooo.',
      '.oSSWSSSSSSSo',
      '.oBBBBBBSSo..',
      '.oBBooBB.....',
      '.oBBo.oo.....',
      '..oo.........',
    ],
    pal: { o: '#101216', S: '#9ea8b8', W: '#d9e2f0', B: '#4a5263' },
    muzzleX: 13,
  },
  shotgun: {
    rows: [
      '....oooooooooooooooooo',
      '..ooWBBBBBBSSSSSSSSWSo',
      'ooWWWBBBBBBBBWWoooSSo.',
      'oWWoo..oWWooo.........',
      '.oo.....oo............',
    ],
    pal: { o: '#101216', W: '#a8643e', B: '#3e4554', S: '#b8c3d4' },
    muzzleX: 22,
  },
  smg: {
    rows: [
      '.....oooooooooooo..',
      '..oooBBBBSSWSSBBoo.',
      'ooBBBBBBSSBBBBSSSo.',
      '.oBBooBBo.oBBo.oo..',
      '..oo..oo..oBBo.....',
      '...........oo......',
    ],
    pal: { o: '#101216', B: '#383f4f', S: '#909bb0', W: '#d5deeb' },
    muzzleX: 18,
  },
  scatter: {
    rows: [
      '..oooooooooooooo..',
      '.oWWBBBBBSSSWWSSo.',
      'oWWWBBBBBSSSSSSSSo',
      'oWWo.oBBBooooooo..',
      '.oo...ooo.........',
    ],
    pal: { o: '#101216', W: '#9c4e32', B: '#3b4252', S: '#cdd6e3' },
    muzzleX: 18,
  },
  rail: {
    rows: [
      '....ooooooooooooooooooo',
      '.oooBBBTTWWSSSSTTTSSWWo',
      'oBBBBBBTTTTTTTTTTTSSoo.',
      '.oo..ooBBo...ooooooo...',
      '.......oo..............',
    ],
    pal: { o: '#0e131a', B: '#2e3a4f', S: '#b2c4db', T: '#45c4b0', W: '#d6fff8' },
    muzzleX: 23,
  },
  flamer: {
    rows: [
      '.....ooooooooooooooo..',
      '..oooAAABBBBBSSSWWSSo.',
      'ooAAAWWWBBBBBSSSoooo..',
      '.oAAABBBoooYYYYo......',
      '..ooo.oo...oooo.......',
    ],
    pal: { o: '#101116', A: '#d45435', W: '#ff995c', B: '#424959', S: '#b8c4d4', Y: '#ffd166' },
    muzzleX: 21,
  },
  crossbow: {
    rows: [
      '..........ooo.......',
      '..ooooGGSSWWWSSoooo.',
      'ooWWBBBBBBGGSSSSWWW.',
      'oWWoooBBGGSSSSoooo..',
      '..........ooo.......',
    ],
    pal: { o: '#12120e', W: '#8f6238', B: '#4a4138', G: '#5c8c4a', S: '#cfd8c5' },
    muzzleX: 20,
  },
  tesla: {
    rows: [
      '....oooooooooooooooo..',
      '.oooBBBCCWWSSCCWWCCSo.',
      'oBBBBBBCCWWSSCCWWCCSo.',
      '.oo..ooBBoo..oo..oo...',
      '.......oo.............',
    ],
    pal: { o: '#0c121a', B: '#313a4f', C: '#45b8f0', W: '#e0f8ff', S: '#a8bdd4' },
    muzzleX: 21,
  },
};

const MELEE_ICON_MATRICES: Record<MeleeWeaponId, { rows: string[]; pal: Record<string, string> }> = {
  knife: {
    rows: [
      '..........ooo.',
      '........ooSSWo',
      '......ooSSWWo.',
      '....ooSSSSoo..',
      '..ooGGooo.....',
      '.oBBGGo.......',
      'oBBoo.........',
      '.oo...........',
    ],
    pal: { o: '#101216', S: '#9ea8b8', W: '#e8eef5', G: '#c89643', B: '#4d3a2e' },
  },
  machete: {
    rows: [
      '..........oooo..',
      '........ooSSSWo.',
      '......ooSSSSWWo.',
      '....ooSSSRRSWo..',
      '..ooSSSSRSooo...',
      '.oBBGGRoo.......',
      'oBBo..o.........',
      '.oo.............',
    ],
    pal: { o: '#101216', S: '#98a3b3', W: '#e6edf7', R: '#a83c36', G: '#c89643', B: '#4a3529' },
  },
  fire_axe: {
    rows: [
      '........ooooo..',
      '......ooRRWSSo.',
      '.....oRRRRWSSo.',
      '....ooRRooWWSo.',
      '...oWWo...ooo..',
      '..oWWo.........',
      '.oRRo..........',
      'oRRo...........',
      '.oo............',
    ],
    pal: { o: '#101216', R: '#c94032', W: '#c48f5a', S: '#d4dde8' },
  },
  chainsaw: {
    rows: [
      '......oooooooooooo..',
      '.oooooRRWWRRSSSSSWo.',
      'oBBBRRWWBBBBWWWWSSWo',
      'oBBBRRBBBBooSSSSSWo.',
      '.oooooooo...oooooo..',
    ],
    pal: { o: '#101216', R: '#d44830', W: '#ffd166', B: '#343a47', S: '#c2cbd9' },
  },
};

const EVOLVED_WEAPON_MATRICES: Record<WeaponId, { rows: string[]; pal: Record<string, string>; muzzleX: number }> = {
  // Golden Lawbringer — ornate gold-plated twin-barrel magnum revolver
  pistol: {
    rows: [
      '..oooooooooo..',
      '.oYYYYWWYYYYo.',
      'oYYYYBBBBSSSYo',
      '.oYYBoYYooBB..',
      '..oo..oo......',
    ],
    pal: { o: '#15100c', Y: '#ffd166', W: '#fff5cc', B: '#8a581c', S: '#e8eef5' },
    muzzleX: 14,
  },
  // Brimstone Coach — scorching dragon-mouth double shotgun
  shotgun: {
    rows: [
      '...ooooooooooooooo..',
      '.ooRRRRRRBBBBYYYYYo.',
      'oRRRWWFFFBBBBFFWWYYo',
      'oRRRBBBBBBBBBBoooo..',
      '..oo...oooo.........',
    ],
    pal: { o: '#160b0a', R: '#b83227', W: '#ff944d', F: '#ffd166', B: '#3b3336', Y: '#fff1b8' },
    muzzleX: 20,
  },
  // Shredder Tempest — electric-violet rotary storm SMG
  smg: {
    rows: [
      '..oooooooooooooo..',
      'ooVVVPPSSCCSSPPVo.',
      'oVVVPPBBCCSSBBBB..',
      'oBBooPPooPPoo.....',
      '.oo..oo..oo.......',
    ],
    pal: { o: '#100c1a', V: '#5b399e', P: '#c084fc', C: '#7ce8da', S: '#dce6f5', B: '#2c2940' },
    muzzleX: 17,
  },
  // Riptide Sawed-Off — hydro-pressurized cyan triple-barrel scattergun
  scatter: {
    rows: [
      '..oooooooooooooo..',
      'ooBBBTTCCSSSWWWCo.',
      'oBBBBTTCCSSSSWWCo.',
      'oBBooTTCCSSoooo...',
      '.oo..oooo.........',
    ],
    pal: { o: '#0c151c', B: '#244a5e', T: '#2a9d8f', C: '#68e8de', S: '#c7dce8', W: '#eafffc' },
    muzzleX: 18,
  },
  // Starlance Cannon — celestial rail-lance with twin glowing prisms
  rail: {
    rows: [
      '...oooooooooooooooooo..',
      '.ooBBSSWWTTTTWWWWTTTTWo',
      'oBBBBTTTTWWWWTTTTWWWWWo',
      '.ooBBBBTTSSoooooooTTT..',
      '...oo...ooo............',
    ],
    pal: { o: '#0a121c', B: '#243554', S: '#b8cde8', T: '#38bdf8', W: '#f0faff' },
    muzzleX: 23,
  },
  // Soulfire Burner — spectral azure-flame incinerator
  flamer: {
    rows: [
      '...oooooooooooooo..',
      '.ooTTCCBBBCCSSCCCo.',
      'oTTWWCCBBBCSSSSWWCo',
      'oTTCCBBBBBBoooCCo..',
      '.oooo..oooo...oo...',
    ],
    pal: { o: '#0b141a', T: '#14b8a6', C: '#67e8f9', W: '#e0ffff', B: '#2e3a4d', S: '#b8d0e0' },
    muzzleX: 19,
  },
  // Phantom Ballista — ethereal jade twin-limb heavy crossbow
  crossbow: {
    rows: [
      '..........ooo......',
      '...oooooGGWWWoooo..',
      '.ooGGGWWBBGGGSSWWo.',
      'oGGGWWBBBBGGSSWWo..',
      '...oo...ooWWWooo...',
      '..........ooo......',
    ],
    pal: { o: '#0d140f', G: '#6ea85e', W: '#d6f5b0', B: '#2f3d32', S: '#b8c9b4' },
    muzzleX: 19,
  },
  // Storm Sovereign — twin-coil lightning arc cannon
  tesla: {
    rows: [
      '...oooooooooooooooo..',
      '.ooBBCCWWCCSSCCWWCCo.',
      'oBBBBCCWWCCSSSSWWCCo.',
      '.ooBBCCWWooooCCoooo..',
      '...oo..oo....oo......',
    ],
    pal: { o: '#09101a', B: '#22334d', C: '#38bdf8', W: '#e6faff', S: '#cbdcf0' },
    muzzleX: 21,
  },
};

const PICKUP_MATRICES: Record<PickupKind, { rows: string[]; pal: Record<string, string> }> = {
  medkit: {
    rows: [
      '..oooooooooo..',
      '.owwwwrrwwwwO.',
      '.owwwwrrwwwwO.',
      '.owwrrrrrrwwO.',
      '.owwrrrrrrwwO.',
      '.owwwwrrwwwwO.',
      '..oooooooooo..',
    ],
    pal: { o: '#12171c', w: '#e8eef5', O: '#b9c6d6', r: '#e04f3e' },
  },
  overdrive: {
    rows: ['....oooooo..', '...oYYYYYo..', '..oYYYYYoo..', '.oYYYYYYYo..', '..oooYYYYo..', '...oYYYYo...', '...oYYYo....', '...oooo.....'],
    pal: { o: '#1a150e', Y: '#ffd166' },
  },
  relic: {
    rows: ['....oooo....', '...oCCCCo...', '..oCCWWCCo..', '.oCCWWWWCCo.', '.oCCWWWWCCo.', '..oCCWWCCo..', '...oCCCCo...', '....oooo....'],
    pal: { o: '#111b1e', C: '#45c4b0', W: '#b8fff3' },
  },
  molotov: {
    rows: ['....oYo...', '...oYoYo..', '....oRo...', '...oGGGo..', '..oGFFGGo.', '..oGFFGGo.', '..oGFFGGo.', '...ooooo..'],
    pal: { o: '#141112', Y: '#ffd166', R: '#ff7043', G: '#6b8f5e', F: '#ff944d' },
  },
  shard: {
    rows: ['...oo...', '..oCCo..', '.oCWWCo.', 'oCWWWWCo', '.oCCWCo.', '..oCCo..', '...oo...'],
    pal: { o: '#121824', C: '#f5a623', W: '#fff2bf' },
  },
};

const BARREL_ROWS = [
  '..oooooooo..',
  '.oRRRRRRRRo.',
  'oRrRRRRRRrRo',
  'oYYYYYYYYYYo',
  'oRrRRooRRrRo',
  'oYYYYYYYYYYo',
  'oRrRRRRRRrRo',
  'oRRRRRRRRRRo',
  '.oRRRRRRRRo.',
  '..oooooooo..',
];
const BARREL_PAL = { o: '#141010', R: '#b83227', r: '#e04f3e', Y: '#f5c249' };

const CRATE_ROWS = [
  'oooooooooooo',
  'oWwwwwwwwwWo',
  'owWWwwwwWWwo',
  'owwWWwwWWwwo',
  'owwwWWWWwwwo',
  'oWWWWWWWWWWo',
  'owwwWWWWwwwo',
  'owwWWwwWWwwo',
  'owWWwwwwWWwo',
  'oWwwwwwwwwWo',
  'oooooooooooo',
];
const CRATE_PAL = { o: '#171310', w: '#8c603e', W: '#5c3c24' };

const STASH_CHEST_ROWS = [
  '..oooooooooooo..',
  '.oGGGGYYYYGGGGo.',
  'oGbbbbYYYYbbbbGo',
  'oYbbbbWYYWbbbbYo',
  'oYYYYYYYYYYYYYYo',
  'oGbbbbWWWWbbbbGo',
  'oGbbbbbbbbbbbbGo',
  '.oGGGGGGGGGGGGo.',
  '..oooooooooooo..',
];
const STASH_CHEST_PAL = { o: '#121015', G: '#d9a441', Y: '#ffd166', W: '#fff4c4', b: '#4d2e1e' };

const STASH_CHEST_OPEN_ROWS = [
  '..oooooooooooo..',
  '.oGGGGGGGGGGGGo.',
  '.obbbbYYYYbbbbo.',
  'oGoooYYYYYYoooGo',
  'oYbbbWooooWbbbYo',
  'oGbbbbbbbbbbbbGo',
  'oGbbbbbbbbbbbbGo',
  '.oGGGGGGGGGGGGo.',
  '..oooooooooooo..',
];

const BARRICADE_ROWS = [
  'oo.oo..oo..oo.oo',
  'oWwwwwwwwwwwwwWo',
  'owWWwwwwwwwwWWwo',
  'oooooooooooooooo',
  'oSSssSSssSSssSSo',
  'osSSssSSssSSssSo',
  'oWwwwwwwwwwwwwWo',
  'oooooooooooooooo',
];
const BARRICADE_DAMAGED_ROWS = [
  '....o..oo...o...',
  '...owwwwwwwwWo..',
  '..oWWww.wwwwwo..',
  '..ooooo..ooooo..',
  '.oSSssS..sSSssSo',
  '.osSSs....ssSSso',
  '..oWww....wwWWo.',
  '..oooo....oooo..',
];
const BARRICADE_PAL = { o: '#141112', w: '#9c6c43', W: '#694427', s: '#8f8875', S: '#615b4c' };

export interface PixelBank {
  arenaCanvas: HTMLCanvasElement;
  lampPost: HTMLCanvasElement;
  lampPostBroken: HTMLCanvasElement;
  lampGlow: HTMLCanvasElement;
  survivor: SpritePair;
  survivorByClass: Record<SurvivorClassId, SpritePair>;
  enemies: Record<EnemyKind, SpritePair>;
  zombieOutfits: Record<ZombieOutfit, { shambler: SpritePair; runner: SpritePair }>;
  weapons: Record<WeaponId, { canvas: HTMLCanvasElement; muzzleX: number }>;
  evolvedWeapons: Record<WeaponId, { canvas: HTMLCanvasElement; muzzleX: number }>;
  meleeWeapons: Record<MeleeWeaponId, HTMLCanvasElement>;
  pickups: Record<PickupKind, HTMLCanvasElement>;
  fountainWaterFrames: [HTMLCanvasElement, HTMLCanvasElement];
  barrel: HTMLCanvasElement;
  barrelFlash: HTMLCanvasElement;
  crate: HTMLCanvasElement;
  crateFlash: HTMLCanvasElement;
  stashChest: HTMLCanvasElement;
  stashChestOpen: HTMLCanvasElement;
  barricade: HTMLCanvasElement;
  barricadeDamaged: HTMLCanvasElement;
  turretBase: HTMLCanvasElement;
  turretHead: HTMLCanvasElement;
  mine: HTMLCanvasElement;
  mineArmed: HTMLCanvasElement;
}

let cachedBank: PixelBank | null = null;

function buildLampGlowSprite(): HTMLCanvasElement {
  const size = 256;
  const [c, ctx] = createCanvas(size, size);
  const grad = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(245, 166, 35, 0.27)');
  grad.addColorStop(0.45, 'rgba(220, 128, 30, 0.10)');
  grad.addColorStop(1, 'rgba(220, 128, 30, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return c;
}

function buildArenaBackground(): HTMLCanvasElement {
  const [c, ctx] = createCanvas(ARENA_W, ARENA_H);
  const rand = seededRand(20261228);

  ctx.fillStyle = '#1b1f2e';
  ctx.fillRect(0, 0, ARENA_W, ARENA_H);

  const tileW = 24;
  const tileH = 16;
  const cobbleColors = ['#2b3143', '#30364a', '#353c52', '#282d3e', '#32384c'];

  for (let row = 0; row < Math.ceil(ARENA_H / tileH); row++) {
    const offset = row % 2 === 0 ? 0 : tileW / 2;
    for (let col = -1; col < Math.ceil(ARENA_W / tileW) + 1; col++) {
      const x = col * tileW + offset;
      const y = row * tileH;
      const cx = x + tileW / 2;
      const cy = y + tileH / 2;
      const distCenter = Math.hypot(cx - ARENA_W / 2, cy - ARENA_H / 2);

      let fill = cobbleColors[Math.floor(rand() * cobbleColors.length)];
      if (distCenter > 84 && distCenter < 130) {
        fill = (row + col) % 2 === 0 ? '#3c435a' : '#33394c';
      } else if (distCenter >= 130 && distCenter < 144) {
        fill = '#444d66';
      } else if (Math.abs(cx - ARENA_W / 2) < 42 || Math.abs(cy - ARENA_H / 2) < 42) {
        // Subtle weathered walkway stones pointing toward the 4 alley gates
        if (rand() < 0.7) fill = '#363d54';
      }

      ctx.fillStyle = fill;
      ctx.fillRect(x + 1, y + 1, tileW - 2, tileH - 2);
      ctx.fillStyle = 'rgba(255,255,255,0.04)';
      ctx.fillRect(x + 2, y + 1, tileW - 4, 2);
      ctx.fillStyle = 'rgba(8,10,16,0.22)';
      ctx.fillRect(x + 1, y + tileH - 3, tileW - 2, 2);

      if (rand() < 0.14) {
        ctx.fillStyle = '#181c28';
        ctx.fillRect(x + 5 + Math.floor(rand() * 8), y + 4, 2, 6);
        ctx.fillRect(x + 7 + Math.floor(rand() * 6), y + 7, 5, 2);
      }
    }
  }

  const drawMossPatch = (mx: number, my: number, r: number, density = 0.55) => {
    const shades = ['#283a31', '#31493c', '#3d5a46', '#213028'];
    for (let dy = -r; dy <= r; dy += 2) {
      for (let dx = -r; dx <= r; dx += 2) {
        const d = Math.hypot(dx, dy);
        if (d < r && rand() < density * (1 - d / (r * 1.1))) {
          ctx.fillStyle = shades[Math.floor(rand() * shades.length)];
          ctx.fillRect(Math.floor(mx + dx), Math.floor(my + dy), 2, 2);
        }
      }
    }
  };

  for (let x = WALL_T; x < ARENA_W - WALL_T; x += 28) {
    if (Math.abs(x - ARENA_W / 2) > 68) {
      drawMossPatch(x + rand() * 14, WALL_T + 8 + rand() * 14, 16 + rand() * 12, 0.72);
      drawMossPatch(x + rand() * 14, ARENA_H - WALL_T - 8 - rand() * 14, 16 + rand() * 12, 0.72);
    }
  }
  for (let y = WALL_T; y < ARENA_H - WALL_T; y += 28) {
    if (Math.abs(y - ARENA_H / 2) > 68) {
      drawMossPatch(WALL_T + 8 + rand() * 14, y + rand() * 14, 16 + rand() * 12, 0.72);
      drawMossPatch(ARENA_W - WALL_T - 8 - rand() * 14, y + rand() * 14, 16 + rand() * 12, 0.72);
    }
  }

  for (const obs of ARENA_OBSTACLES) {
    if (obs.kind === 'planter' || obs.kind === 'fountain') {
      drawMossPatch(obs.x + 10, obs.y + obs.h, 18, 0.65);
      drawMossPatch(obs.x + obs.w - 10, obs.y, 16, 0.6);
    }
  }

  // Fallen autumn leaves
  const leafColors = ['#9c5a2c', '#b86f2c', '#7a4a2d', '#c48a37'];
  for (let i = 0; i < 120; i++) {
    const lx = WALL_T + 14 + Math.floor(rand() * (ARENA_W - WALL_T * 2 - 28));
    const ly = WALL_T + 14 + Math.floor(rand() * (ARENA_H - WALL_T * 2 - 28));
    ctx.fillStyle = leafColors[Math.floor(rand() * leafColors.length)];
    ctx.fillRect(lx, ly, 4, 2);
    ctx.fillRect(lx + 1, ly + 2, 2, 1);
  }

  // Stone perimeter walls & iron gate alleyways
  const gateHalf = 58;
  const drawWallRect = (x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = '#141722';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#3a343b';
    ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
    ctx.fillStyle = '#4c4349';
    ctx.fillRect(x + 4, y + 4, w - 8, Math.max(4, h - 14));
    ctx.fillStyle = '#252129';
    for (let bx = x + 16; bx < x + w - 4; bx += 22) ctx.fillRect(bx, y + 2, 2, h - 4);
    for (let by = y + 12; by < y + h - 4; by += 12) ctx.fillRect(x + 2, by, w - 4, 2);
    ctx.fillStyle = '#3f5c45';
    for (let mx = x + 4; mx < x + w - 12; mx += 14) {
      if (rand() < 0.72) ctx.fillRect(mx, y + 2, 8 + Math.floor(rand() * 6), 4);
    }
  };

  drawWallRect(0, 0, ARENA_W / 2 - gateHalf, WALL_T);
  drawWallRect(ARENA_W / 2 + gateHalf, 0, ARENA_W / 2 - gateHalf, WALL_T);
  drawWallRect(0, ARENA_H - WALL_T, ARENA_W / 2 - gateHalf, WALL_T);
  drawWallRect(ARENA_W / 2 + gateHalf, ARENA_H - WALL_T, ARENA_W / 2 - gateHalf, WALL_T);
  drawWallRect(0, 0, WALL_T, ARENA_H / 2 - gateHalf);
  drawWallRect(0, ARENA_H / 2 + gateHalf, WALL_T, ARENA_H / 2 - gateHalf);
  drawWallRect(ARENA_W - WALL_T, 0, WALL_T, ARENA_H / 2 - gateHalf);
  drawWallRect(ARENA_W - WALL_T, ARENA_H / 2 + gateHalf, WALL_T, ARENA_H / 2 - gateHalf);

  const drawGateAlley = (x: number, y: number, w: number, h: number, horiz: boolean) => {
    ctx.fillStyle = '#11131d';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#2a3040';
    if (horiz) {
      for (let gx = x + 8; gx < x + w - 4; gx += 12) {
        ctx.fillRect(gx, y, 2, 8);
        ctx.fillRect(gx, y + h - 8, 2, 8);
      }
    } else {
      for (let gy = y + 8; gy < y + h - 4; gy += 12) {
        ctx.fillRect(x, gy, 8, 2);
        ctx.fillRect(x + w - 8, gy, 8, 2);
      }
    }
  };
  drawGateAlley(ARENA_W / 2 - gateHalf, 0, gateHalf * 2, WALL_T, true);
  drawGateAlley(ARENA_W / 2 - gateHalf, ARENA_H - WALL_T, gateHalf * 2, WALL_T, true);
  drawGateAlley(0, ARENA_H / 2 - gateHalf, WALL_T, gateHalf * 2, false);
  drawGateAlley(ARENA_W - WALL_T, ARENA_H / 2 - gateHalf, WALL_T, gateHalf * 2, false);

  for (const obs of ARENA_OBSTACLES) {
    ctx.fillStyle = 'rgba(10, 12, 19, 0.48)';
    ctx.fillRect(obs.x + 6, obs.y + 8, obs.w, obs.h);
  }

  for (const obs of ARENA_OBSTACLES) {
    if (obs.kind === 'fountain') drawFountainBase(ctx, obs.x, obs.y, obs.w, obs.h);
    else if (obs.kind === 'planter') drawPlanter(ctx, obs.x, obs.y, obs.w, obs.h, rand);
    else if (obs.kind === 'bollard') drawBollard(ctx, obs.x, obs.y, obs.w, obs.h);
  }

  return c;
}

function drawFountainBase(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.fillStyle = '#151822';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#4e5669';
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  ctx.fillStyle = '#687185';
  ctx.fillRect(x + 4, y + 4, w - 8, h - 10);
  ctx.fillStyle = '#363d4f';
  ctx.fillRect(x + 10, y + 10, w - 20, h - 20);
  ctx.fillStyle = '#203b4a';
  ctx.fillRect(x + 12, y + 12, w - 24, h - 24);
  ctx.fillStyle = '#416347';
  ctx.fillRect(x + 2, y + 2, 14, 6);
  ctx.fillRect(x + 2, y + 8, 6, 10);
  ctx.fillRect(x + w - 16, y + h - 10, 14, 8);
  ctx.fillStyle = '#222633';
  ctx.fillRect(x + 32, y + 2, 2, 8);
}

function buildFountainWaterFrame(frame: 0 | 1): HTMLCanvasElement {
  const s = 80;
  const [c, ctx] = createCanvas(s, s);
  ctx.fillStyle = '#244759';
  ctx.fillRect(0, 0, s, s);
  ctx.fillStyle = frame === 0 ? '#376b80' : '#2d586b';
  ctx.fillRect(10, 10, s - 20, s - 20);
  ctx.fillStyle = '#214050';
  ctx.fillRect(18, 18, s - 36, s - 36);
  ctx.fillStyle = '#6db2c2';
  if (frame === 0) {
    ctx.fillRect(14, 16, 12, 2);
    ctx.fillRect(s - 28, s - 16, 10, 2);
    ctx.fillRect(24, s - 26, 6, 2);
  } else {
    ctx.fillRect(18, 20, 10, 2);
    ctx.fillRect(s - 24, 16, 8, 2);
    ctx.fillRect(s - 30, s - 22, 12, 2);
  }
  ctx.fillStyle = '#151822';
  ctx.fillRect(28, 28, 24, 24);
  ctx.fillStyle = '#646c7f';
  ctx.fillRect(30, 30, 20, 20);
  ctx.fillStyle = '#808aa1';
  ctx.fillRect(32, 30, 16, 6);
  ctx.fillStyle = '#3f5f47';
  ctx.fillRect(30, 44, 8, 6);
  ctx.fillStyle = frame === 0 ? '#8adbe6' : '#58a8b8';
  ctx.fillRect(37, 37, 6, 6);
  return c;
}

function drawPlanter(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  rand: () => number
): void {
  ctx.fillStyle = '#16141a';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#694740';
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  ctx.fillStyle = '#82584d';
  ctx.fillRect(x + 4, y + 2, w - 8, 4);
  ctx.fillStyle = '#2d2320';
  ctx.fillRect(x + 6, y + 6, w - 12, h - 12);
  const greens = ['#2c4a38', '#3c6647', '#4e7f54', '#6b9459'];
  for (let py = y + 6; py < y + h - 8; py += 4) {
    for (let px = x + 6; px < x + w - 10; px += 4) {
      if (rand() < 0.85) {
        ctx.fillStyle = greens[Math.floor(rand() * greens.length)];
        ctx.fillRect(px, py, 6, 6);
      }
    }
  }
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#d98a36' : '#c95c48';
    ctx.fillRect(x + 12 + Math.floor(rand() * (w - 24)), y + 10 + Math.floor(rand() * (h - 20)), 3, 3);
  }
}

function drawBollard(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.fillStyle = '#141721';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#525b70';
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  ctx.fillStyle = '#737d94';
  ctx.fillRect(x + 4, y + 3, w - 8, 7);
  ctx.fillStyle = '#3d5e45';
  ctx.fillRect(x + 2, y + h - 7, 8, 5);
}

function buildLampPost(): HTMLCanvasElement {
  return bakeMatrix(
    ['..oooo..', '.oYYYYo.', 'oYWWWWYo', 'oYWWWWYo', '.oYYYYo.', '..oBBoo.', '...oBo..', '...oBo..'],
    { o: '#12151f', Y: '#f5a623', W: '#fff1c2', B: '#353c4f' }
  );
}

interface OutfitPalette {
  skin: string;
  skinDark: string;
  eye: string;
  hair: string;
  hat?: string;
  hatDark?: string;
  hatAccent?: string;
  coat: string;
  coatDark: string;
  trim?: string;
  pants: string;
  boot: string;
  badge?: string;
  tie?: string;
  visor?: boolean;
  mohawk?: boolean;
  tallHat?: boolean;
  cross?: boolean;
  backpack?: boolean;
}

const OUTFIT_STYLES: Record<ZombieOutfit, OutfitPalette> = {
  civilian: {
    skin: '#769a68',
    skinDark: '#53734a',
    eye: '#e5f299',
    hair: '#3c322e',
    coat: '#594b45',
    coatDark: '#3c322e',
    trim: '#3f5f47',
    pants: '#343b4d',
    boot: '#1e1b1f',
  },
  worker: {
    skin: '#869e6d',
    skinDark: '#5f764b',
    eye: '#f2f599',
    hair: '#3c2d25',
    hat: '#f5c242',
    hatDark: '#b88318',
    coat: '#e66c2c',
    coatDark: '#a64319',
    trim: '#dfe6ee',
    pants: '#384c6b',
    boot: '#261e1a',
  },
  businessman: {
    skin: '#94a688',
    skinDark: '#69785f',
    eye: '#ffe68a',
    hair: '#242129',
    coat: '#343a4c',
    coatDark: '#202430',
    trim: '#dde3ed',
    tie: '#b82936',
    pants: '#282d3b',
    boot: '#14151a',
  },
  police: {
    skin: '#7b9c72',
    skinDark: '#55704e',
    eye: '#e8ff99',
    hair: '#1f232e',
    hat: '#273c63',
    hatDark: '#172540',
    hatAccent: '#ffd166',
    coat: '#2e4a7d',
    coatDark: '#1c2e52',
    badge: '#ffd166',
    trim: '#181c24',
    pants: '#1c2438',
    boot: '#111217',
  },
  medic: {
    skin: '#88a182',
    skinDark: '#5e755a',
    eye: '#f5ffb0',
    hair: '#3d302b',
    hat: '#e8eef5',
    hatDark: '#b7c3d1',
    hatAccent: '#e04f3e',
    coat: '#d8e4ed',
    coatDark: '#9eb1bf',
    cross: true,
    pants: '#3b8c8a',
    boot: '#2b333d',
  },
  chef: {
    skin: '#90a37c',
    skinDark: '#667855',
    eye: '#ffe4a0',
    hair: '#4a3525',
    hat: '#f4f6fa',
    hatDark: '#c3ccd9',
    tallHat: true,
    coat: '#e8ecf2',
    coatDark: '#b4bfcc',
    trim: '#2c303b',
    pants: '#303440',
    boot: '#1a1b21',
  },
  hazmat: {
    skin: '#d9c932',
    skinDark: '#a6961b',
    eye: '#ff6f5e',
    hair: '#1e242b',
    hat: '#e8d638',
    hatDark: '#a8961c',
    visor: true,
    coat: '#e3d034',
    coatDark: '#a39318',
    trim: '#272c33',
    pants: '#b8a61d',
    boot: '#1c2026',
  },
  punk: {
    skin: '#8d9b85',
    skinDark: '#626e5c',
    eye: '#ff8cd9',
    hair: '#e043a4',
    mohawk: true,
    coat: '#282633',
    coatDark: '#181621',
    trim: '#b8c3d4',
    pants: '#2c6b78',
    boot: '#1a141c',
  },
  firefighter: {
    skin: '#7c966a',
    skinDark: '#556947',
    eye: '#ffb444',
    hair: '#2b211f',
    hat: '#c7322a',
    hatDark: '#7d1b16',
    hatAccent: '#ffd166',
    coat: '#34363d',
    coatDark: '#1e2026',
    trim: '#c9e84a',
    pants: '#292b30',
    boot: '#141417',
  },
  hiker: {
    skin: '#859c72',
    skinDark: '#5c704d',
    eye: '#eaff99',
    hair: '#523828',
    hat: '#c96234',
    hatDark: '#873d1d',
    coat: '#3b6647',
    coatDark: '#26452f',
    trim: '#694732',
    backpack: true,
    pants: '#6b5e4b',
    boot: '#2c221b',
  },
};

function bakeZombieOutfitFrame(
  archetype: 'shambler' | 'runner',
  outfit: ZombieOutfit,
  frameIdx: 0 | 1 | 2 | 3,
  flash: boolean
): HTMLCanvasElement {
  const s = OUTFIT_STYLES[outfit];
  // Tall Zombie Pack proportions (20x28 logical px) with expressive faces, masks, helmets, bloodstains & outfits!
  const [c, ctx] = createCanvas(20, 28);
  const px = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = flash ? '#fff9eb' : color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };

  const outline = '#101218';
  const blood = '#9e2629';
  const isRunner = archetype === 'runner';
  const bobY = isRunner
    ? frameIdx === 1 || frameIdx === 3
      ? -1
      : 0
    : frameIdx === 2
      ? 1
      : 0;
  const headX = isRunner ? 6 : 5;
  const headY = (isRunner ? 3 : 2) + bobY;
  const torsoX = 5;
  const torsoY = headY + 9;

  // Backpack behind torso for hiker / air tank for hazmat & firefighter
  if (s.backpack) {
    px(torsoX - 3, torsoY, 4, 8, outline);
    px(torsoX - 2, torsoY + 1, 2, 6, '#7a5236');
  } else if (outfit === 'hazmat') {
    px(torsoX - 3, torsoY + 1, 3, 6, outline);
    px(torsoX - 2, torsoY + 2, 2, 4, '#59636b');
  }

  // Legs + heavy boots (4-frame lurching stride)
  let lx = 6;
  let rx = 11;
  let ly = torsoY + 8;
  let ry = torsoY + 8;
  if (isRunner) {
    if (frameIdx === 0) {
      lx = 4;
      rx = 12;
      ly -= 1;
    } else if (frameIdx === 1) {
      lx = 6;
      rx = 10;
      ry -= 1;
    } else if (frameIdx === 2) {
      lx = 12;
      rx = 4;
      ry -= 1;
    } else {
      lx = 9;
      rx = 6;
      ly -= 1;
    }
  } else {
    if (frameIdx === 0) {
      lx = 5;
      rx = 11;
    } else if (frameIdx === 1) {
      lx = 6;
      rx = 10;
      ry -= 1;
    } else if (frameIdx === 2) {
      lx = 10;
      rx = 6;
    } else {
      lx = 7;
      rx = 11;
      ly -= 1;
    }
  }

  px(lx - 1, ly - 1, 5, 7, outline);
  px(lx, ly, 3, 4, s.pants);
  px(lx, ly + 4, 4, 2, s.boot);

  px(rx - 1, ry - 1, 5, 7, outline);
  px(rx, ry, 3, 4, s.pants);
  px(rx, ry + 4, 4, 2, s.boot);

  // Back arm
  const armBob = frameIdx === 0 || frameIdx === 3 ? 0 : 1;
  px(torsoX - 3, torsoY + 2 + armBob, 3, 6, outline);
  px(torsoX - 2, torsoY + 3 + armBob, 2, 3, s.coatDark);
  px(torsoX - 2, torsoY + 6 + armBob, 2, 1, s.visor ? '#1c2026' : s.skinDark);

  // Torso outline + fill + shading
  px(torsoX - 1, torsoY - 1, 12, 10, outline);
  px(torsoX, torsoY, 10, 8, s.coat);
  px(torsoX, torsoY, 2, 8, s.coatDark);
  px(torsoX + 8, torsoY, 2, 8, s.coatDark);
  px(torsoX, torsoY + 6, 10, 2, s.coatDark);

  // Outfit-specific iconic details (matching Zombie Pack!)
  if (outfit === 'worker') {
    px(torsoX + 2, torsoY, 1, 8, '#e3e8ee');
    px(torsoX + 7, torsoY, 1, 8, '#e3e8ee');
    px(torsoX, torsoY + 5, 10, 1, '#e3e8ee');
  } else if (outfit === 'businessman' && s.tie) {
    px(torsoX + 3, torsoY, 4, 2, s.trim ?? '#e5e9f0');
    px(torsoX + 4, torsoY + 1, 2, 6, s.tie);
    px(torsoX + 1, torsoY + 4, 2, 2, blood);
  } else if (outfit === 'police') {
    if (s.badge) px(torsoX + 6, torsoY + 2, 2, 2, s.badge);
    px(torsoX + 2, torsoY, 2, 1, '#181c24');
    px(torsoX, torsoY + 6, 10, 2, '#181c24');
    px(torsoX + 4, torsoY + 6, 2, 2, '#c9d1df');
  } else if (outfit === 'medic') {
    // Bloodied lab-coat woman with stethoscope + crimson splatter!
    px(torsoX + 3, torsoY, 4, 8, '#3f6e78');
    px(torsoX + 4, torsoY + 1, 2, 4, blood);
    px(torsoX + 2, torsoY + 5, 3, 2, blood);
    px(torsoX + 6, torsoY + 2, 1, 3, '#1e242b');
    px(torsoX + 2, torsoY + 2, 1, 3, '#1e242b');
    px(torsoX + 5, torsoY + 1, 2, 2, '#e04f3e');
  } else if (outfit === 'chef') {
    px(torsoX + 2, torsoY + 2, 1, 1, '#2c303b');
    px(torsoX + 7, torsoY + 2, 1, 1, '#2c303b');
    px(torsoX + 2, torsoY + 5, 1, 1, '#2c303b');
    px(torsoX + 7, torsoY + 5, 1, 1, '#2c303b');
    px(torsoX + 4, torsoY + 3, 3, 3, blood);
  } else if (outfit === 'firefighter') {
    // Iconic dark turnout coat with high-vis yellow reflective bands!
    px(torsoX, torsoY + 2, 10, 1, '#d9eb4b');
    px(torsoX, torsoY + 5, 10, 1, '#d9eb4b');
    px(torsoX + 4, torsoY, 2, 8, '#23252b');
  } else if (outfit === 'hazmat') {
    // Yellow biohazard suit with chest seal seam & black gloves
    px(torsoX + 4, torsoY, 2, 8, '#2c3038');
    px(torsoX + 1, torsoY + 2, 2, 2, '#c7b428');
    px(torsoX + 1, torsoY + 5, 3, 1, '#2c3038');
  } else if (outfit === 'punk') {
    px(torsoX + 1, torsoY + 1, 2, 2, '#cfd6e4');
    px(torsoX + 7, torsoY + 1, 2, 2, '#cfd6e4');
    px(torsoX + 2, torsoY + 4, 6, 2, blood);
  } else {
    px(torsoX + 3, torsoY + 2, 3, 3, blood);
    if (s.trim) px(torsoX + 1, torsoY + 6, 4, 1, s.trim);
  }

  // Front reaching zombie arm (grabbing forward!)
  const reachLen = isRunner ? 5 : 4;
  px(torsoX + 9, torsoY + 1 - armBob, reachLen + 1, 4, outline);
  px(torsoX + 10, torsoY + 2 - armBob, reachLen - 2, 2, s.coat);
  px(torsoX + 8 + reachLen, torsoY + 2 - armBob, 2, 2, s.visor ? '#1c2026' : s.skin);
  px(torsoX + 9 + reachLen, torsoY + 2 - armBob, 1, 1, blood);

  // Tall Expressive Zombie Head with visible face, brows, glowing eyes, open snarling jaw & blood!
  px(headX - 1, headY - 1, 12, 10, outline);
  px(headX, headY, 10, 8, s.skin);
  px(headX, headY + 6, 10, 2, s.skinDark);

  if (s.visor) {
    // Hazmat gas mask visor + circular respirator filter canister!
    px(headX + 1, headY + 1, 8, 4, '#1b242c');
    px(headX + 2, headY + 2, 2, 2, '#9ce856');
    px(headX + 6, headY + 2, 2, 2, '#9ce856');
    px(headX + 3, headY + 2, 1, 1, '#ffffff');
    px(headX + 3, headY + 5, 4, 3, '#2d333b');
    px(headX + 4, headY + 6, 2, 2, '#5e6670');
  } else {
    // Dark sunken brow + glowing undead eyes + snarling red mouth + blood drip
    px(headX + 1, headY + 2, 3, 1, '#262b24');
    px(headX + 6, headY + 2, 3, 1, '#262b24');
    px(headX + 2, headY + 3, 2, 2, '#181c18');
    px(headX + 6, headY + 3, 2, 2, '#181c18');
    px(headX + 3, headY + 3, 1, 1, s.eye);
    px(headX + 7, headY + 3, 1, 1, s.eye);
    // Snarling open mouth + teeth + blood smear
    px(headX + 3, headY + 6, 5, 2, '#3b1114');
    px(headX + 4, headY + 6, 1, 1, '#e8e2d5');
    px(headX + 6, headY + 6, 1, 1, '#e8e2d5');
    px(headX + 5, headY + 7, 2, 2, blood);
  }

  // Distinct Hair / Helmets / Caps / Hats
  if (s.mohawk) {
    px(headX + 3, headY - 3, 4, 3, outline);
    px(headX + 4, headY - 2, 2, 3, s.hair);
  } else if (outfit === 'medic') {
    // Long dark disheveled hair framing the lab-coat woman's face
    px(headX - 2, headY - 1, 14, 3, outline);
    px(headX - 1, headY, 12, 2, '#3d2c26');
    px(headX - 1, headY + 2, 2, 6, '#3d2c26');
    px(headX + 9, headY + 2, 2, 5, '#3d2c26');
  } else if (s.hat) {
    if (s.tallHat) {
      px(headX - 1, headY - 4, 12, 5, outline);
      px(headX, headY - 3, 10, 4, s.hat);
      px(headX, headY, 10, 1, s.hatDark ?? s.hat);
    } else if (outfit === 'firefighter') {
      // Classic wide-brim red firefighter helmet with brass shield!
      px(headX - 2, headY - 2, 14, 4, outline);
      px(headX - 1, headY - 1, 12, 3, '#c7322a');
      px(headX, headY - 1, 10, 1, '#e8584f');
      px(headX + 4, headY - 1, 2, 2, '#ffd166');
      px(headX - 2, headY + 1, 14, 1, '#7d1b16');
    } else if (outfit === 'hazmat') {
      px(headX - 1, headY - 2, 12, 3, outline);
      px(headX, headY - 1, 10, 2, '#e8d638');
    } else {
      // Peaked cap / construction hard hat / hiker beanie
      px(headX - 1, headY - 2, 12, 4, outline);
      px(headX, headY - 1, 10, 2, s.hat);
      px(headX, headY + 1, 11, 1, s.hatDark ?? s.hat);
      if (s.hatAccent) px(headX + 4, headY - 1, 2, 2, s.hatAccent);
    }
  } else {
    px(headX - 1, headY - 1, 12, 2, outline);
    px(headX, headY, 10, 2, s.hair);
  }

  return c;
}

function buildFourFrameVariantPair(f1: string[], f2: string[], pal: Record<string, string>): SpritePair {
  const b1 = bakeMatrix(f1, pal, false);
  const b2 = bakeMatrix(f2, pal, false);
  const fl1 = bakeMatrix(f1, pal, true);
  const fl2 = bakeMatrix(f2, pal, true);

  const shift = (src: HTMLCanvasElement, dy: number, dx = 0): HTMLCanvasElement => {
    const [c, ctx] = createCanvas(src.width, src.height);
    ctx.drawImage(src, dx, dy);
    return c;
  };

  // Create a lively 4-beat cycle: Stride L -> Bob Down -> Stride R -> Lift/Lean
  return {
    frames: [b1, shift(b2, 1, 0), shift(b1, 0, 1), shift(b2, -1, 0)],
    flashFrames: [fl1, shift(fl2, 1, 0), shift(fl1, 0, 1), shift(fl2, -1, 0)],
  };
}

export function getPixelBank(): PixelBank {
  if (cachedBank) return cachedBank;

  const makePair = (f1: string[], f2: string[], pal: Record<string, string>): SpritePair =>
    buildFourFrameVariantPair(f1, f2, pal);

  const makeOutfitPair = (archetype: 'shambler' | 'runner', outfit: ZombieOutfit): SpritePair => ({
    frames: [
      bakeZombieOutfitFrame(archetype, outfit, 0, false),
      bakeZombieOutfitFrame(archetype, outfit, 1, false),
      bakeZombieOutfitFrame(archetype, outfit, 2, false),
      bakeZombieOutfitFrame(archetype, outfit, 3, false),
    ],
    flashFrames: [
      bakeZombieOutfitFrame(archetype, outfit, 0, true),
      bakeZombieOutfitFrame(archetype, outfit, 1, true),
      bakeZombieOutfitFrame(archetype, outfit, 2, true),
      bakeZombieOutfitFrame(archetype, outfit, 3, true),
    ],
  });

  const zombieOutfits = {} as Record<ZombieOutfit, { shambler: SpritePair; runner: SpritePair }>;
  for (const outfit of ZOMBIE_OUTFITS) {
    zombieOutfits[outfit] = {
      shambler: makeOutfitPair('shambler', outfit),
      runner: makeOutfitPair('runner', outfit),
    };
  }

  const buildSurvivorPair = (classId: SurvivorClassId, pal: Record<string, string>): SpritePair => ({
    frames: [
      bakeTallSurvivorFrame(classId, pal, 0, false),
      bakeTallSurvivorFrame(classId, pal, 1, false),
      bakeTallSurvivorFrame(classId, pal, 2, false),
      bakeTallSurvivorFrame(classId, pal, 3, false),
    ],
    flashFrames: [
      bakeTallSurvivorFrame(classId, pal, 0, true),
      bakeTallSurvivorFrame(classId, pal, 1, true),
      bakeTallSurvivorFrame(classId, pal, 2, true),
      bakeTallSurvivorFrame(classId, pal, 3, true),
    ],
  });

  const survivorByClass: Record<SurvivorClassId, SpritePair> = {
    vanguard: buildSurvivorPair('vanguard', CLASS_SURVIVOR_PALETTES.vanguard),
    recon: buildSurvivorPair('recon', CLASS_SURVIVOR_PALETTES.recon),
    pyro: buildSurvivorPair('pyro', CLASS_SURVIVOR_PALETTES.pyro),
  };
  const survivor = survivorByClass.vanguard;

  const weapons = {} as Record<WeaponId, { canvas: HTMLCanvasElement; muzzleX: number }>;
  (Object.keys(WEAPON_MATRICES) as WeaponId[]).forEach((id) => {
    const def = WEAPON_MATRICES[id];
    weapons[id] = { canvas: bakeMatrix(def.rows, def.pal), muzzleX: def.muzzleX };
  });

  const evolvedWeapons = {} as Record<WeaponId, { canvas: HTMLCanvasElement; muzzleX: number }>;
  (Object.keys(EVOLVED_WEAPON_MATRICES) as WeaponId[]).forEach((id) => {
    const def = EVOLVED_WEAPON_MATRICES[id];
    evolvedWeapons[id] = { canvas: bakeMatrix(def.rows, def.pal), muzzleX: def.muzzleX };
  });

  const meleeWeapons = {} as Record<MeleeWeaponId, HTMLCanvasElement>;
  (Object.keys(MELEE_ICON_MATRICES) as MeleeWeaponId[]).forEach((id) => {
    const def = MELEE_ICON_MATRICES[id];
    meleeWeapons[id] = bakeMatrix(def.rows, def.pal);
  });

  const pickups = {} as Record<PickupKind, HTMLCanvasElement>;
  (Object.keys(PICKUP_MATRICES) as PickupKind[]).forEach((id) => {
    const def = PICKUP_MATRICES[id];
    pickups[id] = bakeMatrix(def.rows, def.pal);
  });

  const lampPostBroken = bakeMatrix(
    [
      '................',
      '................',
      '................',
      '.......d........',
      '......odo.......',
      '......odo.......',
      '.......do.......',
      '.......do.......',
      '.......do.......',
      '.......do.......',
      '.......do.......',
      '......odo.......',
      '.....oMMdo......',
      '.....oMMdo......',
      '....oooooo......',
      '................',
    ],
    { o: '#0e1018', d: '#363d4d', M: '#4c5468' },
    false
  );

  const turretBase = bakeMatrix(
    [
      '................',
      '.....oooooo.....',
      '....oMMMMMMo....',
      '...oMggggggMo...',
      '..oMggMMMMggMo..',
      '..oMgMooooMgMo..',
      '..oMgMoCCoMgMo..',
      '..oMgMooooMgMo..',
      '..oMggMMMMggMo..',
      '...oMggggggMo...',
      '..oMMooooooMMo..',
      '.oMMo......oMMo.',
      '.ooo........ooo.',
      '................',
      '................',
      '................',
    ],
    { o: '#10131c', M: '#4e5870', g: '#707d9c', C: '#45c4b0' },
    false
  );

  const turretHead = bakeMatrix(
    [
      '................',
      '................',
      '................',
      '................',
      '....oooooo......',
      '...oGGGGGGoooo..',
      '..oGGCCCCCCGGGG.',
      '..oGGGGGGGGGMMo.',
      '..oGGGGGGGGGMMo.',
      '..oGGCCCCCCGGGG.',
      '...oGGGGGGoooo..',
      '....oooooo......',
      '................',
      '................',
      '................',
      '................',
    ],
    { o: '#10131c', G: '#7d89a8', C: '#45c4b0', M: '#2c3345' },
    false
  );

  const mineRows = [
    '................',
    '................',
    '................',
    '................',
    '......oooo......',
    '....ooMMMMoo....',
    '...oMggMMggMo...',
    '...oMgmLLmgMo...',
    '...oMgmLLmgMo...',
    '...oMggMMggMo...',
    '....ooMMMMoo....',
    '......oooo......',
    '................',
    '................',
    '................',
    '................',
  ];
  const mine = bakeMatrix(
    mineRows,
    { o: '#10131c', M: '#3a4257', g: '#5a6580', m: '#2c3242', L: '#7a252a' },
    false
  );
  const mineArmed = bakeMatrix(
    mineRows,
    { o: '#10131c', M: '#3a4257', g: '#5a6580', m: '#2c3242', L: '#ff5263' },
    false
  );

  cachedBank = {
    arenaCanvas: buildArenaBackground(),
    lampPost: buildLampPost(),
    lampPostBroken,
    lampGlow: buildLampGlowSprite(),
    survivor,
    survivorByClass,
    enemies: {
      shambler: zombieOutfits.civilian.shambler,
      runner: zombieOutfits.civilian.runner,
      brute: makePair(BRUTE_F1, BRUTE_F2, BRUTE_PAL),
      riot: makePair(RIOT_F1, RIOT_F2, RIOT_PAL),
      stalker: makePair(STALKER_F1, STALKER_F2, STALKER_PAL),
      spitter: makePair(SPITTER_F1, SPITTER_F2, SPITTER_PAL),
      screamer: makePair(SCREAMER_F1, SCREAMER_F2, SCREAMER_PAL),
      boomer: makePair(BOOMER_F1, BOOMER_F2, BOOMER_PAL),
      boss_alpha: makePair(BOSS_ALPHA_F1, BOSS_ALPHA_F2, BOSS_ALPHA_PAL),
      boss_juggernaut: makePair(BOSS_JUGG_F1, BOSS_JUGG_F2, BOSS_JUGG_PAL),
      boss_reaper: makePair(BOSS_REAPER_F1, BOSS_REAPER_F2, BOSS_REAPER_PAL),
      boss_amalgam: makePair(BOSS_AMALGAM_F1, BOSS_AMALGAM_F2, BOSS_AMALGAM_PAL),
      boss_warden: makePair(BOSS_WARDEN_F1, BOSS_WARDEN_F2, BOSS_WARDEN_PAL),
    },
    zombieOutfits,
    weapons,
    evolvedWeapons,
    meleeWeapons,
    pickups,
    fountainWaterFrames: [buildFountainWaterFrame(0), buildFountainWaterFrame(1)],
    barrel: bakeMatrix(BARREL_ROWS, BARREL_PAL, false),
    barrelFlash: bakeMatrix(BARREL_ROWS, BARREL_PAL, true),
    crate: bakeMatrix(CRATE_ROWS, CRATE_PAL, false),
    crateFlash: bakeMatrix(CRATE_ROWS, CRATE_PAL, true),
    stashChest: bakeMatrix(STASH_CHEST_ROWS, STASH_CHEST_PAL, false),
    stashChestOpen: bakeMatrix(STASH_CHEST_OPEN_ROWS, STASH_CHEST_PAL, false),
    barricade: bakeMatrix(BARRICADE_ROWS, BARRICADE_PAL, false),
    barricadeDamaged: bakeMatrix(BARRICADE_DAMAGED_ROWS, BARRICADE_PAL, false),
    turretBase,
    turretHead,
    mine,
    mineArmed,
  };

  return cachedBank;
}

const iconCache = new Map<string, string>();

const PERK_ICON_MATRICES: Record<PerkId, { rows: string[]; pal: Record<string, string> }> = {
  damage: {
    rows: ['....oo..', '...oRRo.', '..oRRRRo', '..oRRRRo', '..oYYYYo', '..oYYYYo', '..oooooo'],
    pal: { o: '#15121a', R: '#e04f3e', Y: '#d9a441' },
  },
  firerate: {
    rows: ['....ooo..', '..ooYYo..', '.oYYYYo..', 'oYYYYYYo.', '..ooYYo..', '..oYYo...', '..ooo....'],
    pal: { o: '#16140e', Y: '#f5a623' },
  },
  mag: {
    rows: ['..oooooo..', '..oSSSSo..', '..oSYYSo..', '..oSSSSo..', '..oSYYSo..', '..oSSSSo..', '..oooooo..'],
    pal: { o: '#12151e', S: '#6f7991', Y: '#ffd166' },
  },
  pierce: {
    rows: ['........o.', 'o..ooooTT.', 'TTToTTTTTo', 'o..ooooTT.', '........o.'],
    pal: { o: '#10191c', T: '#45c4b0' },
  },
  ricochet: {
    rows: ['.o....ooo.', '.Bo..oBBBo', '..Bo.oBBo.', '...BooBo..', '...oBBo...', 'oooooooooo'],
    pal: { o: '#111622', B: '#68b5e8' },
  },
  explosive: {
    rows: ['...o..o...', '.oYooYYoo.', '..oRRRRo..', 'oYRRYYRRYo', '..oRRRRo..', '.oYooYYoo.', '...o..o...'],
    pal: { o: '#1a110e', R: '#e04f3e', Y: '#ffd166' },
  },
  speed: {
    rows: ['....ooo...', '...oGGGo..', '..oGGGGoo.', '.oGGooGGGo', '..oo..oGG.', 'oooo..oo..'],
    pal: { o: '#111a12', G: '#8ce04f' },
  },
  vampire: {
    rows: ['.ooo..ooo.', 'oPPPoPPPo.', 'oPPPPPPPo.', '.oPPPPPo..', '..oPPPo...', '...oPo....'],
    pal: { o: '#1a1116', P: '#e0638d' },
  },
  dash: {
    rows: ['....ooo...', 'o..oTTTo..', 'oo.ooTTTo.', 'TTT.oTTTo.', 'oo.ooTTTo.', 'o..oTTTo..', '....ooo...'],
    pal: { o: '#101a1c', T: '#5cd6c3' },
  },
  medkit: {
    rows: ['..oooooo..', '.owwrrwwO.', '.orrrrrrO.', '.orrrrrrO.', '.owwrrwwO.', '..oooooo..'],
    pal: { o: '#11161d', w: '#eef4fa', O: '#b5c2d1', r: '#6bd17b' },
  },
};

const META_ICON_MAP: Record<MetaUpgradeId, PerkId | 'molotov'> = {
  vitality: 'medkit',
  firepower: 'damage',
  hands: 'mag',
  boots: 'speed',
  satchel: 'molotov',
  luck: 'firerate',
};

export function getUpgradeIconDataUrl(kind: 'weapon' | 'perk', id: WeaponId | PerkId): string {
  const key = `${kind}:${id}`;
  const cached = iconCache.get(key);
  if (cached) return cached;
  const def = kind === 'weapon' ? WEAPON_MATRICES[id as WeaponId] : PERK_ICON_MATRICES[id as PerkId];
  const url = bakeMatrix(def.rows, def.pal).toDataURL('image/png');
  iconCache.set(key, url);
  return url;
}

export function getPickupIconDataUrl(kind: PickupKind): string {
  const key = `pickup:${kind}`;
  const cached = iconCache.get(key);
  if (cached) return cached;
  const def = PICKUP_MATRICES[kind];
  const url = bakeMatrix(def.rows, def.pal).toDataURL('image/png');
  iconCache.set(key, url);
  return url;
}

export function getMetaIconDataUrl(id: MetaUpgradeId): string {
  const mapped = META_ICON_MAP[id];
  if (mapped === 'molotov') return getPickupIconDataUrl('molotov');
  return getUpgradeIconDataUrl('perk', mapped);
}

export function getEnemyIconDataUrl(kind: import('./types').EnemyKind): string {
  const key = `enemy:${kind}`;
  const cached = iconCache.get(key);
  if (cached) return cached;
  const bank = getPixelBank();
  const sprite = bank.enemies[kind].frames[0];
  const url = sprite.toDataURL('image/png');
  iconCache.set(key, url);
  return url;
}

export function getEvolvedWeaponIconDataUrl(id: WeaponId): string {
  const key = `evolved:${id}`;
  const cached = iconCache.get(key);
  if (cached) return cached;
  const def = EVOLVED_WEAPON_MATRICES[id];
  const url = bakeMatrix(def.rows, def.pal).toDataURL('image/png');
  iconCache.set(key, url);
  return url;
}

export function getClassIconDataUrl(id: SurvivorClassId): string {
  const key = `class:${id}`;
  const cached = iconCache.get(key);
  if (cached) return cached;
  const bank = getPixelBank();
  const url = bank.survivorByClass[id].frames[0].toDataURL('image/png');
  iconCache.set(key, url);
  return url;
}

const RELIC_ICON_MATRICES: Record<RelicId, { rows: string[]; pal: Record<string, string> }> = {
  blood_vial: {
    rows: ['..ooo..', '..oSo..', '.oRRRo.', 'oRrrRRo', 'oRRRRRo', '.oRRRo.', '..ooo..'],
    pal: { o: '#151010', S: '#9fa8a3', R: '#b83c32', r: '#e8786e' },
  },
  magnet_coil: {
    rows: ['.oo.oo.', 'oYoooYo', 'oYo.oYo', 'oSS.SSo', 'oSSoSSo', '.oSSSo.', '..ooo..'],
    pal: { o: '#14120e', Y: '#d9a441', S: '#7d8784' },
  },
  thorn_charm: {
    rows: ['...o...', '.o.S.o.', 'oSSSSSo', '.oSWSs.', 'oSSSSSo', '.o.S.o.', '...o...'],
    pal: { o: '#121412', S: '#8b9182', W: '#e0dccb', s: '#595e52' },
  },
  frost_lens: {
    rows: ['...o...', '..oCo..', '.oCWWo.', 'oCWWCCo', '.oCCCo.', '..oCo..', '...o...'],
    pal: { o: '#0e161c', C: '#4bb8e8', W: '#d9f6ff' },
  },
  ember_heart: {
    rows: ['..o.o..', '.oYoYo.', 'oORRRRo', 'oRYYRRo', '.oRRRo.', '..oRo..', '...o...'],
    pal: { o: '#1a100c', R: '#c94a2a', O: '#f07c36', Y: '#ffd166' },
  },
};

export function getRelicIconDataUrl(id: RelicId): string {
  const key = `relic:${id}`;
  const cached = iconCache.get(key);
  if (cached) return cached;
  const def = RELIC_ICON_MATRICES[id];
  const url = bakeMatrix(def.rows, def.pal).toDataURL('image/png');
  iconCache.set(key, url);
  return url;
}

export function getMeleeIconDataUrl(id: MeleeWeaponId): string {
  const key = `melee:${id}`;
  const cached = iconCache.get(key);
  if (cached) return cached;
  const def = MELEE_ICON_MATRICES[id];
  const url = bakeMatrix(def.rows, def.pal).toDataURL('image/png');
  iconCache.set(key, url);
  return url;
}
