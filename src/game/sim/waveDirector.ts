/**
 * Wave Director intensity curve helper (Left 4 Dead style pacing):
 *   calm -> buildup -> peak -> breather
 * Returns a spawn-rate multiplier and phase label based on normalized wave progress [0, 1].
 */
export type WaveIntensityPhase = 'calm' | 'buildup' | 'peak' | 'breather';

export interface WaveIntensitySample {
  phase: WaveIntensityPhase;
  spawnRateMultiplier: number;
  specialChanceBonus: number;
}

export function sampleWaveIntensity(progress: number, isBloodMoon = false): WaveIntensitySample {
  const p = Math.max(0, Math.min(1, progress));
  if (isBloodMoon) {
    return { phase: 'peak', spawnRateMultiplier: 1.45, specialChanceBonus: 0.14 };
  }
  if (p < 0.22) {
    return { phase: 'calm', spawnRateMultiplier: 0.72, specialChanceBonus: -0.04 };
  }
  if (p < 0.55) {
    return { phase: 'buildup', spawnRateMultiplier: 1.0, specialChanceBonus: 0.02 };
  }
  if (p < 0.84) {
    return { phase: 'peak', spawnRateMultiplier: 1.32, specialChanceBonus: 0.08 };
  }
  return { phase: 'breather', spawnRateMultiplier: 0.6, specialChanceBonus: 0 };
}
