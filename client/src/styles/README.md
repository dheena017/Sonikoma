# Styles (`styles`)

## Overview
This folder is a standardized component of the Sonikoma frontend architecture. Styles are modularized into small, single-responsibility CSS files under domain subdirectories, exposed through thin top-level `@import` entrypoints (`index.css`, `theme.css`, `typography.css`, `dark-mode.css`, `components.css`, `cursor.css`, `pills.css`, `scrollbars.css`, and `animations.css`).

## Module Structure
- `index.css` — Master stylesheet entrypoint importing Tailwind CSS and all domain indexes in cascade order.
- `base/` (`theme.css`) — `@theme` palette/font tokens, document viewport reset, browser native input resets, and GPU/containment utilities.
- `typography/` (`typography.css`) — Font families, heading/body defaults, text gradients, and metadata typography classes.
- `dark-mode/` (`dark-mode.css`) — Dark studio surface hierarchy, form control states, navigation/row hover states, and code blocks.
- `components/` (`components.css`) — Button variants and feedback, interactive cards, underline tabs, seamless inputs, nav ribbon, and studio header container queries.
- `cursor/` (`cursor.css`) — Universal cursor, text-selection, drag/resize, canvas tool, and disabled cursor rules.
- `pills/` (`pills.css`) — Global iOS-style icon pill base rules, dark color variants, and light-mode overrides.
- `player.css` — CinemaPlayer aspect-fit rules.
- `scrollbars/` (`scrollbars.css`) — Default dark scrollbar, visible container/page scrollbars, and emphasized studio/inspector scrollbars.
- `animations/` (`animations.css`) — Keyframes, ambient anime scene layers, glass surfaces, loading screens, auth overrides, and micro-interactions.

## Responsibilities
- Encapsulates module-specific logic, interfaces, or presentation artifacts.
- Conforms to Sonikoma's 10-domain isolation rules and public export boundaries.
