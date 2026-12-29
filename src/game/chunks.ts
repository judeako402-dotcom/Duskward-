import { ARENA_H, ARENA_W, WALL_T } from './pixelArt';
import type { LampNode, MapId, RectObstacle } from './types';

export const CHUNK_W = ARENA_W; // 1248
export const CHUNK_H = ARENA_H; // 800
export const CHUNK_WALL_T = WALL_T; // 40

// Wide open road crossings connecting every chunk to all 4 neighbors
export const CHUNK_ARCH_H_HALF = 122; // 244px tall east/west road
export const CHUNK_ARCH_V_HALF = 140; // 280px wide north/south road

// Decal canvas downscale factor (312x200 per chunk -> blazing fast single blit!)
export const DECAL_SCALE = 0.25;
export const DECAL_W = Math.round(CHUNK_W * DECAL_SCALE);
export const DECAL_H = Math.round(CHUNK_H * DECAL_SCALE);

const MAX_CHUNK_CANVASES = 12;
const MAX_DECAL_CANVASES = 36;

export interface ChunkLampNode extends LampNode {
  id: string;
}

export interface ChunkBarricadeSpec {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ChunkGraveSpec {
  id: string;
  x: number;
  y: number;
}

export interface ChunkStashSpec {
  id: string;
  biome: MapId;
  x: number;
  y: number;
}

export interface CoverZone {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'awning' | 'canopy' | 'tunnel' | 'roof';
}

export interface DecorProp {
  kind:
    | 'tree_sm'
    | 'tree_md'
    | 'tree_lg'
    | 'bush'
    | 'trashbag'
    | 'cone'
    | 'sawhorse'
    | 'tires'
    | 'box'
    | 'debris'
    | 'ladder'
    | 'sidewalk_patch';
  x: number;
  y: number;
  w: number;
  h: number;
  seed: number;
}

export interface InteriorZone {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'storefront' | 'chapel' | 'booth' | 'penthouse' | 'container';
  roofColor: string;
  trimColor: string;
  signText: string;
  signColor: string;
  signSeed: number;
}

export interface ChunkLockerSpot {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'locker' | 'shelf' | 'rubble';
}

export interface ChunkData {
  key: string;
  cx: number;
  cy: number;
  originX: number;
  originY: number;
  biome: MapId;
  obstacles: RectObstacle[];
  borderWalls: RectObstacle[];
  lamps: ChunkLampNode[];
  propSpots: Array<{ x: number; y: number }>;
  barricades: ChunkBarricadeSpec[];
  graveSpots: ChunkGraveSpec[];
  stashSpot: ChunkStashSpec | null;
  coverZones: CoverZone[];
  interiorZones: InteriorZone[];
  lockerSpots: ChunkLockerSpot[];
  decor: DecorProp[];
  hasFountain: boolean;
  hasSubwayTrack: boolean;
}

const BIOMES: MapId[] = ['square', 'cemetery', 'subway', 'rooftop'];

export function getChunkKey(cx: number, cy: number): string {
  return `${cx},${cy}`;
}

export function worldToChunkCoords(wx: number, wy: number): { cx: number; cy: number } {
  return {
    cx: Math.floor(wx / CHUNK_W),
    cy: Math.floor(wy / CHUNK_H),
  };
}

function hash2i(seed: number, x: number, y: number): number {
  let h = (seed ^ Math.imul(x, 374761393) ^ Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = h ^ (h >>> 16);
  return h >>> 0;
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Deterministic regional biome lookup using macro-cell Voronoi/domain warping.
 * Creates large, far-apart, randomized biome zones every run so players travel across
 * broad stretches of Town Square, Cemetery, Subway, and Rooftop seamlessly.
 */
export function getChunkBiome(worldSeed: number, cx: number, cy: number, biasPool?: readonly MapId[]): MapId {
  const regionScale = 3; // ~3x3 chunks per biome region (3744x2400px!)
  const rx = Math.floor(cx / regionScale);
  const ry = Math.floor(cy / regionScale);

  const pool: readonly MapId[] = biasPool && biasPool.length > 0 ? biasPool : BIOMES;

  let bestDist = Infinity;
  let bestBiome: MapId = pool[0];

  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const nrx = rx + dx;
      const nry = ry + dy;
      const h = hash2i(worldSeed + 911, nrx, nry);
      const px = (nrx + 0.15 + ((h & 0xff) / 255) * 0.7) * regionScale;
      const py = (nry + 0.15 + (((h >>> 8) & 0xff) / 255) * 0.7) * regionScale;
      const dist = (cx + 0.5 - px) * (cx + 0.5 - px) + (cy + 0.5 - py) * (cy + 0.5 - py);
      if (dist < bestDist) {
        bestDist = dist;
        if (biasPool && biasPool.length > 0) {
          // Strictly stay inside the regional pool and weight primaryBiome (index 0) ~60%
          if (biasPool.length === 1 || (h & 0x7) < 5) {
            bestBiome = biasPool[0];
          } else {
            const secIdx = 1 + (((h >>> 16) + Math.abs(nrx * 3 + nry * 5)) % (biasPool.length - 1));
            bestBiome = biasPool[secIdx];
          }
        } else {
          const bi = ((h >>> 16) + Math.abs(nrx * 3 + nry * 5)) % BIOMES.length;
          bestBiome = BIOMES[bi];
        }
      }
    }
  }
  return bestBiome;
}

function buildBorderWalls(_originX: number, _originY: number, _key: string): RectObstacle[] {
  // Open seamless map inspired by Image 2: remove solid perimeter walls where zombies get stuck!
  return [];
}

function overlapsRoadCorridor(x: number, y: number, w: number, h: number, pad = 32): boolean {
  const midX = CHUNK_W / 2;
  const midY = CHUNK_H / 2;
  const hitsHorizRoad = y < midY + CHUNK_ARCH_H_HALF * 0.72 + pad && y + h > midY - CHUNK_ARCH_H_HALF * 0.72 - pad;
  const hitsVertRoad = x < midX + CHUNK_ARCH_V_HALF * 0.72 + pad && x + w > midX - CHUNK_ARCH_V_HALF * 0.72 - pad;
  return hitsHorizRoad || hitsVertRoad;
}

function rectsOverlap(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number,
  pad = 12
): boolean {
  return ax < bx + bw + pad && ax + aw > bx - pad && ay < by + bh + pad && ay + ah > by - pad;
}

export function generateChunkData(worldSeed: number, cx: number, cy: number, biasPool?: readonly MapId[]): ChunkData {
  const key = getChunkKey(cx, cy);
  const originX = cx * CHUNK_W;
  const originY = cy * CHUNK_H;
  const biome = getChunkBiome(worldSeed, cx, cy, biasPool);
  const seed = hash2i(worldSeed, cx, cy);
  const rand = seededRand(seed);

  const isHomeChunk = cx === 0 && cy === 0;
  const obstacles: RectObstacle[] = [];
  const lamps: ChunkLampNode[] = [];
  const propSpots: Array<{ x: number; y: number }> = [];
  const barricades: ChunkBarricadeSpec[] = [];
  const graveSpots: ChunkGraveSpec[] = [];
  const coverZones: CoverZone[] = [];
  const interiorZones: InteriorZone[] = [];
  const lockerSpots: ChunkLockerSpot[] = [];
  const decor: DecorProp[] = [];

  const SQUARE_SIGNS: Array<[string, string]> = [
    ['MART', '#f0c858'],
    ['PHARM', '#58c9b9'],
    ['DINER', '#f0715a'],
    ['PAWN', '#e8a84a'],
    ['GEAR', '#8ce04f'],
    ['CAFE', '#f2b880'],
  ];
  const CEMETERY_SIGNS: Array<[string, string]> = [
    ['CHAPEL', '#8cd4c8'],
    ['CRYPT', '#a8b8c8'],
    ['TOMB', '#c8a87a'],
    ['MEMORIAL', '#9ec4d4'],
  ];
  const SUBWAY_SIGNS: Array<[string, string]> = [
    ['TICKETS', '#f0c858'],
    ['METRO', '#58c9b9'],
    ['MAINT', '#e88b4a'],
    ['EXIT', '#6bd17b'],
  ];
  const ROOFTOP_SIGNS: Array<[string, string]> = [
    ['RADIO', '#58c9b9'],
    ['HVAC', '#e8a84a'],
    ['SHED', '#f0715a'],
    ['TOWER', '#c8b8f0'],
  ];

  const pushInteriorLockers = (ix: number, iy: number, iw: number, baseId: string) => {
    const rollContainerKind = (): ChunkLockerSpot['kind'] => {
      const roll = rand();
      return roll < 0.24 ? 'rubble' : roll < 0.61 ? 'locker' : 'shelf';
    };
    const count = iw >= 140 ? 2 : 1;
    if (count === 2) {
      lockerSpots.push({
        id: `${baseId}:lk0`,
        x: originX + ix + 14,
        y: originY + iy + 24,
        w: 28,
        h: 16,
        kind: rollContainerKind(),
      });
      lockerSpots.push({
        id: `${baseId}:lk1`,
        x: originX + ix + iw - 42,
        y: originY + iy + 24,
        w: 28,
        h: 16,
        kind: rollContainerKind(),
      });
    } else {
      lockerSpots.push({
        id: `${baseId}:lk0`,
        x: originX + ix + Math.round(iw / 2) - 14,
        y: originY + iy + 24,
        w: 28,
        h: 16,
        kind: rollContainerKind(),
      });
    }
  };

  // Spawn central stone fountain on non-home square chunks so the opening lot stays unobstructed
  const hasFountain = biome === 'square' && !isHomeChunk && rand() < 0.35;
  const hasSubwayTrack = biome === 'subway';

  // Helper to check collision against existing local obstacles
  const canPlaceLocal = (lx: number, ly: number, w: number, h: number, pad = 22): boolean => {
    if (lx < CHUNK_WALL_T + 18 || ly < CHUNK_WALL_T + 18 || lx + w > CHUNK_W - CHUNK_WALL_T - 18 || ly + h > CHUNK_H - CHUNK_WALL_T - 18) {
      return false;
    }
    if (overlapsRoadCorridor(lx, ly, w, h, 26)) return false;
    for (const o of obstacles) {
      if (rectsOverlap(lx, ly, w, h, o.x - originX, o.y - originY, o.w, o.h, pad)) return false;
    }
    return true;
  };

  // Centerpiece landmark (keeping wide sightlines and clear road crossings)
  if (biome === 'square' && hasFountain) {
    obstacles.push({
      id: `${key}:fountain`,
      kind: 'fountain',
      x: originX + CHUNK_W / 2 - 48,
      y: originY + CHUNK_H / 2 - 48,
      w: 96,
      h: 96,
      blocksBullets: true,
    });
  } else if (biome === 'cemetery' && rand() < 0.72) {
    const ox = CHUNK_W / 2 - 48;
    const oy = CHUNK_H / 2 - 38;
    obstacles.push({
      id: `${key}:crypt-c`,
      kind: 'crypt',
      x: originX + ox,
      y: originY + oy,
      w: 96,
      h: 72,
      blocksBullets: true,
    });
    coverZones.push({ x: originX + ox - 20, y: originY + oy - 12, w: 136, h: 112, kind: 'roof' });
  } else if (biome === 'rooftop' && rand() < 0.75) {
    const ox = CHUNK_W / 2 - 62;
    const oy = CHUNK_H / 2 - 36;
    obstacles.push({
      id: `${key}:sky-c`,
      kind: 'skylight',
      x: originX + ox,
      y: originY + oy,
      w: 124,
      h: 72,
      blocksBullets: true,
    });
    coverZones.push({ x: originX + ox - 16, y: originY + oy - 10, w: 156, h: 100, kind: 'roof' });
  }

  // Subway platform overhead tunnel shelters (clear of track pit)
  if (biome === 'subway') {
    coverZones.push({
      x: originX + 120,
      y: originY + CHUNK_WALL_T + 14,
      w: 310,
      h: 124,
      kind: 'tunnel',
    });
    coverZones.push({
      x: originX + CHUNK_W - 430,
      y: originY + CHUNK_H - CHUNK_WALL_T - 138,
      w: 310,
      h: 124,
      kind: 'tunnel',
    });
    // Platform ladders reaching down into the track pit
    decor.push({ kind: 'ladder', x: 240, y: CHUNK_H / 2 - 86, w: 20, h: 72, seed: seed + 11 });
    decor.push({ kind: 'ladder', x: CHUNK_W - 260, y: CHUNK_H / 2 + 14, w: 20, h: 72, seed: seed + 12 });
  }

  // Balanced Quadrant Structures & Urban Props (Image 1 inspired!)
  const quadOffsets = [
    { x: 96, y: 78, w: 360, h: 215 },
    { x: CHUNK_W - 456, y: 78, w: 360, h: 215 },
    { x: 96, y: CHUNK_H - 293, w: 360, h: 215 },
    { x: CHUNK_W - 456, y: CHUNK_H - 293, w: 360, h: 215 },
  ];

  quadOffsets.forEach((q, qi) => {
    // Cracked sidewalk slab zone beneath urban structures
    if ((biome === 'square' || biome === 'rooftop') && rand() < 0.72) {
      decor.push({
        kind: 'sidewalk_patch',
        x: q.x + 14,
        y: q.y + 12,
        w: Math.min(210, q.w - 40),
        h: Math.min(130, q.h - 40),
        seed: seed + qi * 37,
      });
    }

    if (biome === 'square') {
      const roll = rand();
      if (roll < 0.56) {
        // Open-front enterable storefront bay (Image 2 style): thin back wall only so players walk right inside to loot!
        const bw = 148 + Math.floor(rand() * 24);
        const bh = 86;
        const ox = q.x + 26 + Math.floor(rand() * Math.max(10, q.w - bw - 48));
        const oy = q.y + 18 + Math.floor(rand() * Math.max(10, q.h - bh - 56));
        if (canPlaceLocal(ox, oy, bw, bh, 20)) {
          const isTeal = rand() < 0.55;
          const [signText, signColor] = SQUARE_SIGNS[Math.floor(rand() * SQUARE_SIGNS.length)];
          // Thin non-trapping back wall along top edge only — open sides & wide open south entrance!
          obstacles.push({
            id: `${key}:bldg-back-${qi}`,
            kind: isTeal ? 'building_teal' : 'building_brick',
            x: originX + ox,
            y: originY + oy,
            w: bw,
            h: 22,
            blocksBullets: true,
          });
          interiorZones.push({
            x: originX + ox,
            y: originY + oy + 22,
            w: bw,
            h: bh - 22,
            kind: 'storefront',
            roofColor: isTeal ? '#3f5254' : '#4a3d3c',
            trimColor: '#d2c2ac',
            signText,
            signColor,
            signSeed: Math.floor(rand() * 10000),
          });
          pushInteriorLockers(ox, oy, bw, `${key}:sq-${qi}`);
          coverZones.push({
            x: originX + ox,
            y: originY + oy,
            w: bw,
            h: bh + 18,
            kind: 'roof',
          });
          // Companion dumpster or bench outside storefront
          const dx = ox + bw + 14;
          const dy = oy + 6;
          if (canPlaceLocal(dx, dy, 48, 28, 8)) {
            obstacles.push({
              id: `${key}:dmp-${qi}`,
              kind: 'dumpster',
              x: originX + dx,
              y: originY + dy,
              w: 48,
              h: 28,
              blocksBullets: true,
            });
          } else {
            decor.push({ kind: 'trashbag', x: ox - 18, y: oy + 12, w: 16, h: 16, seed: seed + qi });
          }
        }
      } else if (roll < 0.78) {
        // Park planter + wooden bench + chain-link fence edge
        const pw = 74 + Math.floor(rand() * 20);
        const ph = 46;
        const ox = q.x + 48 + Math.floor(rand() * 140);
        const oy = q.y + 34 + Math.floor(rand() * 76);
        if (canPlaceLocal(ox, oy, pw, ph, 18)) {
          obstacles.push({
            id: `${key}:pl-${qi}`,
            kind: 'planter',
            x: originX + ox,
            y: originY + oy,
            w: pw,
            h: ph,
            blocksBullets: true,
          });
          const bx = ox + pw + 18;
          const by = oy + 16;
          if (canPlaceLocal(bx, by, 44, 20, 8)) {
            obstacles.push({
              id: `${key}:bnc-${qi}`,
              kind: 'bench',
              x: originX + bx,
              y: originY + by,
              w: 44,
              h: 20,
              blocksBullets: false,
            });
          }
        }
      } else {
        // Chain-link fence tactical lane + dumpster
        const fw = 86;
        const fh = 16;
        const ox = q.x + 44 + Math.floor(rand() * 120);
        const oy = q.y + 52 + Math.floor(rand() * 72);
        if (canPlaceLocal(ox, oy, fw, fh, 18)) {
          obstacles.push({
            id: `${key}:fnc-${qi}`,
            kind: 'fence',
            x: originX + ox,
            y: originY + oy,
            w: fw,
            h: fh,
            blocksBullets: false,
          });
        }
      }

      // Multi-size urban trees with leafy canopy shelter!
      if (rand() < 0.78) {
        const treeKind = rand() < 0.35 ? 'tree_lg' : rand() < 0.7 ? 'tree_md' : 'tree_sm';
        const tw = treeKind === 'tree_lg' ? 56 : treeKind === 'tree_md' ? 42 : 28;
        const tx = q.x + 18 + Math.floor(rand() * (q.w - tw - 28));
        const ty = q.y + 18 + Math.floor(rand() * (q.h - tw - 32));
        if (canPlaceLocal(tx + tw * 0.25, ty + tw * 0.45, tw * 0.5, tw * 0.45, 16)) {
          obstacles.push({
            id: `${key}:tr-${qi}`,
            kind: 'tree',
            x: originX + tx + Math.round(tw * 0.34),
            y: originY + ty + Math.round(tw * 0.58),
            w: Math.max(14, Math.round(tw * 0.32)),
            h: Math.max(12, Math.round(tw * 0.28)),
            blocksBullets: true,
          });
          decor.push({ kind: treeKind, x: tx, y: ty, w: tw, h: tw + 12, seed: seed + qi * 19 });
          if (treeKind !== 'tree_sm') {
            coverZones.push({
              x: originX + tx - 10,
              y: originY + ty - 6,
              w: tw + 20,
              h: tw + 18,
              kind: 'canopy',
            });
          }
        }
      }
    } else if (biome === 'cemetery') {
      const roll = rand();
      if (roll < 0.62) {
        // Open-front stone chapel / mausoleum shelter (walk right inside to loot!)
        const bw = 132 + Math.floor(rand() * 24);
        const bh = 82;
        const ox = q.x + 28 + Math.floor(rand() * Math.max(10, q.w - bw - 48));
        const oy = q.y + 20 + Math.floor(rand() * Math.max(10, q.h - bh - 48));
        if (canPlaceLocal(ox, oy, bw, bh, 20)) {
          const [signText, signColor] = CEMETERY_SIGNS[Math.floor(rand() * CEMETERY_SIGNS.length)];
          obstacles.push({
            id: `${key}:chapel-back-${qi}`,
            kind: 'crypt',
            x: originX + ox,
            y: originY + oy,
            w: bw,
            h: 22,
            blocksBullets: true,
          });
          interiorZones.push({
            x: originX + ox,
            y: originY + oy + 22,
            w: bw,
            h: bh - 22,
            kind: 'chapel',
            roofColor: '#3a4245',
            trimColor: '#8d9899',
            signText,
            signColor,
            signSeed: Math.floor(rand() * 10000),
          });
          pushInteriorLockers(ox, oy, bw, `${key}:cm-${qi}`);
          coverZones.push({
            x: originX + ox,
            y: originY + oy,
            w: bw,
            h: bh + 14,
            kind: 'roof',
          });
        }
      } else {
        for (let hi = 0; hi < 2; hi++) {
          const ox = q.x + 40 + hi * 98 + Math.floor(rand() * 38);
          const oy = q.y + 32 + Math.floor(rand() * 88);
          if (canPlaceLocal(ox, oy, 28, 36, 12)) {
            obstacles.push({
              id: `${key}:hs-${qi}-${hi}`,
              kind: 'headstone',
              x: originX + ox,
              y: originY + oy,
              w: 28,
              h: 36,
              blocksBullets: true,
            });
          }
        }
        if (rand() < 0.65) {
          const fx = q.x + 32 + Math.floor(rand() * 90);
          const fy = q.y + 18;
          if (canPlaceLocal(fx, fy, 80, 14, 14)) {
            obstacles.push({
              id: `${key}:cfnc-${qi}`,
              kind: 'fence',
              x: originX + fx,
              y: originY + fy,
              w: 80,
              h: 14,
              blocksBullets: false,
            });
          }
        }
      }
      // Gnarled cemetery trees providing canopy cover
      if (rand() < 0.85) {
        const treeKind = rand() < 0.5 ? 'tree_lg' : 'tree_md';
        const tw = treeKind === 'tree_lg' ? 56 : 42;
        const tx = q.x + 22 + Math.floor(rand() * (q.w - tw - 32));
        const ty = q.y + 20 + Math.floor(rand() * (q.h - tw - 32));
        if (canPlaceLocal(tx + tw * 0.25, ty + tw * 0.48, tw * 0.5, tw * 0.45, 16)) {
          obstacles.push({
            id: `${key}:ctr-${qi}`,
            kind: 'tree',
            x: originX + tx + Math.round(tw * 0.34),
            y: originY + ty + Math.round(tw * 0.58),
            w: 16,
            h: 14,
            blocksBullets: true,
          });
          decor.push({ kind: treeKind, x: tx, y: ty, w: tw, h: tw + 12, seed: seed + qi * 29 });
          coverZones.push({
            x: originX + tx - 10,
            y: originY + ty - 6,
            w: tw + 20,
            h: tw + 18,
            kind: 'canopy',
          });
        }
      }
    } else if (biome === 'subway') {
      const px = qi % 2 === 0 ? 220 + Math.floor(rand() * 88) : CHUNK_W - 258 - Math.floor(rand() * 88);
      const py = qi < 2 ? 176 : CHUNK_H - 212;
      obstacles.push({
        id: `${key}:pil-${qi}`,
        kind: 'pillar',
        x: originX + px,
        y: originY + py,
        w: 36,
        h: 36,
        blocksBullets: true,
      });
      if (rand() < 0.6) {
        const bx = qi % 2 === 0 ? 110 + Math.floor(rand() * 64) : CHUNK_W - 190 - Math.floor(rand() * 64);
        const by = qi < 2 ? 104 : CHUNK_H - 134;
        if (canPlaceLocal(bx, by, 48, 28, 10)) {
          obstacles.push({
            id: `${key}:sdmp-${qi}`,
            kind: rand() < 0.55 ? 'dumpster' : 'bench',
            x: originX + bx,
            y: originY + by,
            w: 48,
            h: rand() < 0.55 ? 28 : 20,
            blocksBullets: rand() < 0.55,
          });
        }
      }
      if (rand() < 0.65) {
        // Open-front subway ticket booth / maintenance bay on platform (clear of track pit!)
        const bw = 138;
        const bh = 74;
        const ox = qi % 2 === 0 ? 116 + Math.floor(rand() * 44) : CHUNK_W - 268 - Math.floor(rand() * 44);
        const oy = qi < 2 ? 78 : CHUNK_H - 162;
        if (canPlaceLocal(ox, oy, bw, bh, 14)) {
          const [signText, signColor] = SUBWAY_SIGNS[Math.floor(rand() * SUBWAY_SIGNS.length)];
          obstacles.push({
            id: `${key}:booth-back-${qi}`,
            kind: 'pillar',
            x: originX + ox,
            y: originY + oy,
            w: bw,
            h: 22,
            blocksBullets: true,
          });
          interiorZones.push({
            x: originX + ox,
            y: originY + oy + 22,
            w: bw,
            h: bh - 22,
            kind: 'booth',
            roofColor: '#363d4a',
            trimColor: '#d4a64a',
            signText,
            signColor,
            signSeed: Math.floor(rand() * 10000),
          });
          pushInteriorLockers(ox, oy, bw, `${key}:sb-${qi}`);
          coverZones.push({
            x: originX + ox,
            y: originY + oy,
            w: bw,
            h: bh + 12,
            kind: 'tunnel',
          });
        }
      }
      if (rand() < 0.5) {
        const fx = q.x + 36 + Math.floor(rand() * 140);
        const fy = qi < 2 ? 120 : CHUNK_H - 142;
        if (canPlaceLocal(fx, fy, 74, 14, 12)) {
          obstacles.push({
            id: `${key}:sfnc-${qi}`,
            kind: 'fence',
            x: originX + fx,
            y: originY + fy,
            w: 74,
            h: 14,
            blocksBullets: false,
          });
        }
      }
    } else {
      // Rooftop: brick penthouse / water tower / AC units / chain-link edge
      const roll = rand();
      if (roll < 0.54) {
        // Open-front rooftop penthouse shed (walk inside for shelter & lockers!)
        const bw = 144;
        const bh = 82;
        const ox = q.x + 28 + Math.floor(rand() * Math.max(10, q.w - bw - 48));
        const oy = q.y + 20 + Math.floor(rand() * Math.max(10, q.h - bh - 48));
        if (canPlaceLocal(ox, oy, bw, bh, 20)) {
          const [signText, signColor] = ROOFTOP_SIGNS[Math.floor(rand() * ROOFTOP_SIGNS.length)];
          obstacles.push({
            id: `${key}:ph-back-${qi}`,
            kind: 'building_brick',
            x: originX + ox,
            y: originY + oy,
            w: bw,
            h: 22,
            blocksBullets: true,
          });
          interiorZones.push({
            x: originX + ox,
            y: originY + oy + 22,
            w: bw,
            h: bh - 22,
            kind: 'penthouse',
            roofColor: '#41404a',
            trimColor: '#a68c74',
            signText,
            signColor,
            signSeed: Math.floor(rand() * 10000),
          });
          pushInteriorLockers(ox, oy, bw, `${key}:rt-${qi}`);
          coverZones.push({
            x: originX + ox,
            y: originY + oy,
            w: bw,
            h: bh + 16,
            kind: 'roof',
          });
        }
      } else if (roll < 0.72) {
        const ox = q.x + 60 + Math.floor(rand() * 140);
        const oy = q.y + 38 + Math.floor(rand() * 80);
        if (canPlaceLocal(ox, oy, 64, 64, 20)) {
          obstacles.push({
            id: `${key}:wt-${qi}`,
            kind: 'water_tower',
            x: originX + ox,
            y: originY + oy,
            w: 64,
            h: 64,
            blocksBullets: true,
          });
          coverZones.push({
            x: originX + ox - 18,
            y: originY + oy - 12,
            w: 100,
            h: 96,
            kind: 'roof',
          });
        }
      } else {
        const ox = q.x + 36 + Math.floor(rand() * 130);
        const oy = q.y + 30 + Math.floor(rand() * 72);
        if (canPlaceLocal(ox, oy, 72, 48, 16)) {
          obstacles.push({
            id: `${key}:ac-${qi}`,
            kind: 'acunit',
            x: originX + ox,
            y: originY + oy,
            w: 72,
            h: 48,
            blocksBullets: true,
          });
        }
      }
      if (rand() < 0.45) {
        decor.push({ kind: 'ladder', x: q.x + 12, y: q.y + 92, w: 18, h: 64, seed: seed + qi * 5 });
      }
    }

    // Small atmospheric Image 1 urban clutter (non-blocking, keeps sightlines crisp!)
    const clutterPool: DecorProp['kind'][] =
      biome === 'cemetery'
        ? ['bush', 'debris', 'trashbag', 'bush']
        : biome === 'subway'
          ? ['cone', 'trashbag', 'box', 'debris', 'sawhorse']
          : biome === 'rooftop'
            ? ['tires', 'box', 'sawhorse', 'cone', 'debris']
            : ['bush', 'trashbag', 'cone', 'box', 'sawhorse', 'tires', 'debris'];
    const clutterCount = 5 + Math.floor(rand() * 4);
    for (let ci = 0; ci < clutterCount; ci++) {
      const ck = clutterPool[Math.floor(rand() * clutterPool.length)];
      const cw = ck === 'bush' ? 42 : ck === 'sawhorse' ? 28 : ck === 'tires' ? 20 : 18;
      const ch = ck === 'bush' ? 34 : 18;
      const cxp = q.x + 10 + Math.floor(rand() * (q.w - cw - 12));
      const cyp = q.y + 10 + Math.floor(rand() * (q.h - ch - 12));
      const blocked = obstacles.some((o) =>
        rectsOverlap(cxp, cyp, cw, ch, o.x - originX, o.y - originY, o.w, o.h, 6)
      );
      if (!blocked) {
        decor.push({ kind: ck, x: cxp, y: cyp, w: cw, h: ch, seed: seed + qi * 97 + ci * 13 });
      }
    }
  });

  // Destructible street lamps (can be shot/blasted to genuinely darken areas!)
  const lampLocal: Array<[number, number, number]> =
    biome === 'subway'
      ? [
          [260, 168, 152],
          [CHUNK_W / 2, 168, 152],
          [CHUNK_W - 260, 168, 152],
          [260, CHUNK_H - 168, 152],
          [CHUNK_W / 2, CHUNK_H - 168, 152],
          [CHUNK_W - 260, CHUNK_H - 168, 152],
        ]
      : [
          [160, 148, 150],
          [CHUNK_W - 160, 148, 150],
          [160, CHUNK_H - 148, 150],
          [CHUNK_W - 160, CHUNK_H - 148, 150],
          [CHUNK_W / 2 - 110, CHUNK_H / 2 - 78, 130],
          [CHUNK_W / 2 + 110, CHUNK_H / 2 + 78, 130],
        ];
  lampLocal.forEach(([lx, ly, rad], i) => {
    lamps.push({
      id: `${key}:lamp:${i}`,
      x: originX + lx,
      y: originY + ly,
      radius: rad,
      phase: rand() * Math.PI * 2,
    });
  });

  // Prop spots (barrels/crates) safely clear of obstacles
  for (let i = 0; i < 6; i++) {
    const px = CHUNK_WALL_T + 84 + rand() * (CHUNK_W - (CHUNK_WALL_T + 84) * 2);
    const py = CHUNK_WALL_T + 84 + rand() * (CHUNK_H - (CHUNK_WALL_T + 84) * 2);
    const wx = originX + px;
    const wy = originY + py;
    if (biome === 'subway' && Math.abs(py - CHUNK_H / 2) < 92) continue;
    const hitObs = obstacles.some(
      (o) => wx > o.x - 28 && wx < o.x + o.w + 28 && wy > o.y - 28 && wy < o.y + o.h + 28
    );
    if (!hitObs) propSpots.push({ x: Math.round(wx), y: Math.round(wy) });
  }

  // Tactical destructible barricades near some archway lanes
  if (rand() < 0.55) {
    barricades.push({
      id: `${key}:bar:e`,
      x: originX + CHUNK_W - 146,
      y: originY + CHUNK_H / 2 - 28,
      w: 22,
      h: 56,
    });
  }
  if (rand() < 0.55) {
    barricades.push({
      id: `${key}:bar:s`,
      x: originX + CHUNK_W / 2 - 28,
      y: originY + CHUNK_H - 146,
      w: 56,
      h: 22,
    });
  }

  // Cemetery grabbing grave hands
  if (biome === 'cemetery') {
    for (let i = 0; i < 3; i++) {
      const gx = originX + 180 + rand() * (CHUNK_W - 360);
      const gy = originY + 150 + rand() * (CHUNK_H - 300);
      const hitObs = obstacles.some(
        (o) => gx > o.x - 28 && gx < o.x + o.w + 28 && gy > o.y - 28 && gy < o.y + o.h + 28
      );
      if (!hitObs) graveSpots.push({ id: `${key}:gh:${i}`, x: Math.round(gx), y: Math.round(gy) });
    }
  }

  // Rare secret loot stashes (plus guaranteed on one neighboring chunk near start!)
  let stashSpot: ChunkStashSpec | null = null;
  const distFromOrigin = Math.abs(cx) + Math.abs(cy);
  const guaranteeNear = (cx === 1 && cy === 0) || (cx === -1 && cy === 1);
  if (guaranteeNear || (distFromOrigin >= 1 && rand() < 0.34)) {
    const corner = Math.floor(rand() * 4);
    const sx = corner % 2 === 0 ? 114 : CHUNK_W - 114;
    const sy = corner < 2 ? 114 : CHUNK_H - 114;
    stashSpot = {
      id: `${key}:stash`,
      biome,
      x: originX + sx,
      y: originY + sy,
    };
  }

  return {
    key,
    cx,
    cy,
    originX,
    originY,
    biome,
    obstacles,
    borderWalls: buildBorderWalls(originX, originY, key),
    lamps,
    propSpots,
    barricades,
    graveSpots,
    stashSpot,
    coverZones,
    interiorZones,
    lockerSpots,
    decor,
    hasFountain,
    hasSubwayTrack,
  };
}

// ---- LRU Offscreen Chunk Terrain Canvas Cache ----

const chunkCanvasCache = new Map<string, HTMLCanvasElement>();
const decalCanvasCache = new Map<string, HTMLCanvasElement>();

export function clearChunkCaches(): void {
  chunkCanvasCache.clear();
  decalCanvasCache.clear();
}

function drawTreeSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  _biome: MapId
): void {
  const cx = x + w / 2;
  const trunkW = Math.max(8, Math.round(w * 0.24));
  const trunkH = Math.round(w * 0.38);
  const trunkY = y + w * 0.66;

  // Ground shadow
  ctx.fillStyle = 'rgba(8, 10, 14, 0.45)';
  ctx.beginPath();
  ctx.ellipse(cx + 3, trunkY + trunkH + 2, w * 0.48, w * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();

  // Trunk with crisp dark ink outline
  ctx.fillStyle = '#121010';
  ctx.fillRect(Math.round(cx - trunkW / 2 - 2), Math.round(trunkY - 2), trunkW + 4, trunkH + 4);
  ctx.fillStyle = '#5c4738';
  ctx.fillRect(Math.round(cx - trunkW / 2), Math.round(trunkY), trunkW, trunkH);
  ctx.fillStyle = '#785e49';
  ctx.fillRect(Math.round(cx - trunkW / 2 + 2), Math.round(trunkY), Math.max(2, Math.round(trunkW * 0.4)), trunkH - 2);

  // Layered scalloped pixel canopy clusters (matching Image 1!)
  // Moss-draped dark gnarled olive tree palette matching Image 2
  const blobs = [
    { ox: -w * 0.2, oy: w * 0.44, r: w * 0.28 },
    { ox: w * 0.2, oy: w * 0.46, r: w * 0.26 },
    { ox: 0, oy: w * 0.3, r: w * 0.32 },
    { ox: -w * 0.14, oy: w * 0.18, r: w * 0.21 },
    { ox: w * 0.16, oy: w * 0.2, r: w * 0.2 },
    { ox: 0, oy: w * 0.08, r: w * 0.22 },
  ];
  ctx.fillStyle = '#24231e';
  for (const b of blobs) {
    ctx.beginPath();
    ctx.arc(cx + b.ox, y + b.oy, b.r + 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#3d3a30';
  for (const b of blobs) {
    ctx.beginPath();
    ctx.arc(cx + b.ox, y + b.oy + 1, b.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#524e3f';
  for (const b of blobs) {
    ctx.beginPath();
    ctx.arc(cx + b.ox - 1, y + b.oy - 2, b.r * 0.84, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#6b634b';
  for (let i = 2; i < blobs.length; i++) {
    const b = blobs[i];
    ctx.beginPath();
    ctx.arc(cx + b.ox - 2, y + b.oy - b.r * 0.26, b.r * 0.48, 0, Math.PI * 2);
    ctx.fill();
  }
  // Hanging Spanish moss tendrils (Image 2 signature!)
  ctx.fillStyle = '#3a382e';
  for (let m = -2; m <= 2; m++) {
    ctx.fillRect(Math.round(cx + m * (w * 0.14)), Math.round(y + w * 0.56), 2, 6 + Math.abs(m) * 2);
  }
}

function drawDecorProp(ctx: CanvasRenderingContext2D, d: DecorProp, biome: MapId): void {
  const x = Math.round(d.x);
  const y = Math.round(d.y);
  const w = d.w;
  const h = d.h;

  if (d.kind === 'sidewalk_patch') {
    const tile = 32;
    ctx.fillStyle = biome === 'rooftop' ? 'rgba(62, 65, 76, 0.36)' : 'rgba(130, 120, 112, 0.22)';
    for (let py = y; py < y + h; py += tile) {
      for (let px = x; px < x + w; px += tile) {
        ctx.fillRect(px + 1, py + 1, tile - 2, tile - 2);
        ctx.fillStyle = 'rgba(20, 22, 26, 0.28)';
        ctx.fillRect(px, py + tile - 1, tile, 1);
        ctx.fillRect(px + tile - 1, py, 1, tile);
        ctx.fillStyle = biome === 'rooftop' ? 'rgba(62, 65, 76, 0.36)' : 'rgba(130, 120, 112, 0.22)';
      }
    }
  } else if (d.kind === 'bush') {
    const dark = biome === 'cemetery' ? '#2c3d2f' : '#4a5a32';
    const mid = biome === 'cemetery' ? '#3d5440' : '#738544';
    const hi = biome === 'cemetery' ? '#58745a' : '#96a856';
    ctx.fillStyle = 'rgba(8,10,14,0.38)';
    ctx.fillRect(x + 2, y + h - 6, w - 2, 8);
    ctx.fillStyle = '#121412';
    ctx.fillRect(x - 1, y + 3, w + 2, h - 6);
    ctx.fillRect(x + 4, y - 1, w - 8, h + 2);
    ctx.fillStyle = dark;
    ctx.fillRect(x + 1, y + 5, w - 2, h - 10);
    ctx.fillRect(x + 6, y + 1, w - 12, h - 2);
    ctx.fillStyle = mid;
    ctx.fillRect(x + 3, y + 3, w - 6, h - 10);
    ctx.fillStyle = hi;
    ctx.fillRect(x + 6, y + 3, 10, 6);
    ctx.fillRect(x + w - 16, y + 6, 8, 5);
  } else if (d.kind === 'trashbag') {
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(x + 2, y + 12, 16, 6);
    ctx.fillStyle = '#101218';
    ctx.fillRect(x + 2, y + 4, 14, 12);
    ctx.fillRect(x + 5, y + 1, 8, 4);
    ctx.fillStyle = '#262b38';
    ctx.fillRect(x + 4, y + 6, 10, 8);
    ctx.fillStyle = '#3c4457';
    ctx.fillRect(x + 5, y + 7, 4, 3);
  } else if (d.kind === 'cone') {
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(x + 2, y + 12, 14, 5);
    ctx.fillStyle = '#121216';
    ctx.fillRect(x + 2, y + 11, 14, 5);
    ctx.fillRect(x + 5, y + 2, 8, 10);
    ctx.fillStyle = '#c85a1a';
    ctx.fillRect(x + 4, y + 12, 10, 3);
    ctx.fillRect(x + 6, y + 3, 6, 9);
    ctx.fillStyle = '#e8e2d0';
    ctx.fillRect(x + 6, y + 6, 6, 2);
  } else if (d.kind === 'sawhorse') {
    ctx.fillStyle = '#121216';
    ctx.fillRect(x, y + 2, w, 12);
    ctx.fillStyle = '#d4c9b2';
    ctx.fillRect(x + 2, y + 4, w - 4, 8);
    ctx.fillStyle = '#d96a26';
    for (let sx = x + 4; sx < x + w - 4; sx += 8) {
      ctx.fillRect(sx, y + 4, 4, 8);
    }
    ctx.fillStyle = '#525866';
    ctx.fillRect(x + 3, y + 12, 3, 6);
    ctx.fillRect(x + w - 6, y + 12, 3, 6);
  } else if (d.kind === 'tires') {
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(x + 3, y + 11, 16, 7);
    ctx.fillStyle = '#101214';
    ctx.fillRect(x + 1, y + 1, 18, 16);
    ctx.fillStyle = '#2d323b';
    ctx.fillRect(x + 3, y + 3, 14, 12);
    ctx.fillStyle = '#171a1f';
    ctx.fillRect(x + 6, y + 6, 8, 6);
  } else if (d.kind === 'box') {
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.fillRect(x + 3, y + 4, 16, 14);
    ctx.fillStyle = '#171210';
    ctx.fillRect(x, y, 16, 14);
    ctx.fillStyle = '#8b6442';
    ctx.fillRect(x + 2, y + 2, 12, 10);
    ctx.fillStyle = '#a87d52';
    ctx.fillRect(x + 2, y + 2, 12, 4);
    ctx.fillStyle = '#c8aa7a';
    ctx.fillRect(x + 6, y + 2, 4, 10);
  } else if (d.kind === 'ladder') {
    ctx.fillStyle = '#12151a';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#5c6678';
    ctx.fillRect(x + 2, y + 1, 3, h - 2);
    ctx.fillRect(x + w - 5, y + 1, 3, h - 2);
    ctx.fillStyle = '#8d98ab';
    for (let ly = y + 5; ly < y + h - 4; ly += 8) {
      ctx.fillRect(x + 4, ly, w - 8, 2);
    }
  } else if (d.kind === 'debris') {
    ctx.fillStyle = 'rgba(195, 186, 166, 0.35)';
    ctx.fillRect(x, y, 5, 3);
    ctx.fillStyle = 'rgba(120, 74, 48, 0.45)';
    ctx.fillRect(x + 8, y + 4, 4, 4);
    ctx.fillStyle = 'rgba(160, 175, 168, 0.3)';
    ctx.fillRect(x + 3, y + 9, 6, 2);
  }
}

function drawChunkBordersAndBridges(
  ctx: CanvasRenderingContext2D,
  chunk: ChunkData,
  _rand: () => number,
  _wallFill: string,
  _wallTop: string,
  _wallSeam: string,
  _trim: string | null,
  _bridgeAccent: string,
  neighborBiomes: { n: MapId; s: MapId; w: MapId; e: MapId }
): void {
  // Open seamless street/chain-link perimeter (Image 2 aesthetic — zero blocking border walls!)
  ctx.fillStyle = 'rgba(84, 80, 86, 0.35)';
  ctx.fillRect(0, 0, CHUNK_W, 4);
  ctx.fillRect(0, CHUNK_H - 4, CHUNK_W, 4);
  ctx.fillRect(0, 0, 4, CHUNK_H);
  ctx.fillRect(CHUNK_W - 4, 0, 4, CHUNK_H);

  // Subtle decorative chain-link segments near corners only (visual framing, non-solid!)
  ctx.strokeStyle = 'rgba(72, 68, 70, 0.65)';
  ctx.lineWidth = 2;
  const fenceSeg = (x1: number, y1: number, x2: number, y2: number) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  };
  fenceSeg(28, 12, 180, 12);
  fenceSeg(CHUNK_W - 180, 12, CHUNK_W - 28, 12);
  fenceSeg(28, CHUNK_H - 12, 180, CHUNK_H - 12);
  fenceSeg(CHUNK_W - 180, CHUNK_H - 12, CHUNK_W - 28, CHUNK_H - 12);

  // Subtle weathered biome signpost markers when crossing biome borders
  const labelFor: Record<MapId, { txt: string; color: string }> = {
    square: { txt: 'TOWN LOT', color: '#e6d8a8' },
    cemetery: { txt: 'CEMETERY', color: '#9ed4c4' },
    subway: { txt: 'SUBWAY', color: '#e0c980' },
    rooftop: { txt: 'ROOFTOP', color: '#e0a078' },
  };
  ctx.font = '700 10px "Silkscreen", sans-serif';
  ctx.textAlign = 'center';
  const sign = (txt: string, x: number, y: number, color: string) => {
    ctx.fillStyle = 'rgba(18, 18, 22, 0.72)';
    ctx.fillText(txt, x + 1, y + 1);
    ctx.fillStyle = color;
    ctx.fillText(txt, x, y);
  };
  if (neighborBiomes.e !== chunk.biome) {
    const l = labelFor[neighborBiomes.e];
    sign(`${l.txt} →`, CHUNK_W - 88, CHUNK_H / 2 + 4, l.color);
  }
  if (neighborBiomes.w !== chunk.biome) {
    const l = labelFor[neighborBiomes.w];
    sign(`← ${l.txt}`, 88, CHUNK_H / 2 + 4, l.color);
  }
  if (neighborBiomes.n !== chunk.biome) {
    const l = labelFor[neighborBiomes.n];
    sign(`↑ ${l.txt}`, CHUNK_W / 2, 34, l.color);
  }
  if (neighborBiomes.s !== chunk.biome) {
    const l = labelFor[neighborBiomes.s];
    sign(`↓ ${l.txt}`, CHUNK_W / 2, CHUNK_H - 28, l.color);
  }
}

export function getChunkCanvas(
  worldSeed: number,
  chunk: ChunkData,
  biasPool?: readonly MapId[]
): HTMLCanvasElement {
  const cacheKey = `${worldSeed}:${chunk.key}`;
  const existing = chunkCanvasCache.get(cacheKey);
  if (existing) {
    chunkCanvasCache.delete(cacheKey);
    chunkCanvasCache.set(cacheKey, existing);
    return existing;
  }

  const c = document.createElement('canvas');
  c.width = CHUNK_W;
  c.height = CHUNK_H;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  const rand = seededRand(hash2i(worldSeed + 4242, chunk.cx, chunk.cy));

  const neighborBiomes = {
    n: getChunkBiome(worldSeed, chunk.cx, chunk.cy - 1, biasPool),
    s: getChunkBiome(worldSeed, chunk.cx, chunk.cy + 1, biasPool),
    w: getChunkBiome(worldSeed, chunk.cx - 1, chunk.cy, biasPool),
    e: getChunkBiome(worldSeed, chunk.cx + 1, chunk.cy, biasPool),
  };

  // Image 2 Clean Muted Overcast Biome Ground Palettes!
  if (chunk.biome === 'square') {
    // Open olive-sage grass field
    ctx.fillStyle = '#7f855c';
    ctx.fillRect(0, 0, CHUNK_W, CHUNK_H);
    const grassVars = ['#7b8259', '#838a5f', '#787e57', '#878d62'];
    for (let y = 0; y < CHUNK_H; y += 32) {
      for (let x = 0; x < CHUNK_W; x += 32) {
        ctx.fillStyle = grassVars[Math.floor(rand() * grassVars.length)];
        ctx.fillRect(x, y, 32, 32);
        if (rand() < 0.22) {
          ctx.fillStyle = '#686e4b';
          ctx.fillRect(x + 8, y + 12, 3, 4);
          ctx.fillRect(x + 12, y + 14, 2, 3);
        }
      }
    }
    // North purple-slate asphalt parking lot + white lane stripes (Image 2 signature!)
    ctx.fillStyle = '#757077';
    ctx.fillRect(0, 0, CHUNK_W, 148);
    ctx.fillStyle = '#635e66';
    ctx.fillRect(0, 144, CHUNK_W, 8);
    ctx.fillStyle = 'rgba(220, 216, 212, 0.55)';
    for (let sx = 120; sx < CHUNK_W - 120; sx += 112) {
      ctx.fillRect(sx, 54, 4, 84);
    }
    // West asphalt street band
    ctx.fillStyle = '#7a757d';
    ctx.fillRect(0, 0, 108, CHUNK_H);
    ctx.fillStyle = '#615c63';
    ctx.fillRect(108, 0, 8, CHUNK_H);
    // Clean sandy-tan dirt footpath cutting across the open lot (Image 2!)
    ctx.fillStyle = '#9e936b';
    ctx.fillRect(CHUNK_W / 2 - 44, 152, 88, CHUNK_H - 152);
    ctx.fillRect(116, CHUNK_H / 2 - 38, CHUNK_W - 116, 76);
    ctx.fillStyle = '#a89d75';
    for (let p = 0; p < 28; p++) {
      ctx.fillRect(
        Math.floor(rand() * (CHUNK_W - 160)) + 130,
        Math.floor(rand() * (CHUNK_H - 180)) + 160,
        12,
        6
      );
    }
    // Strewn white paper litter specks (Image 2 signature!)
    ctx.fillStyle = 'rgba(228, 226, 220, 0.65)';
    for (let i = 0; i < 18; i++) {
      const lx = Math.floor(rand() * (CHUNK_W - 140)) + 70;
      const ly = Math.floor(rand() * (CHUNK_H - 120)) + 60;
      ctx.fillRect(lx, ly, 7, 5);
    }
    // Side railway tracks along right edge
    ctx.fillStyle = '#605a54';
    ctx.fillRect(CHUNK_W - 56, 0, 56, CHUNK_H);
    ctx.fillStyle = '#473c32';
    for (let ty = 6; ty < CHUNK_H; ty += 18) {
      ctx.fillRect(CHUNK_W - 48, ty, 38, 6);
    }
    ctx.fillStyle = '#8b8d94';
    ctx.fillRect(CHUNK_W - 40, 0, 3, CHUNK_H);
    ctx.fillRect(CHUNK_W - 22, 0, 3, CHUNK_H);

    drawChunkBordersAndBridges(ctx, chunk, rand, '#4b515a', '#646c75', '#2a2f36', '#5e784f', '#d9a441', neighborBiomes);
  } else if (chunk.biome === 'cemetery') {
    const grass = ['#606d55', '#67745c', '#59664e', '#6f7c63'];
    for (let y = 0; y < CHUNK_H; y += 24) {
      for (let x = 0; x < CHUNK_W; x += 24) {
        ctx.fillStyle = grass[Math.floor(rand() * grass.length)];
        ctx.fillRect(x, y, 24, 24);
      }
    }
    ctx.fillStyle = '#928868';
    ctx.fillRect(0, CHUNK_H / 2 - 42, CHUNK_W, 84);
    ctx.fillRect(CHUNK_W / 2 - 42, 0, 84, CHUNK_H);
    drawChunkBordersAndBridges(ctx, chunk, rand, '#454e52', '#5d686e', '#262b2e', '#4d7357', '#78bfb5', neighborBiomes);
  } else if (chunk.biome === 'subway') {
    const tiles = ['#6e6d75', '#727179', '#6a6971'];
    ctx.fillStyle = '#626169';
    ctx.fillRect(0, 0, CHUNK_W, CHUNK_H);
    for (let y = 0; y < CHUNK_H; y += 32) {
      for (let x = 0; x < CHUNK_W; x += 32) {
        ctx.fillStyle = tiles[Math.floor(rand() * tiles.length)];
        ctx.fillRect(x + 1, y + 1, 31, 31);
      }
    }
    const trackTop = CHUNK_H / 2 - 76;
    const trackH = 152;
    ctx.fillStyle = '#363338';
    ctx.fillRect(0, trackTop, CHUNK_W, trackH);
    ctx.fillStyle = '#5c4b3c';
    for (let x = 8; x < CHUNK_W; x += 22) {
      ctx.fillRect(x, trackTop + 14, 10, 44);
      ctx.fillRect(x, trackTop + trackH - 58, 10, 44);
    }
    ctx.fillStyle = '#a0a2ab';
    ctx.fillRect(0, trackTop + 22, CHUNK_W, 4);
    ctx.fillRect(0, trackTop + 46, CHUNK_W, 4);
    ctx.fillRect(0, trackTop + trackH - 50, CHUNK_W, 4);
    ctx.fillRect(0, trackTop + trackH - 26, CHUNK_W, 4);
    ctx.fillStyle = '#d4a64a';
    ctx.fillRect(0, trackTop - 10, CHUNK_W, 8);
    ctx.fillRect(0, trackTop + trackH + 2, CHUNK_W, 8);
    drawChunkBordersAndBridges(ctx, chunk, rand, '#454d59', '#616c7d', '#242930', null, '#e3be5b', neighborBiomes);
  } else {
    // Rooftop: clean muted slate-concrete matching Image 2
    ctx.fillStyle = '#736f75';
    ctx.fillRect(0, 0, CHUNK_W, CHUNK_H);
    const slabs = ['#757077', '#7d787f', '#6d6970'];
    for (let y = 0; y < CHUNK_H; y += 32) {
      for (let x = 0; x < CHUNK_W; x += 32) {
        ctx.fillStyle = slabs[Math.floor(rand() * slabs.length)];
        ctx.fillRect(x + 1, y + 1, 31, 31);
      }
    }
    ctx.fillStyle = 'rgba(158, 147, 107, 0.5)';
    ctx.fillRect(CHUNK_W / 2 - 48, 0, 96, CHUNK_H);
    ctx.fillRect(0, CHUNK_H / 2 - 44, CHUNK_W, 88);
    drawChunkBordersAndBridges(ctx, chunk, rand, '#545156', '#706c73', '#2e2c30', null, '#d98c5f', neighborBiomes);
  }

  // Render biome-matched enterable interior floors (roofs fade dynamically in engine.ts when standing inside!)
  for (const iz of chunk.interiorZones) {
    const ix = iz.x - chunk.originX;
    const iy = iz.y - chunk.originY;
    const baseFloor =
      iz.kind === 'chapel'
        ? '#4e5552'
        : iz.kind === 'booth'
          ? '#565c69'
          : iz.kind === 'penthouse'
            ? '#47454d'
            : '#605b63';
    const tileFloor =
      iz.kind === 'chapel'
        ? '#5b635e'
        : iz.kind === 'booth'
          ? '#656c7a'
          : iz.kind === 'penthouse'
            ? '#525059'
            : '#6c6770';
    ctx.fillStyle = baseFloor;
    ctx.fillRect(ix, iy, iz.w, iz.h);
    ctx.fillStyle = tileFloor;
    for (let ty = iy + 2; ty < iy + iz.h - 2; ty += 16) {
      for (let tx = ix + 2; tx < ix + iz.w - 2; tx += 16) {
        if (iz.kind === 'penthouse') {
          ctx.fillRect(tx, ty, 12, 12);
          ctx.fillStyle = '#38363d';
          ctx.fillRect(tx + 3, ty + 3, 6, 2);
          ctx.fillRect(tx + 3, ty + 7, 6, 2);
          ctx.fillStyle = tileFloor;
        } else {
          ctx.fillRect(tx, ty, 14, 14);
        }
      }
    }
    // Side framing lines + entrance threshold + subtle floor trim
    ctx.fillStyle = '#343038';
    ctx.fillRect(ix, iy, 4, iz.h);
    ctx.fillRect(ix + iz.w - 4, iy, 4, iz.h);
    if (iz.kind === 'storefront') {
      ctx.fillStyle = '#992c2e';
      ctx.fillRect(ix + Math.round(iz.w * 0.44), iy + iz.h - 8, 10, 4);
      ctx.fillRect(ix + Math.round(iz.w * 0.48), iy + iz.h - 14, 6, 6);
    } else if (iz.kind === 'booth') {
      ctx.fillStyle = '#d4a64a';
      ctx.fillRect(ix + 6, iy + iz.h - 5, iz.w - 12, 3);
    } else if (iz.kind === 'chapel') {
      ctx.fillStyle = '#6c8578';
      ctx.fillRect(ix + Math.round(iz.w * 0.5) - 6, iy + 8, 12, 2);
      ctx.fillRect(ix + Math.round(iz.w * 0.5) - 1, iy + 3, 2, 12);
    }
    ctx.fillStyle = 'rgba(220, 212, 188, 0.28)';
    ctx.fillRect(ix + 8, iy + iz.h - 3, iz.w - 16, 2);
  }

  // Subtle shaded cover floor zones (awning / tunnel overhangs so players spot Acid Rain shelter instantly!)
  for (const cz of chunk.coverZones) {
    if (cz.kind === 'canopy') continue;
    const zx = cz.x - chunk.originX;
    const zy = cz.y - chunk.originY;
    ctx.fillStyle = cz.kind === 'tunnel' ? 'rgba(20, 20, 24, 0.22)' : 'rgba(24, 22, 26, 0.14)';
    ctx.fillRect(zx, zy, cz.w, cz.h);
  }

  // Ground-level decor (sidewalk slabs, ladders, litter, cones, trashbags, bushes)
  for (const d of chunk.decor) {
    if (d.kind === 'tree_sm' || d.kind === 'tree_md' || d.kind === 'tree_lg') continue;
    drawDecorProp(ctx, d, chunk.biome);
  }

  // Bake all chunk interior obstacles cleanly into the cached terrain canvas
  for (const obs of chunk.obstacles) {
    if (obs.kind === 'tree') continue; // Tree trunk + canopy drawn together below
    const ox = obs.x - chunk.originX;
    const oy = obs.y - chunk.originY;
    ctx.fillStyle = 'rgba(8, 10, 14, 0.48)';
    ctx.fillRect(ox + 6, oy + 8, obs.w, obs.h);

    if (obs.kind === 'building_teal' || obs.kind === 'building_brick') {
      const isTeal = obs.kind === 'building_teal';
      const wall = isTeal ? '#468776' : '#704438';
      const wallMid = isTeal ? '#3d7768' : '#5e372d';
      const wallDark = isTeal ? '#2d594e' : '#452820';
      const roof = isTeal ? '#484f5c' : '#4a4347';
      const roofInner = isTeal ? '#3c424e' : '#3d373b';
      const trim = '#d2c2ac';
      const trimShade = '#a69681';
      const hashSeed = Math.abs((obs.x * 73) ^ (obs.y * 139));

      // Ground contact shadow + ink outer outline
      ctx.fillStyle = 'rgba(8, 10, 14, 0.34)';
      ctx.fillRect(ox - 2, oy + obs.h, obs.w + 8, 9);
      ctx.fillStyle = '#0e1013';
      ctx.fillRect(ox, oy, obs.w, obs.h);

      // Roof top half with stone parapet bezel & gravel depth
      const roofH = Math.round(obs.h * 0.46);
      ctx.fillStyle = trim;
      ctx.fillRect(ox + 2, oy + 2, obs.w - 4, roofH);
      ctx.fillStyle = trimShade;
      ctx.fillRect(ox + 5, oy + roofH - 3, obs.w - 10, 5);
      ctx.fillStyle = roof;
      ctx.fillRect(ox + 6, oy + 6, obs.w - 12, roofH - 9);
      ctx.fillStyle = roofInner;
      ctx.fillRect(ox + 10, oy + 10, obs.w - 20, Math.max(4, roofH - 17));
      // Gravel seam + rooftop HVAC / skylight units
      ctx.fillStyle = 'rgba(18, 20, 26, 0.38)';
      ctx.fillRect(ox + 14, oy + 11, 18, 11);
      ctx.fillStyle = '#6c7584';
      ctx.fillRect(ox + 15, oy + 12, 16, 9);
      ctx.fillStyle = '#252b34';
      ctx.fillRect(ox + 18, oy + 14, 5, 5);
      ctx.fillRect(ox + 25, oy + 14, 4, 5);
      // Skylight / vent pipe on right side
      ctx.fillStyle = '#181c22';
      ctx.fillRect(ox + obs.w - 36, oy + 12, 18, 10);
      ctx.fillStyle = isTeal ? '#5f8b96' : '#85776f';
      ctx.fillRect(ox + obs.w - 34, oy + 14, 14, 6);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.fillRect(ox + obs.w - 33, oy + 14, 6, 3);

      // Front wall facade with mortar/brick courses
      const fy = oy + roofH;
      const fh = obs.h - roofH - 2;
      ctx.fillStyle = wall;
      ctx.fillRect(ox + 2, fy, obs.w - 4, fh);
      // Subtle horizontal masonry bands
      ctx.fillStyle = wallMid;
      for (let by = fy + 6; by < fy + fh - 6; by += 8) {
        ctx.fillRect(ox + 2, by, obs.w - 4, 1);
      }
      // Brick/plaster weathered flecks
      ctx.fillStyle = wallDark;
      ctx.fillRect(ox + 2, fy + fh - 7, obs.w - 4, 7);
      for (let bi = 0; bi < 6; bi++) {
        const bx = ox + 8 + ((hashSeed + bi * 29) % Math.max(12, obs.w - 22));
        const by = fy + 4 + ((hashSeed + bi * 17) % Math.max(8, fh - 14));
        ctx.fillRect(bx, by, 7 + (bi % 2) * 3, 3);
      }

      // Stepped concrete threshold & recessed doorway
      const dw = 20;
      const dh = Math.min(27, fh - 4);
      const dx = ox + Math.round(obs.w / 2 - dw / 2);
      const dy = oy + obs.h - dh - 2;
      ctx.fillStyle = '#8b8a82';
      ctx.fillRect(dx - 5, oy + obs.h - 2, dw + 10, 5);
      ctx.fillStyle = '#121518';
      ctx.fillRect(dx - 2, dy - 3, dw + 4, dh + 3);
      ctx.fillStyle = trimShade;
      ctx.fillRect(dx - 3, dy - 3, dw + 6, 2);
      ctx.fillStyle = isTeal ? '#353c47' : '#52413f';
      ctx.fillRect(dx, dy, dw, dh);
      // Door glass transom + brass handle
      ctx.fillStyle = (hashSeed & 1) === 0 ? '#7898a3' : '#b8945e';
      ctx.fillRect(dx + 3, dy + 3, dw - 6, 7);
      ctx.fillStyle = 'rgba(255, 240, 200, 0.35)';
      ctx.fillRect(dx + 4, dy + 4, 5, 3);
      ctx.fillStyle = '#d4a652';
      ctx.fillRect(dx + dw - 5, dy + Math.round(dh * 0.58), 2, 3);

      // Flanking storefront windows (mix of warm dusk glow, cool glass & cracked panes)
      const winPositions = [ox + 12, ox + obs.w - 30];
      for (let wi = 0; wi < winPositions.length; wi++) {
        const wx = winPositions[wi];
        const wh = Math.min(19, fh - 12);
        const litWarm = ((hashSeed >> wi) & 3) === 0;
        ctx.fillStyle = '#121518';
        ctx.fillRect(wx, fy + 6, 18, wh);
        ctx.fillStyle = litWarm ? '#c49d56' : '#638c9e';
        ctx.fillRect(wx + 2, fy + 8, 14, wh - 4);
        // Window reflection diagonal + muntin cross
        ctx.fillStyle = litWarm ? '#f0d892' : '#a6cddb';
        ctx.fillRect(wx + 3, fy + 9, 5, Math.max(4, wh - 11));
        ctx.fillStyle = '#1c2228';
        ctx.fillRect(wx + 8, fy + 8, 1, wh - 4);
        ctx.fillRect(wx + 2, fy + 8 + Math.floor((wh - 4) * 0.55), 14, 1);
        // Stone sill ledge
        ctx.fillStyle = trim;
        ctx.fillRect(wx - 2, fy + 6 + wh - 1, 22, 3);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        ctx.fillRect(wx - 1, fy + 6 + wh + 2, 20, 2);
      }

      // Striped front overhang awning with crisp drop shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
      ctx.fillRect(ox + 5, oy + obs.h + 1, obs.w - 10, 4);
      ctx.fillStyle = '#14171c';
      ctx.fillRect(ox + 3, oy + obs.h - 5, obs.w - 6, 7);
      for (let ax = ox + 5; ax < ox + obs.w - 7; ax += 10) {
        const stripe = Math.floor((ax - ox) / 10) % 2 === 0;
        ctx.fillStyle = stripe ? (isTeal ? '#367566' : '#8f3f31') : '#d4c6ae';
        ctx.fillRect(ax, oy + obs.h - 4, 5, 5);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
        ctx.fillRect(ax, oy + obs.h - 1, 5, 2);
      }
    } else if (obs.kind === 'dumpster') {
      ctx.fillStyle = '#0e1114';
      ctx.fillRect(ox, oy, obs.w, obs.h);
      ctx.fillStyle = '#257a5e';
      ctx.fillRect(ox + 2, oy + 2, obs.w - 4, obs.h - 4);
      // Recessed twin lids + rib lines
      ctx.fillStyle = '#181e26';
      ctx.fillRect(ox + 4, oy + 4, Math.round(obs.w / 2 - 5), 11);
      ctx.fillRect(ox + Math.round(obs.w / 2 + 1), oy + 4, Math.round(obs.w / 2 - 5), 11);
      ctx.fillStyle = '#2b3440';
      ctx.fillRect(ox + 6, oy + 6, Math.round(obs.w / 2 - 9), 2);
      ctx.fillRect(ox + Math.round(obs.w / 2 + 3), oy + 6, Math.round(obs.w / 2 - 9), 2);
      ctx.fillStyle = '#38a380';
      ctx.fillRect(ox + 4, oy + 17, obs.w - 8, 5);
      // Steel lift bar + hazard sticker
      ctx.fillStyle = '#4c5866';
      ctx.fillRect(ox + 3, oy + 16, obs.w - 6, 1);
      ctx.fillStyle = '#d4822e';
      ctx.fillRect(ox + 8, oy + 19, 8, 3);
      ctx.fillStyle = '#1c242b';
      ctx.fillRect(ox + 10, oy + 20, 4, 1);
    } else if (obs.kind === 'bench') {
      ctx.fillStyle = '#121216';
      ctx.fillRect(ox, oy, obs.w, obs.h);
      ctx.fillStyle = '#8c5a38';
      ctx.fillRect(ox + 2, oy + 2, obs.w - 4, 6);
      ctx.fillStyle = '#a86e46';
      ctx.fillRect(ox + 2, oy + 10, obs.w - 4, 5);
      ctx.fillStyle = '#2a303a';
      ctx.fillRect(ox + 4, oy + 15, 4, 4);
      ctx.fillRect(ox + obs.w - 8, oy + 15, 4, 4);
    } else if (obs.kind === 'fence') {
      ctx.fillStyle = '#12151a';
      ctx.fillRect(ox, oy, 6, obs.h);
      ctx.fillRect(ox + obs.w - 6, oy, 6, obs.h);
      ctx.fillStyle = '#6c7385';
      ctx.fillRect(ox + 1, oy + 1, 4, obs.h - 2);
      ctx.fillRect(ox + obs.w - 5, oy + 1, 4, obs.h - 2);
      ctx.fillRect(ox + 4, oy + 3, obs.w - 8, 2);
      ctx.fillRect(ox + 4, oy + obs.h - 5, obs.w - 8, 2);
      ctx.strokeStyle = 'rgba(130, 140, 160, 0.55)';
      ctx.lineWidth = 1;
      for (let fx = ox + 8; fx < ox + obs.w - 6; fx += 8) {
        ctx.beginPath();
        ctx.moveTo(fx, oy + 3);
        ctx.lineTo(fx + 5, oy + obs.h - 4);
        ctx.stroke();
      }
    } else if (obs.kind === 'water_tower') {
      ctx.fillStyle = '#101216';
      ctx.beginPath();
      ctx.arc(ox + obs.w / 2, oy + obs.h / 2, obs.w / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5c4b40';
      ctx.beginPath();
      ctx.arc(ox + obs.w / 2, oy + obs.h / 2, obs.w / 2 - 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#756052';
      ctx.beginPath();
      ctx.arc(ox + obs.w / 2 - 2, oy + obs.h / 2 - 3, obs.w / 2 - 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#313640';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ox + obs.w / 2, oy + obs.h / 2, obs.w / 2 - 14, 0, Math.PI * 2);
      ctx.stroke();
    } else if (obs.kind === 'fountain') {
      ctx.fillStyle = '#14171c';
      ctx.fillRect(ox, oy, obs.w, obs.h);
      ctx.fillStyle = '#555d69';
      ctx.fillRect(ox + 3, oy + 3, obs.w - 6, obs.h - 6);
      ctx.fillStyle = '#6c7584';
      ctx.fillRect(ox + 6, oy + 6, obs.w - 12, obs.h - 12);
      ctx.fillStyle = '#28455c';
      ctx.fillRect(ox + 10, oy + 10, obs.w - 20, obs.h - 20);
    } else if (obs.kind === 'planter') {
      ctx.fillStyle = '#14171c';
      ctx.fillRect(ox, oy, obs.w, obs.h);
      ctx.fillStyle = '#4e5563';
      ctx.fillRect(ox + 2, oy + 2, obs.w - 4, obs.h - 4);
      ctx.fillStyle = '#3d5239';
      ctx.fillRect(ox + 6, oy + 6, obs.w - 12, obs.h - 12);
      ctx.fillStyle = '#6d8746';
      ctx.fillRect(ox + 10, oy + 9, Math.max(8, obs.w - 24), 10);
    } else if (obs.kind === 'crypt') {
      ctx.fillStyle = '#121618';
      ctx.fillRect(ox, oy, obs.w, obs.h);
      ctx.fillStyle = '#4a5054';
      ctx.fillRect(ox + 2, oy + 2, obs.w - 4, obs.h - 4);
      ctx.fillStyle = '#5e666b';
      ctx.fillRect(ox + 6, oy + 6, obs.w - 12, obs.h - 18);
      ctx.fillStyle = '#22272a';
      ctx.fillRect(ox + obs.w / 2 - 10, oy + obs.h - 12, 20, 10);
      ctx.fillStyle = '#3f5b47';
      ctx.fillRect(ox + 4, oy + 2, 18, 6);
    } else if (obs.kind === 'headstone') {
      ctx.fillStyle = '#14181b';
      ctx.fillRect(ox, oy, obs.w, obs.h);
      ctx.fillStyle = '#565f66';
      ctx.fillRect(ox + 2, oy + 2, obs.w - 4, obs.h - 4);
      ctx.fillStyle = '#6e7880';
      ctx.fillRect(ox + 4, oy + 4, obs.w - 8, 10);
      ctx.fillStyle = '#2d3238';
      ctx.fillRect(ox + obs.w / 2 - 1, oy + 12, 2, 12);
      ctx.fillRect(ox + obs.w / 2 - 5, oy + 15, 10, 2);
    } else if (obs.kind === 'pillar') {
      ctx.fillStyle = '#14171d';
      ctx.fillRect(ox, oy, obs.w, obs.h);
      ctx.fillStyle = '#4c5463';
      ctx.fillRect(ox + 2, oy + 2, obs.w - 4, obs.h - 4);
      ctx.fillStyle = '#697385';
      ctx.fillRect(ox + 4, oy + 4, obs.w - 8, 10);
      ctx.fillStyle = '#bf8e2d';
      ctx.fillRect(ox + 2, oy + obs.h - 10, obs.w - 4, 5);
    } else if (obs.kind === 'skylight') {
      ctx.fillStyle = '#16171d';
      ctx.fillRect(ox, oy, obs.w, obs.h);
      ctx.fillStyle = '#555c69';
      ctx.fillRect(ox + 3, oy + 3, obs.w - 6, obs.h - 6);
      ctx.fillStyle = '#28394a';
      ctx.fillRect(ox + 8, oy + 8, obs.w - 16, obs.h - 16);
      ctx.fillStyle = '#44637d';
      ctx.fillRect(ox + 12, oy + 12, 34, 16);
      ctx.fillStyle = '#3b4250';
      ctx.fillRect(ox + obs.w / 2 - 2, oy + 6, 4, obs.h - 12);
      ctx.fillRect(ox + 6, oy + obs.h / 2 - 2, obs.w - 12, 4);
    } else if (obs.kind === 'acunit') {
      ctx.fillStyle = '#16171d';
      ctx.fillRect(ox, oy, obs.w, obs.h);
      ctx.fillStyle = '#585c66';
      ctx.fillRect(ox + 2, oy + 2, obs.w - 4, obs.h - 4);
      ctx.fillStyle = '#737782';
      ctx.fillRect(ox + 4, oy + 4, obs.w - 8, 8);
      ctx.fillStyle = '#22252c';
      ctx.fillRect(ox + 10, oy + 15, 22, 22);
      ctx.fillRect(ox + obs.w - 32, oy + 15, 22, 22);
      ctx.fillStyle = '#424752';
      ctx.fillRect(ox + 19, oy + 15, 4, 22);
      ctx.fillRect(ox + obs.w - 23, oy + 15, 4, 22);
    } else {
      ctx.fillStyle = '#181415';
      ctx.fillRect(ox, oy, obs.w, obs.h);
      ctx.fillStyle = '#6d543c';
      ctx.fillRect(ox + 2, oy + 2, obs.w - 4, obs.h - 4);
      ctx.fillStyle = '#8b6e4f';
      ctx.fillRect(ox + 4, oy + 4, obs.w - 8, 8);
    }
  }

  // Non-blocking regional Filipino landmarks & street dressing (clear sightlines & zombie routes)
  const localRand = seededRand(hash2i(1337, chunk.cx + 11, chunk.cy - 7));
  if (chunk.biome === 'square') {
    // Luzon Barangay Duskward: estero drainage grate, "100% Flood-Free" blue tarp, monoblock chair & tsinelas
    const gx = 200 + Math.floor(localRand() * 140);
    const gy = CHUNK_H - 132;
    ctx.fillStyle = '#1a2026';
    ctx.fillRect(gx, gy, 54, 18);
    ctx.fillStyle = '#38424d';
    for (let sx = 4; sx < 50; sx += 8) ctx.fillRect(gx + sx, gy + 2, 4, 14);
    // Blue flood-control tarp
    ctx.fillStyle = '#24588a';
    ctx.fillRect(gx + 58, gy + 2, 26, 12);
    ctx.fillStyle = '#dce8f5';
    ctx.fillRect(gx + 61, gy + 5, 20, 2);
    // Overturned white monoblock chair + worn tsinelas
    ctx.fillStyle = '#dcdcd4';
    ctx.fillRect(gx - 26, gy + 4, 10, 8);
    ctx.fillStyle = '#a8a89f';
    ctx.fillRect(gx - 26, gy + 11, 10, 3);
    ctx.fillStyle = '#3675a8';
    ctx.fillRect(gx - 12, gy + 10, 4, 2);
    // Covered-court center paint lines hint
    if (localRand() < 0.55) {
      ctx.strokeStyle = 'rgba(220, 212, 185, 0.22)';
      ctx.lineWidth = 3;
      ctx.strokeRect(CHUNK_W / 2 - 96, CHUNK_H / 2 - 58, 192, 116);
    }
  } else if (chunk.biome === 'rooftop') {
    // Visayas Port / Landing: weathered pier planks, seawall bollards & blue fish-market tarp
    ctx.fillStyle = '#3c464f';
    ctx.fillRect(40, CHUNK_H - 58, CHUNK_W - 80, 14);
    ctx.fillStyle = '#5c4d3c';
    for (let px = 64; px < CHUNK_W - 96; px += 28) {
      ctx.fillRect(px, CHUNK_H - 56, 22, 10);
    }
    // Seawall mooring bollards
    for (let bx = 90; bx < CHUNK_W - 100; bx += 220) {
      ctx.fillStyle = '#23282e';
      ctx.fillRect(bx, CHUNK_H - 64, 10, 10);
      ctx.fillStyle = '#c9a24b';
      ctx.fillRect(bx + 2, CHUNK_H - 62, 6, 3);
    }
    // Fish-market / icehouse tarp accent
    ctx.fillStyle = '#2a6f7a';
    ctx.fillRect(110, 62, 64, 18);
    ctx.fillStyle = 'rgba(225, 240, 245, 0.45)';
    ctx.fillRect(114, 66, 56, 3);
  } else if (chunk.biome === 'cemetery') {
    // Mindanao Delta Station: evacuation center stencil & water tower base ring
    ctx.fillStyle = 'rgba(218, 224, 214, 0.16)';
    ctx.fillRect(CHUNK_W / 2 - 52, CHUNK_H / 2 - 12, 104, 24);
    ctx.strokeStyle = 'rgba(130, 175, 165, 0.25)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(CHUNK_W / 2 + 170, 140, 34, 0, Math.PI * 2);
    ctx.stroke();
    // Delta dike edge strip
    ctx.fillStyle = '#33403c';
    ctx.fillRect(36, 44, CHUNK_W - 72, 10);
  }

  // Draw lush layered trees last so canopies overlap ground decor cleanly
  for (const d of chunk.decor) {
    if (d.kind === 'tree_sm' || d.kind === 'tree_md' || d.kind === 'tree_lg') {
      drawTreeSprite(ctx, d.x, d.y, d.w, chunk.biome);
    }
  }

  // LRU eviction
  chunkCanvasCache.set(cacheKey, c);
  if (chunkCanvasCache.size > MAX_CHUNK_CANVASES) {
    const oldest = chunkCanvasCache.keys().next().value;
    if (oldest) chunkCanvasCache.delete(oldest);
  }
  return c;
}

// ---- Per-Chunk Lightweight Decal Canvas Cache (infinite gore/scorch/splatter!) ----

export function getChunkDecalCanvas(
  key: string,
  createIfMissing = true,
  worldSeed = 0
): HTMLCanvasElement | null {
  const cacheKey = worldSeed ? `${worldSeed}:${key}` : key;
  const existing = decalCanvasCache.get(cacheKey);
  if (existing) {
    decalCanvasCache.delete(cacheKey);
    decalCanvasCache.set(cacheKey, existing);
    return existing;
  }
  if (!createIfMissing) return null;
  const c = document.createElement('canvas');
  c.width = DECAL_W;
  c.height = DECAL_H;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.setTransform(DECAL_SCALE, 0, 0, DECAL_SCALE, 0, 0);
  decalCanvasCache.set(cacheKey, c);
  if (decalCanvasCache.size > MAX_DECAL_CANVASES) {
    const oldest = decalCanvasCache.keys().next().value;
    if (oldest) decalCanvasCache.delete(oldest);
  }
  return c;
}
