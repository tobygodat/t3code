# Design system: Fork restyle

## Overview

The fork restyles upstream's default dark theme after MonoCode (MIT, see `apps/web/src/fork/MONOCODE-LICENSE`): calm near-black surfaces, brighter ink tiers, flat controls and short motion. It overrides upstream's tokens instead of editing them.

- `apps/web/src/fork/theme.css` sets the colour tokens.
- `apps/web/src/fork/style/style.css` and `welcome.css` hold each style piece, gated by its id in `data-fork-style` on `<html>`.
- `apps/web/src/fork/style/features.ts` lists the pieces that Settings > Appearance > Customize switches.

Rules:

- Restyle only the default dark theme. Light mode and named themes (`data-theme-id`) keep upstream's palettes.
- Override upstream tokens in fork stylesheets; never edit `apps/web/src/index.css`.
- Every new style piece gets an entry in `features.ts` so it can be switched off.

## Colors

Background `#171717`, raised surfaces `#1b1b1b`, sidebar `#151515`. Ink is `#ebebeb` in three opaque tiers: 100% `#ebebeb`, 70% `#ababab`, 60% `#969696`. Borders and fills are `--fork-content` mixed with transparent: stroke 10%, row hover 5%, selection 10%, selection hover 15%, emphasis 20%.

Rules:

- Use the `--fork-*` tokens or upstream's tokens; add a token before adding a raw value.
- Accent colour comes only from the effort tiles (purple for ultra, amber for max).

## Typography

Upstream's type scale and fonts, unchanged. Chat body text keeps upstream's contrast-aware 90% foreground.

Rules:

- No fork font overrides.

## Layout

Upstream's layout. The thread details panel is `13.75rem` wide (`--thread-details-panel-width`, kept in sync with `THREAD_DETAILS_CARD_WIDTH`).

Rules:

- Controls sit on the header row; no explainer line under a header.

## Components

Flat buttons (thin borders, no shadows, focus rings kept), soft row fills, glass popups with a deeper blur, compact composer chips with a square send button, and the pixel mascot.

Rules:

- Restyle through `data-slot` and `data-variant` selectors under the `data-fork-style` gate, not by changing component classes.
- Unlayered fork rules beat Tailwind's layered utilities; never use `!important`.

## Motion

Feedback is `120ms` (`--fork-feedback-duration`) on `--fork-ease-out` (`cubic-bezier(0.22, 1, 0.36, 1)`). Popups scale in over 170ms from the side they open on, messages rise over 320ms, toasts drop 8px over 180ms.

Rules:

- All motion sits inside `@media (prefers-reduced-motion: no-preference)`.
- Infinite loops (shimmer, thinking pulse, mascot) stay on small elements, so they never repaint large areas.
- Rises and welcomes play once per message, never on history load.
