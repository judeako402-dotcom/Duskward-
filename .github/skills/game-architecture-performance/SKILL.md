---
name: duskward-game-architecture-performance
description: Use when changing Duskward's canvas engine, game loop, rendering, state flow, caching, world chunks, or runtime performance.
---

# Duskward Game Architecture and Performance

Keep Duskward's TypeScript simulation and rendering responsive without weakening its existing structure.

## Project boundaries

- `src/game/engine.ts` owns the canvas simulation, update loop, input, and rendering.
- `src/App.tsx` owns React orchestration and connects engine events to the UI through `HudSnapshot`.
- Keep reusable game data and types in their existing `src/game` modules. Inspect `chunks.ts` before changing world generation or chunk caching.
- Preserve the engine lifecycle: start it with the canvas, and release animation frames, listeners, and owned resources on destroy.

## Performance workflow

1. Identify the measured cost or user-visible problem before optimizing; prefer browser profiling over guesswork.
2. Treat update/render code as a hot path: avoid per-frame React state updates, repeated large allocations, redundant canvas creation, and avoidable full-world scans.
3. Reuse established chunk, canvas, and sprite caches for static or reusable work; invalidate them when their source data changes.
4. Keep time-based simulation independent of display refresh rate by using the existing `dt`-seconds flow, and handle unusually large frame deltas safely.
5. Preserve deterministic seeded generation where the existing game uses it. Don't introduce nondeterministic behavior into reproducible world generation without a clear reason.
6. Make optimizations small and compare behavior and performance before and after. Avoid broad rewrites without evidence that the current boundary is the bottleneck.
7. Check pause, restart, title, and teardown paths for stale timers, listeners, caches, or callbacks.
8. Run `npm run lint` and `npm run build`; exercise the affected behavior in the browser when practical.
