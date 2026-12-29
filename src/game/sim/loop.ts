/**
 * Fixed-timestep simulation accumulator with spiral-of-death clamping.
 * Keeps physics, movement, and cooldowns deterministic across 60/120/144Hz monitors.
 */
export const FIXED_DT = 1 / 60;
export const MAX_FRAME_TIME = 0.25;

export class FixedTimestepClock {
  private accumulator = 0;
  private lastTimestamp = 0;
  public readonly fixedDt: number;

  constructor(fixedDt = FIXED_DT) {
    this.fixedDt = fixedDt;
  }

  reset(now: number): void {
    this.lastTimestamp = now;
    this.accumulator = 0;
  }

  /**
   * Advances simulation in fixed steps and returns the render interpolation alpha in [0, 1).
   */
  advance(now: number, step: (dt: number) => void, maxSteps = 5): number {
    const frameTime = Math.min(Math.max((now - this.lastTimestamp) / 1000, 0), MAX_FRAME_TIME);
    this.lastTimestamp = now;
    this.accumulator += frameTime;

    let steps = 0;
    while (this.accumulator >= this.fixedDt && steps < maxSteps) {
      step(this.fixedDt);
      this.accumulator -= this.fixedDt;
      steps++;
    }
    if (steps >= maxSteps) {
      this.accumulator = 0;
    }
    return this.accumulator / this.fixedDt;
  }
}
