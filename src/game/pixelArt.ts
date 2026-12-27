import type {
  EnemyKind,
  LampNode,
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

// Survivor (16x16, crisp 4-frame walk cycle: Left Stride -> Pass -> Right Stride -> Pass)
const SURVIVOR_PALETTE: Record<string, string> = {
  o: '#12151e',
  h: '#4e3528',
  H: '#6b4936',
  s: '#ecc4a0',
  S: '#d2a27d',
  t: '#45c4b0',
  T: '#2a8f82',
  c: '#41506b',
  C: '#2b3549',
  p: '#323c52',
  b: '#2b2421',
  g: '#d9a441',
};

const CLASS_SURVIVOR_PALETTES: Record<SurvivorClassId, Record<string, string>> = {
  vanguard: SURVIVOR_PALETTE,
  recon: {
    ...SURVIVOR_PALETTE,
    t: '#f5b841', // amber scarf
    T: '#b87a1a',
    c: '#4c5742', // olive scout jacket
    C: '#323b2c',
    p: '#3a3f4a',
    g: '#7ce8da', // tactical goggles glint
  },
  pyro: {
    ...SURVIVOR_PALETTE,
    t: '#ff6448', // crimson scarf
    T: '#b52f20',
    c: '#59292b', // heavy ember-proof coat
    C: '#38191b',
    p: '#2f2933',
    g: '#ffd166', // brass tank buckles
  },
};

const SURVIVOR_F1 = [
  '.....oooooo.....',
  '....oHHhhHho....',
  '...oHhhsssHho...',
  '...ohhsssssho...',
  '...oHhsSSssho...',
  '..oottttttttoo..',
  '.oTTttccccTTbbo.',
  '.oCccgcccgccCbo.',
  '.oCcCCCCCCccCoo.',
  '..oCppppppppCo..',
  '.ooppCo..oCppo..',
  '.obboo....obbo..',
  '..ooo......ooo..',
];

const SURVIVOR_F2 = [
  '................',
  '.....oooooo.....',
  '....oHHhhHho....',
  '...oHhhsssHho...',
  '...ohhsssssho...',
  '...oHhsSSssho...',
  '..oottttttttoo..',
  '.oTTttccccTToo..',
  '.oCccgcccgccCoo.',
  '.oCcCCCCCCccCbo.',
  '..oCppppppppCo..',
  '...ooCCppCCoo...',
  '...obbo..obbo...',
  '....oo....oo....',
];

const SURVIVOR_F3 = [
  '.....oooooo.....',
  '....oHHhhHho....',
  '...oHhhsssHho...',
  '...ohhsssssho...',
  '...oHhsSSssho...',
  '..oottttttttoo..',
  '.oTTttccccTTbbo.',
  '.oCccgcccgccCbo.',
  '.oCcCCCCCCccCoo.',
  '..oCppppppppCo..',
  '..oCppo..oppCo..',
  '..obbo....obboo.',
  '..ooo......ooo..',
];

const SURVIVOR_F4 = [
  '................',
  '.....oooooo.....',
  '....oHHhhHho....',
  '...oHhhsssHho...',
  '...ohhsssssho...',
  '...oHhsSSssho...',
  '.ooTttttttttoo..',
  '.oTTttccccTToo..',
  '.oCccgcccgccCoo.',
  '.oCcCCCCCCccCbo.',
  '..oCppppppppCo..',
  '...ooCCppCCoo...',
  '...obbo..obbo...',
  '....oo....oo....',
];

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

const WEAPON_MATRICES: Record<WeaponId, { rows: string[]; pal: Record<string, string>; muzzleX: number }> = {
  pistol: {
    rows: ['.ooooooo', 'oSSSSSSo', 'oBBooBB.', '.oo.....'],
    pal: { o: '#11141c', S: '#9ba5b8', B: '#4e5566' },
    muzzleX: 8,
  },
  shotgun: {
    rows: ['..oooooooooooooo', 'ooWWBBBBSSSSSSSSo', 'oWWWBBBBBBoooo..', '.oo..oooo.......'],
    pal: { o: '#11141c', W: '#8a5233', B: '#474f63', S: '#adb8cb' },
    muzzleX: 16,
  },
  smg: {
    rows: ['..ooooooooooo', 'ooBBBBSSBBBBo', 'oBBBBooBoBB..', '.oo...oo.....'],
    pal: { o: '#11141c', B: '#3b4254', S: '#8b95ab' },
    muzzleX: 13,
  },
  scatter: {
    rows: ['.oooooooooooo', 'oWWBBBBSSSooo', 'oWWBBBBSSSooo', '.oo.ooooo....'],
    pal: { o: '#11141c', W: '#994e34', B: '#3c4352', S: '#c2cbd9' },
    muzzleX: 13,
  },
  rail: {
    rows: ['..oooooooooooooooo', 'ooBBBTTSSSSTTTSSSo', 'oBBBBTTTTTTTToooo.', '.oo..oooooooo.....'],
    pal: { o: '#11141c', B: '#313b4f', S: '#b2c2d9', T: '#45c4b0' },
    muzzleX: 18,
  },
  flamer: {
    rows: ['..ooooooooooooo', 'ooAAABBBBBSSSo.', 'oAAAABBBBBSSSoo', '.ooo.ooooo.....'],
    pal: { o: '#11141c', A: '#d45a3b', B: '#454c5e', S: '#b8c0cf' },
    muzzleX: 15,
  },
  crossbow: {
    rows: ['........oo.....', '..ooooWWSSoooo.', 'ooWWBBBBSSSWWWo', '.oo...ooSSoooo.', '........oo.....'],
    pal: { o: '#14110e', W: '#8f6239', B: '#4a433d', S: '#c2ccb8' },
    muzzleX: 15,
  },
  tesla: {
    rows: ['..ooooooooooooo..', 'ooBBBCCWWCCSSCCo.', 'oBBBBCCWWCCSSCCo.', '.oo..oo..oo......'],
    pal: { o: '#0e141c', B: '#353e52', C: '#4bb8e8', W: '#d9f6ff', S: '#9bb2c7' },
    muzzleX: 17,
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
  const [c, ctx] = createCanvas(16, 16);
  const px = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = flash ? '#fff9eb' : color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };

  const outline = '#12151d';
  const isRunner = archetype === 'runner';
  // Distinct 4-frame bob & stride geometry
  const bobY = isRunner
    ? frameIdx === 1 || frameIdx === 3
      ? -1
      : 0
    : frameIdx === 2
      ? 1
      : 0;
  const headX = isRunner ? 5 : 4;
  const headY = (isRunner ? 3 : 2) + bobY;
  const torsoX = isRunner ? 4 : 4;
  const torsoY = headY + 5;

  // Backpack behind torso for hiker
  if (s.backpack) {
    px(torsoX - 2, torsoY, 3, 5, outline);
    px(torsoX - 1, torsoY + 1, 2, 3, '#7a5236');
  }

  // Legs (4 distinct stride positions)
  let lx = 5;
  let ly = torsoY + 5;
  let rx = 8;
  let ry = torsoY + 5;
  if (isRunner) {
    if (frameIdx === 0) {
      lx = 3;
      rx = 10;
    } else if (frameIdx === 1) {
      lx = 5;
      ry -= 1;
      rx = 8;
    } else if (frameIdx === 2) {
      lx = 10;
      rx = 3;
    } else {
      lx = 8;
      ly -= 1;
      rx = 5;
    }
  } else {
    if (frameIdx === 0) {
      lx = 4;
      rx = 9;
    } else if (frameIdx === 1) {
      lx = 5;
      rx = 8;
      ry -= 1;
    } else if (frameIdx === 2) {
      lx = 8;
      rx = 5;
    } else {
      lx = 6;
      rx = 8;
      ly -= 1;
    }
  }
  // Draw legs + boots
  px(lx, ly - 1, 3, 3, outline);
  px(lx + 1, ly - 1, 1, 2, s.pants);
  px(lx, ly + 1, 3, 1, s.boot);

  px(rx, ry - 1, 3, 3, outline);
  px(rx + 1, ry - 1, 1, 2, s.pants);
  px(rx, ry + 1, 3, 1, s.boot);

  // Torso outline + fill
  px(torsoX - 1, torsoY - 1, 8, 6, outline);
  px(torsoX, torsoY, 6, 4, s.coat);
  px(torsoX, torsoY + 3, 6, 1, s.coatDark);

  // Outfit-specific torso accents
  if (outfit === 'worker') {
    px(torsoX + 1, torsoY, 1, 4, '#dfe6ee');
    px(torsoX + 4, torsoY, 1, 4, '#dfe6ee');
    px(torsoX, torsoY + 2, 6, 1, '#dfe6ee');
  } else if (outfit === 'businessman' && s.tie) {
    px(torsoX + 2, torsoY, 2, 1, s.trim ?? '#e5e9f0');
    px(torsoX + 2, torsoY + 1, 2, 3, s.tie);
  } else if (outfit === 'police') {
    if (s.badge) px(torsoX + 4, torsoY + 1, 1, 1, s.badge);
    px(torsoX, torsoY + 3, 6, 1, '#181c24');
    px(torsoX + 2, torsoY + 3, 2, 1, '#c9d1df');
  } else if (outfit === 'medic' && s.cross) {
    px(torsoX + 2, torsoY, 2, 3, '#e04f3e');
    px(torsoX + 1, torsoY + 1, 4, 1, '#e04f3e');
  } else if (outfit === 'chef') {
    px(torsoX + 1, torsoY + 1, 1, 1, '#2c303b');
    px(torsoX + 4, torsoY + 1, 1, 1, '#2c303b');
    px(torsoX + 1, torsoY + 2, 1, 1, '#2c303b');
    px(torsoX + 4, torsoY + 2, 1, 1, '#2c303b');
  } else if (outfit === 'firefighter') {
    px(torsoX, torsoY + 1, 6, 1, s.trim ?? '#c9e84a');
    px(torsoX, torsoY + 3, 6, 1, s.trim ?? '#c9e84a');
  } else if (outfit === 'punk') {
    px(torsoX + 1, torsoY, 1, 1, '#cfd6e4');
    px(torsoX + 4, torsoY, 1, 1, '#cfd6e4');
    px(torsoX + 1, torsoY + 2, 4, 1, '#1a1621');
  } else if (s.trim) {
    px(torsoX + 2, torsoY + 1, 2, 2, s.trim);
  }

  // Reaching arms (alternating pump/lurch across 4 frames!)
  const armTopY = torsoY + (frameIdx === 0 || frameIdx === 3 ? 0 : 1);
  const armBotY = torsoY + (frameIdx === 0 || frameIdx === 3 ? 2 : 1);
  const armLen = isRunner ? 4 : 3;
  // Back arm
  px(torsoX - 2, armBotY, 2, 2, outline);
  px(torsoX - 1, armBotY, 1, 1, s.coatDark);
  // Front reaching zombie arm
  px(torsoX + 6, armTopY - 1, armLen + 1, 3, outline);
  px(torsoX + 6, armTopY, armLen - 1, 1, s.coat);
  px(torsoX + 6 + armLen - 1, armTopY, 1, 1, s.visor ? '#1c2026' : s.skin);

  // Head
  px(headX - 1, headY - 1, 8, 6, outline);
  px(headX, headY, 6, 4, s.skin);
  px(headX, headY + 3, 6, 1, s.skinDark);

  if (s.visor) {
    // Hazmat dark face visor + glowing eyes inside
    px(headX + 1, headY + 1, 5, 2, '#18212b');
    px(headX + 2, headY + 1, 1, 1, s.eye);
    px(headX + 4, headY + 1, 1, 1, s.eye);
  } else {
    px(headX + 2, headY + 2, 1, 1, s.eye);
    px(headX + 5, headY + 2, 1, 1, s.eye);
  }

  // Hair / Hat / Helmet
  if (s.mohawk) {
    px(headX + 1, headY - 3, 4, 2, outline);
    px(headX + 2, headY - 2, 2, 2, s.hair);
    px(headX + 1, headY - 1, 1, 1, s.hair);
    px(headX + 4, headY - 1, 1, 1, s.hair);
  } else if (s.hat) {
    if (s.tallHat) {
      // Chef toque
      px(headX - 1, headY - 4, 8, 4, outline);
      px(headX, headY - 3, 6, 3, s.hat);
      px(headX, headY - 1, 6, 1, s.hatDark ?? s.hat);
    } else {
      // Helmet / peaked cap / beanie / hard hat
      px(headX - 1, headY - 2, 8, 3, outline);
      px(headX, headY - 1, 6, 2, s.hat);
      px(headX, headY, 7, 1, s.hatDark ?? s.hat);
      if (s.hatAccent) px(headX + 3, headY - 1, 2, 1, s.hatAccent);
    }
  } else {
    px(headX, headY, 6, 1, s.hair);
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

  const buildSurvivorPair = (pal: Record<string, string>): SpritePair => ({
    frames: [
      bakeMatrix(SURVIVOR_F1, pal, false),
      bakeMatrix(SURVIVOR_F2, pal, false),
      bakeMatrix(SURVIVOR_F3, pal, false),
      bakeMatrix(SURVIVOR_F4, pal, false),
    ],
    flashFrames: [
      bakeMatrix(SURVIVOR_F1, pal, true),
      bakeMatrix(SURVIVOR_F2, pal, true),
      bakeMatrix(SURVIVOR_F3, pal, true),
      bakeMatrix(SURVIVOR_F4, pal, true),
    ],
  });

  const survivorByClass: Record<SurvivorClassId, SpritePair> = {
    vanguard: buildSurvivorPair(CLASS_SURVIVOR_PALETTES.vanguard),
    recon: buildSurvivorPair(CLASS_SURVIVOR_PALETTES.recon),
    pyro: buildSurvivorPair(CLASS_SURVIVOR_PALETTES.pyro),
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
