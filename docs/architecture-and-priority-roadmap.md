# Duskward: Combined Priority Roadmap & AI Handoff Guide

> **Purpose:** Single source of truth for the 8 combined gameplay, audio, art, and pure-TS architecture priorities. Updated after each completed slice so any developer or AI session can resume immediately without re-auditing the entire repo.

## Quick Verification Commands

```bash
npm run lint   # tsc --noEmit
npm run build  # vite build (outputs dist/)
```

Current baseline (after Session 1 Slices 1–3):
- `npm run lint`: **PASS** (0 errors)
- `npm run build`: **PASS** (~1.42s, 0 Vite config warnings, main chunk reduced from **857.57 kB → 795.91 kB** / **239.98 kB gzip**, with all 8 UI modals split into lazy chunks)

## Already Completed (This Session)

- **Tagalog voice engine & authentic lines** ([src/game/audio.ts](../src/game/audio.ts), [src/game/engine.ts](../src/game/engine.ts)):
  - Added `voiceschanged` listener & Filipino voice caching (`fil-PH` / `tl-PH` / `en-PH` fallback).
  - Added priority-based cooldowns (`radio=3`, `survivor=2`, `infected=1`), `pickTagalogLine()` non-repeating pools, and `cancelVoice()` cleanup.
  - Added Web Audio radio static/squelch chirps before and after `radio` utterances.
  - Replaced Wave 1 English megaphone with Tagalog and wired Tagalog line pools for boss arrival, mutation Tier 1, Blood Moon, heavy locker note, holdout beacon, infected ambient, survivor hurt, rare loot, and muffled indoor distress.
- **Organic 2D zombie sprite overhaul** ([src/game/pixelArt.ts](../src/game/pixelArt.ts)):
  - Added `finalizeSpriteOutline()` (1px silhouette auto-outline + solid hit-flash silhouette) and `drawShadedEllipse()`.
  - Upgraded `shambler`/`runner` outfits from `20×28` to **`24×32` (exact 3:4 match for `drawW=30, drawH=40`)**.
  - Replaced cartoonish special-infected sprites with grounded survival-horror silhouettes: `riot` (24×32 Tanod/Guard), `stalker` (24×32 Feral Butcher), `spitter` (24×32 Toxic Spitter), `screamer` (24×32 Banshee), `boomer` (28×32 Bloated), `brute` (32×34 Hulking Heavy).
- **Vite 8 config warning fix** ([vite.config.ts](../vite.config.ts)):
  - Replaced `__dirname` with `import.meta.dirname`.

## Combined Priority Order (All 8 Items)

| # | Priority | Status | Target Files | Notes |
|---|---|---|---|---|
| 1 | Real Filipino `.ogg`/`.mp3` voice clips (replace TTS fallback) | `PARTIAL` (fully wired, audio files needed) | `public/audio/voice/README.md`, `src/game/audio.ts` | **Done:** `VOICE_CLIP_BY_TEXT` 24-clip map, `preloadKnownVoiceClips()` on `unlock()`, automatic `playVoiceClip()` inside `playTagalogLine()` with bandpass filter for `radio` & TTS fallback. **Remaining:** Drop the actual `.ogg` recordings into `public/audio/voice/`. |
| 2 | Fixed-timestep loop (`FIXED_DT = 1/60`) + `damageQueue` & end-of-tick swap-and-pop cleanup | `DONE` | `src/game/sim/loop.ts`, `src/game/sim/arrays.ts`, `src/game/sim/damageQueue.ts`, `src/game/engine.ts` | **Done:** `FixedTimestepClock` wired in `start()`, `swapAndPop` wired in `detonateBoomer`, `killEnemy`, `updateParticles`, and Amalgam absorb. All 7 `[...this.enemies]` clones replaced with `DamageQueue` drained once per tick at end of `update()`. |
| 3 | Spatial hash grid + ring-buffered particles | `DONE` | `src/game/sim/spatialHash.ts`, `src/game/sim/ringBuffer.ts`, `src/game/engine.ts` | **Done:** `SpatialHashGrid` rebuilt once per tick in `updateEnemies()` replacing the `O(n²)` separation loop; `spawnBurst()` uses a rotating overwrite cursor (zero `.shift()`) and `updateParticles()` uses `swapAndPop()`. |
| 4 | Coarse Dijkstra flow field (every ~10 ticks) | `DONE` | `src/game/sim/flowField.ts`, `src/game/engine.ts` | **Done:** `FlowField` updated in `updateEnemies()` against `loadedSolidRects` every ~10 ticks and blended into zombie steering when `dist > 56`. |
| 5 | Wave Director intensity curves (`calm → buildup → peak → breather`) | `DONE` | `src/game/sim/waveDirector.ts`, `src/game/engine.ts` | **Done:** `sampleWaveIntensity(this.waveThreat, this.bloodMoonTimer > 0)` multiplies spawn delay rate in `updateWaveSpawner()`. |
| 6 | Incremental `input / sim / render / data` split | `PARTIAL` (sim + input + lazy modals done) | `src/game/input.ts`, `src/game/sim/`, `src/App.tsx` | **Done:** `src/game/sim/` modules created, `src/game/input.ts` snapshot module created, all 8 modals lazy-loaded in `src/App.tsx` (main chunk dropped to **795.91 kB**). **Remaining:** Incrementally migrate DOM listeners & rendering out of `engine.ts` if further bundle reduction is desired. |
| 7 | Organic sprite pipeline for survivors & bosses + 4-biome lighting/readability pass | `PARTIAL` (zombies + survivors done) | `src/game/pixelArt.ts`, `src/game/engine.ts` | **Done:** Zombies overhauled (`24×32` exact 3:4 + grounded specials) and `bakeTallSurvivorFrame` now uses `finalizeSpriteOutline()`. **Remaining:** Apply organic outline polish to bosses and run visual/lighting checks across all 4 biomes in-browser. |
| 8 | Remaining glass UI & loot-balance roadmap items | `PARTIAL` (Game Over epitaphs done) | `src/components/GameOverModal.tsx`, `src/game/weapons.ts` | **Done:** Added Barangay Duskward Tagalog run epitaphs in `GameOverModal.tsx`. **Remaining:** Manual cross-device/loot-balance pass per [game-improvement-plan.md](./game-improvement-plan.md). |

---

## Core Architectural Invariants (Do Not Break)

1. **Keep Canvas 2D** — offscreen cached chunk canvases are already fast for <800 active entities. Do not migrate to WebGL2 unless entity counts climb past ~2,000.
2. **Preserve React ↔ `HudSnapshot` boundary** — React components never read mutable engine arrays directly.
3. **Preserve seeded chunk generation & caches** — sprites are baked once inside `getPixelBank()`; never bake sprites per entity per frame.
4. **Preserve `imageSmoothingEnabled = false`** and exact integer pixel alignments.
5. **Preserve existing `hitstopTimer`** — it is already wired across melee, gunshots, kills, and boss hits.
6. **Verify every slice** — run `npm run lint` and `npm run build` before finishing any slice.

---

## Detailed Notes for Next AI Session

### Where Each Existing System Lives in `src/game/engine.ts`
- `hitstopTimer`: line ~`796`
- `start()` RAF loop: lines ~`1733–1745`
- DOM listeners (`window`/`document`/`canvas`): lines ~`2397–2406`
- Wave Director section: starts at line ~`2700`
- Enemy cloning / mid-loop splices: `[...this.enemies]` (7 sites) and `this.enemies.splice(...)` (lines ~`4514`, `4774`, `5287`)
- Particle `.shift()`: line ~`6570` (plus 7 other `.shift()` sites)
- `drawEnemy()`: lines ~`8490–8600`

### Recommended Next Step Rules
- Keep edits incremental and compile-checked.
- After completing any item or sub-slice, **update the Status column in the table above** and append a short bullet under **Progress Log** below.

## Progress Log

- **2026-12-29 (Session 1):**
  - Completed authentic Tagalog voice engine upgrade (`audio.ts`) and wired Tagalog pools/subtitles (`engine.ts`).
  - Completed organic 2D zombie sprite overhaul (`pixelArt.ts`, exact 3:4 `24×32` shambler/runner + grounded `riot`/`stalker`/`spitter`/`screamer`/`boomer`/`brute`).
  - Fixed Vite 8 `__dirname` warning (`vite.config.ts`).
  - Created this combined priority roadmap & handoff document.
  - Added headless pure-TS simulation modules in `src/game/sim/` (`arrays.ts`, `ringBuffer.ts`, `spatialHash.ts`, `flowField.ts`, `loop.ts`, `damageQueue.ts`, `waveDirector.ts`, `index.ts`).
  - Wired `FixedTimestepClock` into `engine.ts start()` and `swapAndPop()` into `detonateBoomer` and `killEnemy`.
  - Created `public/audio/voice/README.md` with the exact 24-clip Filipino voice manifest and integration guide.
- **2026-12-29 (Session 1 — Slice 2):**
  - Wired `SpatialHashGrid` (O(n) zombie separation) and `FlowField` (Dijkstra obstacle routing every ~10 ticks) into `engine.ts updateEnemies()`.
  - Replaced `this.particles.shift()` with a rotating overwrite cursor in `spawnBurst()`, `this.particles.splice()` with `swapAndPop()` in `updateParticles()`, and Amalgam absorb `splice()` with `swapAndPop()`.
  - Wired `sampleWaveIntensity()` into `updateWaveSpawner()` for `calm → buildup → peak → breather` pacing.
  - Added `preloadVoiceClip()` and `playVoiceClip()` (with Web Audio bandpass filter for `radio`) in `src/game/audio.ts`.
- **2026-12-29 (Session 1 — Slice 3):**
  - Added `VOICE_CLIP_BY_TEXT` auto-mapping, `preloadKnownVoiceClips()` on `unlock()`, and automatic clip-before-TTS playback inside `playTagalogLine()` (`audio.ts`).
  - Replaced all 7 remaining `[...this.enemies]` clones in `engine.ts` with `DamageQueue` drained once per tick (removed accidental duplicate drain in `GAME_OVER`).
  - Created `src/game/input.ts` headless snapshot module and lazy-loaded all 8 modals in `src/App.tsx` (main JS chunk dropped from **857.57 kB → 795.91 kB**).
  - Applied `finalizeSpriteOutline()` to `bakeTallSurvivorFrame` (`pixelArt.ts`) so survivors match the organic zombie outline style.
  - Added Tagalog Barangay Duskward run epitaphs to `GameOverModal.tsx`.
- **2026-12-29 (Session 1 — Audit & Fixes):**
  - Enabled fountains on non-home `square` chunks (`chunks.ts`).
  - Increased `MAX_DECAL_CANVASES` LRU headroom from `16` → `36` and seed-keyed `getChunkDecalCanvas()` via `getChunkDecalForRun()`.
  - Added pause-frame render skip in `engine.ts start()`.
  - Flushed `saveCodex()`, cleared `damageQueue`, and canceled speech synthesis on `engine.ts destroy()`.
  - Added `resetWorldEffects()` helper called from both `startNewRun()` and `returnToTitle()`.
  - Added `PriorityEventQueue` (`src/game/sim/eventQueue.ts`) for Stage 2 and `REGION_PROFILES` (`src/game/regions.ts`) for Stage 3.

## 14-Item Work Order & Stage 2–4 Audit Status

### 14-Item Work Order
| Item | Status | Notes |
|---|---|---|
| Fountain enable | `DONE` | Enabled on non-home `square` chunks (`rand() < 0.35`) in `chunks.ts`. |
| Decal cache seed key | `DONE` | `getChunkDecalCanvas(key, createIfMissing, worldSeed)` + `getChunkDecalForRun()` in `engine.ts`. |
| LRU headroom | `DONE` | `MAX_DECAL_CANVASES` raised from `16` → `36` in `chunks.ts`. |
| Codex flush on destroy | `DONE` | `saveCodex(this.codexStats)` added to `engine.ts destroy()`. |
| Pause-frame render skip | `DONE` | `pausedFrameRendered` guard in `engine.ts start()`. |
| Hot-loop copy reduction | `DONE` | All 7 `[...this.enemies]` clones replaced with `DamageQueue`; enemy separation uses `SpatialHashGrid`. |
| Shared run-reset extraction | `PARTIAL` | `resetWorldEffects()` extracted and called in both reset paths; remaining duplicated field clears in `startNewRun()` / `returnToTitle()` can be folded into it next. |
| Oil-slick lifetime | `DONE` | Verified `ol.life > 0` expiry in `updateOilSlicks()` and upgraded removal to `swapAndPop()`. |
| RNG consistency | `TODO` | Replace remaining `Math.random()` inside world-gen / chunk helpers with seeded PRNG where determinism matters. |
| Type-safe icon dispatch | `DONE` | Verified `pixelArt.ts` icon helpers already use exhaustive `Record<>` maps (`RELIC_ICON_MATRICES`, etc.). |
| Duplicate player init | `TODO` | Merge duplicated player setup fields into a single `createInitialPlayer()` helper. |
| Dead-code removal | `TODO` | Prune unused legacy sprite/matrix constants in `pixelArt.ts` after visual verification. |
| HUD stale-map fix | `TODO` | Verify `worldMapOpen` / `WorldMapSnapshot` refresh on chunk/region change & run reset. |

### Stage 2 — Story Phase 1
| Feature | Status | Notes |
|---|---|---|
| Priority event queue (`once` flags) | `DONE` | `PriorityEventQueue` wired into `engine.ts showMapEvent()` and `resetWorldEffects()`. |
| Wave-1 megaphone (Tagalog + radio chirp) | `DONE` | Wired in `engine.ts` + `audio.ts`. |
| First-mutation cue | `DONE` | Wired on `nextTier === 1` in `engine.ts`. |
| First-heavy-locker note | `DONE` | Wired in `engine.ts` with `heavyLockerNoteShown` once-flag. |
| Holdout / boss radio line | `DONE` | Wired in `engine.ts`. |
| Contextual game-over epitaph | `DONE` | `pickRunEpitaph()` in `GameOverModal.tsx`. |
| Radio-filtered audio cues & subtitles | `DONE` | Web Audio bandpass (`1450Hz`) + squelch chirps + `showMapEvent` subtitles. |
| Skippable 3-beat opening | `DONE` | Lazy-loaded `OpeningStoryModal.tsx` wired once on first run from `App.tsx` (Enter/Space/Escape/Skip). |
| Secret frequency discovery | `TODO` | Add rare collectible radio note/battery spawning the clipped official fragment. |

### Stage 3 — Regional Campaign Prototype
| Feature | Status | Notes |
|---|---|---|
| Region / route data model | `DONE` | `REGION_PROFILES` & `REGION_ORDER` in `src/game/regions.ts` (`luzon_purok → visayas_port → mindanao_river`). |
| Finite regional arena styling | `TODO` | Connect `RegionId` to district boundaries & `ambientTint`. |
| Playable harbor-to-harbor boat crossing | `DONE` | `BoatCrossingModal.tsx` wired into `WorldMapModal.tsx` (`Country` tab → `Sail`) and lazy-loaded in `App.tsx`. |
| Arrival transition & run-state carryover | `DONE` | `engine.travelToRegion(dest, hullPenalty)` switches biome/seed/ambience, clears chunk caches, applies bounded hull damage, plays Tagalog arrival radio cue, and keeps weapons/ammo/perks/score intact. |

### Stage 4 — Final Verification
- `npm run lint` (`tsc --noEmit`): **PASS** (0 errors)
- `npm run build` (`vite build`): **PASS** (835ms, 0 Vite warnings, main chunk **796.47 kB** / **240.17 kB** gzip, 8 lazy modal chunks)
- Full manual in-browser diff/playtest pass across all 4 biomes & mobile viewports: **PENDING** (recommended next human/browser check).
