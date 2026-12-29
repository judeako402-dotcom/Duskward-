/**
 * Typed deferred damage queue so collision checks never mutate entity arrays mid-iteration.
 * Drain in a dedicated resolution pass once per fixed simulation tick.
 */
export interface DeferredDamageEvent<TTarget = unknown> {
  target: TTarget;
  amount: number;
  knockbackX: number;
  knockbackY: number;
  source?: string;
}

export class DamageQueue<TTarget = unknown> {
  private readonly events: DeferredDamageEvent<TTarget>[] = [];

  get length(): number {
    return this.events.length;
  }

  enqueue(
    target: TTarget,
    amount: number,
    knockbackX = 0,
    knockbackY = 0,
    source?: string
  ): void {
    this.events.push({ target, amount, knockbackX, knockbackY, source });
  }

  drain(handler: (event: DeferredDamageEvent<TTarget>) => void): void {
    for (let i = 0; i < this.events.length; i++) {
      handler(this.events[i]);
    }
    this.events.length = 0;
  }

  clear(): void {
    this.events.length = 0;
  }
}
