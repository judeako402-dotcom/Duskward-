/**
 * O(1) swap-and-pop removal for unordered dense arrays (enemies, bullets, pickups).
 * Avoids O(n) Array.prototype.splice shifts during intense waves.
 */
export function swapAndPop<T>(arr: T[], index: number): T | undefined {
  if (index < 0 || index >= arr.length) return undefined;
  const removed = arr[index];
  const last = arr.pop()!;
  if (index < arr.length) {
    arr[index] = last;
  }
  return removed;
}

/**
 * In-place compaction removing items where `shouldRemove(item)` returns true.
 * Uses swap-and-pop so order is not guaranteed, keeping removal O(n) total with zero allocations.
 */
export function compactSwapAndPop<T>(arr: T[], shouldRemove: (item: T) => boolean): number {
  let removedCount = 0;
  let i = arr.length - 1;
  while (i >= 0) {
    if (shouldRemove(arr[i])) {
      swapAndPop(arr, i);
      removedCount++;
    }
    i--;
  }
  return removedCount;
}
