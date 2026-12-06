---
name: abhinesh.codes
description: The front door of one person's domain; the address itself is the menu.
colors:
  klein-cobalt: "#1b2a94"
  cobalt-rule: "#3242ad"
  periwinkle-rule: "#7584e0"
  cloud-white: "#f6f5ff"
  pale-lavender: "#dcdffb"
  lavender-ink: "#b3bbf0"
  apex-lavender: "#a3acea"
  pop-pink: "#ffa3c8"
  pop-pink-light: "#ffbdd8"
typography:
  display:
    fontFamily: "JetBrains Mono, ui-monospace, Menlo, Consolas, monospace"
    fontSize: "min(104px, calc((100vw - 2 * clamp(20px, 5.5vw, 80px)) / 14.6))"
    fontWeight: 500
    lineHeight: 1
    letterSpacing: "-0.04em"
  headline:
    fontFamily: "Geist, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "clamp(1.125rem, 1.7vw, 1.375rem)"
    fontWeight: 400
    lineHeight: 1.45
  title:
    fontFamily: "Geist, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "clamp(1.125rem, 1.5vw, 1.375rem)"
    fontWeight: 500
    lineHeight: 1.5
  lead:
    fontFamily: "Geist, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "clamp(1.0625rem, 1.6vw, 1.25rem)"
    fontWeight: 400
    lineHeight: 1.5
  body:
    fontFamily: "Geist, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Geist, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 600
  cta-host:
    fontFamily: "JetBrains Mono, ui-monospace, Menlo, Consolas, monospace"
    fontSize: "0.94em"
    fontWeight: 600
    letterSpacing: "-0.02em"
  mono-label:
    fontFamily: "JetBrains Mono, ui-monospace, Menlo, Consolas, monospace"
    fontSize: "0.8125rem"
    fontWeight: 400
rounded:
  hair: "1px"
  focus: "4px"
  control: "8px"
  pill: "999px"
spacing:
  page-gutter: "clamp(20px, 5.5vw, 80px)"
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "20px"
  stack: "clamp(20px, 3.2vh, 32px)"
components:
  button-primary:
    backgroundColor: "{colors.pop-pink}"
    textColor: "{colors.klein-cobalt}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "6px 6px 6px 26px"
    height: "60px"
  button-primary-hover:
    backgroundColor: "{colors.pop-pink-light}"
  button-primary-chip:
    backgroundColor: "{colors.klein-cobalt}"
    textColor: "{colors.pop-pink}"
    rounded: "{rounded.pill}"
    size: "48px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.lavender-ink}"
    rounded: "{rounded.pill}"
    padding: "0 14px 0 12px"
    height: "44px"
  button-ghost-hover:
    textColor: "{colors.cloud-white}"
  icon-button:
    backgroundColor: "transparent"
    textColor: "{colors.lavender-ink}"
    rounded: "{rounded.pill}"
    size: "44px"
  site-item:
    textColor: "{colors.lavender-ink}"
    typography: "{typography.title}"
    padding: "22px 24px 8px 0"
    height: "88px"
  site-item-active:
    textColor: "{colors.pop-pink}"
  skip-link:
    backgroundColor: "{colors.pop-pink}"
    textColor: "{colors.klein-cobalt}"
    rounded: "{rounded.control}"
    padding: "10px 16px"
---

# Design System: abhinesh.codes

## Overview

**Creative North Star: "The Address Is the Menu"**

The page is one giant hostname. The subdomain slot of `____.abhinesh.codes` is the selector: it types itself through the four sites the way an address bar is edited (the old word is selected in the accent, then typed over), and it stops on whichever site the visitor points at, focuses or taps. Everything else on the page serves that one line: a muted lead above it, the selected site's factual sentence below it, one Pop Pink Open pill, and a hairline-ruled selector row along the bottom.

The palette is "Klein Cobalt + Pop Pink", after WGSN x Coloro's 2027 Luminous Blue and Pop Pink (WGSN publishes no hexes; these are close matches). The whole page is saturated cobalt; every neutral is a lavender tint of it, and one warm pink is the signal. The world still belongs to the owner's family of sites: the fonts, the easing curves and the stroked AG monogram (with its 7 s draw-and-erase loop) are shared with the links site (links.abhinesh.codes, `app/globals.css`), so every subdomain reads as the same person, but the colours are the hub's own. Density is low and the layout is left-aligned and typographic: no surfaces, no cards, no imagery. Depth comes from type scale and three steps of lavender, not from elevation.

Motion explains structure (one domain, four sites) and never gates the links. Typing is stepped, the active rule springs with a slight overshoot, entrances ease out, exits ease in, and nothing is linear. Reduced motion turns the page static; without JavaScript it is four plain links with Portfolio selected.

**Key Characteristics:**
- One monospace hostname as the hero, scaled so the longest host (24 characters) always fits one line.
- Klein Cobalt ground with lavender neutrals tinted from the ground's own hue.
- One Pop Pink accent for the live subdomain, caret, active rule and icons, mark, focus ring, selection and the CTA fill.
- Hairline rules instead of containers; flat, no shadows.
- Spring motion for interface state, stepped motion for typing.

## Colors

A saturated cobalt field with lavender neutrals and a single Pop Pink signal. Every colour is a token in the `:root` block of `public/assets/hub.css`; no raw colour appears outside it. `theme-color` is #1b2a94 on both pages.

### Primary
- **Pop Pink** (#ffa3c8, `--accent` and `--cta`): the one accent. Live subdomain text, the typing caret, the selected-word highlight, the active-site rule, hovered and active site names and icons, the AG mark's stroke, the focus outline, `::selection`, and the fill of the Open pill and skip link. 6.3:1 on Klein Cobalt; Klein Cobalt on it is the same pair.
- **Pop Pink Light** (#ffbdd8, `--cta-hover`): the Open pill's hover fill only.

### Neutral
- **Klein Cobalt** (#1b2a94, `--bg` and `--on-cta`): the page ground, `theme-color`, and the ink on Pop Pink fills (the CTA label, the selected word, selection); also the CTA's circular chip.
- **Cloud White** (#f6f5ff, `--text`): primary text and site names at rest (10.8:1).
- **Pale Lavender** (#dcdffb, `--body`): the selected site's description sentence (8.9:1), a step between Cloud White and Lavender Ink so the description reads as content, not chrome.
- **Lavender Ink** (#b3bbf0, `--muted`): the lead line, Pause and GitHub buttons, site hostnames and site icons at rest (6.3:1).
- **Apex Lavender** (#a3acea, `--apex`): the `.abhinesh.codes` tail of the hostname only (5.3:1), dimmer than the Pop Pink subdomain so the slot leads. On phones the apex lifts to Lavender Ink because it shrinks to 0.42em.
- **Cobalt Rule** (#3242ad, `--rule`): the 1px top rule of the selector row and the resting border of Pause and GitHub. Decorative separation only; it never carries meaning alone.
- **Periwinkle Rule** (#7584e0, `--rule-strong`): hovered button borders and the scrollbar thumb.

### Named Rules
**The One Signal Rule.** Pop Pink marks exactly what is live, chosen or the one action: the subdomain, the caret, the active site and its icon, focus, and the Open pill's fill. Nothing decorative gets it, and no second accent exists.

**The Own Palette Rule.** The hub's colours are its own and no longer track the links site's dark tokens; what stays shared is the fonts, the AG mark and the motion curves. Change those here and there together, or the family stops reading as one person.

**The Same Hue Rule.** Every neutral is a tint of Klein Cobalt's hue (about 270-278 in OKLCH). A new neutral keeps that hue; a warm or pure-neutral grey breaks the world.

## Typography

**Display Font:** JetBrains Mono (with ui-monospace, Menlo, Consolas)
**Body Font:** Geist (with system-ui, -apple-system, Segoe UI)

**Character:** Geist carries the person and the prose; JetBrains Mono carries anything that is literally an address. The split is semantic: mono means "this is a hostname or URL".

### Hierarchy
- **Display** (JetBrains Mono 500, `min(104px, (100vw − 2 × gutter) / 14.6)`, line-height 1, −0.04em, ligatures off, no wrap): the hostname only. On phones under 720px it becomes `min(72px, (100vw − 2 × gutter) / 5.6)`, the subdomain stays large and the apex drops to its own line at 0.42em. The 404 uses 0.6× this size and may wrap anywhere.
- **Headline** (Geist 400, clamp 1.125–1.375rem, line-height 1.45, max 46ch, `text-wrap: pretty`): the selected site's description under the hostname.
- **Title** (Geist 500, clamp 1.125–1.375rem): site names in the selector row.
- **Lead** (Geist 400, clamp 1.0625–1.25rem, Lavender Ink): the one-line `h1` above the hostname. It is the page heading, set quiet so the hostname leads.
- **Body** (Geist 400, 1rem / 1.5): base text and the owner's name in the header (500).
- **Label** (Geist 600, 1.0625rem; 0.9375rem on phones): the Open pill's "Open" word. The host that follows is **CTA Host** (JetBrains Mono 600 at 0.94em, −0.02em). The Pause button uses Geist 500 at 0.875rem.
- **Mono Label** (JetBrains Mono 400, 0.8125rem): subdomain hints such as `links.` under each site name.

### Named Rules
**The Mono Means Address Rule.** JetBrains Mono appears only on hostnames, subdomains and URLs, including the host inside the Open pill. Labels, headings and prose stay in Geist.

**The One Line Hostname Rule.** The hostname never wraps on the home page; its size is computed from the viewport and the longest host, not picked from a scale.

## Layout

A single full-height column (`min-height: 100svh`, flex column) with a page gutter of `clamp(20px, 5.5vw, 80px)` on both sides. The header row holds the mark and name at left and tools (Pause, GitHub icon button) at right, 32px from the top (20px on phones). Main content is left-aligned and starts `clamp(56px, 14vh, 150px)` down (48px on phones and on short desktop viewports under 760px tall). Vertical rhythm between lead, hostname, description and button is `clamp(20px, 3.2vh, 32px)`.

The selector row is pushed to the bottom with `margin-top: auto`: four equal columns (`repeat(4, minmax(0, 1fr))`) under a hairline, becoming a 2 × 2 grid below 720px. The description block stacks all four sentences in one grid cell so its height is the longest sentence and the Open button never moves while the slot cycles. On phones the Open pill stretches to the full column width so the longest host fits at 320px.

Breakpoints: 719px max-width (phone layout) and a 760px max-height rule for short desktops. Interactive targets are at least 44px throughout; the Open pill is 60px tall (56px on phones).

## Elevation & Depth

Flat type on Klein Cobalt. There are no shadows, gradients, glows or layered surfaces. Hierarchy comes from scale (the hostname dwarfs everything), from the three lavender text steps, and from Pop Pink. The only `box-shadow` in the build is a 2px inset accent line used as the no-JavaScript stand-in for the active-site rule; it is a rule, not elevation. The CTA's cobalt chip is the ground colour showing through, not a raised layer.

### Named Rules
**The No Surface Rule.** Content sits directly on Klein Cobalt. Separation is a 1px Cobalt Rule or whitespace, never a card, panel or tinted box.

## Shapes

Typographic, with round controls. Every button is a pill or a circle (999px): the Open pill and its 48px chip (44px on phones), the Pause pill and the 44 × 44 round GitHub button. Other corners are small and functional: 8px on the skip link, 4px on focus outlines, 1px on the caret and the active rule. The AG mark is a stroked outline (6 units, round caps and joins), never filled.

Icons are line icons on a 24-unit grid, stroke 2, round caps and joins, `fill: none`, coloured by `currentColor`: Lucide circle-user-round, link, qr-code and workflow on the four site rows, house on the 404's Home, and arrow-up-right in the CTA chip (link and arrow-up-right are Feather-derived). Site icons render at 24px; the CTA arrow at 22px. The GitHub button is the one filled glyph: the Simple Icons GitHub mark (CC0) at 20px, `fill: currentColor`. The Pause control keeps its own 16-unit stroked pause and filled play icons at 14px. Licences live in `public/assets/ICONS-LICENSE.txt` (Lucide ISC, Feather MIT, Simple Icons CC0). All icons are inline SVG, so the CSP needs nothing new.

## Components

### Buttons
One bright pill per screen; everything else outlined.
- **Primary ("Open host"):** a Pop Pink pill (999px), Klein Cobalt text, 60px tall, padding 6px 6px 6px 26px, 16px gap. The label is "Open " in Geist 600 then the full host in JetBrains Mono 600 at 0.94em, ending in a 48px Klein Cobalt circular chip that holds a Pop Pink arrow-up-right. Hover lightens the fill to Pop Pink Light and rotates the arrow 45deg so it points right (320ms spring); active scales to 0.98 (260ms spring). When the selected site changes, the host text fades and slides up 6px over 360ms ease-out (Web Animations API, skipped under reduced motion). Phones: full width, 56px tall, 20px left padding, 44px chip, label at 0.9375rem.
- **Pause/Play:** a transparent pill (999px) with a 1px Cobalt Rule border, Lavender Ink text, 44px tall, a 14px stroked pause or filled play icon. Hover lifts the text to Cloud White and the border to Periwinkle Rule. Exposes `aria-pressed`; icon-only and 44 × 44 on phones with the word kept as its accessible name; hidden under reduced motion.
- **GitHub:** a 44 × 44 round outline icon button (1px Cobalt Rule border, Lavender Ink glyph) holding the Simple Icons GitHub mark at 20px, named by `aria-label="GitHub: strange-exe"`. Hover: Cloud White glyph, Periwinkle Rule border; active scales to 0.94 on the spring. The same on every viewport.
- **Focus:** a 2px Pop Pink outline offset 4px, 4px radius, on every focusable element (inset −2px on site items).

### Navigation
- **Site selector row:** four items, each a 24px line icon spanning two rows beside the site name (Title, Cloud White) over its subdomain hint (Mono Label, Lavender Ink), 14px column gap, min 88px tall (76px on phones), no background. Icons are Lavender Ink at rest. Hover, focus or the active state turns the name and the icon Pop Pink; on hover the icon also lifts 2px on the spring (320ms). The active site carries `aria-current`. One 2px Pop Pink bar sits on the row's top hairline above the active item and slides between items on the spring curve (520ms). Each item holds the site's description as screen-reader text.
- **404 navigation:** the same row, with a house icon on Home.
- **Skip link:** a Pop Pink chip (8px corners, Klein Cobalt text) that drops in from above the viewport on focus.

### The Hostname (signature)
The giant `subdomain.abhinesh.codes` line. The subdomain is Pop Pink, followed by a Pop Pink caret (0.07em wide, 0.82em tall) and the Apex Lavender tail. While cycling, the current word is selected (Pop Pink fill, Klein Cobalt text, 320ms), cleared, then typed one character per 70ms; the site holds 4.2s before the next. A visitor's choice retypes faster (110ms select, 34ms per character) and stops the cycle for good. The caret blinks in 1s steps only while typing is live, five times at most, then holds solid. The line is a pointer target that opens the shown site but is out of the tab order and `aria-hidden`; the Open button is the accessible path. The 404 reuses it as `abhinesh.codes/<requested path>` with the path in Pop Pink.

### Description swap
The selected site's sentence fades up 6px over 360ms ease-out when it changes; inactive sentences stay in the layout with `visibility: hidden`.

## Do's and Don'ts

### Do:
- **Do** keep Pop Pink (#ffa3c8) for what is live, chosen or the one action: subdomain, caret, active rule and icon, focus, selection, the Open pill.
- **Do** set every hostname, subdomain and URL in JetBrains Mono, and everything else in Geist.
- **Do** use the shared curves: ease-out `cubic-bezier(0.16, 1, 0.3, 1)` for entrances and hovers, ease-in `cubic-bezier(0.5, 0, 0.75, 0)` for exits, spring `cubic-bezier(0.34, 1.56, 0.64, 1)` for interface state. Make text-entry motion stepped.
- **Do** give every animation a reduced-motion state that keeps the information and drops the movement, and keep the page usable as plain links without JavaScript.
- **Do** separate with a 1px Cobalt Rule (#3242ad) or space, and keep targets at least 44px.
- **Do** draw new icons as 24-unit line icons, stroke 2, round caps and joins, in `currentColor`, with their licence added to `ICONS-LICENSE.txt`.
- **Do** reserve layout space for content that swaps, so the primary action never moves.

### Don't:
- **Don't** add cards, panels, shadows, glows or gradients; the world is flat type on Klein Cobalt.
- **Don't** introduce a second accent or a warm grey; new neutrals stay on cobalt's hue.
- **Don't** add a second filled pill: Pop Pink fill belongs to the one Open action.
- **Don't** use linear easing, or let any motion delay reaching a link.
- **Don't** let the caret or anything else blink past five cycles.
- **Don't** change a shared font, the AG mark or a motion curve here without changing it on the links site too.
