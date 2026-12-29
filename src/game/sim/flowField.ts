/**
 * Coarse Dijkstra Flow Field centered on the player.
 * Recomputed periodically (~every 10 fixed ticks or when the player changes cell),
 * allowing hordes to steer cleanly around buildings, walls, and planters in O(1) per zombie.
 */
export interface SolidRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export class FlowField {
  public readonly cols: number;
  public readonly rows: number;
  public readonly cellSize: number;

  private originX = 0;
  private originY = 0;
  private targetCx = -99999;
  private targetCy = -99999;
  private ticksSinceBuild = 999;

  private readonly blocked: Uint8Array;
  private readonly dist: Int32Array;
  private readonly dirX: Float32Array;
  private readonly dirY: Float32Array;
  private readonly queue: Int32Array;

  constructor(cols = 31, rows = 31, cellSize = 48) {
    this.cols = cols;
    this.rows = rows;
    this.cellSize = cellSize;
    const total = cols * rows;
    this.blocked = new Uint8Array(total);
    this.dist = new Int32Array(total);
    this.dirX = new Float32Array(total);
    this.dirY = new Float32Array(total);
    this.queue = new Int32Array(total);
  }

  invalidate(): void {
    this.ticksSinceBuild = 999;
  }

  /**
   * Call once per fixed tick. Only rebuilds when `intervalTicks` elapsed or player moved cells.
   */
  update(
    playerX: number,
    playerY: number,
    obstacles: readonly SolidRect[],
    intervalTicks = 10,
    clearance = 10
  ): boolean {
    this.ticksSinceBuild++;
    const pCx = Math.floor(playerX / this.cellSize);
    const pCy = Math.floor(playerY / this.cellSize);
    if (this.ticksSinceBuild < intervalTicks && pCx === this.targetCx && pCy === this.targetCy) {
      return false;
    }

    this.ticksSinceBuild = 0;
    this.targetCx = pCx;
    this.targetCy = pCy;

    const halfCols = Math.floor(this.cols / 2);
    const halfRows = Math.floor(this.rows / 2);
    this.originX = (pCx - halfCols) * this.cellSize;
    this.originY = (pCy - halfRows) * this.cellSize;

    const total = this.cols * this.rows;
    this.blocked.fill(0);
    this.dist.fill(0x3fffffff);
    this.dirX.fill(0);
    this.dirY.fill(0);

    // Mark cells overlapped by solid rects
    const maxWorldX = this.originX + this.cols * this.cellSize;
    const maxWorldY = this.originY + this.rows * this.cellSize;
    for (let i = 0; i < obstacles.length; i++) {
      const o = obstacles[i];
      if (
        o.x + o.w + clearance < this.originX ||
        o.x - clearance > maxWorldX ||
        o.y + o.h + clearance < this.originY ||
        o.y - clearance > maxWorldY
      ) {
        continue;
      }
      const c0 = Math.max(0, Math.floor((o.x - clearance - this.originX) / this.cellSize));
      const c1 = Math.min(this.cols - 1, Math.floor((o.x + o.w + clearance - this.originX) / this.cellSize));
      const r0 = Math.max(0, Math.floor((o.y - clearance - this.originY) / this.cellSize));
      const r1 = Math.min(this.rows - 1, Math.floor((o.y + o.h + clearance - this.originY) / this.cellSize));
      for (let r = r0; r <= r1; r++) {
        const rowOff = r * this.cols;
        for (let c = c0; c <= c1; c++) {
          this.blocked[rowOff + c] = 1;
        }
      }
    }

    // Ensure target cell itself is always walkable
    const goalIdx = halfRows * this.cols + halfCols;
    this.blocked[goalIdx] = 0;
    this.dist[goalIdx] = 0;

    // 4-connected BFS / uniform Dijkstra from goal
    let qHead = 0;
    let qTail = 0;
    this.queue[qTail++] = goalIdx;

    while (qHead < qTail) {
      const idx = this.queue[qHead++];
      const d = this.dist[idx] + 1;
      const cx = idx % this.cols;
      const cy = (idx - cx) / this.cols;

      if (cx > 0) {
        const n = idx - 1;
        if (!this.blocked[n] && d < this.dist[n]) {
          this.dist[n] = d;
          this.queue[qTail++] = n;
        }
      }
      if (cx < this.cols - 1) {
        const n = idx + 1;
        if (!this.blocked[n] && d < this.dist[n]) {
          this.dist[n] = d;
          this.queue[qTail++] = n;
        }
      }
      if (cy > 0) {
        const n = idx - this.cols;
        if (!this.blocked[n] && d < this.dist[n]) {
          this.dist[n] = d;
          this.queue[qTail++] = n;
        }
      }
      if (cy < this.rows - 1) {
        const n = idx + this.cols;
        if (!this.blocked[n] && d < this.dist[n]) {
          this.dist[n] = d;
          this.queue[qTail++] = n;
        }
      }
    }

    // Precompute normalized gradient vectors (including diagonals when both sides are clear)
    for (let cy = 0; cy < this.rows; cy++) {
      for (let cx = 0; cx < this.cols; cx++) {
        const idx = cy * this.cols + cx;
        if (this.blocked[idx] || this.dist[idx] >= 0x3fffffff || idx === goalIdx) continue;
        let bestDist = this.dist[idx];
        let bx = 0;
        let by = 0;

        for (let dy = -1; dy <= 1; dy++) {
          const ny = cy + dy;
          if (ny < 0 || ny >= this.rows) continue;
          for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue;
            const nx = cx + dx;
            if (nx < 0 || nx >= this.cols) continue;
            // Prevent diagonal corner cutting through walls
            if (dx !== 0 && dy !== 0) {
              if (this.blocked[cy * this.cols + nx] || this.blocked[ny * this.cols + cx]) continue;
            }
            const nd = this.dist[ny * this.cols + nx];
            if (nd < bestDist) {
              bestDist = nd;
              bx = dx;
              by = dy;
            }
          }
        }

        const len = Math.hypot(bx, by);
        if (len > 0) {
          this.dirX[idx] = bx / len;
          this.dirY[idx] = by / len;
        }
      }
    }

    return true;
  }

  /**
   * Samples the unit flow vector at world position (x, y).
   * Returns null if outside the local grid or unreachable (caller falls back to direct steering).
   */
  sample(x: number, y: number): { dx: number; dy: number } | null {
    const cx = Math.floor((x - this.originX) / this.cellSize);
    const cy = Math.floor((y - this.originY) / this.cellSize);
    if (cx < 0 || cx >= this.cols || cy < 0 || cy >= this.rows) return null;
    const idx = cy * this.cols + cx;
    const dx = this.dirX[idx];
    const dy = this.dirY[idx];
    if (dx === 0 && dy === 0) return null;
    return { dx, dy };
  }
}
