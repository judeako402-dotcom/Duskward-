import { ARENA_H, ARENA_LAMPS, ARENA_OBSTACLES, ARENA_W, getPixelBank, PROP_SPAWN_SPOTS, WALL_T } from './pixelArt';
import type { LampNode, MapId, RectObstacle } from './types';
import type { RegionId } from './regions';

export interface MapDef {
  id: MapId;
  name: string;
  regionalName: string;
  tagline: string;
  accent: string;
  regionId: RegionId;
  obstacles: RectObstacle[];
  lamps: LampNode[];
  propSpots: Array<{ x: number; y: number }>;
  leafPalette: string[];
  voidColor: string;
  hasFountain: boolean;
}

export const MAP_ORDER: MapId[] = ['square', 'cemetery', 'subway', 'rooftop'];

export const MAP_DEFS: Record<MapId, MapDef> = {
  square: {
    id: 'square',
    name: 'Town Square',
    regionalName: 'Barangay Duskward · Purok 4',
    tagline: 'Overgrown cobbles & fountain',
    accent: '#f5a623',
    regionId: 'luzon_purok',
    obstacles: ARENA_OBSTACLES,
    lamps: ARENA_LAMPS,
    propSpots: PROP_SPAWN_SPOTS,
    leafPalette: ['#c98234', '#9e5329', '#d9a441', '#7f422b'],
    voidColor: '#11141e',
    hasFountain: true,
  },
  cemetery: {
    id: 'cemetery',
    name: 'Cemetery',
    regionalName: 'Kagayan Delta · Riverfront',
    tagline: 'Crypts, fog & pale lanterns',
    accent: '#7cd1c8',
    regionId: 'mindanao_river',
    obstacles: [
      { id: 'crypt-c', kind: 'crypt', x: ARENA_W / 2 - 48, y: ARENA_H / 2 - 40, w: 96, h: 76, blocksBullets: true },
      { id: 'crypt-w', kind: 'crypt', x: 186, y: 170, w: 68, h: 52, blocksBullets: true },
      { id: 'crypt-e', kind: 'crypt', x: ARENA_W - 254, y: 170, w: 68, h: 52, blocksBullets: true },
      { id: 'hs-1', kind: 'headstone', x: 240, y: ARENA_H - 210, w: 28, h: 36, blocksBullets: true },
      { id: 'hs-2', kind: 'headstone', x: 310, y: ARENA_H - 180, w: 28, h: 36, blocksBullets: true },
      { id: 'hs-3', kind: 'headstone', x: ARENA_W - 268, y: ARENA_H - 210, w: 28, h: 36, blocksBullets: true },
      { id: 'hs-4', kind: 'headstone', x: ARENA_W - 338, y: ARENA_H - 180, w: 28, h: 36, blocksBullets: true },
      { id: 'hs-5', kind: 'headstone', x: ARENA_W / 2 - 144, y: 200, w: 28, h: 36, blocksBullets: true },
      { id: 'hs-6', kind: 'headstone', x: ARENA_W / 2 + 116, y: 200, w: 28, h: 36, blocksBullets: true },
    ],
    lamps: [
      { x: 158, y: 146, radius: 140, phase: 0.2 },
      { x: ARENA_W - 158, y: 146, radius: 140, phase: 1.5 },
      { x: 158, y: ARENA_H - 146, radius: 140, phase: 2.8 },
      { x: ARENA_W - 158, y: ARENA_H - 146, radius: 140, phase: 4.1 },
      { x: ARENA_W / 2 - 84, y: ARENA_H / 2 - 76, radius: 125, phase: 3.3 },
      { x: ARENA_W / 2 + 84, y: ARENA_H / 2 + 76, radius: 125, phase: 5.0 },
      { x: ARENA_W / 2 - 64, y: WALL_T + 14, radius: 95, phase: 1.1 },
      { x: ARENA_W / 2 + 64, y: ARENA_H - WALL_T - 14, radius: 95, phase: 2.6 },
    ],
    propSpots: [
      { x: 356, y: 290 },
      { x: ARENA_W - 356, y: 290 },
      { x: 366, y: ARENA_H - 270 },
      { x: ARENA_W - 366, y: ARENA_H - 270 },
      { x: ARENA_W / 2, y: 186 },
      { x: ARENA_W / 2, y: ARENA_H - 196 },
      { x: 164, y: ARENA_H / 2 },
      { x: ARENA_W - 164, y: ARENA_H / 2 },
      { x: 486, y: ARENA_H - 146 },
      { x: ARENA_W - 486, y: 146 },
    ],
    leafPalette: ['#7dd6c9', '#4a6b5c', '#9ee8df', '#547366'],
    voidColor: '#0e1416',
    hasFountain: false,
  },
  subway: {
    id: 'subway',
    name: 'Subway',
    regionalName: 'Barangay Duskward · Estero Culvert',
    tagline: 'Tiled platforms & dark rails',
    accent: '#ffd166',
    regionId: 'luzon_purok',
    obstacles: [
      { id: 'pil-nw', kind: 'pillar', x: 240, y: 186, w: 36, h: 36, blocksBullets: true },
      { id: 'pil-nc', kind: 'pillar', x: ARENA_W / 2 - 18, y: 186, w: 36, h: 36, blocksBullets: true },
      { id: 'pil-ne', kind: 'pillar', x: ARENA_W - 276, y: 186, w: 36, h: 36, blocksBullets: true },
      { id: 'pil-sw', kind: 'pillar', x: 240, y: ARENA_H - 222, w: 36, h: 36, blocksBullets: true },
      { id: 'pil-sc', kind: 'pillar', x: ARENA_W / 2 - 18, y: ARENA_H - 222, w: 36, h: 36, blocksBullets: true },
      { id: 'pil-se', kind: 'pillar', x: ARENA_W - 276, y: ARENA_H - 222, w: 36, h: 36, blocksBullets: true },
    ],
    lamps: [
      { x: 258, y: 168, radius: 155, phase: 0.4 },
      { x: ARENA_W / 2, y: 168, radius: 155, phase: 2.0 },
      { x: ARENA_W - 258, y: 168, radius: 155, phase: 3.7 },
      { x: 258, y: ARENA_H - 168, radius: 155, phase: 1.3 },
      { x: ARENA_W / 2, y: ARENA_H - 168, radius: 155, phase: 4.5 },
      { x: ARENA_W - 258, y: ARENA_H - 168, radius: 155, phase: 5.4 },
      { x: 132, y: ARENA_H / 2, radius: 115, phase: 0.9 },
      { x: ARENA_W - 132, y: ARENA_H / 2, radius: 115, phase: 2.9 },
    ],
    propSpots: [
      { x: 372, y: 204 },
      { x: ARENA_W - 372, y: 204 },
      { x: 372, y: ARENA_H - 204 },
      { x: ARENA_W - 372, y: ARENA_H - 204 },
      { x: ARENA_W / 2 - 130, y: ARENA_H / 2 },
      { x: ARENA_W / 2 + 130, y: ARENA_H / 2 },
      { x: 152, y: 204 },
      { x: ARENA_W - 152, y: ARENA_H - 204 },
      { x: 480, y: 120 },
      { x: ARENA_W - 480, y: ARENA_H - 120 },
    ],
    leafPalette: ['#8592ad', '#626c82', '#adb8cc', '#525a6e'],
    voidColor: '#0e1118',
    hasFountain: false,
  },
  rooftop: {
    id: 'rooftop',
    name: 'Rooftop',
    regionalName: 'Puerto Claro Landing · Ferry Seawall',
    tagline: 'Tar deck, vents & sodium glare',
    accent: '#ff8a4c',
    regionId: 'visayas_port',
    obstacles: [
      { id: 'sky-c', kind: 'skylight', x: ARENA_W / 2 - 64, y: ARENA_H / 2 - 38, w: 128, h: 76, blocksBullets: true },
      { id: 'ac-nw', kind: 'acunit', x: 196, y: 174, w: 72, h: 48, blocksBullets: true },
      { id: 'ac-ne', kind: 'acunit', x: ARENA_W - 268, y: 174, w: 72, h: 48, blocksBullets: true },
      { id: 'ac-sw', kind: 'acunit', x: 196, y: ARENA_H - 222, w: 72, h: 48, blocksBullets: true },
      { id: 'ac-se', kind: 'acunit', x: ARENA_W - 268, y: ARENA_H - 222, w: 72, h: 48, blocksBullets: true },
    ],
    lamps: [
      { x: 158, y: 148, radius: 150, phase: 0.7 },
      { x: ARENA_W - 158, y: 148, radius: 150, phase: 2.1 },
      { x: 158, y: ARENA_H - 148, radius: 150, phase: 3.6 },
      { x: ARENA_W - 158, y: ARENA_H - 148, radius: 150, phase: 4.9 },
      { x: ARENA_W / 2 - 110, y: ARENA_H / 2 - 76, radius: 130, phase: 1.5 },
      { x: ARENA_W / 2 + 110, y: ARENA_H / 2 + 76, radius: 130, phase: 4.0 },
    ],
    propSpots: [
      { x: 380, y: 210 },
      { x: ARENA_W - 380, y: 210 },
      { x: 380, y: ARENA_H - 210 },
      { x: ARENA_W - 380, y: ARENA_H - 210 },
      { x: ARENA_W / 2, y: 176 },
      { x: ARENA_W / 2, y: ARENA_H - 176 },
      { x: 256, y: ARENA_H / 2 },
      { x: ARENA_W - 256, y: ARENA_H / 2 },
      { x: 480, y: ARENA_H - 132 },
      { x: ARENA_W - 480, y: 132 },
    ],
    leafPalette: ['#ff944d', '#ffd166', '#d45a3b', '#9e5329'],
    voidColor: '#0f101a',
    hasFountain: false,
  },
};

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function drawPerimeterWalls(
  ctx: CanvasRenderingContext2D,
  rand: () => number,
  fill: string,
  top: string,
  seam: string,
  trim: string | null
): void {
  const gateHalf = 58;
  const drawWallRect = (x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = '#101219';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = fill;
    ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
    ctx.fillStyle = top;
    ctx.fillRect(x + 4, y + 4, w - 8, Math.max(4, h - 14));
    ctx.fillStyle = seam;
    for (let bx = x + 16; bx < x + w - 4; bx += 22) ctx.fillRect(bx, y + 2, 2, h - 4);
    for (let by = y + 12; by < y + h - 4; by += 12) ctx.fillRect(x + 2, by, w - 4, 2);
    if (trim) {
      ctx.fillStyle = trim;
      for (let mx = x + 4; mx < x + w - 12; mx += 14) {
        if (rand() < 0.72) ctx.fillRect(mx, y + 2, 8 + Math.floor(rand() * 6), 4);
      }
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

  const drawGate = (x: number, y: number, w: number, h: number, horiz: boolean) => {
    ctx.fillStyle = '#0d0f16';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#2d3345';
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
  drawGate(ARENA_W / 2 - gateHalf, 0, gateHalf * 2, WALL_T, true);
  drawGate(ARENA_W / 2 - gateHalf, ARENA_H - WALL_T, gateHalf * 2, WALL_T, true);
  drawGate(0, ARENA_H / 2 - gateHalf, WALL_T, gateHalf * 2, false);
  drawGate(ARENA_W - WALL_T, ARENA_H / 2 - gateHalf, WALL_T, gateHalf * 2, false);
}

const mapCanvasCache = new Map<MapId, HTMLCanvasElement>();

export function getMapArenaCanvas(mapId: MapId): HTMLCanvasElement {
  const existing = mapCanvasCache.get(mapId);
  if (existing) return existing;

  if (mapId === 'square') {
    const base = getPixelBank().arenaCanvas;
    mapCanvasCache.set('square', base);
    return base;
  }

  const c = document.createElement('canvas');
  c.width = ARENA_W;
  c.height = ARENA_H;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  if (mapId === 'cemetery') {
    const rand = seededRand(90125);
    ctx.fillStyle = '#1f2d27';
    ctx.fillRect(0, 0, ARENA_W, ARENA_H);

    // Grass tufts & mossy earth patches
    const grass = ['#24362e', '#2a4035', '#1b2822', '#314b3c'];
    for (let y = 0; y < ARENA_H; y += 16) {
      for (let x = 0; x < ARENA_W; x += 16) {
        ctx.fillStyle = grass[Math.floor(rand() * grass.length)];
        ctx.fillRect(x, y, 16, 16);
        if (rand() < 0.28) {
          ctx.fillStyle = '#385745';
          ctx.fillRect(x + 4, y + 6, 2, 4);
          ctx.fillRect(x + 7, y + 5, 2, 5);
        }
      }
    }

    // Cross flagstone walkways to all 4 gates
    const stone = ['#3c434a', '#444c54', '#333a40'];
    for (let x = WALL_T; x < ARENA_W - WALL_T; x += 24) {
      for (let y = ARENA_H / 2 - 36; y < ARENA_H / 2 + 36; y += 24) {
        ctx.fillStyle = stone[Math.floor(rand() * stone.length)];
        ctx.fillRect(x + 1, y + 1, 22, 22);
      }
    }
    for (let y = WALL_T; y < ARENA_H - WALL_T; y += 24) {
      for (let x = ARENA_W / 2 - 36; x < ARENA_W / 2 + 36; x += 24) {
        ctx.fillStyle = stone[Math.floor(rand() * stone.length)];
        ctx.fillRect(x + 1, y + 1, 22, 22);
      }
    }

    drawPerimeterWalls(ctx, rand, '#343b42', '#475059', '#22272c', '#3c5e4a');

    for (const obs of MAP_DEFS.cemetery.obstacles) {
      ctx.fillStyle = 'rgba(8, 12, 12, 0.5)';
      ctx.fillRect(obs.x + 6, obs.y + 8, obs.w, obs.h);
      if (obs.kind === 'crypt') {
        ctx.fillStyle = '#14181a';
        ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
        ctx.fillStyle = '#4c545c';
        ctx.fillRect(obs.x + 2, obs.y + 2, obs.w - 4, obs.h - 4);
        ctx.fillStyle = '#626c75';
        ctx.fillRect(obs.x + 6, obs.y + 6, obs.w - 12, obs.h - 18);
        ctx.fillStyle = '#252a30';
        ctx.fillRect(obs.x + obs.w / 2 - 10, obs.y + obs.h - 12, 20, 10);
        ctx.fillStyle = '#3f634c';
        ctx.fillRect(obs.x + 4, obs.y + 2, 18, 6);
      } else {
        ctx.fillStyle = '#15191d';
        ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
        ctx.fillStyle = '#5c6670';
        ctx.fillRect(obs.x + 2, obs.y + 2, obs.w - 4, obs.h - 4);
        ctx.fillStyle = '#737f8c';
        ctx.fillRect(obs.x + 4, obs.y + 4, obs.w - 8, 10);
        ctx.fillStyle = '#2f353b';
        ctx.fillRect(obs.x + obs.w / 2 - 1, obs.y + 12, 2, 12);
        ctx.fillRect(obs.x + obs.w / 2 - 5, obs.y + 15, 10, 2);
      }
    }
  } else if (mapId === 'subway') {
    const rand = seededRand(44118);
    // Concrete platform tiles
    ctx.fillStyle = '#262b38';
    ctx.fillRect(0, 0, ARENA_W, ARENA_H);
    const tiles = ['#2f3645', '#343b4c', '#2b3140'];
    for (let y = 0; y < ARENA_H; y += 24) {
      for (let x = 0; x < ARENA_W; x += 24) {
        ctx.fillStyle = tiles[Math.floor(rand() * tiles.length)];
        ctx.fillRect(x + 1, y + 1, 22, 22);
      }
    }

    // Center recessed twin rail tracks lane
    const trackTop = ARENA_H / 2 - 76;
    const trackH = 152;
    ctx.fillStyle = '#15171e';
    ctx.fillRect(WALL_T, trackTop, ARENA_W - WALL_T * 2, trackH);
    // Wooden sleepers
    ctx.fillStyle = '#3d2f28';
    for (let x = WALL_T + 8; x < ARENA_W - WALL_T; x += 22) {
      ctx.fillRect(x, trackTop + 14, 10, 44);
      ctx.fillRect(x, trackTop + trackH - 58, 10, 44);
    }
    // Steel rails
    ctx.fillStyle = '#6d778a';
    ctx.fillRect(WALL_T, trackTop + 22, ARENA_W - WALL_T * 2, 4);
    ctx.fillRect(WALL_T, trackTop + 46, ARENA_W - WALL_T * 2, 4);
    ctx.fillRect(WALL_T, trackTop + trackH - 50, ARENA_W - WALL_T * 2, 4);
    ctx.fillRect(WALL_T, trackTop + trackH - 26, ARENA_W - WALL_T * 2, 4);

    // Yellow tactile hazard strips along both platform edges
    ctx.fillStyle = '#d9a429';
    ctx.fillRect(WALL_T, trackTop - 12, ARENA_W - WALL_T * 2, 10);
    ctx.fillRect(WALL_T, trackTop + trackH + 2, ARENA_W - WALL_T * 2, 10);
    ctx.fillStyle = '#8c6614';
    for (let x = WALL_T; x < ARENA_W - WALL_T; x += 12) {
      ctx.fillRect(x, trackTop - 10, 4, 6);
      ctx.fillRect(x, trackTop + trackH + 4, 4, 6);
    }

    drawPerimeterWalls(ctx, rand, '#353e4f', '#4b556b', '#1d222e', null);

    // Tiled concrete pillars
    for (const obs of MAP_DEFS.subway.obstacles) {
      ctx.fillStyle = 'rgba(8, 10, 16, 0.5)';
      ctx.fillRect(obs.x + 6, obs.y + 8, obs.w, obs.h);
      ctx.fillStyle = '#141721';
      ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
      ctx.fillStyle = '#525d73';
      ctx.fillRect(obs.x + 2, obs.y + 2, obs.w - 4, obs.h - 4);
      ctx.fillStyle = '#707d96';
      ctx.fillRect(obs.x + 4, obs.y + 4, obs.w - 8, 10);
      ctx.fillStyle = '#d9a429';
      ctx.fillRect(obs.x + 2, obs.y + obs.h - 10, obs.w - 4, 5);
    }
  } else {
    // Rooftop tar deck
    const rand = seededRand(77312);
    ctx.fillStyle = '#25262e';
    ctx.fillRect(0, 0, ARENA_W, ARENA_H);
    const tar = ['#2a2b34', '#2e303b', '#262730'];
    for (let y = 0; y < ARENA_H; y += 32) {
      for (let x = 0; x < ARENA_W; x += 32) {
        ctx.fillStyle = tar[Math.floor(rand() * tar.length)];
        ctx.fillRect(x + 1, y + 1, 30, 30);
        if (rand() < 0.22) {
          ctx.fillStyle = '#1d1e25';
          ctx.fillRect(x + 6, y + 10, 14, 2);
        }
      }
    }
    // Painted rooftop safety lane markings
    ctx.fillStyle = 'rgba(245, 166, 35, 0.22)';
    for (let x = 110; x < ARENA_W - 110; x += 56) {
      ctx.fillRect(x, 106, 30, 4);
      ctx.fillRect(x, ARENA_H - 110, 30, 4);
    }

    drawPerimeterWalls(ctx, rand, '#45434b', '#5d5b66', '#26252b', null);

    for (const obs of MAP_DEFS.rooftop.obstacles) {
      ctx.fillStyle = 'rgba(8, 8, 14, 0.52)';
      ctx.fillRect(obs.x + 6, obs.y + 8, obs.w, obs.h);
      if (obs.kind === 'skylight') {
        ctx.fillStyle = '#16171f';
        ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
        ctx.fillStyle = '#5a6375';
        ctx.fillRect(obs.x + 3, obs.y + 3, obs.w - 6, obs.h - 6);
        // Glass panes reflecting warm sodium twilight
        ctx.fillStyle = '#2b3e52';
        ctx.fillRect(obs.x + 8, obs.y + 8, obs.w - 16, obs.h - 16);
        ctx.fillStyle = '#476885';
        ctx.fillRect(obs.x + 12, obs.y + 12, 34, 16);
        ctx.fillStyle = '#3f4859';
        ctx.fillRect(obs.x + obs.w / 2 - 2, obs.y + 6, 4, obs.h - 12);
        ctx.fillRect(obs.x + 6, obs.y + obs.h / 2 - 2, obs.w - 12, 4);
      } else {
        // Metal AC ventilation unit
        ctx.fillStyle = '#16171f';
        ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
        ctx.fillStyle = '#5d616e';
        ctx.fillRect(obs.x + 2, obs.y + 2, obs.w - 4, obs.h - 4);
        ctx.fillStyle = '#787c8c';
        ctx.fillRect(obs.x + 4, obs.y + 4, obs.w - 8, 8);
        // Dual dark fan grilles
        ctx.fillStyle = '#242730';
        ctx.fillRect(obs.x + 10, obs.y + 15, 22, 22);
        ctx.fillRect(obs.x + obs.w - 32, obs.y + 15, 22, 22);
        ctx.fillStyle = '#444957';
        ctx.fillRect(obs.x + 19, obs.y + 15, 4, 22);
        ctx.fillRect(obs.x + obs.w - 23, obs.y + 15, 4, 22);
      }
    }
  }

  mapCanvasCache.set(mapId, c);
  return c;
}

// ---- Unified 2x2 Seamless Mega-World ----

export const WORLD_W = ARENA_W * 2; // 2496
export const WORLD_H = ARENA_H * 2; // 1600

export const QUADRANT_ORIGINS: Record<MapId, { x: number; y: number }> = {
  square: { x: 0, y: 0 },
  cemetery: { x: ARENA_W, y: 0 },
  subway: { x: 0, y: ARENA_H },
  rooftop: { x: ARENA_W, y: ARENA_H },
};

export function getBiomeAt(wx: number, wy: number): MapId {
  const east = wx >= ARENA_W;
  const south = wy >= ARENA_H;
  if (!east && !south) return 'square';
  if (east && !south) return 'cemetery';
  if (!east && south) return 'subway';
  return 'rooftop';
}

export interface WorldRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

// Wide open corridors connecting every adjacent biome seamlessly!
export const ARCH_H_HALF = 110; // vertical divider openings (220px wide)
export const ARCH_V_HALF = 120; // horizontal divider openings (240px wide)

// Internal wall segments along x=ARENA_W and y=ARENA_H with wide walkable archways
export const WORLD_INNER_WALLS: WorldRect[] = [
  // Vertical seam x = 1248 (thickness 80: 1208..1288)
  { x: ARENA_W - WALL_T, y: 0, w: WALL_T * 2, h: ARENA_H / 2 - ARCH_H_HALF },
  { x: ARENA_W - WALL_T, y: ARENA_H / 2 + ARCH_H_HALF, w: WALL_T * 2, h: ARENA_H / 2 - ARCH_H_HALF },
  { x: ARENA_W - WALL_T, y: ARENA_H, w: WALL_T * 2, h: ARENA_H / 2 - ARCH_H_HALF },
  { x: ARENA_W - WALL_T, y: ARENA_H + ARENA_H / 2 + ARCH_H_HALF, w: WALL_T * 2, h: ARENA_H / 2 - ARCH_H_HALF },

  // Horizontal seam y = 800 (thickness 80: 760..840)
  { x: 0, y: ARENA_H - WALL_T, w: ARENA_W / 2 - ARCH_V_HALF, h: WALL_T * 2 },
  { x: ARENA_W / 2 + ARCH_V_HALF, y: ARENA_H - WALL_T, w: ARENA_W / 2 - ARCH_V_HALF, h: WALL_T * 2 },
  { x: ARENA_W, y: ARENA_H - WALL_T, w: ARENA_W / 2 - ARCH_V_HALF, h: WALL_T * 2 },
  { x: ARENA_W + ARENA_W / 2 + ARCH_V_HALF, y: ARENA_H - WALL_T, w: ARENA_W / 2 - ARCH_V_HALF, h: WALL_T * 2 },
];

export const WORLD_OBSTACLES: RectObstacle[] = MAP_ORDER.flatMap((id) => {
  const o = QUADRANT_ORIGINS[id];
  return MAP_DEFS[id].obstacles.map((obs) => ({
    ...obs,
    id: `${id}-${obs.id}`,
    x: obs.x + o.x,
    y: obs.y + o.y,
  }));
});

export const WORLD_LAMPS: LampNode[] = MAP_ORDER.flatMap((id) => {
  const o = QUADRANT_ORIGINS[id];
  return MAP_DEFS[id].lamps.map((lamp) => ({
    ...lamp,
    x: lamp.x + o.x,
    y: lamp.y + o.y,
  }));
});

export const WORLD_PROP_SPOTS: Array<{ x: number; y: number; biome: MapId }> = MAP_ORDER.flatMap((id) => {
  const o = QUADRANT_ORIGINS[id];
  return MAP_DEFS[id].propSpots.map((sp) => ({
    x: sp.x + o.x,
    y: sp.y + o.y,
    biome: id,
  }));
});

// Outer world spawn gates (8 gates around the mega-world perimeter)
export const WORLD_SPAWN_GATES: Array<{ x: number; y: number; dx: number; dy: number }> = [
  { x: ARENA_W / 2, y: WALL_T + 14, dx: 0, dy: 1 },
  { x: ARENA_W + ARENA_W / 2, y: WALL_T + 14, dx: 0, dy: 1 },
  { x: ARENA_W / 2, y: WORLD_H - WALL_T - 14, dx: 0, dy: -1 },
  { x: ARENA_W + ARENA_W / 2, y: WORLD_H - WALL_T - 14, dx: 0, dy: -1 },
  { x: WALL_T + 14, y: ARENA_H / 2, dx: 1, dy: 0 },
  { x: WALL_T + 14, y: ARENA_H + ARENA_H / 2, dx: 1, dy: 0 },
  { x: WORLD_W - WALL_T - 14, y: ARENA_H / 2, dx: -1, dy: 0 },
  { x: WORLD_W - WALL_T - 14, y: ARENA_H + ARENA_H / 2, dx: -1, dy: 0 },
];

// Combined collision rects (internal divider walls + all biome obstacles)
export const WORLD_SOLID_RECTS: RectObstacle[] = [
  ...WORLD_INNER_WALLS.map((r, i) => ({
    id: `inner-wall-${i}`,
    kind: 'pillar' as const,
    x: r.x,
    y: r.y,
    w: r.w,
    h: r.h,
    blocksBullets: true,
  })),
  ...WORLD_OBSTACLES,
];

let cachedArchCanvas: HTMLCanvasElement | null = null;

export function getWorldArchwayOverlay(): HTMLCanvasElement {
  if (cachedArchCanvas) return cachedArchCanvas;
  const c = document.createElement('canvas');
  c.width = WORLD_W;
  c.height = WORLD_H;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const paintBridge = (x: number, y: number, w: number, h: number, accent: string, horiz: boolean) => {
    ctx.fillStyle = '#252b3b';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#32394f';
    if (horiz) {
      for (let bx = x + 6; bx < x + w - 6; bx += 18) ctx.fillRect(bx, y + 6, 12, h - 12);
      ctx.fillStyle = accent;
      ctx.fillRect(x, y, w, 4);
      ctx.fillRect(x, y + h - 4, w, 4);
    } else {
      for (let by = y + 6; by < y + h - 6; by += 18) ctx.fillRect(x + 6, by, w - 12, 12);
      ctx.fillStyle = accent;
      ctx.fillRect(x, y, 4, h);
      ctx.fillRect(x + w - 4, y, 4, h);
    }
  };

  // Paint the 4 wide seamless connecting bridges over the inner wall seams
  paintBridge(ARENA_W - WALL_T - 8, ARENA_H / 2 - ARCH_H_HALF, WALL_T * 2 + 16, ARCH_H_HALF * 2, '#7cd1c8', true);
  paintBridge(ARENA_W - WALL_T - 8, ARENA_H + ARENA_H / 2 - ARCH_H_HALF, WALL_T * 2 + 16, ARCH_H_HALF * 2, '#ff8a4c', true);
  paintBridge(ARENA_W / 2 - ARCH_V_HALF, ARENA_H - WALL_T - 8, ARCH_V_HALF * 2, WALL_T * 2 + 16, '#ffd166', false);
  paintBridge(ARENA_W + ARENA_W / 2 - ARCH_V_HALF, ARENA_H - WALL_T - 8, ARCH_V_HALF * 2, WALL_T * 2 + 16, '#f5a623', false);

  // Paint crisp corner pillars framing each archway cleanly
  for (const r of WORLD_INNER_WALLS) {
    ctx.fillStyle = '#141722';
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = '#363e54';
    ctx.fillRect(r.x + 4, r.y + 4, r.w - 8, r.h - 8);
    ctx.fillStyle = '#4a536e';
    ctx.fillRect(r.x + 6, r.y + 6, Math.max(4, r.w - 12), Math.max(4, r.h - 18));
  }

  // Painted biome signpost labels right beside each archway!
  ctx.font = '700 11px Silkscreen, monospace';
  ctx.textAlign = 'center';
  const sign = (txt: string, x: number, y: number, color: string) => {
    ctx.fillStyle = 'rgba(12, 15, 24, 0.88)';
    ctx.fillText(txt, x + 1, y + 1);
    ctx.fillStyle = color;
    ctx.fillText(txt, x, y);
  };

  sign('CEMETERY →  Kagayan Delta', ARENA_W - 118, ARENA_H / 2 + 4, '#7cd1c8');
  sign('← SQUARE  Barangay Duskward', ARENA_W + 112, ARENA_H / 2 + 4, '#f5a623');

  sign('ROOFTOP →  Puerto Claro', ARENA_W - 118, ARENA_H + ARENA_H / 2 + 4, '#ff8a4c');
  sign('← SUBWAY  Estero Culvert', ARENA_W + 112, ARENA_H + ARENA_H / 2 + 4, '#ffd166');

  sign('↓ SUBWAY  Barangay Duskward', ARENA_W / 2, ARENA_H - 64, '#ffd166');
  sign('↑ SQUARE  Purok 4', ARENA_W / 2, ARENA_H + 74, '#f5a623');

  sign('↓ ROOFTOP  Puerto Claro', ARENA_W + ARENA_W / 2, ARENA_H - 64, '#ff8a4c');
  sign('↑ CEMETERY  Kagayan Delta', ARENA_W + ARENA_W / 2, ARENA_H + 74, '#7cd1c8');

  cachedArchCanvas = c;
  return c;
}
