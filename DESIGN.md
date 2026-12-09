---
name: quickurl
description: URL shortener with one field, a lime accent and a dark ground
colors:
  lime: "#b8f23c"
  lime-hover: "#c6f75f"
  ground: "#0a0b09"
  card: "#12140f"
  surface: "#171a14"
  raised: "#23271e"
  ink: "#f4f6f0"
  muted: "#a8ad9f"
  destructive: "#e5533d"
typography:
  display:
    fontFamily: "Schibsted Grotesk, sans-serif"
    fontSize: "clamp(3rem, 10vw, 6rem)"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.04em"
  headline:
    fontFamily: "Schibsted Grotesk, sans-serif"
    fontSize: "clamp(2.25rem, 6vw, 3.5rem)"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.035em"
  body:
    fontFamily: "Schibsted Grotesk, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
rounded:
  panel: "1.5rem"
  pill: "999px"
components:
  button-primary:
    backgroundColor: "{colors.lime}"
    textColor: "{colors.ground}"
    rounded: "{rounded.pill}"
    height: "2.5rem"
    padding: "8px 20px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    height: "2.75rem"
    padding: "4px 20px"
  panel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.panel}"
---

# Design System: quickurl

## Overview

**Creative North Star: "Compressão fluida"**

The product takes something long and makes it short, and the interface shows that: on the home, the long link compresses into the short one inside the same field. Screens are dark, mostly empty and soft-edged, with slow lime light behind them.

The home carries the expressive moment. Signed-in and reading screens share palette, type and primitives with more restraint and without the morph.

**Key Characteristics:**
- One lime accent on a near-black ground
- Pill-shaped fields and buttons, large rounded panels
- Ambient CSS-only light, orbiting glow and a swept page transition
- Short copy and generous space

## Colors

One saturated accent over green-tinted neutrals.

### Primary
- **Lime** (#b8f23c): primary actions, focus, caret, selection, the short link. Text on lime is always ground.

### Neutral
- **Ground** (#0a0b09): page background.
- **Card** (#12140f): cards.
- **Surface** (#171a14): fields, panels, popovers.
- **Raised** (#23271e): secondary buttons, borders, hover fills.
- **Ink** (#f4f6f0): main text.
- **Muted** (#a8ad9f): secondary text and placeholders.

### Named Rules
**The Dark-On-Lime Rule.** Anything filled with solid lime carries ground-colored text. Never white or gray, never a translucent lime fill under light text.

## Typography

**Display and body font:** Schibsted Grotesk, loaded with `next/font`.

**Character:** One family; hierarchy comes from size and weight.

### Hierarchy
- **Display** (700, clamp(3rem, 10vw, 6rem), 1.05): the home title only.
- **Headline** (700, clamp(2.25rem, 6vw, 3.5rem), 1.05, balanced): page titles.
- **Body** (400, 1rem): everything else. Legal text is capped at 70ch.

## Layout

`.page-shell` is a centered column at least one viewport tall: header, `main` filling the free space, footer. The shorten pill is up to 65rem wide and narrows to 45rem when done. Below 40rem it drops from 7rem to 4.5rem tall.

## Elevation & Depth

Depth is tonal (ground, card, surface, raised) plus lime light. Shadows signal state or draw the ambient glow the product owner asked for.

### Shadow Vocabulary
- **Panel edge** (`inset 0 0 0 1px rgb(184 242 60 / 0.14), 0 0 36px -18px rgb(184 242 60 / 0.35)`): panels and cards at rest.
- **Action hover** (`0 6px 28px -4px rgb(184 242 60 / 0.55)`): buttons.
- **Field focus** (`0 0 28px -6px rgb(184 242 60 / 0.6)`): inputs.

## Shapes

Two radii: pill (999px) for anything you press or type into, 1.5rem for containers.

## Components

### Buttons
- Pill, semibold. Primary is lime with ground text; hover lifts 1px and glows; press scales to 0.97.

### Inputs / Fields
- Borderless pill on surface; lime ring and glow on focus.

### Cards / Containers
- `.panel` and `[data-slot="card"]`, 1.5rem radius, panel edge shadow; cards lift 3px on hover.

### Navigation
- Text links with a lime underline that grows on hover and stays on the current page; one lime pill action. Below the breakpoint, a sheet.

### Toasts
- `toastStyles` in `src/lib/toastStyles.ts`: surface pill with a 1px edge by kind. Use the library's built-in icons.

### Shorten pill
- The signature component: input and action in one pill; on success the long URL blurs and compresses, the short link rises in lime and the action becomes copy.

## Do's and Don'ts

### Do:
- **Do** keep a reduced-motion rule for every animation added.
- **Do** build the background from CSS gradients and transforms, so it works without WebGL.

### Don't:
- **Don't** put light text on lime.
- **Don't** use emoji as interface icons.
- **Don't** open a modal the visitor did not ask for.
- **Don't** label the product "beta".
