---
name: duskward-gameplay-systems
description: Use when designing or changing Duskward gameplay, combat, weapons, upgrades, enemies, waves, classes, maps, or progression.
---

# Duskward Gameplay Systems

Design gameplay changes for Duskward, a top-down pixel-art survival shooter.

## Project conventions

- Check `src/game/types.ts` and the relevant existing definitions before adding identifiers or state.
- Keep simulation and combat rules in `src/game/engine.ts` and game data in the existing modules such as `weapons.ts`, `meta.ts`, and `maps.ts`.
- Treat `HudSnapshot` as the engine-to-React presentation contract. Add only the state the UI needs.
- Keep keyboard, mouse, and touch play viable when a mechanic affects player controls.

## Design workflow

1. Define the player-facing purpose, activation, feedback, and counterplay before implementation.
2. Reuse existing systems and data patterns where they fit; avoid parallel systems for the same mechanic.
3. Tune against the existing weapon, enemy, wave, and upgrade progression. Prefer measurable tradeoffs over unconditional power increases.
4. Make time-based behavior use the engine's `dt` in seconds, and account for pause and game-state transitions.
5. Keep important combat information readable at the game's top-down camera scale; use distinct silhouettes and multiple cues, not color alone.
6. Verify the behavior in the game and run `npm run lint` and `npm run build`.
