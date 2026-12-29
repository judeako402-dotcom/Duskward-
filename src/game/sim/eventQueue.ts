/**
 * Priority-based story/gameplay event queue with run-local `once` flags.
 * Critical gameplay cues (priority 3) preempt optional story beats (priority 1–2)
 * instead of stacking notifications during combat.
 */
export interface QueuedEvent {
  id: string;
  label: string;
  priority: 1 | 2 | 3;
  duration: number;
  onceKey?: string;
  voiceLine?: string;
  voiceRole?: 'radio' | 'survivor' | 'infected';
}

export class PriorityEventQueue {
  private active: QueuedEvent | null = null;
  private remaining = 0;
  private readonly pending: QueuedEvent[] = [];
  private readonly seenOnce = new Set<string>();

  reset(): void {
    this.active = null;
    this.remaining = 0;
    this.pending.length = 0;
    this.seenOnce.clear();
  }

  get current(): QueuedEvent | null {
    return this.active;
  }

  enqueue(event: QueuedEvent): boolean {
    if (event.onceKey) {
      if (this.seenOnce.has(event.onceKey)) return false;
      this.seenOnce.add(event.onceKey);
    }

    if (!this.active || event.priority > this.active.priority) {
      this.active = event;
      this.remaining = event.duration;
      return true;
    }

    // Discard low-priority duplicates or cap queue so combat never stacks toasts
    if (this.pending.some((item) => item.id === event.id)) return false;
    if (this.pending.length >= 3) {
      if (event.priority <= this.pending[this.pending.length - 1].priority) return false;
      this.pending.pop();
    }
    this.pending.push(event);
    this.pending.sort((a, b) => b.priority - a.priority);
    return true;
  }

  tick(dt: number): QueuedEvent | null {
    if (!this.active) {
      if (this.pending.length > 0) {
        this.active = this.pending.shift()!;
        this.remaining = this.active.duration;
      }
      return this.active;
    }

    this.remaining -= dt;
    if (this.remaining <= 0) {
      this.active = this.pending.shift() ?? null;
      this.remaining = this.active ? this.active.duration : 0;
    }
    return this.active;
  }
}
