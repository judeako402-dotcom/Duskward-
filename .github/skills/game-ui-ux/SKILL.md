---
name: duskward-game-ui-ux
description: Use when designing or changing Duskward menus, HUD, modals, touch controls, game feedback, typography, layout, or accessibility.
---

# Duskward Game UI and UX

Build clear, responsive game UI that fits Duskward's survival-horror pixel-art presentation.

## Project conventions

- React UI lives in `src/components`; `src/App.tsx` coordinates screens and forwards player actions to the engine.
- Use the existing Tailwind CSS v4 setup and design tokens/utilities in `src/index.css` before introducing new styling systems.
- Read the existing component and its callers before changing props or state flow. Keep game simulation in the engine, not duplicated in presentation components.
- Preserve the HUD's canvas-overlay composition and existing mouse, keyboard, and touch behavior.

## UX workflow

1. Make the primary action, current game state, and important combat feedback easy to scan quickly.
2. Keep layouts usable at narrow/mobile sizes and respect the existing touch-control settings.
3. Use semantic controls, visible keyboard focus, accessible names for icon-only buttons, and adequate contrast.
4. Keep modal open/close, pause/resume, and game-over flows consistent; prevent overlays from obscuring required gameplay controls.
5. Use animation sparingly and preserve `prefers-reduced-motion` behavior.
6. Reuse existing visual tokens and avoid decorative effects that reduce text or pixel-art clarity.
7. Check the UI at desktop and mobile viewport sizes, then run `npm run lint` and `npm run build`.
