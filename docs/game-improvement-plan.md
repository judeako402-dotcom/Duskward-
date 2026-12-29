# Duskward Improvement Roadmap

## North star

Make Duskward feel like a cohesive, original survival-horror game: readable combat, deliberate exploration, restrained glass-like UI, expressive pixel art, and dependable performance. Keep the dusk-town identity and use the provided images only as broad inspiration for contrast, silhouettes, and environmental density. Do not copy their art or another game's distinctive enemy designs.

## Design principles

- **Readability before decoration:** silhouettes, attack warnings, routes, loot, and player health must read at normal play scale.
- **One visual language:** keep the dusk world in charcoal and weathered stone; use warm white glass surfaces for all interface panels, with amber for rewards, teal for allies, red for immediate danger, and lime for toxic threats.
- **Glass, not clutter:** light translucent surfaces, fine readable borders, restrained shadows, consistent button spacing, and one clear primary action per screen.
- **Reference-led structure:** use compact tabs, grouped data cards, clear list rows, and segmented status bars, but translate the reference into Duskward's warm-white, teal, amber, and danger-red palette rather than copying its dark theme.
- **Purposeful iconography:** use crisp vector or project pixel-art icons with accessible labels; do not use emoji as interface icons.
- **Typography with intent:** use a clean sans-serif for interface copy and preserve the existing pixel display font unchanged for its established game identity.
- **Original characters:** give survivors, specials, and bosses their own silhouette, behavior, counterplay, and sound identity.
- **Incremental engineering:** preserve the React-to-`HudSnapshot` boundary, seeded chunk generation, canvas and sprite caches, and the engine lifecycle. Measure before broad refactors.
- **Inclusive controls:** keyboard, mouse, and touch remain viable; focus, contrast, readable type, and reduced-motion behavior are part of each UI pass.

## Current foundation

- The game uses React, TypeScript, Vite, Tailwind CSS, and a custom Canvas 2D engine.
- World chunks already support four biomes, structures/interiors, props, weather, lighting, and cached rendering. Existing special enemies, bosses, loot containers, and synthesized audio should be refined rather than duplicated.
- Survivor traits are separate from the skins-only wardrobe; legacy profiles are migrated. Ultimate abilities and permanent armory combat buffs have been removed.
- Weapon, rarity, evolution, and perk stacking have received an initial balance reduction.
- Major menus and the HUD share a restrained, translucent light-glass system with reference-inspired tabs, cards, rows, and segmented meters. The mobile HUD reflows; title and gameplay touch layouts have been smoke-tested at 320x568 and 844x390, with desktop title layout checked at 1440x900. Full screen-by-screen review and game-over data-state checks remain in progress.
- Touch input auto-detects coarse-pointer/mobile devices, updates when viewport or pointer capabilities change, and can still be overridden with Auto/On/Off settings. The title screen shows keyboard or touch guidance accordingly.
- Vercel is configured for the Vite production build (`dist`) with SPA route fallback. This is deployment-ready configuration, not a deployed site.
- The engine and art modules are large (`engine.ts`, `chunks.ts`, `pixelArt.ts`). The latest production build is 597.44 KB minified (177.76 KB gzip) and still triggers Vite's large-chunk warning. Profile and split deliberately; do not rewrite the engine just to reduce line count.
- The Barangay Duskward premise, short story beats, environmental storytelling, voice/SFX direction, and staged Luzon/Visayas/Mindanao-inspired route expansion are planned separately in [barangay-duskward-story-and-regions-plan.md](./barangay-duskward-story-and-regions-plan.md). Treat the boat/region campaign as a staged expansion that preserves the current survival loop.
- The 8-item combined execution priority list, pure-TS simulation architecture modules, and AI handoff status tracker live in [architecture-and-priority-roadmap.md](./architecture-and-priority-roadmap.md).

## Roadmap

### 1. Finish the UI system

**Scope**

- Apply the translucent panel, fine-border, and restrained-shadow system consistently to the title, HUD, upgrade, pause, game-over, guide, map, leaderboard, and wardrobe screens.
- Use warm white/light surfaces, dark readable copy, and a clean sans-serif for interface text; keep the pixel display font exactly as it is.
- Keep the survivor picker in one horizontal row on desktop and a swipeable, snap-aligned row on narrow screens. Show class trait and selected state without making the cards taller than necessary.
- Simplify upgrade cards into a consistent hierarchy: category, icon, name, short effect, and keybind. Reserve stronger accent borders for evolved or exceptional choices.
- Reduce competing labels and persistent HUD decoration; keep health, weapon/ammo, wave threat, map, and pause immediately scannable.
- Standardize button sizes, focus states, loading/disabled states, modal spacing, and close behavior.

**Acceptance checks**

- At 390x844, the survivor row scrolls horizontally, the selected card is identifiable, and no unrelated content overflows horizontally.
- At desktop width, all survivor choices fit in one row.
- All interface panels use the light theme; status colors retain sufficient contrast on light surfaces.
- Primary and secondary controls remain distinguishable with keyboard focus and without color alone.
- Reduced-motion preferences suppress nonessential transitions.

### 2. Establish character and enemy readability

**Scope**

- Define a compact visual sheet for each survivor: role, palette, key equipment, sprite scale, and passive trait. Keep gameplay stats readable and separate from cosmetic skins.
- Refine zombie silhouettes and top-down motion using limited palettes and stable feet/center anchors. Preserve frame dimensions, nearest-neighbor rendering, and bake/cache behavior.
- Strengthen original special-infected roles with at least two cues each (shape/equipment, animation, telegraph, sound, or UI label), plus clear counterplay.
- Give each boss a distinctive silhouette, arena presence, phase feedback, and a readable wind-up/impact/recovery loop. Avoid stacking simultaneous warning effects.
- Review every character at actual gameplay scale against all four biome palettes.

**Acceptance checks**

- A player can distinguish common, special, and boss threats in a busy scene without relying on color alone.
- Each special attack has a legible telegraph and a reasonable response window.
- Sprite frames retain consistent anchors and are not generated per entity per frame.

### 3. Tune combat, weapons, and looting

**Scope**

- Use time-to-kill, damage per second, reload downtime, effective range, ammo economy, and wave duration to compare each weapon's niche.
- Tune weapon-drop and rarity rates by wave and container type; preserve early-run recovery without making high-rarity weapons routine.
- Make crates, lockers, stashes, vending machines, and boss caches visually distinct and communicate their interaction method and expected reward before opening.
- Keep crate loot useful but bounded: test low-ammo, low-health, and unarmed cases; prevent repeated full-restock outcomes.
- Revisit melee, traits, relics, and boss rewards for stacked bonuses after the initial weapon rebalance.

**Acceptance checks**

- Every weapon has a useful tradeoff and a distinct role; no single weapon dominates at close, medium, and long range.
- Common containers do not produce a high-rarity weapon more often than their stated design target.
- An unarmed or critically low-ammo run has a reliable recovery path without guaranteeing a top-tier drop.
- Existing saves and keyboard, mouse, and touch controls continue to work.

### 4. Improve maps, buildings, and environmental art

**Scope**

- Define a block-level layout grammar: roads, sidewalks, building footprints, entrances, cover, safe routes, landmarks, and loot placement.
- Reduce noisy floor repetition; reserve strong lines and high contrast for navigational edges, hazards, and interactable objects.
- Give each biome a distinct but compatible material palette, landmark silhouette, signage language, and shelter cue.
- Refine building roofs, facades, doors, windows, interiors, barricades, and props so buildings read as coherent structures rather than isolated tiles.
- Use reference imagery for broad composition only; keep asset provenance and licenses clear.

**Acceptance checks**

- Players can identify the traversable route, building entrances, hazards, and nearby loot at gameplay zoom.
- Chunk boundaries and connections remain seamless and generation stays reproducible for a given seed.
- Static world rendering continues to use cached chunk canvases; changed generation invalidates the appropriate cache.

### 5. Polish lighting, animation, and combat feedback

**Scope**

- Treat Canvas 2D lighting as an explicit compositing pass: tune ambient exposure, local lights, fog/weather, and damage tint so effects do not obscure terrain or threats.
- Keep player/enemy animation cadence and collision footprints aligned; prioritize readable locomotion, attacks, hit reactions, and death states.
- Make pickups, crate openings, boss phases, and successful interactions use a restrained, consistent set of visual signals.
- Keep screen shake, hit-stop, flashes, and low-health effects configurable and non-disruptive.

**Acceptance checks**

- Player, enemies, and interactables remain distinguishable in clear, rain, storm, acid, and low-light conditions.
- Visual effects do not hide attack telegraphs or critical HUD information.
- Rendering remains crisp at integer pixel scales with smoothing disabled.

### 6. Refine sound and mix

**Scope**

- Give weapons, enemy roles, loot, UI actions, and boss phases separate sound identities with controlled variation.
- Balance transient, ambience, and boss tension levels so combat remains clear without fatigue.
- Avoid creating unbounded audio nodes in hot loops; reuse buffers and rate-limit repetitive events.
- Preserve mute, SFX, and ambience controls and ensure audio unlocks only from user interaction.

**Acceptance checks**

- Important gameplay states are recognizable by sound, while visual cues remain sufficient when muted.
- Dense combat does not cause clipping, runaway volume, or excessive overlapping one-shots.
- Audio settings persist and work after pause, restart, and return to title.

### 7. Optimize architecture using evidence

**Scope**

- Capture a baseline for frame time, allocation/GC behavior, chunk generation, draw calls, memory, and initial bundle size on a desktop and a representative mobile device.
- Address measured hotspots first: avoid full-world scans, repeated allocations, duplicate canvas work, and unnecessary React updates in the frame loop.
- Extract cohesive engine modules only when ownership and interfaces are clear (for example input, world streaming, combat, and rendering); keep a small integration surface and explicit lifecycle cleanup.
- Review pause/restart/title/teardown for stale RAF handles, listeners, timers, audio nodes, and caches.
- Split optional UI or gameplay code only when it measurably improves initial load; retain useful chunk and sprite caching.

**Acceptance checks**

- Establish and record a reproducible baseline before setting device-specific frame-time budgets.
- No regression in seeded world generation, pause/resume, restart, or destroy/recreate behavior.
- Initial and gameplay bundle sizes are tracked; the current large-chunk warning is either resolved with justified splitting or explicitly accepted with measurements.

### 8. Test and ship each slice

- Run `npm run lint` and `npm run build` for every code slice.
- Smoke-test title, survivor selection, wardrobe, guide, pause, upgrade selection, map, game over, save migration, and audio settings.
- Test desktop keyboard/mouse and mobile touch layouts at 390x844 and a desktop viewport.
- Record representative screenshots or short play sessions for normal combat, a special enemy, a boss wind-up, and each biome.
- Add focused tests for new balance, migration, and interaction behavior where the existing test setup supports them.
- Keep a short known-issues list and do not claim a visual or performance target is met until measured in-game.

## Suggested order

1. Finish the glass UI tokens and horizontal survivor picker.
2. Tune screen hierarchy and upgrade/loot interaction feedback.
3. Audit combat balance and special/boss readability together.
4. Improve biome layout and building/prop readability.
5. Refine lighting, animation, and audio.
6. Profile, optimize, and run the complete cross-device smoke checklist.

Keep each phase small enough to validate in a playable build; do not combine a full engine rewrite with broad balance or art changes.
