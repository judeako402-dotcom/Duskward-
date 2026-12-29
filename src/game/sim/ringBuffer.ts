/**
 * Fixed-capacity ring buffer for capped effect lists (particles, hit indicators, decals).
 * Overwrites the oldest slot in O(1) instead of calling Array.prototype.shift().
 */
export class RingBuffer<T> {
  private readonly items: (T | undefined)[];
  private head = 0;
  private count = 0;

  constructor(public readonly capacity: number) {
    if (capacity <= 0) throw new Error('RingBuffer capacity must be > 0');
    this.items = new Array<T | undefined>(capacity);
  }

  get length(): number {
    return this.count;
  }

  push(item: T): void {
    const writeIdx = (this.head + this.count) % this.capacity;
    if (this.count < this.capacity) {
      this.items[writeIdx] = item;
      this.count++;
    } else {
      this.items[this.head] = item;
      this.head = (this.head + 1) % this.capacity;
    }
  }

  clear(): void {
    this.items.fill(undefined);
    this.head = 0;
    this.count = 0;
  }

  forEach(fn: (item: T, index: number) => void): void {
    for (let i = 0; i < this.count; i++) {
      const item = this.items[(this.head + i) % this.capacity];
      if (item !== undefined) fn(item, i);
    }
  }

  /**
   * Filters items in-place in insertion order with zero array allocation.
   */
  retain(predicate: (item: T) => boolean): void {
    let write = 0;
    for (let read = 0; read < this.count; read++) {
      const item = this.items[(this.head + read) % this.capacity];
      if (item !== undefined && predicate(item)) {
        this.items[(this.head + write) % this.capacity] = item;
        write++;
      }
    }
    for (let i = write; i < this.count; i++) {
      this.items[(this.head + i) % this.capacity] = undefined;
    }
    this.count = write;
  }
}
