---
name: duskward-pixel-art-sprites
description: Use when creating or modifying Duskward pixel-art sprites, sprite frames, palettes, procedural canvas art, animation, or game-world visual assets.
---

# Duskward Pixel Art and Sprites

Maintain crisp, consistent pixel art in Duskward's canvas-rendered game.

## Project conventions

- Inspect `src/game/pixelArt.ts` before changing sprite generation; it contains the pixel palettes, frame baking, and canvas helpers.
- Preserve existing sprite dimensions, frame ordering, palette conventions, and `SpritePair` shape unless the requested change requires a deliberate migration.
- Keep source pixels aligned to integer coordinates. Preserve nearest-neighbor rendering (`imageSmoothingEnabled = false`) and the app's pixelated canvas presentation.
- Follow existing bake/cache patterns. Do not generate or rebake art per entity per frame in the game loop.

## Art and animation workflow

1. Define the sprite's gameplay read, silhouette, palette, and target dimensions first.
2. Keep contrast strong enough to distinguish characters, equipment, and effects from the playfield at normal camera scale.
3. Make animation frames consistent in size and anchor; avoid jitter from shifting the feet or center between frames.
4. Use limited, intentional palette changes for class and damage variants so the underlying design remains recognizable.
5. Check the sprite in motion and against real gameplay backgrounds, not only as a zoomed-in isolated image.
6. Avoid adding external art dependencies or unlicensed assets unless the user specifically requests them and their licensing is suitable.
7. Run `npm run lint` and `npm run build` after code changes.
