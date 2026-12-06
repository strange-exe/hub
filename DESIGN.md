---
name: abhinesh.codes
description: The front door of one person's domain; the address itself is the menu.
colors:
  near-black: "#0c0d0f"
  hairline: "#25282e"
  paper-white: "#f2f3f5"
  body-grey: "#c9ccd2"
  muted-grey: "#9399a4"
  apex-grey: "#7a808b"
  signal-blue: "#86a2ff"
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
  mono-label:
    fontFamily: "JetBrains Mono, ui-monospace, Menlo, Consolas, monospace"
    fontSize: "0.8125rem"
    fontWeight: 400
rounded:
  hair: "1px"
  focus: "4px"
  control: "8px"
  cta: "10px"
spacing:
  page-gutter: "clamp(20px, 5.5vw, 80px)"
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "20px"
  stack: "clamp(20px, 3.2vh, 32px)"
components:
  button-primary:
    backgroundColor: "{colors.paper-white}"
    textColor: "{colors.near-black}"
    typography: "{typography.label}"
    rounded: "{rounded.cta}"
    padding: "0 22px 0 24px"
    height: "56px"
  button-primary-hover:
    backgroundColor: "#ffffff"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.muted-grey}"
    rounded: "{rounded.control}"
    padding: "0 14px 0 12px"
    height: "44px"
  button-ghost-hover:
    textColor: "{colors.paper-white}"
  site-item:
    textColor: "{colors.muted-grey}"
    typography: "{typography.title}"
    padding: "22px 24px 8px 0"
    height: "88px"
  site-item-active:
    textColor: "{colors.signal-blue}"
  header-link:
    textColor: "{colors.muted-grey}"
    typography: "{typography.mono-label}"
    height: "44px"
  skip-link:
    backgroundColor: "{colors.paper-white}"
    textColor: "{colors.near-black}"
    rounded: "{rounded.control}"
    padding: "10px 16px"
---

# Design System: abhinesh.codes

## Overview

**Creative North Star: "The Address Is the Menu"**

The page is one giant hostname. The subdomain slot of `____.abhinesh.codes` is the selector: it types itself through the four sites the way an address bar is edited (the old word is selected in the accent, then typed over), and it stops on whichever site the visitor points at, focuses or taps. Everything else on the page serves that one line: a muted lead above it, the selected site's factual sentence below it, one solid Open button, and a hairline-ruled selector row along the bottom.

The world belongs to the owner's family of sites. Its palette, CTA pairing and easing curves are the links site's dark theme (links.abhinesh.codes, `app/globals.css`) carried over value for value, and the stroked AG monogram is the shared mark, so every subdomain reads as the same person. Density is low and the layout is left-aligned and typographic: no surfaces, no cards, no imagery. Depth comes from type scale and three steps of grey, not from elevation.

Motion explains structure (one domain, four sites) and never gates the links. Typing is stepped, the active rule springs with a slight overshoot, entrances ease out, exits ease in, and nothing is linear. Reduced motion turns the page static; without JavaScript it is four plain links with Portfolio selected.

**Key Characteristics:**
- One monospace hostname as the hero, scaled so the longest host (24 characters) always fits one line.
- Near-black ground with cool blue-grey neutrals that all sit on the accent's hue (264).
- One blue accent for the live subdomain, caret, active rule, mark, focus ring and selection.
- Hairline rules instead of containers; flat, no shadows.
- Spring motion for interface state, stepped motion for typing.

## Colors

A near-monochrome cool dark palette with a single periwinkle-blue signal.

### Primary
- **Signal Blue** (#86a2ff): the one accent. Live subdomain text, the typing caret, the selected-word highlight, the active-site rule and hover name, the AG mark's stroke, the focus outline and `::selection`. 8.0:1 on Near Black. Shared with the links site's dark accent.

### Neutral
- **Near Black** (#0c0d0f): the page ground, `theme-color`, and the ink on the white CTA and on accent fills. Shared with the links site.
- **Paper White** (#f2f3f5): primary text, site names, and the fill of the primary button (17.5:1). Shared (`--text` and `--cta` on the links site).
- **Body Grey** (#c9ccd2): the selected site's description sentence (12.1:1). Hub-only, a step between Paper White and Muted Grey so the description reads as content, not chrome.
- **Muted Grey** (#9399a4): the lead line, header link, ghost button, site hostnames and site items at rest (6.8:1). Shared with the links site.
- **Apex Grey** (#7a808b): the `.abhinesh.codes` tail of the hostname only (4.9:1), dimmer than the accent subdomain so the slot leads. Hub-only. On phones the apex drops to Muted Grey because it shrinks to 0.42em.
- **Hairline** (#25282e): the 1px top rule of the selector row and the ghost button's border. Decorative separation only (1.3:1); it never carries meaning alone. Shared with the links site.

### Named Rules
**The One Signal Rule.** Signal Blue marks exactly what is live or chosen: the subdomain, the caret, the active site, focus. Nothing decorative gets it, and no second accent exists.

**The Shared Ink Rule.** Shared tokens keep the links site's dark-theme values exactly. Change them there and here together, or the family stops reading as one person.

**The Same Hue Rule.** Every neutral is tinted to hue 264, the accent's hue. A new grey keeps that hue; a warm or pure-neutral grey breaks the world.

## Typography

**Display Font:** JetBrains Mono (with ui-monospace, Menlo, Consolas)
**Body Font:** Geist (with system-ui, -apple-system, Segoe UI)

**Character:** Geist carries the person and the prose; JetBrains Mono carries anything that is literally an address. The split is semantic: mono means "this is a hostname or URL".

### Hierarchy
- **Display** (JetBrains Mono 500, `min(104px, (100vw − 2 × gutter) / 14.6)`, line-height 1, −0.04em, ligatures off, no wrap): the hostname only. On phones under 720px it becomes `min(72px, (100vw − 2 × gutter) / 5.6)`, the subdomain stays large and the apex drops to its own line at 0.42em. The 404 uses 0.6× this size and may wrap anywhere.
- **Headline** (Geist 400, clamp 1.125–1.375rem, line-height 1.45, max 46ch, `text-wrap: pretty`): the selected site's description under the hostname.
- **Title** (Geist 500, clamp 1.125–1.375rem): site names in the selector row.
- **Lead** (Geist 400, clamp 1.0625–1.25rem, Muted Grey): the one-line `h1` above the hostname. It is the page heading, set quiet so the hostname leads.
- **Body** (Geist 400, 1rem / 1.5): base text and the owner's name in the header (500).
- **Label** (Geist 600, 1.0625rem): the primary button. The ghost button uses Geist 500 at 0.875rem.
- **Mono Label** (JetBrains Mono 400, 0.8125rem; 0.875rem for the header GitHub link): subdomain hints such as `links.` under each site name.

### Named Rules
**The Mono Means Address Rule.** JetBrains Mono appears only on hostnames, subdomains and URLs. Labels, headings and prose stay in Geist.

**The One Line Hostname Rule.** The hostname never wraps on the home page; its size is computed from the viewport and the longest host, not picked from a scale.

## Layout

A single full-height column (`min-height: 100svh`, flex column) with a page gutter of `clamp(20px, 5.5vw, 80px)` on both sides. The header row holds the mark and name at left and tools (Pause, GitHub link) at right, 32px from the top (20px on phones). Main content is left-aligned and starts `clamp(56px, 14vh, 150px)` down (48px on phones and on short desktop viewports under 760px tall). Vertical rhythm between lead, hostname, description and button is `clamp(20px, 3.2vh, 32px)`.

The selector row is pushed to the bottom with `margin-top: auto`: four equal columns (`repeat(4, minmax(0, 1fr))`) under a hairline, becoming a 2 × 2 grid below 720px. The description block stacks all four sentences in one grid cell so its height is the longest sentence and the Open button never moves while the slot cycles.

Breakpoints: 719px max-width (phone layout) and a 760px max-height rule for short desktops. Interactive targets are at least 44px tall throughout; the primary button is 56px.

## Elevation & Depth

Flat. There are no shadows, gradients, glows or layered surfaces. Hierarchy comes from scale (the hostname dwarfs everything), from the three text greys, and from Signal Blue. The only `box-shadow` in the build is a 2px inset accent line used as the no-JavaScript stand-in for the active-site rule; it is a rule, not elevation.

### Named Rules
**The No Surface Rule.** Content sits directly on Near Black. Separation is a 1px Hairline or whitespace, never a card, panel or tinted box.

## Shapes

Mostly square and typographic. Corners are small and functional: 10px on the primary button, 8px on the ghost button and skip link, 4px on focus outlines, 1px on the caret and the active rule. The AG mark is a stroked outline (6 units, round caps and joins), never filled. Icons are 16-unit stroked paths at 1.75 width with round caps, sized 14–18px. There are no pills and no circular badges.

## Components

### Buttons
Solid and quiet: one bright action per screen, everything else outlined or bare.
- **Primary ("Open host"):** Paper White fill, Near Black text, Geist 600 at 1.0625rem, 56px tall, padding 0 22px 0 24px, 10px corners, a trailing stroked arrow. Hover brightens the fill to #ffffff and nudges the arrow 3px right on the spring curve (260ms); active scales to 0.98. Its label names the destination host in full.
- **Ghost (Pause/Play):** transparent with a 1px Hairline border, Muted Grey text, 8px corners, 44px tall, a 14px stroked pause or filled play icon. Hover lifts the text to Paper White and the border to #3a3f48. Exposes `aria-pressed`; icon-only on phones with the word kept as its accessible name; hidden under reduced motion.
- **Focus:** a 2px Signal Blue outline offset 4px (3px on the primary button), 4px radius, on every focusable element.

### Navigation
- **Site selector row:** four items, each a site name (Title, Paper White) over its subdomain hint (Mono Label, Muted Grey), min 88px tall (76px on phones), no background. Hover, focus or the active state turns the name Signal Blue; the active site carries `aria-current`. One 2px Signal Blue bar sits on the row's top hairline above the active item and slides between items on the spring curve (520ms). Each item holds the site's description as screen-reader text.
- **Header link:** the GitHub address in Mono at 0.875rem, Muted Grey, with a transparent underline offset 5px that turns Signal Blue while the text goes Paper White on hover (200ms ease-out). Phones show the word "GitHub" in Geist instead.
- **Skip link:** Paper White chip (8px corners, Near Black text) that drops in from above the viewport on focus.

### The Hostname (signature)
The giant `subdomain.abhinesh.codes` line. The subdomain is Signal Blue, followed by a Signal Blue caret (0.07em wide, 0.82em tall) and the Apex Grey tail. While cycling, the current word is selected (Signal Blue fill, Near Black text, 320ms), cleared, then typed one character per 70ms; the site holds 4.2s before the next. A visitor's choice retypes faster (110ms select, 34ms per character) and stops the cycle for good. The caret blinks in 1s steps only while typing is live, five times at most, then holds solid. The line is a pointer target that opens the shown site but is out of the tab order and `aria-hidden`; the Open button is the accessible path. The 404 reuses it as `abhinesh.codes/<requested path>` with the path in Signal Blue.

### Description swap
The selected site's sentence fades up 6px over 360ms ease-out when it changes; inactive sentences stay in the layout with `visibility: hidden`.

## Do's and Don'ts

### Do:
- **Do** keep Signal Blue (#86a2ff) for what is live or chosen: subdomain, caret, active rule, focus, selection.
- **Do** set every hostname, subdomain and URL in JetBrains Mono, and everything else in Geist.
- **Do** use the shared curves: ease-out `cubic-bezier(0.16, 1, 0.3, 1)` for entrances and hovers, ease-in `cubic-bezier(0.5, 0, 0.75, 0)` for exits, spring `cubic-bezier(0.34, 1.56, 0.64, 1)` for interface state. Make text-entry motion stepped.
- **Do** give every animation a reduced-motion state that keeps the information and drops the movement, and keep the page usable as plain links without JavaScript.
- **Do** separate with a 1px Hairline (#25282e) or space, and keep targets at least 44px tall.
- **Do** reserve layout space for content that swaps, so the primary action never moves.

### Don't:
- **Don't** add cards, panels, shadows, glows, gradients or pills; the world is flat type on Near Black.
- **Don't** introduce a second accent or a warm grey; new neutrals stay on hue 264.
- **Don't** use linear easing, or let any motion delay reaching a link.
- **Don't** let the caret or anything else blink past five cycles.
- **Don't** change a shared token here without changing it on the links site too.
