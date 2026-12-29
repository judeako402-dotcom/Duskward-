/**
 * Lightweight 2D Spatial Hash Grid for broad-phase collision & crowd-separation queries.
 * Rebuilt once per fixed tick; keeps bullet/AoE/separation checks near O(n).
 */
export interface SpatialItem {
  x: number;
  y: number;
  radius?: number;
}

export class SpatialHashGrid<T extends SpatialItem> {
  private readonly cells = new Map<number, T[]>();
  private readonly pool: T[][] = [];
  private readonly invCellSize: number;

  constructor(public readonly cellSize = 64) {
    this.invCellSize = 1 / cellSize;
  }

  private hashCell(cx: number, cy: number): number {
    // Integer hash safe across negative world coordinates (chunks extend in all directions)
    const hx = (cx + 32768) & 0xffff;
    const hy = (cy + 32768) & 0xffff;
    return (hx << 16) | hy;
  }

  clear(): void {
    for (const bucket of this.cells.values()) {
      bucket.length = 0;
      this.pool.push(bucket);
    }
    this.cells.clear();
  }

  insert(item: T): void {
    const cx = Math.floor(item.x * this.invCellSize);
    const cy = Math.floor(item.y * this.invCellSize);
    const key = this.hashCell(cx, cy);
    let bucket = this.cells.get(key);
    if (!bucket) {
      bucket = this.pool.pop() ?? [];
      this.cells.set(key, bucket);
    }
    bucket.push(item);
  }

  /**
   * Calls `visitor` for every item in cells overlapping the circle (x, y, radius).
   * Exact circle overlap filtering should still be performed by the caller if needed.
   */
  queryRadius(x: number, y: number, radius: number, visitor: (item: T) => void): void {
    const minCx = Math.floor((x - radius) * this.invCellSize);
    const maxCx = Math.floor((x + radius) * this.invCellSize);
    const minCy = Math.floor((y - radius) * this.invCellSize);
    const maxCy = Math.floor((y + radius) * this.invCellSize);
    for (let cy = minCy; cy <= maxCy; cy++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        const bucket = this.cells.get(this.hashCell(cx, cy));
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          visitor(bucket[i]);
        }
      }
    }
  }

  /**
   * Convenience helper returning nearby items into a caller-owned array to avoid allocations.
   */
  collectRadius(x: number, y: number, radius: number, out: T[]): T[] {
    out.length = 0;
    this.queryRadius(x, y, radius, (item) => {
      out.push(item);
    });
    return out;
  }
}
