---
name: duskward-character-design
description: Use when creating or refining Duskward survivors, zombie types, NPCs, character classes, visual identity, or character animation concepts.
---

# Duskward Character Design

Create original character concepts that fit Duskward's overgrown dusk-town setting and remain readable in a busy top-down arena.

## Design workflow

1. State the character's gameplay role, personality, and visual hook before changing code or art.
2. Make the silhouette and distinguishing equipment legible at actual gameplay size; don't rely on tiny facial details.
3. Give each class or enemy a coherent palette and shape language. Preserve contrast against the town's dark, muted environment and distinguish threats without relying on color alone.
4. Tie visual features to gameplay only when the behavior and feedback are clear to the player.
5. Check `src/game/types.ts`, `src/game/meta.ts`, and `src/game/pixelArt.ts` for existing class, enemy, outfit, palette, and sprite conventions before adding a character.
6. Keep variants consistent in scale and proportions. For animated characters, ensure pose changes read clearly and don't make the character's collision footprint misleading.
7. Use original artwork or assets the project is licensed to use; don't copy another game's distinctive character or unlicensed art.
8. Review the result on the actual canvas at normal scale, then run `npm run lint` and `npm run build`.
