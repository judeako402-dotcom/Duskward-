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
const MAX_DECAL_CANVASES = 16;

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
export function getChunkBiome(worldSeed: number, cx: number, cy: number): MapId {
  const regionScale = 3; // ~3x3 chunks per biome region (3744x2400px!)
  const rx = Math.floor(cx / regionScale);
  const ry = Math.floor(cy / regionScale);

  let bestDist = Infinity;
  let bestBiome: MapId = 'square';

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
        const bi = ((h >>> 16) + Math.abs(nrx * 3 + nry * 5)) % BIOMES.length;
        bestBiome = BIOMES[bi];
      }
    }
  }
  return bestBiome;
}

function buildBorderWalls(originX: number, originY: number, key: string): RectObstacle[] {
  const t = CHUNK_WALL_T;
  const hSegTop = CHUNK_H / 2 - CHUNK_ARCH_H_HALF;
  const vSegLeft = CHUNK_W / 2 - CHUNK_ARCH_V_HALF;
  const mk = (id: string, x: number, y: number, w: number, h: number): RectObstacle => ({
    id: `${key}:w:${id}`,
    kind: 'pillar',
    x: originX + x,
    y: originY + y,
    w,
    h,
    blocksBullets: true,
  });

  return [
    mk('nw', 0, 0, vSegLeft, t),
    mk('ne', CHUNK_W / 2 + CHUNK_ARCH_V_HALF, 0, vSegLeft, t),
    mk('sw', 0, CHUNK_H - t, vSegLeft, t),
    mk('se', CHUNK_W / 2 + CHUNK_ARCH_V_HALF, CHUNK_H - t, vSegLeft, t),
    mk('wn', 0, 0, t, hSegTop),
    mk('ws', 0, CHUNK_H / 2 + CHUNK_ARCH_H_HALF, t, hSegTop),
    mk('en', CHUNK_W - t, 0, t, hSegTop),
    mk('es', CHUNK_W - t, CHUNK_H / 2 + CHUNK_ARCH_H_HALF, t, hSegTop),
  ];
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

export function generateChunkData(worldSeed: number, cx: number, cy: number): ChunkData {
  const key = getChunkKey(cx, cy);
  const originX = cx * CHUNK_W;
  const originY = cy * CHUNK_H;
  const biome = getChunkBiome(worldSeed, cx, cy);
  const seed = hash2i(worldSeed, cx, cy);
  const rand = seededRand(seed);

  const isHomeChunk = cx === 0 && cy === 0;
  const obstacles: RectObstacle[] = [];
  const lamps: ChunkLampNode[] = [];
  const propSpots: Array<{ x: number; y: number }> = [];
  const barricades: ChunkBarricadeSpec[] = [];
  const graveSpots: ChunkGraveSpec[] = [];
  const coverZones: CoverZone[] = [];
  const decor: DecorProp[] = [];

  const hasFountain = biome === 'square' && (isHomeChunk || rand() < 0.58);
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
      if (roll < 0.48) {
        // Teal or Brick storefront building with overhead awning cover!
        const bw = 128 + Math.floor(rand() * 26);
        const bh = 74 + Math.floor(rand() * 14);
        const ox = q.x + 26 + Math.floor(rand() * Math.max(10, q.w - bw - 60));
        const oy = q.y + 20 + Math.floor(rand() * Math.max(10, q.h - bh - 70));
        if (canPlaceLocal(ox, oy, bw, bh, 24)) {
          obstacles.push({
            id: `${key}:bldg-${qi}`,
            kind: rand() < 0.55 ? 'building_teal' : 'building_brick',
            x: originX + ox,
            y: originY + oy,
            w: bw,
            h: bh,
            blocksBullets: true,
          });
          // Overhead awning protruding south for Acid Rain shelter!
          coverZones.push({
            x: originX + ox - 8,
            y: originY + oy + bh - 6,
            w: bw + 16,
            h: 48,
            kind: 'awning',
          });
          // Companion dumpster or bench next to building
          const dx = ox + bw + 14;
          const dy = oy + bh - 34;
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
            decor.push({ kind: 'trashbag', x: ox - 18, y: oy + bh - 20, w: 16, h: 16, seed: seed + qi });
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
      if (roll < 0.52) {
        const ox = q.x + 36 + Math.floor(rand() * 140);
        const oy = q.y + 24 + Math.floor(rand() * 72);
        if (canPlaceLocal(ox, oy, 78, 56, 20)) {
          obstacles.push({
            id: `${key}:cr-${qi}`,
            kind: 'crypt',
            x: originX + ox,
            y: originY + oy,
            w: 78,
            h: 56,
            blocksBullets: true,
          });
          coverZones.push({
            x: originX + ox - 16,
            y: originY + oy - 8,
            w: 110,
            h: 92,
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
      if (roll < 0.34) {
        const bw = 114;
        const bh = 68;
        const ox = q.x + 28 + Math.floor(rand() * 120);
        const oy = q.y + 24 + Math.floor(rand() * 72);
        if (canPlaceLocal(ox, oy, bw, bh, 22)) {
          obstacles.push({
            id: `${key}:ph-${qi}`,
            kind: 'building_brick',
            x: originX + ox,
            y: originY + oy,
            w: bw,
            h: bh,
            blocksBullets: true,
          });
          coverZones.push({
            x: originX + ox - 8,
            y: originY + oy + bh - 4,
            w: bw + 16,
            h: 48,
            kind: 'awning',
          });
        }
      } else if (roll < 0.56) {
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
  biome: MapId
): void {
  const leafDark = biome === 'cemetery' ? '#2c3d2f' : '#4a5a32';
  const leafMid = biome === 'cemetery' ? '#3d5440' : '#6c7c41';
  const leafHi = biome === 'cemetery' ? '#567054' : '#8fa052';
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
  const blobs = [
    { ox: -w * 0.2, oy: w * 0.44, r: w * 0.28 },
    { ox: w * 0.2, oy: w * 0.46, r: w * 0.26 },
    { ox: 0, oy: w * 0.3, r: w * 0.32 },
    { ox: -w * 0.14, oy: w * 0.18, r: w * 0.21 },
    { ox: w * 0.16, oy: w * 0.2, r: w * 0.2 },
    { ox: 0, oy: w * 0.08, r: w * 0.22 },
  ];
  // Outer dark ink outline
  ctx.fillStyle = '#121412';
  for (const b of blobs) {
    ctx.beginPath();
    ctx.arc(cx + b.ox, y + b.oy, b.r + 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Shadow foliage layer
  ctx.fillStyle = leafDark;
  for (const b of blobs) {
    ctx.beginPath();
    ctx.arc(cx + b.ox, y + b.oy + 1, b.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Mid foliage layer
  ctx.fillStyle = leafMid;
  for (const b of blobs) {
    ctx.beginPath();
    ctx.arc(cx + b.ox - 1, y + b.oy - 2, b.r * 0.84, 0, Math.PI * 2);
    ctx.fill();
  }
  // Sunlit olive top highlights
  ctx.fillStyle = leafHi;
  for (let i = 2; i < blobs.length; i++) {
    const b = blobs[i];
    ctx.beginPath();
    ctx.arc(cx + b.ox - 2, y + b.oy - b.r * 0.26, b.r * 0.48, 0, Math.PI * 2);
    ctx.fill();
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
  rand: () => number,
  wallFill: string,
  wallTop: string,
  wallSeam: string,
  trim: string | null,
  bridgeAccent: string,
  neighborBiomes: { n: MapId; s: MapId; w: MapId; e: MapId }
): void {
  const t = CHUNK_WALL_T;
  const hSegTop = CHUNK_H / 2 - CHUNK_ARCH_H_HALF;
  const vSegLeft = CHUNK_W / 2 - CHUNK_ARCH_V_HALF;

  const paintBridge = (x: number, y: number, w: number, h: number, horiz: boolean, accent: string) => {
    ctx.fillStyle = '#20242a';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#2c3138';
    if (horiz) {
      for (let bx = x + 6; bx < x + w - 6; bx += 22) ctx.fillRect(bx, y + 6, 14, h - 12);
      ctx.fillStyle = accent;
      ctx.fillRect(x, y, w, 3);
      ctx.fillRect(x, y + h - 3, w, 3);
    } else {
      for (let by = y + 6; by < y + h - 6; by += 22) ctx.fillRect(x + 6, by, w - 12, 14);
      ctx.fillStyle = accent;
      ctx.fillRect(x, y, 3, h);
      ctx.fillRect(x + w - 3, y, 3, h);
    }
  };

  paintBridge(CHUNK_W / 2 - CHUNK_ARCH_V_HALF, 0, CHUNK_ARCH_V_HALF * 2, t, false, bridgeAccent);
  paintBridge(CHUNK_W / 2 - CHUNK_ARCH_V_HALF, CHUNK_H - t, CHUNK_ARCH_V_HALF * 2, t, false, bridgeAccent);
  paintBridge(0, CHUNK_H / 2 - CHUNK_ARCH_H_HALF, t, CHUNK_ARCH_H_HALF * 2, true, bridgeAccent);
  paintBridge(CHUNK_W - t, CHUNK_H / 2 - CHUNK_ARCH_H_HALF, t, CHUNK_ARCH_H_HALF * 2, true, bridgeAccent);

  const drawWall = (x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = '#0e1013';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = wallFill;
    ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
    ctx.fillStyle = wallTop;
    ctx.fillRect(x + 4, y + 4, w - 8, Math.max(4, h - 12));
    ctx.fillStyle = wallSeam;
    for (let bx = x + 16; bx < x + w - 4; bx += 22) ctx.fillRect(bx, y + 2, 2, h - 4);
    for (let by = y + 12; by < y + h - 4; by += 12) ctx.fillRect(x + 2, by, w - 4, 2);
    if (trim) {
      ctx.fillStyle = trim;
      for (let mx = x + 4; mx < x + w - 12; mx += 16) {
        if (rand() < 0.65) ctx.fillRect(mx, y + 2, 8 + Math.floor(rand() * 6), 4);
      }
    }
  };

  drawWall(0, 0, vSegLeft, t);
  drawWall(CHUNK_W / 2 + CHUNK_ARCH_V_HALF, 0, vSegLeft, t);
  drawWall(0, CHUNK_H - t, vSegLeft, t);
  drawWall(CHUNK_W / 2 + CHUNK_ARCH_V_HALF, CHUNK_H - t, vSegLeft, t);
  drawWall(0, 0, t, hSegTop);
  drawWall(0, CHUNK_H / 2 + CHUNK_ARCH_H_HALF, t, hSegTop);
  drawWall(CHUNK_W - t, 0, t, hSegTop);
  drawWall(CHUNK_W - t, CHUNK_H / 2 + CHUNK_ARCH_H_HALF, t, hSegTop);

  // Subtle weathered biome signpost markers when crossing biome borders
  const labelFor: Record<MapId, { txt: string; color: string }> = {
    square: { txt: 'SQUARE', color: '#d4a253' },
    cemetery: { txt: 'CEMETERY', color: '#78b8ad' },
    subway: { txt: 'SUBWAY', color: '#c8b16a' },
    rooftop: { txt: 'ROOFTOP', color: '#c97c52' },
  };
  ctx.font = '700 10px "Silkscreen", "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  const sign = (txt: string, x: number, y: number, color: string) => {
    ctx.fillStyle = 'rgba(10, 12, 16, 0.85)';
    ctx.fillText(txt, x + 1, y + 1);
    ctx.fillStyle = color;
    ctx.fillText(txt, x, y);
  };
  if (neighborBiomes.e !== chunk.biome) {
    const l = labelFor[neighborBiomes.e];
    sign(`${l.txt} →`, CHUNK_W - 102, CHUNK_H / 2 + 4, l.color);
  }
  if (neighborBiomes.w !== chunk.biome) {
    const l = labelFor[neighborBiomes.w];
    sign(`← ${l.txt}`, 102, CHUNK_H / 2 + 4, l.color);
  }
  if (neighborBiomes.n !== chunk.biome) {
    const l = labelFor[neighborBiomes.n];
    sign(`↑ ${l.txt}`, CHUNK_W / 2, 66, l.color);
  }
  if (neighborBiomes.s !== chunk.biome) {
    const l = labelFor[neighborBiomes.s];
    sign(`↓ ${l.txt}`, CHUNK_W / 2, CHUNK_H - 58, l.color);
  }
}

export function getChunkCanvas(worldSeed: number, chunk: ChunkData): HTMLCanvasElement {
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
    n: getChunkBiome(worldSeed, chunk.cx, chunk.cy - 1),
    s: getChunkBiome(worldSeed, chunk.cx, chunk.cy + 1),
    w: getChunkBiome(worldSeed, chunk.cx - 1, chunk.cy),
    e: getChunkBiome(worldSeed, chunk.cx + 1, chunk.cy),
  };

  // Brightened Dusk-Lit Biome Ground Palettes (eliminates pitch-black empty grids!)
  if (chunk.biome === 'square') {
    ctx.fillStyle = '#3d424a';
    ctx.fillRect(0, 0, CHUNK_W, CHUNK_H);
    const cobbles = ['#5c6169', '#646a73', '#6b717a', '#555b63', '#61666f'];
    const tw = 24;
    const th = 16;
    for (let row = 0; row < Math.ceil(CHUNK_H / th); row++) {
      const off = row % 2 === 0 ? 0 : tw / 2;
      for (let col = -1; col < Math.ceil(CHUNK_W / tw) + 1; col++) {
        const x = col * tw + off;
        const y = row * th;
        const cx = x + tw / 2;
        const cy = y + th / 2;
        const distC = Math.hypot(cx - CHUNK_W / 2, cy - CHUNK_H / 2);
        let fill = cobbles[Math.floor(rand() * cobbles.length)];
        if (chunk.hasFountain && distC > 84 && distC < 134) {
          fill = (row + col) % 2 === 0 ? '#7c786e' : '#6b675e';
        } else if (Math.abs(cx - CHUNK_W / 2) < 64 || Math.abs(cy - CHUNK_H / 2) < 64) {
          if (rand() < 0.78) fill = '#736f66';
        }
        ctx.fillStyle = fill;
        ctx.fillRect(x + 1, y + 1, tw - 2, th - 2);
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fillRect(x + 1, y + 1, tw - 2, 2);
      }
    }
    drawChunkBordersAndBridges(ctx, chunk, rand, '#4b515a', '#646c75', '#2a2f36', '#5e784f', '#d9a441', neighborBiomes);
  } else if (chunk.biome === 'cemetery') {
    const grass = ['#44614b', '#4d6e55', '#3c5442', '#56785e'];
    for (let y = 0; y < CHUNK_H; y += 16) {
      for (let x = 0; x < CHUNK_W; x += 16) {
        ctx.fillStyle = grass[Math.floor(rand() * grass.length)];
        ctx.fillRect(x, y, 16, 16);
        if (rand() < 0.3) {
          ctx.fillStyle = '#688f6c';
          ctx.fillRect(x + 4, y + 6, 2, 4);
          ctx.fillRect(x + 8, y + 5, 2, 5);
        }
      }
    }
    const stone = ['#747d82', '#808a8f', '#646c70'];
    for (let x = CHUNK_WALL_T; x < CHUNK_W - CHUNK_WALL_T; x += 24) {
      for (let y = CHUNK_H / 2 - 44; y < CHUNK_H / 2 + 44; y += 24) {
        ctx.fillStyle = stone[Math.floor(rand() * stone.length)];
        ctx.fillRect(x + 1, y + 1, 22, 22);
      }
    }
    for (let y = CHUNK_WALL_T; y < CHUNK_H - CHUNK_WALL_T; y += 24) {
      for (let x = CHUNK_W / 2 - 44; x < CHUNK_W / 2 + 44; x += 24) {
        ctx.fillStyle = stone[Math.floor(rand() * stone.length)];
        ctx.fillRect(x + 1, y + 1, 22, 22);
      }
    }
    drawChunkBordersAndBridges(ctx, chunk, rand, '#454e52', '#5d686e', '#262b2e', '#4d7357', '#78bfb5', neighborBiomes);
  } else if (chunk.biome === 'subway') {
    const tiles = ['#616873', '#6b727d', '#575e69'];
    for (let y = 0; y < CHUNK_H; y += 24) {
      for (let x = 0; x < CHUNK_W; x += 24) {
        ctx.fillStyle = tiles[Math.floor(rand() * tiles.length)];
        ctx.fillRect(x + 1, y + 1, 22, 22);
        if ((x / 24 + y / 24) % 4 === 0) {
          ctx.fillStyle = 'rgba(255,255,255,0.05)';
          ctx.fillRect(x + 2, y + 2, 20, 4);
        }
      }
    }
    const trackTop = CHUNK_H / 2 - 76;
    const trackH = 152;
    ctx.fillStyle = '#25282e';
    ctx.fillRect(0, trackTop, CHUNK_W, trackH);
    ctx.fillStyle = '#5c4536';
    for (let x = 8; x < CHUNK_W; x += 22) {
      ctx.fillRect(x, trackTop + 14, 10, 44);
      ctx.fillRect(x, trackTop + trackH - 58, 10, 44);
    }
    ctx.fillStyle = '#9aa5b5';
    ctx.fillRect(0, trackTop + 22, CHUNK_W, 4);
    ctx.fillRect(0, trackTop + 46, CHUNK_W, 4);
    ctx.fillRect(0, trackTop + trackH - 50, CHUNK_W, 4);
    ctx.fillRect(0, trackTop + trackH - 26, CHUNK_W, 4);
    ctx.fillStyle = '#dfa83c';
    ctx.fillRect(0, trackTop - 12, CHUNK_W, 10);
    ctx.fillRect(0, trackTop + trackH + 2, CHUNK_W, 10);
    ctx.fillStyle = '#946819';
    for (let x = 0; x < CHUNK_W; x += 12) {
      ctx.fillRect(x, trackTop - 10, 4, 6);
      ctx.fillRect(x, trackTop + trackH + 4, 4, 6);
    }
    drawChunkBordersAndBridges(ctx, chunk, rand, '#454d59', '#616c7d', '#242930', null, '#e3be5b', neighborBiomes);
  } else {
    // Rooftop: bright weathered concrete slabs + tan walkways + crisp painted safety markings!
    ctx.fillStyle = '#40444d';
    ctx.fillRect(0, 0, CHUNK_W, CHUNK_H);
    const slabs = ['#5f646e', '#696e78', '#575c66', '#646973'];
    for (let y = 0; y < CHUNK_H; y += 32) {
      for (let x = 0; x < CHUNK_W; x += 32) {
        ctx.fillStyle = slabs[Math.floor(rand() * slabs.length)];
        ctx.fillRect(x + 1, y + 1, 30, 30);
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fillRect(x + 1, y + 1, 30, 2);
        if (rand() < 0.24) {
          ctx.fillStyle = '#484d57';
          ctx.fillRect(x + 6, y + 10, 14, 2);
        }
      }
    }
    // Painted crossing lane & hazard strips across rooftop yard
    ctx.fillStyle = 'rgba(130, 122, 108, 0.55)';
    ctx.fillRect(CHUNK_W / 2 - 48, CHUNK_WALL_T, 96, CHUNK_H - CHUNK_WALL_T * 2);
    ctx.fillRect(CHUNK_WALL_T, CHUNK_H / 2 - 44, CHUNK_W - CHUNK_WALL_T * 2, 88);
    ctx.fillStyle = 'rgba(224, 178, 92, 0.55)';
    for (let x = 100; x < CHUNK_W - 100; x += 52) {
      ctx.fillRect(x, 104, 28, 4);
      ctx.fillRect(x, CHUNK_H - 108, 28, 4);
    }
    drawChunkBordersAndBridges(ctx, chunk, rand, '#545156', '#706c73', '#2e2c30', null, '#d98c5f', neighborBiomes);
  }

  // Subtle shaded cover floor zones (awning / tunnel overhangs so players spot Acid Rain shelter instantly!)
  for (const cz of chunk.coverZones) {
    if (cz.kind === 'canopy') continue; // Tree canopy draws itself
    const zx = cz.x - chunk.originX;
    const zy = cz.y - chunk.originY;
    ctx.fillStyle = cz.kind === 'tunnel' ? 'rgba(10, 14, 18, 0.36)' : 'rgba(12, 16, 20, 0.28)';
    ctx.fillRect(zx, zy, cz.w, cz.h);
    ctx.strokeStyle = cz.kind === 'tunnel' ? 'rgba(140, 186, 178, 0.22)' : 'rgba(200, 150, 67, 0.18)';
    ctx.lineWidth = 1;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(zx + 1, zy + 1, cz.w - 2, cz.h - 2);
    ctx.setLineDash([]);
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
      const wall = isTeal ? '#4a8f7d' : '#6c4237';
      const wallDark = isTeal ? '#366b5e' : '#4f2f27';
      const roof = isTeal ? '#4f5563' : '#4d4649';
      const trim = '#d2c2ac';

      // Ink outer outline
      ctx.fillStyle = '#0e1013';
      ctx.fillRect(ox, oy, obs.w, obs.h);
      // Roof top half (Image 1 flat-stone roof parapet)
      const roofH = Math.round(obs.h * 0.48);
      ctx.fillStyle = trim;
      ctx.fillRect(ox + 2, oy + 2, obs.w - 4, roofH);
      ctx.fillStyle = roof;
      ctx.fillRect(ox + 7, oy + 7, obs.w - 14, roofH - 8);
      ctx.fillStyle = 'rgba(20, 22, 28, 0.35)';
      ctx.fillRect(ox + 16, oy + 12, 14, 8);
      ctx.fillRect(ox + obs.w - 38, oy + 16, 18, 6);

      // Front wall facade with weathered bricks/plaster
      const fy = oy + roofH;
      const fh = obs.h - roofH - 2;
      ctx.fillStyle = wall;
      ctx.fillRect(ox + 2, fy, obs.w - 4, fh);
      ctx.fillStyle = wallDark;
      ctx.fillRect(ox + 2, fy + fh - 6, obs.w - 4, 6);
      ctx.fillRect(ox + 12, fy + 6, 10, 4);
      ctx.fillRect(ox + obs.w - 28, fy + 10, 12, 4);

      // Doorway + arched windows (Image 1 style)
      const dw = 18;
      const dh = Math.min(26, fh - 4);
      const dx = ox + Math.round(obs.w / 2 - dw / 2);
      const dy = oy + obs.h - dh - 2;
      ctx.fillStyle = '#121518';
      ctx.fillRect(dx - 2, dy - 2, dw + 4, dh + 2);
      ctx.fillStyle = isTeal ? '#3b414c' : '#584846';
      ctx.fillRect(dx, dy, dw, dh);
      ctx.fillStyle = '#1b1f26';
      ctx.fillRect(dx + dw - 4, dy + Math.round(dh * 0.55), 2, 2);

      // Flanking windows
      const winPositions = [ox + 14, ox + obs.w - 30];
      for (const wx of winPositions) {
        ctx.fillStyle = '#121518';
        ctx.fillRect(wx, fy + 6, 16, Math.min(18, fh - 12));
        ctx.fillStyle = '#6c97a8';
        ctx.fillRect(wx + 2, fy + 8, 12, Math.min(14, fh - 16));
        ctx.fillStyle = '#9ec4d4';
        ctx.fillRect(wx + 3, fy + 9, 4, 6);
        ctx.fillStyle = trim;
        ctx.fillRect(wx - 1, fy + Math.min(22, fh - 8), 18, 3);
      }

      // Striped front overhang awning strip
      ctx.fillStyle = '#14171c';
      ctx.fillRect(ox + 4, oy + obs.h - 4, obs.w - 8, 6);
      for (let ax = ox + 6; ax < ox + obs.w - 8; ax += 12) {
        ctx.fillStyle = Math.floor((ax - ox) / 12) % 2 === 0 ? (isTeal ? '#3c7a6b' : '#8c4434') : '#c9bca8';
        ctx.fillRect(ax, oy + obs.h - 3, 6, 4);
      }
    } else if (obs.kind === 'dumpster') {
      ctx.fillStyle = '#0e1114';
      ctx.fillRect(ox, oy, obs.w, obs.h);
      ctx.fillStyle = '#2a8c6c';
      ctx.fillRect(ox + 2, oy + 2, obs.w - 4, obs.h - 4);
      ctx.fillStyle = '#1b2029';
      ctx.fillRect(ox + 4, oy + 4, Math.round(obs.w / 2 - 5), 11);
      ctx.fillRect(ox + Math.round(obs.w / 2 + 1), oy + 4, Math.round(obs.w / 2 - 5), 11);
      ctx.fillStyle = '#3cb089';
      ctx.fillRect(ox + 4, oy + 17, obs.w - 8, 5);
      ctx.fillStyle = '#d4822e';
      ctx.fillRect(ox + 8, oy + 19, 8, 3);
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

export function getChunkDecalCanvas(key: string, createIfMissing = true): HTMLCanvasElement | null {
  const existing = decalCanvasCache.get(key);
  if (existing) {
    decalCanvasCache.delete(key);
    decalCanvasCache.set(key, existing);
    return existing;
  }
  if (!createIfMissing) return null;
  const c = document.createElement('canvas');
  c.width = DECAL_W;
  c.height = DECAL_H;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.setTransform(DECAL_SCALE, 0, 0, DECAL_SCALE, 0, 0);
  decalCanvasCache.set(key, c);
  if (decalCanvasCache.size > MAX_DECAL_CANVASES) {
    const oldest = decalCanvasCache.keys().next().value;
    if (oldest) decalCanvasCache.delete(oldest);
  }
  return c;
}
