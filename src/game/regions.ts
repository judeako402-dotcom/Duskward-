import type { MapId } from './types';

/**
 * Stage 3 campaign region & boat-route data model.
 * Keeps regional campaign identity strictly separate from local biome/map themes (`MapId`).
 */
export type RegionId = 'luzon_purok' | 'visayas_port' | 'mindanao_river';

export interface RegionProfile {
  id: RegionId;
  name: string;
  islandGroup: 'Luzon' | 'Visayas' | 'Mindanao';
  summary: string;
  landmarks: readonly string[];
  primaryBiome: MapId;
  secondaryBiomes: readonly MapId[];
  ambientTint: string;
  nextRoutes: readonly RegionId[];
  crossingHazard: 'habagat_rain' | 'port_debris' | 'river_current';
  /** Normalized overview position [0..1] for national route map rendering */
  overviewX: number;
  overviewY: number;
}

export const REGION_PROFILES: Record<RegionId, RegionProfile> = {
  luzon_purok: {
    id: 'luzon_purok',
    name: 'Barangay Duskward (Purok 4)',
    islandGroup: 'Luzon',
    summary: 'Unfinished flood-control works, wet market stalls, sari-sari shutters, and a sealed highway.',
    landmarks: ['Wet Market', 'Estero Culvert', 'Barangay Hall'],
    primaryBiome: 'square',
    secondaryBiomes: ['subway', 'cemetery'],
    ambientTint: '#1f2836',
    nextRoutes: ['visayas_port'],
    crossingHazard: 'habagat_rain',
    overviewX: 0.44,
    overviewY: 0.28,
  },
  visayas_port: {
    id: 'visayas_port',
    name: 'Puerto Claro Landing',
    islandGroup: 'Visayas',
    summary: 'Salt-worn ferry landing, seawall alleys, and signal masts lashed by coastal squalls.',
    landmarks: ['Ferry Terminal', 'Seawall Market', 'Radio Mast'],
    primaryBiome: 'rooftop',
    secondaryBiomes: ['square'],
    ambientTint: '#1a2b33',
    nextRoutes: ['mindanao_river'],
    crossingHazard: 'port_debris',
    overviewX: 0.56,
    overviewY: 0.54,
  },
  mindanao_river: {
    id: 'mindanao_river',
    name: 'Kagayan Delta Station',
    islandGroup: 'Mindanao',
    summary: 'Riverfront market town with evacuation shelters, concrete dikes, and the last known relay.',
    landmarks: ['Delta Bridge', 'Evacuation Center', 'Water Tower'],
    primaryBiome: 'cemetery',
    secondaryBiomes: ['square', 'rooftop'],
    ambientTint: '#1d2926',
    nextRoutes: [],
    crossingHazard: 'river_current',
    overviewX: 0.62,
    overviewY: 0.8,
  },
};

export const REGION_BIOME_POOLS: Record<RegionId, readonly MapId[]> = {
  luzon_purok: [
    REGION_PROFILES.luzon_purok.primaryBiome,
    ...REGION_PROFILES.luzon_purok.secondaryBiomes,
  ],
  visayas_port: [
    REGION_PROFILES.visayas_port.primaryBiome,
    ...REGION_PROFILES.visayas_port.secondaryBiomes,
  ],
  mindanao_river: [
    REGION_PROFILES.mindanao_river.primaryBiome,
    ...REGION_PROFILES.mindanao_river.secondaryBiomes,
  ],
};

export const REGION_ORDER: readonly RegionId[] = [
  'luzon_purok',
  'visayas_port',
  'mindanao_river',
];
