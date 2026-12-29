import type {
  EnemyKind,
  LampNode,
  MeleeWeaponId,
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

  return finalizeSpriteOutline(c, '#15101b', flash);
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
  ammo: {
    rows: [
      '..oooooooooo..',
      '.oGGYYYYYYGGo.',
      'oGGGggggggGGGo',
      'oGGYggYYggYGGo',
      'oGGYggYYggYGGo',
      'oGGGggggggGGGo',
      '.oGGGGGGGGGG..',
      '..oooooooooo..',
    ],
    pal: { o: '#141118', G: '#4d6145', g: '#6f8763', Y: '#e8b94d' },
  },
  weapon_drop: {
    rows: [
      '.oooooooooooo.',
      'oSSssssssssSSo',
      'oSGGYYYYYYGGSo',
      'oSGGGGGGGGGGSo',
      'oSSssssssssSSo',
      '.oooooooooooo.',
    ],
    pal: { o: '#141118', S: '#4e5563', s: '#768091', G: '#2a2e38', Y: '#f0b84f' },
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
  // Barangay Civilian (faded olive-gray jacket, pale decayed skin, dark jeans)
  civilian: {
    skin: '#7c9472',
    skinDark: '#4f6348',
    eye: '#f2f0a8',
    hair: '#2b201c',
    coat: '#6c7a78',
    coatDark: '#455052',
    trim: '#a89f8c',
    pants: '#3a4252',
    boot: '#211c1a',
  },
  // Construction Worker (yellow hard hat, reflective hi-vis vest over dusty shirt)
  worker: {
    skin: '#73827d',
    skinDark: '#4a5754',
    eye: '#ffe794',
    hair: '#29201b',
    hat: '#d99e32',
    hatDark: '#96661c',
    coat: '#b8b04c',
    coatDark: '#7a732e',
    trim: '#d9e3e8',
    pants: '#394866',
    boot: '#3b3026',
  },
  // Office Commuter (rumpled pale button-up, loosened red tie, slacks)
  businessman: {
    skin: '#7b8c6e',
    skinDark: '#4e5c45',
    eye: '#eef2a0',
    hair: '#241e20',
    coat: '#b5b8bf',
    coatDark: '#7e838f',
    trim: '#d4d6db',
    tie: '#9e2e2a',
    pants: '#2f3440',
    boot: '#181920',
  },
  // Barangay Tanod / Police (dark navy patrol uniform, cap, gold badge)
  police: {
    skin: '#6e8767',
    skinDark: '#465941',
    eye: '#e8ff99',
    hair: '#1f1c20',
    hat: '#263454',
    hatDark: '#161f36',
    hatAccent: '#e6b84c',
    coat: '#2e4169',
    coatDark: '#1c2945',
    badge: '#e6b84c',
    trim: '#161a24',
    pants: '#1d2438',
    boot: '#121318',
  },
  // Clinic Nurse / Medic (torn sea-foam scrubs, blood-stained white coat)
  medic: {
    skin: '#79858a',
    skinDark: '#4c575c',
    eye: '#ffea94',
    hair: '#241d22',
    hat: '#cfd8db',
    hatDark: '#8f9ca3',
    hatAccent: '#a82c32',
    coat: '#cad4d8',
    coatDark: '#8f9ba3',
    cross: true,
    pants: '#3d636e',
    boot: '#242930',
  },
  // Market Vendor / Butcher (stained white apron over dark tee)
  chef: {
    skin: '#75916b',
    skinDark: '#4b6144',
    eye: '#f2f0a8',
    hair: '#2e221b',
    hat: '#4f3d32',
    hatDark: '#33251e',
    coat: '#9c8b70',
    coatDark: '#695b48',
    trim: '#d4cfc5',
    pants: '#3e3933',
    boot: '#241d18',
  },
  // Utility / Drainage Crew (weathered orange work suit, respirator/backpack)
  hazmat: {
    skin: '#6c7c78',
    skinDark: '#44524e',
    eye: '#ffd978',
    hair: '#26242b',
    coat: '#b86839',
    coatDark: '#7d4122',
    trim: '#d6dce0',
    pants: '#8c4e2c',
    boot: '#2b2826',
  },
  // Streetwear Youth / Punk (dark maroon flannel/jacket, torn denim)
  punk: {
    skin: '#7a8f6c',
    skinDark: '#4f5e44',
    eye: '#e8ffa6',
    hair: '#1f1b24',
    coat: '#7d3447',
    coatDark: '#52202d',
    trim: '#c48f9c',
    pants: '#384152',
    boot: '#1a191f',
  },
  // Rescue / Fire Responder (charcoal turnout jacket, lime reflective trim)
  firefighter: {
    skin: '#6e8268',
    skinDark: '#455441',
    eye: '#f5ff9e',
    hair: '#211e22',
    hat: '#363438',
    hatDark: '#1f1d21',
    coat: '#3d3b3f',
    coatDark: '#262429',
    trim: '#a8b559',
    pants: '#2e3138',
    boot: '#14151a',
  },
  // Evacuee / Scavenger (khaki poncho/jacket, worn hiking pack)
  hiker: {
    skin: '#788573',
    skinDark: '#4d5949',
    eye: '#ffe694',
    hair: '#33251e',
    hat: '#66503c',
    hatDark: '#423224',
    coat: '#8f8465',
    coatDark: '#5e5641',
    trim: '#7d3930',
    backpack: true,
    pants: '#4a473e',
    boot: '#2c221b',
  },
};

/**
 * Applies a crisp 1px organic outline around all non-transparent pixels on a canvas,
 * or converts the entire silhouette to a solid hit-flash color when `flash` is true.
 */
function finalizeSpriteOutline(
  src: HTMLCanvasElement,
  outlineHex = '#15101b',
  flash = false
): HTMLCanvasElement {
  const w = src.width;
  const h = src.height;
  const sCtx = src.getContext('2d')!;
  const img = sCtx.getImageData(0, 0, w, h);
  const d = img.data;

  const isSolid = (x: number, y: number): boolean => {
    if (x < 0 || y < 0 || x >= w || y >= h) return false;
    return d[(y * w + x) * 4 + 3] > 20;
  };

  const [out, oCtx] = createCanvas(w, h);
  if (flash) {
    oCtx.fillStyle = '#fff9eb';
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (isSolid(x, y)) {
          oCtx.fillRect(x, y, 1, 1);
        } else if (isSolid(x - 1, y) || isSolid(x + 1, y) || isSolid(x, y - 1) || isSolid(x, y + 1)) {
          oCtx.fillRect(x, y, 1, 1);
        }
      }
    }
    return out;
  }

  oCtx.fillStyle = outlineHex;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (isSolid(x, y)) continue;
      if (isSolid(x - 1, y) || isSolid(x + 1, y) || isSolid(x, y - 1) || isSolid(x, y + 1)) {
        oCtx.fillRect(x, y, 1, 1);
      }
    }
  }
  oCtx.drawImage(src, 0, 0);
  return out;
}

function drawShadedEllipse(
  px: (x: number, y: number, w: number, h: number, color: string) => void,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  base: string,
  dark: string,
  light?: string
): void {
  const minX = Math.floor(cx - rx);
  const maxX = Math.ceil(cx + rx);
  const minY = Math.floor(cy - ry);
  const maxY = Math.ceil(cy + ry);
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const nx = (x - cx) / rx;
      const ny = (y - cy) / ry;
      const dist = nx * nx + ny * ny;
      if (dist <= 1.0) {
        if (light && nx < -0.18 && ny < -0.2 && dist < 0.72) {
          px(x, y, 1, 1, light);
        } else if (ny > 0.32 || nx > 0.42) {
          px(x, y, 1, 1, dark);
        } else {
          px(x, y, 1, 1, base);
        }
      }
    }
  }
}

function bakeImage1ArchetypeFrame(
  kind: 'brute' | 'riot' | 'stalker' | 'spitter' | 'screamer' | 'boomer',
  frameIdx: 0 | 1 | 2 | 3,
  flash: boolean
): HTMLCanvasElement {
  const cw = kind === 'brute' ? 32 : kind === 'boomer' ? 28 : 24;
  const ch = kind === 'brute' ? 34 : 32;
  const [c, ctx] = createCanvas(cw, ch);
  const px = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };

  const blood = '#9e1f28';
  const bloodBright = '#c92e36';
  const bone = '#dfd8c7';
  const bob = frameIdx === 1 || frameIdx === 3 ? -1 : 0;
  const swing = frameIdx === 0 ? -1 : frameIdx === 2 ? 1 : 0;
  const strideL = frameIdx === 0 ? -2 : frameIdx === 2 ? 2 : frameIdx === 1 ? -1 : 1;
  const strideR = -strideL;

  if (kind === 'brute') {
    // Hulking Mutated Heavy (32x34): broad hunched traps, scarred dark-olive skin, heavy forearms, torn work pants
    const cx = 16;
    const skin = '#5e7356';
    const skinDark = '#3a4a34';
    const skinLight = '#7c9470';
    const pants = '#2c3442';
    const pantsDark = '#1d222c';
    const boot = '#1f1916';

    // Thick heavy legs with bent knees & stomping boots
    px(cx - 7 + strideL, 22, 5, 6, pantsDark);
    px(cx - 6 + strideL, 22, 3, 5, pants);
    px(cx - 7 + strideL, 28, 6, 3, boot);
    px(cx - 6 + strideL, 28, 3, 1, '#3d332c');

    px(cx + 2 + strideR, 22, 5, 6, pantsDark);
    px(cx + 3 + strideR, 22, 3, 5, pants);
    px(cx + 2 + strideR, 28, 6, 3, boot);
    px(cx + 3 + strideR, 28, 3, 1, '#3d332c');

    // Back massive arm (swings opposite)
    px(cx - 12, 11 + bob - swing, 4, 8, skinDark);
    px(cx - 13, 17 + bob - swing, 4, 5, skinDark);
    px(cx - 13, 20 + bob - swing, 4, 2, blood);

    // Torn waistband / belt
    px(cx - 7, 20 + bob, 14, 3, '#211c19');
    px(cx - 2, 20 + bob, 3, 2, '#99896b');

    // Massive hunched torso + trapezius shoulders
    drawShadedEllipse(px, cx, 14 + bob, 9.2, 7.2, skin, skinDark, skinLight);
    // Tattered tank-top / harness remnants
    px(cx - 7, 13 + bob, 3, 8, '#383d40');
    px(cx + 4, 14 + bob, 3, 7, '#2c3033');
    px(cx - 5, 19 + bob, 10, 2, '#3d4245');
    // Rib & chest wounds + exposed muscle
    px(cx - 3, 12 + bob, 4, 2, blood);
    px(cx - 2, 13 + bob, 2, 1, bloodBright);
    px(cx + 1, 15 + bob, 4, 3, blood);
    px(cx + 2, 16 + bob, 2, 1, bone);
    // Shoulder bone spike/scar
    px(cx - 8, 9 + bob, 2, 2, bone);

    // Front colossal arm reaching low with heavy bruised knuckles
    px(cx + 8, 11 + bob + swing, 4, 7, skin);
    px(cx + 9, 11 + bob + swing, 2, 6, skinLight);
    px(cx + 9, 16 + bob + swing, 5, 6, skin);
    px(cx + 12, 17 + bob + swing, 2, 4, skinDark);
    px(cx + 10, 20 + bob + swing, 4, 2, blood);
    px(cx + 13, 21 + bob + swing, 1, 1, bone);

    // Small sunken hunched head nested deep between shoulders
    drawShadedEllipse(px, cx + 1, 6.5 + bob, 4.5, 4.3, skin, skinDark, skinLight);
    // Heavy brow ridge & furious glowing amber eyes
    px(cx - 2, 5 + bob, 6, 1, '#263022');
    px(cx - 1, 6 + bob, 2, 1, '#ffcf5c');
    px(cx + 2, 6 + bob, 2, 1, '#ffcf5c');
    // Snarling jaw with blood
    px(cx - 1, 8 + bob, 4, 2, '#361014');
    px(cx, 8 + bob, 1, 1, bone);
    px(cx + 2, 8 + bob, 1, 1, bone);
    px(cx, 10 + bob, 2, 2, blood);

    return finalizeSpriteOutline(c, '#140f1a', flash);
  }

  if (kind === 'boomer') {
    // Bloated Volatile Infected (28x32): swollen distended belly, amber-orange pustules, hunched thick neck
    const cx = 14;
    const skin = '#7a8a63';
    const skinDark = '#4e593d';
    const skinLight = '#96a87b';
    const bile = '#f09432';
    const bileBright = '#ffdc6e';

    // Short thick legs bearing heavy weight
    px(cx - 6 + strideL, 23, 4, 5, '#3b3c40');
    px(cx - 6 + strideL, 28, 5, 2, '#211c18');
    px(cx + 2 + strideR, 23, 4, 5, '#3b3c40');
    px(cx + 2 + strideR, 28, 5, 2, '#211c18');

    // Back swollen arm
    px(cx - 10, 13 + bob - swing, 3, 6, skinDark);
    px(cx - 11, 18 + bob - swing, 3, 3, skinDark);

    // Massively distended bloated abdomen
    drawShadedEllipse(px, cx, 17 + bob, 8.2, 6.8, skin, skinDark, skinLight);
    // Stretched torn shirt clinging to shoulders & sides
    px(cx - 7, 11 + bob, 14, 3, '#544a42');
    px(cx - 7, 13 + bob, 3, 5, '#423a33');
    px(cx + 4, 13 + bob, 3, 5, '#423a33');
    // Glowing pressurized boils/pustules across belly
    px(cx - 4, 16 + bob, 3, 3, '#8f3a18');
    px(cx - 3, 17 + bob, 2, 2, bile);
    px(cx - 3, 17 + bob, 1, 1, bileBright);
    px(cx + 1, 15 + bob, 3, 3, '#8f3a18');
    px(cx + 2, 16 + bob, 2, 1, bile);
    px(cx + 2, 16 + bob, 1, 1, bileBright);
    px(cx - 1, 20 + bob, 4, 2, bile);
    px(cx, 20 + bob, 2, 1, bileBright);
    // Stretched red skin veins
    px(cx - 5, 19 + bob, 2, 1, blood);
    px(cx + 3, 19 + bob, 2, 1, blood);

    // Front bloated reaching arm
    px(cx + 7, 13 + bob + swing, 4, 5, skin);
    px(cx + 9, 16 + bob + swing, 3, 4, skinDark);
    px(cx + 10, 18 + bob + swing, 2, 1, bile);

    // Thick-necked sunken head with dripping bile jaw
    drawShadedEllipse(px, cx, 7.5 + bob, 4.4, 4.4, skin, skinDark, skinLight);
    px(cx - 2, 6 + bob, 2, 1, '#1e1a1a');
    px(cx + 1, 6 + bob, 2, 1, '#1e1a1a');
    px(cx - 1, 6 + bob, 1, 1, bileBright);
    px(cx + 2, 6 + bob, 1, 1, bileBright);
    px(cx - 1, 9 + bob, 3, 2, '#421a12');
    px(cx, 10 + bob, 2, 2, bile);
    return finalizeSpriteOutline(c, '#15101b', flash);
  }

  // Standard detailed 24x32 survival-horror special infected
  const cx = 12;
  const drawNaturalLegs = (pants: string, pantsDark: string, boot: string) => {
    // Back leg
    px(cx - 4 + strideL, 21, 3, 7, pantsDark);
    px(cx - 4 + strideL, 28, 4, 2, boot);
    // Front leg
    px(cx + 1 + strideR, 21, 3, 7, pants);
    px(cx + 1 + strideR, 21, 1, 6, pantsDark);
    px(cx + 1 + strideR, 28, 4, 2, boot);
  };

  if (kind === 'riot') {
    // Infected Riot Tanod / Guard: cracked visor helmet, tactical vest, weathered steel shield
    const skin = '#6d8068';
    const skinDark = '#465443';
    drawNaturalLegs('#222a3b', '#171c29', '#14151a');
    // Armored torso
    px(cx - 4, 12 + bob, 9, 9, '#2c3647');
    px(cx - 3, 13 + bob, 7, 7, '#3d4a5e');
    px(cx - 3, 14 + bob, 7, 1, '#1b212e');
    px(cx - 3, 17 + bob, 7, 1, '#1b212e');
    px(cx - 1, 13 + bob, 2, 2, '#d4a64a'); // tarnished badge
    px(cx + 1, 15 + bob, 2, 2, blood);
    // Shoulder pads
    px(cx - 6, 12 + bob, 3, 4, '#242d3d');
    px(cx + 4, 12 + bob, 3, 4, '#242d3d');
    // Back arm
    px(cx - 6, 15 + bob - swing, 2, 5, '#2b3445');
    // Heavy weathered riot shield held forward on right side
    px(cx + 5, 11 + bob, 5, 14, '#363d45');
    px(cx + 6, 12 + bob, 3, 12, '#5a646e');
    px(cx + 6, 13 + bob, 3, 2, '#8fa3ab'); // scratched viewport slit
    px(cx + 7, 17 + bob, 2, 3, blood);
    px(cx + 6, 20 + bob, 2, 1, '#c99b38'); // caution stripe
    // Head + cracked dark visor helmet
    drawShadedEllipse(px, cx, 7.5 + bob, 4.2, 4.2, skin, skinDark);
    px(cx - 4, 3 + bob, 9, 4, '#202633');
    px(cx - 3, 2 + bob, 7, 2, '#343e52');
    px(cx - 3, 5 + bob, 7, 2, '#4f6873'); // cracked visor
    px(cx, 5 + bob, 1, 2, '#1a2029'); // crack
    px(cx - 1, 6 + bob, 1, 1, '#ffefb0');
    px(cx + 2, 6 + bob, 1, 1, '#ffefb0');
    px(cx - 1, 9 + bob, 3, 1, '#3b1114');
    return finalizeSpriteOutline(c, '#14101a', flash);
  }

  if (kind === 'stalker') {
    // Feral Butcher / Stalker: hunched predatory lean, tattered blood-soaked apron, raised rusted cleaver
    const skin = '#6f7c82';
    const skinDark = '#485257';
    drawNaturalLegs('#2e3138', '#1f2126', '#171618');
    // Hunched lean torso with bloody apron
    px(cx - 4, 12 + bob, 8, 9, '#33363b');
    px(cx - 3, 13 + bob, 6, 9, '#bfc4c2');
    px(cx - 2, 15 + bob, 3, 4, blood);
    px(cx + 1, 17 + bob, 2, 3, bloodBright);
    px(cx - 3, 21 + bob, 2, 1, blood);
    // Back clawing arm
    px(cx - 6, 14 + bob - swing, 2, 6, skinDark);
    px(cx - 7, 19 + bob - swing, 2, 2, blood);
    // Raised rusted meat cleaver
    px(cx + 4, 11 + bob + swing, 2, 5, skin);
    px(cx + 6, 8 + bob + swing, 2, 5, '#4f382a'); // handle
    px(cx + 6, 4 + bob + swing, 4, 6, '#9da6ab'); // blade
    px(cx + 9, 4 + bob + swing, 1, 6, bloodBright); // bloody edge
    // Hunched gaunt head with matted dark hair & wide feral eyes
    drawShadedEllipse(px, cx + 1, 7.8 + bob, 4.1, 4.3, skin, skinDark, '#8b999e');
    px(cx - 3, 3 + bob, 7, 2, '#1f1b1d');
    px(cx - 2, 5 + bob, 1, 2, '#1f1b1d');
    px(cx - 1, 7 + bob, 1, 1, '#fff08a');
    px(cx + 2, 7 + bob, 1, 1, '#fff08a');
    px(cx - 1, 9 + bob, 4, 2, '#3b1114');
    px(cx, 9 + bob, 1, 1, bone);
    px(cx + 2, 9 + bob, 1, 1, bone);
    return finalizeSpriteOutline(c, '#14101a', flash);
  }

  if (kind === 'spitter') {
    // Toxic Spitter: distended glowing acid-green throat sac, chemical-stained torn shirt, bile hands
    const skin = '#6c8754';
    const skinDark = '#445733';
    const acid = '#89e84a';
    const acidBright = '#d9ff8a';
    drawNaturalLegs('#2e3633', '#1f2422', '#17191a');
    // Hunched chemical-soaked shirt
    px(cx - 4, 12 + bob, 8, 9, '#4c5459');
    px(cx - 3, 13 + bob, 6, 7, '#646e75');
    px(cx - 2, 15 + bob, 3, 4, acid);
    px(cx - 1, 16 + bob, 1, 2, acidBright);
    px(cx + 1, 18 + bob, 2, 2, acid);
    // Glowing shoulder pustule
    px(cx - 5, 11 + bob, 2, 2, acid);
    px(cx - 5, 11 + bob, 1, 1, acidBright);
    // Back arm dripping bile
    px(cx - 6, 14 + bob - swing, 2, 5, skinDark);
    px(cx - 6, 19 + bob - swing, 2, 2, acid);
    // Front reaching arm glowing with acid
    px(cx + 4, 13 + bob + swing, 4, 2, skin);
    px(cx + 7, 13 + bob + swing, 3, 2, acid);
    px(cx + 9, 14 + bob + swing, 1, 2, acidBright);
    // Head with unhinged acid jaw & glowing swollen throat sac
    drawShadedEllipse(px, cx, 7.3 + bob, 4.2, 4.3, skin, skinDark, '#8bab6d');
    px(cx - 3, 3 + bob, 6, 2, '#282e24');
    px(cx - 2, 6 + bob, 1, 1, acidBright);
    px(cx + 1, 6 + bob, 1, 1, acidBright);
    // Distended glowing throat sac
    drawShadedEllipse(px, cx + 1, 11.2 + bob, 2.8, 2.3, acid, '#4d9128', acidBright);
    px(cx - 1, 8 + bob, 4, 2, '#284018');
    px(cx, 9 + bob, 2, 2, acidBright);
    return finalizeSpriteOutline(c, '#14101a', flash);
  }

  // Screamer / Banshee: emaciated silhouette, wide unhinged screaming mouth, frayed dark shawl, wispy hair
  const skin = '#8c8a91';
  const skinDark = '#5c5a63';
  drawNaturalLegs('#2e2b33', '#1e1c21', '#18161a');
  // Torn dark shawl / tattered long dress
  px(cx - 4, 12 + bob, 8, 11, '#3b2c38');
  px(cx - 3, 13 + bob, 6, 9, '#574052');
  px(cx - 4, 21 + bob, 2, 2, '#2e222b');
  px(cx + 2, 22 + bob, 2, 2, '#2e222b');
  px(cx - 1, 14 + bob, 2, 5, blood);
  // Thin pale arms flung outward shrieking
  px(cx - 7, 11 + bob - swing, 3, 2, skinDark);
  px(cx - 8, 10 + bob - swing, 2, 3, skin);
  px(cx + 4, 11 + bob + swing, 4, 2, skin);
  px(cx + 7, 9 + bob + swing, 2, 3, skin);
  // Pale head + windswept dark hair + gaping black-red screaming mouth
  drawShadedEllipse(px, cx, 7.2 + bob, 4.1, 4.4, skin, skinDark, '#b0adb5');
  px(cx - 5, 3 + bob, 9, 4, '#1e1921');
  px(cx - 6, 6 + bob, 2, 6, '#1e1921');
  px(cx + 4, 5 + bob, 2, 5, '#1e1921');
  px(cx - 2, 6 + bob, 1, 1, '#fff0b3');
  px(cx + 1, 6 + bob, 1, 1, '#fff0b3');
  px(cx - 1, 8 + bob, 3, 4, '#290a10');
  px(cx, 8 + bob, 1, 1, bone);
  px(cx, 11 + bob, 1, 1, bloodBright);
  return finalizeSpriteOutline(c, '#14101a', flash);
}

function makeImage1Pair(kind: 'brute' | 'riot' | 'stalker' | 'spitter' | 'screamer' | 'boomer'): SpritePair {
  return {
    frames: [
      bakeImage1ArchetypeFrame(kind, 0, false),
      bakeImage1ArchetypeFrame(kind, 1, false),
      bakeImage1ArchetypeFrame(kind, 2, false),
      bakeImage1ArchetypeFrame(kind, 3, false),
    ],
    flashFrames: [
      bakeImage1ArchetypeFrame(kind, 0, true),
      bakeImage1ArchetypeFrame(kind, 1, true),
      bakeImage1ArchetypeFrame(kind, 2, true),
      bakeImage1ArchetypeFrame(kind, 3, true),
    ],
  };
}

function bakeZombieOutfitFrame(
  archetype: 'shambler' | 'runner',
  outfit: ZombieOutfit,
  frameIdx: 0 | 1 | 2 | 3,
  flash: boolean
): HTMLCanvasElement {
  const s = OUTFIT_STYLES[outfit];
  // Detailed 24x32 exact 3:4 proportions matching engine drawW=30, drawH=40 with zero stretching
  const [c, ctx] = createCanvas(24, 32);
  const px = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };

  const blood = '#9e1f28';
  const bloodBright = '#c73038';
  const isRunner = archetype === 'runner';
  const cx = isRunner ? 12 : 11;
  const lean = isRunner ? 1 : 0;
  const bobY = isRunner
    ? frameIdx === 1 || frameIdx === 3
      ? -1
      : 0
    : frameIdx === 2
      ? 1
      : 0;
  const headX = cx + lean;
  const headY = (isRunner ? 7.6 : 7.0) + bobY;
  const torsoTop = 12 + bobY;

  // Backpack or drainage air-tank behind torso
  if (s.backpack) {
    px(cx - 6, torsoTop + 1, 3, 7, '#5c3f28');
    px(cx - 5, torsoTop + 2, 1, 5, '#7a5436');
  } else if (outfit === 'hazmat') {
    px(cx - 6, torsoTop + 1, 3, 6, '#505a61');
    px(cx - 5, torsoTop + 2, 1, 4, '#7d8a94');
  }

  // Natural 4-frame articulated legs with knee shade & boots
  let lOff = 0;
  let rOff = 0;
  let lLift = 0;
  let rLift = 0;
  if (isRunner) {
    if (frameIdx === 0) {
      lOff = -3;
      rOff = 3;
      lLift = 1;
    } else if (frameIdx === 1) {
      lOff = -1;
      rOff = 1;
      rLift = 1;
    } else if (frameIdx === 2) {
      lOff = 3;
      rOff = -3;
      rLift = 1;
    } else {
      lOff = 1;
      rOff = -1;
      lLift = 1;
    }
  } else {
    if (frameIdx === 0) {
      lOff = -2;
      rOff = 2;
    } else if (frameIdx === 1) {
      lOff = -1;
      rOff = 1;
      rLift = 1;
    } else if (frameIdx === 2) {
      lOff = 2;
      rOff = -1;
    } else {
      lOff = 0;
      rOff = 2;
      lLift = 1;
    }
  }

  // Back leg (darker for depth separation)
  px(cx - 3 + lOff, torsoTop + 8, 3, 7 - lLift, '#22242c');
  px(cx - 3 + lOff, torsoTop + 15 - lLift, 4, 2, s.boot);

  // Front leg with subtle thigh highlight
  px(cx + 1 + rOff, torsoTop + 8, 3, 7 - rLift, s.pants);
  px(cx + 3 + rOff, torsoTop + 8, 1, 6 - rLift, '#22242c');
  px(cx + 1 + rOff, torsoTop + 15 - rLift, 4, 2, s.boot);

  // Back swinging arm (darker/occluded)
  const armBob = frameIdx === 0 || frameIdx === 3 ? 0 : 1;
  px(cx - 5, torsoTop + 2 + armBob, 2, 4, s.coatDark);
  px(cx - 6, torsoTop + 5 + armBob, 2, 3, s.skinDark);

  // Natural tapered torso with curved shoulders & tattered hem
  px(cx - 4, torsoTop, 9, 2, s.coat);
  px(cx - 4, torsoTop + 2, 8, 5, s.coat);
  px(cx - 3, torsoTop + 7, 7, 2, s.coatDark);
  // Subtle directional shading (right/underside dark)
  px(cx + 3, torsoTop + 1, 2, 6, s.coatDark);
  px(cx - 4, torsoTop + 1, 1, 5, s.coatDark);
  // Neck connecting head to torso
  px(cx - 1 + lean, torsoTop - 1, 3, 2, s.skinDark);

  // Outfit-specific authentic details
  if (outfit === 'worker') {
    px(cx - 2, torsoTop, 1, 8, '#dce3e8');
    px(cx + 2, torsoTop, 1, 8, '#dce3e8');
    px(cx - 4, torsoTop + 5, 8, 1, '#dce3e8');
  } else if (outfit === 'businessman' && s.tie) {
    px(cx - 1, torsoTop, 3, 2, s.trim ?? '#e0e3e8');
    px(cx, torsoTop + 1, 1, 6, s.tie);
    px(cx - 3, torsoTop + 4, 2, 2, blood);
  } else if (outfit === 'police') {
    if (s.badge) px(cx + 1, torsoTop + 2, 2, 2, s.badge);
    px(cx - 4, torsoTop + 6, 8, 1, '#161a24');
    px(cx - 1, torsoTop + 6, 2, 1, '#b5bfd1');
  } else if (outfit === 'medic') {
    px(cx - 1, torsoTop, 3, 7, '#3d636e');
    px(cx, torsoTop + 2, 2, 3, blood);
    px(cx - 2, torsoTop + 5, 2, 2, bloodBright);
  } else if (outfit === 'chef') {
    px(cx - 2, torsoTop + 1, 5, 7, '#d4cfc5');
    px(cx - 1, torsoTop + 3, 3, 3, blood);
  } else if (outfit === 'firefighter') {
    px(cx - 4, torsoTop + 4, 8, 1, '#a8b559');
    px(cx, torsoTop, 1, 7, '#222026');
  } else if (outfit === 'hazmat') {
    px(cx - 4, torsoTop + 4, 8, 1, '#d6dce0');
    px(cx - 2, torsoTop + 2, 2, 2, blood);
  } else if (outfit === 'punk') {
    px(cx - 2, torsoTop + 1, 4, 5, '#2b2429');
    px(cx - 1, torsoTop + 3, 2, 2, blood);
  } else {
    px(cx - 1, torsoTop + 2, 2, 3, blood);
    if (s.trim) px(cx - 3, torsoTop + 6, 4, 1, s.trim);
  }

  // Front reaching bent zombie arm with clawed hand
  const reach = isRunner ? 4 : 3;
  px(cx + 4, torsoTop + 1 - armBob, 2, 2, s.coat);
  px(cx + 5, torsoTop + 2 - armBob, reach, 2, s.skin);
  px(cx + 5 + reach, torsoTop + 2 - armBob, 1, 2, blood);

  // Organic rounded zombie head with brow, sunken glowing eye, open jaw & blood
  drawShadedEllipse(px, headX, headY, 4.1, 4.3, s.skin, s.skinDark);
  // Subtle forehead highlight for 2D volume
  px(headX - 2, headY - 3, 3, 1, s.skin);
  // Deep sunken eyes
  px(headX - 2, headY, 2, 1, '#1a1c1a');
  px(headX + 1, headY, 2, 1, '#1a1c1a');
  px(headX - 1, headY, 1, 1, s.eye);
  px(headX + 2, headY, 1, 1, s.eye);
  // Gaunt open jaw & teeth
  px(headX - 1, headY + 2, 3, 2, '#381014');
  px(headX, headY + 2, 1, 1, '#dfd9cc');
  px(headX + 1, headY + 3, 2, 2, blood);

  // Natural hair or fitted headgear
  if (s.hat) {
    px(headX - 4, headY - 4, 9, 2, s.hat);
    px(headX - 4, headY - 2, 10, 1, s.hatDark ?? s.hat);
    if (s.hatAccent) px(headX + 1, headY - 4, 2, 2, s.hatAccent);
  } else {
    px(headX - 4, headY - 4, 8, 2, s.hair);
    px(headX - 4, headY - 2, 2, 3, s.hair);
    px(headX + 3, headY - 3, 1, 2, s.hair);
  }

  return finalizeSpriteOutline(c, '#15101b', flash);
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
      runner: zombieOutfits.firefighter.runner,
      brute: makeImage1Pair('brute'),
      riot: makeImage1Pair('riot'),
      stalker: makeImage1Pair('stalker'),
      spitter: makeImage1Pair('spitter'),
      screamer: makeImage1Pair('screamer'),
      boomer: makeImage1Pair('boomer'),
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
