# Barangay Duskward: Story and Regional Campaign Plan

## Intent

Give Duskward a grounded, Filipino setting and a compact through-line without slowing its wave-survival loop. The opening explains the crisis in under ten seconds, story cues are brief and skippable, and the player still starts unarmed with finite ammunition, mutation pressure, loot, and radio holdouts intact.

The longer-term campaign expands from one quarantined town into fictionalized island-region routes inspired by Luzon, the Visayas, and Mindanao. Travel between islands is by boat; each stop has its own city kit, terrain, weather, audio palette, and survival pressures. This is a staged direction, not a requirement to build a large seamless archipelago in one release.

The national map is a navigable overview of the whole country, while the actual survival arenas are finite, authored regional maps. An infinite stream of generic chunks is not a map of the Philippines.

## Narrative foundation

- **Place:** A fictional Philippine municipality, initially centered on Purok 4, its wet market, sari-sari shops, drainage estero, and a sealed highway.
- **Cause:** A corrupt, fictional flood-control and health project left an unfinished drainage wall. Expired chemicals and poorly sealed bio-waste were dumped near the canal. During habagat rain, barrels burst and contaminated runoff reached local water lines.
- **Cover-up:** Officials announce indefinite road repair and preventive lockdown, then abandon the residents. The infected illness is called **The Rot / Ang Bulok** by people living through it.
- **Survival goal:** Keep local radio relays alive long enough to make contact with rescue outside the quarantine. Each holdout is a concrete attempt to send a signal, not a repeated abstract timer.
- **Tone:** Human, tense, and dryly ironic. Criticize fictional corruption and neglect rather than naming real officials, contractors, brands, or making claims about real projects.

## Player experience and pacing

1. **Start:** The player is an ordinary resident caught outside when sirens begin. A fresh run opens with three short text beats over the dimmed street. Each beat is skippable; the whole sequence should take about 6–9 seconds. Starting the run must not grant a weapon.
2. **First minute:** Begin directly in the existing unarmed state. Make the nearby crate and first safe scavenging route legible through world art and sound, not extra HUD panels.
3. **Run:** Waves, mutations, loot, bosses, and holdouts remain the primary loop. Story text appears only for one-time milestones or meaningful changes, and never queues a pile of notifications during combat.
4. **Between regions:** After a deliberate campaign milestone, reach a harbor/landing and take a short, controllable boat crossing. Arrive in a new region with a changed city palette and landmarks.
5. **Run end:** Replace generic copy with a compact epitaph chosen from the reached wave, region, and notable objective. Keep score and standard restart/title actions prominent.

## Story beats and event rules

| Trigger | Player-facing beat | Presentation and sound | Rules |
|---|---|---|---|
| Fresh campaign start | 1. “The drainage wall was approved three years ago. It was never built.” 2. “When the rain hit, the barrels burst. Officials sealed the highway and called it maintenance.” 3. “Hold the block. Find what you can. Keep the radio alive.” | Three translucent dialogue cards over the street canvas; distant rain/siren, then canal/rain texture, then a short radio click. | Continue/skip immediately enters normal play. No forced camera pan. Allow replay from a story/archive screen later. |
| Wave 1 begins | Tanod whistle twice, then a crackling megaphone: “Attention residents: please remain calm. There is no emergency.” A distant crash cuts it off. | One filtered, low-volume voice/radio cue plus subtitle toast. | Fire once per run; do not delay wave spawning or player control. |
| First mutation tier reached | “They’re not slowing down. That runoff is changing them.” | Brief radio static and a restrained screen pulse; reuse threat/mutation presentation. | Trigger on first actual tier increase, once per run; do not create a second mutation system. |
| First heavy locker/vault opened | “If you’re reading this, they didn’t send backup.” | Latch/metal pop, short note card, loot reveal. | Trigger on the first successful heavy-container opening only; card is skippable and cannot hide combat. |
| Holdout begins / boss arrives | “Hold the signal. Someone outside might finally hear us.” | Generator sputter, relay tone, event-specific radio voice; reuse existing boss intro only where it already fits. | One concise prompt per objective. Holdout objective remains visible in existing event/HUD space. |
| Secret frequency discovered | A clipped speech fragment thanks residents for their “patience and resilience.” | Optional collectible playback with static and quick fade. | Rare optional world discovery; never plays over boss warnings or important combat cues. |
| Game over | Example: “Died holding the line on Purok 4. The audit is still pending.” | Existing game-over layout with epitaph as secondary copy. | Select from a small authored pool using run facts; no procedural sentence builder in the first version. |

### Dialogue and skip behavior

- Every card uses the established translucent glass system, pixel display face only for a short heading, readable UI text for dialogue, and a visible skip/continue affordance.
- Use a small event queue with explicit priority and run-local once flags. Critical gameplay warnings outrank optional story. Expired optional events are discarded instead of stacking.
- Dialogues are subtitle-first and understandable with audio muted. Avoid full-screen overlays during active combat except the brief, skippable opening before control begins.
- Keep each non-opening line to one or two short sentences, and target a display time below three seconds.

## Environmental storytelling and prop plan

Add these as low-frequency, seed-stable decor to suitable generated chunks/interiors:

- Weathered **“100% Flood-Free Project”** tarp beside a flooded grate.
- One yellow-taped, half-dug road pit with **“Sorry for the inconvenience”** sign; it is visual storytelling, not a collision or pathfinding obstacle.
- An overturned monoblock chair and one worn tsinelas near a looted crate.
- Sari-sari store shutters, pharmacy shelving, handwritten notices, wet-market stalls, and a few recognizable drainage details.
- A jeepney route sign with fictional route text such as **“MARKET – HI-WAY – QUARANTINE.”**
- Rare snack/consumable label variants such as **“Extra-Strong Brew”** or **“Sky-High Biscuits”**, while preserving existing pickup effects and balance.
- A responder's note/battery for the optional secret radio frequency.

Rules: props must be original, legible at gameplay scale, culturally grounded without turning the setting into caricature, and placed with seeded generation. Pure decor must not create collision, pathfinding, bullet-blocking, or loot-interaction changes. Keep signage sparse; reserve interaction prompts for actual loot and objectives.

## Regional archipelago and boat travel

### World structure

- Model **region** separately from the existing local **biome/map**. Current `MapId` values (`square`, `cemetery`, `subway`, `rooftop`) are local arena themes; do not overload them to mean Luzon, Visayas, or Mindanao.
- Define a compact campaign route graph with named, fictional landing nodes and explicit boat links. The geography is an authored game route inspired by the three island groups, not a literal continuous map or a claim that islands are adjacent.
- Draw a complete country overview with major island shapes and correct relative placement. Tapping/clicking a region or landing node opens its name, status, short flavor text, and route information. Keep a separate local tactical map and make the national overview available from it.
- Initial campaign sequence: **Luzon-inspired quarantine town → Visayas-inspired port/island city → Mindanao-inspired river/coastal city**. Let the player see the next route and its risk/reward before launching.
- Randomize the spawn among valid authored districts in the active/unlocked region, not arbitrary coordinates outside the Philippines. When regional travel exists, eligible discovered/unlocked nodes may join the spawn pool while preserving the unarmed opening rules where applicable.
- Represent geography at two honest levels: recognizable island-group overview for the national map, detailed but fictional city layouts for play. Do not imply that procedural city blocks reproduce real streets exactly. Reference-check island silhouettes and relative placement; review names, landmarks, and signage with Filipino collaborators.
- Each region owns a small data profile: name, palette, local biome mix, city/landmark set, weather weighting, audio ambience, loot tuning, and route destinations.
- Replace unbounded local traversal with finite connected districts per region. Retain chunk caching inside those boundaries; add explicit coast/road/river edges and route gates instead of silently generating more country forever.
- Keep each island's playable content separately loadable. Only the current region, its immediate neighbor/route preview, and shared assets should be resident; never bake the whole country into one giant canvas.

### Boat crossing

- Make crossings short, authored transition segments between region nodes, not an always-on open-water simulation.
- Introduce one boat-control scheme with keyboard and touch parity: steer left/right, throttle, and brake/slow; show only a compact control hint while piloting. Mouse may support steering but must not be required.
- Use a separate travel state/input mode so boat controls cannot leak into combat movement or firing. Ensure pause, restart, return-to-title, and teardown clear travel input and timers.
- Crossing hazards can be weather, debris, shallow-water routes, or a brief radio event. They should add tension and route choice, not become a second long combat game.
- On arrival, use a short camera/audio transition and then resume the familiar scavenging/wave loop. Existing run weapons/ammo and survival state carry over unless a later, explicitly balanced checkpoint rule is approved.

### Regional identity

- **Luzon-inspired opening:** dense wet market, drainage canal, barangay streets, unfinished flood works, rain and traffic/megaphone ambience.
- **Visayas-inspired stop:** compact port/island city, ferry landing, seawall, market alleys, salt-worn concrete and tropical vegetation; emphasize marine weather and harbor audio.
- **Mindanao-inspired stop:** distinct fictional river/coastal or upland city layout, local market and infrastructure silhouettes, and its own vegetation/material palette. Avoid flattening the region to one stereotype; use a clear fictional location and consult Filipino cultural references/review before final art or dialogue.
- Give each stop a landmark and silhouette that reads before signage: bridge/estero, ferry terminal, radio mast, water tower, or evacuation center. Region changes must be visible in terrain, architecture, ambient color, weather, props, and audio—not only a text label.

## Buildings and city kit

### Playable block grammar

Build finite districts from readable blocks rather than uniform prop scatter:

1. **Street spine:** one or two routes that make orientation clear; damage and water guide movement without sealing every corridor.
2. **Market frontage:** open-front sari-sari shops, wet-market stalls, pharmacy, repair kiosk, and small eateries with fictional original signs.
3. **Civic/services landmark:** a barangay hall or covered court, health station, evacuation center, or relay site, selected to fit the region and campaign beat.
4. **Back-lane and drainage route:** estero edges, bridges, culverts, service alleys, and a few shortcuts with clear sightlines and zombie navigation.
5. **Shelter/loot pockets:** interiors with visible entrances, a small number of cabinets/shelves, cover, and a readable exit; never create accidental traps.
6. **Quarantine edge:** barricades, roadwork, flood-control evidence, and a recognizable route toward a harbor, checkpoint, or next district.

### Building types and gameplay roles

- **Sari-sari store:** small walk-in counter and shutter. Common improvised melee tools, snacks, or low-value supplies fit; firearms require a deeper search or a credible locked cache.
- **Pharmacy/health station:** medicine and bandages are the identity; weapon odds stay low.
- **Wet-market stall:** close cover, crates, tarp, drainage and clutter; useful melee tools and healing supplies, with open escape paths.
- **Barangay hall/covered court:** civic notices, evacuation signage, radio clue, and a larger holdout space. Keep the primary sightline free for combat.
- **Repair yard/unfinished project site:** concrete forms, rebar, trench, caution tape and the “project completed” irony; it tells the cover-up story but adds no nuisance collision.
- **Port/ferry landing:** route transition, boat staging, weather shelter, and optional supply trade. It is not a permanent menu pasted over combat.
- **Regional landmark:** one large silhouette per destination, authored first and repeated sparingly. Consult references/review rather than copying a real building by default.

### Loot/search rules

- Separate **melee tools** from firearms. Common improvised tools are more likely in a stall, workshop, or roadside debris; firearms are uncommon and generally low-rarity.
- Searching requires proximity plus a held interaction, takes a short tunable duration, and is interrupted by movement or damage. It makes a bounded noise cue that can attract nearby infected, making the risk legible.
- Show one compact contextual prompt (“Hold E / Search”) and progress near the target; support the same interaction on touch without relying on hover.
- A completed search reveals one balanced result, not a pile of automatic floor drops. Restrict duplicates or convert them into sensible finite ammunition/utility. Preserve a deterministic recovery route for a completely unarmed or empty-ammo run.
- Not every pickup becomes a search: visible ammunition, medkits, and dropped weapons keep their existing collection rules unless a separate balance pass is approved. A visible weapon must not vanish because the player brushed past while searching a cabinet.
- Show an inspect/equip/swap affordance for a found weapon; make the interaction distance and current slot choice clear. Never silently replace a better weapon.

### Search acceptance checks

- Searchables are recognizable at gameplay scale; start, interruption, and completion feedback are explicit.
- Search noise is audible/visible, pulls only a bounded nearby group, and does not exceed the normal wave budget.
- Common melee outcomes are measurably more frequent than firearms; rare firearm searches do not become mandatory or leave a fresh run soft-locked.
- Containers cannot reroll contents repeatedly and behave correctly after pause, save/restore, chunk unload/reload, and region transition.
- Interior entrances, counter/locker collisions, zombie pathing, and escape lanes remain clean on narrow and desktop viewports.

## Audio and voice direction

- Keep the current synthesized Web Audio system as the first implementation surface. Add rate-limited, layered cues: rain/canal runoff, distant siren, tanod whistle, megaphone/radio band-pass, barrel/metal crash, relay static/handshake, boat motor/wake, and region-specific city ambience.
- Reserve voice lines for authored story milestones. Use short, dry performances and a restrained radio/megaphone filter; avoid constant chatter. No real politician impersonations or direct references to real public figures.
- Every spoken line must have matching subtitles. Provide a text-only fallback and respect mute/SFX/ambience settings; if voice is separate from effects later, expose it as an optional mix control rather than changing the minimal HUD.
- Keep event sounds priority-aware and rate-limited so they do not mask reload, enemy telegraph, boss, or hit feedback. Do not allocate persistent audio nodes per frame or per enemy.
- First milestone can ship with sound effects and radio-filtered text cues; recorded voice acting is an optional later content pass.
- Give survivors original Tagalog voice direction and restrained cadence. Example rare reactions include “Paldooo!” on a genuinely valuable find and “’Wag mo ’kong kainin, boii!” after a bite; deliver them as situational character lines, not constant meme spam.
- Infected speech should be sparse, distorted, and frightening rather than comedic by default. A rare distant “Kakainin kitaaaa” can precede a nearby threat. A muffled “Daddy, tulong…” from inside a building is an ambiguous environmental cue, used very rarely and never falsely presented as a real person in danger.
- Localize subtitles and author the lines with fluent Tagalog review. Avoid caricatured accents, slurs, and voice cues that play over warning telegraphs. Let players lower/disable voice lines separately if the mix grows beyond the current two audio channels.

## Implementation boundaries

- `src/game/engine.ts` owns simulation triggers, run-local story flags, travel state transitions, and authoritative objective timing.
- `src/game/types.ts` adds only the presentation contract the UI needs; prefer a compact `storyCue`/event payload over expanding the persistent HUD with lore.
- `src/App.tsx` coordinates title-to-intro-to-run and region-travel screen states, while existing `GameHud` remains the gameplay presentation boundary.
- `src/components/` adds a reusable opening/dialogue card and a small travel/route presentation only when needed. Use existing glass tokens, not a new theme or a second persistent HUD.
- `src/game/audio.ts` owns synthesized cues, ambience profiles, filters, and rate limits. Keep user-gesture audio unlock and mute/volume persistence.
- `src/game/maps.ts` and `src/game/chunks.ts` hold local map and seeded prop/region generation. Add cached, deterministic decor through existing chunk data; do not generate art in the hot render loop.
- `src/game/storage.ts` should persist only campaign route/progress needed between sessions. Run dialogue flags remain run-local unless replay behavior explicitly needs a durable story archive.
- Preserve `HudSnapshot`, engine teardown, deterministic seeds, canvas/sprite caches, finite-ammo/unarmed progression, and keyboard/mouse/touch controls.

## Phased delivery

### Phase 0 — Narrative and route bible

- Approve fictional town/region names, short dialogue, route order, cultural reference guidelines, tone, and audio mix priorities.
- Define the event table and once/skip rules before implementing triggers.
- Sketch one readable landmark and prop sheet per region at actual gameplay scale; define sari-sari, pharmacy, market, civic, project-site, and port block kits.
- Draft a whole-country island-group map with reference-checked silhouettes and a small set of fictional route nodes.
- Define search duration/noise radius, melee-versus-firearm loot targets, and safe unarmed/ammo recovery cases before tuning drops.

**Exit checks:** The first run's story fits in under ten seconds; all dialogue is subtitle-ready; route graph, building roles, loot tables, and regional distinctions are clear; no current combat/system behavior is being silently redesigned.

### Phase 1 — Opening and one-run narrative slice

- Add the three-beat skippable intro and unarmed handoff.
- Add Wave 1 megaphone event, first mutation cue, first heavy-locker note, holdout/boss radio line, and contextual game-over epitaph.
- Reuse existing cutscene/toast/holdout/boss events where possible; add only the narrow story event data needed.
- Convert one opening-region building's storage/rubble to held, timed, noisy search; add a common improvised melee result and a scarce firearm result with a tested recovery path.
- Add one survivor Tagalog bark and one infected bark with subtitles; use radio filtering and defer full recorded voice acting until performance is reviewed.

**Exit checks:** Fresh run can be playable in under ten seconds; skip/start cannot double-start a run; all story cues are one-time, do not interrupt input, do not stack, and remain understandable muted; search is fair and touch-capable; save migration and restart are safe.

### Phase 2 — Opening Luzon-inspired environmental pass

- Establish the fictional barangay block grammar: market and sari-sari storefronts, pharmacy, drainage route, flooded edges, quarantine gate, relay point, and scavenging lanes.
- Add a small number of deterministic tarp, roadwork, chair/tsinelas, and route-sign variants.
- Tune labels and silhouettes for gameplay zoom; validate pathing and interaction reach.

**Exit checks:** Props vary by seed but repeat for the same seed; decor adds no unintended collision or loot; the opening route, nearby loot, and radio objective read in a busy wave.

### Phase 3 — Whole-country overview and finite regional boundary

- Add the tappable country overview and a separate region/route data model. This milestone is a reference-checked island-group overview, not a claim of street-level cartographic precision.
- Define the finite playable boundary for the first region and authored randomized spawn slots. Remove endless fallback only after boundary transitions, enemy spawns, loot, and save behavior have tests.
- Keep the national map available alongside the local explored-chunk map; selecting a destination previews its route/status and does not silently teleport the player.

**Exit checks:** The whole-country map fits/reads at mobile and desktop sizes and has accessible tappable nodes; local map still works; all spawn positions are inside authored playable boundaries and remain randomized among valid slots.

### Phase 4 — Regional route and boat prototype

- Add one harbor-to-harbor trip between the first two playable region nodes.
- Add boat state, compact keyboard/touch controls, weather/debris hazard, arrival transition, and a single new regional city kit.
- Test run-state carryover, pause/restart/teardown, and desktop/mobile controls before building all destinations.

**Exit checks:** Travel is short, optional story text is skippable, controls are discoverable on keyboard and touch, no combat input leaks into boat mode, and prior local maps still load.

### Phase 5 — Visayas and Mindanao region content

- Add route nodes and distinct regional environment/audio profiles in small slices.
- Build one signature landmark and a modest asset/prop vocabulary per destination before broadening chunk variety.
- Add route risks/rewards only after boat controls and return-to-combat behavior are stable.

**Exit checks:** Each region is recognizable without UI labels alone; transitions are deterministic where seeded, biome/map labels remain truthful, and regional content does not cause unbounded chunk or sprite-cache growth.

### Phase 6 — Voice, polish, and production review

- Record or commission short original voice lines only after subtitle timing and radio mix are approved.
- Balance ambience and SFX against combat telegraphs, and review cultural authenticity and accessibility.
- Profile region transitions, chunk generation, audio node count, bundle size, and mobile frame time; optimize measured regressions only.

**Exit checks:** All dialogue has subtitles and mute-safe comprehension; no voice or ambience masks critical combat cues; builds are clean; campaign progress survives reload; no stuck travel, pause, or cutscene states.

## Validation checklist

- Existing unarmed start, finite ammo, weapon recovery, wave progression, mutation escalation, boss, holdout, mute, and touch settings still work.
- Intro can be advanced/skipped with keyboard, mouse, and touch; no accidental double activation.
- Each story event fires at its intended trigger exactly once per run, with priority and expiry behavior tested.
- National map node selection works with pointer, touch, keyboard focus, and screen readers; the tactical map remains separately available.
- Opening and travel UI are responsive at 320px, 390px, landscape phone, tablet, and desktop; HUD remains minimal.
- Seeded chunks place story decor deterministically, leave traversable paths open, and preserve render/cache boundaries.
- Finite region edges, random spawn slots, and searchable container contents are deterministic where authored and cannot soft-lock the player.
- Boat travel handles keyboard and touch, safe-area layouts, pause/resume, restart, return to title, and page teardown.
- Test mute and low-volume settings, audio unlock from user gesture, subtitle fallback, and voice/SFX masking.
- Run `npm run lint` and `npm run build`; smoke-test the existing game loop before and after each phase.

## Explicit non-goals for the first release slice

- A continuous, literal map of the entire Philippines.
- Long cinematic scenes, mandatory dialogue, or repeated lore paragraphs during waves.
- A full boat-combat game, permanent boat controls in the shooter, or extra combat buffs from the armory.
- Real officials, real contractors, recognizable political branding, or one-to-one depictions of real communities.
- Replacing seeded chunk generation, the canvas renderer, or the current survival loop with a broad engine rewrite.

## Current implementation slice

The current working-tree prototype establishes the map, scavenging, and voice direction without claiming the full regional campaign is complete:

- The world-map modal can switch between the tactical sector grid and a stylized Philippines island-group overview. Luzon, Visayas, and Mindanao nodes are selectable previews; they do not yet start travel or unlock playable regions. The overview is schematic, not a navigational or survey-accurate map.
- Interior storage now includes rubble piles as well as lockers and shelves. Searching requires holding **E** (or the contextual touch button) while close and stationary for about 1.15 seconds. Movement and damage interrupt progress. The search emits a short noise cue that nearby infected can investigate.
- Common searches favor melee progression and supplies; firearm finds are deliberately scarce and heavy lockers remain the higher-value route. A nearby opening rubble pile gives the unarmed player an immediate, searchable recovery option instead of a free starter firearm.
- With both firearm slots occupied, a ground weapon no longer silently replaces the active weapon. Hold **E** or the touch interaction button to confirm the swap. Empty weapon slots still collect a found firearm directly.
- Sparse Tagalog survivor/infected reactions and the Wave 1 megaphone line use browser speech synthesis when available, with HUD event text as the subtitle fallback. Voice playback respects mute and SFX volume. This is a prototype voice layer, not recorded voice acting; available system voices and pronunciation vary by device.
- A first heavy-locker responder note and a rare muffled building voice are wired as short events. Their presentation uses the existing HUD event channel rather than a persistent lore panel.

Still outstanding from the broader plan: the three-beat skippable opening; first-mutation and holdout/boss story triggers; authored Filipino-reviewed voice assets; richer regional buildings/props; finite authored regional maps and randomized valid district spawns; and boat travel with keyboard/touch controls. Current chunk generation remains infinite and is not yet a Philippines campaign.
