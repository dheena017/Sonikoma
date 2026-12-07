# Animations (`styles/animations`)

## Overview
This folder is a standardized component of the Sonikoma frontend architecture. Each animation domain is broken down into small, focused CSS modules aggregated via `styles/animations.css` and domain index files.

## Module Structure
- `keyframes.css` -> `keyframes/` — Core `@keyframes` grouped by concern (`drift`, `float`, `speed-lines`, `filmstrip`, `particles`, `tech-audio`, `transitions`, `sweeps`, `aura-energy`, `holograms`, `loading-stage`, `loading-logo`).
- `anime-scene.css` -> `anime-scene/` — Ambient studio hero backdrop (`scene`, `aurora`, `vignette`).
- `glass-surfaces.css` — Studio shell, header/sidebar, and dialog/menu elevation overrides.
- `loading.css` -> `loading/` — Standalone loading page shell, logo sweep, status pill, progress bars, keyframes, skeleton shimmer, and route progress bar.
- `auth.css` — Authentication shell glassmorphic overrides and aura pulse utility.
- `micro-interactions.css` -> `micro-interactions/` — Instant click feedback, sheen/scanner effects, page transitions, and staggered child reveals.

## Responsibilities
- Encapsulates module-specific logic, interfaces, or presentation artifacts.
- Conforms to Sonikoma's 10-domain isolation rules and public export boundaries.
